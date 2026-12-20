// Users, scrypt password hashes, cookie sessions, login lockout (SRD §5.1).
import crypto from 'node:crypto';
import type { FastifyReply, FastifyRequest } from 'fastify';
import type { Db } from './db.ts';
import { config } from './config.ts';

export interface User { id: number; username: string; name: string; role: 'admin' | 'cook'; disabled: boolean }
export const COOKIE = 'sr_session';

export function hashPassword(pw: string): string {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(pw, salt, 64, { N: 16384, r: 8, p: 1 });
  return `scrypt$${salt.toString('base64')}$${hash.toString('base64')}`;
}
export function verifyPassword(pw: string, stored: string): boolean {
  const [alg, s, h] = stored.split('$');
  if (alg !== 'scrypt' || !s || !h) return false;
  const want = Buffer.from(h, 'base64');
  const got = crypto.scryptSync(pw, Buffer.from(s, 'base64'), want.length, { N: 16384, r: 8, p: 1 });
  return crypto.timingSafeEqual(want, got);
}

export function clientIp(req: FastifyRequest): string {
  return (req.headers['cf-connecting-ip'] as string) || (req.headers['x-real-ip'] as string) || req.ip;
}

const MAX_FAILS = 5, LOCK_MIN = 15;
export async function isLocked(db: Db, ip: string): Promise<boolean> {
  const r = await db.one<{ n: number }>(`SELECT count(*)::int AS n FROM login_attempts WHERE ip = $1 AND NOT ok AND at > now() - interval '${LOCK_MIN} minutes'`, [ip]);
  return (r?.n ?? 0) >= MAX_FAILS;
}

export async function login(db: Db, req: FastifyRequest, username: string, password: string): Promise<{ user?: User; sid?: string; error?: string }> {
  const ip = clientIp(req);
  if (await isLocked(db, ip)) return { error: `Too many wrong tries. Try again in ${LOCK_MIN} minutes.` };
  const row = await db.one<User & { pass_hash: string }>('SELECT * FROM users WHERE lower(username) = lower($1)', [username.trim()]);
  const ok = !!row && !row.disabled && verifyPassword(password, row.pass_hash);
  await db.query('INSERT INTO login_attempts (ip, ok) VALUES ($1, $2)', [ip, ok]);
  if (!ok || !row) return { error: 'Wrong username or password.' };
  const sid = crypto.randomBytes(32).toString('base64url');
  await db.query(`INSERT INTO sessions (id, user_id, expires_at, ip, ua) VALUES ($1, $2, now() + interval '${config.sessionDays} days', $3, $4)`, [sid, row.id, ip, String(req.headers['user-agent'] || '').slice(0, 200)]);
  const { pass_hash: _, ...user } = row;
  return { user, sid };
}

export async function userFromRequest(db: Db, req: FastifyRequest): Promise<User | null> {
  const sid = (req.cookies as Record<string, string | undefined>)[COOKIE];
  if (!sid) return null;
  return db.one<User>(`SELECT u.id, u.username, u.name, u.role, u.disabled FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.id = $1 AND s.expires_at > now() AND NOT u.disabled`, [sid]);
}

export function setSessionCookie(reply: FastifyReply, sid: string) {
  reply.setCookie(COOKIE, sid, { path: '/', httpOnly: true, sameSite: 'lax', secure: config.secureCookies, maxAge: config.sessionDays * 86400 });
}

export async function createUser(db: Db, u: { username: string; name: string; password: string; role?: 'admin' | 'cook' }): Promise<User> {
  if (!/^[a-z0-9_.-]{3,32}$/i.test(u.username)) throw new Error('Username: 3–32 letters, numbers, . _ -');
  if (u.password.length < 8) throw new Error('Password must be at least 8 characters.');
  const r = await db.one<User>('INSERT INTO users (username, name, role, pass_hash) VALUES ($1, $2, $3, $4) RETURNING id, username, name, role, disabled', [u.username.toLowerCase(), u.name, u.role ?? 'cook', hashPassword(u.password)]);
  return r!;
}
