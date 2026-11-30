import { SCHEMA_VERSION, type Module } from '../schema';
import * as l1 from './m14/lesson-1';
import * as l2 from './m14/lesson-2';
import * as l3 from './m14/lesson-3';
import * as l4 from './m14/lesson-4';
import * as l5 from './m14/lesson-5';
import * as l6 from './m14/lesson-6';
import * as l7 from './m14/lesson-7';
import * as l8 from './m14/lesson-8';

const parts = [l1, l2, l3, l4, l5, l6, l7, l8];

export const module: Module = {
  schemaVersion: SCHEMA_VERSION,
  id: 'M14',
  level: 2,
  title: 'Authentication and authorization',
  outcome: 'You find identity, token, access-control, and secret defects in agent-written services.',
  prerequisites: ['M06', 'M07'],
  diagrams: parts.flatMap((p) => p.diagrams),
  glossary: parts.flatMap((p) => p.glossary),
  lessons: parts.map((p) => p.lesson),
};
