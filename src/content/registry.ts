import { CATALOG } from './catalog';
import {
  SCHEMA_VERSION,
  type CatalogModule,
  type Diagram,
  type GlossaryTerm,
  type Lesson,
  type Level,
  type Module,
  type Question,
} from './schema';

/**
 * The content registry. It finds every module file automatically.
 * Adding a module needs no change here.
 *
 * Each module is a separate chunk. loadContent() loads all chunks in parallel
 * before the app renders (main.tsx), so that every lookup below stays synchronous.
 * A content update then downloads only the changed module chunks.
 */
const loaders = import.meta.glob<{ module: Module }>('./modules/m*.ts');

/** Filled by loadContent(). The array identity never changes. */
export const MODULES: Module[] = [];

const moduleById = new Map<string, Module>();
const lessonById = new Map<string, Lesson>();
const lessonModule = new Map<string, string>();
const diagramById = new Map<string, Diagram>();
const termById = new Map<string, GlossaryTerm>();
const questionById = new Map<string, Question>();
const questionLesson = new Map<string, string>();

export function lessonQuestions(lesson: Lesson): Question[] {
  return [...lesson.pretest, lesson.drill, ...lesson.retrieval];
}

let loading: Promise<void> | null = null;

/** Module files that failed to load (import error). */
export const LOAD_ERRORS: string[] = [];

/** Loads every module once. Safe to call more than once. */
export function loadContent(): Promise<void> {
  loading ??= Promise.allSettled(Object.entries(loaders).map(([path, load]) => load().catch((e: unknown) => Promise.reject(new Error(`${path}: ${String(e)}`))))).then((results) => {
    // A module that fails to load is skipped (it shows as "in preparation"). The content test reports it.
    LOAD_ERRORS.splice(0, LOAD_ERRORS.length, ...results.flatMap((r) => (r.status === 'rejected' ? [String(r.reason)] : [])));
    const mods = results
      .flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []))
      .map((f) => f.module)
      .filter((m): m is Module => Boolean(m) && m.schemaVersion === SCHEMA_VERSION)
      .sort((a, b) => a.id.localeCompare(b.id));
    register(mods);
  });
  return loading;
}

function register(mods: Module[]) {
  MODULES.splice(0, MODULES.length, ...mods);
  for (const m of mods) {
    moduleById.set(m.id, m);
    for (const d of m.diagrams) diagramById.set(d.id, d);
    for (const t of m.glossary) if (!termById.has(t.id)) termById.set(t.id, t);
    for (const l of m.lessons) {
      lessonById.set(l.id, l);
      lessonModule.set(l.id, m.id);
      for (const q of lessonQuestions(l)) {
        questionById.set(q.id, q);
        questionLesson.set(q.id, l.id);
      }
    }
  }
  PLAN.splice(0, PLAN.length, ...buildPlan());
}

export const getModule = (id: string) => moduleById.get(id);
export const getLesson = (id: string) => lessonById.get(id);
export const getDiagram = (id: string) => diagramById.get(id);
export const getTerm = (id: string) => termById.get(id);
export const getQuestion = (id: string) => questionById.get(id);
export const lessonOfQuestion = (qid: string) => questionLesson.get(qid);
export const moduleOfLesson = (lid: string) => lessonModule.get(lid);
export const allTerms = () => [...termById.values()].sort((a, b) => a.term.localeCompare(b.term));

/** The full plan: catalog entries, with an `authored` flag. */
export interface PlanModule extends CatalogModule {
  authored: boolean;
}

/** Filled by loadContent(). The array identity never changes. */
export const PLAN: PlanModule[] = [];

function buildPlan(): PlanModule[] {
  return CATALOG.map((c) => {
    const m = moduleById.get(c.id);
    if (!m) return { ...c, authored: false };
    // Authored content is the source of truth for lesson titles.
    return {
      ...c,
      title: m.title,
      outcome: c.outcome,
      prerequisites: m.prerequisites,
      lessons: m.lessons.map((l) => ({
        id: l.id,
        title: l.title,
        objective: l.objectives[0] ?? '',
      })),
      authored: true,
    };
  });
}

export const planByLevel = (level: Level) => PLAN.filter((m) => m.level === level);
export const planModule = (id: string) => PLAN.find((m) => m.id === id);
