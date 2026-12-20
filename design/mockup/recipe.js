const fs = require('fs');
const path = require('path');
const { C, I, page, btn, pill } = require('./lib');

const inputS = `height: 40px; padding: 0 8px; border: 1.5px solid ${C.line}; border-radius: 8px; font: 600 16px Figtree, sans-serif; background: #ffffff`;
const sheetTop = `<div aria-hidden="true" style="height: 10px; margin: 0 -16px 14px; border-radius: 16px 16px 0 0; background-color: ${C.road}; background-image: linear-gradient(90deg, ${C.dash} 0 60%, transparent 60%); background-size: 22px 2px; background-repeat: repeat-x; background-position: 0 4px"></div>`;
const ingRow = (list) => `<sc-for list="{{${list}}}" as="l" hint-placeholder-count="6">
      <a href="Ingredient.dc.html" style="display: flex; justify-content: space-between; gap: 12px; padding: 10px 0; border-bottom: 1px solid ${C.pole}; font-size: 16px"><span style="font-weight: 600">{{l.n}} <span style="font-weight: 400; color: ${C.muted}">{{l.a}}</span></span><span style="font-weight: 600; white-space: nowrap">{{l.q}}</span></a>
    </sc-for>`;
const ingEdit = (list) => `<sc-for list="{{${list}}}" as="l" hint-placeholder-count="6">
      <div style="display: flex; align-items: center; gap: 8px; padding: 8px 0; border-bottom: 1px solid ${C.pole}">
        <span style="flex-grow: 1; min-width: 0; font-size: 15px; font-weight: 600">{{l.n}}</span>
        <input aria-label="Amount of {{l.n}}" defaultValue="{{l.v}}" style="width: 64px; text-align: right; ${inputS}">
        <span style="width: 44px; font-size: 14px; color: ${C.muted}">{{l.u}}</span>
        <button onClick="{{l.del}}" aria-label="Remove {{l.n}}" style="width: 40px; height: 40px; border: 0; border-radius: 8px; background: ${C.warm}; color: #a1170f; font-size: 18px; cursor: pointer">×</button>
      </div>
    </sc-for>`;

const html = page('Spice Route · Greek Salad', `
<div class="scroll" style="flex-grow: 1; overflow-y: auto; padding-bottom: 96px">
  <div style="position: relative; height: 250px; background: ${C.road}">
    <img src="/_blob/b60c34cf85d292758171cbd4a192d00f" alt="Greek salad with feta, olives, tomato and cucumber" style="width: 100%; height: 100%; object-fit: cover">
    <div style="position: absolute; inset: 0; background: linear-gradient(180deg, rgba(0,0,0,.35) 0%, rgba(0,0,0,0) 30%, rgba(0,0,0,0) 50%, rgba(0,0,0,.85) 100%)"></div>
    <a href="Main.dc.html" aria-label="Back" style="position: absolute; top: 10px; left: 8px; width: 44px; height: 44px; display: grid; place-items: center; color: #ffffff">${I.back}</a>
    <sc-if value="{{viewing}}" hint-placeholder-val="{{ true }}">
      <button onClick="{{openTell}}" style="position: absolute; top: 14px; right: 12px; display: inline-flex; align-items: center; gap: 6px; height: 40px; padding: 0 14px; border: 0; border-radius: 999px; background: #ffffff; color: #000000; font-size: 15px; font-weight: 700; cursor: pointer">${I.edit} Edit</button>
    </sc-if>
    <div style="position: absolute; left: 16px; right: 16px; bottom: 14px; color: #ffffff">
      <div style="font-size: 12px; font-weight: 600; letter-spacing: .14em">SOURCE · MY FUSION</div>
      <h1 style="margin: 2px 0 0; font-size: 30px; font-weight: 800; letter-spacing: -0.02em">Greek Salad</h1>
      <div style="font-size: 14px; font-weight: 600">{{byline}}</div>
    </div>
  </div>

  <sc-if value="{{manual}}" hint-placeholder-val="{{ false }}">
    <div style="position: sticky; top: 0; z-index: 2; display: flex; align-items: center; gap: 10px; padding: 10px 16px; background: ${C.road}; color: #ffffff">
      <span style="flex-grow: 1; font-size: 15px; font-weight: 700">Editing by hand · no AI used</span>
      <button onClick="{{cancel}}" style="height: 40px; padding: 0 12px; border: 1.5px solid #8a8282; border-radius: 8px; background: transparent; color: #ffffff; font-size: 14px; font-weight: 700; cursor: pointer">Cancel</button>
      <button onClick="{{saveManual}}" style="height: 40px; padding: 0 14px; border: 0; border-radius: 8px; background: ${C.red}; color: #ffffff; font-size: 14px; font-weight: 700; cursor: pointer">Save</button>
    </div>
  </sc-if>

  <div style="padding: 14px 16px 0; background: ${C.warm}">
    <sc-if value="{{viewing}}" hint-placeholder-val="{{ true }}">
      <div style="display: flex; align-items: center; justify-content: space-between; gap: 10px">
        <div role="group" aria-label="Servings" style="display: inline-flex; align-items: center; height: 48px; border: 1.5px solid ${C.line}; border-radius: 999px; background: #ffffff">
          <button onClick="{{dec}}" aria-label="Fewer servings" style="width: 48px; height: 46px; border: 0; background: none; font-size: 22px; font-weight: 600; cursor: pointer">−</button>
          <span aria-live="polite" style="min-width: 96px; text-align: center; font-size: 15px; font-weight: 600"><b style="color: ${C.red}; font-size: 20px">{{n}}</b> servings</span>
          <button onClick="{{inc}}" aria-label="More servings" style="width: 48px; height: 46px; border: 0; background: none; font-size: 22px; font-weight: 600; cursor: pointer">+</button>
        </div>
        <div style="text-align: right"><div style="font-size: 20px; font-weight: 800">≈ ৳ {{cost}}</div><div style="font-size: 13px; color: ${C.muted}">৳ {{costEach}} a serving</div></div>
      </div>
      <div style="margin-top: 14px; padding: 14px; border-radius: 14px; background: #ffffff; box-shadow: 0 1px 2px rgba(0,0,0,.06), 0 4px 12px rgba(0,0,0,.06)">
        <div style="display: flex; justify-content: space-between; align-items: baseline"><span style="font-size: 12px; font-weight: 600; letter-spacing: .14em; color: ${C.muted}">PER SERVING</span>${pill('≈ includes estimates', 'sug')}</div>
        <div style="font-size: 30px; font-weight: 800; margin-top: 2px">≈ {{kcal}} <span style="font-size: 14px; font-weight: 500; color: ${C.muted}">kcal · {{kcalTotal}} kcal total</span></div>
        <div style="display: flex; gap: 2px; height: 10px; border-radius: 4px; overflow: hidden; margin: 10px 0 8px"><span style="flex: 7; background: ${C.road}"></span><span style="flex: 9; background: ${C.dash}; box-shadow: inset 0 0 0 1px ${C.line}"></span><span style="flex: {{fat}}; background: ${C.red}"></span></div>
        <div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); font-size: 13px"><span>Protein<b style="display: block; font-size: 16px">{{protein}} g</b></span><span>Carbs<b style="display: block; font-size: 16px">9 g</b></span><span>Fat<b style="display: block; font-size: 16px">{{fat}} g</b></span></div>
      </div>
    </sc-if>

    <h2 style="margin: 20px 0 0; font-size: 20px; font-weight: 700">Ingredients</h2>
    <div style="font-size: 14px; font-weight: 700; margin-top: 10px; color: ${C.muted}">DRESSING · for {{n}}</div>
    <sc-if value="{{viewing}}" hint-placeholder-val="{{ true }}">${ingRow('dressing')}</sc-if>
    <sc-if value="{{manual}}" hint-placeholder-val="{{ false }}">${ingEdit('dressing')}</sc-if>
    <div style="font-size: 14px; font-weight: 700; margin-top: 14px; color: ${C.muted}">SALAD · for {{n}}</div>
    <sc-if value="{{viewing}}" hint-placeholder-val="{{ true }}">${ingRow('salad')}</sc-if>
    <sc-if value="{{manual}}" hint-placeholder-val="{{ false }}">
      ${ingEdit('salad')}
      <button style="width: 100%; height: 44px; margin-top: 10px; border: 1.5px dashed ${C.line}; border-radius: 8px; background: #ffffff; font-size: 15px; font-weight: 700; cursor: pointer">+ Add ingredient</button>
    </sc-if>

    <h2 style="margin: 20px 0 6px; font-size: 20px; font-weight: 700">Steps</h2>
    <sc-if value="{{viewing}}" hint-placeholder-val="{{ true }}">
      <ol style="margin: 0; padding-left: 20px; font-size: 16px; line-height: 25px">
        <sc-for list="{{steps}}" as="s" hint-placeholder-count="3"><li style="margin-bottom: 4px">{{s}}</li></sc-for>
      </ol>
    </sc-if>
    <sc-if value="{{manual}}" hint-placeholder-val="{{ false }}">
      <sc-for list="{{steps}}" as="s" hint-placeholder-count="3">
        <textarea aria-label="Step" defaultValue="{{s}}" style="display: block; width: 100%; height: 76px; margin-bottom: 8px; padding: 8px 10px; border: 1.5px solid ${C.line}; border-radius: 8px; font: 400 15px/22px Figtree, sans-serif; resize: none"></textarea>
      </sc-for>
    </sc-if>

    <sc-if value="{{viewing}}" hint-placeholder-val="{{ true }}">
      <h2 style="margin: 22px 0 8px; font-size: 20px; font-weight: 700">Story</h2>
      <div style="padding: 14px 16px; border-radius: 10px; background: #ffffff; border: 1px solid ${C.pole}">
        <p style="margin: 0; font-size: 16px; line-height: 25px; font-style: italic">“First made this after a trip to Santorini in 2023. I swapped in sumac from the Rajshahi spice market and it stuck. Ma says go easy on the feta.”</p>
        <div style="margin-top: 6px; font-size: 13px; color: ${C.muted}">From the handwritten notes · edit anytime</div>
      </div>
      <h2 style="margin: 22px 0 4px; font-size: 20px; font-weight: 700">History</h2>
      <sc-for list="{{history}}" as="h" hint-placeholder-count="4">
        <div style="display: flex; gap: 12px; padding: 10px 0; border-bottom: 1px solid ${C.pole}">
          <span style="width: 12px; height: 12px; margin-top: 5px; border-radius: 6px; background: {{h.dot}}; flex-shrink: 0"></span>
          <div style="flex-grow: 1; min-width: 0"><div style="font-size: 15px; font-weight: 700">{{h.title}}</div><div style="font-size: 13px; color: ${C.muted}">{{h.sub}}</div></div>
        </div>
      </sc-for>
      <div style="display: flex; gap: 14px; margin: 10px 0 0; font-size: 13px; color: ${C.muted}"><span><b style="color: ${C.red}">●</b> cooked</span><span><b style="color: ${C.ok}">●</b> changed</span><span><b style="color: ${C.road}">●</b> created</span></div>
    </sc-if>
    <h2 style="margin: 20px 0 8px; font-size: 20px; font-weight: 700">Original notes</h2>
    <img src="/_blob/312df005f5d651984d9771014327b104" alt="Handwritten Greek salad note" style="width: 96px; height: 120px; object-fit: cover; border-radius: 6px; transform: rotate(-2deg); box-shadow: 0 4px 12px rgba(0,0,0,.18); margin-bottom: 20px">
  </div>
</div>

<sc-if value="{{viewing}}" hint-placeholder-val="{{ true }}">
  <div style="position: absolute; left: 0; right: 0; bottom: 0; padding: 12px 16px 20px; background: #ffffff; border-top: 1px solid ${C.pole}; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px">
    ${btn('Add to cook list', 'CookList.dc.html', 'secondary', I.plus)}
    ${btn('Cook now', 'StartCooking.dc.html', 'primary', I.chef)}
  </div>
</sc-if>

<sc-if value="{{toast}}" hint-placeholder-val="{{ false }}">
  <div role="status" style="position: absolute; left: 16px; right: 16px; bottom: 96px; display: flex; align-items: center; gap: 12px; padding: 12px 14px; border-radius: 10px; background: ${C.road}; color: #ffffff; box-shadow: 0 8px 24px rgba(46,43,43,.25)">
    <span style="flex-grow: 1; font-size: 15px; font-weight: 600">{{toastText}}</span>
    <button onClick="{{undo}}" style="height: 36px; padding: 0 10px; border: 0; background: none; color: ${C.dash}; font-size: 15px; font-weight: 700; text-decoration: underline; cursor: pointer">Undo</button>
  </div>
</sc-if>

<sc-if value="{{tell}}" hint-placeholder-val="{{ false }}">
  <div style="position: absolute; inset: 0; background: rgba(0,0,0,.45); display: flex; flex-direction: column; justify-content: flex-end">
    <div role="dialog" aria-label="Edit recipe" style="background: #ffffff; border-radius: 16px 16px 0 0; padding: 0 16px 20px">
      ${sheetTop}
      <div style="display: flex; align-items: center; justify-content: space-between"><h2 style="margin: 0; font-size: 20px; font-weight: 800">What should change?</h2><button onClick="{{closeAll}}" aria-label="Close" style="width: 44px; height: 44px; border: 0; background: none; cursor: pointer">${I.close}</button></div>
      <p style="margin: 2px 0 10px; font-size: 14px; color: ${C.muted}">Write it like you'd say it, in English, Banglish or Bangla.</p>
      <textarea aria-label="Describe the change" style="display: block; width: 100%; height: 96px; padding: 10px 12px; border: 1.5px solid ${C.line}; border-radius: 8px; background: ${C.warm}; font: 400 16px/24px Figtree, 'Hind Siliguri', sans-serif; resize: none">Feta cheese 100 gm, don't use paprika</textarea>
      <div style="display: flex; flex-wrap: wrap; gap: 6px; margin-top: 10px">
        <span style="height: 30px; padding: 0 10px; border-radius: 999px; background: ${C.dash}; color: ${C.road}; font-size: 13px; font-weight: 600; display: inline-flex; align-items: center">e.g. olive oil 30 ml</span>
        <span style="height: 30px; padding: 0 10px; border-radius: 999px; background: ${C.dash}; color: ${C.road}; font-size: 13px; font-weight: 600; display: inline-flex; align-items: center">lebur bodole vinegar</span>
        <span style="height: 30px; padding: 0 10px; border-radius: 999px; background: ${C.dash}; color: ${C.road}; font-size: 13px; font-weight: 600; display: inline-flex; align-items: center">serves 6</span>
      </div>
      <button onClick="{{preview}}" style="margin-top: 14px; width: 100%; height: 52px; border: 0; border-radius: 8px; background: ${C.red}; color: #ffffff; font-size: 16px; font-weight: 700; cursor: pointer">Preview changes</button>
      <button onClick="{{openManual}}" style="margin-top: 8px; width: 100%; height: 44px; border: 0; background: none; font-size: 15px; font-weight: 700; text-decoration: underline; cursor: pointer">Edit by hand instead</button>
    </div>
  </div>
</sc-if>

<sc-if value="{{previewing}}" hint-placeholder-val="{{ false }}">
  <div style="position: absolute; inset: 0; background: rgba(0,0,0,.45); display: flex; flex-direction: column; justify-content: flex-end">
    <div role="dialog" aria-label="Review changes" style="background: #ffffff; border-radius: 16px 16px 0 0; padding: 0 16px 20px">
      ${sheetTop}
      <h2 style="margin: 0; font-size: 20px; font-weight: 800">3 changes</h2>
      <div style="margin-top: 4px">${pill('✓ Understood without AI', 'ok')}</div>
      <div style="margin-top: 12px; border-top: 1px solid ${C.pole}">
        <div style="padding: 12px 0; border-bottom: 1px solid ${C.pole}"><div style="font-size: 13px; font-weight: 700; color: ${C.muted}">INGREDIENT · SALAD</div><div style="font-size: 16px; font-weight: 600; margin-top: 2px">Feta cheese <s style="color: #a1170f; font-weight: 400">150 g</s> → <b>100 g</b> <span style="font-size: 13px; font-weight: 400; color: ${C.muted}">for 4</span></div></div>
        <div style="padding: 12px 0; border-bottom: 1px solid ${C.pole}"><div style="font-size: 13px; font-weight: 700; color: ${C.muted}">INGREDIENT · SALAD</div><div style="font-size: 16px; font-weight: 600; margin-top: 2px"><s style="color: #a1170f">Paprika · 1 pinch</s> removed</div></div>
        <div style="padding: 12px 0; border-bottom: 1px solid ${C.pole}"><div style="font-size: 13px; font-weight: 700; color: ${C.muted}">STEP 3</div><div style="font-size: 15px; line-height: 22px; margin-top: 2px">Top with feta<s style="color: #a1170f"> and a pinch of paprika</s>. Serve at once.</div></div>
      </div>
      <p style="margin: 10px 0 0; font-size: 13px; color: ${C.muted}">Cost and nutrition update too: 210 → 195 kcal and ৳ 310 → ৳ 290 a serving.</p>
      <div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; margin-top: 14px">
        <button onClick="{{openTell}}" style="height: 52px; border: 2px solid #000000; border-radius: 8px; background: #ffffff; font-size: 16px; font-weight: 700; cursor: pointer">Change text</button>
        <button onClick="{{apply}}" style="height: 52px; border: 0; border-radius: 8px; background: ${C.red}; color: #ffffff; font-size: 16px; font-weight: 700; cursor: pointer">Apply</button>
      </div>
    </div>
  </div>
</sc-if>`, `class Component extends DCLogic {
  constructor(p) { super(p); this.state = { n: 4, feta: 150, paprika: true, mode: 'view', toast: '', prev: null, gone: {} }; }
  renderVals() {
    const st = this.state, n = st.n, f = n / 4;
    const g = (v) => { const x = v * f; if (x >= 1000) return (Math.round(x / 100) / 10) + ' kg'; if (x < 50) return Math.round(x / 5) * 5 + ' g'; return Math.round(x / 25) * 25 + ' g'; };
    const ml = (v) => Math.round(v * f / 5) * 5 + ' ml';
    const sp = (v, u) => { const x = Math.round(v * f * 2) / 2; const s = x % 1 ? (Math.floor(x) ? Math.floor(x) + '½' : '½') : String(x); return s + ' ' + u; };
    const pc = (v, u, us) => { const x = v * f; const lo = Math.floor(x), hi = Math.ceil(x); return (lo === hi ? lo : (lo || 1) + '–' + hi) + ' ' + (hi > 1 ? (us || u) : u); };
    const raw = (v) => String(Math.round(v * f * 10) / 10);
    const del = (k) => () => { const gg = Object.assign({}, st.gone); gg[k] = true; this.setState({ gone: gg }); };
    const D = [
      ['oil', 'Olive oil', '', ml(40), raw(40), 'ml'], ['garlic', 'Garlic, chopped', '· Roshun', pc(1, 'clove', 'cloves'), raw(1), 'clove'],
      ['lemon', 'Lemon juice', '· Lebur rosh', sp(1, 'tbsp'), raw(1), 'tbsp'], ['sumac', 'Sumac', '', sp(0.5, 'tsp'), raw(0.5), 'tsp'],
      ['herbs', 'Mixed herbs', '', sp(1, 'tsp'), raw(1), 'tsp'], ['salt', 'Salt, pepper', '', 'to taste', 'to taste', ''], ['mustard', 'Mustard sauce', '(optional)', sp(1, 'tsp'), raw(1), 'tsp']
    ];
    const S = [
      ['lettuce', 'Roman lettuce', '', pc(1, 'head', 'heads'), raw(1), 'head'], ['cucumber', 'Cucumber', '· Shosha', pc(1, 'pc', 'pcs'), raw(1), 'pc'],
      ['onion', 'Red onion', '· Peyaj', pc(1, 'pc', 'pcs'), raw(1), 'pc'], ['tomato', 'Tomato', '', pc(2, 'pc', 'pcs'), raw(2), 'pcs'],
      ['olive', 'Black + green olives', '', g(80), raw(80), 'g'], ['feta', 'Feta cheese', '', g(st.feta), raw(st.feta), 'g']
    ];
    if (st.paprika) S.push(['paprika', 'Paprika', '', '1 pinch', '1', 'pinch']);
    const mk = (r) => ({ n: r[1], a: r[2], q: r[3], v: r[4], u: r[5], del: del(r[0]) });
    const keep = (r) => !st.gone[r[0]];
    const lean = st.feta < 150;
    const kcal = lean ? 195 : 210, each = lean ? 290 : 310;
    const steps = [
      'Whisk the dressing: olive oil, garlic, lemon juice, sumac, herbs, salt, pepper and mustard sauce if using.',
      'Toss lettuce, cucumber, onion, tomato and both olives with the dressing.',
      st.paprika ? 'Top with feta and a pinch of paprika. Serve at once.' : 'Top with feta. Serve at once.'
    ];
    const hist = [
      { dot: '#d72f28', title: 'Cooked · 4 servings', sub: '12 Dec 2026 · Eid lunch cook list' },
      { dot: '#d72f28', title: 'Cooked · 8 servings', sub: '3 Nov 2026 · Rumi birthday dinner' },
      { dot: '#1d6b8f', title: 'Changed · olive oil 50 → 40 ml', sub: '4 Nov 2026 · by Aupee · version 2 · Restore' },
      { dot: '#2e2b2b', title: 'Created from a photo of handwritten notes', sub: '28 Oct 2026 · by Aupee · Quick add' }
    ];
    if (st.prev) hist.unshift({ dot: '#1d6b8f', title: 'Changed · feta 150 → 100 g, paprika removed', sub: 'Just now · by Aupee · version 3 · Restore' });
    const snapshot = { feta: st.feta, paprika: st.paprika, gone: st.gone };
    return {
      n: n, cost: (each * n).toLocaleString('en-IN'), costEach: each, kcal: kcal, kcalTotal: (kcal * n).toLocaleString('en-IN'), fat: lean ? 14 : 16, protein: lean ? 6 : 7,
      history: hist, dressing: D.filter(keep).map(mk), salad: S.filter(keep).map(mk), steps: steps,
      byline: st.prev ? '15 min · by Aupee · edited just now (version 3)' : '15 min · by Aupee · cooked 3 times',
      viewing: st.mode === 'view', manual: st.mode === 'manual', tell: st.mode === 'tell', previewing: st.mode === 'preview',
      toast: !!st.toast, toastText: st.toast,
      dec: () => this.setState({ n: Math.max(1, n - 1) }), inc: () => this.setState({ n: Math.min(60, n + 1) }),
      openTell: () => this.setState({ mode: 'tell' }), closeAll: () => this.setState({ mode: 'view' }),
      preview: () => this.setState({ mode: 'preview' }),
      apply: () => this.setState({ mode: 'view', prev: snapshot, feta: 100, paprika: false, toast: 'Recipe updated · 3 changes' }),
      openManual: () => this.setState({ mode: 'manual', prev: snapshot, toast: '' }),
      cancel: () => this.setState(Object.assign({ mode: 'view' }, st.prev || {})),
      saveManual: () => this.setState({ mode: 'view', toast: 'Saved · edited by hand' }),
      undo: () => this.setState(Object.assign({ toast: '', prev: null }, st.prev || {}))
    };
  }
}`, C.warm);
fs.writeFileSync(path.join(__dirname, 'project', 'Recipe.dc.html'), html);
console.log('recipe ok', html.length);
