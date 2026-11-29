import { createContext, useContext, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { getTerm } from '../../content/registry';

/**
 * First-use tracking for glossary terms: inside one TermScope (one lesson),
 * only the first occurrence of a term shows the dotted underline and popover.
 * Render order = reading order, so the first rendered occurrence is the first use.
 */
class TermTracker {
  private seen = new Map<string, string>();
  claim(termId: string, key: string): boolean {
    const owner = this.seen.get(termId);
    if (owner === undefined) {
      this.seen.set(termId, key);
      return true;
    }
    return owner === key;
  }
}

const TermContext = createContext<TermTracker | null>(null);

export function TermScope({ children }: { children: ReactNode }) {
  const [tracker] = useState(() => new TermTracker());
  return <TermContext.Provider value={tracker}>{children}</TermContext.Provider>;
}

export function Term({ id, children }: { id: string; children: ReactNode }) {
  const tracker = useContext(TermContext);
  const key = useId();
  const term = getTerm(id);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);
  const popId = useId();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    const onDown = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onDown);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onDown);
    };
  }, [open]);

  const first = tracker ? tracker.claim(id, key) : true;
  if (!term || !first) return <>{children}</>;

  return (
    <span className="term" ref={ref}>
      <button type="button" className="term__btn" aria-expanded={open} aria-controls={popId} onClick={() => setOpen((o) => !o)}>
        {children}
      </button>
      {open && (
        <span className="term__pop" id={popId} role="note">
          <span className="term__name">{term.term}</span>
          <span className="term__def">
            <RichText text={term.definition} />
          </span>
          {(term.aws || term.gcp || term.azure) && (
            <span className="term__vendors">
              {term.aws && <span>AWS: {term.aws}</span>}
              {term.gcp && <span>GCP: {term.gcp}</span>}
              {term.azure && <span>Azure: {term.azure}</span>}
            </span>
          )}
        </span>
      )}
    </span>
  );
}

type Token = { t: 'text'; v: string } | { t: 'code'; v: string } | { t: 'strong'; v: string } | { t: 'term'; id: string; v: string };

const TOKEN_RE = /(\{\{term:([^}|]+)(?:\|([^}]+))?\}\})|(`([^`]+)`)|(\*\*([^*]+)\*\*)/g;

export function tokenize(text: string): Token[] {
  const out: Token[] = [];
  let last = 0;
  for (const m of text.matchAll(TOKEN_RE)) {
    const i = m.index ?? 0;
    if (i > last) out.push({ t: 'text', v: text.slice(last, i) });
    if (m[1]) {
      const id = m[2] ?? '';
      const label = m[3] ?? getTerm(id)?.term ?? id.replace(/-/g, ' ');
      out.push({ t: 'term', id, v: label });
    } else if (m[4]) out.push({ t: 'code', v: m[5] ?? '' });
    else if (m[6]) out.push({ t: 'strong', v: m[7] ?? '' });
    last = i + m[0].length;
  }
  if (last < text.length) out.push({ t: 'text', v: text.slice(last) });
  return out;
}

export function RichText({ text }: { text: string }) {
  const tokens = tokenize(text);
  return (
    <>
      {tokens.map((tk, i) => {
        switch (tk.t) {
          case 'text':
            return <span key={i}>{tk.v}</span>;
          case 'code':
            return <code key={i}>{tk.v}</code>;
          case 'strong':
            return <strong key={i}>{tk.v}</strong>;
          case 'term':
            return (
              <Term key={i} id={tk.id}>
                {tk.v}
              </Term>
            );
        }
      })}
    </>
  );
}

/** Plain text for aria labels and titles. */
export function plainText(text: string): string {
  return tokenize(text)
    .map((t) => t.v)
    .join('');
}
