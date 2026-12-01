// Captures the main screens in one theme (skin + mode + font) for a design review.
// Usage: node e2e/theme-shots.mjs <outDir> <skin> <light|dark> [font] [baseUrl=http://localhost:5173]
//   skin: original | super | transit | blueprint | standard
//   font: default | hand | mono (default: default)
// Optional env: SHOT_W (viewport width, default 390), SHOT_H (default 844).
// Writes <outDir>/{today,review,feedback,lesson,course,settings}.png at 2x, viewport only.
// Works against the dev server (npm run dev) or a preview build.
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { REVIEW_IDS, answer, seed } from './shot-helpers.mjs';

const [out, skin, mode, font = 'default', base = 'http://localhost:5173'] = process.argv.slice(2);
const SKINS = ['original', 'super', 'transit', 'blueprint', 'standard'];
if (!out || !SKINS.includes(skin) || !['light', 'dark'].includes(mode) || !['default', 'hand', 'mono'].includes(font)) {
  console.error('Usage: node e2e/theme-shots.mjs <outDir> <skin> <light|dark> [default|hand|mono] [baseUrl]');
  process.exit(2);
}
const width = Number(process.env.SHOT_W ?? 390);
const height = Number(process.env.SHOT_H ?? 844);
mkdirSync(out, { recursive: true });

const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width, height }, deviceScaleFactor: 2, colorScheme: mode, reducedMotion: 'reduce' });
const p = await ctx.newPage();

async function go(path) {
  await p.goto(base + path);
  await p.locator('#main > *').first().waitFor();
  await p.waitForTimeout(300);
}
async function shot(name) {
  await p.waitForTimeout(300);
  await p.screenshot({ path: `${out}/${name}.png`, fullPage: false });
  console.log(`${out}/${name}.png`);
}

await p.goto(base + '/');
await p.getByRole('heading', { level: 1 }).first().waitFor();
await seed(p, { masteredUpTo: '06.1', cards: true, reviewIds: REVIEW_IDS, settings: { skin, theme: mode, font } });

await go('/');
await shot('today');

// Review: one option selected and a confidence picked, before Check.
await go('/review');
{
  const q = p.locator('section.question').first();
  const opts = q.locator('.option');
  if (await opts.count()) await opts.nth(Math.min(1, (await opts.count()) - 1)).click();
  else if (await q.locator('.numeric input').count()) await q.locator('.numeric input').fill('100');
  const conf = q.locator('.confidence .segmented__item').nth(2);
  if (await conf.count()) await conf.click();
  // Show the answer, the confidence picker and the Check button.
  await p.evaluate(() => document.querySelector('section.question .checkrow')?.scrollIntoView({ block: 'end' }));
  await p.evaluate(() => window.scrollBy(0, (Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--tabbar-h')) || 0) + 16));
  await shot('review');
  await answer(p);
  await q.locator('.feedback').first().scrollIntoViewIfNeeded();
  await p.evaluate(() => {
    const f = document.querySelector('.feedback');
    if (f) window.scrollTo(0, f.getBoundingClientRect().top + window.scrollY - 72);
  });
  await shot('feedback');
}

// Lesson 05.6 at the segment "Where each hop records its time".
await go('/lesson/05.6');
{
  const target = 'Where each hop records its time';
  for (let step = 0; step < 40; step++) {
    const title = ((await p.locator('.part__title').textContent().catch(() => '')) ?? '').trim();
    if (title === target) break;
    if (await p.locator('section.question').count()) {
      const q = await answer(p);
      const cont = q.locator('.feedback .btn-primary');
      if (await cont.count()) await cont.click();
      await p.waitForTimeout(120);
      continue;
    }
    const cont = p.getByRole('button', { name: 'Continue', exact: true });
    if ((await cont.count()) && (await cont.isEnabled())) await cont.click();
    await p.waitForTimeout(150);
  }
  const fig = p.locator('#lesson-part .diagram').first();
  if (await fig.count()) {
    await p.evaluate(() => {
      const f = document.querySelector('#lesson-part .diagram');
      if (f) window.scrollTo(0, f.getBoundingClientRect().top + window.scrollY - 96);
    });
  }
  await shot('lesson');
}

await go('/course');
await shot('course');

await go('/settings');
{
  const app = p.locator('#appearance-h');
  if (await app.count()) await p.evaluate(() => {
    const h = document.getElementById('appearance-h');
    if (h) window.scrollTo(0, h.getBoundingClientRect().top + window.scrollY - 16);
  });
}
await shot('settings');

await b.close();
