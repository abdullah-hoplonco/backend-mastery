# Changelog

All notable changes. Dates are ISO 8601.

## [0.2.0] — 2026-11-30

### Released
- Production: https://backend-mastery-alpha.vercel.app serves all 38 modules (266 lessons).
- Source code: public repository https://github.com/abdullah-hoplonco/backend-mastery.
- Android: `app.backendmastery.twa` 1.1.0 (version code 2), signed with the same key as 1.0.0, so it installs as an update.
- Checks: typecheck, 49/49 Vitest, 18/18 Playwright, browser walk 266/266 lessons.

### Added
- Full course content: 4 levels, 38 modules, 266 lessons (curriculum v0.2). Each module was written by one agent and fixed by an independent reviewer (answer keys, technical facts, drills, coverage, ASD-STE100). A final pass checked all modules together.
- App tour: 9 steps with a spotlight. It starts on the first visit. Settings → Help shows it again.
- Clean artifacts: defect questions can have no defect. The learner selects "Approve". A false blocker scores 0.
- Capstone lesson format (brief, review, debrief) for 36.2, 36.4, 36.6, 37.1, 37.3, 37.5.
- Proof tags (a–e) on questions.
- `e2e/walk-all.mjs`: walks every lesson in a browser, in parallel.

### Changed
- `docs/CURRICULUM.md` is v0.2. v0.1 is in `docs/CURRICULUM-v0.1.md`.
- Level 1: 33 → 40 lessons (new 00.3, 00.4, 01.7, 03.6, 04.6, 05.7–05.9; 04.5 merges HTTP/2 and HTTP/3; old 03.6 and 03.7 are now 03.7 and 03.8).
- Placement test: adaptive v0.2 rules (probe, follow-ups, dependency skip, 90-minute cap).
- Level exam: v0.2 rules (4 items per module, failure drill, one clean artifact, proof shares, pass per proof).
- Defect score = the lower of recall and precision.
- Content loads as one chunk per module. A module that fails to load is skipped and reported.

### Fixed
- Long vendor names in the glossary caused horizontal scroll on phones.

### Note
- Review cards for the old M03 question ids (03.6.*, 03.7.*) no longer match a question. The review queue skips them.

## [0.1.0] — 2026-11-30

### Released
- Production: https://backend-mastery-alpha.vercel.app (Vercel, auto-deploy from `main`).
- Android: `app.backendmastery.twa` 1.0.0 (version code 1), APK and AAB built with PWABuilder (minSdk 24). Digital Asset Links verified with the Google Digital Asset Links API.
- Content: Level 1 (M00–M05), 33 lessons, written and independently reviewed. All 33 pass the automated browser walk (e2e/walk.mjs). 14 of 14 Playwright smoke tests pass.
- Curriculum v0.2 proposal: 38 modules, 266 lessons (`docs/CURRICULUM-v0.2.md`), with lesson-level detail for Levels 2–4 (`docs/curriculum/M06.md`–`M37.md`). Not yet active in the app.

### Added
- Curriculum map v0.1 (`docs/CURRICULUM.md`): 4 levels, 34 modules, 215 lessons.
- Curriculum depth audit: 6 expert reviews, adversarial verification, synthesis and critic. Result: proposal v0.2 (`docs/CURRICULUM-v0.2.md`) and lesson-level detail for Levels 2–4 (`docs/curriculum/`).
- Design system (`docs/DESIGN-SYSTEM.md`) and tokens (`src/styles/tokens.css`): IBM Plex Sans + Mono, neutral palette, one accent, semantic colors, light and dark modes.
- Content schema v1 (`src/content/schema.ts`) and authoring guide (`docs/CONTENT-GUIDE.md`). Modules load automatically from `src/content/modules/`.
- Content validation (`src/content/validate.ts`, `src/content/ste.ts`): ids, references, diagram grammar, question structure, ASD-STE100 sentence and paragraph limits, forbidden words, no frontend references.
- Engine (`src/engine/`): FSRS scheduling (ts-fsrs) with confidence mapping, high-confidence error flags, interleaved daily queue, mastery gating, level exams, adaptive placement test, fading of worked examples.
- Storage (`src/storage/`): IndexedDB (Dexie), JSON export and import with validation, reset.
- UI: daily review home, course map, lesson player (10-part template), review session, placement test, level exams, glossary with first-use tooltips, settings. SVG diagram renderer with step-through, pan and zoom. Metric charts and trace waterfalls for failure drills.
- PWA: offline precache of all content, installable manifest, update prompt.
- Tests: Vitest (engine, storage, content), Playwright smoke tests (phone 360px and laptop).
- Deployment: `vercel.json` (SPA rewrites, `assetlinks.json` headers). Android packaging guide (`docs/ANDROID.md`).
