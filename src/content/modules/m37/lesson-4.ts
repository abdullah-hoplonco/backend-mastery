import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'production-size-rehearsal',
    term: 'Production-size rehearsal',
    definition:
      'A migration test run on a copy with production row counts, row widths, indexes, and instance classes. Its measured rates are the input for the cutover estimate. A small staging run is not.',
  },
  {
    id: 'catch-up-time',
    term: 'Catch-up time',
    definition:
      'The time a CDC task needs to apply the changes that piled up during the full load. It equals the cached changes divided by the apply rate minus the arrival rate.',
  },
  {
    id: 'dms-cached-changes',
    term: 'Cached changes (DMS)',
    definition:
      'The changes to a table that DMS collects while it loads that table. DMS applies them after the full load of the table ends, before it moves to ongoing replication.',
    aws: 'AWS DMS full-load-and-cdc task',
  },
  {
    id: 'slot-lag',
    term: 'Slot lag',
    definition:
      'The amount of WAL that a replication slot keeps because its consumer has not confirmed it. A stopped or slow CDC task makes it grow until somebody drops the slot.',
    aws: 'Aurora PostgreSQL CloudWatch OldestReplicationSlotLag, TransactionLogsDiskUsage',
  },
  {
    id: 'dual-run-cost',
    term: 'Dual-run cost',
    definition:
      'The cost of every resource that runs only because of a migration. It includes the new database before it takes load, the CDC instances in both directions, and comparators. It also includes the old system until its retirement date.',
  },
  {
    id: 'change-decision',
    term: 'Change (decision)',
    definition:
      'A review result between go and no-go. The plan can pass after named fixes, each with an owner. The reviewer checks the fixes, not the whole plan again.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd37-4-rehearsal-gap',
    title: 'Why a staging run does not scale to production',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'st', kind: 'note', label: 'staging run', sub: '10 M × 0.4 KB', col: 0, row: 0 },
      { id: 'd1', kind: 'note', label: 'small rows', sub: 'no target index', col: 1, row: 0 },
      { id: 'lin', kind: 'note', label: '4.2 h', sub: 'linear guess', col: 2, row: 0 },
      { id: 'pr', kind: 'note', label: 'prod-size copy', sub: '420 M × 1.5 KB', col: 0, row: 1 },
      { id: 'd2', kind: 'note', label: 'wide rows', sub: 'indexed target', col: 1, row: 1 },
      { id: 'me', kind: 'note', label: '16.7 h', sub: '7,000 rows/s', col: 2, row: 1 },
    ],
    edges: [
      { id: 'a1', from: 'st', to: 'd1', kind: 'link' },
      { id: 'a2', from: 'd1', to: 'lin', kind: 'link', label: '× 42' },
      { id: 'b1', from: 'pr', to: 'd2', kind: 'link' },
      { id: 'b2', from: 'd2', to: 'me', kind: 'link', label: 'measured' },
    ],
    steps: [
      { caption: 'Staging loaded 10 M small rows in 6 minutes into tables with no secondary indexes: about 27,800 rows/s.', active: ['st', 'd1', 'a1'] },
      {
        caption: 'Scaling by row count gives 42 × 6 min, about 4.2 hours. The rate depends on row width and target indexes, so this is not evidence.',
        active: ['d1', 'lin'],
        failed: ['a2'],
      },
      {
        caption: 'The production-size copy has 1.5 KB rows and an indexed target. It loads at 7,000 rows/s, so the full load takes about 16.7 hours.',
        active: ['pr', 'd2', 'me', 'b1', 'b2'],
        packet: 'b2',
      },
    ],
  },
  {
    id: 'd37-4-catch-up',
    title: 'Full load, cached changes, and catch-up',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'src', kind: 'datastore', label: 'records-prod', sub: '120 changes/s', col: 0, row: 0 },
      { id: 'fl', kind: 'process', label: 'full load', sub: '7,000 rows/s', col: 1, row: 0 },
      { id: 'tgt', kind: 'datastore', label: 'billing-prod', sub: 'target', col: 3, row: 0 },
      { id: 'cc', kind: 'queue', label: 'cached changes', sub: '7.2 M', col: 1, row: 1 },
      { id: 'ap', kind: 'process', label: 'apply', sub: '2,000/s', col: 2, row: 1 },
      { id: 'lag', kind: 'note', label: 'lag near 0', sub: 'after ≈ 1.1 h', col: 3, row: 1 },
    ],
    edges: [
      { id: 'e1', from: 'src', to: 'fl', kind: 'sync', label: 'read rows' },
      { id: 'e2', from: 'fl', to: 'tgt', kind: 'sync', label: 'insert' },
      { id: 'e3', from: 'src', to: 'cc', kind: 'async', label: 'CDC' },
      { id: 'e4', from: 'cc', to: 'ap', kind: 'async' },
      { id: 'e5', from: 'ap', to: 'tgt', kind: 'sync', label: 'apply' },
    ],
    steps: [
      { caption: 'The full load copies 420 M rows at 7,000 rows/s. It takes about 60,000 s.', active: ['src', 'fl', 'tgt', 'e1', 'e2'], packet: 'e2' },
      {
        caption: 'During the load, the source keeps changing at 120 changes/s. DMS caches them: 120 × 60,000 = 7.2 M changes.',
        active: ['src', 'cc', 'e3'],
        packet: 'e3',
      },
      {
        caption: 'After the load, DMS applies at 2,000 changes/s while 120/s still arrive. The net catch-up rate is 1,880/s.',
        active: ['cc', 'ap', 'tgt', 'e4', 'e5'],
        packet: 'e5',
      },
      { caption: 'Catch-up takes 7.2 M ÷ 1,880 ≈ 3,830 s, about 1.1 hours. Then the lag stays near 0.', active: ['lag', 'tgt'] },
    ],
  },
  {
    id: 'd37-4-slot-growth',
    title: 'WAL growth behind a stopped CDC task',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'w', kind: 'datastore', label: 'Aurora writer', sub: 'slot dms_billing', col: 0, row: 0 },
      { id: 'wal', kind: 'note', label: 'WAL kept', sub: '+7 GB per hour', col: 0, row: 1 },
      { id: 't', kind: 'process', label: 'DMS task', sub: 'stopped Fri 22:00', col: 2, row: 0 },
      { id: 'al', kind: 'note', label: 'alert + owner', sub: 'slot lag > 20 GB', col: 2, row: 1 },
    ],
    edges: [
      { id: 'c', from: 'w', to: 't', kind: 'async', label: 'CDC' },
      { id: 'k', from: 'w', to: 'wal', kind: 'link' },
      { id: 'x', from: 'al', to: 'wal', kind: 'link', label: 'watches' },
    ],
    steps: [
      { caption: 'The DMS task reads changes through a logical replication slot on the writer. The slot records how far the task has confirmed.', active: ['w', 't', 'c'], packet: 'c' },
      { caption: 'The task fails on Friday night and stays stopped. The slot stays, and nobody confirms new positions.', active: ['w', 't'], failed: ['c'] },
      {
        caption: 'The writer keeps all WAL after the last confirmed position, for every table in the cluster. At 2 MB/s that is about 7 GB per hour.',
        active: ['w', 'wal', 'k'],
        failed: ['wal'],
      },
      { caption: 'An alert on slot lag pages an owner. The owner restarts the task or drops the slot by the runbook.', active: ['al', 'wal', 'x'] },
    ],
  },
  {
    id: 'd37-4-gate',
    title: 'Go/no-go criteria into one gate',
    cols: 3,
    rows: 5,
    nodes: [
      { id: 'c1', kind: 'note', label: 'CDC lag < 5 s', sub: '30 min, CloudWatch', col: 0, row: 0 },
      { id: 'c2', kind: 'note', label: 'checksum diff 0', sub: 'per key range', col: 0, row: 1 },
      { id: 'c3', kind: 'note', label: 'index parity', sub: 'pg_indexes match', col: 0, row: 2 },
      { id: 'c4', kind: 'note', label: 'PDF read 100/100', sub: 'billing-svc role', col: 0, row: 3 },
      { id: 'c5', kind: 'note', label: 'reverse running', sub: 'from flip slot', col: 0, row: 4 },
      { id: 'g', kind: 'process', label: 'cutover gate', sub: 'go / no-go', col: 2, row: 2 },
    ],
    edges: [
      { id: 'l1', from: 'c1', to: 'g', kind: 'link' },
      { id: 'l2', from: 'c2', to: 'g', kind: 'link' },
      { id: 'l3', from: 'c3', to: 'g', kind: 'link' },
      { id: 'l4', from: 'c4', to: 'g', kind: 'link' },
      { id: 'l5', from: 'c5', to: 'g', kind: 'link' },
    ],
    steps: [
      { caption: 'Each criterion has a number, a source of evidence, and an owner who reads it at the gate.', active: ['c1', 'c2', 'c3', 'c4', 'c5'] },
      { caption: 'All five criteria feed one gate. The decision owner says go only when every criterion passes.', active: ['g', 'l1', 'l2', 'l3', 'l4', 'l5'] },
      { caption: 'One failed criterion means no-go for this window. For example, a PDF read that fails stops the flip.', active: ['c4', 'g'], failed: ['l4'] },
    ],
  },
];

export const lesson: Lesson = {
  id: '37.4',
  title: 'Decide: monolith migration plan',
  minutes: 24,
  objectives: [
    'Estimate the backfill duration and the dual-run cost, and write a go, no-go, or change decision with evidence.',
    'Find the rehearsal assumption that breaks at production volume.',
    'Write numeric go/no-go criteria for the cutover from the estimates.',
  ],
  pretest: [
    {
      id: '37.4.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A DMS CDC task on an Aurora PostgreSQL writer fails at 22:00 on Friday and stays stopped. Nobody drops its replication slot. What happens until Monday?',
      options: [
        {
          id: 'a',
          text: 'The writer keeps all WAL after the last confirmed position, for the whole cluster, so storage and its bill grow all weekend.',
          correct: true,
          why: 'A slot holds WAL until its consumer confirms it. WAL covers every table, not only the migrated ones.',
        },
        {
          id: 'b',
          text: 'Nothing: the slot expires after one hour without a consumer.',
          correct: false,
          why: 'Logical slots do not expire. They stay until somebody drops them or a configured WAL limit invalidates them.',
        },
        {
          id: 'c',
          text: 'The writer keeps only the WAL of the billing tables.',
          correct: false,
          why: 'WAL is one stream for the whole cluster. The slot keeps all of it, whatever the task subscribes to.',
        },
        {
          id: 'd',
          text: 'DMS buffers the changes on the replication instance, so the database is not affected.',
          correct: false,
          why: 'A stopped task reads nothing. The changes stay in WAL on the source writer.',
        },
      ],
      explanation:
        'A stopped CDC task is not harmless. Watch slot lag, and give the slot an owner and a drop step in the runbook.',
    },
    {
      id: '37.4.p2',
      type: 'choice',
      exercise: 'review',
      prompt:
        'Staging loaded 10 M rows in 6 minutes. Production has 420 M rows. The agent multiplies 42 × 6 minutes and writes "the full load takes 4.2 hours". What is the main problem with this estimate?',
      options: [
        {
          id: 'a',
          text: 'The load rate depends on row width, target indexes, and source load, so a small staging run does not give the production rate.',
          correct: true,
          why: 'Wider rows and an indexed target lower the rows per second. Only a production-size rehearsal measures the real rate.',
        },
        {
          id: 'b',
          text: 'The multiplication is wrong: 42 × 6 minutes is about 2 hours.',
          correct: false,
          why: '42 × 6 = 252 minutes, about 4.2 hours. The arithmetic is right; the input rate is wrong.',
        },
        {
          id: 'c',
          text: 'Nothing: DMS load time scales linearly with row count.',
          correct: false,
          why: 'It scales with bytes and index work, not with row count alone. This is the assumption that breaks.',
        },
        {
          id: 'd',
          text: 'Production loads faster, because the production instances are larger.',
          correct: false,
          why: 'Larger instances can help, but wider rows and indexes usually dominate. Only a measurement on a production-size copy tells you.',
        },
      ],
      explanation:
        'An estimate is as good as its measured input. Ask where each rate comes from and what the test data looked like.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'The agent decision note for the billing cutover says: "Go. Full load takes 4 hours. Staging loaded 10 M rows in 6 minutes. Dual-run cost is negligible." The cutover is planned for Saturday at 06:00.',
    },
    {
      kind: 'p',
      text: 'A rehearsal on a production-size copy (420 M rows, 1.5 KB average row) loads 7,000 rows/s. The source writes 120 changes/s on average and 300 at peak. DMS applies 2,000 changes/s. You must give the decision, with numbers.',
    },
  ],
  segments: [
    {
      id: '37.4.s1',
      heading: 'Rehearsal at production volume',
      blocks: [
        {
          kind: 'p',
          text: 'A staging run with few, small rows hides the real rate. Row width, LOB columns, indexes on the target, and load on the source all change it. Use the rate from a {{term:production-size-rehearsal|production-size rehearsal}} on a {{term:production-volume-copy|production-volume copy}}.',
        },
        { kind: 'diagram', diagramId: 'd37-4-rehearsal-gap', caption: 'The same tool with two inputs gives durations of 4.2 hours and 16.7 hours.' },
        {
          kind: 'ask',
          question: 'The staging rate was 27,800 rows/s, and the production copy gives 7,000 rows/s. Name two causes.',
          answer:
            'The production rows are almost four times wider: 1.5 KB against 0.4 KB. The production target has its indexes, so each insert also updates them. Source load and LOB columns can lower the rate further.',
        },
      ],
    },
    {
      id: '37.4.s2',
      heading: 'Full load and catch-up',
      blocks: [
        {
          kind: 'p',
          text: 'DMS keeps the {{term:dms-cached-changes|cached changes}} of a table during its full load, and applies them after the load. The {{term:catch-up-time|catch-up time}} is the backlog divided by the net rate.',
        },
        { kind: 'diagram', diagramId: 'd37-4-catch-up', caption: 'Step through the load, the cached changes, and the catch-up.' },
        {
          kind: 'list',
          ordered: true,
          items: [
            'Full load time = rows ÷ measured load rate.',
            'Cached changes = arrival rate × full load time.',
            'Catch-up rate = apply rate − arrival rate.',
            'Catch-up time = cached changes ÷ catch-up rate.',
          ],
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'If the arrival rate during the load is close to the apply rate, the catch-up never ends. Check the peak arrival rate, not only the average, against the apply rate.',
        },
      ],
    },
    {
      id: '37.4.s3',
      heading: 'Replication slot and WAL growth',
      blocks: [
        {
          kind: 'p',
          text: 'The {{term:replication-slot|replication slot}} keeps WAL on the writer while the task is behind or stopped. This is {{term:slot-lag|slot lag}}. It covers the WAL of the whole cluster, so the busy tables that you do not migrate make it grow too.',
        },
        { kind: 'diagram', diagramId: 'd37-4-slot-growth', caption: 'A stopped task keeps the slot, and the slot keeps the WAL.' },
        {
          kind: 'artifact',
          artifact: {
            title: 'Slot lag query (PostgreSQL 16+)',
            language: 'sql',
            lines: [
              'SELECT slot_name, active,',
              '       pg_size_pretty(pg_wal_lsn_diff(pg_current_wal_lsn(), confirmed_flush_lsn)) AS slot_lag',
              'FROM pg_replication_slots',
              "WHERE slot_type = 'logical';",
            ],
          },
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'On RDS for PostgreSQL, a stopped slot can fill the disk and stop all writes. On Aurora, storage grows and the bill grows. Alert on `OldestReplicationSlotLag`, and give the slot an owner.',
        },
      ],
    },
    {
      id: '37.4.s4',
      heading: 'Dual-run cost',
      blocks: [
        {
          kind: 'p',
          text: 'The {{term:dual-run-cost|dual-run cost}} counts every resource that runs only because of the migration. The {{term:dual-run|dual run}} lasts from the first copy to the {{term:retirement-date|retirement date}} of the old system.',
        },
        {
          kind: 'table',
          head: ['Resource', 'Runs during', 'Per month (us-east-1 example)'],
          rows: [
            ['New Aurora cluster, 2 × db.r7g.2xlarge', 'Shadow, canary, rollback window', '≈ $1,610'],
            ['DMS instance: forward, then reverse task', 'All three phases', '≈ $510'],
            ['billing-svc nodes before they take all traffic, 3 × m7i.2xlarge', 'All three phases', '≈ $880'],
            ['New Aurora storage, 630 GB', 'All three phases', '≈ $63'],
            ['Comparator logs', 'Shadow and canary', '≈ $300'],
            ['Old cluster after the flip', 'Until the retirement date', 'Its full current cost'],
          ],
        },
        {
          kind: 'p',
          text: 'Check the last row in every plan. A dual run without a retirement date has no end, so its cost has no end.',
        },
      ],
    },
    {
      id: '37.4.s5',
      heading: 'Go, no-go, or change',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:change-decision|change decision}} means that the plan can pass after named fixes. Each go/no-go criterion has a number, a source of evidence, and an owner. A criterion without a number is an opinion.',
        },
        { kind: 'diagram', diagramId: 'd37-4-gate', caption: 'Five criteria, one gate, one decision owner.' },
        {
          kind: 'ask',
          question: 'Why is "CDC lag is low" not a usable criterion?',
          answer:
            'It has no number, no duration, and no source. Lag can dip to 0 for a second during a spike. Write "CDC lag below 5 s for 30 minutes on `CDCLatencyTarget`, read by the migration owner".',
        },
      ],
    },
  ],
  worked: {
    title: 'Estimate the window and the dual-run cost, then decide',
    problem: [
      {
        kind: 'p',
        text: 'Use the rehearsal numbers from the scenario. The plan has 2 weeks of shadow reads, 2 weeks of read canary, and a 2-week rollback window. Estimate the backfill window and the dual-run cost, and write the decision.',
      },
    ],
    steps: [
      { text: 'Full load: 420 M ÷ 7,000 rows/s = 60,000 s ≈ 16.7 hours.', fade: 1 },
      {
        text: 'Changes during the load: 120/s × 60,000 s = 7.2 M. Catch-up at 2,000 − 120 = 1,880/s: 7.2 M ÷ 1,880 ≈ 3,830 s ≈ 1.1 hours. Total ≈ 18 hours, not 4.',
        fade: 1,
      },
      {
        text: 'The broken assumption: staging rows were 0.4 KB, and the staging target had no indexes. A linear scale from staging is not evidence.',
        fade: 0,
      },
      { text: 'Dual-run months: 2 weeks shadow + 2 weeks canary + 2 weeks rollback window ≈ 1.5 months.', fade: 0 },
      {
        text: 'Cost per month: new Aurora 2 × $1.10 × 730 ≈ $1,610; DMS $0.70 × 730 ≈ $510; three nodes ≈ $880; storage 630 GB × $0.10 ≈ $63; comparator logs $300. Total ≈ $3,360 per month, about $5,000 for the migration.',
        fade: 2,
      },
      {
        text: 'Decide "change": fix the five 37.3 defects, start an 18-hour load that ends before the window, and set numeric go/no-go criteria. Set a retirement date for the old cluster, with an owner.',
        fade: 0,
      },
    ],
    result:
      'The load takes about 18 hours, not 4, so a Saturday 01:00 start misses the 06:00 window. The dual run costs about $5,000, which is small but not zero. The decision is "change" with named fixes and criteria.',
  },
  failureModes: [
    {
      title: 'The load overruns the window',
      symptom: 'At the planned cutover time, the copy is far from complete, and the team must cancel or improvise.',
      signals:
        'At 06:00 the DMS console shows the full load at 38% of tables. `FullLoadThroughputRowsTarget` is about 7,000 rows/s, the same as the rehearsal on the production-size copy.',
      fix: 'Take the estimate from a production-size rehearsal, with the catch-up included. Set the cutover after the load and the catch-up end, with margin.',
    },
    {
      title: 'WAL growth behind a stopped task',
      symptom: 'The storage line of the source cluster grows all weekend after a failed rehearsal task.',
      signals:
        'The task fails on a LOB error on Friday night. By Monday, `OldestReplicationSlotLag` shows about 400 GB, and `TransactionLogsDiskUsage` rises at a constant slope.',
      fix: 'Add an alert on slot lag, a runbook step to drop the slot when the task is abandoned, and an owner for the slot.',
    },
    {
      title: 'A dual run that never ends',
      symptom: 'The migration is done, but its cost stays on the bill for months.',
      signals:
        'Five months after the flip, the old Aurora cluster still runs at $1,600 per month. `DatabaseConnections` is 0 for 30 days.',
      fix: 'Put a retirement date with an owner in the decision. Tag every migration resource so the cost report shows the dual run.',
    },
  ],
  drill: {
    id: '37.4.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'd', 'c'],
    prompt:
      'Review the agent "go" note, its cost sheet, and the rehearsal summary. Mark the lines with a defect in the estimate, the cost, or the data protection.',
    artifact: {
      title: 'billing-migration/DECISION.md (agent)',
      language: 'markdown',
      lines: [
        '# Decision note: billing cutover readiness',
        'Decision: GO for Saturday 2026-12-12, 06:00 UTC.',
        '## Evidence',
        '- Staging rehearsal loaded 10 M invoices in 6 minutes (27,800 rows/s).',
        '- Production has 420 M rows: 42 x 6 min = 252 min. The full load takes about 4 hours.',
        '- Schedule: start the full load on Saturday at 01:00; cut over at 06:00 after the load.',
        '- The full load and CDC read from the records-prod writer, because logical replication slots exist only on the Aurora writer.',
        '## Dual-run cost (cost-sheet.csv)',
        '| Item | Months | Per month | Total |',
        '|---|---|---|---|',
        '| billing-prod Aurora, 2 x db.r7g.2xlarge | 1.5 | $1,610 | $2,415 |',
        '| billing-prod Aurora storage, 630 GB | 1.5 | $63 | $95 |',
        '| DMS instance, forward task (shadow + canary) | 1.0 | $510 | $510 |',
        '| billing-svc nodes, 3 x m7i.2xlarge | 1.5 | $880 | $1,320 |',
        '| Comparator logs | 1.0 | $300 | $300 |',
        '| Total | | | $4,640 (negligible) |',
        '## Rehearsal summary (rehearsal-2026-11-24.md)',
        '- Source: snapshot rds:records-prod-2026-11-23, restored as records-rehearsal in the staging account.',
        '- Data: full invoices, customers, and addresses tables, unmasked, to keep row widths realistic.',
        '- Access: the staging developers role (all engineers) has rds-db:connect and SELECT, for debugging.',
        '- Result: 7,000 rows/s on the production-size copy. CDC apply: 2,000 changes/s.',
        '- Teardown: the cluster stays up until after cutover for more rehearsals.',
      ],
    },
    defects: [
      {
        lines: [5, 6],
        title: 'The duration scales the staging run and leaves out the catch-up',
        why: 'The note scales 6 minutes by 42. Its own rehearsal summary measured 7,000 rows/s on a production-size copy: 420 M ÷ 7,000 ≈ 16.7 hours, plus about 1.1 hours of catch-up. A 01:00 start cannot finish by 06:00.',
        fix: 'Use the production-size rate. Start the load about a day before the window, and add the catch-up and a margin to the schedule.',
      },
      {
        lines: [13, 16],
        title: 'The cost sheet leaves out the reverse task in the rollback window',
        why: 'The DMS instance is counted only for the forward task. The migration plan needs a reverse task during the 2-week rollback window, so the instance runs 1.5 months, not 1.0. This line is about $255 short, and the old cluster after the flip is missing too. The total is not "negligible".',
        fix: 'Count every resource until the end of the rollback window and until the retirement date of the old cluster. Add the old cluster after the flip.',
      },
      {
        lines: [18, 19, 20, 22],
        title: 'Production customer data sits in staging, readable by every engineer',
        why: 'The rehearsal copy holds unmasked customer names and addresses, which is personal data. It lives in the staging account, where the developers role can read it, and it stays up for weeks. Staging controls are not production controls.',
        fix: 'Run the rehearsal in the production account under production access controls, or mask personal fields with the same widths. Delete the copy after the rehearsal, and record the access.',
      },
    ],
    decoys: [
      {
        lines: [7],
        why: 'Logical replication slots exist only on the Aurora writer, so DMS CDC must read from the writer. Readers cannot host a logical slot. This line is correct.',
      },
    ],
    explanation:
      'The note quotes its own evidence and then ignores it: the rehearsal rate is in the summary. The cost sheet stops the DMS line where the plan still needs it. The rehearsal moved personal data to a weaker account.',
  },
  retrieval: [
    {
      id: '37.4.r1',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d', 'a'],
      prompt:
        'A production-size rehearsal loads 420 M rows at 7,000 rows/s. The source writes 120 changes/s during the load. DMS applies 2,000 changes/s. How many hours do the full load and the catch-up take together?',
      unit: 'hours',
      answer: 18,
      tolerance: { kind: 'ratio', factor: 2 },
      steps: [
        'Full load: 420,000,000 ÷ 7,000 = 60,000 s ≈ 16.7 hours.',
        'Cached changes: 120 × 60,000 = 7.2 M.',
        'Catch-up: 7.2 M ÷ (2,000 − 120) ≈ 3,830 s ≈ 1.1 hours.',
        'Total ≈ 17.8 hours, about 18 hours.',
      ],
      explanation:
        'The catch-up adds about 6% here. With a higher arrival rate it can add hours, so always compute it.',
    },
    {
      id: '37.4.r2',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c'],
      justify: true,
      prompt:
        'The billing cutover plan has five open review defects. Its 18-hour load must fit in a 5-hour schedule, and the dual run costs about $5,000. The business wants the move this quarter. Which decision do you give? Write your reason.',
      options: [
        {
          id: 'a',
          text: 'Change: name the fixes with owners, reschedule the load, set numeric go/no-go criteria, and re-check only those items.',
          correct: true,
          why: 'Every gap has a known fix, and none needs a new design. A change decision keeps the quarter and stops the known data loss.',
        },
        {
          id: 'b',
          text: 'Go: the cost is small, and the team can fix the defects during the cutover.',
          correct: false,
          why: 'The defects lose acknowledged writes and break PDF reads at the flip. Fixing them during the cutover means improvising under time pressure.',
        },
        {
          id: 'c',
          text: 'No-go: the plan has five defects, so the team must redesign it.',
          correct: false,
          why: 'No-go fits a plan whose approach is wrong. Here the approach (CDC, canary, reverse copy) is sound and the fixes are local.',
        },
        {
          id: 'd',
          text: 'Go, with a shorter load: skip the catch-up and accept some missing changes.',
          correct: false,
          why: 'Missing changes are lost invoice updates. A cutover must wait for lag 0 and a marker row.',
        },
      ],
      explanation:
        'Give "change" when the approach is right and the gaps are specific. Give "no-go" when the approach itself fails. A change decision needs owners and a re-check list.',
    },
    {
      id: '37.4.r3',
      type: 'written',
      exercise: 'spec',
      proofs: ['c'],
      prompt:
        'Write the go/no-go criteria for the billing cutover in 5–8 lines. Each criterion needs a number or a pass rule, a source of evidence, and an owner.',
      modelAnswer: [
        'CDC lag: `CDCLatencyTarget` below 5 s for 30 minutes after the write freeze, and the marker row present in billing-prod (migration owner).',
        'Reconciliation: checksum by key range on `invoices`, `invoice_lines`, and `payments`, 0 differences (data owner).',
        'Schema: `pg_indexes` and `pg_constraint` on billing-prod match the billing-svc migration list, 0 missing (billing-svc lead).',
        'Permissions: 100 of 100 sampled PDF reads succeed with the billing-svc role, and the cron and admin tool point at billing-svc (security reviewer).',
        'Rollback: the reverse task runs from a slot created before the first write, with lag below 5 s (migration owner).',
        'Any failed criterion means no-go for this window; the decision owner records the reason.',
      ],
      rubric: [
        { id: 'r1', text: 'Has a CDC lag limit with a duration and a source metric.' },
        { id: 'r2', text: 'Has a reconciliation check by key range with a pass rule.' },
        { id: 'r3', text: 'Has a schema and index parity check.' },
        { id: 'r4', text: 'Tests every new permission path, including encrypted objects.' },
        { id: 'r5', text: 'Requires the reverse copy to run from the flip.' },
      ],
      passCount: 4,
      explanation:
        'Each criterion comes from a failure that the review found. A criterion is useful when two people read the same evidence and reach the same result.',
    },
    {
      id: '37.4.r4',
      type: 'numeric',
      exercise: 'predict',
      proofs: ['a', 'd'],
      prompt:
        'An Aurora PostgreSQL writer produces about 2 MB/s of WAL for the whole cluster. A DMS task stops at 22:00 on Friday, and its slot stays. Nobody notices until 10:00 on Monday. About how many GB of WAL does the slot hold?',
      unit: 'GB',
      answer: 430,
      tolerance: { kind: 'ratio', factor: 2 },
      steps: [
        'Time: Friday 22:00 to Monday 10:00 = 60 hours = 216,000 s.',
        'WAL: 2 MB/s × 216,000 s = 432,000 MB.',
        'Result: about 430 GB.',
      ],
      explanation:
        'The slot keeps the WAL of all tables, not only the migrated ones. Alert on slot lag in the first hour, not on Monday.',
    },
    {
      id: '37.4.r5',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'A migration runs four resources for 1.5 months. Per month, the new Aurora cluster costs $1,610, the DMS instance $510, three nodes $880, and storage $63. Comparator logs cost $300 per month for 1 month. What is the dual-run cost of the migration?',
      unit: '$',
      answer: 4900,
      tolerance: { kind: 'ratio', factor: 2 },
      steps: [
        'Monthly cost of the 1.5-month items: 1,610 + 510 + 880 + 63 = $3,063.',
        'For 1.5 months: 3,063 × 1.5 ≈ $4,595.',
        'Comparator logs: $300.',
        'Total ≈ $4,900, about $5,000.',
      ],
      explanation:
        'The cost is small against a billing system, but it is not "negligible". It also excludes the old cluster after the flip, which runs until the retirement date.',
    },
    {
      id: '37.4.r6',
      type: 'choice',
      exercise: 'review',
      proofs: ['b', 'c'],
      prompt: 'An agent wrote four go/no-go criteria for a cutover. Which one is usable as written?',
      options: [
        {
          id: 'a',
          text: '"`CDCLatencyTarget` below 5 s for 30 minutes after the freeze; the migration owner reads it at the gate."',
          correct: true,
          why: 'It has a number, a duration, a source metric, and an owner. Two people reach the same result from it.',
        },
        {
          id: 'b',
          text: '"Replication is healthy."',
          correct: false,
          why: 'No number, no source, no owner. Each person decides "healthy" differently.',
        },
        {
          id: 'c',
          text: '"Shadow reads look good."',
          correct: false,
          why: 'It names no diff rate and no sample. It also hides which reads the comparator checked, such as PDFs.',
        },
        {
          id: 'd',
          text: '"The team feels confident."',
          correct: false,
          why: 'Confidence is not evidence. A gate needs a measurement that can fail.',
        },
      ],
      explanation:
        'A criterion that cannot fail is not a criterion. Write the number, the source, and the owner.',
    },
  ],
  checklist: [
    'Is the duration from a production-size rehearsal, with the catch-up included?',
    'Does the cost list every resource that runs only for the migration, until the retirement date?',
    'Does each go/no-go criterion have a number, a source, and an owner?',
    'Is the rehearsal data protected as production data?',
    'Is there an alert and an owner for replication slot lag?',
  ],
  glossary: ['production-size-rehearsal', 'catch-up-time', 'dms-cached-changes', 'slot-lag', 'dual-run-cost', 'change-decision'],
};
