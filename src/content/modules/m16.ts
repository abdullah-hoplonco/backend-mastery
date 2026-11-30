import { SCHEMA_VERSION, type Module } from '../schema';
import * as l1 from './m16/lesson-1';
import * as l2 from './m16/lesson-2';
import * as l3 from './m16/lesson-3';
import * as l4 from './m16/lesson-4';
import * as l5 from './m16/lesson-5';
import * as l6 from './m16/lesson-6';

const parts = [l1, l2, l3, l4, l5, l6];

export const module: Module = {
  schemaVersion: SCHEMA_VERSION,
  id: 'M16',
  level: 2,
  title: 'Cloud foundations I: regions, identity, accounts, and pricing',
  outcome:
    'You predict IAM decisions, find trust and escalation defects, design an account structure, and calculate service cost from pricing units.',
  prerequisites: ['M03', 'M14'],
  diagrams: parts.flatMap((p) => p.diagrams),
  glossary: parts.flatMap((p) => p.glossary),
  lessons: parts.map((p) => p.lesson),
};
