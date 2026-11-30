import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'write-fan-out',
    term: 'Write fan-out',
    definition:
      'The number of rows that one business operation writes. One ledger transfer with a fee can write nine rows, so the row write rate is about nine times the transaction rate.',
  },
  {
    id: 'hot-account',
    term: 'Hot account',
    definition:
      'An account row that a large share of all transfers update, such as a platform fee account. Every transfer waits for its row lock, so it limits the whole system.',
  },
  {
    id: 'row-lock-ceiling',
    term: 'Row-lock ceiling',
    definition:
      'The highest rate at which one row can take writes: 1 ÷ lock hold time. With a 6 ms hold, the ceiling is about 167 updates per second, whatever the hardware.',
  },
  {
    id: 'sub-account-split',
    term: 'Sub-account split',
    definition:
      'Replacing one hot account row with N rows, such as 16, and picking one per transfer by a hash. Each row gets 1/N of the load. The account balance is the sum of the N rows.',
  },
  {
    id: 'fee-rollup',
    term: 'Fee rollup',
    definition:
      'Writing each fee as a new appended row and updating the fee balance on a schedule. No transfer waits for a shared row lock, and the balance lags by the rollup interval.',
  },
  {
    id: 'breaking-assumption',
    term: 'Breaking assumption',
    definition:
      'The one assumption in an estimate that, if false, changes the decision. Example: transfers are independent, but all of them update one fee row.',
  },
  {
    id: 'benchmark-condition',
    term: 'Benchmark condition',
    definition:
      'A setting or a data shape under which a load test ran, such as durability settings, key skew, and request mix. A result is valid only for production if the conditions match production.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd36-storage-copies',
    title: 'Storage: every billed copy',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'pri', kind: 'datastore', label: 'Primary', sub: '5.5 TB gp3', col: 0, row: 0 },
      { id: 'stb', kind: 'datastore', label: 'Standby', sub: '5.5 TB, billed', col: 1, row: 0 },
      { id: 'rep', kind: 'datastore', label: 'Replica', sub: '5.5 TB, us-west-2', col: 3, row: 0 },
      { id: 'bak', kind: 'note', label: 'Backups', sub: 'snapshots, S3', col: 0, row: 1 },
    ],
    edges: [
      { id: 'k1', from: 'pri', to: 'stb', kind: 'link', label: 'sync copy' },
      { id: 'k2', from: 'pri', to: 'rep', kind: 'async', label: 'WAL $0.02/GB', labelSide: 'b' },
      { id: 'k3', from: 'pri', to: 'bak', kind: 'async', label: 'snapshots' },
    ],
    groups: [
      { id: 'east', label: 'us-east-1', col: 0, row: 0, w: 2, h: 2 },
      { id: 'west', label: 'us-west-2', col: 3, row: 0, w: 1, h: 1 },
    ],
    steps: [
      {
        caption: 'The primary holds 5.5 TB after 3 years. This is one copy.',
        active: ['pri'],
      },
      {
        caption: 'The Multi-AZ standby holds a second copy. The Multi-AZ storage price, $0.23 per GB-month, is two times the single-AZ price for this reason.',
        active: ['pri', 'stb', 'k1'],
      },
      {
        caption: 'The cross-Region replica bills a third copy at $0.115 per GB-month, plus the WAL transfer between Regions.',
        active: ['pri', 'rep', 'k2'],
        packet: 'k2',
      },
      {
        caption: 'Snapshots bill separately above the free backup allowance. Three disk copies give about 16.4 TB billed, not 5.5 TB.',
        active: ['bak', 'k3'],
        packet: 'k3',
      },
    ],
  },
  {
    id: 'd36-hot-row',
    title: 'The hot fee row: arrivals above the row-lock ceiling',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'tx', kind: 'client', label: 'Transfers', sub: '231/s at peak', col: 0, row: 0 },
      { id: 'lq', kind: 'queue', label: 'Lock queue', sub: 'grows 64/s', col: 1, row: 0 },
      { id: 'fee', kind: 'datastore', label: 'Fee row', sub: '1 writer, 6 ms', col: 2, row: 0 },
      { id: 'err', kind: 'note', label: 'lock_timeout', sub: '55P03 errors', col: 2, row: 1 },
    ],
    edges: [
      { id: 'h1', from: 'tx', to: 'lq', kind: 'async', label: 'arrive 231/s' },
      { id: 'h2', from: 'lq', to: 'fee', kind: 'sync', label: 'max 167/s' },
      { id: 'h3', from: 'fee', to: 'err', kind: 'link' },
    ],
    steps: [
      {
        caption: 'Every transfer updates `acct_fee_platform`. Each update holds the row lock for 6 ms until commit.',
        active: ['tx', 'fee', 'h1'],
        packet: 'h1',
      },
      {
        caption: 'One row takes one writer at a time. Its ceiling is 1 ÷ 0.006 s ≈ 167 updates per second.',
        active: ['lq', 'fee', 'h2'],
        packet: 'h2',
      },
      {
        caption: 'At 231 arrivals per second, ρ = 231 × 0.006 ≈ 1.39. The lock queue grows by about 64 transfers each second.',
        active: ['tx', 'lq', 'h1'],
        failed: ['lq'],
      },
      {
        caption: 'Waits pass `lock_timeout`, and transfers fail with `55P03`. CPU stays near 30%, because the database waits; it does not work.',
        active: ['err', 'h3'],
        failed: ['err'],
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '36.5',
  title: 'Decide: payments ledger',
  minutes: 25,
  objectives: [
    'Estimate write QPS, three-year storage, and monthly cost, find the assumption that breaks, and write the decision as an ADR.',
    'Predict the saturation of a hot account row from its lock hold time and the transfer rate.',
    'Classify each part of the decision as reversible or irreversible, with the evidence it needs.',
  ],
  pretest: [
    {
      id: '36.5.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'Every transaction in a system updates one shared row. Each update holds the row lock for 6 ms until commit. What is the highest transaction rate the system can reach?',
      options: [
        {
          id: 'a',
          text: 'About 167 per second: 1 ÷ 0.006 s.',
          correct: true,
          why: 'One row takes one writer at a time, so the row serializes all transactions. The hardware size does not change the hold time much.',
        },
        {
          id: 'b',
          text: 'It depends on the number of CPU cores.',
          correct: false,
          why: 'More cores do not help when every transaction waits for the same lock. CPU stays low while sessions wait.',
        },
        {
          id: 'c',
          text: 'The rate that the load test measured with random rows.',
          correct: false,
          why: 'Random rows spread the locks. A shared row removes that spread, so the load test result does not apply.',
        },
        {
          id: 'd',
          text: 'There is no limit, because PostgreSQL uses MVCC.',
          correct: false,
          why: 'MVCC lets readers avoid writer locks. Two writers to the same row still wait for each other.',
        },
      ],
      explanation: 'A row that every transaction writes has a ceiling of 1 ÷ hold time. Check it before you trust any throughput number.',
    },
    {
      id: '36.5.p2',
      type: 'choice',
      multiple: true,
      exercise: 'recall',
      prompt:
        'A load test with 2 million accounts, the same as production, reached 5,000 TPS with `synchronous_commit = off` and random account pairs. Select every production condition that the test does not match.',
      options: [
        {
          id: 'a',
          text: 'Durable commits: production must wait for the WAL flush on every transfer.',
          correct: true,
          why: 'Asynchronous commit removes the flush wait, so the test is faster and holds locks for less time than production.',
        },
        {
          id: 'b',
          text: 'Key skew: in production, every transfer also updates the shared fee account.',
          correct: true,
          why: 'Random pairs have almost no lock contention. One shared row makes all transfers wait in one queue.',
        },
        {
          id: 'c',
          text: 'The PostgreSQL major version.',
          correct: false,
          why: 'The scenario does not say that the version differs. Do not invent a mismatch without evidence.',
        },
        {
          id: 'd',
          text: 'The number of accounts.',
          correct: false,
          why: 'The test used 2 million accounts, the same as production.',
        },
      ],
      explanation: 'A benchmark is evidence only under its conditions. Check durability settings and key skew first.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'The agent ADR draft says: "Peak 231 TPS is 5% of the 5,000 TPS that one primary handles. One PostgreSQL primary is enough for 3 years. No sharding." The review findings from 36.4 are known.',
    },
    {
      kind: 'p',
      text: 'A new product rule adds a platform fee: every transfer also credits one account, `acct_fee_platform`. Its row lock is held for 6 ms per transfer (measured). The 5,000 TPS load test ran with `synchronous_commit = off` and random account pairs.',
    },
  ],
  segments: [
    {
      id: '36.5.s1',
      heading: 'Write fan-out per transfer',
      blocks: [
        {
          kind: 'p',
          text: 'One transfer is one transaction, but its {{term:write-fan-out}} is nine rows with the fee rule. Peak = 5,000,000 ÷ 86,400 × 4 ≈ 231 transactions per second, and about 2,080 row writes per second.',
        },
        {
          kind: 'table',
          head: ['Write', 'Per transfer', 'Rows/s at peak', 'Kept or bounded'],
          rows: [
            ['Transfer row', '1', '231', 'Kept'],
            ['Ledger entries (debit, credit, fee)', '3', '694', 'Kept'],
            ['Balance updates (payer, payee, fee account)', '3', '694', 'Updates in place'],
            ['Idempotency row', '1', '231', 'Bounded: expires after 7 days'],
            ['Outbox row', '1', '231', 'Bounded: deleted after relay'],
            ['Total', '9', '≈ 2,080', ''],
          ],
        },
        {
          kind: 'ask',
          question: 'Why does storage count only the transfer row and the entries?',
          answer:
            'Balance updates change rows that already exist. Idempotency and outbox rows expire or get deleted, so their size stays bounded. Only rows that stay forever grow the database with time.',
        },
      ],
    },
    {
      id: '36.5.s2',
      heading: 'Storage with every billed copy',
      blocks: [
        {
          kind: 'p',
          text: 'Kept data is about 1 KB per transfer, with the three entries and the indexes: 5 GB per day. After 1,095 days, one copy is about 5.5 TB. Each {{term:billed-copy}} adds the same size again, as lesson 24.4 teaches.',
        },
        { kind: 'diagram', diagramId: 'd36-storage-copies', caption: 'Step through the copies. Three disk copies bill about 16.4 TB.' },
        {
          kind: 'table',
          head: ['Line at month 36 (given prices)', 'Calculation', 'Monthly'],
          rows: [
            ['Multi-AZ instance', '$2.40/h × 730 h', '$1,752'],
            ['Replica instance', '$1.20/h × 730 h', '$876'],
            ['Multi-AZ gp3 (2 copies)', '5,475 GB × $0.23', '$1,259'],
            ['Replica gp3 (1 copy)', '5,475 GB × $0.115', '$630'],
            ['WAL between Regions', 'about 450 GB × $0.02', '$9'],
            ['Total', '', 'about $4,500'],
          ],
        },
      ],
    },
    {
      id: '36.5.s3',
      heading: 'The assumption that breaks: a hot row',
      blocks: [
        {
          kind: 'p',
          text: 'The draft treats transfers as independent. The fee rule breaks that: every transfer updates one {{term:hot-account}}. A {{term:hot-row}} takes one writer at a time, so its {{term:row-lock-ceiling}} is 1 ÷ {{term:lock-hold-time}}.',
        },
        { kind: 'diagram', diagramId: 'd36-hot-row', caption: 'Step through the lock queue at peak.' },
        {
          kind: 'p',
          text: 'At peak, {{term:utilization}} ρ = 231 × 0.006 ≈ 1.39. Above 1, the queue grows with no limit, as lesson 24.3 teaches. This is the {{term:breaking-assumption}}: the 5% headroom claim is false.',
        },
        {
          kind: 'ask',
          question: 'The 36.4 fix turns durable commits back on. Does that help the hot row?',
          answer:
            'No. It makes it worse. The row lock stays held until the commit returns, and a durable commit waits for the WAL flush. The hold time grows, so the ceiling drops below 167 per second.',
        },
      ],
    },
    {
      id: '36.5.s4',
      heading: 'Fix options for the hot row',
      blocks: [
        {
          kind: 'p',
          text: 'Each option changes the hold time or the number of rows that share the load. Compare ρ at peak and at 2x peak, because the fix must leave room for growth.',
        },
        {
          kind: 'table',
          head: ['Option', 'ρ at peak', 'ρ at 2x peak', 'Reversibility'],
          rows: [
            ['{{term:sub-account-split}}: 16 rows by hash of the transfer ID', '≈ 0.09', '≈ 0.17', 'Reversible: merge rows in a migration'],
            ['{{term:fee-rollup}}: append fee rows, roll up every minute', '≈ 0 on a shared row', '≈ 0', 'Reversible; balance lags by 1 minute'],
            ['Move the fee update to the last statement (hold ≈ 3 ms)', '≈ 0.69', '≈ 1.39', 'Reversible, but no room for growth'],
          ],
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'With a sub-account split, the fee balance is the sum of 16 rows. Every report and every reconciliation must sum them. Put this consequence in the ADR.',
        },
      ],
    },
    {
      id: '36.5.s5',
      heading: 'The ADR with reversibility',
      blocks: [
        {
          kind: 'p',
          text: 'An {{term:adr}} has context, options, decision, consequences, and a {{term:revisit-trigger}}, as lesson 29.9 teaches. At Level 4, mark each part as a {{term:reversible-decision}} or an {{term:irreversible-decision}}.',
        },
        {
          kind: 'list',
          items: [
            'The sub-account split is reversible. A migration can merge the rows in hours, so it needs little evidence.',
            'The engine choice has a high {{term:exit-cost}}: 5.5 TB to move, a dual-run period, and code changes. It needs strong evidence.',
            'That evidence is a {{term:load-test}} with production {{term:benchmark-condition|benchmark conditions}}: durable commits, the real fee account, and 2x the peak.',
          ],
        },
      ],
    },
  ],
  worked: {
    title: 'Estimate and decide for a gift-card ledger',
    problem: [
      {
        kind: 'p',
        text: 'A gift-card ledger has 400,000 transfers per day, a peak factor of 3, and 800 bytes kept per transfer. It runs on a Multi-AZ instance only. Every transfer debits one "issuer" account, with a 5 ms hold. Given prices: $0.60/h Multi-AZ instance, $0.23 per GB-month Multi-AZ gp3.',
      },
    ],
    steps: [
      {
        text: 'Peak: 400,000 ÷ 86,400 × 3 ≈ 14 transactions per second.',
        fade: 0,
      },
      {
        text: 'Storage: 400,000 × 800 B = 0.32 GB per day. × 1,095 days ≈ 350 GB per copy, 700 GB billed with the Multi-AZ standby.',
        fade: 1,
      },
      {
        text: 'Hot row: ρ = 14 × 0.005 = 0.07 on the issuer row. This is far below 1, so no hot-row change is needed now.',
        fade: 1,
      },
      {
        text: 'Cost: instance $0.60 × 730 ≈ $438. Storage 350 GB × $0.23 ≈ $81, which already covers both copies. Total about $520 per month at month 36.',
        fade: 0,
      },
      {
        text: 'ADR decision: one primary. Mark it reversible at this size. Revisit when ρ on the issuer row passes 0.5, about 100 transfers per second.',
        fade: 2,
      },
    ],
    result:
      'About 14 TPS, 700 GB billed, ρ = 0.07, and about $520 per month. One primary fits, with a numeric revisit trigger on the hot row.',
  },
  failureModes: [
    {
      title: 'Hot-row saturation at the month-end peak',
      symptom: 'Transfers slow down and then fail at month end, while the database looks idle.',
      signals:
        'p99 transfer latency goes from 40 ms to 2 s at 231 transfers/s. `pg_locks` shows a long wait queue on one tuple of `accounts`. Errors with `55P03` appear while CPU stays at 30%.',
      fix: 'Split the fee account into sub-accounts, or append fee rows and roll up the balance. Alert on lock wait time per relation.',
    },
    {
      title: 'A benchmark that does not match production',
      symptom: 'The system fails at a small fraction of the load that the test reported.',
      signals:
        'The report says 5,000 TPS, with `synchronous_commit = off` and random account pairs. Production runs durable commits and has one shared fee row, and it saturates near 160 TPS.',
      fix: 'Rerun with durable commits, the fee account, and the real peak shape, as lesson 24.5 teaches. Write the benchmark conditions into the ADR evidence.',
    },
    {
      title: 'Storage priced for one copy',
      symptom: 'The storage line on the bill is about 3x the plan in year 3.',
      signals:
        'The plan uses 5.5 TB × $0.115. The bill shows Multi-AZ gp3 at $0.23 per GB-month plus a replica volume in `us-west-2` and an inter-Region transfer line.',
      fix: 'Count each billed copy: primary, standby, replica, and snapshots above the free allowance. Add the WAL transfer between Regions.',
    },
  ],
  drill: {
    id: '36.5.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'd'],
    prompt: 'Review the agent ADR draft and its estimate table for the `ledger` database. Mark each line that makes the decision, the estimate, or the reversibility claim wrong.',
    artifact: {
      title: 'docs/adr/ADR-014-single-primary.md (agent draft)',
      language: 'markdown',
      lines: [
        '# ADR-014: One PostgreSQL primary for the ledger (draft)',
        'Status: proposed. Author: agent. Date: 2026-11-26.',
        '',
        '## Context',
        '- 5 million transfers per day, peak factor 4: 5,000,000 / 86,400 x 4 = 231 TPS at peak.',
        '- Each transfer writes 1 transfer row, 2 entries, 2 balance updates, 1 idempotency row, 1 outbox row.',
        '- Every transfer also credits the platform fee account acct_fee_platform (product rule, 2026-11).',
        '- Idempotency keys expire after 7 days. Clients retry for up to 24 hours.',
        '',
        '## Evidence',
        '- Load test: 5,000 TPS on one db.r6g.2xlarge primary, p99 38 ms.',
        '- Test setup: synchronous_commit = off, 2 million accounts, random account pairs.',
        '- Peak 231 TPS is 5% of the measured 5,000 TPS.',
        '',
        '## Options',
        'A. One PostgreSQL primary (RDS Multi-AZ) plus a cross-Region read replica.',
        'B. Shard by account id over 4 PostgreSQL primaries, with routing in the application.',
        'C. A distributed SQL database (multi-Region, serializable).',
        '',
        '## Decision',
        'Option A. One primary is enough for 3 years. No sharding.',
        '',
        '## Estimates (month 36, given prices)',
        '| Item | Value |',
        '|---|---|',
        '| Write rate at peak | 231 transactions/s, 1,617 row writes/s |',
        '| Kept per transfer | about 1 KB (transfer + 2 entries + indexes) |',
        '| Data at 3 years | 5 GB/day x 1,095 days = 5.5 TB |',
        '| Storage cost | 5,475 GB x $0.115/GB-month = $630/month |',
        '| Instances | $2.40/h Multi-AZ + $1.20/h replica = $2,630/month |',
        '| Total | about $3,260/month |',
        '',
        '## Consequences',
        '- Simple operations: one database, one schema, no cross-shard transfers.',
        '- Vertical headroom: db.r6g.8xlarge has 4x the capacity of the current class.',
        '',
        '## Reversibility',
        '- The engine choice is reversible with low exit cost; we can move to option C later.',
        '',
        '## Revisit',
        '- Revisit when peak TPS passes 2,500 (50% of the measured 5,000 TPS).',
      ],
    },
    defects: [
      {
        lines: [7, 21, 26, 35],
        title: 'The fee rule is not analyzed: no hot-row check',
        why: 'Every transfer updates `acct_fee_platform`. With a 6 ms hold, that row has a ceiling of about 167 per second, and ρ at peak is about 1.39. The decision "one primary is enough" and the vertical headroom claim ignore the row that limits the system. The row count also leaves out the fee entry and the fee balance update: 9 rows per transfer, not 7.',
        fix: 'Add the row-lock ceiling to the evidence. Decide on a fix: split the fee account into 16 sub-accounts, or append fee rows and roll them up.',
      },
      {
        lines: [11, 12, 13, 41],
        title: 'Benchmark conditions do not match production',
        why: 'The test ran with asynchronous commit and random account pairs. Production needs durable commits and has one shared row in every transfer. The 5% headroom claim and the 2,500 TPS revisit trigger both depend on this invalid number.',
        fix: 'Rerun the load test with `synchronous_commit = on`, the fee account, and 2x the peak. Base the headroom and the revisit trigger on that result.',
      },
      {
        lines: [29, 31],
        title: 'Storage priced for one copy instead of three',
        why: 'Multi-AZ gp3 costs $0.23 per GB-month because it bills two copies, and the replica bills a third. The real storage line is about $1,890, not $630, and the total is about $4,500.',
        fix: 'Price 5,475 GB at $0.23 for Multi-AZ plus 5,475 GB at $0.115 for the replica. Add the WAL transfer between Regions.',
      },
      {
        lines: [38],
        title: 'The engine choice is marked reversible with low exit cost',
        why: 'Moving 5.5 TB of money data to another engine needs a migration, a dual-run period, and code changes. That is a high exit cost, so the decision needs strong evidence, not a light review.',
        fix: 'Mark the engine choice irreversible, with its exit cost. Mark the fee-account split reversible. Name the evidence that the irreversible part needs.',
      },
    ],
    decoys: [
      {
        lines: [8],
        why: 'A 7-day key expiry is longer than the 24-hour client retry window. Every retry still finds its key. This is correct.',
      },
    ],
    explanation:
      'The transaction rate and the instance cost are right. The draft fails on the breaking assumption (the fee row), on evidence from the wrong conditions, on billed copies, and on reversibility. Decision: change, with the fee-row fix and a new load test.',
  },
  retrieval: [
    {
      id: '36.5.r1',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'A ledger has 5 million transfers per day and a peak factor of 4. Each transfer is one database transaction. Estimate the peak transaction rate per second.',
      unit: 'transactions/s',
      answer: 231,
      tolerance: { kind: 'ratio', factor: 2 },
      steps: [
        'Average: 5,000,000 ÷ 86,400 ≈ 58 transactions per second.',
        'Peak: 58 × 4 ≈ 231 transactions per second.',
        'With 9 rows per transfer (the fee rule adds one entry and one balance update), that is about 2,080 row writes per second.',
      ],
      explanation:
        'Check the result against the 03.8 card: one PostgreSQL primary handles a few hundred writes per second, unless one row takes every write.',
    },
    {
      id: '36.5.r2',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'A ledger keeps about 1 KB per transfer, 5 million transfers per day, for 3 years. It runs as a Multi-AZ instance plus one cross-Region replica. Estimate the total billed storage in TB after 3 years.',
      unit: 'TB',
      answer: 16.4,
      tolerance: { kind: 'ratio', factor: 2 },
      steps: [
        'Per day: 5,000,000 × 1 KB = 5 GB.',
        'Per copy after 1,095 days: 5 × 1,095 ≈ 5,475 GB ≈ 5.5 TB.',
        'Billed copies: primary, Multi-AZ standby, and replica = 3.',
        'Total: 5.5 × 3 ≈ 16.4 TB billed.',
      ],
      explanation:
        'Storage estimates count each billed copy. A Multi-AZ instance bills the standby volume, and each replica bills its own volume.',
    },
    {
      id: '36.5.r3',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'At month 36: a Multi-AZ instance at $2.40/h and a replica at $1.20/h. Storage: 5,475 GB on Multi-AZ gp3 at $0.23 per GB-month, and 5,475 GB on the replica at $0.115. Prices are given; check the current price page. Use 730 hours per month. Estimate the monthly total in US dollars.',
      unit: 'USD',
      answer: 4520,
      tolerance: { kind: 'ratio', factor: 2 },
      steps: [
        'Instances: (2.40 + 1.20) × 730 ≈ $2,628.',
        'Multi-AZ storage: 5,475 × 0.23 ≈ $1,259.',
        'Replica storage: 5,475 × 0.115 ≈ $630.',
        'Total: 2,628 + 1,259 + 630 ≈ $4,517, plus about $10 of WAL transfer.',
      ],
      explanation:
        'Storage is about 40% of this bill at month 36, and it keeps growing every month. Count the copies, or the estimate is low by about $1,260.',
    },
    {
      id: '36.5.r4',
      type: 'numeric',
      exercise: 'predict',
      proofs: ['a', 'd'],
      prompt:
        'Every transfer updates one fee account row, and each update holds the row lock for 6 ms. The peak is 231 transfers per second. Predict the utilization ρ of that row at peak.',
      unit: 'ρ',
      answer: 1.39,
      tolerance: { kind: 'abs', value: 0.15 },
      steps: [
        'ρ = arrival rate × hold time = 231 × 0.006.',
        'ρ ≈ 1.39.',
        'ρ above 1 means the lock queue grows with no limit. The row ceiling is 1 ÷ 0.006 ≈ 167 per second.',
      ],
      explanation:
        'A single row is a server with one worker. When ρ passes 1, waits grow until requests time out, whatever the size of the instance.',
    },
    {
      id: '36.5.r5',
      type: 'choice',
      exercise: 'tradeoff',
      justify: true,
      proofs: ['c'],
      prompt:
        'The fee account row has ρ ≈ 1.39 at peak. Growth of 2x is expected in 2 years. Finance wants the fee balance visible within 5 minutes. Which fix do you select?',
      options: [
        {
          id: 'a',
          text: 'Split the fee account into 16 sub-accounts picked by a hash of the transfer ID.',
          correct: true,
          why: 'ρ per row drops to about 0.09, and to 0.17 at 2x peak. The balance is a sum of 16 rows and is always current. The change is reversible.',
        },
        {
          id: 'b',
          text: 'Move the fee update to the last statement of the transaction.',
          correct: false,
          why: 'The hold drops to about 3 ms and ρ to about 0.69. At 2x peak, ρ is about 1.39 again, so the fix fails within the growth forecast.',
        },
        {
          id: 'c',
          text: 'Move to a larger instance class.',
          correct: false,
          why: 'The limit is the lock hold time on one row, not CPU. A larger instance barely changes the hold time.',
        },
        {
          id: 'd',
          text: 'Shard all accounts over 4 primaries.',
          correct: false,
          why: 'The fee row still lives on one shard and takes every transfer. Sharding adds cross-shard transfers and does not fix the hot row.',
        },
      ],
      explanation:
        'Fix a hot row by spreading its writes or by removing the shared lock. Check ρ at the growth forecast, not only today. A fee rollup also works if a 1-minute lag is acceptable.',
    },
    {
      id: '36.5.r6',
      type: 'written',
      exercise: 'spec',
      proofs: ['c'],
      prompt:
        'Write the rest of ADR-014. The context and options are given: one primary (A), 4 shards (B), or distributed SQL (C). Peak 231 TPS, 16.4 TB billed at month 36, fee row ρ ≈ 1.39. Write the decision, consequences, reversibility of each part, and a revisit trigger.',
      modelAnswer: [
        'Decision: option A, one PostgreSQL primary with `synchronous_commit = on`. Split `acct_fee_platform` into 16 sub-accounts by hash of the transfer ID. Promote the replica manually after fencing; RPO = replica lag, alarm at 10 s.',
        'Consequences: fee balance = sum of 16 rows in every report. ρ per fee row ≈ 0.09 at peak. Storage 16.4 TB billed, about $4,500 per month at month 36.',
        'Reversibility: the fee split is reversible (merge migration, hours). The engine choice is irreversible in practice: 5.5 TB to move and a dual-run period.',
        'Evidence for the irreversible part: a load test with durable commits, the real fee account, and 2x peak, with p99 under 100 ms.',
        'Revisit trigger: peak above 1,000 transfers per second, or any row with ρ above 0.5, or p99 above 200 ms at peak for a week.',
      ],
      rubric: [
        { id: 'a', text: 'The decision names one primary with durable commits.' },
        { id: 'b', text: 'The decision fixes the fee row with a mechanism and a ρ number.' },
        { id: 'c', text: 'The consequences include at least one cost or negative effect, such as summed balances.' },
        { id: 'd', text: 'Each part is marked reversible or irreversible, and the engine choice is irreversible or high exit cost.' },
        { id: 'e', text: 'The answer names the evidence that the irreversible part needs, with production conditions.' },
        { id: 'f', text: 'The revisit trigger is a number that a dashboard can show.' },
      ],
      passCount: 4,
      explanation:
        'A Level 4 ADR separates the cheap-to-undo parts from the expensive ones. The expensive part gets evidence under production conditions and a numeric revisit trigger.',
    },
  ],
  checklist: [
    'Does any row, key, or partition take a write from every transaction?',
    'Did the benchmark run with production durability settings and real key skew?',
    'Does the storage estimate count every billed copy?',
    'Does the ADR mark each part as reversible or irreversible, with the evidence that the irreversible parts need?',
    'Does the ADR give a revisit trigger as a number?',
  ],
  glossary: [
    'write-fan-out',
    'hot-account',
    'row-lock-ceiling',
    'sub-account-split',
    'fee-rollup',
    'breaking-assumption',
    'benchmark-condition',
  ],
};
