// Captures every screen and main state of the app for a UI review.
// Usage: node e2e/ui-shots.mjs <outDir> [baseUrl]
// Needs a running production build (npx vite preview --port 4173).
// Writes <outDir>/<variant>/<name>.png and <outDir>/manifest.json.
import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { answer, seed } from './shot-helpers.mjs';

const out = process.argv[2] ?? 'shots';
const base = process.argv[3] ?? 'http://localhost:4173';
const VARIANTS = {
  'phone-light': { viewport: { width: 360, height: 780 }, colorScheme: 'light', deviceScaleFactor: 2 },
  'phone-dark': { viewport: { width: 360, height: 780 }, colorScheme: 'dark', deviceScaleFactor: 2 },
  'laptop-light': { viewport: { width: 1280, height: 800 }, colorScheme: 'light', deviceScaleFactor: 1 },
};
const manifest = [];
const b = await chromium.launch();

async function page(variant, seedOpts) {
  const ctx = await b.newContext(VARIANTS[variant]);
  const p = await ctx.newPage();
  await p.addInitScript(() => {
    // Stable shots: no smooth scrolling, no caret blink.
    document.documentElement.style.scrollBehavior = 'auto';
  });
  await p.goto(base + '/');
  await p.getByRole('heading', { level: 1 }).first().waitFor();
  if (seedOpts !== undefined) await seed(p, seedOpts);
  return { ctx, p };
}

async function shot(p, variant, name, caption, { full = true } = {}) {
  mkdirSync(`${out}/${variant}`, { recursive: true });
  await p.waitForTimeout(350);
  await p.screenshot({ path: `${out}/${variant}/${name}.png`, fullPage: full });
  manifest.push({ variant, name, caption });
}

async function go(p, path) {
  await p.goto(base + path);
  await p.locator('#main > *').first().waitFor();
  await p.waitForTimeout(250);
}

/** Walk a lesson and shoot the first appearance of each part kind. */
async function lessonTour(variant, lessonId, prefix, wanted) {
  const { ctx, p } = await page(variant, { masteredUpTo: lessonId, exams: [1, 2, 3].filter((lv) => lv < (Number(lessonId.slice(0, 2)) <= 5 ? 1 : Number(lessonId.slice(0, 2)) <= 17 ? 2 : Number(lessonId.slice(0, 2)) <= 28 ? 3 : 4)) });
  await go(p, `/lesson/${lessonId}`);
  const seen = new Set();
  for (let step = 0; step < 80; step++) {
    const title = ((await p.locator('.part__title').textContent().catch(() => '')) ?? '').trim();
    const kind = /^Objectives/.test(title) ? 'objectives' : /^Pretest/.test(title) ? 'pretest' : /^(Scenario|Brief)/.test(title) ? 'scenario' : /^(Worked example|Debrief)/.test(title) ? 'worked' : /^Failure modes/.test(title) ? 'failures' : /^(Agent review|Review)$/.test(title) ? 'drill' : /^Recall/.test(title) ? 'recall' : /^Result/.test(title) ? 'result' : 'segment';
    // Expand step-through diagrams and ask blocks so that the shot shows them.
    if (!seen.has(kind) && wanted.includes(kind)) {
      if (kind === 'segment' && !(await p.locator('.diagram, svg.diagram, figure').count())) {
        /* wait for a segment with a diagram */
      } else {
        seen.add(kind);
        await shot(p, variant, `${prefix}-${kind}`, `Lesson ${lessonId} · ${title}`);
        if (['pretest', 'drill', 'recall'].includes(kind)) {
          await answer(p);
          await shot(p, variant, `${prefix}-${kind}-feedback`, `Lesson ${lessonId} · ${title} · after the answer`);
        }
      }
    }
    if (kind === 'result') break;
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
  await ctx.close();
}

for (const variant of Object.keys(VARIANTS)) {
  const all = variant === 'phone-light';
  // Fresh profile.
  {
    const { ctx, p } = await page(variant);
    await shot(p, variant, 'home-fresh', 'Today · first visit (placement prompt)');
    if (all) {
      await go(p, '/settings');
      await p.getByRole('button', { name: 'Show the app tour' }).click();
      await shot(p, variant, 'tour-1', 'App tour · step 1 (centered card)', { full: false });
      await p.getByRole('dialog').getByRole('button', { name: 'Start the tour' }).click();
      await p.getByRole('dialog').getByRole('button', { name: 'Next' }).click();
      await p.waitForTimeout(600);
      await shot(p, variant, 'tour-3', 'App tour · step 3 (spotlight on the review panel)', { full: false });
      await p.keyboard.press('Escape');
    }
    await go(p, '/course');
    await shot(p, variant, 'course-fresh', 'Course map · fresh profile');
    await go(p, '/glossary');
    await shot(p, variant, 'glossary', 'Glossary', { full: false });
    await go(p, '/settings');
    await shot(p, variant, 'settings', 'Settings and data');
    if (all) {
      await go(p, '/placement');
      await shot(p, variant, 'placement-intro', 'Placement test · intro');
      await p.getByRole('button', { name: 'Start the placement test' }).click();
      await p.waitForTimeout(300);
      await shot(p, variant, 'placement-question', 'Placement test · question');
      await go(p, '/nowhere');
      await shot(p, variant, 'not-found', 'Page not found');
    }
    await ctx.close();
  }
  // Profile with progress: Level 1 done, cards due, some flagged.
  {
    const { ctx, p } = await page(variant, { masteredUpTo: '06.1', exams: [], cards: true });
    await go(p, '/');
    await shot(p, variant, 'home-progress', 'Today · with due reviews and high-confidence errors');
    await go(p, '/course');
    await shot(p, variant, 'course-progress', 'Course map · Level 1 complete');
    await go(p, '/review');
    await shot(p, variant, 'review-question', 'Review session · question');
    if (all) {
      await answer(p);
      await shot(p, variant, 'review-feedback', 'Review session · feedback');
      await go(p, '/exam/1');
      await shot(p, variant, 'exam-intro', 'Level 1 exam · intro');
      await p.getByRole('button', { name: 'Start the exam' }).click().catch(() => {});
      await p.waitForTimeout(300);
      await shot(p, variant, 'exam-question', 'Level 1 exam · question');
    }
    await ctx.close();
  }
  // Lessons.
  const parts = all ? ['objectives', 'pretest', 'scenario', 'segment', 'worked', 'failures', 'drill', 'recall', 'result'] : ['segment', 'drill'];
  await lessonTour(variant, '05.6', 'lesson', parts);
  if (all) await lessonTour(variant, '37.5', 'capstone', ['scenario', 'drill']);
}

writeFileSync(`${out}/manifest.json`, JSON.stringify(manifest, null, 2));
console.log(`${manifest.length} screenshots in ${out}`);
await b.close();
