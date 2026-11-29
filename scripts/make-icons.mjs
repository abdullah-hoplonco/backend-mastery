// Generates PWA and Android launcher icons from one SVG source.
// Run: npm run icons
// Motif: three stacked server units with status marks. No text, no decoration.
import sharp from 'sharp';
import { mkdirSync, writeFileSync } from 'node:fs';

const BG = '#16181b';
const FG = '#f6f5f2';
const ACCENT = '#7cb1e2';

/** pad = fraction of the canvas kept empty around the motif (maskable icons need >= 0.1 each side). */
function svg(size, pad, rounded) {
  const s = size;
  const inner = s * (1 - 2 * pad);
  const x = s * pad;
  const unitH = inner * 0.22;
  const gap = inner * 0.09;
  const total = unitH * 3 + gap * 2;
  const y0 = (s - total) / 2;
  const stroke = Math.max(2, s * 0.028);
  const units = [0, 1, 2]
    .map((i) => {
      const y = y0 + i * (unitH + gap);
      const led = i === 1 ? ACCENT : FG;
      return `<rect x="${x}" y="${y}" width="${inner}" height="${unitH}" fill="none" stroke="${FG}" stroke-width="${stroke}"/>
<rect x="${x + inner * 0.1}" y="${y + unitH / 2 - stroke / 2}" width="${inner * 0.42}" height="${stroke}" fill="${FG}"/>
<rect x="${x + inner * 0.78}" y="${y + unitH / 2 - unitH * 0.14}" width="${unitH * 0.28}" height="${unitH * 0.28}" fill="${led}"/>`;
    })
    .join('\n');
  const r = rounded ? s * 0.18 : 0;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}" viewBox="0 0 ${s} ${s}"><rect width="${s}" height="${s}" rx="${r}" fill="${BG}"/>${units}</svg>`;
}

mkdirSync(new URL('../public/icons/', import.meta.url), { recursive: true });
const out = (p) => new URL(`../public/${p}`, import.meta.url).pathname;

const jobs = [
  ['icons/icon-192.png', 192, 0.2, false],
  ['icons/icon-512.png', 512, 0.2, false],
  ['icons/maskable-512.png', 512, 0.26, false],
  ['apple-touch-icon.png', 180, 0.2, false],
];
for (const [path, size, pad, rounded] of jobs) {
  await sharp(Buffer.from(svg(size, pad, rounded))).png().toFile(out(path));
}
writeFileSync(out('favicon.svg'), svg(64, 0.14, true));
console.log('icons written');
