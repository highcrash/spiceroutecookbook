import { loadStores, STORE_DATA_DIR } from '../src/lib/products.ts';
const stores = await loadStores();
const cats = new Map<string, number>();
for (const s of stores) { const { products } = s.load(STORE_DATA_DIR); for (const p of products) { const c = (p.category_path || []).slice(0, 2).join(' > '); cats.set(`${s.id}: ${c}`, (cats.get(`${s.id}: ${c}`) || 0) + 1); } }
console.log([...cats.entries()].sort((a, b) => b[1] - a[1]).slice(0, 70).map(([k, v]) => `${v}\t${k}`).join('\n'));
const sh = stores.find((s: any) => s.id === 'shwapno').load(STORE_DATA_DIR).products;
for (const p of sh.filter((x: any) => /onion|potato|garlic/i.test(x.name)).slice(0, 8)) console.log(p.name, p.price, JSON.stringify(p.size), JSON.stringify(p.unit_price), (p.category_path || []).join('>'));
