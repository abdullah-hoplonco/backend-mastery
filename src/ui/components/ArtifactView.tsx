import type { Artifact } from '../../content/schema';

const LANG_LABEL: Record<Artifact['language'], string> = {
  sql: 'SQL',
  hcl: 'Terraform',
  yaml: 'YAML',
  ts: 'TypeScript',
  json: 'JSON',
  http: 'HTTP',
  shell: 'Shell',
  log: 'Log',
  text: 'Text',
  promql: 'PromQL',
  dockerfile: 'Dockerfile',
  markdown: 'Document',
};

export interface LineMarks {
  selected: Set<number>;
  onToggle?: (line: number) => void;
  /** After grading: line -> 'defect' | 'decoy' | 'missed'. */
  result?: Map<number, 'hit' | 'missed' | 'false' | 'decoy-ok'>;
}

/**
 * Agent output, config, or logs with line numbers.
 * With `marks`, each line is a toggle button (defect questions).
 */
export function ArtifactView({ artifact, marks }: { artifact: Artifact; marks?: LineMarks }) {
  const interactive = Boolean(marks?.onToggle);
  return (
    <figure className="artifact">
      <div className="artifact__bar">
        <span className="artifact__title">{artifact.title}</span>
        <span className="artifact__lang">{LANG_LABEL[artifact.language]}</span>
      </div>
      <div className="artifact__scroll">
        <ol className={`artifact__lines${interactive ? ' artifact__lines--pick' : ''}`} role={interactive ? 'group' : undefined} aria-label={interactive ? 'Lines. Select each line that has a defect.' : undefined}>
          {artifact.lines.map((text, i) => {
            const n = i + 1;
            const sel = marks?.selected.has(n) ?? false;
            const res = marks?.result?.get(n);
            const cls = ['artifact__line', sel ? 'is-selected' : '', res ? `is-${res}` : ''].filter(Boolean).join(' ');
            const content = (
              <>
                <span className="artifact__no" aria-hidden="true">
                  {n}
                </span>
                <code className="artifact__code">{text === '' ? ' ' : text}</code>
                {res === 'hit' && <span className="artifact__tag">✓ defect</span>}
                {res === 'missed' && <span className="artifact__tag">✗ missed</span>}
                {res === 'false' && <span className="artifact__tag">✗ not a defect</span>}
              </>
            );
            return (
              <li key={n} className={cls}>
                {interactive ? (
                  <button type="button" className="artifact__pick" aria-pressed={sel} aria-label={`Line ${n}: ${text.trim() || 'empty'}`} onClick={() => marks?.onToggle?.(n)}>
                    {content}
                  </button>
                ) : (
                  <div className="artifact__static">{content}</div>
                )}
              </li>
            );
          })}
        </ol>
      </div>
    </figure>
  );
}
