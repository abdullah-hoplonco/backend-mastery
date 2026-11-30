import { describe, expect, it } from 'vitest';
import { Rating } from 'ts-fsrs';
import type { ChoiceQuestion, DefectQuestion, DrillQuestion, Lesson, NumericQuestion, OrderQuestion, WrittenQuestion, MatchQuestion, Question } from '../content/schema';
import { grade } from './grading';
import { isHighConfidenceError, newCard, review, toRating, _internal } from './scheduler';
import { buildQueue, interleave, requeue } from './queue';
import {
  fadeStage,
  isLessonOpen,
  isLevelOpen,
  isModuleOpen,
  levelExamAvailability,
  nextLesson,
  EXAM_RETAKE_DELAY_MS,
  type PlanLike,
  type ProgressState,
} from './gating';
import { blockedByFailure, buildLevelExam, placementItems, probeDecision, scoreExam, shuffle, testsOut } from './assessment';
import type { LessonProgress } from './progress';

const NOW = new Date('2026-06-01T09:00:00Z').getTime();
const DAY = _internal.DAY;

/* ---------------- grading ---------------- */

const opt = (id: string, correct: boolean) => ({ id, text: id, correct, why: 'w' });
const base = { prompt: 'p', explanation: 'e' };

describe('grading', () => {
  it('single choice', () => {
    const q: ChoiceQuestion = { ...base, id: 'q', type: 'choice', exercise: 'recall', options: [opt('a', false), opt('b', true)] };
    expect(grade(q, { type: 'choice', selected: ['b'] }).correct).toBe(true);
    expect(grade(q, { type: 'choice', selected: ['a'] }).correct).toBe(false);
  });

  it('multiple choice gives partial credit and penalizes wrong picks', () => {
    const q: ChoiceQuestion = { ...base, id: 'q', type: 'choice', exercise: 'recall', multiple: true, options: [opt('a', true), opt('b', true), opt('c', false)] };
    expect(grade(q, { type: 'choice', selected: ['a', 'b'] })).toEqual({ correct: true, score: 1 });
    expect(grade(q, { type: 'choice', selected: ['a'] })).toEqual({ correct: false, score: 0.5 });
    expect(grade(q, { type: 'choice', selected: ['a', 'c'] })).toEqual({ correct: false, score: 0 });
  });

  it('order', () => {
    const q: OrderQuestion = { ...base, id: 'q', type: 'order', exercise: 'order', items: [{ id: '1', text: '1' }, { id: '2', text: '2' }, { id: '3', text: '3' }] };
    expect(grade(q, { type: 'order', order: ['1', '2', '3'] }).correct).toBe(true);
    const g = grade(q, { type: 'order', order: ['1', '3', '2'] });
    expect(g.correct).toBe(false);
    expect(g.score).toBeCloseTo(1 / 3);
  });

  it('numeric with ratio tolerance (estimation)', () => {
    const q: NumericQuestion = { ...base, id: 'q', type: 'numeric', exercise: 'estimate', unit: 'QPS', answer: 1000, tolerance: { kind: 'ratio', factor: 2 }, steps: ['s'] };
    expect(grade(q, { type: 'numeric', value: 500 }).correct).toBe(true);
    expect(grade(q, { type: 'numeric', value: 2000 }).correct).toBe(true);
    expect(grade(q, { type: 'numeric', value: 2001 }).correct).toBe(false);
    expect(grade(q, { type: 'numeric', value: -1000 }).correct).toBe(false);
    expect(grade(q, { type: 'numeric', value: Number.NaN }).correct).toBe(false);
  });

  it('numeric with absolute tolerance', () => {
    const q: NumericQuestion = { ...base, id: 'q', type: 'numeric', exercise: 'estimate', unit: 'ms', answer: 90, tolerance: { kind: 'abs', value: 5 }, steps: ['s'] };
    expect(grade(q, { type: 'numeric', value: 94 }).correct).toBe(true);
    expect(grade(q, { type: 'numeric', value: 96 }).correct).toBe(false);
  });

  it('defect: all defects found, decoys avoided', () => {
    const q: DefectQuestion = {
      ...base,
      id: 'q',
      type: 'defect',
      exercise: 'defect',
      artifact: { title: 't', language: 'ts', lines: ['1', '2', '3', '4', '5', '6'] },
      defects: [
        { lines: [2], title: 't', why: 'w', fix: 'f' },
        { lines: [5, 6], title: 't', why: 'w', fix: 'f' },
      ],
      decoys: [{ lines: [3], why: 'w' }],
    };
    expect(grade(q, { type: 'defect', lines: [2, 6] }).correct).toBe(true);
    expect(grade(q, { type: 'defect', lines: [2] }).correct).toBe(false);
    expect(grade(q, { type: 'defect', lines: [2, 5, 3] }).correct).toBe(false);
    // Marking every line is not a strategy.
    expect(grade(q, { type: 'defect', lines: [1, 2, 4, 5, 6] }).correct).toBe(false);
    // Score = min(recall, precision): one of two defects found, no false positive.
    expect(grade(q, { type: 'defect', lines: [2] }).score).toBeCloseTo(0.5);
  });

  it('defect: clean artifact is approved only with no marks', () => {
    const q: DefectQuestion = {
      ...base,
      id: 'q',
      type: 'defect',
      exercise: 'review',
      artifact: { title: 't', language: 'ts', lines: ['1', '2', '3'] },
      defects: [],
    };
    expect(grade(q, { type: 'defect', lines: [] })).toEqual({ correct: true, score: 1 });
    expect(grade(q, { type: 'defect', lines: [2] })).toEqual({ correct: false, score: 0 });
  });

  it('match', () => {
    const q: MatchQuestion = { ...base, id: 'q', type: 'match', exercise: 'label', pairs: [{ id: 'A', left: 'A', right: 'x' }, { id: 'B', left: 'B', right: 'y' }, { id: 'C', left: 'C', right: 'z' }] };
    expect(grade(q, { type: 'match', pairs: { A: 'x', B: 'y', C: 'z' } }).correct).toBe(true);
    expect(grade(q, { type: 'match', pairs: { A: 'y', B: 'x', C: 'z' } }).score).toBeCloseTo(1 / 3);
  });

  it('written needs text and enough rubric items', () => {
    const q: WrittenQuestion = { ...base, id: 'q', type: 'written', exercise: 'spec', modelAnswer: ['m'], rubric: [{ id: 'a', text: 'a' }, { id: 'b', text: 'b' }, { id: 'c', text: 'c' }], passCount: 2 };
    expect(grade(q, { type: 'written', text: 'one two three four five', met: ['a', 'b'] }).correct).toBe(true);
    expect(grade(q, { type: 'written', text: 'short', met: ['a', 'b', 'c'] }).correct).toBe(false);
    expect(grade(q, { type: 'written', text: 'one two three four five', met: ['a'] }).correct).toBe(false);
  });

  it('drill allows one miss when it has 3+ steps', () => {
    const step = (id: string) => ({ id, situation: [], prompt: 'p', options: [opt('ok', true), opt('bad', false)] });
    const q: DrillQuestion = { ...base, id: 'q', type: 'drill', exercise: 'drill', steps: [step('1'), step('2'), step('3')], debrief: [] };
    expect(grade(q, { type: 'drill', choices: ['ok', 'bad', 'ok'] }).correct).toBe(true);
    expect(grade(q, { type: 'drill', choices: ['bad', 'bad', 'ok'] }).correct).toBe(false);
  });

  it('rejects a response of the wrong type', () => {
    const q: ChoiceQuestion = { ...base, id: 'q', type: 'choice', exercise: 'recall', options: [opt('a', true), opt('b', false)] };
    expect(() => grade(q, { type: 'numeric', value: 1 })).toThrow();
  });
});

/* ---------------- scheduler ---------------- */

const ids = { questionId: 'q1', lessonId: '01.1', moduleId: 'M01' };

describe('scheduler', () => {
  it('maps correctness and confidence to FSRS ratings', () => {
    expect(toRating(false, 4)).toBe(Rating.Again);
    expect(toRating(true, 1)).toBe(Rating.Hard);
    expect(toRating(true, 2)).toBe(Rating.Hard);
    expect(toRating(true, 3)).toBe(Rating.Good);
    expect(toRating(true, 4)).toBe(Rating.Easy);
  });

  it('flags high-confidence errors only', () => {
    expect(isHighConfidenceError(false, 3)).toBe(true);
    expect(isHighConfidenceError(false, 4)).toBe(true);
    expect(isHighConfidenceError(false, 2)).toBe(false);
    expect(isHighConfidenceError(true, 4)).toBe(false);
  });

  it('intervals grow with correct answers', () => {
    let c = newCard(ids, NOW);
    let t = NOW;
    const intervals: number[] = [];
    for (let i = 0; i < 4; i++) {
      c = review(c, true, 3, t).card;
      intervals.push(c.due - t);
      t = c.due;
    }
    for (let i = 1; i < intervals.length; i++) expect(intervals[i]!).toBeGreaterThanOrEqual(intervals[i - 1]!);
    expect(intervals[3]!).toBeGreaterThan(DAY);
  });

  it('a wrong answer brings the card back soon', () => {
    let c = newCard(ids, NOW);
    let t = NOW;
    for (let i = 0; i < 4; i++) {
      c = review(c, true, 4, t).card;
      t = c.due;
    }
    const lapsed = review(c, false, 2, t).card;
    expect(lapsed.due - t).toBeLessThan(DAY);
    expect(lapsed.lapses).toBe(1);
  });

  it('a flagged card stays due by the next day and clears after a correct answer on a later day', () => {
    let c = newCard(ids, NOW);
    c = review(c, false, 4, NOW).card;
    expect(c.flagged).toBe(1);
    // Correct on the same day: still flagged.
    const same = review(c, true, 4, NOW + 60_000).card;
    expect(same.flagged).toBe(1);
    expect(same.due).toBeLessThanOrEqual(_internal.startOfDay(NOW) + DAY);
    // Correct on a later day: flag clears.
    const later = review(same, true, 4, NOW + 2 * DAY).card;
    expect(later.flagged).toBe(0);
  });
});

/* ---------------- queue ---------------- */

describe('queue', () => {
  const card = (q: string, m: string, due: number, flagged: 0 | 1 = 0) => ({ ...newCard({ questionId: q, lessonId: 'x', moduleId: m }, due), due, flagged });

  it('takes only due cards, flagged first, up to the limit', () => {
    const cards = [card('a', 'M01', NOW - 10), card('b', 'M02', NOW + DAY), card('c', 'M03', NOW - 5, 1), card('d', 'M01', NOW - 1)];
    const q = buildQueue(cards, NOW, 2);
    expect(q.map((c) => c.questionId)).toContain('c');
    expect(q).toHaveLength(2);
    expect(q.find((c) => c.questionId === 'b')).toBeUndefined();
  });

  it('interleaves modules', () => {
    const cards = [card('a1', 'A', NOW), card('a2', 'A', NOW), card('a3', 'A', NOW), card('b1', 'B', NOW), card('b2', 'B', NOW), card('c1', 'C', NOW)];
    const out = interleave(cards);
    for (let i = 1; i < out.length; i++) expect(out[i]!.moduleId).not.toBe(out[i - 1]!.moduleId);
    expect(out).toHaveLength(6);
  });

  it('requeue inserts a few positions later', () => {
    expect(requeue([1, 2, 3, 4, 5], 9, 3)).toEqual([1, 2, 3, 9, 4, 5]);
    expect(requeue([1], 9, 3)).toEqual([1, 9]);
  });
});

/* ---------------- gating ---------------- */

const plans: PlanLike[] = [
  { id: 'M00', level: 1, prerequisites: [], authored: true, lessons: [{ id: '00.1' }, { id: '00.2' }] },
  { id: 'M01', level: 1, prerequisites: ['M00'], authored: true, lessons: [{ id: '01.1' }, { id: '01.2' }, { id: '01.3' }] },
  { id: 'M02', level: 1, prerequisites: ['M01'], authored: false, lessons: [{ id: '02.1' }] },
  { id: 'M06', level: 2, prerequisites: ['M01'], authored: true, lessons: [{ id: '06.1' }] },
];

const lp = (lessonId: string, status: LessonProgress['status'] = 'mastered'): [string, LessonProgress] => [
  lessonId,
  { lessonId, moduleId: 'M' + lessonId.slice(0, 2), status, lastScore: 1, bestScore: 1, attempts: 1, pretestScore: null, masteredAt: NOW, updatedAt: NOW },
];

const state = (done: string[], exams: ProgressState['exams'] = []): ProgressState => ({ lessons: new Map(done.map((d) => lp(d))), exams });

describe('gating', () => {
  const p = (id: string) => plans.find((x) => x.id === id)!;

  it('opens the first lesson and gates the rest', () => {
    const s = state([]);
    expect(isLessonOpen(p('M00'), '00.1', plans, s)).toBe(true);
    expect(isLessonOpen(p('M00'), '00.2', plans, s)).toBe(false);
    expect(isModuleOpen(p('M01'), plans, s)).toBe(false);
    expect(nextLesson(plans, s)).toEqual({ moduleId: 'M00', lessonId: '00.1' });
  });

  it('opens a module when its prerequisites are complete', () => {
    const s = state(['00.1', '00.2']);
    expect(isModuleOpen(p('M01'), plans, s)).toBe(true);
    expect(nextLesson(plans, s)).toEqual({ moduleId: 'M01', lessonId: '01.1' });
  });

  it('does not open an unauthored module', () => {
    const s = state(['00.1', '00.2', '01.1', '01.2', '01.3']);
    expect(isModuleOpen(p('M02'), plans, s)).toBe(false);
  });

  it('opens level 2 only after the level 1 exam', () => {
    const s = state(['00.1', '00.2', '01.1', '01.2', '01.3']);
    expect(isLevelOpen(2, plans, s)).toBe(false);
    expect(levelExamAvailability(1, plans, s, NOW)).toEqual({ open: true });
    const passed = state(['00.1', '00.2', '01.1', '01.2', '01.3'], [{ kind: 'level', level: 1, at: NOW, score: 0.9, perModule: {}, passed: true }]);
    expect(isLevelOpen(2, plans, passed)).toBe(true);
    expect(isModuleOpen(p('M06'), plans, passed)).toBe(true);
  });

  it('enforces the 48-hour retake delay', () => {
    const failed = state(['00.1', '00.2', '01.1', '01.2', '01.3'], [{ kind: 'level', level: 1, at: NOW, score: 0.5, perModule: {}, passed: false }]);
    const a = levelExamAvailability(1, plans, failed, NOW + 1000);
    expect(a.open).toBe(false);
    expect(levelExamAvailability(1, plans, failed, NOW + EXAM_RETAKE_DELAY_MS + 1).open).toBe(true);
  });

  it('the exam stays closed while modules are incomplete', () => {
    expect(levelExamAvailability(1, plans, state(['00.1']), NOW)).toEqual({ open: false, reason: 'modules-incomplete' });
  });

  it('placement that tests out every level-1 module opens level 2', () => {
    const s = state([], [{ kind: 'placement', level: 1, at: NOW, score: 1, perModule: {}, passed: true, testedOut: ['M00', 'M01'] }]);
    expect(isLevelOpen(2, plans, s)).toBe(true);
  });

  it('fade stage rises with mastery and a strong pretest', () => {
    expect(fadeStage(p('M01'), state([]), null)).toBe(0);
    expect(fadeStage(p('M01'), state([]), 1)).toBe(1);
    expect(fadeStage(p('M01'), state(['01.1', '01.2']), null)).toBe(1);
    expect(fadeStage(p('M01'), state(['01.1', '01.2', '01.3']), 1)).toBe(2);
  });
});

/* ---------------- assessment ---------------- */

const q = (id: string, exercise: ChoiceQuestion['exercise'] = 'recall'): ChoiceQuestion => ({ ...base, id, type: 'choice', exercise, options: [opt('a', true), opt('b', false)] });
const lesson = (id: string): Lesson => ({
  id,
  title: id,
  minutes: 20,
  objectives: ['o'],
  pretest: [q(`${id}.p1`), q(`${id}.p2`)],
  scenario: [],
  segments: [],
  worked: { title: 'w', problem: [], steps: [], result: '' },
  failureModes: [],
  drill: q(`${id}.d`, 'defect'),
  retrieval: [q(`${id}.r1`), q(`${id}.r2`), q(`${id}.r3`), q(`${id}.r4`)],
  checklist: [],
  glossary: [],
});

describe('assessment', () => {
  const mods = [
    { moduleId: 'M00', lessons: [lesson('00.1'), lesson('00.2')] },
    { moduleId: 'M01', lessons: [lesson('01.1'), lesson('01.2'), lesson('01.3')] },
  ];

  it('the level exam covers every lesson and includes drills', () => {
    const exam = buildLevelExam(mods, 0);
    const lessons = new Set(exam.map((e) => e.lessonId));
    expect(lessons.size).toBe(5);
    expect(exam.some((e) => e.question.exercise === 'defect')).toBe(true);
  });

  it('a retake uses different items when the pool allows', () => {
    const a = new Set(buildLevelExam(mods, 0).map((e) => e.question.id));
    const b = new Set(buildLevelExam(mods, 1).map((e) => e.question.id));
    const overlap = [...a].filter((x) => b.has(x)).length;
    expect(overlap).toBeLessThan(a.size);
  });

  it('the level exam has 4 items per module, a failure drill, one clean artifact, and proof shares', () => {
    const P = (id: string, proofs: ('a' | 'b' | 'c' | 'd' | 'e')[], extra: Partial<Question> = {}) => ({ ...q(id), proofs, ...extra }) as Question;
    const clean = (id: string) => ({ ...base, id, type: 'defect', exercise: 'review', proofs: ['b'], artifact: { title: 't', language: 'ts', lines: ['x'] }, defects: [] }) as Question;
    const fdrill = (id: string) => ({ ...base, id, type: 'drill', exercise: 'drill', proofs: ['e'], steps: [], debrief: [] }) as Question;
    const L = (id: string, retrieval: Question[], drill: Question): Lesson => ({ ...lesson(id), retrieval, drill });
    const mm = ['20', '21', '22'].map((n) => ({
      moduleId: `M${n}`,
      lessons: [1, 2, 3, 4, 5].map((k) =>
        L(
          `${n}.${k}`,
          [P(`${n}.${k}.r1`, ['a']), P(`${n}.${k}.r2`, ['a']), P(`${n}.${k}.r3`, k === 5 ? ['d'] : ['a']), k === 4 ? clean(`${n}.${k}.r4`) : P(`${n}.${k}.r4`, ['c'])],
          k === 2 ? fdrill(`${n}.${k}.d`) : P(`${n}.${k}.d`, ['b']),
        ),
      ),
    }));
    for (const attempt of [0, 1, 2]) {
      const exam = buildLevelExam(mm, attempt);
      expect(exam).toHaveLength(12);
      for (const m of mm) expect(exam.filter((e) => e.moduleId === m.moduleId)).toHaveLength(4);
      expect(exam.some((e) => e.question.type === 'drill')).toBe(true);
      expect(exam.filter((e) => e.question.type === 'defect' && e.question.defects.length === 0)).toHaveLength(1);
      for (const p of ['a', 'b', 'c', 'd', 'e'] as const) {
        expect(exam.filter((e) => e.question.proofs?.includes(p)).length / exam.length, `proof ${p}, attempt ${attempt}`).toBeGreaterThanOrEqual(0.15);
      }
    }
  });

  it('exam pass needs 70% per proof', () => {
    const it = (proof: string, s: number) => ({ moduleId: 'A', score: s, correct: s === 1, confidence: 3, proofs: [proof] });
    const r = scoreExam([it('a', 1), it('a', 1), it('a', 1), it('a', 1), it('a', 1), it('a', 1), it('a', 1), it('a', 1), it('d', 1), it('d', 0)]);
    expect(r.score).toBeCloseTo(0.9);
    expect(r.perProof.d).toBeCloseTo(0.5);
    expect(r.passed).toBe(false);
  });

  it('exam pass needs 80% total and 70% per module', () => {
    const items = (m: string, scores: number[]) => scores.map((s) => ({ moduleId: m, score: s, correct: s === 1, confidence: 3 }));
    expect(scoreExam([...items('A', [1, 1, 1, 1]), ...items('B', [1, 1, 1, 0])]).passed).toBe(true);
    // 87.5% total but module B at 50%.
    expect(scoreExam([...items('A', [1, 1, 1, 1, 1, 1]), ...items('B', [1, 0])]).passed).toBe(false);
    expect(scoreExam([]).passed).toBe(false);
  });

  it('placement items spread across lessons', () => {
    const items = placementItems(mods[1]!);
    expect(items).toHaveLength(4);
    expect(new Set(items.map((i) => i.lessonId)).size).toBe(3);
  });

  it('placement probe: sure and correct tests out; unsure and wrong fails; otherwise follow up', () => {
    const p = (correct: boolean, confidence: number) => ({ moduleId: 'M', score: correct ? 1 : 0, correct, confidence });
    expect(probeDecision(p(true, 3))).toBe('out');
    expect(probeDecision(p(true, 4))).toBe('out');
    expect(probeDecision(p(false, 1))).toBe('fail');
    expect(probeDecision(p(false, 2))).toBe('fail');
    expect(probeDecision(p(true, 2))).toBe('follow');
    expect(probeDecision(p(false, 4))).toBe('follow');
  });

  it('placement skips only the modules that depend on a failed module', () => {
    const pre = new Map([
      ['M06', ['M05']],
      ['M07', ['M06']],
      ['M08', ['M06']],
      ['M09', ['M07']],
      ['M10', ['M05']],
    ]);
    expect(blockedByFailure('M09', ['M06'], pre)).toBe(true);
    expect(blockedByFailure('M08', ['M06'], pre)).toBe(true);
    expect(blockedByFailure('M10', ['M06'], pre)).toBe(false);
    expect(blockedByFailure('M06', ['M06'], pre)).toBe(false);
  });

  it('test-out needs 85% and confidence on correct answers', () => {
    const s = (correct: boolean, confidence: number) => ({ moduleId: 'M', score: correct ? 1 : 0, correct, confidence });
    expect(testsOut([s(true, 4), s(true, 3), s(true, 3), s(true, 4)])).toBe(true);
    expect(testsOut([s(true, 4), s(true, 2), s(true, 3), s(true, 4)])).toBe(false);
    expect(testsOut([s(true, 4), s(true, 4), s(true, 4), s(false, 4)])).toBe(false);
  });

  it('shuffle is deterministic', () => {
    expect(shuffle([1, 2, 3, 4, 5], 42)).toEqual(shuffle([1, 2, 3, 4, 5], 42));
  });
});
