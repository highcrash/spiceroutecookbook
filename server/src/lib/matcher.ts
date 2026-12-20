// Ingredient matcher (SRD §8.2): exact alias -> n-gram alias -> phonetic -> typo-tolerant.
import { norm, phoneticKey, levenshtein } from './text.ts';
import type { Db } from '../db.ts';

export interface IngredientLite { id: string; name_en: string; name_banglish: string | null; name_bn: string | null; category: string; usage?: number }
export interface Match { id: string; score: number; method: 'exact' | 'ngram' | 'phonetic' | 'fuzzy'; alternatives: string[] }

export class Matcher {
  byAlias = new Map<string, string[]>();
  byPhonetic = new Map<string, string[]>();
  shortAliases: [string, string][] = [];   // aliases of 1-3 words for fuzzy search
  ingredients = new Map<string, IngredientLite>();

  static async load(db: Db): Promise<Matcher> {
    const m = new Matcher();
    for (const r of await db.query<IngredientLite>('SELECT id, name_en, name_banglish, name_bn, category FROM ingredients')) m.ingredients.set(r.id, r);
    for (const r of await db.query<{ alias_norm: string; ingredient_id: string }>('SELECT alias_norm, ingredient_id FROM ingredient_aliases')) m.add(r.alias_norm, r.ingredient_id);
    return m;
  }

  add(alias: string, id: string) {
    const a = norm(alias);
    if (!a) return;
    push(this.byAlias, a, id);
    const words = a.split(' ');
    if (words.length <= 3) {
      this.shortAliases.push([a, id]);
      const k = words.map(phoneticKey).join(' ');
      if (k.replace(/ /g, '').length >= 2) push(this.byPhonetic, k, id);
    }
  }

  private pick(ids: string[], alias = ''): string[] {
    // prefer the ingredient whose own name IS the alias ("red onion" -> Red onion, not Onion)
    const own = (id: string) => { const i = this.ingredients.get(id); return i && [i.name_en, i.name_banglish, i.name_bn].some((n) => norm(n) === alias) ? 0 : 1; };
    return [...new Set(ids)].sort((a, b) => own(a) - own(b));
  }

  match(name: string): Match | null {
    const n = norm(name);
    if (!n) return null;
    const exact = this.byAlias.get(n);
    if (exact) { const ids = this.pick(exact, n); return { id: ids[0], score: 1, method: 'exact', alternatives: ids.slice(1) }; }
    const words = n.split(' ');
    // longest n-gram that is a known alias ("fresh coriander leaves" -> "coriander leaves")
    for (let len = Math.min(words.length, 4); len >= 1; len--) {
      for (let i = 0; i + len <= words.length; i++) {
        const g = words.slice(i, i + len).join(' ');
        if (g.length < 2) continue;
        const hit = this.byAlias.get(g);
        if (hit) { const ids = this.pick(hit, g); return { id: ids[0], score: 0.9 - (words.length - len) * 0.05, method: 'ngram', alternatives: ids.slice(1) }; }
      }
    }
    for (let len = Math.min(words.length, 3); len >= 1; len--) {
      for (let i = 0; i + len <= words.length; i++) {
        const k = words.slice(i, i + len).map(phoneticKey).join(' ');
        const hit = this.byPhonetic.get(k);
        if (hit && k.replace(/ /g, '').length >= 3) { const ids = this.pick(hit); return { id: ids[0], score: 0.75, method: 'phonetic', alternatives: ids.slice(1) }; }
      }
    }
    // typo tolerance on the whole name and on each word of 5+ letters
    let best: { id: string; d: number } | null = null;
    const cands = [n, ...words.filter((w) => w.length >= 5)];
    for (const c of cands) {
      const max = c.length >= 8 ? 2 : 1;
      for (const [a, id] of this.shortAliases) {
        if (Math.abs(a.length - c.length) > max) continue;
        const d = levenshtein(c, a, max);
        if (d <= max && (!best || d < best.d)) best = { id, d };
      }
      if (best) break;
    }
    if (best) return { id: best.id, score: 0.6 - best.d * 0.1, method: 'fuzzy', alternatives: [] };
    return null;
  }

  /** Free-text suggestions for the ingredient picker ("pey" -> Onion). */
  /** Ingredients whose names or other names start with / contain / nearly match the text; `matched` is the name that hit. */
  suggest(q: string, limit = 8): (IngredientLite & { matched: string })[] {
    const n = norm(q);
    if (!n) return [];
    const scored = new Map<string, { s: number; a: string }>();
    for (const [a, id] of this.shortAliases) {
      let s = 0;
      if (a === n) s = 100; else if (a.startsWith(n)) s = 80 - a.length; else if (a.includes(' ' + n)) s = 60 - a.length; else if (n.length >= 4 && levenshtein(n, a.slice(0, n.length), 1) <= 1) s = 40;
      if (s > (scored.get(id)?.s ?? 0)) scored.set(id, { s, a });
    }
    return [...scored.entries()].sort((x, y) => y[1].s - x[1].s).slice(0, limit)
      .map(([id, v]) => { const i = this.ingredients.get(id); return i ? { ...i, matched: v.a } : null; }).filter((x): x is IngredientLite & { matched: string } => !!x);
  }
}

function push(m: Map<string, string[]>, k: string, v: string) {
  const arr = m.get(k);
  if (!arr) m.set(k, [v]); else if (!arr.includes(v)) arr.push(v);
}

let cached: Matcher | null = null;
export async function getMatcher(db: Db, reload = false): Promise<Matcher> {
  if (!cached || reload) cached = await Matcher.load(db);
  return cached;
}
export function invalidateMatcher() { cached = null; }
