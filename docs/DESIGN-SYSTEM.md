# Design System — v1

Target: a high-quality engineering reference manual. Calm, dense, precise.
Implementation: `src/styles/tokens.css` (tokens), `src/styles/base.css` (elements), `src/styles/components.css` (components).

## 1. Principles

1. Content first. No element exists for decoration (coherence principle).
2. One accent color. It marks the next action and the active diagram element. Nothing else.
3. Semantic colors only carry meaning: error, warning, success.
4. Motion only explains a state change (a message that moves in a diagram). `prefers-reduced-motion` turns it off.
5. Density with order: strong hierarchy, small radius, thin rules, no cards inside cards.

**Forbidden:** gradients, glass effects, glow, shadows for depth, emoji, mascots, stock images, decorative icons, hero sections, confetti, streak flames, badges, motivational copy, purple-on-dark palettes, radius above 4px.

## 2. Type

| Role | Family | Size / line height | Weight |
|---|---|---|---|
| Display (screen title) | IBM Plex Sans | 28 / 34 | 600 |
| H2 (section) | IBM Plex Sans | 23 / 29 | 600 |
| H3 (segment) | IBM Plex Sans | 19 / 25 | 600 |
| Body | IBM Plex Sans | 16 / 24 | 400 |
| Small (meta, captions) | IBM Plex Sans | 14 / 20 | 400 |
| Label (overline, uppercase) | IBM Plex Sans | 12 / 16, +0.06em tracking | 600 |
| Code, technical names | IBM Plex Mono | 14 / 20 | 400 |

- Scale ratio 1.2 from 16px.
- Fonts are self-hosted (`@fontsource`) and precached, so the app works offline.
- Measure: max 68ch for running text.
- Numbers in tables and metrics use tabular figures.

## 3. Color

Contrast values are against `--bg`. All text pairs meet WCAG 2.1 AA (4.5:1). Non-text UI (borders of inputs, focus) meets 3:1.

| Token | Light | Dark | Use |
|---|---|---|---|
| `--bg` | `#F6F5F2` | `#141414` | page |
| `--surface` | `#FFFFFF` | `#1C1C1B` | questions, artifacts |
| `--surface-2` | `#EEECE7` | `#252523` | table head, code gutter |
| `--rule` | `#D9D6CF` | `#383734` | hairlines |
| `--rule-strong` | `#8E8A81` | `#6E6B65` | input borders (3:1) |
| `--text` | `#1A1A18` | `#ECEAE6` | body |
| `--text-2` | `#4A4843` | `#BDBAB3` | secondary |
| `--text-3` | `#66635C` | `#9C998F` | meta |
| `--accent` | `#0F5B9C` | `#7CB1E2` | next action, active element, links |
| `--accent-weak` | `#E2ECF6` | `#172A3C` | selected state |
| `--error` | `#B42318` | `#F58A80` | wrong, failure marker |
| `--warning` | `#8A3B0B` | `#F2B35E` | WARNING / CAUTION |
| `--success` | `#0B6B3A` | `#5BCB8F` | correct |

Each semantic color has a `-weak` background variant. Color is never the only signal: every state also has a text label or a symbol (✓ correct, ✗ wrong, ! failure).

## 4. Space and layout

- 4px base grid. Steps: 4, 8, 12, 16, 24, 32, 48.
- Page gutter: 16px on phones, 24px from 720px.
- Content column: max 760px. Diagrams and artifacts can use the full column.
- Radius: 2px for inputs and buttons, 0 for sections.
- Rules: 1px `--rule`. Sections are separated by rules and space, not by boxes.

## 5. Components

| Component | Rules |
|---|---|
| Button (primary) | Accent fill, white text, 48px min height, 2px radius. One per view. |
| Button (secondary) | 1px `--rule-strong` border, no fill. |
| Option (choice) | Full-width row, 48px min height, 1px border. Selected: accent border + `--accent-weak`. After answer: ✓/✗ label + color. |
| Confidence picker | 4 segmented buttons: Guess, Unsure, Fairly sure, Certain. Required before Check. |
| Feedback | Left rule 3px in the semantic color, a status word (Correct / Not correct), the explanation, then each option's "why". |
| Notice | WARNING (warning color) and CAUTION (warning color, lighter); NOTE (text-2). Status word in uppercase label style, then text. |
| Artifact | Mono 14px, line-number gutter, horizontal scroll inside the block, title bar with file name. In a defect question, each line is a 44px+ toggle target. |
| Term | Dotted underline on first use in a lesson. Tap or focus opens a definition popover. Esc closes. |
| Progress rail | Thin numbered list of lesson parts at the top of a lesson. |

## 6. Interaction and accessibility

- Touch targets ≥ 48×48dp. Spacing between targets ≥ 8px.
- Full keyboard support: Tab order follows reading order. Enter/Space activate. Arrow keys move in option groups and in diagram steps. Esc closes popovers.
- Visible focus: 2px `--accent` outline, 2px offset, on every focusable element.
- Screen readers: every diagram has a text title and a step caption in a live region. Charts have a data table alternative.
- `prefers-reduced-motion: reduce`: no packet animation; the packet appears at the end of its edge.
- Light and dark mode follow the system. The learner can override in Settings.

## 7. Diagram visual grammar

```
 client          service         process          balancer
┌━━━━━━━━┐      ┌────────┐      ┌┄┄┄┄┄┄┄┄┐ thin    ╱‾‾‾‾‾‾╲
│        │      │        │      │        │        ╲______╱
└────────┘      └────────┘      └┄┄┄┄┄┄┄┄┘        (hexagon)
heavy top rule

 datastore        cache             queue            external
 ╭──────╮        ╭┄┄┄┄┄┄╮        ┌─┬─┬─┬────┐      ┌ ─ ─ ─ ─┐
 │      │        ┊      ┊        │ │ │ │    │      │        │
 ╰──────╯        ╰┄┄┄┄┄┄╯        └─┴─┴─┴────┘      └ ─ ─ ─ ─┘
 cylinder        dashed cylinder  message slots    dashed box

 sync  ─────────▶   solid, filled arrow  (caller waits)
 async ─ ─ ─ ─ ─▷   dashed, open arrow   (message, no wait)
 reply ·········▶   dotted, filled arrow (response)
 link  ──────────   solid, no arrow      (association)

 failure: element in --error, plus a ✗ marker at the point of failure
 group:   dashed rectangle with a label (zone, VPC, host, process)
 active:  --accent stroke; inactive elements drop to 35% opacity during a step-through
```

- Grid cell: 150 × 96 SVG units. Node box: 120 × 52.
- Labels: Plex Sans 13 units, sub-labels Plex Mono 11 units.
- The viewer fits the diagram to the column width. Zoom (+ / − / fit) and scroll allow pan on small screens.
- Legibility rule: at 360px width, a 4-column diagram renders labels at ≥ 10px. Content uses ≤ 4 columns where possible, max 5.
