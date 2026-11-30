import { SCHEMA_VERSION, type Module } from '../schema';
import * as l1 from './m11/lesson-1';
import * as l2 from './m11/lesson-2';
import * as l3 from './m11/lesson-3';
import * as l4 from './m11/lesson-4';
import * as l5 from './m11/lesson-5';
import * as l6 from './m11/lesson-6';

const parts = [l1, l2, l3, l4, l5, l6];

export const module: Module = {
  schemaVersion: SCHEMA_VERSION,
  id: 'M11',
  level: 2,
  title: 'Caching',
  outcome:
    'You select a cache strategy, predict stale data and overload failures, and find cache keys that leak data.',
  prerequisites: ['M05', 'M07'],
  diagrams: parts.flatMap((p) => p.diagrams),
  glossary: parts.flatMap((p) => p.glossary),
  lessons: parts.map((p) => p.lesson),
};
