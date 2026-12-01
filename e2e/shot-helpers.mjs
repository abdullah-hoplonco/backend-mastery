// Shared helpers for the screenshot scripts (ui-shots.mjs, theme-shots.mjs).

/** Review cards that the seeded profile has due. */
export const REVIEW_IDS = ['00.1.r1', '00.1.r2', '00.3.r1', '00.3.r2', '00.3.r3', '01.1.r1', '01.1.r2', '01.1.r3', '01.6.r1', '01.6.r2', '02.1.r1', '02.1.r2', '02.6.r1', '02.6.r2'];

/**
 * Seed IndexedDB with progress. The app must have opened the database first.
 * masteredUpTo: lessons before this id are mastered. exams: passed level exams.
 * cards: put the review cards in (all due, every fifth one flagged).
 * settings: extra settings rows, for example { skin: 'transit', theme: 'dark', font: 'mono' }.
 */
export async function seed(p, { masteredUpTo = null, exams = [], cards = false, reviewIds = REVIEW_IDS, settings = {} } = {}) {
  await p.evaluate(
    async ({ masteredUpTo, exams, cards, reviewIds, settings }) => {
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
      for (const [key, value] of Object.entries(settings)) tx.objectStore('settings').put({ key, value });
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
    { masteredUpTo, exams, cards, reviewIds, settings },
  );
}

/** Answer the last question on the page (any type) and press Check. Returns the question locator. */
export async function answer(p) {
  const q = p.locator('section.question').last();
  for (let guard = 0; guard < 12; guard++) {
    if (await q.locator('.option input').count()) {
      const on = await q.locator('.option.is-on').count();
      const first = q.locator('.option').first();
      if (!on && !(await first.locator('input').isDisabled())) await first.click();
    }
    if (await q.locator('.numeric input').count()) {
      const inp = q.locator('.numeric input');
      if ((await inp.isEnabled()) && !(await inp.inputValue())) await inp.fill('100');
    }
    for (const s of await q.locator('.match select').all()) if (await s.isEnabled()) await s.selectOption({ index: 1 });
    if (await q.locator('.artifact__pick').count()) await q.locator('.artifact__pick').nth(1).click();
    if (await q.locator('textarea').count()) {
      const ta = q.locator('textarea').first();
      if (await ta.isEnabled()) await ta.fill('This is my answer with enough words for the check.');
    }
    const conf = q.locator('.confidence .segmented__item').nth(2);
    if ((await conf.count()) && !(await conf.locator('input').isDisabled()) && !(await q.locator('.confidence .segmented__item.is-on').count())) await conf.click();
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
