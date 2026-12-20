// River Fish (riverfish.com.bd) is a Shopify store.
import { run } from "../lib/scrape-kit.mjs";
import { scrapeShopify } from "../lib/platforms/shopify.mjs";

run(() => scrapeShopify({ storeId: "riverfish", base: "https://riverfish.com.bd" }));
