import { useLiveQuery } from 'dexie-react-hooks';
import { LEVEL_NAMES } from '../../content/schema';
import { getLesson, planModule } from '../../content/registry';
import { nextLesson } from '../../engine/gating';
import { db } from '../../storage/db';
import { Band, TitleBlock } from '../components/Band';
import { Link } from '../components/Link';
import { plans, useDueCount, useMinuteClock, useProgress, useSetting } from '../hooks';

/** Home = the daily review. */
export function Home() {
  const now = useMinuteClock();
  const due = useDueCount(now);
  const progress = useProgress();
  const flagged = useLiveQuery(() => db.cards.where('flagged').equals(1).count(), []);
  const total = useLiveQuery(() => db.cards.count(), []);
  const [limit] = useSetting<number>('dailyLimit', 40);
  const [placementSeen, setPlacementSeen] = useSetting<boolean>('placementSeen', false);

  if (!progress || due === undefined) return <p className="muted">Loading.</p>;

  const next = nextLesson(plans, progress);
  const nextL = next ? getLesson(next.lessonId) : undefined;
  const nextM = next ? planModule(next.moduleId) : undefined;
  const authoredLessons = plans.filter((p) => p.authored).reduce((n, p) => n + p.lessons.length, 0);
  const done = [...progress.lessons.values()].filter((l) => l.status !== 'started').length;
  const fresh = progress.lessons.size === 0 && progress.exams.length === 0;

  return (
    <div className="screen">
      <Band kicker="Daily review" title="Today" numeral={due} />

      {fresh && !placementSeen && (
        <section className="panel" aria-labelledby="start-h">
          <h2 id="start-h">Select where to start</h2>
          <p>The placement test finds the modules that you already know. You can skip those modules. The test takes 20 to 90 minutes. You can stop at any time and keep the result.</p>
          <div className="actions">
            <Link className="btn-primary" to="/placement">
              Take the placement test
            </Link>
            <button type="button" className="btn-secondary" onClick={() => setPlacementSeen(true)}>
              Start at Level 1
            </button>
          </div>
        </section>
      )}

      <section className="panel" aria-labelledby="rev-h" data-tour="review">
        <h2 id="rev-h">Review</h2>
        <dl className="stats">
          <div>
            <dt>Due now</dt>
            <dd>{due}</dd>
          </div>
          <div>
            <dt>High-confidence errors</dt>
            <dd className={flagged ? 'is-error' : undefined}>{flagged ?? 0}</dd>
          </div>
          <div>
            <dt>Questions in review</dt>
            <dd>{total ?? 0}</dd>
          </div>
        </dl>
        {due > 0 ? (
          <>
            <p>
              The session mixes questions from different modules. It has up to {Math.min(due, limit)} questions{due > limit ? `. ${due - limit} more stay due for later` : ''}.
            </p>
            <Link className="btn-primary" to="/review">
              Start the review
            </Link>
          </>
        ) : (
          <p className="muted">No questions are due now. Complete a lesson to add questions to the review.</p>
        )}
      </section>

      <section className="panel" aria-labelledby="next-h" data-tour="next">
        <h2 id="next-h">Next lesson</h2>
        {next && nextL && nextM ? (
          <>
            <p className="meta">
              Level {nextM.level} · {LEVEL_NAMES[nextM.level]} · {nextM.id} {nextM.title}
            </p>
            <p className="lesson-ref">
              <span className="mono">{nextL.id}</span> {nextL.title}
            </p>
            <TitleBlock sheet={nextL.id} rev={progress.lessons.get(nextL.id)?.attempts ?? 0} level={nextM.level} />
            <p className="muted">{nextL.objectives[0]}</p>
            <Link className={due > 0 ? 'btn-secondary' : 'btn-primary'} to={`/lesson/${nextL.id}`}>
              Open the lesson
            </Link>
          </>
        ) : (
          <p className="muted">All open lessons are complete. See the course map for the level exam.</p>
        )}
        <p className="meta">
          {done} of {authoredLessons} available lessons complete.
        </p>
      </section>
    </div>
  );
}
