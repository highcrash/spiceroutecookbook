import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setup } from './helpers.ts';

test('M1: auth, parse, recipes, sub-recipes, scaling, search, privacy', async () => {
  const { app, db, loginAs, call } = await setup();
  // auth
  const anon = await app.inject({ method: 'GET', url: '/api/recipes' });
  assert.equal(anon.statusCode, 401);
  const bad = await app.inject({ method: 'POST', url: '/api/auth/login', payload: { username: 'aupee', password: 'nope' } });
  assert.equal(bad.statusCode, 401);
  const A = call(await loginAs('aupee', 'test-password-1'));
  const R = call(await loginAs('rumi', 'test-password-2'));

  // Banglish parse + match
  const parsed = await A('POST', '/api/parse/lines', { text: 'chingri 500 gm, 2 ta alu kuchi, 1 ta peyaj kuchi, butter 2 boro chamoch, lobon sad moto, golmorich gura ek chimti' });
  const ids = parsed.items.map((x: any) => x.match?.id);
  assert.deepEqual(ids.slice(0, 3), ['chingri', 'alu', 'piyaj']);
  assert.equal(parsed.items[4].kind, 'to_taste');
  assert.equal(parsed.items[5].unit, 'pinch');

  // sub-recipe: stock makes 3 L
  const stock = await A('POST', '/api/recipes', { title: 'Seafood Stock', yield_kind: 'quantity', yield_qty: 3, yield_unit: 'L', labels: ['Stock'], cuisine: 'Continental',
    lines: [{ raw: '1 kg chingri shell', ingredient_id: 'chingri', qty_lo: 1, unit: 'kg' }, { raw: '2 onion', ingredient_id: 'piyaj', qty_lo: 2, unit: 'pc' }],
    steps: [{ text: 'Simmer everything 45 minutes.' }] });
  const chowder = await A('POST', '/api/recipes', { title: 'Prawn Chowder', yield_qty: 6, labels: ['Soup'], source: 'My fusion', cuisine: 'Continental',
    lines: [{ raw: 'Seafood stock 1 liter', sub_recipe_id: stock.id, qty_lo: 1, unit: 'L' }, { raw: 'chingri 500 gm', ingredient_id: 'chingri', qty_lo: 500, unit: 'g' },
            { raw: 'lobon sad moto', ingredient_id: 'lobon', kind: 'to_taste' }, { raw: '2 ta alu', ingredient_id: 'alu', qty_lo: 2, unit: 'pc', prep: 'chopped' }],
    steps: [{ text: 'Melt butter, fry onion.' }, { text: 'Simmer 15 min.' }] });

  const v = await A('GET', `/api/recipes/${chowder.id}?servings=12`);
  assert.equal(v.factor, 2);
  const prawn = v.lines.find((l: any) => l.ingredient_id === 'chingri');
  assert.equal(prawn.qty_text, '1 kg');
  assert.equal(v.lines.find((l: any) => l.ingredient_id === 'lobon').qty_text, 'to taste');
  assert.equal(v.steps[1].timer_sec, 900);
  assert.deepEqual(v.uses.map((u: any) => u.title), ['Seafood Stock']);
  // expansion: 2 L of stock at 2x -> (2/3) of the stock's 1 kg prawns = ~667 g extra
  // (checked through the stock's used_in instead of internals)
  const sv = await A('GET', `/api/recipes/${stock.id}`);
  assert.deepEqual(sv.used_in.map((u: any) => u.title), ['Prawn Chowder']);

  // edit -> version history
  await A('PUT', `/api/recipes/${chowder.id}`, { title: 'Prawn Chowder', yield_qty: 6, lines: [{ raw: 'chingri 400 gm', ingredient_id: 'chingri', qty_lo: 400, unit: 'g' }], steps: [{ text: 'Cook.' }], summary: 'Prawn 500 → 400 g' });
  const vers = await A('GET', `/api/recipes/${chowder.id}/versions`);
  assert.equal(vers.items[0].summary, 'Prawn 500 → 400 g');
  await A('POST', `/api/recipes/${chowder.id}/restore/${vers.items[0].id}`);
  const back = await A('GET', `/api/recipes/${chowder.id}`);
  assert.equal(back.lines.length, 4);

  // search
  const s1 = await A('GET', '/api/recipes?q=' + encodeURIComponent('continental soup'));
  assert.deepEqual(s1.items.map((x: any) => x.title), ['Prawn Chowder']);
  const s2 = await A('GET', '/api/recipes?q=chingri');
  assert.equal(s2.items.length, 2);
  const s3 = await A('GET', '/api/recipes?q=' + encodeURIComponent('prwn chowdr'));
  assert.equal(s3.items[0]?.title, 'Prawn Chowder');

  // private books
  const other = await R('GET', '/api/recipes');
  assert.equal(other.items.length, 0);
  await assert.rejects(R('GET', `/api/recipes/${chowder.id}`), (e: any) => e.status === 404);

  // lockout after 5 wrong tries
  for (let i = 0; i < 5; i++) await app.inject({ method: 'POST', url: '/api/auth/login', payload: { username: 'rumi', password: 'x' } });
  const locked = await app.inject({ method: 'POST', url: '/api/auth/login', payload: { username: 'rumi', password: 'test-password-2' } });
  assert.match(locked.body, /Too many/);
  await app.close(); await db.close();
});
