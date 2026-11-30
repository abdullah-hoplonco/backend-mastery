import { useMemo, useState } from 'react';
import { getModule, planByLevel, planModule } from '../../content/registry';
import { LEVEL_NAMES, type Level } from '../../content/schema';
import {
  blockedByFailure,
  buildLevelExam,
  PLACEMENT_TIME_CAP_MS,
  placementItems,
  probeDecision,
  scoreExam,
  testsOut,
  type ExamItem,
  type ModuleLessons,
  type ScoredItem,
} from '../../engine/assessment';
import { levelExamAvailability } from '../../engine/gating';
import { db } from '../../storage/db';
import { markTestedOut, recordAnswer, saveExam, setSetting } from '../../storage/repo';
import { Link } from '../components/Link';
import { QuestionView, type AnswerResult } from '../components/QuestionView';
import { TermScope } from '../components/RichText';
import { plans, useProgress } from '../hooks';

const PROOF_NAMES: Record<string, string> = {
  a: 'a · Predict',
  b: 'b · Review',
  c: 'c · Decide and specify',
  d: 'd · Estimate',
  e: 'e · Operate',
};

function authoredModules(level: Level): ModuleLessons[] {
  return planByLevel(level)
    .filter((p) => p.authored)
    .map((p) => ({ moduleId: p.id, lessons: getModule(p.id)!.lessons }));
}

/* ------------------------------------------------------------------ */
/* Level exam                                                          */
/* ------------------------------------------------------------------ */

export function LevelExam({ level }: { level: Level }) {
  const progress = useProgress();
  if (!progress) return <p className="muted">Loading.</p>;
  const avail = levelExamAvailability(level, plans, progress, Date.now());
  const attempt = progress.exams.filter((e) => e.kind === 'level' && e.level === level).length;
  if (!avail.open) {
    return (
      <div className="screen">
        <h1>Level {level} exam</h1>
        <p>The exam is not open. Complete all available modules of the level first.</p>
        <Link to="/course">Open the course map</Link>
      </div>
    );
  }
  return <ExamRunner level={level} attempt={attempt} />;
}

function ExamRunner({ level, attempt }: { level: Level; attempt: number }) {
  const items = useMemo(() => buildLevelExam(authoredModules(level), attempt), [level, attempt]);
  const [started, setStarted] = useState(false);
  const [scored, setScored] = useState<ScoredItem[]>([]);
  const [result, setResult] = useState<ReturnType<typeof scoreExam> | null>(null);

  if (!started) {
    return (
      <div className="screen">
        <header className="screen__head">
          <p className="label">Level exam</p>
          <h1>
            Level {level} · {LEVEL_NAMES[level]}
          </h1>
        </header>
        <ul>
          <li>The exam has {items.length} questions from all modules of the level, in mixed order.</li>
          <li>It includes agent-review drills and failure drills.</li>
          <li>It has one agent output with no defect. For that item, the correct decision is to approve it.</li>
          <li>Pass: 80% in total, 70% in each module, and 70% in each proof (predict, review, decide, estimate, operate).</li>
          <li>If you do not pass, you can take the exam again after 48 hours, with different questions.</li>
        </ul>
        <div className="notice notice--caution">
          <span className="notice__label">CAUTION</span>
          <span className="notice__text">If you leave the exam before the end, the app does not save a result. You must start again.</span>
        </div>
        <button type="button" className="btn-primary" onClick={() => setStarted(true)}>
          Start the exam
        </button>
      </div>
    );
  }

  if (result) {
    return (
      <div className="screen">
        <header className="screen__head">
          <p className="label">Level {level} exam</p>
          <h1>{result.passed ? 'Passed' : 'Not passed'}</h1>
        </header>
        <p className={`status ${result.passed ? 'status--ok' : 'status--bad'}`}>
          {result.passed ? '✓' : '✗'} Total score {Math.round(result.score * 100)}%
        </p>
        <table>
          <thead>
            <tr>
              <th scope="col">Module</th>
              <th scope="col">Score</th>
              <th scope="col">Minimum</th>
            </tr>
          </thead>
          <tbody>
            {Object.entries(result.perModule).map(([m, s]) => (
              <tr key={m}>
                <th scope="row" className="mono">
                  {m}
                </th>
                <td className={s < 0.7 ? 'is-error' : undefined}>{Math.round(s * 100)}%</td>
                <td>70%</td>
              </tr>
            ))}
          </tbody>
        </table>
        {Object.keys(result.perProof).length > 0 && (
          <table>
            <thead>
              <tr>
                <th scope="col">Proof</th>
                <th scope="col">Score</th>
                <th scope="col">Minimum</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(result.perProof)
                .sort(([a], [b]) => a.localeCompare(b))
                .map(([p, s]) => (
                  <tr key={p}>
                    <th scope="row">{PROOF_NAMES[p] ?? p}</th>
                    <td className={s < 0.7 ? 'is-error' : undefined}>{Math.round(s * 100)}%</td>
                    <td>70%</td>
                  </tr>
                ))}
            </tbody>
          </table>
        )}
        {!result.passed && <p>Review the modules and proofs below 70%. Your daily review already contains their questions.</p>}
        <Link className="btn-primary" to="/course">
          Open the course map
        </Link>
      </div>
    );
  }

  const item = items[scored.length]!;
  const onDone = async (r: AnswerResult) => {
    await recordAnswer(db, { questionId: item.question.id, lessonId: item.lessonId, moduleId: item.moduleId, context: 'exam', correct: r.correct, score: r.score, confidence: r.confidence, ms: r.ms });
    const all = [...scored, { moduleId: item.moduleId, score: r.score, correct: r.correct, confidence: r.confidence, proofs: item.question.proofs ?? [] }];
    setScored(all);
    if (all.length === items.length) {
      const res = scoreExam(all);
      await saveExam(db, { kind: 'level', level, at: Date.now(), score: res.score, perModule: res.perModule, passed: res.passed });
      setResult(res);
    }
  };

  return (
    <div className="screen">
      <header className="screen__head screen__head--row">
        <p className="label">
          Level {level} exam · {item.moduleId}
        </p>
        <p className="meta">
          {scored.length + 1} of {items.length}
        </p>
      </header>
      <TermScope key={item.question.id}>
        <QuestionView question={item.question} onDone={onDone} continueLabel={scored.length + 1 < items.length ? 'Next question' : 'See the result'} />
      </TermScope>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Placement test                                                       */
/* ------------------------------------------------------------------ */

interface PlacementState {
  level: Level;
  moduleIndex: number;
  /** Index into the module's items. 0 = the probe; 1.. = follow-up items. */
  item: number;
  current: ScoredItem[];
  testedOut: string[];
  failed: string[];
  log: { moduleId: string; score: number; result: 'out' | 'study' | 'skipped' }[];
  startedAt: number;
  done: boolean;
  /** Why the test stopped early, if it did. */
  stopped?: 'time' | 'learner';
}

const RESULT_TEXT = { out: 'Tested out', study: 'Study this module', skipped: 'Not tested: it depends on a module to study' } as const;

export function Placement() {
  const [st, setSt] = useState<PlacementState | null>(null);
  const [saved, setSaved] = useState(false);
  const prereqs = useMemo(() => new Map(plans.map((p) => [p.id, p.prerequisites])), []);

  const levelMods = (lv: Level) => authoredModules(lv);
  const itemsFor = (m: ModuleLessons): ExamItem[] => placementItems(m);

  if (!st) {
    return (
      <div className="screen">
        <header className="screen__head">
          <p className="label">Placement test</p>
          <h1>Find what you already know</h1>
        </header>
        <ul>
          <li>The test starts with one question per module, level by level.</li>
          <li>A correct answer that you are sure of (Fairly sure or Certain) tests you out of the module.</li>
          <li>A wrong answer that you were not sure of ends the module. There is no penalty.</li>
          <li>In the other cases, the test asks up to 3 more questions. You test out when you answer them all correctly and with confidence.</li>
          <li>When you must study a module, the test skips the modules that depend on it. The other modules of the level continue.</li>
          <li>The next level starts only when you test out of every module of the level. The test stops after {Math.round(PLACEMENT_TIME_CAP_MS / 60_000)} minutes.</li>
          <li>Questions from tested-out modules still go into your review, at long intervals.</li>
        </ul>
        <button
          type="button"
          className="btn-primary"
          onClick={() => setSt({ level: 1, moduleIndex: 0, item: 0, current: [], testedOut: [], failed: [], log: [], startedAt: Date.now(), done: levelMods(1).length === 0 })}
        >
          Start the placement test
        </button>
      </div>
    );
  }

  const finish = async (final: PlacementState) => {
    if (saved) return;
    setSaved(true);
    const lessons = final.testedOut.flatMap((mid) => (getModule(mid)?.lessons ?? []).map((l) => ({ lessonId: l.id, moduleId: mid })));
    await markTestedOut(db, lessons);
    const tested = final.log.filter((l) => l.result !== 'skipped');
    await saveExam(db, {
      kind: 'placement',
      level: final.level,
      at: Date.now(),
      score: tested.length ? tested.reduce((a, b) => a + b.score, 0) / tested.length : 0,
      perModule: Object.fromEntries(tested.map((l) => [l.moduleId, l.score])),
      passed: final.testedOut.length > 0,
      testedOut: final.testedOut,
    });
    await setSetting(db, 'placementSeen', true);
  };

  if (st.done) {
    if (!saved) void finish(st);
    return (
      <div className="screen">
        <header className="screen__head">
          <p className="label">Placement test</p>
          <h1>Result</h1>
        </header>
        {st.stopped === 'time' && <p className="notice notice--caution">The test reached the time limit. The modules that it did not test open in the normal order.</p>}
        {st.log.length === 0 ? (
          <p>No module content is available for the test yet.</p>
        ) : (
          <>
            <p>
              You tested out of {st.testedOut.length} of {st.log.length} modules.
            </p>
            <table>
              <thead>
                <tr>
                  <th scope="col">Module</th>
                  <th scope="col">Score</th>
                  <th scope="col">Result</th>
                </tr>
              </thead>
              <tbody>
                {st.log.map((l) => (
                  <tr key={l.moduleId}>
                    <th scope="row" className="mono">
                      {l.moduleId}
                    </th>
                    <td>{l.result === 'skipped' ? '—' : `${Math.round(l.score * 100)}%`}</td>
                    <td>{RESULT_TEXT[l.result]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}
        <Link className="btn-primary" to="/course">
          Open the course map
        </Link>
      </div>
    );
  }

  const mods = levelMods(st.level);
  const mod = mods[st.moduleIndex]!;
  const items = itemsFor(mod);
  const item = items[st.item];

  /** Close the current module with a result and move to the next module, level, or the end. */
  const closeModule = (s: PlacementState, result: 'out' | 'study' | 'skipped'): PlacementState => {
    const score = s.current.length ? s.current.reduce((a, b) => a + b.score, 0) / s.current.length : 0;
    const log = [...s.log, { moduleId: mod.moduleId, score, result }];
    const testedOut = result === 'out' ? [...s.testedOut, mod.moduleId] : s.testedOut;
    const failed = result === 'out' ? s.failed : [...s.failed, mod.moduleId];
    let next: PlacementState = { ...s, log, testedOut, failed, current: [], item: 0 };
    if (Date.now() - s.startedAt > PLACEMENT_TIME_CAP_MS) return { ...next, done: true, stopped: 'time' };
    // Next module in this level. Skip the modules that depend on a failed module.
    let k = s.moduleIndex + 1;
    while (k < mods.length && blockedByFailure(mods[k]!.moduleId, failed, prereqs)) {
      next = { ...next, log: [...next.log, { moduleId: mods[k]!.moduleId, score: 0, result: 'skipped' }], failed: [...next.failed, mods[k]!.moduleId] };
      k++;
    }
    if (k < mods.length) return { ...next, moduleIndex: k };
    // Level finished. Continue only if every module of the level was tested out.
    const levelOut = mods.every((m) => testedOut.includes(m.moduleId));
    const nextLevel = (s.level + 1) as Level;
    if (!levelOut || s.level === 4 || levelMods(nextLevel).length === 0) return { ...next, done: true };
    return { ...next, level: nextLevel, moduleIndex: 0 };
  };

  if (!item) {
    // A module without placement items: it cannot test out.
    setTimeout(() => setSt(closeModule(st, 'study')), 0);
    return <p className="muted">Loading.</p>;
  }

  const onDone = async (r: AnswerResult) => {
    await recordAnswer(db, { questionId: item.question.id, lessonId: item.lessonId, moduleId: item.moduleId, context: 'placement', correct: r.correct, score: r.score, confidence: r.confidence, ms: r.ms });
    const scored = { moduleId: mod.moduleId, score: r.score, correct: r.correct, confidence: r.confidence };
    const s = { ...st, current: [...st.current, scored] };
    if (st.item === 0) {
      const d = probeDecision(scored);
      if (d === 'out') return setSt(closeModule(s, 'out'));
      if (d === 'fail' || items.length < 2) return setSt(closeModule(s, 'study'));
      return setSt({ ...s, item: 1 });
    }
    if (st.item + 1 < items.length) return setSt({ ...s, item: st.item + 1 });
    // Follow-up items finished: all of them must pass the test-out rule.
    return setSt(closeModule(s, testsOut(s.current.slice(1)) ? 'out' : 'study'));
  };

  const followUp = st.item > 0;
  const testedCount = st.log.filter((l) => l.result !== 'skipped').length;

  return (
    <div className="screen">
      <header className="screen__head screen__head--row">
        <p className="label">
          Placement · Level {st.level} · {mod.moduleId} {planModule(mod.moduleId)?.title ?? ''}
        </p>
        <p className="meta">
          {followUp ? `Follow-up question ${st.item} of ${items.length - 1}` : 'First question'} · {testedCount} modules done
        </p>
      </header>
      <TermScope key={item.question.id}>
        <QuestionView question={item.question} onDone={onDone} continueLabel="Next" />
      </TermScope>
      <button type="button" className="btn-secondary" onClick={() => setSt({ ...st, done: true, stopped: 'learner' })}>
        Stop the test here
      </button>
    </div>
  );
}
