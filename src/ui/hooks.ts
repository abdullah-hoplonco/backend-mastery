import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { PLAN } from '../content/registry';
import { db } from '../storage/db';
import type { ProgressState } from '../engine/gating';

/** Live learner progress from IndexedDB. undefined while loading. */
export function useProgress(): ProgressState | undefined {
  return useLiveQuery(async () => {
    const [lessons, exams] = await Promise.all([db.lessons.toArray(), db.exams.toArray()]);
    return { lessons: new Map(lessons.map((l) => [l.lessonId, l])), exams };
  }, []);
}

export function useDueCount(now: number): number | undefined {
  return useLiveQuery(() => db.cards.where('due').belowOrEqual(now).count(), [now]);
}

export function useSetting<T>(key: string, fallback: T): [T, (v: T) => void] {
  const row = useLiveQuery(() => db.settings.get(key), [key]);
  const value = row === undefined ? fallback : (row.value as T);
  return [value, (v: T) => void db.settings.put({ key, value: v })];
}

export const plans = PLAN;

/** Minute-resolution clock so that due counts refresh without constant re-renders. */
export function useMinuteClock(): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(t);
  }, []);
  return now;
}

/* ---------------- Router: History API, no dependency ---------------- */

const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());
if (typeof window !== 'undefined') window.addEventListener('popstate', notify);

export function navigate(path: string, opts: { replace?: boolean } = {}) {
  if (opts.replace) history.replaceState(null, '', path);
  else history.pushState(null, '', path);
  notify();
  window.scrollTo(0, 0);
}

export function usePath(): string {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => location.pathname,
    () => '/',
  );
}
