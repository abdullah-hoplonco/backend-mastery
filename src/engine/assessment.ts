import type { Lesson, Question } from '../content/schema';
import { LEVEL_EXAM_MODULE_MIN, LEVEL_EXAM_PASS } from './gating';

/** Deterministic PRNG (mulberry32) so that an exam is reproducible from its seed. */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle<T>(items: T[], seed: number): T[] {
  const r = rng(seed);
  const a = items.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

export interface ExamItem {
  moduleId: string;
  lessonId: string;
  question: Question;
}

export interface ModuleLessons {
  moduleId: string;
  lessons: Lesson[];
}

/**
 * Level exam: interleaved items from every module of the level.
 *   - 2 retrieval questions per lesson, rotated by attempt number (new items on a retake when the pool allows).
 *   - Every lesson drill that is a failure drill or a defect review (exercise 'drill', 'defect', 'review').
 *   - Interleaved across modules.
 */
export function buildLevelExam(modules: ModuleLessons[], attempt: number): ExamItem[] {
  const items: ExamItem[] = [];
  for (const m of modules) {
    m.lessons.forEach((l, li) => {
      const pool = l.retrieval;
      if (pool.length > 0) {
        const start = (attempt * 2 + li) % pool.length;
        const picks = [pool[start]!, pool[(start + 1) % pool.length]!].filter((q, i, arr) => arr.indexOf(q) === i);
        for (const q of picks) items.push({ moduleId: m.moduleId, lessonId: l.id, question: q });
      }
      // Alternate lessons contribute their drill, so the exam contains defect reviews and failure drills.
      if ((li + attempt) % 2 === 0) items.push({ moduleId: m.moduleId, lessonId: l.id, question: l.drill });
    });
  }
  return interleaveItems(shuffle(items, 1000 + attempt));
}

function interleaveItems(items: ExamItem[]): ExamItem[] {
  const out: ExamItem[] = [];
  const rest = items.slice();
  while (rest.length) {
    const last = out[out.length - 1]?.moduleId;
    const idx = rest.findIndex((i) => i.moduleId !== last);
    out.push(rest.splice(idx < 0 ? 0 : idx, 1)[0]!);
  }
  return out;
}

export interface ScoredItem {
  moduleId: string;
  score: number;
  correct: boolean;
  confidence: number;
}

export function scoreExam(scored: ScoredItem[]): { score: number; perModule: Record<string, number>; passed: boolean } {
  const perModuleSum: Record<string, { s: number; n: number }> = {};
  for (const it of scored) {
    const e = (perModuleSum[it.moduleId] ??= { s: 0, n: 0 });
    e.s += it.score;
    e.n += 1;
  }
  const perModule: Record<string, number> = {};
  for (const [k, v] of Object.entries(perModuleSum)) perModule[k] = v.n ? v.s / v.n : 0;
  const score = scored.length ? scored.reduce((a, b) => a + b.score, 0) / scored.length : 0;
  const passed = scored.length > 0 && score >= LEVEL_EXAM_PASS && Object.values(perModule).every((v) => v >= LEVEL_EXAM_MODULE_MIN);
  return { score, perModule, passed };
}

/* ------------------------------------------------------------------ */
/* Placement test                                                      */
/* ------------------------------------------------------------------ */

/** 1 probe + up to 3 follow-up items per module (docs/CURRICULUM.md section 2). */
export const PLACEMENT_ITEMS_PER_MODULE = 4;
export const PLACEMENT_TEST_OUT = 0.85;
export const PLACEMENT_MIN_CONFIDENCE = 3;
/** The test stops after this time. Untested modules open in the normal order. */
export const PLACEMENT_TIME_CAP_MS = 90 * 60_000;

/**
 * Decision after the probe item of a module.
 *   out:    correct and sure (confidence >= 3)          -> the module tests out
 *   fail:   wrong and not sure (confidence <= 2)        -> the learner knows the gap; no more items
 *   follow: correct but unsure, or wrong but sure       -> ask the follow-up items
 */
export function probeDecision(probe: ScoredItem): 'out' | 'fail' | 'follow' {
  const sure = probe.confidence >= PLACEMENT_MIN_CONFIDENCE;
  if (probe.correct && sure) return 'out';
  if (!probe.correct && !sure) return 'fail';
  return 'follow';
}

/**
 * Modules that cannot test out because a module they depend on (directly or
 * indirectly) failed. Only these are skipped; the rest of the level continues.
 */
export function blockedByFailure(moduleId: string, failed: readonly string[], prerequisites: ReadonlyMap<string, readonly string[]>): boolean {
  const seen = new Set<string>();
  const stack = [...(prerequisites.get(moduleId) ?? [])];
  while (stack.length) {
    const id = stack.pop()!;
    if (failed.includes(id)) return true;
    if (seen.has(id)) continue;
    seen.add(id);
    stack.push(...(prerequisites.get(id) ?? []));
  }
  return false;
}

const placementFriendly = (q: Question) => q.type === 'choice' || q.type === 'numeric' || q.type === 'order' || q.type === 'match' || q.type === 'defect';

/** Items for one module: from pretests and retrieval, spread across lessons. */
export function placementItems(m: ModuleLessons, seed = 7): ExamItem[] {
  const pool: ExamItem[] = [];
  for (const l of m.lessons) {
    for (const q of [...l.pretest, ...l.retrieval]) if (placementFriendly(q)) pool.push({ moduleId: m.moduleId, lessonId: l.id, question: q });
  }
  // Spread: one per lesson first, then fill.
  const byLesson = new Map<string, ExamItem[]>();
  for (const it of shuffle(pool, seed)) {
    const list = byLesson.get(it.lessonId) ?? [];
    list.push(it);
    byLesson.set(it.lessonId, list);
  }
  const out: ExamItem[] = [];
  while (out.length < PLACEMENT_ITEMS_PER_MODULE && [...byLesson.values()].some((l) => l.length)) {
    for (const list of byLesson.values()) {
      const it = list.shift();
      if (it && out.length < PLACEMENT_ITEMS_PER_MODULE) out.push(it);
    }
  }
  // The probe (first item) is a performance item when one exists: a defect review or an estimate.
  const perf = out.findIndex((i) => i.question.type === 'defect' || i.question.type === 'numeric');
  if (perf > 0) out.unshift(out.splice(perf, 1)[0]!);
  return out;
}

/** Test-out rule: score >= 85%, and every correct answer given with confidence >= 3. */
export function testsOut(scored: ScoredItem[]): boolean {
  if (scored.length === 0) return false;
  const score = scored.reduce((a, b) => a + b.score, 0) / scored.length;
  const confident = scored.filter((s) => s.correct).every((s) => s.confidence >= PLACEMENT_MIN_CONFIDENCE);
  return score >= PLACEMENT_TEST_OUT && confident;
}
