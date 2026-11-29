import { SCHEMA_VERSION, type Module } from '../schema';
import * as l1 from './m02/lesson-1';
import * as l2 from './m02/lesson-2';
import * as l3 from './m02/lesson-3';
import * as l4 from './m02/lesson-4';
import * as l5 from './m02/lesson-5';
import * as l6 from './m02/lesson-6';

const parts = [l1, l2, l3, l4, l5, l6];

export const module: Module = {
  schemaVersion: SCHEMA_VERSION,
  id: 'M02',
  level: 1,
  title: 'Operating a Linux server',
  outcome: 'You diagnose common server faults from error messages, kernel logs, and resource metrics.',
  prerequisites: ['M01'],
  diagrams: parts.flatMap((p) => p.diagrams),
  glossary: parts.flatMap((p) => p.glossary),
  lessons: parts.map((p) => p.lesson),
};
