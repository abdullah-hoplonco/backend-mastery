import { SCHEMA_VERSION, type Module } from '../schema';
import * as l1 from './m26/lesson-1';
import * as l2 from './m26/lesson-2';
import * as l3 from './m26/lesson-3';
import * as l4 from './m26/lesson-4';
import * as l5 from './m26/lesson-5';
import * as l6 from './m26/lesson-6';
import * as l7 from './m26/lesson-7';
import * as l8 from './m26/lesson-8';
import * as l9 from './m26/lesson-9';

const parts = [l1, l2, l3, l4, l5, l6, l7, l8, l9];

export const module: Module = {
  schemaVersion: SCHEMA_VERSION,
  id: 'M26',
  level: 3,
  title: 'Reliability engineering',
  outcome:
    'You set reliability targets, and you select the patterns that keep a system inside them, including zone failure and DR.',
  prerequisites: ['M18', 'M25'],
  diagrams: parts.flatMap((p) => p.diagrams),
  glossary: parts.flatMap((p) => p.glossary),
  lessons: parts.map((p) => p.lesson),
};
