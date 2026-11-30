import { SCHEMA_VERSION, type Module } from '../schema';
import * as l1 from './m09/lesson-1';
import * as l2 from './m09/lesson-2';
import * as l3 from './m09/lesson-3';
import * as l4 from './m09/lesson-4';
import * as l5 from './m09/lesson-5';
import * as l6 from './m09/lesson-6';
import * as l7 from './m09/lesson-7';

const parts = [l1, l2, l3, l4, l5, l6, l7];

export const module: Module = {
  schemaVersion: SCHEMA_VERSION,
  id: 'M09',
  level: 2,
  title: 'Relational databases II: transactions, durability, and concurrency',
  outcome:
    'You predict the result of concurrent transactions and crashes, and you find race conditions and durability risks in code and config.',
  prerequisites: ['M06', 'M07'],
  diagrams: parts.flatMap((p) => p.diagrams),
  glossary: parts.flatMap((p) => p.glossary),
  lessons: parts.map((p) => p.lesson),
};
