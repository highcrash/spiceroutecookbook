// Shwapno adapter: raw scrape (data/shwapno/) -> normalised products.
import fs from "node:fs";
import path from "node:path";
import { parseSize, formatSize, unitPrice, round } from "../lib/text.mjs";

const BASE = "https://www.shwapno.com";

export default {
  id: "shwapno",
  name: "Shwapno",
  homepage: BASE,
  color: "#e31e24",
  scraper: "scrapers/shwapno.mjs",

  dataFiles(dataDir) {
    const dir = path.join(dataDir, "shwapno");
    return { products: path.join(dir, "products.json"), categories: path.join(dir, "categories.json") };
  },

  load(dataDir) {
    const files = this.dataFiles(dataDir);
    if (!fs.existsSync(files.products)) return { products: [], collected_at: null };
    const raw = JSON.parse(fs.readFileSync(files.products, "utf8"));
    const cats = fs.existsSync(files.categories) ? JSON.parse(fs.readFileSync(files.categories, "utf8")).categories : [];
    const catById = new Map(cats.map((c) => [c.id, c]));

    const products = raw.products.map((p) => {
      const price = Number(p.price?.priceValue ?? 0);
      const regular = Number(p.price?.oldPriceValue || price);
      // uomType 20 = sold by weight; the price is per kg.
      const size = p.uomType === 20 && /kg/i.test(p.unit ?? "")
        ? { qty: 1000, unit: "g", text: "per kg" }
        : parseSize(p.name, p.unit) ?? (/\bloose\b/i.test(p.name) && /piece/i.test(p.unit ?? "") ? { qty: 1, unit: "pc", text: "1 pc" } : null);
      const primary = catById.get(p._primary_category_id) ?? catById.get(p._category_ids?.[0]);
      return {
        store: "shwapno",
        id: String(p.id),
        sku: p.sku ?? null,
        name: p.name.trim(),
        url: `${BASE}/${p.seName}`,
        image: p.picture?.largeDeviceUrl?.imageUrl ?? p.picture?.smallDeviceUrl?.imageUrl ?? null,
        price,
        regular_price: regular,
        discount_pct: regular > price ? round(((regular - price) / regular) * 100, 0) : 0,
        in_stock: p.stock === "InStock",
        sales_unit: p.unit || null,
        size,
        size_label: size ? (size.text === "per kg" ? "per kg" : formatSize(size)) : null,
        unit_price: unitPrice(price, size),
        variants: (p.uomOptions ?? []).map((o) => o.name),
        category_path: primary?.path ?? [],
        category_paths: (p._category_ids ?? []).map((id) => catById.get(id)?.path).filter(Boolean),
      };
    });
    return { products, collected_at: raw.collected_at };
  },
};
