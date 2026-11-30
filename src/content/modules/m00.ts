import { SCHEMA_VERSION, type Module } from '../schema';
import * as l1 from './m00/lesson-1';
import * as l2 from './m00/lesson-2';
import * as l3 from './m00/lesson-3';
import * as l4 from './m00/lesson-4';

const parts = [l1, l2, l3, l4];

export const module: Module = {
  schemaVersion: SCHEMA_VERSION,
  id: 'M00',
  level: 1,
  title: 'Review method for agent output',
  outcome:
    'You use one fixed method to review any agent output, report defects in a standard format, and record decisions with reasons.',
  prerequisites: [],
  diagrams: parts.flatMap((p) => p.diagrams),
  glossary: parts.flatMap((p) => p.glossary),
  lessons: parts.map((p) => p.lesson),
};
