// Agora Superstores (agorasuperstores.com): server-rendered Laravel pages.
// /all_products renders ~5k product cards on one page; category pages
// (/category/<slug>) add a few more and give us category names.
//
// Card: <a href=".../product-details/<slug>?prod_id=ID"> title, subtitle (full
// name incl. size), optional "N TK OFF", <p data-price="X">; the add-to-cart
// button is `disabled` when out of stock. data-price is what the cart charges,
// so "N TK OFF" means the regular price was X + N.
import { createHttp, decodeHtml, run, saveStore, stripTags, toPrice } from "../lib/scrape-kit.mjs";

const BASE = "https://agorasuperstores.com";
const http = createHttp({ delay: 600, timeout: 120000 });

function parseCards(html) {
  const out = [];
  // Every listing wraps a card in <div class="veg-card">; class names inside vary
  // by page (allProduct-title / meat-title, allProduct-subtext / meat-subtext).
  for (const part of html.split(/<div class="veg-card\s*">/).slice(1)) {
    const block = part.slice(0, 3500);
    const href = block.match(/href="([^"]*product-details\/[^"]*prod_id=(\d+))"/);
    if (!href) continue;
    const title = stripTags(block.match(/<h5 class="[a-zA-Z]*-title">([\s\S]*?)<\/h5>/)?.[1] ?? "");
    const subtitle = stripTags(block.match(/<p class="[a-zA-Z]*-subtext(?: text-muted)?"[^>]*>((?:(?!TK OFF)[\s\S])*?)<\/p>/)?.[1] ?? "");
    const off = toPrice(block.match(/(\d[\d,.]*)\s*TK OFF/i)?.[1]);
    const price = toPrice(block.match(/data-price="([^"]*)"/)?.[1]);
    const button = block.match(/<button[^>]*add-to-cart[^>]*>/)?.[0] ?? "";
    if (price == null) continue;
    out.push({
      id: href[2],
      name: subtitle.length > title.length ? subtitle.replace(/^./, (c) => c.toUpperCase()) : title,
      brand: title || null,
      price,
      regular_price: off ? price + off : price,
      in_stock: !/\bdisabled\b/.test(button),
      url: decodeHtml(href[1]),
      image: decodeHtml(block.match(/<img src="([^"]+)"/)?.[1] ?? "") || null,
    });
  }
  return out;
}

run(async () => {
  const startedAt = new Date().toISOString();
  const allHtml = await http.text(`${BASE}/all_products`);
  const byId = new Map(parseCards(allHtml).map((p) => [p.id, { ...p, category_path: [] }]));
  console.log(`all_products: ${byId.size}`);

  const menuHtml = allHtml.includes("/category/") ? allHtml : await http.text(`${BASE}/home`);
  const slugs = [...new Set([...menuHtml.matchAll(/href="https:\/\/agorasuperstores\.com\/category\/([a-z0-9-]+)"/g)].map((m) => m[1]))];
  const promo = /^(best-savings|buy-one-get-free|hot-deal|special-offers)$/;
  const categories = [];
  for (const slug of slugs) {
    let items = [];
    try {
      items = parseCards(await http.text(`${BASE}/category/${slug}`));
    } catch (error) {
      console.log(`  ${slug}: failed (${error.message})`);
      continue;
    }
    const name = slug.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
    categories.push({ id: slug, name, count: items.length, promo: promo.test(slug) });
    for (const p of items) {
      const existing = byId.get(p.id) ?? { ...p, category_path: [] };
      if (!promo.test(slug) && !existing.category_path.length) existing.category_path = [name];
      byId.set(p.id, existing);
    }
    console.log(`  ${name}: ${items.length} (total ${byId.size})`);
  }
  return saveStore("agora", { startedAt, products: [...byId.values()], categories, meta: { source: BASE, platform: "laravel-html" } });
});
