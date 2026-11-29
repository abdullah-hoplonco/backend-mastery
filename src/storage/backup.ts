import type { LearnerDB } from './db';

export const BACKUP_FORMAT = 'backend-mastery-backup';
export const BACKUP_VERSION = 1;

export interface Backup {
  format: typeof BACKUP_FORMAT;
  version: number;
  exportedAt: string;
  data: {
    cards: unknown[];
    attempts: unknown[];
    lessons: unknown[];
    exams: unknown[];
    settings: unknown[];
  };
}

const TABLES = ['cards', 'attempts', 'lessons', 'exams', 'settings'] as const;

export async function exportData(db: LearnerDB, now = new Date()): Promise<Backup> {
  return db.transaction('r', [db.cards, db.attempts, db.lessons, db.exams, db.settings], async () => ({
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt: now.toISOString(),
    data: {
      cards: await db.cards.toArray(),
      attempts: await db.attempts.toArray(),
      lessons: await db.lessons.toArray(),
      exams: await db.exams.toArray(),
      settings: await db.settings.toArray(),
    },
  }));
}

export class BackupError extends Error {}

/** Check the shape before any write. A bad file must not destroy the current data. */
export function parseBackup(text: string): Backup {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new BackupError('The file is not valid JSON.');
  }
  const b = raw as Partial<Backup>;
  if (!b || b.format !== BACKUP_FORMAT) throw new BackupError('The file is not a Backend Mastery backup.');
  if (typeof b.version !== 'number' || b.version > BACKUP_VERSION) throw new BackupError('The backup version is not supported. Update the app first.');
  if (!b.data || typeof b.data !== 'object') throw new BackupError('The backup has no data section.');
  for (const t of TABLES) {
    if (!Array.isArray((b.data as Record<string, unknown>)[t])) throw new BackupError(`The backup has no "${t}" list.`);
  }
  const cards = b.data.cards as Record<string, unknown>[];
  for (const c of cards) {
    if (typeof c.questionId !== 'string' || typeof c.due !== 'number') throw new BackupError('The backup has an invalid review card.');
  }
  return b as Backup;
}

/** Replace all learner data with the backup, in one transaction (all or nothing). */
export async function importData(db: LearnerDB, backup: Backup): Promise<void> {
  await db.transaction('rw', [db.cards, db.attempts, db.lessons, db.exams, db.settings], async () => {
    await Promise.all([db.cards.clear(), db.attempts.clear(), db.lessons.clear(), db.exams.clear(), db.settings.clear()]);
    await db.cards.bulkPut(backup.data.cards as never[]);
    await db.attempts.bulkPut(backup.data.attempts as never[]);
    await db.lessons.bulkPut(backup.data.lessons as never[]);
    await db.exams.bulkPut(backup.data.exams as never[]);
    await db.settings.bulkPut(backup.data.settings as never[]);
  });
}

export async function resetAll(db: LearnerDB): Promise<void> {
  await db.transaction('rw', [db.cards, db.attempts, db.lessons, db.exams, db.settings], async () => {
    await Promise.all([db.cards.clear(), db.attempts.clear(), db.lessons.clear(), db.exams.clear(), db.settings.clear()]);
  });
}
