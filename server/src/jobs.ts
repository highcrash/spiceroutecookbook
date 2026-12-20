// Background jobs: weekly price refresh (opt-in) and nightly backups (SRD §5.13, NFR-6).
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import type { Db } from './db.ts';
import { config } from './config.ts';
import { refreshPrices } from './lib/scrape.ts';

const dhakaNow = () => new Date(Date.now() + 6 * 3600 * 1000); // Asia/Dhaka is UTC+6, no DST

async function setting(db: Db, key: string) {
  const r = await db.one('SELECT value FROM settings WHERE key = $1', [key]);
  return typeof r?.value === 'string' ? JSON.parse(r.value) : r?.value;
}
async function markRan(db: Db, key: string) {
  await db.query('INSERT INTO settings (key, value) VALUES ($1, $2) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value', [key, JSON.stringify({ at: new Date().toISOString() })]);
}

function run(cmd: string, args: string[], env: NodeJS.ProcessEnv): Promise<number> {
  return new Promise((res) => { const c = spawn(cmd, args, { env, stdio: 'ignore' }); c.on('error', () => res(-1)); c.on('close', (code) => res(code ?? -1)); });
}

/** pg_dump (production) + a tarball of the photos, kept 14 days in DATA_DIR/backups. */
export async function backupNow(db: Db): Promise<string | null> {
  const dir = path.join(config.dataDir, 'backups');
  fs.mkdirSync(dir, { recursive: true });
  const stamp = dhakaNow().toISOString().slice(0, 10);
  let ok = false;
  if (config.databaseUrl) {
    const code = await run('pg_dump', ['--no-owner', '--format=custom', '--file', path.join(dir, `db-${stamp}.dump`), config.databaseUrl], process.env);
    ok = code === 0;
  }
  if (fs.existsSync(config.uploadDir)) await run('tar', ['-czf', path.join(dir, `photos-${stamp}.tgz`), '-C', path.dirname(config.uploadDir), path.basename(config.uploadDir)], process.env);
  for (const f of fs.readdirSync(dir)) {
    const p = path.join(dir, f);
    if (Date.now() - fs.statSync(p).mtimeMs > 14 * 86400 * 1000) fs.rmSync(p, { force: true });
  }
  await markRan(db, 'last_backup');
  return ok ? stamp : null;
}

export function startJobs(db: Db) {
  const tick = async () => {
    try {
      const now = dhakaNow();
      const h = now.getUTCHours();
      const today = now.toISOString().slice(0, 10);
      const lastB = (await setting(db, 'last_backup'))?.at?.slice(0, 10);
      if (h >= 3 && lastB !== today && !config.isDev) await backupNow(db);
      const weekly = (await setting(db, 'price_refresh'))?.weekly;
      const lastP = (await setting(db, 'last_price_refresh'))?.at;
      if (weekly && now.getUTCDay() === 0 && h >= 4 && (!lastP || Date.now() - Date.parse(lastP) > 5 * 86400 * 1000)) {
        if (await refreshPrices(db)) await markRan(db, 'last_price_refresh');
      }
    } catch (e) { console.error('job tick failed', e); }
  };
  setTimeout(tick, 30_000);
  setInterval(tick, 15 * 60 * 1000).unref();
}
