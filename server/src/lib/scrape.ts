// "Update prices" (SRD §5.13): run the bundled NeatEat scrapers one store at a time, then re-price ingredients.
import { spawn } from 'node:child_process';
import path from 'node:path';
import type { Db } from '../db.ts';
import { ROOT } from '../config.ts';
import { loadStores, importProducts, refreshIngredientPrices, STORE_DATA_DIR } from './products.ts';

let running: { started: number; store: string | null; done: string[]; failed: string[] } | null = null;
export const scrapeState = () => running;

function runScraper(store: any): Promise<{ ok: boolean; log: string }> {
  return new Promise((resolve) => {
    const file = path.join(ROOT, 'server', 'scraper', store.scraper);
    const child = spawn(process.execPath, [file], { cwd: path.join(ROOT, 'server', 'scraper'), env: { ...process.env, SCRAPE_DATA_DIR: STORE_DATA_DIR }, stdio: ['ignore', 'pipe', 'pipe'] });
    let log = '';
    const add = (b: Buffer) => { log = (log + b.toString()).slice(-8000); };
    child.stdout.on('data', add); child.stderr.on('data', add);
    const timer = setTimeout(() => child.kill('SIGTERM'), 90 * 60 * 1000);
    child.on('close', (code) => { clearTimeout(timer); resolve({ ok: code === 0, log }); });
  });
}

/** Runs in the background; returns at once. A failed store keeps its old data (the scraper never wipes it). */
export async function refreshPrices(db: Db, only?: string[]): Promise<boolean> {
  if (running) return false;
  const stores = (await loadStores()).filter((s: any) => !only?.length || only.includes(s.id));
  running = { started: Date.now(), store: null, done: [], failed: [] };
  (async () => {
    try {
      for (const s of stores) {
        running!.store = s.id;
        const run = await db.one<{ id: number }>(`INSERT INTO scrape_runs (store, status) VALUES ($1, 'running') RETURNING id`, [s.id]);
        const r = await runScraper(s);
        let n = 0;
        if (r.ok) n = await importProducts(db, [s.id]);
        await db.query('UPDATE scrape_runs SET status = $1, products = $2, finished_at = now(), log = $3 WHERE id = $4', [r.ok ? 'ok' : 'failed', n || null, r.log.slice(-4000), run!.id]);
        (r.ok ? running!.done : running!.failed).push(s.id);
      }
      running!.store = 'pricing';
      await refreshIngredientPrices(db);
    } catch (e) { console.error('price refresh failed', e); } finally { running = null; }
  })();
  return true;
}
