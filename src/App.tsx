import { useEffect, useState } from 'react';
import type { Level } from './content/schema';
import { Link } from './ui/components/Link';
import { Tour } from './ui/components/Tour';
import { usePath, useSetting } from './ui/hooks';
import { LevelExam, Placement } from './ui/screens/Assessments';
import { Course } from './ui/screens/Course';
import { Glossary } from './ui/screens/Glossary';
import { Home } from './ui/screens/Home';
import { LessonPlayer } from './ui/screens/LessonPlayer';
import { Review } from './ui/screens/Review';
import { Settings, type Theme } from './ui/screens/Settings';

const NAV = [
  { to: '/', label: 'Today' },
  { to: '/course', label: 'Course' },
  { to: '/glossary', label: 'Glossary' },
  { to: '/settings', label: 'Settings' },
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

function useTheme() {
  const [theme] = useSetting<Theme>('theme', 'system');
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'system') root.removeAttribute('data-theme');
    else root.setAttribute('data-theme', theme);
    const bg = getComputedStyle(root).getPropertyValue('--bg').trim();
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', bg || '#f6f5f2');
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
  useTheme();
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
                  {n.label}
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
