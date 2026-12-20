// Smart search (SRD §5.7): "Italian food", "Bhutan recipes", "beef", "spicy snacks", "under 400 kcal".
import type { Db, Row } from '../db.ts';
import { norm } from './text.ts';
import { getMatcher } from './matcher.ts';

const CUISINE_WORDS: Record<string, string> = { bhutan: 'Bhutanese', bhutani: 'Bhutanese', italy: 'Italian', greece: 'Greek', china: 'Chinese', thailand: 'Thai', india: 'Indian', bangla: 'Bangladeshi', bengali: 'Bangladeshi', deshi: 'Bangladeshi', japan: 'Japanese', korea: 'Korean', mexico: 'Mexican', arabic: 'Middle Eastern' };
const STOP = new Set(['food', 'foods', 'recipe', 'recipes', 'dish', 'dishes', 'style', 'with', 'and', 'the', 'a', 'of', 'ranna', 'khabar', 'special']);

export interface ParsedQuery { text: string; cuisines: string[]; labels: string[]; sources: string[]; ingredients: string[]; maxKcal: number | null; highProtein: boolean; without: string[] }

export async function parseQuery(db: Db, q: string): Promise<ParsedQuery> {
  let s = norm(q);
  const out: ParsedQuery = { text: '', cuisines: [], labels: [], sources: [], ingredients: [], maxKcal: null, highProtein: false, without: [] };
  const kc = s.match(/\b(?:under|below|less than|<)\s*(\d{2,4})\s*(?:kcal|cal|calories)?\b/);
  if (kc) { out.maxKcal = Number(kc[1]); s = s.replace(kc[0], ' '); }
  if (/\bhigh\s+protein\b/.test(s)) { out.highProtein = true; s = s.replace(/\bhigh\s+protein\b/, ' '); }
  const wo = s.match(/\b(?:without|no)\s+([a-z\u0980-\u09ff]+)|([a-z]+)\s+chara\b/);
  const matcher = await getMatcher(db);
  if (wo) { const m = matcher.match(wo[1] || wo[2]); if (m) out.without.push(m.id); s = s.replace(wo[0], ' '); }

  const cuisines = await db.query('SELECT name FROM cuisines');
  const labels = await db.query('SELECT name FROM labels');
  const sources = await db.query('SELECT name FROM sources');
  const take = (list: Row[], target: string[]) => {
    for (const { name } of list) {
      const n = norm(name);
      const stem = n.replace(/(ese|ian|ish|an|i)$/, '');
      const re = new RegExp(`\\b(${escape(n)}|${escape(stem)}(?:a|ese|ian|ish|i|an|ean|y|e|s)?)\\b`);
      if (n.length >= 3 && stem.length >= 3 && re.test(s)) { target.push(name); s = s.replace(re, ' '); }
    }
  };
  take(labels, out.labels);
  take(cuisines, out.cuisines);
  for (const [w, c] of Object.entries(CUISINE_WORDS)) if (new RegExp(`\\b${w}\\b`).test(s)) { if (!out.cuisines.includes(c)) out.cuisines.push(c); s = s.replace(new RegExp(`\\b${w}\\b`), ' '); }
  // "Bhutan recipes" may also mean the source "Bhutan Special": keep the cuisine, and also match sources by word
  for (const { name } of sources) {
    const words = norm(name).split(' ').filter((w) => w.length >= 4 && !STOP.has(w));
    if (words.some((w) => norm(q).includes(w))) out.sources.push(name);
  }
  const rest = s.split(' ').filter((w) => w && !STOP.has(w));
  for (let i = 0; i < rest.length; i++) {
    const two = rest.slice(i, i + 2).join(' ');
    const m2 = rest[i + 1] ? matcher.match(two) : null;
    if (m2 && m2.method === 'exact') { out.ingredients.push(m2.id); i++; continue; }
    const m = rest[i].length >= 3 ? matcher.match(rest[i]) : null;
    if (m && (m.method === 'exact' || m.method === 'phonetic')) out.ingredients.push(m.id);
  }
  out.text = rest.join(' ');
  return out;
}
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export async function searchRecipes(db: Db, ownerId: number, q: string, opts: { label?: string; limit?: number } = {}): Promise<{ parsed: ParsedQuery | null; items: Row[] }> {
  const params: unknown[] = [ownerId];
  const where = ['r.owner_id = $1'];
  let rank = 'r.updated_at DESC';
  let parsed: ParsedQuery | null = null;
  const p = (v: unknown) => { params.push(v); return `$${params.length}`; };
  if (opts.label) where.push(`EXISTS (SELECT 1 FROM recipe_labels rl JOIN labels l ON l.id = rl.label_id WHERE rl.recipe_id = r.id AND l.name = ${p(opts.label)})`);
  if (q.trim()) {
    parsed = await parseQuery(db, q);
    const ors: string[] = [];
    for (const c of parsed.cuisines) ors.push(`c.name = ${p(c)}`);
    for (const s of parsed.sources) ors.push(`s.name = ${p(s)}`);
    if (ors.length) where.push(`(${ors.join(' OR ')})`);
    for (const l of parsed.labels) where.push(`EXISTS (SELECT 1 FROM recipe_labels rl JOIN labels l ON l.id = rl.label_id WHERE rl.recipe_id = r.id AND l.name = ${p(l)})`);
    for (const w of parsed.without) where.push(`NOT EXISTS (SELECT 1 FROM recipe_lines x WHERE x.recipe_id = r.id AND x.ingredient_id = ${p(w)})`);
    if (parsed.maxKcal) where.push(`r.kcal_serving IS NOT NULL AND r.kcal_serving <= ${p(parsed.maxKcal)}`);
    if (parsed.highProtein) where.push('r.protein_serving >= 20');
    const scoreParts: string[] = [];
    if (parsed.ingredients.length) {
      const ids = p(parsed.ingredients);
      where.push(`(r.main_ingredient_ids && ${ids}::text[] OR EXISTS (SELECT 1 FROM recipe_lines x WHERE x.recipe_id = r.id AND x.ingredient_id = ANY(${ids}::text[])))`);
      scoreParts.push(`(CASE WHEN r.main_ingredient_ids && ${ids}::text[] THEN 2 ELSE 0 END)`);
    }
    const leftover = parsed.text.replace(new RegExp(parsed.ingredients.length ? '.' : '$^', 'g'), (m) => m).trim();
    if (leftover && !parsed.ingredients.length) {
      const t = p(leftover);
      where.push(`(r.search_text ILIKE '%' || ${t} || '%' OR word_similarity(${t}, r.search_text) > 0.45 OR similarity(lower(r.title), ${t}) > 0.25)`);
      scoreParts.push(`similarity(lower(r.title), ${t}) * 2 + word_similarity(${t}, r.search_text)`);
    }
    if (scoreParts.length) rank = `(${scoreParts.join(' + ')}) DESC, r.updated_at DESC`;
  }
  const items = await db.query(`SELECT r.id, r.title, r.title_bn, r.yield_kind, r.yield_qty, r.yield_unit, r.cover_photo_id, r.prep_min, r.cook_min, r.kcal_serving, r.cost_serving, r.is_placeholder,
      c.name AS cuisine, s.name AS source,
      coalesce((SELECT array_agg(l.name ORDER BY l.sort) FROM recipe_labels rl JOIN labels l ON l.id = rl.label_id WHERE rl.recipe_id = r.id), '{}') AS labels
    FROM recipes r LEFT JOIN cuisines c ON c.id = r.cuisine_id LEFT JOIN sources s ON s.id = r.source_id
    WHERE ${where.join(' AND ')} ORDER BY ${rank} LIMIT ${Math.min(opts.limit ?? 200, 500)}`, params);
  return { parsed, items };
}
