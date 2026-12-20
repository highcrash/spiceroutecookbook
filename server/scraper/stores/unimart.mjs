// Unimart adapter: raw scrape -> normalised products.
// Reads data/unimart/products.json if present, else the original data/products.json.
import fs from "node:fs";
import path from "node:path";
import { parseSize, formatSize, unitPrice, round } from "../lib/text.mjs";

const SITE = "https://www.unimart.online";

export default {
  id: "unimart",
  name: "Unimart",
  homepage: SITE,
  color: "#0a7d3b",
  scraper: "scrapers/unimart.mjs",

  dataFiles(dataDir) {
    const dir = path.join(dataDir, "unimart");
    const base = fs.existsSync(path.join(dir, "products.json")) ? dir : dataDir;
    return { products: path.join(base, "products.json"), categories: path.join(base, "categories.json") };
  },

  load(dataDir) {
    const files = this.dataFiles(dataDir);
    if (!fs.existsSync(files.products)) return { products: [], collected_at: null };
    const raw = JSON.parse(fs.readFileSync(files.products, "utf8"));

    const products = raw.products.map((p) => {
      const regular = Number(p.price ?? 0);
      const d = Number(p.discount ?? 0);
      let price = regular;
      if (d > 0) price = p.discount_type === "amount" ? regular - d : regular * (1 - d / 100);
      price = round(Math.max(price, 0));
      const unit = p.unit?.unit ?? p.unit_type ?? null;
      const size = parseSize(p.name, unit);
      const path_ = (p.category_ids ?? []).map((c) => c.name?.trim()).filter(Boolean);
      return {
        store: "unimart",
        id: String(p.id),
        sku: p.code ?? null,
        name: String(p.name).replace(/\s+/g, " ").trim(),
        url: `${SITE}/item-details?id=${p.id}`,
        image: p.image_full_url ?? null,
        price,
        regular_price: regular,
        discount_pct: regular > price ? round(((regular - price) / regular) * 100, 0) : 0,
        in_stock: Number(p.stock ?? 0) > 0 && p.status !== 0,
        sales_unit: unit,
        size,
        size_label: size ? formatSize(size) : null,
        unit_price: unitPrice(price, size),
        variants: [],
        category_path: path_,
        category_paths: [path_],
      };
    });
    return { products, collected_at: raw.collected_at };
  },
};
