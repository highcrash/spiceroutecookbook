// Admin: AI connections, job routes, limits and this month's usage (SRD §9.4).
import type { FastifyInstance } from 'fastify';
import { encrypt, decrypt, getLimits, monthUsage, listModels, callAI } from '../lib/ai.ts';
import { bad, notFound } from '../app.ts';

export default async function (app: FastifyInstance) {
  const db = app.db;
  app.get('/api/admin/ai', async () => {
    const conns = (await db.query('SELECT * FROM ai_connections ORDER BY id')).map((c) => {
      const { key_enc, ...rest } = c;
      const envKey = c.provider === 'anthropic' ? !!process.env.ANTHROPIC_API_KEY : /openrouter/.test(c.base_url || '') ? !!process.env.OPENROUTER_API_KEY : false;
      return { ...rest, has_key: !!decrypt(key_enc) || envKey, key_from_env: !decrypt(key_enc) && envKey };
    });
    const routes = await db.query('SELECT job, connection_id, sort FROM ai_routes ORDER BY job, sort');
    const limits = await getLimits(db);
    const month = await monthUsage(db);
    const byUser = await db.query(`SELECT u.name, count(*)::int AS calls, coalesce(sum(a.cost_usd),0)::float AS usd FROM ai_usage a LEFT JOIN users u ON u.id = a.user_id
      WHERE a.at >= date_trunc('month', now() AT TIME ZONE 'Asia/Dhaka') AT TIME ZONE 'Asia/Dhaka' GROUP BY u.name ORDER BY usd DESC`);
    const byModel = await db.query(`SELECT coalesce(c.name, a.model) AS name, a.job, count(*)::int AS calls, coalesce(sum(a.cost_usd),0)::float AS usd, sum(CASE WHEN a.ok THEN 0 ELSE 1 END)::int AS failed FROM ai_usage a LEFT JOIN ai_connections c ON c.id = a.connection_id
      WHERE a.at >= date_trunc('month', now() AT TIME ZONE 'Asia/Dhaka') AT TIME ZONE 'Asia/Dhaka' GROUP BY 1, 2 ORDER BY usd DESC`);
    return { connections: conns, routes, limits, month, byUser, byModel };
  });
  app.put('/api/admin/ai/limits', async (req) => {
    const b = req.body as Record<string, number>;
    const cur = await getLimits(db);
    const next: any = { ...cur };
    for (const k of ['monthly_requests', 'monthly_budget_usd', 'max_usd', 'per_user_requests', 'per_user_usd', 'warn_pct']) if (b[k] != null) { const v = Number(b[k]); if (!(v >= 0)) throw bad(`${k} must be a number ≥ 0`); next[k] = v; }
    if (next.max_usd < next.monthly_budget_usd) throw bad('The max limit must be at least the monthly budget.');
    await db.query('INSERT INTO settings (key, value) VALUES ($1, $2) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value', ['ai_limits', JSON.stringify(next)]);
    return { limits: next };
  });
  app.post('/api/admin/ai/connections', async (req) => {
    const b = req.body as any;
    if (!b.name || !b.model || !['anthropic', 'openai_compat'].includes(b.provider)) throw bad('Name, provider and model are needed.');
    const r = await db.one('INSERT INTO ai_connections (name, provider, base_url, model, supports_vision, price_in_per_m, price_out_per_m, daily_limit, key_enc) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id',
      [b.name, b.provider, b.base_url || null, b.model, !!b.supports_vision, Number(b.price_in_per_m) || 0, Number(b.price_out_per_m) || 0, b.daily_limit ? Number(b.daily_limit) : null, b.api_key ? encrypt(b.api_key) : null]);
    return { id: r!.id };
  });
  app.put('/api/admin/ai/connections/:id', async (req) => {
    const id = Number((req.params as any).id);
    const b = req.body as any;
    if (!(await db.one('SELECT 1 FROM ai_connections WHERE id = $1', [id]))) throw notFound();
    const sets: string[] = [], vals: unknown[] = [];
    for (const f of ['name', 'model', 'base_url', 'supports_vision', 'price_in_per_m', 'price_out_per_m', 'daily_limit', 'enabled']) if (f in b) { vals.push(b[f] === '' ? null : b[f]); sets.push(`${f} = $${vals.length}`); }
    if (b.api_key) { vals.push(encrypt(b.api_key)); sets.push(`key_enc = $${vals.length}`); }
    if (b.clear_key) sets.push('key_enc = NULL');
    if (sets.length) { vals.push(id); await db.query(`UPDATE ai_connections SET ${sets.join(', ')} WHERE id = $${vals.length}`, vals); }
    return { ok: true };
  });
  app.put('/api/admin/ai/routes/:job', async (req) => {
    const { job } = req.params as { job: string };
    const { connection_ids } = req.body as { connection_ids: number[] };
    if (!['READ_PHOTO', 'PARSE_TEXT', 'SUGGEST'].includes(job)) throw bad('Unknown job.');
    await db.tx(async (t) => {
      await t.query('DELETE FROM ai_routes WHERE job = $1', [job]);
      for (const [k, cid] of connection_ids.entries()) await t.query('INSERT INTO ai_routes (job, connection_id, sort) VALUES ($1, $2, $3)', [job, cid, k]);
    });
    return { ok: true };
  });
  app.get('/api/admin/ai/connections/:id/models', async (req) => {
    const c = await db.one('SELECT * FROM ai_connections WHERE id = $1', [Number((req.params as any).id)]);
    if (!c || c.provider !== 'openai_compat') throw bad('Model lists are for OpenAI-compatible connections.');
    const key = decrypt(c.key_enc) || process.env.OPENROUTER_API_KEY;
    if (!key) throw bad('Add the key first.');
    return { items: (await listModels(c.base_url, key)).sort((a, b) => Number(b.free) - Number(a.free)) };
  });
  app.post('/api/admin/ai/connections/:id/test', async (req) => {
    const id = Number((req.params as any).id);
    const c = await db.one('SELECT * FROM ai_connections WHERE id = $1', [id]);
    if (!c) throw notFound();
    // a one-off route with only this connection, through the normal limits and usage log
    const saved = await db.query('SELECT * FROM ai_routes WHERE job = $1', ['SUGGEST']);
    await db.query('DELETE FROM ai_routes WHERE job = $1', ['SUGGEST']);
    await db.query('INSERT INTO ai_routes (job, connection_id, sort) VALUES ($1, $2, 0)', ['SUGGEST', id]);
    try {
      const r = await callAI(db, { job: 'SUGGEST', userId: req.user.id, system: 'Reply in JSON.', text: 'Translate the Banglish ingredient "peyaj" to English.', schema: { type: 'object', additionalProperties: false, required: ['english'], properties: { english: { type: 'string' } } }, maxTokens: 2000 });
      return { ok: true, answer: r.data?.english, cost_usd: r.costUsd };
    } catch (e: any) { return { ok: false, error: e.message }; } finally {
      await db.query('DELETE FROM ai_routes WHERE job = $1', ['SUGGEST']);
      for (const r of saved) await db.query('INSERT INTO ai_routes (job, connection_id, sort) VALUES ($1, $2, $3)', [r.job, r.connection_id, r.sort]);
    }
  });
}
