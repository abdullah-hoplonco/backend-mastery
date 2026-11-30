import { SCHEMA_VERSION, type Module } from '../schema';
import * as l1 from './m22/lesson-1';
import * as l2 from './m22/lesson-2';
import * as l3 from './m22/lesson-3';
import * as l4 from './m22/lesson-4';
import * as l5 from './m22/lesson-5';
import * as l6 from './m22/lesson-6';
import * as l7 from './m22/lesson-7';
import * as l8 from './m22/lesson-8';
import * as l9 from './m22/lesson-9';

const parts = [l1, l2, l3, l4, l5, l6, l7, l8, l9];

export const module: Module = {
  schemaVersion: SCHEMA_VERSION,
  id: 'M22',
  level: 3,
  title: 'Kubernetes operations',
  outcome:
    'You review Kubernetes manifests for scheduling, placement, and workload security, and you diagnose common workload failures.',
  prerequisites: ['M20', 'M21'],
  diagrams: parts.flatMap((p) => p.diagrams),
  glossary: parts.flatMap((p) => p.glossary),
  lessons: parts.map((p) => p.lesson),
};
