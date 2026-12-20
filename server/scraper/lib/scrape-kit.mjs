// Shared helpers for store scrapers: HTTP with retries, a concurrency pool,
// JSON output in the standard layout, and small parsing utilities.
//
// Standard output written by saveStore() to data/<store>/:
//   products.json   { store, collected_at, count, products: [StandardProduct] }
//   categories.json { store, collected_at, count, categories: [...] }   (optional)
//   scrape-manifest.json, scrape-warnings.json
//
// StandardProduct (what stores/generic.mjs expects):
//   id            string, stable per product (never the array index)
//   name          string
//   price         number, current selling price in taka
//   regular_price number | null, price before discount
//   in_stock      boolean
//   url, image    string | null
//   unit          string | null   sales unit hint, e.g. "kg", "500 gm", "pcs"
//   category_path string[]        e.g. ["Fish", "River Fish"]
//   brand, sku    string | null   optional
//   raw           object          optional, original record for debugging

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const PROJECT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const DATA_DIR = process.env.SCRAPE_DATA_DIR || path.join(PROJECT_DIR, "data");
export const BROWSER_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36";

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * HTTP client with retries/backoff. 404 returns { status: 404 } instead of throwing.
 * @param {{ headers?: object, retries?: number, timeout?: number, delay?: number }} opts
 */
export function createHttp({ headers = {}, retries = 6, timeout = 30000, delay = 0 } = {}) {
  const base = { "User-Agent": BROWSER_UA, "Accept-Language": "en-US,en;q=0.9", ...headers };
  async function request(url, init = {}) {
    let lastError;
    for (let attempt = 1; attempt <= retries; attempt++) {
      try {
        const res = await fetch(url, {
          ...init,
          headers: { ...base, ...(init.headers || {}) },
          signal: AbortSignal.timeout(init.timeout ?? timeout),
        });
        const text = await res.text();
        if (res.status === 404) return { status: 404, text, headers: res.headers };
        if (res.status === 429) {
          // Rate limited: honour Retry-After, otherwise back off generously.
          const wait = Number(res.headers.get("retry-after")) * 1000 || 4000 * attempt;
          await sleep(Math.min(wait, 60000));
          throw new Error("HTTP 429");
        }
        if (res.status >= 500) throw new Error(`HTTP ${res.status}`);
        if (res.status >= 400) {
          const err = new Error(`HTTP ${res.status} for ${url}: ${text.slice(0, 150)}`);
          err.fatal = true;
          throw err;
        }
        if (delay) await sleep(delay);
        return { status: res.status, text, headers: res.headers };
      } catch (error) {
        lastError = error;
        if (error.fatal) break;
        await sleep(700 * attempt * attempt);
      }
    }
    throw new Error(`${url} failed: ${lastError?.message}`);
  }
  return {
    request,
    async text(url, init) {
      const r = await request(url, init);
      if (r.status === 404) throw new Error(`404 for ${url}`);
      return r.text;
    },
    async json(url, init) {
      const r = await request(url, { ...init, headers: { Accept: "application/json", ...(init?.headers || {}) } });
      if (r.status === 404) throw new Error(`404 for ${url}`);
      try {
        return JSON.parse(r.text);
      } catch {
        throw new Error(`non-JSON response from ${url}: ${r.text.slice(0, 150)}`);
      }
    },
  };
}

/** Run `worker` over items with limited concurrency. */
export async function pool(items, worker, concurrency = 3, gapMs = 100) {
  const results = new Array(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(concurrency, items.length) }, async () => {
      while (next < items.length) {
        const i = next++;
        results[i] = await worker(items[i], i);
        if (gapMs) await sleep(gapMs);
      }
    }),
  );
  return results;
}

/** Extract the balanced JSON array/object starting at text[start]. */
export function sliceBalanced(text, start) {
  const open = text[start];
  const close = open === "[" ? "]" : "}";
  let depth = 0, inStr = false, esc = false;
  for (let i = start; i < text.length; i++) {
    const c = text[i];
    if (inStr) {
      if (esc) esc = false;
      else if (c === "\\") esc = true;
      else if (c === '"') inStr = false;
      continue;
    }
    if (c === '"') inStr = true;
    else if (c === open) depth++;
    else if (c === close && --depth === 0) return text.slice(start, i + 1);
  }
  return null;
}

export function decodeHtml(s) {
  return String(s ?? "")
    .replace(/&quot;/g, '"').replace(/&#039;|&#39;|&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&amp;/g, "&");
}

export const stripTags = (s) => decodeHtml(String(s ?? "").replace(/<[^>]*>/g, " ")).replace(/\s+/g, " ").trim();

/** "৳ 1,250.00" / "Tk 99" / 1250 -> 1250 (null when not a number). */
export function toPrice(v) {
  if (v == null || v === "") return null;
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  const bn = String(v).replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d)));
  const m = bn.replace(/,/g, "").match(/\d+(\.\d+)?/);
  return m ? Number(m[0]) : null;
}

export function writeJson(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(value, null, 2), "utf8");
}

export function readJson(file, fallback = null) {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return fallback;
  }
}

export const storeDir = (storeId) => path.join(DATA_DIR, storeId);

/**
 * Validate + save a scrape in the standard layout. Refuses to overwrite good data
 * with a suspiciously small result (likely a blocked or broken scrape).
 */
export function saveStore(storeId, { products, categories = null, warnings = [], meta = {}, startedAt }) {
  const dir = storeDir(storeId);
  const seen = new Set();
  const clean = [];
  for (const p of products) {
    if (!p || p.id == null || !p.name || seen.has(String(p.id))) continue;
    seen.add(String(p.id));
    clean.push({
      id: String(p.id),
      name: String(p.name).replace(/\s+/g, " ").trim(),
      price: toPrice(p.price),
      regular_price: toPrice(p.regular_price),
      in_stock: p.in_stock !== false,
      url: p.url ?? null,
      image: p.image ?? null,
      unit: p.unit ?? null,
      category_path: (p.category_path ?? []).filter(Boolean).map((c) => String(c).trim()),
      brand: p.brand ?? null,
      sku: p.sku ?? null,
      ...(p.raw ? { raw: p.raw } : {}),
    });
  }
  const previous = readJson(path.join(dir, "products.json"));
  const prevCount = previous?.count ?? 0;
  if (prevCount >= 20 && clean.length < prevCount * 0.5 && !process.argv.includes("--force")) {
    throw new Error(
      `Only ${clean.length} products vs ${prevCount} last time; not overwriting. Re-run with --force if this is expected.`,
    );
  }
  const now = new Date().toISOString();
  writeJson(path.join(dir, "products.json"), { store: storeId, collected_at: now, count: clean.length, products: clean });
  if (categories) writeJson(path.join(dir, "categories.json"), { store: storeId, collected_at: now, count: categories.length, categories });
  writeJson(path.join(dir, "scrape-warnings.json"), warnings);
  const manifest = {
    store: storeId,
    started_at: startedAt ?? null,
    generated_at: now,
    product_count: clean.length,
    in_stock_count: clean.filter((p) => p.in_stock).length,
    category_count: categories?.length ?? null,
    warnings_count: warnings.length,
    ...meta,
  };
  writeJson(path.join(dir, "scrape-manifest.json"), manifest);
  console.log("Manifest", JSON.stringify(manifest, null, 2));
  return manifest;
}

/** Wrap a scraper's main() with consistent error handling/exit codes. */
export function run(main) {
  main().catch((error) => {
    console.error("SCRAPER_ERROR", error?.stack || error);
    process.exit(1);
  });
}
