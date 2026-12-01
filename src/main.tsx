import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/ibm-plex-sans/400.css';
import '@fontsource/ibm-plex-sans/600.css';
import '@fontsource/ibm-plex-mono/400.css';
import '@fontsource/ibm-plex-mono/600.css';
import './styles/tokens.css';
import './styles/skins/original.css';
import './styles/skins/super.css';
import './styles/skins/transit.css';
import './styles/skins/blueprint.css';
import './styles/skins/standard.css';
import './styles/fonts.css';
import './styles/base.css';
import './styles/components.css';
import { App } from './App';
import { loadContent } from './content/registry';
import { db } from './storage/db';
import { applyAppearance, DEFAULT_APPEARANCE, normalizeAppearance, type Appearance } from './ui/appearance';

// Ask the browser to keep IndexedDB data under storage pressure (best effort).
navigator.storage?.persist?.().catch(() => undefined);

/** Read the saved skin, mode and font. A storage error must not block the app: use the defaults. */
async function loadAppearance(): Promise<Appearance> {
  try {
    const [skin, theme, font] = await db.settings.bulkGet(['skin', 'theme', 'font']);
    return normalizeAppearance({ skin: skin?.value, theme: theme?.value, font: font?.value });
  } catch {
    return DEFAULT_APPEARANCE;
  }
}

const root = document.getElementById('root')!;
// Apply the appearance before the first render, so that the first paint has the correct theme.
Promise.all([loadContent(), loadAppearance().then(applyAppearance)])
  .then(() =>
    createRoot(root).render(
      <StrictMode>
        <App />
      </StrictMode>,
    ),
  )
  .catch((e: unknown) => {
    root.textContent = `The course content did not load. Reload the app. Error: ${String(e)}`;
  });
