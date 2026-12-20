import fs from 'node:fs';
import path from 'node:path';
import { config } from '../config.ts';
// Recipes: save (with version history), load with scaling, sub-recipe expansion, cost & nutrition.
import type { Db, Row } from '../db.ts';
import { toGrams, formatQty } from './grams.ts';
import { norm } from './text.ts';

export interface LineIn {
  id?: number; group?: string | null; raw?: string; ingredient_id?: string | null; sub_recipe_id?: number | null; name?: string | null;
  qty_lo?: number | null; qty_hi?: number | null; unit?: string | null; kind?: string; prep?: string | null; note?: string | null; ratio_pct?: number | null; absorb_pct?: number | null;
}
export interface RecipeIn {
  title: string; title_bn?: string | null; yield_kind?: 'servings' | 'quantity'; yield_qty?: number; yield_unit?: string | null;
  story?: string | null; cuisine?: string | null; source?: string | null; labels?: string[]; prep_min?: number | null; cook_min?: number | null;
  cover_photo_id?: number | null; photo_ids?: number[]; is_basic?: boolean; is_placeholder?: boolean;
  lines?: LineIn[]; steps?: { text: string; timer_sec?: number | null }[];
}

const ING_COLS = 'id, name_en, name_bn, name_banglish, category, default_prep_unit, piece_weight_g, g_per_tsp, g_per_cup, density, typical_per_serving_g, edible_pct, price_per_base, price_base, price_source, price_at, kcal_100g, protein_100g, carbs_100g, fat_100g, fibre_100g, sugar_100g, sodium_mg_100g';

export async function ingredientsById(db: Db, ids: string[]): Promise<Map<string, Row>> {
  const uniq = [...new Set(ids.filter(Boolean))];
  if (!uniq.length) return new Map();
  const rows = await db.query(`SELECT ${ING_COLS} FROM ingredients WHERE id = ANY($1)`, [uniq]);
  return new Map(rows.map((r) => [r.id, r]));
}

async function nameId(db: Db, table: 'cuisines' | 'sources', name?: string | null): Promise<number | null> {
  const n = (name || '').trim();
  if (!n) return null;
  const hit = await db.one<{ id: number }>(`SELECT id FROM ${table} WHERE lower(name) = lower($1)`, [n]);
  if (hit) return hit.id;
  return (await db.one<{ id: number }>(`INSERT INTO ${table} (name) VALUES ($1) RETURNING id`, [n]))!.id;
}

/** Estimated grams for a line with no amount ("to taste", "poriman moto"), for shopping and batch prep only. */
function estimateGrams(kind: string, ing: Row | undefined, servings: number): number | null {
  if (kind !== 'to_taste' && kind !== 'as_needed' && kind !== 'optional') return null;
  if (!ing) return null;
  if (ing.typical_per_serving_g) return ing.typical_per_serving_g * servings * (kind === 'to_taste' ? 0.5 : 1);
  if (ing.category === 'spices') return 1.5 * servings;
  return null;
}

export async function saveRecipe(db: Db, ownerId: number, input: RecipeIn, opts: { id?: number; summary?: string; userId?: number } = {}): Promise<number> {
  if (!input.title?.trim()) throw new Error('A recipe needs a title.');
  const lines = input.lines ?? [];
  const ings = await ingredientsById(db, lines.map((l) => l.ingredient_id!).filter(Boolean));
  const servings = input.yield_kind === 'quantity' ? 4 : (input.yield_qty || 4);
  return db.tx(async (t) => {
    const cuisine_id = await nameId(t, 'cuisines', input.cuisine);
    const source_id = await nameId(t, 'sources', input.source);
    let id = opts.id;
    if (id) {
      const prev = await t.one('SELECT * FROM recipes WHERE id = $1 AND owner_id = $2', [id, ownerId]);
      if (!prev) throw new Error('Recipe not found.');
      const snap = await loadRecipe(t, ownerId, id);
      await t.query('INSERT INTO recipe_versions (recipe_id, version, snapshot, summary, edited_by) VALUES ($1, $2, $3, $4, $5)', [id, prev.version, JSON.stringify(snap), opts.summary || 'Edited', opts.userId ?? ownerId]);
      await t.query(`UPDATE recipes SET title=$1, title_bn=$2, yield_kind=$3, yield_qty=$4, yield_unit=$5, story=$6, cuisine_id=$7, source_id=$8, prep_min=$9, cook_min=$10,
        cover_photo_id=$11, is_basic=$12, is_placeholder=$13, version = version + 1, updated_at = now() WHERE id = $14`,
        [input.title.trim(), input.title_bn ?? null, input.yield_kind ?? 'servings', input.yield_qty ?? 4, input.yield_unit ?? null, input.story ?? null, cuisine_id, source_id, input.prep_min ?? null, input.cook_min ?? null, input.photo_ids ? (input.cover_photo_id ?? null) : prev.cover_photo_id, !!input.is_basic, !!input.is_placeholder, id]);
      for (const tb of ['recipe_lines', 'recipe_steps', 'recipe_groups', 'recipe_labels']) await t.query(`DELETE FROM ${tb} WHERE recipe_id = $1`, [id]);
    } else {
      id = (await t.one<{ id: number }>(`INSERT INTO recipes (owner_id, title, title_bn, yield_kind, yield_qty, yield_unit, story, cuisine_id, source_id, prep_min, cook_min, cover_photo_id, is_basic, is_placeholder)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14) RETURNING id`,
        [ownerId, input.title.trim(), input.title_bn ?? null, input.yield_kind ?? 'servings', input.yield_qty ?? 4, input.yield_unit ?? null, input.story ?? null, cuisine_id, source_id, input.prep_min ?? null, input.cook_min ?? null, input.cover_photo_id ?? null, !!input.is_basic, !!input.is_placeholder]))!.id;
    }
    // groups in first-seen order
    const groupIds = new Map<string, number>();
    for (const l of lines) {
      const g = (l.group || '').trim();
      if (g && !groupIds.has(g)) groupIds.set(g, (await t.one<{ id: number }>('INSERT INTO recipe_groups (recipe_id, title, sort) VALUES ($1,$2,$3) RETURNING id', [id, g, groupIds.size]))!.id);
    }
    for (const [k, l] of lines.entries()) {
      const ing = l.ingredient_id ? ings.get(l.ingredient_id) : undefined;
      const gl = ing ? toGrams(l.qty_lo ?? null, l.unit ?? null, ing) : null;
      const gh = ing ? toGrams(l.qty_hi ?? l.qty_lo ?? null, l.unit ?? null, ing) : null;
      const kind = l.kind || 'exact';
      await t.query(`INSERT INTO recipe_lines (recipe_id, group_id, sort, raw, ingredient_id, sub_recipe_id, name, qty_lo, qty_hi, unit, grams_lo, grams_hi, kind, ratio_pct, prep, note, est_grams, absorb_pct)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18)`,
        [id, l.group ? groupIds.get(l.group.trim()) ?? null : null, k, l.raw ?? '', l.ingredient_id || null, l.sub_recipe_id || null, l.name ?? null, l.qty_lo ?? null, l.qty_hi ?? l.qty_lo ?? null, l.unit ?? null, gl, gh, kind, l.ratio_pct ?? null, l.prep ?? null, l.note ?? null, estimateGrams(kind, ing, servings), l.absorb_pct ?? null]);
    }
    for (const [k, s] of (input.steps ?? []).entries()) {
      if (!s.text?.trim()) continue;
      await t.query('INSERT INTO recipe_steps (recipe_id, sort, text, timer_sec) VALUES ($1,$2,$3,$4)', [id, k, s.text.trim(), s.timer_sec ?? detectTimer(s.text)]);
    }
    for (const name of [...new Set((input.labels ?? []).map((x) => x.trim()).filter(Boolean))]) {
      let lab = await t.one<{ id: number }>('SELECT id FROM labels WHERE lower(name) = lower($1)', [name]);
      if (!lab) lab = await t.one<{ id: number }>('INSERT INTO labels (name, sort) VALUES ($1, 100) RETURNING id', [name]);
      await t.query('INSERT INTO recipe_labels (recipe_id, label_id) VALUES ($1, $2) ON CONFLICT DO NOTHING', [id, lab!.id]);
    }
    if (input.photo_ids) await setDishPhotos(t, ownerId, id!, input.photo_ids, input.cover_photo_id ?? null);
    // main ingredients: the two heaviest protein/vegetable lines
    const mains = lines.filter((l) => l.ingredient_id).map((l) => ({ id: l.ingredient_id!, g: (ings.get(l.ingredient_id!) && toGrams(l.qty_hi ?? l.qty_lo ?? null, l.unit ?? null, ings.get(l.ingredient_id!)!)) || 0, cat: ings.get(l.ingredient_id!)?.category }))
      .filter((x) => ['meat', 'fish', 'poultry', 'vegetables', 'dairy'].includes(x.cat)).sort((a, b) => b.g - a.g).slice(0, 2).map((x) => x.id);
    await t.query('UPDATE recipes SET main_ingredient_ids = $1, search_text = $2 WHERE id = $3', [mains, await searchText(t, id!), id]);
    return id!;
  });
}

export function detectTimer(text: string): number | null {
  const m = norm(text).match(/(\d+)\s*(?:-|to)?\s*(\d+)?\s*(min|minute|minutes|mins|minit|ghonta|hour|hours|hr)\b/);
  if (!m) return null;
  const n = Number(m[2] || m[1]);
  return /hour|hr|ghonta/.test(m[3]) ? n * 3600 : n * 60;
}

async function searchText(db: Db, id: number): Promise<string> {
  const r = await db.one(`SELECT r.title, r.title_bn, r.story, c.name AS cuisine, s.name AS source,
      (SELECT string_agg(l.name, ' ') FROM recipe_labels rl JOIN labels l ON l.id = rl.label_id WHERE rl.recipe_id = r.id) AS labels,
      (SELECT string_agg(coalesce(i.name_en,'') || ' ' || coalesce(i.name_banglish,'') || ' ' || coalesce(i.name_bn,'') || ' ' || coalesce(rl.name,'') || ' ' || rl.raw, ' ')
         FROM recipe_lines rl LEFT JOIN ingredients i ON i.id = rl.ingredient_id WHERE rl.recipe_id = r.id) AS ings,
      (SELECT string_agg(text, ' ') FROM recipe_steps WHERE recipe_id = r.id) AS steps
    FROM recipes r LEFT JOIN cuisines c ON c.id = r.cuisine_id LEFT JOIN sources s ON s.id = r.source_id WHERE r.id = $1`, [id]);
  return norm([r?.title, r?.title_bn, r?.cuisine, r?.source, r?.labels, r?.ings, r?.story, r?.steps].filter(Boolean).join(' ')).slice(0, 8000);
}

/** Raw recipe with lines/steps/labels (no computation). */
export async function loadRecipe(db: Db, ownerId: number, id: number): Promise<Row | null> {
  const r = await db.one(`SELECT r.*, c.name AS cuisine, s.name AS source FROM recipes r LEFT JOIN cuisines c ON c.id = r.cuisine_id LEFT JOIN sources s ON s.id = r.source_id WHERE r.id = $1 AND r.owner_id = $2`, [id, ownerId]);
  if (!r) return null;
  r.labels = (await db.query('SELECT l.name FROM recipe_labels rl JOIN labels l ON l.id = rl.label_id WHERE rl.recipe_id = $1 ORDER BY l.sort, l.name', [id])).map((x) => x.name);
  r.groups = await db.query('SELECT id, title, sort FROM recipe_groups WHERE recipe_id = $1 ORDER BY sort', [id]);
  r.lines = await db.query(`SELECT rl.*, g.title AS "group", sr.title AS sub_recipe_title FROM recipe_lines rl LEFT JOIN recipe_groups g ON g.id = rl.group_id LEFT JOIN recipes sr ON sr.id = rl.sub_recipe_id WHERE rl.recipe_id = $1 ORDER BY rl.sort`, [id]);
  r.steps = await db.query('SELECT id, sort, text, timer_sec FROM recipe_steps WHERE recipe_id = $1 ORDER BY sort', [id]);
  r.photos = await db.query('SELECT id, kind, w, h FROM photos WHERE recipe_id = $1 ORDER BY sort, id', [id]);
  return r;
}

export interface Need { ingredient_id: string; g_lo: number; g_hi: number; estimated: boolean; prep: string | null; recipe_id: number; recipe_title: string; via: number[]; kind: string; absorb_pct: number | null }
export interface Expanded { needs: Need[]; unconverted: { recipe_id: number; recipe_title: string; text: string }[]; missing_sub: string[] }

/** Flatten a recipe at a scale factor, following sub-recipes (cycles refused) (SRD §5.4). */
export async function expandRecipe(db: Db, ownerId: number, recipeId: number, factor: number, via: number[] = [], acc?: Expanded): Promise<Expanded> {
  const out = acc ?? { needs: [], unconverted: [], missing_sub: [] };
  if (via.includes(recipeId) || via.length > 6) return out;
  const r = await db.one('SELECT id, title, yield_kind, yield_qty, yield_unit FROM recipes WHERE id = $1 AND owner_id = $2', [recipeId, ownerId]);
  if (!r) return out;
  const lines = await db.query('SELECT * FROM recipe_lines WHERE recipe_id = $1 ORDER BY sort', [recipeId]);
  const ings = await ingredientsById(db, lines.map((l) => l.ingredient_id).filter(Boolean));
  for (const l of lines) {
    if (l.sub_recipe_id) {
      const sub = await db.one('SELECT id, title, yield_kind, yield_qty, yield_unit, is_placeholder FROM recipes WHERE id = $1 AND owner_id = $2', [l.sub_recipe_id, ownerId]);
      if (!sub) continue;
      if (sub.is_placeholder) { out.missing_sub.push(sub.title); continue; }
      const need = subFactor(l, sub);
      await expandRecipe(db, ownerId, sub.id, need * factor, [...via, recipeId], out);
      continue;
    }
    const ing = l.ingredient_id ? ings.get(l.ingredient_id) : undefined;
    if (!ing) { if (l.raw || l.name) out.unconverted.push({ recipe_id: r.id, recipe_title: r.title, text: l.name || l.raw }); continue; }
    let lo = l.grams_lo, hi = l.grams_hi, est = false;
    if (lo == null) {
      if (l.est_grams != null) { lo = hi = l.est_grams; est = true; }
      else if (l.qty_lo != null) { out.unconverted.push({ recipe_id: r.id, recipe_title: r.title, text: `${formatQty(l.qty_lo, l.qty_hi, l.unit)} ${ing.name_en}` }); continue; }
      else { lo = hi = 0; est = true; }
    }
    out.needs.push({ ingredient_id: ing.id, g_lo: lo * factor, g_hi: (hi ?? lo) * factor, estimated: est, prep: l.prep, recipe_id: r.id, recipe_title: r.title, via, kind: l.kind, absorb_pct: l.absorb_pct });
  }
  return out;
}

/** How many "batches" of a sub-recipe one line needs: 1 L of a stock that makes 3 L -> 1/3. */
function subFactor(line: Row, sub: Row): number {
  const yq = sub.yield_qty || 1;
  if (line.qty_lo == null) return 1;
  const q = line.qty_hi ?? line.qty_lo;
  if (sub.yield_kind === 'quantity') {
    const conv: Record<string, number> = { L: 1000, ml: 1, kg: 1000, g: 1, cup: 240, tbsp: 15, tsp: 5 };
    const a = conv[line.unit] ?? null, b = conv[sub.yield_unit] ?? null;
    if (a && b) return (q * a) / (yq * b);
    return q / yq;
  }
  // servings-yield sub-recipe used "for N servings" or as a count of portions
  return q / yq;
}

export interface Totals { cost: number; priced: number; unpriced: string[]; kcal: number; protein: number; carbs: number; fat: number; fibre: number; sugar: number; sodium: number; noNutrition: string[]; estimatedShare: number }

export async function totals(db: Db, needs: Need[]): Promise<Totals> {
  const ings = await ingredientsById(db, needs.map((n) => n.ingredient_id));
  const t: Totals = { cost: 0, priced: 0, unpriced: [], kcal: 0, protein: 0, carbs: 0, fat: 0, fibre: 0, sugar: 0, sodium: 0, noNutrition: [], estimatedShare: 0 };
  let estKcal = 0;
  for (const n of needs) {
    const ing = ings.get(n.ingredient_id);
    if (!ing) continue;
    const g = (n.g_lo + n.g_hi) / 2;
    if (ing.price_per_base != null) {
      const perG = ing.price_base === 'pc' ? (ing.piece_weight_g ? ing.price_per_base / ing.piece_weight_g : null) : ing.price_per_base / 1000;
      if (perG != null) { t.cost += g * perG; t.priced++; } else if (!t.unpriced.includes(ing.name_en)) t.unpriced.push(ing.name_en);
    } else if (!t.unpriced.includes(ing.name_en) && ing.id !== 'water') t.unpriced.push(ing.name_en);
    if (ing.kcal_100g != null) {
      const share = (n.absorb_pct ?? (n.kind === 'as_needed' && /oil|ghee/.test(ing.id) ? 15 : 100)) / 100;
      const eg = g * share * ((ing.edible_pct ?? 100) / 100) / 100;
      const k = eg * ing.kcal_100g;
      t.kcal += k; if (n.estimated) estKcal += k;
      t.protein += eg * (ing.protein_100g ?? 0); t.carbs += eg * (ing.carbs_100g ?? 0); t.fat += eg * (ing.fat_100g ?? 0);
      t.fibre += eg * (ing.fibre_100g ?? 0); t.sugar += eg * (ing.sugar_100g ?? 0); t.sodium += eg * (ing.sodium_mg_100g ?? 0);
    } else if (!t.noNutrition.includes(ing.name_en) && ing.id !== 'water') t.noNutrition.push(ing.name_en);
  }
  t.estimatedShare = t.kcal ? estKcal / t.kcal : 0;
  return t;
}

/** Recipe page payload: lines scaled to `servings`, totals per serving, uses / used in. */
export async function recipeView(db: Db, ownerId: number, id: number, servings?: number): Promise<Row | null> {
  const r = await loadRecipe(db, ownerId, id);
  if (!r) return null;
  const base = r.yield_qty || 1;
  const target = servings && servings > 0 ? servings : base;
  const factor = target / base;
  const ings = await ingredientsById(db, r.lines.map((l: Row) => l.ingredient_id).filter(Boolean));
  r.target = target;
  r.factor = factor;
  r.lines = r.lines.map((l: Row) => {
    const ing = l.ingredient_id ? ings.get(l.ingredient_id) : null;
    const lo = l.qty_lo != null ? l.qty_lo * factor : null, hi = l.qty_hi != null ? l.qty_hi * factor : lo;
    let qty_text = '';
    if (l.kind === 'to_taste') qty_text = 'to taste';
    else if (l.kind === 'as_needed' && lo == null) qty_text = 'as needed';
    else if (l.kind === 'ratio') qty_text = `${l.ratio_pct}%`;
    else if (lo != null) qty_text = formatQty(lo, hi, l.unit ?? (ing?.piece_weight_g ? 'pc' : null), factor === 1);
    if (l.kind === 'optional') qty_text = (qty_text ? qty_text + ' ' : '') + '(optional)';
    return { ...l, qty_text, display_name: ing?.name_en ?? l.sub_recipe_title ?? l.name ?? l.raw, banglish: ing?.name_banglish ?? null, bn: ing?.name_bn ?? null,
      est_text: l.est_grams != null ? `≈ ${formatQty(l.est_grams * factor, l.est_grams * factor, 'g')} for shopping` : null };
  });
  const ex = await expandRecipe(db, ownerId, id, factor);
  const tt = await totals(db, ex.needs);
  const per = r.yield_kind === 'servings' ? target : 1;
  r.totals = { ...tt, per_serving: { cost: tt.cost / per, kcal: tt.kcal / per, protein: tt.protein / per, carbs: tt.carbs / per, fat: tt.fat / per, fibre: tt.fibre / per, sugar: tt.sugar / per, sodium: tt.sodium / per }, missing_sub: ex.missing_sub };
  r.uses = await db.query('SELECT DISTINCT sr.id, sr.title FROM recipe_lines rl JOIN recipes sr ON sr.id = rl.sub_recipe_id WHERE rl.recipe_id = $1', [id]);
  r.used_in = await db.query('SELECT DISTINCT r.id, r.title FROM recipe_lines rl JOIN recipes r ON r.id = rl.recipe_id WHERE rl.sub_recipe_id = $1 AND r.owner_id = $2', [id, ownerId]);
  r.history = await db.query(`SELECT 'cooked' AS kind, ch.cooked_on::text AS at, ch.servings, cl.name AS detail FROM cook_history ch LEFT JOIN cook_lists cl ON cl.id = ch.cook_list_id WHERE ch.recipe_id = $1
     UNION ALL SELECT 'changed', rv.at::text, NULL, rv.summary || ' · version ' || (rv.version + 1) FROM recipe_versions rv WHERE rv.recipe_id = $1
     ORDER BY 2 DESC LIMIT 30`, [id]);
  return r;
}

/** The recipe's dish photos become exactly `ids`, in that order; the cover goes first. Dish photos left out
 *  are unlinked (their files are removed by deletePhotoFiles when nothing else uses them). Scans are kept. */
export async function setDishPhotos(t: Db, ownerId: number, recipeId: number, ids: number[], coverId: number | null): Promise<void> {
  const own = (await t.query<{ id: number; kind: string }>('SELECT id, kind FROM photos WHERE id = ANY($1) AND owner_id = $2', [ids, ownerId]));
  const dish = ids.filter((x) => own.some((p) => Number(p.id) === Number(x) && p.kind === 'dish'));
  const order = coverId && dish.includes(coverId) ? [coverId, ...dish.filter((x) => x !== coverId)] : dish;
  const scans = ids.filter((x) => own.some((p) => Number(p.id) === Number(x) && p.kind === 'scan'));
  if (scans.length) await t.query('UPDATE photos SET recipe_id = $1 WHERE id = ANY($2)', [recipeId, scans]);
  const removed = await t.query<{ id: number; path: string }>(`SELECT id, path FROM photos WHERE recipe_id = $1 AND kind = 'dish' AND NOT (id = ANY($2))`, [recipeId, order]);
  if (removed.length) await t.query('DELETE FROM photos WHERE id = ANY($1)', [removed.map((p) => p.id)]);
  for (const [k, pid] of order.entries()) await t.query('UPDATE photos SET recipe_id = $1, sort = $2 WHERE id = $3', [recipeId, k, pid]);
  await t.query('UPDATE recipes SET cover_photo_id = $1 WHERE id = $2', [order[0] ?? null, recipeId]);
  for (const p of removed) deletePhotoFiles(p.path);
}

export function deletePhotoFiles(rel: string): void {
  for (const suf of ['.webp', '_t.webp', '_orig.jpg']) fs.rm(path.join(config.uploadDir, rel + suf), { force: true }, () => {});
}
