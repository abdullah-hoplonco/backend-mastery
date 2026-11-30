import { SCHEMA_VERSION, type Module } from '../schema';
import * as l1 from './m13/lesson-1';
import * as l2 from './m13/lesson-2';
import * as l3 from './m13/lesson-3';
import * as l4 from './m13/lesson-4';
import * as l5 from './m13/lesson-5';
import * as l6 from './m13/lesson-6';

const parts = [l1, l2, l3, l4, l5, l6];

export const module: Module = {
  schemaVersion: SCHEMA_VERSION,
  id: 'M13',
  level: 2,
  title: 'Background jobs, scheduling, and workflows',
  outcome:
    'You find duplicate-run, retry, and resume defects in job systems, and you select an orchestration model for multi-step flows.',
  prerequisites: ['M12'],
  diagrams: parts.flatMap((p) => p.diagrams),
  glossary: parts.flatMap((p) => p.glossary),
  lessons: parts.map((p) => p.lesson),
};
