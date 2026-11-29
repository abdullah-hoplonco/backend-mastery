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
 */
const files = import.meta.glob<{ module: Module }>('./modules/m*.ts', { eager: true });

export const MODULES: Module[] = Object.values(files)
  .map((f) => f.module)
  .filter((m): m is Module => Boolean(m) && m.schemaVersion === SCHEMA_VERSION)
  .sort((a, b) => a.id.localeCompare(b.id));

const moduleById = new Map(MODULES.map((m) => [m.id, m]));
const lessonById = new Map<string, Lesson>();
const lessonModule = new Map<string, string>();
const diagramById = new Map<string, Diagram>();
const termById = new Map<string, GlossaryTerm>();
const questionById = new Map<string, Question>();
const questionLesson = new Map<string, string>();

export function lessonQuestions(lesson: Lesson): Question[] {
  return [...lesson.pretest, lesson.drill, ...lesson.retrieval];
}

for (const m of MODULES) {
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

export const PLAN: PlanModule[] = CATALOG.map((c) => {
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

export const planByLevel = (level: Level) => PLAN.filter((m) => m.level === level);
export const planModule = (id: string) => PLAN.find((m) => m.id === id);
