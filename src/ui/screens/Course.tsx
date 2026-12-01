import type { CSSProperties } from 'react';
import { LEVEL_NAMES, type Level } from '../../content/schema';
import { planByLevel } from '../../content/registry';
import {
  isLessonDone,
  isLessonOpen,
  isLevelExamPassed,
  isLevelOpen,
  isModuleComplete,
  isModuleOpen,
  levelExamAvailability,
  type ProgressState,
} from '../../engine/gating';
import { Band } from '../components/Band';
import { Link } from '../components/Link';
import { plans, useMinuteClock, useProgress } from '../hooks';

const LEVELS: Level[] = [1, 2, 3, 4];

export function Course() {
  const progress = useProgress();
  const now = useMinuteClock();
  if (!progress) return <p className="muted">Loading.</p>;
  // The current level: the first open level whose exam is not passed yet.
  const current = LEVELS.find((lv) => isLevelOpen(lv, plans, progress) && !isLevelExamPassed(lv, progress)) ?? 4;

  return (
    <div className="screen">
      <Band kicker="Course map" title="Backend and cloud, to lead level" numeral={current} level={current} />
      <p className="muted">
        A lesson opens when you master the lesson before it (80% on its recall questions). A level opens when you pass the exam of the level before it.{' '}
        <Link to="/placement">Take the placement test</Link> to skip modules that you know.
      </p>
      <div className="course-map">
        {LEVELS.map((lv) => (
          <LevelSection key={lv} level={lv} progress={progress} now={now} current={lv === current} />
        ))}
      </div>
    </div>
  );
}

function LevelSection({ level, progress, now, current }: { level: Level; progress: ProgressState; now: number; current: boolean }) {
  const mods = planByLevel(level);
  const open = isLevelOpen(level, plans, progress);
  const exam = levelExamAvailability(level, plans, progress, now);
  const passed = isLevelExamPassed(level, progress);
  const lessonCount = mods.reduce((n, m) => n + m.lessons.length, 0);
  return (
    <section
      className={`level line${current ? ' is-current' : ''}${open ? '' : ' is-locked'}${passed ? ' is-passed' : ''}`}
      data-level={level}
      style={{ '--line': `var(--l${level})` } as CSSProperties}
      aria-labelledby={`lv-${level}`}
      data-tour={level === 1 ? 'levels' : undefined}
    >
      <header className="level__head">
        <h2 id={`lv-${level}`}>
          Level {level} · {LEVEL_NAMES[level]}
        </h2>
        <span className="meta">
          {mods.length} modules · {lessonCount} lessons · {passed ? '✓ exam passed' : open ? 'open' : 'locked'}
        </span>
      </header>
      <ol className="line__stations">
        {mods.map((m) => {
          const mOpen = isModuleOpen(m, plans, progress);
          const complete = isModuleComplete(m, progress);
          const doneCount = m.lessons.filter((l) => isLessonDone(progress, l.id)).length;
          const status = !m.authored ? 'In preparation' : complete ? '✓ Complete' : mOpen ? `${doneCount} of ${m.lessons.length}` : 'Locked';
          const station = complete ? ' is-done' : mOpen && m.authored ? ' is-current' : ' is-locked';
          return (
            <li key={m.id} className={`station${station}`}>
              <details className={`module${m.authored ? '' : ' module--planned'}`} open={mOpen && !complete}>
                <summary>
                  <span className="module__id mono">{m.id}</span>
                  <span className="module__title">{m.title}</span>
                  <span className="module__status">{status}</span>
                </summary>
                <p className="module__outcome">{m.outcome}</p>
                {m.prerequisites.length > 0 && <p className="meta">Needs: {m.prerequisites.join(', ')}</p>}
                <ol className="lessons">
                  {m.lessons.map((l) => {
                    const lOpen = m.authored && isLessonOpen(m, l.id, plans, progress);
                    const lDone = isLessonDone(progress, l.id);
                    const st = progress.lessons.get(l.id)?.status;
                    const mark = lDone ? (st === 'tested-out' ? 'Tested out' : '✓ Mastered') : lOpen ? 'Open' : '';
                    return (
                      <li key={l.id} className={`lesson-row${lOpen || lDone ? '' : ' is-locked'}`}>
                        <span className="mono lesson-row__id">{l.id}</span>
                        <span className="lesson-row__body">
                          {lOpen || lDone ? <Link to={`/lesson/${l.id}`}>{l.title}</Link> : <span>{l.title}</span>}
                          <span className="lesson-row__obj">{l.objective}</span>
                        </span>
                        <span className="lesson-row__mark">{mark}</span>
                      </li>
                    );
                  })}
                </ol>
              </details>
            </li>
          );
        })}
      </ol>
      <div className={`level__exam interchange ${passed ? 'is-passed' : exam.open ? 'is-open' : 'is-locked'}`}>
        <span>
          <strong>Level {level} exam.</strong>{' '}
          {passed
            ? 'Passed.'
            : exam.open
              ? 'Open. Pass mark: 80% in total and 70% in each module.'
              : exam.reason === 'retake-wait'
                ? `You can take it again after ${new Date(exam.until ?? 0).toLocaleString()}.`
                : exam.reason === 'modules-incomplete'
                  ? 'Opens when all available modules of this level are complete.'
                  : exam.reason === 'no-content'
                    ? 'The modules of this level are in preparation.'
                    : 'Locked.'}
        </span>
        {exam.open && !passed && (
          <Link className="btn-primary" to={`/exam/${level}`}>
            Start the exam
          </Link>
        )}
      </div>
    </section>
  );
}
