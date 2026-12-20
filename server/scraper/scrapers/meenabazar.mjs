// Meena Bazar (meenabazaronline.com): Angular app over a Laravel API (mbonlineapi.com).
//   GET  /api/front/nav/categories/list          categories + sub-categories
//   POST /api/front/product/category/<slug>      products of a category
//        { SearchSlug, CategoryId: [id], SearchType: "C", SubUnitId: 2,
//          StartSl: 1, NoOfItem: N, ... }  -> data.Category = [items]
import { createHttp, run, saveStore, sleep } from "../lib/scrape-kit.mjs";

const API = "https://mbonlineapi.com/api/front";
const SITE = "https://meenabazaronline.com";

run(async () => {
  const startedAt = new Date().toISOString();
  const http = createHttp({ delay: 300, timeout: 60000 });
  const categories = (await http.json(`${API}/nav/categories/list`)).data ?? [];
  const warnings = [];
  const out = [];

  for (const cat of categories) {
    const body = {
      SearchSlug: cat.CategorySlug, CategoryId: [cat.ItemCategoryId], ThumbSize: "md", SubUnitId: 2,
      BrandId: [], SearchType: "C", SubCategoryId: [], StartSl: 1, NoOfItem: 5000,
    };
    const json = await http.json(`${API}/product/category/${cat.CategorySlug}`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
    });
    const items = json.data?.Category ?? [];
    const total = items[0]?.TotalItem ?? items.length;
    if (items.length < total) warnings.push({ warning: "partial_category", category: cat.CategorySlug, total, got: items.length });
    for (const p of items) {
      out.push({
        id: p.ItemId,
        name: p.ItemDisplayName || p.ItemDescription,
        price: Number(p.DiscountSalesPrice ?? p.UnitSalesPrice),
        regular_price: Number(p.UnitSalesPrice),
        in_stock: Number(p.StockQuantity) > 0,
        url: `${SITE}/product/${p.ItemSlug}/${p.ItemId}`,
        image: p.ImageUrl || null,
        unit: p.Unit || null,
        category_path: [p.CategoryDisplayName ?? cat.DisplayName, p.SubCategoryDisplayName].filter((v, i, a) => v && a.indexOf(v) === i),
        brand: p.ItemBrandName && p.ItemBrandName !== "No Brand" ? p.ItemBrandName : null,
        sku: p.ItemExternalId ?? null,
      });
    }
    console.log(`  ${cat.DisplayName}: ${items.length}/${total}`);
    await sleep(200);
  }
  return saveStore("meenabazar", {
    startedAt,
    warnings,
    products: out,
    categories: categories.map((c) => ({ id: String(c.ItemCategoryId), name: c.DisplayName, slug: c.CategorySlug, sub: (c.category ?? []).map((s) => s.DisplayName) })),
    meta: { source: SITE, api: API },
  });
});
