import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'unique-run-record',
    term: 'Unique run record',
    definition:
      'A row per job and period, such as `(billing, 2026-11)`, protected by a unique constraint. The instance whose insert succeeds runs the period. Others get 0 rows and stop.',
  },
  {
    id: 'skip-locked',
    term: 'SKIP LOCKED',
    definition:
      'A PostgreSQL option for `SELECT ... FOR UPDATE`. The query skips rows that another transaction has locked, so each worker gets different rows and no worker waits.',
  },
  {
    id: 'job-claim',
    term: 'Claim (job claim)',
    definition:
      'A short transaction that marks a job row as taken by one worker, usually with `status = \'running\'`, the worker id, and a lease time. The work runs after the claim commits.',
  },
  {
    id: 'lease',
    term: 'Lease',
    definition:
      'A claim with an expiry time, such as `locked_until`. The holder renews it while it works. After the expiry, another worker can take the job. A paused holder can still act after its lease ends.',
  },
  {
    id: 'sweeper',
    term: 'Sweeper',
    definition:
      'A periodic job that finds claimed rows with an expired lease and sets them back to `queued`. Then a crashed worker cannot hold a job forever.',
  },
  {
    id: 'advisory-lock',
    term: 'Advisory lock',
    definition:
      'A PostgreSQL lock on an application-chosen number, not on a row or a table. The database does not use it; only code that asks for the same number waits for it.',
  },
  {
    id: 'session-level-lock',
    term: 'Session-level lock',
    definition:
      'An advisory lock taken with `pg_advisory_lock` or `pg_try_advisory_lock`. It lasts until an explicit release on the same connection, or until the connection closes. Commit and rollback do not release it.',
  },
  {
    id: 'transaction-level-lock',
    term: 'Transaction-level lock',
    definition:
      'An advisory lock taken with `pg_advisory_xact_lock` or `pg_try_advisory_xact_lock`. PostgreSQL releases it at `COMMIT` or `ROLLBACK`, so a pool cannot leak it.',
  },
  {
    id: 'fencing-token',
    term: 'Fencing token',
    definition:
      'A number that increases each time a lease is granted. The protected resource rejects writes with an older number, so a paused old holder cannot overwrite the new holder. Lesson 18.6 teaches it.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd13-4-run-record',
    title: 'Unique run record',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'a', kind: 'process', label: 'instance A', col: 0, row: 0 },
      { id: 'b', kind: 'process', label: 'instance B', col: 0, row: 1 },
      { id: 'db', kind: 'datastore', label: 'job_runs', sub: 'PK (job, period)', col: 2, row: 0 },
      { id: 'n', kind: 'note', label: 'ON CONFLICT', sub: 'DO NOTHING', col: 2, row: 1 },
    ],
    edges: [
      { id: 'ia', from: 'a', to: 'db', kind: 'sync', label: 'INSERT: 1 row' },
      { id: 'ib', from: 'b', to: 'db', kind: 'sync', label: 'INSERT: 0 rows', labelSide: 'b' },
    ],
    steps: [
      {
        caption: 'Instance A inserts `(billing, 2026-11)`. The insert returns one row, so A runs the period.',
        active: ['a', 'db', 'ia'],
        packet: 'ia',
      },
      {
        caption: 'Instance B inserts the same key. The unique key makes the insert do nothing, and 0 rows return. B stops.',
        active: ['b', 'db', 'n', 'ib'],
        packet: 'ib',
      },
      {
        caption: 'If A crashes, the row stays in `running`. Without a lease and a recovery rule, no instance runs this period again.',
        active: ['a', 'db'],
        failed: ['a'],
      },
    ],
  },
  {
    id: 'd13-4-skip-locked',
    title: 'SKIP LOCKED gives each worker different rows',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'w1', kind: 'process', label: 'worker W1', col: 0, row: 0 },
      { id: 'w2', kind: 'process', label: 'worker W2', col: 0, row: 1 },
      { id: 'w3', kind: 'process', label: 'worker W3', col: 0, row: 2 },
      { id: 'db', kind: 'datastore', label: 'billing_items', sub: '50,000 rows', col: 2, row: 1 },
    ],
    edges: [
      { id: 'q1', from: 'w1', to: 'db', kind: 'sync', label: 'rows 1-100' },
      { id: 'q2', from: 'w2', to: 'db', kind: 'sync', label: 'rows 101-200' },
      { id: 'q3', from: 'w3', to: 'db', kind: 'sync', label: 'rows 201-300' },
    ],
    steps: [
      {
        caption: 'W1 runs the claim query and locks the first 100 queued rows.',
        active: ['w1', 'db', 'q1'],
        packet: 'q1',
      },
      {
        caption: 'W2 runs the same query at the same moment. It skips the rows that W1 holds and locks the next 100.',
        active: ['w2', 'db', 'q2'],
        packet: 'q2',
      },
      {
        caption: 'W3 gets the next 100. No worker waits on another worker’s lock, and no row goes to two workers.',
        active: ['w3', 'db', 'q3'],
        packet: 'q3',
      },
    ],
  },
  {
    id: 'd13-4-advisory-pool',
    title: 'A session lock through a connection pool',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'job', kind: 'process', label: 'ledger job', col: 0, row: 0 },
      { id: 'pool', kind: 'process', label: 'pg pool', sub: 'idle close 10 s', col: 1, row: 0 },
      { id: 'c1', kind: 'process', label: 'connection C1', sub: 'holds lock 42', col: 2, row: 0 },
      { id: 'c2', kind: 'process', label: 'connection C2', col: 2, row: 1 },
      { id: 'pg', kind: 'datastore', label: 'PostgreSQL', col: 3, row: 0 },
    ],
    edges: [
      { id: 'jp', from: 'job', to: 'pool', kind: 'sync', label: 'pool.query' },
      { id: 'p1', from: 'pool', to: 'c1', kind: 'link' },
      { id: 'p2', from: 'pool', to: 'c2', kind: 'link' },
      { id: 'c1d', from: 'c1', to: 'pg', kind: 'sync', label: 'try_lock(42)' },
      { id: 'c2d', from: 'c2', to: 'pg', kind: 'sync', label: 'unlock(42)', labelSide: 'b' },
    ],
    steps: [
      {
        caption: '`pool.query(\'SELECT pg_try_advisory_lock(42)\')` borrows C1. The session of C1 now holds lock 42.',
        active: ['job', 'pool', 'c1', 'pg', 'jp', 'p1', 'c1d'],
        packet: 'c1d',
      },
      {
        caption: 'The query ends, and C1 goes back to the pool. The lock stays with the C1 session, not with the job.',
        active: ['pool', 'c1'],
      },
      {
        caption: 'The release runs through `pool.query` and borrows C2. C2 does not hold the lock, so PostgreSQL returns `false` with a warning.',
        active: ['job', 'pool', 'c2', 'pg', 'jp', 'p2', 'c2d'],
        failed: ['c2d'],
        packet: 'c2d',
      },
      {
        caption: 'Busy pool: C1 stays open, and lock 42 stays held for days. Quiet pool: the pool closes idle C1 after 10 s, the lock drops during the work, and a second instance starts.',
        active: ['c1', 'pg', 'c1d'],
        failed: ['c1'],
      },
    ],
  },
  {
    id: 'd13-4-runonce-decision',
    title: 'Select the run-once mechanism',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'q1', kind: 'note', label: 'once per period?', col: 0, row: 0 },
      { id: 'q2', kind: 'note', label: 'many items?', sub: 'many workers', col: 0, row: 1 },
      { id: 'q3', kind: 'note', label: 'one at a time?', col: 0, row: 2 },
      { id: 'm1', kind: 'datastore', label: 'run record', sub: 'unique key', col: 2, row: 0 },
      { id: 'm2', kind: 'datastore', label: 'SKIP LOCKED', sub: 'item table', col: 2, row: 1 },
      { id: 'm3', kind: 'datastore', label: 'xact lock', sub: 'or lease row', col: 2, row: 2 },
    ],
    edges: [
      { id: 'y1', from: 'q1', to: 'm1', kind: 'link', label: 'yes' },
      { id: 'n1', from: 'q1', to: 'q2', kind: 'link', label: 'no' },
      { id: 'y2', from: 'q2', to: 'm2', kind: 'link', label: 'yes' },
      { id: 'n2', from: 'q2', to: 'q3', kind: 'link', label: 'no' },
      { id: 'y3', from: 'q3', to: 'm3', kind: 'link', label: 'yes' },
    ],
  },
];

export const lesson: Lesson = {
  id: '13.4',
  title: 'Run a job once with the database',
  minutes: 24,
  objectives: [
    'Select a unique run record, a SKIP LOCKED row lock, or an advisory lock so that one job runs once per period.',
    'Predict what each mechanism does when the worker crashes in the middle of a run.',
    'Find a session-level advisory lock that a pooled connection breaks.',
  ],
  pretest: [
    {
      id: '13.4.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'Two instances start at 02:00:00. Each one runs `SELECT count(*) FROM job_runs WHERE period = \'2026-11\'`, and inserts a run row if the count is 0. The table has no unique constraint. What can happen?',
      options: [
        {
          id: 'a',
          text: 'Both instances read 0, both insert, and both run the job.',
          correct: true,
          why: 'This is a check-then-act race. Neither insert is visible to the other read until it commits, and no constraint stops the second row.',
        },
        {
          id: 'b',
          text: 'Only one runs, because PostgreSQL locks the table during `count(*)`.',
          correct: false,
          why: 'A plain `SELECT` takes no lock that blocks another `SELECT` or an `INSERT`. MVCC lets both read at the same time.',
        },
        {
          id: 'c',
          text: 'The second insert fails with a duplicate key error.',
          correct: false,
          why: 'A duplicate key error needs a unique constraint or a unique index. This table has neither.',
        },
      ],
      explanation:
        'A read before a write does not guard the write. Only a unique constraint, or a lock taken before the read, makes the check and the write one step.',
    },
    {
      id: '13.4.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A job takes `pg_try_advisory_xact_lock(42)` inside a transaction and does its work. The worker process is killed with SIGKILL in the middle. What happens to lock 42?',
      options: [
        {
          id: 'a',
          text: 'The server sees the closed connection, rolls back the transaction, and frees the lock.',
          correct: true,
          why: 'When a process dies, the kernel closes its sockets. The PostgreSQL backend reads the end of the connection, ends the session, and frees all its locks.',
        },
        {
          id: 'b',
          text: 'The lock stays until an operator runs `pg_advisory_unlock(42)`.',
          correct: false,
          why: 'Advisory locks belong to a session or a transaction. When the session ends, PostgreSQL frees them.',
        },
        {
          id: 'c',
          text: 'The lock stays until the TCP keepalive timeout, about 2 hours.',
          correct: false,
          why: 'Keepalive matters when the host vanishes and nothing closes the socket. A killed process on a live host closes its socket at once.',
        },
      ],
      explanation:
        'A dead process frees its locks fast. A vanished host can keep them for a long time. Segment 4 of this lesson compares the cases.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'An agent guards the nightly ledger job with `pg_try_advisory_lock(42)`, called through a connection pool. On some nights the job runs twice. On other nights every instance logs `skip: lock held`, and the job does not run for 3 days.',
    },
    {
      kind: 'p',
      text: '`pg_locks` shows advisory lock 42 held by a pool connection that is idle. Finance asks for a design that runs the ledger once per night. You must select the mechanism and review the agent rewrite.',
    },
  ],
  segments: [
    {
      id: '13.4.s1',
      heading: 'Unique run record',
      blocks: [
        {
          kind: 'p',
          text: 'Insert first, and let the {{term:unique-constraint|unique constraint}} decide. `INSERT INTO job_runs (job_name, period) VALUES ($1, $2) ON CONFLICT DO NOTHING RETURNING id` returns a row for one instance only. No row means another instance has the period.',
        },
        { kind: 'diagram', diagramId: 'd13-4-run-record', caption: 'The insert is the check. Step through the crash case.' },
        {
          kind: 'p',
          text: 'A {{term:unique-run-record|unique run record}} gives "started once per period" across time, restarts, and replicas. A crash leaves a `running` row, so the row needs a {{term:lease|lease}} column, such as `locked_until`, and a recovery rule. A `count(*)` before the insert is a {{term:check-then-act|check-then-act}} race.',
        },
      ],
    },
    {
      id: '13.4.s2',
      heading: 'SKIP LOCKED to share work',
      blocks: [
        {
          kind: 'p',
          text: 'Many workers can take items from one table with {{term:skip-locked|SKIP LOCKED}}. Each worker gets different rows, and no worker waits on another worker’s {{term:row-lock|row lock}}. The row lock lasts only until the transaction ends.',
        },
        {
          kind: 'artifact',
          artifact: {
            title: 'claim query',
            language: 'sql',
            lines: [
              'SELECT id FROM billing_items',
              " WHERE status = 'queued' AND run_at <= now()",
              ' ORDER BY run_at',
              ' LIMIT 100',
              '   FOR UPDATE SKIP LOCKED;',
            ],
          },
        },
        { kind: 'diagram', diagramId: 'd13-4-skip-locked', caption: 'Three workers run the same query at the same time.' },
        {
          kind: 'list',
          items: [
            'Work inside the transaction: a crash rolls back and frees the rows. But a long job holds a connection and an open transaction, and it holds back vacuum.',
            '{{term:job-claim|Claim}} and commit, then work: set `status = \'running\'` and `locked_until = now() + interval \'5 minutes\'`. A crash needs a {{term:sweeper|sweeper}} that requeues rows with an expired lease.',
          ],
        },
      ],
    },
    {
      id: '13.4.s3',
      heading: 'Advisory locks and pools',
      blocks: [
        {
          kind: 'p',
          text: 'An {{term:advisory-lock|advisory lock}} locks a number that the application chooses. A {{term:transaction-level-lock|transaction-level lock}} ends at `COMMIT` or `ROLLBACK`. A {{term:session-level-lock|session-level lock}} lasts until a release on the same connection, or a disconnect.',
        },
        { kind: 'diagram', diagramId: 'd13-4-advisory-pool', caption: 'Step through the lock and the release on two connections.' },
        {
          kind: 'p',
          text: 'Through a pool, the lock and the release can use different connections. A pooler in {{term:transaction-pooling|transaction pooling}} mode, such as PgBouncer, does not support session-level advisory locks at all. An advisory lock also stops only two runs at the same time. It does not stop a second run later in the same period.',
        },
        {
          kind: 'ask',
          question: 'Why does the agent version sometimes run twice and sometimes never run?',
          answer:
            'The release goes to a different connection and fails. If the pool keeps the connection that holds the lock, the lock stays for days. If the pool closes that connection as idle during the work, the lock drops early, and a second instance can start.',
        },
      ],
    },
    {
      id: '13.4.s4',
      heading: 'Crash behavior and lease limits',
      blocks: [
        {
          kind: 'p',
          text: 'If the worker process dies, the kernel closes its socket, and PostgreSQL ends the session and frees its locks. If the worker host vanishes, nothing closes the socket. The session can stay until TCP keepalive detects it, and with Linux defaults that takes more than 2 hours.',
        },
        {
          kind: 'table',
          head: ['Mechanism', 'Process crash', 'Host loss', 'Long pause (GC, CPU throttle)'],
          rows: [
            ['Unique run record', 'Row stays `running`; needs lease + recovery', 'Same', 'Row stays; lease can expire'],
            ['SKIP LOCKED, work in transaction', 'Rollback frees rows at once', 'Rows locked until keepalive ends the session', 'Rows stay locked'],
            ['SKIP LOCKED, claim + lease', 'Sweeper requeues after lease expiry', 'Same', 'Lease expires; two workers can run'],
            ['Transaction-level advisory lock', 'Freed at once', 'Held until keepalive ends the session', 'Held'],
            ['Session-level advisory lock', 'Freed at once', 'Held until keepalive ends the session', 'Held'],
          ],
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'A lease expires on time, but a paused worker does not know that. After the pause, it can keep writing while a second worker holds the new lease. A {{term:fencing-token|fencing token}} stops this. Lesson 18.6 teaches it.',
        },
      ],
    },
    {
      id: '13.4.s5',
      heading: 'Select the mechanism',
      blocks: [
        {
          kind: 'p',
          text: 'Start from the promise that the job needs. Then select the mechanism that gives that promise, and not more.',
        },
        { kind: 'diagram', diagramId: 'd13-4-runonce-decision', caption: 'Three questions select the mechanism.' },
        {
          kind: 'list',
          items: [
            'Once per period: a unique run record.',
            'Many items across many workers: SKIP LOCKED on an item table.',
            'One active instance at a time: a transaction-level advisory lock, or a lease row.',
            'Many designs use two: a run record for the period, and SKIP LOCKED for the items in the run.',
          ],
        },
      ],
    },
  ],
  worked: {
    title: 'Run nightly billing once and spread its items',
    problem: [
      {
        kind: 'p',
        text: 'Make the nightly billing run start once per period, and spread 50,000 customer items across 8 workers. A crash must not lose items or charge a customer twice.',
      },
    ],
    steps: [
      { text: 'State the need: the run starts once per period, and the items run in parallel.', fade: 0 },
      { text: 'Create `job_runs` with the primary key `(job_name, period)` and a `locked_until` lease column.', fade: 0 },
      { text: 'Insert the run first with `ON CONFLICT DO NOTHING RETURNING`. If no row returns, stop.', fade: 1 },
      { text: 'Insert one `billing_items` row per customer in the same transaction as the run row.', fade: 0 },
      {
        text: 'Claim items with `FOR UPDATE SKIP LOCKED LIMIT 100`, and commit the claim with a 5-minute lease. Do the work after the commit.',
        fade: 1,
      },
      { text: 'Add a sweeper that sets items with `locked_until < now()` back to `queued`.', fade: 0 },
      {
        text: 'State the crash result: a crashed item runs again after its lease ends. So the charge uses the item id as its idempotency key.',
        fade: 2,
      },
    ],
    result:
      'The run record makes the period start once. SKIP LOCKED spreads the items with no waits. The lease and the sweeper recover crashed items, and the item key makes the repeat safe.',
  },
  failureModes: [
    {
      title: 'Session lock through a pooler',
      symptom: 'The job runs twice on some nights and does not run at all on others.',
      signals:
        '`pg_locks` shows `locktype = advisory` held by a pid that `pg_stat_activity` shows as `idle`. Instances log `skip: lock held` for days. The PostgreSQL log shows `WARNING: you don\'t own a lock of type ExclusiveLock`.',
      fix: 'Use a transaction-level advisory lock, or a unique run record. If a session lock is a must, hold one dedicated connection that is not pooled.',
    },
    {
      title: 'Long transaction around the work',
      symptom: 'API requests fail with pool acquire timeouts during the nightly job. Table bloat grows.',
      signals:
        '`pg_stat_activity` shows `idle in transaction` for 40 min from the worker role. Dead rows grow in `pg_stat_user_tables`.',
      fix: 'Claim and commit, then work outside the transaction. Set `idle_in_transaction_session_timeout` for the worker role.',
    },
    {
      title: 'Stuck running row',
      symptom: 'No billing run for two nights, and no error logs.',
      signals:
        'A run row has `status = \'running\'` and `started_at` 30 h ago. Each new delivery gets 0 rows from the insert. The absent-success alert fires.',
      fix: 'Add a lease column, renew it during the work, and let a new attempt take over a run whose lease has expired.',
    },
  ],
  drill: {
    id: '13.4.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt:
      'An agent rewrote the run-once guard for the nightly ledger job after the scenario incident (version A). The app uses a node-postgres `Pool`. Mark every line with a defect.',
    artifact: {
      title: 'migrations/0042_job_runs.sql and jobs/run-once.ts, version A (agent output)',
      language: 'ts',
      lines: [
        '-- migrations/0042_job_runs.sql',
        'CREATE TABLE job_runs (',
        '  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,',
        '  job_name    text        NOT NULL,',
        '  period      date        NOT NULL,',
        "  status      text        NOT NULL DEFAULT 'running',",
        '  started_at  timestamptz NOT NULL DEFAULT now(),',
        '  finished_at timestamptz',
        ');',
        'CREATE INDEX job_runs_job_period_idx ON job_runs (job_name, period);',
        '',
        '// jobs/run-once.ts',
        'export async function runOncePerDay(job: string, period: string, work: (runId: string) => Promise<void>) {',
        "  const lock = await pool.query('SELECT pg_try_advisory_lock(42) AS ok');",
        '  if (!lock.rows[0].ok) {',
        "    logger.info({ job, period }, 'skip: lock held');",
        '    return;',
        '  }',
        '  try {',
        '    const seen = await pool.query(',
        "      'SELECT count(*)::int AS n FROM job_runs WHERE job_name = $1 AND period = $2',",
        '      [job, period],',
        '    );',
        '    if (seen.rows[0].n > 0) return;',
        '    const run = await pool.query(',
        "      'INSERT INTO job_runs (job_name, period) VALUES ($1, $2) RETURNING id',",
        '      [job, period],',
        '    );',
        '    await work(run.rows[0].id);',
        "    await pool.query(\"UPDATE job_runs SET status = 'done', finished_at = now() WHERE id = $1\", [run.rows[0].id]);",
        '  } finally {',
        "    await pool.query('SELECT pg_advisory_unlock(42)');",
        '  }',
        '}',
        '',
        '// jobs/claim-items.ts (used by work())',
        'export async function claimItems(runId: string, workerId: string) {',
        '  const client = await pool.connect();',
        '  try {',
        "    await client.query('BEGIN');",
        '    const { rows } = await client.query(',
        "      `SELECT id FROM ledger_items WHERE run_id = $1 AND status = 'queued' AND run_at <= now()",
        '        ORDER BY run_at LIMIT 10 FOR UPDATE SKIP LOCKED`,',
        '      [runId],',
        '    );',
        '    await client.query(',
        "      `UPDATE ledger_items SET status = 'running', locked_by = $2, locked_until = now() + interval '5 minutes'",
        '        WHERE id = ANY($1)`,',
        '      [rows.map((r) => r.id), workerId],',
        '    );',
        "    await client.query('COMMIT');",
        '    return rows;',
        '  } catch (err) {',
        "    await client.query('ROLLBACK');",
        '    throw err;',
        '  } finally {',
        '    client.release();',
        '  }',
        '}',
      ],
    },
    defects: [
      {
        lines: [10, 21, 24, 26],
        title: 'Check-then-act with no unique constraint',
        why: 'The index on `(job_name, period)` is not unique. Two instances that pass the lock can both read `n = 0` and both insert. The count also gives no protection when the lock is broken.',
        fix: 'Make `(job_name, period)` the primary key, and use `INSERT ... ON CONFLICT DO NOTHING RETURNING id`. No row means another instance has the period.',
      },
      {
        lines: [14, 32],
        title: 'Session-level advisory lock through a pool',
        why: 'Each `pool.query` can use a different connection. The release runs on another connection and returns `false`, so the lock stays with an idle pool connection for days. The key 42 is also the same for every job name, so unrelated jobs block each other. If the pool closes that connection after its idle timeout, the lock drops during the work, and a second run can start.',
        fix: 'Remove the session lock and rely on the run record. If a lock is needed, use `pg_try_advisory_xact_lock` inside one transaction on one client.',
      },
    ],
    decoys: [
      {
        lines: [42, 43],
        why: 'The claim query with `ORDER BY run_at LIMIT 10 FOR UPDATE SKIP LOCKED` is correct. Each worker gets different rows with no waits.',
      },
      {
        lines: [47, 48],
        why: 'The claim sets a 5-minute lease and commits at once. The work runs outside the transaction, so no transaction stays open during the work.',
      },
    ],
    explanation:
      'Version A has two guards, and both fail. The count is a race, and the session lock leaks through the pool. The item claim is correct. Ask for each guard: which connection holds it, and which constraint enforces it?',
  },
  retrieval: [
    {
      id: '13.4.r1',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c'],
      justify: true,
      prompt:
        'A monthly statement job must start exactly once per calendar month, across restarts, deploys, and 6 replicas. A second start later in the same month must also be stopped. Which mechanism do you select?',
      options: [
        {
          id: 'a',
          text: 'A unique run record on `(job_name, period)` with `ON CONFLICT DO NOTHING`, plus a lease for crash recovery.',
          correct: true,
          why: 'The row stays after the run, so a second start later in the month also gets 0 rows. The lease handles a run that crashed.',
        },
        {
          id: 'b',
          text: 'A transaction-level advisory lock around the job.',
          correct: false,
          why: 'It stops two runs at the same time only. After the first run commits, a later start in the same month gets the lock and runs again.',
        },
        {
          id: 'c',
          text: '`SELECT ... FOR UPDATE SKIP LOCKED` on a jobs table.',
          correct: false,
          why: 'SKIP LOCKED spreads items across workers. It does not remember that a period already ran.',
        },
        {
          id: 'd',
          text: 'A session-level advisory lock held for the whole job.',
          correct: false,
          why: 'It has the same gap as the transaction lock, and it leaks through a pool.',
        },
      ],
      explanation:
        'Match the mechanism to the promise. "Once per period" needs a record that outlives the run. A lock gives only "not at the same time".',
    },
    {
      id: '13.4.r2',
      type: 'defect',
      exercise: 'review',
      proofs: ['b'],
      prompt:
        'The agent sent version B of the run-once guard. The work inside it uses item ids as idempotency keys. Review it. Mark the lines with a defect, or approve it.',
      artifact: {
        title: 'migrations/0043_job_runs.sql and jobs/run-once.ts, version B (agent output)',
        language: 'ts',
        lines: [
          '-- migrations/0043_job_runs.sql',
          'CREATE TABLE job_runs (',
          '  job_name     text        NOT NULL,',
          '  period       date        NOT NULL,',
          "  status       text        NOT NULL DEFAULT 'running' CHECK (status IN ('running', 'done', 'failed')),",
          '  attempt      int         NOT NULL DEFAULT 1,',
          '  locked_until timestamptz NOT NULL,',
          '  started_at   timestamptz NOT NULL DEFAULT now(),',
          '  finished_at  timestamptz,',
          '  PRIMARY KEY (job_name, period)',
          ');',
          '',
          '// jobs/run-once.ts',
          "const LEASE = '10 minutes';",
          '',
          'export async function runOncePerDay(job: string, period: string, work: () => Promise<void>) {',
          '  const { rows } = await pool.query(',
          '    `INSERT INTO job_runs (job_name, period, locked_until)',
          '     VALUES ($1, $2, now() + $3::interval)',
          '     ON CONFLICT (job_name, period) DO UPDATE',
          "       SET attempt = job_runs.attempt + 1, status = 'running', locked_until = EXCLUDED.locked_until",
          "       WHERE job_runs.status <> 'done' AND job_runs.locked_until < now()",
          '     RETURNING attempt`,',
          '    [job, period, LEASE],',
          '  );',
          '  if (rows.length === 0) {',
          "    logger.info({ job, period }, 'skip: period done or lease held');",
          '    return;',
          '  }',
          '  const renew = setInterval(() => {',
          '    pool',
          "      .query(\"UPDATE job_runs SET locked_until = now() + $3::interval WHERE job_name = $1 AND period = $2 AND status = 'running'\", [job, period, LEASE])",
          "      .catch((err) => logger.warn({ err, job }, 'lease renew failed'));",
          '  }, 60_000);',
          '  try {',
          '    await work();',
          "    await pool.query(\"UPDATE job_runs SET status = 'done', finished_at = now() WHERE job_name = $1 AND period = $2\", [job, period]);",
          '  } catch (err) {',
          "    await pool.query(\"UPDATE job_runs SET status = 'failed', locked_until = now() WHERE job_name = $1 AND period = $2\", [job, period]);",
          '    throw err;',
          '  } finally {',
          '    clearInterval(renew);',
          '  }',
          '}',
        ],
      },
      defects: [],
      explanation:
        'Approve. The primary key makes the insert the check, and `DO UPDATE ... WHERE` takes over only a run that is not done and whose lease expired. The lease is 10 minutes, and the job renews it every 60 s. A failed run frees its lease at once. The `pool.query` calls look suspicious, but each is one statement with no session state. The renewal has no fencing check, which is a Level 3 topic (18.6) and not a blocker here.',
    },
    {
      id: '13.4.r3',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'A worker claims 100 items with `status = \'running\'` and a 5-minute lease, and commits. Then its host loses power. A sweeper runs every minute. What happens to the 100 items?',
      options: [
        {
          id: 'a',
          text: 'They stay `running` until the lease expires after 5 minutes. Within 1 more minute, the sweeper sets them back to `queued`, and other workers run them again.',
          correct: true,
          why: 'The claim committed, so no lock or session holds the rows. Only the lease expiry and the sweeper bring them back.',
        },
        {
          id: 'b',
          text: 'PostgreSQL rolls back the claim, and the items are `queued` again at once.',
          correct: false,
          why: 'The claim transaction already committed. A host loss cannot roll back a committed transaction.',
        },
        {
          id: 'c',
          text: 'The items stay `running` until an operator fixes them.',
          correct: false,
          why: 'That is the result with no lease and no sweeper. This design has both.',
        },
        {
          id: 'd',
          text: 'The items stay locked for about 2 hours, until TCP keepalive ends the session.',
          correct: false,
          why: 'Keepalive matters for locks held by an open session. The claim committed, so the rows hold no lock.',
        },
      ],
      explanation:
        'Claim and commit trades the automatic rollback for a lease delay. Items that run again need an idempotent side effect.',
    },
    {
      id: '13.4.r4',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'A job holds a session-level advisory lock on a dedicated connection. The worker host suddenly loses its network and never comes back. The PostgreSQL server uses the Linux keepalive defaults. When can another instance take the lock?',
      options: [
        {
          id: 'a',
          text: 'After more than 2 hours, when TCP keepalive finds the dead peer and the server ends the session.',
          correct: true,
          why: 'No FIN or RST reaches the server. With Linux defaults, keepalive starts after 7,200 s idle and needs 9 failed probes 75 s apart.',
        },
        {
          id: 'b',
          text: 'At once, because the worker is gone.',
          correct: false,
          why: 'The server has no signal that the host is gone. The socket looks idle, not closed.',
        },
        {
          id: 'c',
          text: 'After `statement_timeout`.',
          correct: false,
          why: '`statement_timeout` stops a running statement. An idle session runs no statement.',
        },
        {
          id: 'd',
          text: 'Never, until an operator ends the backend.',
          correct: false,
          why: 'Keepalive ends it eventually. Set `tcp_keepalives_idle` lower on the server to make it faster.',
        },
      ],
      explanation:
        'Lower `tcp_keepalives_idle`, `tcp_keepalives_interval`, and `tcp_keepalives_count` when a job depends on session locks. Or prefer a lease, which expires on a known time.',
    },
    {
      id: '13.4.r5',
      type: 'order',
      exercise: 'order',
      proofs: ['c'],
      prompt: 'Put the steps of the nightly billing design in order.',
      items: [
        { id: 'a', text: 'Begin a transaction. Insert the run row with `ON CONFLICT DO NOTHING RETURNING`, and stop if no row returns.' },
        { id: 'b', text: 'In the same transaction, insert one item row per customer.' },
        { id: 'c', text: 'Commit the transaction, so the run row and all its items become visible together.' },
        { id: 'd', text: 'Each worker claims 100 items with `FOR UPDATE SKIP LOCKED` and commits a 5-minute lease.' },
        { id: 'e', text: 'Each worker charges its items with the item id as the idempotency key, then marks them done.' },
        { id: 'f', text: 'When no item is queued or running, mark the run row `done`.' },
      ],
      explanation:
        'The run row comes first and guards the period. Items commit with it, so a run never has half its items. Workers can claim items only after the commit. A sweeper runs beside the workers and requeues items with an expired lease.',
    },
  ],
  checklist: [
    'What does the design promise: once per period, or not at the same time? Does the mechanism give that promise?',
    'Does a unique constraint back every "has it run?" check?',
    'Is every advisory lock transaction-level, or on a dedicated connection that is not pooled?',
    'Does any job hold a transaction open for the full work?',
    'What happens to a claimed row or a run row after a crash? Who requeues it, and when?',
  ],
  glossary: [
    'unique-run-record',
    'skip-locked',
    'job-claim',
    'lease',
    'sweeper',
    'advisory-lock',
    'session-level-lock',
    'transaction-level-lock',
    'fencing-token',
  ],
};
