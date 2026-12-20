// Bengal Meat (bengalmeat.com): Next.js front end, REST API at api.bengalmeat.com.
//   GET  /product-category/listbytype/B2C            top-level categories
//   POST /product/productListByCategoryForB2C        products for one category
//        { store_id, product_category_id, company_id: 1, order_by: 0 }
//        -> data: { "<sub-category>": [products] }
// Prices/stock are per store; we use one Dhaka store (override with --store=<id>).
import { createHttp, run, saveStore, sleep } from "../lib/scrape-kit.mjs";

const API = "https://api.bengalmeat.com";
const SITE = "https://bengalmeat.com";
const DEFAULT_STORE = 67; // Bengal Meat Gulshan-2 GB
const storeArg = process.argv.find((a) => a.startsWith("--store="));
const STORE_ID = storeArg ? Number(storeArg.split("=")[1]) : DEFAULT_STORE;

// Mirrors the site's own B2C discount rule.
function finalPrice(p, now = Date.now()) {
  const mrp = Number(p.mrp);
  const active =
    p.discount_validity && Number(p.discount_value) > 0 && (p.discount_for ?? "All") === "All" &&
    (!p.discount_start_time || Date.parse(p.discount_start_time) <= now) &&
    (!p.discount_end_time || Date.parse(p.discount_end_time) >= now);
  if (!active) return mrp;
  return p.discount_type === "Percent" ? Math.round(mrp - (mrp * p.discount_value) / 100) : Math.round(mrp - p.discount_value);
}

run(async () => {
  const startedAt = new Date().toISOString();
  const http = createHttp({ delay: 250 });
  const categories = (await http.json(`${API}/product-category/listbytype/B2C`)).data ?? [];
  console.log(`${categories.length} categories, store ${STORE_ID}`);

  const out = [];
  for (const cat of categories) {
    if (cat.is_seperate_page) continue; // links to another site (e.g. Qurbani)
    const json = await http.json(`${API}/product/productListByCategoryForB2C`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ store_id: STORE_ID, product_category_id: cat.id, company_id: 1, order_by: 0, customer_id: "" }),
    });
    let n = 0;
    for (const [sub, list] of Object.entries(json.data ?? {})) {
      for (const p of list) {
        n++;
        out.push({
          id: p.id,
          name: p.name.trim(),
          price: finalPrice(p),
          regular_price: Number(p.mrp),
          in_stock: p.stockQuantity == null ? true : Number(p.stockQuantity) > 0,
          url: `${SITE}/product/${p.slug}`,
          image: p.image ?? null,
          unit: p.weight_in_gm ? `${p.weight_in_gm} gm` : p.sal_uom_name ?? null,
          category_path: [cat.name, sub !== cat.name ? sub : null].filter(Boolean),
          sku: p.sku ?? null,
        });
      }
    }
    console.log(`  ${cat.name}: ${n}`);
    await sleep(200);
  }
  return saveStore("bengalmeat", {
    startedAt,
    products: out,
    categories: categories.map((c) => ({ id: String(c.id), name: c.name, slug: c.slug })),
    meta: { source: SITE, api: API, store_id: STORE_ID },
  });
});
