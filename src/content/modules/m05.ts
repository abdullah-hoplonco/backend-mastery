import { SCHEMA_VERSION, type Module } from '../schema';
import * as l1 from './m05/lesson-1';
import * as l2 from './m05/lesson-2';
import * as l3 from './m05/lesson-3';
import * as l4 from './m05/lesson-4';
import * as l5 from './m05/lesson-5';
import * as l6 from './m05/lesson-6';

const parts = [l1, l2, l3, l4, l5, l6];

export const module: Module = {
  schemaVersion: SCHEMA_VERSION,
  id: 'M05',
  level: 1,
  title: 'The full request path',
  outcome: 'You trace one request through every hop, and you find the hop that adds latency or fails.',
  prerequisites: ['M02', 'M04'],
  diagrams: parts.flatMap((p) => p.diagrams),
  glossary: parts.flatMap((p) => p.glossary),
  lessons: parts.map((p) => p.lesson),
};
