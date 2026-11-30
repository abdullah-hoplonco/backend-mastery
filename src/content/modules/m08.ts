import { SCHEMA_VERSION, type Module } from '../schema';
import * as l1 from './m08/lesson-1';
import * as l2 from './m08/lesson-2';
import * as l3 from './m08/lesson-3';
import * as l4 from './m08/lesson-4';
import * as l5 from './m08/lesson-5';

const parts = [l1, l2, l3, l4, l5];

export const module: Module = {
  schemaVersion: SCHEMA_VERSION,
  id: 'M08',
  level: 2,
  title: 'API protocols and push delivery',
  outcome:
    'You review gRPC, GraphQL, webhook, and long-lived connection designs for delivery, security, and scale defects.',
  prerequisites: ['M06', 'M07'],
  diagrams: parts.flatMap((p) => p.diagrams),
  glossary: parts.flatMap((p) => p.glossary),
  lessons: parts.map((p) => p.lesson),
};
