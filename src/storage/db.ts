import Dexie, { type EntityTable } from 'dexie';
import type { Attempt, ExamResult, LessonProgress } from '../engine/progress';
import type { StoredCard } from '../engine/scheduler';

export interface Setting {
  key: string;
  value: unknown;
}

/**
 * IndexedDB schema (Dexie). All learner data stays on the device.
 * A schema change adds a new db.version(n) block with an upgrade function. Never edit an old version.
 */
export class LearnerDB extends Dexie {
  cards!: EntityTable<StoredCard, 'questionId'>;
  attempts!: EntityTable<Attempt, 'id'>;
  lessons!: EntityTable<LessonProgress, 'lessonId'>;
  exams!: EntityTable<ExamResult, 'id'>;
  settings!: EntityTable<Setting, 'key'>;

  constructor(name = 'backend-mastery') {
    super(name);
    this.version(1).stores({
      cards: 'questionId, due, moduleId, lessonId, flagged',
      attempts: '++id, questionId, lessonId, moduleId, at, context',
      lessons: 'lessonId, moduleId, status',
      exams: '++id, kind, level, at',
      settings: 'key',
    });
  }
}

export const db = new LearnerDB();
