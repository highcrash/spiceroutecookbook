// One small query interface over real Postgres (production) or PGlite (dev / tests).
import fs from 'node:fs';
import path from 'node:path';
import { config, ROOT } from './config.ts';

export type Row = Record<string, any>;
export interface Db {
  query<T extends Row = Row>(sql: string, params?: unknown[]): Promise<T[]>;
  one<T extends Row = Row>(sql: string, params?: unknown[]): Promise<T | null>;
  exec(sql: string): Promise<void>;
  tx<T>(fn: (db: Db) => Promise<T>): Promise<T>;
  close(): Promise<void>;
  kind: 'pg' | 'pglite';
}

function wrap(kind: 'pg' | 'pglite', q: (sql: string, p?: unknown[]) => Promise<Row[]>, exec: (sql: string) => Promise<void>, tx: Db['tx'], close: () => Promise<void>): Db {
  return {
    kind,
    query: q as Db['query'],
    one: (async (sql: string, p?: unknown[]) => (await q(sql, p))[0] ?? null) as Db['one'],
    exec, tx, close,
  };
}

export async function openDb(opts: { url?: string; dir?: string; memory?: boolean } = {}): Promise<Db> {
  const url = opts.url ?? config.databaseUrl;
  if (url) {
    const pg = (await import('pg')).default;
    pg.types.setTypeParser(20, (v: string) => Number(v)); // bigint -> number (ids stay small)
    pg.types.setTypeParser(1700, (v: string) => Number(v));
    pg.types.setTypeParser(1082, (v: string) => v);       // date -> 'YYYY-MM-DD'
    const pool = new pg.Pool({ connectionString: url, max: 10 });
    const q = async (sql: string, p?: unknown[]) => (await pool.query(sql, p as any[])).rows;
    const db: Db = wrap('pg', q, async (sql) => { await pool.query(sql); }, async (fn) => {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const inner = wrap('pg', async (s, p) => (await client.query(s, p as any[])).rows, async (s) => { await client.query(s); }, async (f) => f(inner), async () => {});
        const res = await fn(inner);
        await client.query('COMMIT');
        return res;
      } catch (e) { await client.query('ROLLBACK'); throw e; } finally { client.release(); }
    }, () => pool.end());
    return db;
  }
  const { PGlite, types } = await import('@electric-sql/pglite');
  const { pg_trgm } = await import('@electric-sql/pglite/contrib/pg_trgm');
  const dir = opts.memory ? undefined : (opts.dir ?? config.pgliteDir);
  if (dir) fs.mkdirSync(dir, { recursive: true });
  const parsers = { [types.INT8]: (v: string) => Number(v), [types.NUMERIC]: (v: string) => Number(v), [types.DATE]: (v: string) => v };
  const lite = new PGlite({ dataDir: dir, extensions: { pg_trgm }, parsers });
  await lite.waitReady;
  const mk = (h: any): Db => wrap('pglite', async (s, p) => (await h.query(s, p)).rows as Row[], async (s) => { await h.exec(s); }, async (fn) => h.transaction ? h.transaction((t: any) => fn(mk(t))) : fn(mk(h)), async () => { if (h.close) await h.close(); });
  return mk(lite);
}

export async function migrate(db: Db): Promise<string[]> {
  await db.exec(`CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY, at timestamptz NOT NULL DEFAULT now())`);
  const done = new Set((await db.query<{ name: string }>('SELECT name FROM schema_migrations')).map((r) => r.name));
  const dir = path.join(ROOT, 'server', 'migrations');
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.sql')).sort();
  const applied: string[] = [];
  for (const f of files) {
    if (done.has(f)) continue;
    const sql = fs.readFileSync(path.join(dir, f), 'utf8');
    await db.tx(async (t) => {
      await t.exec(sql);
      await t.query('INSERT INTO schema_migrations (name) VALUES ($1)', [f]);
    });
    applied.push(f);
  }
  return applied;
}
