const fs = require('fs');
const path = require('path');
const { C, I, page, bar, nav, btn, road, pill, octa, ICON } = require('./lib');
const out = (f, s) => fs.writeFileSync(path.join(__dirname, 'project', f), s);

/* ---------- 1 · Login ---------- */
out('Login.dc.html', page('Spice Route · Sign in', `
<div style="flex-grow: 1; display: flex; flex-direction: column; padding: 40px 24px 24px; background: ${C.warm}">
  <img src="/_blob/238a5f5b88790408778c467b1ce9bbc2" alt="Spice Route, Cookbook by Aupee" style="width: 170px; align-self: center">
  <h1 style="margin: 28px 0 4px; font-size: 26px; font-weight: 800">Welcome back</h1>
  <p style="margin: 0 0 20px; font-size: 15px; color: ${C.muted}">Sign in to your cookbook.</p>
  <label style="font-size: 14px; font-weight: 600">Username
    <input defaultValue="aupee" style="display: block; width: 100%; margin-top: 6px; height: 50px; padding: 0 14px; border: 1.5px solid ${C.line}; border-radius: 8px; font: 400 16px Figtree, sans-serif; background: #ffffff">
  </label>
  <label style="font-size: 14px; font-weight: 600; margin-top: 14px">Password
    <span style="display: flex; align-items: center; margin-top: 6px; height: 50px; padding: 0 6px 0 14px; border: 1.5px solid ${C.line}; border-radius: 8px; background: #ffffff">
      <input type="{{pwType}}" defaultValue="kitchen-secret" style="border: 0; outline: none; flex-grow: 1; min-width: 0; font: 400 16px Figtree, sans-serif; background: transparent">
      <button onClick="{{togglePw}}" style="height: 40px; padding: 0 10px; border: 0; background: none; font-size: 14px; font-weight: 600; color: ${C.ink}; text-decoration: underline; cursor: pointer">{{pwLabel}}</button>
    </span>
  </label>
  <label style="display: flex; align-items: center; gap: 10px; margin: 16px 0 22px; font-size: 15px; min-height: 44px">
    <input type="checkbox" checked="{{ true }}" style="width: 22px; height: 22px; accent-color: ${C.red}"> Keep me signed in on this phone
  </label>
  ${btn('Sign in', 'Main.dc.html')}
  <p style="margin: 16px 0 0; font-size: 13px; line-height: 19px; color: ${C.muted}; text-align: center">Accounts are made by the admin. Forgot your password? Ask Aupee to reset it.</p>
  <div style="flex-grow: 1"></div>
  ${road(14)}
</div>`, `class Component extends DCLogic {
  constructor(p) { super(p); this.state = { show: false }; }
  renderVals() {
    return { pwType: this.state.show ? 'text' : 'password', pwLabel: this.state.show ? 'Hide' : 'Show', togglePw: () => this.setState({ show: !this.state.show }) };
  }
}`));

/* ---------- 3 · Quick add ---------- */
const sample = 'Prawn Chowder (6 jon)\nSeafood stock 1 liter, chingri 500 gm, 2 ta alu kuchi, 1 ta peyaj kuchi, butter 2 boro chamoch, moyda 2 boro chamoch, cooking cream adha cup, lobon sad moto, golmorich gura ek chimti\nButter e peyaj bhejo, alu dao, stock dao. Roux kore mix koro, shesh e chingri r cream.';
const thumb = (src, label) => `<div style="position: relative; width: 84px; height: 104px; flex-shrink: 0; border-radius: 10px; overflow: hidden; background: ${C.pole}">
    <img src="${src}" alt="${label}" style="width: 100%; height: 100%; object-fit: cover">
    <button aria-label="Remove ${label}" style="position: absolute; top: 4px; right: 4px; width: 26px; height: 26px; border-radius: 13px; border: 0; background: rgba(0,0,0,.7); color: #ffffff; font-size: 15px; line-height: 1; cursor: pointer">×</button>
  </div>`;
out('AddQuick.dc.html', page('Spice Route · Quick add', `
${bar('Add recipe')}
<div class="scroll" style="flex-grow: 1; overflow-y: auto; padding: 0 16px 150px">
  <div role="tablist" style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); background: #f1ede6; border-radius: 10px; padding: 4px; margin-bottom: 14px">
    <button role="tab" aria-selected="true" style="height: 40px; border: 0; border-radius: 8px; background: #ffffff; font-size: 15px; font-weight: 700; box-shadow: 0 1px 3px rgba(0,0,0,.1)">Quick add</button>
    <button role="tab" aria-selected="false" style="height: 40px; border: 0; border-radius: 8px; background: transparent; font-size: 15px; font-weight: 600; color: ${C.muted}">Manual</button>
  </div>
  <label for="rtext" style="font-size: 14px; font-weight: 600">Write or paste your recipe, any language</label>
  <textarea id="rtext" style="display: block; width: 100%; height: 230px; margin-top: 6px; padding: 12px 14px; border: 1.5px solid ${C.line}; border-radius: 8px; background: ${C.warm}; font: 400 16px/24px Figtree, 'Hind Siliguri', sans-serif; resize: none">${sample}</textarea>
  <div style="display: flex; align-items: baseline; justify-content: space-between; margin: 18px 0 8px">
    <span style="font-size: 14px; font-weight: 600">Photos · 3</span>
    <span style="font-size: 13px; color: ${C.muted}">Notes and dish photos, mixed is fine</span>
  </div>
  <div class="scroll" style="display: flex; gap: 10px; overflow-x: auto; margin: 0 -16px; padding: 0 16px">
    <button style="width: 84px; height: 104px; flex-shrink: 0; border-radius: 10px; border: 1.5px dashed ${C.line}; background: #ffffff; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px; font-size: 13px; font-weight: 600; cursor: pointer">${I.camera}Add photos</button>
    ${thumb('/_blob/9c3eb4497d8178cef4d3a870de395aba', 'Stock notes page')}
    ${thumb('/_blob/3d56dee91379a56d0db95fe6c3caba01', 'Soup notes page 7')}
    ${thumb('/_blob/312df005f5d651984d9771014327b104', 'Greek salad notes')}
  </div>
  <div style="display: flex; flex-wrap: wrap; gap: 8px; margin-top: 16px">
    <span style="display: inline-flex; align-items: center; height: 34px; padding: 0 12px; border-radius: 999px; border: 1.5px solid ${C.line}; font-size: 14px; font-weight: 600">Servings: auto</span>
    <span style="display: inline-flex; align-items: center; height: 34px; padding: 0 12px; border-radius: 999px; border: 1.5px solid ${C.line}; font-size: 14px; font-weight: 600">Source: My fusion</span>
    <span style="display: inline-flex; align-items: center; height: 34px; padding: 0 12px; border-radius: 999px; border: 1.5px dashed ${C.line}; font-size: 14px; font-weight: 600">+ Labels</span>
  </div>
  <p style="margin: 14px 0 0; font-size: 13px; line-height: 19px; color: ${C.muted}">Several recipes in one note or photo? They are split for you. Pages are read in order, so a recipe that runs onto page 7 is joined up.</p>
</div>
<div style="position: absolute; left: 0; right: 0; bottom: 0; padding: 12px 16px 20px; background: #ffffff; border-top: 1px solid ${C.pole}">
  ${btn('Read recipe', 'Review.dc.html', 'primary', I.spark)}
  <p style="margin: 8px 0 0; font-size: 12px; text-align: center; color: ${C.muted}">Photos use AI · 46 of 500 this month</p>
</div>`));

/* ---------- 4 · Review ---------- */
out('Review.dc.html', page('Spice Route · Review import', `
${bar('Review · 3 recipes found', 'AddQuick.dc.html', `<span style="font-size: 14px; font-weight: 600; color: ${C.muted}; padding-right: 8px">1 of 3</span>`)}
<div style="display: flex; gap: 6px; padding: 0 16px 10px"><span style="flex: 1; height: 4px; border-radius: 2px; background: ${C.red}"></span><span style="flex: 1; height: 4px; border-radius: 2px; background: ${C.pole}"></span><span style="flex: 1; height: 4px; border-radius: 2px; background: ${C.pole}"></span></div>
<div class="scroll" style="flex-grow: 1; overflow-y: auto; padding: 0 16px 150px; background: ${C.warm}">
  <div style="padding-top: 14px; display: flex; gap: 12px; align-items: center">
    ${octa('6', 'SERVES', 50)}
    <div style="flex-grow: 1; min-width: 0">
      <input aria-label="Recipe title" defaultValue="Prawn Chowder" style="width: 100%; border: 0; border-bottom: 1.5px solid ${C.line}; background: transparent; font: 800 22px Figtree, sans-serif; padding: 2px 0">
      <div style="font-size: 13px; color: ${C.muted}; margin-top: 4px">From your text + notes page 7 · Source: My fusion</div>
    </div>
  </div>
  <div style="display: flex; flex-wrap: wrap; gap: 8px; margin: 12px 0 4px">
    <button style="height: 32px; padding: 0 12px; border-radius: 999px; border: 1.5px dashed ${C.sug}; background: ${C.sugS}; color: ${C.sug}; font-size: 14px; font-weight: 600">+ Soup ?</button>
    <button style="height: 32px; padding: 0 12px; border-radius: 999px; border: 1.5px dashed ${C.sug}; background: ${C.sugS}; color: ${C.sug}; font-size: 14px; font-weight: 600">+ Continental ?</button>
    <span style="display: inline-flex; align-items: center; height: 32px; padding: 0 12px; border-radius: 999px; background: ${C.dash}; color: ${C.road}; font-size: 14px; font-weight: 600">Main ingredient: Prawn</span>
  </div>
  <h2 style="margin: 16px 0 0; font-size: 18px; font-weight: 700">Ingredients · 11</h2>
  <sc-for list="{{lines}}" as="l" hint-placeholder-count="8">
    <div style="display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 2px 12px; padding: 11px 0; border-bottom: 1px solid ${C.pole}">
      <div style="font-size: 16px; font-weight: 600; line-height: 22px">{{l.name}} <span style="font-weight: 400; color: ${C.muted}">{{l.alt}}</span></div>
      <div style="font-size: 16px; font-weight: 600; text-align: right">{{l.amt}}</div>
      <div style="grid-column: 1 / -1; display: flex; flex-wrap: wrap; align-items: center; gap: 6px; font-size: 13px; color: ${C.muted}">“{{l.raw}}”
        <span style="display: inline-flex; padding: 1px 8px; border-radius: 4px; font-size: 12px; font-weight: 600; line-height: 18px; background: {{l.pbg}}; color: {{l.pfg}}">{{l.pill}}</span>
      </div>
    </div>
  </sc-for>
  <div style="display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 2px 12px; padding: 11px 0; border-bottom: 1px solid ${C.pole}">
    <div style="font-size: 16px; font-weight: 600">Celery</div><div style="font-size: 16px; font-weight: 600">1 stalk</div>
    <div style="grid-column: 1 / -1; display: flex; align-items: center; gap: 6px; font-size: 13px; color: ${C.muted}">“1 ta celery” Not in the ingredient list yet
      <button onClick="{{openNew}}" style="padding: 1px 8px; border-radius: 4px; border: 1px dashed ${C.line}; background: #ffffff; font-size: 12px; font-weight: 700; line-height: 18px; cursor: pointer">+ New ingredient</button>
    </div>
  </div>
  <h2 style="margin: 18px 0 6px; font-size: 18px; font-weight: 700">Steps · 4</h2>
  <ol style="margin: 0; padding-left: 20px; font-size: 15px; line-height: 23px">
    <li>Melt butter, fry the chopped onion till soft.</li>
    <li>Add potato and the seafood stock; simmer 15 min. <span style="color: ${C.ok}; font-weight: 600">⏱ 15 min</span></li>
    <li>Make a roux in another pan, whisk in 20–30 ml soup, pour back.</li>
    <li>Add prawns and cream; salt, pepper to taste. Finish with parsley.</li>
  </ol>
</div>
<div style="position: absolute; left: 0; right: 0; bottom: 0; padding: 12px 16px 20px; background: #ffffff; border-top: 1px solid ${C.pole}; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px">
  ${btn('Next recipe', 'Review.dc.html', 'secondary')}
  ${btn('Save all 3', 'Recipe.dc.html')}
</div>
<sc-if value="{{showNew}}" hint-placeholder-val="{{ false }}">
  <div style="position: absolute; inset: 0; background: rgba(0,0,0,.45); display: flex; flex-direction: column; justify-content: flex-end">
    <div role="dialog" aria-label="New ingredient" style="background: #ffffff; border-radius: 16px 16px 0 0; padding: 0 16px 20px">
      ${road(10, 'margin: 0 -16px 14px; border-radius: 16px 16px 0 0')}
      <div style="display: flex; align-items: center; justify-content: space-between"><h2 style="margin: 0; font-size: 20px; font-weight: 800">New ingredient</h2><button onClick="{{closeNew}}" aria-label="Close" style="width: 44px; height: 44px; border: 0; background: none; cursor: pointer">${I.close}</button></div>
      <div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; margin-top: 6px">
        <label style="font-size: 13px; font-weight: 600">Name<input defaultValue="Celery" style="display: block; width: 100%; margin-top: 4px; height: 44px; padding: 0 10px; border: 1.5px solid ${C.line}; border-radius: 8px; font: 400 16px Figtree, sans-serif"></label>
        <label style="font-size: 13px; font-weight: 600">Category<input defaultValue="Vegetables" style="display: block; width: 100%; margin-top: 4px; height: 44px; padding: 0 10px; border: 1.5px solid ${C.line}; border-radius: 8px; font: 400 16px Figtree, sans-serif"></label>
        <label style="font-size: 13px; font-weight: 600">Price (৳)<input defaultValue="180" style="display: block; width: 100%; margin-top: 4px; height: 44px; padding: 0 10px; border: 1.5px solid ${C.line}; border-radius: 8px; font: 400 16px Figtree, sans-serif"></label>
        <label style="font-size: 13px; font-weight: 600">Per pack<input defaultValue="250 g" style="display: block; width: 100%; margin-top: 4px; height: 44px; padding: 0 10px; border: 1.5px solid ${C.line}; border-radius: 8px; font: 400 16px Figtree, sans-serif"></label>
      </div>
      <label style="display: block; font-size: 13px; font-weight: 600; margin-top: 10px">Where to buy (link or note)<input defaultValue="https://unimart.online/celery" style="display: block; width: 100%; margin-top: 4px; height: 44px; padding: 0 10px; border: 1.5px solid ${C.line}; border-radius: 8px; font: 400 16px Figtree, sans-serif"></label>
      <div style="margin-top: 12px; padding: 10px 12px; border-radius: 10px; background: ${C.okS}; font-size: 14px; line-height: 20px"><b>Nutrition filled from USDA</b> · per 100 g: 16 kcal · protein 0.7 g · carbs 3 g · fat 0.2 g</div>
      <button onClick="{{closeNew}}" style="margin-top: 14px; width: 100%; height: 52px; border: 0; border-radius: 8px; background: ${C.red}; color: #ffffff; font-size: 16px; font-weight: 700; cursor: pointer">Save ingredient</button>
    </div>
  </div>
</sc-if>`, `class Component extends DCLogic {
  constructor(p) { super(p); this.state = { showNew: false }; }
  renderVals() {
    const ok = ['#e3f2f8', '#1d6b8f'], sug = ['#fff1d6', '#8a5300'];
    const L = (name, alt, amt, raw, pill, k) => ({ name: name, alt: alt, amt: amt, raw: raw, pill: pill, pbg: k[0], pfg: k[1] });
    const lines = [
      L('Seafood Stock', '· sub-recipe', '1 L', 'Seafood stock 1 liter', '✓ linked to your recipe', ok),
      L('Prawn', '· Chingri', '500 g', 'chingri 500 gm', '✓ matched', ok),
      L('Potato, chopped', '· Alu', '2 pcs ≈ 300 g', '2 ta alu kuchi', '✓ matched', ok),
      L('Onion, chopped', '· Peyaj', '1 pc ≈ 65 g', '1 ta peyaj kuchi', '✓ matched', ok),
      L('Butter', '', '2 tbsp', 'butter 2 boro chamoch', '✓ matched', ok),
      L('Flour', '· Moyda', '2 tbsp', 'moyda 2 boro chamoch', '✓ matched', ok),
      L('Cooking cream', '', '½ cup', 'cooking cream adha cup', '✓ matched', ok),
      L('Salt', '· Lobon', 'to taste', 'lobon sad moto', '≈ 6 g for shopping', sug),
      L('Golmorich gura?', '', '1 pinch', 'golmorich gura ek chimti', '? Did you mean Black pepper powder', sug),
      L('Parsley', '', 'to finish', 'fresh parsley (notes p.7)', '✓ matched', ok)
    ];
    return { lines: lines, showNew: this.state.showNew, openNew: () => this.setState({ showNew: true }), closeNew: () => this.setState({ showNew: false }) };
  }
}`));

/* ---------- 5 · Recipe (Greek Salad, live scaling) ---------- */
out('Recipe.dc.html', page('Spice Route · Greek Salad', `
<div class="scroll" style="flex-grow: 1; overflow-y: auto; padding-bottom: 96px">
  <div style="position: relative; height: 250px; background: ${C.road}">
    <img src="/_blob/b60c34cf85d292758171cbd4a192d00f" alt="Greek salad with feta, olives, tomato and cucumber" style="width: 100%; height: 100%; object-fit: cover">
    <div style="position: absolute; inset: 0; background: linear-gradient(180deg, rgba(0,0,0,.35) 0%, rgba(0,0,0,0) 30%, rgba(0,0,0,0) 50%, rgba(0,0,0,.85) 100%)"></div>
    <a href="Main.dc.html" aria-label="Back" style="position: absolute; top: 10px; left: 8px; width: 44px; height: 44px; display: grid; place-items: center; color: #ffffff">${I.back}</a>
    <div style="position: absolute; left: 16px; right: 16px; bottom: 14px; color: #ffffff">
      <div style="font-size: 12px; font-weight: 600; letter-spacing: .14em">SOURCE · MY FUSION</div>
      <h1 style="margin: 2px 0 0; font-size: 30px; font-weight: 800; letter-spacing: -0.02em">Greek Salad</h1>
      <div style="font-size: 14px; font-weight: 600">15 min · by Aupee · cooked 3 times</div>
    </div>
  </div>
  <div style="padding: 14px 16px 0; background: ${C.warm}">
    <div style="display: flex; flex-wrap: wrap; gap: 6px">
      <span style="height: 28px; padding: 0 10px; border-radius: 999px; background: ${C.dash}; color: ${C.road}; font-size: 13px; font-weight: 600; display: inline-flex; align-items: center">Salad</span>
      <span style="height: 28px; padding: 0 10px; border-radius: 999px; background: ${C.dash}; color: ${C.road}; font-size: 13px; font-weight: 600; display: inline-flex; align-items: center">Greek</span>
      <span style="height: 28px; padding: 0 10px; border-radius: 999px; background: ${C.dash}; color: ${C.road}; font-size: 13px; font-weight: 600; display: inline-flex; align-items: center">Tangy</span>
    </div>
    <div style="display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-top: 14px">
      <div role="group" aria-label="Servings" style="display: inline-flex; align-items: center; height: 48px; border: 1.5px solid ${C.line}; border-radius: 999px; background: #ffffff">
        <button onClick="{{dec}}" aria-label="Fewer servings" style="width: 48px; height: 46px; border: 0; background: none; font-size: 22px; font-weight: 600; cursor: pointer">−</button>
        <span aria-live="polite" style="min-width: 96px; text-align: center; font-size: 15px; font-weight: 600"><b style="color: ${C.red}; font-size: 20px">{{n}}</b> servings</span>
        <button onClick="{{inc}}" aria-label="More servings" style="width: 48px; height: 46px; border: 0; background: none; font-size: 22px; font-weight: 600; cursor: pointer">+</button>
      </div>
      <div style="text-align: right"><div style="font-size: 20px; font-weight: 800">≈ ৳ {{cost}}</div><div style="font-size: 13px; color: ${C.muted}">৳ 310 a serving</div></div>
    </div>
    <div style="margin-top: 14px; padding: 14px; border-radius: 14px; background: #ffffff; box-shadow: 0 1px 2px rgba(0,0,0,.06), 0 4px 12px rgba(0,0,0,.06)">
      <div style="display: flex; justify-content: space-between; align-items: baseline"><span style="font-size: 12px; font-weight: 600; letter-spacing: .14em; color: ${C.muted}">PER SERVING</span>${pill('≈ includes estimates', 'sug')}</div>
      <div style="font-size: 30px; font-weight: 800; margin-top: 2px">≈ 210 <span style="font-size: 14px; font-weight: 500; color: ${C.muted}">kcal · {{kcalTotal}} kcal total</span></div>
      <div style="display: flex; gap: 2px; height: 10px; border-radius: 4px; overflow: hidden; margin: 10px 0 8px"><span style="flex: 7; background: ${C.road}"></span><span style="flex: 9; background: ${C.dash}; box-shadow: inset 0 0 0 1px ${C.line}"></span><span style="flex: 16; background: ${C.red}"></span></div>
      <div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); font-size: 13px"><span>Protein<b style="display: block; font-size: 16px">7 g</b></span><span>Carbs<b style="display: block; font-size: 16px">9 g</b></span><span>Fat<b style="display: block; font-size: 16px">16 g</b></span></div>
    </div>
    <h2 style="margin: 20px 0 0; font-size: 20px; font-weight: 700">Ingredients</h2>
    <div style="font-size: 14px; font-weight: 700; margin-top: 10px; color: ${C.muted}">DRESSING</div>
    <sc-for list="{{dressing}}" as="l" hint-placeholder-count="6">
      <div style="display: flex; justify-content: space-between; gap: 12px; padding: 10px 0; border-bottom: 1px solid ${C.pole}; font-size: 16px"><span style="font-weight: 600">{{l.n}} <span style="font-weight: 400; color: ${C.muted}">{{l.a}}</span></span><span style="font-weight: 600; white-space: nowrap">{{l.q}}</span></div>
    </sc-for>
    <div style="font-size: 14px; font-weight: 700; margin-top: 14px; color: ${C.muted}">SALAD</div>
    <sc-for list="{{salad}}" as="l" hint-placeholder-count="6">
      <div style="display: flex; justify-content: space-between; gap: 12px; padding: 10px 0; border-bottom: 1px solid ${C.pole}; font-size: 16px"><span style="font-weight: 600">{{l.n}} <span style="font-weight: 400; color: ${C.muted}">{{l.a}}</span></span><span style="font-weight: 600; white-space: nowrap">{{l.q}}</span></div>
    </sc-for>
    <h2 style="margin: 20px 0 6px; font-size: 20px; font-weight: 700">Steps</h2>
    <ol style="margin: 0; padding-left: 20px; font-size: 16px; line-height: 25px">
      <li>Whisk the dressing: olive oil, garlic, lemon juice, sumac, herbs, salt, pepper and mustard sauce if using.</li>
      <li>Toss lettuce, cucumber, onion, tomato and both olives with the dressing.</li>
      <li>Top with feta and a pinch of paprika. Serve at once.</li>
    </ol>
    <h2 style="margin: 20px 0 8px; font-size: 20px; font-weight: 700">Original notes</h2>
    <img src="/_blob/312df005f5d651984d9771014327b104" alt="Handwritten Greek salad note" style="width: 96px; height: 120px; object-fit: cover; border-radius: 6px; transform: rotate(-2deg); box-shadow: 0 4px 12px rgba(0,0,0,.18); margin-bottom: 20px">
  </div>
</div>
<div style="position: absolute; left: 0; right: 0; bottom: 0; padding: 12px 16px 20px; background: #ffffff; border-top: 1px solid ${C.pole}; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px">
  ${btn('Add to cook list', 'CookList.dc.html', 'secondary', I.plus)}
  ${btn('Cook now', 'StartCooking.dc.html', 'primary', I.chef)}
</div>`, `class Component extends DCLogic {
  constructor(p) { super(p); this.state = { n: 4 }; }
  renderVals() {
    const n = this.state.n, f = n / 4;
    const g = (v) => { const x = v * f; if (x >= 1000) return (Math.round(x / 100) / 10) + ' kg'; if (x < 50) return Math.round(x / 5) * 5 + ' g'; return Math.round(x / 25) * 25 + ' g'; };
    const ml = (v) => Math.round(v * f / 5) * 5 + ' ml';
    const sp = (v, u) => { const x = Math.round(v * f * 2) / 2; const s = x % 1 ? (Math.floor(x) ? Math.floor(x) + '½' : '½') : String(x); return s + ' ' + u; };
    const pc = (v, u) => { const x = v * f; const lo = Math.floor(x), hi = Math.ceil(x); return (lo === hi ? lo : (lo || 1) + '–' + hi) + ' ' + u; };
    const dressing = [
      { n: 'Olive oil', a: '', q: ml(40) },
      { n: 'Garlic, chopped', a: '· Roshun', q: pc(1, 'clove') },
      { n: 'Lemon juice', a: '· Lebur rosh', q: sp(1, 'tbsp') },
      { n: 'Sumac', a: '', q: sp(0.5, 'tsp') },
      { n: 'Mixed herbs', a: '', q: sp(1, 'tsp') },
      { n: 'Salt, pepper', a: '', q: 'to taste' },
      { n: 'Mustard sauce', a: '(optional)', q: sp(1, 'tsp') }
    ];
    const salad = [
      { n: 'Roman lettuce', a: '', q: pc(1, 'head') },
      { n: 'Cucumber', a: '· Shosha', q: pc(1, 'pc') },
      { n: 'Red onion', a: '· Peyaj', q: pc(1, 'pc') },
      { n: 'Tomato', a: '· Tomato', q: pc(2, 'pcs') },
      { n: 'Black + green olives', a: '', q: g(80) },
      { n: 'Feta cheese', a: '', q: g(150) },
      { n: 'Paprika', a: '', q: '1 pinch' }
    ];
    return {
      n: n, cost: (310 * n).toLocaleString('en-IN'), kcalTotal: (210 * n).toLocaleString('en-IN'), dressing: dressing, salad: salad,
      dec: () => this.setState({ n: Math.max(1, n - 1) }), inc: () => this.setState({ n: Math.min(60, n + 1) })
    };
  }
}`, C.warm));
console.log('screens1 ok');
