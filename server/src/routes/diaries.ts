import fs from 'node:fs';
import path from 'node:path';
import type { FastifyInstance } from 'fastify';
import { config, ROOT } from '../config.ts';
import { buildDiaryHtml, renderPdf, selectRecipes, type DiaryOptions } from '../lib/diary.ts';
import { bad, notFound } from '../app.ts';

const STYLES = ['bujo', 'framed', 'notebook', 'journal', 'cards'];
let busy = 0;

function clean(b: any): DiaryOptions {
  if (!STYLES.includes(b?.style)) throw bad('Pick a diary style.');
  return {
    title: String(b.title ?? '').slice(0, 80) || undefined, style: b.style,
    which: ['all', 'picked', 'dates', 'cuisine', 'label', 'cooklist'].includes(b.which) ? b.which : 'all',
    ids: Array.isArray(b.ids) ? b.ids.map(Number).filter(Boolean) : undefined, from: b.from || undefined, to: b.to || undefined,
    cuisines: Array.isArray(b.cuisines) ? b.cuisines.map(String) : undefined, labels: Array.isArray(b.labels) ? b.labels.map(String) : undefined,
    cook_list_id: b.cook_list_id ? Number(b.cook_list_id) : undefined,
    order: ['alpha', 'cuisine', 'date', 'label'].includes(b.order) ? b.order : 'alpha',
    include: { photos: b.include?.photos !== false, story: b.include?.story !== false, nutrition: b.include?.nutrition !== false, cost: !!b.include?.cost, scans: !!b.include?.scans, history: !!b.include?.history },
    page_size: ['A5', 'A4', 'Letter'].includes(b.page_size) ? b.page_size : 'A5', duplex: !!b.duplex,
  };
}

export default async function (app: FastifyInstance) {
  const db = app.db;
  const dir = path.join(config.dataDir, 'diaries');

  app.get('/api/diaries', async (req) => ({ items: await db.query('SELECT id, title, style, status, pages, progress, options, created_at FROM diaries WHERE owner_id = $1 ORDER BY created_at DESC LIMIT 30', [req.user.id]) }));

  app.post('/api/diaries/count', async (req) => {
    const o = clean({ style: 'bujo', ...(req.body as object) });
    return { count: (await selectRecipes(db, req.user.id, o)).length };
  });

  // HTML preview of the first pages (no Chromium needed): rendered by the browser itself
  app.post('/api/diaries/preview', async (req, reply) => {
    const o = clean(req.body);
    const { html } = await buildDiaryHtml(db, req.user.id, o, req.user.name || req.user.username, true, 6);
    reply.type('text/html').send(html);
  });

  app.post('/api/diaries', async (req) => {
    const o = clean(req.body);
    const count = (await selectRecipes(db, req.user.id, o)).length;
    if (!count) throw bad('No recipes match these choices.');
    if (busy >= 1) throw bad('Another diary is being made. Try again in a minute.');
    const title = o.title || `${req.user.name || req.user.username}'s Recipe Diary`;
    const d = await db.one<{ id: number }>(`INSERT INTO diaries (owner_id, title, style, options, status, progress) VALUES ($1,$2,$3,$4,'running','Laying out pages') RETURNING id`, [req.user.id, title, o.style, JSON.stringify(o)]);
    const user = req.user;
    busy++;
    (async () => {
      try {
        const { html } = await buildDiaryHtml(db, user.id, o, user.name || user.username);
        await db.query(`UPDATE diaries SET progress = 'Printing the PDF' WHERE id = $1`, [d!.id]);
        const out = path.join(dir, `${d!.id}.pdf`);
        const pages = await renderPdf(html, out, o.page_size);
        await db.query(`UPDATE diaries SET status = 'done', pages = $1, pdf_path = $2, progress = NULL WHERE id = $3`, [pages, out, d!.id]);
      } catch (e: any) {
        console.error('diary failed', e);
        await db.query(`UPDATE diaries SET status = 'failed', progress = $1 WHERE id = $2`, [String(e.message ?? e).slice(0, 300), d!.id]);
      } finally { busy--; }
    })();
    return { id: d!.id, count };
  });

  app.get('/api/diaries/:id', async (req) => {
    const d = await db.one('SELECT id, title, style, status, pages, progress, options, created_at FROM diaries WHERE id = $1 AND owner_id = $2', [(req.params as any).id, req.user.id]);
    if (!d) throw notFound();
    return d;
  });

  app.get('/api/diaries/:id/pdf', async (req, reply) => {
    const d = await db.one('SELECT title, pdf_path FROM diaries WHERE id = $1 AND owner_id = $2 AND status = $3', [(req.params as any).id, req.user.id, 'done']);
    if (!d?.pdf_path || !fs.existsSync(d.pdf_path)) throw notFound();
    const name = d.title.replace(/[^\w\- ]+/g, '').trim() || 'Recipe Diary';
    reply.header('Content-Type', 'application/pdf').header('Content-Disposition', `${(req.query as any).download ? 'attachment' : 'inline'}; filename="${name}.pdf"`);
    return reply.send(fs.createReadStream(d.pdf_path));
  });

  app.delete('/api/diaries/:id', async (req) => {
    const d = await db.one('DELETE FROM diaries WHERE id = $1 AND owner_id = $2 RETURNING pdf_path', [(req.params as any).id, req.user.id]);
    if (d?.pdf_path) fs.rmSync(d.pdf_path, { force: true });
    return { ok: true };
  });

  // fonts for the HTML preview
  app.get('/api/diary-assets/fonts/*', async (req, reply) => {
    const rel = String((req.params as any)['*']).replace(/\.\./g, '');
    const f = path.join(ROOT, 'node_modules', '@fontsource', rel);
    if (!fs.existsSync(f)) throw notFound();
    reply.header('Content-Type', 'font/woff2').header('Cache-Control', 'public, max-age=31536000');
    return reply.send(fs.createReadStream(f));
  });
}
