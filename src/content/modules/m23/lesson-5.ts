import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'backfill',
    term: 'Backfill',
    definition:
      'A job that writes a value into existing rows, for example to fill a new column. It runs while production traffic continues, so it must limit its own load.',
  },
  {
    id: 'keyset-batching',
    term: 'Keyset batching',
    definition:
      'Processing rows in batches by primary-key range, such as `WHERE id > $last ORDER BY id LIMIT 5000`. Each batch reads only its own rows, unlike `OFFSET`, which rescans all earlier rows.',
  },
  {
    id: 'batch-time',
    term: 'Batch time',
    definition:
      'The time one batch transaction takes, from BEGIN to COMMIT. It sets how long row locks last. A common target is 500 ms or less.',
  },
  {
    id: 'idempotent-update',
    term: 'Idempotent update',
    definition:
      'An update that gives the same result when it runs twice, for example `SET b = a WHERE b IS NULL`. A backfill needs it, because a crash makes some batches run again.',
  },
  {
    id: 'single-runner-rule',
    term: 'Single-runner rule',
    definition:
      'The rule that only one instance of a job runs at a time. A lock or a lease enforces it, so two runners cannot work on the same range.',
  },
  {
    id: 'backfill-throttle',
    term: 'Backfill throttle',
    definition:
      'A check before each batch that pauses the job when a health signal passes its limit. Examples: replica lag over 5 s, or primary CPU over 70%.',
  },
  {
    id: 'kill-switch',
    term: 'Kill switch',
    definition:
      'A flag that an operator can set to stop a running job at the next batch, with no deploy and no restart. The job keeps its checkpoint, so it can resume later.',
  },
  {
    id: 'wal-volume',
    term: 'WAL volume',
    definition:
      'The amount of write-ahead log that a workload produces, in bytes. Replicas must replay it, CDC must read it, and the WAL archive and backups keep it.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd23-batch-loop',
    title: 'One batch of a backfill',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'run', kind: 'process', label: 'backfill runner', sub: 'one instance', col: 0, row: 0 },
      { id: 'thr', kind: 'process', label: 'throttle check', sub: 'lag, CPU, p99', col: 0, row: 1 },
      { id: 'tbl', kind: 'datastore', label: 'orders', sub: 'primary', col: 2, row: 0 },
      { id: 'ckp', kind: 'datastore', label: 'progress table', sub: 'last_id', col: 2, row: 1 },
    ],
    edges: [
      { id: 'b1', from: 'run', to: 'tbl', kind: 'sync', label: 'UPDATE 5,000' },
      { id: 'b2', from: 'run', to: 'ckp', kind: 'sync', label: 'save last_id' },
      { id: 'b3', from: 'run', to: 'thr', kind: 'sync', label: 'check' },
    ],
    groups: [{ id: 'g-tx', label: 'one transaction', col: 2, row: 0, w: 1, h: 2 }],
    steps: [
      {
        caption: 'The runner updates the next 5,000 rows by key range: `WHERE id > $last AND id <= $last + 5000`.',
        active: ['run', 'tbl', 'b1'],
        packet: 'b1',
      },
      {
        caption: 'In the same transaction, it saves the new `last_id` in the progress table. Then it commits. The batch takes about 250 ms.',
        active: ['run', 'ckp', 'b2', 'g-tx'],
        packet: 'b2',
      },
      {
        caption: 'Before the next batch, it checks replica lag, primary CPU, and the OLTP p99. If one passes its limit, it waits.',
        active: ['run', 'thr', 'b3'],
        packet: 'b3',
      },
    ],
  },
  {
    id: 'd23-checkpoint',
    title: 'A crash and a resume',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'ra', kind: 'process', label: 'runner A', sub: 'task 1', col: 0, row: 0 },
      { id: 'rb', kind: 'process', label: 'runner B', sub: 'task 2', col: 0, row: 2 },
      { id: 'lk', kind: 'note', label: 'advisory lock', sub: 'one runner only', col: 1, row: 1 },
      { id: 'tbl', kind: 'datastore', label: 'orders', col: 2, row: 0 },
      { id: 'ckp', kind: 'datastore', label: 'progress table', sub: 'last_id', col: 2, row: 2 },
    ],
    edges: [
      { id: 'c1', from: 'ra', to: 'tbl', kind: 'sync', label: 'batch + ckpt' },
      { id: 'c2', from: 'rb', to: 'ckp', kind: 'sync', label: 'read last_id' },
      { id: 'c3', from: 'rb', to: 'tbl', kind: 'sync', label: 'resume' },
    ],
    steps: [
      {
        caption: 'Runner A takes the advisory lock, so no second runner can start.',
        active: ['ra', 'lk'],
      },
      {
        caption: 'Runner A commits batches. Each commit includes the update and the new `last_id`.',
        active: ['ra', 'tbl', 'c1'],
        packet: 'c1',
      },
      {
        caption: 'The task stops in the middle of a batch. The open transaction rolls back, and its lock is released.',
        active: ['ra'],
        failed: ['ra', 'c1'],
      },
      {
        caption: 'The platform starts runner B. It takes the lock and reads `last_id` from the table.',
        active: ['rb', 'lk', 'ckp', 'c2'],
        packet: 'c2',
      },
      {
        caption: 'Runner B continues after the last committed batch. The rolled-back batch runs again, which is safe because the update is idempotent.',
        active: ['rb', 'tbl', 'c3'],
        packet: 'c3',
      },
    ],
  },
  {
    id: 'd23-race-backfill',
    title: 'Old code changes a row after the backfill',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'old', kind: 'service', label: 'code v1', sub: 'old column only', col: 0, row: 0 },
      { id: 'bf', kind: 'process', label: 'backfill', sub: 'range 1–50,000', col: 0, row: 2 },
      { id: 'row', kind: 'datastore', label: 'orders id 42', sub: 'two columns', col: 2, row: 1 },
    ],
    edges: [
      { id: 'r1', from: 'bf', to: 'row', kind: 'sync', label: 'copy name' },
      { id: 'r2', from: 'old', to: 'row', kind: 'sync', label: 'UPDATE old' },
    ],
    steps: [
      {
        caption: 'The backfill copies `customer_name = "Ana Ruiz"` into `buyer_name` for row 42 and moves on.',
        active: ['bf', 'row', 'r1'],
        packet: 'r1',
      },
      {
        caption: 'The customer edits the name. Code v1 is still live and updates only `customer_name` to "Ana Ruiz Lee".',
        active: ['old', 'row', 'r2'],
        packet: 'r2',
      },
      {
        caption: 'Row 42 now has two different names. The backfill never returns to this range, so the new column is wrong.',
        active: ['row'],
        failed: ['row'],
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '23.5',
  title: 'Backfills at scale',
  minutes: 24,
  objectives: [
    'Write a backfill spec with batch size, a replica-lag throttle, checkpoints, and acceptance checks, so the job resumes after a crash.',
    'Estimate the run time of a backfill from row count, batch size, batch time, and pauses.',
    'Predict the side effects of a backfill on WAL volume, replica lag, bloat, and backup size.',
  ],
  pretest: [
    {
      id: '23.5.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A single `UPDATE orders SET buyer_name = customer_name` has changed 210M of 400M rows when the on-call engineer cancels it. What happens?',
      options: [
        {
          id: 'a',
          text: 'The cancel is fast, but 210M dead row versions stay. Autovacuum needs hours, and the table stays bloated.',
          correct: true,
          why: 'PostgreSQL marks the transaction as aborted and does not undo rows one by one. The new versions it wrote become dead tuples that vacuum must clean.',
        },
        {
          id: 'b',
          text: 'The cancel takes about as long as the update, because PostgreSQL must undo 210M rows.',
          correct: false,
          why: 'That is how some other databases roll back. PostgreSQL uses MVCC: an abort is a status change, so it is fast.',
        },
        {
          id: 'c',
          text: 'The 210M updated rows stay committed, and only the rest is skipped.',
          correct: false,
          why: 'One statement is one transaction. A cancel rolls back the whole transaction, so none of the 210M changes stay visible.',
        },
      ],
      explanation:
        'A large single transaction costs locks while it runs and cleanup after it fails. Small batches limit both.',
    },
    {
      id: '23.5.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A backfill pages with `ORDER BY id LIMIT 5000 OFFSET $n`. The first batch takes 40 ms. What happens to the batch time as `$n` grows to 300M?',
      options: [
        {
          id: 'a',
          text: 'It grows steadily, because each batch reads and discards all rows before the offset.',
          correct: true,
          why: 'OFFSET does not jump. PostgreSQL walks the index through all earlier entries. At 300M, each batch reads 300M entries to return 5,000.',
        },
        {
          id: 'b',
          text: 'It stays at 40 ms, because the index on `id` finds the offset directly.',
          correct: false,
          why: 'A B-tree finds a key value directly, not a row position. Only a key condition such as `id > $last` uses the index to jump.',
        },
        {
          id: 'c',
          text: 'It falls, because later rows are already in the cache.',
          correct: false,
          why: 'Caching cannot remove the work of counting past 300M entries. The work per batch grows with the offset.',
        },
      ],
      explanation:
        'Use keyset batching: remember the last key and select `WHERE id > $last ORDER BY id LIMIT 5000`. Each batch then costs the same.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'An agent job runs `UPDATE orders SET buyer_name = customer_name` on 400M rows in one statement. After 50 minutes it has locked 210M rows. Checkout updates on old orders wait for it.',
    },
    {
      kind: 'p',
      text: '`ReplicaLag` reaches 14 minutes, so the 23.1 lag rule routes every read to the primary. The on-call engineer cancels the job. The cancel is fast, but the 210M new row versions stay as dead tuples, and autovacuum needs hours to clean them.',
    },
  ],
  segments: [
    {
      id: '23.5.s1',
      heading: 'Small batches by key',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:backfill}} processes rows in batches by primary-key range. This is {{term:keyset-batching|keyset batching}}: `WHERE id > $last AND id <= $last + 5000`. Do not use `OFFSET`, because each page then rescans all earlier rows.',
        },
        {
          kind: 'p',
          text: 'Each batch is one short transaction, so row locks last milliseconds. Keep the {{term:batch-time|batch time}} at 500 ms or less. Make the update an {{term:idempotent-update|idempotent update}}, such as `WHERE buyer_name IS NULL`, so a batch can run twice with no harm.',
        },
        { kind: 'diagram', diagramId: 'd23-batch-loop', caption: 'The update and the checkpoint commit together. The throttle runs between batches.' },
      ],
    },
    {
      id: '23.5.s2',
      heading: 'Checkpoints and one runner',
      blocks: [
        {
          kind: 'p',
          text: 'After each batch, store the last key in a progress table, in the same transaction as the update. This is a {{term:job-checkpoint|checkpoint}}. After a crash, the job reads it and continues. A checkpoint in process memory restarts from zero.',
        },
        {
          kind: 'p',
          text: 'Follow the {{term:single-runner-rule|single-runner rule}}. Take an {{term:advisory-lock|advisory lock}} or a {{term:lease|lease}} (lessons 13.4 and 18.6). A platform restart or a second deploy can otherwise start two runners on the same range.',
        },
        { kind: 'diagram', diagramId: 'd23-checkpoint', caption: 'The new runner resumes from the last committed batch.' },
      ],
    },
    {
      id: '23.5.s3',
      heading: 'Throttles',
      blocks: [
        {
          kind: 'p',
          text: 'Each updated row writes a new row version and WAL (lessons 09.2 and 09.4). Replicas must replay that {{term:wal-volume|WAL volume}}, CDC must read it (lesson 23.6), and the WAL archive keeps it for point-in-time recovery. A backfill can produce more WAL per minute than peak traffic.',
        },
        {
          kind: 'metric',
          chart: {
            title: 'Backfill with a replica-lag throttle (pause above 5 s, resume under 2 s)',
            unit: 's / batches per min',
            x: ['01:00', '01:10', '01:20', '01:30', '01:40', '01:50', '02:00'],
            series: [
              { label: 'ReplicaLag (s)', points: [0.4, 2.1, 5.6, 3.8, 1.2, 5.2, 1.6] },
              { label: 'Batches per minute ÷ 10', points: [20, 20, 0, 0, 20, 0, 20] },
            ],
            threshold: { value: 5, label: 'pause limit' },
          },
        },
        {
          kind: 'p',
          text: 'A {{term:backfill-throttle|backfill throttle}} pauses the job when replica lag passes 5 s, primary CPU passes 70%, or the OLTP p99 passes its limit. It resumes only when the signal is well under the limit, for example lag under 2 s. This gap stops the job from starting and stopping on every batch. Also watch {{term:dead-tuple|dead tuples}}, so autovacuum can keep up.',
        },
        {
          kind: 'ask',
          question: 'The spec says "the replicas will catch up after the run". What is wrong with that plan?',
          answer:
            'During the run, lag grows with no limit. Reads that use a lag rule move to the primary, and read-your-writes flows break. A failover during the run also loses more data. The lag must stay small while the job runs, not only after it.',
        },
      ],
    },
    {
      id: '23.5.s4',
      heading: 'New writes during the backfill',
      blocks: [
        {
          kind: 'p',
          text: 'Rows that the app writes during the backfill must be correct too. Deploy the dual-write code (lesson 23.4, step 2) before the backfill starts. Otherwise the backfill passes a key range, and old code then changes a row in that range with only the old column.',
        },
        { kind: 'diagram', diagramId: 'd23-race-backfill', caption: 'Old code updates the old column after the backfill passed the row.' },
      ],
    },
    {
      id: '23.5.s5',
      heading: 'The spec: NFRs and tests',
      blocks: [
        {
          kind: 'p',
          text: 'A backfill spec states its non-functional requirements and the tests that prove them. Each line in the table is a check you can run. A {{term:kill-switch|kill switch}} stops the job at the next batch with no deploy.',
        },
        {
          kind: 'table',
          head: ['Spec section', 'Example', 'How to verify'],
          rows: [
            ['Scope', '400M rows of `orders`, `buyer_name IS NULL`', 'Count before the run'],
            ['Batch', '5,000 rows by key range, batch time ≤ 500 ms', 'Batch time p99 in the job metrics'],
            ['Throttle', 'Pause if lag > 5 s, CPU > 70%, or checkout p99 > 300 ms', 'Lag stays ≤ 5 s on the dashboard'],
            ['Checkpoint', '`last_id` in `backfill_progress`, same transaction', 'Kill the task and see it resume'],
            ['Single runner', 'Advisory lock; a second instance exits', 'Start two instances'],
            ['Kill switch and limit', 'Flag checked each batch; stop after 10 hours', 'Set the flag in staging'],
            ['Acceptance', '0 rows with `buyer_name IS NULL`; 0 rows that differ', 'Two count queries on a replica'],
          ],
        },
      ],
    },
  ],
  worked: {
    title: 'Estimate a 400M-row backfill and write its throttle rules',
    problem: [
      {
        kind: 'p',
        text: 'Backfill `buyer_name` on 400M rows. A batch of 5,000 rows takes 250 ms, measured on a production-size copy. The job sleeps 50 ms between batches. About 30% extra time goes to throttle pauses at peak.',
      },
    ],
    steps: [
      { text: 'Batch plan: 5,000 rows, 250 ms per batch, 50 ms sleep, so 0.3 s per batch.', fade: 0 },
      { text: 'Batches: 400M ÷ 5,000 = 80,000 batches.', fade: 0 },
      { text: 'Base time: 80,000 × 0.3 s = 24,000 s, about 6.7 hours.', fade: 1 },
      {
        text: 'Add 30% for throttle pauses: about 8.7 hours. Run it in two off-peak windows. The checkpoint lets the second window continue.',
        fade: 0,
      },
      {
        text: 'WAL: about 400M × 250 bytes ≈ 100 GB, plus full-page writes after each checkpoint. Check the WAL archive storage and the CDC consumers.',
        fade: 1,
      },
      {
        text: 'Write the rules: pause when lag > 5 s or checkout p99 > 300 ms; resume under 2 s. Tests: 0 rows left, 0 rows differ, a kill-and-resume test, and OLTP p99 within 10% of the baseline.',
        fade: 2,
      },
    ],
    result:
      'The run takes about 8.7 hours over two windows and writes about 100 GB of extra WAL. The spec has a lag throttle, a durable checkpoint, and four acceptance tests.',
  },
  failureModes: [
    {
      title: 'One big transaction',
      symptom: 'Updates on old rows hang, and the replicas fall many minutes behind.',
      signals:
        'One session is `active` for an hour. Many sessions wait with `wait_event_type = Lock` and `wait_event = transactionid` on its transaction. After a cancel, `n_dead_tup` for the table jumps by hundreds of millions.',
      fix: 'Use keyset batches of 500 ms or less with a checkpoint. Let autovacuum finish, or run `VACUUM` on the table, before the next attempt.',
    },
    {
      title: 'Restart from zero',
      symptom: 'The job runs twice as long as the estimate.',
      signals:
        'After a task restart, the job log shows `{"msg":"batch done","offset":2000}` again, and the batch time of the first batches matches the start of the run.',
      fix: 'Store the checkpoint in a table, in the same transaction as the batch. Read it at start.',
    },
    {
      title: 'Replica lag spike',
      symptom: 'Read-after-write errors rise during the backfill window.',
      signals:
        '`ReplicaLag` rises in steps that match batch bursts. The read router logs replicas removed for lag, and primary CPU rises from the fallback reads (lesson 23.1).',
      fix: 'Add a lag throttle and decrease the batch size. Run in off-peak windows.',
    },
  ],
  drill: {
    id: '23.5.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt:
      'An agent wrote the spec and the job for the `buyer_name` backfill on 400M rows. The dual-write code is already live. Mark every line that makes the job slow, unsafe, or unable to resume. Some lines look risky but are correct.',
    artifact: {
      title: 'backfill/SPEC.md and backfill/job.ts (agent output)',
      language: 'ts',
      lines: [
        '/* backfill/SPEC.md',
        '  Goal: copy customer_name to buyer_name for 400M orders rows.',
        '  Batch: 2,000 rows, then sleep 100 ms.',
        '  Runs as one container task. The platform restarts it on failure.',
        '  Load: the job writes to the primary only. The replicas will catch up after the run.',
        '  Done when the job logs "backfill complete".',
        '*/',
        "import { Pool } from 'pg';",
        "import { setTimeout as sleep } from 'node:timers/promises';",
        '',
        'const pool = new Pool({ connectionString: process.env.PRIMARY_URL, max: 2 });',
        'const BATCH = 2000;',
        'const PAUSE_MS = 100;',
        '',
        'let lastId = 0n; // progress',
        '',
        'async function runBatch(offset: number): Promise<number> {',
        '  const client = await pool.connect();',
        '  try {',
        "    await client.query('BEGIN');",
        '    const { rows } = await client.query(',
        "      'SELECT id FROM orders ORDER BY id LIMIT $1 OFFSET $2',",
        '      [BATCH, offset],',
        '    );',
        "    if (rows.length === 0) { await client.query('COMMIT'); return 0; }",
        '    const ids = rows.map((r) => r.id);',
        '    await client.query(',
        "      'UPDATE orders SET buyer_name = customer_name WHERE id = ANY($1) AND buyer_name IS NULL',",
        '      [ids],',
        '    );',
        "    await client.query('COMMIT');",
        '    lastId = BigInt(ids[ids.length - 1]);',
        '    return rows.length;',
        '  } catch (err) {',
        "    await client.query('ROLLBACK');",
        '    throw err;',
        '  } finally {',
        '    client.release();',
        '  }',
        '}',
        '',
        'async function main() {',
        '  let offset = 0;',
        '  for (;;) {',
        '    const n = await runBatch(offset);',
        '    if (n === 0) break;',
        '    offset += n;',
        "    console.log(JSON.stringify({ msg: 'batch done', offset, lastId: String(lastId) }));",
        '    await sleep(PAUSE_MS);',
        '  }',
        "  console.log('backfill complete');",
        '}',
        '',
        'main().catch((err) => { console.error(err); process.exit(1); });',
      ],
    },
    defects: [
      {
        lines: [22, 23],
        title: 'OFFSET paging makes each batch slower than the last',
        why: 'Each batch walks the index past all earlier rows. At offset 300M, one batch of 2,000 reads 300M index entries. The total work grows with the square of the row count, so the job never finishes in a normal window.',
        fix: "Use keyset batching: `SELECT id FROM orders WHERE id > $1 ORDER BY id LIMIT $2`, with the last id of the previous batch.",
      },
      {
        lines: [4, 15, 43],
        title: 'Progress lives in memory, and the platform restarts the task',
        why: '`lastId` and `offset` exist only in the process. When the platform restarts the task, the job starts again at offset 0 and rescans every row it already did.',
        fix: 'Store `last_id` in a `backfill_progress` table in the same transaction as the update, and read it at start. Add an advisory lock so a restart cannot run two copies.',
      },
      {
        lines: [5, 6],
        title: 'No throttle and no acceptance check',
        why: 'The job runs at full speed with no check of replica lag, CPU, or OLTP latency. Lag grows during the run, so read routing moves reads to the primary. "Done when the job logs" proves nothing about the data.',
        fix: 'Pause when replica lag > 5 s or the checkout p99 passes its limit. Acceptance: 0 rows with `buyer_name IS NULL`, 0 rows that differ, and a kill-and-resume test.',
      },
    ],
    decoys: [
      {
        lines: [3, 12, 13],
        why: 'A batch of 2,000 with a 100 ms sleep is smaller and slower than the estimate, but safe. Batch time and locks stay short.',
      },
      {
        lines: [28],
        why: 'The `buyer_name IS NULL` condition makes the update idempotent. A batch that runs twice changes nothing the second time, and rows that the dual-write code already filled stay as they are.',
      },
    ],
    explanation:
      'The defects interact. OFFSET makes each batch slower, which makes the run long. A long run makes a restart probable, and the in-memory progress then restarts the slowest possible job from zero. With no throttle, the whole run also adds replica lag.',
  },
  retrieval: [
    {
      id: '23.5.r1',
      type: 'written',
      exercise: 'spec',
      proofs: ['c'],
      prompt:
        'Write the non-functional requirements and the acceptance tests for a backfill. It fills `invoices.tenant_region` from `tenants.region` for 120M invoice rows. The primary has two replicas that serve user reads. The job runs as a container task that the platform can restart.',
      modelAnswer: [
        'Batches: keyset batches of 5,000 rows by `id`, one transaction each, batch time p99 ≤ 500 ms. The update is idempotent: `WHERE tenant_region IS NULL`.',
        'Throttle: pause when replica lag > 5 s, primary CPU > 70%, or API p99 > 1.2 × baseline. Resume when all signals are well under the limits, for example lag under 2 s.',
        'Resume and control: `last_id` in `backfill_progress`, written in the batch transaction. One runner by advisory lock. A kill-switch flag is checked before each batch. Maximum run time is 12 hours, then stop.',
        'Precondition: code that writes `tenant_region` for new and changed invoices is live before the start.',
        'Acceptance tests: 0 rows with `tenant_region IS NULL`. 0 rows where it differs from `tenants.region`. Kill the task mid-run; it resumes from `last_id` with no rescan. API p99 stays within 10% of the baseline.',
      ],
      rubric: [
        { id: 'a', text: 'States keyset batches with a batch size and a batch-time limit, and an idempotent update.' },
        { id: 'b', text: 'States a throttle with replica lag as a signal and a numeric limit.' },
        { id: 'c', text: 'States a durable checkpoint written in the same transaction, and a single-runner rule.' },
        { id: 'd', text: 'States that the code for new writes is live before the backfill starts.' },
        { id: 'e', text: 'Has acceptance tests for rows left, rows that differ, and a crash-and-resume test.' },
      ],
      passCount: 4,
      explanation:
        'A backfill spec is testable when each NFR has a number and each test is a query or an action. The crash-and-resume test is the one that agents most often leave out.',
    },
    {
      id: '23.5.r2',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'A backfill must update 250M rows. A batch of 10,000 rows takes 400 ms, and the job sleeps 100 ms between batches. Throttle pauses add about 25%. About how many hours does the run take?',
      unit: 'hours',
      answer: 4.3,
      tolerance: { kind: 'ratio', factor: 1.5 },
      steps: [
        'Batches: 250M ÷ 10,000 = 25,000.',
        'Time per batch: 0.4 s + 0.1 s = 0.5 s.',
        'Base time: 25,000 × 0.5 s = 12,500 s ≈ 3.5 hours.',
        'With 25% pauses: 3.5 × 1.25 ≈ 4.3 hours.',
      ],
      explanation:
        'Estimate the run from the measured batch time, not the hope. Then decide if it fits one window or needs a checkpoint over several windows.',
    },
    {
      id: '23.5.r3',
      type: 'defect',
      exercise: 'review',
      proofs: ['b'],
      prompt:
        'An agent wrote a backfill plan for a new `orders.region` column. Mark every line that causes a defect. Some lines look risky but are correct.',
      artifact: {
        title: 'docs/backfill-region.md (agent output)',
        language: 'markdown',
        lines: [
          '# Backfill orders.region',
          '- Rows: 180M. Batches of 5,000 by id range; target batch time 300 ms.',
          '- Update: `SET region = c.region FROM customers c WHERE ... AND o.region IS NULL`.',
          '- Checkpoint: `last_id` in `backfill_progress`, in the batch transaction.',
          '- Single runner: `pg_try_advisory_lock(42017)`; a second instance exits.',
          '- Throttle: pause when primary CPU > 90%.',
          '- Schedule: backfill runs Monday 01:00.',
          '- Deploy: code that writes `region` on insert and update ships Wednesday.',
          '- Acceptance: 0 rows with `region IS NULL`; kill-and-resume test in staging.',
        ],
      },
      defects: [
        {
          lines: [6],
          title: 'The throttle ignores replica lag',
          why: 'CPU can stay under 90% while the WAL rate makes the replicas fall behind. User reads on replicas then go stale, or move to the primary.',
          fix: 'Add replica lag (pause above 5 s) and the OLTP p99 as throttle signals. Use a lower CPU limit, such as 70%.',
        },
        {
          lines: [7, 8],
          title: 'The backfill starts before the code writes the new column',
          why: 'From Monday to Wednesday, old code inserts orders with no region. New rows in ranges that the backfill already passed stay empty.',
          fix: 'Ship the dual-write code first, then start the backfill. Run the acceptance check after both.',
        },
      ],
      decoys: [
        {
          lines: [4],
          why: 'The checkpoint is in a table and in the same transaction as the update. This is correct.',
        },
        {
          lines: [5],
          why: 'A session advisory lock gives one runner. If the task dies, the connection closes and the lock is released. This is correct.',
        },
      ],
      explanation:
        'The batching, checkpoint, and single-runner rules are correct. The plan fails on the load signal and on the deploy order.',
    },
    {
      id: '23.5.r4',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      multiple: true,
      prompt:
        'A throttled backfill updates 400M rows over two nights with no errors. Which side effects do you predict? Select all that apply.',
      options: [
        {
          id: 'a',
          text: 'About 100 GB or more of extra WAL, so the WAL archive and point-in-time recovery storage grow.',
          correct: true,
          why: 'Every update writes WAL, and the archive keeps it for the retention period. The cost shows on the storage bill.',
        },
        {
          id: 'b',
          text: 'Hundreds of millions of dead tuples, which autovacuum must clean.',
          correct: true,
          why: 'An update writes a new row version. The old version becomes dead after the commit.',
        },
        {
          id: 'c',
          text: 'More events for every CDC consumer of `orders`.',
          correct: true,
          why: 'Logical decoding sends each updated row as a change event. Consumers and topics see 400M extra events.',
        },
        {
          id: 'd',
          text: 'A smaller table on disk after the run.',
          correct: false,
          why: 'Vacuum makes dead space reusable, but it does not return it to the operating system. The table usually stays larger.',
        },
      ],
      explanation:
        'A backfill is a write workload. Plan its WAL, vacuum, CDC, and backup effects, not only its run time.',
    },
    {
      id: '23.5.r5',
      type: 'choice',
      exercise: 'recall',
      proofs: ['b'],
      prompt: 'Where must a backfill store its progress, so that it resumes correctly after a crash?',
      options: [
        {
          id: 'a',
          text: 'In a database table, written in the same transaction as the batch update.',
          correct: true,
          why: 'The checkpoint and the update commit together, or neither commits. After a crash, the checkpoint always matches the data.',
        },
        {
          id: 'b',
          text: 'In a variable in the process, logged after each batch.',
          correct: false,
          why: 'The process loses the variable on a restart. A log line is not read back, so the job starts from zero.',
        },
        {
          id: 'c',
          text: 'In Redis, written after each commit.',
          correct: false,
          why: 'A crash between the commit and the Redis write makes the checkpoint lag. That is safe only if the update is idempotent, and Redis can lose the key on eviction or failover.',
        },
      ],
      explanation:
        'Put the checkpoint where the data is, in the same transaction. Then the progress and the data cannot disagree.',
    },
  ],
  checklist: [
    'Does each batch use a key range and a short transaction, with no `OFFSET`?',
    'Is the checkpoint durable and written in the same transaction as the batch?',
    'Which signals pause the job, at which limits, and is replica lag one of them?',
    'Is the dual-write code live before the backfill starts?',
    'Do the acceptance tests include rows left, rows that differ, and a crash-and-resume test?',
    'Does the plan estimate the run time and the extra WAL?',
  ],
  glossary: [
    'backfill',
    'keyset-batching',
    'batch-time',
    'idempotent-update',
    'single-runner-rule',
    'backfill-throttle',
    'kill-switch',
    'wal-volume',
  ],
};
