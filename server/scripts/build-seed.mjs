// Builds data/seed/{ingredients,measures}.json from the NeatEat / GroSo curated data.
// Run: node server/scripts/build-seed.mjs [path-to-NeatEat]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const NE = process.argv[2] || path.resolve(ROOT, '..', 'NeatEat');
const read = (p) => JSON.parse(fs.readFileSync(path.join(NE, p), 'utf8'));
const out = path.join(ROOT, 'data', 'seed');
fs.mkdirSync(out, { recursive: true });

const im = read('data/curated/ingredient-map.json');
const measures = read('packages/contracts/seed/measures.json');
const learned = read('data/curated/measures-learned.json');
const groso = read('packages/contracts/seed/ingredients.json');
const { DICTIONARY } = await import(pathToUrl(path.join(ROOT, 'server', 'scraper', 'lib', 'synonyms.mjs')));

function pathToUrl(p) { return 'file:///' + p.replace(/\\/g, '/'); }
const norm = (s) => String(s || '').toLowerCase().normalize('NFC').replace(/[()\[\],.;:!?"'’]/g, ' ').replace(/\s+/g, ' ').trim();
const mid = (v) => Array.isArray(v) ? (v[0] + v[1]) / 2 : v;

const CATEGORY = { vegetables: 'vegetables', grocery: 'grocery', fish: 'fish', meat: 'meat', spices: 'spices', poultry: 'poultry', eggs_dairy: 'dairy' };
const PIECE = new Set([...(measures.pieceNouns || [])]);
const ingredients = new Map();

for (const i of Object.values(im.ingredients)) {
  ingredients.set(i.id, {
    id: i.id, name_en: i.en, name_banglish: i.banglish || null, name_bn: i.bn || null,
    category: CATEGORY[i.section] || 'other', aliases: new Set(), usage: i.lines || 0,
  });
}
// GroSo seed adds pieces, aliases and edible yield for 82 of them
for (const g of groso.ingredients) {
  const ing = ingredients.get(g.key);
  if (!ing) continue;
  for (const a of g.aliases || []) ing.aliases.add(norm(a));
  if (g.yield && g.yield < 1) ing.edible_pct = Math.round(g.yield * 100);
}
// household measures
for (const [id, v] of Object.entries(measures.gramsPerTsp || {})) if (ingredients.has(id)) ingredients.get(id).g_per_tsp = v;
for (const [id, v] of Object.entries(measures.gramsPerCup || {})) if (ingredients.has(id)) ingredients.get(id).g_per_cup = v;
for (const [id, v] of Object.entries(measures.gramsPerPiece || {})) if (ingredients.has(id)) ingredients.get(id).piece_weight_g = Math.round(mid(v));
for (const [id, v] of Object.entries(measures.gramsPerClove || {})) if (ingredients.has(id)) { ingredients.get(id).piece_weight_g = Math.round(mid(v)); ingredients.get(id).default_prep_unit = 'clove'; }
for (const m of learned.measures || []) {
  const ing = ingredients.get(m.ingredient);
  if (!ing || m.recommended == null) continue;
  const v = mid(m.recommended);
  if ((m.unit === 'piece' || m.unit === 'ta') && !ing.piece_weight_g) ing.piece_weight_g = Math.round(v);
  if (m.unit === 'tsp' && !ing.g_per_tsp) ing.g_per_tsp = v;
  if (m.unit === 'cup' && !ing.g_per_cup) ing.g_per_cup = v;
}
for (const [id, u] of Object.entries(measures.usualPerPerson || {})) if (ingredients.has(id) && u.avg) ingredients.get(id).typical_per_serving_g = Math.round(u.avg * 1000);
for (const ing of ingredients.values()) {
  if (!ing.default_prep_unit) ing.default_prep_unit = ing.piece_weight_g && (ing.category === 'vegetables' || PIECE.has(ing.id) || ing.id === 'dim') ? 'pc' : 'g';
}

// Continental / extra pantry items the Bangladeshi set lacks (owner's notes use them)
const EXTRA = [
  ['olive_oil', 'Olive oil', 'Olive oil', 'অলিভ অয়েল', 'grocery', { g_per_tsp: 4.5, density: 0.91 }],
  ['feta', 'Feta cheese', 'Feta', 'ফেটা চিজ', 'dairy', {}],
  ['lettuce', 'Lettuce', 'Lettuce', 'লেটুস', 'vegetables', { piece_weight_g: 300, default_prep_unit: 'pc' }],
  ['romaine', 'Roman lettuce', 'Roman lettuce', 'রোমান লেটুস', 'vegetables', { piece_weight_g: 350, default_prep_unit: 'pc' }],
  ['celery', 'Celery', 'Celery', 'সেলারি', 'vegetables', { piece_weight_g: 40, default_prep_unit: 'pc' }],
  ['parsley', 'Parsley', 'Parsley', 'পার্সলে', 'vegetables', {}],
  ['basil', 'Basil', 'Basil', 'বেসিল', 'vegetables', {}],
  ['oregano', 'Oregano', 'Oregano', 'অরিগানো', 'spices', { g_per_tsp: 1 }],
  ['thyme', 'Thyme', 'Thyme', 'থাইম', 'spices', { g_per_tsp: 1 }],
  ['rosemary', 'Rosemary', 'Rosemary', 'রোজমেরি', 'spices', { g_per_tsp: 1 }],
  ['mixed_herbs', 'Mixed herbs', 'Mixed herbs', 'মিক্সড হার্বস', 'spices', { g_per_tsp: 1 }],
  ['sumac', 'Sumac', 'Sumac', 'সুমাক', 'spices', { g_per_tsp: 2.5 }],
  ['paprika', 'Paprika', 'Paprika', 'পাপরিকা', 'spices', { g_per_tsp: 2.3 }],
  ['mustard_sauce', 'Mustard sauce', 'Mustard sauce', 'মাস্টার্ড সস', 'grocery', { g_per_tsp: 5 }],
  ['black_olive', 'Black olives', 'Black olive', 'কালো অলিভ', 'grocery', {}],
  ['green_olive', 'Green olives', 'Green olive', 'সবুজ অলিভ', 'grocery', {}],
  ['cooking_cream', 'Cooking cream', 'Cooking cream', 'কুকিং ক্রিম', 'dairy', { g_per_cup: 240, density: 1 }],
  ['red_onion', 'Red onion', 'Lal peyaj', 'লাল পেঁয়াজ', 'vegetables', { piece_weight_g: 110, default_prep_unit: 'pc' }],
  ['spring_onion', 'Spring onion', 'Peyaj pata', 'পেঁয়াজ পাতা', 'vegetables', { piece_weight_g: 15, default_prep_unit: 'pc' }],
  ['chicken_bone', 'Chicken bones', 'Murgir har', 'মুরগির হাড়', 'poultry', {}],
  ['water', 'Water', 'Pani', 'পানি', 'other', { density: 1 }],
  ['vinegar', 'Vinegar', 'Sirka', 'সিরকা', 'grocery', { g_per_tsp: 5, density: 1 }],
  ['soy_sauce', 'Soy sauce', 'Soya sauce', 'সয়া সস', 'grocery', { g_per_tsp: 6, density: 1.1 }],
  ['mozzarella', 'Mozzarella', 'Mozzarella', 'মোজারেলা', 'dairy', {}],
  ['parmesan', 'Parmesan', 'Parmesan', 'পারমেসান', 'dairy', {}],
];
for (const [id, en, bl, bn, cat, extra] of EXTRA) {
  if (ingredients.has(id)) continue;
  ingredients.set(id, { id, name_en: en, name_banglish: bl, name_bn: bn, category: cat, aliases: new Set(), usage: 0, default_prep_unit: 'g', ...extra });
}

// Aliases: names, the Banglish dictionary, and 9.5k raw recipe strings mapped to ids
const byEn = new Map([...ingredients.values()].map((i) => [norm(i.name_en), i]));
for (const ing of ingredients.values()) for (const n of [ing.name_en, ing.name_banglish, ing.name_bn, ing.id.replace(/_/g, ' ')]) if (n) ing.aliases.add(norm(n));
for (const [en, alts] of DICTIONARY) {
  const ing = byEn.get(norm(en)) || [...ingredients.values()].find((i) => norm(i.name_en).split(' ').includes(norm(en)) && norm(i.name_en).split(' ').length <= 2);
  if (!ing) continue;
  ing.aliases.add(norm(en));
  for (const a of alts) ing.aliases.add(norm(a));
}
let mapped = 0;
for (const [raw, v] of Object.entries(im.map)) {
  if (!v.id || v.id === 'skip' || v.ambiguous) continue;
  const ing = ingredients.get(v.id);
  const a = norm(raw);
  if (!ing || a.length < 2 || a.length > 32 || /[\d০-৯+\/–—&]/.test(a) || a.split(' ').length > 4) continue;
  ing.aliases.add(a); mapped++;
}

// Common ingredients the recipe map never met (scripts/extra-ingredients.mjs). An alias that already
// names another ingredient is dropped, and a row whose own name is taken is skipped, so matching stays unambiguous.
const { ROWS } = await import(pathToUrl(path.join(ROOT, 'server', 'scripts', 'extra-ingredients.mjs')));
const owner = new Map();
for (const ing of ingredients.values()) for (const a of ing.aliases) if (!owner.has(a)) owner.set(a, ing.id);
const nutFile = path.join(out, 'nutrition.json');
const nutrition = JSON.parse(fs.readFileSync(nutFile, 'utf8'));
const skipped = [], dropped = [], moves = [];
let added = 0;
for (const line of ROWS.split('\n').map((l) => l.trim()).filter(Boolean)) {
  const takeover = line.startsWith('!');
  const [id, en, bl, bn, cat, meas, al, nut] = line.replace(/^!/, '').split('|');
  if (ingredients.has(id)) { skipped.push(id + ' (id exists)'); continue; }
  const own = [en, bl, bn, id.replace(/_/g, ' ')].map(norm).filter(Boolean);
  const clash = own.slice(0, 2).find((a) => owner.has(a) && owner.get(a) !== id);
  if (clash && !takeover) { skipped.push(`${id} ("${clash}" is ${owner.get(clash)})`); continue; }
  const ing = { id, name_en: en, name_banglish: bl, name_bn: bn, category: cat, aliases: new Set(), usage: 0, default_prep_unit: 'g' };
  for (const kv of (meas || '').split(',').filter(Boolean)) {
    const [k, v] = kv.split('=');
    if (k === 'pw') { ing.piece_weight_g = Number(v); ing.default_prep_unit = 'pc'; }
    if (k === 'tsp') ing.g_per_tsp = Number(v);
    if (k === 'cup') ing.g_per_cup = Number(v);
    if (k === 'd') ing.density = Number(v);
    if (k === 'e') ing.edible_pct = Number(v);
  }
  for (const a of [...own, ...(al || '').split(',').map(norm).filter(Boolean)]) {
    if (owner.has(a) && owner.get(a) !== id) {
      if (!takeover) { dropped.push(`${a}→${owner.get(a)}`); continue; }
      const from = owner.get(a); ingredients.get(from).aliases.delete(a); moves.push([a, from, id]);
    }
    ing.aliases.add(a); owner.set(a, id);
  }
  ingredients.set(id, ing); added++;
  const v = (nut || '').split(',').map(Number);
  if (v.length === 7 && v.every((x) => Number.isFinite(x)) && !nutrition.values[id]) nutrition.values[id] = v;
}
fs.writeFileSync(nutFile, JSON.stringify(nutrition, null, 1));
// existing databases drop these seed aliases from the old ingredient (see seed.ts)
fs.writeFileSync(path.join(out, 'alias-moves.json'), JSON.stringify(moves));
console.log(`extra ingredients: ${added} added, ${moves.length} names moved: ${moves.map((m) => m[0] + ' ' + m[1] + '→' + m[2]).join(', ')}`);
console.log(`skipped: ${skipped.join(', ') || 'none'}`);
if (dropped.length) console.log(`aliases left with their existing ingredient: ${dropped.join(', ')}`);

const list = [...ingredients.values()].map((i) => ({ ...i, aliases: [...i.aliases].filter(Boolean).sort() }));
fs.writeFileSync(path.join(out, 'ingredients.json'), JSON.stringify(list));
fs.writeFileSync(path.join(out, 'measures.json'), JSON.stringify(measures));
console.log(`ingredients ${list.length}, aliases ${list.reduce((n, i) => n + i.aliases.length, 0)} (${mapped} from recipe strings)`);
