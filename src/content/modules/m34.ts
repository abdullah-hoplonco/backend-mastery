import { SCHEMA_VERSION, type Module } from '../schema';
import * as l1 from './m34/lesson-1';
import * as l2 from './m34/lesson-2';
import * as l3 from './m34/lesson-3';
import * as l4 from './m34/lesson-4';
import * as l5 from './m34/lesson-5';

const parts = [l1, l2, l3, l4, l5];

export const module: Module = {
  schemaVersion: SCHEMA_VERSION,
  id: 'M34',
  level: 4,
  title: 'Migration strategy',
  outcome: 'You plan a system migration with measured risk and a tested rollback path.',
  prerequisites: ['M23'],
  diagrams: parts.flatMap((p) => p.diagrams),
  glossary: parts.flatMap((p) => p.glossary),
  lessons: parts.map((p) => p.lesson),
};
