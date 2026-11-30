# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

(Mobile-first PWA. It also ships as an Android Trusted Web Activity, which shows the same web UI full screen. The design language is web, not native Android.)

## Users

One primary user: a frontend engineer with 6 years of experience who is now a team lead. The team uses AI coding agents to write backend and cloud code. The user must lead that work: review agent output, find defects, decide trade-offs, estimate capacity and cost, and run incidents.

The user studies on an Android phone first, in short sessions of 15 to 25 minutes (a commute, a break). The daily review is the first thing each day. The laptop comes second.

## Product Purpose

Backend Mastery teaches backend and cloud engineering from foundations to lead level. Success is the five lead-level proofs:

- (a) predict system behavior under load and failure
- (b) review agent output, find defects and approve clean work
- (c) decide and specify
- (d) estimate capacity and cost
- (e) operate: diagnose, mitigate, run an incident and a postmortem

## Positioning

A course built around reviewing AI-agent output. Every lesson ends with an agent-review drill on realistic code, SQL, config or a design note with planted defects, and some agent output has no defect, so the right answer is to approve it. Spaced retrieval (FSRS) with confidence ratings drives a daily review. Failure drills use real telemetry: metric charts, traces and log lines.

## Operating Context

- Daily loop: Today screen → interleaved review session → next lesson.
- Lesson: 10 parts (objectives, pretest, scenario, concept segments with diagrams, worked example with hidden steps, failure modes, agent review, recall, result and checklist). Capstone lessons use brief → review → debrief.
- Adaptive placement test; a level exam gates each of the 4 levels.
- Offline-first. All learner data stays on the device (IndexedDB). Export and import of a JSON backup.

## Capabilities and Constraints

- Stack: Vite + React 19 + TypeScript strict, plain CSS with tokens, Dexie, vite-plugin-pwa. No backend.
- Content: 4 levels, 38 modules, 266 lessons as typed data. Diagrams are drawn from a declarative grid grammar (nodes, edges, groups, step-through). Telemetry blocks: metric line charts and trace waterfalls. Code artifacts with line numbers and line picking.
- Terminology: Today, Course, Glossary, Settings; Pretest, Recall, Agent review, High-confidence error, Level exam, Placement test, proofs a–e.

## Brand Commitments

- Name: Backend Mastery (launcher name "Backend").
- Voice: all UI copy and content in ASD-STE100 (Simplified Technical English).
- Content rule: never use frontend analogies; teach backend in its own terms.
- The kickoff visual rules (reference-manual look, no gradients/glow/emoji/gamification) were released by the user on 2026-12-01: the look is open.
- The user rejects four looks: a kids' quiz app (mascots, cartoons, confetti), a generic SaaS dashboard (cards, soft shadows, purple gradients, Inter), a plain document (black text on beige paper with thin rules, the v0.2 look), and a dark hacker terminal (neon green on black, glow).

## Evidence on Hand

- Real content: 266 lessons, 2,587 glossary terms, diagrams and telemetry in `src/content/modules/`.
- Real app icons: `public/icons/`, `public/favicon.svg` (server-rack motif).
- No testimonials, users or metrics exist. Do not invent them.

## Product Principles

1. The daily habit comes first: the review must be fast to start and finish on a phone.
2. Honest signals: confidence, mastery and errors are shown truthfully, never as rewards.
3. Real artifacts over decoration: code, telemetry and diagrams are the hero material.
4. Lead-level judgment over recall: every screen leads to a decision, a review or an estimate.

## Accessibility & Inclusion

WCAG 2.2 AA. 48 px touch targets. Reduced-motion support. Light and dark modes. Works at 320 px width.
