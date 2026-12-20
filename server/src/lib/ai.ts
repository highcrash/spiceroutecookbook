// AI router (SRD §9): ordered connections per job, monthly limits + hard USD ceiling, usage log.
// Claude goes through the official SDK; OpenRouter / OmniRoute (OpenAI-compatible) through fetch.
import crypto from 'node:crypto';
import Anthropic from '@anthropic-ai/sdk';
import type { Db, Row } from '../db.ts';
import { config } from '../config.ts';

export type Job = 'READ_PHOTO' | 'PARSE_TEXT' | 'SUGGEST';
export interface AiImage { mediaType: 'image/jpeg' | 'image/png' | 'image/webp'; data: string }
export interface AiRequest { job: Job; userId: number; system: string; text: string; images?: AiImage[]; schema: Record<string, unknown>; maxTokens?: number; escalate?: boolean }
export interface AiResult<T = any> { data: T; connection: string; model: string; costUsd: number }
export class AiUnavailable extends Error { reason: 'limit' | 'none' | 'failed'; constructor(reason: 'limit' | 'none' | 'failed', msg: string) { super(msg); this.reason = reason; } }

// ---- secrets at rest (AES-256-GCM with SECRETS_KEY)
const keyBytes = () => crypto.createHash('sha256').update(config.secretsKey).digest();
export function encrypt(plain: string): string {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', keyBytes(), iv);
  const enc = Buffer.concat([c.update(plain, 'utf8'), c.final()]);
  return `v1:${iv.toString('base64')}:${c.getAuthTag().toString('base64')}:${enc.toString('base64')}`;
}
export function decrypt(s: string | null): string | null {
  if (!s) return null;
  const [v, iv, tag, data] = s.split(':');
  if (v !== 'v1') return null;
  try {
    const d = crypto.createDecipheriv('aes-256-gcm', keyBytes(), Buffer.from(iv, 'base64'));
    d.setAuthTag(Buffer.from(tag, 'base64'));
    return Buffer.concat([d.update(Buffer.from(data, 'base64')), d.final()]).toString('utf8');
  } catch { return null; }
}

// ---- defaults: Haiku 5.5 reads photos, Sonnet 5.5 for hard pages, OpenRouter free for text first
export async function seedAiDefaults(db: Db) {
  const n = await db.one<{ n: number }>('SELECT count(*)::int AS n FROM ai_connections');
  if ((n?.n ?? 0) > 0) return;
  const add = async (name: string, provider: string, model: string, vision: boolean, pin: number, pout: number, base: string | null, daily: number | null) =>
    (await db.one<{ id: number }>('INSERT INTO ai_connections (name, provider, base_url, model, supports_vision, price_in_per_m, price_out_per_m, daily_limit) VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id', [name, provider, base, model, vision, pin, pout, daily]))!.id;
  const haiku = await add('Claude Haiku 5.5', 'anthropic', 'claude-haiku-5-5', true, 0.10, 0.50, null, null);
  const sonnet = await add('Claude Sonnet 5.5', 'anthropic', 'claude-sonnet-5-5', true, 2, 10, null, 20);
  const free = await add('OpenRouter free', 'openai_compat', 'meta-llama/llama-3.3-70b-instruct:free', false, 0, 0, 'https://openrouter.ai/api/v1', 45);
  const routes: [Job, number[]][] = [['READ_PHOTO', [haiku, sonnet]], ['PARSE_TEXT', [free, haiku, sonnet]], ['SUGGEST', [free, haiku]]];
  for (const [job, ids] of routes) for (const [k, id] of ids.entries()) await db.query('INSERT INTO ai_routes (job, connection_id, sort) VALUES ($1, $2, $3)', [job, id, k]);
}

export interface Limits { monthly_requests: number; monthly_budget_usd: number; max_usd: number; per_user_requests: number; per_user_usd: number; warn_pct: number }
export async function getLimits(db: Db): Promise<Limits> {
  const r = await db.one('SELECT value FROM settings WHERE key = $1', ['ai_limits']);
  const v = typeof r?.value === 'string' ? JSON.parse(r.value) : r?.value;
  return { monthly_requests: 500, monthly_budget_usd: 3, max_usd: 5, per_user_requests: 100, per_user_usd: 1, warn_pct: 80, ...(v || {}) };
}

/** This month's usage (calendar month in Dhaka time). */
export async function monthUsage(db: Db, userId?: number): Promise<{ calls: number; usd: number }> {
  const r = await db.one<{ calls: number; usd: number }>(`SELECT count(*)::int AS calls, coalesce(sum(cost_usd), 0)::float AS usd FROM ai_usage
    WHERE at >= date_trunc('month', now() AT TIME ZONE 'Asia/Dhaka') AT TIME ZONE 'Asia/Dhaka' ${userId ? 'AND user_id = $1' : ''}`, userId ? [userId] : []);
  return { calls: r?.calls ?? 0, usd: r?.usd ?? 0 };
}

function keyFor(c: Row): string | null {
  const k = decrypt(c.key_enc);
  if (k) return k;
  if (c.provider === 'anthropic') return process.env.ANTHROPIC_API_KEY || null;
  if (c.provider === 'openai_compat' && /openrouter/.test(c.base_url || '')) return process.env.OPENROUTER_API_KEY || null;
  return null;
}

/** Worst-case price of one call, checked before sending so the max limit is never passed. */
function worstCase(c: Row, req: AiRequest): number {
  const inTok = req.text.length / 2.5 + (req.images?.length ?? 0) * 1800 + req.system.length / 3;
  const outTok = req.maxTokens ?? 6000;
  return (inTok * c.price_in_per_m + outTok * c.price_out_per_m) / 1e6;
}

async function logUsage(db: Db, u: { userId: number; job: Job; c: Row; tin: number; tout: number; cost: number; ok: boolean; error?: string }) {
  await db.query('INSERT INTO ai_usage (user_id, job, connection_id, model, tokens_in, tokens_out, cost_usd, ok, error) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)',
    [u.userId, u.job, u.c.id, u.c.model, Math.round(u.tin), Math.round(u.tout), u.cost, u.ok, u.error?.slice(0, 300) ?? null]);
}

export async function aiStatus(db: Db): Promise<{ available: Record<Job, boolean>; limitReached: boolean }> {
  const lim = await getLimits(db);
  const m = await monthUsage(db);
  const conns = await db.query('SELECT c.*, r.job FROM ai_routes r JOIN ai_connections c ON c.id = r.connection_id WHERE c.enabled');
  const available = { READ_PHOTO: false, PARSE_TEXT: false, SUGGEST: false } as Record<Job, boolean>;
  for (const c of conns) if (keyFor(c)) available[c.job as Job] = true;
  return { available, limitReached: m.calls >= lim.monthly_requests || m.usd >= lim.monthly_budget_usd };
}

export async function callAI<T = any>(db: Db, req: AiRequest): Promise<AiResult<T>> {
  const lim = await getLimits(db);
  const all = await monthUsage(db), mine = await monthUsage(db, req.userId);
  const conns = await db.query('SELECT c.* FROM ai_routes r JOIN ai_connections c ON c.id = r.connection_id WHERE r.job = $1 AND c.enabled ORDER BY r.sort', [req.job]);
  if (!conns.length) throw new AiUnavailable('none', 'No AI is set up for this job yet. The admin can add one in More → AI usage & limits.');
  const errors: string[] = [];
  let skippedForLimit = false;
  const ordered = req.escalate ? [...conns].sort((a, b) => b.price_out_per_m - a.price_out_per_m) : conns;
  for (const c of ordered) {
    const key = keyFor(c);
    if (!key) continue;
    if (req.images?.length && !c.supports_vision) continue;
    const paid = c.price_in_per_m > 0 || c.price_out_per_m > 0;
    if (all.calls >= lim.monthly_requests || mine.calls >= lim.per_user_requests) { skippedForLimit = true; break; }
    if (paid) {
      const wc = worstCase(c, req);
      if (all.usd >= lim.monthly_budget_usd || all.usd + wc > lim.max_usd || mine.usd + wc > lim.per_user_usd) { skippedForLimit = true; continue; }
    }
    if (c.daily_limit) {
      const d = await db.one<{ n: number }>(`SELECT count(*)::int AS n FROM ai_usage WHERE connection_id = $1 AND at > now() - interval '1 day'`, [c.id]);
      if ((d?.n ?? 0) >= c.daily_limit) continue;
    }
    try {
      const r = c.provider === 'anthropic' ? await callAnthropic(c, key, req) : await callOpenAICompat(c, key, req);
      const cost = (r.tin * c.price_in_per_m + r.tout * c.price_out_per_m) / 1e6;
      await logUsage(db, { userId: req.userId, job: req.job, c, tin: r.tin, tout: r.tout, cost, ok: true });
      return { data: r.data as T, connection: c.name, model: c.model, costUsd: cost };
    } catch (e: any) {
      errors.push(`${c.name}: ${e.message}`);
      await logUsage(db, { userId: req.userId, job: req.job, c, tin: e.tin ?? 0, tout: e.tout ?? 0, cost: e.cost ?? 0, ok: false, error: e.message });
    }
  }
  if (skippedForLimit && !errors.length) throw new AiUnavailable('limit', 'AI limit reached for this month. Type the recipe, or ask the admin to raise the limit.');
  if (!errors.length) throw new AiUnavailable('none', 'No AI connection has a key yet. The admin can add one in More → AI usage & limits.');
  throw new AiUnavailable('failed', `AI could not read this: ${errors.join(' · ')}`);
}

async function callAnthropic(c: Row, key: string, req: AiRequest): Promise<{ data: unknown; tin: number; tout: number }> {
  const client = new Anthropic({ apiKey: key, maxRetries: 1, timeout: 120_000 });
  const content: Anthropic.Beta.BetaContentBlockParam[] = [
    ...(req.images ?? []).map((im) => ({ type: 'image' as const, source: { type: 'base64' as const, media_type: im.mediaType, data: im.data } })),
    { type: 'text' as const, text: req.text },
  ];
  const isSonnet = /sonnet-5-5/.test(c.model);
  const res = await client.beta.messages.create({
    model: c.model,
    max_tokens: req.maxTokens ?? 16000,
    system: req.system,
    messages: [{ role: 'user', content }],
    output_config: { effort: isSonnet ? 'medium' : 'low', format: { type: 'json_schema', schema: req.schema } },
    // Sonnet 5.5: server-side refusal fallback, routed by category (no fallback list to maintain)
    ...(isSonnet ? { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' as const } : {}),
  } as any);
  const tin = (res.usage.input_tokens ?? 0) + (res.usage.cache_read_input_tokens ?? 0) + (res.usage.cache_creation_input_tokens ?? 0);
  const tout = res.usage.output_tokens ?? 0;
  if (res.stop_reason === 'refusal') throw Object.assign(new Error('declined'), { tin, tout });
  if (res.stop_reason === 'max_tokens') throw Object.assign(new Error('reply was cut off'), { tin, tout });
  const text = res.content.filter((b: any) => b.type === 'text').map((b: any) => b.text).join('');
  try { return { data: JSON.parse(text), tin, tout }; } catch { throw Object.assign(new Error('reply was not valid JSON'), { tin, tout }); }
}

async function callOpenAICompat(c: Row, key: string, req: AiRequest): Promise<{ data: unknown; tin: number; tout: number }> {
  const user: any[] = [{ type: 'text', text: `${req.text}\n\nReply with only one JSON object that matches this JSON schema, nothing else:\n${JSON.stringify(req.schema)}` }];
  for (const im of req.images ?? []) user.push({ type: 'image_url', image_url: { url: `data:${im.mediaType};base64,${im.data}` } });
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), 60_000);
  try {
    const r = await fetch(`${(c.base_url || '').replace(/\/$/, '')}/chat/completions`, {
      method: 'POST', signal: ctl.signal,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}`, 'X-Title': 'Spice Route' },
      body: JSON.stringify({ model: c.model, temperature: 0, max_tokens: req.maxTokens ?? 6000, messages: [{ role: 'system', content: req.system }, { role: 'user', content: user }] }),
    });
    const j: any = await r.json().catch(() => ({}));
    if (!r.ok || j.error) throw new Error(j.error?.message || `HTTP ${r.status}`);
    const text: string = j.choices?.[0]?.message?.content ?? '';
    const m = text.match(/\{[\s\S]*\}/);
    if (!m) throw new Error('reply was not JSON');
    return { data: JSON.parse(m[0]), tin: j.usage?.prompt_tokens ?? 0, tout: j.usage?.completion_tokens ?? 0 };
  } finally { clearTimeout(t); }
}

/** List models from an OpenAI-compatible endpoint (marks :free and vision ones), for the admin screen. */
export async function listModels(base: string, key: string): Promise<{ id: string; free: boolean; vision: boolean }[]> {
  const r = await fetch(`${base.replace(/\/$/, '')}/models`, { headers: { Authorization: `Bearer ${key}` } });
  const j: any = await r.json();
  return (j.data ?? []).map((m: any) => ({ id: m.id, free: /:free$/.test(m.id) || (Number(m.pricing?.prompt) === 0 && Number(m.pricing?.completion) === 0), vision: (m.architecture?.input_modalities ?? []).includes('image') }));
}
