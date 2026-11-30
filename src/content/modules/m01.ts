import { SCHEMA_VERSION, type Module } from '../schema';
import * as l1 from './m01/lesson-1';
import * as l2 from './m01/lesson-2';
import * as l3 from './m01/lesson-3';
import * as l4 from './m01/lesson-4';
import * as l5 from './m01/lesson-5';
import * as l6 from './m01/lesson-6';
import * as l7 from './m01/lesson-7';

const parts = [l1, l2, l3, l4, l5, l6, l7];

export const module: Module = {
  schemaVersion: SCHEMA_VERSION,
  id: 'M01',
  level: 1,
  title: 'How servers run',
  outcome: 'You predict how a server process uses CPU, memory, and I/O under concurrent load.',
  prerequisites: ['M00'],
  diagrams: parts.flatMap((p) => p.diagrams),
  glossary: parts.flatMap((p) => p.glossary),
  lessons: parts.map((p) => p.lesson),
};
