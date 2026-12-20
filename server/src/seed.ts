// First-start data: ingredients + aliases from data/seed, the label / cuisine / source lists.
import fs from 'node:fs';
import path from 'node:path';
import type { Db } from './db.ts';
import { config } from './config.ts';
import { norm } from './lib/text.ts';
import { seedAiDefaults } from './lib/ai.ts';
import { applyNutritionSeed } from './lib/nutrition.ts';

export const LABELS = ['Spicy', 'Tangy', 'Sweet', 'Snacks', 'Juice', 'Main Dish', 'Dessert', 'Soup', 'Salad', 'Stock', 'Sauce', 'Side', 'Breakfast', 'Rice', 'Curry', 'Bhorta', 'Bread', 'Drink'];
export const CUISINES = ['Bangladeshi', 'Indian', 'Italian', 'Thai', 'Chinese', 'Continental', 'Bhutanese', 'Greek', 'Mexican', 'Middle Eastern', 'Japanese', 'Korean', 'Fusion'];
export const SOURCES = ['My fusion', 'My Ramiz Chef', 'Rajshahi Cook style', 'Bhutan Special', "Ma's recipe"];

/** Adds every seed ingredient the database doesn't have yet (first start and after the list grows).
 *  Ingredients already there are never changed. Returns how many were added. */
export async function seedIfEmpty(db: Db, log: (m: string) => void = console.log): Promise<number> {
  const file = path.join(config.seedDir, 'ingredients.json');
  const list = JSON.parse(fs.readFileSync(file, 'utf8')) as any[];
  const have = new Set((await db.query<{ id: string }>('SELECT id FROM ingredients')).map((r) => r.id));
  const missing = list.filter((i) => !have.has(i.id));
  if (missing.length) {
    await db.tx(async (t) => {
      for (const i of missing) {
        await t.query(
          `INSERT INTO ingredients (id, name_en, name_bn, name_banglish, category, default_prep_unit, piece_weight_g, g_per_tsp, g_per_cup, density, typical_per_serving_g, edible_pct)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) ON CONFLICT (id) DO NOTHING`,
          [i.id, i.name_en, i.name_bn, i.name_banglish, i.category, i.default_prep_unit || 'g', i.piece_weight_g ?? null, i.g_per_tsp ?? null, i.g_per_cup ?? null, i.density ?? null, i.typical_per_serving_g ?? null, i.edible_pct ?? 100],
        );
        const aliases = [...new Set((i.aliases as string[]).map(norm).filter(Boolean))];
        if (aliases.length) {
          // one multi-row insert per ingredient keeps the first start fast
          const vals = aliases.map((_, k) => `($${k * 2 + 1}, $${k * 2 + 2}, 'seed')`).join(',');
          await t.query(`INSERT INTO ingredient_aliases (alias_norm, ingredient_id, source) VALUES ${vals} ON CONFLICT DO NOTHING`, aliases.flatMap((a) => [a, i.id]));
        }
      }
    });
    log(`seeded ${missing.length} ingredients`);
  }
  // names that moved to a more specific ingredient: drop the old seed alias (a person's own aliases stay)
  const movesFile = path.join(config.seedDir, 'alias-moves.json');
  if (fs.existsSync(movesFile)) {
    let moved = 0;
    for (const [alias, from, to] of JSON.parse(fs.readFileSync(movesFile, 'utf8')) as [string, string, string][]) {
      const r = await db.query(`DELETE FROM ingredient_aliases WHERE alias_norm = $1 AND ingredient_id = $2 AND source = 'seed'
        AND EXISTS (SELECT 1 FROM ingredient_aliases WHERE alias_norm = $1 AND ingredient_id = $3) RETURNING 1`, [norm(alias), from, to]);
      moved += r.length;
    }
    if (moved) log(`moved ${moved} names to more specific ingredients`);
  }
  for (const [table, names] of [['labels', LABELS], ['cuisines', CUISINES], ['sources', SOURCES]] as const) {
    const n = await db.one<{ n: number }>(`SELECT count(*)::int AS n FROM ${table}`);
    if ((n?.n ?? 0) > 0) continue;
    for (const [k, name] of names.entries()) {
      if (table === 'labels') await db.query('INSERT INTO labels (name, sort) VALUES ($1, $2) ON CONFLICT DO NOTHING', [name, k]);
      else await db.query(`INSERT INTO ${table} (name) VALUES ($1) ON CONFLICT DO NOTHING`, [name]);
    }
  }
  await seedAiDefaults(db);
  const nut = await applyNutritionSeed(db);
  if (nut) log(`nutrition added for ${nut} ingredients`);
  const s = await db.one('SELECT 1 FROM settings WHERE key = $1', ['ai_limits']);
  if (!s) await db.query('INSERT INTO settings (key, value) VALUES ($1, $2)', ['ai_limits', JSON.stringify({ monthly_requests: 500, monthly_budget_usd: 3, max_usd: 5, per_user_requests: 100, per_user_usd: 1, warn_pct: 80 })]);
  return missing.length;
}
