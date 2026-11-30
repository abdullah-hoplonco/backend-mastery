// Walks every lesson in the catalog with e2e/walk.mjs, in parallel workers.
// Usage: node e2e/walk-all.mjs [workers=4] [baseUrl] [filterPrefix]
// Needs a running production build: npm run build && npx vite preview --port 4173
// Prints the lessons that did not reach "Result and checklist" or had page errors.
import { execFile } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { promisify } from 'node:util';

const run = promisify(execFile);
const workers = Number(process.argv[2] ?? 4);
const base = process.argv[3] ?? 'http://localhost:4173';
const filter = process.argv[4] ?? '';

const catalog = readFileSync(new URL('../src/content/catalog.ts', import.meta.url), 'utf8');
const ids = [...catalog.matchAll(/"id": "(\d{2}\.\d+)"/g)].map((m) => m[1]).filter((id) => id.startsWith(filter));

const chunks = Array.from({ length: workers }, () => []);
ids.forEach((id, i) => chunks[i % workers].push(id));

const results = [];
await Promise.all(
  chunks
    .filter((c) => c.length)
    .map(async (chunk) => {
      const { stdout } = await run('node', [new URL('./walk.mjs', import.meta.url).pathname, chunk.join(','), base], { maxBuffer: 64 * 1024 * 1024, timeout: 3 * 60 * 60 * 1000 });
      for (const line of stdout.split('\n')) if (line.startsWith('{')) results.push(JSON.parse(line));
    }),
);

const bad = results.filter((r) => r.final !== 'Result and checklist' || r.errors.length);
const missing = ids.filter((id) => !results.some((r) => r.lessonId === id));
console.log(`walked ${results.length} of ${ids.length} lessons; ${results.length - bad.length} passed`);
for (const r of bad) console.log(JSON.stringify(r));
if (missing.length) console.log('not walked:', missing.join(' '));
process.exit(bad.length || missing.length ? 1 : 0);
