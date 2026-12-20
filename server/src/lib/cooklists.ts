// Cook lists (SRD §5.9–5.10): aggregate ingredients across recipes, cost per guest, batch prep plan.
import type { Db, Row } from '../db.ts';
import { expandRecipe, ingredientsById, totals, type Need } from './recipes.ts';
import { buyAmount, practical, formatQty } from './grams.ts';

export async function loadList(db: Db, ownerId: number, id: number): Promise<Row | null> {
  const l = await db.one('SELECT * FROM cook_lists WHERE id = $1 AND owner_id = $2', [id, ownerId]);
  if (!l) return null;
  l.items = await db.query(`SELECT i.*, r.title, r.yield_kind, r.yield_qty, r.yield_unit, r.cover_photo_id, r.kcal_serving, r.cost_serving FROM cook_list_items i JOIN recipes r ON r.id = i.recipe_id WHERE i.cook_list_id = $1 ORDER BY i.sort, i.id`, [id]);
  return l;
}

/** Each item's needs, scaled: servings / recipe yield (for amount recipes "servings" is the amount to make). */
export async function itemNeeds(db: Db, ownerId: number, items: Row[]): Promise<{ item: Row; needs: Need[]; unconverted: { text: string }[] }[]> {
  const out = [];
  for (const it of items) {
    const f = it.servings / (it.yield_qty || 1);
    const ex = await expandRecipe(db, ownerId, it.recipe_id, f);
    out.push({ item: it, needs: ex.needs, unconverted: ex.unconverted });
  }
  return out;
}

export async function aggregate(db: Db, ownerId: number, listId: number, onlyItems?: number[]) {
  const list = await loadList(db, ownerId, listId);
  if (!list) return null;
  const items = onlyItems ? list.items.filter((i: Row) => onlyItems.includes(i.id)) : list.items;
  const per = await itemNeeds(db, ownerId, items);
  const pantry = new Set((await db.query('SELECT ingredient_id FROM cook_list_pantry WHERE cook_list_id = $1', [listId])).map((r) => r.ingredient_id));
  const map = new Map<string, { id: string; lo: number; hi: number; estimated: boolean; segs: Map<number, { item_id: number; title: string; g: number; estimated: boolean }> }>();
  for (const { item, needs } of per) for (const n of needs) {
    let a = map.get(n.ingredient_id);
    if (!a) map.set(n.ingredient_id, (a = { id: n.ingredient_id, lo: 0, hi: 0, estimated: false, segs: new Map() }));
    a.lo += n.g_lo; a.hi += n.g_hi; a.estimated ||= n.estimated;
    const s = a.segs.get(item.id) ?? { item_id: item.id, title: item.title, g: 0, estimated: false };
    s.g += (n.g_lo + n.g_hi) / 2; s.estimated ||= n.estimated;
    a.segs.set(item.id, s);
  }
  const ings = await ingredientsById(db, [...map.keys()]);
  const rows = [...map.values()].map((a) => {
    const ing = ings.get(a.id)!;
    const g = (a.lo + a.hi) / 2;
    const buy = buyAmount(a.hi, ing);
    const perG = ing.price_per_base == null ? null : ing.price_base === 'pc' ? (ing.piece_weight_g ? ing.price_per_base / ing.piece_weight_g : null) : ing.price_per_base / 1000;
    return {
      ingredient_id: a.id, name: ing.name_en, banglish: ing.name_banglish, category: ing.category,
      g_lo: a.lo, g_hi: a.hi, total: a.lo === a.hi ? formatQty(a.lo, a.hi, 'g') : formatQty(a.lo, a.hi, 'g'), estimated: a.estimated,
      practical: practical(a.lo, a.hi, ing), buy, est_price: perG != null ? Math.round(g * perG) : null,
      in_pantry: pantry.has(a.id),
      segments: [...a.segs.values()].map((s) => ({ ...s, text: formatQty(s.g, s.g, 'g') })),
    };
  }).filter((r) => r.g_hi > 0 || r.estimated).sort((x, y) => catOrder(x.category) - catOrder(y.category) || y.g_hi - x.g_hi);
  const unconverted = per.flatMap((p) => p.unconverted.map((u) => ({ ...u, recipe: p.item.title })));
  return { list, rows, unconverted, items };
}
const CATS = ['meat', 'poultry', 'fish', 'vegetables', 'dairy', 'grocery', 'spices', 'other'];
const catOrder = (c: string) => { const i = CATS.indexOf(c); return i < 0 ? 99 : i; };

export async function listCost(db: Db, ownerId: number, listId: number) {
  const list = await loadList(db, ownerId, listId);
  if (!list) return null;
  const per = await itemNeeds(db, ownerId, list.items);
  const rows = [];
  let cost = 0, kcal = 0, unpriced = new Set<string>();
  for (const { item, needs } of per) {
    const t = await totals(db, needs);
    cost += t.cost; kcal += t.kcal;
    t.unpriced.forEach((u) => unpriced.add(u));
    rows.push({ item_id: item.id, title: item.title, servings: item.servings, cost: Math.round(t.cost), kcal_per_serving: item.yield_kind === 'servings' && item.servings ? Math.round(t.kcal / item.servings) : null });
  }
  const guests = list.guests || 1;
  return { rows, cost: Math.round(cost), cost_per_guest: Math.round(cost / guests), kcal_per_guest: Math.round(kcal / guests), unpriced: [...unpriced] };
}

// ---- batch prep (SRD §5.10): group by ingredient + prep action, sub-recipes first
const PREP_ORDER: Record<string, number> = { paste: 0, soaked: 3, chopped: 1, sliced: 1, minced: 1, grated: 1, slit: 1, cubed: 1, crushed: 1, julienne: 1, boiled: 2 };
const PREP_LABEL: Record<string, string> = { chopped: 'chopped', sliced: 'sliced', paste: 'paste', minced: 'minced', grated: 'grated', slit: 'slit', cubed: 'cubed', boiled: 'boiled', crushed: 'crushed', julienne: 'julienne', soaked: 'soaked' };

export async function prepPlan(db: Db, ownerId: number, listId: number, itemIds?: number[]) {
  const list = await loadList(db, ownerId, listId);
  if (!list) return null;
  const items = list.items.filter((i: Row) => (itemIds?.length ? itemIds.includes(i.id) : i.in_batch));
  const done = new Set((await db.query('SELECT task_key FROM prep_done WHERE cook_list_id = $1', [listId])).map((r) => r.task_key));
  // sub-recipes shared by the chosen dishes become their own first step
  const subs = new Map<number, { title: string; parts: { title: string; factor: number }[] }>();
  for (const it of items) {
    const lines = await db.query('SELECT rl.*, r.title AS sub_title, r.yield_qty, r.yield_unit, r.yield_kind FROM recipe_lines rl JOIN recipes r ON r.id = rl.sub_recipe_id WHERE rl.recipe_id = $1', [it.recipe_id]);
    for (const l of lines) {
      const s = subs.get(l.sub_recipe_id) ?? { title: l.sub_title, parts: [] };
      s.parts.push({ title: it.title, factor: (it.servings / (it.yield_qty || 1)) * ((l.qty_hi ?? l.qty_lo ?? 1)) });
      subs.set(l.sub_recipe_id, s);
    }
  }
  const per = await itemNeeds(db, ownerId, items);
  const groups = new Map<string, { ingredient_id: string; prep: string | null; lo: number; hi: number; estimated: boolean; split: Map<number, { item_id: number; title: string; g: number; est: boolean }> }>();
  for (const { item, needs } of per) for (const n of needs) {
    const key = `${n.ingredient_id}|${n.prep}`;
    let g = groups.get(key);
    if (!g) groups.set(key, (g = { ingredient_id: n.ingredient_id, prep: n.prep, lo: 0, hi: 0, estimated: false, split: new Map() }));
    g.lo += n.g_lo; g.hi += n.g_hi; g.estimated ||= n.estimated;
    const s = g.split.get(item.id) ?? { item_id: item.id, title: item.title, g: 0, est: false };
    s.g += (n.g_lo + n.g_hi) / 2; s.est ||= n.estimated; g.split.set(item.id, s);
  }
  const ings = await ingredientsById(db, [...groups.values()].map((g) => g.ingredient_id));
  // knife work: anything with a prep word, plus fresh vegetables / meat / fish that need getting ready
  const PREPPABLE = new Set(['vegetables', 'meat', 'poultry', 'fish']);
  const tasks = [...groups.values()].filter((g) => g.prep || PREPPABLE.has(ings.get(g.ingredient_id)?.category)).map((g) => {
    const ing = ings.get(g.ingredient_id)!;
    const pr = practical(g.lo, g.hi, ing);
    const key = `${g.ingredient_id}|${g.prep}`;
    return { key, section: (PREP_ORDER[g.prep ?? ''] ?? 1) === 3 ? 'Soak & marinate' : (PREP_ORDER[g.prep ?? ''] === 0 ? 'Pastes' : 'Knife work'), name: g.prep ? `${ing.name_en}, ${PREP_LABEL[g.prep] ?? g.prep}` : `${ing.name_en}, washed & ready`, banglish: ing.name_banglish,
      big: (g.estimated ? '≈ ' : '') + pr.big, sub: [g.estimated ? 'includes estimates' : '', pr.sub].filter(Boolean).join(' · '), order: PREP_ORDER[g.prep ?? ''] ?? 1, done: done.has(key),
      split: [...g.split.values()].map((s) => ({ item_id: s.item_id, title: s.title, text: (s.est ? '≈ ' : '') + formatQty(s.g, s.g, 'g') })) };
  }).sort((a, b) => a.order - b.order || a.name.localeCompare(b.name));
  const subTasks = [...subs.entries()].filter(([, s]) => s.parts.length >= 1).map(([id, s]) => {
    const key = `sub|${id}`;
    return { key, section: 'First · sub-recipes', name: s.title, banglish: null, big: `make ×${Math.round(s.parts.reduce((a, p) => a + p.factor, 0) * 10) / 10}`, sub: 'open the recipe for its steps', order: -1, done: done.has(key), sub_recipe_id: id,
      split: s.parts.map((p, k) => ({ item_id: k, title: p.title, text: `×${Math.round(p.factor * 10) / 10}` })) };
  });
  return { list, items, tasks: [...subTasks, ...tasks] };
}
