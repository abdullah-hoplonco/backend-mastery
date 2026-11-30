import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'test-double',
    term: 'Test double',
    definition:
      'Any object that replaces a real dependency in a test: a mock, a fake, a stub, or an emulator. It can see only the behavior that somebody built into it.',
  },
  {
    id: 'test-mock',
    term: 'Mock',
    definition:
      'A test double that returns the values the test tells it to return and records the calls it gets. It does not parse SQL, check constraints, take locks, or apply isolation.',
  },
  {
    id: 'test-fake',
    term: 'Fake',
    definition:
      'A small working implementation of a dependency for tests, such as an HTTP server that replays recorded responses of a payment provider. A contract test must check that it matches the real provider.',
  },
  {
    id: 'dependency-emulator',
    term: 'Emulator',
    definition:
      'A local program that copies the API of a real service, such as DynamoDB Local or an in-memory PostgreSQL. It differs from the real service in limits, locks, isolation, and throttling.',
  },
  {
    id: 'testcontainers',
    term: 'Testcontainers',
    definition:
      'A library that starts real dependencies, such as PostgreSQL or Redis, in containers for a test run and removes them after it. It needs a Docker-compatible daemon on the CI runner.',
    aws: 'AWS CodeBuild (privileged mode for Docker)',
    gcp: 'Cloud Build',
    azure: 'Azure Pipelines',
  },
  {
    id: 'mock-drift',
    term: 'Mock drift',
    definition:
      'The gap that grows between what a mock returns and what the real dependency does. Tests stay green while the real call fails.',
  },
  {
    id: 'test-isolation',
    term: 'Test isolation',
    definition:
      'The method that keeps the data of one test away from other tests. The usual methods are rollback per test, truncate per test, and a database per worker from a template.',
  },
  {
    id: 'rollback-isolation',
    term: 'Rollback isolation',
    definition:
      'A test isolation method that runs each test inside one transaction and rolls it back at the end. It is fast, but it never runs COMMIT, and other connections cannot see the test data.',
  },
  {
    id: 'template-database',
    term: 'Template database',
    definition:
      'A PostgreSQL database that holds the migrated schema and is copied with `CREATE DATABASE ... TEMPLATE`. Each test worker gets a fresh, committed copy in well under a second for a small schema.',
  },
  {
    id: 'deferred-constraint',
    term: 'Deferred constraint',
    definition:
      'A constraint declared `DEFERRABLE INITIALLY DEFERRED`. PostgreSQL checks it at COMMIT, not at each statement, so a test that never commits never sees it fail.',
  },
  {
    id: 'sqlstate',
    term: 'SQLSTATE',
    definition:
      'The five-character error code that PostgreSQL returns with each error, such as 23505 (unique violation) or 40001 (serialization failure). Code and tests must check the code, not the message text.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd28-testcontainers',
    title: 'Real PostgreSQL in a test run',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'runner', kind: 'process', label: 'Test runner', sub: 'Vitest, 8 workers', col: 0, row: 0 },
      { id: 'ctr', kind: 'service', label: 'Container', sub: 'postgres:16.4', col: 1, row: 0 },
      { id: 'mig', kind: 'process', label: 'Migrations', sub: 'same as prod', col: 2, row: 0 },
      { id: 'tpl', kind: 'datastore', label: 'Template DB', sub: 'migrated schema', col: 3, row: 0 },
      { id: 'w1', kind: 'datastore', label: 'test_w1..w8', sub: 'copy per worker', col: 3, row: 1 },
      { id: 'cfg', kind: 'note', label: 'PG_MAJOR=16', sub: 'one config value', col: 1, row: 1 },
    ],
    edges: [
      { id: 'e1', from: 'runner', to: 'ctr', kind: 'sync', label: 'start' },
      { id: 'e2', from: 'mig', to: 'ctr', kind: 'sync', label: 'apply' },
      { id: 'e3', from: 'ctr', to: 'tpl', kind: 'link' },
      { id: 'e4', from: 'tpl', to: 'w1', kind: 'sync', label: 'TEMPLATE copy' },
      { id: 'e5', from: 'cfg', to: 'ctr', kind: 'link', label: 'image tag' },
    ],
    steps: [
      {
        caption: 'The test runner starts one PostgreSQL container. The image tag comes from the same config value that sets the production major version.',
        active: ['runner', 'ctr', 'cfg', 'e1', 'e5'],
        packet: 'e1',
      },
      {
        caption: 'The real migrations run once and build the schema in a template database. A mock has no schema at all.',
        active: ['mig', 'ctr', 'tpl', 'e2', 'e3'],
        packet: 'e2',
      },
      {
        caption: 'Each worker gets its own copy of the template. Tests in different workers cannot see each other, and every test can commit.',
        active: ['tpl', 'w1', 'e4'],
        packet: 'e4',
      },
    ],
  },
  {
    id: 'd28-race-test',
    title: 'A race test needs two connections',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'a', kind: 'process', label: 'Request A', sub: 'pool conn 1', col: 0, row: 0 },
      { id: 'b', kind: 'process', label: 'Request B', sub: 'pool conn 2', col: 2, row: 0 },
      { id: 'row', kind: 'datastore', label: 'products row', sub: 'stock = 1', col: 1, row: 1 },
    ],
    edges: [
      { id: 'ra', from: 'a', to: 'row', kind: 'sync', label: 'SELECT stock' },
      { id: 'rb', from: 'b', to: 'row', kind: 'sync', label: 'SELECT stock' },
      { id: 'ua', from: 'a', to: 'row', kind: 'sync', label: 'UPDATE -1', labelSide: 'b' },
      { id: 'ub', from: 'b', to: 'row', kind: 'sync', label: 'UPDATE -1', labelSide: 'b' },
    ],
    steps: [
      {
        caption: 'Request A reads `stock = 1` and decides that it can reserve.',
        active: ['a', 'row', 'ra'],
        packet: 'ra',
      },
      {
        caption: 'Request B reads `stock = 1` on a second connection before A writes. It also decides that it can reserve.',
        active: ['b', 'row', 'rb'],
        packet: 'rb',
      },
      {
        caption: 'A runs `SET stock = stock - 1` and commits. The row now has `stock = 0`.',
        active: ['a', 'row', 'ua'],
        packet: 'ua',
      },
      {
        caption: 'B already decided from its old read. Its UPDATE applies to the committed row: `stock = -1`. Both requests succeed.',
        active: ['b', 'row', 'ub'],
        failed: ['row'],
        packet: 'ub',
      },
    ],
  },
  {
    id: 'd28-fake-boundary',
    title: 'Real inside, fake at the boundary',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'svc', kind: 'service', label: 'orders-api', sub: 'under test', col: 0, row: 0 },
      { id: 'pg', kind: 'datastore', label: 'PostgreSQL', sub: 'real, container', col: 0, row: 1 },
      { id: 'fake', kind: 'process', label: 'Provider fake', sub: 'recorded replies', col: 2, row: 0 },
      { id: 'prov', kind: 'external', label: 'Payment provider', sub: 'not ours', col: 3, row: 0 },
      { id: 'ct', kind: 'note', label: 'contract test', sub: 'fake = provider?', col: 3, row: 1 },
    ],
    edges: [
      { id: 'q', from: 'svc', to: 'pg', kind: 'sync', label: 'SQL' },
      { id: 'c', from: 'svc', to: 'fake', kind: 'sync', label: 'POST /charges' },
      { id: 'v', from: 'ct', to: 'prov', kind: 'link', label: 'checks' },
      { id: 'v2', from: 'ct', to: 'fake', kind: 'link' },
    ],
    groups: [{ id: 'own', label: 'our service', col: 0, row: 0, w: 1, h: 2 }],
  },
];

export const lesson: Lesson = {
  id: '28.2',
  title: 'Integration tests with real dependencies',
  minutes: 24,
  objectives: [
    'Find tests that mock the database and so miss a constraint or transaction defect.',
    'Predict which of five data-access defects a mock, an emulator, and a real database can each show.',
    'Select a test isolation method for a test that checks commit behavior.',
  ],
  pretest: [
    {
      id: '28.2.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A repository test mocks the `pg` client and makes `query()` return `{ rowCount: 1 }`. The real INSERT uses an `ON CONFLICT` target that matches no unique index. What does the test do?',
      options: [
        {
          id: 'a',
          text: 'It passes. The mock never sends the SQL to PostgreSQL, so the error cannot happen.',
          correct: true,
          why: 'The mock returns the value the test gave it. Only PostgreSQL checks the conflict target and returns SQLSTATE 42P10.',
        },
        {
          id: 'b',
          text: 'It fails with SQLSTATE 42P10.',
          correct: false,
          why: 'That error comes from the PostgreSQL planner. A mock has no planner and no schema.',
        },
        {
          id: 'c',
          text: 'It fails, because the mock checks the SQL syntax.',
          correct: false,
          why: 'A mock does not parse SQL. Even an SQL parser would accept this statement: the syntax is valid, only the target is wrong for this schema.',
        },
      ],
      explanation: 'A mock can only confirm what the test author already believed. It cannot find a schema defect.',
    },
    {
      id: '28.2.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'Each test runs inside `BEGIN` and ends with `ROLLBACK`. A foreign key is `DEFERRABLE INITIALLY DEFERRED`. A test inserts a row that breaks it. What happens?',
      options: [
        {
          id: 'a',
          text: 'The test passes. PostgreSQL checks a deferred constraint at COMMIT, and the test never commits.',
          correct: true,
          why: 'A deferred check waits for the end of the transaction. ROLLBACK discards the work without the check.',
        },
        {
          id: 'b',
          text: 'The test fails at the INSERT with SQLSTATE 23503.',
          correct: false,
          why: 'That is the behavior of an immediate constraint. A deferred one is checked only at COMMIT.',
        },
        {
          id: 'c',
          text: 'The test fails at ROLLBACK.',
          correct: false,
          why: 'ROLLBACK does not check constraints. It only discards the changes.',
        },
      ],
      explanation: 'Rollback isolation is fast, but it removes the COMMIT step. Defects that appear at COMMIT need a test that commits.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'An agent adds `INSERT ... ON CONFLICT (idempotency_key) DO NOTHING` to `createOrder`. All 180 repository tests pass. They use a mocked `pg` client.',
    },
    {
      kind: 'p',
      text: 'At the first production request, PostgreSQL returns `there is no unique or exclusion constraint matching the ON CONFLICT specification` (SQLSTATE 42P10). The unique index is on `(tenant_id, idempotency_key)`. Checkout fails for 100% of requests for 9 minutes, until the rollback.',
    },
  ],
  segments: [
    {
      id: '28.2.s1',
      heading: 'What a mock cannot see',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:test-double|test double}} sees only the behavior that somebody built into it. A {{term:test-mock|mock}} returns what the test tells it to return. It does not parse SQL, check constraints, take locks, or apply isolation.',
        },
        {
          kind: 'table',
          head: ['Defect', 'Mock', 'Emulator (in-memory)', 'Real PostgreSQL'],
          rows: [
            ['Wrong `ON CONFLICT` target (42P10)', 'blind', 'sees it if it checks the schema', 'sees it'],
            ['Missing unique constraint, duplicate insert', 'blind', 'sees it if it models the index', 'sees it'],
            ['Foreign key error (23503)', 'blind', 'partly', 'sees it'],
            ['Deadlock or lock wait (40P01, 55P03)', 'blind', 'blind: no real locks', 'sees it with two connections'],
            ['Two writes outside one transaction', 'blind', 'blind: no isolation', 'sees it with a fault between the writes'],
          ],
        },
        {
          kind: 'p',
          text: '{{term:mock-drift|Mock drift}} is the result: the mock stays the same while the schema and the queries change. A {{term:dependency-emulator|emulator}} is closer, but it differs in locks, isolation, and limits. DynamoDB Local, for example, never throttles.',
        },
      ],
    },
    {
      id: '28.2.s2',
      heading: 'Real dependencies in tests',
      blocks: [
        {
          kind: 'p',
          text: '{{term:testcontainers|Testcontainers}} starts a real PostgreSQL container for the test run. Run the real migrations, then the tests. Take the image tag from the same config value that sets the production major version.',
        },
        { kind: 'diagram', diagramId: 'd28-testcontainers', caption: 'One container, the real migrations, one database copy per worker.' },
        {
          kind: 'notice',
          level: 'caution',
          text: 'A test image of `postgres:latest` runs the newest major version, 18 or later. `uuidv7()` exists only from PostgreSQL 18. A query that calls it passes there and fails on a PostgreSQL 16 primary with SQLSTATE 42883.',
        },
        {
          kind: 'p',
          text: 'Testcontainers needs a Docker daemon on the CI runner. AWS CodeBuild needs privileged mode for it. Keep deploy credentials out of a privileged test project.',
        },
      ],
    },
    {
      id: '28.2.s3',
      heading: 'Transaction and concurrency tests',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:check-then-act|check-then-act}} race (09.6) needs two real connections at the same time. A test with one connection, or one shared transaction, cannot show it. Send two requests in parallel, then assert the final row state.',
        },
        { kind: 'diagram', diagramId: 'd28-race-test', caption: 'Two connections read the same stock before either one writes.' },
        {
          kind: 'p',
          text: 'Assert the {{term:sqlstate|SQLSTATE}} codes that the code handles: 23505 unique, 23503 foreign key, 40001 serialization failure, 40P01 deadlock, 55P03 lock timeout. A test that matches the message text breaks when the message changes.',
        },
        {
          kind: 'ask',
          question: 'An agent test calls `reserveStock` twice with `await` between the calls. Can it show the race?',
          answer:
            'No. The second call starts after the first call commits, so it reads `stock = 0` and fails correctly. The race needs both reads to happen before either write. Start both calls, then await both with `Promise.all`.',
        },
      ],
    },
    {
      id: '28.2.s4',
      heading: 'Isolation between tests',
      blocks: [
        {
          kind: 'p',
          text: '{{term:test-isolation|Test isolation}} keeps one test from seeing the data of another. Each method has a cost and a blind spot.',
        },
        {
          kind: 'table',
          head: ['Method', 'Speed', 'Runs COMMIT', 'Second connection sees data', 'Parallel safe'],
          rows: [
            ['Rollback per test', 'fastest', 'no', 'no', 'yes'],
            ['Truncate per test', 'slower (tens of ms)', 'yes', 'yes', 'only with a database per worker'],
            ['Template database per worker', 'fast after setup', 'yes', 'yes', 'yes'],
          ],
        },
        {
          kind: 'p',
          text: '{{term:rollback-isolation|Rollback isolation}} never runs COMMIT, so a {{term:deferred-constraint|deferred constraint}} never fires. It also hides the test data from code that takes a second connection from the pool. A {{term:template-database|template database}} per worker gives a clean, committed copy fast.',
        },
      ],
    },
    {
      id: '28.2.s5',
      heading: 'When a fake is correct',
      blocks: [
        {
          kind: 'p',
          text: 'Use a {{term:test-fake|fake}} or recorded responses for an external API that you do not own, such as a payment provider. A contract test (28.3) checks that the fake still matches the provider. Do not fake your own database.',
        },
        { kind: 'diagram', diagramId: 'd28-fake-boundary', caption: 'Real dependencies inside the service boundary. A checked fake outside it.' },
      ],
    },
  ],
  worked: {
    title: 'Replace a mocked race test with a real one',
    problem: [
      {
        kind: 'p',
        text: 'The mocked test of `reserveStock` passes. Production oversells: stock goes to -1 under parallel orders. Write a real-database test that shows the race.',
      },
      {
        kind: 'artifact',
        artifact: {
          title: 'inventory/reserveStock.ts (current code)',
          language: 'ts',
          lines: [
            'export async function reserveStock(pool: Pool, productId: string) {',
            "  const { rows } = await pool.query('SELECT stock FROM products WHERE id = $1', [productId]);",
            "  if (rows[0].stock < 1) throw new ConflictError('out of stock');",
            "  await pool.query('UPDATE products SET stock = stock - 1 WHERE id = $1', [productId]);",
            '}',
          ],
        },
      },
    ],
    steps: [
      { text: 'Start PostgreSQL 16 with Testcontainers and run the real migrations.', fade: 0 },
      { text: 'Insert one product with `stock = 1`.', fade: 0 },
      { text: 'Start two `reserveStock` calls on two pool connections, then await both with `Promise.allSettled`.', fade: 0 },
      { text: 'Assert one success and one `ConflictError`, which the handler maps to 409.', fade: 1 },
      { text: 'Assert `stock = 0` in the database, not -1.', fade: 1 },
      {
        text: 'Run the test on the current code. It fails: both calls succeed and stock is -1. The test can see the race.',
        fade: 2,
      },
      {
        text: 'Apply the fix: `UPDATE products SET stock = stock - 1 WHERE id = $1 AND stock > 0`, and throw when `rowCount` is 0. Run the test again: it passes.',
        fade: 0,
      },
    ],
    result:
      'The test fails on the old code and passes on the fix. It uses two connections at the same time and checks the stored state, so a mock could never replace it.',
  },
  failureModes: [
    {
      title: 'Mock drift',
      symptom: 'CI is green, and the first production request of a query change fails.',
      signals:
        'A new SQLSTATE such as 42P10 or 23503 appears in production logs in the minute after the deploy. The repository tests call `vi.mock("pg")`.',
      fix: 'Run every repository test against real PostgreSQL with the real migrations. Keep mocks for logic that does not touch SQL.',
    },
    {
      title: 'Rollback isolation hides a commit error',
      symptom: 'Tests pass, and production writes fail at the end of the transaction.',
      signals:
        'Production logs show `insert or update on table "order_items" violates foreign key constraint` at COMMIT. The constraint is `DEFERRABLE INITIALLY DEFERRED`. The test helper wraps each test in `BEGIN` and `ROLLBACK`.',
      fix: 'Add commit-path tests that use truncate or a template database per worker.',
    },
    {
      title: 'Version drift',
      symptom: 'A query passes every test and fails only in production.',
      signals:
        '`ERROR: function uuidv7() does not exist` (SQLSTATE 42883) in production. The test image tag is `postgres:latest`, and production runs PostgreSQL 16.',
      fix: 'Pin one major version for tests and production, from the same config value.',
    },
  ],
  drill: {
    id: '28.2.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt:
      'An agent PR adds idempotent order creation and a credit transfer, with tests. CI is green. Review the repository, its tests, and the test config. Mark each defect.',
    artifact: {
      title: 'orders/ordersRepo.ts, orders/ordersRepo.test.ts, .env.test (agent PR)',
      language: 'ts',
      lines: [
        '// orders/ordersRepo.ts',
        "import { Pool } from 'pg';",
        'export const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 20 });',
        '',
        '// migration 0042: CREATE UNIQUE INDEX orders_tenant_idem ON orders (tenant_id, idempotency_key);',
        'export async function createOrder(o: NewOrder) {',
        '  const res = await pool.query(',
        '    `INSERT INTO orders (id, tenant_id, idempotency_key, total_cents)',
        '     VALUES ($1, $2, $3, $4)',
        '     ON CONFLICT (idempotency_key) DO NOTHING',
        '     RETURNING id`,',
        '    [o.id, o.tenantId, o.idempotencyKey, o.totalCents],',
        '  );',
        '  return res.rowCount === 1 ? { created: true } : { created: false };',
        '}',
        '',
        'export async function transferCredits(from: string, to: string, amount: number) {',
        "  await pool.query('UPDATE accounts SET credits = credits - $1 WHERE id = $2', [amount, from]);",
        "  await pool.query('UPDATE accounts SET credits = credits + $1 WHERE id = $2', [amount, to]);",
        '}',
        '',
        '// orders/ordersRepo.test.ts',
        'const { mockQuery } = vi.hoisted(() => ({ mockQuery: vi.fn() }));',
        "vi.mock('pg', () => ({ Pool: vi.fn(function () { return { query: mockQuery }; }) }));",
        '',
        "it('creates an order once per idempotency key', async () => {",
        '  mockQuery.mockResolvedValueOnce({ rowCount: 1, rows: [{ id: "o1" }] });',
        '  expect(await createOrder(sampleOrder)).toEqual({ created: true });',
        '});',
        '',
        "it('transfers credits', async () => {",
        '  mockQuery.mockResolvedValue({ rowCount: 1 });',
        "  await transferCredits('a1', 'a2', 50);",
        '  expect(mockQuery).toHaveBeenCalledTimes(2);',
        '});',
        '',
        "it('charges through the payment provider', async () => {",
        "  nock('https://api.payprovider.example').post('/v1/charges').reply(201, recorded.chargeOk);",
        '  // provider responses are recorded fixtures; payprovider.contract.test.ts checks them',
        "  expect(await charge(sampleOrder)).toMatchObject({ status: 'succeeded' });",
        '});',
        '',
        '# .env.test (committed)',
        'DATABASE_URL=postgres://app:Stg-9f2k!pQ@orders-staging.cluster-c1x2.eu-west-1.rds.amazonaws.com:5432/orders',
        '# staging is refreshed nightly from a production snapshot',
      ],
    },
    defects: [
      {
        lines: [10, 27],
        title: 'The conflict target does not match the unique index, and the mock hides it',
        why: 'The unique index is on `(tenant_id, idempotency_key)`. PostgreSQL rejects `ON CONFLICT (idempotency_key)` with SQLSTATE 42P10 on every insert. The mock returns `rowCount: 1`, so the test can never fail.',
        fix: 'Use `ON CONFLICT (tenant_id, idempotency_key) DO NOTHING`. Run the test against real PostgreSQL with migration 0042, and insert the same key twice.',
      },
      {
        lines: [18, 19, 34],
        title: 'Two updates with no transaction, tested only by call count',
        why: 'Each `pool.query` can use a different connection and commits alone. A crash or error after the first update loses credits. The test checks only that `query` ran twice.',
        fix: 'Run both updates in one transaction on one client (`BEGIN` ... `COMMIT`). Test it on real PostgreSQL: fail the second update, then assert that both balances are unchanged.',
      },
      {
        lines: [44, 45],
        title: 'A committed credential to a database that holds production data',
        why: 'The password is in the repository history for every reader. The staging database is a copy of production, so the leak exposes customer data. Tests also write into a shared database.',
        fix: 'Remove the file and rotate the password. Point tests at the local Testcontainers database, which needs no secret. Mask production data before it reaches staging.',
      },
    ],
    decoys: [
      {
        lines: [38, 39],
        why: 'The payment provider is an external API that the team does not own. Recorded responses are correct here, and a separate contract test checks that the fixtures still match the provider.',
      },
      {
        lines: [3],
        why: 'A pool of 20 connections is a normal setting for one service instance. It is not part of the defects here.',
      },
    ],
    explanation:
      'Every test in this PR passes because the mock returns what the test wants. Two defects that a real database would show in seconds ship to production. The committed URL adds a data exposure: it points at a copy of production data.',
  },
  retrieval: [
    {
      id: '28.2.r1',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      multiple: true,
      prompt:
        'A team replaces its mock with an in-memory PostgreSQL emulator. The emulator parses SQL and checks unique indexes, but it runs one statement at a time and has no row locks. Which defects can the new tests now show? Select all that apply.',
      options: [
        {
          id: 'a',
          text: 'An `ON CONFLICT` target that matches no unique index.',
          correct: true,
          why: 'The emulator parses the statement and knows the indexes, so it can reject the target.',
        },
        {
          id: 'b',
          text: 'A duplicate insert when the migration forgot the unique index.',
          correct: true,
          why: 'The emulator runs the real migrations. The second insert succeeds, so a test that asserts one row fails.',
        },
        {
          id: 'c',
          text: 'Two parallel requests that both reserve the last item.',
          correct: false,
          why: 'The race needs two sessions that interleave. An emulator that runs one statement at a time cannot interleave them.',
        },
        {
          id: 'd',
          text: 'A deadlock between two transactions that lock rows in a different order.',
          correct: false,
          why: 'A deadlock needs real row locks. With no locks, both transactions finish.',
        },
      ],
      explanation:
        'An emulator closes some gaps of a mock, but concurrency defects need the real engine with real locks and isolation.',
    },
    {
      id: '28.2.r2',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c'],
      justify: true,
      prompt:
        'You need a test that proves a deferred foreign key on `order_items` rejects an orphan row. The suite runs on 8 parallel workers. Which isolation method do you select?',
      options: [
        {
          id: 'a',
          text: 'A template database per worker, so the test can COMMIT on a clean copy.',
          correct: true,
          why: 'The deferred constraint fires only at COMMIT. A database per worker keeps parallel tests apart, and the copy from a template is fast.',
        },
        {
          id: 'b',
          text: 'Rollback per test, because it is the fastest.',
          correct: false,
          why: 'The test never commits, so the deferred check never runs. The test passes on broken code.',
        },
        {
          id: 'c',
          text: 'Truncate per test in one shared database for all 8 workers.',
          correct: false,
          why: 'Truncate commits, but one worker truncates the tables while others still run. Tests then fail at random.',
        },
        {
          id: 'd',
          text: 'Mock the database and assert that the INSERT was called.',
          correct: false,
          why: 'A mock has no constraints. It cannot show the rejection that the test must prove.',
        },
      ],
      explanation:
        'Select the isolation method that keeps the behavior under test. For commit-time checks, the test must commit.',
    },
    {
      id: '28.2.r3',
      type: 'order',
      exercise: 'order',
      proofs: ['b'],
      prompt: 'Put the steps of a real-database race test in order.',
      items: [
        { id: 'a', text: 'Start PostgreSQL at the production major version and run the real migrations.' },
        { id: 'b', text: 'Insert the starting state, such as one product with `stock = 1`.' },
        { id: 'c', text: 'Start two calls on two connections, then await both.' },
        { id: 'd', text: 'Assert one success, one 409, and `stock = 0` in the table.' },
        { id: 'e', text: 'Run the test on the old code and confirm that it fails.' },
      ],
      explanation:
        'The last step proves that the test can see the race. A race test that passes on broken code checks nothing.',
    },
    {
      id: '28.2.r4',
      type: 'choice',
      exercise: 'recall',
      proofs: ['b'],
      prompt:
        'A team runs Testcontainers in an AWS CodeBuild project with privileged mode on. The same project also has the IAM role that runs `terraform apply` for production. What is the risk?',
      options: [
        {
          id: 'a',
          text: 'Any test or dependency code runs with Docker host access and the production deploy role, so a compromised package can change production.',
          correct: true,
          why: 'Privileged mode gives the build full Docker access. Test dependencies run in the same project as the deploy credentials, so one bad package reaches production.',
        },
        {
          id: 'b',
          text: 'Privileged mode makes the tests slower.',
          correct: false,
          why: 'Privileged mode does not change test speed. The concern is the trust boundary, not performance.',
        },
        {
          id: 'c',
          text: 'There is no risk, because CodeBuild projects are isolated.',
          correct: false,
          why: 'The isolation is between projects. Inside one project, every step shares the role and the Docker access.',
        },
      ],
      explanation:
        'Run real-dependency tests in a separate CI project with no deploy credentials. Keep the deploy role in a different project.',
    },
    {
      id: '28.2.r5',
      type: 'choice',
      exercise: 'defect',
      proofs: ['b'],
      prompt:
        'A test of a payment-capture handler asserts `expect(err.message).toContain("duplicate key")`. The handler maps this error to 409. What is wrong with the assertion?',
      options: [
        {
          id: 'a',
          text: 'It depends on the message text. The test must assert SQLSTATE 23505, which the code uses to decide.',
          correct: true,
          why: 'Message text can change with the server version and locale settings. The SQLSTATE is the stable contract.',
        },
        {
          id: 'b',
          text: 'Nothing. The message always contains "duplicate key".',
          correct: false,
          why: 'Messages are translated with `lc_messages` and can change between versions. The code must not branch on them either.',
        },
        {
          id: 'c',
          text: 'It must assert the constraint name instead.',
          correct: false,
          why: 'The constraint name helps a reader, but the decision in code is the error class. Assert the SQLSTATE first.',
        },
      ],
      explanation: 'Code and tests branch on SQLSTATE codes. Message text is for humans.',
    },
  ],
  checklist: [
    'Tests that touch SQL run against a real database with the real migrations, not a mocked client.',
    'The test database image is pinned to the production major version from one config value.',
    'A concurrency test starts two calls on two connections at the same time and asserts the stored state.',
    'At least one test commits, so deferred constraints and commit errors can fire.',
    'Fakes exist only for external APIs, and a contract test checks each one.',
    'Test database credentials are local and not committed, and tests never use a copy of production data.',
  ],
  glossary: [
    'test-double',
    'test-mock',
    'test-fake',
    'dependency-emulator',
    'testcontainers',
    'mock-drift',
    'test-isolation',
    'rollback-isolation',
    'template-database',
    'deferred-constraint',
    'sqlstate',
  ],
};
