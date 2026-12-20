// Supermarket products -> DB, and ingredient prices from matching products (SRD §5.8, §5.13).
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import type { Db, Row } from '../db.ts';
import { ROOT, config } from '../config.ts';
import { norm } from './text.ts';

const SCRAPER_DIR = path.join(ROOT, 'server', 'scraper');
export const STORE_DATA_DIR = process.env.SCRAPE_DATA_DIR || path.join(config.dataDir, 'stores');

export async function loadStores(): Promise<any[]> {
  process.env.SCRAPE_DATA_DIR = STORE_DATA_DIR;
  const mod = await import(pathToFileURL(path.join(SCRAPER_DIR, 'stores', 'index.mjs')).href);
  return mod.STORES;
}

/** Upsert every store's products (from data/stores/<id>/products.json). Returns rows written. */
export async function importProducts(db: Db, only?: string[], log: (m: string) => void = () => {}): Promise<number> {
  const stores = await loadStores();
  let total = 0;
  for (const store of stores) {
    if (only && !only.includes(store.id)) continue;
    const { products } = store.load(STORE_DATA_DIR);
    if (!products?.length) continue;
    const rows = products.map((p: any) => {
      const size = p.size || null;
      return [store.id, String(p.id), String(p.name).slice(0, 300), p.price ?? null, size?.qty ?? null, size?.unit ?? null, p.url ?? null, p.image ?? null, p.in_stock !== false, (p.category_path || []).join(' > ').slice(0, 200) || null, p.unit_price?.value ?? null, p.unit_price?.per ?? null];
    });
    for (let i = 0; i < rows.length; i += 400) {
      const chunk = rows.slice(i, i + 400);
      const vals = chunk.map((_: unknown, k: number) => `(${Array.from({ length: 12 }, (_, j) => `$${k * 12 + j + 1}`).join(',')}, now())`).join(',');
      await db.query(`INSERT INTO products (store, store_product_id, name, price, size_qty, size_unit, url, image, in_stock, category, unit_price, unit_per, seen_at) VALUES ${vals}
        ON CONFLICT (store, store_product_id) DO UPDATE SET name = EXCLUDED.name, price = EXCLUDED.price, size_qty = EXCLUDED.size_qty, size_unit = EXCLUDED.size_unit,
        url = EXCLUDED.url, image = EXCLUDED.image, in_stock = EXCLUDED.in_stock, category = EXCLUDED.category, unit_price = EXCLUDED.unit_price, unit_per = EXCLUDED.unit_per, seen_at = now()`, chunk.flat());
    }
    total += rows.length;
    log(`${store.id}: ${rows.length} products`);
  }
  return total;
}

// words that turn "onion" into a different product ("onion powder", "onion chips")
const ORIGIN = new Set(['turkey']);
const FORM_WORDS = ['butter', 'ghee', 'cheese', 'condensed', 'pink', 'bit', 'himalayan', 'powder', 'paste', 'chips', 'chip', 'sauce', 'flavour', 'flavor', 'flavoured', 'flavored', 'noodles', 'pickle', 'achar', 'seed', 'seeds', 'soup', 'masala', 'mix', 'snack', 'biscuit', 'cake', 'juice', 'drink', 'shampoo', 'soap', 'oil', 'cream', 'frozen', 'ready', 'cookie', 'candy', 'jam', 'jelly', 'pakora', 'bhuna', 'fry', 'roll', 'samosa', 'singara', 'crackers', 'ketchup', 'gura', 'guri', 'dried', 'dry', 'leaf', 'leaves', 'shak', 'tea', 'face', 'hair', 'pack', 'scrub', 'lotion', 'egg', 'eggs', 'balm', 'gel', 'stock', 'cube', 'franks', 'nugget', 'nuggets', 'salami', 'sausage', 'wash', 'spray', 'cat', 'dog', 'kitten', 'puppy', 'pet', 'chunks', 'imitation', 'stick', 'sticks'];

export function perKg(p: Row): number | null {
  // sold per piece or pair (live birds, fruit by the piece): not a per-kg price
  if (/\b(pair|pairs|per ?pc|\/ ?pc|pcs?)\b/i.test(p.name ?? '') && !/\bkg\b/i.test(p.name ?? '')) return null;
  if (p.unit_price != null && (p.unit_per === 'kg' || p.unit_per === 'L')) return p.unit_price;
  if (p.price != null && !p.size_qty && /\b(kg|per kg)\b/i.test(p.name)) return p.price;
  if (p.price != null && !p.size_qty && p.category && /fish|meat|vegetable|fruit/i.test(p.category) && p.price >= 60) return p.price;
  if (p.price == null || !p.size_qty || !p.size_unit) return null;
  if (p.size_unit === 'g' || p.size_unit === 'ml') return (p.price / p.size_qty) * 1000;
  return null;
}

const BAD_CATEGORY = /(beauty|hygiene|snack|biscuit|chocolate|candy|candies|toy|stationar|pharmacy|clean|personal|baby|perfume|deo|detergent|ice cream|noodle|drink|bevarage|beverage|juice|kitchen ware|appliance|household|house hold|living|ready mix|pet|health|medicine|tissue)/i;
const GOOD_CATEGORY: Record<string, RegExp> = {
  vegetables: /vegetable|fruit|\bveg\b|shak/i, fish: /fish|sea ?food|prawn|shrimp/i, meat: /meat|beef|mutton/i, poultry: /chicken|poultry|meat|bird|egg/i,
  spices: /spice|masala|cooking|condiment/i, dairy: /dairy|milk|egg|cheese|butter|yogurt|yoghurt|cream/i,
  grocery: /grocery|cooking|rice|oil|flour|atta|baking|condiment|sauce|essential|lentil|dal|sugar|salt|staple|pulse/i, other: /./,
};
const PLAIN = /\b(loose|bulk|regular|deshi|local|per kg|kg|fresh|premium)\b/i;

/** Find products for an ingredient: name match, right kind of category, no other product forms; best-scoring group only. */
export async function candidateProducts(db: Db, ing: Row, limit = 40): Promise<Row[]> {
  const names = [ing.name_en, ing.name_banglish].filter(Boolean).map((n: string) => norm(n)).filter((n: string) => n.length >= 3);
  if (!names.length) return [];
  const conds = names.map((_: string, k: number) => `lower(name) ~ ('\\m' || $${k + 1} || '\\M')`).join(' OR ');
  const rows = await db.query(`SELECT * FROM products WHERE (${conds}) AND price > 0 LIMIT 600`, names);
  const own = new Set(norm(`${ing.name_en} ${ing.name_banglish ?? ''}`).split(' '));
  const good = GOOD_CATEGORY[ing.category] ?? GOOD_CATEGORY.other;
  const ownName = norm(ing.name_en);
  // a bad category is fine when it is what the ingredient is (dark chocolate in "Chocolate")
  const badCat = (c: string | null) => { const m = c?.match(BAD_CATEGORY); return !!m && !ownName.includes(m[1].toLowerCase()); };
  const scored = rows.filter((p) => !badCat(p.category)).filter((p) => {
    const words = norm(p.name).split(/[^\p{L}]+/u).filter(Boolean);
    // "... 500gm Turkey": a country of origin at the end, not the ingredient
    const last = words[words.length - 1];
    if (ORIGIN.has(last) && words.indexOf(last) === words.length - 1 && words.length > 2) return false;
    return !words.some((w) => FORM_WORDS.includes(w) && !own.has(w));
  }).map((p) => {
    const nm = norm(p.name);
    let sc = 0;
    if (p.category && good.test(p.category)) sc += 3;
    if (names.some((n: string) => nm.startsWith(n) || nm.startsWith(n.split(' ')[0]))) sc += 2;
    if (PLAIN.test(p.name)) sc += 1;
    sc -= Math.max(0, nm.split(' ').length - 5) * 0.3;
    if (!p.in_stock) sc -= 0.5;
    return { p, sc };
  }).sort((a, b) => b.sc - a.sc);
  if (!scored.length) return [];
  const top = scored[0].sc;
  return scored.filter((x) => x.sc >= top - 1).slice(0, limit).map((x) => x.p);
}

/** Everyday price from matching products: 35th percentile of the middle half of per-kg prices, else median per piece. */
export function priceFromCandidates(cands: Row[]): { price: number | null; base: 'kg' | 'pc'; n: number } {
  const kgPrices = cands.filter((p) => p.in_stock).map(perKg).filter((x): x is number => x != null && x > 0).sort((a, b) => a - b);
  if (kgPrices.length) {
    const lo = Math.floor(kgPrices.length * 0.25), hi = Math.max(lo + 1, Math.ceil(kgPrices.length * 0.75));
    const mid = kgPrices.slice(lo, hi);
    return { price: Math.round(mid[Math.floor(mid.length * 0.35)]), base: 'kg', n: kgPrices.length }; // everyday price, not premium
  }
  const pcs = cands.filter((p) => p.in_stock && p.size_unit === 'pc' && p.size_qty).map((p) => p.price / p.size_qty).sort((a, b) => a - b);
  if (pcs.length) return { price: Math.round(pcs[Math.floor(pcs.length / 2)]), base: 'pc', n: 0 };
  return { price: null, base: 'kg', n: 0 };
}

/** Median per-kg price of in-stock matches -> ingredients.price_per_base (unless a person set it). */
export async function refreshIngredientPrices(db: Db, log: (m: string) => void = () => {}): Promise<{ priced: number; changes: { id: string; name: string; from: number | null; to: number }[] }> {
  const ings = await db.query('SELECT * FROM ingredients');
  const changes: { id: string; name: string; from: number | null; to: number }[] = [];
  let priced = 0;
  for (const ing of ings) {
    if (ing.price_source === 'manual' || ing.price_source === 'purchase') continue;
    const pinned = await db.query('SELECT p.* FROM ingredient_products ip JOIN products p ON p.id = ip.product_id WHERE ip.ingredient_id = $1 AND ip.pinned', [ing.id]);
    const cands = pinned.length ? pinned : await candidateProducts(db, ing);
    const { price, base, n: kgN } = priceFromCandidates(cands);
    if (!pinned.length) {
      await db.query('DELETE FROM ingredient_products WHERE ingredient_id = $1 AND NOT pinned', [ing.id]);
      for (const p of cands.slice(0, 12)) await db.query('INSERT INTO ingredient_products (ingredient_id, product_id, score) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING', [ing.id, p.id, 1]);
    }
    if (price == null) continue;
    priced++;
    if (ing.price_per_base !== price || ing.price_base !== base) {
      changes.push({ id: ing.id, name: ing.name_en, from: ing.price_per_base, to: price });
      await db.query(`UPDATE ingredients SET price_per_base = $1, price_base = $2, price_source = 'supermarket', price_at = now() WHERE id = $3`, [price, base, ing.id]);
      await db.query(`INSERT INTO price_history (ingredient_id, price_per_base, price_base, source, note) VALUES ($1, $2, $3, 'supermarket', $4)`, [ing.id, price, base, `median of ${kgN || 'piece'} matches`]);
    }
  }
  log(`priced ${priced} ingredients, ${changes.length} changed`);
  return { priced, changes };
}
