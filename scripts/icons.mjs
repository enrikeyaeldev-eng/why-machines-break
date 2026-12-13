// Generates favicon.svg and PNG app icons from the same gear-with-a-crack logo.
// Usage: node scripts/icons.mjs  (needs Playwright's Chromium, preinstalled here)
import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright');

function gearPath(cx, cy, teeth, rOut, rIn, hole) {
  const step = (Math.PI * 2) / teeth;
  const pts = [];
  for (let i = 0; i < teeth; i++) {
    const a = i * step - Math.PI / 2;
    for (const [r, k] of [[rIn, -0.3], [rOut, -0.15], [rOut, 0.15], [rIn, 0.3]]) {
      pts.push(`${(cx + Math.cos(a + k * step) * r).toFixed(2)} ${(cy + Math.sin(a + k * step) * r).toFixed(2)}`);
    }
  }
  return `M${pts.join('L')}Z` + `M${cx + hole} ${cy}A${hole} ${hole} 0 1 0 ${cx - hole} ${cy}A${hole} ${hole} 0 1 0 ${cx + hole} ${cy}Z`;
}
const CRACK = 'M27.5 3.5L22.5 15.5L28.5 22L21 32.5L25 44.5';
const gear = (scale, off) =>
  `<g transform="translate(${off} ${off}) scale(${scale})"><path fill="#ff7a1a" fill-rule="evenodd" d="${gearPath(24, 24, 10, 21, 16, 6)}"/><path d="${CRACK}" fill="none" stroke="#0e1115" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round"/></g>`;

// favicon: transparent background, full bleed
const favicon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48">${gear(1, 0)}</svg>`;
writeFileSync('public/favicon.svg', favicon);

// app icons: dark rounded tile; maskable keeps the gear inside the 80% safe zone
const tile = (size, pad, round) => {
  const s = (size - pad * 2) / 48;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><rect width="${size}" height="${size}" rx="${round}" fill="#0e1115"/><circle cx="${size / 2}" cy="${size / 2}" r="${size * 0.47}" fill="#161b22"/>${gear(s, pad)}</svg>`;
};
const jobs = [
  ['public/icons/icon-192.png', 192, tile(192, 26, 0)],
  ['public/icons/icon-512.png', 512, tile(512, 70, 0)],
  ['public/icons/maskable-512.png', 512, tile(512, 118, 0)],
  ['public/apple-touch-icon.png', 180, tile(180, 26, 0)],
];
const browser = await chromium.launch();
const page = await browser.newPage();
for (const [file, size, svg] of jobs) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<html><body style="margin:0;background:#0e1115">${svg}</body></html>`);
  await page.screenshot({ path: file, omitBackground: false, clip: { x: 0, y: 0, width: size, height: size } });
  console.log('wrote', file);
}
await browser.close();
