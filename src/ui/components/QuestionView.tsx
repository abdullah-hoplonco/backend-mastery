import { useMemo, useRef, useState } from 'react';
import type {
  ChoiceOption,
  ChoiceQuestion,
  DefectQuestion,
  DrillQuestion,
  MatchQuestion,
  NumericQuestion,
  OrderQuestion,
  Question,
  WrittenQuestion,
} from '../../content/schema';
import { grade, type Grade, type Response } from '../../engine/grading';
import { CONFIDENCE_LABELS, review, type Confidence, type StoredCard } from '../../engine/scheduler';
import type { Level } from '../../content/schema';
import { shuffle } from '../../engine/assessment';
import { ArtifactView } from './ArtifactView';
import { Blocks } from './Blocks';
import { formatInterval, TitleBlock } from './Band';
import { DiagramView } from './Diagram';
import { RichText } from './RichText';

export interface AnswerResult extends Grade {
  confidence: Confidence;
  ms: number;
}

const EXERCISE_LABEL: Record<Question['exercise'], string> = {
  recall: 'Recall',
  predict: 'Predict the behavior',
  defect: 'Find the defect',
  tradeoff: 'Trade-off decision',
  drill: 'Failure drill',
  estimate: 'Estimate',
  label: 'Label the diagram',
  order: 'Put in order',
  spec: 'Write a spec',
  review: 'Architecture review',
};

export function seedOf(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Accepts "1200", "1,200", "1.2k", "3M", "2e6". */
export function parseNumber(input: string): number {
  const s = input.trim().replace(/[,_\s]/g, '');
  const m = s.match(/^(-?\d*\.?\d+(?:e[+-]?\d+)?)([kmgt])?$/i);
  if (!m) return Number.NaN;
  const mult: Record<string, number> = { k: 1e3, m: 1e6, g: 1e9, t: 1e12 };
  return Number(m[1]) * (m[2] ? mult[m[2].toLowerCase()]! : 1);
}

function ConfidencePicker({ value, onChange, disabled }: { value: Confidence | null; onChange: (c: Confidence) => void; disabled?: boolean }) {
  return (
    <fieldset className="confidence" disabled={disabled}>
      <legend className="label">How sure are you?</legend>
      <div className="segmented">
        {([1, 2, 3, 4] as Confidence[]).map((c) => (
          <label key={c} className={`segmented__item${value === c ? ' is-on' : ''}`}>
            <input type="radio" name="confidence" value={c} checked={value === c} onChange={() => onChange(c)} />
            <span>{CONFIDENCE_LABELS[c]}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function Status({ g }: { g: Grade }) {
  return (
    <p className={`status ${g.correct ? 'status--ok' : 'status--bad'}`} role="status">
      {g.correct ? '✓ Correct' : g.score > 0 ? `✗ Not fully correct (${Math.round(g.score * 100)}%)` : '✗ Not correct'}
    </p>
  );
}

function OptionFeedback({ options, selected }: { options: ChoiceOption[]; selected: string[] }) {
  return (
    <ul className="optfb">
      {options.map((o) => {
        const picked = selected.includes(o.id);
        return (
          <li key={o.id} className={`optfb__item${o.correct ? ' is-correct' : ''}${picked ? ' is-picked' : ''}`}>
            <span className="optfb__mark">{o.correct ? '✓' : picked ? '✗' : '·'}</span>
            <span>
              <span className="optfb__text">
                <RichText text={o.text} />
                {picked && <span className="optfb__you"> (your answer)</span>}
              </span>
              <span className="optfb__why">
                <RichText text={o.why} />
              </span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}

function Options({ q, selected, setSelected, locked }: { q: { id: string; options: ChoiceOption[]; multiple?: boolean }; selected: string[]; setSelected: (s: string[]) => void; locked: boolean }) {
  // After the answer is locked: a picked wrong option gets a mark; the correct options get a class for skins.
  const order = useMemo(() => shuffle(q.options, seedOf(q.id)), [q]);
  const type = q.multiple ? 'checkbox' : 'radio';
  return (
    <fieldset className="options" disabled={locked}>
      <legend className="visually-hidden">{q.multiple ? 'Select all that apply' : 'Select one answer'}</legend>
      {q.multiple && <p className="hint">Select all that apply.</p>}
      {order.map((o) => {
        const on = selected.includes(o.id);
        const wrong = locked && on && !o.correct;
        return (
          <label key={o.id} className={`option${on ? ' is-on' : ''}${wrong ? ' is-wrong' : ''}${locked && o.correct ? ' is-answer' : ''}`}>
            <input
              type={type}
              name={`q-${q.id}`}
              checked={on}
              onChange={() => {
                if (q.multiple) setSelected(on ? selected.filter((s) => s !== o.id) : [...selected, o.id]);
                else setSelected([o.id]);
              }}
            />
            <span className="option__text">
              <RichText text={o.text} />
            </span>
            {wrong && (
              <span className="option__mark" aria-hidden="true">
                ✗
              </span>
            )}
          </label>
        );
      })}
    </fieldset>
  );
}

/** Data for the drawing title block (shown only by skins that turn it on). */
export interface SheetInfo {
  lessonId: string;
  level?: Level | undefined;
  /** The review card, when the answer schedules it. Gives REV and the NEXT interval after the answer. */
  card?: StoredCard | undefined;
}

interface Props {
  question: Question;
  onDone: (r: AnswerResult) => void;
  /** Label for the button after feedback. */
  continueLabel?: string;
  sheet?: SheetInfo | undefined;
}

export function QuestionView(props: Props) {
  // A new key per question resets all local state.
  return <QuestionInner key={props.question.id} {...props} />;
}

function QuestionInner({ question: q, onDone, continueLabel = 'Continue', sheet }: Props) {
  const started = useRef(Date.now());
  const [confidence, setConfidence] = useState<Confidence | null>(null);
  const [result, setResult] = useState<Grade | null>(null);
  const [response, setResponse] = useState<Response | null>(null);

  const finish = () => {
    if (!result || confidence === null) return;
    onDone({ ...result, confidence, ms: Date.now() - started.current });
  };

  const check = (r: Response) => {
    setResponse(r);
    setResult(grade(q, r));
  };

  // Preview of the schedule after this answer. The answer is saved when the learner continues.
  const after = sheet?.card && result && confidence !== null ? review(sheet.card, result.correct, confidence, started.current).card : undefined;

  return (
    <section className="question" aria-labelledby={`qp-${q.id}`}>
      {sheet && !result && <TitleBlock sheet={sheet.lessonId} rev={sheet.card?.reps} level={sheet.level} />}
      <p className="label question__kind">{EXERCISE_LABEL[q.exercise]}</p>
      <div className="question__prompt" id={`qp-${q.id}`}>
        <RichText text={q.prompt} />
      </div>
      {q.diagramId && <DiagramView id={q.diagramId} />}
      {q.artifact && q.type !== 'defect' && <ArtifactView artifact={q.artifact} />}

      {q.type === 'choice' && <ChoiceBody q={q} result={result} confidence={confidence} setConfidence={setConfidence} onCheck={check} response={response} />}
      {q.type === 'order' && <OrderBody q={q} result={result} confidence={confidence} setConfidence={setConfidence} onCheck={check} />}
      {q.type === 'numeric' && <NumericBody q={q} result={result} confidence={confidence} setConfidence={setConfidence} onCheck={check} />}
      {q.type === 'defect' && <DefectBody q={q} result={result} confidence={confidence} setConfidence={setConfidence} onCheck={check} />}
      {q.type === 'match' && <MatchBody q={q} result={result} confidence={confidence} setConfidence={setConfidence} onCheck={check} />}
      {q.type === 'written' && <WrittenBody q={q} result={result} confidence={confidence} setConfidence={setConfidence} onCheck={check} />}
      {q.type === 'drill' && <DrillBody q={q} result={result} confidence={confidence} setConfidence={setConfidence} onCheck={check} />}

      {result && (
        <div className={`feedback ${result.correct ? 'feedback--ok' : 'feedback--bad'}`}>
          {/* Verdict first, in every skin. Then the correction, then the explanation. */}
          <Status g={result} />
          {!result.correct && confidence !== null && confidence >= 3 && (
            <p className="feedback__flag">
              <span className="label">High-confidence error</span> You were sure, and the answer is not correct. This question comes back in each review until you answer it correctly on a later day.
            </p>
          )}
          {sheet && <TitleBlock sheet={sheet.lessonId} rev={after?.reps} next={after ? formatInterval(after.due - started.current) : undefined} level={sheet.level} />}
          <Solution q={q} response={response} />
          <div className="feedback__explain">
            <RichText text={q.explanation} />
          </div>
          {q.type === 'choice' && response?.type === 'choice' && <OptionFeedback options={q.options} selected={response.selected} />}
          <button type="button" className="btn-primary" onClick={finish} autoFocus>
            {continueLabel}
          </button>
        </div>
      )}
    </section>
  );
}

/** The correction for the question types that have one. It shows in the feedback, after the verdict. */
function Solution({ q, response }: { q: Question; response: Response | null }) {
  if (q.type === 'order') {
    return (
      <div className="solution">
        <p className="label">Correct order</p>
        <ol>
          {q.items.map((it) => (
            <li key={it.id}>
              <RichText text={it.text} />
            </li>
          ))}
        </ol>
      </div>
    );
  }
  if (q.type === 'numeric' && response?.type === 'numeric') {
    return (
      <div className="solution">
        <p>
          <span className="label">Expected</span> {q.answer.toLocaleString('en-US')} {q.unit}. <span className="label">Yours</span> {Number.isFinite(response.value) ? response.value.toLocaleString('en-US') : '—'} {q.unit}.
        </p>
        <ol>
          {q.steps.map((s, i) => (
            <li key={i}>
              <RichText text={s} />
            </li>
          ))}
        </ol>
      </div>
    );
  }
  if (q.type === 'defect') {
    return (
      <>
        {q.defects.length === 0 && (
          <div className="solution">
            <p className="defect__title">
              <span className="label">Clean artifact</span> This artifact has no blocking defect. The correct decision is to approve it. A blocker on clean work costs the team time and trust.
            </p>
          </div>
        )}
        {(q.defects.length > 0 || (q.decoys ?? []).length > 0) && (
          <div className="solution">
            {q.defects.map((d, i) => (
              <div key={i} className="defect">
                <p className="defect__title">
                  <span className="label">Defect {i + 1} · line {d.lines.join(', ')}</span>
                  <RichText text={d.title} />
                </p>
                <p>
                  <RichText text={d.why} />
                </p>
                <p>
                  <span className="label">Fix</span> <RichText text={d.fix} />
                </p>
              </div>
            ))}
            {(q.decoys ?? []).map((d, i) => (
              <div key={`x${i}`} className="defect defect--decoy">
                <p className="defect__title">
                  <span className="label">Not a defect · line {d.lines.join(', ')}</span>
                </p>
                <p>
                  <RichText text={d.why} />
                </p>
              </div>
            ))}
          </div>
        )}
      </>
    );
  }
  if (q.type === 'drill' && q.debrief.length > 0) {
    return (
      <div className="solution">
        <p className="label">Debrief</p>
        <ul>
          {q.debrief.map((d, k) => (
            <li key={k}>
              <RichText text={d} />
            </li>
          ))}
        </ul>
      </div>
    );
  }
  return null;
}

interface BodyProps<Q> {
  q: Q;
  result: Grade | null;
  confidence: Confidence | null;
  setConfidence: (c: Confidence) => void;
  onCheck: (r: Response) => void;
}

function CheckRow({ ready, confidence, setConfidence, onCheck, locked, label = 'Check' }: { ready: boolean; confidence: Confidence | null; setConfidence: (c: Confidence) => void; onCheck: () => void; locked: boolean; label?: string }) {
  if (locked) return null;
  const missing = !ready ? 'Answer the question first.' : confidence === null ? 'Select how sure you are.' : '';
  return (
    <div className="checkrow">
      <ConfidencePicker value={confidence} onChange={setConfidence} />
      <button type="button" className="btn-primary" onClick={onCheck} disabled={!ready || confidence === null} aria-describedby={missing ? undefined : undefined}>
        {label}
      </button>
      {missing && <p className="hint">{missing}</p>}
    </div>
  );
}

function ChoiceBody({ q, result, confidence, setConfidence, onCheck, response }: BodyProps<ChoiceQuestion> & { response: Response | null }) {
  const [selected, setSelected] = useState<string[]>([]);
  const [why, setWhy] = useState('');
  const locked = result !== null;
  const words = why.trim().split(/\s+/).filter(Boolean).length;
  const ready = selected.length > 0 && (!q.justify || words >= 3);
  return (
    <>
      <Options q={q} selected={selected} setSelected={setSelected} locked={locked} />
      {q.justify && (
        <label className="field">
          <span className="label">Your reason</span>
          <textarea rows={3} value={why} onChange={(e) => setWhy(e.target.value)} disabled={locked} placeholder="Write the main reason for your decision." />
        </label>
      )}
      {locked && q.justify && response?.type === 'choice' && response.justification && (
        <p className="hint">Compare your reason with the explanation below.</p>
      )}
      <CheckRow ready={ready} confidence={confidence} setConfidence={setConfidence} onCheck={() => onCheck({ type: 'choice', selected, justification: why })} locked={locked} />
    </>
  );
}

function OrderBody({ q, result, confidence, setConfidence, onCheck }: BodyProps<OrderQuestion>) {
  const [order, setOrder] = useState(() => {
    let s = shuffle(q.items, seedOf(q.id));
    // Never start in the correct order.
    if (s.every((it, i) => it.id === q.items[i]!.id)) s = [...s.slice(1), s[0]!];
    return s;
  });
  const locked = result !== null;
  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= order.length) return;
    const next = order.slice();
    [next[i], next[j]] = [next[j]!, next[i]!];
    setOrder(next);
  };
  return (
    <>
      <ol className="order">
        {order.map((it, i) => {
          const right = locked && q.items[i]!.id === it.id;
          return (
            <li key={it.id} className={`order__item${locked ? (right ? ' is-ok' : ' is-bad') : ''}`}>
              <span className="order__n">{i + 1}</span>
              <span className="order__text">
                <RichText text={it.text} />
              </span>
              {!locked && (
                <span className="order__btns">
                  <button type="button" className="btn-icon" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Move up: item ${i + 1}`}>
                    ↑
                  </button>
                  <button type="button" className="btn-icon" onClick={() => move(i, 1)} disabled={i === order.length - 1} aria-label={`Move down: item ${i + 1}`}>
                    ↓
                  </button>
                </span>
              )}
              {locked && <span className="order__mark">{right ? '✓' : '✗'}</span>}
            </li>
          );
        })}
      </ol>
      <CheckRow ready confidence={confidence} setConfidence={setConfidence} onCheck={() => onCheck({ type: 'order', order: order.map((o) => o.id) })} locked={locked} />
    </>
  );
}

function NumericBody({ q, result, confidence, setConfidence, onCheck }: BodyProps<NumericQuestion>) {
  const [raw, setRaw] = useState('');
  const locked = result !== null;
  const value = parseNumber(raw);
  const tol = q.tolerance.kind === 'ratio' ? `within a factor of ${q.tolerance.factor}` : `within ± ${q.tolerance.value} ${q.unit}`;
  return (
    <>
      <label className="field field--numeric">
        <span className="label">Your answer ({q.unit})</span>
        <span className="numeric">
          <input type="text" inputMode="decimal" autoComplete="off" value={raw} onChange={(e) => setRaw(e.target.value)} disabled={locked} aria-describedby={`tol-${q.id}`} />
          <span className="numeric__unit">{q.unit}</span>
        </span>
        <span className="hint" id={`tol-${q.id}`}>
          Accepted: {tol}. You can write 1.2k, 3M, or 2e6.
        </span>
      </label>
      <CheckRow ready={Number.isFinite(value)} confidence={confidence} setConfidence={setConfidence} onCheck={() => onCheck({ type: 'numeric', value })} locked={locked} />
    </>
  );
}

function DefectBody({ q, result, confidence, setConfidence, onCheck }: BodyProps<DefectQuestion>) {
  const [sel, setSel] = useState<Set<number>>(new Set());
  const [approve, setApprove] = useState(false);
  const locked = result !== null;
  const resultMap = useMemo(() => {
    if (!locked) return undefined;
    const m = new Map<number, 'hit' | 'missed' | 'false' | 'decoy-ok'>();
    for (const d of q.defects) {
      const hit = d.lines.some((l) => sel.has(l));
      for (const l of d.lines) m.set(l, hit ? 'hit' : 'missed');
    }
    for (const l of sel) if (!m.has(l)) m.set(l, 'false');
    return m;
  }, [locked, q, sel]);
  const toggle = (n: number) => {
    const next = new Set(sel);
    if (next.has(n)) next.delete(n);
    else next.add(n);
    setSel(next);
    if (next.size > 0) setApprove(false);
  };
  return (
    <>
      <p className="hint">Select each line that contains a defect. A defect can cover more than one line; one line of it is enough. If you find no defect, select Approve.</p>
      <ArtifactView artifact={q.artifact} marks={{ selected: sel, onToggle: locked ? undefined : toggle, result: resultMap }} />
      {!locked && (
        <label className={`option approve${approve ? " is-on" : ""}`}>
          <input
            type="checkbox"
            checked={approve}
            onChange={(e) => {
              setApprove(e.target.checked);
              if (e.target.checked) setSel(new Set());
            }}
          />
          <span>Approve: I find no defect in this artifact.</span>
        </label>
      )}
      <CheckRow ready={sel.size > 0 || approve} confidence={confidence} setConfidence={setConfidence} onCheck={() => onCheck({ type: 'defect', lines: approve ? [] : [...sel] })} locked={locked} />
    </>
  );
}

function MatchBody({ q, result, confidence, setConfidence, onCheck }: BodyProps<MatchQuestion>) {
  const rights = useMemo(() => shuffle(q.pairs.map((p) => p.right), seedOf(q.id) + 1), [q]);
  const [pairs, setPairs] = useState<Record<string, string>>({});
  const locked = result !== null;
  const ready = q.pairs.every((p) => pairs[p.id]);
  return (
    <>
      <div className="match">
        {q.pairs.map((p) => {
          const ok = locked && pairs[p.id] === p.right;
          return (
            <label key={p.id} className={`match__row${locked ? (ok ? ' is-ok' : ' is-bad') : ''}`}>
              <span className="match__left">
                <RichText text={p.left} />
              </span>
              <select value={pairs[p.id] ?? ''} onChange={(e) => setPairs({ ...pairs, [p.id]: e.target.value })} disabled={locked}>
                <option value="">Select</option>
                {rights.map((r) => (
                  <option key={r} value={r}>
                    {r.replace(/\{\{term:([^}|]+)(?:\|([^}]+))?\}\}/g, (_, id: string, t?: string) => t ?? id.replace(/-/g, ' ')).replace(/[`*]/g, '')}
                  </option>
                ))}
              </select>
              {locked && !ok && (
                <span className="match__fix">
                  ✗ Correct: <RichText text={p.right} />
                </span>
              )}
            </label>
          );
        })}
      </div>
      <CheckRow ready={ready} confidence={confidence} setConfidence={setConfidence} onCheck={() => onCheck({ type: 'match', pairs })} locked={locked} />
    </>
  );
}

function WrittenBody({ q, result, confidence, setConfidence, onCheck }: BodyProps<WrittenQuestion>) {
  const [text, setText] = useState('');
  const [phase, setPhase] = useState<'write' | 'assess'>('write');
  const [met, setMet] = useState<string[]>([]);
  const locked = result !== null;
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return (
    <>
      <label className="field">
        <span className="label">Your answer</span>
        <textarea rows={8} value={text} onChange={(e) => setText(e.target.value)} disabled={phase !== 'write'} />
        <span className="hint">{words} words</span>
      </label>
      {phase === 'write' && (
        <div className="checkrow">
          <ConfidencePicker value={confidence} onChange={setConfidence} />
          <button type="button" className="btn-primary" onClick={() => setPhase('assess')} disabled={words < 5 || confidence === null}>
            Compare with the model answer
          </button>
          {(words < 5 || confidence === null) && <p className="hint">{words < 5 ? 'Write at least a few sentences first.' : 'Select how sure you are.'}</p>}
        </div>
      )}
      {phase === 'assess' && (
        <>
          <div className="solution">
            <p className="label">Model answer</p>
            {q.modelAnswer.map((t, i) => (
              <p key={i}>
                <RichText text={t} />
              </p>
            ))}
          </div>
          <fieldset className="rubric" disabled={locked}>
            <legend className="label">Mark each item that your answer meets</legend>
            {q.rubric.map((r) => {
              const on = met.includes(r.id);
              return (
                <label key={r.id} className={`option${on ? ' is-on' : ''}`}>
                  <input type="checkbox" checked={on} onChange={() => setMet(on ? met.filter((m) => m !== r.id) : [...met, r.id])} />
                  <span className="option__text">
                    <RichText text={r.text} />
                  </span>
                </label>
              );
            })}
            <p className="hint">
              Pass: {q.passCount} of {q.rubric.length} items.
            </p>
          </fieldset>
          {!locked && (
            <button type="button" className="btn-primary" onClick={() => onCheck({ type: 'written', text, met })}>
              Check
            </button>
          )}
        </>
      )}
    </>
  );
}

function DrillBody({ q, result, confidence, setConfidence, onCheck }: BodyProps<DrillQuestion>) {
  const [i, setI] = useState(0);
  const [choices, setChoices] = useState<string[]>([]);
  const [current, setCurrent] = useState<string[]>([]);
  const [revealed, setRevealed] = useState(false);
  const locked = result !== null;
  const step = q.steps[i]!;
  const last = i === q.steps.length - 1;

  const reveal = () => {
    setChoices([...choices.slice(0, i), current[0]!]);
    setRevealed(true);
  };
  const next = () => {
    if (last) {
      onCheck({ type: 'drill', choices });
      return;
    }
    setI(i + 1);
    setCurrent([]);
    setRevealed(false);
  };

  return (
    <div className="drill">
      <p className="label">
        Step {i + 1} of {q.steps.length}
      </p>
      <div className="drill__situation">
        <Blocks blocks={step.situation} />
      </div>
      <div className="question__prompt">
        <RichText text={step.prompt} />
      </div>
      <Options q={{ id: `${q.id}-${step.id}`, options: step.options }} selected={current} setSelected={setCurrent} locked={revealed} />
      {!revealed && i === 0 && <ConfidencePicker value={confidence} onChange={setConfidence} />}
      {!revealed && (
        <button type="button" className="btn-primary" onClick={reveal} disabled={current.length === 0 || confidence === null}>
          Apply this action
        </button>
      )}
      {revealed && (
        <>
          <OptionFeedback options={step.options} selected={current} />
          {!locked && (
            <button type="button" className="btn-primary" onClick={next}>
              {last ? 'Finish the drill' : 'Next step'}
            </button>
          )}
        </>
      )}
    </div>
  );
}
