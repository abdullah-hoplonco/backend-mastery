import { SCHEMA_VERSION, type Module } from '../schema';
import * as l1 from './m32/lesson-1';
import * as l2 from './m32/lesson-2';
import * as l3 from './m32/lesson-3';
import * as l4 from './m32/lesson-4';
import * as l5 from './m32/lesson-5';
import * as l6 from './m32/lesson-6';
import * as l7 from './m32/lesson-7';

const parts = [l1, l2, l3, l4, l5, l6, l7];

export const module: Module = {
  schemaVersion: SCHEMA_VERSION,
  id: 'M32',
  level: 4,
  title: 'Incident management I: response and drills',
  outcome:
    'You run an incident from alert to resolution for four incident types, including a security incident.',
  prerequisites: ['M26', 'M30'],
  diagrams: parts.flatMap((p) => p.diagrams),
  glossary: parts.flatMap((p) => p.glossary),
  lessons: parts.map((p) => p.lesson),
};
