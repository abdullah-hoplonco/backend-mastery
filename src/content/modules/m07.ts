import { SCHEMA_VERSION, type Module } from '../schema';
import * as l1 from './m07/lesson-1';
import * as l2 from './m07/lesson-2';
import * as l3 from './m07/lesson-3';
import * as l4 from './m07/lesson-4';
import * as l5 from './m07/lesson-5';
import * as l6 from './m07/lesson-6';
import * as l7 from './m07/lesson-7';
import * as l8 from './m07/lesson-8';
import * as l9 from './m07/lesson-9';

const parts = [l1, l2, l3, l4, l5, l6, l7, l8, l9];

export const module: Module = {
  schemaVersion: SCHEMA_VERSION,
  id: 'M07',
  level: 2,
  title: 'Relational databases I: modeling and query performance',
  outcome: 'You find schema, index, query, pool, and injection defects in agent-written data-access code.',
  prerequisites: ['M05'],
  diagrams: parts.flatMap((p) => p.diagrams),
  glossary: parts.flatMap((p) => p.glossary),
  lessons: parts.map((p) => p.lesson),
};
