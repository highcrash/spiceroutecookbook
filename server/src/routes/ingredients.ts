import type { FastifyInstance } from 'fastify';
import { getMatcher, invalidateMatcher } from '../lib/matcher.ts';
import { parseLine, splitItems } from '../lib/parse.ts';
import { norm, slug } from '../lib/text.ts';
import { notFound, bad } from '../app.ts';
import { aiFillIngredient } from '../lib/ingredient-ai.ts';
import { candidateProducts } from '../lib/products.ts';

export default async function (app: FastifyInstance) {
  const db = app.db;
  app.get('/api/ingredients', async (req) => {
    const { q, limit } = req.query as { q?: string; limit?: string };
    const m = await getMatcher(db);
    if (q && q.trim()) return { items: m.suggest(q, Math.min(Number(limit) || 10, 40)) };
    return { items: await db.query(`SELECT i.id, i.name_en, i.name_banglish, i.name_bn, i.category, i.price_per_base, i.price_base,
      (SELECT count(DISTINCT rl.recipe_id)::int FROM recipe_lines rl JOIN recipes r ON r.id = rl.recipe_id WHERE rl.ingredient_id = i.id AND r.owner_id = $1) AS used
      FROM ingredients i ORDER BY i.name_en`, [req.user.id]) };
  });
  app.get('/api/ingredients/:id', async (req) => {
    const { id } = req.params as { id: string };
    const ing = await db.one('SELECT * FROM ingredients WHERE id = $1', [id]);
    if (!ing) throw notFound('Ingredient not found.');
    ing.aliases = (await db.query(`SELECT alias_norm, source FROM ingredient_aliases WHERE ingredient_id = $1 AND (source <> 'seed' OR length(alias_norm) <= 14) ORDER BY source DESC, length(alias_norm) LIMIT 24`, [id]));
    ing.price_history = await db.query('SELECT price_per_base, price_base, source, note, at FROM price_history WHERE ingredient_id = $1 ORDER BY at DESC LIMIT 30', [id]);
    ing.links = await db.query('SELECT id, url, note, created_at FROM ingredient_links WHERE ingredient_id = $1 AND (owner_id = $2 OR owner_id IS NULL) ORDER BY id DESC', [id, req.user.id]);
    ing.products = await db.query('SELECT p.id, p.store, p.name, p.price, p.size_qty, p.size_unit, p.url, p.in_stock, ip.pinned FROM ingredient_products ip JOIN products p ON p.id = ip.product_id WHERE ip.ingredient_id = $1 ORDER BY ip.pinned DESC, p.in_stock DESC, p.price LIMIT 12', [id]);
    ing.used_in = await db.query(`SELECT r.id, r.title, rl.qty_lo, rl.qty_hi, rl.unit, rl.kind, r.yield_qty, r.yield_kind FROM recipe_lines rl JOIN recipes r ON r.id = rl.recipe_id WHERE rl.ingredient_id = $1 AND r.owner_id = $2 ORDER BY r.title`, [id, req.user.id]);
    return ing;
  });
  app.post('/api/ingredients', async (req) => {
    const b = req.body as any;
    if (!b?.name_en?.trim()) throw bad('Give the ingredient a name.');
    // supermarket prices keep updating with "Update prices"; a typed (or AI-estimated) price stays as set
    const priceSource = b.price_per_base == null ? null : b.price_source === 'supermarket' ? 'supermarket' : 'manual';
    let id = slug(b.name_en);
    if (await db.one('SELECT 1 FROM ingredients WHERE id = $1', [id])) id = `${id}_${Date.now().toString(36).slice(-4)}`;
    await db.query(`INSERT INTO ingredients (id, name_en, name_bn, name_banglish, category, default_prep_unit, piece_weight_g, price_per_base, price_base, price_source, price_url, price_note, price_at,
      kcal_100g, protein_100g, carbs_100g, fat_100g, fibre_100g, sugar_100g, sodium_mg_100g, nutrition_source, created_by)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12, CASE WHEN $8::real IS NULL THEN NULL ELSE now() END, $13,$14,$15,$16,$17,$18,$19,$20,$21)`,
      [id, b.name_en.trim(), b.name_bn || null, b.name_banglish || null, b.category || 'other', b.default_prep_unit || 'g', b.piece_weight_g ?? null,
       b.price_per_base ?? null, b.price_base || 'kg', priceSource, b.price_url || null, b.price_note || null,
       b.kcal_100g ?? null, b.protein_100g ?? null, b.carbs_100g ?? null, b.fat_100g ?? null, b.fibre_100g ?? null, b.sugar_100g ?? null, b.sodium_mg_100g ?? null,
       b.kcal_100g != null ? (b.nutrition_source || 'label') : null, req.user.id]);
    for (const a of [b.name_en, b.name_banglish, b.name_bn, ...(b.aliases || [])].filter(Boolean)) await db.query(`INSERT INTO ingredient_aliases (alias_norm, ingredient_id, source) VALUES ($1, $2, 'user') ON CONFLICT DO NOTHING`, [norm(a), id]);
    if (b.price_per_base != null) await db.query(`INSERT INTO price_history (ingredient_id, price_per_base, price_base, source, note) VALUES ($1,$2,$3,$4,$5)`, [id, b.price_per_base, b.price_base || 'kg', priceSource, b.price_note || null]);
    if (priceSource === 'supermarket') for (const p of (await candidateProducts(db, { name_en: b.name_en, name_banglish: b.name_banglish, category: b.category })).slice(0, 12))
      await db.query('INSERT INTO ingredient_products (ingredient_id, product_id, score) VALUES ($1, $2, 1) ON CONFLICT DO NOTHING', [id, p.id]);
    if (b.price_url || b.price_note) await db.query('INSERT INTO ingredient_links (ingredient_id, owner_id, url, note) VALUES ($1,$2,$3,$4)', [id, req.user.id, b.price_url || null, b.price_note || null]);
    invalidateMatcher();
    return { id };
  });
  app.put('/api/ingredients/:id', async (req) => {
    const { id } = req.params as { id: string };
    const b = req.body as any;
    const cur = await db.one('SELECT * FROM ingredients WHERE id = $1', [id]);
    if (!cur) throw notFound();
    const fields = ['name_en', 'name_bn', 'name_banglish', 'category', 'default_prep_unit', 'piece_weight_g', 'edible_pct', 'g_per_tsp', 'g_per_cup', 'kcal_100g', 'protein_100g', 'carbs_100g', 'fat_100g', 'fibre_100g', 'sugar_100g', 'sodium_mg_100g'];
    const sets: string[] = [], vals: unknown[] = [];
    for (const f of fields) if (f in b) { vals.push(b[f]); sets.push(`${f} = $${vals.length}`); }
    if ('price_per_base' in b && b.price_per_base != null) {
      vals.push(b.price_per_base); sets.push(`price_per_base = $${vals.length}`);
      vals.push(b.price_base || cur.price_base); sets.push(`price_base = $${vals.length}`);
      sets.push(`price_source = 'manual'`, 'price_at = now()');
      await db.query(`INSERT INTO price_history (ingredient_id, price_per_base, price_base, source, note) VALUES ($1,$2,$3,'manual',$4)`, [id, b.price_per_base, b.price_base || cur.price_base, b.price_note || null]);
    }
    if (sets.length) { vals.push(id); await db.query(`UPDATE ingredients SET ${sets.join(', ')}, updated_at = now() WHERE id = $${vals.length}`, vals); }
    for (const a of (b.aliases || [])) await db.query(`INSERT INTO ingredient_aliases (alias_norm, ingredient_id, source) VALUES ($1, $2, 'user') ON CONFLICT DO NOTHING`, [norm(a), id]);
    invalidateMatcher();
    return { ok: true };
  });
  app.post('/api/ingredients/:id/links', async (req) => {
    const { id } = req.params as { id: string };
    const { url, note } = req.body as { url?: string; note?: string };
    if (!url && !note) throw bad('Add a link or a note.');
    if (url && !/^https?:\/\//i.test(url)) throw bad('Links must start with http:// or https://');
    await db.query('INSERT INTO ingredient_links (ingredient_id, owner_id, url, note) VALUES ($1,$2,$3,$4)', [id, req.user.id, url || null, note || null]);
    return { ok: true };
  });
  app.post('/api/ingredients/:id/pin/:pid', async (req) => {
    const { id, pid } = req.params as { id: string; pid: string };
    await db.query('UPDATE ingredient_products SET pinned = false WHERE ingredient_id = $1', [id]);
    await db.query('INSERT INTO ingredient_products (ingredient_id, product_id, pinned) VALUES ($1, $2, true) ON CONFLICT (ingredient_id, product_id) DO UPDATE SET pinned = true', [id, Number(pid)]);
    return { ok: true };
  });
  app.post('/api/ingredients/ai-fill', async (req) => aiFillIngredient(db, req.user.id, String((req.body as any)?.name ?? '')));
  // parse + match a typed line or a pasted ingredient paragraph (manual entry helper)
  app.post('/api/parse/lines', async (req) => {
    const { text } = req.body as { text: string };
    const m = await getMatcher(db);
    return { items: splitItems(text || '').map((s) => { const p = parseLine(s); const hit = p.name ? m.match(p.name) : null; return { ...p, match: hit ? { ...hit, ingredient: m.ingredients.get(hit.id) } : null }; }) };
  });
}
