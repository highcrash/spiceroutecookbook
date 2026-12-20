import { openDb } from '../src/db.ts';
import { config } from '../src/config.ts';
import { buildDiaryHtml, renderPdf } from '../src/lib/diary.ts';
const db = await openDb({ dir: config.pgliteDir });
const out = process.argv[3];
for (const style of process.argv[2].split(',')) {
  const { html, count } = await buildDiaryHtml(db, 1, { style: style as any, which: 'all', order: 'cuisine', include: { photos: true, story: true, nutrition: true, cost: true }, page_size: 'A5' }, 'Aupee');
  const pages = await renderPdf(html, `${out}/diary-${style}.pdf`, 'A5');
  console.log(style, count, 'recipes', pages, 'pages');
}
await db.close();
