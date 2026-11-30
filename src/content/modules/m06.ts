import { SCHEMA_VERSION, type Module } from '../schema';
import * as l1 from './m06/lesson-1';
import * as l2 from './m06/lesson-2';
import * as l3 from './m06/lesson-3';
import * as l4 from './m06/lesson-4';
import * as l5 from './m06/lesson-5';
import * as l6 from './m06/lesson-6';

const parts = [l1, l2, l3, l4, l5, l6];

export const module: Module = {
  schemaVersion: SCHEMA_VERSION,
  id: 'M06',
  level: 2,
  title: 'API design: contracts and specs',
  outcome:
    'You write a short spec for an endpoint, and you review an API contract for semantics, compatibility, and failure behavior.',
  prerequisites: ['M05'],
  diagrams: parts.flatMap((p) => p.diagrams),
  glossary: parts.flatMap((p) => p.glossary),
  lessons: parts.map((p) => p.lesson),
};
