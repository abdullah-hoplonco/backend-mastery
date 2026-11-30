import { SCHEMA_VERSION, type Module } from '../schema';
import * as l1 from './m29/lesson-1';
import * as l2 from './m29/lesson-2';
import * as l3 from './m29/lesson-3';
import * as l4 from './m29/lesson-4';
import * as l5 from './m29/lesson-5';
import * as l6 from './m29/lesson-6';
import * as l7 from './m29/lesson-7';
import * as l8 from './m29/lesson-8';
import * as l9 from './m29/lesson-9';

const parts = [l1, l2, l3, l4, l5, l6, l7, l8, l9];

export const module: Module = {
  schemaVersion: SCHEMA_VERSION,
  id: 'M29',
  level: 4,
  title: 'Architecture styles and decisions',
  outcome:
    'You select an architecture style, a region topology, and a blast-radius boundary for a team and a product, and you record the decision.',
  prerequisites: [],
  diagrams: parts.flatMap((p) => p.diagrams),
  glossary: parts.flatMap((p) => p.glossary),
  lessons: parts.map((p) => p.lesson),
};
