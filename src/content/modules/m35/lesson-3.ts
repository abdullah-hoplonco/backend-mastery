import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'code-and-data-checklist',
    term: 'Code-and-data checklist',
    definition:
      'A ten-item review list for agent changes to service code and databases: migrations, constraints, query plans, API compatibility, idempotency, transactions, timeouts, authorization, tests, and telemetry.',
  },
  {
    id: 'bundled-change',
    term: 'Bundled change',
    definition:
      'One agent pull request that holds several artifact types for one feature. Example: a migration, an API spec diff, a handler, a consumer, and tests. Defects often sit between its files.',
  },
  {
    id: 'risk-ordered-review',
    term: 'Risk-ordered review',
    definition:
      'A review that reads the parts of a change in order of risk, not file order. Irreversible and data changes come first, then concurrency, security, contracts, and tests.',
  },
  {
    id: 'review-time-box',
    term: 'Review time box',
    definition:
      'A fixed time budget for a review, split by risk area. It stops the reviewer from spending the time on names and log text while the migration gets no attention.',
  },
  {
    id: 'cross-file-defect',
    term: 'Cross-file defect',
    definition:
      'A defect that exists only between two files. One file assumes a fact, such as a unique constraint or a tenant filter, and the other file does not make it true.',
  },
  {
    id: 'migration-linter',
    term: 'Migration linter',
    definition:
      'A tool that checks migration SQL for known locking and compatibility patterns, such as an index build without `CONCURRENTLY`. Squawk is one linter for PostgreSQL.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd35-review-timebox',
    title: 'A 12-minute review in risk order',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'm', kind: 'note', label: 'Map bundle', sub: '2 min', col: 0, row: 0 },
      { id: 'i', kind: 'note', label: 'Irreversible', sub: 'data: 3 min', col: 1, row: 0 },
      { id: 'c', kind: 'note', label: 'Concurrency', sub: 'security: 3 min', col: 2, row: 0 },
      { id: 'r', kind: 'note', label: 'The rest', sub: '3 min', col: 2, row: 1 },
      { id: 'w', kind: 'note', label: 'Write findings', sub: '1 min', col: 1, row: 1 },
    ],
    edges: [
      { id: 'e1', from: 'm', to: 'i', kind: 'sync' },
      { id: 'e2', from: 'i', to: 'c', kind: 'sync' },
      { id: 'e3', from: 'c', to: 'r', kind: 'sync' },
      { id: 'e4', from: 'r', to: 'w', kind: 'sync' },
    ],
    steps: [
      {
        caption: 'Map the bundle: list the files and the risky artifact types. Find the migration and any external side effect.',
        active: ['m'],
      },
      {
        caption: 'Items 1 and 2 first: locks, reversibility, constraints, and types. A defect here can lose data or block writes.',
        active: ['i', 'e1'],
        packet: 'e1',
      },
      {
        caption: 'Items 5 and 8: check-then-act races, idempotency, authorization, tenant scope, and injection.',
        active: ['c', 'e2'],
        packet: 'e2',
      },
      {
        caption: 'The other items: query plans, API compatibility, transaction scope, timeouts, tests, telemetry.',
        active: ['r', 'e3'],
        packet: 'e3',
      },
      {
        caption: 'Write each finding as a one-line defect report: location, impact, severity, fix.',
        active: ['w', 'e4'],
        packet: 'e4',
      },
    ],
  },
  {
    id: 'd35-cross-file',
    title: 'Assumptions that another file must make true',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'mg', kind: 'datastore', label: 'migration', sub: 'no UNIQUE', col: 0, row: 0 },
      { id: 'cs', kind: 'service', label: 'consumer.ts', sub: 'SELECT, INSERT', col: 1, row: 0 },
      { id: 'q', kind: 'queue', label: 'SQS queue', sub: 'at least once', col: 2, row: 0 },
      { id: 'rt', kind: 'service', label: 'GET /refunds', sub: 'filters order', col: 1, row: 1 },
      { id: 'ts', kind: 'note', label: 'refunds.test.ts', sub: 'one tenant', col: 0, row: 1 },
    ],
    edges: [
      { id: 'e1', from: 'q', to: 'cs', kind: 'async', label: 'duplicate' },
      { id: 'e2', from: 'cs', to: 'mg', kind: 'link', label: 'assumes unique' },
      { id: 'e3', from: 'ts', to: 'rt', kind: 'link', label: 'cannot see' },
    ],
    failures: ['e2', 'e3'],
    steps: [
      {
        caption: 'The queue delivers at least once, so the consumer can get one message twice, even at the same moment.',
        active: ['q', 'cs', 'e1'],
        packet: 'e1',
      },
      {
        caption: 'The consumer checks for a row, then inserts. It assumes the database stops a second insert. The migration has no unique constraint, so nothing stops it.',
        active: ['cs', 'mg', 'e2'],
        failed: ['e2'],
      },
      {
        caption: 'The route filters on the order ID only. The test seeds one tenant, so a missing tenant filter cannot fail the test.',
        active: ['rt', 'ts', 'e3'],
        failed: ['e3'],
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '35.3',
  title: 'Checklist: code and data changes',
  minutes: 24,
  objectives: [
    'Apply the code-and-data checklist to one bundled agent change, and find all planted defects in 12 minutes.',
    'Order the review of a bundle by risk: irreversible and data changes first, then concurrency, security, contracts, and tests.',
    'Write each finding as a one-line defect report with location, impact, severity, and fix (00.2).',
  ],
  pretest: [
    {
      id: '35.3.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'PostgreSQL 16. The `refunds` table has 60 M rows. A migration runs `ALTER TABLE refunds ADD COLUMN reason text NOT NULL DEFAULT \'unspecified\'`. What happens?',
      options: [
        {
          id: 'a',
          text: 'A fast change: PostgreSQL stores the constant default in the catalog and does not rewrite the rows. It needs a short exclusive lock.',
          correct: true,
          why: 'Since PostgreSQL 11, a non-volatile default is metadata only. The lock is short, but it waits behind long transactions, so set `lock_timeout`.',
        },
        {
          id: 'b',
          text: 'A full table rewrite that blocks reads and writes for many minutes.',
          correct: false,
          why: 'That was true before PostgreSQL 11, and is still true for a volatile default such as `gen_random_uuid()`. A constant default does not rewrite.',
        },
        {
          id: 'c',
          text: 'It fails, because you cannot add a `NOT NULL` column to a table with rows.',
          correct: false,
          why: 'It fails only with no default. With a default, every existing row gets the default value.',
        },
        {
          id: 'd',
          text: 'It runs in the background with no lock.',
          correct: false,
          why: '`ADD COLUMN` takes an `ACCESS EXCLUSIVE` lock, even when the change is metadata only. The lock is short, but it is there.',
        },
      ],
      explanation:
        'Know which DDL is metadata only and which rewrites or scans. The reviewer spends attention on the statements that lock for minutes.',
    },
    {
      id: '35.3.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A migration runs `CREATE INDEX orders_status_idx ON orders (status)` on a table with 90 M rows, during traffic. The build takes 11 minutes. What do the API requests see?',
      options: [
        {
          id: 'a',
          text: 'Plain reads can continue. Inserts, updates, and deletes on `orders` wait for 11 minutes. The waiting writes hold pool connections, so the pool fills and other requests also time out.',
          correct: true,
          why: 'A plain `CREATE INDEX` takes a `SHARE` lock. It allows reads and blocks writes for the whole build.',
        },
        {
          id: 'b',
          text: 'Nothing. Index builds never block.',
          correct: false,
          why: 'Only `CREATE INDEX CONCURRENTLY` avoids the write block. It takes longer and cannot run inside a transaction block.',
        },
        {
          id: 'c',
          text: 'All reads and writes wait.',
          correct: false,
          why: 'The `SHARE` lock conflicts with writes, not with plain reads.',
        },
        {
          id: 'd',
          text: 'Writes continue, but they go to a temporary table.',
          correct: false,
          why: 'PostgreSQL has no such mode. The writers wait on the lock.',
        },
      ],
      explanation:
        'On a large, busy table, an index build without `CONCURRENTLY` is an outage that lasts as long as the build.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'On Friday, an agent bundle "add refund reasons" arrives. It has 1 migration, 1 OpenAPI diff, 1 handler, 1 SQS consumer, and 3 test files: 260 changed lines. The reviewer has 15 minutes before the release train.',
    },
    {
      kind: 'p',
      text: 'Last month, a similar bundle passed a 40-minute review. Its `CREATE INDEX` without `CONCURRENTLY` blocked writes on `orders` (90 M rows) for 11 minutes. All review comments in that PR were about names and log text.',
    },
  ],
  segments: [
    {
      id: '35.3.s1',
      heading: 'The code-and-data checklist',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:bundled-change}} mixes several artifact types. The {{term:code-and-data-checklist}} has ten items, and each one comes from an earlier lesson. You do not learn new checks here; you learn to run them fast and in the right order.',
        },
        {
          kind: 'table',
          head: ['#', 'Item', 'Question', 'Lesson'],
          rows: [
            ['1', 'Migration locks, reversibility', 'Does any DDL lock a large table or drop data in one step?', '23.4'],
            ['2', 'Constraints, types', 'Does the schema enforce what the code assumes?', '07.1, 07.3'],
            ['3', 'Query plans, bounded results', 'Is there an index, and a `LIMIT` on every list?', '07.6, 07.8'],
            ['4', 'API compatibility', 'Can old clients still call the new API?', '06.6'],
            ['5', 'Idempotency, races', 'Is any check-then-act free of a unique constraint or a lock?', '09.6, 12.4'],
            ['6', 'Transaction scope', 'Does a transaction hold locks across a remote call?', '09.7'],
            ['7', 'Timeouts, retries', 'Does every call have a timeout and a bounded retry?', '05.5, 18.4'],
            ['8', 'Authorization, tenant, injection', 'Does every query filter on the caller tenant? Are inputs parameters?', '14.5, 23.8, 07.9'],
            ['9', 'Tests that can fail', 'Would a test fail if the defect were present?', '28.6'],
            ['10', 'Telemetry', 'Do logs and metrics show the new path and its failures?', '25.1'],
          ],
        },
      ],
    },
    {
      id: '35.3.s2',
      heading: 'Read by risk, not by file order',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:risk-ordered-review}} starts with what cannot be undone: migrations and external side effects. Then concurrency, then security, then contracts, then tests. File order puts the migration wherever the tool sorts it, often last.',
        },
        {
          kind: 'p',
          text: 'Use a {{term:review-time-box}} of 12 minutes. Spend 2 minutes to map the bundle and 6 minutes on items 1, 5, 8, and 2. Spend 3 minutes on the other items and 1 minute to write the findings.',
        },
        { kind: 'diagram', diagramId: 'd35-review-timebox', caption: 'Step through the time box.' },
        {
          kind: 'ask',
          question: 'Why does concurrency come before the API diff, when the API diff is what customers see?',
          answer:
            'An API mistake is visible, testable, and reversible with a new release. A race corrupts data quietly, and a test with one request at a time never shows it. The less visible and less reversible defect gets the earlier minutes.',
        },
      ],
    },
    {
      id: '35.3.s3',
      heading: 'Defects between files',
      blocks: [
        {
          kind: 'p',
          text: 'In a bundle, a {{term:cross-file-defect}} is the common case. The handler assumes a unique constraint that the migration does not create. The test uses one tenant, so a missing tenant filter passes.',
        },
        { kind: 'diagram', diagramId: 'd35-cross-file', caption: 'Each red link is an assumption with no file that makes it true.' },
        {
          kind: 'p',
          text: 'Read each assumption in one file against the file that must make it true. For each {{term:check-then-act}}, such as a `SELECT` before an `INSERT`, find the constraint in the migration. For each query, find the tenant predicate. For each test, ask what data would make it fail.',
        },
        {
          kind: 'ask',
          question: 'A test calls the consumer twice with the same message and asserts one row. Does that prove the consumer is idempotent?',
          answer:
            'No. The two calls run one after the other, so the `SELECT` sees the first row. Two concurrent deliveries both run the `SELECT` before either `INSERT`. Only a unique constraint, or a test with parallel calls, covers that case.',
        },
      ],
    },
    {
      id: '35.3.s4',
      heading: 'Delegate the mechanical checks',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:migration-linter}} such as Squawk flags `CREATE INDEX` without `CONCURRENTLY` and other locking DDL. It does not know that a table has 60 M rows, or that a check-then-insert is a race. Spend human time on meaning, and let tools take the patterns.',
        },
        {
          kind: 'table',
          head: ['A tool finds', 'The reviewer finds'],
          rows: [
            ['Index build without `CONCURRENTLY`', 'Whether the table is large and busy enough to matter'],
            ['`ADD COLUMN` with a volatile default', 'A check-then-act race across two files'],
            ['SQL built with string concatenation', 'A query with no tenant filter'],
            ['A missing `LIMIT` (some rules)', 'A test that cannot fail'],
            ['Breaking OpenAPI changes (diff tool)', 'A change in meaning that keeps the shape'],
          ],
        },
        {
          kind: 'notice',
          level: 'caution',
          text: '`CREATE INDEX CONCURRENTLY` cannot run inside a transaction block. Many migration tools wrap each file in a transaction, so the agent must mark that migration to run outside one.',
        },
      ],
    },
  ],
  worked: {
    title: 'A 6-minute review of a 90-line bundle',
    problem: [
      {
        kind: 'p',
        text: 'The bundle has one migration, one handler, and one test file. `refunds` has 40 M rows. Review it with the checklist in risk order.',
      },
      {
        kind: 'artifact',
        artifact: {
          title: 'db/migrations/20261128_idem_key.sql',
          language: 'sql',
          lines: [
            "ALTER TABLE refunds ADD COLUMN reason text NOT NULL DEFAULT 'unspecified';",
            'CREATE UNIQUE INDEX refunds_idem_key ON refunds (tenant_id, idem_key);',
          ],
        },
      },
    ],
    steps: [
      {
        text: 'Map the bundle: one migration, one handler, one test file. The migration is the irreversible part, so read it first.',
        fade: 0,
      },
      {
        text: 'Migration line 1: a constant default is metadata only since PostgreSQL 11. Approve it.',
        fade: 0,
      },
      {
        text: 'Migration line 2: a unique index on 40 M rows with no `CONCURRENTLY` blocks writes during the build. Report a major finding.',
        fade: 1,
      },
      {
        text: 'Handler: it reads by `idem_key`, then inserts. With the unique index, the fix is `INSERT ... ON CONFLICT DO NOTHING`, then a read of the existing row.',
        fade: 1,
      },
      {
        text: 'Authorization: the query filters on `tenant_id` from the token. It passes.',
        fade: 0,
      },
      {
        text: 'Test: it asserts 409 on a repeated key against a real database. It passes.',
        fade: 0,
      },
      {
        text: 'Write the findings. "Migration line 2: index build blocks writes on refunds (40 M rows) for minutes. Major. Use CONCURRENTLY outside a transaction." "Handler: check-then-insert race. Major. Use ON CONFLICT."',
        fade: 2,
      },
    ],
    result:
      'Two findings in 6 minutes, both on the parts that cannot be undone or that fail under concurrency. The reviewer approved two parts that look risky but are correct.',
  },
  failureModes: [
    {
      title: 'A write lock during an index build',
      symptom: 'Write requests on `orders` time out for 11 minutes. Then the pool fills, and reads also time out.',
      signals:
        '`pg_stat_activity` shows 180 sessions with `wait_event_type = Lock`, `wait_event = relation`, all on `orders`. One session runs `CREATE INDEX orders_status_idx` for 11 minutes. API p99 goes from 80 ms to 30 s, and the pool is exhausted.',
      fix: 'Use {{term:create-index-concurrently}} outside a transaction block. Set {{term:lock-timeout}} on migration sessions (09.5). Run a migration linter in CI.',
    },
    {
      title: 'A duplicate side effect on redelivery',
      symptom: 'After a consumer deploy, the PSP shows 57 duplicate refunds.',
      signals:
        'Consumer logs show the same `event_id` twice, 31 s apart: `{"msg":"refund created","event_id":"9c1f...","refund_id":"rf_71a"}`, then `"refund_id":"rf_71b"`. 31 s matches the 30 s visibility timeout plus processing time.',
      fix: 'Add a unique constraint on the event ID and use `ON CONFLICT DO NOTHING`. Delete the message only after the work commits.',
    },
    {
      title: 'A review that runs out of time on low-risk files',
      symptom: 'A blocking defect reaches production through a long review.',
      signals:
        'All 14 review comments are on names and log text. The migration file has no comment. The review took 25 minutes, and the PR shows the migration as the last file.',
      fix: 'Use the risk order and the fixed time box. Open the migration and the side effects first, whatever the file order.',
    },
  ],
  drill: {
    id: '35.3.d',
    type: 'defect',
    exercise: 'review',
    proofs: ['b'],
    prompt:
      'Timed review: 12 minutes. An agent sent this bundle for "add refund reasons". Use the checklist in risk order. Mark every line that holds a defect. Do not mark correct lines.',
    artifact: {
      title: 'PR #1187 "Add refund reasons" (bundle)',
      language: 'ts',
      lines: [
        '// PR text: refunds has about 60 M rows; peak 400 writes/s. All tests pass.',
        '// --- db/migrations/20261130_0912_refund_reasons.sql ---',
        "SET lock_timeout = '5s';",
        "ALTER TABLE refunds ADD COLUMN reason text NOT NULL DEFAULT 'unspecified';",
        'ALTER TABLE refunds ADD COLUMN source_event_id uuid;',
        'CREATE INDEX refunds_order_id_idx ON refunds (order_id);',
        '',
        '// --- api/openapi.yaml (diff) ---',
        '//    /refunds:',
        '// +    get:',
        '// +      summary: List the refunds of one order',
        '// +      parameters:',
        '// +        - { name: orderId, in: query, required: true, schema: { type: string, format: uuid } }',
        "// +      responses: { '200': { description: Refunds of the order } }",
        '//      post:',
        '// +      requestBody.properties.reason: { type: string, enum: [customer_request, damaged, late] }',
        '',
        '// --- services/refunds/src/routes/refunds.ts ---',
        "import { z } from 'zod';",
        "import { db } from '../db';",
        "import { requireAuth } from '../auth';",
        '',
        'const ListQuery = z.object({ orderId: z.string().uuid() });',
        'const CreateBody = z.object({',
        '  orderId: z.string().uuid(),',
        '  amountMinor: z.number().int().positive(),',
        "  reason: z.enum(['customer_request', 'damaged', 'late']).default('customer_request'),",
        '});',
        '',
        "router.get('/refunds', requireAuth, async (req, res) => {",
        '  const { orderId } = ListQuery.parse(req.query);',
        '  const { rows } = await db.query(',
        '    `SELECT id, order_id, amount_minor, currency, reason, status, created_at',
        '       FROM refunds',
        '      WHERE order_id = $1',
        '      ORDER BY created_at DESC',
        '      LIMIT 100`,',
        '    [orderId],',
        '  );',
        '  res.json({ items: rows });',
        '});',
        '',
        "router.post('/refunds', requireAuth, idempotencyKey(), async (req, res) => {",
        '  const body = CreateBody.parse(req.body);',
        '  const order = await db.query(',
        "    'SELECT id, currency FROM orders WHERE id = $1 AND tenant_id = $2',",
        '    [body.orderId, req.auth.tenantId],',
        '  );',
        '  if (order.rowCount === 0) return res.status(404).end();',
        '  const { rows } = await db.query(',
        "    `INSERT INTO refunds (id, tenant_id, order_id, amount_minor, currency, reason, status)",
        "     VALUES ($1, $2, $3, $4, $5, $6, 'PENDING') RETURNING id`,",
        '    [randomUUID(), req.auth.tenantId, body.orderId, body.amountMinor, order.rows[0].currency, body.reason],',
        '  );',
        '  res.status(201).json({ id: rows[0].id });',
        '});',
        '',
        '// --- services/refunds/src/consumers/refund-requested.ts ---',
        '// Queue: support-refunds (SQS standard, visibility timeout 30 s, 4 consumer Pods).',
        'export async function handle(msg: Message): Promise<void> {',
        '  const evt = RefundRequested.parse(JSON.parse(msg.Body ?? "{}"));',
        '  const seen = await db.query(',
        "    'SELECT 1 FROM refunds WHERE source_event_id = $1',",
        '    [evt.eventId],',
        '  );',
        '  if (seen.rowCount === 0) {',
        '    await db.query(',
        '      `INSERT INTO refunds (id, tenant_id, order_id, amount_minor, currency, reason, status, source_event_id)',
        "       VALUES ($1, $2, $3, $4, $5, $6, 'PENDING', $7)`,",
        '      [randomUUID(), evt.tenantId, evt.orderId, evt.amountMinor, evt.currency, evt.reason, evt.eventId],',
        '    );',
        '  }',
        '  await sqs.deleteMessage({ QueueUrl, ReceiptHandle: msg.ReceiptHandle });',
        '}',
        '',
        '// --- services/refunds/test/refunds.test.ts ---',
        "describe('GET /refunds', () => {",
        "  it('lists the refunds of an order', async () => {",
        "    const t = await seedTenant('t1');",
        '    const order = await seedOrder(t, { amountMinor: 1250 });',
        "    await seedRefund(t, order, { reason: 'damaged' });",
        '    const res = await api.as(t.user).get(`/refunds?orderId=${order.id}`);',
        '    expect(res.status).toBe(200);',
        '    expect(res.body.items).toHaveLength(1);',
        '  });',
        '});',
        "describe('POST /refunds', () => {",
        "  it('returns 404 for an order of another tenant', async () => {",
        "    const [a, b] = [await seedTenant('a'), await seedTenant('b')];",
        '    const order = await seedOrder(b, { amountMinor: 900 });',
        "    const res = await api.as(a.user).post('/refunds').send({ orderId: order.id, amountMinor: 900 });",
        '    expect(res.status).toBe(404);',
        '  });',
        '});',
        "describe('RefundRequested consumer', () => {",
        "  it('ignores a duplicate message', async () => {",
        "    await handle(msg({ eventId: 'e1' }));",
        "    await handle(msg({ eventId: 'e1' }));",
        '    expect(await countRefunds()).toBe(1);',
        '  });',
        '});',
      ],
    },
    defects: [
      {
        lines: [6],
        title: 'Index build without CONCURRENTLY on a 60 M-row table',
        why: 'The PR text says `refunds` has 60 M rows and 400 writes per second. A plain `CREATE INDEX` takes a `SHARE` lock and blocks every write for the whole build, which is minutes. `lock_timeout` on line 3 does not help: it limits the wait for the lock, not the time the lock is held.',
        fix: 'Use `CREATE INDEX CONCURRENTLY refunds_order_id_idx ON refunds (order_id);` in its own migration that runs outside a transaction block.',
      },
      {
        lines: [5, 63, 66, 68, 99],
        title: 'Check-then-insert race with no unique constraint',
        why: 'The consumer runs `SELECT`, then `INSERT`. The migration adds `source_event_id` with no unique constraint. A redelivery after the visibility timeout, or two Pods with one message, both pass the check and insert two refunds. The column also has no index, so each `SELECT` scans 60 M rows. The test on lines 97–99 calls the handler in sequence, so it cannot fail.',
        fix: 'Add a unique index on `source_event_id` (built concurrently). Use `INSERT ... ON CONFLICT (source_event_id) DO NOTHING` and drop the `SELECT`.',
      },
      {
        lines: [35, 79],
        title: 'The list query has no tenant filter, and the test cannot see it',
        why: 'Line 35 filters on `order_id` only. Any authenticated user who knows or guesses an order ID reads the refunds of another tenant. The only test seeds one tenant (line 79), so it passes with the defect.',
        fix: 'Add `AND tenant_id = $2` with `req.auth.tenantId`. Add a test that seeds two tenants and expects an empty list or 404 for the other tenant order.',
      },
    ],
    decoys: [
      {
        lines: [4],
        why: 'A constant default is metadata only since PostgreSQL 11, so this `ADD COLUMN` does not rewrite 60 M rows. `lock_timeout` on line 3 limits the short exclusive lock.',
      },
    ],
    explanation:
      'All three defects are cross-file or cross-fact: the PR text and the migration, the migration and the consumer, the query and the test. The decoy is the line that looks most dangerous to a reader who learned PostgreSQL before version 11.',
  },
  retrieval: [
    {
      id: '35.3.r1',
      type: 'order',
      exercise: 'order',
      proofs: ['b'],
      prompt: 'Put the parts of a bundled agent change in the order of a risk-ordered review.',
      items: [
        { id: 'a', text: 'Migrations and external side effects (PSP calls, emails).' },
        { id: 'b', text: 'Concurrency: check-then-act, idempotency, transaction scope.' },
        { id: 'c', text: 'Security: authorization, tenant filters, injection.' },
        { id: 'd', text: 'Contracts: API and event compatibility.' },
        { id: 'e', text: 'Tests: can each one fail if the defect is present?' },
      ],
      explanation:
        'The order follows the cost of a missed defect. Irreversible data damage is first. Defects that tests catch on their own are last.',
    },
    {
      id: '35.3.r2',
      type: 'defect',
      exercise: 'review',
      proofs: ['b'],
      prompt:
        'Review this agent migration and handler. `payments` has 80 M rows and steady write traffic. The `idempotency_key` column already exists, and a production query shows no duplicate pairs. The migration runs before the code deploy. Mark the defects, or approve the change if it is correct.',
      artifact: {
        title: 'migration and services/payments/src/charge.ts',
        language: 'ts',
        lines: [
          '// --- db/migrations/20261201_0800_idem.sql (the runner runs this file outside a transaction) ---',
          "SET lock_timeout = '3s';",
          'CREATE UNIQUE INDEX CONCURRENTLY payments_tenant_idem_uq',
          '  ON payments (tenant_id, idempotency_key);',
          '',
          '// --- services/payments/src/charge.ts ---',
          'export async function createCharge(tenantId: string, key: string, amountMinor: number) {',
          '  const inserted = await db.query(',
          '    `INSERT INTO payments (id, tenant_id, idempotency_key, amount_minor, status)',
          "     VALUES ($1, $2, $3, $4, 'PENDING')",
          '     ON CONFLICT (tenant_id, idempotency_key) DO NOTHING',
          '     RETURNING id, status`,',
          '    [randomUUID(), tenantId, key, amountMinor],',
          '  );',
          '  if (inserted.rowCount === 1) return inserted.rows[0];',
          '  const existing = await db.query(',
          "    'SELECT id, status FROM payments WHERE tenant_id = $1 AND idempotency_key = $2',",
          '    [tenantId, key],',
          '  );',
          '  return existing.rows[0];',
          '}',
        ],
      },
      defects: [],
      explanation:
        'Approve. The index is built concurrently in a file that runs outside a transaction. The insert uses `ON CONFLICT` on that unique index, so concurrent calls cannot both insert. The fallback `SELECT` filters on the tenant and the key. Lines 15–20 look like a check-then-act, but the check comes after an atomic insert, so there is no race. The duplicate check before the build matters: a failed concurrent build leaves an `INVALID` index.',
    },
    {
      id: '35.3.r3',
      type: 'choice',
      exercise: 'recall',
      proofs: ['b'],
      prompt: 'Which defect can a migration linter such as Squawk find with no human help?',
      options: [
        {
          id: 'a',
          text: '`CREATE INDEX` without `CONCURRENTLY`.',
          correct: true,
          why: 'It is a fixed pattern in the SQL text. Linters have a rule for it.',
        },
        {
          id: 'b',
          text: 'A handler that does `SELECT` then `INSERT` with no unique constraint.',
          correct: false,
          why: 'The race spans the migration and the TypeScript handler. A SQL linter reads only the migration.',
        },
        {
          id: 'c',
          text: 'A list query with no tenant filter.',
          correct: false,
          why: 'The linter does not know your tenant model or which queries need the filter.',
        },
        {
          id: 'd',
          text: 'Whether a table is large enough for a lock to matter.',
          correct: false,
          why: 'The linter does not know the row count or the write rate. A human or a check against production statistics does.',
        },
      ],
      explanation: 'Delegate fixed patterns to tools. Keep human time for facts that span files or need production knowledge.',
    },
    {
      id: '35.3.r4',
      type: 'choice',
      exercise: 'predict',
      proofs: ['b', 'e'],
      prompt:
        'An SQS consumer has a visibility timeout of 30 s. It calls the PSP and then deletes the message. One call takes 34 s. What happens?',
      options: [
        {
          id: 'a',
          text: 'The message becomes visible again at 30 s. Another consumer receives it and calls the PSP a second time.',
          correct: true,
          why: 'The visibility timeout ran out before the delete. SQS delivers the message again, which is at-least-once delivery.',
        },
        {
          id: 'b',
          text: 'SQS waits for the first consumer to finish before it delivers again.',
          correct: false,
          why: 'SQS does not track the consumer. It only knows that the timeout ran out and the message was not deleted.',
        },
        {
          id: 'c',
          text: 'The message goes to the dead-letter queue at once.',
          correct: false,
          why: 'It goes to the DLQ only after `maxReceiveCount` receives. One timeout only makes it visible again.',
        },
        {
          id: 'd',
          text: 'The delete at 34 s fails, so nothing changes.',
          correct: false,
          why: 'The second delivery has already started. A side effect without an idempotency key happens twice.',
        },
      ],
      explanation:
        'Make the side effect idempotent with a key and a unique constraint. Extend the visibility timeout with a heartbeat for slow work.',
    },
    {
      id: '35.3.r5',
      type: 'choice',
      exercise: 'review',
      proofs: ['b'],
      prompt: 'Which finding is a complete one-line defect report?',
      options: [
        {
          id: 'a',
          text: '"routes/refunds.ts:35: list query filters on order_id only, so any user reads other tenants\' refunds. Blocker. Add AND tenant_id = $2 and a two-tenant test."',
          correct: true,
          why: 'It has the location, the impact, the severity, and the fix. The author can act on it with no follow-up.',
        },
        {
          id: 'b',
          text: '"Security issue in the refunds route, please check."',
          correct: false,
          why: 'No line, no impact, no severity, no fix. The agent will guess, and the guess may be wrong.',
        },
        {
          id: 'c',
          text: '"Line 35 is missing a tenant filter."',
          correct: false,
          why: 'It has the location but no impact, severity, or fix. A reader cannot tell if it blocks the merge.',
        },
        {
          id: 'd',
          text: '"Blocker: tenant isolation. Add tests."',
          correct: false,
          why: 'It has a severity but no location and a vague fix. "Add tests" does not fix the query.',
        },
      ],
      explanation: 'Location, impact, severity, fix (00.2). Each part removes one round of questions between you and the agent.',
    },
  ],
  checklist: [
    'Did you read the migration and any external side effect first, whatever the file order?',
    'Does every index build on a large table use `CONCURRENTLY`, and do migration sessions set `lock_timeout`?',
    'Does every assumption in the code (unique, not null, tenant filter) have a matching constraint or test in another file?',
    'Does any check-then-act run with no unique constraint or row lock?',
    'Is each finding written with location, impact, severity, and fix?',
  ],
  glossary: [
    'code-and-data-checklist',
    'bundled-change',
    'risk-ordered-review',
    'review-time-box',
    'cross-file-defect',
    'migration-linter',
  ],
};
