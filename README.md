# Backend Mastery

An offline-first learning app for backend and cloud engineering, from foundations to lead level. It is for a team lead who directs AI coding agents. The learner must review agent output, find defects, decide trade-offs, estimate capacity and cost, and run incidents.

- Live: https://backend-mastery-alpha.vercel.app
- PWA: installable, works offline, no backend. All learner data stays on the device (IndexedDB).
- Android: Trusted Web Activity package made with PWABuilder (see `docs/ANDROID.md`).
- Language: ASD-STE100 (Simplified Technical English) for all content and UI text.

## Documents

| File | Content |
|---|---|
| `docs/CURRICULUM.md` | The course plan in use, v0.2: 4 levels, 38 modules, 266 lessons. The app catalog is generated from it. |
| `docs/CURRICULUM-v0.1.md` | The first plan (215 lessons), kept for reference. |
| `docs/curriculum/` | Lesson-level spec for Levels 2–4 (outcomes, segments, drills). |
| `docs/DESIGN-SYSTEM.md` | Type, color, spacing, components, diagram visual grammar. |
| `docs/CONTENT-GUIDE.md` | How to write a module. Rules for content and language. |
| `docs/ANDROID.md` | Android packaging, signing key, Digital Asset Links. |
| `CHANGELOG.md` | Changes per version. |

## Structure

```
src/
  content/
    schema.ts        content types (versioned)    ◄── the contract
    catalog.ts       GENERATED from docs/CURRICULUM.md
    registry.ts      loads every modules/m*.ts automatically
    validate.ts      structure + reference checks
    ste.ts           ASD-STE100 machine checks
    modules/         one entry file per module, one file per lesson
  engine/            pure logic, no I/O
    scheduler.ts     FSRS (ts-fsrs), confidence → rating, high-confidence errors
    queue.ts         daily queue, interleaving
    gating.ts        mastery gates, level gates, fading stage
    assessment.ts    level exams, placement test
    grading.ts       one grader per question type
  storage/           Dexie (IndexedDB), repository, backup
  ui/                components (diagram renderer, questions, telemetry) and screens
  styles/            tokens.css, base.css, components.css
e2e/                 Playwright smoke tests
scripts/             catalog generator, icon generator
```

## Setup

Requirements: Node.js 22+.

```sh
npm install
npm run dev          # http://localhost:5173
npm test             # Vitest: engine, storage, content validation
npm run build        # typecheck + production build (dist/)
npx playwright install chromium
npm run test:e2e     # smoke tests on the production build (phone 360px + laptop)
node e2e/walk-all.mjs 6   # walk every lesson in a browser (needs: npx vite preview --port 4173)
```

Other scripts:

```sh
node scripts/build-catalog.mjs     # regenerate src/content/catalog.ts after editing docs/CURRICULUM.md
npm run icons                      # regenerate PWA icons
CONTENT_MODULE=M03 npx vitest run src/content   # validate one module
```

## Add a module

1. Read `docs/CONTENT-GUIDE.md`.
2. Create `src/content/modules/mNN.ts` and `src/content/modules/mNN/lesson-K.ts`.
3. Run `CONTENT_MODULE=MNN npx vitest run src/content` and `npm run typecheck`.
4. Push. No engine change is necessary.

## Deploy (Vercel)

- The Vercel project builds with `npm run build` and serves `dist/` (see `vercel.json`).
- Each push to `main` deploys to production. The service worker shows "A new version is available" to installed clients.
- `public/.well-known/assetlinks.json` must contain the SHA-256 fingerprint of the Android signing key (see `docs/ANDROID.md`).

## Learning model (short)

| Rule | Value |
|---|---|
| Scheduler | FSRS, 90% target recall, max interval 365 days |
| Rating | wrong → Again; correct + Guess/Unsure → Hard; Fairly sure → Good; Certain → Easy |
| High-confidence error | wrong with Fairly sure or Certain; due daily until correct on a later day |
| Lesson mastery | ≥ 80% on the recall questions |
| Level exam | 4 items per module, ≥ 1 failure drill, 1 clean artifact, each proof ≥ 15%. Pass: ≥ 80% total, ≥ 70% per module and per proof. Retake after 48 h with new items |
| Placement test | Adaptive: 1 probe per module, up to 3 follow-ups, skips modules that depend on a failed one, stops at 90 min |
| Placement test-out | Probe correct with confidence ≥ 3, or all follow-ups correct with confidence ≥ 3 |
