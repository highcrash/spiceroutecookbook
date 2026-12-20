import type { FastifyInstance } from 'fastify';
import { login, setSessionCookie, COOKIE } from '../auth.ts';

export default async function (app: FastifyInstance) {
  app.post('/api/auth/login', async (req, reply) => {
    const { username, password } = (req.body ?? {}) as { username?: string; password?: string };
    if (!username || !password) return reply.code(400).send({ error: 'Enter your username and password.' });
    const r = await login(app.db, req, username, password);
    if (!r.user) return reply.code(401).send({ error: r.error });
    setSessionCookie(reply, r.sid!);
    return { user: r.user };
  });
  app.post('/api/auth/logout', async (req, reply) => {
    const sid = (req.cookies as Record<string, string | undefined>)[COOKIE];
    if (sid) await app.db.query('DELETE FROM sessions WHERE id = $1', [sid]);
    reply.clearCookie(COOKIE, { path: '/' });
    return { ok: true };
  });
  app.get('/api/me', async (req) => ({ user: req.user }));
  app.get('/api/meta', async () => ({
    labels: (await app.db.query('SELECT name FROM labels ORDER BY sort, name')).map((r) => r.name),
    cuisines: (await app.db.query('SELECT name FROM cuisines ORDER BY name')).map((r) => r.name),
    sources: (await app.db.query('SELECT name FROM sources ORDER BY name')).map((r) => r.name),
    units: ['g', 'kg', 'ml', 'L', 'tsp', 'tbsp', 'cup', 'pinch', 'pc', 'clove', 'bunch', 'handful', 'slice', 'packet', 'head', 'stalk'],
  }));
}
