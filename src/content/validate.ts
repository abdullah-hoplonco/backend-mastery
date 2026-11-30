import { CATALOG } from './catalog';
import type { Block, Diagram, Lesson, Module, Question } from './schema';
import { checkText, type SteIssue } from './ste';

export interface ValidationReport {
  errors: string[];
  ste: SteIssue[];
}

const TERM_RE = /\{\{term:([^}|]+)(?:\|[^}]+)?\}\}/g;

/** Validate all modules together (ids are global). */
export function validateModules(modules: Module[], opts: { only?: string } = {}): ValidationReport {
  const errors: string[] = [];
  const ste: SteIssue[] = [];
  const err = (m: string) => errors.push(m);
  const only = opts.only;

  const ids = new Map<string, string>();
  const claim = (kind: string, id: string, where: string) => {
    const key = `${kind}:${id}`;
    const prev = ids.get(key);
    if (prev) err(`duplicate ${kind} id "${id}" in ${where} (first in ${prev})`);
    else ids.set(key, where);
  };

  const terms = new Set<string>();
  const diagrams = new Map<string, Diagram>();
  for (const m of modules) {
    for (const t of m.glossary) {
      claim('term', t.id, m.id);
      terms.add(t.id);
    }
    for (const d of m.diagrams) {
      claim('diagram', d.id, m.id);
      diagrams.set(d.id, d);
    }
  }

  const termRefs = (where: string, text: string) => {
    for (const match of text.matchAll(TERM_RE)) {
      const id = match[1] ?? "";
      if (!terms.has(id)) err(`${where}: unknown glossary term "${id}"`);
    }
  };
  const rich = (where: string, text: string | undefined, paragraph = false) => {
    if (text === undefined) return;
    if (typeof text !== 'string') {
      err(`${where}: expected text`);
      return;
    }
    termRefs(where, text);
    ste.push(...checkText(where, text, { paragraph }));
  };

  const block = (where: string, b: Block) => {
    switch (b.kind) {
      case 'p':
        rich(where, b.text, true);
        break;
      case 'list':
        if (b.items.length === 0) err(`${where}: empty list`);
        b.items.forEach((t, i) => rich(`${where}.item${i + 1}`, t));
        break;
      case 'notice':
        rich(where, b.text, true);
        break;
      case 'diagram':
        if (!diagrams.has(b.diagramId)) err(`${where}: unknown diagram "${b.diagramId}"`);
        rich(where, b.caption);
        break;
      case 'artifact':
        if (b.artifact.lines.length === 0) err(`${where}: empty artifact`);
        break;
      case 'table':
        b.rows.forEach((r, i) => {
          if (r.length !== b.head.length) err(`${where}: table row ${i + 1} has ${r.length} cells, head has ${b.head.length}`);
          r.forEach((c) => termRefs(where, c));
        });
        break;
      case 'ask':
        rich(`${where}.q`, b.question);
        rich(`${where}.a`, b.answer, true);
        break;
      case 'metric': {
        const c = b.chart;
        for (const s of c.series) {
          if (s.points.length !== c.x.length) err(`${where}: metric series "${s.label}" has ${s.points.length} points, x has ${c.x.length}`);
        }
        break;
      }
      case 'trace':
        if (b.spans.length === 0) err(`${where}: empty trace`);
        break;
      default:
        err(`${where}: unknown block kind ${(b as { kind: string }).kind}`);
    }
  };

  const options = (where: string, opts: { id: string; text: string; correct: boolean; why: string }[], multiple: boolean) => {
    if (opts.length < 2) err(`${where}: needs at least 2 options`);
    const correct = opts.filter((o) => o.correct).length;
    if (correct === 0) err(`${where}: no correct option`);
    if (!multiple && correct !== 1) err(`${where}: single choice needs exactly 1 correct option (has ${correct})`);
    const seen = new Set<string>();
    for (const o of opts) {
      if (seen.has(o.id)) err(`${where}: duplicate option id ${o.id}`);
      seen.add(o.id);
      if (!o.why) err(`${where}.${o.id}: missing why`);
      rich(`${where}.${o.id}`, o.text);
      rich(`${where}.${o.id}.why`, o.why);
    }
  };

  const question = (where: string, q: Question) => {
    claim('question', q.id, where);
    rich(`${q.id}.prompt`, q.prompt);
    rich(`${q.id}.explanation`, q.explanation, true);
    if (q.diagramId && !diagrams.has(q.diagramId)) err(`${q.id}: unknown diagram "${q.diagramId}"`);
    switch (q.type) {
      case 'choice':
        options(q.id, q.options, Boolean(q.multiple));
        break;
      case 'order':
        if (q.items.length < 3) err(`${q.id}: order needs at least 3 items`);
        q.items.forEach((it) => rich(`${q.id}.${it.id}`, it.text));
        break;
      case 'numeric':
        if (!Number.isFinite(q.answer)) err(`${q.id}: answer is not a number`);
        if (q.tolerance.kind === 'ratio' && q.tolerance.factor < 1) err(`${q.id}: ratio factor must be >= 1`);
        if (q.steps.length === 0) err(`${q.id}: numeric needs steps`);
        q.steps.forEach((s, i) => rich(`${q.id}.step${i + 1}`, s));
        break;
      case 'defect': {
        const n = q.artifact.lines.length;
        // defects.length === 0 is a clean artifact (correct answer: approve). It must say so in the explanation.
        const used = new Set<number>();
        for (const d of [...q.defects, ...(q.decoys ?? [])]) {
          if (d.lines.length === 0) err(`${q.id}: defect/decoy with no lines`);
          for (const l of d.lines) {
            if (l < 1 || l > n) err(`${q.id}: line ${l} outside artifact (1..${n})`);
            if (used.has(l)) err(`${q.id}: line ${l} is in more than one defect/decoy`);
            used.add(l);
          }
        }
        q.defects.forEach((d, i) => {
          rich(`${q.id}.defect${i + 1}.title`, d.title);
          rich(`${q.id}.defect${i + 1}.why`, d.why);
          rich(`${q.id}.defect${i + 1}.fix`, d.fix);
        });
        break;
      }
      case 'match':
        if (q.pairs.length < 3) err(`${q.id}: match needs at least 3 pairs`);
        if (new Set(q.pairs.map((p) => p.right)).size !== q.pairs.length) err(`${q.id}: match right sides must be unique`);
        break;
      case 'written':
        if (q.rubric.length < 3) err(`${q.id}: written needs at least 3 rubric items`);
        if (q.passCount < 1 || q.passCount > q.rubric.length) err(`${q.id}: passCount out of range`);
        q.modelAnswer.forEach((t, i) => rich(`${q.id}.model${i + 1}`, t));
        q.rubric.forEach((r) => rich(`${q.id}.${r.id}`, r.text));
        break;
      case 'drill':
        if (q.steps.length < 2) err(`${q.id}: drill needs at least 2 steps`);
        q.steps.forEach((s) => {
          s.situation.forEach((b, i) => block(`${q.id}.${s.id}.b${i + 1}`, b));
          rich(`${q.id}.${s.id}.prompt`, s.prompt);
          options(`${q.id}.${s.id}`, s.options, false);
        });
        q.debrief.forEach((t, i) => rich(`${q.id}.debrief${i + 1}`, t));
        break;
      default:
        err(`${where}: unknown question type ${(q as { type: string }).type}`);
    }
  };

  const lesson = (m: Module, l: Lesson) => {
    const w = l.id;
    claim('lesson', l.id, m.id);
    if (!l.id.startsWith(m.id.slice(1) + '.')) err(`${w}: lesson id must start with ${m.id.slice(1)}.`);
    if (l.objectives.length < 1 || l.objectives.length > 3) err(`${w}: needs 1-3 objectives`);
    const cap = l.format === 'capstone';
    if (cap) {
      if (l.pretest.length > 3) err(`${w}: capstone needs 0-3 pretest questions (has ${l.pretest.length})`);
      if (l.segments.length < 1 || l.segments.length > 3) err(`${w}: capstone needs 1-3 brief segments (has ${l.segments.length})`);
      if (l.failureModes.length > 3) err(`${w}: capstone needs 0-3 failure modes`);
      if (l.minutes < 20 || l.minutes > 30) err(`${w}: capstone minutes must be 20-30`);
    } else {
      if (l.pretest.length < 2 || l.pretest.length > 3) err(`${w}: needs 2-3 pretest questions (has ${l.pretest.length})`);
      if (l.segments.length < 3 || l.segments.length > 6) err(`${w}: needs 3-6 segments (has ${l.segments.length})`);
      if (l.failureModes.length < 2 || l.failureModes.length > 3) err(`${w}: needs 2-3 failure modes`);
      if (l.minutes < 15 || l.minutes > 25) err(`${w}: minutes must be 15-25`);
    }
    if (l.retrieval.length < 4 || l.retrieval.length > 6) err(`${w}: needs 4-6 retrieval questions (has ${l.retrieval.length})`);
    if (l.checklist.length < 4 || l.checklist.length > 6) err(`${w}: needs 4-6 checklist items`);
    if (l.worked.steps.length < 4 || l.worked.steps.length > 7) err(`${w}: worked example needs 4-7 steps`);
    if (!l.worked.steps.some((s) => s.fade > 0)) err(`${w}: worked example needs at least one faded step`);
    const blocks = l.segments.flatMap((s) => s.blocks);
    if (!blocks.some((b) => b.kind === 'diagram')) err(`${w}: needs at least one diagram`);
    if (!cap && !blocks.some((b) => b.kind === 'ask')) err(`${w}: needs at least one ask block`);
    for (const t of l.glossary) if (!terms.has(t)) err(`${w}: glossary id "${t}" is not defined`);

    l.objectives.forEach((o, i) => rich(`${w}.objective${i + 1}`, o));
    l.scenario.forEach((b, i) => block(`${w}.scenario.b${i + 1}`, b));
    for (const s of l.segments) {
      claim('segment', s.id, w);
      s.blocks.forEach((b, i) => block(`${s.id}.b${i + 1}`, b));
    }
    l.worked.problem.forEach((b, i) => block(`${w}.worked.problem.b${i + 1}`, b));
    l.worked.steps.forEach((s, i) => rich(`${w}.worked.step${i + 1}`, s.text));
    rich(`${w}.worked.result`, l.worked.result);
    l.failureModes.forEach((f, i) => {
      rich(`${w}.fm${i + 1}.symptom`, f.symptom);
      rich(`${w}.fm${i + 1}.signals`, f.signals);
      rich(`${w}.fm${i + 1}.fix`, f.fix);
    });
    l.checklist.forEach((c, i) => rich(`${w}.check${i + 1}`, c));
    l.pretest.forEach((q) => question(`${w}.pretest`, q));
    question(`${w}.drill`, l.drill);
    l.retrieval.forEach((q) => question(`${w}.retrieval`, q));
  };

  const diagram = (d: Diagram) => {
    const w = d.id;
    if (d.cols > 5) err(`${w}: cols must be <= 5 (has ${d.cols})`);
    if (d.rows > 7) err(`${w}: rows must be <= 7 (has ${d.rows})`);
    const known = new Set<string>();
    const cells = new Set<string>();
    for (const n of d.nodes) {
      if (known.has(n.id)) err(`${w}: duplicate node id ${n.id}`);
      known.add(n.id);
      if (n.col < 0 || n.col >= d.cols || n.row < 0 || n.row >= d.rows) err(`${w}: node ${n.id} outside grid`);
      const cell = `${n.col},${n.row}`;
      if (cells.has(cell)) err(`${w}: two nodes in cell ${cell}`);
      cells.add(cell);
      if (n.label.length > 18) err(`${w}: node ${n.id} label too long (${n.label.length} > 18)`);
      if (n.sub && n.sub.length > 20) err(`${w}: node ${n.id} sub too long (${n.sub.length} > 20)`);
    }
    for (const e of d.edges) {
      if (known.has(e.id)) err(`${w}: duplicate id ${e.id}`);
      known.add(e.id);
      if (!d.nodes.some((n) => n.id === e.from)) err(`${w}: edge ${e.id} from unknown node ${e.from}`);
      if (!d.nodes.some((n) => n.id === e.to)) err(`${w}: edge ${e.id} to unknown node ${e.to}`);
      if (e.label && e.label.length > 16) err(`${w}: edge ${e.id} label too long (${e.label.length} > 16)`);
    }
    for (const g of d.groups ?? []) {
      if (known.has(g.id)) err(`${w}: duplicate id ${g.id}`);
      known.add(g.id);
    }
    for (const f of d.failures ?? []) if (!known.has(f)) err(`${w}: failure ref ${f} unknown`);
    (d.steps ?? []).forEach((s, i) => {
      for (const id of [...(s.active ?? []), ...(s.failed ?? [])]) if (!known.has(id)) err(`${w}: step ${i + 1} refers to unknown id ${id}`);
      if (s.packet && !d.edges.some((e) => e.id === s.packet)) err(`${w}: step ${i + 1} packet edge ${s.packet} unknown`);
      rich(`${w}.step${i + 1}`, s.caption);
    });
  };

  for (const m of modules) {
    claim('module', m.id, 'registry');
    if (only && m.id !== only) continue;
    const plan = CATALOG.find((c) => c.id === m.id);
    if (!plan) err(`${m.id}: not in docs/CURRICULUM.md`);
    else {
      if (plan.level !== m.level) err(`${m.id}: level ${m.level} differs from curriculum level ${plan.level}`);
      const planIds = plan.lessons.map((l) => l.id).join(',');
      const ids2 = m.lessons.map((l) => l.id).join(',');
      if (planIds !== ids2) err(`${m.id}: lesson ids [${ids2}] differ from curriculum [${planIds}]`);
    }
    rich(`${m.id}.outcome`, m.outcome);
    m.glossary.forEach((t) => rich(`${m.id}.term.${t.id}`, t.definition));
    m.diagrams.forEach(diagram);
    m.lessons.forEach((l) => lesson(m, l));
  }

  return { errors, ste };
}
