import { SCHEMA_VERSION, type Module } from '../schema';
import * as l1 from './m20/lesson-1';
import * as l2 from './m20/lesson-2';
import * as l3 from './m20/lesson-3';
import * as l4 from './m20/lesson-4';
import * as l5 from './m20/lesson-5';
import * as l6 from './m20/lesson-6';

const parts = [l1, l2, l3, l4, l5, l6];

export const module: Module = {
  schemaVersion: SCHEMA_VERSION,
  id: 'M20',
  level: 3,
  title: 'Compute models',
  outcome: 'You select a compute model for a workload, with its scale, latency, and cost trade-offs.',
  prerequisites: ['M15', 'M16', 'M17'],
  diagrams: parts.flatMap((p) => p.diagrams),
  glossary: parts.flatMap((p) => p.glossary),
  lessons: parts.map((p) => p.lesson),
};
