import { SCHEMA_VERSION, type Module } from '../schema';
import * as l1 from './m18/lesson-1';
import * as l2 from './m18/lesson-2';
import * as l3 from './m18/lesson-3';
import * as l4 from './m18/lesson-4';
import * as l5 from './m18/lesson-5';
import * as l6 from './m18/lesson-6';

const parts = [l1, l2, l3, l4, l5, l6];

export const module: Module = {
  schemaVersion: SCHEMA_VERSION,
  id: 'M18',
  level: 3,
  title: 'Distributed systems I: failure, time, and retries',
  outcome:
    'You predict system behavior under partial failure, and you find deadline, retry-amplification, clock, and lock defects.',
  prerequisites: [],
  diagrams: parts.flatMap((p) => p.diagrams),
  glossary: parts.flatMap((p) => p.glossary),
  lessons: parts.map((p) => p.lesson),
};
