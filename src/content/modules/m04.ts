import { SCHEMA_VERSION, type Module } from '../schema';
import * as l1 from './m04/lesson-1';
import * as l2 from './m04/lesson-2';
import * as l3 from './m04/lesson-3';
import * as l4 from './m04/lesson-4';
import * as l5 from './m04/lesson-5';
import * as l6 from './m04/lesson-6';

const parts = [l1, l2, l3, l4, l5, l6];

export const module: Module = {
  schemaVersion: SCHEMA_VERSION,
  id: 'M04',
  level: 1,
  title: 'HTTP in depth',
  outcome:
    'You read and judge the HTTP contract of a service: semantics, caching, connection behavior, and connection failures.',
  prerequisites: ['M03'],
  diagrams: parts.flatMap((p) => p.diagrams),
  glossary: parts.flatMap((p) => p.glossary),
  lessons: parts.map((p) => p.lesson),
};
