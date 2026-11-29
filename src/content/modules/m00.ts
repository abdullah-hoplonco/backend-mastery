import { SCHEMA_VERSION, type Module } from '../schema';
import * as l1 from './m00/lesson-1';
import * as l2 from './m00/lesson-2';

export const module: Module = {
  schemaVersion: SCHEMA_VERSION,
  id: 'M00',
  level: 1,
  title: 'Review method for agent output',
  outcome: 'You use one fixed method to review any agent output, and you report defects in a standard format.',
  prerequisites: [],
  diagrams: [...l1.diagrams, ...l2.diagrams],
  glossary: [...l1.glossary, ...l2.glossary],
  lessons: [l1.lesson, l2.lesson],
};
