import { useEffect, useState } from 'react';
import { getQuestion, planModule } from '../../content/registry';
import type { Level } from '../../content/schema';
import { buildQueue, requeue } from '../../engine/queue';
import type { StoredCard } from '../../engine/scheduler';
import { db } from '../../storage/db';
import { getSetting, recordAnswer } from '../../storage/repo';
import { Band, Track } from '../components/Band';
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
  /** Level of each item already done in this session (retries included), for the progress track. */
  const [doneLevels, setDoneLevels] = useState<(Level | undefined)[]>([]);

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
        <Band kicker="Review" title={stats.answered ? 'Session complete' : 'Nothing is due'} numeral={stats.answered || undefined} />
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
  const level = planModule(current.card.moduleId)?.level;
  const position = doneLevels.length;
  const total = position + queue.length;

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
    setDoneLevels((d) => [...d, level]);
    const rest = queue.slice(1);
    setQueue(!r.correct && !current.retry ? requeue(rest, { card: current.card, retry: true }) : rest);
  };

  return (
    <div className="screen">
      <Band row kicker={`Review · ${current.card.moduleId}`} numeral={position + 1} meta={`${queue.length} left${current.retry ? ' · second try' : ''}`} level={level} />
      <Track
        total={total}
        current={position}
        done={(i) => i < position}
        levels={[...doneLevels, level, ...queue.slice(1).map((it) => planModule(it.card.moduleId)?.level)]}
      />
      <TermScope key={q.id}>
        <QuestionView
          question={q}
          onDone={onDone}
          continueLabel={queue.length > 1 ? 'Next question' : 'Finish'}
          sheet={{ lessonId: current.card.lessonId, level, card: current.retry ? undefined : current.card }}
        />
      </TermScope>
    </div>
  );
}
