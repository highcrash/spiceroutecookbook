// Shared pieces for the Spice Route mockup artboards
const FONT = '/_blob/37fe49f93ee0597d178c31fc15c3b707';
const ICON = '/_blob/326efedb5bfa88209d06a6764016731c';
const C = { red: '#d72f28', ink: '#000000', muted: '#5e5757', road: '#2e2b2b', dash: '#fff3d9', pole: '#d9d9d9', warm: '#fff9ee', line: '#8a8282', blue: '#5170ff', ok: '#1d6b8f', okS: '#e3f2f8', sug: '#8a5300', sugS: '#fff1d6' };
const R = ['#5170ff', '#7c6ef2', '#a76be1', '#d368d2', '#ff66c4'];

const svg = (paths, size = 24, sw = 1.75) => `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
const I = {
  back: svg('<path d="m15 18-6-6 6-6"></path>'),
  close: svg('<path d="M18 6 6 18"></path><path d="m6 6 12 12"></path>'),
  plus: svg('<path d="M5 12h14"></path><path d="M12 5v14"></path>', 20, 2.25),
  spark: svg('<path d="M12 3l1.9 5.8L20 10.7l-6.1 1.9L12 18.5l-1.9-5.9L4 10.7l6.1-1.9z"></path>', 20),
  chef: svg('<path d="M17 21a1 1 0 0 0 1-1v-5.35c0-.457.316-.844.727-1.041a4 4 0 0 0-2.134-7.589 5 5 0 0 0-9.186 0 4 4 0 0 0-2.134 7.588c.411.198.727.585.727 1.041V20a1 1 0 0 0 1 1Z"></path><path d="M6 17h12"></path>', 20),
  camera: svg('<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"></path><circle cx="12" cy="13" r="3"></circle>'),
  link: svg('<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path>', 16, 2),
  share: svg('<circle cx="18" cy="5" r="3"></circle><circle cx="6" cy="12" r="3"></circle><circle cx="18" cy="19" r="3"></circle><path d="m8.6 13.5 6.8 4"></path><path d="m15.4 6.5-6.8 4"></path>', 20),
  timer: svg('<path d="M10 2h4"></path><path d="M12 14l3-3"></path><circle cx="12" cy="14" r="8"></circle>', 22),
  bell: svg('<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"></path><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"></path>', 18),
  edit: svg('<path d="M12 20h9"></path><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"></path>', 18),
};

const head = (title) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${title}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link href="https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;500;600;700&amp;display=swap" rel="stylesheet">
<style>
@font-face{font-family:Figtree;src:url(${FONT}) format("truetype");font-weight:300 900}
body{margin:0}
*{box-sizing:border-box}
a{color:inherit;text-decoration:none}
button{font-family:Figtree,'Hind Siliguri',sans-serif}
.oct{clip-path:polygon(29.3% 0,70.7% 0,100% 29.3%,100% 70.7%,70.7% 100%,29.3% 100%,0 70.7%,0 29.3%)}
.scroll::-webkit-scrollbar{display:none}
</style>
</helmet>
`;
const tail = (script) => `</x-dc>
<script type="text/x-dc" data-dc-script data-props='{"$preview":{"width":390,"height":844}}'>
${script || 'class Component extends DCLogic {\n  renderVals() { return {}; }\n}'}
</script>
</body>
</html>
`;
const root = (inner, bg = '#ffffff', color = '#000000') => `<div style="width: 390px; height: 844px; position: relative; overflow: hidden; background: ${bg}; font-family: Figtree, 'Hind Siliguri', system-ui, sans-serif; color: ${color}; display: flex; flex-direction: column">
${inner}
</div>
`;
const bar = (title, back = 'Main.dc.html', right = '') => `<div style="display: flex; align-items: center; gap: 4px; height: 56px; padding: 0 8px; flex-shrink: 0">
  <a href="${back}" aria-label="Back" style="width: 44px; height: 44px; display: grid; place-items: center">${I.back}</a>
  <div style="font-size: 18px; font-weight: 800; flex-grow: 1; min-width: 0">${title}</div>
  ${right}
</div>`;
const navItem = (href, label, icon, on) => `<a href="${href}"${on ? ' aria-current="page"' : ''} style="display: flex; flex-direction: column; align-items: center; gap: 2px; font-size: 12px; font-weight: 600; color: ${on ? C.red : C.muted}">${icon}${label}</a>`;
const nav = (active) => `<nav aria-label="Main" style="position: absolute; left: 0; right: 0; bottom: 0; height: 72px; background: #ffffff; border-top: 1px solid ${C.pole}; display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); align-items: end; padding-bottom: 10px">
  ${navItem('Main.dc.html', 'Book', svg('<path d="M12 7v14"></path><path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z"></path>'), active === 'book')}
  ${navItem('CookList.dc.html', 'Cook lists', svg('<path d="m3 17 2 2 4-4"></path><path d="m3 7 2 2 4-4"></path><path d="M13 6h8"></path><path d="M13 12h8"></path><path d="M13 18h8"></path>'), active === 'cook')}
  <a href="AddQuick.dc.html" aria-label="Add recipe" class="oct" style="justify-self: center; margin-bottom: 6px; width: 58px; height: 58px; background: ${C.red}; color: #ffffff; display: grid; place-items: center">${svg('<path d="M5 12h14"></path><path d="M12 5v14"></path>', 28, 2.25)}</a>
  ${navItem('Shopping.dc.html', 'Shopping', svg('<path d="m15 11-1 9"></path><path d="m19 11-4-7"></path><path d="M2 11h20"></path><path d="m3.5 11 1.6 7.4a2 2 0 0 0 2 1.6h9.8a2 2 0 0 0 2-1.6l1.7-7.4"></path><path d="m5 11 4-7"></path><path d="m9 11 1 9"></path>'), active === 'shop')}
  ${navItem('Settings.dc.html', 'More', svg('<path d="M4 12h16"></path><path d="M4 6h16"></path><path d="M4 18h16"></path>'), active === 'more')}
</nav>`;
const btn = (label, href, kind = 'primary', icon = '', extra = '') => {
  const s = kind === 'primary' ? `background: ${C.red}; color: #ffffff; border: 2px solid ${C.red}` : `background: #ffffff; color: #000000; border: 2px solid #000000`;
  return `<a href="${href}" style="display: flex; align-items: center; justify-content: center; gap: 8px; height: 52px; border-radius: 8px; font-size: 16px; font-weight: 700; ${s}; ${extra}">${icon}${label}</a>`;
};
const road = (h = 14, extra = '') => `<div aria-hidden="true" style="height: ${h}px; background-color: ${C.road}; background-image: linear-gradient(90deg, ${C.dash} 0 60%, transparent 60%); background-size: 22px 2px; background-repeat: repeat-x; background-position: 0 ${Math.round(h / 2) - 1}px; border-radius: 2px; ${extra}"></div>`;
const pill = (text, kind) => {
  const m = { ok: [C.okS, C.ok, 'none'], sug: [C.sugS, C.sug, 'none'], new: [C.warm, '#000000', `1px dashed ${C.line}`] }[kind];
  return `<span style="display: inline-flex; align-items: center; gap: 4px; padding: 1px 8px; border-radius: 4px; font-size: 12px; font-weight: 600; line-height: 18px; background: ${m[0]}; color: ${m[1]}; border: ${m[2]}">${text}</span>`;
};
const octa = (n, word, size = 44) => `<div class="oct" style="width: ${size}px; height: ${size}px; background: #ffffff; display: grid; place-items: center; flex-shrink: 0"><div class="oct" style="width: ${size - 5}px; height: ${size - 5}px; background: ${C.red}; color: #ffffff; display: flex; flex-direction: column; align-items: center; justify-content: center; font-weight: 800; font-size: ${size > 50 ? 20 : 16}px; line-height: 1">${n}<span style="font-size: 8px; letter-spacing: .06em; margin-top: 2px">${word}</span></div></div>`;

const page = (title, inner, script, bg, color) => head(title) + root(inner, bg, color) + tail(script);
module.exports = { C, R, I, svg, page, bar, nav, btn, road, pill, octa, ICON };
