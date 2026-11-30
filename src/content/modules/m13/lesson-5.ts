import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'long-running-job',
    term: 'Long-running job',
    definition:
      'A job that runs longer than a deploy interval, a lease, or a platform time limit. It must stop safely and continue later without lost or repeated output.',
    aws: 'AWS Batch; ECS task on Fargate',
    gcp: 'Cloud Batch; Cloud Run jobs',
    azure: 'Azure Batch; Container Apps jobs',
  },
  {
    id: 'job-checkpoint',
    term: 'Checkpoint (job)',
    definition:
      'A durable record of how far a job got, such as `{part: 7, last_id: 35000}`. The job saves it after the output of a batch is durable, and resumes from it.',
  },
  {
    id: 'job-resume',
    term: 'Resume',
    definition:
      'A restart of a job from its last checkpoint instead of from the start. A correct resume neither skips nor duplicates output.',
  },
  {
    id: 'rework',
    term: 'Rework',
    definition:
      'The work that a job repeats after a crash: everything after the last checkpoint. With a checkpoint per batch, the rework is at most one batch.',
  },
  {
    id: 'lease-renewal',
    term: 'Lease renewal',
    definition:
      'A periodic update that moves the lease expiry forward while the job works, such as every 20 s for a 60 s lease. If renewal stops, another worker can take the job.',
  },
  {
    id: 'deterministic-output',
    term: 'Deterministic output',
    definition:
      'Output whose name and content depend only on the input batch, such as `export-981/part-00007.csv`. A repeated batch replaces its output instead of adding a copy.',
  },
  {
    id: 'multipart-upload',
    term: 'Multipart upload',
    definition:
      'An object-store upload in numbered parts (1 to 10,000). Each part except the last is at least 5 MiB. An upload with the same part number replaces that part. Unfinished uploads keep their parts, which cost money.',
    aws: 'S3 multipart upload',
    gcp: 'Cloud Storage XML API multipart upload',
    azure: 'Blob Storage block blobs (Put Block, Put Block List)',
  },
  {
    id: 'reconciliation-count',
    term: 'Reconciliation count',
    definition:
      'A check that compares the count of rows in the output with the count in the source for the same bound. A difference shows lost or repeated batches.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd13-5-stop-points',
    title: 'Why a long job stops',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'job', kind: 'process', label: 'export job', sub: '70 min of work', col: 0, row: 0 },
      { id: 'dep', kind: 'note', label: 'deploy', sub: 'SIGTERM + 30 s', col: 1, row: 0 },
      { id: 'lim', kind: 'note', label: 'time limit', sub: 'Lambda 900 s', col: 2, row: 0 },
      { id: 'lease', kind: 'note', label: 'lease lost', sub: 'no renewal', col: 1, row: 1 },
      { id: 'kill', kind: 'note', label: 'crash', sub: 'OOM kill, node loss', col: 2, row: 1 },
    ],
    edges: [
      { id: 's1', from: 'job', to: 'dep', kind: 'link' },
      { id: 's2', from: 'job', to: 'lim', kind: 'link' },
      { id: 's3', from: 'job', to: 'lease', kind: 'link' },
      { id: 's4', from: 'job', to: 'kill', kind: 'link' },
    ],
    steps: [
      {
        caption: 'A deploy sends SIGTERM. Kubernetes and ECS kill the process 30 s later by default. With deploys every 45 min, a 70-minute job never finishes.',
        active: ['job', 'dep', 's1'],
        failed: ['dep'],
      },
      {
        caption: 'Platforms have hard limits. Lambda stops a function at 15 minutes, and an SQS {{term:visibility-timeout|visibility timeout}} is at most 12 hours.',
        active: ['job', 'lim', 's2'],
        failed: ['lim'],
      },
      {
        caption: 'A CPU-heavy loop can block the event loop. Then the lease renewal timer does not run, and a second worker takes the job.',
        active: ['job', 'lease', 's3'],
        failed: ['lease'],
      },
      {
        caption: 'A crash gives no warning at all. The job must assume that it can stop between any two lines.',
        active: ['job', 'kill', 's4'],
        failed: ['kill'],
      },
    ],
  },
  {
    id: 'd13-5-checkpoint-order',
    title: 'Checkpoint order A and order B',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'wa', kind: 'process', label: 'worker', sub: 'order A', col: 0, row: 0 },
      { id: 'sa', kind: 'external', label: 'object store', sub: 'part 7', col: 1, row: 0 },
      { id: 'ca', kind: 'datastore', label: 'checkpoint', col: 0, row: 1 },
      { id: 'wb', kind: 'process', label: 'worker', sub: 'order B', col: 2, row: 0 },
      { id: 'sb', kind: 'external', label: 'object store', sub: 'part 7', col: 3, row: 0 },
      { id: 'cb', kind: 'datastore', label: 'checkpoint', col: 2, row: 1 },
    ],
    edges: [
      { id: 'ua', from: 'wa', to: 'sa', kind: 'sync', label: '1 upload' },
      { id: 'ka', from: 'wa', to: 'ca', kind: 'sync', label: '2 save' },
      { id: 'kb', from: 'wb', to: 'cb', kind: 'sync', label: '1 save' },
      { id: 'ub', from: 'wb', to: 'sb', kind: 'sync', label: '2 upload' },
    ],
    groups: [
      { id: 'ga', label: 'A: output, then cursor', col: 0, row: 0, w: 2, h: 2 },
      { id: 'gb', label: 'B: cursor, then output', col: 2, row: 0, w: 2, h: 2 },
    ],
    steps: [
      {
        caption: 'Order A: the worker uploads part 7 and waits for success.',
        active: ['wa', 'sa', 'ua'],
        packet: 'ua',
      },
      {
        caption: 'Then it saves `{part: 7, last_id: 35000}`. A crash before this save repeats part 7 on resume. The rework is one batch, and the same part name replaces the old copy.',
        active: ['wa', 'ca', 'ka'],
        packet: 'ka',
      },
      {
        caption: 'Order B: the worker saves `{part: 7, last_id: 35000}` first.',
        active: ['wb', 'cb', 'kb'],
        packet: 'kb',
      },
      {
        caption: 'Then the upload fails, or the process dies. The resume starts at part 8. Part 7 is lost, and no error says so.',
        active: ['wb', 'sb', 'ub'],
        failed: ['ub', 'sb'],
        packet: 'ub',
      },
    ],
  },
  {
    id: 'd13-5-resume',
    title: 'A resumable batch loop',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'jobs', kind: 'datastore', label: 'export_jobs', sub: 'lease', col: 0, row: 0 },
      { id: 'w', kind: 'process', label: 'export worker', col: 1, row: 0 },
      { id: 'src', kind: 'datastore', label: 'customers', sub: 'id <= max_id', col: 2, row: 0 },
      { id: 'ck', kind: 'datastore', label: 'checkpoints', col: 0, row: 1 },
      { id: 's3', kind: 'external', label: 'object store', sub: 'part files', col: 2, row: 1 },
    ],
    edges: [
      { id: 'el', from: 'w', to: 'jobs', kind: 'sync', label: 'renew lease' },
      { id: 'er', from: 'w', to: 'src', kind: 'sync', label: 'id > last_id' },
      { id: 'ec', from: 'w', to: 'ck', kind: 'sync', label: 'load / save' },
      { id: 'ep', from: 'w', to: 's3', kind: 'sync', label: 'put part' },
    ],
    steps: [
      {
        caption: 'The worker loads the checkpoint: `part 7, last_id 35000`.',
        active: ['w', 'ck', 'ec'],
        packet: 'ec',
      },
      {
        caption: 'It reads the next 5,000 rows with `id > 35000 AND id <= max_id ORDER BY id`.',
        active: ['w', 'src', 'er'],
        packet: 'er',
      },
      {
        caption: 'It writes `part-00008.csv` and waits for the success response.',
        active: ['w', 's3', 'ep'],
        packet: 'ep',
      },
      {
        caption: 'Only then it saves `part 8, last_id 40000`.',
        active: ['w', 'ck', 'ec'],
        packet: 'ec',
      },
      {
        caption: 'A timer renews the lease every 20 s. Before each write, the worker checks that it still holds the lease.',
        active: ['w', 'jobs', 'el'],
        packet: 'el',
      },
      {
        caption: 'On SIGTERM, the worker finishes the current batch, saves the checkpoint, releases the lease, and exits inside the grace period.',
        active: ['w', 'ck', 'jobs', 'ec', 'el'],
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '13.5',
  title: 'Long-running jobs: checkpoints and resume',
  minutes: 24,
  objectives: [
    'Find the defect that runs a resumed export job twice or skips work after a crash.',
    'Write a spec for a long-running job: cursor, checkpoint order, output naming, lease, shutdown, and acceptance checks.',
    'Estimate the run time and the maximum rework after a crash, from the row count, the rate, and the batch size.',
  ],
  pretest: [
    {
      id: '13.5.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'An export job saves `{part: 12, last_id: 60000}` and then uploads part 12. The process is killed during the upload. On resume, what happens to part 12?',
      options: [
        {
          id: 'a',
          text: 'The resume starts at part 13. Part 12 is never written, and no error is logged.',
          correct: true,
          why: 'The checkpoint says that part 12 is done. The job trusts the checkpoint, so the rows of part 12 are lost silently.',
        },
        {
          id: 'b',
          text: 'The resume uploads part 12 again, so nothing is lost.',
          correct: false,
          why: 'That happens only when the checkpoint is saved after the upload. Here the save came first.',
        },
        {
          id: 'c',
          text: 'The object store rejects part 13, because part 12 is missing.',
          correct: false,
          why: 'Object stores do not check the order of separate objects. Even a multipart upload accepts gaps in part numbers.',
        },
      ],
      explanation: 'Save the checkpoint only after the output for that batch is durable. The other order loses data with no error.',
    },
    {
      id: '13.5.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'An export reads `ORDER BY id LIMIT 5000 OFFSET $n`. During the export, a privacy job deletes 300 old customers with small ids. What happens to the export?',
      options: [
        {
          id: 'a',
          text: 'Later pages shift forward, so about 300 rows are skipped.',
          correct: true,
          why: 'OFFSET counts rows, not ids. When earlier rows go away, the next page starts later in the order, and rows at the page edge are never read.',
        },
        {
          id: 'b',
          text: 'Nothing changes, because the order is by a unique id.',
          correct: false,
          why: 'A unique order fixes ties, but OFFSET still counts positions. Deletes before the position move every later row.',
        },
        {
          id: 'c',
          text: 'Some rows repeat.',
          correct: false,
          why: 'Rows repeat when rows are inserted before the position. Deletes cause skips.',
        },
      ],
      explanation:
        'A keyset cursor, `WHERE id > $last`, does not depend on positions. Inserts and deletes do not move it.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'A customer export job writes 40 million rows to CSV files. It runs for about 70 minutes. Deploys happen every 45 minutes, and each deploy stops the worker, so the job starts again from row 0.',
    },
    {
      kind: 'p',
      text: 'An agent adds resume. Now the job finishes, but a reconciliation check finds 39,950,000 rows in the files instead of 40,000,000. You must find the defect and write a spec that the agent can build and test.',
    },
  ],
  segments: [
    {
      id: '13.5.s1',
      heading: 'Why long jobs stop',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:long-running-job|long-running job}} lives longer than the things around it. A deploy sends {{term:sigterm|SIGTERM}}, and the platform kills the process after the {{term:grace-period|grace period}}. Platforms also have hard time limits.',
        },
        { kind: 'diagram', diagramId: 'd13-5-stop-points', caption: 'Step through four reasons a job stops.' },
        {
          kind: 'ask',
          question: 'A job has a 60 s lease and renews it with a 20 s timer. It parses a large file in one synchronous loop for 90 s. What happens?',
          answer:
            'The loop blocks the event loop, so the timer does not run. The lease expires after 60 s, and a second worker takes the job. Both workers then write output for the same job.',
        },
      ],
    },
    {
      id: '13.5.s2',
      heading: 'Checkpoint order',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:job-checkpoint|checkpoint}} stores the cursor after the output for that batch is durable. Then a crash repeats at most one batch. This repeat is the {{term:rework|rework}}.',
        },
        { kind: 'diagram', diagramId: 'd13-5-checkpoint-order', caption: 'Step through order A, then order B.' },
        {
          kind: 'p',
          text: 'In order B, the cursor moves before the output exists. A crash or a failed upload in between skips the batch. The job reports success, and only a {{term:reconciliation-count|reconciliation count}} finds the gap.',
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'A loss from checkpoint order B is silent. The count gap is an exact multiple of the batch size, such as 50,000 rows for 10 lost batches of 5,000.',
        },
      ],
    },
    {
      id: '13.5.s3',
      heading: 'Cursor choice',
      blocks: [
        {
          kind: 'p',
          text: 'Use a {{term:keyset-pagination|keyset cursor}} on a unique, stable order: `WHERE id > $last ORDER BY id LIMIT 5000`. OFFSET shifts under inserts and deletes, so rows repeat or go missing. A non-unique order, such as `created_at`, can split rows with equal values across two batches.',
        },
        {
          kind: 'table',
          head: ['Cursor', 'Row inserted or deleted before the position', 'Equal sort values', 'Cost per batch'],
          rows: [
            ['`OFFSET n` with `ORDER BY created_at`', 'Insert: rows repeat. Delete: rows are skipped.', 'The order of ties can change between queries, so rows repeat or are skipped', 'Scans and drops n rows'],
            ['`OFFSET n` with `ORDER BY id`', 'Insert: rows repeat. Delete: rows are skipped.', 'None: `id` is unique', 'Scans and drops n rows'],
            ['`id > last_id ORDER BY id`', 'No effect', 'None: `id` is unique', 'One index seek'],
          ],
        },
        {
          kind: 'p',
          text: 'Fix the end of the export at the start. Record `max_id`, or a cutoff time, in the job row, and read `id <= max_id`. Do not hold one long transaction open for a snapshot, because it holds back vacuum for 70 minutes.',
        },
      ],
    },
    {
      id: '13.5.s4',
      heading: 'Idempotent output and resume',
      blocks: [
        {
          kind: 'p',
          text: 'A repeated batch must replace its output, not add to it. Use {{term:deterministic-output|deterministic output}}: the part number equals the batch number, such as `export-981/part-00007.csv`. A database target can use an upsert on a key instead.',
        },
        {
          kind: 'p',
          text: 'A {{term:multipart-upload|multipart upload}} also replaces a part with the same number. Its parts must be at least 5 MiB, except the last, and there can be at most 10,000. Add a lifecycle rule that aborts unfinished uploads, because their parts are billed.',
        },
        { kind: 'diagram', diagramId: 'd13-5-resume', caption: 'Step through one batch and a shutdown.' },
        {
          kind: 'p',
          text: 'A {{term:job-resume|resume}} needs three more parts. The job holds a {{term:lease|lease}} with {{term:lease-renewal|lease renewal}}. It checks the lease before each write. On SIGTERM, it finishes the current batch, saves the checkpoint, and releases the lease inside the grace period.',
        },
      ],
    },
  ],
  worked: {
    title: 'Spec for the customer export job',
    problem: [
      {
        kind: 'p',
        text: 'Write the spec for the customer export: 40 million rows, a read rate of 10,000 rows per second, and batches of 5,000 rows. The platform grace period is 30 s.',
      },
    ],
    steps: [
      {
        text: 'Estimate the run time: 40,000,000 ÷ 10,000 = 4,000 s, about 67 min. Lambda (15 min) does not fit. A container task does.',
        fade: 1,
      },
      { text: 'Set the cursor: keyset on `id`. Record `max_id` in the job row at the start, and read `id <= max_id`.', fade: 0 },
      { text: 'Set the order: write part N and wait for success, then save `{part: N, last_id}`.', fade: 1 },
      {
        text: 'Set the output names: part number = batch number, `export-{job}/part-{N:05}.csv`. A repeat replaces the part. 8,000 parts fit the naming.',
        fade: 0,
      },
      { text: 'Set the lease: 60 s, renewed every 20 s. Check the lease before each part write.', fade: 0 },
      {
        text: 'Set the shutdown rule: on SIGTERM, finish the batch in under 30 s and save the checkpoint, or stop without a checkpoint.',
        fade: 0,
      },
      {
        text: 'Write the acceptance checks: the output count equals the source count up to `max_id`. A kill at a random batch gives the same files. A second worker cannot take a job with a live lease.',
        fade: 2,
      },
    ],
    result:
      'The job survives deploys and crashes. The maximum rework after a crash is one batch: 5,000 rows, about 0.5 s of reads. The acceptance checks prove it.',
  },
  failureModes: [
    {
      title: 'Restart from zero',
      symptom: 'A 70-minute export never finishes on days with deploys.',
      signals:
        'The logs show `export start job=981 cursor=0` three times. Each run is longer than the deploy interval.',
      fix: 'Save a checkpoint after each batch, and resume from it.',
    },
    {
      title: 'Checkpoint before output',
      symptom: 'The export finishes, but customers are missing from the file.',
      signals:
        'The reconciliation count is short by an exact multiple of the batch size: 50,000 = 10 × 5,000. The gaps match the restart times in the logs.',
      fix: 'Save the checkpoint only after the output write returns success.',
    },
    {
      title: 'Two workers on one job',
      symptom: 'The output has duplicate or mixed parts.',
      signals:
        'Two worker ids log progress for the same job id. Event-loop lag on one worker reached 90 s, longer than the 60 s lease.',
      fix: 'Renew the lease, check the lease before each write, keep CPU-heavy loops short, and use deterministic part names.',
    },
  ],
  drill: {
    id: '13.5.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt:
      'The agent sent PR #2231, "resume added", for the export job. A job runner renews the lease every 20 s. Review the worker and its checkpoint table. Mark every line with a defect.',
    artifact: {
      title: 'migrations/0051_export_checkpoints.sql and exports/export-customers.ts (agent output)',
      language: 'ts',
      lines: [
        '-- migrations/0051_export_checkpoints.sql',
        'CREATE TABLE export_checkpoints (',
        '  job_id     uuid        PRIMARY KEY REFERENCES export_jobs (id),',
        '  part_no    int         NOT NULL,',
        '  row_offset bigint      NOT NULL,',
        '  updated_at timestamptz NOT NULL DEFAULT now()',
        ');',
        '',
        '// exports/export-customers.ts',
        "import { PutObjectCommand } from '@aws-sdk/client-s3';",
        "import { s3, BUCKET } from '../aws';",
        "import { db } from '../db';",
        "import { logger } from '../logger';",
        "import { loadCheckpoint, saveCheckpoint, releaseLease } from './state';",
        "import { toCsv } from './csv';",
        '',
        'const BATCH = 5000;',
        'let stopping = false;',
        "process.on('SIGTERM', () => { stopping = true; });",
        '',
        'const partKey = (jobId: string, n: number) => `exports/${jobId}/part-${String(n).padStart(5, \'0\')}.csv`;',
        '',
        'export async function exportCustomers(jobId: string): Promise<void> {',
        '  let { partNo, rowOffset } = (await loadCheckpoint(jobId)) ?? { partNo: 0, rowOffset: 0 };',
        "  logger.info({ jobId, partNo, rowOffset }, 'export: start');",
        '  for (;;) {',
        '    const { rows } = await db.query(',
        "      'SELECT id, email, name, country, created_at FROM customers ORDER BY created_at LIMIT $1 OFFSET $2',",
        '      [BATCH, rowOffset],',
        '    );',
        '    if (rows.length === 0) break;',
        '    partNo += 1;',
        '    rowOffset += rows.length;',
        '    const put = s3.send(new PutObjectCommand({ Bucket: BUCKET, Key: partKey(jobId, partNo), Body: toCsv(rows) }));',
        '    await saveCheckpoint(jobId, { partNo, rowOffset });',
        '    await put;',
        '    if (stopping) {',
        "      logger.info({ jobId, partNo }, 'export: SIGTERM, stopped after batch');",
        '      await releaseLease(jobId);',
        '      return;',
        '    }',
        '  }',
        "  logger.info({ jobId, parts: partNo, rows: rowOffset }, 'export: done');",
        '}',
      ],
    },
    defects: [
      {
        lines: [34, 35, 36],
        title: 'The checkpoint is saved before the part upload completes',
        why: 'The upload starts on line 34, but the checkpoint commits before the job waits for it. If the upload fails or the process dies, the resume starts at the next part, and this batch is lost with no error.',
        fix: 'Await the upload first: `await s3.send(...)`. Save the checkpoint only after it returns success.',
      },
      {
        lines: [5, 28, 29],
        title: 'OFFSET cursor on a non-unique order with no end bound',
        why: '`created_at` is not unique, and PostgreSQL keeps no fixed order for equal values. Rows at a batch edge can repeat or go missing. A delete before the position shifts every later row, so rows are skipped. The checkpoint stores a row offset, not a key, and the export has no fixed end.',
        fix: 'Record `max_id` at the start. Read `WHERE id > $last_id AND id <= $max_id ORDER BY id LIMIT 5000`, and store `last_id` in the checkpoint.',
      },
    ],
    decoys: [
      {
        lines: [19, 37, 38, 39, 40],
        why: 'The SIGTERM handler only sets a flag. The loop finishes the current batch, saves the checkpoint, releases the lease, and exits. This is the correct shutdown pattern.',
      },
      {
        lines: [21],
        why: 'The part name depends only on the job and the part number. A repeated batch overwrites its own part file.',
      },
    ],
    explanation:
      'The PR note says "resume added", and the structure looks right: a checkpoint, a part key, and a shutdown flag. But a missing `await` order loses batches, and the cursor moves under concurrent writes. The 50,000-row gap in the scenario is 10 lost batches. Check the order of output and checkpoint, and the cursor, in every resume review.',
  },
  retrieval: [
    {
      id: '13.5.r1',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'An export reads 90 million rows at about 15,000 rows per second. Estimate the run time in minutes. Does it fit in AWS Lambda?',
      unit: 'min',
      answer: 100,
      tolerance: { kind: 'ratio', factor: 2 },
      steps: [
        'Run time = rows ÷ rate = 90,000,000 ÷ 15,000 = 6,000 s.',
        '6,000 s ÷ 60 = 100 min.',
        'Lambda stops at 15 min, so the job needs a container task, or about 7 chained invocations with checkpoints.',
      ],
      explanation:
        'Estimate the run time before you choose the platform. Compare it with the time limit, the deploy interval, and the lease.',
    },
    {
      id: '13.5.r2',
      type: 'written',
      exercise: 'spec',
      proofs: ['c'],
      prompt:
        'Write the spec section for a job that regenerates 2 million invoice PDFs into an object store. Each PDF takes about 50 ms. Deploys happen every 30 minutes, and the grace period is 30 s. Write 4 to 6 lines.',
      modelAnswer: [
        'Run time: 2,000,000 × 0.05 s = 100,000 s on one slot. Use 40 slots with SKIP LOCKED item claims to finish in about 42 min.',
        'Cursor: items by `invoice_id`, claimed in batches of 100. The item list is fixed when the job starts.',
        'Order: write `invoices/{invoice_id}.pdf`, wait for success, then mark the item done. A repeat overwrites the same key.',
        'Lease: 60 s per claim, renewed every 20 s. Check the lease before each write.',
        'Shutdown: on SIGTERM, finish the current PDF, mark it, release the claim, and exit within 30 s.',
        'Acceptance: the done count equals the item count. A kill at a random point gives the same set of objects.',
      ],
      rubric: [
        { id: 'a', text: 'Estimates the run time and checks it against the deploy interval or platform limits.' },
        { id: 'b', text: 'Uses a stable cursor or item list with a fixed end, not OFFSET.' },
        { id: 'c', text: 'Records progress only after the output is durable.' },
        { id: 'd', text: 'Names the output deterministically, so a repeat replaces it.' },
        { id: 'e', text: 'Sets a lease with renewal and a SIGTERM rule within the grace period.' },
        { id: 'f', text: 'Gives a testable acceptance check, such as a count match or a kill test.' },
      ],
      passCount: 4,
      explanation:
        'A long-job spec answers four questions. Where does the job continue? In which order is progress recorded? What does a repeat do? How does it stop safely?',
    },
    {
      id: '13.5.r3',
      type: 'order',
      exercise: 'order',
      proofs: ['c', 'b'],
      prompt:
        'An export job starts again after a deploy. A SIGTERM arrives while it works on its first batch. Put the steps of the job in order.',
      items: [
        { id: 'a', text: 'Load the checkpoint `{part: 7, last_id: 35000}`.' },
        { id: 'b', text: 'Read the next rows with `id > 35000 AND id <= max_id ORDER BY id LIMIT 5000`.' },
        { id: 'c', text: 'Write `part-00008.csv` and wait for success.' },
        { id: 'd', text: 'Save the checkpoint `{part: 8, last_id: 40000}`.' },
        { id: 'e', text: 'See that the stop flag is set. Release the lease and exit.' },
      ],
      explanation:
        'The checkpoint is saved only after the part is durable. The stop check comes after the save, so the shutdown leaves the checkpoint at part 8. The next start continues at part 9.',
    },
    {
      id: '13.5.r4',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'A worker that holds an S3 multipart upload crashes after part 41. The resume uploads part 41 again with the same upload id, then continues. What is in the final object?',
      options: [
        {
          id: 'a',
          text: 'One copy of part 41. The second upload with the same part number replaced the first.',
          correct: true,
          why: 'S3 keeps one part per part number in an upload. A new upload of that number overwrites the stored part.',
        },
        {
          id: 'b',
          text: 'Two copies of the part 41 data, one after the other.',
          correct: false,
          why: 'Parts are keyed by number, not appended. This is why multipart resume can be idempotent.',
        },
        {
          id: 'c',
          text: 'The upload fails, because part 41 already exists.',
          correct: false,
          why: 'S3 allows a part to be uploaded again. Only `CompleteMultipartUpload` fixes the final list.',
        },
      ],
      explanation:
        'Deterministic part numbers make a repeated batch safe. Also add a lifecycle rule that aborts unfinished uploads, because their parts are billed until then.',
    },
    {
      id: '13.5.r5',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a', 'e'],
      prompt:
        'A job has a 60 s lease, renewed by a timer every 20 s. One batch runs a synchronous CSV transform that blocks the event loop for 75 s. Nothing else is wrong. What do you expect?',
      options: [
        {
          id: 'a',
          text: 'The lease expires during the transform. A second worker takes the job, and both write parts for it.',
          correct: true,
          why: 'Timers cannot fire while the event loop is blocked. After 60 s with no renewal, the lease is free, and the sweeper or another worker takes it.',
        },
        {
          id: 'b',
          text: 'The timer fires late, so the lease is renewed at 75 s and nothing happens.',
          correct: false,
          why: 'The renewal at 75 s comes after the lease expired at 60 s. Another worker can already hold it.',
        },
        {
          id: 'c',
          text: 'The process crashes, because the event loop is blocked.',
          correct: false,
          why: 'A blocked loop is slow, not dead. The process continues after the transform ends.',
        },
      ],
      explanation:
        'Keep each synchronous step much shorter than the lease, or move CPU work to a worker thread. Check the lease before each write, so a late worker stops.',
    },
  ],
  checklist: [
    'Is the run time under every platform limit and deploy interval, or does the job checkpoint and resume?',
    'Is the checkpoint saved only after the output for that batch is durable?',
    'Is the cursor a keyset on a unique, stable column, with an end bound fixed at the start?',
    'Does a repeated batch replace its output, through a deterministic name or an upsert?',
    'Is there a lease with renewal, a lease check before each write, and a SIGTERM rule within the grace period?',
  ],
  glossary: [
    'long-running-job',
    'job-checkpoint',
    'job-resume',
    'rework',
    'lease-renewal',
    'deterministic-output',
    'multipart-upload',
    'reconciliation-count',
  ],
};
