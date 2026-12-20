// Nutrition seed (SRD §5.14) and the "Fill nutrition" helper for new ingredients.
import fs from 'node:fs';
import path from 'node:path';
import type { Db } from '../db.ts';
import { config } from '../config.ts';
import { getMatcher } from './matcher.ts';
import { callAI, AiUnavailable } from './ai.ts';

let table: { source: string; values: Record<string, number[]> } | null = null;
function load() {
  if (!table) table = JSON.parse(fs.readFileSync(path.join(config.seedDir, 'nutrition.json'), 'utf8'));
  return table!;
}

/** Fill nutrition for ingredients that have none yet (runs on every start; never overwrites a person's values). */
export async function applyNutritionSeed(db: Db): Promise<number> {
  const t = load();
  let n = 0;
  for (const [id, v] of Object.entries(t.values)) {
    const r = await db.query(`UPDATE ingredients SET kcal_100g = $2, protein_100g = $3, carbs_100g = $4, fat_100g = $5, fibre_100g = $6, sugar_100g = $7, sodium_mg_100g = $8, nutrition_source = $9
      WHERE id = $1 AND kcal_100g IS NULL RETURNING id`, [id, ...v.slice(0, 7), t.source]);
    n += r.length;
  }
  return n;
}

const SCHEMA = { type: 'object', additionalProperties: false, required: ['found', 'kcal_100g', 'protein_100g', 'carbs_100g', 'fat_100g'],
  properties: { found: { type: 'boolean' }, kcal_100g: { type: ['number', 'null'] }, protein_100g: { type: ['number', 'null'] }, carbs_100g: { type: ['number', 'null'] }, fat_100g: { type: ['number', 'null'] } } };

/** Known ingredient -> seed table; otherwise AI estimate (counts toward the AI limit). */
export async function suggestNutrition(db: Db, userId: number, name: string) {
  const m = (await getMatcher(db)).match(name);
  const t = load();
  if (m && t.values[m.id]) { const v = t.values[m.id]; return { found: true, source: `USDA (as ${m.id.replace(/_/g, ' ')})`, kcal_100g: v[0], protein_100g: v[1], carbs_100g: v[2], fat_100g: v[3] }; }
  try {
    const r = await callAI(db, { job: 'SUGGEST', userId, system: 'Give typical nutrition per 100 g of the raw food named, from USDA-style reference data. If the name is not a food, set found to false.', text: `Food: ${name}`, schema: SCHEMA, maxTokens: 2000 });
    if (!r.data?.found) return { found: false, message: 'Not a food I know. Type the values from the pack label.' };
    return { ...r.data, source: `an AI estimate (${r.connection})` };
  } catch (e: any) {
    return { found: false, message: e instanceof AiUnavailable ? `${e.message} You can type the values from the pack label.` : 'Not found. Type the values from the pack label.' };
  }
}
