import { createEmptyCard, fsrs, Rating, State, type Card, type Grade as FsrsGrade } from 'ts-fsrs';

/**
 * Spaced repetition with FSRS (ts-fsrs).
 *
 * Mapping from (correct, confidence) to an FSRS rating:
 *   wrong                       -> Again
 *   correct, confidence 1 (guess)   -> Hard   (a lucky guess is not knowledge)
 *   correct, confidence 2 (unsure)  -> Hard
 *   correct, confidence 3 (fairly sure) -> Good
 *   correct, confidence 4 (certain) -> Easy
 *
 * High-confidence error: wrong with confidence >= 3. The card is flagged.
 * A flagged card comes back in the same session and in every daily review
 * until the learner answers it correctly once in a later session.
 */

export type Confidence = 1 | 2 | 3 | 4;

export const CONFIDENCE_LABELS: Record<Confidence, string> = {
  1: 'Guess',
  2: 'Unsure',
  3: 'Fairly sure',
  4: 'Certain',
};

export const REQUEST_RETENTION = 0.9;

const scheduler = fsrs({ request_retention: REQUEST_RETENTION, enable_fuzz: false, maximum_interval: 365 });

/** Stored card: FSRS fields with dates as epoch milliseconds (IndexedDB friendly). */
export interface StoredCard {
  questionId: string;
  lessonId: string;
  moduleId: string;
  due: number;
  stability: number;
  difficulty: number;
  scheduled_days: number;
  learning_steps: number;
  reps: number;
  lapses: number;
  state: number;
  last_review: number | null;
  /** 1 = high-confidence error not yet corrected. Number so that IndexedDB can index it. */
  flagged: 0 | 1;
  /** Epoch ms when the flag was set. A correct answer after this day clears it. */
  flaggedAt: number | null;
}

export function toRating(correct: boolean, confidence: Confidence): FsrsGrade {
  if (!correct) return Rating.Again;
  if (confidence <= 2) return Rating.Hard;
  if (confidence === 3) return Rating.Good;
  return Rating.Easy;
}

export function isHighConfidenceError(correct: boolean, confidence: Confidence): boolean {
  return !correct && confidence >= 3;
}

function toCard(s: StoredCard): Card {
  return {
    due: new Date(s.due),
    stability: s.stability,
    difficulty: s.difficulty,
    scheduled_days: s.scheduled_days,
    learning_steps: s.learning_steps,
    reps: s.reps,
    lapses: s.lapses,
    state: s.state as State,
    last_review: s.last_review === null ? undefined : new Date(s.last_review),
  };
}

function fromCard(c: Card, base: Pick<StoredCard, 'questionId' | 'lessonId' | 'moduleId' | 'flagged' | 'flaggedAt'>): StoredCard {
  return {
    ...base,
    due: c.due.getTime(),
    stability: c.stability,
    difficulty: c.difficulty,
    scheduled_days: c.scheduled_days,
    learning_steps: c.learning_steps,
    reps: c.reps,
    lapses: c.lapses,
    state: c.state,
    last_review: c.last_review ? c.last_review.getTime() : null,
  };
}

export function newCard(ids: { questionId: string; lessonId: string; moduleId: string }, now: number, dueInMs = 0): StoredCard {
  const c = createEmptyCard(new Date(now));
  c.due = new Date(now + dueInMs);
  return fromCard(c, { ...ids, flagged: 0, flaggedAt: null });
}

const DAY = 24 * 60 * 60 * 1000;

function startOfDay(t: number): number {
  const d = new Date(t);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

export interface ReviewOutcome {
  card: StoredCard;
  rating: FsrsGrade;
  highConfidenceError: boolean;
}

/** Apply one answer to a card. */
export function review(card: StoredCard, correct: boolean, confidence: Confidence, now: number): ReviewOutcome {
  const rating = toRating(correct, confidence);
  const hce = isHighConfidenceError(correct, confidence);
  const next = scheduler.next(toCard(card), new Date(now), rating).card;

  let flagged: 0 | 1 = card.flagged;
  let flaggedAt = card.flaggedAt;
  if (hce) {
    flagged = 1;
    flaggedAt = now;
  } else if (correct && card.flagged === 1 && card.flaggedAt !== null && startOfDay(now) > startOfDay(card.flaggedAt)) {
    flagged = 0;
    flaggedAt = null;
  }

  const stored = fromCard(next, { questionId: card.questionId, lessonId: card.lessonId, moduleId: card.moduleId, flagged, flaggedAt });
  // A flagged card is always due by the next day, whatever FSRS says.
  if (flagged === 1) stored.due = Math.min(stored.due, startOfDay(now) + DAY);
  return { card: stored, rating, highConfidenceError: hce };
}

/**
 * Seed a card from a placement-test answer (tested-out material).
 * Correct answers get a longer first interval (rated Easy); wrong ones are due tomorrow.
 */
export function seedFromPlacement(card: StoredCard, correct: boolean, now: number): StoredCard {
  if (!correct) return { ...card, due: startOfDay(now) + DAY };
  return review(card, true, 4, now).card;
}

export const _internal = { startOfDay, DAY };
