import { openDb, migrate } from '../src/db.ts';
import { buildApp } from '../src/app.ts';
import { seedIfEmpty } from '../src/seed.ts';
import { createUser } from '../src/auth.ts';
import { invalidateMatcher } from '../src/lib/matcher.ts';

export async function setup() {
  invalidateMatcher();
  const db = await openDb({ memory: true });
  await migrate(db);
  await seedIfEmpty(db, () => {});
  await createUser(db, { username: 'aupee', name: 'Aupee', password: 'test-password-1', role: 'admin' });
  await createUser(db, { username: 'rumi', name: 'Rumi', password: 'test-password-2' });
  const app = await buildApp(db);
  const loginAs = async (u: string, p: string) => {
    const r = await app.inject({ method: 'POST', url: '/api/auth/login', payload: { username: u, password: p } });
    const c = r.cookies.find((x) => x.name === 'sr_session');
    if (!c) throw new Error('login failed: ' + r.body);
    return { cookie: `sr_session=${c.value}` };
  };
  const call = (h: { cookie: string }) => async (method: string, url: string, payload?: unknown) => {
    const r = await app.inject({ method: method as any, url, payload: payload as any, headers: { cookie: h.cookie } });
    const body = r.body ? JSON.parse(r.body) : null;
    if (r.statusCode >= 400) throw Object.assign(new Error(`${method} ${url} -> ${r.statusCode}: ${r.body}`), { status: r.statusCode, body });
    return body;
  };
  return { db, app, loginAs, call };
}
