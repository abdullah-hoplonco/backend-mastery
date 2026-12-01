import { useEffect, useMemo, useState } from 'react';
import { getLesson, getTerm, lessonQuestions, moduleOfLesson, planModule } from '../../content/registry';
import type { Lesson, Level, Question } from '../../content/schema';
import { fadeStage, isLessonDone, isLessonOpen, lessonMastered, nextLesson, MASTERY_THRESHOLD } from '../../engine/gating';
import { db } from '../../storage/db';
import { completeLesson, ensureCards, recordAnswer, savePretestScore } from '../../storage/repo';
import { Blocks } from '../components/Blocks';
import { Band, TitleBlock, Track } from '../components/Band';
import { Link } from '../components/Link';
import { QuestionView, type AnswerResult } from '../components/QuestionView';
import { RichText, TermScope } from '../components/RichText';
import { navigate, plans, useProgress } from '../hooks';

type Part =
  | { kind: 'objectives' }
  | { kind: 'pretest' }
  | { kind: 'scenario' }
  | { kind: 'segment'; index: number }
  | { kind: 'worked' }
  | { kind: 'failures' }
  | { kind: 'drill' }
  | { kind: 'retrieval' }
  | { kind: 'summary' };

function partsOf(l: Lesson): Part[] {
  if (l.format === 'capstone') {
    // Brief → review → debrief (model answer) → recall → result.
    return [
      { kind: 'objectives' },
      ...(l.pretest.length > 0 ? [{ kind: 'pretest' as const }] : []),
      { kind: 'scenario' },
      ...l.segments.map((_, index) => ({ kind: 'segment' as const, index })),
      { kind: 'drill' },
      { kind: 'worked' },
      ...(l.failureModes.length > 0 ? [{ kind: 'failures' as const }] : []),
      { kind: 'retrieval' },
      { kind: 'summary' },
    ];
  }
  return [
    { kind: 'objectives' },
    { kind: 'pretest' },
    { kind: 'scenario' },
    ...l.segments.map((_, index) => ({ kind: 'segment' as const, index })),
    { kind: 'worked' },
    { kind: 'failures' },
    { kind: 'drill' },
    { kind: 'retrieval' },
    { kind: 'summary' },
  ];
}

function partName(l: Lesson, p: Part): string {
  switch (p.kind) {
    case 'objectives':
      return 'Objectives';
    case 'pretest':
      return 'Pretest';
    case 'scenario':
      return l.format === 'capstone' ? 'Brief' : 'Scenario';
    case 'segment':
      return l.segments[p.index]!.heading;
    case 'worked':
      return l.format === 'capstone' ? 'Debrief: model answer' : 'Worked example';
    case 'failures':
      return 'Failure modes';
    case 'drill':
      return l.format === 'capstone' ? 'Review' : 'Agent review';
    case 'retrieval':
      return 'Recall';
    case 'summary':
      return 'Result and checklist';
  }
}

export function LessonPlayer({ lessonId }: { lessonId: string }) {
  const lesson = getLesson(lessonId);
  const moduleId = moduleOfLesson(lessonId);
  const plan = moduleId ? planModule(moduleId) : undefined;
  const progress = useProgress();

  if (!lesson || !plan || !moduleId) {
    return (
      <div className="screen">
        <h1>Lesson not found</h1>
        <Link to="/course">Open the course map</Link>
      </div>
    );
  }
  if (!progress) return <p className="muted">Loading.</p>;
  if (!isLessonOpen(plan, lessonId, plans, progress) && !isLessonDone(progress, lessonId)) {
    return (
      <div className="screen">
        <p className="label">{lesson.id}</p>
        <h1>{lesson.title}</h1>
        <p>This lesson is locked. Master the previous lesson first.</p>
        <Link className="btn-secondary" to="/course">
          Open the course map
        </Link>
      </div>
    );
  }
  const pretestScore = progress.lessons.get(lessonId)?.pretestScore ?? null;
  return (
    <TermScope key={lessonId}>
      <Player lesson={lesson} moduleId={moduleId} level={plan.level} rev={progress.lessons.get(lessonId)?.attempts ?? 0} stage={fadeStage(plan, progress, pretestScore)} />
    </TermScope>
  );
}

function Player({ lesson, moduleId, level, rev, stage }: { lesson: Lesson; moduleId: string; level: Level; rev: number; stage: 0 | 1 | 2 }) {
  const parts = useMemo(() => partsOf(lesson), [lesson]);
  const [i, setI] = useState(0);
  const [maxSeen, setMaxSeen] = useState(0);
  const [pre, setPre] = useState<AnswerResult[]>([]);
  const [ret, setRet] = useState<AnswerResult[]>([]);
  const [drillDone, setDrillDone] = useState(false);
  const [finalScore, setFinalScore] = useState<number | null>(null);
  // Fade stage is fixed for the visit, so the worked example does not change while the learner reads it.
  const [fixedStage] = useState(stage);
  const part = parts[i]!;

  useEffect(() => {
    document.getElementById('lesson-part')?.focus({ preventScroll: true });
  }, [i]);

  const go = (n: number) => {
    setI(n);
    setMaxSeen((m) => Math.max(m, n));
    window.scrollTo(0, 0);
  };
  const next = () => go(Math.min(parts.length - 1, i + 1));

  const answer = async (q: Question, r: AnswerResult, context: 'pretest' | 'lesson') => {
    await recordAnswer(db, { questionId: q.id, lessonId: lesson.id, moduleId, context, correct: r.correct, score: r.score, confidence: r.confidence, ms: r.ms });
  };

  const finish = async (results: AnswerResult[]) => {
    const score = results.reduce((a, b) => a + b.score, 0) / results.length;
    await ensureCards(
      db,
      lessonQuestions(lesson).map((q) => ({ questionId: q.id, lessonId: lesson.id, moduleId })),
    );
    await completeLesson(db, lesson.id, moduleId, score);
    setFinalScore(score);
    next();
  };

  const canProceed = part.kind === 'pretest' ? pre.length >= lesson.pretest.length : part.kind === 'drill' ? drillDone : part.kind === 'retrieval' ? false : true;

  return (
    <div className="screen lesson">
      <Band
        kicker={
          <>
            <span className="mono">{lesson.id}</span> · {moduleId} · {lesson.minutes} min
          </>
        }
        title={lesson.title}
        numeral={i + 1}
        level={level}
      >
        <Track className="track--lesson" total={parts.length} current={i} done={(k) => k <= maxSeen && k !== i} levels={parts.map(() => level)} />
      </Band>

      <nav className="rail" aria-label="Lesson parts">
        <ol>
          {parts.map((p, k) => (
            <li key={k} className={k === i ? 'is-current' : k <= maxSeen ? 'is-seen' : ''}>
              <button type="button" onClick={() => go(k)} disabled={k > maxSeen || k === i} aria-current={k === i ? 'step' : undefined}>
                <span className="rail__n">{k + 1}</span>
                <span className="rail__name">{partName(lesson, p)}</span>
              </button>
            </li>
          ))}
        </ol>
      </nav>

      <section className="part" id="lesson-part" tabIndex={-1} aria-label={partName(lesson, part)}>
        <h2 className="part__title">{partName(lesson, part)}</h2>
        <TitleBlock sheet={lesson.id} rev={rev} level={level} />

        {part.kind === 'objectives' && (
          <>
            <p>After this lesson, you can:</p>
            <ol>
              {lesson.objectives.map((o, k) => (
                <li key={k}>
                  <RichText text={o} />
                </li>
              ))}
            </ol>
          </>
        )}

        {part.kind === 'pretest' && (
          <>
            <p className="muted">Answer before the lesson. A wrong answer is normal here. The attempt prepares you to learn the topic. Pretest answers do not affect mastery.</p>
            {pre.length < lesson.pretest.length ? (
              <>
                <p className="meta">
                  Question {pre.length + 1} of {lesson.pretest.length}
                </p>
                <QuestionView
                  question={lesson.pretest[pre.length]!}
                  continueLabel={pre.length + 1 < lesson.pretest.length ? 'Next question' : 'Finish the pretest'}
                  onDone={async (r) => {
                    const q = lesson.pretest[pre.length]!;
                    await answer(q, r, 'pretest');
                    const all = [...pre, r];
                    setPre(all);
                    if (all.length === lesson.pretest.length) {
                      await savePretestScore(db, lesson.id, moduleId, all.filter((x) => x.correct).length / all.length);
                    }
                  }}
                />
              </>
            ) : (
              <p>
                Pretest complete: {pre.filter((x) => x.correct).length} of {pre.length} correct. The lesson teaches each point.
              </p>
            )}
          </>
        )}

        {part.kind === 'scenario' && <Blocks blocks={lesson.scenario} />}

        {part.kind === 'segment' && <Blocks blocks={lesson.segments[part.index]!.blocks} />}

        {part.kind === 'worked' && <Worked lesson={lesson} stage={fixedStage} />}

        {part.kind === 'failures' && (
          <div className="failures">
            {lesson.failureModes.map((f, k) => (
              <article key={k} className="failure">
                <h3>{f.title}</h3>
                <dl>
                  <dt>What breaks</dt>
                  <dd>
                    <RichText text={f.symptom} />
                  </dd>
                  <dt>How it shows</dt>
                  <dd>
                    <RichText text={f.signals} />
                  </dd>
                  <dt>Fix</dt>
                  <dd>
                    <RichText text={f.fix} />
                  </dd>
                </dl>
              </article>
            ))}
          </div>
        )}

        {part.kind === 'drill' &&
          (drillDone ? (
            <p>Agent review complete. The question is now in your review queue.</p>
          ) : (
            <QuestionView
              question={lesson.drill}
              continueLabel="Continue"
              onDone={async (r) => {
                await answer(lesson.drill, r, 'lesson');
                setDrillDone(true);
              }}
            />
          ))}

        {part.kind === 'retrieval' && (
          <>
            <p className="muted">Answer from memory. Do not look back. Mastery needs {Math.round(MASTERY_THRESHOLD * 100)}% on these questions.</p>
            <p className="meta">
              Question {Math.min(ret.length + 1, lesson.retrieval.length)} of {lesson.retrieval.length}
            </p>
            {ret.length < lesson.retrieval.length && <QuestionView
              question={lesson.retrieval[ret.length]!}
              continueLabel={ret.length + 1 < lesson.retrieval.length ? 'Next question' : 'See the result'}
              onDone={async (r) => {
                const q = lesson.retrieval[ret.length]!;
                await answer(q, r, 'lesson');
                const all = [...ret, r];
                setRet(all);
                if (all.length === lesson.retrieval.length) await finish(all);
              }}
            />}
          </>
        )}

        {part.kind === 'summary' && <Summary lesson={lesson} score={finalScore} retry={() => {
          setRet([]);
          setFinalScore(null);
          go(parts.findIndex((p) => p.kind === 'retrieval'));
        }} />}
      </section>

      {part.kind !== 'summary' && part.kind !== 'retrieval' && (
        <div className="part__nav">
          {i > 0 && (
            <button type="button" className="btn-secondary" onClick={() => go(i - 1)}>
              Back
            </button>
          )}
          <button type="button" className="btn-primary" onClick={next} disabled={!canProceed}>
            Continue
          </button>
        </div>
      )}
    </div>
  );
}

function Worked({ lesson, stage }: { lesson: Lesson; stage: 0 | 1 | 2 }) {
  const w = lesson.worked;
  const hidden = (fade: number) => fade > 0 && fade <= stage;
  const hiddenCount = w.steps.filter((s) => hidden(s.fade)).length;
  const [shown, setShown] = useState<Set<number>>(new Set());
  return (
    <>
      <h3>{w.title}</h3>
      {hiddenCount > 0 && (
        <p className="notice notice--note">
          <span className="notice__label">NOTE</span>
          <span className="notice__text">Your progress in this module is good. {hiddenCount} steps are hidden. Do each hidden step yourself, then compare.</span>
        </p>
      )}
      <Blocks blocks={w.problem} />
      <ol className="worked">
        {w.steps.map((s, k) =>
          hidden(s.fade) && !shown.has(k) ? (
            <li key={k} className="worked__step worked__step--faded">
              <span className="label">Your step</span>
              <span>Do this step yourself.</span>
              <button type="button" className="btn-secondary" onClick={() => setShown(new Set([...shown, k]))}>
                Show the step
              </button>
            </li>
          ) : (
            <li key={k} className="worked__step">
              <RichText text={s.text} />
            </li>
          ),
        )}
      </ol>
      <p className="worked__result">
        <span className="label">Result</span> <RichText text={w.result} />
      </p>
    </>
  );
}

function Summary({ lesson, score, retry }: { lesson: Lesson; score: number | null; retry: () => void }) {
  const progress = useProgress();
  const mastered = score !== null && lessonMastered(score);
  const nxt = progress ? nextLesson(plans, progress) : null;
  return (
    <>
      {score !== null && (
        <div className={`feedback ${mastered ? 'feedback--ok' : 'feedback--bad'}`}>
          <p className={`status ${mastered ? 'status--ok' : 'status--bad'}`} role="status">
            {mastered ? '✓ Lesson mastered' : '✗ Not yet mastered'} · recall score {Math.round(score * 100)}%
          </p>
          {!mastered && <p>Read the segments again, then do the recall questions again. The questions also stay in your daily review.</p>}
        </div>
      )}
      <h3>Lead checklist</h3>
      <p className="muted">Use these checks when you review agent output on this topic.</p>
      <ul className="checklist">
        {lesson.checklist.map((c, k) => (
          <li key={k}>
            <RichText text={c} />
          </li>
        ))}
      </ul>
      {lesson.glossary.length > 0 && (
        <>
          <h3>Glossary terms in this lesson</h3>
          <dl className="glossary glossary--compact">
            {lesson.glossary.map((id) => {
              const t = getTerm(id);
              return t ? (
                <div key={id}>
                  <dt>{t.term}</dt>
                  <dd>
                    <RichText text={t.definition} />
                  </dd>
                </div>
              ) : null;
            })}
          </dl>
        </>
      )}
      <div className="part__nav">
        {!mastered && score !== null && (
          <button type="button" className="btn-primary" onClick={retry}>
            Do the recall questions again
          </button>
        )}
        {mastered && nxt && nxt.lessonId !== lesson.id && (
          <button type="button" className="btn-primary" onClick={() => navigate(`/lesson/${nxt.lessonId}`)}>
            Next lesson: {nxt.lessonId}
          </button>
        )}
        <Link className="btn-secondary" to="/">
          Back to today
        </Link>
      </div>
    </>
  );
}
