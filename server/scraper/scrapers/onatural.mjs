// O'Natural (onaturalbd.com): Laravel + Inertia.js.
// Every page embeds its data as JSON in <div data-page="...">; requesting a page
// with the X-Inertia header returns that JSON directly. /shop is paginated
// (Laravel paginator: data, current_page, last_page).
import { createHttp, decodeHtml, run, saveStore } from "../lib/scrape-kit.mjs";

const BASE = "https://onaturalbd.com";

run(async () => {
  const startedAt = new Date().toISOString();
  const http = createHttp({ delay: 300 });

  // Inertia rejects requests whose asset version doesn't match (HTTP 409),
  // so read the current version from the homepage first.
  const home = await http.text(BASE + "/");
  const page = JSON.parse(decodeHtml(home.match(/data-page="([^"]*)"/)[1]));
  const inertia = { "X-Inertia": "true", "X-Inertia-Version": page.version, "X-Requested-With": "XMLHttpRequest" };
  const categories = page.props.categories ?? [];

  // The shop's pages overlap (ties in its sort order), so paging /shop alone
  // misses ~15% of products. Category listings fill the gap; we stop once we
  // have seen as many unique products as the paginator's `total`.
  const byId = new Map();
  async function crawl(pathname) {
    let total = 0;
    for (let n = 1; n < 200; n++) {
      const json = await http.json(`${BASE}${pathname}?page=${n}`, { headers: inertia });
      const pg = json.props.products;
      if (!pg?.data) break;
      total = pg.total ?? total;
      for (const p of pg.data) byId.set(p.id, p);
      if (n >= pg.last_page) break;
    }
    return total;
  }
  let total = 0;
  for (let pass = 1; pass <= 1; pass++) {
    total = await crawl("/shop");
    console.log(`shop pass ${pass}: ${byId.size}/${total} unique products`);
    if (byId.size >= total) break;
  }
  for (const c of categories) {
    if (byId.size >= total) break;
    await crawl(`/product-category/${c.slug}`).catch(() => {});
    console.log(`category ${c.slug}: ${byId.size}/${total}`);
  }
  const warnings = byId.size < total ? [{ warning: "missing_products", total, got: byId.size }] : [];
  const products = [...byId.values()];

  return saveStore("onatural", {
    startedAt,
    warnings,
    categories: categories.map((c) => ({ id: String(c.id), name: c.name, slug: c.slug, parent_id: c.parent_id })),
    meta: { source: BASE, platform: "laravel-inertia" },
    products: products.map((p) => {
      const price = Number(p.sale_price ?? p.price);
      return {
        id: p.id,
        name: decodeHtml(p.name),
        price,
        regular_price: Number(p.price),
        in_stock: p.status !== false && (p.stock_quantity == null || p.stock_quantity > 0),
        url: `${BASE}/product/${p.slug}`,
        image: p.image_url ?? null,
        unit: p.weight_display ?? null,
        category_path: p.category?.name ? [p.category.name] : [],
        sku: p.sku,
      };
    }),
  });
});
