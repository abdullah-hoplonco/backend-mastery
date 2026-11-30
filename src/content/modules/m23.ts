import { SCHEMA_VERSION, type Module } from '../schema';
import * as l1 from './m23/lesson-1';
import * as l2 from './m23/lesson-2';
import * as l3 from './m23/lesson-3';
import * as l4 from './m23/lesson-4';
import * as l5 from './m23/lesson-5';
import * as l6 from './m23/lesson-6';
import * as l7 from './m23/lesson-7';
import * as l8 from './m23/lesson-8';

const parts = [l1, l2, l3, l4, l5, l6, l7, l8];

export const module: Module = {
  schemaVersion: SCHEMA_VERSION,
  id: 'M23',
  level: 3,
  title: 'Data at scale',
  outcome:
    'You plan scale-out and schema changes with no downtime and no data loss, and you enforce tenant isolation in each layer.',
  prerequisites: ['M09', 'M14', 'M19', 'M21'],
  diagrams: parts.flatMap((p) => p.diagrams),
  glossary: parts.flatMap((p) => p.glossary),
  lessons: parts.map((p) => p.lesson),
};
