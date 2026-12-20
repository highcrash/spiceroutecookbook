import { openDb, migrate } from '../src/db.ts';
import { seedIfEmpty } from '../src/seed.ts';
import { importProducts, refreshIngredientPrices } from '../src/lib/products.ts';
const db = await openDb({ memory: true });
await migrate(db); await seedIfEmpty(db, () => {});
let t = Date.now();
const n = await importProducts(db, undefined, (m) => console.log(m));
console.log('import', n, (Date.now() - t) / 1000, 's'); t = Date.now();
const r = await refreshIngredientPrices(db);
console.log('priced', r.priced, 'of', (await db.one('SELECT count(*)::int n FROM ingredients'))!.n, (Date.now() - t) / 1000, 's');
for (const id of ['piyaj', 'alu', 'roshun', 'ada', 'chingri', 'lobon', 'holud', 'broiler', 'beef', 'miniket', 'chinigura', 'doi', 'dudh', 'butter', 'feta', 'olive_oil', 'tomato', 'mustard_oil', 'dim', 'egg']) {
  const i = await db.one('SELECT id, name_en, price_per_base, price_base FROM ingredients WHERE id = $1', [id]);
  const p = await db.query('SELECT p.name, p.price, p.size_qty, p.size_unit FROM ingredient_products ip JOIN products p ON p.id = ip.product_id WHERE ip.ingredient_id = $1 LIMIT 3', [id]);
  console.log(i ? `${i.id.padEnd(11)} ${String(i.price_per_base ?? '-').padStart(6)}/${i.price_base}  ${p.map((x) => `${x.name.slice(0, 32)} ${x.price}`).join(' | ')}` : id + ' -');
}
await db.close();
