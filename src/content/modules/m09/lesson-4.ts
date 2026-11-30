import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'mvcc',
    term: 'MVCC (multi-version concurrency control)',
    definition:
      'The method by which PostgreSQL keeps several versions of a row at the same time. Each reader sees the version that its snapshot allows, so readers do not block writers and writers do not block readers.',
  },
  {
    id: 'row-version',
    term: 'Row version (tuple)',
    definition:
      'One physical copy of a row in the table file. It records the transaction that created it (`xmin`) and the transaction that deleted or replaced it (`xmax`).',
  },
  {
    id: 'dead-tuple',
    term: 'Dead tuple',
    definition:
      'A row version that an `UPDATE` or `DELETE` replaced, and that a committed transaction made obsolete. It uses space until VACUUM removes it. The column `n_dead_tup` in `pg_stat_user_tables` counts them.',
  },
  {
    id: 'vacuum',
    term: 'VACUUM',
    definition:
      'The PostgreSQL operation that removes dead tuples that no snapshot can see, and marks their space as free for reuse. Plain VACUUM does not block reads or writes. It makes the file smaller only when whole pages at the end of the file are empty.',
  },
  {
    id: 'autovacuum',
    term: 'Autovacuum',
    definition:
      'The background workers that run VACUUM and ANALYZE on a table when its count of dead tuples or changes passes a threshold. By default, the threshold is 50 rows plus 20% of the table.',
    aws: 'Enabled by default on RDS and Aurora PostgreSQL; tuned in the DB parameter group',
  },
  {
    id: 'xmin-horizon',
    term: 'xmin horizon',
    definition:
      'The oldest transaction ID that any open snapshot in the database can still need. VACUUM cannot remove a dead tuple that became dead after this point. One old transaction holds the horizon back for the whole database.',
  },
  {
    id: 'table-bloat',
    term: 'Table bloat',
    definition:
      'Space in a table or index file that holds dead tuples or free space instead of live rows. It makes scans read more pages. Plain VACUUM makes the space reusable, but it returns almost none of it to the operating system.',
  },
  {
    id: 'transaction-id-wraparound',
    term: 'Transaction ID wraparound',
    definition:
      'The risk that comes from 32-bit transaction IDs. About 2 billion transactions after a row was written, its ID would look like the future. PostgreSQL stops assigning new transaction IDs before that point, so writes stop.',
    aws: 'CloudWatch metric `MaximumUsedTransactionIDs` (RDS for PostgreSQL)',
    gcp: 'Cloud Monitoring transaction ID utilization metric (Cloud SQL)',
    azure: 'Azure Monitor metrics and `age(datfrozenxid)` query',
  },
  {
    id: 'freeze',
    term: 'Freeze',
    definition:
      'The VACUUM step that marks old row versions as visible to all transactions, so that their transaction IDs no longer count toward wraparound.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd09-row-versions',
    title: 'Three versions of one row, two snapshots',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'v1', kind: 'datastore', label: 'orders 42 v1', sub: 'xmin 100 xmax 205', col: 0, row: 0 },
      { id: 'v2', kind: 'datastore', label: 'orders 42 v2', sub: 'xmin 205 xmax 310', col: 1, row: 0 },
      { id: 'v3', kind: 'datastore', label: 'orders 42 v3', sub: 'xmin 310, live', col: 2, row: 0 },
      { id: 'old', kind: 'process', label: 'export tx', sub: 'snapshot at 150', col: 0, row: 1 },
      { id: 'new', kind: 'process', label: 'API request', sub: 'snapshot at 400', col: 2, row: 1 },
    ],
    edges: [
      { id: 'l1', from: 'v1', to: 'v2', kind: 'link', label: 'UPDATE 205' },
      { id: 'l2', from: 'v2', to: 'v3', kind: 'link', label: 'UPDATE 310' },
      { id: 's1', from: 'old', to: 'v1', kind: 'sync', label: 'sees' },
      { id: 's2', from: 'new', to: 'v3', kind: 'sync', label: 'sees' },
    ],
    steps: [
      {
        caption: 'Transaction 100 inserts order 42. Version v1 records `xmin = 100`.',
        active: ['v1'],
      },
      {
        caption: 'Transaction 205 updates the row. PostgreSQL writes a new version v2 and sets `xmax = 205` on v1. It does not overwrite v1.',
        active: ['v1', 'v2', 'l1'],
      },
      {
        caption: 'Transaction 310 updates the row again and writes v3. Now one row has three physical versions in the table.',
        active: ['v2', 'v3', 'l2'],
      },
      {
        caption: 'The export took its snapshot before transaction 205 committed. It still reads v1, and nothing blocks it.',
        active: ['old', 'v1', 's1'],
        packet: 's1',
      },
      {
        caption: 'A new request reads v3. VACUUM cannot remove v1 or v2 while the export is open, because cleanup follows the oldest snapshot.',
        active: ['new', 'v3', 's2', 'v1', 'v2'],
        packet: 's2',
      },
    ],
  },
  {
    id: 'd09-xmin-horizon',
    title: 'The oldest snapshot decides what VACUUM can remove',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'exp', kind: 'process', label: 'export tx', sub: 'open since 01:00', col: 0, row: 0 },
      { id: 'hz', kind: 'note', label: 'oldest xmin', sub: 'horizon = 7104562', col: 1, row: 0 },
      { id: 'vac', kind: 'process', label: 'autovacuum', sub: 'runs every minute', col: 2, row: 0 },
      { id: 'dl', kind: 'datastore', label: 'dead before', sub: 'removable', col: 1, row: 1 },
      { id: 'dr', kind: 'datastore', label: 'dead after', sub: 'kept: 16M rows', col: 2, row: 1 },
    ],
    edges: [
      { id: 'e1', from: 'exp', to: 'hz', kind: 'link', label: 'sets' },
      { id: 'e2', from: 'vac', to: 'dl', kind: 'sync', label: 'removes' },
      { id: 'e3', from: 'vac', to: 'dr', kind: 'sync', label: 'skips' },
    ],
    steps: [
      {
        caption: 'At 01:00 the export opens a transaction. Its snapshot fixes the horizon of the database at its `backend_xmin`.',
        active: ['exp', 'hz', 'e1'],
      },
      {
        caption: 'Updates continue at 1,500 per second. Each one leaves a dead version that became dead after the horizon.',
        active: ['dr'],
      },
      {
        caption: 'Autovacuum runs. It removes versions that died before the horizon. There are almost none.',
        active: ['vac', 'dl', 'e2'],
        packet: 'e2',
      },
      {
        caption: 'It must keep every version that died after the horizon, because the export may still need it. The dead count grows in a straight line.',
        active: ['vac', 'dr', 'e3'],
        failed: ['e3'],
      },
      {
        caption: 'When the export transaction ends, the horizon jumps forward. The next vacuum can remove the 16 million versions.',
        active: ['hz', 'vac', 'dr', 'e3'],
        packet: 'e3',
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '09.4',
  title: 'MVCC: row versions, snapshots, and bloat',
  minutes: 24,
  objectives: [
    'Predict table bloat and vacuum delay from a long-running transaction.',
    'Estimate the dead row versions that a long transaction keeps, from the update rate and its duration.',
    'Diagnose a held-back vacuum from metrics and select the first mitigation.',
  ],
  pretest: [
    {
      id: '09.4.p1',
      type: 'choice',
      exercise: 'predict',
      prompt: 'A PostgreSQL `UPDATE` changes the status column of one order row. What happens in the table file?',
      options: [
        {
          id: 'a',
          text: 'PostgreSQL writes a new version of the row and marks the old version as replaced.',
          correct: true,
          why: 'This is MVCC. Old snapshots can still read the old version, so it stays in the file until VACUUM removes it.',
        },
        {
          id: 'b',
          text: 'PostgreSQL overwrites the row in place and writes the old value to an undo log.',
          correct: false,
          why: 'That is the design of MySQL InnoDB and Oracle. PostgreSQL keeps old versions in the table itself.',
        },
        {
          id: 'c',
          text: 'PostgreSQL overwrites the status field only, with no copy.',
          correct: false,
          why: 'An in-place change would break readers whose snapshot needs the old value.',
        },
      ],
      explanation:
        'Every update creates a new row version. A table with many updates makes many dead versions, and VACUUM must clean them.',
    },
    {
      id: '09.4.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'One session in the `shop` database ran `BEGIN ISOLATION LEVEL REPEATABLE READ; SELECT 1;` three hours ago and then went idle. Other services update the `orders` table all the time. What does this session do to `orders`?',
      options: [
        {
          id: 'a',
          text: 'VACUUM cannot remove the dead versions made in the last three hours, so the table grows.',
          correct: true,
          why: 'At REPEATABLE READ, the snapshot from the first statement stays until the transaction ends. It holds the cleanup horizon of the whole database, even though the session never touched `orders`.',
        },
        {
          id: 'b',
          text: 'Nothing. The session never read `orders`, so it holds no lock and no snapshot on it.',
          correct: false,
          why: 'The horizon is per database, not per table. VACUUM does not know which tables a future statement in that session will read.',
        },
        {
          id: 'c',
          text: 'It blocks all writes to `orders`.',
          correct: false,
          why: 'An idle session with `SELECT 1` holds no lock on `orders`. Writes continue, and only cleanup stops.',
        },
      ],
      explanation:
        'A forgotten open transaction is a cleanup stop for the whole database. It costs nothing at first and grows every minute.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'The `orders` table takes 1,500 updates per second. A data export opens one transaction at 01:00 and streams rows for 3 hours.',
    },
    {
      kind: 'p',
      text: 'At 04:00 the table is 4 GB larger than at midnight. The p99 of order lookups goes from 8 ms to 60 ms. Autovacuum runs all the time, but it removes almost nothing.',
    },
  ],
  segments: [
    {
      id: '09.4.s1',
      heading: 'An update writes a new row version',
      blocks: [
        {
          kind: 'p',
          text: 'PostgreSQL uses {{term:mvcc|MVCC}}. It never overwrites a row. An `UPDATE` writes a new {{term:row-version|row version}} and marks the old one with the ID of the updating transaction. A `DELETE` only marks the version.',
        },
        { kind: 'diagram', diagramId: 'd09-row-versions', caption: 'Step through two updates of one row and two readers.' },
        {
          kind: 'p',
          text: 'Each reader sees the versions that its snapshot allows, so readers never wait for writers. The price is the old versions. After the writing transaction commits, each replaced version becomes a {{term:dead-tuple|dead tuple}} that uses space until cleanup.',
        },
      ],
    },
    {
      id: '09.4.s2',
      heading: 'The oldest snapshot sets the cleanup horizon',
      blocks: [
        {
          kind: 'p',
          text: '{{term:vacuum|VACUUM}} can remove a dead version only when no open snapshot can still see it. It uses one simple limit, the {{term:xmin-horizon|xmin horizon}}: the oldest snapshot in the database. One old transaction holds the horizon back for every table in the database.',
        },
        { kind: 'diagram', diagramId: 'd09-xmin-horizon', caption: 'Step through a three-hour export and the vacuum runs during it.' },
        {
          kind: 'p',
          text: 'The usual holders are a long query, a long transaction, and a session `idle in transaction`. An idle transaction holds the horizon when it uses REPEATABLE READ or SERIALIZABLE, keeps a cursor open, or has already written a row. Replication slots, prepared transactions, and replicas with `hot_standby_feedback` can also hold the horizon. Lesson 19.2 teaches the replica case.',
        },
        {
          kind: 'artifact',
          artifact: {
            title: 'Find the oldest snapshots',
            language: 'sql',
            lines: [
              'SELECT pid, usename, application_name, state,',
              '       now() - xact_start AS xact_age, backend_xmin',
              'FROM pg_stat_activity',
              'WHERE backend_xmin IS NOT NULL',
              'ORDER BY age(backend_xmin) DESC',
              'LIMIT 5;',
            ],
          },
        },
      ],
    },
    {
      id: '09.4.s3',
      heading: 'Vacuum reclaims space; it does not shrink the file',
      blocks: [
        {
          kind: 'p',
          text: '{{term:autovacuum|Autovacuum}} starts on a table after about 50 rows plus 20% of the table are dead (defaults). For a table of 24 million rows, that is about 4.8 million dead rows. Hot tables often get a lower per-table scale factor, such as 0.05.',
        },
        {
          kind: 'table',
          head: ['Tool', 'Lock', 'Effect'],
          rows: [
            ['Plain VACUUM', 'Weak; reads and writes continue', 'Removes dead tuples; space is reused inside the file'],
            ['Autovacuum', 'Same as plain VACUUM; it yields to conflicting locks, except in an anti-wraparound run','Runs on its own from thresholds; also freezes old rows'],
            ['`VACUUM FULL`', 'ACCESS EXCLUSIVE: blocks all reads and writes', 'Rewrites the table; the file gets smaller; needs space for a full copy'],
            ['`pg_repack` extension', 'Short exclusive lock at the start and the end', 'Rewrites the table online; needs space for a full copy'],
          ],
        },
        {
          kind: 'p',
          text: 'Plain VACUUM leaves {{term:table-bloat|table bloat}} as free space inside the file. New rows reuse it, so the file stops growing. It shrinks only when whole pages at the end of the file are empty. An update that changes no indexed column, on a page with free space, can be a {{term:hot-update|HOT update}} (07.5). It creates no new index entries.',
        },
      ],
    },
    {
      id: '09.4.s4',
      heading: 'Estimate the bloat',
      blocks: [
        {
          kind: 'p',
          text: 'The dead versions that one long transaction keeps grow with the update rate and with its age. Use one multiplication, then convert to bytes with the average row size.',
        },
        {
          kind: 'list',
          ordered: true,
          items: [
            'Dead versions kept = update rate × age of the oldest transaction.',
            'Scenario: 1,500 updates/s × 10,800 s = 16.2 million versions.',
            'At about 250 bytes per version, that is about 4 GB of heap. Index entries for non-HOT updates come on top.',
          ],
        },
        {
          kind: 'ask',
          question: 'Why does the p99 of a lookup by primary key rise, if each query still returns one row?',
          answer:
            'For updates that are not HOT, the index has entries for many dead versions of the same keys. The lookup must visit those heap pages to check visibility. Sequential scans read the extra pages too. Fewer rows fit in memory, so more reads go to storage.',
        },
      ],
    },
    {
      id: '09.4.s5',
      heading: 'Transaction ID wraparound',
      blocks: [
        {
          kind: 'p',
          text: 'Transaction IDs are 32-bit, and comparisons work in a window of about 2 billion. VACUUM must {{term:freeze}} old rows before that window passes them. A held-back horizon blocks freezing too, so a long transaction also brings {{term:transaction-id-wraparound|transaction ID wraparound}} closer.',
        },
        {
          kind: 'p',
          text: 'Autovacuum starts an aggressive vacuum when a table reaches `autovacuum_freeze_max_age` (default 200 million). Near the limit, PostgreSQL writes warnings. At the end, it stops assigning new transaction IDs, so all writes stop until a vacuum finishes.',
        },
        {
          kind: 'artifact',
          artifact: {
            title: 'PostgreSQL log near the wraparound limit',
            language: 'log',
            lines: [
              '2026-11-30 09:41:17.002 UTC [8812] WARNING:  database "shop" must be vacuumed within 39985967 transactions',
            ],
          },
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'A wraparound stop is an outage of all writes, and it can last hours on a large table. On RDS, alert on the CloudWatch metric `MaximumUsedTransactionIDs`, for example above 1 billion. That gives days of warning.',
        },
      ],
    },
  ],
  worked: {
    title: 'Find what holds back vacuum and estimate the dead versions',
    problem: [
      {
        kind: 'p',
        text: 'It is 04:00. The `orders` table grew 4 GB since midnight. You have two query results. Find the cause, estimate the dead versions, and select the first action.',
      },
      {
        kind: 'artifact',
        artifact: {
          title: 'pg_stat_user_tables and pg_stat_activity at 04:00',
          language: 'text',
          lines: [
            ' relname | n_live_tup | n_dead_tup |       last_autovacuum',
            '---------+------------+------------+------------------------------',
            ' orders  |   24108331 |   16190244 | 2026-11-30 03:58:12.408+00',
            '',
            '  pid  | usename  | application_name |        state        |   xact_age   | backend_xmin',
            '-------+----------+------------------+---------------------+--------------+--------------',
            ' 28811 | exporter | nightly-export   | idle in transaction | 02:59:56.112 |      7104562',
            ' 31207 | api      | orders-api       | active              | 00:00:00.041 |     23310877',
            ' 31244 | api      | orders-api       | active              | 00:00:00.003 |     23310881',
          ],
        },
      },
    ],
    steps: [
      {
        text: 'Read the table stats: 16.2 million dead tuples, and autovacuum ran 2 minutes ago. Vacuum runs, but it cannot remove the dead versions.',
        fade: 0,
      },
      {
        text: 'Find the oldest snapshot: pid 28811 has a transaction age of 3 hours and `backend_xmin` 7104562, far older than the others.',
        fade: 1,
      },
      {
        text: 'Identify the session: `nightly-export`, state `idle in transaction`. It waits between cursor reads, and its open cursor keeps the snapshot. The API sessions run for milliseconds, which is normal.',
        fade: 0,
      },
      {
        text: 'Estimate: 1,500 updates/s × 10,800 s = 16.2 million dead versions, which matches `n_dead_tup`. At about 250 bytes each, that is about 4 GB.',
        fade: 2,
      },
      {
        text: 'First mitigation: confirm the owner of the export, then run `SELECT pg_terminate_backend(28811)`. `pg_cancel_backend()` has no effect here, because no query is running.',
        fade: 1,
      },
      {
        text: 'Prevention: set `idle_in_transaction_session_timeout` for application roles, and change the export to short {{term:keyset-pagination|keyset batches}} (06.4), each in its own transaction.',
        fade: 0,
      },
    ],
    result:
      'One forgotten export transaction held the horizon for 3 hours. Ending it lets the next autovacuum remove the dead versions. The file stays larger, and the free space is reused.',
  },
  failureModes: [
    {
      title: 'A long transaction holds back vacuum',
      symptom: 'Table size grows, latency rises, and autovacuum runs often but frees almost nothing.',
      signals:
        '`VACUUM VERBOSE` (PostgreSQL 15+) shows "16190244 are dead but not yet removable" and "removable cutoff: 7104562, which was 16212044 XIDs old when operation ended". `n_dead_tup` grows in a straight line.',
      fix: 'Find and end the oldest transaction. Set `idle_in_transaction_session_timeout` (for example 60 s) and, on PostgreSQL 17+, `transaction_timeout` for batch roles.',
    },
    {
      title: 'Bloat stays after the horizon moves',
      symptom: 'Dead tuples drop after the vacuum, but the table size does not decrease, and scans stay slower.',
      signals:
        '`pg_total_relation_size(\'orders\')` is flat after vacuum. `n_dead_tup` is near zero. Free space inside the file is high.',
      fix: 'Plain VACUUM made the space reusable, and new rows fill it. If the size must decrease, plan `pg_repack`, or `VACUUM FULL` in a maintenance window, because it blocks the table.',
    },
    {
      title: 'Wraparound risk',
      symptom: 'Warnings appear in the log. Later, all writes fail.',
      signals:
        'Log: "WARNING: database "shop" must be vacuumed within N transactions". `MaximumUsedTransactionIDs` rises toward 2 billion. `age(datfrozenxid)` grows every day.',
      fix: 'End the old transactions, then let the aggressive vacuum finish. Do not restart the database: the vacuum work then starts again from the beginning.',
    },
  ],
  drill: {
    id: '09.4.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt:
      'An agent wrote a nightly export of the `orders` table (50 million rows, 1,500 updates per second) and the database config for it. Mark the defects.',
    artifact: {
      title: 'export/worker.ts, infra/rds.tf, migrations/0057.sql (agent output)',
      language: 'text',
      lines: [
        '// export/worker.ts',
        "import Cursor from 'pg-cursor';",
        "import { pool } from '../db';",
        "import { uploadPart } from './s3';",
        '',
        'export async function exportOrders(): Promise<void> {',
        '  const client = await pool.connect();',
        '  try {',
        '    // one consistent snapshot for the whole export',
        "    await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');",
        "    const cursor = client.query(new Cursor('SELECT * FROM orders ORDER BY id'));",
        '    let part = 0;',
        '    for (;;) {',
        '      const rows = await cursor.read(10_000);',
        '      if (rows.length === 0) break;',
        '      await uploadPart(part++, rows); // about 1.5 s per part, 5,000 parts',
        '    }',
        "    await client.query('COMMIT');",
        '  } finally {',
        '    client.release();',
        '  }',
        '}',
        '',
        '# infra/rds.tf (excerpt)',
        'resource "aws_db_parameter_group" "shop" {',
        '  family = "postgres16"',
        '  parameter {',
        '    name  = "idle_in_transaction_session_timeout"',
        '    value = "0" # never end sessions; the export needs long transactions',
        '  }',
        '  parameter {',
        '    name  = "log_autovacuum_min_duration"',
        '    value = "10000"',
        '  }',
        '}',
        '',
        '-- migrations/0057_orders_autovacuum.sql',
        'ALTER TABLE orders SET (autovacuum_vacuum_scale_factor = 0.05);',
      ],
    },
    defects: [
      {
        lines: [9, 10, 16],
        title: 'One transaction stays open for the whole export, about 2 hours',
        why: '5,000 parts at about 1.5 s each keep one snapshot open for about 2 hours. At 1,500 updates per second, about 11 million dead versions pile up in `orders`. Every other updated table in the database keeps its dead versions too.',
        fix: 'Export in keyset batches (`WHERE id > $last ORDER BY id LIMIT 10000`), each in its own short transaction. If one snapshot is a hard requirement, export from a replica or a restored snapshot.',
      },
      {
        lines: [28, 29],
        title: '`idle_in_transaction_session_timeout = 0` for all roles',
        why: 'The value 0 turns off the guard. Any session that stays `idle in transaction`, from this export or from a code bug, holds the horizon with no limit.',
        fix: 'Set a value such as `60000` (60 s) in the parameter group. Give a batch role its own value with `ALTER ROLE`, and fix the export instead of removing the guard.',
      },
    ],
    decoys: [
      {
        lines: [38],
        why: 'A scale factor of 0.05 makes autovacuum start after 5% dead rows instead of 20%. That is a correct setting for a large, hot table.',
      },
      {
        lines: [32, 33],
        why: 'Logging autovacuum runs that take more than 10 s helps diagnosis. It has no effect on cleanup.',
      },
    ],
    explanation:
      'A consistent export sounds safe, but a snapshot held for hours is a cost for the whole database. The config then removed the guard that would limit the damage. Ask for the duration of every transaction in a batch design.',
  },
  retrieval: [
    {
      id: '09.4.r1',
      type: 'drill',
      exercise: 'drill',
      proofs: ['e', 'a'],
      prompt:
        'Failure drill. At 03:30, the p99 of `GET /orders/:id` is 55 ms (normal: 8 ms). No deploy ran tonight. Find the cause and select the first mitigation. Open a hint only if you need it.',
      steps: [
        {
          id: 's1',
          situation: [
            {
              kind: 'metric',
              chart: {
                title: 'orders table: dead tuples and p99 lookup latency',
                unit: 'millions / ms',
                x: ['00:00', '01:00', '02:00', '03:00', '03:30'],
                series: [
                  { label: 'n_dead_tup (millions)', points: [0.4, 0.5, 5.9, 11.3, 14.0] },
                  { label: 'p99 lookup (ms)', points: [8, 8, 21, 42, 55] },
                  { label: 'autovacuum runs per hour', points: [2, 2, 31, 30, 32] },
                ],
              },
            },
            {
              kind: 'ask',
              question: 'Hint',
              answer: 'Autovacuum runs much more often, but the dead count still grows in a straight line. What can stop a vacuum from removing rows?',
            },
          ],
          prompt: 'What is the most probable cause?',
          options: [
            {
              id: 'a',
              text: 'An old snapshot holds back the xmin horizon, so vacuum cannot remove the dead versions.',
              correct: true,
              why: 'Vacuum runs 30 times per hour, but the dead count grows at a constant rate. That is the shape of a held horizon.',
            },
            {
              id: 'b',
              text: 'Autovacuum is too slow. Increase `autovacuum_max_workers`.',
              correct: false,
              why: 'Vacuum already runs often. More workers cannot remove versions that an open snapshot may still need.',
            },
            {
              id: 'c',
              text: 'A plan change: the lookup stopped using the primary-key index.',
              correct: false,
              why: 'A plan change makes latency jump at one moment. Here latency rises step by step with the dead count, and a plan change does not create dead tuples.',
            },
            {
              id: 'd',
              text: 'The storage volume is slow.',
              correct: false,
              why: 'Slow storage does not make the dead count grow. The growth comes from updates that vacuum cannot clean.',
            },
          ],
        },
        {
          id: 's2',
          situation: [
            {
              kind: 'artifact',
              artifact: {
                title: 'pg_stat_activity, oldest backend_xmin first',
                language: 'text',
                lines: [
                  '  pid  | usename | application_name |        state        |   xact_age   | backend_xmin',
                  '-------+---------+------------------+---------------------+--------------+--------------',
                  ' 40117 | bi_ro   | bi-loader        | idle in transaction | 02:30:41.551 |      9918120',
                  ' 40552 | api     | orders-api       | active              | 00:00:00.022 |     21004417',
                  ' 40561 | api     | orders-api       | active              | 00:00:00.009 |     21004419',
                ],
              },
            },
            {
              kind: 'p',
              text: 'The `bi-loader` runs each load in one REPEATABLE READ transaction, so its snapshot stays open between queries.',
            },
            {
              kind: 'ask',
              question: 'Hint',
              answer: 'The session has no running query. Which function can end a session that is idle in a transaction?',
            },
          ],
          prompt: 'The `bi-loader` belongs to the analytics team, who confirm it is stuck. What do you do first?',
          options: [
            {
              id: 'a',
              text: 'Run `SELECT pg_terminate_backend(40117)`. Then watch `n_dead_tup` after the next autovacuum.',
              correct: true,
              why: 'Ending the session ends its transaction, and the horizon moves forward. The next vacuum can remove the dead versions.',
            },
            {
              id: 'b',
              text: 'Run `SELECT pg_cancel_backend(40117)`.',
              correct: false,
              why: 'Cancel stops a running query. This session is idle, so cancel does nothing, and the transaction stays open.',
            },
            {
              id: 'c',
              text: 'Restart all `orders-api` pods.',
              correct: false,
              why: 'The API sessions do not hold the horizon. A restart frees nothing, drops in-flight orders, and the new pods refill the pool at once.',
            },
            {
              id: 'd',
              text: 'Run `VACUUM FULL orders` now.',
              correct: false,
              why: 'It takes an ACCESS EXCLUSIVE lock and blocks all order traffic. It also cannot remove versions that the open snapshot still needs.',
            },
          ],
        },
        {
          id: 's3',
          situation: [
            {
              kind: 'metric',
              chart: {
                title: 'After the session ended at 03:35',
                unit: 'millions / GB',
                x: ['03:30', '03:40', '03:50', '04:00', '04:10'],
                series: [
                  { label: 'n_dead_tup (millions)', points: [14.0, 2.1, 0.5, 0.4, 0.4] },
                  { label: 'table size (GB)', points: [11.6, 11.6, 11.6, 11.6, 11.6] },
                ],
              },
            },
            {
              kind: 'ask',
              question: 'Hint',
              answer: 'What does plain VACUUM do with the space of the removed rows?',
            },
          ],
          prompt: 'The dead count fell, and p99 is back to 10 ms. The table stays 3.5 GB larger. What is the next action?',
          options: [
            {
              id: 'a',
              text: 'Accept the size for now, because new rows reuse the free space. Set the idle-in-transaction timeout for the BI role, and plan `pg_repack` only if the size matters.',
              correct: true,
              why: 'The impact has stopped. The free space fills over the next days. The guard prevents a repeat.',
            },
            {
              id: 'b',
              text: 'Run `VACUUM FULL orders` at once to get the space back.',
              correct: false,
              why: 'It blocks the table for the full rewrite of 11 GB, which is an outage at any time of day.',
            },
            {
              id: 'c',
              text: 'Restart the database to reset the statistics.',
              correct: false,
              why: 'A restart drops all sessions and gives no space back. It adds an outage with no gain.',
            },
            {
              id: 'd',
              text: 'Raise the instance size.',
              correct: false,
              why: 'The cause is gone. A larger instance costs more and does not prevent the next stuck session.',
            },
          ],
        },
      ],
      debrief: [
        'The shape of the metrics gave the cause: vacuum ran often while dead tuples grew in a straight line.',
        '`pg_stat_activity` ordered by `backend_xmin` age found the holder in one query.',
        'The first mitigation was to end that session with terminate, after the owner confirmed. Restarting the API frees nothing.',
        'The root-cause actions are a timeout guard for the role and a batch design for the loader.',
      ],
      explanation:
        'A held horizon shows as busy vacuum and growing dead tuples. Find the oldest snapshot, end it, then add the guard.',
    },
    {
      id: '09.4.r2',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['a'],
      prompt:
        'A `sessions` table takes 800 updates per second. A REPEATABLE READ report transaction in the same database stays open for 2 hours. About how many million dead row versions can VACUUM not remove at the end of those 2 hours?',
      unit: 'million versions',
      answer: 5.76,
      tolerance: { kind: 'ratio', factor: 2 },
      steps: [
        'Age of the oldest transaction: 2 h = 7,200 s.',
        'Dead versions kept = 800 updates/s × 7,200 s = 5,760,000.',
        'Result: about 5.8 million. At about 200 bytes each, that is about 1.2 GB of heap, plus index entries.',
      ],
      explanation:
        'The kept dead versions grow with update rate × age of the oldest transaction. The size of the table that the report reads does not matter.',
    },
    {
      id: '09.4.r3',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'An agent runbook says: "If `orders` is bloated, run `VACUUM FULL orders` during business hours. It is safe because it runs in the background." The table is 40 GB. What happens?',
      options: [
        {
          id: 'a',
          text: 'All reads and writes on `orders` wait until the rewrite ends, which can take many minutes.',
          correct: true,
          why: '`VACUUM FULL` takes an ACCESS EXCLUSIVE lock for the whole rewrite. Every query on the table queues behind it.',
        },
        {
          id: 'b',
          text: 'Traffic continues, and the table shrinks slowly.',
          correct: false,
          why: 'That describes plain VACUUM, which does not shrink the file. `VACUUM FULL` blocks the table.',
        },
        {
          id: 'c',
          text: 'Only writes wait. Reads continue.',
          correct: false,
          why: 'ACCESS EXCLUSIVE conflicts with every lock, plain `SELECT` included.',
        },
        {
          id: 'd',
          text: 'Nothing, because autovacuum cancels it.',
          correct: false,
          why: 'Autovacuum yields to conflicting locks. It does not cancel a manual `VACUUM FULL`.',
        },
      ],
      explanation:
        'Treat `VACUUM FULL` as an outage on the table. Use `pg_repack` for an online rewrite, and always check free disk space for a full copy.',
    },
    {
      id: '09.4.r4',
      type: 'choice',
      exercise: 'recall',
      proofs: ['a', 'e'],
      prompt:
        'The RDS metric `MaximumUsedTransactionIDs` for an instance rose from 180 million to 1.4 billion over three weeks. What is the risk, and what is the first check?',
      options: [
        {
          id: 'a',
          text: 'Wraparound: near about 2 billion, PostgreSQL stops writes. First check for old transactions, prepared transactions, and replication slots that block freezing.',
          correct: true,
          why: 'Freezing cannot pass the xmin horizon. The usual cause of a steady rise is something that holds the horizon.',
        },
        {
          id: 'b',
          text: 'The instance will run out of storage. Add storage.',
          correct: false,
          why: 'The metric counts transaction ID age, not bytes. More storage does not stop the counter.',
        },
        {
          id: 'c',
          text: 'Nothing. The counter resets on its own at 2 billion.',
          correct: false,
          why: 'Without freezing, old rows would look like the future after the counter wraps. PostgreSQL stops writes to prevent that.',
        },
        {
          id: 'd',
          text: 'Restart the instance to reset the counter.',
          correct: false,
          why: 'A restart does not freeze rows. It also stops any running aggressive vacuum, which then starts again.',
        },
      ],
      explanation:
        'Alert on transaction ID age well before the limit, for example at 1 billion. The fix is always a vacuum that can finish, which needs a free horizon.',
    },
    {
      id: '09.4.r5',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'A session in the `shop` database holds an open REPEATABLE READ transaction that read only the `audit_log` table. Does it stop VACUUM from removing dead versions in `orders`, in the same database?',
      options: [
        {
          id: 'a',
          text: 'Yes. The horizon is the oldest snapshot in the database, not per table.',
          correct: true,
          why: 'VACUUM cannot know which tables the open transaction will read next, so it keeps every version that the snapshot could see.',
        },
        {
          id: 'b',
          text: 'No. VACUUM checks only sessions that read `orders`.',
          correct: false,
          why: 'PostgreSQL does not track which tables a snapshot will read. The limit applies to all tables in the database.',
        },
        {
          id: 'c',
          text: 'Only if the transaction holds a lock on `orders`.',
          correct: false,
          why: 'Locks and snapshots are separate. A snapshot alone holds the horizon.',
        },
      ],
      explanation:
        'Any long transaction in a database is a shared cost. Limit transaction age for every role, not only for the roles that touch hot tables.',
    },
  ],
  checklist: [
    'Does any job keep one transaction open for minutes or hours? What is its update rate × duration?',
    'Is `idle_in_transaction_session_timeout` set to a non-zero value for application roles?',
    'Is there an alert on the age of the oldest transaction and on transaction ID age?',
    'Does a design that proposes `VACUUM FULL` state the table lock, its duration, and the free disk space?',
    'Does a runbook for bloat use `pg_terminate_backend()` on the holder before any restart?',
  ],
  glossary: ['mvcc', 'row-version', 'dead-tuple', 'vacuum', 'autovacuum', 'xmin-horizon', 'table-bloat', 'transaction-id-wraparound', 'freeze'],
};
