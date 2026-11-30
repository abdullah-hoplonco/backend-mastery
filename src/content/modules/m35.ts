import { SCHEMA_VERSION, type Module } from '../schema';
import * as l1 from './m35/lesson-1';
import * as l2 from './m35/lesson-2';
import * as l3 from './m35/lesson-3';
import * as l4 from './m35/lesson-4';
import * as l5 from './m35/lesson-5';
import * as l6 from './m35/lesson-6';
import * as l7 from './m35/lesson-7';
import * as l8 from './m35/lesson-8';
import * as l9 from './m35/lesson-9';

const parts = [l1, l2, l3, l4, l5, l6, l7, l8, l9];

export const module: Module = {
  schemaVersion: SCHEMA_VERSION,
  id: 'M35',
  level: 4,
  title: 'Leading AI agents on backend work',
  outcome:
    'You specify, decompose, constrain, and verify backend work that several agents do, and you defend the workflow against untrusted input.',
  prerequisites: ['M28', 'M30'],
  diagrams: parts.flatMap((p) => p.diagrams),
  glossary: parts.flatMap((p) => p.glossary),
  lessons: parts.map((p) => p.lesson),
};
