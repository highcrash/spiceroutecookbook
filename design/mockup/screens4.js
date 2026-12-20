const fs = require('fs');
const path = require('path');
const out = (f, s) => fs.writeFileSync(path.join(__dirname, 'project', f), s);

const fonts = '<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600&amp;family=Sacramento&amp;family=Dancing+Script:wght@600;700&amp;family=Caveat:wght@500;700&amp;family=Architects+Daughter&amp;family=Galada&amp;display=swap" rel="stylesheet">';
const PHOTO = '/_blob/b60c34cf85d292758171cbd4a192d00f';
const ING = [['1', 'head Roman lettuce'], ['1', 'cucumber, sliced'], ['1', 'red onion'], ['2', 'tomatoes'], ['80 g', 'black + green olives'], ['100 g', 'feta, cubed']];
const DRESS = [['40 ml', 'olive oil'], ['1', 'garlic clove, chopped'], ['1 tbsp', 'lemon juice'], ['½ tsp', 'sumac'], ['1 tsp', 'mixed herbs'], ['', 'salt & pepper to taste']];
const STEPS = ['Whisk olive oil, garlic, lemon juice, sumac, herbs, salt and pepper (add mustard sauce if you like).', 'Toss lettuce, cucumber, onion, tomatoes and olives with the dressing.', 'Top with the feta and serve straight away.'];

const wrap = (title, inner, bg) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${title}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
${fonts}
<style>
body{margin:0}
*{box-sizing:border-box}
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

/* hand-drawn style doodles (simple outlined shapes with a soft wash) */
const lemon = (x, y, r) => `<svg aria-hidden="true" width="64" height="48" viewBox="0 0 64 48" style="position: absolute; left: ${x}px; top: ${y}px; transform: rotate(${r}deg)"><ellipse cx="32" cy="24" rx="26" ry="18" fill="#f6e3a1" stroke="#3b2f2a" stroke-width="1.3"></ellipse><path d="M6 24 q-4 0 -5 -2 M58 24 q4 0 5 -2" fill="none" stroke="#3b2f2a" stroke-width="1.3" stroke-linecap="round"></path><ellipse cx="25" cy="18" rx="9" ry="4" fill="#fbf1cc"></ellipse></svg>`;
const olives = (x, y) => `<svg aria-hidden="true" width="70" height="56" viewBox="0 0 70 56" style="position: absolute; left: ${x}px; top: ${y}px"><path d="M8 50 C 24 34, 40 22, 64 6" fill="none" stroke="#5b6b3a" stroke-width="1.4" stroke-linecap="round"></path><ellipse cx="28" cy="40" rx="8" ry="11" transform="rotate(-30 28 40)" fill="#8a9a5b" stroke="#3b2f2a" stroke-width="1.2"></ellipse><ellipse cx="46" cy="26" rx="7" ry="10" transform="rotate(-30 46 26)" fill="#3e3a45" stroke="#3b2f2a" stroke-width="1.2"></ellipse><path d="M54 14 q8 -8 12 -4 q-6 6 -12 4z" fill="#a7b77a" stroke="#3b2f2a" stroke-width="1"></path><ellipse cx="25" cy="36" rx="2.5" ry="1.5" fill="#c4cf9e"></ellipse></svg>`;

/* ---------- Style 4 · Bullet Journal (dotted page, plated dish, script title) ---------- */
const dash = (q, n) => `<div style="display: flex; gap: 6px"><span>-</span><span>${q ? q + ' ' : ''}${n}</span></div>`;
out('DiaryBujo.dc.html', wrap('Recipe diary · Bullet Journal', `
<span aria-hidden="true" style="position: absolute; left: 0; top: 0; bottom: 0; width: 18px; background: linear-gradient(90deg, rgba(0,0,0,.10), rgba(0,0,0,0))"></span>
<div style="position: absolute; left: 0; right: 0; top: 34px; text-align: center; color: #1f1b18">
  <div style="font: 600 30px 'Cormorant Garamond', serif; letter-spacing: .32em; padding-left: .32em">GREEK</div>
  <div style="font: 400 50px/40px Sacramento, cursive; margin-top: 2px">summer salad</div>
  <div lang="bn" style="font: 400 17px Galada, cursive; color: #6f655c; margin-top: 6px">গ্রিক সালাদ · serves 4 · 15 min</div>
</div>
<div style="position: absolute; left: 175px; top: 142px; width: 210px; height: 210px; border-radius: 50%; background: #f3f1ec; border: 1.5px solid #b9b2a8; box-shadow: inset 0 0 0 14px #fbfaf7, inset 0 0 0 15.5px #d6d0c6"></div>
<img src="${PHOTO}" alt="Greek salad" style="position: absolute; left: 191px; top: 158px; width: 178px; height: 178px; object-fit: cover; border-radius: 50%; filter: saturate(1.2) contrast(.92) brightness(1.06); -webkit-mask-image: radial-gradient(circle, #000 58%, rgba(0,0,0,.55) 66%, transparent 71%); mask-image: radial-gradient(circle, #000 58%, rgba(0,0,0,.55) 66%, transparent 71%)">
<div style="position: absolute; left: 46px; right: 40px; top: 366px; color: #1f1b18; font: 500 18px/22px Caveat, cursive">
  <div style="font: 400 34px/32px Sacramento, cursive">ingredients:</div>
  <div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); column-gap: 22px; margin-top: 4px">
    <div>${ING.map(([q, n]) => dash(q, n)).join('')}</div>
    <div>${DRESS.map(([q, n]) => dash(q, n)).join('')}</div>
  </div>
  <div style="font: 400 34px/32px Sacramento, cursive; margin-top: 10px">method:</div>
  ${STEPS.map((s) => dash('', s)).join('')}
  <div style="margin-top: 8px; color: #6b4a2b">- <i>note:</i> Ma says go easy on the feta!</div>
</div>
<div style="position: absolute; right: 30px; bottom: 16px; font: 500 18px Caveat, cursive; color: #6f655c">12</div>
`, 'background-color: #fdfcf9; background-image: radial-gradient(#cfc8bd 1px, transparent 1.2px); background-size: 16px 16px; background-position: 8px 8px'));

/* ---------- Style 5 · Framed Keepsake (Greek-key frame, rust script, warm print hand) ---------- */
const key = (x, y, rot) => `<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="0" y="0" width="56" height="56" fill="#fffdf9" stroke="#2b2b33" stroke-width="1.4"></rect><rect x="12" y="12" width="20" height="20" fill="none" stroke="#2b2b33" stroke-width="1.4"></rect><path d="M44 0 V44 H0" fill="none" stroke="#2b2b33" stroke-width="1.4"></path></g>`;
const frame = `<svg aria-hidden="true" width="560" height="794" viewBox="0 0 560 794" style="position: absolute; inset: 0">
  <rect x="34" y="34" width="492" height="726" fill="none" stroke="#2b2b33" stroke-width="1.4"></rect>
  <rect x="46" y="46" width="468" height="702" fill="none" stroke="#2b2b33" stroke-width="1.4"></rect>
  <rect x="60" y="60" width="440" height="674" fill="none" stroke="#2b2b33" stroke-width="2.2"></rect>
  ${key(22, 22, 0)}${key(538, 22, 90)}${key(538, 772, 180)}${key(22, 772, 270)}
</svg>`;
const rust = '#9c3b2a', warm = '#c06a2b';
out('DiaryFramed.dc.html', wrap('Recipe diary · Framed Keepsake', `
${frame}
<div style="position: absolute; left: 84px; right: 84px; top: 84px; color: ${warm}; font: 400 15px/22px 'Architects Daughter', cursive">
  <div style="font: 700 54px/56px 'Dancing Script', cursive; color: ${rust}; transform: rotate(-3deg); transform-origin: left; margin-left: 30px">greek salad</div>
  <div lang="bn" style="margin: -4px 0 0 64px; font: 400 17px Galada, cursive; color: ${rust}">গ্রিক সালাদ</div>
  <div style="display: flex; gap: 14px; margin-top: 6px">
    <div style="flex-grow: 1">
      <div style="letter-spacing: .06em">Ingredients:</div>
      ${ING.map(([q, n]) => `<div>- ${q ? q + ' ' : ''}${n}</div>`).join('')}
    </div>
    <div style="position: relative; width: 120px; flex-shrink: 0">${lemon(26, 14, -12)}${olives(30, 70)}</div>
  </div>
  <div style="margin-top: 12px; padding-right: 20px">Whisk 40 ml olive oil, a chopped garlic clove, 1 tbsp lemon juice, sumac, herbs, salt and pepper into a smooth dressing.</div>
  <div style="margin: 12px 0 0 150px">Toss the lettuce, cucumber, onion, tomatoes and olives with the dressing.</div>
  <div style="position: relative; margin-top: 14px; min-height: 170px">
    <div style="position: absolute; left: -6px; top: 0; width: 190px; height: 170px">
      <div style="position: absolute; left: 0; bottom: 4px; width: 190px; height: 46px; border-radius: 50%; background: #f4ede2; border: 1.4px solid #6f655c"></div>
      <img src="${PHOTO}" alt="Greek salad" style="position: absolute; left: 22px; top: 0; width: 146px; height: 146px; object-fit: cover; border-radius: 50%; filter: saturate(1.15) contrast(.92) brightness(1.06); -webkit-mask-image: radial-gradient(circle, #000 60%, transparent 71%); mask-image: radial-gradient(circle, #000 60%, transparent 71%)">
    </div>
    <div style="margin-left: 200px">Top with 100 g cubed feta and serve straight away, while the leaves are crisp.</div>
    <div style="margin: 14px 0 0 200px">Serves 4 · 15 min · from my own fusion notes.</div>
    <div style="margin: 14px 0 0 200px; color: ${rust}">Ma says go easy on the feta!</div>
  </div>
  
</div>
<div style="position: absolute; left: 0; right: 0; bottom: 66px; text-align: center; font: 400 14px 'Architects Daughter', cursive; color: #8a8282">12</div>
`, 'background-color: #fffdf9; background-image: radial-gradient(#ddd6cb 1px, transparent 1.2px); background-size: 15px 15px'));
console.log('screens4 ok');
