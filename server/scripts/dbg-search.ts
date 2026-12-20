import { setup } from '../test/helpers.ts';
import { parseQuery, searchRecipes } from '../src/lib/search.ts';
const { db, loginAs, call } = await setup();
const A = call(await loginAs('aupee', 'test-password-1'));
await A('POST', '/api/recipes', { title: 'Seafood Stock', lines: [{ raw: '1 kg chingri', ingredient_id: 'chingri', qty_lo: 1, unit: 'kg' }] });
console.log(JSON.stringify(await parseQuery(db, 'chingri')));
console.log(await db.query('SELECT id, title, main_ingredient_ids FROM recipes'));
try { console.log((await searchRecipes(db, 1, 'chingri')).items.length); } catch (e) { console.log('ERR', e.message); }
