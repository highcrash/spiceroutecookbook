const fs = require('fs');
let s = fs.readFileSync(__dirname + '/recipe.js', 'utf8');
const rowOld = '<div style="display: flex; justify-content: space-between; gap: 12px; padding: 10px 0; border-bottom: 1px solid ${C.pole}; font-size: 16px"><span style="font-weight: 600">{{l.n}} <span style="font-weight: 400; color: ${C.muted}">{{l.a}}</span></span><span style="font-weight: 600; white-space: nowrap">{{l.q}}</span></div>';
const rowNew = '<a href="Ingredient.dc.html" style="display: flex; justify-content: space-between; gap: 12px; padding: 10px 0; border-bottom: 1px solid ${C.pole}; font-size: 16px"><span style="font-weight: 600">{{l.n}} <span style="font-weight: 400; color: ${C.muted}">{{l.a}}</span></span><span style="font-weight: 600; white-space: nowrap">{{l.q}}</span></a>';
if (!s.includes(rowOld)) throw new Error('row');
s = s.replace(rowOld, rowNew);

const anchor = '    <h2 style="margin: 20px 0 8px; font-size: 20px; font-weight: 700">Original notes</h2>';
const add = `    <sc-if value="{{viewing}}" hint-placeholder-val="{{ true }}">
      <h2 style="margin: 22px 0 8px; font-size: 20px; font-weight: 700">Story</h2>
      <div style="padding: 14px 16px; border-radius: 10px; background: #ffffff; border: 1px solid \${C.pole}">
        <p style="margin: 0; font-size: 16px; line-height: 25px; font-style: italic">“First made this after a trip to Santorini in 2023. I swapped in sumac from the Rajshahi spice market and it stuck. Ma says go easy on the feta.”</p>
        <div style="margin-top: 6px; font-size: 13px; color: \${C.muted}">From the handwritten notes · edit anytime</div>
      </div>
      <h2 style="margin: 22px 0 4px; font-size: 20px; font-weight: 700">History</h2>
      <sc-for list="{{history}}" as="h" hint-placeholder-count="4">
        <div style="display: flex; gap: 12px; padding: 10px 0; border-bottom: 1px solid \${C.pole}">
          <span style="width: 12px; height: 12px; margin-top: 5px; border-radius: 6px; background: {{h.dot}}; flex-shrink: 0"></span>
          <div style="flex-grow: 1; min-width: 0"><div style="font-size: 15px; font-weight: 700">{{h.title}}</div><div style="font-size: 13px; color: \${C.muted}">{{h.sub}}</div></div>
        </div>
      </sc-for>
      <div style="display: flex; gap: 14px; margin: 10px 0 0; font-size: 13px; color: \${C.muted}"><span><b style="color: \${C.red}">●</b> cooked</span><span><b style="color: \${C.ok}">●</b> changed</span><span><b style="color: \${C.road}">●</b> created</span></div>
    </sc-if>
`;
if (!s.includes(anchor)) throw new Error('anchor');
s = s.replace(anchor, add + anchor);

const histCode = `    const hist = [
      { dot: '#d72f28', title: 'Cooked · 4 servings', sub: '12 Dec 2026 · Eid lunch cook list' },
      { dot: '#d72f28', title: 'Cooked · 8 servings', sub: '3 Nov 2026 · Rumi birthday dinner' },
      { dot: '#1d6b8f', title: 'Changed · olive oil 50 → 40 ml', sub: '4 Nov 2026 · by Aupee · version 2 · Restore' },
      { dot: '#2e2b2b', title: 'Created from a photo of handwritten notes', sub: '28 Oct 2026 · by Aupee · Quick add' }
    ];
    if (st.prev) hist.unshift({ dot: '#1d6b8f', title: 'Changed · feta 150 → 100 g, paprika removed', sub: 'Just now · by Aupee · version 3 · Restore' });
    const snapshot =`;
s = s.replace('    const snapshot =', histCode);
s = s.replace('dressing: D.filter(keep).map(mk),', 'history: hist, dressing: D.filter(keep).map(mk),');
s = s.replace('edited just now (version 2)', 'edited just now (version 3)');
fs.writeFileSync(__dirname + '/recipe.js', s);
console.log('patched');
