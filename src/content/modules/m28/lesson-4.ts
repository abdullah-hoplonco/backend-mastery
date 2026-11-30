import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'migration-test',
    term: 'Migration test',
    definition:
      'A test that runs a schema or data migration on a production-volume copy under replayed traffic. It measures lock wait, lock hold, blocked sessions, and app latency against pass limits.',
  },
  {
    id: 'production-volume-copy',
    term: 'Production-volume copy',
    definition:
      'A database with the same row counts, indexes, and instance class as production, made from a clone or a snapshot. Small test data hides the scan and lock times of a migration.',
  },
  {
    id: 'aurora-fast-clone',
    term: 'Aurora fast clone',
    definition:
      'An Aurora copy that shares the storage pages of the source and copies a page only when one side changes it. It is ready in minutes, and you pay only for the changed pages.',
    aws: 'Aurora cloning (restore type copy-on-write)',
    gcp: 'Cloud SQL instance clone',
    azure: 'Azure Database for PostgreSQL point-in-time restore to a new server',
  },
  {
    id: 'load-replay',
    term: 'Load replay',
    definition:
      'Traffic sent to a test copy at the production rate and mix, from captured queries or a load generator. It makes the lock queue form during a migration test, as it does in production.',
  },
  {
    id: 'pass-limit',
    term: 'Pass limit',
    definition:
      'A number that a test result must stay under for the test to pass, such as lock wait plus hold under 200 ms. Each limit comes from a calculation, not from a guess.',
  },
  {
    id: 'log-lock-waits',
    term: 'log_lock_waits',
    definition:
      'A PostgreSQL setting that logs each session that waits for a lock longer than `deadlock_timeout` (1 s by default). The log line names the lock, the holder, and the wait queue.',
  },
  {
    id: 'relation-filenode',
    term: 'Relation filenode',
    definition:
      'The number of the file that holds a table on disk, from `pg_relation_filenode()`. A new value after a migration proves that PostgreSQL rewrote the whole table.',
  },
  {
    id: 'down-migration',
    term: 'Down migration',
    definition:
      'The migration that reverses a schema change. If it cannot run safely, the plan must name the forward fix instead and test it on the same copy.',
  },
  {
    id: 'data-masking',
    term: 'Data masking',
    definition:
      'A job that replaces personal data in a copy with fake values of the same shape and size, before the copy leaves the production account. It keeps row counts and value sizes, so timings stay valid.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd28-clone-path',
    title: 'Make a safe production-volume copy',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'prod', kind: 'datastore', label: 'orders-prod', sub: 'Aurora PG 16', col: 0, row: 0 },
      { id: 'clone', kind: 'datastore', label: 'Fast clone', sub: 'copy-on-write', col: 1, row: 0 },
      { id: 'mask', kind: 'process', label: 'Masking job', sub: 'names, emails', col: 1, row: 1 },
      { id: 'test', kind: 'datastore', label: 'Masked copy', sub: 'same class', col: 3, row: 0 },
      { id: 'dev', kind: 'datastore', label: 'Shared dev', sub: 'many engineers', col: 3, row: 1 },
    ],
    edges: [
      { id: 'e1', from: 'prod', to: 'clone', kind: 'sync', label: 'clone' },
      { id: 'e2', from: 'clone', to: 'mask', kind: 'sync', label: 'mask PII' },
      { id: 'e3', from: 'mask', to: 'test', kind: 'async', label: 'share masked' },
      { id: 'e4', from: 'prod', to: 'dev', kind: 'async', label: 'unmasked' },
    ],
    groups: [
      { id: 'g-prod', label: 'production account', col: 0, row: 0, w: 2, h: 2 },
      { id: 'g-test', label: 'test accounts', col: 3, row: 0, w: 1, h: 2 },
    ],
    failures: ['e4'],
    steps: [
      {
        caption: 'Clone the production cluster inside the production account. A fast clone is ready in minutes and shares the pages.',
        active: ['prod', 'clone', 'e1'],
        packet: 'e1',
      },
      {
        caption: 'The masking job replaces personal data with fake values of the same size. The row counts and indexes stay the same.',
        active: ['clone', 'mask', 'e2'],
        packet: 'e2',
      },
      {
        caption: 'Only the masked copy goes to the isolated test account, with the same instance class as production.',
        active: ['mask', 'test', 'e3'],
        packet: 'e3',
      },
      {
        caption: 'A raw snapshot shared to a shared dev account puts customer data where many people and tools can read it.',
        active: ['prod', 'dev', 'e4'],
        failed: ['e4'],
        packet: 'e4',
      },
    ],
  },
  {
    id: 'd28-lock-measure',
    title: 'Measure the lock under load',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'replay', kind: 'process', label: 'Load replay', sub: '2,000 writes/s', col: 0, row: 0 },
      { id: 'long', kind: 'process', label: 'Long write txn', sub: 'open 30 s', col: 1, row: 0 },
      { id: 'mig', kind: 'process', label: 'Migration', sub: 'lock_timeout 150ms', col: 2, row: 0 },
      { id: 'db', kind: 'datastore', label: 'Clone', sub: 'order_items', col: 1, row: 1 },
      { id: 'samp', kind: 'process', label: 'Sampler', sub: 'pg_locks / 100 ms', col: 1, row: 2 },
    ],
    edges: [
      { id: 'w', from: 'replay', to: 'db', kind: 'sync', label: 'INSERT' },
      { id: 'l', from: 'long', to: 'db', kind: 'sync', label: 'holds lock' },
      { id: 'm', from: 'mig', to: 'db', kind: 'sync', label: 'ALTER TABLE' },
      { id: 's', from: 'samp', to: 'db', kind: 'sync', label: 'sample' },
    ],
    steps: [
      {
        caption: 'The replay sends production-rate writes. A long write transaction holds a ROW EXCLUSIVE lock on the table.',
        active: ['replay', 'long', 'db', 'w', 'l'],
        packet: 'w',
      },
      {
        caption: 'The migration asks for a lock that conflicts with the open transaction, so it waits in the lock queue.',
        active: ['mig', 'db', 'm'],
        packet: 'm',
      },
      {
        caption: 'New writes queue behind the waiting migration. Each one holds a pool connection. The sampler counts sessions with `wait_event_type = \'Lock\'`.',
        active: ['replay', 'db', 'samp', 'w', 's'],
        failed: ['w'],
        packet: 's',
      },
      {
        caption: 'After 150 ms, `lock_timeout` cancels the migration, and the queue drains. The tool retries with backoff until it gets the lock.',
        active: ['mig', 'db', 'm'],
      },
      {
        caption: 'The sampler reports the maximum wait, the hold time, and the peak queue. An idle copy would show none of the queue.',
        active: ['samp', 'db', 's'],
        packet: 's',
      },
    ],
  },
  {
    id: 'd28-pass-limit',
    title: 'Derive the lock limit',
    cols: 4,
    rows: 1,
    nodes: [
      { id: 'a', kind: 'note', label: '580 free conns', sub: '600 − 20 in use', col: 0, row: 0 },
      { id: 'b', kind: 'note', label: '÷ 2,000 writes/s', sub: 'on the table', col: 1, row: 0 },
      { id: 'c', kind: 'note', label: '= 0.29 s', sub: 'pool is full', col: 2, row: 0 },
      { id: 'd', kind: 'note', label: 'limit 0.2 s', sub: 'wait + hold', col: 3, row: 0 },
    ],
    edges: [
      { id: 'x1', from: 'a', to: 'b', kind: 'link' },
      { id: 'x2', from: 'b', to: 'c', kind: 'link' },
      { id: 'x3', from: 'c', to: 'd', kind: 'link', label: 'margin' },
    ],
  },
];

export const lesson: Lesson = {
  id: '28.4',
  title: 'Testing migrations and data changes',
  minutes: 24,
  objectives: [
    'Design a migration test that measures lock time on a production-volume copy, and set a pass limit.',
    'Calculate the lock limit at which waiting queries fill the connection pool, from the query rate and the free connections.',
    'Specify the compatibility checks: old code on the new schema, and the down migration or the forward fix.',
  ],
  pretest: [
    {
      id: '28.4.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A migration adds a foreign key to a table. On a developer database with 50,000 rows it takes 80 ms. Production has 900M rows. What happens in production?',
      options: [
        {
          id: 'a',
          text: 'The validation scan takes minutes, and the lock that it holds blocks writes to the table for all that time.',
          correct: true,
          why: '`ADD FOREIGN KEY` scans every row under a SHARE ROW EXCLUSIVE lock. The scan grows with the row count, and writes wait for the whole scan.',
        },
        {
          id: 'b',
          text: 'It takes about 80 ms, because the change is only metadata.',
          correct: false,
          why: 'Only `NOT VALID` skips the scan. A plain foreign key checks every existing row.',
        },
        {
          id: 'c',
          text: 'It takes longer, but reads and writes continue.',
          correct: false,
          why: 'Reads continue, but SHARE ROW EXCLUSIVE conflicts with the ROW EXCLUSIVE lock of every INSERT, UPDATE, and DELETE.',
        },
      ],
      explanation:
        'Scan and lock times grow with table size. A test on small data measures nothing that matters for this risk.',
    },
    {
      id: '28.4.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A migration test runs on an idle production-volume copy with no traffic. The migration needs a lock for 40 ms. What does the test fail to show?',
      options: [
        {
          id: 'a',
          text: 'The lock queue: in production, the migration can wait behind a long transaction, and new queries queue behind it.',
          correct: true,
          why: 'On an idle copy nothing holds a conflicting lock and nothing queues. The hold time is correct, but the queue that causes the outage is missing.',
        },
        {
          id: 'b',
          text: 'The hold time, because idle copies are faster.',
          correct: false,
          why: 'The hold time on a production-volume copy with the same instance class is a fair measure. The missing part is the traffic.',
        },
        {
          id: 'c',
          text: 'Nothing. An idle copy is the most accurate test.',
          correct: false,
          why: 'Lock waits depend on other sessions. With no other sessions, the test cannot observe them.',
        },
      ],
      explanation: 'A migration test needs both the data volume and the traffic. Volume shows the hold; traffic shows the queue.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'A migration adds a foreign key on `order_items` (900M rows). On a 50,000-row developer database it takes 80 ms. The agent test report says "migration tested: 0.08 s".',
    },
    {
      kind: 'p',
      text: 'In production, the statement scans the table under a lock that blocks writes to `order_items` and `orders`. Writes stop for 4 minutes, and checkout returns 503.',
    },
  ],
  segments: [
    {
      id: '28.4.s1',
      heading: 'Why small data hides the risk',
      blocks: [
        {
          kind: 'p',
          text: 'Lock time, scans, rewrites, and index builds grow with table size. A long transaction on a busy table also puts the migration in the {{term:lock-queue|lock queue}} (23.4). So a {{term:migration-test|migration test}} needs a {{term:production-volume-copy|production-volume copy}} and production-like traffic.',
        },
        {
          kind: 'table',
          head: ['Test database', 'Rows', 'Hold time seen', 'Queue seen'],
          rows: [
            ['Developer database', '50,000', 'no (80 ms)', 'no'],
            ['Idle production-volume copy', '900M', 'yes (210 s)', 'no'],
            ['Copy with replayed load and one long transaction', '900M', 'yes', 'yes'],
          ],
        },
      ],
    },
    {
      id: '28.4.s2',
      heading: 'Make the copy',
      blocks: [
        {
          kind: 'p',
          text: 'An {{term:aurora-fast-clone|Aurora fast clone}} shares pages copy-on-write, so it is ready in minutes. An RDS snapshot restore has {{term:restore-lazy-loading|lazy loading}}: read the tables and indexes first, or the timings are too high. Use the instance class of production.',
        },
        { kind: 'diagram', diagramId: 'd28-clone-path', caption: 'Clone and mask inside the production account. Share only the masked copy.' },
        {
          kind: 'notice',
          level: 'warning',
          text: 'A snapshot share puts production data in the target account. Run {{term:data-masking|data masking}} before the copy leaves the production account. A snapshot encrypted with the AWS managed key cannot be shared at all; a share needs a customer managed key.',
        },
      ],
    },
    {
      id: '28.4.s3',
      heading: 'Measure the lock',
      blocks: [
        {
          kind: 'p',
          text: 'Send {{term:load-replay|load replay}} at the production write rate, and open one long transaction that conflicts with the migration lock. Run the migration with `lock_timeout`. Sample `pg_locks` every 100 ms, and count sessions with `wait_event_type = \'Lock\'`.',
        },
        { kind: 'diagram', diagramId: 'd28-lock-measure', caption: 'Step through the queue that forms when traffic is present.' },
        {
          kind: 'p',
          text: 'Set {{term:log-lock-waits|log_lock_waits}} to on. Compare the {{term:relation-filenode|relation filenode}} before and after: a new value proves a {{term:table-rewrite|table rewrite}}.',
        },
        {
          kind: 'artifact',
          artifact: {
            title: 'PostgreSQL log during the first run (log_lock_waits = on)',
            language: 'log',
            lines: [
              '2026-11-30 10:14:02.311 UTC [48211] LOG:  process 48211 still waiting for RowExclusiveLock on relation 16412 of database 16384 after 1000.127 ms',
              '2026-11-30 10:14:02.311 UTC [48211] DETAIL:  Process holding the lock: 48190. Wait queue: 48211, 48214, 48219, 48223.',
              '2026-11-30 10:14:02.311 UTC [48211] STATEMENT:  INSERT INTO order_items (order_id, sku, qty) VALUES ($1, $2, $3)',
            ],
          },
        },
        {
          kind: 'ask',
          question: 'Process 48190 holds the lock and an INSERT waits for a RowExclusiveLock. What is 48190 most likely doing?',
          answer:
            'It is the migration. It holds SHARE ROW EXCLUSIVE on `order_items` while it validates the foreign key. Every INSERT needs ROW EXCLUSIVE, which conflicts, so the writes queue behind it.',
        },
      ],
    },
    {
      id: '28.4.s4',
      heading: 'Set the pass limit from numbers',
      blocks: [
        {
          kind: 'p',
          text: 'Each query that waits on the lock holds a pool connection. The pool fills after free connections ÷ query rate seconds. Then requests fail at the acquire timeout. The {{term:pass-limit|pass limit}} covers the lock wait plus the {{term:lock-hold-time|lock hold time}}.',
        },
        { kind: 'diagram', diagramId: 'd28-pass-limit', caption: 'The pool fills in 0.29 s. The limit keeps a margin below it.' },
        {
          kind: 'p',
          text: '`lock_timeout` stops only the wait, not the hold. So set it to the limit minus the expected hold. Add limits for blocked sessions, app p99 during the run, and replica lag. "Completes in under 30 minutes" is not a pass limit for a lock risk.',
        },
      ],
    },
    {
      id: '28.4.s5',
      heading: 'Compatibility and the way back',
      blocks: [
        {
          kind: 'p',
          text: 'During a rolling deploy, old and new code run on the new schema at the same time. Run the integration tests of the previous release against the migrated schema.',
        },
        {
          kind: 'table',
          head: ['Code', 'Schema v1 (before)', 'Schema v2 (after)'],
          rows: [
            ['Release N-1', 'pass (today)', 'must pass: rolling deploy and rollback'],
            ['Release N', 'must pass if the code deploys first', 'pass (new tests)'],
          ],
        },
        {
          kind: 'p',
          text: 'Run the {{term:down-migration|down migration}} on the same copy, or test the forward fix. Run a {{term:backfill|backfill}} twice to prove that it is idempotent, and compare the row counts.',
        },
      ],
    },
  ],
  worked: {
    title: 'Set the pass limit for the order_items foreign key',
    problem: [
      {
        kind: 'p',
        text: 'Inputs: the app pools have 600 connections in total, with 20 in use at normal load. The table gets 2,000 writes per second. Set the pass limit, test the migration, and select the safe form.',
      },
    ],
    steps: [
      { text: 'Inputs: 600 connections, 20 in use, 2,000 writes/s on `order_items`.', fade: 0 },
      { text: 'Time to fill the pool: 580 ÷ 2,000 ≈ 0.29 s.', fade: 1 },
      {
        text: 'Pass limit: lock wait plus hold ≤ 0.2 s. Set `lock_timeout = \'150ms\'`, which leaves 50 ms for the hold. Retry with backoff.',
        fade: 1,
      },
      {
        text: 'First run on the clone: `ADD FOREIGN KEY` holds the lock for 210 s while it scans. Fail.',
        fade: 0,
      },
      {
        text: 'Change the form: `ADD CONSTRAINT ... NOT VALID` (hold 40 ms), then `VALIDATE CONSTRAINT`, which does not block writes. This is the {{term:not-valid-constraint|NOT VALID}} form from 23.4.',
        fade: 2,
      },
      {
        text: 'Rerun: attempts time out at 150 ms while the long transaction is open. The next attempt waits 20 ms and holds 40 ms. Peak 300 waiting sessions, below 580. App p99 190 ms against 300 ms. Pass.',
        fade: 0,
      },
      { text: 'Run the N-1 test suite on the new schema. Pass.', fade: 0 },
    ],
    result:
      'The limit comes from the pool size and the write rate. The first form fails the limit by a factor of 1,000; the two-step form passes with margin.',
  },
  failureModes: [
    {
      title: 'Test on the wrong data size',
      symptom: 'The report says the migration is fast, and production stops writes for minutes.',
      signals:
        'The report gives a total duration in milliseconds and the row count of a developer database. It has no `pg_locks` sample and no blocked-session count.',
      fix: 'Run on a production-volume copy with replayed load and one long transaction. Report wait, hold, and blocked sessions.',
    },
    {
      title: 'A pass limit that does not measure the risk',
      symptom: 'The test passes, and the same migration causes an outage.',
      signals:
        'The only limit is "completes in under 30 minutes". The sampler log shows 600 sessions in `Lock` wait for 3 minutes during the run.',
      fix: 'Set limits for lock wait plus hold, blocked sessions, app p99, and replica lag. Derive the hold limit from the pool.',
    },
    {
      title: 'Unexpected rewrite',
      symptom: 'A change that looked like metadata only blocks reads and writes.',
      signals:
        '`pg_relation_filenode(\'orders\')` changes after the migration. Storage doubles during the run. `log_lock_waits` lines show waits on `AccessExclusiveLock` for minutes.',
      fix: 'Use the safe form from 23.4, then rerun the test and check the filenode again.',
    },
  ],
  drill: {
    id: '28.4.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'c'],
    prompt:
      'An agent wrote the migration test for `0057_order_items_fk`: a plan, the CI job, and the Terraform for the copy. Review all three. Mark each defect.',
    artifact: {
      title: 'docs/migration-test.md, .github/workflows/migration-test.yml, infra/migtest/main.tf',
      language: 'text',
      lines: [
        '## Migration test plan: 0057_order_items_fk',
        '- Copy: restore the latest production snapshot in the dev account (444455556666).',
        '- Run: apply 0057 with the migration tool, measure the total time.',
        '- Pass: the migration completes in under 30 minutes.',
        '- Cleanup: destroy the copy when the job ends.',
        '',
        '# .github/workflows/migration-test.yml',
        'jobs:',
        '  migration-test:',
        '    runs-on: ubuntu-24.04',
        '    steps:',
        '      - uses: actions/checkout@v4',
        '      - run: aws rds modify-db-cluster-snapshot-attribute --db-cluster-snapshot-identifier "$PROD_SNAP" --attribute-name restore --values-to-add 444455556666',
        '      - run: terraform -chdir=infra/migtest apply -auto-approve -var run_id=${{ github.run_id }}',
        '      - run: time npm run migrate -- --to 0057',
        '      - run: ./scripts/assert-duration.sh --max-seconds 1800',
        '      - if: always()',
        '        run: terraform -chdir=infra/migtest destroy -auto-approve -var run_id=${{ github.run_id }}',
        '',
        '# infra/migtest/main.tf',
        'resource "aws_rds_cluster" "migtest" {',
        '  cluster_identifier     = "orders-migtest-${var.run_id}"',
        '  engine                 = "aurora-postgresql"',
        '  engine_version         = "16.4"',
        '  snapshot_identifier    = var.prod_snapshot_arn',
        '  kms_key_id             = aws_kms_key.migtest.arn',
        '  db_subnet_group_name   = aws_db_subnet_group.dev.name',
        '  vpc_security_group_ids = [aws_security_group.migtest.id]',
        '  skip_final_snapshot    = true',
        '  deletion_protection    = false',
        '}',
        '',
        'resource "aws_rds_cluster_instance" "writer" {',
        '  identifier         = "orders-migtest-${var.run_id}-w"',
        '  cluster_identifier = aws_rds_cluster.migtest.id',
        '  instance_class     = "db.r6g.4xlarge" # same class as the prod writer',
        '  engine             = aws_rds_cluster.migtest.engine',
        '}',
        '',
        'resource "aws_security_group" "migtest" {',
        '  vpc_id = data.aws_vpc.dev.id',
        '  ingress {',
        '    from_port   = 5432',
        '    to_port     = 5432',
        '    protocol    = "tcp"',
        '    cidr_blocks = ["10.0.0.0/8"]',
        '  }',
        '}',
      ],
    },
    defects: [
      {
        lines: [3, 15],
        title: 'The migration runs on an idle copy',
        why: 'No step replays production writes or opens a long transaction. The lock queue that stopped production never forms, so the test cannot fail for it.',
        fix: 'Before the migration, start a load replay at 2,000 writes/s and one long write transaction. Sample `pg_locks` every 100 ms during the run.',
      },
      {
        lines: [4, 16],
        title: 'The only pass limit is total duration',
        why: 'A 210 s lock hold passes a 30-minute limit. The limit does not measure blocked writes, pool exhaustion, or app latency.',
        fix: 'Set limits: lock wait plus hold ≤ 200 ms, blocked sessions ≤ 400, app p99 ≤ 300 ms, replica lag ≤ 5 s. Fail the job on any breach.',
      },
      {
        lines: [2, 13, 46],
        title: 'Unmasked production data in a shared dev account, open to the whole network',
        why: 'The raw snapshot goes to the shared dev account with no masking step. The security group then allows 5432 from all of `10.0.0.0/8`, so many hosts can reach customer data.',
        fix: 'Clone and mask inside the production account, then share only the masked copy to an isolated test account. Allow 5432 only from the CI runner security group.',
      },
    ],
    decoys: [
      {
        lines: [29],
        why: '`skip_final_snapshot = true` is correct for a throwaway test copy. A final snapshot would keep another copy of the data and add cost.',
      },
      {
        lines: [36],
        why: 'The same instance class as production is correct. A smaller class would make the timings too high and the test would fail for the wrong reason.',
      },
    ],
    explanation:
      'The job is complete in form: copy, run, check, clean up. But it measures idle data with a limit that cannot fail. It also moves customer data into a shared account to do it.',
  },
  retrieval: [
    {
      id: '28.4.r1',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'The app pods have 400 database connections in total, and 40 are in use at normal load. A table gets 1,200 writes per second. A migration blocks all writes to it. After how many milliseconds are the pools full?',
      unit: 'ms',
      answer: 300,
      tolerance: { kind: 'ratio', factor: 2 },
      steps: [
        'Free connections: 400 − 40 = 360.',
        'Each blocked write holds one connection. Writes arrive at 1,200 per second.',
        'Time to fill: 360 ÷ 1,200 = 0.3 s = 300 ms.',
        'Set the pass limit for lock wait plus hold below this, for example 200 ms.',
      ],
      explanation:
        'This assumes even load across pods. One busy pod fills its own pool first, so keep a margin below the calculated value.',
    },
    {
      id: '28.4.r2',
      type: 'written',
      exercise: 'spec',
      proofs: ['c'],
      prompt:
        'Write the migration test spec for a migration that adds `NOT NULL` to `orders.region` on 300M rows. The pools have 800 connections with 50 in use, and the table gets 2,500 writes per second. Name the copy, the load, the measures, and the pass limits.',
      modelAnswer: [
        'Copy: an Aurora fast clone of production in the production account, masked, then shared to the test account, same instance class.',
        'Load: replay 2,500 writes/s plus one 30 s write transaction on `orders` during the run.',
        'Measures: `pg_locks` sample every 100 ms (wait and hold), sessions in Lock wait, app p99, replica lag, filenode before and after.',
        'Hold limit: 750 free ÷ 2,500/s = 0.3 s to fill the pools, so lock wait plus hold ≤ 200 ms. Set `lock_timeout = 150ms` to leave room for the hold, and retry.',
        'Other limits: app p99 ≤ 300 ms, replica lag ≤ 5 s, no filenode change. Plus: the N-1 suite passes on the new schema, and the down migration runs on the copy.',
      ],
      rubric: [
        { id: 'r1', text: 'The copy is production volume, masked before it leaves the production account.' },
        { id: 'r2', text: 'The run has replayed write traffic and one long conflicting transaction.' },
        { id: 'r3', text: 'The hold limit is derived from free connections and the write rate (about 0.3 s, limit below it).' },
        { id: 'r4', text: 'It has limits for app p99 and replica lag, not only total duration.' },
        { id: 'r5', text: 'It checks for a rewrite (filenode) and runs the N-1 tests or the down migration.' },
      ],
      passCount: 4,
      explanation:
        'A good migration spec names the data, the traffic, what to measure, and limits that come from numbers. Without traffic and a derived limit, the test cannot fail for the real risk.',
    },
    {
      id: '28.4.r3',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'On a copy with replayed load, a migration that needs ACCESS EXCLUSIVE for 30 ms waits behind a 20 s report query. `lock_timeout` is not set. What does the sampler show?',
      options: [
        {
          id: 'a',
          text: 'Sessions in Lock wait grow for about 20 s, until the report ends. Reads and writes queue behind the waiting migration.',
          correct: true,
          why: 'ACCESS EXCLUSIVE conflicts with every lock mode, so it waits for the report. Every new query queues behind the waiting request, even plain reads.',
        },
        {
          id: 'b',
          text: 'A wait of 30 ms, because the migration holds the lock only for 30 ms.',
          correct: false,
          why: 'The 30 ms is the hold. The wait before it lasts as long as the conflicting report, and the queue grows during the whole wait.',
        },
        {
          id: 'c',
          text: 'Only writes queue. Reads continue.',
          correct: false,
          why: 'ACCESS EXCLUSIVE also conflicts with ACCESS SHARE. A waiting ACCESS EXCLUSIVE request blocks new reads too.',
        },
      ],
      explanation:
        'The wait, not the hold, causes most lock-queue outages. Set `lock_timeout` and retry, and test with a long conflicting transaction present.',
    },
    {
      id: '28.4.r4',
      type: 'order',
      exercise: 'order',
      proofs: ['c'],
      prompt: 'Put the steps of a migration test in order.',
      items: [
        { id: 'a', text: 'Clone production in the production account and run the masking job.' },
        { id: 'b', text: 'Share the masked copy to the test account and record the relation filenodes.' },
        { id: 'c', text: 'Start the load replay and one long conflicting transaction.' },
        { id: 'd', text: 'Run the migration with `lock_timeout`, and sample `pg_locks` every 100 ms.' },
        { id: 'e', text: 'Compare wait, hold, blocked sessions, p99, and replica lag with the pass limits.' },
        { id: 'f', text: 'Run the N-1 test suite and the down migration on the same copy, then destroy it.' },
      ],
      explanation:
        'Masking comes before the data leaves the account. Traffic starts before the migration, or the queue cannot form.',
    },
    {
      id: '28.4.r5',
      type: 'choice',
      exercise: 'recall',
      proofs: ['b'],
      prompt:
        'A migration test restores an RDS for PostgreSQL snapshot and runs at once. The `UPDATE` batch takes 9 minutes; the agent estimates 9 minutes in production. Why is the estimate suspect?',
      options: [
        {
          id: 'a',
          text: 'A restored RDS volume loads blocks from S3 on first read, so the first pass is much slower than production.',
          correct: true,
          why: 'Lazy loading makes cold reads slow. Read the tables and indexes first, or use a clone, before you time anything.',
        },
        {
          id: 'b',
          text: 'Snapshots do not contain indexes.',
          correct: false,
          why: 'A snapshot is a copy of the volume, so it contains the indexes. The issue is how the blocks load.',
        },
        {
          id: 'c',
          text: 'The estimate is correct, because the data is identical.',
          correct: false,
          why: 'The data is identical, but its location is not. Production reads from warm storage and memory.',
        },
      ],
      explanation: 'Warm the copy before you measure. A cold copy gives timings that are too high.',
    },
  ],
  checklist: [
    'The test runs on a production-volume copy with replayed write traffic and one long conflicting transaction.',
    'The pass limits are in lock wait plus hold, blocked sessions, app p99, and replica lag, not only total duration.',
    'The hold limit is derived from free connections and the query rate on the table.',
    'The previous release passes its tests on the new schema, and the down migration or forward fix runs on the copy.',
    'Personal data is masked before the copy leaves the production account, and network access to the copy is narrow.',
  ],
  glossary: [
    'migration-test',
    'production-volume-copy',
    'aurora-fast-clone',
    'load-replay',
    'pass-limit',
    'log-lock-waits',
    'relation-filenode',
    'down-migration',
    'data-masking',
  ],
};
