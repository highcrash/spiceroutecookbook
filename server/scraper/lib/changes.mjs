// Change tracking: compare a store's freshly normalised products with the
// previous snapshot and record what was added, removed, re-priced or went
// in/out of stock. Works for every store because it runs on the adapter output.
//
// Files per store (data/<store>/):
//   snapshot.json            last known state  { taken_at, products: { id: [name, price, regular, in_stock, url] } }
//   changes/<timestamp>.json one file per run that found changes
//   price-history.json       { id: [[iso_date, price, regular, in_stock], ...] }  (appended on change only)
// Plus data/changes-log.jsonl: one summary line per store per run.

import fs from "node:fs";
import path from "node:path";
import { DATA_DIR, readJson, writeJson } from "./scrape-kit.mjs";
import { round } from "./text.mjs";

const pack = (p) => [p.name, p.price, p.regular_price, p.in_stock, p.url];

export function diffStore(storeId, products, { now = new Date() } = {}) {
  const dir = path.join(DATA_DIR, storeId);
  const snapFile = path.join(dir, "snapshot.json");
  const previous = readJson(snapFile);
  const current = Object.fromEntries(products.map((p) => [p.id, pack(p)]));
  const takenAt = now.toISOString();

  const result = { store: storeId, at: takenAt, baseline: !previous, total: products.length, added: [], removed: [], price: [], stock: [] };

  if (previous) {
    const old = previous.products;
    for (const [id, cur] of Object.entries(current)) {
      const prev = old[id];
      if (!prev) {
        result.added.push({ id, name: cur[0], price: cur[1], url: cur[4] });
        continue;
      }
      if (Math.abs((prev[1] ?? 0) - (cur[1] ?? 0)) >= 0.01) {
        result.price.push({
          id, name: cur[0], url: cur[4], old: prev[1], new: cur[1],
          change: round(cur[1] - prev[1]), pct: prev[1] ? round(((cur[1] - prev[1]) / prev[1]) * 100, 1) : null,
        });
      }
      if (prev[3] !== cur[3]) result.stock.push({ id, name: cur[0], url: cur[4], in_stock: cur[3] });
    }
    for (const [id, prev] of Object.entries(old)) {
      if (!current[id]) result.removed.push({ id, name: prev[0], price: prev[1], url: prev[4] });
    }
  }

  result.counts = {
    added: result.added.length, removed: result.removed.length,
    price_up: result.price.filter((c) => c.change > 0).length,
    price_down: result.price.filter((c) => c.change < 0).length,
    back_in_stock: result.stock.filter((c) => c.in_stock).length,
    out_of_stock: result.stock.filter((c) => !c.in_stock).length,
  };
  const changed = Object.values(result.counts).some((n) => n > 0);

  // Price history: record first sighting and every change.
  const histFile = path.join(dir, "price-history.json");
  const history = readJson(histFile, {});
  const day = takenAt.slice(0, 10);
  for (const p of products) {
    const h = (history[p.id] ??= []);
    const last = h[h.length - 1];
    if (!last || last[1] !== p.price || last[2] !== p.regular_price || last[3] !== p.in_stock) {
      h.push([day, p.price, p.regular_price, p.in_stock]);
    }
  }
  writeJson(histFile, history);

  if (changed) {
    const stamp = takenAt.replace(/:/g, "").slice(0, 15); // 2026-11-25T0930
    writeJson(path.join(dir, "changes", `${stamp}.json`), result);
  }
  writeJson(snapFile, { taken_at: takenAt, products: current });
  fs.appendFileSync(
    path.join(DATA_DIR, "changes-log.jsonl"),
    JSON.stringify({ store: storeId, at: takenAt, baseline: result.baseline, total: result.total, ...result.counts }) + "\n",
  );
  return result;
}

/** Most recent change files across stores (newest first). */
export function recentChanges({ store = null, limit = 20 } = {}) {
  const out = [];
  const stores = store ? [store] : fs.readdirSync(DATA_DIR, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
  for (const s of stores) {
    const dir = path.join(DATA_DIR, s, "changes");
    if (!fs.existsSync(dir)) continue;
    for (const f of fs.readdirSync(dir).filter((f) => f.endsWith(".json"))) out.push({ store: s, file: path.join(dir, f), stamp: f });
  }
  out.sort((a, b) => b.stamp.localeCompare(a.stamp));
  return out.slice(0, limit).map((x) => readJson(x.file));
}

export function priceHistory(storeId, productId) {
  return readJson(path.join(DATA_DIR, storeId, "price-history.json"), {})[productId] ?? [];
}
