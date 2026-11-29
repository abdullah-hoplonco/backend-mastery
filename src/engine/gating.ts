import type { Level } from '../content/schema';
import type { ExamResult, LessonProgress } from './progress';

/**
 * Mastery gating. Pure functions over the plan and the learner's progress.
 *
 *   Level 1 is always open.
 *   Level N opens when the learner passes the Level N-1 exam,
 *     or the placement test tests the learner out of every module in Level N-1.
 *   A module opens when its level is open and each prerequisite is complete.
 *     A prerequisite in a lower level also counts as complete when that level's exam is passed.
 *   A lesson opens when its module is open and the previous lesson is mastered (or tested out).
 *   A lesson is mastered when its retrieval score >= MASTERY_THRESHOLD.
 *   The level exam opens when every authored module in the level is complete.
 */

export const MASTERY_THRESHOLD = 0.8;
export const LEVEL_EXAM_PASS = 0.8;
export const LEVEL_EXAM_MODULE_MIN = 0.7;
export const EXAM_RETAKE_DELAY_MS = 48 * 60 * 60 * 1000;

export interface PlanLike {
  id: string;
  level: Level;
  prerequisites: string[];
  authored: boolean;
  lessons: { id: string }[];
}

export interface ProgressState {
  lessons: Map<string, LessonProgress>;
  exams: ExamResult[];
}

const done = (p: LessonProgress | undefined) => p !== undefined && (p.status === 'mastered' || p.status === 'tested-out');

export function isLessonDone(state: ProgressState, lessonId: string): boolean {
  return done(state.lessons.get(lessonId));
}

export function isModuleComplete(plan: PlanLike, state: ProgressState): boolean {
  return plan.authored && plan.lessons.length > 0 && plan.lessons.every((l) => isLessonDone(state, l.id));
}

export function isLevelExamPassed(level: number, state: ProgressState): boolean {
  return state.exams.some((e) => e.kind === 'level' && e.level === level && e.passed);
}

function placementCoversLevel(level: number, plans: PlanLike[], state: ProgressState): boolean {
  const ids = plans.filter((p) => p.level === level && p.authored).map((p) => p.id);
  if (ids.length === 0) return false;
  const out = new Set(state.exams.filter((e) => e.kind === 'placement').flatMap((e) => e.testedOut ?? []));
  return ids.every((id) => out.has(id));
}

export function isLevelOpen(level: Level, plans: PlanLike[], state: ProgressState): boolean {
  if (level === 1) return true;
  const prev = level - 1;
  return isLevelExamPassed(prev, state) || placementCoversLevel(prev, plans, state);
}

export function isModuleOpen(plan: PlanLike, plans: PlanLike[], state: ProgressState): boolean {
  if (!plan.authored) return false;
  if (!isLevelOpen(plan.level, plans, state)) return false;
  return plan.prerequisites.every((pid) => {
    const pre = plans.find((p) => p.id === pid);
    if (!pre) return true;
    if (pre.level < plan.level && (isLevelExamPassed(pre.level, state) || placementCoversLevel(pre.level, plans, state))) return true;
    if (!pre.authored) return true; // A planned module without content does not block the learner.
    return isModuleComplete(pre, state);
  });
}

export function isLessonOpen(plan: PlanLike, lessonId: string, plans: PlanLike[], state: ProgressState): boolean {
  if (!isModuleOpen(plan, plans, state)) return false;
  const idx = plan.lessons.findIndex((l) => l.id === lessonId);
  if (idx < 0) return false;
  if (idx === 0) return true;
  return isLessonDone(state, plan.lessons[idx - 1]!.id);
}

export type ExamAvailability =
  | { open: true }
  | { open: false; reason: 'level-locked' | 'no-content' | 'modules-incomplete' | 'retake-wait'; until?: number };

export function levelExamAvailability(level: Level, plans: PlanLike[], state: ProgressState, now: number): ExamAvailability {
  if (!isLevelOpen(level, plans, state)) return { open: false, reason: 'level-locked' };
  const authored = plans.filter((p) => p.level === level && p.authored);
  if (authored.length === 0) return { open: false, reason: 'no-content' };
  if (!authored.every((p) => isModuleComplete(p, state))) return { open: false, reason: 'modules-incomplete' };
  const fails = state.exams.filter((e) => e.kind === 'level' && e.level === level && !e.passed).sort((a, b) => b.at - a.at);
  const last = fails[0];
  if (last && !isLevelExamPassed(level, state) && now - last.at < EXAM_RETAKE_DELAY_MS) {
    return { open: false, reason: 'retake-wait', until: last.at + EXAM_RETAKE_DELAY_MS };
  }
  return { open: true };
}

/** Next lesson to study: the first open lesson that is not done, in course order. */
export function nextLesson(plans: PlanLike[], state: ProgressState): { moduleId: string; lessonId: string } | null {
  for (const p of plans) {
    if (!isModuleOpen(p, plans, state)) continue;
    for (const l of p.lessons) {
      if (!isLessonDone(state, l.id)) {
        if (isLessonOpen(p, l.id, plans, state)) return { moduleId: p.id, lessonId: l.id };
        break;
      }
    }
  }
  return null;
}

/**
 * Fade stage for worked examples (expertise-reversal effect).
 *   0 = full worked example, 1 = some steps hidden, 2 = more steps hidden.
 * It rises with the share of mastered lessons in the module and with a strong pretest.
 */
export function fadeStage(plan: PlanLike, state: ProgressState, pretestScore: number | null): 0 | 1 | 2 {
  const total = plan.lessons.length || 1;
  const mastered = plan.lessons.filter((l) => isLessonDone(state, l.id)).length;
  const share = mastered / total;
  let stage = share < 0.34 ? 0 : share < 0.67 ? 1 : 2;
  if (pretestScore !== null && pretestScore >= 0.67) stage += 1;
  return Math.min(2, stage) as 0 | 1 | 2;
}

export function lessonMastered(score: number): boolean {
  return score >= MASTERY_THRESHOLD;
}
