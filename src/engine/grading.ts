import type { Question } from '../content/schema';

/** The learner's answer, one shape per question type. */
export type Response =
  | { type: 'choice'; selected: string[]; justification?: string }
  | { type: 'order'; order: string[] }
  | { type: 'numeric'; value: number }
  | { type: 'defect'; lines: number[] }
  | { type: 'match'; pairs: Record<string, string> }
  | { type: 'written'; text: string; met: string[] }
  | { type: 'drill'; choices: string[] };

export interface Grade {
  correct: boolean;
  /** 0..1 partial credit (for display and exam scoring). */
  score: number;
}

const sameSet = (a: string[], b: string[]) => a.length === b.length && a.every((x) => b.includes(x));

export function grade(q: Question, r: Response): Grade {
  if (q.type !== r.type) throw new Error(`response type ${r.type} does not match question ${q.id} (${q.type})`);
  switch (q.type) {
    case 'choice': {
      const rr = r as Extract<Response, { type: 'choice' }>;
      const correctIds = q.options.filter((o) => o.correct).map((o) => o.id);
      const ok = sameSet(rr.selected, correctIds);
      if (!q.multiple) return { correct: ok, score: ok ? 1 : 0 };
      const hits = rr.selected.filter((s) => correctIds.includes(s)).length;
      const wrong = rr.selected.length - hits;
      const score = Math.max(0, (hits - wrong) / correctIds.length);
      return { correct: ok, score: ok ? 1 : score };
    }
    case 'order': {
      const rr = r as Extract<Response, { type: 'order' }>;
      const expected = q.items.map((i) => i.id);
      const inPlace = expected.filter((id, i) => rr.order[i] === id).length;
      const ok = inPlace === expected.length && rr.order.length === expected.length;
      return { correct: ok, score: inPlace / expected.length };
    }
    case 'numeric': {
      const rr = r as Extract<Response, { type: 'numeric' }>;
      const v = rr.value;
      if (!Number.isFinite(v)) return { correct: false, score: 0 };
      let ok: boolean;
      if (q.tolerance.kind === 'abs') {
        ok = Math.abs(v - q.answer) <= q.tolerance.value;
      } else {
        const f = q.tolerance.factor;
        if (q.answer === 0) ok = v === 0;
        else if (Math.sign(v) !== Math.sign(q.answer)) ok = false;
        else {
          const ratio = v / q.answer;
          ok = ratio >= 1 / f && ratio <= f;
        }
      }
      return { correct: ok, score: ok ? 1 : 0 };
    }
    case 'defect': {
      const rr = r as Extract<Response, { type: 'defect' }>;
      const marked = new Set(rr.lines);
      // Clean artifact: the only correct answer is "approve" (no line marked). Any mark is a false blocker.
      if (q.defects.length === 0) {
        const ok = marked.size === 0;
        return { correct: ok, score: ok ? 1 : 0 };
      }
      const found = q.defects.filter((d) => d.lines.some((l) => marked.has(l))).length;
      const decoyHits = (q.decoys ?? []).filter((d) => d.lines.some((l) => marked.has(l))).length;
      const defectLines = new Set(q.defects.flatMap((d) => d.lines));
      const decoyLines = new Set((q.decoys ?? []).flatMap((d) => d.lines));
      // Lines that are neither defects nor decoys. One stray line is tolerated (a neighbor of a defect line).
      const noise = [...marked].filter((l) => !defectLines.has(l) && !decoyLines.has(l)).length;
      const falsePositives = decoyHits + Math.max(0, noise - 1);
      const ok = found === q.defects.length && falsePositives === 0;
      // Score = the lower of recall and precision (docs/CURRICULUM.md section 2).
      const recall = found / q.defects.length;
      const precision = found + falsePositives === 0 ? 0 : found / (found + falsePositives);
      const score = Math.min(recall, precision);
      return { correct: ok, score: ok ? 1 : Math.min(score, 0.99) };
    }
    case 'match': {
      const rr = r as Extract<Response, { type: 'match' }>;
      const right = q.pairs.filter((p) => rr.pairs[p.id] === p.right).length;
      return { correct: right === q.pairs.length, score: right / q.pairs.length };
    }
    case 'written': {
      const rr = r as Extract<Response, { type: 'written' }>;
      const met = q.rubric.filter((i) => rr.met.includes(i.id)).length;
      const hasText = rr.text.trim().split(/\s+/).length >= 5;
      const ok = hasText && met >= q.passCount;
      return { correct: ok, score: hasText ? met / q.rubric.length : 0 };
    }
    case 'drill': {
      const rr = r as Extract<Response, { type: 'drill' }>;
      const right = q.steps.filter((s, i) => s.options.find((o) => o.id === rr.choices[i])?.correct).length;
      const score = right / q.steps.length;
      // A drill passes when at most one step is wrong and the drill has 3 or more steps.
      const allowedMisses = q.steps.length >= 3 ? 1 : 0;
      return { correct: q.steps.length - right <= allowedMisses, score };
    }
  }
}
