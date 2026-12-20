// Holy Basket (holybasketbd.com): server-rendered Laravel pages, no JSON API.
// We parse the product cards (<article data-product-card="ID">) from /shop and
// from each /category/<slug> listing (to tag categories), following ?page=N.
import { createHttp, decodeHtml, run, saveStore, stripTags, toPrice } from "../lib/scrape-kit.mjs";

const BASE = "https://holybasketbd.com";
const http = createHttp({ delay: 400 });

function parseCards(html) {
  const cards = [];
  const parts = html.split(/<article class="hb-product\b/).slice(1);
  for (const part of parts) {
    const block = part.split("</article>")[0];
    const id = block.match(/data-product-card="(\d+)"/)?.[1];
    const link = block.match(/<a class="name" href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/);
    if (!id || !link) continue;
    cards.push({
      id,
      url: link[1],
      name: stripTags(link[2]),
      price: toPrice(block.match(/class="now[^"]*">([^<]+)</)?.[1]),
      regular_price: toPrice(block.match(/class="was">([^<]+)</)?.[1]),
      image: decodeHtml(block.match(/<img class="main-img" src="([^"]+)"/)?.[1] ?? "") || null,
      in_stock: true,
      has_variants: /data-has-variants="1"/.test(part.slice(0, 300)) || /data-open-vmodal/.test(block),
    });
  }
  return cards;
}

async function crawl(pathname) {
  const found = [];
  let url = `${BASE}${pathname}`;
  for (let i = 0; url && i < 200; i++) {
    const html = await http.text(url);
    found.push(...parseCards(html));
    url = decodeHtml(html.match(/<a class="page-link" href="([^"]+)" rel="next"/)?.[1] ?? "") || null;
  }
  return found;
}

run(async () => {
  const startedAt = new Date().toISOString();
  const home = await http.text(`${BASE}/shop`);
  const categorySlugs = [...new Set([...home.matchAll(/href="https:\/\/holybasketbd\.com\/category\/([a-z0-9-]+)"/g)].map((m) => m[1]))]
    .filter((s) => !/^(sale|hb-special|bundle-offer)$/.test(s)); // promo groupings, not product types

  const byId = new Map();
  for (const p of await crawl("/shop")) byId.set(p.id, { ...p, category_path: [] });
  console.log(`shop: ${byId.size} products`);

  const categories = [];
  for (const slug of categorySlugs) {
    const items = await crawl(`/category/${slug}`);
    const name = slug.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
    categories.push({ id: slug, name, count: items.length });
    for (const p of items) {
      const existing = byId.get(p.id) ?? { ...p, category_path: [] };
      if (!existing.category_path.length) existing.category_path = [name];
      byId.set(p.id, existing);
    }
    console.log(`  ${name}: ${items.length}`);
  }

  // Products with sizes show a price range on the card; their page lists each
  // size as <button class="pdp-swatch" data-variant-id data-price data-stock ...>.
  const products = [];
  for (const p of byId.values()) {
    if (!p.has_variants) {
      products.push({ ...p, regular_price: p.regular_price ?? p.price });
      continue;
    }
    const html = await http.text(p.url);
    const swatches = [...html.matchAll(/<button[^>]*class="pdp-swatch[^"]*"[^>]*>/g)].map((m) => m[0]);
    if (!swatches.length) {
      products.push({ ...p, regular_price: p.regular_price ?? p.price });
      continue;
    }
    for (const tag of swatches) {
      const attr = (name) => decodeHtml(tag.match(new RegExp(`${name}="([^"]*)"`))?.[1] ?? "");
      const price = toPrice(attr("data-price"));
      const regular = toPrice(attr("data-regular-price"));
      const size = attr("data-variant-name");
      products.push({
        ...p,
        id: `${p.id}-${attr("data-variant-id")}`,
        name: `${p.name} - ${size}`,
        price,
        regular_price: regular && regular > price ? regular : price,
        in_stock: attr("data-stock") === "" || Number(attr("data-stock")) > 0,
        unit: size,
        image: attr("data-image") || p.image,
      });
    }
  }
  console.log(`${products.length} products after expanding sizes`);

  return saveStore("holybasket", {
    startedAt,
    products,
    categories,
    meta: { source: BASE, platform: "laravel-html" },
  });
});
