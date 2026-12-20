import fs from 'node:fs';
const dir = new URL('../src/', import.meta.url);
const edit = (file, pairs) => {
  const p = new URL(file, dir);
  let s = fs.readFileSync(p, 'utf8');
  for (const [a, b] of pairs) { if (s.includes(b.slice(0, 60)) && !s.includes(a)) continue; if (!s.includes(a)) throw new Error(`${file}: missing ${a.slice(0, 50)}`); s = s.split(a).join(b); }
  fs.writeFileSync(p, s);
};
edit('app.ts', [
  ["import aiAdminRoutes from './routes/ai-admin.ts';", "import aiAdminRoutes from './routes/ai-admin.ts';\nimport cookingRoutes from './routes/cooking.ts';"],
  ['  await app.register(aiAdminRoutes);', '  await app.register(aiAdminRoutes);\n  await app.register(cookingRoutes);'],
]);
edit('seed.ts', [
  ["import { seedAiDefaults } from './lib/ai.ts';", "import { seedAiDefaults } from './lib/ai.ts';\nimport { applyNutritionSeed } from './lib/nutrition.ts';"],
  ['  await seedAiDefaults(db);', '  await seedAiDefaults(db);\n  const nut = await applyNutritionSeed(db);\n  if (nut) log(`nutrition added for ${nut} ingredients`);'],
]);
console.log('patched');
