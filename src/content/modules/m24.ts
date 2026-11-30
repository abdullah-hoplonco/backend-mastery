import { SCHEMA_VERSION, type Module } from '../schema';
import * as l1 from './m24/lesson-1';
import * as l2 from './m24/lesson-2';
import * as l3 from './m24/lesson-3';
import * as l4 from './m24/lesson-4';
import * as l5 from './m24/lesson-5';
import * as l6 from './m24/lesson-6';
import * as l7 from './m24/lesson-7';

const parts = [l1, l2, l3, l4, l5, l6, l7];

export const module: Module = {
  schemaVersion: SCHEMA_VERSION,
  id: 'M24',
  level: 3,
  title: 'Performance and capacity',
  outcome: 'You estimate load and capacity, and you find the bottleneck from metrics.',
  prerequisites: ['M18', 'M19'],
  diagrams: parts.flatMap((p) => p.diagrams),
  glossary: parts.flatMap((p) => p.glossary),
  lessons: parts.map((p) => p.lesson),
};
