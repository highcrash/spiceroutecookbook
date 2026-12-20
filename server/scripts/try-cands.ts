import { openDb } from '../src/db.ts';
import { config } from '../src/config.ts';
import { candidateProducts, perKg } from '../src/lib/products.ts';
const db = await openDb({ dir: config.pgliteDir });
for (const id of process.argv.slice(2)) {
  const ing = await db.one('SELECT * FROM ingredients WHERE id = $1', [id]);
  const c = await candidateProducts(db, ing);
  console.log(id, c.length, c.slice(0, 4).map((p) => `${p.name.slice(0, 40)} (${perKg(p) ?? '-'}/kg)`).join(' | '));
}
await db.close();
