// Prince Bazar (princebazarbd.com): Next.js front end, Laravel API at ba.princebazarbd.com/api.
//   GET /categories/parent-categories      categories for every branch (branch_id)
//   GET /products/get-by-category/<id>      all products of a parent category, one response
// Two branches (Mirpur 1 = 1, Mirpur 14 = 14) carry separate copies of the
// catalogue; we scrape one (default 14, override with --branch=1).
import { createHttp, run, saveStore, sleep } from "../lib/scrape-kit.mjs";

const API = "https://ba.princebazarbd.com/api";
const SITE = "https://princebazarbd.com";
const branchArg = process.argv.find((a) => a.startsWith("--branch="));
const BRANCH = branchArg ? Number(branchArg.split("=")[1]) : 14;

// Same rule as the site's calculateDiscountPrice().
function prices(p) {
  const unit = p.units?.[0];
  const base = Math.round(Math.max(Number(unit?.pivot?.price ?? p.CurrentSellingPrice) || 0, 0));
  const pct = Math.max(Number(p.MaximumDiscountPercent) || 0, 0);
  const byPct = pct > 0 ? (base * pct) / 100 : 0;
  const scale = Number(unit?.discount_scale) > 0 ? Number(unit.discount_scale) : 1;
  const byAmt = Number(p.MaximumDiscountAmount) > 0 ? Number(p.MaximumDiscountAmount) * scale : 0;
  const discount = byPct && byAmt ? Math.min(byPct, byAmt) : byPct || byAmt || 0;
  return { price: Math.round(Math.max(base - discount, 0)), regular: base };
}

run(async () => {
  const startedAt = new Date().toISOString();
  const http = createHttp({ delay: 300 });
  const all = (await http.json(`${API}/categories/parent-categories`)).data ?? [];
  const categories = all.filter((c) => c.branch_id === BRANCH && c.status !== 0);
  console.log(`branch ${BRANCH}: ${categories.length} categories`);

  const out = [];
  for (const cat of categories) {
    const json = await http.json(`${API}/products/get-by-category/${cat.id}`);
    const list = Array.isArray(json.data) ? json.data : json.data?.data ?? [];
    const subName = new Map((cat.sub_category ?? []).map((s) => [s.id, s.name]));
    for (const p of list) {
      if (p.BranchId != null && p.BranchId !== BRANCH) continue;
      const { price, regular } = prices(p);
      out.push({
        id: p.ItemId,
        name: p.ItemName,
        price,
        regular_price: regular,
        in_stock: /in stock/i.test(p.stock_status ?? "") || Number(p.stock_qty) > 0,
        url: `${SITE}/product/${p.slug}`,
        image: p.ItemImage && p.ItemImage !== "null" ? `https://ba.princebazarbd.com/admin/${p.ItemImage}` : null,
        unit: p.units?.[0]?.name ?? (p.weight_grams ? `${p.weight_grams} gm` : null),
        category_path: [cat.name, subName.get(p.ItemSubCategoryId)].filter(Boolean),
        sku: p.ItemCode ?? null,
      });
    }
    console.log(`  ${cat.name}: ${list.length}`);
    await sleep(200);
  }
  return saveStore("princebazar", {
    startedAt,
    products: out,
    categories: categories.map((c) => ({ id: String(c.id), name: c.name, slug: c.slug })),
    meta: { source: SITE, api: API, branch_id: BRANCH },
  });
});
