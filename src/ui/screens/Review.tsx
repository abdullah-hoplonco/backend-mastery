import { useEffect, useState } from 'react';
import { getQuestion } from '../../content/registry';
import { buildQueue, requeue } from '../../engine/queue';
import type { StoredCard } from '../../engine/scheduler';
import { db } from '../../storage/db';
import { getSetting, recordAnswer } from '../../storage/repo';
import { Link } from '../components/Link';
import { QuestionView, type AnswerResult } from '../components/QuestionView';
import { TermScope } from '../components/RichText';

interface Item {
  card: StoredCard;
  retry: boolean;
}

export function Review() {
  const [queue, setQueue] = useState<Item[] | null>(null);
  const [stats, setStats] = useState({ answered: 0, correct: 0, flagged: 0 });

  useEffect(() => {
    let live = true;
    (async () => {
      const limit = await getSetting(db, 'dailyLimit', 40);
      const cards = await db.cards.toArray();
      // Skip cards whose question no longer exists in the content.
      const q = buildQueue(cards.filter((c) => getQuestion(c.questionId)), Date.now(), limit);
      if (live) setQueue(q.map((card) => ({ card, retry: false })));
    })();
    return () => {
      live = false;
    };
  }, []);

  if (!queue) return <p className="muted">Loading.</p>;

  const current = queue[0];
  if (!current) {
    return (
      <div className="screen">
        <header className="screen__head">
          <p className="label">Review</p>
          <h1>{stats.answered ? 'Session complete' : 'Nothing is due'}</h1>
        </header>
        {stats.answered > 0 && (
          <dl className="stats">
            <div>
              <dt>Answered</dt>
              <dd>{stats.answered}</dd>
            </div>
            <div>
              <dt>Correct</dt>
              <dd>{stats.correct}</dd>
            </div>
            <div>
              <dt>High-confidence errors</dt>
              <dd className={stats.flagged ? 'is-error' : undefined}>{stats.flagged}</dd>
            </div>
          </dl>
        )}
        <Link className="btn-primary" to="/">
          Back to today
        </Link>
      </div>
    );
  }

  const q = getQuestion(current.card.questionId)!;

  const onDone = async (r: AnswerResult) => {
    // A retry in the same session gives practice but does not reschedule the card again.
    let hce = false;
    if (!current.retry) {
      const out = await recordAnswer(db, {
        questionId: q.id,
        lessonId: current.card.lessonId,
        moduleId: current.card.moduleId,
        context: 'review',
        correct: r.correct,
        score: r.score,
        confidence: r.confidence,
        ms: r.ms,
      });
      hce = out.highConfidenceError;
    }
    setStats((s) => ({ answered: s.answered + (current.retry ? 0 : 1), correct: s.correct + (r.correct && !current.retry ? 1 : 0), flagged: s.flagged + (hce ? 1 : 0) }));
    const rest = queue.slice(1);
    setQueue(!r.correct && !current.retry ? requeue(rest, { card: current.card, retry: true }) : rest);
  };

  return (
    <div className="screen">
      <header className="screen__head screen__head--row">
        <p className="label">Review · {current.card.moduleId}</p>
        <p className="meta" aria-live="polite">
          {queue.length} left{current.retry ? ' · second try' : ''}
        </p>
      </header>
      <TermScope key={q.id}>
        <QuestionView question={q} onDone={onDone} continueLabel={queue.length > 1 ? 'Next question' : 'Finish'} />
      </TermScope>
    </div>
  );
}
