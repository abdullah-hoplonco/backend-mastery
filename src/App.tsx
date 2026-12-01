import { useEffect, useState } from 'react';
import type { Level } from './content/schema';
import { Link } from './ui/components/Link';
import { Tour } from './ui/components/Tour';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from './storage/db';
import { usePath } from './ui/hooks';
import { LevelExam, Placement } from './ui/screens/Assessments';
import { Course } from './ui/screens/Course';
import { Glossary } from './ui/screens/Glossary';
import { Home } from './ui/screens/Home';
import { LessonPlayer } from './ui/screens/LessonPlayer';
import { Review } from './ui/screens/Review';
import { Settings } from './ui/screens/Settings';
import { applyAppearance, normalizeAppearance, syncThemeColor } from './ui/appearance';

/** Simple line icons (24 x 24, stroke = currentColor). Hidden from screen readers: the label names the link. */
const ICONS: Record<string, React.ReactNode> = {
  today: (
    <>
      <rect x="4" y="5" width="16" height="15" rx="1.5" />
      <path d="M4 10h16M9 3v4M15 3v4M9 15l2 2 4-4" />
    </>
  ),
  course: (
    <>
      <circle cx="6" cy="6" r="2" />
      <circle cx="18" cy="18" r="2" />
      <path d="M8 6h6a3 3 0 0 1 0 6h-4a3 3 0 0 0 0 6h6" />
    </>
  ),
  glossary: (
    <>
      <path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5z" />
      <path d="M5 19.5A1.5 1.5 0 0 0 6.5 21H19v-3M9 8h6M9 11h4" />
    </>
  ),
  settings: (
    <>
      <path d="M4 7h10M18 7h2M4 17h4M12 17h8" />
      <circle cx="16" cy="7" r="2" />
      <circle cx="10" cy="17" r="2" />
    </>
  ),
};

const NAV = [
  { to: '/', label: 'Today', icon: 'today' },
  { to: '/course', label: 'Course', icon: 'course' },
  { to: '/glossary', label: 'Glossary', icon: 'glossary' },
  { to: '/settings', label: 'Settings', icon: 'settings' },
];

function route(path: string) {
  let m: RegExpMatchArray | null;
  if (path === '/' || path === '') return <Home />;
  if (path === '/review') return <Review />;
  if (path === '/course') return <Course />;
  if (path === '/glossary') return <Glossary />;
  if (path === '/settings') return <Settings />;
  if (path === '/placement') return <Placement />;
  if ((m = path.match(/^\/lesson\/(\d{2}\.\d+)$/))) return <LessonPlayer key={m[1]} lessonId={m[1]!} />;
  if ((m = path.match(/^\/exam\/([1-4])$/))) return <LevelExam key={m[1]} level={Number(m[1]) as Level} />;
  return (
    <div className="screen">
      <h1>Page not found</h1>
      <Link to="/">Back to today</Link>
    </div>
  );
}

/** Keep the <html> attributes in step with the settings. main.tsx applies them once before the first render. */
function useAppearance() {
  // undefined while the query loads: then keep what main.tsx applied (no flash of the default theme).
  const rows = useLiveQuery(() => db.settings.bulkGet(['skin', 'theme', 'font']), []);
  const a = rows ? normalizeAppearance({ skin: rows[0]?.value, theme: rows[1]?.value, font: rows[2]?.value }) : null;
  const skin = a?.skin;
  const theme = a?.theme;
  const font = a?.font;
  useEffect(() => {
    if (skin && theme && font) applyAppearance({ skin, theme, font });
  }, [skin, theme, font]);
  // In System mode, the browser UI color must follow a change of the system color scheme.
  useEffect(() => {
    if (theme !== 'system') return;
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (!mq) return;
    const fn = () => syncThemeColor();
    mq.addEventListener('change', fn);
    return () => mq.removeEventListener('change', fn);
  }, [theme]);
}

function UpdateBar() {
  const [update, setUpdate] = useState<null | (() => void)>(null);
  const [offline, setOffline] = useState(false);
  useEffect(() => {
    if (import.meta.env.DEV) return;
    let cancelled = false;
    import('virtual:pwa-register').then(({ registerSW }) => {
      const updateSW = registerSW({
        onNeedRefresh: () => !cancelled && setUpdate(() => () => void updateSW(true)),
        onOfflineReady: () => !cancelled && setOffline(true),
      });
    });
    return () => {
      cancelled = true;
    };
  }, []);
  if (update)
    return (
      <div className="updatebar" role="status">
        <span>A new version of the course is available.</span>
        <button type="button" className="btn-primary" onClick={update}>
          Reload
        </button>
      </div>
    );
  if (offline)
    return (
      <div className="updatebar" role="status">
        <span>The course is ready for offline use.</span>
        <button type="button" className="btn-secondary" onClick={() => setOffline(false)}>
          Close
        </button>
      </div>
    );
  return null;
}

export function App() {
  const path = usePath();
  useAppearance();
  const active = (to: string) => (to === '/' ? path === '/' || path === '/review' : path.startsWith(to) || (to === '/course' && /^\/(lesson|exam|placement)/.test(path)));
  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <header className="topbar">
        <Link to="/" className="brand">
          Backend Mastery
        </Link>
        <nav aria-label="Main" data-tour="nav">
          <ul className="nav">
            {NAV.map((n) => (
              <li key={n.to}>
                <Link to={n.to} className={active(n.to) ? 'is-active' : undefined} aria-current={active(n.to) ? 'page' : undefined}>
                  <svg className="nav__icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                    {ICONS[n.icon]}
                  </svg>
                  <span className="nav__label">{n.label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </header>
      <main id="main" className="main">
        {route(path)}
      </main>
      <UpdateBar />
      <Tour />
    </>
  );
}
