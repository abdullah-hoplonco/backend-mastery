import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/ibm-plex-sans/400.css';
import '@fontsource/ibm-plex-sans/600.css';
import '@fontsource/ibm-plex-mono/400.css';
import '@fontsource/ibm-plex-mono/600.css';
import './styles/tokens.css';
import './styles/base.css';
import './styles/components.css';
import { App } from './App';
import { loadContent } from './content/registry';

// Ask the browser to keep IndexedDB data under storage pressure (best effort).
navigator.storage?.persist?.().catch(() => undefined);

const root = document.getElementById('root')!;
loadContent()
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
