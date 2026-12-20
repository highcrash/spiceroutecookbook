// "Say what to change" (SRD §5.15): "Feta cheese 100 gm, don't use paprika" -> preview of changes, rules first.
import type { Db, Row } from '../db.ts';
import { parseLine, splitItems } from './parse.ts';
import { getMatcher } from './matcher.ts';
import { norm, latinDigits } from './text.ts';
import { formatQty } from './grams.ts';
import { loadRecipe, type RecipeIn, type LineIn } from './recipes.ts';

export interface Change { kind: 'amount' | 'remove' | 'replace' | 'add' | 'servings' | 'step'; where: string; before: string; after: string }
export interface ChangePreview { changes: Change[]; unresolved: string[]; recipe: RecipeIn; summary: string }

const REMOVE = /^(?:don'?t use|do not use|without|no|remove|skip|omit|bad dao|baad dao|bad diye|bad|lagbe na)\s+(.+)$|^(.+?)\s+(?:bad dao|baad dao|bad diye|lagbe na|chara|charai|remove|baad|bad)$/i;
const REPLACE = /^(.+?)\s+(?:er\s+)?(?:bodole|bodle|instead of)\s+(.+)$/i;      // "lebur bodole vinegar" = vinegar instead of lemon
const REPLACE_EN = /^(?:replace|swap|use)\s+(.+?)\s+(?:with|for|->|→)\s+(.+)$/i;     // "replace lemon with vinegar"
const SERVINGS = /^(?:serves?|servings?|for)\s*(\d+)(?:\s*(?:jon|people|servings))?$|^(\d+)\s*(?:jon|joner|people|servings|জন)$/i;
const ADD = /^(?:add|also add|plus|aro|ar)\s+(.+)$/i;

export function lineToIn(l: Row): LineIn {
  return { group: l.group ?? null, raw: l.raw, ingredient_id: l.ingredient_id, sub_recipe_id: l.sub_recipe_id, name: l.name ?? l.sub_recipe_title ?? null, qty_lo: l.qty_lo, qty_hi: l.qty_hi, unit: l.unit, kind: l.kind, prep: l.prep, note: l.note, ratio_pct: l.ratio_pct, absorb_pct: l.absorb_pct };
}
export function recipeToIn(r: Row): RecipeIn {
  return { title: r.title, title_bn: r.title_bn, yield_kind: r.yield_kind, yield_qty: r.yield_qty, yield_unit: r.yield_unit, story: r.story, cuisine: r.cuisine, source: r.source, labels: r.labels, prep_min: r.prep_min, cook_min: r.cook_min,
    cover_photo_id: r.cover_photo_id, is_basic: r.is_basic, lines: r.lines.map(lineToIn), steps: r.steps.map((s: Row) => ({ text: s.text, timer_sec: s.timer_sec })) };
}

const lineLabel = (l: LineIn, names: Map<string, string>) => (l.ingredient_id ? names.get(l.ingredient_id) : null) ?? l.name ?? l.raw ?? '';
const qtyText = (l: LineIn) => (l.kind === 'to_taste' ? 'to taste' : l.kind === 'as_needed' && l.qty_lo == null ? 'as needed' : l.kind === 'optional' && l.qty_lo == null ? 'optional' : formatQty(l.qty_lo ?? null, l.qty_hi ?? null, l.unit ?? null));

/** Remove an ingredient's mention from a step: "Top with feta and a pinch of paprika." -> "Top with feta." */
export function dropFromStep(text: string, words: string[]): string {
  let t = text;
  for (const w of words.filter((x) => x.length >= 3)) {
    const name = w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const qty = `(?:(?:a|an|one|\\d+(?:[.,/]\\d+)?)\\s+)?(?:(?:pinch|tsp|tbsp|teaspoons?|tablespoons?|cups?|g|ml|pcs?|cloves?|handful|dash|little|bit)\\s+(?:of\\s+)?)?`;
    t = t.replace(new RegExp(`\\s*(?:,|\\band\\b|\\bwith\\b)\\s+${qty}${name}\\b`, 'i'), '')
         .replace(new RegExp(`\\b${qty}${name}\\s*(?:,|\\band\\b)\\s*`, 'i'), '')
         .replace(new RegExp(`\\s*\\b${qty}${name}\\b`, 'i'), '');
  }
  return t.replace(/\s{2,}/g, ' ').replace(/\s+([.,!])/g, '$1').replace(/\(\s*\)/g, '').replace(/\bwith\s*([.,])/i, '$1').trim();
}

export async function previewChange(db: Db, ownerId: number, recipeId: number, instruction: string, viewingServings?: number): Promise<ChangePreview> {
  const r = await loadRecipe(db, ownerId, recipeId);
  if (!r) throw new Error('Recipe not found.');
  const matcher = await getMatcher(db);
  const rec = recipeToIn(r);
  const names = new Map<string, string>();
  for (const l of r.lines) if (l.ingredient_id) names.set(l.ingredient_id, matcher.ingredients.get(l.ingredient_id)?.name_en ?? l.ingredient_id);
  const changes: Change[] = [];
  const unresolved: string[] = [];
  const toBase = viewingServings && rec.yield_qty && viewingServings !== rec.yield_qty ? rec.yield_qty / viewingServings : 1;

  // find a recipe line by words in the instruction
  const findLine = (text: string): number => {
    const n = norm(parseLine(text).name || text);
    if (!n) return -1;
    const m = matcher.match(n);
    const lines = rec.lines!;
    if (m) { const i = lines.findIndex((l) => l.ingredient_id === m.id); if (i >= 0) return i; for (const a of m.alternatives) { const j = lines.findIndex((l) => l.ingredient_id === a); if (j >= 0) return j; } }
    return lines.findIndex((l) => { const lab = norm(lineLabel(l, names)); return lab && (lab.includes(n) || n.includes(lab) || norm(l.raw).includes(n)); });
  };
  const wordsFor = (l: LineIn) => [lineLabel(l, names), l.ingredient_id ? matcher.ingredients.get(l.ingredient_id)?.name_banglish ?? '' : '', parseLine(l.raw ?? '').name].map((x) => norm(x)).filter(Boolean)
    .flatMap((x) => [x, x.split(' ').at(-1)!]).filter((x, i, a) => a.indexOf(x) === i);

  const segs = splitItems(latinDigits(instruction).replace(/\s+(?:and|ar|r)\s+(?=(?:don'?t|no|remove|without|add|use)\b)/gi, ', '));
  for (const seg0 of segs) {
    const seg = seg0.trim().replace(/[.!]$/, '');
    let m: RegExpMatchArray | null;
    if ((m = seg.match(SERVINGS))) {
      const n = Number(m[1] || m[2]);
      if (rec.yield_kind === 'servings' && n > 0 && n !== rec.yield_qty) {
        const f = n / rec.yield_qty!;
        for (const l of rec.lines!) if (l.qty_lo != null) { l.qty_lo = round(l.qty_lo * f); l.qty_hi = l.qty_hi != null ? round(l.qty_hi * f) : l.qty_lo; }
        changes.push({ kind: 'servings', where: 'Recipe', before: `serves ${rec.yield_qty}`, after: `serves ${n}, amounts scaled ×${round(f)}` });
        rec.yield_qty = n;
      }
      continue;
    }
    if ((m = seg.match(REPLACE_EN)) || (m = seg.match(REPLACE))) {
      const isBodole = !REPLACE_EN.test(seg);
      const [oldT, newT] = isBodole ? [m[1], m[2]] : [m[1], m[2]];
      const i = findLine(oldT);
      const nm = matcher.match(parseLine(newT).name || newT);
      if (i >= 0 && nm) {
        const l = rec.lines![i];
        const before = lineLabel(l, names);
        const newName = matcher.ingredients.get(nm.id)?.name_en ?? newT;
        const oldWords = wordsFor(l);
        names.set(nm.id, newName);
        l.ingredient_id = nm.id; l.name = newName; l.raw = `${qtyText(l)} ${newName}`.trim();
        changes.push({ kind: 'replace', where: 'Ingredient', before, after: newName });
        rec.steps = rec.steps!.map((s, k) => {
          let t = s.text;
          for (const w of oldWords) if (w.length >= 3) t = t.replace(new RegExp(`\\b${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'gi'), newName.toLowerCase());
          if (t !== s.text) changes.push({ kind: 'step', where: `Step ${k + 1}`, before: s.text, after: t });
          return { ...s, text: t };
        });
        continue;
      }
    }
    if ((m = seg.match(REMOVE))) {
      const target = m[1] || m[2];
      const i = findLine(target);
      if (i >= 0) {
        const l = rec.lines![i];
        const label = lineLabel(l, names);
        const words = wordsFor(l);
        rec.lines!.splice(i, 1);
        changes.push({ kind: 'remove', where: 'Ingredient', before: `${label} · ${qtyText(l)}`, after: 'removed' });
        rec.steps = rec.steps!.map((s, k) => {
          const t = dropFromStep(s.text, words);
          if (t !== s.text) changes.push({ kind: 'step', where: `Step ${k + 1}`, before: s.text, after: t });
          return { ...s, text: t };
        });
        continue;
      }
    }
    const addM = seg.match(ADD);
    const p = parseLine(addM ? addM[1] : seg);
    if (p.name) {
      const i = addM ? -1 : findLine(p.name);
      if (i >= 0 && (p.qty_lo != null || p.kind !== 'exact')) {
        const l = rec.lines![i];
        const before = qtyText(l);
        l.qty_lo = p.qty_lo != null ? round(p.qty_lo * toBase) : null; l.qty_hi = p.qty_hi != null ? round(p.qty_hi * toBase) : l.qty_lo;
        l.unit = p.unit ?? l.unit; l.kind = p.kind;
        const after = qtyText(l) + (toBase !== 1 ? ` (for ${rec.yield_qty}; you asked for ${formatQty(p.qty_lo, p.qty_hi, p.unit)} for ${viewingServings})` : '');
        changes.push({ kind: 'amount', where: 'Ingredient', before: `${lineLabel(l, names)} ${before}`, after });
        rec.steps = rec.steps!.map((s, k) => {
          const oldTxt = before && before !== 'to taste' ? before : null;
          if (!oldTxt || !s.text.includes(oldTxt)) return s;
          const t = s.text.replace(oldTxt, qtyText(l));
          changes.push({ kind: 'step', where: `Step ${k + 1}`, before: s.text, after: t });
          return { ...s, text: t };
        });
        continue;
      }
      const nm = matcher.match(p.name);
      if ((addM || p.qty_lo != null) && nm) {
        const name = matcher.ingredients.get(nm.id)?.name_en ?? p.name;
        const nl: LineIn = { raw: addM ? addM[1] : seg, ingredient_id: nm.id, name, qty_lo: p.qty_lo != null ? round(p.qty_lo * toBase) : null, qty_hi: p.qty_hi != null ? round(p.qty_hi * toBase) : null, unit: p.unit, kind: p.kind, prep: p.prep, group: rec.lines!.at(-1)?.group ?? null };
        rec.lines!.push(nl);
        changes.push({ kind: 'add', where: 'Ingredient', before: '', after: `${name} · ${qtyText(nl)}` });
        continue;
      }
    }
    unresolved.push(seg);
  }
  const summary = changes.filter((c) => c.kind !== 'step').map((c) => c.kind === 'remove' ? `${c.before.split(' · ')[0]} removed` : c.kind === 'amount' ? `${c.before} → ${c.after.split(' (')[0]}` : c.kind === 'replace' ? `${c.before} → ${c.after}` : c.kind === 'add' ? `added ${c.after.split(' · ')[0]}` : c.after).join(', ');
  return { changes, unresolved, recipe: rec, summary: summary || 'No changes' };
}
const round = (x: number) => Math.round(x * 100) / 100;
