import { useLiveQuery } from 'dexie-react-hooks';
import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { db } from '../../storage/db';
import { navigate, usePath } from '../hooks';

/**
 * First-run tour of the app. It shows each main area, in place, with a spotlight
 * on the element that it explains. Targets are elements with data-tour="<id>".
 *
 * - Starts once on the first visit (setting "tourDone" is not set).
 * - Starts again from Settings with startTour().
 * - Esc or "Skip the tour" closes it and marks it done.
 */

interface TourStep {
  /** data-tour id of the element to show. No target = a centered card. */
  target?: string;
  /** Route to open before the step. */
  route?: string;
  title: string;
  body: string[];
}

const STEPS: TourStep[] = [
  {
    title: 'Welcome to Backend Mastery',
    body: [
      'This course teaches backend and cloud engineering to lead level. You learn to predict system behavior, review agent output, decide trade-offs, estimate capacity and cost, and run incidents.',
      'This tour shows the main parts of the app. It has 9 short steps.',
    ],
  },
  {
    target: 'nav',
    route: '/',
    title: 'Main navigation',
    body: ['Use these four areas: Today, Course, Glossary, and Settings. The app works offline. All your data stays on this device.'],
  },
  {
    target: 'review',
    route: '/',
    title: 'Today: the daily review',
    body: [
      'The app schedules each question for the day when you start to forget it. Do the review first each day. A short daily session is better than a long session each week.',
      'A high-confidence error is a wrong answer that you were sure of. It comes back each day until you answer it correctly on a later day.',
    ],
  },
  {
    target: 'next',
    route: '/',
    title: 'Next lesson',
    body: ['This panel shows the next open lesson. A lesson takes 15 to 25 minutes. The next lesson opens when you get 80% or more on the recall questions.'],
  },
  {
    target: 'levels',
    route: '/course',
    title: 'Course map',
    body: [
      'The course has 4 levels: Foundations, Practitioner, Senior, and Lead. Each level has modules, and each module has lessons.',
      'A new level opens when you pass the exam of the level before it. You need 80% in total and 70% in each module.',
    ],
  },
  {
    title: 'Parts of a lesson',
    body: [
      'Pretest: answer before you learn. A wrong answer here is normal and helps you learn.',
      'Scenario and concepts: a real production problem, then the ideas, each with a diagram.',
      'Worked example: some steps are hidden. You write them when you are ready.',
      'Failure modes and agent review: find the defect in output that an AI agent wrote. Some output has no defect. Then the correct decision is to approve it.',
      'Recall: these questions go into your daily review.',
    ],
  },
  {
    title: 'How sure are you?',
    body: [
      'After each answer, select how sure you are: Guess, Unsure, Fairly sure, or Certain. The scheduler uses it. A correct guess comes back sooner than a correct answer that you were certain of.',
      'Be honest. The scheduler gives the best result with honest answers.',
    ],
  },
  {
    target: 'glossary-search',
    route: '/glossary',
    title: 'Glossary',
    body: ['Every technical term has a definition and its AWS, Google Cloud, and Azure names. In a lesson, select an underlined term to see its definition.'],
  },
  {
    target: 'data',
    route: '/settings',
    title: 'Settings and your data',
    body: [
      'Export a backup file at regular intervals. Your progress is only on this device. If you clear the app data, your progress is lost.',
      'You can start this tour again from Settings.',
    ],
  },
];

/* ---------- start/stop from anywhere (Settings uses startTour) ---------- */

let running = false;
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());
export function startTour() {
  running = true;
  emit();
}
function stopTour() {
  running = false;
  emit();
}
function useRunning() {
  return useSyncExternalStore(
    (f) => {
      subs.add(f);
      return () => subs.delete(f);
    },
    () => running,
  );
}

/* ---------- component ---------- */

const reduceMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export function Tour() {
  const isRunning = useRunning();
  // undefined = loading, null = never set.
  const done = useLiveQuery(() => db.settings.get('tourDone').then((r) => (r ? Boolean(r.value) : null)), []);

  // Auto-start once on the first visit. Automated browsers (tests) do not auto-start.
  useEffect(() => {
    if (done === null && !navigator.webdriver) startTour();
  }, [done]);

  const finish = useCallback(() => {
    void db.settings.put({ key: 'tourDone', value: true });
    stopTour();
  }, []);

  if (!isRunning) return null;
  return <TourCard onFinish={finish} />;
}

interface Box {
  top: number;
  left: number;
  width: number;
  height: number;
}

function TourCard({ onFinish }: { onFinish: (completed: boolean) => void }) {
  const [i, setI] = useState(0);
  const [box, setBox] = useState<Box | null>(null);
  const path = usePath();
  const step = STEPS[i]!;
  const card = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const opener = useRef<Element | null>(null);
  const last = i === STEPS.length - 1;

  // Keep the element that had focus, and give it back at the end.
  useEffect(() => {
    opener.current = document.activeElement;
    return () => {
      if (opener.current instanceof HTMLElement) opener.current.focus({ preventScroll: true });
    };
  }, []);

  // Open the route of the step.
  useEffect(() => {
    if (step.route && path !== step.route) navigate(step.route);
  }, [step.route, path]);

  // Find the target and follow it on scroll and resize.
  useLayoutEffect(() => {
    if (!step.target) {
      setBox(null);
      return;
    }
    let raf = 0;
    let scrolled = false;
    const measure = () => {
      const el = document.querySelector<HTMLElement>(`[data-tour="${step.target}"]`);
      if (!el) {
        setBox((b) => (b === null ? b : null));
        return;
      }
      if (!scrolled) {
        scrolled = true;
        el.scrollIntoView({ block: 'start', behavior: reduceMotion() ? 'auto' : 'smooth' });
      }
      const r = el.getBoundingClientRect();
      const pad = 6;
      const next = { top: r.top - pad, left: r.left - pad, width: r.width + pad * 2, height: r.height + pad * 2 };
      setBox((b) => (b && b.top === next.top && b.left === next.left && b.width === next.width && b.height === next.height ? b : next));
    };
    // The target can appear after the route renders and the data loads.
    const tick = () => {
      measure();
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [step.target, path]);

  // Move focus to the step title, so that a screen reader reads the new step.
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, [i]);

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onFinish(false);
      return;
    }
    if (e.key === 'Tab' && card.current) {
      // Keep focus in the card.
      const f = card.current.querySelectorAll<HTMLElement>('button');
      const first = f[0];
      const lastEl = f[f.length - 1];
      if (!first || !lastEl) return;
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        lastEl.focus();
      } else if (!e.shiftKey && document.activeElement === lastEl) {
        e.preventDefault();
        first.focus();
      }
    }
  };

  const multi = step.body.length > 2;

  return (
    <div className="tour" onKeyDown={onKey}>
      {box ? (
        <div className="tour__spot" style={{ top: box.top, left: box.left, width: box.width, height: box.height }} aria-hidden="true" />
      ) : (
        <div className="tour__dim" aria-hidden="true" />
      )}
      <div ref={card} className={`tour__card${box ? '' : ' tour__card--center'}`} role="dialog" aria-modal="true" aria-labelledby="tour-title" aria-describedby="tour-body">
        <p className="label">
          App tour · Step {i + 1} of {STEPS.length}
        </p>
        <h2 id="tour-title" ref={heading} tabIndex={-1}>
          {step.title}
        </h2>
        <div id="tour-body">
          {multi ? (
            <ul className="tour__list">
              {step.body.map((t, k) => (
                <li key={k}>{t}</li>
              ))}
            </ul>
          ) : (
            step.body.map((t, k) => <p key={k}>{t}</p>)
          )}
        </div>
        <div className="tour__progress" aria-hidden="true">
          {STEPS.map((_, k) => (
            <span key={k} className={k <= i ? 'is-on' : undefined} />
          ))}
        </div>
        <div className="tour__actions">
          <button type="button" className="btn-secondary" onClick={() => onFinish(false)}>
            Skip the tour
          </button>
          <span className="tour__spacer" />
          {i > 0 && (
            <button type="button" className="btn-secondary" onClick={() => setI(i - 1)}>
              Back
            </button>
          )}
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              if (last) {
                onFinish(true);
                navigate('/');
              } else setI(i + 1);
            }}
          >
            {last ? 'Finish' : i === 0 ? 'Start the tour' : 'Next'}
          </button>
        </div>
      </div>
    </div>
  );
}
