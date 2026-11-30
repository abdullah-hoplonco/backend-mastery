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

/** Items per module in a level exam. Level 2 (12 modules) gives 48 items. */
export const EXAM_ITEMS_PER_MODULE = 4;
/** Each proof that the level teaches has at least this share of the exam weight. */
export const EXAM_PROOF_MIN_SHARE = 0.15;
/** Pass rule per proof. */
export const EXAM_PROOF_MIN = 0.7;

const isClean = (q: Question) => q.type === 'defect' && q.defects.length === 0;

/**
 * Level exam (docs/CURRICULUM.md section 2):
 *   - EXAM_ITEMS_PER_MODULE items per module: 1 lesson drill (rotated by attempt) + retrieval items spread across lessons.
 *   - At least 1 failure drill (type 'drill').
 *   - Each proof present in the level's pool has >= 15% of the items, when the pool allows.
 *   - Exactly 1 clean artifact (correct answer: approve), when the pool has one.
 *   - A retake (attempt + 1) rotates to different items when the pool allows.
 *   - Interleaved across modules.
 */
export function buildLevelExam(modules: ModuleLessons[], attempt: number): ExamItem[] {
  const items: ExamItem[] = [];
  const spare: ExamItem[] = [];
  for (const m of modules) {
    const n = m.lessons.length;
    if (n === 0) continue;
    const take = Math.min(EXAM_ITEMS_PER_MODULE, Math.max(1, n));
    const drillLesson = m.lessons[(attempt * 3) % n]!;
    const chosen: ExamItem[] = [{ moduleId: m.moduleId, lessonId: drillLesson.id, question: drillLesson.drill }];
    // Retrieval: walk the lessons from a rotated start, one item per lesson, rotated by attempt.
    const pools = m.lessons.map((l) => shuffle(l.retrieval, 31 * attempt + l.id.length + n).map((q) => ({ moduleId: m.moduleId, lessonId: l.id, question: q })));
    const startL = (attempt * 2 + 1) % n;
    for (let round = 0; chosen.length < take && round < 6; round++) {
      for (let k = 0; k < n && chosen.length < take; k++) {
        const pool = pools[(startL + k) % n]!;
        const it = pool[(round + attempt) % Math.max(1, pool.length)];
        if (it && !chosen.some((c) => c.question.id === it.question.id)) chosen.push(it);
      }
    }
    items.push(...chosen);
    for (const pool of pools) for (const it of pool) if (!chosen.some((c) => c.question.id === it.question.id)) spare.push(it);
    for (const l of m.lessons) if (l !== drillLesson) spare.push({ moduleId: m.moduleId, lessonId: l.id, question: l.drill });
  }
  if (items.length === 0) return items;

  /** Replace one item of the same module (not a protected one) with the candidate. */
  const swapIn = (cand: ExamItem, protect: (it: ExamItem) => boolean): boolean => {
    // Prefer a retrieval item (not a lesson drill) of the same module, so that module counts stay equal.
    const isLessonDrill = (it: ExamItem) => modules.some((m) => m.lessons.some((l) => l.drill === it.question));
    let any = items.findIndex((it) => it.moduleId === cand.moduleId && !protect(it) && !isLessonDrill(it));
    if (any < 0) any = items.findIndex((it) => it.moduleId === cand.moduleId && !protect(it));
    if (any < 0) return false;
    spare.push(items[any]!);
    items[any] = cand;
    spare.splice(spare.indexOf(cand), 1);
    return true;
  };

  // At least one failure drill.
  if (!items.some((it) => it.question.type === 'drill')) {
    const cand = spare.find((it) => it.question.type === 'drill');
    if (cand) swapIn(cand, () => false);
  }

  // Exactly one clean artifact.
  const cleanIn = items.filter((it) => isClean(it.question));
  if (cleanIn.length === 0) {
    const cand = spare.find((it) => isClean(it.question));
    if (cand) swapIn(cand, (it) => it.question.type === 'drill');
  } else {
    for (const extra of cleanIn.slice(1)) {
      const cand = spare.find((it) => it.moduleId === extra.moduleId && !isClean(it.question) && it.question.type !== 'drill');
      if (cand) {
        items[items.indexOf(extra)] = cand;
        spare.splice(spare.indexOf(cand), 1);
      }
    }
  }

  // Proof shares: raise each proof below the minimum, when the pool allows.
  const proofsIn = new Set(items.concat(spare).flatMap((it) => it.question.proofs ?? []));
  const share = (p: string) => items.filter((it) => it.question.proofs?.includes(p as never)).length / items.length;
  for (const p of [...proofsIn].sort()) {
    let guard = items.length;
    while (share(p) < EXAM_PROOF_MIN_SHARE && guard-- > 0) {
      // Do not remove a failure drill, the clean artifact, an item with this proof, or an item that another short proof needs.
      const protect = (it: ExamItem) =>
        it.question.type === 'drill' || isClean(it.question) || (it.question.proofs ?? []).some((q) => q === p || share(q) - 1 / items.length < EXAM_PROOF_MIN_SHARE);
      const cands = spare.filter((it) => it.question.proofs?.includes(p as never) && !isClean(it.question));
      if (!cands.some((cand) => swapIn(cand, protect))) break;
    }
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
  /** Proofs of the question (level exams). */
  proofs?: string[];
}

export function scoreExam(scored: ScoredItem[]): { score: number; perModule: Record<string, number>; perProof: Record<string, number>; passed: boolean } {
  const mean = (key: (it: ScoredItem) => string[]) => {
    const sum: Record<string, { s: number; n: number }> = {};
    for (const it of scored)
      for (const k of key(it)) {
        const e = (sum[k] ??= { s: 0, n: 0 });
        e.s += it.score;
        e.n += 1;
      }
    return Object.fromEntries(Object.entries(sum).map(([k, v]) => [k, v.n ? v.s / v.n : 0]));
  };
  const perModule = mean((it) => [it.moduleId]);
  const perProof = mean((it) => it.proofs ?? []);
  const score = scored.length ? scored.reduce((a, b) => a + b.score, 0) / scored.length : 0;
  const passed =
    scored.length > 0 &&
    score >= LEVEL_EXAM_PASS &&
    Object.values(perModule).every((v) => v >= LEVEL_EXAM_MODULE_MIN) &&
    Object.values(perProof).every((v) => v >= EXAM_PROOF_MIN);
  return { score, perModule, perProof, passed };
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
