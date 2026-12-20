import type { FastifyInstance } from 'fastify';
import { createUser, hashPassword } from '../auth.ts';
import { bad } from '../app.ts';

export default async function (app: FastifyInstance) {
  const db = app.db;
  app.get('/api/admin/users', async () => ({ items: await db.query(`SELECT u.id, u.username, u.name, u.role, u.disabled, u.created_at,
    (SELECT count(*)::int FROM recipes r WHERE r.owner_id = u.id) AS recipes FROM users u ORDER BY u.id`) }));
  app.post('/api/admin/users', async (req) => {
    const b = req.body as { username: string; name: string; password: string; role?: 'admin' | 'cook' };
    try { return { user: await createUser(db, b) }; } catch (e: any) { throw bad(/unique/i.test(e.message) ? 'That username is taken.' : e.message); }
  });
  app.put('/api/admin/users/:id', async (req) => {
    const id = Number((req.params as any).id);
    const b = req.body as { name?: string; role?: string; disabled?: boolean; password?: string };
    if (id === req.user.id && (b.disabled || b.role === 'cook')) throw bad("You can't disable or demote yourself.");
    if (b.password != null) {
      if (b.password.length < 8) throw bad('Password must be at least 8 characters.');
      await db.query('UPDATE users SET pass_hash = $1 WHERE id = $2', [hashPassword(b.password), id]);
      await db.query('DELETE FROM sessions WHERE user_id = $1', [id]);
    }
    if (b.name) await db.query('UPDATE users SET name = $1 WHERE id = $2', [b.name, id]);
    if (b.role === 'admin' || b.role === 'cook') await db.query('UPDATE users SET role = $1 WHERE id = $2', [b.role, id]);
    if (typeof b.disabled === 'boolean') { await db.query('UPDATE users SET disabled = $1 WHERE id = $2', [b.disabled, id]); if (b.disabled) await db.query('DELETE FROM sessions WHERE user_id = $1', [id]); }
    return { ok: true };
  });
}
