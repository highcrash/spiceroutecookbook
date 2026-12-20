const fs = require('fs');
let s = fs.readFileSync(__dirname + '/screens3.js', 'utf8');
const r = (a, b) => { if (!s.includes(a)) throw new Error('missing: ' + a.slice(0, 70)); s = s.split(a).join(b); };

// two new mini previews
r("  cards: `<div style=\"height: 96px;", "  bujo: `<div style=\"height: 96px; border-radius: 6px; background-color: #fdfcf9; background-image: radial-gradient(#cfc8bd 1px, transparent 1.2px); background-size: 8px 8px; position: relative; overflow: hidden; text-align: center\"><span style=\"display: block; margin-top: 6px; font: 600 8px serif; letter-spacing: .3em\">GREEK</span><span style=\"display: block; font: 400 15px/14px Sacramento, cursive\">salad</span><span style=\"display: block; width: 36px; height: 36px; margin: 4px auto 0; border-radius: 50%; background: #f3f1ec; border: 1px solid #b9b2a8; box-shadow: inset 0 0 0 4px #fbfaf7\"></span></div>`,\n  framed: `<div style=\"height: 96px; border-radius: 6px; background: #fffdf9; position: relative; overflow: hidden\"><span style=\"position: absolute; inset: 6px; border: 1px solid #2b2b33; outline: 1px solid #2b2b33; outline-offset: -4px\"></span><span style=\"position: absolute; left: 3px; top: 3px; width: 10px; height: 10px; border: 1px solid #2b2b33; background: #fffdf9\"></span><span style=\"position: absolute; right: 3px; bottom: 3px; width: 10px; height: 10px; border: 1px solid #2b2b33; background: #fffdf9\"></span><span style=\"position: absolute; left: 14px; top: 14px; font: 700 14px 'Dancing Script', cursive; color: #9c3b2a\">greek salad</span><span style=\"position: absolute; left: 16px; top: 54px; width: 26px; height: 26px; border-radius: 50%; background: #b6c48a\"></span></div>`,\n  cards: `<div style=\"height: 96px;");

// horizontal scroll row of 5 style tiles
r('<div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; margin-top: 8px">\n    <sc-for list="{{styles}}" as="s" hint-placeholder-count="3">\n      <button onClick="{{s.pick}}" aria-pressed="{{s.on}}" style="padding: 6px; border-radius: 12px;',
  '<div class="scroll" style="display: flex; gap: 10px; margin: 8px -16px 0; padding: 0 16px; overflow-x: auto">\n    <sc-for list="{{styles}}" as="s" hint-placeholder-count="5">\n      <button onClick="{{s.pick}}" aria-pressed="{{s.on}}" style="width: 112px; flex-shrink: 0; padding: 6px; border-radius: 12px;');
r("<sc-if value=\"{{s.isCards}}\" hint-placeholder-val=\"{{ false }}\">${mini.cards}</sc-if>",
  "<sc-if value=\"{{s.isCards}}\" hint-placeholder-val=\"{{ false }}\">${mini.cards}</sc-if>\n        <sc-if value=\"{{s.isBujo}}\" hint-placeholder-val=\"{{ false }}\">${mini.bujo}</sc-if>\n        <sc-if value=\"{{s.isFramed}}\" hint-placeholder-val=\"{{ false }}\">${mini.framed}</sc-if>");

// style list + flags; new styles first since they match the owner's references
r("const S = [['notebook', 'Kitchen Notebook', 'DiaryNotebook.dc.html'], ['journal', 'Spice Route Journal', 'DiaryJournal.dc.html'], ['cards', 'Recipe Cards', 'DiaryCards.dc.html']];",
  "const S = [['bujo', 'Bullet Journal', 'DiaryBujo.dc.html'], ['framed', 'Framed Keepsake', 'DiaryFramed.dc.html'], ['notebook', 'Kitchen Notebook', 'DiaryNotebook.dc.html'], ['journal', 'Spice Route Journal', 'DiaryJournal.dc.html'], ['cards', 'Recipe Cards', 'DiaryCards.dc.html']];");
r("isCards: s[0] === 'cards',", "isCards: s[0] === 'cards', isBujo: s[0] === 'bujo', isFramed: s[0] === 'framed',");
r("this.state = { which: 0, order: 1, style: 1,", "this.state = { which: 0, order: 1, style: 0,");
r("const pages = st.style === 2 ? 28 : 46;", "const pages = st.style === 4 ? 28 : 46;");
// diary fonts need the new faces too
r("const diaryFonts = '<link href=\"https://fonts.googleapis.com/css2?family=Caveat:wght@500;700&amp;family=Galada&amp;family=Kalam:wght@400;700&amp;family=Special+Elite&amp;display=swap\" rel=\"stylesheet\">';",
  "const diaryFonts = '<link href=\"https://fonts.googleapis.com/css2?family=Caveat:wght@500;700&amp;family=Galada&amp;family=Kalam:wght@400;700&amp;family=Special+Elite&amp;family=Sacramento&amp;family=Dancing+Script:wght@700&amp;display=swap\" rel=\"stylesheet\">';");
fs.writeFileSync(__dirname + '/screens3.js', s);
console.log('diary patched');
