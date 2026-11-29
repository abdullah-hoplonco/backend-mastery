import type { StoredCard } from './scheduler';

/**
 * Build the daily review queue.
 *
 * 1. Take the due cards (due <= now).
 * 2. Flagged cards (high-confidence errors) first.
 * 3. Then the most overdue cards, relative to their interval.
 * 4. Cut to the daily limit.
 * 5. Interleave: no two consecutive cards from the same module when another module is available.
 */
export function buildQueue(cards: StoredCard[], now: number, limit: number): StoredCard[] {
  const due = cards.filter((c) => c.due <= now);
  const urgency = (c: StoredCard) => {
    const interval = Math.max(c.scheduled_days, 1) * 86_400_000;
    return (now - c.due) / interval;
  };
  due.sort((a, b) => b.flagged - a.flagged || urgency(b) - urgency(a) || a.questionId.localeCompare(b.questionId));
  return interleave(due.slice(0, Math.max(0, limit)));
}

/** Round-robin across modules, keeping each module's internal priority order. */
export function interleave(cards: StoredCard[]): StoredCard[] {
  const byModule = new Map<string, StoredCard[]>();
  for (const c of cards) {
    const list = byModule.get(c.moduleId) ?? [];
    list.push(c);
    byModule.set(c.moduleId, list);
  }
  // Modules with the most cards go first so that the tail does not cluster.
  const lists = [...byModule.values()].sort((a, b) => b.length - a.length);
  const out: StoredCard[] = [];
  let last: string | null = null;
  while (out.length < cards.length) {
    const candidates = lists.filter((l) => l.length > 0);
    candidates.sort((a, b) => b.length - a.length);
    const pick = candidates.find((l) => l[0]!.moduleId !== last) ?? candidates[0]!;
    const c = pick.shift()!;
    out.push(c);
    last = c.moduleId;
  }
  return out;
}

/** Re-insert a card that was answered wrong, a few positions later in the same session. */
export function requeue<T>(queue: T[], item: T, gap = 3): T[] {
  const copy = queue.slice();
  copy.splice(Math.min(gap, copy.length), 0, item);
  return copy;
}
