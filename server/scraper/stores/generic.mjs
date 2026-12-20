// Generic adapter for any scraper that writes the standard product format
// (see lib/scrape-kit.mjs). Usage in stores/index.mjs:
//   makeStore({ id: "riverfish", name: "River Fish", homepage: "https://riverfish.com.bd", color: "#0b6fa4" })
import fs from "node:fs";
import path from "node:path";
import { parseSize, formatSize, unitPrice, round } from "../lib/text.mjs";

export function makeStore({ id, name, homepage, color = "#666", scraper = `scrapers/${id}.mjs`, sizeFrom }) {
  return {
    id,
    name,
    homepage,
    color,
    scraper,

    dataFiles(dataDir) {
      return { products: path.join(dataDir, id, "products.json"), categories: path.join(dataDir, id, "categories.json") };
    },

    load(dataDir) {
      const file = this.dataFiles(dataDir).products;
      if (!fs.existsSync(file)) return { products: [], collected_at: null };
      const raw = JSON.parse(fs.readFileSync(file, "utf8"));
      const products = raw.products
        .filter((p) => p.price != null && p.price > 0)
        .map((p) => {
          const price = Number(p.price);
          const regular = Number(p.regular_price || price);
          // The store's own unit field ("500g", "KG", "10 kg") is more reliable than
          // sizes mentioned in names ("Rui Fish (3.5kg Up-5kg)"), so try it first.
          const size = (sizeFrom ? sizeFrom(p) : null) ?? (p.unit ? parseSize(p.unit) : null) ?? parseSize(p.name, p.unit);
          const path_ = p.category_path ?? [];
          return {
            store: id,
            id: String(p.id),
            sku: p.sku ?? null,
            name: p.name,
            url: p.url,
            image: p.image,
            price,
            regular_price: regular,
            discount_pct: regular > price ? round(((regular - price) / regular) * 100, 0) : 0,
            in_stock: p.in_stock !== false,
            sales_unit: p.unit ?? null,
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
}
