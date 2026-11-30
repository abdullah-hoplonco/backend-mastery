import { SCHEMA_VERSION, type Module } from '../schema';
import * as l1 from './m36/lesson-1';
import * as l2 from './m36/lesson-2';
import * as l3 from './m36/lesson-3';
import * as l4 from './m36/lesson-4';
import * as l5 from './m36/lesson-5';
import * as l6 from './m36/lesson-6';
import * as l7 from './m36/lesson-7';

const parts = [l1, l2, l3, l4, l5, l6, l7];

export const module: Module = {
  schemaVersion: SCHEMA_VERSION,
  id: 'M36',
  level: 4,
  title: 'Capstone I: full system reviews',
  outcome:
    'You review a full agent-produced proposal, estimate its capacity and cost, and give a decision with evidence.',
  prerequisites: ['M29', 'M30', 'M31', 'M32', 'M33', 'M34', 'M35'],
  diagrams: parts.flatMap((p) => p.diagrams),
  glossary: parts.flatMap((p) => p.glossary),
  lessons: parts.map((p) => p.lesson),
};
