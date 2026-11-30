import { SCHEMA_VERSION, type Module } from '../schema';
import * as l1 from './m30/lesson-1';
import * as l2 from './m30/lesson-2';
import * as l3 from './m30/lesson-3';
import * as l4 from './m30/lesson-4';
import * as l5 from './m30/lesson-5';
import * as l6 from './m30/lesson-6';
import * as l7 from './m30/lesson-7';
import * as l8 from './m30/lesson-8';
import * as l9 from './m30/lesson-9';

const parts = [l1, l2, l3, l4, l5, l6, l7, l8, l9];

export const module: Module = {
  schemaVersion: SCHEMA_VERSION,
  id: 'M30',
  level: 4,
  title: 'Security engineering',
  outcome: 'You model threats for a system, find security defects in agent output, and design data deletion and edge protection.',
  prerequisites: [],
  diagrams: parts.flatMap((p) => p.diagrams),
  glossary: parts.flatMap((p) => p.glossary),
  lessons: parts.map((p) => p.lesson),
};
