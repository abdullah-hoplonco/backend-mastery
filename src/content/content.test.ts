import { describe, expect, it } from 'vitest';
import { LOAD_ERRORS, loadContent, MODULES } from './registry';
import { validateModules } from './validate';

/**
 * Content validation.
 *   npm test -- src/content                      all modules
 *   CONTENT_MODULE=M03 npx vitest run src/content   one module (ids from all modules are still checked for collisions)
 */
const only = process.env.CONTENT_MODULE || undefined;
await loadContent();

describe(`content${only ? ` (${only})` : ''}`, () => {
  const report = validateModules(MODULES, { only });

  it('loads every module file', () => {
    const errors = only ? LOAD_ERRORS.filter((e) => e.includes(`/m${only.slice(1)}.ts`)) : LOAD_ERRORS;
    expect(errors).toEqual([]);
  });

  it('has the authored module(s)', () => {
    if (only) expect(MODULES.map((m) => m.id)).toContain(only);
    else expect(MODULES.length).toBeGreaterThan(0);
  });

  it('passes structure and reference checks', () => {
    expect(report.errors, report.errors.slice(0, 60).join('\n')).toEqual([]);
  });

  it('passes ASD-STE100 machine checks', () => {
    const lines = report.ste.slice(0, 60).map((i) => `${i.where}: ${i.issue} :: ${i.text}`);
    expect(report.ste.length, lines.join('\n')).toBe(0);
  });
});
