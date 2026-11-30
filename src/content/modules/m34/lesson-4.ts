import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'data-reconciliation',
    term: 'Reconciliation (data migration)',
    definition:
      'Checks that compare the old and the new store and prove that they hold the same data. It uses counts, checksums, row diffs, and business invariants.',
  },
  {
    id: 'range-checksum',
    term: 'Checksum by key range',
    definition:
      'A count and a hash of the normalized rows in one key range, for example 100,000 ids, computed in key order on both sides. Equal hashes mean equal rows.',
  },
  {
    id: 'drill-down-diff',
    term: 'Drill-down diff',
    definition:
      'A row-by-row compare that runs only on key ranges whose checksums differ. It finds the exact keys and columns that differ at a small cost.',
  },
  {
    id: 'business-invariant',
    term: 'Business invariant',
    definition:
      'A rule about the data that must hold in both stores. Examples: the sum of order totals per day, and no order lines without an order.',
  },
  {
    id: 'settle-time',
    term: 'Settle time',
    definition:
      'The wait before a mismatch is checked again, so that changes still in the copy can arrive. Use at least 2 × the copy lag.',
  },
  {
    id: 'false-mismatch',
    term: 'False mismatch',
    definition:
      'A reported difference that is not a real data difference, such as timestamp precision, time zone, or a change still in the copy. Many false mismatches hide the real ones.',
  },
  {
    id: 'dms-data-validation',
    term: 'DMS data validation',
    definition:
      'An AWS DMS task feature that compares source and target rows. It works only for tables with a primary key or a unique index, and writes failures to `awsdms_validation_failures_v1`.',
    aws: 'AWS DMS data validation',
  },
  {
    id: 'lob-truncation',
    term: 'LOB truncation',
    definition:
      'In AWS DMS limited LOB mode, values larger than `LobMaxSize` (32 KB by default) are cut to that size. DMS logs only a warning.',
    aws: 'AWS DMS limited LOB mode',
  },
  {
    id: 'sequence-drift',
    term: 'Sequence drift',
    definition:
      'A sequence on the new store whose value is below the largest key that the copy wrote. The first insert after the flip then fails with a duplicate key error.',
  },
  {
    id: 'continuous-reconciliation',
    term: 'Continuous reconciliation',
    definition:
      'Reconciliation that runs on a schedule during the whole dual run and the rollback window, with alerts, not only once before the flip.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd34-recon-layers',
    title: 'Four layers of reconciliation',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'l1', kind: 'process', label: 'Counts', sub: 'per day or range', col: 0, row: 0 },
      { id: 'l2', kind: 'process', label: 'Range checksums', sub: 'one full scan', col: 1, row: 0 },
      { id: 'l3', kind: 'process', label: 'Row diff', sub: 'failed ranges', col: 2, row: 0 },
      { id: 'l4', kind: 'process', label: 'Invariants', sub: 'business totals', col: 3, row: 0 },
      { id: 'n1', kind: 'note', label: 'misses values', col: 0, row: 1 },
      { id: 'n2', kind: 'note', label: 'finds ranges', col: 1, row: 1 },
      { id: 'n3', kind: 'note', label: 'finds keys', col: 2, row: 1 },
      { id: 'n4', kind: 'note', label: 'finds logic gaps', col: 3, row: 1 },
    ],
    edges: [
      { id: 'e1', from: 'l1', to: 'l2', kind: 'async', label: 'counts match' },
      { id: 'e2', from: 'l2', to: 'l3', kind: 'async', label: 'range differs' },
      { id: 'e3', from: 'l3', to: 'l4', kind: 'async', label: 'then' },
    ],
    steps: [
      {
        caption: 'Counts per day or per key range are cheap. They miss changed values, cut values, and a missing row plus a duplicate.',
        active: ['l1', 'n1'],
      },
      {
        caption: 'Range checksums read every row once and hash it. They show which ranges differ, not which rows.',
        active: ['l2', 'n2', 'e1'],
        packet: 'e1',
      },
      {
        caption: 'A row diff runs only on the failed ranges. It finds the exact keys and columns.',
        active: ['l3', 'n3', 'e2'],
        packet: 'e2',
      },
      {
        caption: 'Invariants check business rules, such as totals per day and lines without an order. They find mapping defects that equal rows can hide.',
        active: ['l4', 'n4', 'e3'],
        packet: 'e3',
      },
    ],
  },
  {
    id: 'd34-settle',
    title: 'Compare at a stable point, then recheck',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'oldr', kind: 'datastore', label: 'old replica', sub: 'SoT', col: 0, row: 0 },
      { id: 'newr', kind: 'datastore', label: 'new replica', sub: 'copy', col: 0, row: 1 },
      { id: 'cmp', kind: 'process', label: 'compare', sub: 'rows < cutoff', col: 1, row: 0 },
      { id: 'ml', kind: 'note', label: 'mismatch list', sub: 'raw', col: 2, row: 0 },
      { id: 'rc', kind: 'process', label: 'recheck', sub: 'after settle time', col: 2, row: 1 },
      { id: 'real', kind: 'note', label: 'real mismatches', sub: 'to repair', col: 3, row: 1 },
    ],
    edges: [
      { id: 's1', from: 'cmp', to: 'oldr', kind: 'sync', label: 'read' },
      { id: 's2', from: 'cmp', to: 'newr', kind: 'sync', label: 'read' },
      { id: 's3', from: 'cmp', to: 'ml', kind: 'async' },
      { id: 's4', from: 'ml', to: 'rc', kind: 'async', label: 'after 2 × lag' },
      { id: 's5', from: 'rc', to: 'real', kind: 'async' },
    ],
    steps: [
      {
        caption: 'Pick one cutoff time older than 2 × the CDC lag. Both sides compare only rows with `updated_at` before it.',
        active: ['cmp', 'oldr', 'newr', 's1', 's2'],
        packet: 's1',
      },
      { caption: 'The compare writes a raw mismatch list. Some keys are still in flight in the copy.', active: ['cmp', 'ml', 's3'], packet: 's3' },
      { caption: 'After the settle time, the recheck reads each listed key again on both sides.', active: ['ml', 'rc', 's4'], packet: 's4' },
      {
        caption: 'Keys that still differ are real mismatches. They go to repair from the source of truth of the current phase.',
        active: ['rc', 'real', 's5'],
        packet: 's5',
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '34.4',
  title: 'Data migration and reconciliation',
  minutes: 25,
  objectives: [
    'Design reconciliation checks for a data migration.',
    'Estimate the run time of a checksum pass from the row count and the scan rate, and select where it runs.',
    'Diagnose diverged data after a cutover from noisy evidence, select the first mitigation, and write a five-line record.',
  ],
  pretest: [
    {
      id: '34.4.p1',
      type: 'choice',
      exercise: 'predict',
      multiple: true,
      prompt: 'The row counts of `orders` match exactly on the old and the new store. Which defects can still exist? Select all that apply.',
      options: [
        {
          id: 'a',
          text: 'Rows with changed values, such as a different `status`.',
          correct: true,
          why: 'A count does not read values. Any update that the copy missed keeps the count equal.',
        },
        {
          id: 'b',
          text: 'Large text values that the copy cut to 32 KB.',
          correct: true,
          why: 'A cut value is still one row. Only a length check or a hash finds it.',
        },
        {
          id: 'c',
          text: 'One missing row and one duplicate row in the same table.',
          correct: true,
          why: 'The two errors cancel out in the count. A checksum by key range finds both.',
        },
        {
          id: 'd',
          text: 'A table with fewer rows on the new store.',
          correct: false,
          why: 'This is the one defect that the count does find.',
        },
      ],
      explanation: 'A count proves only the number of rows. Use checksums and row diffs to compare values.',
    },
    {
      id: '34.4.p2',
      type: 'choice',
      exercise: 'recall',
      prompt: 'An AWS DMS task has data validation turned on. Which tables does the validation check?',
      options: [
        {
          id: 'a',
          text: 'Only tables with a primary key or a unique index.',
          correct: true,
          why: 'DMS matches rows by key. Tables without a key are skipped, and a report can still say "validation on".',
        },
        {
          id: 'b',
          text: 'All tables in the task.',
          correct: false,
          why: 'DMS cannot pair rows without a key, so it does not validate those tables.',
        },
        {
          id: 'c',
          text: 'All tables, but only the row counts.',
          correct: false,
          why: 'Validation compares row values, not only counts. It needs a key to do so.',
        },
        {
          id: 'd',
          text: 'Only tables that have LOB columns.',
          correct: false,
          why: 'LOB columns are not the selection rule. Validation can even skip or limit the compare of large columns.',
        },
      ],
      explanation: 'Before you accept "validation passed", check the validation state of each table, including the skipped ones.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'AWS DMS moved `orders` (180M rows) with full load plus CDC. The agent completion report says: "Validation passed: row counts match on all tables."',
    },
    {
      kind: 'p',
      text: 'The first new order after the flip fails with `duplicate key value violates unique constraint "orders_pkey"`. Two weeks later, finance finds 212 invoices whose `notes` field ends at exactly 32 KB.',
    },
  ],
  segments: [
    {
      id: '34.4.s1',
      heading: 'Counts are not enough',
      blocks: [
        {
          kind: 'p',
          text: '{{term:data-reconciliation|Reconciliation}} uses four layers. (1) Counts per time bucket or key range. (2) Checksums per key range. (3) A row diff only on ranges whose checksums differ. (4) {{term:business-invariant|Business invariants}}, such as order totals per day and rows with no parent.',
        },
        { kind: 'diagram', diagramId: 'd34-recon-layers', caption: 'Each layer finds what the layer before it cannot see.' },
        {
          kind: 'p',
          text: '{{term:dms-data-validation|DMS data validation}} compares rows, but only for tables with a primary key or a unique index. It writes failures to `awsdms_validation_failures_v1`. Tables without a key need your own checksum.',
        },
        {
          kind: 'ask',
          question: 'The report says "row counts match" and the first insert fails with a duplicate key. Which check would have found this before the flip?',
          answer:
            'A schema-object check. DMS does not copy sequence values, so the new sequence starts far below the largest id. Compare `last_value` of each sequence with `max(id)` as a go/no-go check.',
        },
      ],
    },
    {
      id: '34.4.s2',
      heading: 'Checksums by key range',
      blocks: [
        {
          kind: 'p',
          text: 'For each range of 100,000 keys, compute a count and a hash of the normalized rows in key order on both sides. This is a {{term:range-checksum|checksum by key range}}. Compare the ranges, and run a {{term:drill-down-diff|drill-down diff}} only on ranges that differ.',
        },
        {
          kind: 'table',
          head: ['Range (id)', 'Old count', 'New count', 'Old hash', 'New hash', 'State'],
          rows: [
            ['0–99,999', '100,000', '100,000', '`9f2c…`', '`9f2c…`', 'match'],
            ['100,000–199,999', '100,000', '100,000', '`41ab…`', '`77d0…`', 'differs: drill down'],
            ['200,000–299,999', '99,998', '99,997', '`c3e1…`', '`0b5f…`', 'differs: drill down'],
            ['300,000–399,999', '100,000', '100,000', '`e81d…`', '`e81d…`', 'match'],
          ],
        },
        {
          kind: 'p',
          text: 'A full pass reads every row, so run it on replicas with a throttle (lesson 23.5). Repair only from the source of truth of the current phase (lesson 34.2), with an upsert by key.',
        },
      ],
    },
    {
      id: '34.4.s3',
      heading: 'Normalize and compare at a stable point',
      blocks: [
        {
          kind: 'p',
          text: 'Rows still change during the compare. Compare only rows with `updated_at` older than 2 × the CDC lag, and check each mismatch again after a {{term:settle-time|settle time}}. Use one cutoff value for both sides.',
        },
        { kind: 'diagram', diagramId: 'd34-settle', caption: 'One cutoff, then a recheck, gives a list of real mismatches.' },
        {
          kind: 'list',
          items: [
            'Timestamps: one precision, such as milliseconds, and UTC.',
            'Numbers: the contract scale, such as `numeric(12,2)` or integer cents.',
            'Text: one collation, and a rule for NULL against an empty string.',
            'JSON: sorted keys.',
            'Mapped values: old `status` codes to the new enum names.',
          ],
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'A wrong normalization gives thousands of {{term:false-mismatch|false mismatches}}. They hide the few real mismatches, and the team stops reading the report.',
        },
      ],
    },
    {
      id: '34.4.s4',
      heading: 'Check what row compares do not see',
      blocks: [
        {
          kind: 'table',
          head: ['Object', 'Copied by AWS DMS', 'Check'],
          rows: [
            ['Rows and primary keys', 'yes', 'counts, range checksums'],
            ['Secondary indexes', 'no', 'compare `pg_indexes` on both sides'],
            ['Foreign keys, check constraints', 'no', 'compare `pg_constraint`'],
            ['Sequences', 'no', '`last_value` above `max(id)` for each sequence'],
            ['Default values', 'no', 'compare `column_default` in `information_schema.columns`'],
            ['Triggers and views', 'no', 'compare `pg_trigger` and `pg_views`'],
            ['Large values in limited LOB mode', 'cut above `LobMaxSize`', 'compare `max(octet_length(col))`'],
          ],
        },
        {
          kind: 'p',
          text: '{{term:sequence-drift|Sequence drift}} breaks the first insert after the flip. {{term:lob-truncation|LOB truncation}} cuts large values with only a warning. Run all checks as {{term:continuous-reconciliation|continuous reconciliation}} during the dual run, and page on any mismatch in money columns.',
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'Mismatch exports contain full production rows with personal data. Keep them in a bucket with production access controls and a short retention, never in a shared analytics location.',
        },
      ],
    },
  ],
  worked: {
    title: 'Design the check set for `orders` and time one pass',
    problem: [
      {
        kind: 'p',
        text: 'Design the reconciliation for `orders` (180M rows) during the dual run. A test on the replica measured 250,000 rows/s per checksum worker. You can run 4 workers per side, with a 50% throttle.',
      },
    ],
    steps: [
      {
        text: 'Layers: daily counts, range checksums of 100,000 keys, a row diff on failed ranges, and invariants. Invariants: sum of `total_cents` per day, and `order_lines` with no order.',
        fade: 0,
      },
      {
        text: 'Normalization: timestamps to milliseconds in UTC, totals to integer cents, and the old `status_code` mapped to the new enum names.',
        fade: 1,
      },
      {
        text: 'Run time: 4 × 250,000 = 1M rows/s, so 180M ÷ 1M = 180 s per side. The 50% throttle doubles it: about 6 minutes. Both sides run in parallel.',
        fade: 1,
      },
      { text: 'Schedule: every hour during the dual run and the rollback window. A 6-minute pass leaves the replicas idle most of the hour.', fade: 0 },
      {
        text: 'Schema checks before the flip: each sequence above `max(id)`, every constraint and index present, and `max(octet_length(notes))` equal on both sides.',
        fade: 2,
      },
      { text: 'Alerts: any mismatch in a money column pages the on-call. Other mismatches above 0.01% open a ticket.', fade: 0 },
    ],
    result:
      'The check set compares values, not only counts, at a stable point. One pass takes about 6 minutes per hour, and the schema checks gate the flip.',
  },
  failureModes: [
    {
      title: 'Counts match, values differ',
      symptom: 'Users report cut notes on old orders, two weeks after the flip.',
      signals:
        'The count check passes. `max(octet_length(notes))` is 32,768 on the new store and 210,000 on the old store. The DMS task log has warnings about truncated LOB values. The task used limited LOB mode with the default `LobMaxSize`.',
      fix: 'Use full LOB mode or a `LobMaxSize` above the measured maximum. Re-copy the affected keys from the source of truth, and add a length check to the go/no-go list.',
    },
    {
      title: 'Sequence behind the data',
      symptom: 'Every insert fails right after the flip.',
      signals:
        'The log shows `ERROR: duplicate key value violates unique constraint "orders_pkey"` with `DETAIL: Key (id)=(1042) already exists.` `last_value` of `orders_id_seq` is far below `max(id)`.',
      fix: 'Run `setval` above the max key after the fence and before the writers move, with a gap for the rollback window. Make "each sequence above its max key" a check in the flip runbook.',
    },
    {
      title: 'False mismatches flood the report',
      symptom: 'The hourly compare of recently changed rows reports about 40,000 mismatches each time, and the team stops reading it.',
      signals: 'All mismatches are in `updated_at`, with differences under 1 ms. The old column is `timestamp(6)` and the new column is `timestamptz(3)`, so the copy rounds each value to milliseconds.',
      fix: 'Add a normalization rule for timestamp precision. Keep a separate count of real mismatches, so it stays visible.',
    },
  ],
  drill: {
    id: '34.4.d',
    type: 'defect',
    exercise: 'review',
    proofs: ['b', 'c'],
    prompt:
      'Before the flip, an agent reports that reconciliation is done. Review the completion report, the repair-and-export job, and the policy of the role that can read the export bucket. The old store is still the source of truth. Mark the defects.',
    artifact: {
      title: 'completion report, recon-export/src/job.ts, iam/analytics-readers.json',
      language: 'text',
      lines: [
        '# FILE 1: agent completion report: orders migration, reconciliation (excerpt)',
        'Status: DONE. Ready for the flip on Saturday.',
        '- DMS task orders-fwd: full load complete, CDC running, CDCLatencyTarget p99 2.1 s.',
        '- Validation passed: row counts match on all 14 tables (see counts.csv).',
        '- DMS validation: enabled; 3 tables skipped by DMS (no primary key): order_events, order_notes_archive, payment_attempts.',
        '- Range checksums (sql/range_checksum.sql) run every hour on both replicas; one pass takes about 6 min with the throttle.',
        '- Mismatches are repaired, then exported for review by recon-export (FILE 2).',
        '- Sequences: the flip runbook runs setval after the fence (orders_id_seq = max(id) + 1,000,000); rehearsed on the copy.',
        '',
        '# FILE 2: recon-export/src/job.ts (runs after each checksum pass)',
        "import { Pool } from 'pg';",
        "import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';",
        '',
        'const oldRo = new Pool({ connectionString: process.env.OLD_RO_URL }); // old replica',
        'const newDb = new Pool({ connectionString: process.env.NEW_RW_URL }); // new primary',
        'const oldRw = new Pool({ connectionString: process.env.OLD_RW_URL }); // old primary',
        'const s3 = new S3Client({});',
        '',
        'export async function run(mismatchedIds: number[], passId: string): Promise<void> {',
        "  const { rows: oldRows } = await oldRo.query('SELECT * FROM orders WHERE id = ANY($1)', [mismatchedIds]);",
        "  const { rows: newRows } = await newDb.query('SELECT * FROM orders WHERE id = ANY($1)', [mismatchedIds]);",
        '',
        '  // Repair: make both sides equal before the next pass.',
        '  for (const r of newRows) {',
        '    await oldRw.query(',
        '      `INSERT INTO orders (id, customer_id, status_code, total, notes, shipping_address, updated_at)',
        '       VALUES ($1, $2, $3, $4, $5, $6, $7)',
        '       ON CONFLICT (id) DO UPDATE SET status_code = EXCLUDED.status_code, total = EXCLUDED.total,',
        '         notes = EXCLUDED.notes, shipping_address = EXCLUDED.shipping_address, updated_at = EXCLUDED.updated_at`,',
        '      [r.id, r.customer_id, toOldStatus(r.status), r.total_cents / 100, r.notes, r.shipping_address, r.updated_at],',
        '    );',
        '  }',
        '',
        '  // Export for review by the data team.',
        '  const body = JSON.stringify({ passId, old: oldRows, new: newRows });',
        '  await s3.send(new PutObjectCommand({',
        "    Bucket: 'shop-analytics-exports',",
        '    Key: `recon/orders/${passId}.json`,',
        '    Body: body,',
        "    ServerSideEncryption: 'aws:kms',",
        '  }));',
        '}',
        '',
        '# FILE 3: iam/analytics-readers.json (existing policy; the role is used by 40 analysts)',
        '{',
        '  "Version": "2012-10-17",',
        '  "Statement": [',
        '    {',
        '      "Sid": "ReadAnalyticsExports",',
        '      "Effect": "Allow",',
        '      "Action": ["s3:GetObject", "s3:ListBucket"],',
        '      "Resource": ["arn:aws:s3:::shop-analytics-exports", "arn:aws:s3:::shop-analytics-exports/*"]',
        '    }',
        '  ]',
        '}',
      ],
    },
    defects: [
      {
        lines: [4, 5],
        title: '"Validation passed" rests on row counts, and 3 tables have no value check',
        why: 'Row counts miss changed and cut values. DMS skipped 3 tables without a primary key, so nothing compared their values. The claim "validation passed" is not supported by the evidence in the report.',
        fix: 'Report the state of each table: checksum result, DMS validation state, and failures. Add a key-range or full-table checksum for the 3 tables without a key before the flip.',
      },
      {
        lines: [16, 24, 25],
        title: 'The repair copies the copy over the source of truth',
        why: 'Before the flip, the old store is the source of truth. The job writes new-store values into the old primary, so a copy defect, such as a cut `notes` value, overwrites the correct data. It also adds a second writer to the old store.',
        fix: 'Repair from the source of truth of the current phase: read the old store and upsert into the new store by key. Remove the old-store write connection from the job.',
      },
      {
        lines: [35, 37, 52],
        title: 'Full rows with addresses go to a bucket that 40 analysts can read',
        why: 'The export holds full production rows with `shipping_address` and notes. The analytics role can read every object in `shop-analytics-exports`. SSE-KMS with the default key does not stop a principal that can call `s3:GetObject`. This is a security defect.',
        fix: 'Export only keys, column names, and hashes. Put any full rows in a migration bucket with production access controls, a dedicated KMS key, and a short lifecycle rule.',
      },
    ],
    decoys: [
      {
        lines: [6],
        why: 'An hourly schedule is correct for a 6-minute pass with a throttle. A pass every minute would overlap itself and add load to the replicas with no gain.',
      },
      {
        lines: [8],
        why: 'A `setval` after the fence, with a gap of 1,000,000 above `max(id)`, is correct. The old store takes no more inserts after the fence. The gap keeps new ids apart from the ids that the old sequence can still give after a rollback.',
      },
    ],
    explanation:
      'The report claims more than its evidence shows. The repair runs in the wrong direction for the current phase, and the export leaks personal data through an existing wide policy. Each defect needs two files to see.',
  },
  retrieval: [
    {
      id: '34.4.r1',
      type: 'drill',
      exercise: 'drill',
      proofs: ['e', 'a'],
      prompt:
        'Failure drill. At 02:10 on Saturday, three hours after the flip of `orders` to the new cluster, the reconciliation alert fires. Diagnose, mitigate, repair, and record the incident.',
      steps: [
        {
          id: 's1',
          situation: [
            {
              kind: 'artifact',
              artifact: {
                title: 'recon job log',
                language: 'log',
                lines: [
                  '2026-12-05T02:10:04Z level=warn recon pass=8812 table=orders ranges=1800 failed_ranges=412 mismatches=41300',
                  '2026-12-05T02:10:04Z level=warn recon breakdown only_updated_at=41000 max_delta_s=0.0009 only_in_old=300 only_in_new=0 value_diff=0',
                  '2026-12-05T02:10:04Z level=warn recon only_in_old created_at_min=2026-12-04T23:14:51Z created_at_max=2026-12-05T02:08:37Z',
                ],
              },
            },
            {
              kind: 'metric',
              chart: {
                title: 'orders-service p99 latency',
                unit: 'ms',
                x: ['23:00', '23:30', '00:00', '00:30', '01:00', '01:30', '02:00'],
                series: [{ label: 'p99', points: [88, 91, 86, 84, 85, 83, 87] }],
                threshold: { value: 300, label: 'SLO' },
              },
            },
            {
              kind: 'p',
              text: 'The forward CDC dashboard is green. The forward DMS task shows "Stopped", as runbook step 7 planned at 23:12. The flip ran at 23:10.',
            },
          ],
          prompt: 'What does the evidence show?',
          options: [
            {
              id: 'a',
              text: 'Two groups: 41,000 rows differ only in `updated_at` by under 1 ms, and 300 rows created after the flip exist only in the old store. The 300 rows are the real problem.',
              correct: true,
              why: 'The breakdown separates the noise from the signal. Sub-millisecond deltas are a normalization gap. Rows created after the flip in the old store mean something still writes there.',
            },
            {
              id: 'b',
              text: 'CDC lost data at the flip, so 41,300 rows are missing in the new store.',
              correct: false,
              why: 'The forward task stopped at 23:12 by design. Missing rows from the flip would have `created_at` before 23:10, but these rows were created up to 02:08, long after the stop.',
            },
            {
              id: 'c',
              text: 'The new store is slow and drops writes under load.',
              correct: false,
              why: 'The p99 is flat at about 87 ms, far under the SLO. A slow store returns errors or timeouts to clients; it does not create rows in the old store.',
            },
            {
              id: 'd',
              text: 'The 41,000 `updated_at` mismatches are the main problem: the new store holds wrong timestamps for many orders.',
              correct: false,
              why: 'The deltas are under 1 ms and all other values match. This is a gap in the compare normalization, not damage to customer data. The 300 rows are the real impact.',
            },
          ],
        },
        {
          id: 's2',
          situation: [
            {
              kind: 'artifact',
              artifact: {
                title: 'old store: pg_stat_activity (02:13) and the fence script used at 23:09',
                language: 'text',
                lines: [
                  '    usename      | application_name | client_addr |        state        |      query_start',
                  '-----------------+------------------+-------------+---------------------+------------------------',
                  ' billing_batch   | invoice-batch    | 10.0.21.14  | idle in transaction | 2026-12-05 02:08:37+00',
                  ' billing_batch   | invoice-batch    | 10.0.21.15  | active              | 2026-12-05 02:13:02+00',
                  ' migration_admin | psql             | 10.0.5.9    | active              | 2026-12-05 02:13:10+00',
                  '',
                  '-- sql/fence.sql',
                  'REVOKE INSERT, UPDATE, DELETE ON orders, order_lines FROM app_orders;',
                  "SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE usename = 'app_orders';",
                ],
              },
            },
            {
              kind: 'p',
              text: 'Reverse replication from the new store to the old store runs with `origin = none`. Its lag is 1.4 s.',
            },
          ],
          prompt: 'What is the cause of the 300 rows?',
          options: [
            {
              id: 'a',
              text: 'The fence covered only `app_orders`. The `invoice-batch` job writes as `billing_batch`, so it kept inserting orders into the old store after the flip.',
              correct: true,
              why: 'The sessions, the role, and the time range of the 300 rows all match. A fence must cover every writer role, and the inventory missed the batch job.',
            },
            {
              id: 'b',
              text: 'Reverse replication creates the rows in the old store.',
              correct: false,
              why: 'Reverse replication copies rows that exist in the new store. These 300 rows do not exist in the new store at all.',
            },
            {
              id: 'c',
              text: 'The forward DMS task ran again and duplicated rows.',
              correct: false,
              why: 'The task is stopped, and a duplicate would exist in both stores. These rows exist only in the old store.',
            },
            {
              id: 'd',
              text: 'Clock skew on the old store gives wrong `created_at` values.',
              correct: false,
              why: 'Skew would shift timestamps, not create rows. The active `invoice-batch` sessions show real inserts right now.',
            },
          ],
        },
        {
          id: 's3',
          situation: [
            {
              kind: 'p',
              text: '`invoice-batch` inserts about 100 orders per hour. Customers cannot see these orders in their account, which reads from `orders-service`.',
            },
          ],
          prompt: 'What do you do first?',
          options: [
            {
              id: 'a',
              text: 'Fence the stale writer: revoke writes for `billing_batch` and terminate its sessions. Then point `invoice-batch` at the new store.',
              correct: true,
              why: 'This stops the number of hidden orders from growing, with a small and reversible change. The repair of the 300 rows can follow.',
            },
            {
              id: 'b',
              text: 'Run the DMS full load again for `orders`.',
              correct: false,
              why: 'A full load with `DROP_AND_CREATE` drops the new table and deletes every write made in the new store since the flip. It also does not stop the stale writer.',
            },
            {
              id: 'c',
              text: 'Restart all `orders-service` tasks.',
              correct: false,
              why: 'The new service is healthy. A restart drops in-flight requests and changes nothing in the old store.',
            },
            {
              id: 'd',
              text: 'Roll back the whole cutover: set `orders.writer = old`.',
              correct: false,
              why: 'A rollback moves 100% of writes and adds a second write freeze for all users, to fix a problem in one batch job. The targeted fence stops the impact with much less risk.',
            },
          ],
        },
        {
          id: 's4',
          situation: [
            {
              kind: 'artifact',
              artifact: {
                title: 'collision check on the new store (02:21)',
                language: 'text',
                lines: [
                  'orders_new=> SELECT count(*) AS taken FROM old_only_orders o JOIN orders n USING (id);',
                  ' taken',
                  '-------',
                  '     0',
                  "orders_new=> SELECT count(*) FROM old_only_order_lines;  -- lines of the 300 orders",
                  ' count',
                  '-------',
                  '  1140',
                ],
              },
            },
            {
              kind: 'p',
              text: 'The 300 orders and their lines are staged on the new store in `old_only_orders` and `old_only_order_lines`. At the flip, the new sequence was set to `max(id) + 1,000,000`, and the old sequence gives ids inside that gap. Reverse replication (new to old, `origin = none`) runs. When a subscription applies an insert for a key that already exists, PostgreSQL stops the apply with an error until someone removes the conflict.',
            },
          ],
          prompt: 'How do you repair the 300 orders?',
          options: [
            {
              id: 'a',
              text: 'Delete the 300 orders and their 1,140 lines from the old store. Then insert them from the staging tables into the new store with their original ids. Rerun the checksum on those ranges.',
              correct: true,
              why: 'The new store is the source of truth now, so it must receive the rows. No id is taken, so the original ids stay valid for the invoices. The delete comes first, so reverse replication copies the rows back with no duplicate key error.',
            },
            {
              id: 'b',
              text: 'Upsert the 300 orders and their lines into the new store, and keep them in the old store too.',
              correct: false,
              why: 'Reverse replication sends each new row back to the old store, where the key already exists. The apply fails with a duplicate key error, reverse replication stops, and the rollback path breaks.',
            },
            {
              id: 'c',
              text: 'Delete the 300 rows from the old store and do not copy them, because the old store is not the source of truth.',
              correct: false,
              why: 'These are real customer orders. Deleting them without a copy loses data that exists nowhere else.',
            },
            {
              id: 'd',
              text: 'Insert the 300 orders in the new store with new ids from the new sequence.',
              correct: false,
              why: 'No id collides, so new ids are not needed. New ids would break the invoices that already reference the original order ids.',
            },
          ],
        },
        {
          id: 's5',
          situation: [
            {
              kind: 'p',
              text: 'The stale writer is fenced, the 300 orders are in the new store, and a normalization rule now rounds `updated_at` to milliseconds. The next pass shows 0 mismatches. Write the short record.',
            },
          ],
          prompt: 'Which five-line record is correct?',
          options: [
            {
              id: 'a',
              text: 'Impact: 300 orders from `invoice-batch` were not visible for up to 3 h. Cause: the fence covered only `app_orders`. Detection: the reconciliation alert at 02:10, 3 h after the flip. Fix: fence, re-point, move the 300 orders. Actions: build the fence role list from the table grants, and check for zero writer sessions after the fence.',
              correct: true,
              why: 'Each line states facts with numbers, and the actions change the system so that the same gap cannot repeat.',
            },
            {
              id: 'b',
              text: 'Impact: some orders were missing. Cause: the on-call engineer forgot `invoice-batch`. Fix: fixed. Actions: be more careful during cutovers.',
              correct: false,
              why: 'It blames a person, has no numbers, and its action depends on attention, not on a change to the system.',
            },
            {
              id: 'c',
              text: 'Impact: 41,300 mismatches. Cause: CDC lost data at the flip. Fix: data repaired. Actions: run a full load after each flip.',
              correct: false,
              why: 'The cause is wrong, and the impact counts noise as damage. The action would destroy new writes at every flip.',
            },
            {
              id: 'd',
              text: 'Impact: none, because reconciliation found the problem. Cause: a batch job. Fix: repaired. Actions: none.',
              correct: false,
              why: 'Customers could not see 300 orders for hours, which is real impact. A record with no action item lets the gap repeat.',
            },
          ],
        },
      ],
      debrief: [
        'The breakdown in the recon log separated 41,000 false mismatches from 300 real ones. Without it, the noise hid the incident.',
        'The forward CDC task and the new store were false leads: one stopped by design, and the other was healthy.',
        'The first action fenced the stale writer, a small and targeted mitigation. A full load or a rollback would have caused more damage.',
        'The repair moved the rows into the new source of truth after a collision check. The sequence gap made the original ids safe, and the delete on the old store kept reverse replication running.',
      ],
      explanation:
        'Diverged data after a cutover usually means a second writer or a copy gap. Separate noise from real mismatches, find the writer, fence it, then repair from the evidence.',
    },
    {
      id: '34.4.r2',
      type: 'defect',
      exercise: 'defect',
      proofs: ['b'],
      prompt:
        'Review the checksum SQL for `orders`. The table has the columns id, customer_id, status, total, notes, shipping_address, created_at, and updated_at. All columns except notes and shipping_address are NOT NULL. The runner sets TimeZone to UTC on both replicas and binds one `:cutoff` for both sides. Mark any defect, or approve.',
      artifact: {
        title: 'sql/range_checksum.sql (runs on the replica of each side)',
        language: 'sql',
        lines: [
          '-- Old side: status_code is mapped to the new enum names; total is numeric(12,2); created_at is timestamptz.',
          'SELECT count(*) AS row_count,',
          "       md5(string_agg(concat_ws('|',",
          '         id, customer_id,',
          "         CASE status_code WHEN 1 THEN 'pending' WHEN 2 THEN 'paid' WHEN 3 THEN 'shipped'",
          "                          WHEN 4 THEN 'cancelled' ELSE 'unknown:' || status_code END,",
          '         (total * 100)::bigint,',
          "         coalesce(md5(notes), '<null>'),",
          "         coalesce(md5(shipping_address), '<null>'),",
          "         to_char(created_at, 'YYYY-MM-DD\"T\"HH24:MI:SS.MS')",
          "       ), E'\\n' ORDER BY id)) AS range_hash",
          'FROM orders',
          'WHERE id >= :lo AND id < :hi AND updated_at < :cutoff;',
          '',
          '-- New side: status is an enum; total_cents is bigint; created_at is timestamptz.',
          'SELECT count(*) AS row_count,',
          "       md5(string_agg(concat_ws('|',",
          '         id, customer_id,',
          '         status::text,',
          '         total_cents,',
          "         coalesce(md5(notes), '<null>'),",
          "         coalesce(md5(shipping_address), '<null>'),",
          "         to_char(created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD\"T\"HH24:MI:SS.MS')",
          "       ), E'\\n' ORDER BY id)) AS range_hash",
          'FROM orders',
          'WHERE id >= :lo AND id < :hi AND updated_at < :cutoff;',
        ],
      },
      defects: [],
      explanation:
        'Approve. Both sides build the same canonical text: the status map, cents as integers, and milliseconds in UTC. `ORDER BY id` inside `string_agg` makes the hash stable. The nullable columns use `coalesce`, so `concat_ws` cannot drop a NULL and shift the fields. `md5` is fine here, because it detects change and does not protect secrets. `updated_at` is used only for the shared cutoff, and its precision differs by design.',
    },
    {
      id: '34.4.r3',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'A checksum pass must read `order_lines` (600M rows) on each side. A test measured 200,000 rows/s per worker on the replica. You run 6 workers per side in parallel, with a 50% throttle. About how many minutes does one pass take?',
      unit: 'minutes',
      answer: 17,
      tolerance: { kind: 'ratio', factor: 2 },
      steps: [
        'Scan rate per side: 6 × 200,000 = 1.2M rows/s.',
        'Unthrottled time: 600M ÷ 1.2M = 500 s.',
        'With a 50% throttle: 1,000 s ≈ 17 minutes. Both sides run at the same time.',
      ],
      explanation:
        'Use a measured scan rate from the real replica, not a guess. The pass time sets the schedule: a 17-minute pass fits an hourly schedule, not a 5-minute one.',
    },
    {
      id: '34.4.r4',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c'],
      justify: true,
      prompt:
        'Range checksums must run every hour during a 4-week dual run. Each pass reads every row of 180M orders on both sides. Where should the checks run? Give the reason.',
      options: [
        {
          id: 'a',
          text: 'On a read replica of each store, with a throttle and one shared cutoff time.',
          correct: true,
          why: 'Replicas carry the full scan with no effect on the write path. The throttle protects their read traffic, and the shared cutoff makes both sides compare the same moment.',
        },
        {
          id: 'b',
          text: 'On both primaries, so that the data is current.',
          correct: false,
          why: 'A full scan every hour competes with production writes for I/O and buffer cache. The cutoff rule already gives a stable point, so replica lag is not a problem.',
        },
        {
          id: 'c',
          text: 'On a snapshot restore of each store, once per night.',
          correct: false,
          why: 'Two restores at different times compare different moments, and a nightly run finds a defect up to 24 hours late. Restores also add hours of setup per run.',
        },
        {
          id: 'd',
          text: 'Only in the DMS task, with data validation on.',
          correct: false,
          why: 'DMS validation skips tables without a key and does not check sequences, indexes, or invariants. It is one input, not the whole check set.',
        },
      ],
      explanation:
        'Put the scan where its load does no harm, and make both sides compare the same moment. The check must also run often enough to find a defect before it spreads.',
    },
    {
      id: '34.4.r5',
      type: 'choice',
      exercise: 'recall',
      proofs: ['b', 'e'],
      prompt:
        'The first insert after a flip fails with `duplicate key value violates unique constraint "orders_pkey"`. The copy used AWS DMS. What is the cause, and which check prevents it?',
      options: [
        {
          id: 'a',
          text: 'DMS does not copy sequence values. Check that each sequence is above `max(id)` as a go/no-go item, and run `setval` before the flip.',
          correct: true,
          why: 'The new sequence starts at its initial value while the copied rows use high ids. The first `nextval` returns an id that already exists.',
        },
        {
          id: 'b',
          text: 'The client retried the insert. Add an idempotency key.',
          correct: false,
          why: 'A retry error repeats one request. Here every new insert fails, which points at the key generator, not at the client.',
        },
        {
          id: 'c',
          text: 'DMS created duplicate rows. Run the full load again.',
          correct: false,
          why: 'The primary key prevents duplicate rows. A full load again would also delete writes made since the flip.',
        },
        {
          id: 'd',
          text: 'The unique index is corrupt. Run `REINDEX`.',
          correct: false,
          why: 'The index works: it correctly rejects an id that exists. The sequence gives the wrong id.',
        },
      ],
      explanation:
        'Row compares do not see schema objects. Sequences, indexes, constraints, defaults, and triggers need their own checks before the flip.',
    },
  ],
  checklist: [
    'Does the check set go past counts to range checksums, row diffs, and business invariants?',
    'Does the compare use one cutoff older than 2 × the lag, and recheck mismatches after a settle time?',
    'Are sequences, constraints, indexes, and large-value lengths checked before the flip?',
    'Does each repair copy from the source of truth of the current phase?',
    'Does the mismatch output stay under production access controls?',
  ],
  glossary: [
    'data-reconciliation',
    'range-checksum',
    'drill-down-diff',
    'business-invariant',
    'settle-time',
    'false-mismatch',
    'dms-data-validation',
    'lob-truncation',
    'sequence-drift',
    'continuous-reconciliation',
  ],
};
