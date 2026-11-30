# Content Authoring Guide

This guide is for the people and agents that write module content. Read it fully before you write a module.

- Types: `src/content/schema.ts` (the contract; read the comments).
- Plan: `docs/CURRICULUM.md` (module ids, lesson ids, titles, objectives).
- Validation: `npm test -- content` runs `src/content/content.test.ts`. A module is done only when this test passes and `npm run typecheck` passes.

---

## 1. File layout

- One module = one entry file: `src/content/modules/mNN.ts` (for example `m03.ts`).
- The entry file exports one constant: `export const module: Module = { ... }`.
- Put each lesson in its own file: `src/content/modules/mNN/lesson-K.ts`. Each lesson file exports `lesson: Lesson`, `diagrams: Diagram[]` and `glossary: GlossaryTerm[]`. The entry file imports and combines them. Small files are easier to review.
- The loader finds the entry file automatically (`import.meta.glob`). Do not edit any other file.
- Use `schemaVersion: SCHEMA_VERSION`.
- Validate one module: `CONTENT_MODULE=M03 npx vitest run src/content`. Typecheck: `npx tsc --noEmit 2>&1 | grep "modules/m03"` (other authors work in parallel, so ignore errors in their files).
- Glossary terms are global. Use `{{term:id}}` only for terms defined in your module, or in a module with a lower number that already exists on disk. If the term does not exist yet, define it in your module.

```ts
import { SCHEMA_VERSION, type Module } from '../schema';

export const module: Module = {
  schemaVersion: SCHEMA_VERSION,
  id: 'M03',
  level: 1,
  title: 'Networking',
  outcome: '...',
  prerequisites: ['M01'],
  diagrams: [ /* all diagrams of the module */ ],
  glossary: [ /* terms first taught in this module */ ],
  lessons: [ /* in curriculum order */ ],
};
```

## 2. Ids

| Thing | Format | Example |
|---|---|---|
| Module | `MNN` | `M03` |
| Lesson | `NN.k` | `03.2` |
| Question | `<lesson>.<slot>` | `03.2.p1` (pretest), `03.2.r3` (retrieval), `03.2.d` (drill) |
| Diagram | `dNN-<slug>` | `d03-tcp-handshake` |
| Segment | `<lesson>.s<k>` | `03.2.s1` |
| Glossary term | kebab-case, global | `three-way-handshake` |
| Option / item / pair | short, unique in its question | `a`, `b`, `c` |

All ids are unique in the whole course.

## 3. Lesson content (the 10-part template)

| Part | Field | Rule |
|---|---|---|
| 1 Objective | `objectives` | 1–3 measurable outcomes. Start each with a verb. Primary objective = the one in `docs/CURRICULUM.md`. |
| 2 Pretest | `pretest` | 2–3 questions. The learner answers before teaching. Test the core idea of the lesson. |
| 3 Scenario | `scenario` | A real production situation, 2–4 sentences. Concrete first: a service, a number, a symptom. |
| 4 Core concept | `segments` | 3–6 segments. Each segment: 1 idea, max 2 paragraphs, plus its diagram or table. At least one segment has a diagram. Use `ask` blocks ("Why does this happen?", "What happens if X fails?") — at least one per lesson. |
| 5 Worked example | `worked` | 4–7 steps. Mark 1–3 steps `fade: 1` and 1–2 steps `fade: 2`. A faded step must be something the learner can produce after this lesson. |
| 6 Failure modes | `failureModes` | 2–3 items. Each has symptom, signals (log line, metric, or trace shape), and fix. |
| 7 Agent-review drill | `drill` | Usually a `defect` question on realistic agent output (code, SQL, config, design note). 1–3 defects. Add 1–2 decoys. The defects are subtle: they pass a quick read and break under load, concurrency, or failure. |
| 8 Retrieval | `retrieval` | 4–6 questions. Mix types. They enter spaced review, so each one must make sense alone, with no reference to "the example above". |
| 9 Lead checklist | `checklist` | 4–6 items. Each item is a check a reviewer can do on agent output. |
| 10 Glossary | `glossary` | Ids of the terms first taught in this lesson. |

`minutes`: 15–25.

### Question type mix per module

- Every module uses at least 5 of the exercise types: `predict`, `defect`, `tradeoff`, `drill`, `estimate`, `label` (use `match` with a diagram), `order`, `spec` (use `written`), `review`, `recall`.
- From M05 on: each module has at least one `drill` (failure drill with `metric`/`trace`/log blocks), one `estimate` (`numeric` with `ratio` tolerance), one `tradeoff` (`choice` with `justify: true`), and one `spec` (`written`, from M06).
- Every `choice` option has a `why`. Wrong options are plausible mistakes that engineers really make, not jokes.
- `numeric` estimates: `tolerance: { kind: 'ratio', factor: 2 }` for back-of-envelope; `abs` for exact calculation. Give `steps`.
- `written`: 3–6 rubric items, `passCount` about 70% of them, 2–6 lines of model answer.

### v0.2 rules (schema additions)

- **Lesson detail.** For M06–M37, `docs/curriculum/MNN.md` is the lesson-level spec: outcomes, segments, failure modes, drill artifact, exercise codes, checklist. Follow it. When it has a SIZE WARNING, do not split the lesson. Use its "shorten" proposal, or keep the primary objective and cut the secondary material, so that the lesson fits 15–25 minutes.
- **Proofs.** Set `proofs` (`'a'`–`'e'`, see `docs/CURRICULUM.md` section 4) on the drill and on every retrieval question. Use the module's P and s columns.
- **Clean artifacts.** A `defect` question with `defects: []` is a clean artifact. The correct answer is "Approve". The explanation says why the artifact is correct and names the lines that look suspicious. Put clean artifacts where the detail doc asks for them (for example 00.4, the capstones, and some retrieval items from Level 2 on). Do not make the lesson drill a clean artifact unless the detail doc says so.
- **Capstone format.** Lessons 36.2, 36.4, 36.6, 37.1, 37.3 and 37.5 set `format: 'capstone'`. The player shows: objectives, brief (`scenario` + 1–3 `segments`), review (`drill`), debrief (`worked` = the model answer with faded steps), optional `failureModes`, recall, checklist. `pretest` may be empty. `minutes`: 20–30. All other capstone lessons use the standard template.

## 4. Language: ASD-STE100

The content test enforces sentence length. A reviewer checks the rest.

- Descriptive sentence: max 25 words. Procedural sentence (an instruction): max 20 words.
- One instruction per sentence. Active voice. Use "the" and "a".
- Paragraph: one topic, max 6 sentences.
- Simple, approved words: "use", "make", "find", "show", "start", "stop", "send", "keep", "increase", "decrease". Do not use "leverage", "utilize", "robust", "seamless", "simply", "just", "basically".
- One word = one meaning. "Request" is always an HTTP or RPC request. "Message" is always a queue or stream message.
- Technical names are permitted. Wrap each term with `{{term:id}}` on first use in a lesson. Define it in a glossary.
- Use `notice` blocks: `warning` for data loss, security exposure, or outage risk. `caution` for wrong results or system damage.
- Use lists for sequences and conditions.
- No idioms, no humor, no filler, no marketing language, no motivational text, no emoji.
- **Never use frontend analogies** (no browsers, DOM, React, CSS, UI frameworks as comparisons). Teach backend in its own terms.
- No programming-language trivia. The code in artifacts is TypeScript (Node.js) for service code, PostgreSQL SQL, Terraform HCL (AWS), Kubernetes YAML. The defect is always a backend defect, never a syntax error.

## 5. Diagrams

- Every concept with a structure or a flow has a diagram. Put the diagram in the same segment as its text.
- Grid: `cols` ≤ 5 (≤ 4 is better), `rows` ≤ 6. One node per cell.
- Labels: max 16 characters. `sub`: max 18 characters. Edge labels: max 14 characters.
- Use the visual grammar in `schema.ts` (`NodeKind`, `EdgeKind`). Do not use a kind for a different meaning.
- Use `groups` for boundaries (host, zone, VPC, process).
- Use `steps` for any flow with an order (handshakes, request paths, failover). 3–8 steps. Each step caption is one or two sentences. Use `packet` to show the message that moves in that step. Use `failed` to show the failure.

## 6. Quality bar

- Technical accuracy comes first. When a fact depends on the version or the vendor, say so, or use a value that is true for current versions (PostgreSQL 16+, Linux 6.x, TLS 1.3, HTTP/2 and HTTP/3, Kubernetes 1.30+).
- Numbers are realistic. Latency, sizes and costs use real orders of magnitude.
- Agent artifacts look like real agent output: plausible names, comments, and structure. The defect is hidden in normal-looking code.
- Every explanation says **why**. Feedback for a wrong option says what the mistake is and what it causes.
- The scenario, failure modes and drill connect to the lead's job: review, decide, estimate, run the incident.

## 7. Short example (one question)

```ts
{
  id: '03.2.r2',
  type: 'numeric',
  exercise: 'estimate',
  prompt: 'A client in Frankfurt opens a new TCP connection to a server in Virginia. The round-trip time is 90 ms. How many milliseconds pass before the client can send the first byte of the request?',
  unit: 'ms',
  answer: 90,
  tolerance: { kind: 'abs', value: 5 },
  steps: [
    'The client sends SYN. The server replies with SYN-ACK. This takes one round trip: 90 ms.',
    'The client sends ACK and can put the first request bytes in the same flight.',
    'Result: 90 ms before the first byte leaves. TLS adds more round trips on top.',
  ],
  explanation: 'The three-way handshake costs one round trip before data can flow. **Connection reuse** removes this cost for later requests.',
}
```
