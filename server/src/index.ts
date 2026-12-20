import fs from 'node:fs';
import path from 'node:path';
import { openDb, migrate } from './db.ts';
import { buildApp } from './app.ts';
import { config } from './config.ts';
import { seedIfEmpty } from './seed.ts';
import { createUser } from './auth.ts';
import { importProducts, refreshIngredientPrices } from './lib/products.ts';
import { startJobs } from './jobs.ts';

const db = await openDb();
const applied = await migrate(db);
if (applied.length) console.log('migrations:', applied.join(', '));
const newIngredients = await seedIfEmpty(db);

// first admin: ADMIN_USERNAME + ADMIN_PASSWORD (env, used once when there are no users)
const users = await db.one<{ n: number }>('SELECT count(*)::int AS n FROM users');
if ((users?.n ?? 0) === 0) {
  const u = process.env.ADMIN_USERNAME, p = process.env.ADMIN_PASSWORD;
  if (u && p) { await createUser(db, { username: u, name: process.env.ADMIN_NAME || u, password: p, role: 'admin' }); console.log(`admin user "${u}" created`); }
  else console.log('No users yet. Set ADMIN_USERNAME and ADMIN_PASSWORD once, or run: node src/cli.ts user:add <username> --admin');
}
fs.mkdirSync(config.uploadDir, { recursive: true });

const app = await buildApp(db, { logger: !config.isDev });
await app.listen({ port: config.port, host: config.host });
console.log(`Spice Route on http://localhost:${config.port}`);

// products + prices load in the background on first start
const prod = await db.one<{ n: number }>('SELECT count(*)::int AS n FROM products');
if ((prod?.n ?? 0) === 0) {
  (async () => {
    const n = await importProducts(db, undefined, (m) => console.log('products', m));
    if (n) await refreshIngredientPrices(db, (m) => console.log(m));
  })().catch((e) => console.error('product import failed', e));
} else if (newIngredients) {
  // the ingredient list grew: price the new ones from the products already loaded
  refreshIngredientPrices(db, (m) => console.log(m)).catch((e) => console.error('price refresh failed', e));
}
startJobs(db);
const stop = async () => { await app.close(); await db.close(); process.exit(0); };
process.on('SIGINT', stop); process.on('SIGTERM', stop);
void path;
