import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import sharp from 'sharp';
import { config } from '../config.ts';
import { notFound, bad } from '../app.ts';

export async function storePhoto(db: any, ownerId: number, buf: Buffer, kind: 'dish' | 'scan'): Promise<{ id: number; w: number; h: number }> {
  const dir = path.join(config.uploadDir, String(ownerId));
  fs.mkdirSync(dir, { recursive: true });
  const name = crypto.randomBytes(9).toString('base64url');
  const img = sharp(buf, { failOn: 'none' }).rotate();          // EXIF auto-rotate (handwritten pages come sideways)
  const big = await img.clone().resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true }).webp({ quality: 82 }).toBuffer({ resolveWithObject: true });
  await fs.promises.writeFile(path.join(dir, `${name}.webp`), big.data);
  await fs.promises.writeFile(path.join(dir, `${name}_t.webp`), await img.clone().resize({ width: 480, height: 600, fit: 'cover' }).webp({ quality: 74 }).toBuffer());
  if (kind === 'scan') await fs.promises.writeFile(path.join(dir, `${name}_orig.jpg`), await img.clone().jpeg({ quality: 90 }).toBuffer());
  const r = await db.one('INSERT INTO photos (owner_id, kind, path, w, h) VALUES ($1, $2, $3, $4, $5) RETURNING id', [ownerId, kind, `${ownerId}/${name}`, big.info.width, big.info.height]);
  return { id: r.id, w: big.info.width, h: big.info.height };
}

export default async function (app: FastifyInstance) {
  const db = app.db;
  app.post('/api/photos', async (req) => {
    const kind = ((req.query as any).kind === 'scan' ? 'scan' : 'dish') as 'dish' | 'scan';
    const out: { id: number; w: number; h: number }[] = [];
    for await (const part of req.files()) {
      if (!/^image\//.test(part.mimetype)) throw bad('Only photos can be uploaded.');
      out.push(await storePhoto(db, req.user.id, await part.toBuffer(), kind));
    }
    return { items: out };
  });
  app.get('/api/photos/:id', async (req, reply) => {
    const { id } = req.params as { id: string };
    const { size } = req.query as { size?: string };
    const p = await db.one('SELECT path FROM photos WHERE id = $1 AND owner_id = $2', [Number(id), req.user.id]);
    if (!p) throw notFound();
    const file = path.join(config.uploadDir, `${p.path}${size === 'thumb' ? '_t' : ''}.webp`);
    if (!fs.existsSync(file)) throw notFound();
    reply.header('Cache-Control', 'private, max-age=31536000, immutable').type('image/webp');
    return reply.send(fs.createReadStream(file));
  });
  app.delete('/api/photos/:id', async (req) => {
    await db.query('DELETE FROM photos WHERE id = $1 AND owner_id = $2', [Number((req.params as any).id), req.user.id]);
    return { ok: true };
  });
}
