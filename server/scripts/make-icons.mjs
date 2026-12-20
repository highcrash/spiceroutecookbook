// App icons for the PWA from the brand octagon (run once: node server/scripts/make-icons.mjs)
import sharp from 'sharp';
import fs from 'node:fs';
const svg = fs.readFileSync('design/logo/spice-route-icon.svg');
const out = 'web/public/icons';
const icon = async (size, pad, bg) => sharp({ create: { width: size, height: size, channels: 4, background: bg } })
  .composite([{ input: await sharp(svg, { density: 600 }).resize(Math.round(size * (1 - pad * 2))).png().toBuffer(), gravity: 'center' }]).png();
await (await icon(192, 0.04, { r: 255, g: 255, b: 255, alpha: 0 })).toFile(`${out}/icon-192.png`);
await (await icon(512, 0.04, { r: 255, g: 255, b: 255, alpha: 0 })).toFile(`${out}/icon-512.png`);
await (await icon(512, 0.14, { r: 255, g: 255, b: 255, alpha: 1 })).toFile(`${out}/maskable-512.png`);
await (await icon(180, 0.08, { r: 255, g: 255, b: 255, alpha: 1 })).toFile(`${out}/apple-touch-icon.png`);
console.log('icons ok');
