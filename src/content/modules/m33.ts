import { SCHEMA_VERSION, type Module } from '../schema';
import * as l1 from './m33/lesson-1';
import * as l2 from './m33/lesson-2';
import * as l3 from './m33/lesson-3';
import * as l4 from './m33/lesson-4';

const parts = [l1, l2, l3, l4];

export const module: Module = {
  schemaVersion: SCHEMA_VERSION,
  id: 'M33',
  level: 4,
  title: 'Incident management II: postmortems and readiness',
  outcome: 'You write and review postmortems that prevent recurrence, and you decide if a service is ready for production.',
  prerequisites: ['M31', 'M32'],
  diagrams: parts.flatMap((p) => p.diagrams),
  glossary: parts.flatMap((p) => p.glossary),
  lessons: parts.map((p) => p.lesson),
};
