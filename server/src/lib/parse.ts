// Deterministic reader for one ingredient line in English, Banglish or Bangla (SRD §8.1).
// "2 cha chamuch morich gura" -> { qty 2, unit tsp, name "morich gura" }
// "lobon sad moto" -> { kind to_taste, name "lobon" }, "7-8 ta peyaj kuchi" -> { 7..8 pc, prep chopped, name "peyaj" }
import { latinDigits } from './text.ts';

export type Kind = 'exact' | 'to_taste' | 'as_needed' | 'optional' | 'ratio';
export interface ParsedLine {
  raw: string;
  name: string;
  qty_lo: number | null;
  qty_hi: number | null;
  unit: string | null;
  kind: Kind;
  prep: string | null;
  ratio_pct: number | null;
  note: string | null;
}

export const UNITS: Record<string, string> = {
  kg: 'kg', kgs: 'kg', kilo: 'kg', kilogram: 'kg', 'কেজি': 'kg',
  g: 'g', gm: 'g', gms: 'g', gram: 'g', grams: 'g', gr: 'g', 'গ্রাম': 'g',
  l: 'L', ltr: 'L', liter: 'L', litre: 'L', liters: 'L', litres: 'L', 'লিটার': 'L',
  ml: 'ml', 'মিলি': 'ml', 'এমএল': 'ml',
  tsp: 'tsp', teaspoon: 'tsp', teaspoons: 'tsp', tspn: 'tsp',
  tbsp: 'tbsp', tablespoon: 'tbsp', tablespoons: 'tbsp', tbs: 'tbsp', tbl: 'tbsp',
  chamoch: 'tsp', chamuch: 'tsp', chamus: 'tsp', chamoc: 'tsp', chamch: 'tsp', spoon: 'tsp', spoons: 'tsp', 'চামচ': 'tsp',
  cup: 'cup', cups: 'cup', kap: 'cup', 'কাপ': 'cup',
  glass: 'glass', gelas: 'glass', 'গ্লাস': 'glass',
  pinch: 'pinch', pinches: 'pinch', chimti: 'pinch', chimni: 'pinch', 'চিমটি': 'pinch',
  ta: 'pc', ti: 'pc', te: 'pc', khana: 'pc', khan: 'pc', piece: 'pc', pieces: 'pc', pc: 'pc', pcs: 'pc', pis: 'pc', tukra: 'pc', tukro: 'pc', 'টা': 'pc', 'টি': 'pc', 'টুকরা': 'pc', 'টুকরো': 'pc', 'খানা': 'pc',
  koa: 'clove', clove: 'clove', cloves: 'clove', 'কোয়া': 'clove',
  inch: 'inch', inches: 'inch', 'ইঞ্চি': 'inch',
  muthi: 'handful', mutho: 'handful', handful: 'handful', 'মুঠো': 'handful', 'মুঠ': 'handful',
  aanti: 'bunch', anti: 'bunch', bunch: 'bunch', 'আঁটি': 'bunch',
  slice: 'slice', slices: 'slice', fali: 'slice', 'স্লাইস': 'slice',
  packet: 'packet', packets: 'packet', pack: 'packet', 'প্যাকেট': 'packet',
  can: 'can', tin_can: 'can', head: 'head', heads: 'head', stalk: 'stalk', stalks: 'stalk',
  dozen: 'dozen', 'ডজন': 'dozen', hali: 'hali', 'হালি': 'hali',
  bowl: 'bowl', bati: 'bowl', 'বাটি': 'bowl',
};
const NUMBER_WORDS: Record<string, number> = {
  ek: 1, ekta: 1, akta: 1, one: 1, 'এক': 1, 'একটা': 1, 'একটি': 1,
  dui: 2, duita: 2, two: 2, 'দুই': 2, 'দুটো': 2, 'দুইটা': 2, 'দুটি': 2,
  tin: 3, tinta: 3, three: 3, 'তিন': 3, char: 4, charta: 4, four: 4, 'চার': 4,
  pach: 5, panch: 5, five: 5, 'পাঁচ': 5, choy: 6, chhoy: 6, six: 6, 'ছয়': 6, sat: 7, seven: 7, 'সাত': 7,
  half: 0.5, adha: 0.5, adh: 0.5, 'আধা': 0.5, 'আধ': 0.5, der: 1.5, ded: 1.5, dedh: 1.5, 'দেড়': 1.5, arai: 2.5, 'আড়াই': 2.5,
  quarter: 0.25, poa: 0.25, 'পোয়া': 0.25,
};
const PHRASES: [RegExp, string][] = [
  [/\b(cha|chha|choto|chhoto|chaa)\s*cham[a-z]*/g, ' tsp '],
  [/(চা|ছোট)\s*চামচ/g, ' tsp '],
  [/\b(boro|baro|bado|table)\s*cham[a-z]*/g, ' tbsp '],
  [/(বড়|টেবিল)\s*চামচ/g, ' tbsp '],
  [/\bek\s*chimti\b/g, ' 1 pinch '],
  [/\ba\s+pinch\s+of\b/g, ' 1 pinch '],
  [/\bto\s+(\d)/g, '-$1'],
];
const TASTE = [/\bto\s+taste\b/, /\bas\s+per\s+taste\b/, /\b(sad|shad|swad|shaad|saad)\s*(moto|mto|onujayi)\b/, /স্বাদ\s*(মতো|মত|অনুযায়ী|অনুসারে)/, /\btaste\s+moto\b/];
const NEEDED = [/\b(poriman|proyojon|prayojon|dorkar)\s*moto\b|\bporimanmoto\b|\bporiman\b/, /\bas\s+(needed|required)\b/, /\bfor\s+(frying|deep\s*frying|garnish|garnishing|serving)\b/, /পরিমাণ\s*(মতো|মত)/, /প্রয়োজন\s*(মতো|মত)/, /\bmoto\b/];
const OPTIONAL = [/\(?\bopt(ional)?\b\.?\)?/, /\bicche\s*moto\b/, /ইচ্ছা\s*(মতো|মত)/];
const PREP: [RegExp, string][] = [
  [/\b(kuchi|kucho|kuchano|chopped|finely chopped|choped|diced)\b|কুচি/, 'chopped'],
  [/\b(slice[ds]?|sliced|fali)\b/, 'sliced'],
  [/\b(bata|paste|bete)\b|বাটা/, 'paste'],
  [/\b(minced|kima|keema)\b|কিমা/, 'minced'],
  [/\b(grated|kuruno|kora)\b/, 'grated'],
  [/\b(slit|phali|chira)\b/, 'slit'],
  [/\b(cubed|cubes)\b/, 'cubed'],
  [/\b(boiled|sheddho|shiddho)\b|সেদ্ধ/, 'boiled'],
  [/\b(crushed|thetlano|thetla)\b|থেঁতলানো/, 'crushed'],
  [/\b(julienne[d]?)\b/, 'julienne'],
  [/\b(soaked|bhijano)\b|ভেজানো/, 'soaked'],
];
const FILLER = new Set(['take', 'add', 'nin', 'niye', 'of', 'er', 'diye', 'r', 'and', 'or', 'fresh', 'medium', 'large', 'small', 'big', 'about', 'approx', 'approximately', 'around', 'some', 'little', 'kichu', 'ektu', 'আধা', 'the', 'a', 'an', 'into', 'for', 'about']);

const NUM_RE = /^(\d+(?:\.\d+)?)(?:\/(\d+))?$/;

function toNum(tok: string): number | null {
  const m = tok.match(NUM_RE);
  if (m) return m[2] ? Number(m[1]) / Number(m[2]) : Number(m[1]);
  return null;
}

/** Split glued tokens: "500gm" -> 500 gm, "2ta" -> 2 ta, "7-8" -> 7 - 8, "১/২" handled by latinDigits. */
function tokenize(s: string): string[] {
  return s
    .replace(/(\d)\s*-\s*(\d)/g, '$1 - $2')
    .replace(/(\d)([a-zA-Z\u0980-\u09FF])/g, '$1 $2')
    .replace(/([a-zA-Z])(\d)/g, '$1 $2')
    .split(/\s+/)
    .filter(Boolean);
}

export function parseLine(raw: string): ParsedLine {
  let s = ' ' + latinDigits(raw).toLowerCase().normalize('NFC') + ' ';
  s = s.replace(/[–—]/g, '-');
  let kind: Kind = 'exact';
  let note: string | null = null;
  let ratio: number | null = null;

  const pct = s.match(/(\d+(?:\.\d+)?)\s*%/);
  if (pct) { kind = 'ratio'; ratio = Number(pct[1]); s = s.replace(pct[0], ' '); }
  for (const re of OPTIONAL) if (re.test(s)) { kind = 'optional'; s = s.replace(re, ' '); }
  for (const re of TASTE) if (re.test(s)) { kind = 'to_taste'; s = s.replace(re, ' '); }
  if (kind === 'exact') for (const re of NEEDED) if (re.test(s)) { kind = 'as_needed'; s = s.replace(re, ' '); break; }
  for (const [re, rep] of PHRASES) s = s.replace(re, rep);

  let prep: string | null = null;
  for (const [re, p] of PREP) if (re.test(s)) { prep = prep || p; s = s.replace(re, ' '); }

  // bracketed remarks become a note: "(about 2 cups)"
  const br = raw.match(/\(([^)]*)\)/);
  if (br && !/opt/i.test(br[1]) && !/\d/.test(br[1])) { note = br[1].trim() || null; s = s.replace(/\([^)]*\)/, ' '); }
  s = s.replace(/[(),;:]/g, ' ');

  const toks = tokenize(s);
  let qlo: number | null = null, qhi: number | null = null, unit: string | null = null;
  const used = new Set<number>();
  for (let i = 0; i < toks.length && qlo == null; i++) {
    const t = toks[i];
    let n = toNum(t);
    let wordNum = false;
    if (n == null && NUMBER_WORDS[t] != null) { n = NUMBER_WORDS[t]; wordNum = true; }
    if (n == null) continue;
    // whole + fraction: "1 1/2"
    let j = i + 1;
    if (!wordNum && toks[j] && /^\d+\/\d+$/.test(toks[j])) { n += toNum(toks[j])!; j++; }
    let hi = n;
    if (toks[j] === '-' && toks[j + 1] && toNum(toks[j + 1]) != null) { hi = toNum(toks[j + 1])!; j += 2; }
    const u = toks[j] ? UNITS[toks[j]] : undefined;
    // a bare number word with no unit next to it ("ek ta" is fine, "one of" is not) still counts as pieces
    if (wordNum && !u && !(toks[j] && /^(ta|ti|টা|টি)$/.test(toks[j]))) {
      if (!['ek', 'dui', 'tin', 'char', 'pach', 'panch', 'one', 'two', 'three', 'four', 'five', 'half', 'adha', 'আধা'].includes(t)) continue;
    }
    qlo = n; qhi = hi;
    for (let k = i; k < j; k++) used.add(k);
    if (u) { unit = u; used.add(j); }
  }
  if (qlo == null) {
    // unit word without a number: "chimti lobon" = 1 pinch
    const k = toks.findIndex((t) => UNITS[t] === 'pinch' || UNITS[t] === 'handful' || UNITS[t] === 'bunch');
    if (k >= 0) { qlo = qhi = 1; unit = UNITS[toks[k]]; used.add(k); }
  }
  // stray unit after the name: "chingri 500 gm" already handled; "dui ta" -> 2 pc
  const nameToks = toks.filter((t, i) => !used.has(i) && t !== '-' && !FILLER.has(t) && !(UNITS[t] && (t.length <= 3 || /^[^\x00-\x7F]+$/.test(t))));
  const name = nameToks.join(' ').replace(/\s+/g, ' ').trim();
  if (qlo != null && kind === 'as_needed' && /\bmoto\b/.test(raw.toLowerCase()) === false) kind = 'exact';
  return { raw: raw.trim(), name, qty_lo: qlo, qty_hi: qhi, unit, kind, prep, ratio_pct: ratio, note };
}

/** Split a pasted ingredient paragraph into item segments (commas, new lines, Bangla danda, "and"). */
export function splitItems(text: string): string[] {
  return text
    .split(/[\n;।]+|,(?![^(]*\))/)
    .flatMap((seg) => seg.split(/\s+(?:and|ar|ebong|o|এবং|ও)\s+(?=\d|ek|dui|half|adha|[০-৯])/i))
    .map((x) => x.trim())
    .filter((x) => x.length > 1);
}
