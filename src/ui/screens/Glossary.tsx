import { useMemo, useState } from 'react';
import { allTerms } from '../../content/registry';
import { RichText } from '../components/RichText';
import { plainText } from '../components/RichText';

export function Glossary() {
  const [q, setQ] = useState('');
  const terms = useMemo(() => allTerms(), []);
  const needle = q.trim().toLowerCase();
  const shown = needle ? terms.filter((t) => t.term.toLowerCase().includes(needle) || plainText(t.definition).toLowerCase().includes(needle)) : terms;
  const hasVendors = terms.some((t) => t.aws || t.gcp || t.azure);
  return (
    <div className="screen">
      <header className="screen__head">
        <p className="label">Reference</p>
        <h1>Glossary</h1>
      </header>
      <label className="field" data-tour="glossary-search">
        <span className="label">Find a term</span>
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="For example: idempotency" />
      </label>
      <p className="meta" aria-live="polite">
        {shown.length} of {terms.length} terms
      </p>
      <dl className="glossary">
        {shown.map((t) => (
          <div key={t.id} id={`term-${t.id}`}>
            <dt>{t.term}</dt>
            <dd>
              <RichText text={t.definition} />
              {(t.aws || t.gcp || t.azure) && (
                <span className="vendors">
                  {t.aws && (
                    <span>
                      <span className="label">AWS</span> {t.aws}
                    </span>
                  )}
                  {t.gcp && (
                    <span>
                      <span className="label">GCP</span> {t.gcp}
                    </span>
                  )}
                  {t.azure && (
                    <span>
                      <span className="label">Azure</span> {t.azure}
                    </span>
                  )}
                </span>
              )}
            </dd>
          </div>
        ))}
      </dl>
      {hasVendors && <p className="meta">Vendor names show the closest managed equivalent. The concept comes first; the product names change.</p>}
    </div>
  );
}
