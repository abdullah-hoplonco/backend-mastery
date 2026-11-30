import { SCHEMA_VERSION, type Module } from '../schema';
import * as l1 from './m31/lesson-1';
import * as l2 from './m31/lesson-2';
import * as l3 from './m31/lesson-3';
import * as l4 from './m31/lesson-4';
import * as l5 from './m31/lesson-5';
import * as l6 from './m31/lesson-6';

const parts = [l1, l2, l3, l4, l5, l6];

export const module: Module = {
  schemaVersion: SCHEMA_VERSION,
  id: 'M31',
  level: 4,
  title: 'Cost engineering',
  outcome: 'You estimate the cost of a design, find the designs that cause runaway cost, and calculate break-even points.',
  prerequisites: [],
  diagrams: parts.flatMap((p) => p.diagrams),
  glossary: parts.flatMap((p) => p.glossary),
  lessons: parts.map((p) => p.lesson),
};
