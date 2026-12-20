// Text helpers shared by the parser, matcher and search.

const BN_DIGITS: Record<string, string> = { '০': '0', '১': '1', '২': '2', '৩': '3', '৪': '4', '৫': '5', '৬': '6', '৭': '7', '৮': '8', '৯': '9' };
const FRACTIONS: Record<string, string> = { '½': ' 1/2', '¼': ' 1/4', '¾': ' 3/4', '⅓': ' 1/3', '⅔': ' 2/3', '⅛': ' 1/8' };

export function latinDigits(s: string): string {
  return s.replace(/[০-৯]/g, (d) => BN_DIGITS[d]).replace(/[½¼¾⅓⅔⅛]/g, (f) => FRACTIONS[f]);
}

/** Lowercase, NFC, Bangla digits -> latin, punctuation -> space, collapsed whitespace. */
export function norm(s: string | null | undefined): string {
  return latinDigits(String(s ?? ''))
    .toLowerCase()
    .normalize('NFC')
    .replace(/[()\[\]{},.;:!?"'’‘“”*_|]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Phonetic key for Banglish spelling variants: piyaj/peyaj/pyaj -> same key. */
export function phoneticKey(word: string): string {
  let w = norm(word).replace(/[^a-z]/g, '');
  if (!w) return '';
  w = w.replace(/ph/g, 'f').replace(/sh|s/g, 's').replace(/z/g, 'j').replace(/([bcdfgjklmnprtv])h/g, '$1')
    .replace(/w/g, 'o').replace(/[aeiouy]+/g, 'a').replace(/(.)\1+/g, '$1');
  return w;
}

export function levenshtein(a: string, b: string, max = 3): number {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let best = i;
    for (let j = 1; j <= b.length; j++) {
      const v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      cur.push(v);
      if (v < best) best = v;
    }
    if (best > max) return max + 1;
    prev = cur;
  }
  return prev[b.length];
}

export const slug = (s: string) => norm(s).replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 40) || 'item';

export function titleCase(s: string): string {
  return s.replace(/\b([a-z])/g, (m) => m.toUpperCase());
}
