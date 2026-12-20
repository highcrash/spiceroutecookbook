// Khaas Food (khaasfood.com): Next.js front end over a Solr index.
// GET /api/products/grouped?page=N&pageSize=60 returns product groups
// ("Katari Rice") each with its variants ("- 5 kg", "- 10 kg") as Solr docs.
import { createHttp, run, saveStore, stripTags } from "../lib/scrape-kit.mjs";

const BASE = "https://www.khaasfood.com";

run(async () => {
  const startedAt = new Date().toISOString();
  const http = createHttp({ delay: 300 });
  const warnings = [];
  const docs = [];

  for (let page = 1; page < 100; page++) {
    const json = await http.json(`${BASE}/api/products/grouped?page=${page}&pageSize=60&sort_by=popular`);
    for (const g of json.data ?? []) {
      const list = g.doclist?.docs ?? [];
      if (g.doclist?.numFound > list.length) warnings.push({ warning: "group_truncated", group: g.groupValue, numFound: g.doclist.numFound, got: list.length });
      docs.push(...list);
    }
    const pg = json.pagination ?? {};
    console.log(`page ${page}/${pg.totalPages}: ${docs.length} variants`);
    if (!pg.hasNextPage) break;
  }

  return saveStore("khaasfood", {
    startedAt,
    warnings,
    meta: { source: BASE, platform: "nextjs-solr" },
    products: docs.map((d) => {
      const regular = Number(d.sale_price_d);
      const pct = d.web_apply_discount_b ? Number(d.web_discount_percent_d || 0) : 0;
      const price = pct > 0 ? Math.round(regular * (1 - pct / 100) * 100) / 100 : regular;
      return {
        id: d.id,
        name: stripTags(d.name_s),
        price,
        regular_price: regular,
        in_stock: !d.is_stock_out_b,
        url: `${BASE}/product/${d.slug_s}`,
        image: d.image_urls_ss?.[0] ?? null,
        unit: d.variation_name_s ?? null,
        category_path: [d.group_name_s, d.category_name_s].filter(Boolean),
      };
    }),
  });
});
