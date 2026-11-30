import { SCHEMA_VERSION, type Module } from '../schema';
import * as l1 from './m21/lesson-1';
import * as l2 from './m21/lesson-2';
import * as l3 from './m21/lesson-3';
import * as l4 from './m21/lesson-4';
import * as l5 from './m21/lesson-5';
import * as l6 from './m21/lesson-6';
import * as l7 from './m21/lesson-7';

const parts = [l1, l2, l3, l4, l5, l6, l7];

export const module: Module = {
  schemaVersion: SCHEMA_VERSION,
  id: 'M21',
  level: 3,
  title: 'Storage and managed services',
  outcome:
    'You select storage and managed services, and you verify their recovery, encryption, performance limits, and quotas.',
  prerequisites: ['M16', 'M17', 'M19'],
  diagrams: parts.flatMap((p) => p.diagrams),
  glossary: parts.flatMap((p) => p.glossary),
  lessons: parts.map((p) => p.lesson),
};
