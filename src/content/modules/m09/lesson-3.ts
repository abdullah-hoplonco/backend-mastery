import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'isolation-level',
    term: 'Isolation level',
    definition:
      'The setting that decides which effects of concurrent transactions one transaction can see. PostgreSQL has READ COMMITTED (the default), REPEATABLE READ, and SERIALIZABLE.',
  },
  {
    id: 'read-committed',
    term: 'READ COMMITTED',
    definition:
      'The default PostgreSQL isolation level. Each statement sees a new snapshot of committed data, so two reads in one transaction can return different results.',
  },
  {
    id: 'repeatable-read',
    term: 'REPEATABLE READ',
    definition:
      'A PostgreSQL isolation level in which all statements of a transaction see one snapshot, taken at the first statement. An update of a row that another transaction changed after that snapshot fails with SQLSTATE `40001`.',
  },
  {
    id: 'serializable',
    term: 'SERIALIZABLE',
    definition:
      'The strongest isolation level. The result of concurrent transactions equals the result of some order that runs them one at a time. PostgreSQL aborts a transaction with SQLSTATE `40001` when it cannot keep this promise.',
  },
  {
    id: 'mvcc-snapshot',
    term: 'Snapshot (MVCC)',
    definition:
      'The set of committed transactions that one statement or transaction can see. Row versions from transactions outside the snapshot are invisible to it.',
  },
  {
    id: 'dirty-read',
    term: 'Dirty read',
    definition:
      'A read of data that another transaction wrote but has not committed. PostgreSQL never allows it, at any isolation level.',
  },
  {
    id: 'non-repeatable-read',
    term: 'Non-repeatable read',
    definition:
      'A second read of the same row in one transaction that returns a different value, because another transaction committed a change between the reads.',
  },
  {
    id: 'phantom-read',
    term: 'Phantom read',
    definition:
      'A second run of the same query in one transaction that returns a different set of rows. Another transaction committed inserts or deletes that match the filter.',
  },
  {
    id: 'serialization-failure',
    term: 'Serialization failure',
    definition:
      'The error SQLSTATE `40001` at REPEATABLE READ or SERIALIZABLE. The database aborted the transaction to keep the isolation promise. The client must retry the full transaction.',
  },
  {
    id: 'serializable-snapshot-isolation',
    term: 'Serializable snapshot isolation (SSI)',
    definition:
      'The method PostgreSQL uses for SERIALIZABLE. It runs transactions on snapshots and tracks the read and write dependencies between them. It aborts one transaction when the dependencies form a pattern that no serial order explains.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd09-rc-timeline',
    title: 'What transaction B reads and writes at each level',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'ta', kind: 'process', label: 'Tx A', sub: 'withdraw 30', col: 0, row: 0 },
      { id: 'row', kind: 'datastore', label: 'accounts id=7', sub: 'balance 100', col: 1, row: 0 },
      { id: 'tb', kind: 'process', label: 'Tx B', sub: 'withdraw 50', col: 2, row: 0 },
      { id: 'nt', kind: 'note', label: 'B snapshot', sub: 'per stmt or per tx', col: 1, row: 1 },
    ],
    edges: [
      { id: 'ea', from: 'ta', to: 'row', kind: 'sync', label: 'UPDATE' },
      { id: 'eb', from: 'tb', to: 'row', kind: 'sync', label: 'SELECT, UPDATE' },
    ],
    steps: [
      {
        caption: 'A runs `UPDATE accounts SET balance = 70 WHERE id = 7` and does not commit yet.',
        active: ['ta', 'row', 'ea'],
        packet: 'ea',
      },
      {
        caption: 'B runs `SELECT balance`. It reads 100 at every level, because no level shows uncommitted data in PostgreSQL.',
        active: ['tb', 'row', 'eb'],
        packet: 'eb',
      },
      {
        caption: 'A commits. The newest committed version of the row now says 70.',
        active: ['ta', 'row'],
      },
      {
        caption: 'B reads again. READ COMMITTED takes a new snapshot and reads 70. REPEATABLE READ keeps its first snapshot and reads 100.',
        active: ['tb', 'row', 'eb', 'nt'],
        packet: 'eb',
      },
      {
        caption: 'B runs `SET balance = balance - 50`. At READ COMMITTED, it applies to the newest version: 70 − 50 = 20.',
        active: ['tb', 'row', 'eb'],
        packet: 'eb',
      },
      {
        caption: 'At REPEATABLE READ, the row changed after the snapshot of B. B fails with SQLSTATE `40001` and must retry from `BEGIN`.',
        active: ['tb', 'row', 'eb'],
        failed: ['eb'],
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '09.3',
  title: 'Isolation levels and anomalies',
  minutes: 22,
  objectives: [
    'Predict what transaction B reads at READ COMMITTED, REPEATABLE READ, and SERIALIZABLE.',
    'Predict which isolation level raises a serialization error (SQLSTATE `40001`), and state that the client must retry the full transaction.',
    'Select an isolation level for a workload and give the trade-off.',
  ],
  pretest: [
    {
      id: '09.3.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'At the PostgreSQL default isolation level, a transaction runs `SELECT sum(balance) FROM accounts` twice. Between the two queries, another transaction commits a deposit. What do the two queries return?',
      options: [
        {
          id: 'a',
          text: 'Different sums. The second query sees the committed deposit.',
          correct: true,
          why: 'The default is READ COMMITTED. Each statement takes a new snapshot, so it sees all commits made before it started.',
        },
        {
          id: 'b',
          text: 'The same sum. A transaction always sees one fixed view of the data.',
          correct: false,
          why: 'That is REPEATABLE READ. The PostgreSQL default is READ COMMITTED.',
        },
        {
          id: 'c',
          text: 'The second query waits until the first transaction ends.',
          correct: false,
          why: 'Readers do not wait for writers in PostgreSQL. A plain `SELECT` never takes a row lock.',
        },
      ],
      explanation:
        'At READ COMMITTED, the snapshot belongs to the statement, not to the transaction. Multi-statement reads can mix two points in time.',
    },
    {
      id: '09.3.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A SERIALIZABLE transaction fails with SQLSTATE `40001` on its third statement. What must the client do?',
      options: [
        {
          id: 'a',
          text: 'Roll back, then run the whole transaction again from `BEGIN`, with backoff.',
          correct: true,
          why: 'The transaction is aborted, and its earlier reads may be stale. Only a new run with a new snapshot can succeed.',
        },
        {
          id: 'b',
          text: 'Run the third statement again.',
          correct: false,
          why: 'The transaction is aborted, so the retry fails with `25P02`. The earlier reads would also be stale.',
        },
        {
          id: 'c',
          text: 'Report a permanent error to the user.',
          correct: false,
          why: 'A serialization failure is a normal, retryable result of concurrency. A retry usually succeeds.',
        },
      ],
      explanation:
        'A serialization failure is not a bug. It is the cost of strong isolation, and code that uses it must have a retry loop around the full transaction.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'A monthly finance report sums account balances by account type with four queries in one transaction, at the default isolation level. Transfers between account types run at the same time, about 40 per second.',
    },
    {
      kind: 'p',
      text: 'The report total is off by 18,400 EUR. Each account balance is correct when the team checks it alone. The agent that wrote the report says "it runs in a transaction, so it is consistent".',
    },
  ],
  segments: [
    {
      id: '09.3.s1',
      heading: 'Anomalies are the vocabulary',
      blocks: [
        {
          kind: 'p',
          text: 'An {{term:isolation-level|isolation level}} is defined by the anomalies it allows. A {{term:dirty-read|dirty read}} sees uncommitted data. A {{term:non-repeatable-read|non-repeatable read}} sees a row change inside one transaction. A {{term:phantom-read|phantom read}} sees new or removed rows for the same filter.',
        },
        {
          kind: 'table',
          head: ['Anomaly', 'READ COMMITTED', 'REPEATABLE READ', 'SERIALIZABLE'],
          rows: [
            ['Dirty read', 'Prevented', 'Prevented', 'Prevented'],
            ['Non-repeatable read', 'Possible', 'Prevented', 'Prevented'],
            ['Phantom read', 'Possible', 'Prevented in PostgreSQL', 'Prevented'],
            ['Lost update (read, then write back)', 'Possible, no error', 'Prevented: error `40001`', 'Prevented: error `40001`'],
            ['Write skew (09.6)', 'Possible', 'Possible', 'Prevented: error `40001`'],
          ],
        },
        {
          kind: 'p',
          text: 'PostgreSQL never allows a dirty read. `READ UNCOMMITTED` acts as READ COMMITTED. The SQL standard allows phantoms at REPEATABLE READ, but PostgreSQL prevents them there. Other engines differ, so state the engine when you discuss levels.',
        },
      ],
    },
    {
      id: '09.3.s2',
      heading: 'READ COMMITTED: a new snapshot for each statement',
      blocks: [
        {
          kind: 'p',
          text: '{{term:read-committed}} is the default. Each statement takes a new {{term:mvcc-snapshot|snapshot}}, so it sees every commit made before the statement started. Two `SELECT` statements in one transaction can therefore see different data.',
        },
        { kind: 'diagram', diagramId: 'd09-rc-timeline', caption: 'Step through two transactions on one account row.' },
        {
          kind: 'p',
          text: 'An `UPDATE` that waits for a row lock does not fail at this level. When the lock frees, it re-checks its `WHERE` clause on the newest row version and then applies. So `balance = balance - 50` always uses the newest value, but a value that the code read earlier can be stale.',
        },
      ],
    },
    {
      id: '09.3.s3',
      heading: 'REPEATABLE READ: one snapshot for the transaction',
      blocks: [
        {
          kind: 'p',
          text: 'At {{term:repeatable-read}}, all statements of the transaction use one snapshot. The snapshot starts at the first statement, not at `BEGIN`. Reads stay stable for the whole transaction, which is what a multi-query report needs.',
        },
        {
          kind: 'p',
          text: 'Writes pay for this stability. If B updates a row that another transaction changed and committed after the snapshot of B, B fails. The transaction is aborted, and the client must start again.',
        },
        {
          kind: 'artifact',
          artifact: {
            title: 'psql, session B at REPEATABLE READ',
            language: 'sql',
            lines: [
              'BEGIN ISOLATION LEVEL REPEATABLE READ;',
              'SELECT balance FROM accounts WHERE id = 7;   -- 100 (snapshot starts here)',
              '-- session A commits balance = 70',
              'SELECT balance FROM accounts WHERE id = 7;   -- still 100',
              'UPDATE accounts SET balance = balance - 50 WHERE id = 7;',
              'ERROR:  could not serialize access due to concurrent update',
            ],
          },
        },
      ],
    },
    {
      id: '09.3.s4',
      heading: 'SERIALIZABLE: the result equals some serial order',
      blocks: [
        {
          kind: 'p',
          text: 'At {{term:serializable}}, PostgreSQL uses {{term:serializable-snapshot-isolation|serializable snapshot isolation}}. It tracks which transaction read data that another one wrote. When these dependencies form a pattern that no serial order explains, it aborts one transaction with a {{term:serialization-failure|serialization failure}}, SQLSTATE `40001`.',
        },
        {
          kind: 'p',
          text: 'The error can come on any statement or on `COMMIT`. The tracking is coarse when a query scans many rows, so it can abort transactions that did not truly conflict. Indexes on the filtered columns make the tracking finer and the abort rate lower.',
        },
        {
          kind: 'artifact',
          artifact: {
            title: 'PostgreSQL log, SERIALIZABLE abort',
            language: 'log',
            lines: [
              '2026-11-30 10:14:03.551 UTC [5121] ERROR:  could not serialize access due to read/write dependencies among transactions',
              '2026-11-30 10:14:03.551 UTC [5121] DETAIL:  Reason code: Canceled on identification as a pivot, during commit attempt.',
              '2026-11-30 10:14:03.551 UTC [5121] HINT:  The transaction might succeed if retried.',
            ],
          },
        },
        {
          kind: 'ask',
          question: 'Why does a retry of the failed statement alone not work?',
          answer:
            'The transaction is aborted, so every later statement fails with `25P02`. Also, the earlier reads came from the old snapshot, and the code made decisions with them. Only a new transaction with a new snapshot reads current data. The retry must start at `BEGIN` and run all the code again.',
        },
      ],
    },
    {
      id: '09.3.s5',
      heading: 'Choose by the invariant, then pay for the retries',
      blocks: [
        {
          kind: 'table',
          head: ['Level', 'Fits', 'Cost', 'What the code must add'],
          rows: [
            ['READ COMMITTED', 'Most request handlers', 'Lowest; no serialization errors', 'Atomic updates, row locks, or constraints for each rule (09.5, 09.6)'],
            ['REPEATABLE READ', 'Reports and exports that run several queries', 'Writes on changed rows fail with `40001`', 'Use `READ ONLY` for reports; retry loop for writers'],
            ['SERIALIZABLE', 'Rules that span rows, such as "one doctor on call"', 'Tracking overhead and false aborts', 'Retry loop around the full transaction; alert on the `40001` rate'],
          ],
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'Agents port code between engines. MySQL InnoDB defaults to REPEATABLE READ, and its behavior on writes differs from PostgreSQL. Do not accept an isolation argument that names no engine. This course uses PostgreSQL 16 and later.',
        },
      ],
    },
  ],
  worked: {
    title: 'Predict what B reads and writes at each level',
    problem: [
      {
        kind: 'p',
        text: 'Account 7 has balance 100. Transaction A withdraws 30. Transaction B reads the balance twice and withdraws 50. The statements interleave as in the diagram of this lesson. Predict the results at READ COMMITTED and REPEATABLE READ.',
      },
    ],
    steps: [
      {
        text: 'A updates the balance to 70 and does not commit. B reads 100 at every level, because PostgreSQL never shows uncommitted data.',
        fade: 0,
      },
      {
        text: 'A commits. B reads again: 70 at READ COMMITTED (new snapshot), 100 at REPEATABLE READ (same snapshot).',
        fade: 1,
      },
      {
        text: 'B runs `UPDATE accounts SET balance = balance - 50 WHERE id = 7` at READ COMMITTED. It applies to the newest version: the result is 20.',
        fade: 1,
      },
      {
        text: 'The same `UPDATE` at REPEATABLE READ: the row changed after the snapshot of B, so B fails with `40001`.',
        fade: 2,
      },
      {
        text: 'Client action: roll back, wait with backoff and jitter (05.7), and run the full transaction again. The new run sees 70 and writes 20.',
        fade: 0,
      },
    ],
    result:
      'READ COMMITTED gives the right balance here, because the update is relative. REPEATABLE READ gives the same final result, but only through an error and a retry.',
  },
  failureModes: [
    {
      title: 'Inconsistent multi-query report at READ COMMITTED',
      symptom: 'Report totals do not match the sum of the account rows at any single moment.',
      signals:
        'The difference grows with the transfer rate during the report. It is zero when the report runs with no traffic. Each query is correct alone.',
      fix: 'Run the report with `BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY`, so that all queries read one snapshot. Keep the transaction short (09.4).',
    },
    {
      title: 'Serialization errors with no retry',
      symptom: 'An endpoint returns HTTP 500 under concurrency. It works in tests with one client.',
      signals:
        'Logs show "could not serialize access due to read/write dependencies among transactions" or "due to concurrent update". The error rate rises with concurrency.',
      fix: 'Add a retry loop around the full transaction for `40001`, with an attempt limit of 3 to 5, backoff, and jitter. Alert on the `40001` rate.',
    },
    {
      title: 'Retry of one statement only',
      symptom: 'The retry code runs, but every retry fails.',
      signals:
        'After each `40001`, the logs show "current transaction is aborted, commands ignored until end of transaction block" (`25P02`) for the retried statement.',
      fix: 'Roll back, then retry from `BEGIN` on a fresh transaction. Put the whole transaction body in the function that the retry helper calls.',
    },
  ],
  drill: {
    id: '09.3.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt:
      'An agent wrote a funds transfer at SERIALIZABLE with a retry helper, and a monthly report. Mark the lines that are defects.',
    artifact: {
      title: 'payments/transfer.ts and reports/monthly.ts (agent output)',
      language: 'ts',
      lines: [
        "import type { PoolClient } from 'pg';",
        "import { pool } from '../db';",
        "import { sleep, InsufficientFunds } from '../util';",
        '',
        "const RETRYABLE = new Set(['40P01']); // deadlock_detected",
        '',
        'async function withRetry<T>(fn: () => Promise<T>, attempts = 3): Promise<T> {',
        '  for (let i = 1; ; i++) {',
        '    try {',
        '      return await fn();',
        '    } catch (err: any) {',
        '      if (!RETRYABLE.has(err.code) || i >= attempts) throw err;',
        '      await sleep(20 * 2 ** i + Math.random() * 20);',
        '    }',
        '  }',
        '}',
        '',
        'export async function transferFunds(fromId: string, toId: string, cents: number) {',
        '  const client = await pool.connect();',
        '  try {',
        "    await client.query('BEGIN ISOLATION LEVEL SERIALIZABLE');",
        "    const { rows } = await client.query('SELECT balance_cents FROM accounts WHERE id = $1', [fromId]);",
        '    if (rows[0].balance_cents < cents) throw new InsufficientFunds();',
        '    await withRetry(() =>',
        "      client.query('UPDATE accounts SET balance_cents = balance_cents - $2 WHERE id = $1', [fromId, cents]),",
        '    );',
        '    await withRetry(() =>',
        "      client.query('UPDATE accounts SET balance_cents = balance_cents + $2 WHERE id = $1', [toId, cents]),",
        '    );',
        "    await client.query('COMMIT');",
        '  } catch (err) {',
        "    await client.query('ROLLBACK');",
        '    throw err;',
        '  } finally {',
        '    client.release();',
        '  }',
        '}',
        '',
        '// reports/monthly.ts',
        'export async function monthlyTotals(client: PoolClient) {',
        "  await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');",
        '  try {',
        "    const assets = await client.query(\"SELECT sum(balance_cents) FROM accounts WHERE type = 'asset'\");",
        "    const liabilities = await client.query(\"SELECT sum(balance_cents) FROM accounts WHERE type = 'liability'\");",
        '    return { assets: assets.rows[0].sum, liabilities: liabilities.rows[0].sum };',
        '  } finally {',
        "    await client.query('COMMIT');",
        '  }',
        '}',
      ],
    },
    defects: [
      {
        lines: [5],
        title: 'The retry list has no `40001`',
        why: 'The transaction runs at SERIALIZABLE, so its normal concurrency error is `40001`. The helper retries only deadlocks. Under load, transfers fail with HTTP 500 instead of a retry.',
        fix: "Retry on `40001` (serialization_failure) and `40P01` (deadlock_detected): `new Set(['40001', '40P01'])`.",
      },
      {
        lines: [24, 25, 27, 28],
        title: 'The retry wraps one statement, not the whole transaction',
        why: 'After `40001` or `40P01`, the transaction is aborted. The retried `UPDATE` fails with `25P02`. The balance check on line 22 also used the old snapshot. The error can also come at `COMMIT`, which the helper does not cover.',
        fix: 'Move `withRetry` outside: it calls a function that connects, runs `BEGIN`, the read, both updates, and `COMMIT`, and rolls back on error.',
      },
    ],
    decoys: [
      {
        lines: [22, 23],
        why: 'A read, a check in code, then an update looks like a race. At SERIALIZABLE, PostgreSQL detects a conflicting concurrent transfer and aborts one of them, so the check is safe once the retry is correct.',
      },
      {
        lines: [41],
        why: 'REPEATABLE READ READ ONLY is the correct choice for a report. Both sums come from one snapshot, and a read-only transaction gets no write conflicts.',
      },
    ],
    explanation:
      'Strong isolation moves the work into the retry. Review the error codes that the retry accepts, and check that the retry restarts the whole transaction, including its reads.',
  },
  retrieval: [
    {
      id: '09.3.r1',
      type: 'match',
      exercise: 'label',
      proofs: ['a'],
      diagramId: 'd09-rc-timeline',
      prompt:
        'Account 7 starts at 100. Tx A sets it to 70 and commits after B has read once. Match each step of B to its result.',
      pairs: [
        { id: 'a', left: 'B second `SELECT` at READ COMMITTED', right: 'Reads 70' },
        { id: 'b', left: 'B second `SELECT` at REPEATABLE READ', right: 'Reads 100' },
        { id: 'c', left: 'B `SET balance = balance - 50` at READ COMMITTED', right: 'Writes 20' },
        { id: 'd', left: 'B `SET balance = balance - 50` at REPEATABLE READ', right: 'Fails with 40001' },
      ],
      explanation:
        'READ COMMITTED takes a new snapshot per statement and updates the newest version. REPEATABLE READ keeps one snapshot and refuses to update a row that changed after it.',
    },
    {
      id: '09.3.r2',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c', 'a'],
      justify: true,
      prompt:
        'A finance report runs four `SELECT` queries on the primary while about 40 transfers per second run. The totals must come from one point in time. Which design do you approve?',
      options: [
        {
          id: 'a',
          text: '`BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY`, then the four queries, then `COMMIT`.',
          correct: true,
          why: 'All four queries read one snapshot, so the totals match. Readers do not block transfers, and a read-only transaction gets no write conflicts.',
        },
        {
          id: 'b',
          text: '`LOCK TABLE accounts IN SHARE MODE` at READ COMMITTED during the report.',
          correct: false,
          why: 'The totals become consistent, but every transfer waits for the whole report. That is an outage of transfers for the report duration.',
        },
        {
          id: 'c',
          text: 'Keep READ COMMITTED and make the four queries faster.',
          correct: false,
          why: 'Faster queries make the error smaller but not zero. Each statement still sees a different snapshot.',
        },
        {
          id: 'd',
          text: 'Run the report at SERIALIZABLE in read-write mode.',
          correct: false,
          why: 'It gives one snapshot too, but it adds dependency tracking and can abort the report or concurrent transfers with `40001`. A read-only report needs none of that.',
        },
      ],
      explanation:
        'For a consistent multi-query read, one snapshot is enough. REPEATABLE READ READ ONLY gives it at the lowest cost. Keep the report short, because a long snapshot holds back vacuum (09.4).',
    },
    {
      id: '09.3.r3',
      type: 'choice',
      exercise: 'recall',
      proofs: ['a'],
      prompt: 'Which anomaly does REPEATABLE READ in PostgreSQL still allow?',
      options: [
        {
          id: 'a',
          text: 'Write skew: two transactions read an overlapping set of rows and each updates a different row, which breaks a rule across rows.',
          correct: true,
          why: 'Each transaction writes a row that the other did not write, so no write conflict appears. Only SERIALIZABLE detects the read and write dependency.',
        },
        {
          id: 'b',
          text: 'Phantom reads.',
          correct: false,
          why: 'The SQL standard allows them at this level, but PostgreSQL prevents them, because the whole transaction uses one snapshot.',
        },
        {
          id: 'c',
          text: 'Dirty reads.',
          correct: false,
          why: 'PostgreSQL never allows dirty reads, at any level.',
        },
        {
          id: 'd',
          text: 'Non-repeatable reads.',
          correct: false,
          why: 'One snapshot for the whole transaction prevents them. That is the purpose of this level.',
        },
      ],
      explanation:
        'Write skew is the anomaly that survives REPEATABLE READ. Lesson 09.6 shows the fixes: SERIALIZABLE, a lock on a parent row, or a constraint.',
    },
    {
      id: '09.3.r4',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'Two workers run `UPDATE jobs SET status = \'taken\', worker = $1 WHERE id = 5 AND status = \'open\'` at READ COMMITTED at the same moment. Worker A commits first. What happens to worker B?',
      options: [
        {
          id: 'a',
          text: 'B waits for the row lock, re-checks the `WHERE` clause on the new version, and updates 0 rows.',
          correct: true,
          why: 'At READ COMMITTED, a waiting update re-evaluates its condition on the newest row version. The status is now taken, so the row no longer matches.',
        },
        {
          id: 'b',
          text: 'B also updates the row, so both workers take the job.',
          correct: false,
          why: 'B does not use its old view of the row. The re-check sees the committed change of A.',
        },
        {
          id: 'c',
          text: 'B fails with `40001`.',
          correct: false,
          why: 'READ COMMITTED never raises a serialization failure. That happens at REPEATABLE READ and SERIALIZABLE.',
        },
        {
          id: 'd',
          text: 'B fails with a deadlock error.',
          correct: false,
          why: 'Only one lock is involved, so no cycle of waits exists. B waits and then continues.',
        },
      ],
      explanation:
        'A conditional update with a row-count check is safe at READ COMMITTED. The code must check that the row count is 1 before it starts the job.',
    },
    {
      id: '09.3.r5',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a', 'e'],
      prompt:
        'A team moves an endpoint from READ COMMITTED to SERIALIZABLE and adds a correct retry loop with 3 attempts. At peak, 8% of first attempts fail with `40001`. What do you predict?',
      options: [
        {
          id: 'a',
          text: 'Most requests succeed after a retry, but latency and database load rise. If the abort rate keeps growing, the retries add load and more aborts.',
          correct: true,
          why: 'Each retry reruns the full transaction. At a high abort rate, retries add contention, and the rate can feed itself.',
        },
        {
          id: 'b',
          text: 'Users see 8% errors.',
          correct: false,
          why: 'The retry loop hides most aborts. Users see errors only when all 3 attempts fail.',
        },
        {
          id: 'c',
          text: 'Nothing changes, because the retries are free.',
          correct: false,
          why: 'A retry repeats all reads and writes, and adds backoff time to the request.',
        },
        {
          id: 'd',
          text: 'The aborts mean real data corruption.',
          correct: false,
          why: 'An abort prevents an anomaly. It is the protection working, not a corruption.',
        },
      ],
      explanation:
        'Watch the `40001` rate as a metric. A high rate means the design has hot rows or wide scans. Better indexes or a narrower transaction usually help more than more retries.',
    },
  ],
  checklist: [
    'Does the code state the isolation level it needs, and the rule that the level protects?',
    'Does every REPEATABLE READ or SERIALIZABLE writer have a retry on `40001`?',
    'Does the retry restart the full transaction, with an attempt limit, backoff, and jitter?',
    'Does a multi-statement report read from one snapshot, with `READ ONLY`?',
    'Is there a metric or alert on the rate of serialization failures?',
  ],
  glossary: [
    'isolation-level',
    'read-committed',
    'repeatable-read',
    'serializable',
    'mvcc-snapshot',
    'dirty-read',
    'non-repeatable-read',
    'phantom-read',
    'serialization-failure',
    'serializable-snapshot-isolation',
  ],
};
