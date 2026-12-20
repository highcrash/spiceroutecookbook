import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setup } from './helpers.ts';
import { readText, rulesConfident } from '../src/lib/reader.ts';
import { previewChange, dropFromStep } from '../src/lib/change.ts';

test('M2: rules reader splits recipes, groups, servings, story, sub-recipes', async () => {
  const { db, app, loginAs, call } = await setup();
  const A = call(await loginAs('aupee', 'test-password-1'));
  await A('POST', '/api/recipes', { title: 'Seafood Stock', yield_kind: 'quantity', yield_qty: 3, yield_unit: 'L', lines: [{ raw: '1 kg chingri', ingredient_id: 'chingri', qty_lo: 1, unit: 'kg' }], steps: [{ text: 'Simmer 45 min.' }] });
  const text = `Prawn Chowder (6 jon)
Seafood stock 1 liter, chingri 500 gm, 2 ta alu kuchi, 1 ta peyaj kuchi, butter 2 boro chamoch, moyda 2 boro chamoch, cooking cream adha cup, lobon sad moto, golmorich gura ek chimti
Butter e peyaj bhejo, alu dao, stock dao. Roux kore mix koro, shesh e chingri r cream dao.

Greek Salad
Dressing: olive oil 40 ml, 1 clove garlic chopped, 1 tbsp lemon juice, sumac half tsp, salt to taste, mustard sauce (opt.)
1 lettuce, 1 cucumber, 1 red onion, 2 tomato, 100 gm feta
Mix the dressing with the vegetables and top with feta and a pinch of paprika.
First made this after Santorini, my mom loved it.`;
  const d = await readText(db, 1, text);
  assert.equal(d.recipes.length, 2);
  const [chowder, salad] = d.recipes;
  assert.equal(chowder.title, 'Prawn Chowder');
  assert.equal(chowder.yield_qty, 6);
  assert.equal(chowder.lines.length, 9);
  assert.equal(chowder.lines[0].status, 'linked');           // Seafood Stock -> existing recipe
  assert.ok(chowder.steps.length >= 2);
  assert.equal(salad.title, 'Greek Salad');
  assert.equal(salad.lines[0].group, 'Dressing');
  assert.equal(salad.lines.find((l) => /mustard/i.test(l.name))?.kind, 'optional');
  assert.ok(salad.story?.includes('Santorini'));
  assert.ok(salad.labels.includes('Salad'));
  assert.equal(salad.cuisine, 'Greek');
  assert.ok(rulesConfident(d), 'rules alone are enough here');

  // import job API (rules only, no AI configured) + confirm with a new sub-recipe placeholder
  const job = await A('POST', '/api/imports', { text: 'Fish Curry\nrui mach 1 kg, 2 ta peyaj, masala paste 2 tbsp, lobon sad moto\nCook everything 20 minutes.' });
  let j: any; for (let i = 0; i < 40; i++) { j = await A('GET', `/api/imports/${job.id}`); if (j.status !== 'reading' && j.status !== 'pending') break; await new Promise((r) => setTimeout(r, 50)); }
  assert.equal(j.status, 'ready');
  const draft = j.draft.recipes[0];
  const masala = draft.lines.find((l: any) => /masala/i.test(l.name));
  assert.ok(masala.new_sub_recipe || masala.ingredient_id, 'masala paste is a sub-recipe or ingredient');
  masala.ingredient_id = null; masala.new_sub_recipe = 'Masala Paste';
  const saved = await A('POST', `/api/imports/${job.id}/confirm`, { recipes: [draft] });
  assert.equal(saved.ids.length, 1);
  const r = await A('GET', `/api/recipes/${saved.ids[0]}`);
  assert.equal(r.uses[0].title, 'Masala Paste');
  const titles = await A('GET', '/api/recipes/titles');
  assert.ok(titles.items.find((t: any) => t.title === 'Masala Paste' && t.is_placeholder));
  await app.close(); await db.close();
});

test('M2: say what to change (rules)', async () => {
  const { db, app, loginAs, call } = await setup();
  const A = call(await loginAs('aupee', 'test-password-1'));
  const { id } = await A('POST', '/api/recipes', { title: 'Greek Salad', yield_qty: 4, lines: [
    { raw: '150 g feta', ingredient_id: 'feta', qty_lo: 150, unit: 'g' }, { raw: '1 pinch paprika', ingredient_id: 'paprika', qty_lo: 1, unit: 'pinch' },
    { raw: '1 tbsp lemon juice', ingredient_id: 'lebu', qty_lo: 1, unit: 'tbsp' }, { raw: '40 ml olive oil', ingredient_id: 'olive_oil', qty_lo: 40, unit: 'ml' }],
    steps: [{ text: 'Whisk olive oil and lemon juice.' }, { text: 'Top with feta and a pinch of paprika. Serve at once.' }] });
  const p = await previewChange(db, 1, id, "Feta cheese 100 gm, don't use paprika");
  assert.deepEqual(p.unresolved, []);
  assert.equal(p.recipe.lines!.find((l) => l.ingredient_id === 'feta')!.qty_lo, 100);
  assert.ok(!p.recipe.lines!.find((l) => l.ingredient_id === 'paprika'));
  assert.equal(p.recipe.steps![1].text, 'Top with feta. Serve at once.');
  const r2 = await previewChange(db, 1, id, 'lebur bodole vinegar, serves 6');
  assert.equal(r2.recipe.yield_qty, 6);
  assert.ok(r2.recipe.lines!.find((l) => l.ingredient_id === 'vinegar'));
  assert.equal(r2.recipe.lines!.find((l) => l.ingredient_id === 'feta')!.qty_lo, 225);
  // viewing 8 servings, "feta 200 g" -> 100 g for base 4
  const r3 = await previewChange(db, 1, id, 'feta 200 g', 8);
  assert.equal(r3.recipe.lines!.find((l) => l.ingredient_id === 'feta')!.qty_lo, 100);
  // apply through the API keeps a version
  const prev = await A('POST', `/api/recipes/${id}/change/preview`, { text: "don't use paprika" });
  await A('POST', `/api/recipes/${id}/change/apply`, { recipe: prev.recipe, summary: prev.summary });
  const v = await A('GET', `/api/recipes/${id}/versions`);
  assert.match(v.items[0].summary, /Paprika removed/);
  assert.equal(dropFromStep('Garnish with coriander, mint and a little paprika.', ['paprika']), 'Garnish with coriander, mint.');
  await app.close(); await db.close();
});
