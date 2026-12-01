# Themes

This document is the theme contract. The **foundation** (markup, settings, tokens, base styles) implements it. A **skin** only styles it. Read this before you change a skin.

## 1. Summary

```
<html data-skin="transit" data-theme="dark" data-font="mono">
        │                 │                 │
        │                 │                 └─ font choice: default | hand | mono
        │                 └─ mode: light | dark | (absent = follow the system)
        └─ skin: original | super | transit | blueprint | standard   (default: original)
```

| Setting (Dexie `settings` key) | Values                                           | Default    |
| ------------------------------ | ------------------------------------------------ | ---------- |
| `skin`                         | `original` `super` `transit` `blueprint` `standard` | `original` |
| `theme`                        | `system` `light` `dark`                          | `system`   |
| `font`                         | `default` `hand` `mono`                          | `default`  |

- `src/main.tsx` reads the three settings from IndexedDB in the same `await` as `loadContent()`, and sets the attributes **before the first render**. There is no flash of the default theme.
- `applyAppearance()` also writes a copy to localStorage (`bm-appearance`, with the `theme-color` value). An inline script in `index.html` reads this copy before the CSS loads, so the "Loading the course." screen already has the saved theme. If localStorage is blocked, the theme applies when IndexedDB loads. Keep the value lists in that script in step with `appearance.ts`.
- `src/App.tsx` (`useAppearance`) keeps the attributes in step with the settings after that.
- `src/ui/appearance.ts` has the types, the skin list (`SKINS`: id, name, one line), `normalizeAppearance()` and `applyAppearance()`. `applyAppearance()` also sets `<meta name="theme-color">` from the computed `--bg`. In System mode, a change of the system color scheme updates the meta color too.

## 2. Files

```
src/styles/
├── tokens.css          shared non-color tokens: type scale, spacing, --target, --tabbar-h, diagram tokens (--dg-*)
├── skins/
│   ├── original.css    tokens of the original skin (light + dark). It is also the default when data-skin is absent.
│   ├── super.css       skeleton: copy of the original tokens
│   ├── transit.css     skeleton
│   ├── blueprint.css   skeleton
│   └── standard.css    skeleton
├── fonts.css           @fontsource imports (latin subset) and the data-font overrides
├── base.css            element styles (body uses --font-body, h1–h4 use --font-display)
└── components.css      components + the BASE LOOK of the shared markup (= the original skin)
```

Import order in `main.tsx`: tokens → skins (all five) → fonts → base → components.

A skin changes only its own file. If a skin needs a change in a shared file, record it in this document.

## 3. Selector rules for a skin file

Token blocks (copy the pattern from a skeleton file):

```css
:root[data-skin='transit'],
.skin-sample[data-skin='transit'] { /* light tokens */ }

@media (prefers-color-scheme: dark) {
  :root[data-skin='transit']:not([data-theme='light']),
  :root:not([data-theme='light']) .skin-sample[data-skin='transit'] { /* dark tokens */ }
}

:root[data-skin='transit'][data-theme='dark'],
:root[data-theme='dark'] .skin-sample[data-skin='transit'] { /* dark tokens again */ }
```

- `.skin-sample[data-skin=…]` is the theme card in Settings. It gets the tokens of its own skin, so each card is a true sample.
- Do **not** set font tokens in the dark blocks. The font choice (`fonts.css`) must win over the light block only.
- Structure rules: scope them with `:root[data-skin='transit'] …`. Do not use a bare `[data-skin='transit'] …`, because it also matches the theme cards.
- Do not hard-code colors in structure rules. Use the tokens, so that light and dark both work.

## 4. Tokens

Every skin sets all of these, in light and in dark.

| Token | Use |
| --- | --- |
| `--bg` `--surface` `--surface-2` | page, cards, insets |
| `--rule` `--rule-strong` | thin rules, input borders |
| `--text` `--text-2` `--text-3` | body text, secondary text, labels and meta |
| `--accent` `--accent-ink` `--accent-weak` | links, selection, focus ring, active state |
| `--error` `--error-weak` | system errors, diagram failures |
| `--warning` `--warning-weak` | caution and warning notices |
| `--success` `--success-weak` | correct answers |
| `--action` `--action-ink` | **new.** primary buttons (`.btn-primary`) |
| `--mark` `--mark-weak` | **new.** correction marks: wrong answers, high-confidence errors, the current position |
| `--band-bg` `--band-ink` `--band-ink-2` | **new.** header band background, title color, kicker/meta color |
| `--band-pattern` | **new.** a `background-image` value for the band, or `none` |
| `--l1` `--l2` `--l3` `--l4` | **new.** level line colors (course map, track stops) |
| `--font-body` `--font-display` `--font-label` | **new.** body text, headings, labels |
| `--font-mono` | code, artifacts, numbers in tables |
| `--label-case` | **new.** `none` or `uppercase` (`.label`, notice labels, failure-mode terms) |
| `--label-tracking` | **new.** letter spacing of labels |
| `--radius` | inputs, options, small controls |
| `--radius-btn` | buttons |
| `--radius-card` | diagram, artifact, metric, trace, feedback, theme cards |
| `--shadow-card` | the same card surfaces; `none` is allowed |
| `--numeral-size` | size of `.band__numeral`; `0` when the skin hides it |

Shared tokens in `tokens.css` (a skin can override them):

| Token | Default | Use |
| --- | --- | --- |
| `--font-sans` | `var(--font-body)` | alias for older rules |
| `--tabbar-h` | `0px`; `64px` under 720 px in every skin except original | height of the bottom tab bar |
| `--dg-bg` | `var(--surface)` | diagram background and label halo |
| `--dg-node` | `var(--surface)` | node fill |
| `--dg-ink` `--dg-ink-2` `--dg-ink-3` | `--text` `--text-2` `--text-3` | node stroke and label, edges and edge labels, groups |
| `--dg-group` | `var(--rule-strong)` | group frame |
| `--dg-active` `--dg-active-weak` | `--accent` `--accent-weak` | step-through: active parts, packet |
| `--dg-fail` `--dg-fail-weak` | `--error` `--error-weak` | failed parts |

The `--dg-*` defaults resolve on `:root`. A skin that wants other diagram colors sets the `--dg-*` tokens in its own token blocks.

## 5. Fonts

All fonts are bundled for offline use with `@fontsource` (latin subset only). `fonts.css` imports them.

| Family | Weights | Use |
| --- | --- | --- |
| IBM Plex Sans / Mono | 400 600 | original skin |
| Patrick Hand | 400 | `data-font="hand"` |
| JetBrains Mono | 400 600 700 | `data-font="mono"`; any skin may use it for `--font-mono` |
| Archivo | 400 600 800 | available to skins |
| Barlow Semi Condensed | 500 600 700 | available to skins |
| Source Sans 3 | 400 600 700 | available to skins |
| Inter | 400 600 700 | available to skins |

- `data-font="hand"` and `data-font="mono"` set `--font-body`, `--font-display` and `--font-label` to that family. `--font-mono` does not change: code stays in the code font.
- The override uses `:root:root[data-font=…]`, so it wins over every skin light block.
- A browser downloads a font file only when a rule uses it. Remove the imports of weights that no skin uses, to keep the offline cache small.

## 6. Shared markup

The same markup renders in every skin. `components.css` gives the **base look**, which is the original skin. A skin changes it with its own structure rules.

### 6.1 Header band — `src/ui/components/Band.tsx` → `<Band>`

```html
<header class="band [band--row]" data-level="1..4"?>
  <p class="band__kicker label">Daily review</p>
  <h1 class="band__title">Today</h1>
  <p class="band__numeral" aria-hidden="true">14</p>
  <p class="band__meta meta">14 left</p>      <!-- aria-live="polite" in band--row -->
  [children, for example the lesson track]
</header>
```

| Screen | kicker | title | numeral | meta | row |
| --- | --- | --- | --- | --- | --- |
| Today | Daily review | Today | due count | – | no |
| Review session | Review · M01 | – | question index (1-based, retries included) | "N left" | yes |
| Review end | Review | Session complete / Nothing is due | answered count | – | no |
| Lesson player | 05.6 · M05 · 25 min | lesson title | part index (1-based) | – | no |
| Course | Course map | Backend and cloud, to lead level | current level | – | no |
| Glossary | Reference | Glossary | term count | – | no |
| Settings | Settings | Settings and data | – | – | no |
| Level exam intro / result / question | Level exam … | Level N · name / Passed | level / score % / question index | "n of N" (question) | question only |
| Placement intro / result / question | Placement … | … | – / tested-out count / module index | progress text | question only |

- `data-level` is on the band when the screen has one level (review question, lesson, course, exam, placement).
- Base look: `.band` is the old screen head. `.band__numeral` has `display: none`. A skin that shows it sets `display` and uses `font-size: var(--numeral-size)`.
- The numeral is `aria-hidden`. The same number is in text elsewhere on the screen.

### 6.2 Track — `<Track>`

```html
<ol class="track [track--lesson | track--diagram]" aria-hidden="true">
  <li class="track__stop is-done" style="--stop: var(--l2)"></li>
  <li class="track__stop is-current" style="--stop: var(--l1)"></li>
  <li class="track__stop"></li>
</ol>
```

- Review session: one stop per question (retries add stops). It comes right after the `band--row`. `--stop` is the level of that question.
- Lesson: `track--lesson`, inside the band, one stop per lesson part. `is-done` = parts already seen. Base look: hidden (the lesson rail shows the parts).
- Diagram step-through: `track--diagram`, at the top of `.diagram__steps`. No stop is current before Start.
- Base look: a 3 px bar. Done and current stops use `var(--stop, var(--accent))`.

### 6.3 Title block — `<TitleBlock>`

```html
<dl class="titleblock">
  <div class="titleblock__cell titleblock__cell--sheet"><dt>Sheet</dt><dd>05.6</dd></div>
  <div class="titleblock__cell titleblock__cell--rev"><dt>Rev</dt><dd>2</dd></div>
  <div class="titleblock__cell titleblock__cell--next"><dt>Next</dt><dd>4 d</dd></div>
  <div class="titleblock__cell titleblock__cell--level"><dt>Level</dt><dd>1</dd></div>
</dl>
```

| Where | SHEET | REV | NEXT | LEVEL |
| --- | --- | --- | --- | --- |
| Today, next-lesson panel | lesson id | lesson attempts | – | module level |
| Review question (before Check) | lesson id | card `reps` | – | module level |
| Answer feedback (review) | lesson id | `reps` after this answer | interval after this answer (FSRS preview) | module level |
| Lesson step (after the part title) | lesson id | lesson attempts | – | module level |

- A cell without a value is not rendered.
- Base look: `display: none`. A skin that wants it sets `display` (for example `grid`).
- In review, the answer is saved when the learner selects "Next question". The feedback shows a preview with `review()` from `engine/scheduler.ts`.

### 6.4 Course map — `src/ui/screens/Course.tsx`

```html
<div class="course-map">
  <section class="level line [is-current] [is-locked] [is-passed]" data-level="1" style="--line: var(--l1)">
    <header class="level__head">…</header>
    <ol class="line__stations">
      <li class="station is-done | is-current | is-locked">
        <details class="module">…lessons…</details>
      </li>
    </ol>
    <div class="level__exam interchange is-passed | is-open | is-locked">…</div>
  </section>
</div>
```

- A station is a module. `is-done` = module complete. `is-current` = open and not complete. `is-locked` = not open or in preparation.
- The interchange is the level exam.
- Base look: the old list, no rail.

### 6.5 Main navigation

```html
<nav aria-label="Main"><ul class="nav"><li>
  <a class="is-active" aria-current="page">
    <svg class="nav__icon" aria-hidden="true">…</svg><span class="nav__label">Today</span>
  </a>
</li>…</ul></nav>
```

- Original: the navigation is at the top, and the icons are hidden.
- Every other skin, under 720 px: `components.css` makes `.topbar nav` a fixed bottom tab bar (icon above label) and sets `--tabbar-h: 64px`. `.main` gets `padding-bottom` that includes `--tabbar-h` and the safe area. The update bar and the tour card move up above the bar. A skin restyles the bar colors under `:root[data-skin='x'] .topbar nav`. If it changes the bar height, it must set `--tabbar-h` to the same value.

### 6.6 Answer feedback

- In every skin, the verdict comes first: `.status` ("✓ Correct" / "✗ Not correct"), then the high-confidence error flag (`.feedback__flag`), then the title block, then the correction (`.solution`: correct order, expected value and steps, defects, drill debrief), then the explanation, then the per-option feedback (`.optfb`), then the button.
- After Check, a picked wrong option is `.option.is-wrong` with a `.option__mark` (✗). Correct options get `.option.is-answer` (no base style).
- Wrong-answer colors use `--mark` / `--mark-weak`: `.feedback--bad`, `.status--bad`, `.feedback__flag`, `.option.is-wrong`, `.optfb` wrong mark, `.order__item.is-bad`, `.match__row.is-bad`, `.artifact__line.is-missed`, `.is-error`.

### 6.7 Theme picker — Settings → Appearance

- `fieldset.theme-picker` > `.theme-cards` > `label.theme-card.skin-sample[data-skin]` (`.is-on` when selected) with a radio (`name="skin"`), `.theme-card__name`, `.theme-card__line`, and `.theme-card__swatches` > `.theme-card__swatch--{bg,surface,text,action,mark,l1,l2,l3,l4}`.
- Mode: segmented radios `name="theme"` (System / Light / Dark).
- Font: segmented radios `name="font"` (Default / Handwritten / JetBrains Mono), each label in its own font, and `.font-sample` below.
- These are native radio groups: Tab moves to the group, the arrow keys change the value.

## 7. Diagrams

- Edges draw first, then nodes, then edge labels and failure marks (`g.dg-edge-text`). No node covers a label.
- Labels have a halo: `paint-order: stroke; stroke: var(--dg-bg); stroke-width: 4px`.
- `placeEdgeLabels()` in `Diagram.tsx` puts each label at the first free place: the middle of the edge on its preferred side, then the other side, then other points along the edge, then larger offsets. The cost order is: covering a node, going outside the drawing, covering another label, crossing a line.
- `src/ui/diagram.test.ts` checks that no label in the course content covers a node box.

## 8. Checks

```
npx tsc --noEmit
npx vitest run
node e2e/theme-shots.mjs <outDir> <skin> <light|dark> [default|hand|mono] [baseUrl=http://localhost:5173]
```

- `theme-shots.mjs` seeds a profile (Level 1 mastered up to 06.1, 14 cards due, 3 flagged) and writes `today.png`, `review.png`, `feedback.png`, `lesson.png` (05.6, "Where each hop records its time", diagram in view), `course.png`, `settings.png` at 390 × 844, 2×. Set `SHOT_W=360` for the narrow phone width.
- The smoke test `settings: theme, mode and font …` checks the attributes, the persistence after a reload, the first render, the meta color, the bottom tab bar, and the keyboard.
- Each skin must pass WCAG 2.2 AA contrast in light and dark, keep 48 px targets, and respect `prefers-reduced-motion`.
