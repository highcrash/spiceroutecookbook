// Store registry: every store here gets a column in the UI, is searched, and is
// updated by `node update.mjs`.
//
// To add a store:
//   1. write scrapers/<id>.mjs using lib/scrape-kit.mjs -> saveStore("<id>", {...})
//      (see scrapers/onatural.mjs for a small example, lib/platforms/shopify.mjs
//      for any Shopify shop)
//   2. add one makeStore({...}) line below.
// Stores with their own raw format (Shwapno, Unimart) have custom adapters.
import shwapno from "./shwapno.mjs";
import unimart from "./unimart.mjs";
import { makeStore } from "./generic.mjs";

export const STORES = [
  shwapno,
  unimart,
  makeStore({ id: "meenabazar", name: "Meena Bazar", homepage: "https://meenabazaronline.com", color: "#e4002b" }),
  makeStore({ id: "agora", name: "Agora", homepage: "https://agorasuperstores.com", color: "#f28c00" }),
  makeStore({ id: "princebazar", name: "Prince Bazar", homepage: "https://princebazarbd.com", color: "#6a1b9a" }),
  makeStore({ id: "bengalmeat", name: "Bengal Meat", homepage: "https://bengalmeat.com", color: "#d4a000" }),
  makeStore({ id: "khaasfood", name: "Khaas Food", homepage: "https://www.khaasfood.com", color: "#008129" }),
  makeStore({ id: "holybasket", name: "Holy Basket", homepage: "https://holybasketbd.com", color: "#2c6632" }),
  makeStore({ id: "onatural", name: "O'Natural", homepage: "https://onaturalbd.com", color: "#8d6e63" }),
  makeStore({ id: "riverfish", name: "River Fish", homepage: "https://riverfish.com.bd", color: "#0b6fa4" }),
  // Not active:
  //   ghorerbazar  - site blocks automated access (scraper kept in scrapers/ghorerbazar.mjs)
  //   pandamart    - foodpanda blocks automated access (PerimeterX)
  //   chaldal      - site was down (Cloudflare 522) when this was built; revisit
];
