// Walks through every part of a lesson and answers each question type generically.
// Usage: node e2e/walk.mjs <lessonId>[,<lessonId>...] [baseUrl]
// Output: one JSON line per lesson.
// Reports console errors and page errors. Used to check that all content renders.
import { chromium } from '@playwright/test';

const lessonIds = (process.argv[2] ?? '00.1').split(',');
const base = process.argv[3] ?? 'http://localhost:4173';
const b = await chromium.launch();
let p;
let errors = [];

// Open a fresh profile and seed progress: every earlier lesson mastered, every earlier level exam passed.
async function openLesson(lessonId) {
  const ctx = await b.newContext({ viewport: { width: 360, height: 800 } });
  p = await ctx.newPage();
  errors = [];
  p.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  p.on('console', (m) => m.type() === 'error' && errors.push(`console: ${m.text()}`));
  await p.goto(base + '/');
  // Wait until the app has created its database. Opening it first would create an empty database.
  await p.getByRole('heading', { level: 1, name: 'Today' }).waitFor();
  await p.evaluate(async (target) => {
    let db;
    for (let i = 0; i < 50; i++) {
      const req = indexedDB.open('backend-mastery');
      db = await new Promise((res) => (req.onsuccess = () => res(req.result)));
      if (db.objectStoreNames.contains('lessons')) break;
      db.close();
      await new Promise((r) => setTimeout(r, 100));
    }
    const levelOf = (m) => (m <= 5 ? 1 : m <= 17 ? 2 : m <= 28 ? 3 : 4);
    const tm = Number(target.slice(0, 2));
    const ids = [];
    for (let m = 0; m <= tm; m++) for (let k = 1; k <= 9; k++) ids.push(`${String(m).padStart(2, '0')}.${k}`);
    const tx = db.transaction(['lessons', 'exams'], 'readwrite');
    for (const id of ids) {
      if (id === target) break;
      tx.objectStore('lessons').put({ lessonId: id, moduleId: 'M' + id.slice(0, 2), status: 'mastered', lastScore: 1, bestScore: 1, attempts: 1, pretestScore: null, masteredAt: Date.now(), updatedAt: Date.now() });
    }
    for (let lv = 1; lv < levelOf(tm); lv++) tx.objectStore('exams').put({ kind: 'level', level: lv, at: Date.now() - 1000, score: 1, perModule: {}, passed: true });
    await new Promise((res) => (tx.oncomplete = res));
  }, lessonId);
  await p.goto(`${base}/lesson/${lessonId}`);
  await p.waitForTimeout(300);
  return ctx;
}

async function answerQuestion() {
  const q = p.locator('section.question').last();
  if (!(await q.count())) return false;
  // Drill: multiple steps.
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
    if (await conf.count()) if (!(await conf.locator('input').isDisabled())) await conf.click();
    for (const name of ['Compare with the model answer', 'Apply this action', 'Next step', 'Finish the drill', 'Check']) {
      const btn = q.getByRole('button', { name, exact: true });
      if ((await btn.count()) && (await btn.isEnabled())) {
        await btn.click();
        await p.waitForTimeout(80);
      }
    }
    const cont = q.locator('.feedback .btn-primary');
    if (await cont.count()) {
      await cont.click();
      await p.waitForTimeout(120);
      return true;
    }
  }
  errors.push('could not finish a question');
  return false;
}

for (const lessonId of lessonIds) {
const ctx = await openLesson(lessonId);
  let stalls = 0;
  for (let step = 0; step < 120; step++) {
    const title = await p.locator('.part__title').textContent().catch(() => null);
    if (title === 'Result and checklist') break;
    // Expand diagrams' step-through and ask blocks.
    for (const s of await p.getByRole('button', { name: 'Start', exact: true }).all()) await s.click().catch(() => {});
    for (const s of await p.getByRole('button', { name: 'Show the answer', exact: true }).all()) await s.click().catch(() => {});
    for (const s of await p.getByRole('button', { name: 'Show the step', exact: true }).all()) await s.click().catch(() => {});
    if (await p.locator('section.question').count()) {
      await answerQuestion();
      continue;
    }
    const cont = p.getByRole('button', { name: 'Continue', exact: true });
    if ((await cont.count()) && (await cont.isEnabled())) {
      await cont.click();
      await p.waitForTimeout(100);
      stalls = 0;
    } else if (++stalls > 10) break;
    else await p.waitForTimeout(300);
  }
  const final = await p.locator('.part__title').textContent().catch(() => '?');
  await p.screenshot({ path: `/tmp/claude-1000/shots/walk-${lessonId}.png`, fullPage: true });
  console.log(JSON.stringify({ lessonId, final, errors }));

await ctx.close();
}
await b.close();
