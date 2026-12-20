// Generic Shopify scraper. Every Shopify store exposes public JSON:
//   /products.json?limit=250&page=N        all products with variants
//   /collections.json?limit=250&page=N     collections (used as categories)
//   /collections/<handle>/products.json    products in a collection
// Each variant becomes one product (e.g. "Hilsa - 1kg" and "Hilsa - 2kg").
//
// Shopify rate-limits the per-collection endpoint hard (HTTP 429), so by
// default categories come from each product's product_type / tags, which
// /products.json already includes. Pass { collections: true } to map real
// collections instead (slow: one request per collection with long backoffs).

import { createHttp, pool, saveStore } from "../scrape-kit.mjs";

export async function scrapeShopify({ storeId, base, collections = false }) {
  const startedAt = new Date().toISOString();
  const http = createHttp({ delay: 250 });
  const warnings = [];

  async function paged(pathname) {
    const out = [];
    for (let page = 1; page < 400; page++) {
      const sep = pathname.includes("?") ? "&" : "?";
      const json = await http.json(`${base}${pathname}${sep}limit=250&page=${page}`);
      const items = json.products ?? json.collections ?? [];
      out.push(...items);
      if (items.length < 250) break;
    }
    return out;
  }

  console.log(`Fetching products from ${base}`);
  const products = await paged("/products.json");
  console.log(`  ${products.length} products`);

  // product id -> collection titles
  const collectionsOf = new Map();
  let collectionList = [];
  if (collections) {
    collectionList = (await paged("/collections.json")).filter((c) => c.products_count !== 0);
    console.log(`  ${collectionList.length} collections`);
    await pool(collectionList, async (c) => {
      try {
        for (const p of await paged(`/collections/${c.handle}/products.json`)) {
          const list = collectionsOf.get(p.id) ?? [];
          if (!list.includes(c.title)) list.push(c.title);
          collectionsOf.set(p.id, list);
        }
      } catch (error) {
        warnings.push({ warning: "collection_failed", handle: c.handle, error: error.message });
      }
    }, 1, 1200); // Shopify rate-limits quickly; go one at a time.
  }

  const out = [];
  for (const p of products) {
    const cats = collectionsOf.get(p.id) ?? [];
    const tags = Array.isArray(p.tags) ? p.tags : String(p.tags ?? "").split(",").map((t) => t.trim()).filter(Boolean);
    const categoryPath =
      cats.find((c) => !/^(all|home|frontpage|best|new|sale|featured)/i.test(c)) ?? (p.product_type || null) ?? tags[0] ?? null;
    for (const v of p.variants ?? []) {
      const variantName = v.title && v.title !== "Default Title" ? ` - ${v.title}` : "";
      const price = Number(v.price);
      const compare = v.compare_at_price ? Number(v.compare_at_price) : null;
      out.push({
        id: `${p.id}-${v.id}`,
        name: `${p.title}${variantName}`,
        price,
        regular_price: compare && compare > price ? compare : price,
        in_stock: v.available !== false,
        url: `${base}/products/${p.handle}${p.variants.length > 1 ? `?variant=${v.id}` : ""}`,
        image: (v.featured_image?.src ?? p.images?.[0]?.src) || null,
        unit: v.title && v.title !== "Default Title" ? v.title : null,
        category_path: categoryPath ? [categoryPath] : [],
        brand: p.vendor ?? null,
        sku: v.sku || null,
      });
    }
  }
  return saveStore(storeId, {
    products: out,
    categories: collectionList.map((c) => ({ id: String(c.id), name: c.title, handle: c.handle, url: `${base}/collections/${c.handle}` })),
    warnings,
    startedAt,
    meta: { source: base, platform: "shopify", shopify_products: products.length },
  });
}
