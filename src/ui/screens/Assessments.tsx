import { useMemo, useState } from 'react';
import { getModule, planByLevel } from '../../content/registry';
import { LEVEL_NAMES, type Level } from '../../content/schema';
import {
  buildLevelExam,
  PLACEMENT_FAILS_TO_STOP,
  placementItems,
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
          <li>Pass: 80% in total and 70% in each module.</li>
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
        {!result.passed && <p>Review the modules below 70%. Your daily review already contains their questions.</p>}
        <Link className="btn-primary" to="/course">
          Open the course map
        </Link>
      </div>
    );
  }

  const item = items[scored.length]!;
  const onDone = async (r: AnswerResult) => {
    await recordAnswer(db, { questionId: item.question.id, lessonId: item.lessonId, moduleId: item.moduleId, context: 'exam', correct: r.correct, score: r.score, confidence: r.confidence, ms: r.ms });
    const all = [...scored, { moduleId: item.moduleId, score: r.score, correct: r.correct, confidence: r.confidence }];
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
  item: number;
  failsInLevel: number;
  current: ScoredItem[];
  testedOut: string[];
  log: { moduleId: string; score: number; out: boolean }[];
  done: boolean;
}

export function Placement() {
  const [st, setSt] = useState<PlacementState | null>(null);
  const [saved, setSaved] = useState(false);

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
          <li>The test asks up to 4 questions per module, level by level.</li>
          <li>You test out of a module with 85% correct, when you were sure (Fairly sure or Certain) of each correct answer. A lucky guess does not count.</li>
          <li>The test stops a level after {PLACEMENT_FAILS_TO_STOP} modules that you do not test out of.</li>
          <li>Questions from tested-out modules still go into your review, at long intervals.</li>
        </ul>
        <button
          type="button"
          className="btn-primary"
          onClick={() => setSt({ level: 1, moduleIndex: 0, item: 0, failsInLevel: 0, current: [], testedOut: [], log: [], done: levelMods(1).length === 0 })}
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
    await saveExam(db, {
      kind: 'placement',
      level: final.level,
      at: Date.now(),
      score: final.log.length ? final.log.reduce((a, b) => a + b.score, 0) / final.log.length : 0,
      perModule: Object.fromEntries(final.log.map((l) => [l.moduleId, l.score])),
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
        {st.log.length === 0 ? (
          <p>No module content is available for the test yet.</p>
        ) : (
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
                  <td>{Math.round(l.score * 100)}%</td>
                  <td>{l.out ? '✓ Tested out' : 'Study this module'}</td>
                </tr>
              ))}
            </tbody>
          </table>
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

  const advance = (s: PlacementState): PlacementState => {
    // Module finished?
    if (s.item < items.length) return s;
    const out = testsOut(s.current);
    const score = s.current.length ? s.current.reduce((a, b) => a + b.score, 0) / s.current.length : 0;
    const log = [...s.log, { moduleId: mod.moduleId, score, out }];
    const testedOut = out ? [...s.testedOut, mod.moduleId] : s.testedOut;
    const fails = s.failsInLevel + (out ? 0 : 1);
    const base = { ...s, log, testedOut, current: [] as ScoredItem[], item: 0 };
    if (fails >= PLACEMENT_FAILS_TO_STOP) return { ...base, failsInLevel: fails, done: true };
    if (s.moduleIndex + 1 < mods.length) return { ...base, moduleIndex: s.moduleIndex + 1, failsInLevel: fails };
    // Level finished. Continue only if every module of the level was tested out.
    const levelOut = mods.every((m) => testedOut.includes(m.moduleId));
    const nextLevel = (s.level + 1) as Level;
    if (!levelOut || s.level === 4 || levelMods(nextLevel).length === 0) return { ...base, failsInLevel: fails, done: true };
    return { ...base, level: nextLevel, moduleIndex: 0, failsInLevel: 0 };
  };

  if (!item) {
    // A module without placement items: skip it.
    const s2 = advance({ ...st, item: items.length });
    if (s2 !== st) setTimeout(() => setSt(s2), 0);
    return <p className="muted">Loading.</p>;
  }

  const onDone = async (r: AnswerResult) => {
    await recordAnswer(db, { questionId: item.question.id, lessonId: item.lessonId, moduleId: item.moduleId, context: 'placement', correct: r.correct, score: r.score, confidence: r.confidence, ms: r.ms });
    const s = { ...st, item: st.item + 1, current: [...st.current, { moduleId: mod.moduleId, score: r.score, correct: r.correct, confidence: r.confidence }] };
    setSt(advance(s));
  };

  return (
    <div className="screen">
      <header className="screen__head screen__head--row">
        <p className="label">
          Placement · Level {st.level} · {mod.moduleId}
        </p>
        <p className="meta">
          Question {st.item + 1} of {items.length}
        </p>
      </header>
      <TermScope key={item.question.id}>
        <QuestionView question={item.question} onDone={onDone} continueLabel="Next" />
      </TermScope>
      <button type="button" className="btn-secondary" onClick={() => setSt({ ...st, done: true })}>
        Stop the test here
      </button>
    </div>
  );
}
