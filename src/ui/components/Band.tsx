import type { CSSProperties, ReactNode } from 'react';
import type { Level } from '../../content/schema';

/* Shared structural markup for the skins. See docs/THEMES.md.
   Every skin gets the same markup; the skin CSS decides what shows and how. */

/** Header band at the top of a main screen. The numeral is the one big number of the screen. */
export function Band({
  kicker,
  title,
  numeral,
  meta,
  row = false,
  level,
  children,
}: {
  kicker?: ReactNode;
  title?: ReactNode;
  numeral?: number | string | undefined;
  meta?: ReactNode;
  /** Kicker and meta on one line, with a rule below (review, exam and placement questions). */
  row?: boolean;
  /** Level of the content on this screen, if there is one. Skins can color the band with it. */
  level?: Level | undefined;
  children?: ReactNode;
}) {
  return (
    <header className={`band${row ? ' band--row' : ''}`} data-level={level}>
      {kicker !== undefined && <p className="band__kicker label">{kicker}</p>}
      {title !== undefined && <h1 className="band__title">{title}</h1>}
      {numeral !== undefined && (
        <p className="band__numeral" aria-hidden="true">
          {numeral}
        </p>
      )}
      {meta !== undefined && (
        <p className="band__meta meta" aria-live={row ? 'polite' : undefined}>
          {meta}
        </p>
      )}
      {children}
    </header>
  );
}

export const levelLine = (level: Level | undefined): CSSProperties | undefined => (level ? ({ '--stop': `var(--l${level})` } as CSSProperties) : undefined);

/** Progress as stops. Decorative: the screen states the same progress in text. */
export function Track({ total, done, current, levels, className }: { total: number; done: (i: number) => boolean; current: number; levels?: (Level | undefined)[]; className?: string }) {
  return (
    <ol className={`track${className ? ` ${className}` : ''}`} aria-hidden="true">
      {Array.from({ length: total }, (_, i) => (
        <li key={i} className={`track__stop${done(i) ? ' is-done' : ''}${i === current ? ' is-current' : ''}`} style={levelLine(levels?.[i])} />
      ))}
    </ol>
  );
}

/** Format a time span for the title block: "12 min", "5 h", "3 d". */
export function formatInterval(ms: number): string {
  const min = Math.max(1, Math.round(ms / 60_000));
  if (min < 60) return `${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `${h} h`;
  return `${Math.round(h / 24)} d`;
}

/** Drawing title block: sheet (lesson id), revision count, next review interval, level. Hidden unless a skin shows it. */
export function TitleBlock({ sheet, rev, next, level }: { sheet: string; rev?: number | undefined; next?: string | undefined; level?: Level | undefined }) {
  return (
    <dl className="titleblock">
      <div className="titleblock__cell titleblock__cell--sheet">
        <dt>Sheet</dt>
        <dd>{sheet}</dd>
      </div>
      {rev !== undefined && (
        <div className="titleblock__cell titleblock__cell--rev">
          <dt>
            Rev<span className="visually-hidden"> (times answered)</span>
          </dt>
          <dd>{rev}</dd>
        </div>
      )}
      {next !== undefined && (
        <div className="titleblock__cell titleblock__cell--next">
          <dt>
            Next<span className="visually-hidden"> review in</span>
          </dt>
          <dd>{next}</dd>
        </div>
      )}
      {level !== undefined && (
        <div className="titleblock__cell titleblock__cell--level">
          <dt>Level</dt>
          <dd>{level}</dd>
        </div>
      )}
    </dl>
  );
}
