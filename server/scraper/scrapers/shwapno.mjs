// Shwapno (www.shwapno.com) scraper.
//
// How the site works (Next.js front end over a nopCommerce-style backend):
//   1. The category tree is embedded in every page's RSC payload as "menuItems"
//      ({ title, url, childMenuItems[] }), but without category ids.
//   2. Each category page's RSC payload holds its "catalogId", the products
//      endpoint ("productsUrl") and a breadcrumb with ids.
//   3. Products come from GET /api/category/products?id=<catalogId>&pageNumber=N
//      (50 per page, with totalItems / totalPages / hasNextPage). Parent
//      categories return their descendants' products as well.
//
// Output (same layout as the Unimart scraper), in data/shwapno/:
//   categories.json, products.json, scrape-manifest.json, scrape-warnings.json
//
//   4. Category listings hide items that are out of stock at the default
//      location; a search sweep (see searchSweep) picks those up too.
//
// Usage: node scrapers/shwapno.mjs                 (full: categories + search sweep)
//        node scrapers/shwapno.mjs --in-stock-only (categories only, ~1 minute)

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const BASE = "https://www.shwapno.com";
const PROJECT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DATA_DIR = path.join(process.env.SCRAPE_DATA_DIR || path.join(PROJECT_DIR, "data"), "shwapno");
const CATEGORY_FILE = path.join(DATA_DIR, "categories.json");
const PRODUCTS_FILE = path.join(DATA_DIR, "products.json");
const MANIFEST_FILE = path.join(DATA_DIR, "scrape-manifest.json");
const WARNINGS_FILE = path.join(DATA_DIR, "scrape-warnings.json");

const CONCURRENCY = 3;
const DELAY_MS = 150;
const MAX_RETRIES = 4;

const headers = {
  "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36",
  "Accept-Language": "en-US,en;q=0.9",
  Referer: BASE + "/",
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function request(url, { rsc = false, timeout = 30000 } = {}) {
  let lastError;
  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      const res = await fetch(url, {
        headers: { ...headers, Accept: rsc ? "text/x-component" : "application/json", ...(rsc ? { RSC: "1" } : {}) },
        signal: AbortSignal.timeout(timeout),
      });
      const text = await res.text();
      if (res.status === 404) return { status: 404, text };
      if (res.status >= 400) throw new Error(`HTTP ${res.status}: ${text.slice(0, 150)}`);
      return { status: res.status, text };
    } catch (error) {
      lastError = error;
      await sleep(800 * attempt * attempt);
    }
  }
  throw new Error(`${url} failed after ${MAX_RETRIES} attempts: ${lastError?.message}`);
}

async function getJson(url) {
  const { status, text } = await request(url);
  if (status === 404) throw new Error(`404 for ${url}`);
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(`non-json response for ${url}: ${text.slice(0, 150)}`);
  }
}

// Extract the balanced JSON value (array/object) that starts at `start`.
function sliceBalanced(text, start) {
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

function extractJsonAfter(text, marker) {
  const at = text.indexOf(marker);
  if (at < 0) return null;
  const raw = sliceBalanced(text, at + marker.length - 1);
  return raw ? JSON.parse(raw) : null;
}

async function getMenuTree() {
  const { text } = await request(BASE + "/", { rsc: true });
  const menu = extractJsonAfter(text, '"menuItems":[');
  if (!Array.isArray(menu) || menu.length === 0) throw new Error("Could not find menuItems in homepage payload");
  return menu;
}

function flattenMenu(menu) {
  const out = [];
  const walk = (items, parent, trail) => {
    for (const item of items || []) {
      const slug = String(item.url || "").replace(/^\/+/, "");
      if (!slug) continue;
      const node = { slug, title: item.title, icon: item.icon ?? null, parentSlug: parent, trail: [...trail, item.title] };
      out.push(node);
      walk(item.childMenuItems, slug, node.trail);
    }
  };
  walk(menu, null, []);
  return out;
}

async function resolveCategoryPage(slug) {
  const { status, text } = await request(`${BASE}/${slug}`, { rsc: true });
  if (status === 404) return null;
  const catalogId = text.match(/"catalogId":"([^"]+)"/)?.[1];
  if (!catalogId) return null;
  const productsUrl = text.match(/"productsUrl":"([^"]+)"/)?.[1] ?? "/api/category/products";
  const type = text.match(/"productsUrl":"[^"]+","type":"([^"]+)"/)?.[1] ?? null;
  const catalogName = text.match(/"catalogName":"([^"]+)"/)?.[1] ?? null;
  let breadcrumb = null;
  const bcAt = text.indexOf('"items":[{"id":"Home"');
  const bcAt2 = bcAt >= 0 ? bcAt : text.indexOf('"items":[{"id":"home"');
  if (bcAt2 >= 0) {
    try {
      breadcrumb = JSON.parse(sliceBalanced(text, bcAt2 + '"items":'.length));
    } catch { /* ignore */ }
  }
  return { catalogId, productsUrl, type, catalogName, breadcrumb };
}

async function fetchAllProducts(productsUrl, catalogId, warnings) {
  const products = [];
  let page = 1, totalItems = null, totalPages = null;
  while (true) {
    const json = await getJson(`${BASE}${productsUrl}?id=${encodeURIComponent(catalogId)}&pageNumber=${page}`);
    totalItems ??= json.totalItems ?? null;
    totalPages ??= json.totalPages ?? null;
    const batch = Array.isArray(json.products) ? json.products : [];
    for (const p of batch) products.push(p.product ?? p);
    if (!json.hasNextPage || batch.length === 0) break;
    if (totalPages != null && page >= totalPages + 2) {
      warnings.push({ warning: "pagination_runaway", catalogId, page, totalPages });
      break;
    }
    page++;
    await sleep(DELAY_MS);
  }
  const unique = new Set(products.map((p) => p.id)).size;
  if (totalItems != null && unique < totalItems) {
    warnings.push({ warning: "partial_category_products", catalogId, totalItems, returned: unique });
  }
  return { products, totalItems, pages: page };
}

// Simple promise pool.
async function pool(items, worker, concurrency = CONCURRENCY) {
  const results = new Array(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(concurrency, items.length) }, async () => {
      while (next < items.length) {
        const i = next++;
        results[i] = await worker(items[i], i);
        await sleep(DELAY_MS);
      }
    }),
  );
  return results;
}

const writeJson = (file, value) => fs.writeFileSync(file, JSON.stringify(value, null, 2), "utf8");

// ---- Search sweep -------------------------------------------------------------
// Category listings only show items in stock at the default delivery location.
// The search API also returns out-of-stock items (ranked last), capped at 300
// results per query. So we query brand words / category words, and whenever a
// query hits the cap we drill down with two-word terms taken from its results.

const SEARCH_CAP = 300;
const SWEEP_CONCURRENCY = 6;
const MAX_SWEEP_TERMS = 4000;

const firstWords = (name, n) =>
  String(name)
    .toLowerCase()
    .replace(/\([^)]*\)/g, " ")
    .replace(/[^a-z0-9\s'&-]/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, n)
    .join(" ");

// Pages through one search term. `isKnown(id)` lets us stop early: once a whole
// page brings nothing new, later pages (lower relevance) rarely do either.
async function searchAll(term, isKnown) {
  const found = [];
  let totalCount = 0;
  for (let page = 1; page <= 7; page++) {
    const json = await getJson(`${BASE}/api/search?q=${encodeURIComponent(term)}&pageNumber=${page}&requestType=${page === 1 ? 0 : 20}`);
    if (page === 1) totalCount = json.totalCount ?? 0;
    const batch = (json.products ?? []).map((x) => x.product ?? x);
    found.push(...batch);
    if (!batch.length || page >= (json.totalPages ?? 0)) break;
    if (page >= 2 && batch.every((p) => isKnown(p.id))) break;
  }
  return { found, saturated: totalCount >= SEARCH_CAP };
}

async function searchSweep(productMap, categories, warnings) {
  const seen = new Set();
  const queue = [];
  const enqueue = (term) => {
    const t = term.trim();
    if (t.length < 3 || seen.has(t) || seen.size >= MAX_SWEEP_TERMS) return;
    seen.add(t);
    queue.push(t);
  };
  for (const p of productMap.values()) enqueue(firstWords(p.name, 1));
  for (const c of categories) for (const w of c.name.toLowerCase().split(/[^a-z]+/)) enqueue(w);

  let added = 0, processed = 0;
  while (queue.length) {
    const batch = queue.splice(0, queue.length);
    await pool(batch, async (term) => {
      try {
        const { found, saturated } = await searchAll(term, (id) => productMap.has(id));
        for (const p of found) {
          if (!p?.id || productMap.has(p.id)) continue;
          productMap.set(p.id, { ...p, _category_ids: [], _primary_category_id: null, _source: "search" });
          added++;
          enqueue(firstWords(p.name, 1));
          // A capped (300-result) query hides more; drill down via two-word terms.
          if (saturated) enqueue(firstWords(p.name, 2));
        }
      } catch (error) {
        warnings.push({ warning: "search_sweep_failed", term, error: error.message });
      }
      processed++;
      if (processed % 100 === 0) console.log(`  sweep: ${processed} terms done, ${queue.length} queued, +${added} products (total ${productMap.size})`);
    }, SWEEP_CONCURRENCY);
  }
  console.log(`Search sweep finished: ${processed} terms, +${added} products`);
  return { terms: processed, added };
}

async function main() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const warnings = [];
  const startedAt = new Date().toISOString();

  console.log("Reading category menu");
  const menuNodes = flattenMenu(await getMenuTree());
  console.log(`Menu entries: ${menuNodes.length}`);

  // Resolve every menu slug to a catalog id.
  let resolvedCount = 0;
  const resolved = await pool(menuNodes, async (node) => {
    try {
      const info = await resolveCategoryPage(node.slug);
      resolvedCount++;
      if (resolvedCount % 25 === 0) console.log(`  resolved ${resolvedCount}/${menuNodes.length}`);
      if (!info) warnings.push({ warning: "category_page_without_catalog", slug: node.slug, title: node.title });
      return info ? { ...node, ...info } : null;
    } catch (error) {
      warnings.push({ warning: "category_page_failed", slug: node.slug, error: error.message });
      return null;
    }
  });

  const slugToId = new Map();
  const categoriesById = new Map();
  for (const c of resolved.filter(Boolean)) {
    slugToId.set(c.slug, c.catalogId);
    if (categoriesById.has(c.catalogId)) continue;
    categoriesById.set(c.catalogId, c);
  }

  const categories = [...categoriesById.values()].map((c) => {
    const crumbIds = (c.breadcrumb || []).filter((b) => b.id && b.id.toLowerCase() !== "home");
    const parentFromCrumb = crumbIds.length >= 2 ? crumbIds[crumbIds.length - 2].id : null;
    return {
      id: c.catalogId,
      parent_id: parentFromCrumb ?? (c.parentSlug ? slugToId.get(c.parentSlug) ?? null : null),
      name: c.catalogName ?? c.title,
      menu_title: c.title,
      slug: c.slug,
      url: `${BASE}/${c.slug}`,
      path: crumbIds.length ? crumbIds.map((b) => b.name) : c.trail,
      icon: c.icon,
      type: c.type,
      products_url: c.productsUrl,
      total_items: null,
    };
  });
  console.log(`Categories resolved: ${categories.length}`);
  writeJson(CATEGORY_FILE, { collected_at: new Date().toISOString(), count: categories.length, categories });

  // Fetch products for every category (parents include descendants, so this is
  // redundant on purpose: it catches products that sit only on a parent).
  // Deepest categories first, so each product's primary category is its most specific one.
  const order = [...categories].sort((a, b) => b.path.length - a.path.length);
  const productMap = new Map();
  let done = 0;
  await pool(order, async (cat) => {
    try {
      const { products, totalItems, pages } = await fetchAllProducts(cat.products_url, cat.id, warnings);
      cat.total_items = totalItems;
      for (const p of products) {
        const existing = productMap.get(p.id);
        if (existing) {
          if (!existing._category_ids.includes(cat.id)) existing._category_ids.push(cat.id);
        } else {
          productMap.set(p.id, { ...p, _category_ids: [cat.id], _primary_category_id: cat.id });
        }
      }
      done++;
      console.log(`[${done}/${order.length}] ${cat.path.join(" > ")} items=${totalItems} pages=${pages} unique_total=${productMap.size}`);
    } catch (error) {
      done++;
      warnings.push({ warning: "category_products_failed", category_id: cat.id, slug: cat.slug, error: error.message });
      console.log(`[${done}/${order.length}] ${cat.slug} FAILED: ${error.message}`);
    }
  });

  const fromCategories = productMap.size;
  let sweep = { terms: 0, added: 0 };
  if (!process.argv.includes("--in-stock-only")) {
    console.log("Sweeping search for products hidden from category listings (out of stock)...");
    sweep = await searchSweep(productMap, categories, warnings);
  }

  const products = [...productMap.values()];
  writeJson(CATEGORY_FILE, { collected_at: new Date().toISOString(), count: categories.length, categories });
  writeJson(PRODUCTS_FILE, { collected_at: new Date().toISOString(), count: products.length, products });
  writeJson(WARNINGS_FILE, warnings);
  const manifest = {
    store: "shwapno",
    generated_at: new Date().toISOString(),
    started_at: startedAt,
    source: BASE,
    output_files: [CATEGORY_FILE, PRODUCTS_FILE, WARNINGS_FILE],
    menu_entries: menuNodes.length,
    category_count: categories.length,
    product_count: products.length,
    products_from_categories: fromCategories,
    products_from_search_sweep: sweep.added,
    search_sweep_terms: sweep.terms,
    in_stock_count: products.filter((p) => p.stock === "InStock").length,
    categories_with_products: categories.filter((c) => c.total_items > 0).length,
    warnings_count: warnings.length,
  };
  writeJson(MANIFEST_FILE, manifest);
  console.log("Manifest", JSON.stringify(manifest, null, 2));
}

main().catch((error) => {
  console.error("SCRAPER_ERROR", error);
  process.exit(1);
});
