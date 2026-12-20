const fs = require('fs');
const path = require('path');
const { C, I, page, bar, nav, btn, pill } = require('./lib');
const out = (f, s) => fs.writeFileSync(path.join(__dirname, 'project', f), s);

/* ---------- 12 · Ingredient detail (Onion) ---------- */
const prices = [['15 Sep', 62], ['1 Oct', 66], ['15 Oct', 70], ['1 Nov', 72], ['15 Nov', 70], ['1 Dec', 80], ['12 Dec', 90], ['18 Dec', 95]];
const bars = prices.map(([d, p], i) => `<div style="flex: 1; display: flex; flex-direction: column; align-items: center; gap: 4px"><span style="font-size: 11px; font-weight: 700; color: ${i === prices.length - 1 ? C.red : C.muted}">${p}</span><span style="width: 100%; height: ${Math.round((p - 40) * 1.6)}px; border-radius: 3px 3px 0 0; background: ${i === prices.length - 1 ? C.red : (d === '12 Dec' ? C.ok : '#c9c2b9')}"></span><span style="font-size: 10px; color: ${C.muted}; white-space: nowrap">${d}</span></div>`).join('');
const aliasChip = (t) => `<span style="height: 28px; padding: 0 10px; border-radius: 999px; background: ${C.dash}; color: ${C.road}; font-size: 13px; font-weight: 600; display: inline-flex; align-items: center">${t}</span>`;
const kv = (k, v) => `<div style="display: flex; justify-content: space-between; padding: 9px 0; border-bottom: 1px solid ${C.pole}; font-size: 15px"><span style="color: ${C.muted}">${k}</span><span style="font-weight: 700">${v}</span></div>`;
const hrow = (date, src, price, kind) => `<div style="display: flex; align-items: center; gap: 10px; padding: 10px 0; border-bottom: 1px solid ${C.pole}"><div style="flex-grow: 1"><div style="font-size: 15px; font-weight: 700">${src}</div><div style="font-size: 13px; color: ${C.muted}">${date}</div></div>${kind ? pill(kind, kind.startsWith('✓') ? 'ok' : 'sug') : ''}<span style="font-size: 16px; font-weight: 800; min-width: 64px; text-align: right">${price}</span></div>`;
const used = (n, q) => `<a href="Recipe.dc.html" style="display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid ${C.pole}; font-size: 15px"><span style="font-weight: 600">${n}</span><span style="color: ${C.muted}">${q}</span></a>`;
out('Ingredient.dc.html', page('Spice Route · Onion', `
${bar('Ingredient', 'Recipe.dc.html', `<button style="height: 40px; padding: 0 14px; margin-right: 8px; border: 2px solid #000000; border-radius: 8px; background: #ffffff; font-size: 14px; font-weight: 700">Edit</button>`)}
<div class="scroll" style="flex-grow: 1; overflow-y: auto; padding: 0 16px 40px">
  <h1 style="margin: 0; font-size: 28px; font-weight: 800">Onion <span style="font-weight: 400; color: ${C.muted}">· Peyaj · <span lang="bn" style="font-size: 26px">পেঁয়াজ</span></span></h1>
  <div style="font-size: 13px; color: ${C.muted}; margin-top: 6px">Words the app understands</div>
  <div style="display: flex; flex-wrap: wrap; gap: 6px; margin-top: 6px">${['peyaj', 'piyaj', 'pyaj', 'piaj', 'piyaz', 'onion', 'পেঁয়াজ', '+ learned: “peyajj”'].map(aliasChip).join('')}</div>

  <div style="margin-top: 18px; padding: 14px; border-radius: 14px; background: #ffffff; border: 1px solid ${C.pole}">
    <div style="display: flex; justify-content: space-between; align-items: baseline"><span style="font-size: 12px; font-weight: 600; letter-spacing: .14em; color: ${C.muted}">PRICE PER KG</span><span style="font-size: 13px; font-weight: 700; color: ${C.red}">▲ ৳ 15 this month</span></div>
    <div style="font-size: 30px; font-weight: 800">৳ 95 <span style="font-size: 14px; font-weight: 500; color: ${C.muted}">median of 6 supermarkets · 18 Dec</span></div>
    <div style="display: flex; align-items: flex-end; gap: 6px; height: 120px; margin-top: 10px">${bars}</div>
    <div style="display: flex; gap: 14px; margin-top: 8px; font-size: 12px; color: ${C.muted}"><span><b style="color: ${C.ok}">■</b> my purchase</span><span><b style="color: #c9c2b9">■</b> supermarket data</span></div>
  </div>

  <h2 style="margin: 20px 0 2px; font-size: 18px; font-weight: 700">Price history</h2>
  ${hrow('18 Dec 2026 · updated by Update prices', 'Supermarket data (6 stores)', '৳ 95')}
  ${hrow('12 Dec 2026 · Eid lunch shopping', 'My purchase · 3 kg for ৳ 270', '৳ 90', '✓ my price')}
  ${hrow('1 Dec 2026', 'Supermarket data (6 stores)', '৳ 80')}

  <h2 style="margin: 20px 0 6px; font-size: 18px; font-weight: 700">Where to buy</h2>
  <div style="padding: 12px 14px; border-radius: 10px; background: ${C.sugS}; font-size: 15px; line-height: 22px"><b>My note:</b> Karwan Bazar is cheapest on Friday morning; deshi peyaj keeps better.</div>
  <div style="display: flex; align-items: center; gap: 10px; padding: 12px 0; border-bottom: 1px solid ${C.pole}">${I.link}<span style="flex-grow: 1; font-size: 15px; font-weight: 600">Deshi Peyaj 1 kg <span style="font-weight: 400; color: ${C.muted}">· pinned product</span></span><span style="font-size: 15px; font-weight: 800">৳ 95</span></div>
  <div style="display: flex; align-items: center; gap: 10px; padding: 12px 0; border-bottom: 1px solid ${C.pole}">${I.link}<span style="flex-grow: 1; font-size: 15px; font-weight: 600">Onion (Indian) 1 kg</span><span style="font-size: 15px; font-weight: 800">৳ 88</span></div>
  <button style="width: 100%; height: 44px; margin-top: 10px; border: 1.5px dashed ${C.line}; border-radius: 8px; background: #ffffff; font-size: 15px; font-weight: 700">+ Add a link or note</button>

  <h2 style="margin: 20px 0 2px; font-size: 18px; font-weight: 700">Kitchen facts</h2>
  ${kv('1 medium onion', '≈ 65 g')}${kv('Show amounts as', 'pieces (pcs)')}${kv('Edible part', '90 %')}
  ${kv('Per 100 g', '40 kcal · P 1.1 · C 9.3 · F 0.1 g')}${kv('Nutrition source', 'USDA 11282')}

  <h2 style="margin: 20px 0 2px; font-size: 18px; font-weight: 700">Used in · 14 recipes</h2>
  ${used('Chinigura Polao', '400 g for 6')}${used('Chicken Roast', '300 g for 4')}${used('Shami Kabab', '≈ 150 g · as needed')}${used('Greek Salad', '1 red onion for 4')}
</div>`));

/* ---------- 13 · Make my recipe diary ---------- */
const mini = {
  notebook: `<div style="height: 96px; border-radius: 6px; background-color: #fdfdf8; background-image: repeating-linear-gradient(180deg, transparent 0 11px, #c9dcef 11px 12px); position: relative; overflow: hidden"><span style="position: absolute; left: 14px; top: 0; bottom: 0; width: 1px; background: #e58a8a"></span><span style="position: absolute; left: 20px; top: 6px; font: 700 15px Caveat, cursive; color: #1f3a68">Greek Salad</span><span style="position: absolute; right: 8px; top: 22px; width: 30px; height: 26px; background: #b9a58c; transform: rotate(4deg)"></span></div>`,
  journal: `<div style="height: 96px; border-radius: 6px; background-color: #f6efe1; background-image: radial-gradient(#d3c6ab 1px, transparent 1.2px); background-size: 9px 9px; position: relative; overflow: hidden"><span style="position: absolute; right: 0; top: 18px; width: 8px; height: 30px; background: #5170ff"></span><span style="position: absolute; left: 8px; top: 8px; width: 34px; height: 38px; background: #ffffff; box-shadow: 0 1px 3px rgba(0,0,0,.2); transform: rotate(-4deg)"></span><span style="position: absolute; left: 48px; top: 12px; font: 700 14px Caveat, cursive; color: #2e2b2b">Greek Salad</span><span class="oct" style="position: absolute; left: 50px; top: 34px; width: 16px; height: 16px; background: #d72f28"></span></div>`,
  bujo: `<div style="height: 96px; border-radius: 6px; background-color: #fdfcf9; background-image: radial-gradient(#cfc8bd 1px, transparent 1.2px); background-size: 8px 8px; position: relative; overflow: hidden; text-align: center"><span style="display: block; margin-top: 6px; font: 600 8px serif; letter-spacing: .3em">GREEK</span><span style="display: block; font: 400 15px/14px Sacramento, cursive">salad</span><span style="display: block; width: 36px; height: 36px; margin: 4px auto 0; border-radius: 50%; background: #f3f1ec; border: 1px solid #b9b2a8; box-shadow: inset 0 0 0 4px #fbfaf7"></span></div>`,
  framed: `<div style="height: 96px; border-radius: 6px; background: #fffdf9; position: relative; overflow: hidden"><span style="position: absolute; inset: 6px; border: 1px solid #2b2b33; outline: 1px solid #2b2b33; outline-offset: -4px"></span><span style="position: absolute; left: 3px; top: 3px; width: 10px; height: 10px; border: 1px solid #2b2b33; background: #fffdf9"></span><span style="position: absolute; right: 3px; bottom: 3px; width: 10px; height: 10px; border: 1px solid #2b2b33; background: #fffdf9"></span><span style="position: absolute; left: 14px; top: 14px; font: 700 14px 'Dancing Script', cursive; color: #9c3b2a">greek salad</span><span style="position: absolute; left: 16px; top: 54px; width: 26px; height: 26px; border-radius: 50%; background: #b6c48a"></span></div>`,
  cards: `<div style="height: 96px; border-radius: 6px; background: #ffffff; display: flex; flex-direction: column; gap: 6px; padding: 6px"><span style="flex: 1; border-radius: 3px; background-color: #fbf6e9; background-image: linear-gradient(#d72f28, #d72f28), repeating-linear-gradient(180deg, transparent 0 7px, #b9cde6 7px 8px); background-size: 100% 1.5px, 100% 100%; background-position: 0 9px, 0 12px; background-repeat: no-repeat, repeat; box-shadow: 0 1px 2px rgba(0,0,0,.15)"></span><span style="flex: 1; border-radius: 3px; background-color: #fbf6e9; background-image: repeating-linear-gradient(180deg, transparent 0 7px, #b9cde6 7px 8px); box-shadow: 0 1px 2px rgba(0,0,0,.15)"></span></div>`
};
const diaryFonts = '<link href="https://fonts.googleapis.com/css2?family=Caveat:wght@500;700&amp;family=Galada&amp;family=Kalam:wght@400;700&amp;family=Special+Elite&amp;family=Sacramento&amp;family=Dancing+Script:wght@700&amp;display=swap" rel="stylesheet">';
const withFonts = (html) => html.replace('<style>', diaryFonts + '\n<style>');
out('Diary.dc.html', withFonts(page('Spice Route · Make my recipe diary', `
${bar('Make my recipe diary', 'Settings.dc.html')}
<div class="scroll" style="flex-grow: 1; overflow-y: auto; padding: 0 16px 150px">
  <p style="margin: 0 0 14px; font-size: 15px; line-height: 22px; color: ${C.muted}">Turn your recipes into a printable book that looks handwritten.</p>
  <div style="font-size: 14px; font-weight: 700">Which recipes</div>
  <div style="display: flex; flex-wrap: wrap; gap: 8px; margin-top: 8px">
    <sc-for list="{{whiches}}" as="w" hint-placeholder-count="5"><button onClick="{{w.pick}}" aria-pressed="{{w.on}}" style="height: 36px; padding: 0 14px; border-radius: 999px; border: 1.5px solid {{w.border}}; background: {{w.bg}}; color: {{w.fg}}; font-size: 14px; font-weight: 600; cursor: pointer">{{w.label}}</button></sc-for>
  </div>
  <div style="font-size: 13px; color: ${C.muted}; margin-top: 6px">{{whichNote}}</div>

  <div style="font-size: 14px; font-weight: 700; margin-top: 18px">Order and sections</div>
  <sc-for list="{{orders}}" as="o" hint-placeholder-count="4">
    <button onClick="{{o.pick}}" aria-pressed="{{o.on}}" style="display: flex; align-items: center; gap: 12px; width: 100%; min-height: 48px; padding: 0; border: 0; border-bottom: 1px solid ${C.pole}; background: none; text-align: left; cursor: pointer">
      <span style="width: 22px; height: 22px; border-radius: 11px; border: 2px solid {{o.ring}}; display: grid; place-items: center; flex-shrink: 0"><span style="width: 10px; height: 10px; border-radius: 5px; background: {{o.dot}}"></span></span>
      <span style="flex-grow: 1; font-size: 16px; font-weight: 600">{{o.label}}</span><span style="font-size: 13px; color: ${C.muted}">{{o.eg}}</span>
    </button>
  </sc-for>

  <div style="font-size: 14px; font-weight: 700; margin-top: 18px">Diary style</div>
  <div class="scroll" style="display: flex; gap: 10px; margin: 8px -16px 0; padding: 0 16px; overflow-x: auto">
    <sc-for list="{{styles}}" as="s" hint-placeholder-count="5">
      <button onClick="{{s.pick}}" aria-pressed="{{s.on}}" style="width: 112px; flex-shrink: 0; padding: 6px; border-radius: 12px; border: 2px solid {{s.border}}; background: {{s.bg}}; text-align: left; cursor: pointer">
        <sc-if value="{{s.isNotebook}}" hint-placeholder-val="{{ true }}">${mini.notebook}</sc-if>
        <sc-if value="{{s.isJournal}}" hint-placeholder-val="{{ false }}">${mini.journal}</sc-if>
        <sc-if value="{{s.isCards}}" hint-placeholder-val="{{ false }}">${mini.cards}</sc-if>
        <sc-if value="{{s.isBujo}}" hint-placeholder-val="{{ false }}">${mini.bujo}</sc-if>
        <sc-if value="{{s.isFramed}}" hint-placeholder-val="{{ false }}">${mini.framed}</sc-if>
        <span style="display: block; margin-top: 6px; font-size: 13px; font-weight: 700; color: #000000">{{s.name}}</span>
      </button>
    </sc-for>
  </div>
  <a href="{{sampleHref}}" style="display: inline-block; margin-top: 8px; font-size: 14px; font-weight: 700; text-decoration: underline">See a sample page: {{styleName}}</a>

  <div style="font-size: 14px; font-weight: 700; margin-top: 18px">Include</div>
  <sc-for list="{{incl}}" as="x" hint-placeholder-count="6">
    <label style="display: flex; align-items: center; justify-content: space-between; min-height: 46px; border-bottom: 1px solid ${C.pole}; font-size: 15px; font-weight: 600">{{x.label}}<input type="checkbox" checked="{{x.on}}" onChange="{{x.toggle}}" style="width: 22px; height: 22px; accent-color: ${C.red}"></label>
  </sc-for>

  <div style="font-size: 14px; font-weight: 700; margin-top: 18px">Paper</div>
  <div style="display: flex; gap: 8px; margin-top: 8px">
    <sc-for list="{{sizes}}" as="z" hint-placeholder-count="3"><button onClick="{{z.pick}}" aria-pressed="{{z.on}}" style="height: 36px; padding: 0 14px; border-radius: 999px; border: 1.5px solid {{z.border}}; background: {{z.bg}}; color: {{z.fg}}; font-size: 14px; font-weight: 600; cursor: pointer">{{z.label}}</button></sc-for>
    <span style="display: inline-flex; align-items: center; height: 36px; padding: 0 12px; border-radius: 999px; border: 1.5px solid ${C.line}; font-size: 14px; font-weight: 600">Double-sided ✓</span>
  </div>

  <sc-if value="{{done}}" hint-placeholder-val="{{ false }}">
    <div style="font-size: 12px; font-weight: 700; letter-spacing: .14em; color: ${C.muted}; margin: 22px 0 8px">MY DIARIES</div>
    <div style="display: flex; align-items: center; gap: 12px; padding: 12px; border-radius: 14px; background: ${C.warm}; border: 1px solid ${C.pole}">
      <span style="width: 44px; height: 58px; border-radius: 4px; background: ${C.red}; color: #ffffff; display: grid; place-items: center; font: 700 12px Caveat, cursive; flex-shrink: 0">diary</span>
      <div style="flex-grow: 1; min-width: 0"><div style="font-size: 15px; font-weight: 700">Aupee's Recipe Diary</div><div style="font-size: 13px; color: ${C.muted}">{{styleName}} · 38 recipes · 46 pages · {{size}} · just now</div></div>
      <button style="height: 40px; padding: 0 12px; border: 0; border-radius: 8px; background: #000000; color: #ffffff; font-size: 14px; font-weight: 700">PDF</button>
    </div>
  </sc-if>
</div>
<div style="position: absolute; left: 0; right: 0; bottom: 0; padding: 10px 16px 20px; background: #ffffff; border-top: 1px solid ${C.pole}">
  <div style="font-size: 13px; color: ${C.muted}; text-align: center; margin-bottom: 8px">{{summary}}</div>
  <button onClick="{{make}}" style="width: 100%; height: 52px; border: 0; border-radius: 8px; background: ${C.red}; color: #ffffff; font-size: 16px; font-weight: 700; cursor: pointer">{{makeLabel}}</button>
</div>`, `class Component extends DCLogic {
  constructor(p) { super(p); this.state = { which: 0, order: 1, style: 0, size: 0, done: false, incl: { 0: true, 1: true, 2: true, 4: true } }; }
  renderVals() {
    const st = this.state;
    const chip = (label, on, pick) => ({ label: label, on: on ? 'true' : 'false', bg: on ? '#000000' : '#ffffff', fg: on ? '#ffffff' : '#000000', border: on ? '#000000' : '#8a8282', pick: pick });
    const W = ['All · 38', 'Picked', 'Date range', 'Cuisine', 'Label'];
    const notes = ['Every recipe in your book.', 'Tick recipes, or pick a whole cook list.', 'Added or cooked between two dates, e.g. 1 Jan – 31 Dec 2026.', 'e.g. Bangladeshi + Greek + Bhutanese.', 'e.g. only Desserts and Juice.'];
    const whiches = W.map((l, i) => chip(l, st.which === i, () => this.setState({ which: i })));
    const O = [['Alphabetical', 'A–Z dividers'], ['By cuisine', 'a section each'], ['By date', 'month by month'], ['By label', 'Spicy, Snacks…']];
    const orders = O.map((o, i) => { const on = st.order === i; return { label: o[0], eg: o[1], on: on ? 'true' : 'false', ring: on ? '#d72f28' : '#8a8282', dot: on ? '#d72f28' : 'transparent', pick: () => this.setState({ order: i }) }; });
    const S = [['bujo', 'Bullet Journal', 'DiaryBujo.dc.html'], ['framed', 'Framed Keepsake', 'DiaryFramed.dc.html'], ['notebook', 'Kitchen Notebook', 'DiaryNotebook.dc.html'], ['journal', 'Spice Route Journal', 'DiaryJournal.dc.html'], ['cards', 'Recipe Cards', 'DiaryCards.dc.html']];
    const styles = S.map((s, i) => { const on = st.style === i; return { name: s[1], on: on ? 'true' : 'false', border: on ? '#d72f28' : '#d9d9d9', bg: on ? '#fff9ee' : '#ffffff', isNotebook: s[0] === 'notebook', isJournal: s[0] === 'journal', isCards: s[0] === 'cards', isBujo: s[0] === 'bujo', isFramed: s[0] === 'framed', pick: () => this.setState({ style: i }) }; });
    const X = ['Dish photos', 'Story', 'Nutrition per serving', 'Cost', 'Original handwritten notes', 'Cooked history'];
    const incl = X.map((l, i) => ({ label: l, on: !!st.incl[i], toggle: () => { const n = Object.assign({}, st.incl); n[i] = !n[i]; this.setState({ incl: n }); } }));
    const Z = ['A5 diary', 'A4', 'Letter'];
    const sizes = Z.map((l, i) => chip(l, st.size === i, () => this.setState({ size: i })));
    const pages = st.style === 4 ? 28 : 46;
    return {
      whiches: whiches, whichNote: notes[st.which], orders: orders, styles: styles, incl: incl, sizes: sizes,
      styleName: S[st.style][1], sampleHref: S[st.style][2], size: Z[st.size], done: st.done,
      summary: '38 recipes · about ' + pages + ' pages · ' + Z[st.size] + ' · cover, contents, ingredient index',
      makeLabel: st.done ? 'Make another diary' : 'Make my diary (PDF)',
      make: () => this.setState({ done: true })
    };
  }
}`)));

/* ---------- Diary page styles (A5 at 560×794) ---------- */
const ingredients = [['Olive oil', '40 ml'], ['Garlic, chopped', '1 clove'], ['Lemon juice', '1 tbsp'], ['Sumac', '½ tsp'], ['Mixed herbs', '1 tsp'], ['Salt, pepper', 'to taste'], ['Mustard sauce', 'optional'], ['Roman lettuce', '1 head'], ['Cucumber', '1'], ['Red onion', '1'], ['Tomato', '2'], ['Olives', '80 g'], ['Feta cheese', '100 g']];
const steps = ['Whisk olive oil, garlic, lemon, sumac, herbs, salt, pepper (+ mustard).', 'Toss lettuce, cucumber, onion, tomato and olives with the dressing.', 'Top with feta. Serve at once.'];
const story = 'First made after Santorini, 2023. Sumac from the Rajshahi spice market. Ma says go easy on the feta!';
const pageWrap = (title, inner, bg) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${title}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
${diaryFonts}
<style>
body{margin:0}
*{box-sizing:border-box}
.oct{clip-path:polygon(29.3% 0,70.7% 0,100% 29.3%,100% 70.7%,70.7% 100%,29.3% 100%,0 70.7%,0 29.3%)}
</style>
</helmet>
<div style="width: 560px; height: 794px; position: relative; overflow: hidden; ${bg}">
${inner}
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{"$preview":{"width":560,"height":794}}'>
class Component extends DCLogic {
  renderVals() { return {}; }
}
</script>
</body>
</html>
`;

/* Style 1 · Kitchen Notebook */
const ink = '#1f3a68';
const holes = Array.from({ length: 14 }, (_, i) => `<span style="position: absolute; left: 14px; top: ${34 + i * 54}px; width: 16px; height: 16px; border-radius: 8px; background: #d8d4c8; box-shadow: inset 0 2px 3px rgba(0,0,0,.35)"></span>`).join('');
out('DiaryNotebook.dc.html', pageWrap('Recipe diary · Kitchen Notebook', `
${holes}
<span style="position: absolute; left: 70px; top: 0; bottom: 0; width: 2px; background: #e58a8a"></span>
<div style="position: absolute; left: 84px; right: 200px; top: 22px; font-family: Caveat, Galada, cursive; color: ${ink}">
  <div style="height: 28px; font-size: 18px; color: #9a8f80">Salads · Dec 2026</div>
  <div style="font-size: 50px; font-weight: 700; line-height: 56px; color: #b3261e; white-space: nowrap">Greek Salad</div>
  <svg width="230" height="10" viewBox="0 0 230 10" aria-hidden="true" style="display: block; margin-top: -4px"><path d="M2 6 C 40 1, 80 9, 120 5 S 190 2, 228 6" fill="none" stroke="#b3261e" stroke-width="2.5" stroke-linecap="round"></path></svg>
  <div style="font-size: 22px; line-height: 28px; margin-top: 4px"><span lang="bn" style="font-family: Galada, cursive; font-size: 20px">গ্রিক সালাদ</span> · serves 4 · 15 min · my fusion</div>
</div>
<div style="position: absolute; right: 26px; top: 60px; width: 160px; height: 150px; transform: rotate(4deg); background: #ffffff; padding: 6px; box-shadow: 0 3px 8px rgba(0,0,0,.25)">
  <img src="/_blob/b60c34cf85d292758171cbd4a192d00f" alt="Greek salad" style="width: 100%; height: 100%; object-fit: cover">
  <span style="position: absolute; left: 40px; top: -10px; width: 74px; height: 20px; background: rgba(222,205,170,.85); transform: rotate(-6deg)"></span>
</div>
<div style="position: absolute; left: 84px; right: 28px; top: 196px; font-family: Caveat, cursive; color: ${ink}; font-size: 22px; line-height: 28px">
  <div style="font-size: 26px; font-weight: 700; color: #b3261e">Ingredients</div>
  <div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); column-gap: 14px">
    ${ingredients.map(([n, q]) => `<div style="display: flex; gap: 6px; font-size: 20px; line-height: 28px"><span style="display: inline-block; width: 13px; height: 13px; margin-top: 8px; border: 1.5px solid ${ink}; border-radius: 2px; flex-shrink: 0"></span><span><b>${q}</b> ${n.toLowerCase()}</span></div>`).join('')}
  </div>
  <div style="font-size: 26px; font-weight: 700; color: #b3261e; margin-top: 28px">Method</div>
  ${steps.map((s, i) => `<div>${i + 1}. ${s}</div>`).join('')}
  <div style="margin: 16px 40px 0 12px; transform: rotate(-1.5deg); font-size: 21px; line-height: 26px; color: #6b4a2b"><span style="font-weight: 700">Note:</span> ${story}</div>
</div>

<div style="position: absolute; right: 30px; bottom: 18px; width: 40px; height: 40px; border: 2px solid ${ink}; border-radius: 20px; display: grid; place-items: center; font: 700 22px Caveat, cursive; color: ${ink}">12</div>
`, 'background-color: #fdfdf8; background-image: repeating-linear-gradient(180deg, transparent 0 27px, #c9dcef 27px 28px); background-position: 0 22px; font-family: Caveat, cursive'));

/* Style 2 · Spice Route Journal */
out('DiaryJournal.dc.html', pageWrap('Recipe diary · Spice Route Journal', `
<div style="position: absolute; right: 0; top: 70px; width: 30px; height: 120px; background: #5170ff; border-radius: 6px 0 0 6px; display: grid; place-items: center"><span style="transform: rotate(90deg); white-space: nowrap; font: 700 15px Kalam, cursive; color: #1a0a14; letter-spacing: .1em">GREEK</span></div>
<div style="position: absolute; left: 34px; top: 34px; width: 210px; padding: 10px 10px 34px; background: #ffffff; box-shadow: 0 4px 12px rgba(0,0,0,.22); transform: rotate(-3deg)">
  <img src="/_blob/b60c34cf85d292758171cbd4a192d00f" alt="Greek salad" style="display: block; width: 100%; height: 170px; object-fit: cover">
  <div style="position: absolute; left: 0; right: 0; bottom: 6px; text-align: center; font: 400 17px Kalam, cursive; color: #5e5757">12 Dec · Eid lunch</div>
  <span style="position: absolute; left: 66px; top: -12px; width: 90px; height: 22px; transform: rotate(4deg); background: repeating-linear-gradient(45deg, rgba(215,47,40,.75) 0 6px, rgba(255,243,217,.85) 6px 12px)"></span>
</div>
<div style="position: absolute; left: 270px; right: 46px; top: 40px; color: #2e2b2b">
  <div style="font: 700 46px/50px Caveat, cursive">Greek Salad</div>
  <div lang="bn" style="font: 400 22px Galada, cursive; color: #5e5757">গ্রিক সালাদ</div>
  <div style="display: flex; align-items: center; gap: 10px; margin-top: 14px">
    <div class="oct" style="width: 58px; height: 58px; background: #ffffff; display: grid; place-items: center; flex-shrink: 0"><div class="oct" style="width: 52px; height: 52px; background: #d72f28; color: #ffffff; display: flex; flex-direction: column; align-items: center; justify-content: center; font: 800 20px/1 Kalam, cursive">4<span style="font-size: 9px; letter-spacing: .06em">SERVES</span></div></div>
    <div style="font: 400 18px/24px Kalam, cursive">15 min<br>My fusion</div>
  </div>
  <div style="font: 400 16px/22px Kalam, cursive; color: #5e5757; margin-top: 10px">≈ 195 kcal a serving</div>
</div>
<div style="position: absolute; left: 34px; right: 46px; top: 290px; display: grid; grid-template-columns: 200px minmax(0, 1fr); gap: 22px; color: #2e2b2b">
  <div>
    <div style="font: 700 24px Caveat, cursive; color: #d72f28; border-bottom: 2px dashed #d72f28; padding-bottom: 2px">You need</div>
    ${ingredients.map(([n, q]) => `<div style="display: flex; justify-content: space-between; gap: 6px; font: 400 16px/25px Kalam, cursive"><span>• ${n}</span><span style="white-space: nowrap">${q}</span></div>`).join('')}
  </div>
  <div>
    <div style="font: 700 24px Caveat, cursive; color: #d72f28; border-bottom: 2px dashed #d72f28; padding-bottom: 2px">How to</div>
    ${steps.map((s, i) => `<div style="display: flex; gap: 8px; margin-top: 8px; font: 400 17px/25px Kalam, cursive"><span style="width: 26px; height: 26px; border-radius: 13px; border: 2px solid #2e2b2b; display: grid; place-items: center; font-weight: 700; flex-shrink: 0">${i + 1}</span><span>${s}</span></div>`).join('')}
    <div style="margin-top: 18px; padding: 12px 14px; background: #fff3d9; transform: rotate(1.5deg); box-shadow: 0 2px 6px rgba(0,0,0,.15); font: 400 17px/24px Caveat, cursive; color: #6b4a2b"><b>Story ·</b> ${story}</div>
  </div>
</div>
<div aria-hidden="true" style="position: absolute; left: 34px; right: 34px; bottom: 56px; height: 12px; background-color: #2e2b2b; background-image: linear-gradient(90deg, #fff3d9 0 60%, transparent 60%); background-size: 20px 2px; background-repeat: repeat-x; background-position: 0 5px; border-radius: 2px"></div>
<div class="oct" style="position: absolute; left: 260px; bottom: 14px; width: 34px; height: 34px; background: #d72f28; color: #ffffff; display: grid; place-items: center; font: 700 15px Kalam, cursive">12</div>
`, 'background-color: #f6efe1; background-image: radial-gradient(#d3c6ab 1.1px, transparent 1.3px); background-size: 18px 18px'));

/* Style 3 · Grandma's Recipe Cards (two cards per page) */
const card = (head, body, h) => `<div style="position: relative; height: ${h}px; padding: 16px 22px; border-radius: 4px; background-color: #fbf6e9; background-image: repeating-linear-gradient(180deg, transparent 0 25px, #b9cde6 25px 26px); background-position: 0 58px; background-size: 100% 26px; box-shadow: 0 2px 6px rgba(0,0,0,.18); outline: 2px dashed #c9c2b9; outline-offset: 8px">
    <div style="border-bottom: 2px solid #d72f28; padding-bottom: 6px; font: 400 17px 'Special Elite', monospace; color: #2e2b2b; display: flex; justify-content: space-between">${head}</div>
    ${body}
  </div>`;
const cardIng = ingredients.map(([n, q]) => `<div style="font: 600 18px/26px Caveat, cursive; color: ${ink}"><b>${q}</b> ${n.toLowerCase()}</div>`).join('');
out('DiaryCards.dc.html', pageWrap('Recipe diary · Recipe cards', `
<div style="position: absolute; left: 34px; right: 34px; top: 30px; display: flex; flex-direction: column; gap: 34px">
  ${card('<span>RECIPE FOR: <b>Greek Salad</b></span><span>No. 12</span>', `
    <div style="display: flex; gap: 18px; font: 400 13px 'Special Elite', monospace; color: #5e5757; margin-top: 6px"><span>SERVES: <b style="font: 700 19px Caveat, cursive; color: ${ink}">4</b></span><span>TIME: <b style="font: 700 19px Caveat, cursive; color: ${ink}">15 min</b></span><span>FROM: <b style="font: 700 19px Caveat, cursive; color: ${ink}">my fusion</b></span></div>
    <div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); column-gap: 14px; margin-top: 2px">${cardIng}</div>
    <img src="/_blob/b60c34cf85d292758171cbd4a192d00f" alt="Greek salad" style="position: absolute; right: 18px; bottom: 16px; width: 92px; height: 92px; object-fit: cover; border: 5px solid #ffffff; transform: rotate(5deg); box-shadow: 0 2px 6px rgba(0,0,0,.25)">`, 340)}
  ${card('<span>GREEK SALAD <span style="font-size: 13px">(cont.)</span></span><span>METHOD</span>', `
    <div style="margin-top: 6px">${steps.map((s, i) => `<div style="font: 600 20px/26px Caveat, cursive; color: ${ink}">${i + 1}. ${s}</div>`).join('')}</div>
    <div style="margin-top: 10px; font: 400 12px 'Special Elite', monospace; color: #5e5757">NOTES:</div>
    <div style="font: 600 20px/26px Caveat, cursive; color: #b3261e">${story}</div>
    <div lang="bn" style="position: absolute; right: 20px; bottom: 12px; font: 400 18px Galada, cursive; color: #9a8f80">গ্রিক সালাদ</div>`, 340)}
</div>
<div style="position: absolute; left: 0; right: 0; bottom: 14px; text-align: center; font: 400 12px 'Special Elite', monospace; color: #9a8f80">✂ cut along the dotted line for your recipe box · page 12</div>
`, 'background: #ffffff'));

console.log('screens3 ok');
