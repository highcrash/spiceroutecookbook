// Quick add: text and photos -> draft (rules first, AI for photos / unclear text) -> review -> save.
import fs from 'node:fs';
import path from 'node:path';
import type { FastifyInstance } from 'fastify';
import type { Db } from '../db.ts';
import { config } from '../config.ts';
import { readText, rulesConfident, aiDraftToDraft, DRAFT_SCHEMA, DRAFT_SYSTEM, FIND_SYSTEM, looksLikeDishName, knownListsPrompt, stepTimers, type DraftRecipe, type Draft } from '../lib/reader.ts';
import { callAI, AiUnavailable, aiStatus, type AiImage } from '../lib/ai.ts';
import { saveRecipe, type LineIn } from '../lib/recipes.ts';
import { invalidateMatcher } from '../lib/matcher.ts';
import { parseLine } from '../lib/parse.ts';
import { norm } from '../lib/text.ts';
import { refreshCache } from './recipes.ts';
import { notFound, bad } from '../app.ts';

async function photoImages(db: Db, ownerId: number, ids: number[]): Promise<AiImage[]> {
  const out: AiImage[] = [];
  for (const id of ids) {
    const p = await db.one('SELECT path, kind FROM photos WHERE id = $1 AND owner_id = $2', [id, ownerId]);
    if (!p) continue;
    const jpg = path.join(config.uploadDir, `${p.path}_orig.jpg`), webp = path.join(config.uploadDir, `${p.path}.webp`);
    if (fs.existsSync(jpg)) out.push({ mediaType: 'image/jpeg', data: (await fs.promises.readFile(jpg)).toString('base64') });
    else if (fs.existsSync(webp)) out.push({ mediaType: 'image/webp', data: (await fs.promises.readFile(webp)).toString('base64') });
  }
  return out;
}

async function runImport(db: Db, jobId: number, ownerId: number, text: string, photoIds: number[], escalate = false, mode = 'read') {
  const log: string[] = [];
  const setJob = (status: string, draft: Draft | null, error: string | null = null) => db.query('UPDATE import_jobs SET status = $1, draft = $2, error = $3, log = $4 WHERE id = $5', [status, draft ? JSON.stringify(draft) : null, error, JSON.stringify(log), jobId]);
  try {
    await db.query(`UPDATE import_jobs SET status = 'reading' WHERE id = $1`, [jobId]);
    if (mode === 'find') {
      // only a dish name: AI writes a recipe to start from (the cook reviews and changes it before saving)
      try {
        const r = await callAI(db, { job: 'PARSE_TEXT', userId: ownerId, system: FIND_SYSTEM, text: `Dish: ${text.trim()}\n\n${await knownListsPrompt(db)}`, schema: DRAFT_SCHEMA, maxTokens: 8000, escalate });
        log.push(`find: ${r.connection} ($${r.costUsd.toFixed(4)})`);
        const recipes = (await aiDraftToDraft(db, ownerId, r.data)).slice(0, 1);
        if (!recipes.length) return setJob('failed', null, `No recipe found for “${text.trim()}”. Check the name, or write the recipe yourself.`);
        return setJob('ready', { recipes, method: 'ai', mode: 'find', ai: { connection: r.connection, model: r.model, costUsd: r.costUsd }, warnings: ['Written by AI as a starting point. Check the amounts and add, change or remove anything before you save.'] });
      } catch (e: any) {
        log.push(`find failed: ${e.message}`);
        return setJob('failed', null, e instanceof AiUnavailable ? e.message : `Could not find a recipe: ${e.message}`);
      }
    }
    let rules: Draft | null = text.trim() ? await readText(db, ownerId, text) : null;
    if (rules) log.push(`rules: ${rules.recipes.length} recipe(s), confident=${rulesConfident(rules)}`);
    if (rules && rulesConfident(rules) && !photoIds.length && !escalate) return setJob('ready', rules);
    const images = await photoImages(db, ownerId, photoIds);
    try {
      const prompt = [images.length ? `There are ${images.length} photo(s), pages 1–${images.length} in order. Some may be photos of the finished dish rather than notes: ignore those for text.` : '', text.trim() ? `Typed text from the cook:\n"""\n${text.trim()}\n"""` : ''].filter(Boolean).join('\n\n');
      const r = await callAI(db, { job: images.length ? 'READ_PHOTO' : 'PARSE_TEXT', userId: ownerId, system: DRAFT_SYSTEM, text: `${prompt || 'Read the recipe(s).'}\n\n${await knownListsPrompt(db)}`, images, schema: DRAFT_SCHEMA, maxTokens: 16000, escalate });
      log.push(`ai: ${r.connection} ($${r.costUsd.toFixed(4)})`);
      const recipes = await aiDraftToDraft(db, ownerId, r.data);
      if (!recipes.length && rules) return setJob('ready', { ...rules, warnings: ['AI found no recipe; showing what the rules read.'] });
      return setJob('ready', { recipes, method: rules ? 'rules+ai' : 'ai', ai: { connection: r.connection, model: r.model, costUsd: r.costUsd }, warnings: [] });
    } catch (e: any) {
      log.push(`ai unavailable: ${e.message}`);
      if (rules && rules.recipes.length) return setJob('ready', { ...rules, warnings: [e instanceof AiUnavailable ? e.message : 'AI could not help this time; check the lines below.'] });
      return setJob('failed', null, e instanceof AiUnavailable ? e.message : `Could not read this: ${e.message}`);
    }
  } catch (e: any) {
    log.push(String(e?.stack || e));
    await setJob('failed', null, 'Something went wrong while reading. Try again or type it in.');
  }
}

export default async function (app: FastifyInstance) {
  const db = app.db;
  app.get('/api/ai/status', async () => aiStatus(db));
  app.post('/api/imports', async (req) => {
    const b = req.body as { text?: string; photo_ids?: number[]; mode?: string };
    if (!b.text?.trim() && !b.photo_ids?.length) throw bad('Write a recipe or add a photo first.');
    const mode = b.mode === 'find' || (b.mode == null && !b.photo_ids?.length && looksLikeDishName(b.text ?? '')) ? 'find' : 'read';
    if (mode === 'find' && !b.text?.trim()) throw bad('Type the name of a dish to find.');
    const photos = mode === 'find' ? [] : b.photo_ids ?? [];
    const job = await db.one<{ id: number }>('INSERT INTO import_jobs (owner_id, text, photo_ids, mode) VALUES ($1, $2, $3, $4) RETURNING id', [req.user.id, b.text ?? '', photos, mode]);
    if (photos.length) await db.query(`UPDATE photos SET import_id = $1, kind = 'scan' WHERE id = ANY($2) AND owner_id = $3 AND kind <> 'dish'`, [job!.id, photos, req.user.id]);
    void runImport(db, job!.id, req.user.id, b.text ?? '', photos, false, mode);
    return { id: job!.id };
  });
  app.post('/api/imports/:id/retry', async (req) => {
    const id = Number((req.params as any).id);
    const j = await db.one('SELECT * FROM import_jobs WHERE id = $1 AND owner_id = $2', [id, req.user.id]);
    if (!j) throw notFound();
    void runImport(db, id, req.user.id, j.text ?? '', j.photo_ids ?? [], true, j.mode ?? 'read');
    return { id };
  });
  app.get('/api/imports/:id', async (req) => {
    const j = await db.one('SELECT id, status, mode, draft, error, photo_ids, created_at FROM import_jobs WHERE id = $1 AND owner_id = $2', [Number((req.params as any).id), req.user.id]);
    if (!j) throw notFound();
    if (typeof j.draft === 'string') j.draft = JSON.parse(j.draft);
    return j;
  });
  app.post('/api/imports/:id/confirm', async (req) => {
    const id = Number((req.params as any).id);
    const j = await db.one('SELECT * FROM import_jobs WHERE id = $1 AND owner_id = $2', [id, req.user.id]);
    if (!j) throw notFound();
    const { recipes, cover_photo_ids } = req.body as { recipes: (DraftRecipe & { photo_ids?: number[] })[]; cover_photo_ids?: (number | null)[] };
    const ids: number[] = [];
    const placeholders = new Map<string, number>();
    for (const [k, r] of recipes.entries()) {
      const lines: LineIn[] = [];
      for (const l of r.lines) {
        let sub = l.sub_recipe_id;
        if (!sub && l.new_sub_recipe && !l.ingredient_id) {
          const key = norm(l.new_sub_recipe);
          sub = placeholders.get(key) ?? (await db.one<{ id: number }>('SELECT id FROM recipes WHERE owner_id = $1 AND lower(title) = lower($2)', [req.user.id, l.new_sub_recipe]))?.id ?? null;
          if (!sub) {
            const saved = recipes.findIndex((x) => norm(x.title) === key);
            if (saved < 0) {
              sub = await saveRecipe(db, req.user.id, { title: l.new_sub_recipe, yield_kind: 'quantity', yield_qty: 1, yield_unit: /stock|broth|sauce/i.test(l.new_sub_recipe) ? 'L' : 'g', is_placeholder: true, lines: [], steps: [] });
              placeholders.set(key, sub);
            }
          }
        }
        lines.push({ group: l.group, raw: l.raw, ingredient_id: sub ? null : l.ingredient_id, sub_recipe_id: sub ?? null, name: l.ingredient_id ? null : l.display || l.name, qty_lo: l.qty_lo, qty_hi: l.qty_hi, unit: l.unit, kind: l.kind, prep: l.prep, note: l.note, ratio_pct: l.ratio_pct });
        // learning (SRD §8.4): the cook's own word for a confirmed ingredient
        if (l.ingredient_id) {
          const word = norm(parseLine(l.raw).name || l.name);
          if (word && word.length <= 32 && word.split(' ').length <= 4) await db.query(`INSERT INTO ingredient_aliases (alias_norm, ingredient_id, source) VALUES ($1, $2, 'learned') ON CONFLICT DO NOTHING`, [word, l.ingredient_id]);
        }
      }
      const photoIds = (r.photo_ids ?? j.photo_ids ?? []) as number[];
      const rid = await saveRecipe(db, req.user.id, { title: r.title, title_bn: r.title_bn, yield_kind: r.yield_kind, yield_qty: r.yield_qty, yield_unit: r.yield_unit, story: r.story, cuisine: r.cuisine, source: r.source, labels: r.labels,
        lines, steps: stepTimers(r.steps), photo_ids: photoIds, cover_photo_id: cover_photo_ids?.[k] ?? null });
      placeholders.set(norm(r.title), rid);
      ids.push(rid);
    }
    // a recipe in this batch used by another one in it ("uses Seafood Stock" written in the same note)
    for (const [k, r] of recipes.entries()) {
      const pending = r.lines.filter((l) => !l.sub_recipe_id && l.new_sub_recipe && placeholders.has(norm(l.new_sub_recipe)) && placeholders.get(norm(l.new_sub_recipe)) !== ids[k]);
      for (const l of pending) await db.query('UPDATE recipe_lines SET sub_recipe_id = $1, ingredient_id = NULL WHERE recipe_id = $2 AND raw = $3', [placeholders.get(norm(l.new_sub_recipe!)), ids[k], l.raw]);
    }
    invalidateMatcher();
    for (const rid of ids) await refreshCache(db, req.user.id, rid);
    await db.query(`UPDATE import_jobs SET status = 'saved' WHERE id = $1`, [id]);
    return { ids };
  });
}
