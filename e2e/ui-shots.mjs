// Captures every screen and main state of the app for a UI review.
// Usage: node e2e/ui-shots.mjs <outDir> [baseUrl]
// Needs a running production build (npx vite preview --port 4173).
// Writes <outDir>/<variant>/<name>.png and <outDir>/manifest.json.
import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';

const out = process.argv[2] ?? 'shots';
const base = process.argv[3] ?? 'http://localhost:4173';
const VARIANTS = {
  'phone-light': { viewport: { width: 360, height: 780 }, colorScheme: 'light', deviceScaleFactor: 2 },
  'phone-dark': { viewport: { width: 360, height: 780 }, colorScheme: 'dark', deviceScaleFactor: 2 },
  'laptop-light': { viewport: { width: 1280, height: 800 }, colorScheme: 'light', deviceScaleFactor: 1 },
};
const manifest = [];
const b = await chromium.launch();

const REVIEW_IDS = ['00.1.r1', '00.1.r2', '00.3.r1', '00.3.r2', '00.3.r3', '01.1.r1', '01.1.r2', '01.1.r3', '01.6.r1', '01.6.r2', '02.1.r1', '02.1.r2', '02.6.r1', '02.6.r2'];

async function seed(p, { masteredUpTo = null, exams = [], cards = false } = {}) {
  await p.evaluate(
    async ({ masteredUpTo, exams, cards, reviewIds }) => {
      let db;
      for (let i = 0; i < 50; i++) {
        const req = indexedDB.open('backend-mastery');
        db = await new Promise((res) => (req.onsuccess = () => res(req.result)));
        if (db.objectStoreNames.contains('lessons')) break;
        db.close();
        await new Promise((r) => setTimeout(r, 100));
      }
      const tx = db.transaction(['lessons', 'exams', 'cards', 'settings'], 'readwrite');
      const now = Date.now();
      tx.objectStore('settings').put({ key: 'placementSeen', value: true });
      tx.objectStore('settings').put({ key: 'tourDone', value: true });
      if (masteredUpTo) {
        const tm = Number(masteredUpTo.slice(0, 2));
        outer: for (let m = 0; m <= tm; m++)
          for (let k = 1; k <= 9; k++) {
            const id = `${String(m).padStart(2, '0')}.${k}`;
            if (id === masteredUpTo) break outer;
            tx.objectStore('lessons').put({ lessonId: id, moduleId: 'M' + id.slice(0, 2), status: 'mastered', lastScore: 0.9, bestScore: 0.9, attempts: 1, pretestScore: 0.5, masteredAt: now, updatedAt: now });
          }
      }
      for (const lv of exams) tx.objectStore('exams').put({ kind: 'level', level: lv, at: now - 1000, score: 0.9, perModule: {}, passed: true });
      if (cards)
        reviewIds.forEach((qid, i) => {
          const lessonId = qid.split('.').slice(0, 2).join('.');
          tx.objectStore('cards').put({ questionId: qid, lessonId, moduleId: 'M' + lessonId.slice(0, 2), due: now - 3600_000, stability: 2, difficulty: 5, scheduled_days: 1, learning_steps: 0, reps: 2, lapses: i % 4 === 0 ? 1 : 0, state: 2, last_review: now - 86400_000, flagged: i % 5 === 0 ? 1 : 0, flaggedAt: i % 5 === 0 ? now - 86400_000 : null });
        });
      await new Promise((res) => (tx.oncomplete = res));
    },
    { masteredUpTo, exams, cards, reviewIds: REVIEW_IDS },
  );
}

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

async function answer(p) {
  const q = p.locator('section.question').last();
  for (let guard = 0; guard < 12; guard++) {
    if (await q.locator('.option input').count()) {
      const first = q.locator('.option').first();
      if (!(await first.locator('input').isDisabled())) await first.click();
    }
    if (await q.locator('.numeric input').count()) await q.locator('.numeric input').fill('100');
    for (const s of await q.locator('.match select').all()) await s.selectOption({ index: 1 });
    if (await q.locator('.artifact__pick').count()) await q.locator('.artifact__pick').nth(1).click();
    if (await q.locator('textarea').count()) {
      const ta = q.locator('textarea').first();
      if (await ta.isEnabled()) await ta.fill('This is my answer with enough words for the check.');
    }
    const conf = q.locator('.segmented__item').nth(2);
    if ((await conf.count()) && !(await conf.locator('input').isDisabled())) await conf.click();
    for (const name of ['Compare with the model answer', 'Apply this action', 'Next step', 'Finish the drill', 'Check']) {
      const btn = q.getByRole('button', { name, exact: true });
      if ((await btn.count()) && (await btn.isEnabled())) {
        await btn.click();
        await p.waitForTimeout(80);
      }
    }
    if (await q.locator('.feedback .btn-primary').count()) return q;
  }
  return q;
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
