// Recipe diary PDF (SRD §5.17): pick recipes, order into sections, render a handwritten-style book with
// headless Chromium. Pages are fixed-size boxes paginated in the page itself, so contents and the
// ingredient index get real page numbers. No AI.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import type { Db, Row } from '../db.ts';
import { ROOT, config } from '../config.ts';
import { recipeView } from './recipes.ts';

export type DiaryStyle = 'bujo' | 'framed' | 'notebook' | 'journal' | 'cards';
export interface DiaryOptions {
  title?: string; style: DiaryStyle;
  which: 'all' | 'picked' | 'dates' | 'cuisine' | 'label' | 'cooklist';
  ids?: number[]; from?: string; to?: string; cuisines?: string[]; labels?: string[]; cook_list_id?: number;
  order: 'alpha' | 'cuisine' | 'date' | 'label';
  include: { photos?: boolean; story?: boolean; nutrition?: boolean; cost?: boolean; scans?: boolean; history?: boolean };
  page_size: 'A5' | 'A4' | 'Letter'; duplex?: boolean;
}
const SIZES = { A5: [148, 210], A4: [210, 297], Letter: [216, 279] } as const;

const esc = (s: unknown) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));
const bn = (s: string) => /[\u0980-\u09FF]/.test(s);

export async function selectRecipes(db: Db, ownerId: number, o: DiaryOptions): Promise<Row[]> {
  const where = ['r.owner_id = $1', 'NOT r.is_placeholder'];
  const params: unknown[] = [ownerId];
  const p = (v: unknown) => { params.push(v); return `$${params.length}`; };
  if (o.which === 'picked' && o.ids?.length) where.push(`r.id = ANY(${p(o.ids)})`);
  if (o.which === 'dates') {
    if (o.from) where.push(`(r.created_at >= ${p(o.from)}::date OR EXISTS (SELECT 1 FROM cook_history h WHERE h.recipe_id = r.id AND h.cooked_on >= $${params.length}::date))`);
    if (o.to) where.push(`(r.created_at < (${p(o.to)}::date + 1) OR EXISTS (SELECT 1 FROM cook_history h WHERE h.recipe_id = r.id AND h.cooked_on <= $${params.length}::date))`);
  }
  if (o.which === 'cuisine' && o.cuisines?.length) where.push(`c.name = ANY(${p(o.cuisines)})`);
  if (o.which === 'label' && o.labels?.length) where.push(`EXISTS (SELECT 1 FROM recipe_labels rl JOIN labels l ON l.id = rl.label_id WHERE rl.recipe_id = r.id AND l.name = ANY(${p(o.labels)}))`);
  if (o.which === 'cooklist' && o.cook_list_id) where.push(`r.id IN (SELECT recipe_id FROM cook_list_items i JOIN cook_lists cl ON cl.id = i.cook_list_id WHERE cl.id = ${p(o.cook_list_id)} AND cl.owner_id = $1)`);
  return db.query(`SELECT r.id, r.title, r.created_at, c.name AS cuisine,
      (SELECT l.name FROM recipe_labels rl JOIN labels l ON l.id = rl.label_id WHERE rl.recipe_id = r.id ORDER BY l.sort LIMIT 1) AS first_label
    FROM recipes r LEFT JOIN cuisines c ON c.id = r.cuisine_id WHERE ${where.join(' AND ')} ORDER BY lower(r.title)`, params);
}

function sectionOf(r: Row, order: DiaryOptions['order']): string {
  if (order === 'alpha') { const ch = r.title.trim()[0]?.toUpperCase() ?? '#'; return /[A-Z]/.test(ch) ? ch : bn(ch) ? 'বাংলা' : '#'; }
  if (order === 'cuisine') return r.cuisine || 'Other';
  if (order === 'label') return r.first_label || 'Other';
  return new Date(r.created_at).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
}

function fontFaces(web = false): string {
  const fs_ = path.join(ROOT, 'node_modules', '@fontsource');
  const f = (pkg: string, family: string, files: [string, number][]) => files.map(([file, w]) => {
    const p = path.join(fs_, pkg, 'files', file);
    return fs.existsSync(p) ? `@font-face{font-family:'${family}';src:url('${web ? `/api/diary-assets/fonts/${pkg}/files/${file}` : pathToFileURL(p).href}') format('woff2');font-weight:${w};}` : '';
  }).join('');
  return [
    f('caveat', 'Caveat', [['caveat-latin-400-normal.woff2', 400], ['caveat-latin-700-normal.woff2', 700]]),
    f('sacramento', 'Sacramento', [['sacramento-latin-400-normal.woff2', 400]]),
    f('dancing-script', 'Dancing Script', [['dancing-script-latin-700-normal.woff2', 700]]),
    f('architects-daughter', 'Architects Daughter', [['architects-daughter-latin-400-normal.woff2', 400]]),
    f('kalam', 'Kalam', [['kalam-latin-400-normal.woff2', 400], ['kalam-latin-700-normal.woff2', 700]]),
    f('special-elite', 'Special Elite', [['special-elite-latin-400-normal.woff2', 400]]),
    f('galada', 'Galada', [['galada-bengali-400-normal.woff2', 400], ['galada-latin-400-normal.woff2', 400]]),
    f('hind-siliguri', 'Hind Siliguri', [['hind-siliguri-bengali-400-normal.woff2', 400], ['hind-siliguri-latin-400-normal.woff2', 400]]),
    f('patrick-hand', 'Patrick Hand', [['patrick-hand-latin-400-normal.woff2', 400]]),
    f('reenie-beanie', 'Reenie Beanie', [['reenie-beanie-latin-400-normal.woff2', 400]]),
    f('cormorant-garamond', 'Cormorant Garamond', [['cormorant-garamond-latin-600-normal.woff2', 600]]),
  ].join('\n');
}

const STYLE_CSS: Record<DiaryStyle, string> = {
  bujo: `.page{background-color:#fdfcf9;background-image:radial-gradient(#cfc8bd .35mm,transparent .4mm);background-size:5mm 5mm;font-family:Caveat,'Galada',cursive;color:#1f1b18}
    .title-small{font:600 7mm 'Cormorant Garamond',serif;letter-spacing:.3em;text-align:center;text-transform:uppercase}
    .title{font:400 13mm/1 Sacramento,cursive;text-align:center}.meta{text-align:center;color:#6f655c}
    .photo{width:46%;margin:3mm auto;aspect-ratio:1;border-radius:50%;background:#f3f1ec;border:.4mm solid #b9b2a8;padding:3mm}.photo img{width:100%;height:100%;object-fit:cover;border-radius:50%;filter:saturate(1.2) contrast(.92) brightness(1.05);-webkit-mask-image:radial-gradient(circle,#000 60%,transparent 71%)}
    h3{font:400 9mm/1 Sacramento,cursive;margin:3mm 0 1mm}ul{list-style:none;padding:0;margin:0}li::before{content:'- '}.ings{columns:2;column-gap:6mm}.pno{color:#6f655c}`,
  framed: `.page{background-color:#fffdf9;background-image:radial-gradient(#ddd6cb .3mm,transparent .35mm);background-size:4.5mm 4.5mm;font-family:'Architects Daughter',cursive;color:#b35f22}
    .deco{position:absolute;inset:7mm;border:.35mm solid #2b2b33;outline:.35mm solid #2b2b33;outline-offset:-3mm;box-shadow:inset 0 0 0 5.5mm #fffdf9,inset 0 0 0 6.1mm #2b2b33}
    .deco::before,.deco::after{content:'';position:absolute;width:12mm;height:12mm;border:.35mm solid #2b2b33;background:#fffdf9;box-shadow:inset 0 0 0 3mm #fffdf9,inset 0 0 0 3.35mm #2b2b33}.deco::before{left:-4mm;top:-4mm}.deco::after{right:-4mm;bottom:-4mm}
    .sheet{padding:18mm 17mm 16mm}.title{font:700 12mm/1.1 'Dancing Script',cursive;color:#9c3b2a;transform:rotate(-3deg);transform-origin:left}.title-small{display:none}.meta{color:#9c3b2a}
    .photo{float:right;width:38%;margin:0 0 3mm 4mm;shape-outside:circle(50%)}.photo img{width:100%;aspect-ratio:1;object-fit:cover;border-radius:50%;-webkit-mask-image:radial-gradient(circle,#000 62%,transparent 71%)}
    h3{font-size:4.5mm;letter-spacing:.06em;margin:3mm 0 1mm}ul{list-style:none;padding:0;margin:0}li::before{content:'- '}.pno{color:#8a8282}`,
  notebook: `.page{background-color:#fdfdf8;background-image:repeating-linear-gradient(180deg,transparent 0 6.4mm,#c9dcef 6.4mm 6.6mm);background-position:0 12mm;font-family:'Patrick Hand','Galada',cursive;color:#1f3a68}
    .deco{position:absolute;left:16mm;top:0;bottom:0;border-left:.5mm solid #e58a8a}.deco::before{content:'';position:absolute;left:-12mm;top:8mm;bottom:8mm;width:4mm;background:radial-gradient(circle,#d8d4c8 1.6mm,transparent 1.7mm) 0 0/4mm 12mm repeat-y}
    .sheet{padding:10mm 9mm 12mm 21mm}.title{font:400 11mm/1.1 'Patrick Hand',cursive;color:#b3261e;text-decoration:underline;text-decoration-thickness:.5mm;text-underline-offset:2mm}.title-small{display:none}
    .photo{float:right;width:36%;margin:0 0 3mm 4mm;transform:rotate(3deg);background:#fff;padding:1.5mm;box-shadow:0 .6mm 2mm rgba(0,0,0,.25)}.photo img{width:100%;aspect-ratio:1;object-fit:cover}
    h3{font:400 6.5mm 'Patrick Hand';color:#b3261e;margin:3mm 0 0}ul{list-style:none;padding:0;margin:0}li::before{content:'☐ ';font-size:.9em}.ings{columns:2;column-gap:5mm}.story{transform:rotate(-1deg);color:#6b4a2b}`,
  journal: `.page{background-color:#f6efe1;background-image:radial-gradient(#d3c6ab .35mm,transparent .4mm);background-size:5mm 5mm;font-family:Kalam,'Galada',cursive;color:#2e2b2b}
    .deco{position:absolute;right:0;top:20mm;width:7mm;height:30mm;background:#5170ff;border-radius:2mm 0 0 2mm}
    .title{font:700 10mm/1.1 Kalam,cursive}.title-small{display:none}.photo{float:left;width:42%;margin:0 5mm 3mm 0;background:#fff;padding:2.5mm 2.5mm 8mm;transform:rotate(-3deg);box-shadow:0 1mm 3mm rgba(0,0,0,.22)}.photo img{width:100%;aspect-ratio:1;object-fit:cover}
    h3{font:700 5mm Kalam;color:#d72f28;border-bottom:.4mm dashed #d72f28;margin:3mm 0 1mm}ul{padding-left:4mm;margin:0}.story{background:#fff3d9;padding:2.5mm 3mm;transform:rotate(1.2deg);box-shadow:0 .5mm 1.5mm rgba(0,0,0,.15)}
    .pno{left:50%;right:auto;transform:translateX(-50%);width:8mm;height:8mm;background:#d72f28;color:#fff;display:grid;place-items:center;clip-path:polygon(29% 0,71% 0,100% 29%,100% 71%,71% 100%,29% 100%,0 71%,0 29%)}`,
  cards: `.page{background:#fff;font-family:'Reenie Beanie','Galada',cursive;color:#1f3a68}.sheet{padding:8mm}.flow{font-size:1.25em;line-height:1.15}
    .flow{background-color:#fbf6e9;background-image:repeating-linear-gradient(180deg,transparent 0 5.6mm,#b9cde6 5.6mm 5.8mm);background-position:0 15mm;border-radius:1mm;box-shadow:0 .6mm 2mm rgba(0,0,0,.18);outline:.5mm dashed #c9c2b9;outline-offset:2.5mm;padding:4mm 5mm}
    .title{font:400 5mm 'Special Elite',monospace;color:#2e2b2b;border-bottom:.5mm solid #d72f28;padding-bottom:1.5mm}.recipe .head .title::before{content:'RECIPE FOR: '}.title-small{display:none}.meta{font:400 3.2mm 'Special Elite',monospace;color:#5e5757}
    .photo{float:right;width:26%;margin:1mm 0 2mm 3mm;border:1.5mm solid #fff;transform:rotate(4deg);box-shadow:0 .5mm 1.5mm rgba(0,0,0,.25)}.photo img{width:100%;aspect-ratio:1;object-fit:cover}
    h3{font:400 3.4mm 'Special Elite',monospace;color:#5e5757;margin:2mm 0 0}ul{list-style:none;padding:0;margin:0}.ings{columns:2;column-gap:4mm}.story{color:#b3261e}.pno{font:400 3mm 'Special Elite',monospace;color:#9a8f80}`,
};

function recipeBlocks(r: Row, o: DiaryOptions, photoPath: (id: number) => string | null, section: string | null = null): string {
  const inc = o.include;
  const groups: { title: string | null; lines: Row[] }[] = [];
  for (const l of r.lines) { const g = groups.find((x) => x.title === (l.group ?? null)); if (g) g.lines.push(l); else groups.push({ title: l.group ?? null, lines: [l] }); }
  const meta = [r.yield_kind === 'quantity' ? `makes ${r.yield_qty}${r.yield_unit ?? ''}` : `serves ${r.yield_qty}`, (r.prep_min || r.cook_min) ? `${(r.prep_min || 0) + (r.cook_min || 0)} min` : '', r.source ?? r.cuisine ?? ''].filter(Boolean).join(' · ');
  const cover = inc.photos !== false && r.cover_photo_id ? photoPath(r.cover_photo_id) : null;
  const t = r.totals;
  const blocks: string[] = [];
  if (section) blocks.push(`<div class="block sec-head">${esc(section)}</div>`);
  blocks.push(`<div class="block head" id="r${r.id}" data-keep><div class="title-small">${esc(r.cuisine ?? '')}</div><div class="title"${bn(r.title) ? ' lang="bn"' : ''}>${esc(r.title)}</div>
    <div class="meta">${r.title_bn ? `<span lang="bn">${esc(r.title_bn)}</span> · ` : ''}${esc(meta)}</div></div>`);
  if (cover) blocks.push(`<div class="block photo-block" data-keep><div class="photo"><img src="${cover}"></div></div>`);
  blocks.push(`<div class="block"><h3>${o.style === 'bujo' ? 'ingredients:' : 'Ingredients'}</h3></div>`);
  for (const g of groups) {
    if (g.title) blocks.push(`<div class="block grp">${esc(g.title)}</div>`);
    blocks.push(`<div class="block"><ul class="ings">${g.lines.map((l) => `<li><b>${esc(l.qty_text)}</b> ${esc(String(l.display_name).toLowerCase())}${l.prep ? `, ${esc(l.prep)}` : ''}</li>`).join('')}</ul></div>`);
  }
  blocks.push(`<div class="block"><h3>${o.style === 'bujo' ? 'method:' : o.style === 'journal' ? 'How to' : 'Method'}</h3></div>`);
  r.steps.forEach((s: Row, k: number) => blocks.push(`<div class="block step">${k + 1}. ${esc(s.text)}</div>`));
  if (inc.story !== false && r.story) blocks.push(`<div class="block story"><b>${o.style === 'bujo' ? '- note: ' : 'Story · '}</b>${esc(r.story)}</div>`);
  const extra = [inc.nutrition !== false && t.kcal ? `≈ ${Math.round(t.per_serving.kcal / 5) * 5} kcal a serving` : '', inc.cost && t.priced ? `≈ ৳${Math.round(t.per_serving.cost)} a serving` : ''].filter(Boolean).join(' · ');
  if (extra) blocks.push(`<div class="block small">${esc(extra)}</div>`);
  if (inc.history) { const c = r.history.filter((h: Row) => h.kind === 'cooked').slice(0, 3); if (c.length) blocks.push(`<div class="block small">Cooked: ${c.map((h: Row) => new Date(h.at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })).join(', ')}</div>`); }
  if (inc.scans) { const scans = r.photos.filter((p: Row) => p.kind === 'scan').map((p: Row) => photoPath(p.id)).filter(Boolean); if (scans.length) blocks.push(`<div class="block scans">${scans.slice(0, 3).map((s: string) => `<img src="${s}">`).join('')}</div>`); }
  return blocks.join('\n');
}

export async function buildDiaryHtml(db: Db, ownerId: number, o: DiaryOptions, ownerName: string, web = false, limit = 0): Promise<{ html: string; count: number }> {
  const sel = await selectRecipes(db, ownerId, o);
  const sections = new Map<string, Row[]>();
  const sorted = o.order === 'date' ? [...sel].sort((a, b) => +new Date(a.created_at) - +new Date(b.created_at)) : sel;
  for (const r of sorted) { const s = sectionOf(r, o.order); (sections.get(s) ?? sections.set(s, []).get(s)!).push(r); }
  const photos = new Map((await db.query('SELECT id, path FROM photos WHERE owner_id = $1', [ownerId])).map((p) => [p.id, p.path]));
  const pp = (id: number) => { const p = photos.get(id); if (!p) return null; if (web) return `/api/photos/${id}`; const f = path.join(config.uploadDir, `${p}.webp`); return fs.existsSync(f) ? pathToFileURL(f).href : null; };
  const [w, h] = SIZES[o.page_size];
  const dates = sel.map((r) => new Date(r.created_at).getTime());
  const range = dates.length ? `${new Date(Math.min(...dates)).getFullYear()}${new Date(Math.max(...dates)).getFullYear() !== new Date(Math.min(...dates)).getFullYear() ? '–' + new Date(Math.max(...dates)).getFullYear() : ''}` : '';
  const title = o.title || `${ownerName}'s Recipe Diary`;
  const ingIndex = new Map<string, { name: string; recipes: Set<number> }>();
  let pages = '';
  // cover with up to 4 photos
  const views: Row[] = [];
  for (const r of limit ? sorted.slice(0, limit) : sorted) { const v = await recipeView(db, ownerId, r.id); if (v) views.push(v); }
  const covers = views.filter((v) => v.cover_photo_id).slice(0, 4).map((v) => pp(v.cover_photo_id)).filter(Boolean);
  pages += `<div class="page cover"><div class="deco"></div><div class="sheet"><div class="cover-in">
    <img class="logo" src="${web ? '/brand/spice-route-stacked.svg' : pathToFileURL(path.join(ROOT, 'web', 'public', 'brand', 'spice-route-stacked.svg')).href}">
    <div class="cover-title">${esc(title)}</div><div class="meta">${esc(range)} · ${views.length} recipe${views.length === 1 ? '' : 's'}</div>
    ${covers.length ? `<div class="collage">${covers.map((c) => `<img src="${c}">`).join('')}</div>` : ''}</div></div></div>`;
  pages += `<div class="page contents"><div class="deco"></div><div class="sheet"><div class="flow"><div class="block"><div class="title">Contents</div></div>
    ${[...sections.entries()].map(([s, rs]) => `<div class="block toc-sec">${esc(s)}</div>${rs.map((r) => `<div class="block toc"><span>${esc(r.title)}</span><span class="dots"></span><span data-pageof="r${r.id}"></span></div>`).join('')}`).join('')}</div></div><div class="pno"></div></div>`;
  for (const [s, rs] of sections) {
    rs.forEach((r, k) => {
      const v = views.find((x) => x.id === r.id);
      if (!v) return;
      for (const l of v.lines) if (l.ingredient_id) { const e = ingIndex.get(l.ingredient_id) ?? { name: String(l.display_name), recipes: new Set<number>() }; e.recipes.add(v.id); ingIndex.set(l.ingredient_id, e); }
      const sec = k === 0 && sections.size > 1 ? s : null;
      pages += `<div class="page recipe" data-title="${esc(v.title)}"><div class="deco"></div><div class="sheet"><div class="flow">${recipeBlocks(v, o, pp, sec)}</div></div><div class="pno"></div></div>`;
    });
  }
  pages += `<div class="page notes"><div class="deco"></div><div class="sheet"><div class="title" style="font-size:8mm">Notes</div><div class="lines"></div></div><div class="pno"></div></div>`;
  const idx = [...ingIndex.values()].sort((a, b) => a.name.localeCompare(b.name));
  pages += `<div class="page index"><div class="deco"></div><div class="sheet"><div class="flow"><div class="block"><div class="title">Ingredient index</div></div>
    ${idx.map((e) => `<div class="block idx"><b>${esc(e.name)}</b> → ${[...e.recipes].map((id) => `<span data-pageof="r${id}"></span>`).join(', ')}</div>`).join('')}</div></div><div class="pno"></div></div>`;

  const html = `<!doctype html><html><head><meta charset="utf-8"><style>
  ${fontFaces(web)}
  @page{size:${w}mm ${h}mm;margin:0}
  *{box-sizing:border-box}html,body{margin:0;padding:0}
  body{-webkit-print-color-adjust:exact;print-color-adjust:exact;font-size:${o.page_size === 'A5' ? 4.6 : 5.4}mm;line-height:1.35}
  :lang(bn){font-family:'Galada','Hind Siliguri',cursive}
  .page{position:relative;width:${w}mm;height:${h}mm;overflow:hidden;break-after:page;page-break-after:always}
  .sheet{position:absolute;inset:0;padding:14mm 13mm}
  ${o.duplex ? '.page.odd .sheet{transform:translateX(3mm)}.page.even .sheet{transform:translateX(-3mm)}' : ''}
  .flow{max-height:100%;overflow:hidden}.block{break-inside:avoid}
  .pno{position:absolute;bottom:6mm;right:9mm;font-size:4mm}
  .grp{font-weight:700;margin-top:1.5mm;text-transform:uppercase;font-size:.8em;letter-spacing:.06em;opacity:.75}
  .small{font-size:.85em;opacity:.8;margin-top:2mm}.scans img{width:22mm;height:28mm;object-fit:cover;transform:rotate(-2deg);margin:2mm 3mm 0 0;box-shadow:0 .5mm 1.5mm rgba(0,0,0,.2)}
  .cover-in{display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;text-align:center;gap:4mm}.logo{width:38%}
  .cover-title{font:400 12mm/1.1 Sacramento,'Dancing Script',cursive}.collage{display:grid;grid-template-columns:1fr 1fr;gap:2.5mm;width:70%}.collage img{width:100%;aspect-ratio:1;object-fit:cover;border-radius:2mm}
  .div-title{font:400 16mm/1 Sacramento,'Dancing Script',cursive;margin-top:60mm;text-align:center}.divider .meta{text-align:center}
  .toc{display:flex;gap:2mm}.toc .dots{flex:1;border-bottom:.3mm dotted currentColor;margin-bottom:1.6mm;opacity:.5}.toc-sec{font-weight:700;margin-top:3mm}
  .notes .lines{position:absolute;inset:32mm 14mm 16mm;background:repeating-linear-gradient(180deg,transparent 0 7.6mm,rgba(0,0,0,.18) 7.6mm 7.9mm)}
  .cont{opacity:.7;font-size:.8em}
  .sep{height:0;margin:5mm 8% 4mm;border-top:.35mm dashed currentColor;opacity:.35}
  .sec-head{font:400 9mm/1.1 Sacramento,'Dancing Script',cursive;text-align:center;margin:0 0 3mm;padding-bottom:1.5mm;border-bottom:.3mm solid currentColor}
  .sep + .sec-head{margin-top:1mm}
  .jot{position:relative;margin-top:5mm;border-top:.3mm dashed currentColor;background:repeating-linear-gradient(180deg,transparent 0 7.6mm,rgba(0,0,0,.14) 7.6mm 7.9mm);background-position:0 3mm}
  .jot span{position:absolute;top:.8mm;left:0;font-size:3.6mm;opacity:.6}
  .style-notebook .jot{background:none}
  ${STYLE_CSS[o.style]}
  </style></head><body class="style-${o.style}">${pages}
  <script>
  // paginate: move overflowing blocks onto continuation pages of the same recipe.
  // Runs once the handwriting fonts and photos are in, so it measures the real text.
  function layout(){
    const fits = (flow) => flow.scrollHeight <= flow.clientHeight + 1;
    // pack: a recipe that fits whole in the space left on the page before it joins that page
    const recipes = Array.from(document.querySelectorAll('.page.recipe'));
    let host = null;
    for (const pg of recipes) {
      const hflow = host && host.querySelector('.flow'), flow = pg.querySelector('.flow');
      if (hflow && fits(hflow)) {
        const sep = document.createElement('div'); sep.className = 'block sep';
        const kids = Array.from(flow.children);
        hflow.appendChild(sep); kids.forEach((k) => hflow.appendChild(k));
        if (fits(hflow)) { host.dataset.title = pg.dataset.title; pg.remove(); continue; }
        kids.forEach((k) => flow.appendChild(k)); sep.remove();
      }
      host = pg;
    }
    // grow: a page with room left gets bigger handwriting (up to 1.6x) instead of a blank half page
    for (const pg of Array.from(document.querySelectorAll('.page.recipe'))) {
      const flow = pg.querySelector('.flow');
      if (!fits(flow)) continue;
      const base = parseFloat(getComputedStyle(flow).fontSize);
      let k = 1;
      while (k < 1.6) {
        flow.style.fontSize = (base * (k + 0.04)) + 'px';
        if (!fits(flow) || flow.scrollHeight > flow.parentElement.clientHeight * 0.94) { flow.style.fontSize = (base * k) + 'px'; break; }
        k += 0.04;
      }
      // what is still free at the bottom becomes a ruled box for the cook's own notes
      const sh = flow.parentElement, cs = getComputedStyle(sh);
      const free = sh.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - flow.scrollHeight;
      if (free > 110) {
        const jot = document.createElement('div'); jot.className = 'block jot';
        jot.innerHTML = '<span>my notes</span>';
        jot.style.height = Math.floor(free - 24) + 'px';
        flow.appendChild(jot);
        if (!fits(flow)) jot.remove();
      }
    }
    let guard = 0;
    for (const page of Array.from(document.querySelectorAll('.page'))) {
      let cur = page;
      while (guard++ < 2000) {
        const flow = cur.querySelector('.flow'); if (!flow || fits(flow)) break;
        const next = cur.cloneNode(true); next.removeAttribute('id');
        const nflow = next.querySelector('.flow'); nflow.innerHTML = '';
        if (cur.classList.contains('recipe')) nflow.insertAdjacentHTML('beforeend', '<div class="block cont">' + (cur.dataset.title || '') + ' (cont.)</div>');
        const blocks = Array.from(flow.children);
        let moved = 0;
        while (!fits(flow) && flow.children.length > 1) { const last = flow.lastElementChild; nflow.insertBefore(last, nflow.children[1] || null); moved++; }
        if (cur.classList.contains('recipe') && moved) nflow.insertBefore(nflow.firstElementChild, nflow.firstElementChild); // keep "(cont.)" first
        if (!moved) break;
        cur.after(next); cur = next; void blocks;
      }
    }
    const pages = Array.from(document.querySelectorAll('.page'));
    pages.forEach((p, i) => { p.classList.add((i + 1) % 2 ? 'odd' : 'even'); const n = p.querySelector('.pno'); if (n) n.textContent = String(i + 1); });
    const pageOf = (id) => { const el = document.getElementById(id); const pg = el && el.closest('.page'); return pg ? pages.indexOf(pg) + 1 : '?'; };
    document.querySelectorAll('[data-pageof]').forEach((s) => { s.textContent = 'p. ' + pageOf(s.getAttribute('data-pageof')); });
    document.body.dataset.pages = String(pages.length);
  }
  const loaded = new Promise((r) => (document.readyState === 'complete' ? r() : window.addEventListener('load', r)));
  loaded.then(() => document.fonts.ready).then(layout);
  </script></body></html>`;
  return { html, count: views.length };
}

export function findChrome(): string | null {
  const c = [process.env.CHROME_PATH, '/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/google-chrome', 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'];
  return c.find((p) => p && fs.existsSync(p)) ?? null;
}

export async function renderPdf(html: string, out: string, pageSize: DiaryOptions['page_size']): Promise<number> {
  const chrome = findChrome();
  if (!chrome) throw new Error('No Chrome/Chromium found on the server (set CHROME_PATH).');
  const puppeteer = (await import('puppeteer-core')).default;
  const tmp = path.join(os.tmpdir(), `sr-diary-${Date.now()}.html`);
  await fs.promises.writeFile(tmp, html);
  const browser = await puppeteer.launch({ executablePath: chrome, headless: true, args: ['--no-sandbox', '--allow-file-access-from-files', '--disable-dev-shm-usage'] });
  try {
    const page = await browser.newPage();
    const [w] = SIZES[pageSize];
    await page.setViewport({ width: Math.round(w * 3.78), height: 1000 });
    await page.goto(pathToFileURL(tmp).href, { waitUntil: 'networkidle0', timeout: 120_000 });
    await page.waitForFunction(() => !!document.body.dataset.pages, { timeout: 120_000 });
    const pages = await page.evaluate(() => Number(document.body.dataset.pages || 0));
    await fs.promises.mkdir(path.dirname(out), { recursive: true });
    await page.pdf({ path: out, preferCSSPageSize: true, printBackground: true });
    return pages;
  } finally { await browser.close(); fs.promises.rm(tmp, { force: true }).catch(() => {}); }
}
