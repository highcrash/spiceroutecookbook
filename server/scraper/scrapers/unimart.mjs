import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const API = "https://myadmin.unimart.online/api/v1";
const PROJECT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DATA_DIR = path.join(process.env.SCRAPE_DATA_DIR || path.join(PROJECT_DIR, "data"), "unimart");
const CATEGORY_FILE = path.join(DATA_DIR, "categories.json");
const PRODUCTS_FILE = path.join(DATA_DIR, "products.json");
const MANIFEST_FILE = path.join(DATA_DIR, "scrape-manifest.json");
const Warnings_FILE = path.join(DATA_DIR, "scrape-warnings.json");

const headers = {
  "Accept": "*/*",
  "Content-Type": "application/json; charset=UTF-8",
  "areaId": "3",
  "moduleId": "1",
  "storeId": "1",
  "zoneId": "[1]",
  "X-localization": "en",
  "latitude": "\"23.7960944\"",
  "longitude": "\"90.4149315\"",
  "Origin": "https://www.unimart.online",
  "Referer": "https://www.unimart.online/",
  "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36",
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function fetchJson(apiPath, timeout = 30000) {
  const res = await fetch(API + apiPath, { headers, signal: AbortSignal.timeout(timeout) });
  const text = await res.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    throw new Error(`non-json HTTP ${res.status} for ${apiPath}: ${text.slice(0, 200)}`);
  }
  if (res.status >= 400) {
    throw new Error(`HTTP ${res.status} for ${apiPath}: ${text.slice(0, 200)}`);
  }
  return json;
}

function asList(value) {
  if (Array.isArray(value)) return value;
  if (Array.isArray(value?.data)) return value.data;
  if (Array.isArray(value?.categories)) return value.categories;
  return [];
}

function categoryRecord(category, source) {
  return {
    id: String(category.id),
    parent_id: category.parent_id == null ? null : String(category.parent_id),
    name: category.name ?? null,
    code: category.code ?? null,
    image: category.image ?? null,
    image_full_url: category.image_full_url ?? null,
    products_count: category.products_count ?? null,
    childes_count: category.childes_count ?? null,
    status: category.status ?? null,
    module_id: category.module_id ?? null,
    source,
  };
}

async function collectCategories(warnings) {
  const categories = [];
  const byId = new Map();
  const queue = [];

  function addCategory(category, source) {
    if (!category || category.id == null) return;
    const id = String(category.id);
    if (byId.has(id)) return;
    const record = categoryRecord(category, source);
    byId.set(id, record);
    categories.push(record);
    queue.push(id);
  }

  const root = await fetchJson("/categories?limit=100&offset=1&type=all");
  const rootList = asList(root);
  if (rootList.length === 0) warnings.push({ warning: "root categories empty", api: "/categories?limit=100&offset=1&type=all" });
  for (const category of rootList) {
    addCategory(category, "/categories");
    for (const child of asList(category.childes)) addCategory(child, "/categories embedded childes");
  }

  for (let i = 0; i < queue.length; i++) {
    const id = queue[i];
    try {
      const children = asList(await fetchJson(`/categories/childes/${id}`));
      for (const child of children) {
        if (String(child.id) !== id) addCategory(child, `/categories/childes/${id}`);
      }
    } catch (error) {
      warnings.push({ warning: "category_childes_failed", category_id: id, error: error.message });
    }
    await sleep(120);
  }

  return { categories, categoryIds: categories.map((c) => c.id) };
}

async function fetchCategoryProducts(categoryId, warnings) {
  const probe = await fetchJson(`/categories/items/${categoryId}?limit=1&offset=1&type=all`);
  const total = Number(probe.total_size ?? 0);
  const products = new Map();
  if (total === 0) return { total: 0, products: [] };

  function absorb(response) {
    for (const product of asList(response.products)) {
      if (product && product.id != null) products.set(String(product.id), product);
    }
  }

  async function tryFetch(limit, offset) {
    absorb(await fetchJson(`/categories/items/${categoryId}?limit=${limit}&offset=${offset}&type=all`));
    await sleep(150);
  }

  if (total <= 10000) {
    await tryFetch(Math.max(1, total), 1);
    if (products.size >= total) return { total, products: [...products.values()] };
  }

  for (const limit of [10000, 20000]) {
    await tryFetch(limit, 1);
    if (products.size >= total) return { total, products: [...products.values()] };
  }

  const limit = 10000;
  for (let offset = 1; offset <= Math.min(total + limit, total + 100000); offset += limit) {
    await tryFetch(limit, offset);
    if (products.size >= total) break;
  }

  if (products.size < total) {
    warnings.push({ warning: "partial_category_products", category_id: categoryId, total, returned: products.size });
  }
  return { total, products: [...products.values()] };
}

function mergeProduct(productMap, product, categoryId) {
  const id = String(product.id);
  const existing = productMap.get(id);
  if (existing) {
    if (!existing._source_category_ids.includes(categoryId)) existing._source_category_ids.push(categoryId);
    return;
  }
  productMap.set(id, { ...product, _source_category_ids: [categoryId] });
}

// /items/search returns every match in one response (no paging needed with a big
// limit). Vowels cover practically every product name.
async function searchSweep(productMap, warnings) {
  let added = 0;
  for (const term of ["a", "e", "i", "o", "u", "y"]) {
    try {
      const json = await fetchJson(`/items/search?name=${term}&limit=20000&offset=1&type=all`, 240000);
      for (const product of asList(json.products)) {
        if (product?.id == null || productMap.has(String(product.id))) continue;
        productMap.set(String(product.id), { ...product, _source_category_ids: [], _source: "search" });
        added++;
      }
      console.log(`  search "${term}": total=${json.total_size} new_total=${added}`);
    } catch (error) {
      warnings.push({ warning: "search_sweep_failed", term, error: error.message });
    }
    await sleep(300);
  }
  return added;
}

// Category ids referenced in products' category_ids but absent from the walked tree.
function discoverHiddenCategories(productMap, categories) {
  const known = new Set(categories.map((c) => c.id));
  const found = new Map();
  for (const product of productMap.values()) {
    const chain = [...(product.category_ids ?? [])].sort((a, b) => a.position - b.position);
    chain.forEach((c, i) => {
      const id = String(c.id);
      if (known.has(id) || found.has(id)) return;
      found.set(id, {
        id,
        parent_id: i === 0 ? "0" : String(chain[i - 1].id),
        name: c.name ?? null,
        code: null, image: null, image_full_url: null, products_count: null, childes_count: null,
        status: null, module_id: product.module_id ?? null,
        source: "discovered via product category_ids (hidden from /categories)",
      });
    });
  }
  // Parents before children.
  return [...found.values()].sort((a, b) => (a.parent_id === "0" ? -1 : 0) - (b.parent_id === "0" ? -1 : 0));
}

function writeJson(file, value) {
  fs.writeFileSync(file, JSON.stringify(value, null, 2), "utf8");
}

async function main() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const warnings = [];
  const startedAt = new Date().toISOString();
  console.log("Collecting categories");
  const { categories, categoryIds } = await collectCategories(warnings);
  writeJson(CATEGORY_FILE, { collected_at: new Date().toISOString(), count: categories.length, categories });
  console.log("Categories collected", categoryIds.length);

  const productMap = new Map();
  const categoryResults = [];
  for (let i = 0; i < categoryIds.length; i++) {
    const categoryId = categoryIds[i];
    try {
      const { total, products } = await fetchCategoryProducts(categoryId, warnings);
      categoryResults.push({ category_id: categoryId, total_size: total, fetched: products.length });
      for (const product of products) mergeProduct(productMap, product, categoryId);
      if (total > 0 || products.length > 0) {
        console.log(`[${i + 1}/${categoryIds.length}] category=${categoryId} total=${total} captured=${products.length} unique_total=${productMap.size}`);
      }
    } catch (error) {
      warnings.push({ warning: "category_items_failed", category_id: categoryId, error: error.message });
      console.log(`[${i + 1}/${categoryIds.length}] category=${categoryId} failed: ${error.message}`);
    }
  }

  // Some categories (e.g. id 9 "Fresh Produce") are hidden from /categories but
  // still hold products. Find products outside the walked tree via search, then
  // walk any category ids those products reference that we haven't seen.
  const fromCategories = productMap.size;
  console.log("Search sweep for products outside the category tree");
  const sweepAdded = await searchSweep(productMap, warnings);
  const hidden = discoverHiddenCategories(productMap, categories);
  console.log(`Hidden categories found: ${hidden.length}${hidden.length ? " (" + hidden.map((c) => c.name).join(", ") + ")" : ""}`);
  for (const cat of hidden) {
    categories.push(cat);
    categoryIds.push(cat.id);
    try {
      for (const child of asList(await fetchJson(`/categories/childes/${cat.id}`))) {
        const childId = String(child.id);
        if (!categories.some((c) => c.id === childId) && !hidden.some((c) => c.id === childId)) {
          hidden.push(categoryRecord(child, `/categories/childes/${cat.id} (hidden parent)`)); // visited later in this loop
        }
      }
      const { total, products } = await fetchCategoryProducts(cat.id, warnings);
      categoryResults.push({ category_id: cat.id, total_size: total, fetched: products.length, hidden: true });
      for (const product of products) mergeProduct(productMap, product, cat.id);
      console.log(`[hidden] category=${cat.id} ${cat.name} total=${total} unique_total=${productMap.size}`);
    } catch (error) {
      warnings.push({ warning: "hidden_category_failed", category_id: cat.id, error: error.message });
    }
  }
  writeJson(CATEGORY_FILE, { collected_at: new Date().toISOString(), count: categories.length, categories });

  const products = [...productMap.values()];
  writeJson(PRODUCTS_FILE, { collected_at: new Date().toISOString(), count: products.length, products });
  writeJson(Warnings_FILE, warnings);
  const manifest = {
    generated_at: new Date().toISOString(),
    started_at: startedAt,
    source_api: API,
    output_files: [CATEGORY_FILE, PRODUCTS_FILE, Warnings_FILE],
    category_count: categoryIds.length,
    product_count: products.length,
    products_from_categories: fromCategories,
    products_from_search_sweep: sweepAdded,
    hidden_categories: hidden.map((c) => ({ id: c.id, name: c.name })),
    categories_with_products: categoryResults.filter((c) => c.total_size > 0).length,
    warnings_count: warnings.length,
  };
  writeJson(MANIFEST_FILE, manifest);
  console.log("Manifest", JSON.stringify(manifest, null, 2));
}

main().catch((error) => {
  console.error("SCRAPER_ERROR", error);
  process.exit(1);
});
