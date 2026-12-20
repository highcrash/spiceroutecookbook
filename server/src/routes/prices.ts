import type { FastifyInstance } from 'fastify';
import { loadStores, STORE_DATA_DIR } from '../lib/products.ts';
import { refreshPrices, scrapeState } from '../lib/scrape.ts';
import { bad } from '../app.ts';

export default async function (app: FastifyInstance) {
  const db = app.db;
  app.get('/api/prices', async () => {
    const stores = await loadStores();
    const counts = new Map((await db.query('SELECT store, count(*)::int AS n, max(seen_at) AS seen FROM products GROUP BY store')).map((r) => [r.store, r]));
    const runs = new Map((await db.query(`SELECT DISTINCT ON (store) store, status, products, started_at, finished_at FROM scrape_runs ORDER BY store, started_at DESC`)).map((r) => [r.store, r]));
    const changes = await db.query(`SELECT h.ingredient_id, i.name_en, h.price_per_base AS price, h.price_base, h.at,
        (SELECT p.price_per_base FROM price_history p WHERE p.ingredient_id = h.ingredient_id AND p.at < h.at ORDER BY p.at DESC LIMIT 1) AS before
      FROM price_history h JOIN ingredients i ON i.id = h.ingredient_id WHERE h.at > now() - interval '30 days' ORDER BY h.at DESC LIMIT 40`);
    const settings = await db.one('SELECT value FROM settings WHERE key = $1', ['price_refresh']);
    return {
      stores: stores.map((s: any) => ({ id: s.id, name: s.name, products: counts.get(s.id)?.n ?? 0, seen: counts.get(s.id)?.seen ?? null, last_run: runs.get(s.id) ?? null })),
      running: scrapeState(), changes: changes.filter((c) => c.before != null && c.before !== c.price),
      weekly: (typeof settings?.value === 'string' ? JSON.parse(settings.value) : settings?.value)?.weekly ?? false, data_dir: STORE_DATA_DIR,
    };
  });
  app.post('/api/prices/refresh', async (req) => {
    if (req.user.role !== 'admin') throw bad('Only the admin can update prices.');
    const { stores } = (req.body ?? {}) as { stores?: string[] };
    const started = await refreshPrices(db, stores);
    if (!started) throw bad('A price update is already running.');
    return { ok: true };
  });
  app.put('/api/prices/settings', async (req) => {
    if (req.user.role !== 'admin') throw bad('Only the admin can change this.');
    const { weekly } = req.body as { weekly: boolean };
    await db.query('INSERT INTO settings (key, value) VALUES ($1, $2) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value', ['price_refresh', JSON.stringify({ weekly: !!weekly })]);
    return { ok: true };
  });
}
