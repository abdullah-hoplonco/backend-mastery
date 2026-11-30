/**
 * Content schema for Backend Mastery.
 *
 * Content is data. The engine reads these types and nothing else.
 * Adding a module = adding one file under src/content/modules and one line
 * in src/content/registry.ts. No engine change.
 *
 * Versioning: every module declares `schemaVersion`. The engine supports
 * SCHEMA_VERSION only. A breaking change to these types increments it and
 * adds a migration note to CHANGELOG.md.
 *
 * ---------------------------------------------------------------------------
 * RichText markup (all fields typed RichText):
 *   {{term:load-balancer}}             glossary term, shows the term name
 *   {{term:load-balancer|balancers}}   glossary term, custom display text
 *   `SELECT 1`                         monospace (technical names, code)
 *   **key point**                      signal (strong emphasis)
 * No other markup. No HTML.
 *
 * Language rule: ASD-STE100. Procedural sentences max 20 words.
 * Descriptive sentences max 25 words. Max 6 sentences per paragraph.
 * The content test (src/content/content.test.ts) enforces the limits.
 * ---------------------------------------------------------------------------
 */

export const SCHEMA_VERSION = 1 as const;

export type Id = string;
export type RichText = string;
export type Level = 1 | 2 | 3 | 4;

/* ------------------------------------------------------------------ */
/* Artifacts: agent output, logs, config. Shown with line numbers.     */
/* ------------------------------------------------------------------ */

export type ArtifactLanguage =
  | 'sql'
  | 'hcl'
  | 'yaml'
  | 'ts'
  | 'json'
  | 'http'
  | 'shell'
  | 'log'
  | 'text'
  | 'promql'
  | 'dockerfile'
  | 'markdown';

export interface Artifact {
  /** File name or source, e.g. "orders/handler.ts" or "agent design note". */
  title: string;
  language: ArtifactLanguage;
  /** One string per line. Line numbers start at 1. */
  lines: string[];
}

/* ------------------------------------------------------------------ */
/* Telemetry blocks for failure drills.                                */
/* ------------------------------------------------------------------ */

export interface MetricSeries {
  label: string;
  /** One value per x position. Use null for a gap. */
  points: (number | null)[];
}

export interface MetricChart {
  title: string;
  unit: string;
  /** Labels for x positions, e.g. ["10:00","10:01",...]. Same length as points. */
  x: string[];
  series: MetricSeries[];
  /** Optional horizontal line, e.g. an SLO or a limit. */
  threshold?: { value: number; label: string };
}

export interface TraceSpan {
  name: string;
  service: string;
  /** Milliseconds from the trace start. */
  start: number;
  /** Milliseconds. */
  duration: number;
  /** Nesting depth. 0 = root span. */
  depth: number;
  error?: boolean;
}

/* ------------------------------------------------------------------ */
/* Blocks: the units of lesson text.                                    */
/* ------------------------------------------------------------------ */

export type Block =
  | { kind: 'p'; text: RichText }
  | { kind: 'list'; ordered?: boolean; items: RichText[] }
  /** WARNING = risk of data loss, security exposure, or outage. CAUTION = risk of damage to a system or wrong result. NOTE = signal only. */
  | { kind: 'notice'; level: 'warning' | 'caution' | 'note'; text: RichText }
  | { kind: 'diagram'; diagramId: Id; caption?: RichText }
  | { kind: 'artifact'; artifact: Artifact }
  | { kind: 'table'; head: RichText[]; rows: RichText[][] }
  /** Elaborative interrogation: the learner thinks, then reveals the answer. */
  | { kind: 'ask'; question: RichText; answer: RichText }
  | { kind: 'metric'; chart: MetricChart }
  | { kind: 'trace'; title: string; spans: TraceSpan[] };

export interface Segment {
  id: Id;
  heading: string;
  /** Keep each diagram in the same segment as the text that explains it (dual coding). */
  blocks: Block[];
}

/* ------------------------------------------------------------------ */
/* Diagrams: declarative, grid-based. The engine draws them as SVG.     */
/* ------------------------------------------------------------------ */

/**
 * Visual grammar (see docs/DESIGN-SYSTEM.md, section 7):
 *   client     rectangle with a heavy top rule
 *   service    rectangle
 *   process    rectangle, thin stroke (OS process, thread, worker)
 *   balancer   hexagon (load balancer, gateway, proxy, router)
 *   datastore  cylinder
 *   cache      cylinder, dashed outline (data can disappear)
 *   queue      rectangle with message slots (queue, stream, topic)
 *   external   rectangle, dashed outline (third party, outside your control)
 *   note       text only, no outline
 */
export type NodeKind =
  | 'client'
  | 'service'
  | 'process'
  | 'balancer'
  | 'datastore'
  | 'cache'
  | 'queue'
  | 'external'
  | 'note';

export interface DiagramNode {
  id: Id;
  kind: NodeKind;
  /** Max about 16 characters to stay legible at 360px. */
  label: string;
  /** Second line, smaller. Max about 18 characters. */
  sub?: string;
  /** Grid column, 0-based. */
  col: number;
  /** Grid row, 0-based. */
  row: number;
}

/**
 *   sync   solid line, filled arrow    (request that waits for a reply)
 *   async  dashed line, open arrow     (message, no wait)
 *   reply  dotted line, filled arrow   (response to a sync call)
 *   link   solid line, no arrow        (association, replication link)
 */
export type EdgeKind = 'sync' | 'async' | 'reply' | 'link';

export interface DiagramEdge {
  id: Id;
  from: Id;
  to: Id;
  kind: EdgeKind;
  /** Short label, max about 14 characters. */
  label?: string;
  /** Draw the label below/right of the line instead of above/left. */
  labelSide?: 'a' | 'b';
}

/** Boundary such as an availability zone, a VPC, a host, or a process. Dashed rectangle. */
export interface DiagramGroup {
  id: Id;
  label: string;
  col: number;
  row: number;
  /** Width and height in grid cells. */
  w: number;
  h: number;
}

export interface DiagramStep {
  caption: RichText;
  /** Node, edge, or group ids to highlight. Others are dimmed. */
  active?: Id[];
  /** Node or edge ids to mark as failed (error color + failure marker). */
  failed?: Id[];
  /** Edge id along which a message moves (motion explains state change). */
  packet?: Id;
}

export interface Diagram {
  id: Id;
  title: string;
  /** Grid size. Keep cols <= 5 for phone legibility; the viewer allows pan/zoom. */
  cols: number;
  rows: number;
  nodes: DiagramNode[];
  edges: DiagramEdge[];
  groups?: DiagramGroup[];
  /** Static failure points (node or edge ids). */
  failures?: Id[];
  /** Optional step-through sequence. */
  steps?: DiagramStep[];
}

/* ------------------------------------------------------------------ */
/* Questions                                                            */
/* ------------------------------------------------------------------ */

/** Which of the eight exercise types (plus plain recall) a question trains. */
export type ExerciseType =
  | 'recall'
  | 'predict'
  | 'defect'
  | 'tradeoff'
  | 'drill'
  | 'estimate'
  | 'label'
  | 'order'
  | 'spec'
  | 'review';

/**
 * Lead-level proofs (docs/CURRICULUM.md section 4).
 *   a predict, b review, c decide and specify, d estimate, e operate.
 */
export type Proof = 'a' | 'b' | 'c' | 'd' | 'e';

interface QuestionBase {
  /** Globally unique. Convention: "<lessonId>.<slot>", e.g. "03.2.r1". */
  id: Id;
  exercise: ExerciseType;
  /** The proofs this question gives evidence for. Level exams use it for proof weights. */
  proofs?: Proof[];
  prompt: RichText;
  artifact?: Artifact;
  diagramId?: Id;
  /** Shown after every answer. Says why the correct answer is correct. */
  explanation: RichText;
}

export interface ChoiceOption {
  id: Id;
  text: RichText;
  correct: boolean;
  /** Why this option is right or wrong. Required for every option. */
  why: RichText;
}

export interface ChoiceQuestion extends QuestionBase {
  type: 'choice';
  /** true = select all that apply. */
  multiple?: boolean;
  options: ChoiceOption[];
  /** Ask for a written reason before feedback (trade-off decisions). Not graded. */
  justify?: boolean;
}

export interface OrderQuestion extends QuestionBase {
  type: 'order';
  /** Items in the CORRECT order. The engine shuffles them. */
  items: { id: Id; text: RichText }[];
}

export interface NumericQuestion extends QuestionBase {
  type: 'numeric';
  unit: string;
  answer: number;
  /** ratio: accept answer/factor .. answer*factor (estimation). abs: accept answer ± value. */
  tolerance: { kind: 'ratio'; factor: number } | { kind: 'abs'; value: number };
  /** Worked solution steps, shown in feedback. */
  steps: RichText[];
}

export interface DefectQuestion extends QuestionBase {
  type: 'defect';
  artifact: Artifact;
  /**
   * Each defect is one or more line numbers (1-based). The learner finds a defect by marking any of its lines.
   * An EMPTY list makes a clean artifact: the correct answer is "Approve". Any marked line is a false blocker.
   */
  defects: { lines: number[]; title: RichText; why: RichText; fix: RichText }[];
  /** Lines that look suspicious but are correct. Marking one counts as a false positive. */
  decoys?: { lines: number[]; why: RichText }[];
}

export interface MatchQuestion extends QuestionBase {
  type: 'match';
  /** left = item (e.g. diagram marker "A"), right = correct label. The engine shuffles the right side. */
  pairs: { id: Id; left: RichText; right: RichText }[];
}

export interface WrittenQuestion extends QuestionBase {
  type: 'written';
  modelAnswer: RichText[];
  /** The learner checks each rubric item that the answer meets. Correct when >= passCount items are met. */
  rubric: { id: Id; text: RichText }[];
  passCount: number;
}

export interface DrillStep {
  id: Id;
  /** Telemetry and context for this step: metric, trace, artifact (logs), p. */
  situation: Block[];
  prompt: RichText;
  options: ChoiceOption[];
}

export interface DrillQuestion extends QuestionBase {
  type: 'drill';
  steps: DrillStep[];
  /** Short debrief shown at the end. */
  debrief: RichText[];
}

export type Question =
  | ChoiceQuestion
  | OrderQuestion
  | NumericQuestion
  | DefectQuestion
  | MatchQuestion
  | WrittenQuestion
  | DrillQuestion;

/* ------------------------------------------------------------------ */
/* Lessons and modules                                                  */
/* ------------------------------------------------------------------ */

export interface WorkedStep {
  text: RichText;
  /**
   * Fading level (expertise reversal). The engine hides this step and asks the
   * learner to produce it when the learner's fade stage >= fade.
   *   0 = never hidden, 1 = hidden from stage 1, 2 = hidden from stage 2.
   */
  fade: 0 | 1 | 2;
}

export interface WorkedExample {
  title: string;
  problem: Block[];
  steps: WorkedStep[];
  result: RichText;
}

export interface FailureMode {
  title: string;
  /** What breaks. */
  symptom: RichText;
  /** How it shows in logs, metrics, or traces. */
  signals: RichText;
  /** How to fix or prevent it. */
  fix: RichText;
}

export interface Lesson {
  /** "NN.k", e.g. "03.2". Matches docs/CURRICULUM.md. */
  id: Id;
  title: string;
  /**
   * standard (default): the 10-part template.
   * capstone: brief (scenario + 1-3 segments), review (drill), debrief (worked = model answer),
   * then recall and checklist. Pretest and failure modes are optional (0 allowed).
   */
  format?: 'standard' | 'capstone';
  minutes: number;
  /** 1-3 measurable outcomes. */
  objectives: RichText[];
  /** 2-3 questions before teaching. */
  pretest: Question[];
  /** Concrete scenario before abstraction. */
  scenario: Block[];
  /** Core concept in small segments. */
  segments: Segment[];
  worked: WorkedExample;
  failureModes: FailureMode[];
  /** Agent-review drill: find the defect in realistic agent output. */
  drill: Question;
  /** Recall questions. All enter spaced review. */
  retrieval: Question[];
  /** What to verify in a review. */
  checklist: RichText[];
  /** Glossary term ids first taught in this lesson. */
  glossary: Id[];
}

export interface GlossaryTerm {
  id: Id;
  term: string;
  definition: RichText;
  aws?: string;
  gcp?: string;
  azure?: string;
}

export interface Module {
  schemaVersion: typeof SCHEMA_VERSION;
  /** "M00" .. "M37". Matches docs/CURRICULUM.md. */
  id: Id;
  level: Level;
  title: string;
  outcome: RichText;
  prerequisites: Id[];
  lessons: Lesson[];
  diagrams: Diagram[];
  glossary: GlossaryTerm[];
}

/* ------------------------------------------------------------------ */
/* Catalog: the full course plan, including modules not yet authored.  */
/* ------------------------------------------------------------------ */

export interface CatalogLesson {
  id: Id;
  title: string;
  objective: string;
}

export interface CatalogModule {
  id: Id;
  level: Level;
  title: string;
  outcome: string;
  prerequisites: Id[];
  lessons: CatalogLesson[];
}

export const LEVEL_NAMES: Record<Level, string> = {
  1: 'Foundations',
  2: 'Practitioner',
  3: 'Senior',
  4: 'Lead',
};
