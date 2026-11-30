import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'row-lock',
    term: 'Row lock',
    definition:
      'A lock on one row that `UPDATE`, `DELETE`, and `SELECT ... FOR UPDATE` take. It lasts until the transaction ends. A second writer of the same row waits. A plain `SELECT` takes no row lock.',
  },
  {
    id: 'table-lock',
    term: 'Table lock',
    definition:
      'A lock on a whole table, in one of eight PostgreSQL modes. Normal reads and writes take weak modes that do not conflict with each other. Most schema changes take the strongest mode.',
  },
  {
    id: 'access-exclusive-lock',
    term: 'ACCESS EXCLUSIVE lock',
    definition:
      'The strongest PostgreSQL table lock. It conflicts with every other mode, plain `SELECT` included. Most `ALTER TABLE` forms, `DROP TABLE`, `TRUNCATE`, and `VACUUM FULL` take it.',
  },
  {
    id: 'lock-queue',
    term: 'Lock queue',
    definition:
      'The ordered list of sessions that wait for a lock on one object. A waiting request blocks every later request that conflicts with it, even if the current holder would allow the later request.',
  },
  {
    id: 'lock-wait',
    term: 'Lock wait',
    definition:
      'The time a session spends blocked for a lock. In `pg_stat_activity`, the session shows `wait_event_type = \'Lock\'`. Lock waits use no CPU, so database CPU stays low during a lock pile-up.',
  },
  {
    id: 'deadlock',
    term: 'Deadlock',
    definition:
      'A cycle of lock waits in which each transaction waits for a lock that another one in the cycle holds. PostgreSQL detects it after `deadlock_timeout` and aborts one transaction with SQLSTATE `40P01`.',
  },
  {
    id: 'lock-order',
    term: 'Lock order',
    definition:
      'A fixed global order in which all code paths take several locks, for example rows in ascending ID order. When every path uses the same order, no cycle of waits can form.',
  },
  {
    id: 'lock-timeout',
    term: 'lock_timeout',
    definition:
      'A PostgreSQL setting that cancels a statement that waits for one lock longer than the limit, with SQLSTATE `55P03`. It has no effect when `statement_timeout` is set and is equal to or shorter than `lock_timeout`.',
    aws: 'DB parameter group parameter, or per session and per role',
    gcp: 'Cloud SQL database flag',
    azure: 'Server parameter',
  },
  {
    id: 'blocking-pid',
    term: 'Blocking PID',
    definition:
      'The process ID of a session that holds or waits ahead for a lock that another session needs. The function `pg_blocking_pids(pid)` returns them.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd09-row-lock-wait',
    title: 'A second writer of a row waits',
    cols: 3,
    rows: 1,
    nodes: [
      { id: 'ta', kind: 'process', label: 'Tx A', sub: 'UPDATE id=1', col: 0, row: 0 },
      { id: 'row', kind: 'datastore', label: 'accounts id=1', sub: 'row lock: A', col: 1, row: 0 },
      { id: 'tb', kind: 'process', label: 'Tx B', sub: 'UPDATE id=1', col: 2, row: 0 },
    ],
    edges: [
      { id: 'ea', from: 'ta', to: 'row', kind: 'sync', label: 'holds' },
      { id: 'eb', from: 'tb', to: 'row', kind: 'sync', label: 'waits' },
    ],
    steps: [
      { caption: 'A updates row 1 and holds its row lock until A commits or rolls back.', active: ['ta', 'row', 'ea'], packet: 'ea' },
      { caption: 'B tries to update row 1. B waits. A plain `SELECT` of row 1 would not wait.', active: ['tb', 'row', 'eb'], failed: ['eb'] },
      { caption: 'A commits. B gets the lock, re-checks its `WHERE` clause, and continues.', active: ['tb', 'row', 'eb'], packet: 'eb' },
    ],
  },
  {
    id: 'd09-lock-queue',
    title: 'One waiting ALTER blocks every later query',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'sel', kind: 'process', label: 'analytics SELECT', sub: 'ACCESS SHARE, 4m', col: 0, row: 0 },
      { id: 'tbl', kind: 'datastore', label: 'orders', sub: 'lock queue', col: 1, row: 0 },
      { id: 'alt', kind: 'process', label: 'ALTER TABLE', sub: 'wants ACCESS EXCL', col: 2, row: 0 },
      { id: 'q', kind: 'queue', label: 'new queries', sub: 'behind the ALTER', col: 2, row: 1 },
      { id: 'api', kind: 'service', label: 'orders API', sub: 'pool 40 of 40', col: 3, row: 1 },
    ],
    edges: [
      { id: 'e1', from: 'sel', to: 'tbl', kind: 'sync', label: 'holds' },
      { id: 'e2', from: 'alt', to: 'tbl', kind: 'sync', label: 'waits' },
      { id: 'e3', from: 'q', to: 'tbl', kind: 'sync', label: 'wait' },
      { id: 'e4', from: 'api', to: 'q', kind: 'sync', label: 'SELECT, UPDATE' },
    ],
    steps: [
      {
        caption: 'A 4-minute analytics `SELECT` holds ACCESS SHARE on `orders`. Normal traffic shares the table with it.',
        active: ['sel', 'tbl', 'e1'],
      },
      {
        caption: 'The migration runs `ALTER TABLE orders ADD COLUMN note text`. It needs ACCESS EXCLUSIVE, so it waits for the `SELECT`.',
        active: ['alt', 'tbl', 'e2'],
        packet: 'e2',
      },
      {
        caption: 'A new `SELECT` from the API conflicts with the waiting `ALTER`. It joins the queue behind it, although the holder would allow it.',
        active: ['api', 'q', 'e4', 'e3'],
        packet: 'e4',
      },
      {
        caption: 'Every query on `orders` now waits. In 20 seconds, all 40 pool connections wait, the acquire timeout fires, and the API returns 503.',
        active: ['api', 'q', 'tbl'],
        failed: ['api', 'e4'],
      },
      {
        caption: 'Cancel the waiting `ALTER`. The queue drains at once, because the `SELECT` and the API queries do not conflict.',
        active: ['alt', 'q', 'e3', 'tbl'],
        failed: ['alt'],
        packet: 'e3',
      },
    ],
  },
  {
    id: 'd09-deadlock-cycle',
    title: 'Two transfers in opposite order',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 't1', kind: 'process', label: 'Tx 1: A to B', sub: 'pid 4127', col: 0, row: 0 },
      { id: 'ra', kind: 'datastore', label: 'account A', sub: 'id 1001', col: 2, row: 0 },
      { id: 'rb', kind: 'datastore', label: 'account B', sub: 'id 2002', col: 0, row: 1 },
      { id: 't2', kind: 'process', label: 'Tx 2: B to A', sub: 'pid 4133', col: 2, row: 1 },
    ],
    edges: [
      { id: 'h1', from: 't1', to: 'ra', kind: 'sync', label: 'holds' },
      { id: 'w1', from: 't1', to: 'rb', kind: 'sync', label: 'waits' },
      { id: 'h2', from: 't2', to: 'rb', kind: 'sync', label: 'holds' },
      { id: 'w2', from: 't2', to: 'ra', kind: 'sync', label: 'waits' },
    ],
    steps: [
      { caption: 'Tx 1 moves money from A to B. It locks row A first.', active: ['t1', 'ra', 'h1'], packet: 'h1' },
      { caption: 'At the same moment, Tx 2 moves money from B to A. It locks row B first.', active: ['t2', 'rb', 'h2'], packet: 'h2' },
      { caption: 'Tx 1 now asks for row B and waits for Tx 2.', active: ['t1', 'rb', 'w1'], packet: 'w1' },
      { caption: 'Tx 2 asks for row A and waits for Tx 1. The waits form a cycle, and neither can continue.', active: ['t2', 'ra', 'w2', 't1', 'w1'], packet: 'w2' },
      {
        caption: 'After `deadlock_timeout` (default 1 s), PostgreSQL aborts one transaction with `40P01`. The other one continues.',
        active: ['t2', 'w2'],
        failed: ['t2', 'w2'],
      },
      {
        caption: 'Fix: both transactions lock the lower ID first. Tx 2 then waits for row A before it holds anything, so no cycle forms.',
        active: ['t1', 't2', 'ra', 'h1', 'w2'],
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '09.5',
  title: 'Locks, lock waits, and deadlocks',
  minutes: 25,
  objectives: [
    'Find the lock-order defect that causes a deadlock, and select `lock_timeout` and `statement_timeout` values that stop a lock pile-up.',
    'Predict the lock queue behind a statement that waits for an ACCESS EXCLUSIVE lock.',
    'Diagnose a lock pile-up from `pg_stat_activity` and select the first mitigation.',
  ],
  pretest: [
    {
      id: '09.5.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A 4-minute `SELECT` reads the `orders` table. A migration then runs `ALTER TABLE orders ADD COLUMN note text`. What happens to a new `SELECT * FROM orders WHERE id = 7` one second later?',
      options: [
        {
          id: 'a',
          text: 'It waits behind the `ALTER` until the long `SELECT` ends and the `ALTER` completes.',
          correct: true,
          why: 'The `ALTER` waits for ACCESS EXCLUSIVE. Every later request that conflicts with that waiting request queues behind it.',
        },
        {
          id: 'b',
          text: 'It runs at once, because two `SELECT` statements never block each other.',
          correct: false,
          why: 'The two `SELECT` statements do not conflict, but the new one must not jump the waiting `ALTER`. The queue is ordered.',
        },
        {
          id: 'c',
          text: 'It runs at once, because the `ALTER` is a fast metadata change.',
          correct: false,
          why: 'The change is fast once the lock is granted. Getting the lock is the slow part.',
        },
      ],
      explanation:
        'The lock queue turns one waiting DDL statement into a block on all traffic. The DDL does not need to be slow to cause an outage.',
    },
    {
      id: '09.5.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'Transfer 1 locks account 1001 and then account 2002. Transfer 2, at the same moment, locks 2002 and then 1001. What happens?',
      options: [
        {
          id: 'a',
          text: 'A deadlock. After about 1 s, PostgreSQL aborts one transfer with `40P01`.',
          correct: true,
          why: 'Each transaction holds the row that the other one needs. The deadlock detector breaks the cycle by aborting one of them.',
        },
        {
          id: 'b',
          text: 'Both wait forever.',
          correct: false,
          why: 'PostgreSQL checks for cycles after `deadlock_timeout` and breaks them.',
        },
        {
          id: 'c',
          text: 'Transfer 2 waits, and then both complete.',
          correct: false,
          why: 'That happens only when both lock in the same order. Here the orders are opposite, so each one holds what the other needs.',
        },
      ],
      explanation:
        'Opposite lock orders on the same rows produce deadlocks under concurrency. One global order prevents them.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'At 14:02 an agent-written migration runs `ALTER TABLE orders ADD COLUMN note text`. The change itself takes milliseconds. A 4-minute analytics `SELECT` on `orders` is open, and the `ALTER` waits for it.',
    },
    {
      kind: 'p',
      text: 'Every new query on `orders` queues behind the `ALTER`. Within 20 seconds, all 40 pool connections wait. The pool acquire timeout fires, and the API returns 503 for all order routes. Database CPU is 9%.',
    },
  ],
  segments: [
    {
      id: '09.5.s1',
      heading: 'Row locks: writers wait for writers',
      blocks: [
        {
          kind: 'list',
          items: [
            'Rule 1: `UPDATE`, `DELETE`, and `SELECT ... FOR UPDATE` take a {{term:row-lock|row lock}} that lasts until the transaction ends. A second writer of the same row waits. With `NOWAIT`, it fails at once instead.',
            'Rule 2: a plain `SELECT` takes no row lock and never waits for one. MVCC gives it a version to read.',
          ],
        },
        { kind: 'diagram', diagramId: 'd09-row-lock-wait', caption: 'Step through two writers of one row.' },
      ],
    },
    {
      id: '09.5.s2',
      heading: 'Table locks and the lock queue',
      blocks: [
        {
          kind: 'p',
          text: 'Every statement also takes a {{term:table-lock|table lock}}. Reads and writes take weak modes that do not conflict. Most `ALTER TABLE` forms, `DROP`, `TRUNCATE`, and `VACUUM FULL` take an {{term:access-exclusive-lock|ACCESS EXCLUSIVE lock}}, which conflicts with every mode.',
        },
        { kind: 'diagram', diagramId: 'd09-lock-queue', caption: 'Step through the scenario: one waiting ALTER and a full pool.' },
        {
          kind: 'p',
          text: 'The {{term:lock-queue|lock queue}} causes the outage. A request that waits blocks every later request that conflicts with it. So a fast `ALTER` that waits for one long query blocks all plain reads. Lesson 23.4 teaches safe migration patterns.',
        },
      ],
    },
    {
      id: '09.5.s3',
      heading: 'Deadlocks: a cycle of waits',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:deadlock}} is a cycle of waits. Transfer A to B locks row A, then row B. Transfer B to A locks row B, then row A. Each one waits for the other, and neither can continue.',
        },
        { kind: 'diagram', diagramId: 'd09-deadlock-cycle', caption: 'Step through two transfers in opposite order, then the fix.' },
        {
          kind: 'artifact',
          artifact: {
            title: 'Deadlock error as the client receives it (the server log adds the queries)',
            language: 'log',
            lines: [
              '2026-11-30 11:20:44.391 UTC [4133] ERROR:  deadlock detected',
              '2026-11-30 11:20:44.391 UTC [4133] DETAIL:  Process 4133 waits for ShareLock on transaction 99811; blocked by process 4127.',
              '        Process 4127 waits for ShareLock on transaction 99812; blocked by process 4133.',
              '2026-11-30 11:20:44.391 UTC [4133] HINT:  See server log for query details.',
              '2026-11-30 11:20:44.391 UTC [4133] CONTEXT:  while locking tuple (0,7) in relation "accounts"',
            ],
          },
        },
        {
          kind: 'p',
          text: 'The fix is one global {{term:lock-order|lock order}}. Sort the IDs and lock them in ascending order, in every code path. A deadlock error is safe to retry as a full transaction, but retries alone only hide the defect.',
        },
      ],
    },
    {
      id: '09.5.s4',
      heading: 'Three timeouts, three jobs',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:lock-wait|lock wait}} has no limit by default. {{term:lock-timeout|`lock_timeout`}} limits the wait for one lock. {{term:statement-timeout|`statement_timeout`}} limits the whole statement, lock wait included. The pool acquire timeout (07.7) limits the wait for a connection.',
        },
        {
          kind: 'table',
          head: ['Limit', 'Stops', 'Error', 'Typical value'],
          rows: [
            ['Request timeout (05.5)', 'The whole request', 'HTTP 503 or 504', '10 s'],
            ['`statement_timeout`', 'One statement, lock waits included', '`57014` "canceling statement due to statement timeout"', '5 s for the API role, set with `ALTER ROLE`'],
            ['`lock_timeout`', 'One lock wait', '`55P03` "canceling statement due to lock timeout"', '3 s for migration sessions, with retry'],
            ['Pool acquire timeout', 'The wait for a free connection', 'Driver error, for example "timeout exceeded when trying to connect"', '1 to 2 s'],
          ],
        },
        {
          kind: 'artifact',
          artifact: {
            title: 'Set the limits per role and per session',
            language: 'sql',
            lines: [
              "ALTER ROLE orders_api SET statement_timeout = '5s';",
              "ALTER ROLE orders_batch SET statement_timeout = '15min';",
              '-- migration session',
              "SET lock_timeout = '3s';",
              'ALTER TABLE orders ADD COLUMN note text;   -- fails with 55P03 after 3 s; the tool retries',
            ],
          },
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'Inner limits must be shorter than outer limits: lock timeout < statement timeout < request timeout. A `lock_timeout` equal to or above `statement_timeout` has no effect. A server-wide `statement_timeout` also cancels batch and maintenance jobs.',
        },
      ],
    },
    {
      id: '09.5.s5',
      heading: 'Diagnose, then mitigate first',
      blocks: [
        {
          kind: 'p',
          text: 'Waiting sessions show `wait_event_type = \'Lock\'` in `pg_stat_activity`. The function `pg_blocking_pids(pid)` returns each {{term:blocking-pid|blocking PID}}. Follow the chain until you find a session that waits for nothing.',
        },
        {
          kind: 'artifact',
          artifact: {
            title: 'Find the waiters and their blockers',
            language: 'sql',
            lines: [
              'SELECT pid, state, wait_event_type, wait_event,',
              '       now() - query_start AS age, pg_blocking_pids(pid) AS blocked_by,',
              '       left(query, 60) AS query',
              'FROM pg_stat_activity',
              "WHERE datname = current_database() AND state <> 'idle'",
              'ORDER BY query_start;',
            ],
          },
        },
        {
          kind: 'p',
          text: 'With `log_lock_waits = on`, the log shows each wait longer than `deadlock_timeout`. The first mitigation is to cancel the blocker or the waiting DDL with `pg_cancel_backend()`. Use `pg_terminate_backend()` if cancel does not work. A restart of the application only refills the pool and the queue.',
        },
        {
          kind: 'ask',
          question: 'In the scenario, which session do you cancel first, the analytics SELECT or the ALTER, and why?',
          answer:
            'Cancel the ALTER first. The queue drains at once, because nothing else conflicts with the analytics query. The ALTER is cheap to retry later with `lock_timeout`. Cancelling the SELECT also works, but it loses 4 minutes of analytics work. The ALTER then takes its lock at a time that nobody chose.',
        },
      ],
    },
  ],
  worked: {
    title: 'Find the root blocker in 42 sessions',
    problem: [
      {
        kind: 'p',
        text: 'It is 14:03. The orders API returns 503. You ran the query from this lesson. The output has 42 rows. The 38 rows that are not shown look like rows 3 and 4.',
      },
      {
        kind: 'artifact',
        artifact: {
          title: 'pg_stat_activity with pg_blocking_pids, 14:03',
          language: 'text',
          lines: [
            '  pid  | state  | wait_event_type | wait_event |   age    | blocked_by | query',
            '-------+--------+-----------------+------------+----------+------------+-----------------------------------------------',
            ' 3981  | active |                 |            | 00:04:12 | {}         | SELECT customer_id, sum(total_cents) FROM orders',
            ' 4127  | active | Lock            | relation   | 00:00:41 | {3981}     | ALTER TABLE orders ADD COLUMN note text',
            ' 4130  | active | Lock            | relation   | 00:00:39 | {4127}     | SELECT * FROM orders WHERE id = $1',
            ' 4131  | active | Lock            | relation   | 00:00:39 | {4127}     | UPDATE orders SET status = $2 WHERE id = $1',
            ' ...   (38 more rows with wait_event relation, blocked_by {4127})',
          ],
        },
      },
    ],
    steps: [
      {
        text: 'Filter the sessions with `wait_event_type = \'Lock\'`: 41 of 42 sessions wait. Forty of them are the full API pool. The wait event is `relation`, so they wait for a table lock.',
        fade: 0,
      },
      {
        text: 'Follow `blocked_by`: the API queries wait for 4127. Session 4127 waits for 3981. Session 3981 waits for nothing.',
        fade: 1,
      },
      {
        text: 'Name the roles: 4127, the `ALTER`, is the head of the queue. 3981, the analytics `SELECT`, is the root blocker.',
        fade: 1,
      },
      {
        text: 'Mitigation: `SELECT pg_cancel_backend(4127)`. The queue drains at once, and the API recovers in seconds.',
        fade: 2,
      },
      {
        text: "Prevention: the migration runner sets `lock_timeout = '3s'` and retries with backoff. Set `statement_timeout = '5s'` on the API role, so that API queries stop waiting after 5 s.",
        fade: 0,
      },
      {
        text: 'Timeline entry: "14:03 cancelled migration pid 4127 (ALTER orders), blocked by analytics pid 3981. API recovered 14:03:20."',
        fade: 0,
      },
    ],
    result:
      'The ALTER was fast but caused the outage through the lock queue. Cancelling it was the first mitigation. A `lock_timeout` on migrations is the prevention.',
  },
  failureModes: [
    {
      title: 'Lock pile-up behind DDL',
      symptom: 'All routes that use one table fail with 503 at the same time. Database CPU is low.',
      signals:
        'Pool wait count at its maximum, pool acquire-timeout errors, many sessions with `wait_event = relation`, and one session active for minutes. Log: "process 4127 still waiting for AccessExclusiveLock on relation 16521 of database 16384 after 1000.072 ms".',
      fix: 'Cancel the waiting DDL or the blocker. Run all DDL with `lock_timeout` and a retry loop.',
    },
    {
      title: 'Deadlock from inconsistent lock order',
      symptom: 'Some transfers fail with HTTP 500 at peak. They succeed when retried by hand.',
      signals:
        'The log shows "ERROR: deadlock detected" with a DETAIL line such as `Process 4127 waits for ShareLock on transaction 99812; blocked by process 4133.` The rate rises with concurrent transfers between the same accounts.',
      fix: 'Lock rows in sorted ID order in every code path. Retry `40P01` as a full transaction.',
    },
    {
      title: 'Server-wide `statement_timeout`',
      symptom: 'Nightly batch and maintenance jobs fail at the same limit as API queries.',
      signals:
        'Batch logs show `57014` "canceling statement due to statement timeout" at exactly 5 s. The parameter group sets `statement_timeout = 5000`.',
      fix: 'Set the timeout per role with `ALTER ROLE`, or per transaction with `SET LOCAL`. Give batch roles their own value.',
    },
  ],
  drill: {
    id: '09.5.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt:
      'An agent wrote a transfer endpoint, a balance endpoint, and a migration for the `accounts` table. Mark the defects.',
    artifact: {
      title: 'accounts/handlers.ts and migrations/0058_accounts_frozen.ts (agent output)',
      language: 'ts',
      lines: [
        "import type { Request, Response } from 'express';",
        "import type { PoolClient } from 'pg';",
        "import { pool } from '../db';",
        '',
        'export async function transfer(req: Request, res: Response) {',
        '  const { fromId, toId, amountCents } = req.body;',
        '  const client = await pool.connect();',
        '  try {',
        "    await client.query('BEGIN');",
        '    // callers can ask for a shorter budget on slow mobile networks',
        '    await client.query(`SET LOCAL statement_timeout = ${req.query.timeoutMs ?? 5000}`);',
        "    const from = await client.query('SELECT balance_cents FROM accounts WHERE id = $1 FOR UPDATE', [fromId]);",
        "    await client.query('SELECT id FROM accounts WHERE id = $1 FOR UPDATE', [toId]);",
        '    if (from.rows[0].balance_cents < amountCents) {',
        "      await client.query('ROLLBACK');",
        "      return res.status(409).json({ error: 'insufficient_funds' });",
        '    }',
        "    await client.query('UPDATE accounts SET balance_cents = balance_cents - $2 WHERE id = $1', [fromId, amountCents]);",
        "    await client.query('UPDATE accounts SET balance_cents = balance_cents + $2 WHERE id = $1', [toId, amountCents]);",
        "    await client.query('COMMIT');",
        '    return res.status(200).json({ ok: true });',
        '  } catch (err) {',
        "    await client.query('ROLLBACK');",
        '    throw err;',
        '  } finally {',
        '    client.release();',
        '  }',
        '}',
        '',
        'export async function balance(req: Request, res: Response) {',
        "  const { rows } = await pool.query('SELECT balance_cents FROM accounts WHERE id = $1', [req.params.id]);",
        '  res.json({ balanceCents: rows[0]?.balance_cents ?? null });',
        '}',
        '',
        '// migrations/0058_accounts_frozen.ts',
        'export async function up(db: PoolClient) {',
        "  await db.query('ALTER TABLE accounts ADD COLUMN frozen boolean NOT NULL DEFAULT false');",
        '}',
      ],
    },
    defects: [
      {
        lines: [12, 13],
        title: 'Rows are locked in argument order, so opposite transfers deadlock',
        why: 'A transfer from 1001 to 2002 locks 1001 first. A transfer from 2002 to 1001 locks 2002 first. Concurrent transfers between the same accounts form a cycle and fail with `40P01`.',
        fix: 'Lock both rows in one statement in sorted order: `SELECT id, balance_cents FROM accounts WHERE id = ANY($1) ORDER BY id FOR UPDATE`. Retry `40P01` as a full transaction.',
      },
      {
        lines: [11],
        title: 'Request input is pasted into a SQL string',
        why: '`SET` does not accept bind parameters, so the agent built a string. The call has no parameters, so the driver uses the simple query protocol, which runs several statements. `?timeoutMs=0` removes the limit, and `?timeoutMs=1;UPDATE accounts ...` runs any SQL.',
        fix: "Use `SELECT set_config('statement_timeout', $1, true)` with a value that the code parses as an integer and caps, for example 100 to 5000 ms. Or use a fixed value from the role.",
      },
      {
        lines: [37],
        title: 'The migration sets no `lock_timeout`',
        why: 'The `ALTER` needs ACCESS EXCLUSIVE on `accounts`. If any long query is open, the `ALTER` waits, and every transfer and balance read queues behind it.',
        fix: "Run `SET lock_timeout = '3s'` in the migration session before the `ALTER`, and retry on `55P03` with backoff.",
      },
    ],
    decoys: [
      {
        lines: [31],
        why: 'The balance read is a plain `SELECT` with no lock. That is correct: MVCC gives it a committed version, and it does not need to block transfers.',
      },
      {
        lines: [14, 15, 16],
        why: 'The balance check runs after both rows are locked `FOR UPDATE`, so no other transfer can change the balance in between. The rollback before the 409 is correct.',
      },
    ],
    explanation:
      'Three defects, three failure classes: a deadlock under concurrency, an injection through a statement that takes no parameters, and an outage through the lock queue. Review lock order, input in SQL strings, and DDL timeouts in every data-access change.',
  },
  retrieval: [
    {
      id: '09.5.r1',
      type: 'drill',
      exercise: 'drill',
      proofs: ['e', 'a'],
      prompt:
        'Failure drill. At 14:02 the payments API returns 503 on every route. A schema migration started at 14:00. Diagnose, then select the first mitigation. Open a hint only if you need it.',
      steps: [
        {
          id: 's1',
          situation: [
            {
              kind: 'metric',
              chart: {
                title: 'payments API and database, per minute',
                unit: 'count / %',
                x: ['13:58', '13:59', '14:00', '14:01', '14:02', '14:03'],
                series: [
                  { label: 'pool connections waiting', points: [0, 0, 6, 40, 40, 40] },
                  { label: 'acquire timeouts per s', points: [0, 0, 0, 85, 240, 238] },
                  { label: 'database CPU %', points: [34, 35, 18, 7, 6, 6] },
                ],
                threshold: { value: 40, label: 'pool size' },
              },
            },
            {
              kind: 'ask',
              question: 'Hint',
              answer: 'The pool is full, but the database does less work than before. What makes sessions wait without CPU?',
            },
          ],
          prompt: 'What kind of problem is this?',
          options: [
            {
              id: 'a',
              text: 'Sessions wait for locks. The database does little work, and the pool fills with waiting connections.',
              correct: true,
              why: 'Lock waits use no CPU. A full pool with falling CPU is the shape of a lock pile-up.',
            },
            {
              id: 'b',
              text: 'The database is overloaded and needs a larger instance.',
              correct: false,
              why: 'An overloaded database shows high CPU or high I/O wait. Here CPU fell from 35% to 6%.',
            },
            {
              id: 'c',
              text: 'The pool is too small for the traffic.',
              correct: false,
              why: 'The same pool handled the same traffic at 13:59. Something made each query hold its connection much longer.',
            },
            {
              id: 'd',
              text: 'The network between the API and the database is down.',
              correct: false,
              why: 'A network failure gives connection errors, not 40 connections that wait for a reply with no CPU work.',
            },
          ],
        },
        {
          id: 's2',
          situation: [
            {
              kind: 'artifact',
              artifact: {
                title: 'PostgreSQL log, 14:02 (log_lock_waits = on)',
                language: 'log',
                lines: [
                  '2026-11-30 14:02:31.118 UTC [5120] LOG:  process 5120 still waiting for RowExclusiveLock on relation 16521 of database 16384 after 1000.081 ms',
                  '2026-11-30 14:02:31.118 UTC [5120] DETAIL:  Process holding the lock: 4980. Wait queue: 5102, 5107, 5120.',
                  '2026-11-30 14:02:31.118 UTC [5120] STATEMENT:  INSERT INTO payments (order_id, amount_cents, status) VALUES ($1, $2, $3)',
                ],
              },
            },
            {
              kind: 'artifact',
              artifact: {
                title: 'pg_stat_activity, pid 4980',
                language: 'text',
                lines: [
                  '  pid  | state  | wait_event_type | wait_event   |   age    | query',
                  '-------+--------+-----------------+--------------+----------+------------------------------------------------------------',
                  ' 4980  | active | IO              | DataFileRead | 00:02:14 | ALTER TABLE payments ALTER COLUMN amount_cents TYPE bigint',
                ],
              },
            },
            {
              kind: 'ask',
              question: 'Hint',
              answer: 'A change of a column type rewrites the whole table while it holds its lock. Is 4980 waiting, or holding?',
            },
          ],
          prompt: 'What is the root cause of the waits?',
          options: [
            {
              id: 'a',
              text: 'The migration holds ACCESS EXCLUSIVE on `payments` while it rewrites the table. Every query on the table waits for it.',
              correct: true,
              why: 'A type change from integer to bigint rewrites every row. Session 4980 holds the lock and works, so it is not a waiter.',
            },
            {
              id: 'b',
              text: 'A deadlock between the INSERT statements.',
              correct: false,
              why: 'A deadlock would end after `deadlock_timeout` with `40P01`. These sessions wait for one holder, with no cycle.',
            },
            {
              id: 'c',
              text: 'Slow storage on the database volume.',
              correct: false,
              why: 'The holder reads data files because it rewrites the table. The waiters do no I/O; they wait for a lock.',
            },
            {
              id: 'd',
              text: 'Autovacuum blocks the inserts.',
              correct: false,
              why: 'Autovacuum takes a weak lock that does not block inserts, and the log names the migration as the holder.',
            },
          ],
        },
        {
          id: 's3',
          situation: [
            {
              kind: 'p',
              text: 'The `payments` table is 180 GB. The migration runner shows no progress estimate. The API has been down for 3 minutes.',
            },
            {
              kind: 'ask',
              question: 'Hint',
              answer: 'Select the fast, reversible action that ends the impact now. The schema change can return later in a safe form.',
            },
          ],
          prompt: 'What do you do first?',
          options: [
            {
              id: 'a',
              text: 'Cancel the migration with `pg_cancel_backend(4980)`. The rewrite rolls back, and the queue drains. Plan the change again with a safe pattern (23.4).',
              correct: true,
              why: 'The cancel releases the lock in seconds. A table rewrite of 180 GB under an exclusive lock is not safe at any time of day.',
            },
            {
              id: 'b',
              text: 'Restart all API pods to clear the stuck connections.',
              correct: false,
              why: 'The new pods open new connections, send the same queries, and join the same lock queue in seconds. The outage continues.',
            },
            {
              id: 'c',
              text: 'Wait for the migration to finish.',
              correct: false,
              why: 'A rewrite of 180 GB can take an hour or more. The outage continues for all of that time.',
            },
            {
              id: 'd',
              text: 'Increase the pool size from 40 to 200.',
              correct: false,
              why: 'More connections only mean more waiting sessions. Nothing can use the table until the lock is released.',
            },
          ],
        },
      ],
      debrief: [
        'A full pool with falling database CPU pointed to lock waits, not to load.',
        'The `log_lock_waits` line named the holder, and `pg_stat_activity` showed that the holder was a table rewrite.',
        'The first mitigation was to cancel the migration. A restart of the API refills the pool and joins the same queue.',
        'Prevention: every migration runs with `lock_timeout`, and a review flags any `ALTER` that rewrites a large table.',
      ],
      explanation:
        'In a lock pile-up, find the holder and remove it. Every other action adds waiters.',
    },
    {
      id: '09.5.r2',
      type: 'order',
      exercise: 'order',
      proofs: ['e'],
      prompt: 'Put the steps to handle a lock pile-up in order.',
      items: [
        { id: 'a', text: 'Confirm the shape: full pool, acquire timeouts, low database CPU.' },
        { id: 'b', text: "List sessions with `wait_event_type = 'Lock'` and their `pg_blocking_pids()`." },
        { id: 'c', text: 'Follow the chain to the session that waits for nothing: the root blocker.' },
        { id: 'd', text: 'Cancel the root blocker or the waiting DDL, and watch the pool recover.' },
        { id: 'e', text: 'Record the timeline, then add the prevention, such as `lock_timeout` on migrations.' },
      ],
      explanation: 'Diagnose from the metric shape, find the root with the blocking chain, mitigate, then prevent.',
    },
    {
      id: '09.5.r3',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        "A role has `lock_timeout = '10s'` and `statement_timeout = '5s'`. A query of that role waits for a row lock that another session holds for 30 s. What happens?",
      options: [
        {
          id: 'a',
          text: 'After 5 s, the query fails with `57014` "canceling statement due to statement timeout".',
          correct: true,
          why: 'The statement timeout covers the lock wait too. It fires first, so the lock timeout never has an effect.',
        },
        {
          id: 'b',
          text: 'After 10 s, the query fails with `55P03` "canceling statement due to lock timeout".',
          correct: false,
          why: 'The 5 s statement limit fires before the 10 s lock limit. A lock timeout must be shorter than the statement timeout to matter.',
        },
        {
          id: 'c',
          text: 'The query waits 30 s and then succeeds.',
          correct: false,
          why: 'Both limits are shorter than 30 s, so the query is cancelled.',
        },
        {
          id: 'd',
          text: 'The query fails at once with a deadlock error.',
          correct: false,
          why: 'One waiter and one holder do not form a cycle.',
        },
      ],
      explanation:
        'Order the limits from inside to outside: lock timeout < statement timeout < request timeout. Otherwise the inner limit is dead config.',
    },
    {
      id: '09.5.r4',
      type: 'choice',
      exercise: 'recall',
      proofs: ['b'],
      prompt:
        'An agent wants clients to choose a shorter statement timeout per request with `?timeoutMs=`. Which implementation do you approve?',
      options: [
        {
          id: 'a',
          text: "Parse the value as an integer, clamp it to 100–5000, and run `SELECT set_config('statement_timeout', $1, true)` with it as a parameter.",
          correct: true,
          why: 'The value travels as a bind parameter, so no SQL text comes from the client. The clamp stops a client from removing the limit.',
        },
        {
          id: 'b',
          text: "Run `SET LOCAL statement_timeout = ${req.query.timeoutMs}` inside the transaction.",
          correct: false,
          why: 'The client controls SQL text. With no parameters, the driver allows several statements, so any SQL can run.',
        },
        {
          id: 'c',
          text: "Run `SET LOCAL statement_timeout = ${Number(req.query.timeoutMs)}`.",
          correct: false,
          why: 'The number conversion stops the injection, but `0` turns the limit off and `NaN` fails the request. Clamp the value.',
        },
        {
          id: 'd',
          text: 'Escape quotes in the value, then put it in `SET LOCAL`.',
          correct: false,
          why: 'The value is not inside quotes, so quote escaping protects nothing. A semicolon still ends the statement.',
        },
      ],
      explanation:
        '`SET` takes no bind parameters, so agents often build a string. Use `set_config()` with a parameter, and clamp every numeric limit that a client can choose.',
    },
    {
      id: '09.5.r5',
      type: 'choice',
      exercise: 'recall',
      proofs: ['a', 'b'],
      prompt:
        'A team sees about 20 deadlock errors per day on `transfer()`. The agent proposes to raise `deadlock_timeout` from 1 s to 10 s. What is your review finding?',
      options: [
        {
          id: 'a',
          text: 'Reject it. A longer timeout only makes each deadlocked pair wait longer before the abort. Fix the lock order.',
          correct: true,
          why: '`deadlock_timeout` is the delay before the cycle check. It cannot prevent a cycle. The fix is one sorted lock order.',
        },
        {
          id: 'b',
          text: 'Approve it. Fewer checks mean fewer deadlocks.',
          correct: false,
          why: 'The check finds cycles. It does not cause them. With 10 s, each deadlock holds two connections and their row locks for 10 s.',
        },
        {
          id: 'c',
          text: 'Approve it if a retry on `40P01` is also added.',
          correct: false,
          why: 'A retry is good, but the longer timeout still adds 9 s of blocked rows to every deadlock. The defect stays.',
        },
      ],
      explanation:
        'Deadlocks are a code defect in lock order. Settings can only change how long the damage lasts.',
    },
  ],
  checklist: [
    'Does each code path that locks several rows lock them in one sorted order?',
    'Does each migration session set `lock_timeout` and retry on `55P03`?',
    'Is `statement_timeout` set per role, shorter than the request timeout, and longer than `lock_timeout`?',
    'Are timeout values constants or clamped numbers in bind parameters, never raw request input in a SQL string?',
    'Does the runbook name the blocker query and the cancel step before any restart?',
  ],
  glossary: ['row-lock', 'table-lock', 'access-exclusive-lock', 'lock-queue', 'lock-wait', 'deadlock', 'lock-order', 'lock-timeout', 'blocking-pid'],
};
