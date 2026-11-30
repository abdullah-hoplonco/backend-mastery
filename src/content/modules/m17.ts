import { SCHEMA_VERSION, type Module } from '../schema';
import * as l1 from './m17/lesson-1';
import * as l2 from './m17/lesson-2';
import * as l3 from './m17/lesson-3';
import * as l4 from './m17/lesson-4';
import * as l5 from './m17/lesson-5';
import * as l6 from './m17/lesson-6';

const parts = [l1, l2, l3, l4, l5, l6];

export const module: Module = {
  schemaVersion: SCHEMA_VERSION,
  id: 'M17',
  level: 2,
  title: 'Cloud foundations II: networks and private connectivity',
  outcome: 'You review cloud network config for exposure, address planning, egress cost, and private connectivity.',
  prerequisites: ['M11', 'M12', 'M16'],
  diagrams: parts.flatMap((p) => p.diagrams),
  glossary: parts.flatMap((p) => p.glossary),
  lessons: parts.map((p) => p.lesson),
};
