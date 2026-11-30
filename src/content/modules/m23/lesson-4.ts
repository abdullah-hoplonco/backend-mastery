import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'metadata-only-change',
    term: 'Metadata-only change',
    definition:
      'A schema change that updates only the system catalog and does not touch the rows. It finishes in milliseconds, but it still needs its table lock for that short time.',
  },
  {
    id: 'table-rewrite',
    term: 'Table rewrite',
    definition:
      'A schema change that writes a new copy of every row and rebuilds the indexes, under an ACCESS EXCLUSIVE lock. On a large table it blocks all reads and writes for minutes or hours.',
  },
  {
    id: 'not-valid-constraint',
    term: 'NOT VALID constraint',
    definition:
      'A CHECK or foreign key added with `NOT VALID`. PostgreSQL enforces it for new rows at once and skips the scan of old rows. `VALIDATE CONSTRAINT` checks the old rows later with a lock that allows reads and writes.',
  },
  {
    id: 'expand-and-contract',
    term: 'Expand and contract',
    definition:
      'A way to change a schema with no downtime. First add the new shape next to the old one (expand), then move the code and the data, and remove the old shape last (contract).',
  },
  {
    id: 'column-dual-write',
    term: 'Dual write (columns)',
    definition:
      'A migration phase in which the code writes the same value to the old and the new column. Old and new code versions then both see correct data.',
  },
  {
    id: 'rollback-window',
    term: 'Rollback window',
    definition:
      'The time after a release during which the team can still return to the previous version. A contract step, such as a column drop, must wait until the window ends.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd23-lock-queue',
    title: 'One fast ALTER blocks all traffic',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'an', kind: 'process', label: 'analytics query', sub: 'holds lock, 6 min', col: 0, row: 0 },
      { id: 'mig', kind: 'process', label: 'ALTER TABLE', sub: 'wants ACCESS EXCL', col: 0, row: 1 },
      { id: 'app', kind: 'service', label: 'API queries', sub: '2,000 QPS', col: 0, row: 2 },
      { id: 'tbl', kind: 'datastore', label: 'orders', sub: 'lock queue', col: 2, row: 1 },
      { id: 'pool', kind: 'note', label: 'pool: 600 conns', sub: 'full in 0.3 s', col: 1, row: 2 },
    ],
    edges: [
      { id: 'l1', from: 'an', to: 'tbl', kind: 'link', label: 'holds lock' },
      { id: 'l2', from: 'mig', to: 'tbl', kind: 'sync', label: 'waits' },
      { id: 'l3', from: 'app', to: 'tbl', kind: 'sync', label: 'wait behind', labelSide: 'b' },
    ],
    steps: [
      {
        caption: 'A long analytics query holds an ACCESS SHARE lock on `orders`. Normal reads and writes run next to it.',
        active: ['an', 'tbl', 'l1'],
      },
      {
        caption: 'The deploy runs `ALTER TABLE orders ADD COLUMN region text`. It is metadata-only, but it needs ACCESS EXCLUSIVE, so it waits.',
        active: ['mig', 'tbl', 'l2'],
        packet: 'l2',
      },
      {
        caption: 'Every new query on `orders` must wait behind the queued ALTER, even a plain `SELECT`. The lock queue is first in, first out.',
        active: ['app', 'tbl', 'l3'],
        packet: 'l3',
        failed: ['l3'],
      },
      {
        caption: 'At 2,000 QPS, all 600 pool connections wait after 0.3 s. The API returns 503 until the analytics query ends.',
        active: ['pool', 'app'],
        failed: ['pool'],
      },
      {
        caption: 'With `lock_timeout = 2s`, the ALTER gives up after 2 s and the queue drains. The runner retries later with backoff.',
        active: ['mig', 'tbl'],
      },
    ],
  },
  {
    id: 'd23-expand-contract',
    title: 'Rename a column in separate deploys',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'c1', kind: 'service', label: 'code v1', sub: 'old column only', col: 0, row: 0 },
      { id: 'c2', kind: 'service', label: 'code v2', sub: 'writes both', col: 1, row: 0 },
      { id: 'c3', kind: 'service', label: 'code v3', sub: 'reads new', col: 2, row: 0 },
      { id: 'c4', kind: 'service', label: 'code v4', sub: 'writes new only', col: 3, row: 0 },
      { id: 'db', kind: 'datastore', label: 'orders', sub: 'old + new column', col: 1, row: 1 },
      { id: 'bf', kind: 'process', label: 'backfill', sub: 'batches (23.5)', col: 2, row: 1 },
      { id: 'drop', kind: 'note', label: 'DROP old column', sub: 'after 7 days', col: 3, row: 1 },
    ],
    edges: [
      { id: 'x1', from: 'c1', to: 'db', kind: 'sync' },
      { id: 'x2', from: 'c2', to: 'db', kind: 'sync', label: 'both' },
      { id: 'x3', from: 'c3', to: 'db', kind: 'sync' },
      { id: 'x4', from: 'bf', to: 'db', kind: 'sync', label: 'copy' },
      { id: 'x5', from: 'c4', to: 'drop', kind: 'link' },
    ],
    steps: [
      {
        caption: 'Expand: add `buyer_name` as a nullable column. Code v1 ignores it. Rollback: nothing to undo.',
        active: ['db', 'c1', 'x1'],
      },
      {
        caption: 'Deploy v2: it writes both columns and reads the old one. Rollback to v1 is safe, because v1 still finds its column.',
        active: ['c2', 'db', 'x2'],
        packet: 'x2',
      },
      {
        caption: 'Backfill the old rows in batches. New rows already have both values from v2.',
        active: ['bf', 'db', 'x4'],
        packet: 'x4',
      },
      {
        caption: 'Deploy v3: it reads `buyer_name` and still writes both. Verify that no row differs. Rollback to v2 is safe.',
        active: ['c3', 'db', 'x3'],
        packet: 'x3',
      },
      {
        caption: 'Deploy v4: it writes only `buyer_name`. Contract: drop the old column after the rollback window.',
        active: ['c4', 'drop', 'x5'],
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '23.4',
  title: 'Zero-downtime schema migrations: expand and contract',
  minutes: 25,
  objectives: [
    'Order a column rename as expand, migrate, and contract steps. Find a migration that locks a table.',
    'Predict the lock-queue effect of one ACCESS EXCLUSIVE statement that waits behind a long query.',
    'Select the safe PostgreSQL form for an index, a NOT NULL rule, a foreign key, a type change, and a column default.',
  ],
  pretest: [
    {
      id: '23.4.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A migration runs `ALTER TABLE orders ADD COLUMN region text`. The change is metadata-only. A report query has read `orders` for 6 minutes and is still running. What happens to the API queries on `orders`?',
      options: [
        {
          id: 'a',
          text: 'They wait behind the ALTER until the report ends, so the API stalls.',
          correct: true,
          why: 'The ALTER needs ACCESS EXCLUSIVE and queues behind the report. New queries conflict with the queued request, so they queue behind it.',
        },
        {
          id: 'b',
          text: 'Nothing, because the change is metadata-only and takes milliseconds.',
          correct: false,
          why: 'The change is fast after it gets the lock. The time in the lock queue is the problem, and other queries wait during it.',
        },
        {
          id: 'c',
          text: 'The report fails, because the ALTER cancels it.',
          correct: false,
          why: 'PostgreSQL does not cancel lock holders for DDL. The ALTER waits, unless `lock_timeout` or `statement_timeout` stops it.',
        },
      ],
      explanation:
        'Fast DDL is not safe DDL. Any statement that needs ACCESS EXCLUSIVE can block all traffic while it waits in the lock queue.',
    },
    {
      id: '23.4.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A release renames `customer_name` to `buyer_name` and deploys code that uses `buyer_name`. The deploy is rolling, so old and new tasks run for 4 minutes. What do the old tasks log?',
      options: [
        {
          id: 'a',
          text: '`column "customer_name" does not exist` on every query that names the old column.',
          correct: true,
          why: 'The rename runs before or during the rollout. Old tasks still send SQL with the old name, which no longer exists.',
        },
        {
          id: 'b',
          text: 'Nothing, because PostgreSQL keeps an alias for the old name.',
          correct: false,
          why: 'PostgreSQL has no column alias after a rename. Only a view can give the old name.',
        },
        {
          id: 'c',
          text: 'Nothing, because the old tasks stop before the migration runs.',
          correct: false,
          why: 'In a rolling deploy, old tasks serve traffic until the new tasks are healthy. Both versions run at the same time.',
        },
      ],
      explanation:
        'Each schema step must work with the old and the new code at the same time. A rename breaks that rule, so it needs expand and contract.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'At 11:02 a deploy runs `ALTER TABLE orders ADD COLUMN region text`. The statement is metadata-only, but an analytics query has held a lock on `orders` for 6 minutes. The API sends 2,000 queries per second to `orders`. In less than one second, all 600 pool connections wait in the lock queue. The API returns 503 for 7 minutes.',
    },
    {
      kind: 'p',
      text: 'The same release renames `customer_name` to `buyer_name`. During the rolling deploy, old tasks log `column "customer_name" does not exist`. The rollback fails too, because the old code cannot find its column.',
    },
  ],
  segments: [
    {
      id: '23.4.s1',
      heading: 'The lock queue',
      blocks: [
        {
          kind: 'p',
          text: 'Most `ALTER TABLE` forms take an {{term:access-exclusive-lock|ACCESS EXCLUSIVE lock}}, even when they are fast. If the lock waits behind a running query, every new query on the table waits behind the lock. This is the {{term:lock-queue|lock queue}}. One fast statement becomes an outage.',
        },
        { kind: 'diagram', diagramId: 'd23-lock-queue', caption: 'The queued ALTER blocks all later queries. A short lock timeout limits the damage.' },
        {
          kind: 'p',
          text: 'Set {{term:lock-timeout|lock_timeout}} in each migration session, for example `SET lock_timeout = \'2s\'`. When it expires, the runner retries with backoff and jitter (lesson 05.7). A `statement_timeout` does not replace it, because a long statement timeout lets the ALTER wait for minutes.',
        },
      ],
    },
    {
      id: '23.4.s2',
      heading: 'Which changes lock, scan, or rewrite',
      blocks: [
        {
          kind: 'p',
          text: 'Some changes are a {{term:metadata-only-change|metadata-only change}}. Others scan every row, or cause a {{term:table-rewrite|table rewrite}}. The table shows the common changes in PostgreSQL 16 and later.',
        },
        {
          kind: 'table',
          head: ['Change', 'Lock', 'Rows touched', 'Safe form'],
          rows: [
            ['`ADD COLUMN` with no default or a constant default', 'ACCESS EXCLUSIVE, short', 'None (metadata, PG11+)', 'Use as is, with `lock_timeout`'],
            ['`ADD COLUMN ... DEFAULT gen_random_uuid()`', 'ACCESS EXCLUSIVE', 'Rewrite', 'Add with no default, then backfill in batches'],
            ['`ALTER COLUMN TYPE` int → bigint', 'ACCESS EXCLUSIVE', 'Rewrite', 'New column, dual write, backfill, swap'],
            ['`CREATE INDEX`', 'SHARE: blocks writes', 'Full build', '{{term:create-index-concurrently|CREATE INDEX CONCURRENTLY}}, outside a transaction'],
            ['`SET NOT NULL`', 'ACCESS EXCLUSIVE', 'Full scan', '`CHECK (col IS NOT NULL) NOT VALID`, validate, then `SET NOT NULL` (PG12+ skips the scan)'],
            ['`ADD FOREIGN KEY`', 'SHARE ROW EXCLUSIVE: blocks writes', 'Full scan', '`NOT VALID`, then `VALIDATE CONSTRAINT`'],
            ['`ADD CHECK`', 'ACCESS EXCLUSIVE', 'Full scan', '`NOT VALID`, then `VALIDATE CONSTRAINT`'],
            ['`RENAME COLUMN`, `DROP COLUMN`', 'ACCESS EXCLUSIVE, short', 'None', 'Only as the contract step, after no code uses the column'],
          ],
        },
        {
          kind: 'p',
          text: 'A {{term:not-valid-constraint|NOT VALID constraint}} applies to new rows at once. `VALIDATE CONSTRAINT` then checks the old rows with SHARE UPDATE EXCLUSIVE, which allows reads and writes. A failed concurrent index build leaves an {{term:invalid-index|invalid index}} that writes still update.',
        },
      ],
    },
    {
      id: '23.4.s3',
      heading: 'Old and new code run together',
      blocks: [
        {
          kind: 'p',
          text: 'During a rolling deploy, old and new tasks run at the same time. This is the {{term:deploy-surge|deploy surge}} from lesson 17.1. Each schema step must work with both versions. A rollback also runs the old code against the new schema.',
        },
        {
          kind: 'table',
          head: ['Schema step', 'Code N-1', 'Code N', 'Safe?'],
          rows: [
            ['Add a nullable column', 'Ignores it', 'Uses it', 'Yes'],
            ['Rename a column', 'Fails: column missing', 'Works', 'No'],
            ['Add a NOT NULL column with no default', 'Inserts fail: null value', 'Works', 'No'],
            ['Drop a column that N-1 reads', 'Fails', 'Works', 'No'],
            ['Change a column type used by prepared statements', '`cached plan must not change result type`', 'Works after reconnect', 'No'],
          ],
        },
        {
          kind: 'ask',
          question: 'Why must the contract step wait for the rollback window, and not only for the end of the rollout?',
          answer:
            'A rollback brings back the old code. If the old column is already gone, the rollback fails too, and the team has no safe version. The drop must wait until nobody would roll back.',
        },
      ],
    },
    {
      id: '23.4.s4',
      heading: 'Expand, migrate, contract',
      blocks: [
        {
          kind: 'p',
          text: '{{term:expand-and-contract|Expand and contract}} renames a column in seven steps. Each step is a separate deploy, so each one can roll back. Tools such as pgroll run these steps with versioned views.',
        },
        {
          kind: 'list',
          ordered: true,
          items: [
            'Add the new column (expand).',
            'Deploy code that writes both columns. This is a {{term:column-dual-write|dual write}}.',
            'Backfill the old rows in batches (lesson 23.5).',
            'Deploy code that reads the new column and still writes both.',
            'Verify that no row differs.',
            'Deploy code that stops writing the old column.',
            'Drop the old column after the {{term:rollback-window|rollback window}} (contract).',
          ],
        },
        { kind: 'diagram', diagramId: 'd23-expand-contract', caption: 'Each step is a deploy with a safe rollback to the previous step.' },
      ],
    },
    {
      id: '23.4.s5',
      heading: 'Mitigation when a migration blocks traffic',
      blocks: [
        {
          kind: 'p',
          text: 'First, stop the head of the queue. Find the sessions that wait for a lock and the session that blocks them. Then cancel the migration with `pg_cancel_backend(pid)`. The queue drains at once, and the API recovers.',
        },
        {
          kind: 'artifact',
          artifact: {
            title: 'psql: sessions on orders, 11:03',
            language: 'sql',
            lines: [
              "SELECT a.pid, a.state, a.wait_event_type, l.mode, l.granted, now() - a.query_start AS age,",
              "       pg_blocking_pids(a.pid) AS blocked_by, left(a.query, 45) AS query",
              "FROM pg_stat_activity a JOIN pg_locks l ON l.pid = a.pid",
              "WHERE l.relation = 'orders'::regclass ORDER BY a.query_start;",
              '',
              '  pid  | state  | wait_event_type |        mode         | granted |   age    | blocked_by |                    query',
              '-------+--------+-----------------+---------------------+---------+----------+------------+---------------------------------------------',
              ' 41822 | active |                 | AccessShareLock     | t       | 00:06:12 | {}         | SELECT region_code, sum(total) FROM orders o',
              ' 51907 | active | Lock            | AccessExclusiveLock | f       | 00:00:41 | {41822}    | ALTER TABLE orders ADD COLUMN region text',
              ' 51911 | active | Lock            | RowExclusiveLock    | f       | 00:00:40 | {51907}    | UPDATE orders SET status = $1 WHERE id = $2',
              ' 51912 | active | Lock            | AccessShareLock     | f       | 00:00:40 | {51907}    | SELECT id, status, total FROM orders WHERE i',
              '(600 rows)',
            ],
          },
        },
        {
          kind: 'ask',
          question: 'Should you cancel pid 41822 (the report) or pid 51907 (the ALTER) first?',
          answer:
            'Cancel 51907 first. It is the head of the queue, and the API queries wait for it, not for the report. Canceling it loses nothing, because the runner can retry. Then rerun the migration with `lock_timeout`. Do not restart the database, which drops all connections and adds recovery time.',
        },
      ],
    },
  ],
  worked: {
    title: 'Rename a column on a busy table',
    problem: [
      {
        kind: 'p',
        text: 'Plan the rename of `customer_name` to `buyer_name` on a 400M-row `orders` table with 2,000 writes per second. Deploys are rolling, and the rollback window is 7 days.',
      },
    ],
    steps: [
      {
        text: 'Migration 1: `SET lock_timeout = \'2s\'; ALTER TABLE orders ADD COLUMN buyer_name text;`. It is metadata-only, and the runner retries on a lock timeout.',
        fade: 0,
      },
      {
        text: 'Deploy N: write both `customer_name` and `buyer_name` on every insert and update. Read `customer_name`.',
        fade: 1,
      },
      {
        text: 'Backfill old rows in batches of a few thousand, with a replica-lag throttle (lesson 23.5).',
        fade: 0,
      },
      {
        text: 'Deploy N+1: read `buyer_name`, still write both. A rollback to N stays safe.',
        fade: 0,
      },
      {
        text: 'Verify: `SELECT count(*) FROM orders WHERE buyer_name IS DISTINCT FROM customer_name` returns 0. Run it on a replica.',
        fade: 1,
      },
      {
        text: 'Deploy N+2: write only `buyer_name`. After 7 days, migration 2: `SET lock_timeout = \'2s\'; ALTER TABLE orders DROP COLUMN customer_name;`.',
        fade: 2,
      },
    ],
    result:
      'Two short migrations, three code deploys, and one throttled backfill. No step locks the table for longer than the lock timeout, and every step has a safe rollback.',
  },
  failureModes: [
    {
      title: 'Lock-queue outage',
      symptom: 'The API returns 503 for all routes that touch one table, right after a migration starts.',
      signals:
        'Many sessions show `wait_event_type = Lock` on the same table. One `ALTER TABLE` session is `active` and not granted. The app logs `timeout exceeded when trying to connect` from the pool.',
      fix: 'Mitigate: cancel the migration session with `pg_cancel_backend`. Then rerun it with `lock_timeout` and retries, at a time with no long queries.',
    },
    {
      title: 'Old code breaks during the deploy',
      symptom: 'Errors appear only on old task versions during a rollout, and a rollback makes them worse.',
      signals:
        'Logs show `column "customer_name" does not exist` or `null value in column "region" of relation "orders" violates not-null constraint` from the old version only.',
      fix: 'Expand first, and contract only after all old tasks stop and the rollback window ends.',
    },
    {
      title: 'Invalid index after a failed concurrent build',
      symptom: 'A new index exists, but the slow query is still slow, and writes got slower.',
      signals:
        '`\\d orders` shows `"idx_orders_buyer" btree (buyer_id) INVALID`. The plan does not use the index, but every write still updates it.',
      fix: 'Run `DROP INDEX CONCURRENTLY idx_orders_buyer`, then build it again with `CREATE INDEX CONCURRENTLY`.',
    },
  ],
  drill: {
    id: '23.4.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt:
      'An agent prepared the migrations for one release on the 400M-row `orders` table. Deploys are rolling. Mark every line that can block traffic or break running code. Some lines look risky but are correct.',
    artifact: {
      title: 'migrations/ and migrate.config.ts (agent output)',
      language: 'text',
      lines: [
        '-- migrations/20261130_01_add_columns.sql',
        "SET statement_timeout = '15min';",
        "ALTER TABLE orders ADD COLUMN status text DEFAULT 'new';",
        'ALTER TABLE orders ADD COLUMN buyer_id bigint;',
        '',
        '-- migrations/20261130_02_buyer_index.sql',
        "SET statement_timeout = '15min';",
        'CREATE INDEX idx_orders_buyer ON orders (buyer_id);',
        '',
        '-- migrations/20261130_03_rename_and_fk.sql',
        "SET statement_timeout = '15min';",
        'ALTER TABLE orders RENAME COLUMN customer_name TO buyer_name;',
        'ALTER TABLE orders ADD CONSTRAINT orders_buyer_fk',
        '  FOREIGN KEY (buyer_id) REFERENCES buyers (id) NOT VALID;',
        '',
        '// migrate.config.ts',
        'export default {',
        "  dir: 'migrations',",
        "  table: 'schema_migrations',",
        "  transaction: 'each', // wrap each file in BEGIN/COMMIT",
        "  runOn: 'deploy',     // runs before the new tasks start",
        '};',
        '',
        '// Release notes (agent): the code in this release reads and writes buyer_name.',
      ],
    },
    defects: [
      {
        lines: [8, 20],
        title: 'The index build blocks writes, and the runner cannot build it concurrently',
        why: 'A plain `CREATE INDEX` holds a SHARE lock for the full build, so all writes to 400M rows wait for many minutes. Adding `CONCURRENTLY` alone fails, because the runner wraps the file in a transaction.',
        fix: 'Use `CREATE INDEX CONCURRENTLY` in its own file, and mark that file to run with no transaction. Check for an `INVALID` index after a failure.',
      },
      {
        lines: [12, 24],
        title: 'The rename ships in the same release as the code that uses the new name',
        why: 'Old tasks run during the rolling deploy and after a rollback. They query `customer_name`, which no longer exists, so they fail. The rollback fails for the same reason.',
        fix: 'Use expand and contract: add `buyer_name`, dual write, backfill, switch reads, and drop the old column in a later release.',
      },
      {
        lines: [2, 7, 11],
        title: 'No lock_timeout: each ALTER can wait 15 minutes in the lock queue',
        why: 'A statement timeout of 15 minutes includes the lock wait. If a long query holds a lock, the ALTER waits up to 15 minutes, and every query on `orders` waits behind it.',
        fix: "Add `SET lock_timeout = '2s'` to each file, and retry with backoff in the runner. Keep the statement timeout only for statements that scan.",
      },
    ],
    decoys: [
      {
        lines: [3],
        why: 'A constant default is metadata-only since PostgreSQL 11. The table is not rewritten. With a lock timeout, this line is safe.',
      },
      {
        lines: [13, 14],
        why: '`NOT VALID` skips the scan of the old rows, so the lock is short. A later `VALIDATE CONSTRAINT` checks old rows and allows reads and writes.',
      },
    ],
    explanation:
      'The defects interact. With no lock timeout, every ALTER can block traffic for 15 minutes. The plain index build blocks writes even without a queue. The rename then breaks the old tasks that are still running. The constant default and the NOT VALID foreign key are correct.',
  },
  retrieval: [
    {
      id: '23.4.r1',
      type: 'order',
      exercise: 'order',
      proofs: ['c'],
      prompt: 'Put the steps of a zero-downtime column rename in order.',
      items: [
        { id: 'a', text: 'Add the new column as nullable, with `lock_timeout`.' },
        { id: 'b', text: 'Deploy code that writes both columns and reads the old one.' },
        { id: 'c', text: 'Backfill the old rows in batches.' },
        { id: 'd', text: 'Deploy code that reads the new column and still writes both.' },
        { id: 'e', text: 'Verify that no row differs between the two columns.' },
        { id: 'f', text: 'Deploy code that writes only the new column.' },
        { id: 'g', text: 'Drop the old column after the rollback window.' },
      ],
      explanation:
        'Dual writes start before the backfill, so no new row misses the new column. The drop comes last, after nobody would roll back.',
    },
    {
      id: '23.4.r2',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d', 'a'],
      prompt:
        'An ALTER on `orders` waits in the lock queue behind a long query. The API sends 2,000 queries per second to `orders`, and each query holds a pool connection while it waits. The pools have 600 connections in total. After how many seconds are all connections waiting?',
      unit: 's',
      answer: 0.3,
      tolerance: { kind: 'ratio', factor: 2 },
      steps: [
        'Each new query on `orders` waits behind the ALTER and keeps its connection.',
        'Connections fill at the query rate: 2,000 per second.',
        'Time to fill 600: 600 ÷ 2,000 = 0.3 s. After that, every request waits for a free connection and then times out.',
      ],
      explanation:
        'A lock queue fills a pool in under a second at normal rates. A 2 s lock timeout is already long; a 15-minute statement timeout is an outage.',
    },
    {
      id: '23.4.r3',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c'],
      justify: true,
      prompt:
        'You must make `orders.buyer_name` NOT NULL on a 400M-row table with no downtime. The backfill is done, and all code writes the column. Which plan do you select?',
      options: [
        {
          id: 'a',
          text: 'Add `CHECK (buyer_name IS NOT NULL) NOT VALID`, then `VALIDATE CONSTRAINT`, then `SET NOT NULL`, then drop the CHECK.',
          correct: true,
          why: 'The validation scans with a lock that allows reads and writes. In PostgreSQL 12 and later, `SET NOT NULL` then uses the valid CHECK and skips its own scan.',
        },
        {
          id: 'b',
          text: 'Run `ALTER TABLE orders ALTER COLUMN buyer_name SET NOT NULL` at night.',
          correct: false,
          why: 'It scans 400M rows under ACCESS EXCLUSIVE, which blocks all reads and writes for minutes. Night traffic is lower, but it is not zero.',
        },
        {
          id: 'c',
          text: 'Enforce the rule in the application only.',
          correct: false,
          why: 'Any other writer, script, or old code version can still insert nulls. The database is the last place that can enforce the rule for every writer.',
        },
        {
          id: 'd',
          text: 'Create a new table with the constraint and copy the data.',
          correct: false,
          why: 'It works, but it needs a full copy, dual writes, and a cutover. The CHECK path gives the same result with two short locks.',
        },
      ],
      explanation:
        'For each constraint, look for the two-phase form: add as NOT VALID, then validate with a weaker lock.',
    },
    {
      id: '23.4.r4',
      type: 'defect',
      exercise: 'review',
      proofs: ['b'],
      prompt:
        'An agent wrote the migrations that make `buyer_name` NOT NULL. The backfill is complete, and code N+1 always writes `buyer_name`. The runner retries on lock timeouts and runs each file in its own transaction. Mark each line with a defect, or approve the change.',
      artifact: {
        title: 'migrations/20261201_*.sql (agent output)',
        language: 'sql',
        lines: [
          '-- 20261201_01_check.sql',
          "SET lock_timeout = '2s';",
          'ALTER TABLE orders ADD CONSTRAINT orders_buyer_name_nn',
          '  CHECK (buyer_name IS NOT NULL) NOT VALID;',
          '',
          '-- 20261201_02_validate.sql',
          "SET lock_timeout = '2s';",
          "SET statement_timeout = 0; -- the scan takes minutes; the lock allows reads and writes",
          'ALTER TABLE orders VALIDATE CONSTRAINT orders_buyer_name_nn;',
          '',
          '-- 20261201_03_not_null.sql',
          "SET lock_timeout = '2s';",
          'ALTER TABLE orders ALTER COLUMN buyer_name SET NOT NULL; -- PG12+: uses the valid CHECK',
          'ALTER TABLE orders DROP CONSTRAINT orders_buyer_name_nn;',
        ],
      },
      defects: [],
      decoys: [
        {
          lines: [8],
          why: 'No statement timeout is acceptable here. `VALIDATE CONSTRAINT` holds SHARE UPDATE EXCLUSIVE, which allows reads and writes, so a long scan does not block traffic.',
        },
        {
          lines: [13],
          why: '`SET NOT NULL` takes ACCESS EXCLUSIVE, but in PostgreSQL 12 and later it skips the scan when a valid CHECK proves the rule. The lock is short, and `lock_timeout` covers the wait.',
        },
      ],
      explanation:
        'Approve. Each ACCESS EXCLUSIVE step is short and has a lock timeout. The only full scan runs under a lock that allows reads and writes. The files run in separate transactions, so the validation does not hold the first lock.',
    },
    {
      id: '23.4.r5',
      type: 'choice',
      exercise: 'recall',
      proofs: ['e'],
      prompt:
        'A migration blocks traffic: 600 sessions wait behind an `ALTER TABLE` that waits behind a 6-minute report. What is the first action?',
      options: [
        {
          id: 'a',
          text: 'Cancel the ALTER session with `pg_cancel_backend(pid)`.',
          correct: true,
          why: 'The ALTER is the head of the queue. When it goes, the waiting queries get their locks at once. The migration can run again later with a lock timeout.',
        },
        {
          id: 'b',
          text: 'Restart the database.',
          correct: false,
          why: 'A restart drops every connection, rolls back all open work, and adds crash recovery time. The cancel of one session has the same effect on the queue in milliseconds.',
        },
        {
          id: 'c',
          text: 'Increase the pool size so more queries can wait.',
          correct: false,
          why: 'More connections only add more waiters to the same queue. Nothing moves until the ALTER leaves the queue.',
        },
        {
          id: 'd',
          text: 'Wait for the report to finish.',
          correct: false,
          why: 'The report can run for many more minutes. The API is down during the whole wait.',
        },
      ],
      explanation:
        'Find the head of the lock queue with `pg_blocking_pids`, and cancel the cheapest blocker to retry. Here that is the migration.',
    },
  ],
  checklist: [
    'Does each migration set `lock_timeout`, and does the runner retry with backoff?',
    'Does any statement rewrite or scan a large table under ACCESS EXCLUSIVE?',
    'Is each index built `CONCURRENTLY`, in a file that runs outside a transaction?',
    'Does each schema step work with both the old and the new code, including after a rollback?',
    'Is the contract step (rename or drop) in a later release, after the rollback window?',
  ],
  glossary: ['metadata-only-change', 'table-rewrite', 'not-valid-constraint', 'expand-and-contract', 'column-dual-write', 'rollback-window'],
};
