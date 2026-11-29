import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { LearnerDB } from './db';
import { completeLesson, ensureCards, markTestedOut, recordAnswer, savePretestScore } from './repo';
import { BackupError, exportData, importData, parseBackup, resetAll } from './backup';

const NOW = new Date('2026-06-01T09:00:00Z').getTime();
let db: LearnerDB;
let n = 0;

beforeEach(async () => {
  db = new LearnerDB(`test-${n++}`);
  await db.open();
});

const ans = (over: Partial<Parameters<typeof recordAnswer>[1]> = {}) => ({
  questionId: '01.1.r1',
  lessonId: '01.1',
  moduleId: 'M01',
  context: 'lesson' as const,
  correct: true,
  score: 1,
  confidence: 3 as const,
  ms: 1000,
  ...over,
});

describe('repo', () => {
  it('records an answer, creates and schedules the card', async () => {
    await recordAnswer(db, ans(), NOW);
    const c = await db.cards.get('01.1.r1');
    expect(c).toBeDefined();
    expect(c!.reps).toBe(1);
    expect(await db.attempts.count()).toBe(1);
  });

  it('a pretest answer does not schedule the card', async () => {
    await recordAnswer(db, ans({ context: 'pretest', correct: false }), NOW);
    const c = await db.cards.get('01.1.r1');
    expect(c!.reps).toBe(0);
    expect(c!.due).toBeGreaterThan(NOW);
  });

  it('reports a high-confidence error', async () => {
    const out = await recordAnswer(db, ans({ correct: false, confidence: 4 }), NOW);
    expect(out.highConfidenceError).toBe(true);
    expect((await db.cards.get('01.1.r1'))!.flagged).toBe(1);
  });

  it('ensureCards adds missing cards only', async () => {
    await recordAnswer(db, ans(), NOW);
    await ensureCards(db, [{ questionId: '01.1.r1', lessonId: '01.1', moduleId: 'M01' }, { questionId: '01.1.r2', lessonId: '01.1', moduleId: 'M01' }], NOW);
    expect(await db.cards.count()).toBe(2);
    expect((await db.cards.get('01.1.r1'))!.reps).toBe(1);
  });

  it('lesson mastery at 80% and keeps mastery after a weaker retry', async () => {
    await savePretestScore(db, '01.1', 'M01', 0.33, NOW);
    expect((await completeLesson(db, '01.1', 'M01', 0.6, NOW)).status).toBe('started');
    expect((await completeLesson(db, '01.1', 'M01', 0.8, NOW)).status).toBe('mastered');
    const p = await completeLesson(db, '01.1', 'M01', 0.5, NOW);
    expect(p.status).toBe('mastered');
    expect(p.bestScore).toBe(0.8);
    expect(p.pretestScore).toBe(0.33);
    expect(p.attempts).toBe(3);
  });

  it('marks lessons as tested out without overwriting mastery', async () => {
    await completeLesson(db, '01.1', 'M01', 1, NOW);
    await markTestedOut(db, [{ lessonId: '01.1', moduleId: 'M01' }, { lessonId: '01.2', moduleId: 'M01' }], NOW);
    expect((await db.lessons.get('01.1'))!.status).toBe('mastered');
    expect((await db.lessons.get('01.2'))!.status).toBe('tested-out');
  });
});

describe('backup', () => {
  it('round-trips all data', async () => {
    await recordAnswer(db, ans(), NOW);
    await completeLesson(db, '01.1', 'M01', 0.9, NOW);
    await db.settings.put({ key: 'theme', value: 'dark' });
    const text = JSON.stringify(await exportData(db));
    await resetAll(db);
    expect(await db.cards.count()).toBe(0);
    await importData(db, parseBackup(text));
    expect(await db.cards.count()).toBe(1);
    expect(await db.attempts.count()).toBe(1);
    expect((await db.lessons.get('01.1'))!.status).toBe('mastered');
    expect((await db.settings.get('theme'))!.value).toBe('dark');
  });

  it('rejects bad files before any write', async () => {
    await recordAnswer(db, ans(), NOW);
    expect(() => parseBackup('not json')).toThrow(BackupError);
    expect(() => parseBackup('{"format":"other"}')).toThrow(BackupError);
    expect(() => parseBackup(JSON.stringify({ format: 'backend-mastery-backup', version: 99, data: {} }))).toThrow(BackupError);
    expect(() =>
      parseBackup(JSON.stringify({ format: 'backend-mastery-backup', version: 1, data: { cards: [{ x: 1 }], attempts: [], lessons: [], exams: [], settings: [] } })),
    ).toThrow(BackupError);
    expect(await db.cards.count()).toBe(1);
  });
});
