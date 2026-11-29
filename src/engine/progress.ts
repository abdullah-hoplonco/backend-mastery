/** Learner progress records (stored in IndexedDB). Pure data, no logic. */

export type LessonStatus = 'started' | 'mastered' | 'tested-out';

export interface LessonProgress {
  lessonId: string;
  moduleId: string;
  status: LessonStatus;
  /** Retrieval score 0..1 of the last completed attempt. */
  lastScore: number;
  bestScore: number;
  attempts: number;
  /** Pretest score 0..1 of the first attempt (used for fading). */
  pretestScore: number | null;
  masteredAt: number | null;
  updatedAt: number;
}

export interface ExamResult {
  id?: number;
  kind: 'level' | 'placement';
  level: number;
  at: number;
  score: number;
  perModule: Record<string, number>;
  passed: boolean;
  /** Placement only: modules the learner tested out of. */
  testedOut?: string[];
}

export interface Attempt {
  id?: number;
  questionId: string;
  lessonId: string;
  moduleId: string;
  /** Where the answer was given. */
  context: 'pretest' | 'lesson' | 'review' | 'exam' | 'placement';
  correct: boolean;
  score: number;
  confidence: number;
  at: number;
  /** Elapsed time to answer, ms. */
  ms: number;
}
