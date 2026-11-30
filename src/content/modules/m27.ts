import { SCHEMA_VERSION, type Module } from '../schema';
import * as l1 from './m27/lesson-1';
import * as l2 from './m27/lesson-2';
import * as l3 from './m27/lesson-3';
import * as l4 from './m27/lesson-4';
import * as l5 from './m27/lesson-5';
import * as l6 from './m27/lesson-6';
import * as l7 from './m27/lesson-7';

const parts = [l1, l2, l3, l4, l5, l6, l7];

export const module: Module = {
  schemaVersion: SCHEMA_VERSION,
  id: 'M27',
  level: 3,
  title: 'Infrastructure as code and CI/CD',
  outcome: 'You review infrastructure plans and release plans for safe apply, safe deploy, and safe rollback.',
  prerequisites: ['M16', 'M17', 'M22', 'M23', 'M26'],
  diagrams: parts.flatMap((p) => p.diagrams),
  glossary: parts.flatMap((p) => p.glossary),
  lessons: parts.map((p) => p.lesson),
};
