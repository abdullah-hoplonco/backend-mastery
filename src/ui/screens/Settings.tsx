import { useEffect, useRef, useState } from 'react';
import { MODULES, PLAN } from '../../content/registry';
import { SCHEMA_VERSION } from '../../content/schema';
import { db } from '../../storage/db';
import { BackupError, exportData, importData, parseBackup, resetAll, type Backup } from '../../storage/backup';
import { useSetting } from '../hooks';
import { startTour } from '../components/Tour';

export type Theme = 'system' | 'light' | 'dark';

export function Settings() {
  const [theme, setTheme] = useSetting<Theme>('theme', 'system');
  const [limit, setLimit] = useSetting<number>('dailyLimit', 40);
  const [msg, setMsg] = useState<{ kind: 'ok' | 'bad'; text: string } | null>(null);
  const [pending, setPending] = useState<Backup | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [persisted, setPersisted] = useState<boolean | null>(null);
  const file = useRef<HTMLInputElement>(null);

  useEffect(() => {
    navigator.storage?.persisted?.().then(setPersisted).catch(() => setPersisted(null));
  }, []);

  const doExport = async () => {
    const data = await exportData(db);
    const blob = new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `backend-mastery-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setMsg({ kind: 'ok', text: `Backup saved: ${data.data.cards.length} review questions, ${data.data.attempts.length} answers.` });
  };

  const onFile = async (f: File | undefined) => {
    setMsg(null);
    if (!f) return;
    try {
      setPending(parseBackup(await f.text()));
    } catch (e) {
      setMsg({ kind: 'bad', text: e instanceof BackupError ? e.message : 'The file cannot be read.' });
    } finally {
      if (file.current) file.current.value = '';
    }
  };

  const authoredLessons = MODULES.reduce((n, m) => n + m.lessons.length, 0);
  const plannedLessons = PLAN.reduce((n, m) => n + m.lessons.length, 0);

  return (
    <div className="screen">
      <header className="screen__head">
        <p className="label">Settings</p>
        <h1>Settings and data</h1>
      </header>

      <section className="panel" aria-labelledby="disp-h">
        <h2 id="disp-h">Display</h2>
        <fieldset className="segmented-field">
          <legend className="label">Color mode</legend>
          <div className="segmented">
            {(['system', 'light', 'dark'] as Theme[]).map((t) => (
              <label key={t} className={`segmented__item${theme === t ? ' is-on' : ''}`}>
                <input type="radio" name="theme" checked={theme === t} onChange={() => setTheme(t)} />
                <span>{t === 'system' ? 'System' : t === 'light' ? 'Light' : 'Dark'}</span>
              </label>
            ))}
          </div>
        </fieldset>
      </section>

      <section className="panel" aria-labelledby="rev-h">
        <h2 id="rev-h">Review</h2>
        <label className="field field--inline">
          <span className="label">Maximum questions per review session</span>
          <select value={limit} onChange={(e) => setLimit(Number(e.target.value))}>
            {[20, 30, 40, 60, 80, 120].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
        <p className="muted">The scheduler (FSRS) targets 90% recall. A lower limit keeps sessions short. Questions that do not fit stay due.</p>
      </section>

      <section className="panel" aria-labelledby="data-h" data-tour="data">
        <h2 id="data-h">Your data</h2>
        <p>All your progress stays on this device, in the app storage. No server receives it.</p>
        {persisted === false && (
          <div className="notice notice--caution">
            <span className="notice__label">CAUTION</span>
            <span className="notice__text">The system can delete app storage when the device is low on space. Export a backup at regular intervals.</span>
          </div>
        )}
        <div className="actions">
          <button type="button" className="btn-secondary" onClick={doExport}>
            Export a backup (JSON)
          </button>
          <button type="button" className="btn-secondary" onClick={() => file.current?.click()}>
            Import a backup
          </button>
          <input ref={file} type="file" accept="application/json,.json" className="visually-hidden" tabIndex={-1} onChange={(e) => onFile(e.target.files?.[0])} />
        </div>
        {pending && (
          <div className="confirm" role="alertdialog" aria-labelledby="imp-h">
            <div className="notice notice--warning">
              <span className="notice__label">WARNING</span>
              <span className="notice__text" id="imp-h">
                The import replaces all current progress on this device with the backup from {new Date(pending.exportedAt).toLocaleString()}. The current progress is lost. Export a backup first if you need it.
              </span>
            </div>
            <div className="actions">
              <button
                type="button"
                className="btn-danger"
                onClick={async () => {
                  await importData(db, pending);
                  setPending(null);
                  setMsg({ kind: 'ok', text: 'Backup imported.' });
                }}
              >
                Replace my progress
              </button>
              <button type="button" className="btn-secondary" onClick={() => setPending(null)}>
                Cancel
              </button>
            </div>
          </div>
        )}
        {msg && (
          <p className={`status ${msg.kind === 'ok' ? 'status--ok' : 'status--bad'}`} role="status">
            {msg.text}
          </p>
        )}
      </section>

      <section className="panel" aria-labelledby="reset-h">
        <h2 id="reset-h">Reset</h2>
        {!confirmReset ? (
          <button type="button" className="btn-secondary" onClick={() => setConfirmReset(true)}>
            Delete all progress
          </button>
        ) : (
          <div className="confirm" role="alertdialog" aria-labelledby="rst-h">
            <div className="notice notice--warning">
              <span className="notice__label">WARNING</span>
              <span className="notice__text" id="rst-h">
                This deletes all progress, answers and review schedules on this device. You cannot undo this action without a backup.
              </span>
            </div>
            <div className="actions">
              <button
                type="button"
                className="btn-danger"
                onClick={async () => {
                  await resetAll(db);
                  setConfirmReset(false);
                  setMsg({ kind: 'ok', text: 'All progress is deleted.' });
                }}
              >
                Delete all progress
              </button>
              <button type="button" className="btn-secondary" onClick={() => setConfirmReset(false)}>
                Cancel
              </button>
            </div>
          </div>
        )}
      </section>

      <section className="panel" aria-labelledby="help-h">
        <h2 id="help-h">Help</h2>
        <p>The app tour shows the main parts of the app and how the review works.</p>
        <button type="button" className="btn-secondary" onClick={startTour}>
          Show the app tour
        </button>
      </section>

      <section className="panel" aria-labelledby="about-h">
        <h2 id="about-h">About</h2>
        <dl className="kv">
          <div>
            <dt>App version</dt>
            <dd className="mono">{__APP_VERSION__}</dd>
          </div>
          <div>
            <dt>Content schema</dt>
            <dd className="mono">v{SCHEMA_VERSION}</dd>
          </div>
          <div>
            <dt>Available content</dt>
            <dd>
              {MODULES.length} modules, {authoredLessons} of {plannedLessons} planned lessons
            </dd>
          </div>
        </dl>
      </section>
    </div>
  );
}
