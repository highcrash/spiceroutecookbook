// Unit -> grams, scaling, nice rounding and practical units (SRD §10.3).

export interface IngMeasures {
  piece_weight_g?: number | null; g_per_tsp?: number | null; g_per_cup?: number | null; density?: number | null;
  default_prep_unit?: string | null; category?: string | null; name_en?: string;
}

const LIQUID = new Set(['oil', 'mustard_oil', 'olive_oil', 'dudh', 'water', 'vinegar', 'soy_sauce', 'cooking_cream', 'cream', 'narkel_dudh', 'golap_jol', 'keora_jol']);

export function gramsPer(unit: string, ing: IngMeasures & { id?: string }): number | null {
  const tsp = ing.g_per_tsp ?? 4;
  const dens = ing.density ?? (ing.id && LIQUID.has(ing.id) ? 0.95 : 1);
  switch (unit) {
    case 'g': return 1;
    case 'kg': return 1000;
    case 'ml': return dens;
    case 'L': return 1000 * dens;
    case 'tsp': return tsp;
    case 'tbsp': return tsp * 3;
    case 'cup': return ing.g_per_cup ?? (ing.id && LIQUID.has(ing.id) ? 240 * dens : 150);
    case 'glass': return 250 * dens;
    case 'bowl': return 300;
    case 'pinch': return 0.5;
    case 'pc': return ing.piece_weight_g ?? null;
    case 'clove': return ing.piece_weight_g ?? 5;
    case 'inch': return 10;
    case 'handful': return 20;
    case 'bunch': return 100;
    case 'slice': return 20;
    case 'head': return ing.piece_weight_g ?? 300;
    case 'stalk': return ing.piece_weight_g ?? 40;
    case 'dozen': return ing.piece_weight_g ? ing.piece_weight_g * 12 : null;
    case 'hali': return ing.piece_weight_g ? ing.piece_weight_g * 4 : null;
    default: return null;
  }
}

export function toGrams(qty: number | null, unit: string | null, ing: IngMeasures & { id?: string }): number | null {
  if (qty == null) return null;
  if (!unit) return ing.piece_weight_g ? qty * ing.piece_weight_g : null;  // "2 tomato" = 2 pieces
  const g = gramsPer(unit, ing);
  return g == null ? null : qty * g;
}

/** Round like a cook would write it. */
export function niceNumber(x: number, unit: string | null): string {
  if (!isFinite(x)) return '';
  if (unit === 'tsp' || unit === 'tbsp' || unit === 'cup' || unit === 'glass') return halves(x);
  if (unit === 'g') {
    if (x >= 1000) return trim(x / 1000, 1) + ' kg';
    if (x < 10) return trim(Math.max(x, 0.5), x < 1 ? 1 : 0);
    if (x < 50) return String(Math.round(x / 5) * 5);
    return String(Math.round(x / 25) * 25);
  }
  if (unit === 'ml') {
    if (x >= 1000) return trim(x / 1000, 1) + ' L';
    return String(x < 50 ? Math.round(x / 5) * 5 : Math.round(x / 25) * 25);
  }
  if (unit === 'kg' || unit === 'L') return trim(x, 1);
  return trim(x, x < 10 ? 1 : 0);
}

function halves(x: number): string {
  const r = Math.round(x * 2) / 2;
  const whole = Math.floor(r);
  const frac = r - whole ? '½' : '';
  if (!whole && frac) return '½';
  return (whole ? String(whole) : '') + frac;
}
const trim = (x: number, d: number) => String(Math.round(x * 10 ** d) / 10 ** d);

const UNIT_LABEL: Record<string, [string, string]> = {
  pc: ['pc', 'pcs'], clove: ['clove', 'cloves'], head: ['head', 'heads'], stalk: ['stalk', 'stalks'], bunch: ['bunch', 'bunches'],
  slice: ['slice', 'slices'], packet: ['packet', 'packets'], handful: ['handful', 'handfuls'], pinch: ['pinch', 'pinches'], inch: ['inch', 'inches'],
  cup: ['cup', 'cups'], glass: ['glass', 'glasses'], bowl: ['bowl', 'bowls'], dozen: ['dozen', 'dozen'], hali: ['hali', 'hali'],
  tsp: ['tsp', 'tsp'], tbsp: ['tbsp', 'tbsp'], g: ['g', 'g'], kg: ['kg', 'kg'], ml: ['ml', 'ml'], L: ['L', 'L'],
};

/** "1.5 kg", "7–8 pcs", "2 tbsp". Counted units get a range when not whole. */
export function formatQty(lo: number | null, hi: number | null, unit: string | null, exact = false): string {
  if (lo == null) return '';
  hi = hi ?? lo;
  if (exact) {
    const t2 = (x: number) => (unit === 'tsp' || unit === 'tbsp' || unit === 'cup' ? halves(x) : String(Math.round(x * 100) / 100));
    const lab = unit ? ' ' + (UNIT_LABEL[unit]?.[hi > 1 ? 1 : 0] ?? unit) : '';
    return (lo === hi ? t2(lo) : `${t2(lo)}–${t2(hi)}`) + lab;
  }
  const counted = unit === 'pc' || unit === 'clove' || unit === 'head' || unit === 'stalk' || !unit;
  if (counted) {
    const a = Math.max(1, Math.floor(lo + 0.15)), b = Math.max(a, Math.ceil(hi - 0.15));
    const n = a === b ? String(a) : `${a}–${b}`;
    const lab = unit ? UNIT_LABEL[unit][b > 1 ? 1 : 0] : '';
    return lab ? `${n} ${lab}` : n;
  }
  const loS = niceNumber(lo, unit), hiS = niceNumber(hi, unit);
  const hasOwnUnit = /\b(kg|L)$/.test(loS);
  const lab = hasOwnUnit ? '' : ' ' + (UNIT_LABEL[unit!]?.[hi > 1 ? 1 : 0] ?? unit);
  if (loS === hiS) return loS + lab;
  return `${loS.replace(/ (kg|L)$/, '')}–${hiS}${lab}`;
}

/** Practical prep amount: grams -> "≈ 12–14 pcs" for counted ingredients, else nice grams. */
export function practical(gLo: number, gHi: number, ing: IngMeasures): { big: string; sub: string } {
  const pw = ing.piece_weight_g;
  const unit = ing.default_prep_unit;
  const weight = formatQty(gLo, gHi, 'g');
  if (pw && (unit === 'pc' || unit === 'clove')) {
    const big = formatQty(gLo / pw, gHi / pw, unit);
    // meat and fish are bought and prepped by weight; the piece count is only a hint
    if (/meat|fish|poultry|chicken|seafood/i.test(ing.category ?? '')) return { big: weight, sub: `≈ ${big.replace(/^≈\s*/, '')} pieces of ${Math.round(pw)} g` };
    return { big, sub: `${weight} · ${unit === 'clove' ? 'clove' : 'piece'} ≈ ${Math.round(pw)} g each` };
  }
  return { big: weight, sub: '' };
}

/** Buying amount: round grams up to sensible shop steps. */
export function buyAmount(g: number, ing: IngMeasures & { id?: string }): { qty: number; unit: string; label: string } {
  if (ing.default_prep_unit === 'pc' && ing.piece_weight_g && g / ing.piece_weight_g < 20 && ing.category !== 'vegetables') {
    const n = Math.ceil(g / ing.piece_weight_g);
    return { qty: n, unit: 'pc', label: `${n} ${n > 1 ? 'pcs' : 'pc'}` };
  }
  const liquid = ing.id ? LIQUID.has(ing.id) : false;
  if (g >= 1000) { const q = Math.ceil(g / 250) * 0.25; return { qty: q, unit: liquid ? 'L' : 'kg', label: `${q} ${liquid ? 'L' : 'kg'}` }; }
  const step = g > 200 ? 50 : g > 50 ? 25 : 5;
  const q = Math.max(step, Math.ceil(g / step) * step);
  return { qty: q, unit: liquid ? 'ml' : 'g', label: `${q} ${liquid ? 'ml' : 'g'}` };
}
