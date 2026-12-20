// Fastify app: API under /api (session required except login), the built web app as static files.
import fs from 'node:fs';
import Fastify, { type FastifyInstance, type FastifyRequest, type FastifyReply } from 'fastify';
import cookie from '@fastify/cookie';
import multipart from '@fastify/multipart';
import fstatic from '@fastify/static';
import type { Db } from './db.ts';
import { config } from './config.ts';
import { userFromRequest, type User } from './auth.ts';
import authRoutes from './routes/auth.ts';
import recipeRoutes from './routes/recipes.ts';
import ingredientRoutes from './routes/ingredients.ts';
import photoRoutes from './routes/photos.ts';
import adminRoutes from './routes/admin.ts';
import importRoutes from './routes/imports.ts';
import aiAdminRoutes from './routes/ai-admin.ts';
import cookingRoutes from './routes/cooking.ts';
import pricesRoutes from './routes/prices.ts';
import diariesRoutes from './routes/diaries.ts';

declare module 'fastify' {
  interface FastifyInstance { db: Db }
  interface FastifyRequest { user: User }
}

export class HttpError extends Error { status: number; constructor(status: number, msg: string) { super(msg); this.status = status; } }
export const bad = (msg: string) => new HttpError(400, msg);
export const notFound = (msg = 'Not found') => new HttpError(404, msg);

export async function buildApp(db: Db, opts: { logger?: boolean } = {}): Promise<FastifyInstance> {
  const app = Fastify({ logger: opts.logger ?? false, bodyLimit: 2 * 1024 * 1024, trustProxy: true });
  app.decorate('db', db);
  await app.register(cookie);
  await app.register(multipart, { limits: { fileSize: 15 * 1024 * 1024, files: 12 } });

  app.setErrorHandler((err: any, _req, reply) => {
    const status = err.status || err.statusCode || 500;
    if (status >= 500) app.log.error(err);
    reply.code(status).send({ error: status >= 500 && !config.isDev ? 'Something went wrong.' : err.message });
  });

  // every /api route except the public ones needs a session
  const PUBLIC = new Set(['/api/auth/login', '/api/health']);
  app.addHook('preHandler', async (req: FastifyRequest, reply: FastifyReply) => {
    if (!req.url.startsWith('/api/')) return;
    const path = req.url.split('?')[0];
    if (PUBLIC.has(path)) return;
    const user = await userFromRequest(db, req);
    if (!user) return reply.code(401).send({ error: 'Please sign in.' });
    req.user = user;
    if (path.startsWith('/api/admin/') && user.role !== 'admin') return reply.code(403).send({ error: 'Admins only.' });
  });

  app.get('/api/health', async () => ({ ok: true }));
  await app.register(authRoutes);
  await app.register(recipeRoutes);
  await app.register(ingredientRoutes);
  await app.register(photoRoutes);
  await app.register(adminRoutes);
  await app.register(importRoutes);
  await app.register(aiAdminRoutes);
  await app.register(cookingRoutes);
  await app.register(pricesRoutes);
  await app.register(diariesRoutes);

  if (fs.existsSync(config.webDist)) {
    await app.register(fstatic, { root: config.webDist, prefix: '/', wildcard: false });
    app.setNotFoundHandler((req, reply) => {
      if (req.url.startsWith('/api/')) return reply.code(404).send({ error: 'Not found' });
      return reply.sendFile('index.html');
    });
  }
  return app;
}
