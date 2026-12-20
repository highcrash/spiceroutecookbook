// Text normalisation, tokenising and pack-size parsing shared by every store.

const UNIT_ALIASES = {
  g: "g", gm: "g", gms: "g", gram: "g", grams: "g", gr: "g", grm: "g",
  kg: "kg", kgs: "kg", kilo: "kg", kilogram: "kg",
  mg: "mg",
  ml: "ml", mls: "ml",
  l: "l", lt: "l", lit: "l", ltr: "l", ltrs: "l", litre: "l", liter: "l", litres: "l", liters: "l",
  pc: "pc", pcs: "pc", piece: "pc", pieces: "pc", pcs_: "pc", pis: "pc",
  dozen: "dozen", dz: "dozen",
};

// Tokens that carry no product meaning when comparing two names.
export const STOPWORDS = new Set([
  "and", "the", "of", "with", "for", "in", "a", "an", "&", "x", "per", "pack", "pkt", "packet",
  "bd", "bangladesh", "imported", "local", "loose", "p", "free", "new", "offer", "combo",
  "th", "my", "us", "in", "kr", "jp", "uk", "sg", "vn", "cn", "tr", "sa", "ae", "id", "au", "de", "fr", "it", "es", "bib",
]);

export function normalize(text) {
  return String(text ?? "")
    .normalize("NFKC")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/(\d)([a-zঀ-৿])/g, "$1 $2") // 500gm -> 500 gm
    .replace(/([a-zঀ-৿])(\d)/g, "$1 $2")
    .replace(/[^a-z0-9.ঀ-৿]+/g, " ")
    .replace(/(^|\s)\.+|\.+(\s|$)/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function tokenize(text) {
  return normalize(text)
    .split(" ")
    .filter(Boolean)
    .map((t) => UNIT_ALIASES[t] ?? t);
}

export const UNIT_TOKENS = new Set(Object.values(UNIT_ALIASES));
export const isNumber = (t) => /^\d+(\.\d+)?$/.test(t);

/**
 * Parse a pack size from a product name (and an optional sales-unit hint).
 * Returns { qty, unit, text } with unit in base units: "g", "ml" or "pc",
 * or null when nothing recognisable is found.
 *   "Miniket Rice 5kg"           -> { qty: 5000, unit: "g" }
 *   "Coke 6x250ml"               -> { qty: 1500, unit: "ml" }
 *   "Piyaj Local Loose Kg" (Kg)  -> { qty: 1000, unit: "g" }
 *   "Egg 12 pcs"                 -> { qty: 12, unit: "pc" }
 */
export function parseSize(name, unitHint) {
  const s = String(name ?? "")
    .toLowerCase()
    .replace(/,/g, "")
    .replace(/\s*(\+\/-|±|\(±\))\s*\d+(\.\d+)?/g, "") // "(550+/-50) gm" -> "(550) gm"
    .replace(/[()]/g, " ");
  // Explicit per-kg pricing wins over sizes mentioned in the name:
  // "Rui Fish (3.5kg - 4.9kg) /KG", "Onion Deshi (New)-kg", "Beef per kg".
  if (/\/\s*kg\b|\bper\s*kg\b|\(\s*kg\s*\)|-\s*kg\s*$/.test(s)) return { qty: 1000, unit: "g", text: "1 kg" };
  const unitRe = "(kg|kgs|gm|gms|gram|grams|grm|gr|g|mg|ml|mls|ltr|ltrs|litre|liter|lit|lt|l|pcs|pc|pieces|piece|dozen)";

  const multi = s.match(new RegExp(`(\\d+)\\s*[x\\*]\\s*(\\d+(?:\\.\\d+)?)\\s*${unitRe}\\b`));
  if (multi) {
    const one = toBase(Number(multi[2]), multi[3]);
    if (one) return { qty: one.qty * Number(multi[1]), unit: one.unit, text: multi[0].trim() };
  }

  const matches = [...s.matchAll(new RegExp(`(\\d+(?:\\.\\d+)?)\\s*(?:\\(±\\)\\s*\\d+\\s*)?${unitRe}\\b`, "g"))];
  // Prefer weight/volume over piece counts ("Tea 100 bags 200gm" -> 200 g).
  const parsed = matches.map((m) => ({ ...toBase(Number(m[1]), m[2]), text: m[0].trim() })).filter((x) => x.unit);
  const best = parsed.find((x) => x.unit !== "pc") ?? parsed[0];
  if (best) return best;

  const hint = String(unitHint ?? "").toLowerCase();
  if (/\b(kg|kgs)\b|\/\s*kg/.test(s) || hint === "kg") return { qty: 1000, unit: "g", text: "1 kg" };
  if (/\b(ltr|litre|liter)\b/.test(s) || hint === "ltr" || hint === "l") return { qty: 1000, unit: "ml", text: "1 L" };
  if (/\bdozen\b/.test(s)) return { qty: 12, unit: "pc", text: "12 pcs" };
  return null;
}

function toBase(n, rawUnit) {
  const u = UNIT_ALIASES[rawUnit] ?? rawUnit;
  if (!Number.isFinite(n) || n <= 0) return {};
  switch (u) {
    case "kg": return { qty: n * 1000, unit: "g" };
    case "g": return { qty: n, unit: "g" };
    case "mg": return { qty: n / 1000, unit: "g" };
    case "l": return { qty: n * 1000, unit: "ml" };
    case "ml": return { qty: n, unit: "ml" };
    case "pc": return { qty: n, unit: "pc" };
    case "dozen": return { qty: n * 12, unit: "pc" };
    default: return {};
  }
}

export function formatSize(size) {
  if (!size) return null;
  const { qty, unit } = size;
  if (unit === "g") return qty >= 1000 ? `${round(qty / 1000)} kg` : `${round(qty)} g`;
  if (unit === "ml") return qty >= 1000 ? `${round(qty / 1000)} L` : `${round(qty)} ml`;
  return `${round(qty)} pc${qty === 1 ? "" : "s"}`;
}

/** Price per kg / per L / per piece, so different pack sizes can be compared. */
export function unitPrice(price, size) {
  if (!size || !price || !size.qty) return null;
  if (size.unit === "g") return { value: round((price / size.qty) * 1000), per: "kg" };
  if (size.unit === "ml") return { value: round((price / size.qty) * 1000), per: "L" };
  if (size.unit === "pc") return { value: round(price / size.qty), per: "pc" };
  return null;
}

export const round = (n, d = 2) => Math.round(n * 10 ** d) / 10 ** d;

export function levenshtein(a, b, max = 3) {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      rowMin = Math.min(rowMin, cur[j]);
    }
    if (rowMin > max) return max + 1;
    prev = cur;
  }
  return prev[b.length];
}
