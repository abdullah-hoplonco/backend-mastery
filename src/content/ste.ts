/**
 * ASD-STE100 checks that a machine can do: sentence length, paragraph length,
 * forbidden words. A human reviewer checks word meaning and style.
 */

export const MAX_DESCRIPTIVE_WORDS = 25;
export const MAX_SENTENCES_PER_PARAGRAPH = 6;

/** Words that STE forbids or that this project forbids (filler, marketing, unapproved verbs). */
export const FORBIDDEN_WORDS = [
  'leverage',
  'leverages',
  'leveraging',
  'utilize',
  'utilizes',
  'utilizing',
  'seamless',
  'seamlessly',
  'robust',
  'simply',
  'basically',
  'obviously',
  'easy',
  'easily',
  'awesome',
  'magic',
  'magical',
  'journey',
  'unlock',
  'supercharge',
  'game-changer',
];

/** Frontend references are not permitted (project rule: no frontend analogies). */
export const FORBIDDEN_TOPICS = [/\bfront-?end\b/i, /\bReact\b/, /\bDOM\b/, /\bCSS\b/, /\bRedux\b/, /\buseState\b/, /\bJSX\b/];

/** Remove markup so that only the words remain. Code spans count as one word. */
export function plain(text: string): string {
  return text
    .replace(/\{\{term:[^}|]+\|([^}]+)\}\}/g, '$1')
    .replace(/\{\{term:([^}]+)\}\}/g, (_, id: string) => id.replace(/-/g, ' '))
    .replace(/`[^`]*`/g, 'CODE')
    .replace(/\*\*/g, '');
}

/** Split into sentences. Numbers like "1.5" and "e.g." do not end a sentence. */
export function sentences(text: string): string[] {
  const t = plain(text)
    .replace(/\b(e\.g|i\.e|etc|vs)\./gi, '$1')
    .replace(/(\d)\.(\d)/g, '$1,$2');
  return t
    .split(/(?<=[.!?])\s+(?=[A-Z0-9"(])/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

export function wordCount(sentence: string): number {
  return sentence.split(/\s+/).filter((w) => /[A-Za-z0-9]/.test(w)).length;
}

export interface SteIssue {
  where: string;
  issue: string;
  text: string;
}

export function checkText(where: string, text: string, opts: { paragraph?: boolean } = {}): SteIssue[] {
  const issues: SteIssue[] = [];
  const ss = sentences(text);
  for (const s of ss) {
    const n = wordCount(s);
    if (n > MAX_DESCRIPTIVE_WORDS) issues.push({ where, issue: `sentence has ${n} words (max ${MAX_DESCRIPTIVE_WORDS})`, text: s });
  }
  if (opts.paragraph && ss.length > MAX_SENTENCES_PER_PARAGRAPH) {
    issues.push({ where, issue: `paragraph has ${ss.length} sentences (max ${MAX_SENTENCES_PER_PARAGRAPH})`, text: text.slice(0, 80) });
  }
  const lower = plain(text).toLowerCase();
  for (const w of FORBIDDEN_WORDS) {
    if (new RegExp(`\\b${w}\\b`).test(lower)) issues.push({ where, issue: `forbidden word "${w}"`, text: text.slice(0, 80) });
  }
  for (const re of FORBIDDEN_TOPICS) {
    if (re.test(plain(text))) issues.push({ where, issue: `frontend reference ${re}`, text: text.slice(0, 80) });
  }
  return issues;
}
