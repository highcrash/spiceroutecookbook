// Re-run ingredient pricing from the products already loaded (dev DB; stop the API first).
import { openDb } from '../src/db.ts';
import { config } from '../src/config.ts';
import { refreshIngredientPrices } from '../src/lib/products.ts';
const db = await openDb(config.databaseUrl ? { url: config.databaseUrl } : { dir: config.pgliteDir });
await refreshIngredientPrices(db, console.log);
const ids = process.argv.slice(2);
for (const r of await db.query('SELECT id, price_per_base, price_base FROM ingredients WHERE id = ANY($1)', [ids])) console.log(r.id, r.price_per_base, r.price_base);
await db.close();
