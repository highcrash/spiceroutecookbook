import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setup } from './helpers.ts';

test('M3: cook list aggregation, pantry, shopping, purchase prices, cost, nutrition, batch prep', async () => {
  const { db, app, loginAs, call } = await setup();
  const A = call(await loginAs('aupee', 'test-password-1'));
  await db.query(`UPDATE ingredients SET price_per_base = 60, price_base = 'kg', price_source = 'supermarket' WHERE id = 'piyaj'`);
  await db.query(`UPDATE ingredients SET price_per_base = 320, price_base = 'kg', price_source = 'supermarket' WHERE id = 'broiler'`);
  const polao = await A('POST', '/api/recipes', { title: 'Chinigura Polao', yield_qty: 6, lines: [
    { raw: '400 g peyaj kuchi', ingredient_id: 'piyaj', qty_lo: 400, unit: 'g', prep: 'sliced' }, { raw: '1 kg chinigura', ingredient_id: 'chinigura', qty_lo: 1, unit: 'kg', prep: 'soaked' }, { raw: 'ghee 4 tbsp', ingredient_id: 'ghee', qty_lo: 4, unit: 'tbsp' }], steps: [{ text: 'Cook.' }] });
  const roast = await A('POST', '/api/recipes', { title: 'Chicken Roast', yield_qty: 4, lines: [
    { raw: '2 kg broiler', ingredient_id: 'broiler', qty_lo: 2, unit: 'kg' }, { raw: '300 g peyaj', ingredient_id: 'piyaj', qty_lo: 300, unit: 'g', prep: 'sliced' }, { raw: 'lobon sad moto', ingredient_id: 'lobon', kind: 'to_taste' }], steps: [{ text: 'Roast 25 minutes.' }] });
  const r = await A('GET', `/api/recipes/${roast.id}`);
  assert.ok(r.totals.kcal > 0, 'nutrition seeded');
  assert.ok(r.totals.per_serving.cost > 0);

  const cl = await A('POST', '/api/cook-lists', { name: 'Christmas dinner', date: '2026-12-24', guests: 24 });
  await A('POST', `/api/cook-lists/${cl.id}/items`, { recipe_id: polao.id });               // defaults to 24 guests -> x4
  await A('POST', `/api/cook-lists/${cl.id}/items`, { recipe_id: roast.id, servings: 12 });  // x3
  const agg = await A('GET', `/api/cook-lists/${cl.id}/ingredients`);
  const onion = agg.rows.find((x: any) => x.ingredient_id === 'piyaj');
  assert.equal(Math.round(onion.g_hi), 400 * 4 + 300 * 3);                                  // 2500 g
  assert.equal(onion.segments.length, 2);
  assert.match(onion.practical.big, /pcs/);
  const salt = agg.rows.find((x: any) => x.ingredient_id === 'lobon');
  assert.ok(salt.estimated);

  await A('PUT', `/api/cook-lists/${cl.id}/pantry`, { ingredient_id: 'ghee', in_pantry: true });
  const shop = await A('POST', `/api/cook-lists/${cl.id}/shopping`, { shop_date: '2026-12-22' });
  const s = await A('GET', `/api/shopping/${shop.id}`);
  assert.ok(!s.items.find((i: any) => i.ingredient_id === 'ghee'), 'pantry item left out');
  const onionItem = s.items.find((i: any) => i.ingredient_id === 'piyaj');
  assert.equal(onionItem.unit, 'kg'); assert.equal(onionItem.qty, 2.5);
  await A('PUT', `/api/shopping/${shop.id}/items/${onionItem.id}`, { done: true, actual_price: 175 });
  const done = await A('POST', `/api/shopping/${shop.id}/done`);
  assert.equal(done.prices_updated, 1);
  const ing = await A('GET', '/api/ingredients/piyaj');
  assert.equal(ing.price_per_base, 70); assert.equal(ing.price_source, 'purchase');
  assert.equal(ing.price_history[0].source, 'purchase');

  const cost = await A('GET', `/api/cook-lists/${cl.id}/cost`);
  assert.ok(cost.cost > 0 && cost.cost_per_guest > 0 && cost.kcal_per_guest > 0);
  const prep = await A('GET', `/api/cook-lists/${cl.id}/prep`);
  const sliced = prep.tasks.find((t: any) => t.name === 'Onion, sliced');
  assert.ok(sliced); assert.equal(sliced.split.length, 2);
  assert.ok(prep.tasks.find((t: any) => /Chinigura|rice/i.test(t.name) && t.section === 'Soak & marinate'));
  await A('PUT', `/api/cook-lists/${cl.id}/prep`, { key: sliced.key, done: true });
  assert.ok((await A('GET', `/api/cook-lists/${cl.id}/prep`)).tasks.find((t: any) => t.key === sliced.key).done);
  const up = await A('GET', '/api/cook-lists/upcoming');
  assert.equal(up.item.name, 'Christmas dinner');
  const nut = await A('POST', '/api/ingredients/nutrition-suggest', { name: 'peyaj' });
  assert.equal(nut.found, true); assert.equal(nut.kcal_100g, 40);
  await app.close(); await db.close();
});
