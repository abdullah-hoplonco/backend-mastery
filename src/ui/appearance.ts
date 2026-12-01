/**
 * Appearance: skin (theme), color mode and font. See docs/THEMES.md.
 * The values are settings rows in IndexedDB ("skin", "theme", "font") and attributes on <html>:
 *   data-skin="original|super|transit|blueprint|standard"
 *   data-theme="light|dark" (absent = follow the system)
 *   data-font="default|hand|mono"
 */

export type Skin = 'original' | 'super' | 'transit' | 'blueprint' | 'standard';
export type Theme = 'system' | 'light' | 'dark';
export type Font = 'default' | 'hand' | 'mono';

export interface Appearance {
  skin: Skin;
  theme: Theme;
  font: Font;
}

export const DEFAULT_APPEARANCE: Appearance = { skin: 'original', theme: 'system', font: 'default' };

/** Theme cards in Settings, in display order. "line" is one short sentence in ASD-STE100. */
export const SKINS: { id: Skin; name: string; line: string }[] = [
  { id: 'original', name: 'Original', line: 'A reference manual. Plain rules and a blue accent.' },
  { id: 'super', name: 'Super mix', line: 'Bold type, big numbers and strong color marks.' },
  { id: 'transit', name: 'Transit', line: 'A route map. Each level is a colored line.' },
  { id: 'blueprint', name: 'Blueprint', line: 'A technical drawing with grid lines and title blocks.' },
  { id: 'standard', name: 'Industry standard', line: 'Clean cards and a purple accent.' },
];

export const THEMES: { id: Theme; name: string }[] = [
  { id: 'system', name: 'System' },
  { id: 'light', name: 'Light' },
  { id: 'dark', name: 'Dark' },
];

export const FONTS: { id: Font; name: string; family: string }[] = [
  { id: 'default', name: 'Default', family: 'var(--font-body)' },
  { id: 'hand', name: 'Handwritten', family: "'Patrick Hand', system-ui, sans-serif" },
  { id: 'mono', name: 'JetBrains Mono', family: "'JetBrains Mono', ui-monospace, monospace" },
];

const isSkin = (v: unknown): v is Skin => SKINS.some((s) => s.id === v);
const isTheme = (v: unknown): v is Theme => THEMES.some((t) => t.id === v);
const isFont = (v: unknown): v is Font => FONTS.some((f) => f.id === v);

/** Turn raw settings values (possibly missing or old) into a valid appearance. */
export function normalizeAppearance(raw: { skin?: unknown; theme?: unknown; font?: unknown }): Appearance {
  return {
    skin: isSkin(raw.skin) ? raw.skin : DEFAULT_APPEARANCE.skin,
    theme: isTheme(raw.theme) ? raw.theme : DEFAULT_APPEARANCE.theme,
    font: isFont(raw.font) ? raw.font : DEFAULT_APPEARANCE.font,
  };
}

/** Set the <html> attributes and the browser UI color (meta theme-color) from the computed --bg. */
export function applyAppearance(a: Appearance, root: HTMLElement = document.documentElement) {
  root.setAttribute('data-skin', a.skin);
  if (a.theme === 'system') root.removeAttribute('data-theme');
  else root.setAttribute('data-theme', a.theme);
  root.setAttribute('data-font', a.font);
  syncThemeColor(root);
  saveAppearanceHint(a);
}

/**
 * localStorage key of a copy of the appearance. IndexedDB stays the source of truth.
 * index.html reads this copy in a small inline script before the CSS loads, so the
 * "Loading the course." screen already has the correct theme (no flash on a cold start).
 */
export const APPEARANCE_HINT_KEY = 'bm-appearance';

function saveAppearanceHint(a: Appearance) {
  try {
    // bg: the browser UI color for a fixed mode. In System mode it depends on the system, so index.html does not use it.
    const bg = document.querySelector('meta[name="theme-color"]')?.getAttribute('content') ?? '';
    localStorage.setItem(APPEARANCE_HINT_KEY, JSON.stringify({ ...a, bg }));
  } catch {
    // Storage can be blocked (private mode). The theme then applies after IndexedDB loads.
  }
}

export function syncThemeColor(root: HTMLElement = document.documentElement) {
  const bg = getComputedStyle(root).getPropertyValue('--bg').trim();
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', bg || '#f6f5f2');
}
