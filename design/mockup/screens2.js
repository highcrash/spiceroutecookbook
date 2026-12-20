const fs = require('fs');
const path = require('path');
const { C, R, I, page, bar, nav, btn, road, pill, octa } = require('./lib');
const out = (f, s) => fs.writeFileSync(path.join(__dirname, 'project', f), s);
const tab = (label, key) => `<button role="tab" onClick="{{t_${key}}}" aria-selected="{{a_${key}}}" style="height: 44px; border: 0; border-bottom: 3px solid {{b_${key}}}; background: none; font-size: 15px; font-weight: 700; color: {{c_${key}}}; cursor: pointer">${label}</button>`;
const tabVals = "const tabs = {}; ['rec','ing','cost'].forEach((k) => { const on = this.state.tab === k; tabs['t_' + k] = () => this.setState({ tab: k }); tabs['a_' + k] = on ? 'true' : 'false'; tabs['b_' + k] = on ? '#d72f28' : 'transparent'; tabs['c_' + k] = on ? '#000000' : '#5e5757'; });";

/* ---------- 6 · Cook list ---------- */
out('CookList.dc.html', page('Spice Route · Christmas dinner', `
${bar('Cook list', 'Main.dc.html', `<span style="margin-right: 8px; padding: 2px 10px; border-radius: 4px; background: ${C.dash}; color: ${C.road}; font-size: 13px; font-weight: 700">Planned</span>`)}
<div style="padding: 0 16px 8px; flex-shrink: 0">
  <h1 style="margin: 0; font-size: 28px; font-weight: 800; letter-spacing: -0.02em">Christmas dinner</h1>
  <div style="display: flex; gap: 8px; margin-top: 8px; flex-wrap: wrap">
    <span style="display: inline-flex; align-items: center; gap: 6px; height: 34px; padding: 0 12px; border-radius: 999px; border: 1.5px solid ${C.line}; font-size: 14px; font-weight: 600">Thu 24 Dec</span>
    <span style="display: inline-flex; align-items: center; gap: 6px; height: 34px; padding: 0 12px; border-radius: 999px; border: 1.5px solid ${C.line}; font-size: 14px; font-weight: 600">24 guests ${I.edit}</span>
  </div>
</div>
<div role="tablist" style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); border-bottom: 1px solid ${C.pole}; flex-shrink: 0; padding: 0 8px">
  ${tab('Recipes', 'rec')}${tab('Ingredients', 'ing')}${tab('Cost &amp; kcal', 'cost')}
</div>
<div class="scroll" style="flex-grow: 1; overflow-y: auto; padding: 4px 16px 160px">
  <sc-if value="{{showRec}}" hint-placeholder-val="{{ true }}">
    <sc-for list="{{recipes}}" as="r" hint-placeholder-count="5">
      <div style="display: flex; align-items: center; gap: 12px; padding: 12px 0; border-bottom: 1px solid ${C.pole}">
        <span style="width: 12px; height: 44px; border-radius: 3px; background: {{r.color}}; flex-shrink: 0"></span>
        <div style="flex-grow: 1; min-width: 0"><div style="font-size: 16px; font-weight: 700">{{r.name}}</div><div style="font-size: 13px; color: ${C.muted}">{{r.note}}</div></div>
        <div role="group" aria-label="Servings for {{r.name}}" style="display: inline-flex; align-items: center; height: 44px; border: 1.5px solid ${C.line}; border-radius: 999px">
          <button onClick="{{r.dec}}" aria-label="Fewer" style="width: 40px; height: 42px; border: 0; background: none; font-size: 20px; cursor: pointer">−</button>
          <span style="min-width: 30px; text-align: center; font-size: 17px; font-weight: 800; color: ${C.red}">{{r.n}}</span>
          <button onClick="{{r.inc}}" aria-label="More" style="width: 40px; height: 42px; border: 0; background: none; font-size: 20px; cursor: pointer">+</button>
        </div>
      </div>
    </sc-for>
    <a href="Main.dc.html" style="display: flex; align-items: center; justify-content: center; gap: 6px; height: 48px; margin-top: 12px; border: 1.5px dashed ${C.line}; border-radius: 8px; font-size: 15px; font-weight: 700">${I.plus} Add recipes</a>
  </sc-if>
  <sc-if value="{{showIng}}" hint-placeholder-val="{{ false }}">
    <p style="margin: 10px 0 2px; font-size: 13px; color: ${C.muted}">Tick what you need to buy. Untick what is already in the pantry.</p>
    <sc-for list="{{ings}}" as="g" hint-placeholder-count="6">
      <div style="padding: 12px 0; border-bottom: 1px solid ${C.pole}">
        <label style="display: flex; align-items: center; gap: 10px; min-height: 32px">
          <input type="checkbox" checked="{{g.on}}" onChange="{{g.toggle}}" style="width: 22px; height: 22px; accent-color: ${C.red}; flex-shrink: 0">
          <span style="flex-grow: 1; font-size: 16px; font-weight: 700">{{g.name}} <span style="font-weight: 400; font-size: 14px; color: ${C.muted}">{{g.alt}}</span></span>
          <span style="font-size: 16px; font-weight: 700">{{g.total}}</span>
        </label>
        <div style="display: flex; gap: 2px; height: 10px; border-radius: 4px; overflow: hidden; margin: 6px 0 0 32px">
          <sc-for list="{{g.segs}}" as="s" hint-placeholder-count="3"><span style="flex: {{s.f}}; background: {{s.c}}"></span></sc-for>
        </div>
        <div style="margin: 5px 0 0 32px; font-size: 12px; color: ${C.muted}">{{g.legend}}</div>
      </div>
    </sc-for>
  </sc-if>
  <sc-if value="{{showCost}}" hint-placeholder-val="{{ false }}">
    <div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; margin-top: 12px">
      <div style="padding: 14px; border-radius: 14px; background: ${C.road}; color: #ffffff"><div style="font-size: 12px; font-weight: 600; letter-spacing: .14em; color: ${C.dash}">TOTAL</div><div style="font-size: 26px; font-weight: 800">≈ ৳ 14,800</div><div style="font-size: 13px; color: #e9e4dc">৳ 617 a guest</div></div>
      <div style="padding: 14px; border-radius: 14px; background: ${C.warm}; border: 1px solid ${C.pole}"><div style="font-size: 12px; font-weight: 600; letter-spacing: .14em; color: ${C.muted}">ENERGY</div><div style="font-size: 26px; font-weight: 800">≈ 1,450</div><div style="font-size: 13px; color: ${C.muted}">kcal a guest</div></div>
    </div>
    <sc-for list="{{costs}}" as="c" hint-placeholder-count="5">
      <div style="display: flex; align-items: center; gap: 10px; padding: 12px 0; border-bottom: 1px solid ${C.pole}; font-size: 15px">
        <span style="width: 10px; height: 10px; border-radius: 2px; background: {{c.color}}"></span><span style="flex-grow: 1; font-weight: 600">{{c.name}}</span><span style="color: ${C.muted}">{{c.kcal}}</span><span style="font-weight: 700; min-width: 76px; text-align: right">{{c.cost}}</span>
      </div>
    </sc-for>
    <p style="font-size: 12px; color: ${C.muted}">Prices from supermarket data, updated 18 Dec. 2 items have no price yet.</p>
  </sc-if>
</div>
<div style="position: absolute; left: 0; right: 0; bottom: 72px; padding: 10px 16px; background: #ffffff; border-top: 1px solid ${C.pole}; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px">
  ${btn('Send to shopping', 'Shopping.dc.html', 'secondary')}
  ${btn('Start cooking', 'StartCooking.dc.html', 'primary', I.chef)}
</div>
${nav('cook')}`, `class Component extends DCLogic {
  constructor(p) { super(p); this.state = { tab: 'rec', n: [24, 24, 12, 30, 24], off: {} }; }
  renderVals() {
    ${tabVals}
    const R = ['#5170ff', '#7c6ef2', '#a76be1', '#d368d2', '#ff66c4'];
    const base = [['Chinigura Polao', 'serves 6 · ×{f}'], ['Chicken Roast', 'serves 4 · ×{f}'], ['Shami Kabab', 'makes 20 pcs · ×{f}'], ['Borhani', 'juice · serves 8 · ×{f}'], ['Firni', 'dessert · serves 6 · ×{f}']];
    const div = [6, 4, 6, 8, 6];
    const setN = (i, d) => { const n = this.state.n.slice(); n[i] = Math.max(1, n[i] + d); this.setState({ n: n }); };
    const recipes = base.map((b, i) => ({ name: b[0], note: b[1].replace('{f}', (Math.round(this.state.n[i] / div[i] * 10) / 10)), n: this.state.n[i], color: R[i], dec: () => setN(i, -1), inc: () => setN(i, 1) }));
    const ingRaw = [
      ['Onion, sliced', '· Peyaj', '2.1 kg', [8, 9, 4, 0, 0], 'Polao 0.8 · Roast 0.9 · Kabab ≈ 0.4 kg'],
      ['Chinigura rice', '· Chal', '3 kg', [30, 0, 0, 0, 3], 'Polao 2.8 · Firni 0.2 kg'],
      ['Chicken', '· Murgi', '6 kg', [0, 60, 0, 0, 0], 'Roast 6 kg (12 birds)'],
      ['Yogurt', '· Doi', '3.2 kg', [4, 10, 0, 18, 0], 'Polao 0.4 · Roast 1 · Borhani 1.8 kg'],
      ['Ginger paste', '· Ada bata', '90 g', [30, 45, 15, 0, 0], 'Polao 30 · Roast 45 · Kabab 15 g'],
      ['Milk', '· Dudh', '4 L', [0, 0, 0, 0, 40], 'Firni 4 L'],
      ['Salt', '· Lobon', '≈ 140 g', [4, 5, 2, 3, 0], 'to taste in 4 recipes · estimate']
    ];
    const ings = ingRaw.map((r, i) => ({ name: r[0], alt: r[1], total: r[2], legend: r[4], on: !this.state.off[i], toggle: () => { const o = Object.assign({}, this.state.off); o[i] = !o[i]; this.setState({ off: o }); }, segs: r[3].map((f, j) => ({ f: f, c: R[j] })).filter((s) => s.f > 0) }));
    const costs = [['Chinigura Polao', '৳ 3,900', '520 kcal'], ['Chicken Roast', '৳ 6,700', '480 kcal'], ['Shami Kabab', '৳ 2,100', '210 kcal'], ['Borhani', '৳ 900', '90 kcal'], ['Firni', '৳ 1,200', '150 kcal']].map((c, i) => ({ name: c[0], cost: c[1], kcal: c[2], color: R[i] }));
    return Object.assign(tabs, { showRec: this.state.tab === 'rec', showIng: this.state.tab === 'ing', showCost: this.state.tab === 'cost', recipes: recipes, ings: ings, costs: costs });
  }
}`));

/* ---------- 7 · Start cooking (mode sheet) ---------- */
out('StartCooking.dc.html', page('Spice Route · Start cooking', `
<div style="flex-grow: 1; background: #8f8a85; position: relative">
  <div style="padding: 70px 16px 0; color: #ffffff; opacity: .55"><div style="font-size: 28px; font-weight: 800">Christmas dinner</div><div style="font-size: 15px">Thu 24 Dec · 24 guests</div></div>
  <div role="dialog" aria-label="How do you want to cook?" style="position: absolute; left: 0; right: 0; bottom: 0; background: #ffffff; border-radius: 18px 18px 0 0; padding: 0 16px 20px">
    ${road(12, 'margin: 0 -16px 16px; border-radius: 18px 18px 0 0')}
    <div style="display: flex; align-items: center; justify-content: space-between"><h1 style="margin: 0; font-size: 22px; font-weight: 800">How do you want to cook?</h1><a href="CookList.dc.html" aria-label="Close" style="width: 44px; height: 44px; display: grid; place-items: center">${I.close}</a></div>
    <sc-for list="{{modes}}" as="m" hint-placeholder-count="2">
      <button onClick="{{m.pick}}" aria-pressed="{{m.on}}" style="display: flex; gap: 12px; width: 100%; text-align: left; margin-top: 12px; padding: 14px; border-radius: 12px; border: 2px solid {{m.border}}; background: {{m.bg}}; cursor: pointer">
        <span style="width: 22px; height: 22px; border-radius: 11px; border: 2px solid {{m.border}}; display: grid; place-items: center; flex-shrink: 0; margin-top: 2px"><span style="width: 10px; height: 10px; border-radius: 5px; background: {{m.dot}}"></span></span>
        <span><span style="display: block; font-size: 17px; font-weight: 800; color: #000000">{{m.title}}</span><span style="display: block; font-size: 14px; line-height: 20px; color: ${C.muted}; margin-top: 2px">{{m.text}}</span></span>
      </button>
    </sc-for>
    <sc-if value="{{batch}}" hint-placeholder-val="{{ true }}">
      <div style="font-size: 14px; font-weight: 700; margin: 16px 0 4px">Prep together</div>
      <sc-for list="{{recs}}" as="r" hint-placeholder-count="5">
        <label style="display: flex; align-items: center; gap: 10px; min-height: 44px; border-bottom: 1px solid ${C.pole}; font-size: 16px">
          <input type="checkbox" checked="{{r.on}}" onChange="{{r.toggle}}" style="width: 22px; height: 22px; accent-color: ${C.red}">
          <span style="width: 10px; height: 10px; border-radius: 2px; background: {{r.c}}"></span>
          <span style="flex-grow: 1; font-weight: 600">{{r.name}}</span><span style="font-size: 14px; color: ${C.muted}">{{r.n}}</span>
        </label>
      </sc-for>
    </sc-if>
    <div style="margin-top: 16px">${btn('{{cta}}', '{{href}}', 'primary', I.chef)}</div>
  </div>
</div>`, `class Component extends DCLogic {
  constructor(p) { super(p); this.state = { mode: 'batch', off: { 3: true, 4: true } }; }
  renderVals() {
    const R = ['#5170ff', '#7c6ef2', '#a76be1', '#d368d2', '#ff66c4'];
    const M = [['batch', 'Batch prep', 'Do the shared prep for several dishes at once: one pile of onions, one batch of paste. Best for 3+ dishes.'], ['single', 'One recipe at a time', 'Step by step through each recipe, sub-recipes first.']];
    const modes = M.map((m) => { const on = this.state.mode === m[0]; return { title: m[1], text: m[2], on: on ? 'true' : 'false', border: on ? '#d72f28' : '#d9d9d9', bg: on ? '#fff9ee' : '#ffffff', dot: on ? '#d72f28' : 'transparent', pick: () => this.setState({ mode: m[0] }) }; });
    const names = [['Chinigura Polao', '24'], ['Chicken Roast', '24'], ['Shami Kabab', '12'], ['Borhani', '30'], ['Firni', '24']];
    const recs = names.map((x, i) => ({ name: x[0], n: x[1] + ' servings', c: R[i], on: !this.state.off[i], toggle: () => { const o = Object.assign({}, this.state.off); o[i] = !o[i]; this.setState({ off: o }); } }));
    const count = recs.filter((r) => r.on).length;
    const batch = this.state.mode === 'batch';
    return { modes: modes, recs: recs, batch: batch, cta: batch ? 'Start batch prep · ' + count + ' dishes' : 'Start cooking', href: batch ? 'BatchPrep.dc.html' : 'CookMode.dc.html' };
  }
}`));

/* ---------- 8 · Batch prep ---------- */
out('BatchPrep.dc.html', page('Spice Route · Batch prep', `
${bar('Batch prep · 3 dishes', 'StartCooking.dc.html', `<span style="font-size: 14px; font-weight: 700; padding-right: 10px">{{done}} / {{total}}</span>`)}
<div style="padding: 0 16px 10px; flex-shrink: 0">
  <div aria-hidden="true" style="position: relative; height: 14px; background: ${C.road}; border-radius: 2px; overflow: hidden">
    <div style="position: absolute; left: 0; top: 0; bottom: 0; width: {{pct}}; background-image: linear-gradient(90deg, ${C.dash} 0 60%, transparent 60%); background-size: 22px 2px; background-repeat: repeat-x; background-position: 0 6px"></div>
  </div>
  <div style="display: flex; gap: 12px; margin-top: 8px; font-size: 13px; color: ${C.muted}"><span><b style="color: ${R[0]}">■</b> Polao</span><span><b style="color: ${R[1]}">■</b> Roast</span><span><b style="color: ${R[2]}">■</b> Kabab</span></div>
</div>
<div class="scroll" style="flex-grow: 1; overflow-y: auto; padding: 0 16px 100px; background: ${C.warm}">
  <sc-for list="{{groups}}" as="g" hint-placeholder-count="3">
    <div style="font-size: 12px; font-weight: 700; letter-spacing: .14em; color: ${C.muted}; margin: 16px 0 8px">{{g.title}}</div>
    <sc-for list="{{g.tasks}}" as="t" hint-placeholder-count="2">
      <label style="display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 4px 12px; padding: 14px; margin-bottom: 10px; border-radius: 14px; background: #ffffff; box-shadow: 0 1px 2px rgba(0,0,0,.06), 0 4px 12px rgba(0,0,0,.06); opacity: {{t.op}}">
        <input type="checkbox" checked="{{t.on}}" onChange="{{t.toggle}}" style="width: 24px; height: 24px; accent-color: ${C.red}; margin-top: 2px">
        <span>
          <span style="display: block; font-size: 17px; font-weight: 700; text-decoration: {{t.dec}}">{{t.name}} <span style="font-weight: 400; font-size: 14px; color: ${C.muted}">{{t.alt}}</span></span>
          <span style="display: block; font-size: 24px; font-weight: 800; color: ${C.red}; margin-top: 2px">{{t.big}}</span>
          <span style="display: block; font-size: 14px; color: ${C.muted}">{{t.sub}}</span>
          <span style="display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px">
            <sc-for list="{{t.split}}" as="s" hint-placeholder-count="3"><span style="display: inline-flex; align-items: center; gap: 5px; height: 26px; padding: 0 9px; border-radius: 999px; background: ${C.dash}; color: ${C.road}; font-size: 13px; font-weight: 600"><span style="width: 8px; height: 8px; border-radius: 2px; background: {{s.c}}"></span>{{s.t}}</span></sc-for>
          </span>
        </span>
      </label>
    </sc-for>
  </sc-for>
</div>
<div style="position: absolute; left: 0; right: 0; bottom: 0; padding: 12px 16px 20px; background: #ffffff; border-top: 1px solid ${C.pole}">${btn('Prep done · start cooking Roast', 'CookMode.dc.html', 'primary', I.chef)}</div>`, `class Component extends DCLogic {
  constructor(p) { super(p); this.state = { done: { 0: true } }; }
  renderVals() {
    const R = ['#5170ff', '#7c6ef2', '#a76be1'];
    const S = (arr) => arr.map((x) => ({ t: x[1], c: R[x[0]] }));
    const T = [
      ['FIRST · SUB-RECIPES', [
        ['Ginger-garlic paste', '· Ada-roshun bata', 'make 200 g', 'blend 110 g garlic + 90 g ginger', S([[0, 'Polao 60 g'], [1, 'Roast 100 g'], [2, 'Kabab 40 g']])]
      ]],
      ['KNIFE WORK', [
        ['Onion, sliced', '· Peyaj kuchi', '≈ 12–14 pcs', '≈ 850 g · medium peyaj ≈ 65 g each', S([[0, 'Polao 400 g'], [1, 'Roast 300 g'], [2, 'Kabab ≈ 150 g']])],
        ['Green chilli, slit', '· Kacha morich', '30 pcs', '≈ 60 g', S([[0, 'Polao 12'], [1, 'Roast 18']])],
        ['Tomato, chopped', '· Tomato', '≈ 5–6 pcs', '≈ 450 g', S([[1, 'Roast 300 g'], [2, 'Kabab 150 g']])]
      ]],
      ['SOAK & MARINATE', [
        ['Soak rice', '· Chinigura', '2.8 kg', '30 min in cold water', S([[0, 'Polao']])],
        ['Marinate chicken', '· Murgi', '6 kg', 'yogurt 1 kg, paste 100 g, salt · 2 h', S([[1, 'Roast']])]
      ]]
    ];
    let k = 0, total = 0;
    const groups = T.map((g) => ({ title: g[0], tasks: g[1].map((t) => { const id = k++; total++; const on = !!this.state.done[id]; return { name: t[0], alt: t[1], big: t[2], sub: t[3], split: t[4], on: on, op: on ? 0.55 : 1, dec: on ? 'line-through' : 'none', toggle: () => { const d = Object.assign({}, this.state.done); d[id] = !d[id]; this.setState({ done: d }); } }; }) }));
    const done = Object.keys(this.state.done).filter((x) => this.state.done[x]).length;
    return { groups: groups, done: done, total: total, pct: Math.round(done / total * 100) + '%' };
  }
}`));

/* ---------- 9 · Cook mode (dark) ---------- */
out('CookMode.dc.html', page('Spice Route · Cook mode', `
<div style="display: flex; align-items: center; gap: 8px; height: 60px; padding: 0 8px; flex-shrink: 0">
  <a href="CookList.dc.html" aria-label="Leave cook mode" style="width: 44px; height: 44px; display: grid; place-items: center; color: #ffffff">${I.close}</a>
  <div style="flex-grow: 1"><div style="font-size: 16px; font-weight: 700">Chicken Roast</div><div style="font-size: 13px; color: #c9c2b9">24 servings · screen stays on</div></div>
  <span style="font-size: 15px; font-weight: 700; padding-right: 10px">Step {{num}} of {{count}}</span>
</div>
<div style="display: flex; gap: 4px; padding: 0 16px; flex-shrink: 0">
  <sc-for list="{{dots}}" as="d" hint-placeholder-count="5"><span style="flex: 1; height: 4px; border-radius: 2px; background: {{d.c}}"></span></sc-for>
</div>
<div style="flex-grow: 1; padding: 28px 20px 0; display: flex; flex-direction: column">
  <div style="font-size: 12px; font-weight: 700; letter-spacing: .14em; color: ${C.dash}">{{phase}}</div>
  <p style="margin: 10px 0 0; font-size: 26px; line-height: 36px; font-weight: 600">{{text}}</p>
  <div style="display: flex; flex-wrap: wrap; gap: 8px; margin-top: 22px">
    <sc-for list="{{ings}}" as="i" hint-placeholder-count="2"><span style="display: inline-flex; align-items: center; height: 36px; padding: 0 14px; border-radius: 999px; background: #3d3939; color: #ffffff; font-size: 15px; font-weight: 600">{{i}}</span></sc-for>
  </div>
  <sc-if value="{{hasTimer}}" hint-placeholder-val="{{ true }}">
    <div style="display: flex; align-items: center; gap: 14px; margin-top: 26px; padding: 16px; border-radius: 14px; background: #3d3939">
      <span style="color: ${C.dash}">${I.timer}</span>
      <span style="font-size: 34px; font-weight: 800; letter-spacing: .02em; flex-grow: 1">{{timer}}</span>
      <button onClick="{{toggleTimer}}" style="height: 48px; padding: 0 20px; border: 0; border-radius: 8px; background: #d72f28; color: #ffffff; font-size: 16px; font-weight: 700; cursor: pointer">{{timerLabel}}</button>
    </div>
  </sc-if>
</div>
<div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; padding: 16px 16px 24px">
  <button onClick="{{prev}}" style="height: 60px; border: 2px solid #8a8282; border-radius: 10px; background: transparent; color: #ffffff; font-size: 17px; font-weight: 700; cursor: pointer; clip-path: polygon(14% 0, 100% 0, 100% 100%, 14% 100%, 0 50%)">◂ Back</button>
  <button onClick="{{next}}" style="height: 60px; border: 0; border-radius: 10px; background: #ffffff; color: #000000; font-size: 17px; font-weight: 800; cursor: pointer; clip-path: polygon(0 0, 86% 0, 100% 50%, 86% 100%, 0 100%)">{{nextLabel}} ▸</button>
</div>`, `class Component extends DCLogic {
  constructor(p) { super(p); this.state = { i: 2, run: false }; }
  renderVals() {
    const steps = [
      ['PREP DONE IN BATCH', 'Chicken is marinated (2 h) and onions are sliced. Take 900 g of the sliced onions for this dish.', ['Onion, sliced 900 g'], ''],
      ['STEP', 'Heat ghee in two large pans. Fry the onions until golden; keep 1 cup aside for garnish.', ['Ghee 240 g', 'Onion, sliced 900 g'], '14:00'],
      ['STEP', 'Add the marinated chicken pieces, skin side down. Cook on high heat without stirring.', ['Chicken, marinated 6 kg'], '08:00'],
      ['STEP', 'Add warm water, cover and cook on low until tender. Turn the pieces once halfway.', ['Warm water 1.2 L'], '25:00'],
      ['FINISH', 'Add sugar, kewra water and the reserved fried onions. Rest 5 minutes before serving.', ['Sugar 2 tbsp', 'Kewra water 1 tsp'], '05:00']
    ];
    const i = this.state.i, s = steps[i];
    const dots = steps.map((x, j) => ({ c: j < i ? '#fff3d9' : (j === i ? '#d72f28' : '#4a4545') }));
    return {
      num: i + 1, count: steps.length, phase: s[0], text: s[1], ings: s[2], hasTimer: !!s[3], timer: s[3], timerLabel: this.state.run ? 'Pause' : 'Start', dots: dots,
      nextLabel: i === steps.length - 1 ? 'Done' : 'Next',
      toggleTimer: () => this.setState({ run: !this.state.run }),
      prev: () => this.setState({ i: Math.max(0, i - 1), run: false }),
      next: () => this.setState({ i: Math.min(steps.length - 1, i + 1), run: false })
    };
  }
}`, C.road, '#ffffff'));

/* ---------- 10 · Shopping ---------- */
out('Shopping.dc.html', page('Spice Route · Shopping', `
<div style="display: flex; align-items: center; height: 56px; padding: 0 16px; flex-shrink: 0"><h1 style="margin: 0; font-size: 22px; font-weight: 800; flex-grow: 1">Shopping</h1></div>
<div class="scroll" style="flex-grow: 1; overflow-y: auto; padding: 0 16px 170px">
  <div style="display: flex; align-items: center; gap: 8px; padding: 10px 12px; border-radius: 10px; background: ${C.sugS}; color: ${C.sug}; font-size: 14px; font-weight: 600">${I.bell} Reminder: tomorrow, 22 Dec at 9:00</div>
  <div style="margin-top: 14px; padding: 14px; border-radius: 14px; background: #ffffff; border: 1px solid ${C.pole}">
    <div style="display: flex; align-items: baseline; justify-content: space-between"><div style="font-size: 18px; font-weight: 800">Christmas dinner</div><a href="CookList.dc.html" style="font-size: 13px; font-weight: 600; text-decoration: underline">cook list</a></div>
    <div style="font-size: 13px; color: ${C.muted}; margin-top: 2px">I'll shop on:</div>
    <div style="display: flex; gap: 8px; margin-top: 8px">
      <sc-for list="{{dates}}" as="d" hint-placeholder-count="3"><button onClick="{{d.pick}}" aria-pressed="{{d.on}}" style="height: 36px; padding: 0 14px; border-radius: 999px; border: 1.5px solid {{d.border}}; background: {{d.bg}}; color: {{d.fg}}; font-size: 14px; font-weight: 600; cursor: pointer">{{d.label}}</button></sc-for>
    </div>
    <div style="margin-top: 10px">
      <sc-for list="{{items}}" as="it" hint-placeholder-count="7">
        <label style="display: flex; align-items: center; gap: 12px; min-height: 50px; border-bottom: 1px solid ${C.pole}">
          <input type="checkbox" checked="{{it.on}}" onChange="{{it.toggle}}" style="width: 22px; height: 22px; accent-color: ${C.red}">
          <span style="flex-grow: 1; font-size: 16px; font-weight: 600; text-decoration: {{it.dec}}; color: {{it.col}}">{{it.name}} <span style="font-weight: 400; color: ${C.muted}">{{it.qty}}</span></span>
          <span style="font-size: 15px; font-weight: 700; color: {{it.col}}">{{it.price}}</span>
        </label>
      </sc-for>
    </div>
    <div style="display: flex; justify-content: space-between; padding-top: 12px; font-size: 16px"><span style="font-weight: 600">{{left}} left to buy</span><span style="font-weight: 800">≈ ৳ 4,920</span></div>
  </div>
  <div style="font-size: 12px; font-weight: 700; letter-spacing: .14em; color: ${C.muted}; margin: 22px 0 8px">DONE</div>
  <div style="display: flex; align-items: center; justify-content: space-between; padding: 14px; border-radius: 14px; background: ${C.warm}; border: 1px solid ${C.pole}">
    <div><div style="font-size: 16px; font-weight: 700">Eid lunch</div><div style="font-size: 13px; color: ${C.muted}">Done 12 Dec · 14 items</div></div>
    <div style="text-align: right"><div style="font-size: 15px; font-weight: 800">৳ 6,240</div>${pill('✓ spent', 'ok')}</div>
  </div>
</div>
<div style="position: absolute; left: 0; right: 0; bottom: 72px; padding: 10px 16px; background: #ffffff; border-top: 1px solid ${C.pole}; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px">
  ${btn('Share list', 'Shopping.dc.html', 'secondary', I.share)}
  ${btn('Mark done', 'Shopping.dc.html')}
</div>
${nav('shop')}`, `class Component extends DCLogic {
  constructor(p) { super(p); this.state = { date: 1, got: { 0: true } }; }
  renderVals() {
    const D = ['Today', 'Tomorrow', '23 Dec'];
    const dates = D.map((l, i) => { const on = this.state.date === i; return { label: l, on: on ? 'true' : 'false', bg: on ? '#000000' : '#ffffff', fg: on ? '#ffffff' : '#000000', border: on ? '#000000' : '#8a8282', pick: () => this.setState({ date: i }) }; });
    const L = [['Onion', '2 kg', '৳ 190'], ['Chinigura rice', '3 kg', '৳ 480'], ['Chicken', '12 birds ≈ 6 kg', '৳ 1,380'], ['Yogurt', '3 × 1 kg', '৳ 660'], ['Milk', '4 L', '৳ 400'], ['Cooking cream', '2 × 200 ml', '৳ 520'], ['Roman lettuce', '2 heads', '৳ 360'], ['Celery', '1 pack 250 g', '৳ 180']];
    const items = L.map((x, i) => { const on = !!this.state.got[i]; return { name: x[0], qty: x[1], price: x[2], on: on, dec: on ? 'line-through' : 'none', col: on ? '#8a8282' : '#000000', toggle: () => { const g = Object.assign({}, this.state.got); g[i] = !g[i]; this.setState({ got: g }); } }; });
    return { dates: dates, items: items, left: items.filter((x) => !x.on).length };
  }
}`));

/* ---------- 11 · AI limits (admin) ---------- */
const field = (label, val, unit) => `<label style="display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 56px; border-bottom: 1px solid ${C.pole}; font-size: 15px; font-weight: 600">${label}<span style="display: inline-flex; align-items: center; gap: 6px"><input defaultValue="${val}" style="width: 84px; height: 40px; padding: 0 10px; text-align: right; border: 1.5px solid ${C.line}; border-radius: 8px; font: 600 16px Figtree, sans-serif"><span style="font-size: 14px; color: ${C.muted}; min-width: 34px">${unit}</span></span></label>`;
const row = (a, b, c) => `<div style="display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid ${C.pole}; font-size: 15px"><span style="font-weight: 600">${a}</span><span style="color: ${C.muted}">${b}</span><span style="font-weight: 700; min-width: 56px; text-align: right">${c}</span></div>`;
out('Settings.dc.html', page('Spice Route · AI usage and limits', `
${bar('AI usage &amp; limits', 'Main.dc.html', `<span style="margin-right: 8px; padding: 2px 8px; border-radius: 4px; background: ${C.road}; color: ${C.dash}; font-size: 12px; font-weight: 700">ADMIN</span>`)}
<div class="scroll" style="flex-grow: 1; overflow-y: auto; padding: 0 16px 100px">
  <a href="Diary.dc.html" style="display: flex; align-items: center; gap: 12px; padding: 12px 14px; margin-bottom: 12px; border-radius: 12px; background: ${C.warm}; border: 1px solid ${C.pole}"><span style="width: 34px; height: 44px; border-radius: 3px; background: ${C.red}; flex-shrink: 0"></span><span style="flex-grow: 1"><span style="display: block; font-size: 16px; font-weight: 700">Make my recipe diary</span><span style="display: block; font-size: 13px; color: ${C.muted}">A printable, handwritten-style PDF book</span></span><span aria-hidden="true" style="font-size: 20px">›</span></a>
  <div style="padding: 16px; border-radius: 14px; background: ${C.road}; color: #ffffff">
    <div style="font-size: 12px; font-weight: 600; letter-spacing: .14em; color: ${C.dash}">DECEMBER</div>
    <div style="font-size: 30px; font-weight: 800; margin-top: 2px">$0.42 <span style="font-size: 15px; font-weight: 500; color: #e9e4dc">of $3.00 budget</span></div>
    <div style="height: 8px; border-radius: 4px; background: #4a4545; margin: 10px 0 6px; overflow: hidden"><div style="width: 14%; height: 100%; background: ${C.dash}"></div></div>
    <div style="display: flex; justify-content: space-between; font-size: 13px; color: #e9e4dc"><span>46 of 500 calls</span><span>Hard stop at $5.00</span></div>
  </div>
  <h2 style="margin: 20px 0 2px; font-size: 18px; font-weight: 700">Limits</h2>
  ${field('Monthly calls (all users)', '500', 'calls')}
  ${field('Monthly budget', '3.00', 'USD')}
  ${field('Max limit, never passed', '5.00', 'USD')}
  ${field('Per user, calls', '100', 'calls')}
  ${field('Per user, budget', '1.00', 'USD')}
  <label style="display: flex; align-items: center; justify-content: space-between; min-height: 56px; border-bottom: 1px solid ${C.pole}; font-size: 15px; font-weight: 600">Warn me at 80 % of budget<input type="checkbox" checked="{{ true }}" style="width: 22px; height: 22px; accent-color: ${C.red}"></label>
  <p style="font-size: 13px; line-height: 19px; color: ${C.muted}">When a limit is reached, paid models stop until the 1st. Text still works with rules and free models; photos wait on their draft.</p>
  <h2 style="margin: 18px 0 2px; font-size: 18px; font-weight: 700">By user</h2>
  ${row('Aupee', '31 calls', '$0.30')}${row('Rumi', '15 calls', '$0.12')}
  <h2 style="margin: 18px 0 2px; font-size: 18px; font-weight: 700">By model</h2>
  ${row('Claude Haiku 5.5 · photos', '34 calls', '$0.18')}${row('Claude Sonnet 5.5 · hard pages', '5 calls', '$0.24')}${row('OpenRouter free · text', '22 calls', '$0.00')}
</div>
<div style="position: absolute; left: 0; right: 0; bottom: 0; padding: 12px 16px 20px; background: #ffffff; border-top: 1px solid ${C.pole}">${btn('Save limits', 'Settings.dc.html')}</div>`));
console.log('screens2 ok');
