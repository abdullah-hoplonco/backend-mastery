import type { Attempt, ExamResult, LessonProgress } from '../engine/progress';
import { newCard, review, seedFromPlacement, type Confidence, type StoredCard } from '../engine/scheduler';
import { lessonMastered } from '../engine/gating';
import type { LearnerDB } from './db';

/** Data access. Every write that changes more than one table runs in one transaction. */

export interface AnswerInput {
  questionId: string;
  lessonId: string;
  moduleId: string;
  context: Attempt['context'];
  correct: boolean;
  score: number;
  confidence: Confidence;
  ms: number;
}

const DAY = 86_400_000;

export async function recordAnswer(db: LearnerDB, a: AnswerInput, now = Date.now()) {
  return db.transaction('rw', db.cards, db.attempts, async () => {
    await db.attempts.add({ ...a, at: now });
    const ids = { questionId: a.questionId, lessonId: a.lessonId, moduleId: a.moduleId };
    const existing = await db.cards.get(a.questionId);

    if (a.context === 'pretest') {
      // Pretest answers come before teaching. They do not schedule the card.
      if (!existing) await db.cards.put(newCard(ids, now, DAY));
      return { highConfidenceError: false };
    }
    if (a.context === 'placement') {
      const base = existing ?? newCard(ids, now);
      await db.cards.put(seedFromPlacement(base, a.correct, now));
      return { highConfidenceError: false };
    }
    const base = existing ?? newCard(ids, now);
    const out = review(base, a.correct, a.confidence, now);
    await db.cards.put(out.card);
    return { highConfidenceError: out.highConfidenceError };
  });
}

/** Make sure every question of a lesson has a card (every question enters the review queue). */
export async function ensureCards(db: LearnerDB, items: { questionId: string; lessonId: string; moduleId: string }[], now = Date.now()) {
  await db.transaction('rw', db.cards, async () => {
    for (const it of items) {
      const c = await db.cards.get(it.questionId);
      if (!c) await db.cards.put(newCard(it, now, DAY));
    }
  });
}

export async function getCard(db: LearnerDB, questionId: string): Promise<StoredCard | undefined> {
  return db.cards.get(questionId);
}

export async function savePretestScore(db: LearnerDB, lessonId: string, moduleId: string, score: number, now = Date.now()) {
  await db.transaction('rw', db.lessons, async () => {
    const p = await db.lessons.get(lessonId);
    if (p) {
      if (p.pretestScore === null) await db.lessons.put({ ...p, pretestScore: score, updatedAt: now });
      return;
    }
    await db.lessons.put({
      lessonId,
      moduleId,
      status: 'started',
      lastScore: 0,
      bestScore: 0,
      attempts: 0,
      pretestScore: score,
      masteredAt: null,
      updatedAt: now,
    });
  });
}

export async function completeLesson(db: LearnerDB, lessonId: string, moduleId: string, retrievalScore: number, now = Date.now()): Promise<LessonProgress> {
  return db.transaction('rw', db.lessons, async () => {
    const p = await db.lessons.get(lessonId);
    const mastered = lessonMastered(retrievalScore);
    const wasDone = p?.status === 'mastered' || p?.status === 'tested-out';
    const next: LessonProgress = {
      lessonId,
      moduleId,
      status: mastered || wasDone ? (p?.status === 'tested-out' && !mastered ? 'tested-out' : 'mastered') : 'started',
      lastScore: retrievalScore,
      bestScore: Math.max(p?.bestScore ?? 0, retrievalScore),
      attempts: (p?.attempts ?? 0) + 1,
      pretestScore: p?.pretestScore ?? null,
      masteredAt: p?.masteredAt ?? (mastered ? now : null),
      updatedAt: now,
    };
    await db.lessons.put(next);
    return next;
  });
}

export async function markTestedOut(db: LearnerDB, lessons: { lessonId: string; moduleId: string }[], now = Date.now()) {
  await db.transaction('rw', db.lessons, async () => {
    for (const l of lessons) {
      const p = await db.lessons.get(l.lessonId);
      if (p && p.status === 'mastered') continue;
      await db.lessons.put({
        lessonId: l.lessonId,
        moduleId: l.moduleId,
        status: 'tested-out',
        lastScore: p?.lastScore ?? 0,
        bestScore: p?.bestScore ?? 0,
        attempts: p?.attempts ?? 0,
        pretestScore: p?.pretestScore ?? null,
        masteredAt: p?.masteredAt ?? now,
        updatedAt: now,
      });
    }
  });
}

export async function saveExam(db: LearnerDB, e: ExamResult) {
  return db.exams.add(e);
}

export async function getSetting<T>(db: LearnerDB, key: string, fallback: T): Promise<T> {
  const s = await db.settings.get(key);
  return s === undefined ? fallback : (s.value as T);
}

export async function setSetting(db: LearnerDB, key: string, value: unknown) {
  await db.settings.put({ key, value });
}
