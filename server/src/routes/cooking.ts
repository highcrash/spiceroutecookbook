// Cook lists, shopping lists, batch prep (SRD §5.9–5.11).
import type { FastifyInstance } from 'fastify';
import { loadList, aggregate, listCost, prepPlan } from '../lib/cooklists.ts';
import { notFound, bad } from '../app.ts';
import { suggestNutrition } from '../lib/nutrition.ts';

export default async function (app: FastifyInstance) {
  const db = app.db;
  const own = async (userId: number, id: number) => { const l = await db.one('SELECT * FROM cook_lists WHERE id = $1 AND owner_id = $2', [id, userId]); if (!l) throw notFound('Cook list not found.'); return l; };
  const ownShop = async (userId: number, id: number) => { const l = await db.one('SELECT * FROM shopping_lists WHERE id = $1 AND owner_id = $2', [id, userId]); if (!l) throw notFound('Shopping list not found.'); return l; };

  // ---- cook lists
  app.get('/api/cook-lists', async (req) => ({ items: await db.query(`SELECT c.*, (SELECT count(*)::int FROM cook_list_items i WHERE i.cook_list_id = c.id) AS recipes,
      (SELECT array_agg(r.title ORDER BY i.sort, i.id) FROM cook_list_items i JOIN recipes r ON r.id = i.recipe_id WHERE i.cook_list_id = c.id) AS titles
    FROM cook_lists c WHERE c.owner_id = $1 ORDER BY (c.status = 'done'), c.date NULLS LAST, c.id DESC`, [req.user.id]) }));
  app.get('/api/cook-lists/upcoming', async (req) => ({ item: await db.one(`SELECT c.id, c.name, c.date, c.guests, (SELECT count(*)::int FROM cook_list_items i WHERE i.cook_list_id = c.id) AS recipes,
      s.shop_date, s.id AS shop_list_id FROM cook_lists c LEFT JOIN shopping_lists s ON s.cook_list_id = c.id AND s.status = 'open'
    WHERE c.owner_id = $1 AND c.status <> 'done' AND (c.date IS NULL OR c.date >= current_date) ORDER BY c.date NULLS LAST, c.id DESC LIMIT 1`, [req.user.id]) }));
  app.post('/api/cook-lists', async (req) => {
    const b = req.body as { name: string; date?: string | null; guests?: number; recipe_id?: number; servings?: number };
    if (!b.name?.trim()) throw bad('Give the cook list a name.');
    const l = await db.one<{ id: number }>('INSERT INTO cook_lists (owner_id, name, date, guests) VALUES ($1, $2, $3, $4) RETURNING id', [req.user.id, b.name.trim(), b.date || null, b.guests || 4]);
    if (b.recipe_id) await db.query('INSERT INTO cook_list_items (cook_list_id, recipe_id, servings) SELECT $1, id, $3 FROM recipes WHERE id = $2 AND owner_id = $4', [l!.id, b.recipe_id, b.servings || b.guests || 4, req.user.id]);
    return { id: l!.id };
  });
  app.get('/api/cook-lists/:id', async (req) => {
    const l = await loadList(db, req.user.id, Number((req.params as any).id));
    if (!l) throw notFound('Cook list not found.');
    l.shopping = await db.query('SELECT id, name, shop_date, status FROM shopping_lists WHERE cook_list_id = $1 ORDER BY id DESC', [l.id]);
    return l;
  });
  app.put('/api/cook-lists/:id', async (req) => {
    const id = Number((req.params as any).id); await own(req.user.id, id);
    const b = req.body as any;
    const sets: string[] = [], vals: unknown[] = [];
    for (const f of ['name', 'date', 'guests', 'status', 'notes']) if (f in b) { vals.push(b[f] === '' ? null : b[f]); sets.push(`${f} = $${vals.length}`); }
    if (sets.length) { vals.push(id); await db.query(`UPDATE cook_lists SET ${sets.join(', ')} WHERE id = $${vals.length}`, vals); }
    // changing guests resets recipes that still had the old guest count
    if ('guests' in b && b.old_guests) await db.query('UPDATE cook_list_items SET servings = $1 WHERE cook_list_id = $2 AND servings = $3', [b.guests, id, b.old_guests]);
    return { ok: true };
  });
  app.delete('/api/cook-lists/:id', async (req) => { const id = Number((req.params as any).id); await own(req.user.id, id); await db.query('DELETE FROM cook_lists WHERE id = $1', [id]); return { ok: true }; });
  app.post('/api/cook-lists/:id/duplicate', async (req) => {
    const id = Number((req.params as any).id); const l = await own(req.user.id, id);
    const n = await db.one<{ id: number }>('INSERT INTO cook_lists (owner_id, name, guests) VALUES ($1, $2, $3) RETURNING id', [req.user.id, `${l.name} (copy)`, l.guests]);
    await db.query('INSERT INTO cook_list_items (cook_list_id, recipe_id, servings, variant_option_ids, sort) SELECT $1, recipe_id, servings, variant_option_ids, sort FROM cook_list_items WHERE cook_list_id = $2', [n!.id, id]);
    return { id: n!.id };
  });
  app.post('/api/cook-lists/:id/items', async (req) => {
    const id = Number((req.params as any).id); const l = await own(req.user.id, id);
    const { recipe_id, servings } = req.body as { recipe_id: number; servings?: number };
    const r = await db.one('SELECT id, yield_kind, yield_qty FROM recipes WHERE id = $1 AND owner_id = $2', [recipe_id, req.user.id]);
    if (!r) throw notFound('Recipe not found.');
    const exists = await db.one('SELECT id FROM cook_list_items WHERE cook_list_id = $1 AND recipe_id = $2', [id, recipe_id]);
    if (exists) { if (servings) await db.query('UPDATE cook_list_items SET servings = $1 WHERE id = $2', [servings, exists.id]); return { id: exists.id, existed: true }; }
    const sort = (await db.one<{ n: number }>('SELECT coalesce(max(sort), -1)::int + 1 AS n FROM cook_list_items WHERE cook_list_id = $1', [id]))!.n;
    const s = servings || (r.yield_kind === 'quantity' ? r.yield_qty : l.guests);
    const it = await db.one<{ id: number }>('INSERT INTO cook_list_items (cook_list_id, recipe_id, servings, sort) VALUES ($1, $2, $3, $4) RETURNING id', [id, recipe_id, s, sort]);
    return { id: it!.id };
  });
  app.put('/api/cook-lists/:id/items/:item', async (req) => {
    const { id, item } = req.params as any; await own(req.user.id, Number(id));
    const b = req.body as { servings?: number; in_batch?: boolean };
    if (b.servings != null) { if (!(b.servings > 0)) throw bad('Servings must be more than 0.'); await db.query('UPDATE cook_list_items SET servings = $1 WHERE id = $2 AND cook_list_id = $3', [b.servings, Number(item), Number(id)]); }
    if (b.in_batch != null) await db.query('UPDATE cook_list_items SET in_batch = $1 WHERE id = $2 AND cook_list_id = $3', [b.in_batch, Number(item), Number(id)]);
    return { ok: true };
  });
  app.delete('/api/cook-lists/:id/items/:item', async (req) => {
    const { id, item } = req.params as any; await own(req.user.id, Number(id));
    await db.query('DELETE FROM cook_list_items WHERE id = $1 AND cook_list_id = $2', [Number(item), Number(id)]);
    return { ok: true };
  });
  app.get('/api/cook-lists/:id/ingredients', async (req) => {
    const a = await aggregate(db, req.user.id, Number((req.params as any).id));
    if (!a) throw notFound();
    return { rows: a.rows, unconverted: a.unconverted, items: a.items.map((i: any) => ({ id: i.id, title: i.title })) };
  });
  app.put('/api/cook-lists/:id/pantry', async (req) => {
    const id = Number((req.params as any).id); await own(req.user.id, id);
    const { ingredient_id, in_pantry } = req.body as { ingredient_id: string; in_pantry: boolean };
    if (in_pantry) await db.query('INSERT INTO cook_list_pantry (cook_list_id, ingredient_id) VALUES ($1, $2) ON CONFLICT DO NOTHING', [id, ingredient_id]);
    else await db.query('DELETE FROM cook_list_pantry WHERE cook_list_id = $1 AND ingredient_id = $2', [id, ingredient_id]);
    return { ok: true };
  });
  app.get('/api/cook-lists/:id/cost', async (req) => {
    const c = await listCost(db, req.user.id, Number((req.params as any).id));
    if (!c) throw notFound();
    return c;
  });
  app.post('/api/cook-lists/:id/shopping', async (req) => {
    const id = Number((req.params as any).id); const l = await own(req.user.id, id);
    const { shop_date } = (req.body ?? {}) as { shop_date?: string };
    const a = await aggregate(db, req.user.id, id);
    const rows = a!.rows.filter((r) => !r.in_pantry && r.ingredient_id !== 'water');
    if (!rows.length && !a!.unconverted.length) throw bad('Nothing to buy: everything is ticked as already in the pantry.');
    const prev = await db.one('SELECT id FROM shopping_lists WHERE cook_list_id = $1 AND status = $2', [id, 'open']);
    const listId = prev?.id ?? (await db.one<{ id: number }>('INSERT INTO shopping_lists (owner_id, name, cook_list_id, shop_date) VALUES ($1, $2, $3, $4) RETURNING id', [req.user.id, l.name, id, shop_date || null]))!.id;
    if (prev) await db.query('DELETE FROM shopping_items WHERE list_id = $1 AND NOT done', [listId]);
    if (shop_date) await db.query('UPDATE shopping_lists SET shop_date = $1 WHERE id = $2', [shop_date, listId]);
    const have = new Set((await db.query('SELECT ingredient_id FROM shopping_items WHERE list_id = $1 AND done', [listId])).map((r) => r.ingredient_id));
    let sort = 0;
    for (const r of rows) if (!have.has(r.ingredient_id)) await db.query('INSERT INTO shopping_items (list_id, ingredient_id, text, qty, unit, est_price, sort) VALUES ($1,$2,$3,$4,$5,$6,$7)', [listId, r.ingredient_id, r.name, r.buy.qty, r.buy.unit, r.est_price, sort++]);
    for (const u of a!.unconverted) await db.query('INSERT INTO shopping_items (list_id, text, sort) VALUES ($1, $2, $3)', [listId, `${u.text} (${u.recipe})`, sort++]);
    await db.query(`UPDATE cook_lists SET status = 'shopping' WHERE id = $1 AND status = 'planned'`, [id]);
    return { id: listId };
  });
  app.get('/api/cook-lists/:id/prep', async (req) => {
    const { items } = req.query as { items?: string };
    const p = await prepPlan(db, req.user.id, Number((req.params as any).id), items ? items.split(',').map(Number) : undefined);
    if (!p) throw notFound();
    return { tasks: p.tasks, items: p.items.map((i: any) => ({ id: i.id, title: i.title, servings: i.servings, recipe_id: i.recipe_id })) };
  });
  app.put('/api/cook-lists/:id/prep', async (req) => {
    const id = Number((req.params as any).id); await own(req.user.id, id);
    const { key, done } = req.body as { key: string; done: boolean };
    if (done) await db.query('INSERT INTO prep_done (cook_list_id, task_key) VALUES ($1, $2) ON CONFLICT DO NOTHING', [id, key]);
    else await db.query('DELETE FROM prep_done WHERE cook_list_id = $1 AND task_key = $2', [id, key]);
    return { ok: true };
  });
  app.post('/api/cook-lists/:id/done', async (req) => {
    const id = Number((req.params as any).id); const l = await own(req.user.id, id);
    const items = await db.query('SELECT recipe_id, servings FROM cook_list_items WHERE cook_list_id = $1', [id]);
    for (const it of items) { await db.query('INSERT INTO cook_history (owner_id, recipe_id, cooked_on, servings, cook_list_id) VALUES ($1, $2, coalesce($3::date, current_date), $4, $5)', [req.user.id, it.recipe_id, l.date, it.servings, id]); await db.query('UPDATE recipes SET cooked_count = cooked_count + 1 WHERE id = $1', [it.recipe_id]); }
    await db.query(`UPDATE cook_lists SET status = 'done' WHERE id = $1`, [id]);
    return { ok: true };
  });

  // ---- shopping
  app.get('/api/shopping', async (req) => ({ items: await db.query(`SELECT s.*, (SELECT count(*)::int FROM shopping_items i WHERE i.list_id = s.id) AS total, (SELECT count(*)::int FROM shopping_items i WHERE i.list_id = s.id AND i.done) AS got,
      (SELECT coalesce(sum(coalesce(i.actual_price, i.est_price)), 0)::float FROM shopping_items i WHERE i.list_id = s.id) AS amount
    FROM shopping_lists s WHERE s.owner_id = $1 ORDER BY (s.status = 'done'), s.shop_date NULLS LAST, s.id DESC LIMIT 100`, [req.user.id]) }));
  app.get('/api/shopping/due', async (req) => ({ items: await db.query(`SELECT id, name, shop_date FROM shopping_lists WHERE owner_id = $1 AND status = 'open' AND shop_date IS NOT NULL AND shop_date <= current_date + 1 ORDER BY shop_date`, [req.user.id]) }));
  app.post('/api/shopping', async (req) => {
    const { name, shop_date } = req.body as { name: string; shop_date?: string };
    const s = await db.one<{ id: number }>('INSERT INTO shopping_lists (owner_id, name, shop_date) VALUES ($1, $2, $3) RETURNING id', [req.user.id, name?.trim() || 'Shopping', shop_date || null]);
    return { id: s!.id };
  });
  app.get('/api/shopping/:id', async (req) => {
    const s = await ownShop(req.user.id, Number((req.params as any).id));
    s.items = await db.query(`SELECT i.*, g.name_banglish, g.category, g.price_base FROM shopping_items i LEFT JOIN ingredients g ON g.id = i.ingredient_id WHERE i.list_id = $1 ORDER BY i.done, i.sort, i.id`, [s.id]);
    return s;
  });
  app.put('/api/shopping/:id', async (req) => {
    const id = Number((req.params as any).id); await ownShop(req.user.id, id);
    const b = req.body as any;
    const sets: string[] = [], vals: unknown[] = [];
    for (const f of ['name', 'shop_date', 'remind']) if (f in b) { vals.push(b[f] === '' ? null : b[f]); sets.push(`${f} = $${vals.length}`); }
    if (sets.length) { vals.push(id); await db.query(`UPDATE shopping_lists SET ${sets.join(', ')} WHERE id = $${vals.length}`, vals); }
    return { ok: true };
  });
  app.delete('/api/shopping/:id', async (req) => { const id = Number((req.params as any).id); await ownShop(req.user.id, id); await db.query('DELETE FROM shopping_lists WHERE id = $1', [id]); return { ok: true }; });
  app.post('/api/shopping/:id/items', async (req) => {
    const id = Number((req.params as any).id); await ownShop(req.user.id, id);
    const { text, ingredient_id, qty, unit } = req.body as any;
    if (!text?.trim()) throw bad('What do you need to buy?');
    const r = await db.one<{ id: number }>('INSERT INTO shopping_items (list_id, ingredient_id, text, qty, unit, sort) VALUES ($1,$2,$3,$4,$5, 1000) RETURNING id', [id, ingredient_id || null, text.trim(), qty ?? null, unit ?? null]);
    return { id: r!.id };
  });
  app.put('/api/shopping/:id/items/:item', async (req) => {
    const { id, item } = req.params as any; await ownShop(req.user.id, Number(id));
    const b = req.body as any;
    const sets: string[] = [], vals: unknown[] = [];
    for (const f of ['done', 'actual_price', 'qty', 'unit', 'text']) if (f in b) { vals.push(b[f] === '' ? null : b[f]); sets.push(`${f} = $${vals.length}`); }
    if (sets.length) { vals.push(Number(item), Number(id)); await db.query(`UPDATE shopping_items SET ${sets.join(', ')} WHERE id = $${vals.length - 1} AND list_id = $${vals.length}`, vals); }
    return { ok: true };
  });
  app.delete('/api/shopping/:id/items/:item', async (req) => {
    const { id, item } = req.params as any; await ownShop(req.user.id, Number(id));
    await db.query('DELETE FROM shopping_items WHERE id = $1 AND list_id = $2', [Number(item), Number(id)]);
    return { ok: true };
  });
  app.post('/api/shopping/:id/done', async (req) => {
    const id = Number((req.params as any).id); const s = await ownShop(req.user.id, id);
    // what was actually paid becomes that ingredient's latest price (SRD FR-SH4)
    const paid = await db.query(`SELECT i.*, g.price_base FROM shopping_items i JOIN ingredients g ON g.id = i.ingredient_id WHERE i.list_id = $1 AND i.actual_price IS NOT NULL AND i.qty > 0`, [id]);
    for (const p of paid) {
      const perBase = p.unit === 'pc' ? p.actual_price / p.qty : p.unit === 'kg' || p.unit === 'L' ? p.actual_price / p.qty : (p.unit === 'g' || p.unit === 'ml') ? (p.actual_price / p.qty) * 1000 : null;
      const base = p.unit === 'pc' ? 'pc' : p.unit === 'L' || p.unit === 'ml' ? 'L' : 'kg';
      if (perBase == null || !isFinite(perBase)) continue;
      await db.query(`UPDATE ingredients SET price_per_base = $1, price_base = $2, price_source = 'purchase', price_at = now() WHERE id = $3`, [Math.round(perBase), base, p.ingredient_id]);
      await db.query(`INSERT INTO price_history (ingredient_id, price_per_base, price_base, source, note) VALUES ($1, $2, $3, 'purchase', $4)`, [p.ingredient_id, Math.round(perBase), base, `${s.name}: ${p.qty} ${p.unit} for ৳${p.actual_price}`]);
    }
    await db.query(`UPDATE shopping_lists SET status = 'done', done_at = now() WHERE id = $1`, [id]);
    if (s.cook_list_id) await db.query(`UPDATE cook_lists SET status = 'cooking' WHERE id = $1 AND status IN ('planned', 'shopping')`, [s.cook_list_id]);
    return { ok: true, prices_updated: paid.length };
  });
  app.post('/api/shopping/:id/reopen', async (req) => { const id = Number((req.params as any).id); await ownShop(req.user.id, id); await db.query(`UPDATE shopping_lists SET status = 'open', done_at = NULL WHERE id = $1`, [id]); return { ok: true }; });

  app.post('/api/ingredients/nutrition-suggest', async (req) => {
    const { name } = req.body as { name: string };
    if (!name?.trim()) throw bad('Name the ingredient first.');
    return suggestNutrition(db, req.user.id, name.trim());
  });
}
