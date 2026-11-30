import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'connection-budget',
    term: 'Connection budget',
    definition:
      'The database connections that one client may use: `max_connections` minus reserved slots, other services, and admin slots. A design must keep each client inside its budget at peak.',
  },
  {
    id: 'connections-per-environment',
    term: 'Connections per environment',
    definition:
      'The database connections that one function environment opens. It equals the queries that one invocation runs in parallel, if the pool allows them.',
  },
  {
    id: 'connection-churn',
    term: 'Connection churn',
    definition:
      'Many short-lived database connections, each with its own TCP, TLS, and authentication setup. It costs latency for the client and CPU for the server, which starts a process per connection.',
  },
  {
    id: 'idle-session-timeout',
    term: 'idle_session_timeout',
    definition:
      'A PostgreSQL 14+ setting that ends a session that is idle, outside a transaction, for longer than the given time. It cleans up sessions of clients that vanished without a close.',
    aws: 'RDS parameter group or ALTER ROLE ... SET',
  },
  {
    id: 'rds-proxy',
    term: 'RDS Proxy',
    definition:
      'A managed connection pooler for RDS and Aurora. It keeps a pool of database connections and shares them between many client connections, and it caps its share of `max_connections`.',
    aws: 'Amazon RDS Proxy',
    gcp: 'PgBouncer that you run (Cloud SQL Auth Proxy is not a pooler)',
    azure: 'Built-in PgBouncer (Azure Database for PostgreSQL flexible server)',
  },
  {
    id: 'connection-multiplexing',
    term: 'Connection multiplexing',
    definition:
      'A pooler gives a database connection to a client only for one transaction, then gives it to another client. Many clients then share few server connections.',
    aws: 'RDS Proxy multiplexing',
  },
  {
    id: 'borrow-timeout',
    term: 'Borrow timeout',
    definition:
      'How long a client of a pooler waits for a free database connection before it gets an error. On RDS Proxy the default is 120 s, so a waiting function holds its environment that long.',
    aws: 'RDS Proxy ConnectionBorrowTimeout',
  },
  {
    id: 'rds-data-api',
    term: 'Data API',
    definition:
      'An HTTP API that runs SQL on an Aurora cluster, with no database connection held by the client. Each call is a separate HTTPS request.',
    aws: 'RDS Data API (Aurora only)',
  },
  {
    id: 'iam-database-authentication',
    term: 'IAM database authentication',
    definition:
      'Database login with a short-lived token signed by the IAM role of the caller, instead of a stored password. The token is valid for 15 minutes.',
    aws: 'RDS IAM database authentication',
    gcp: 'Cloud SQL IAM database authentication',
    azure: 'Microsoft Entra authentication for PostgreSQL',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd20-conn-math',
    title: 'Function concurrency × connections per environment',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'e1', kind: 'process', label: 'environment 1', sub: 'Promise.all x3', col: 0, row: 0 },
      { id: 'e2', kind: 'process', label: 'environment 2', sub: 'Promise.all x3', col: 0, row: 1 },
      { id: 'e3', kind: 'process', label: 'environment 600', sub: 'Promise.all x3', col: 0, row: 2 },
      { id: 'db', kind: 'datastore', label: 'orders-db', sub: 'max_conn 1,700', col: 2, row: 1 },
      { id: 'api', kind: 'service', label: 'orders-api', sub: '20 tasks x 10', col: 3, row: 0 },
      { id: 'n', kind: 'note', label: '600 x 3 = 1,800', sub: 'more than 1,700', col: 2, row: 2 },
    ],
    edges: [
      { id: 'm1', from: 'e1', to: 'db', kind: 'sync', label: '3 conns' },
      { id: 'm2', from: 'e2', to: 'db', kind: 'sync', label: '3 conns' },
      { id: 'm3', from: 'e3', to: 'db', kind: 'sync', label: '3 conns' },
      { id: 'm4', from: 'api', to: 'db', kind: 'sync', label: '200 conns' },
    ],
    groups: [{ id: 'fn', label: 'import-fn', col: 0, row: 0, w: 1, h: 3 }],
    failures: ['m4'],
  },
  {
    id: 'd20-frozen-conns',
    title: 'Sessions that stay after the burst',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'lam', kind: 'service', label: 'Lambda service', sub: 'freeze, remove', col: 0, row: 0 },
      { id: 'env', kind: 'process', label: 'environment', sub: 'pool at module', col: 1, row: 0 },
      { id: 'db', kind: 'datastore', label: 'orders-db', sub: 'PostgreSQL 16', col: 3, row: 0 },
      { id: 'ses', kind: 'process', label: 'server session', sub: 'state idle', col: 3, row: 1 },
    ],
    edges: [
      { id: 'f1', from: 'lam', to: 'env', kind: 'link', label: 'lifecycle' },
      { id: 'f2', from: 'env', to: 'db', kind: 'sync', label: 'TCP+TLS+auth' },
      { id: 'f3', from: 'db', to: 'ses', kind: 'link', label: 'one process' },
    ],
    steps: [
      { caption: 'A burst starts 600 environments. Each one opens its connections, and the server starts one process per session.', active: ['env', 'f2', 'db', 'ses', 'f3'], packet: 'f2' },
      { caption: 'Traffic drops. Lambda freezes the environments. Their sessions stay open and idle, and the pool timers cannot run.', active: ['lam', 'f1', 'env', 'ses'] },
      { caption: 'Later Lambda removes the environments. The sockets vanish with no clean close, so the server does not know.', active: ['lam', 'env'], failed: ['f2'] },
      { caption: 'The server ends each session when `idle_session_timeout` passes, or much later by TCP keepalive.', active: ['db', 'ses', 'f3'] },
    ],
  },
  {
    id: 'd20-proxy',
    title: 'RDS Proxy between functions and the database',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'c1', kind: 'process', label: 'environment', sub: 'client conn', col: 0, row: 0 },
      { id: 'c2', kind: 'process', label: 'environment', sub: 'client conn', col: 0, row: 1 },
      { id: 'c3', kind: 'process', label: 'environment', sub: 'pinned', col: 0, row: 2 },
      { id: 'px', kind: 'balancer', label: 'RDS Proxy', sub: 'pool, multiplex', col: 1, row: 1 },
      { id: 'db', kind: 'datastore', label: 'orders-db', sub: 'few sessions', col: 3, row: 1 },
      { id: 'n', kind: 'note', label: 'MaxConn% 40', sub: 'cap on proxy share', col: 3, row: 2 },
    ],
    edges: [
      { id: 'p1', from: 'c1', to: 'px', kind: 'sync' },
      { id: 'p2', from: 'c2', to: 'px', kind: 'sync' },
      { id: 'p3', from: 'c3', to: 'px', kind: 'sync', label: 'SET, PREPARE' },
      { id: 'p4', from: 'px', to: 'db', kind: 'sync', label: 'shared conns' },
    ],
    failures: ['c3'],
  },
];

export const lesson: Lesson = {
  id: '20.4',
  title: 'Serverless and relational databases',
  minutes: 25,
  objectives: [
    'Find the connection-exhaustion defect when functions connect directly to a database.',
    'Calculate the peak connection count from function concurrency and connections per environment, and compare it with the connection budget under `max_connections`.',
    'Run a connection-exhaustion incident: declare it, cap the function as the first mitigation, and record a timeline and a five-line postmortem.',
  ],
  pretest: [
    {
      id: '20.4.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A queue-triggered function opens a `pg` pool with `max: 10` at module scope. Each invocation runs 3 queries in parallel. The poller scales the function to 400 environments. How many database connections can it open?',
      options: [
        {
          id: 'a',
          text: 'About 1,200: 400 environments × 3 parallel queries.',
          correct: true,
          why: 'One environment runs one invocation, so it uses at most the parallel queries of that invocation. The pool opens 3 connections in each environment.',
        },
        {
          id: 'b',
          text: 'About 4,000: 400 × the pool maximum of 10.',
          correct: false,
          why: 'The pool opens connections only when queries wait for one. One invocation never needs more than 3 at once.',
        },
        {
          id: 'c',
          text: '10, because the pool is shared at module scope.',
          correct: false,
          why: 'Module scope is shared across invocations in one environment, not across environments. Each environment has its own pool.',
        },
        {
          id: 'd',
          text: '400, one per environment.',
          correct: false,
          why: 'This is true only if the code runs its queries one after the other, or the pool maximum is 1.',
        },
      ],
      explanation:
        'Peak connections = function concurrency × connections per environment. The pool maximum is only a ceiling on the second factor.',
    },
    {
      id: '20.4.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A burst of function traffic ends at 02:00. At 03:00 there is almost no traffic, but the database still shows 900 connections from the function role. Why?',
      options: [
        {
          id: 'a',
          text: 'Frozen or removed environments left their sessions open, and the server has no idle session timeout.',
          correct: true,
          why: 'A frozen environment cannot run timers to close idle connections. When Lambda removes it, the socket vanishes with no clean close.',
        },
        {
          id: 'b',
          text: 'The function has a connection leak in the handler.',
          correct: false,
          why: 'A leak grows with invocations. Here the count stays after the invocations stop, which points to environments that no longer run.',
        },
        {
          id: 'c',
          text: 'PostgreSQL keeps connections for reuse by other clients.',
          correct: false,
          why: 'PostgreSQL has no built-in pool. Each session belongs to one client connection until one side closes it.',
        },
        {
          id: 'd',
          text: 'The metric is delayed by one hour.',
          correct: false,
          why: '`DatabaseConnections` is a 1-minute metric. The sessions are real, and `pg_stat_activity` shows them.',
        },
      ],
      explanation: 'Function sessions outlive the burst. A server-side `idle_session_timeout` or a pooler cleans them up.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: '`orders-db` is RDS for PostgreSQL 16 on `db.r6g.large`, and `SHOW max_connections` returns about 1,700. The ECS service `orders-api` uses 20 tasks × a pool of 10 = 200 connections.',
    },
    {
      kind: 'p',
      text: 'An agent adds `import-fn`, a Lambda function on an SQS queue. A partner uploads 2 million rows. The poller scales `import-fn` to 600 environments, and each runs 3 queries in parallel. At 14:12 `DatabaseConnections` is flat at the maximum. `orders-api` logs `FATAL: sorry, too many clients already`, and all checkouts fail.',
    },
  ],
  segments: [
    {
      id: '20.4.s1',
      heading: 'The connection math',
      blocks: [
        {
          kind: 'p',
          text: 'Peak connections = function concurrency × {{term:connections-per-environment}}. One environment serves one invocation, so a pool larger than the parallel queries of one invocation gives no throughput. Each `Promise.all` query opens its own connection.',
        },
        { kind: 'diagram', diagramId: 'd20-conn-math', caption: 'The function takes the slots that orders-api needs to reconnect.' },
        {
          kind: 'p',
          text: 'Each PostgreSQL connection is a server process with its own memory. So a large {{term:max-connections}} costs memory, and the setting is static: a change needs a reboot.',
        },
        {
          kind: 'ask',
          question: 'Why does `orders-api` fail, when it holds its own pool of 200?',
          answer:
            'Pools close idle connections and open new ones, and new tasks start with empty pools. Each new connection needs a free slot. When the function holds all slots, every reconnect gets `too many clients already`.',
        },
      ],
    },
    {
      id: '20.4.s2',
      heading: 'Connections that stay after the burst',
      blocks: [
        {
          kind: 'p',
          text: 'A connection opened in the handler costs TCP, TLS, and authentication on each invocation (03.2, 03.7). This {{term:connection-churn}} adds latency and server CPU. A connection opened at module scope is reused on warm invocations, which is better.',
        },
        { kind: 'diagram', diagramId: 'd20-frozen-conns', caption: 'A module-scope connection outlives the traffic that needed it.' },
        {
          kind: 'p',
          text: 'A frozen environment keeps its connection open. When Lambda removes it, the socket closes with no clean session end, so `DatabaseConnections` stays high after the traffic drops. Server-side {{term:idle-session-timeout}} (PostgreSQL 14+) ends these sessions.',
        },
        {
          kind: 'artifact',
          artifact: {
            title: 'Set an idle timeout for the function role only',
            language: 'sql',
            lines: ["ALTER ROLE import_fn SET idle_session_timeout = '5min';", '-- applies to new sessions of import_fn; orders_api keeps its own pool rules'],
          },
        },
      ],
    },
    {
      id: '20.4.s3',
      heading: 'The connection budget and the concurrency cap',
      blocks: [
        {
          kind: 'p',
          text: 'The {{term:connection-budget}} for functions = `max_connections` − reserved slots − other services − admin and migration slots. Cap = budget ÷ connections per environment.',
        },
        {
          kind: 'table',
          head: ['Budget line', 'Connections'],
          rows: [
            ['`max_connections` (db.r6g.large default)', '1,700'],
            ['Reserved superuser slots', '− 3'],
            ['`orders-api` (20 tasks × 10)', '− 200'],
            ['Admin and migrations', '− 20'],
            ['Safety margin for new tasks during deploys', '− 77'],
            ['Budget for `import-fn`', '1,400 → cap 1,400 ÷ 3 ≈ 466 environments'],
          ],
        },
        {
          kind: 'p',
          text: 'Apply the cap where the work enters. A queue consumer gets event source maximum concurrency, and the queue holds the excess as backpressure. A synchronous function gets reserved concurrency, and excess calls get HTTP 429 and must retry.',
        },
        {
          kind: 'ask',
          question: 'Why is `max: 1` in the pool not enough as the only control?',
          answer:
            'It limits connections per environment, not the number of environments. The poller can still start up to 1,000 environments, the default account limit. So the function can still open 1,000 connections.',
        },
      ],
    },
    {
      id: '20.4.s4',
      heading: 'A pooler in front: RDS Proxy and other paths',
      blocks: [
        {
          kind: 'p',
          text: '{{term:rds-proxy|RDS Proxy}} is an {{term:external-pooler}}. It keeps a pool of database connections and shares them between transactions of many clients, which is {{term:connection-multiplexing}}. `MaxConnectionsPercent` caps the proxy share of `max_connections`.',
        },
        { kind: 'diagram', diagramId: 'd20-proxy', caption: 'Many client connections share a few database connections. A pinned client keeps one for its whole session.' },
        {
          kind: 'list',
          items: [
            '{{term:session-pinning|Session pinning}}: `SET`, `PREPARE`, temporary tables, and advisory locks (13.4) keep a client on one database connection. Watch `DatabaseConnectionsCurrentlySessionPinned`.',
            'A client that waits for a connection waits up to the {{term:borrow-timeout}} (default 120 s). Its duration and its concurrency increase, so the proxy does not remove the need for a cap.',
            'Cost: $0.015 per vCPU-hour of the database instance, minimum 2 vCPU. For `db.r6g.large`, about $22 per month.',
            'Other paths: the {{term:rds-data-api}} on Aurora, PgBouncer that you run, or a store with an HTTP API such as DynamoDB.',
          ],
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'Do not put the database password in a plain function environment variable. Anyone with `lambda:GetFunctionConfiguration` can read it, and Terraform state stores it. Use a secret store or {{term:iam-database-authentication}}.',
        },
      ],
    },
  ],
  worked: {
    title: 'Run the 14:12 connection-exhaustion incident',
    problem: [
      {
        kind: 'metric',
        chart: {
          title: 'orders-db DatabaseConnections and import-fn ConcurrentExecutions',
          unit: 'count',
          x: ['14:00', '14:04', '14:08', '14:12', '14:16', '14:20'],
          series: [
            { label: 'DatabaseConnections', points: [260, 610, 1240, 1697, 1697, 1697] },
            { label: 'import-fn ConcurrentExecutions', points: [0, 120, 340, 600, 600, 600] },
          ],
          threshold: { value: 1700, label: 'max_connections' },
        },
      },
      {
        kind: 'artifact',
        artifact: {
          title: 'orders-api log, 14:13',
          language: 'log',
          lines: [
            '{"level":"error","time":"2026-11-30T14:13:02.118Z","service":"orders-api","msg":"db connect failed","code":"53300","err":"FATAL: sorry, too many clients already"}',
            '{"level":"error","time":"2026-11-30T14:13:02.140Z","service":"orders-api","route":"POST /checkout","status":503,"duration_ms":12}',
          ],
        },
      },
      {
        kind: 'artifact',
        artifact: {
          title: 'psql as the master user, in a reserved admin slot',
          language: 'sql',
          lines: [
            "SELECT usename, state, count(*), max(now() - state_change) AS oldest FROM pg_stat_activity WHERE backend_type = 'client backend' GROUP BY 1, 2 ORDER BY 3 DESC;",
            '  usename   | state  | count |     oldest',
            '------------+--------+-------+-----------------',
            ' import_fn  | idle   |  1402 | 00:07:12.418302',
            ' import_fn  | active |   210 | 00:00:03.902114',
            ' orders_api | active |    49 | 00:00:00.311207',
            ' orders_api | idle   |    31 | 00:00:41.007913',
          ],
        },
      },
    ],
    steps: [
      {
        text: 'Declare the incident. All checkouts fail, so it has the highest severity. Name an incident lead and start the timeline: 14:12 connections at maximum, 14:13 first checkout errors.',
        fade: 0,
      },
      { text: 'Find the cause: `import_fn` holds 1,612 of about 1,700 sessions, and 1,402 of them are idle. `orders_api` has only 80.', fade: 1 },
      {
        text: 'First mitigation: disable the event source mapping (`aws lambda update-event-source-mapping --uuid <id> --no-enabled`). The messages stay in the queue with no receive-count increase.',
        fade: 2,
      },
      {
        text: 'Reject the wrong choices. "Reboot the database" adds downtime, and 600 environments reconnect in seconds. "Raise `max_connections`" needs a reboot and more memory. "Reserved concurrency 0" throttles the poller and can move messages to the DLQ.',
        fade: 0,
      },
      { text: "End the idle function sessions: `SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE usename = 'import_fn' AND state = 'idle';`", fade: 1 },
      { text: 'Verify: `orders-api` errors at zero and `DatabaseConnections` under 1,000. Record the time in the timeline.', fade: 0 },
      {
        text: 'Enable the mapping again with `maximum_concurrency = 100` and pool `max: 1`. Write a five-line postmortem with actions: a connection budget in the design, RDS Proxy, and an alarm at 80% of `max_connections`.',
        fade: 2,
      },
    ],
    result:
      'The cap at the entry point stopped the impact in minutes, and the queue kept the import work. The postmortem moves the connection budget into every design that adds a database client.',
  },
  failureModes: [
    {
      title: 'Connection exhaustion',
      symptom: 'Every service that uses the database fails to connect at the same time.',
      signals:
        '`FATAL: sorry, too many clients already` (SQLSTATE 53300) in each service. `DatabaseConnections` flat at the maximum. Function concurrency high.',
      fix: 'Cap the function concurrency, use one connection per environment, and put RDS Proxy in front.',
    },
    {
      title: 'Connections stay high with no traffic',
      symptom: 'The database is close to its connection limit at night, with almost no queries.',
      signals:
        '`DatabaseConnections` about 900 at 03:00. `pg_stat_activity` shows many `idle` sessions of the function role with an old `state_change`.',
      fix: "`ALTER ROLE import_fn SET idle_session_timeout = '5min'`, or RDS Proxy.",
    },
    {
      title: 'Pinning removes the proxy benefit',
      symptom: 'Behind RDS Proxy, the functions still exhaust the database connections, and their duration rises.',
      signals:
        '`DatabaseConnectionsCurrentlySessionPinned` is close to the client connection count. Function durations rise toward the 120 s borrow timeout.',
      fix: 'Remove session-level `SET` and named `PREPARE` from the function path. Move advisory-lock jobs off the proxy.',
    },
  ],
  drill: {
    id: '20.4.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt:
      'An agent wrote `import-fn` for the partner upload. The database is `orders-db` with about 1,700 `max_connections`, shared with `orders-api`. Mark each defect that can exhaust the database or expose it. Some suspicious lines are correct.',
    artifact: {
      title: 'import-fn/handler.ts and infra/import.tf (agent output)',
      language: 'text',
      lines: [
        '// import-fn/handler.ts',
        "import type { SQSEvent, SQSBatchResponse } from 'aws-lambda';",
        "import { Pool } from 'pg';",
        '',
        '// pool at module scope: warm invocations reuse connections',
        'const pool = new Pool({',
        '  host: process.env.DB_HOST,',
        "  user: 'import_fn',",
        '  password: process.env.DB_PASSWORD,',
        "  database: 'orders',",
        '  max: 10,',
        '  idleTimeoutMillis: 30000,',
        '});',
        '',
        'export async function handler(event: SQSEvent): Promise<SQSBatchResponse> {',
        '  const batchItemFailures: { itemIdentifier: string }[] = [];',
        '  for (const record of event.Records) {',
        '    try {',
        '      const row = JSON.parse(record.body);',
        '      const [product, price, batch] = await Promise.all([',
        "        pool.query('SELECT id FROM products WHERE sku = $1', [row.sku]),",
        "        pool.query('SELECT amount FROM partner_prices WHERE partner_id = $1 AND sku = $2', [row.partnerId, row.sku]),",
        "        pool.query('SELECT status FROM import_batches WHERE id = $1', [row.batchId]),",
        '      ]);',
        "      if (batch.rows[0]?.status !== 'open') continue; // cancelled batch: skip the row",
        "      await pool.query('INSERT INTO import_rows (batch_id, line_no, product_id, amount) VALUES ($1, $2, $3, $4) ON CONFLICT (batch_id, line_no) DO NOTHING',",
        '        [row.batchId, row.lineNo, product.rows[0].id, price.rows[0].amount]);',
        '    } catch (err) {',
        "      console.error(JSON.stringify({ msg: 'import row failed', messageId: record.messageId, err: String(err) }));",
        '      batchItemFailures.push({ itemIdentifier: record.messageId });',
        '    }',
        '  }',
        '  return { batchItemFailures };',
        '}',
        '',
        '# infra/import.tf',
        'resource "aws_lambda_function" "import" {',
        '  function_name = "import-fn"',
        '  runtime       = "nodejs24.x"',
        '  handler       = "handler.handler"',
        '  memory_size   = 512',
        '  timeout       = 60',
        '  role          = aws_iam_role.import.arn',
        '  filename      = "dist/import.zip"',
        '  vpc_config {',
        '    subnet_ids         = var.private_subnet_ids',
        '    security_group_ids = [aws_security_group.import_fn.id]',
        '  }',
        '  environment {',
        '    variables = {',
        '      DB_HOST     = aws_db_instance.orders.address',
        '      DB_PASSWORD = var.db_password',
        '    }',
        '  }',
        '}',
        '',
        'resource "aws_lambda_event_source_mapping" "import" {',
        '  event_source_arn        = aws_sqs_queue.import.arn',
        '  function_name           = aws_lambda_function.import.arn',
        '  batch_size              = 10',
        '  function_response_types = ["ReportBatchItemFailures"]',
        '}',
      ],
    },
    defects: [
      {
        lines: [11, 20],
        title: 'Three connections per environment',
        why: 'The handler runs three queries with `Promise.all`, and the pool allows 10, so each environment opens 3 connections. This triples the peak connection count.',
        fix: 'Run the queries in sequence or in one SQL statement, and set `max: 1`. One environment serves one invocation, so one connection is enough.',
      },
      {
        lines: [57],
        title: 'No concurrency cap on the event source mapping',
        why: 'With no `scaling_config`, the poller scales to the account limit during a backlog: 1,000 by default, and up to 1,250 with a higher quota. With 3 connections each, that is 3,000 connections or more against a limit of about 1,700.',
        fix: 'Add `scaling_config { maximum_concurrency = 100 }`, sized from the connection budget. The queue holds the rest of the import.',
      },
      {
        lines: [52, 9],
        title: 'Database password in a plain environment variable (security)',
        why: 'Anyone with `lambda:GetFunctionConfiguration` reads the password in clear text, and Terraform state stores it. It also never rotates.',
        fix: 'Use IAM database authentication through RDS Proxy, or read the secret from Secrets Manager at INIT with a timeout and cache it.',
      },
    ],
    decoys: [
      {
        lines: [6],
        why: 'The pool at module scope is correct. Warm invocations reuse the connection, which avoids TCP, TLS, and authentication on each invocation.',
      },
      {
        lines: [26],
        why: '`ON CONFLICT (batch_id, line_no) DO NOTHING` makes a redelivered row harmless. This is the idempotent-consumer pattern, and it is correct.',
      },
    ],
    explanation:
      'The connection count is a product: environments × connections per environment. The agent left both factors open. The password defect is separate and gives database access to anyone who can read the function configuration.',
  },
  retrieval: [
    {
      id: '20.4.r1',
      type: 'drill',
      exercise: 'drill',
      proofs: ['e', 'a'],
      prompt:
        'Module failure drill. At 09:40 the alert "orders-db connections above 90%" fires. Five minutes later, `orders-api` returns 503 on 60% of checkouts. You are on call.',
      steps: [
        {
          id: 's1',
          situation: [
            {
              kind: 'metric',
              chart: {
                title: 'orders-db DatabaseConnections',
                unit: 'count',
                x: ['09:30', '09:35', '09:40', '09:45', '09:50'],
                series: [{ label: 'DatabaseConnections', points: [240, 980, 1560, 1697, 1697] }],
                threshold: { value: 1700, label: 'max_connections' },
              },
            },
            {
              kind: 'artifact',
              artifact: {
                title: 'orders-api log, 09:45',
                language: 'log',
                lines: ['{"level":"error","time":"2026-11-30T09:45:11.502Z","service":"orders-api","msg":"db connect failed","code":"53300","err":"FATAL: sorry, too many clients already"}'],
              },
            },
          ],
          prompt: 'What do you do first?',
          options: [
            {
              id: 'a',
              text: 'Declare an incident with the highest severity, name an incident lead, and start a timeline with 09:40 and 09:45.',
              correct: true,
              why: 'Checkouts fail for most users, so this is a top-severity incident. A lead and a timeline let the others work in parallel and record what happened.',
            },
            {
              id: 'b',
              text: 'Open the `orders-api` code and look for a connection leak.',
              correct: false,
              why: 'This starts root-cause work alone while users fail. Declare first, then find the client that holds the connections.',
            },
            {
              id: 'c',
              text: 'Wait 10 minutes to see if the connections drop.',
              correct: false,
              why: 'The graph is flat at the limit, not falling. Waiting extends the outage.',
            },
          ],
        },
        {
          id: 's2',
          situation: [
            {
              kind: 'artifact',
              artifact: {
                title: 'pg_stat_activity grouped by role and state, 09:47',
                language: 'sql',
                lines: [
                  '  usename   | state  | count',
                  '------------+--------+------',
                  ' report_fn  | idle   |  1188',
                  ' report_fn  | active |   402',
                  ' orders_api | active |    61',
                  ' orders_api | idle   |    27',
                ],
              },
            },
            {
              kind: 'p',
              text: '`report-fn` is a function on an SQS queue. A partner sent 400,000 report requests at 09:30. Its event source mapping has no maximum concurrency. `ConcurrentExecutions` of `report-fn` is 800.',
            },
          ],
          prompt: 'What is the first mitigation?',
          options: [
            {
              id: 'a',
              text: 'Disable the `report-fn` event source mapping.',
              correct: true,
              why: 'It stops new invocations at the entry point. The messages stay in the queue with no receive-count increase, so no work is lost.',
            },
            {
              id: 'b',
              text: 'Reboot `orders-db` to drop all connections.',
              correct: false,
              why: 'This is the "restart refills the pool" mistake. The reboot adds minutes of full downtime, and 800 environments reconnect in seconds.',
            },
            {
              id: 'c',
              text: 'Raise `max_connections` to 5,000.',
              correct: false,
              why: 'The parameter is static and needs a reboot. More sessions also need memory the instance does not have, and the poller can grow past any limit.',
            },
            {
              id: 'd',
              text: 'Set reserved concurrency of `report-fn` to 0.',
              correct: false,
              why: 'It throttles every invocation, but it does not stop the receive in a controlled way. Throttled batches can return to the queue with higher receive counts and reach the DLQ unprocessed. A disabled mapping stops the receive itself.',
            },
          ],
        },
        {
          id: 's3',
          situation: [
            {
              kind: 'p',
              text: 'At 09:51 the mapping is disabled. `report-fn` concurrency falls to 0. `DatabaseConnections` is still 1,650, and checkouts still fail.',
            },
          ],
          prompt: 'Why do the connections stay, and what do you do?',
          options: [
            {
              id: 'a',
              text: 'Frozen environments keep idle sessions. End the idle `report_fn` sessions with `pg_terminate_backend`, filtered by role.',
              correct: true,
              why: 'The environments do not run, so their pools cannot close connections. Ending only the idle sessions of that role frees slots and does not touch `orders_api`.',
            },
            {
              id: 'b',
              text: 'The connections belong to `orders-api`. Restart its tasks.',
              correct: false,
              why: '`pg_stat_activity` shows `orders_api` with under 100 sessions. A restart drops its working connections and needs new slots that do not exist.',
            },
            {
              id: 'c',
              text: 'Wait for the database to close them by TCP keepalive.',
              correct: false,
              why: 'Keepalive timing depends on server and OS settings, and it can take many minutes or hours. Checkouts fail for that whole time. Ending the idle sessions frees the slots now.',
            },
          ],
        },
        {
          id: 's4',
          situation: [{ kind: 'p', text: 'At 09:54 `DatabaseConnections` is 310 and checkout errors are zero. 380,000 messages wait in the queue.' }],
          prompt: 'How do you restart the report work?',
          options: [
            {
              id: 'a',
              text: 'Enable the mapping with `maximum_concurrency` sized from the connection budget, pool `max: 1`, and an idle timeout for the role.',
              correct: true,
              why: 'The budget sets the cap, so the backlog drains at a speed the database can serve. The queue holds the rest.',
            },
            {
              id: 'b',
              text: 'Enable the mapping as it was, now that the database is healthy.',
              correct: false,
              why: 'Nothing changed. The 380,000 messages scale the poller again, and the outage repeats in minutes.',
            },
            {
              id: 'c',
              text: 'Purge the queue and ask the partner to send the requests again.',
              correct: false,
              why: 'This loses accepted work and moves the problem to the partner. A cap lets the backlog drain safely.',
            },
          ],
        },
      ],
      debrief: [
        'Declare first. Then find the client that holds the connections, with `pg_stat_activity` grouped by role.',
        'The first mitigation stopped the work where it entered: the event source mapping. The queue kept every message.',
        'Frozen environments kept their sessions. Ending idle sessions of one role freed the slots without a reboot.',
        'The restart used a cap from the connection budget. The postmortem must add the budget to the design and an alarm at 80%.',
      ],
      explanation:
        'Connection exhaustion is a capacity incident at a shared resource. Cap the client that grows, keep its work in the queue, clean up its sessions, and restart it inside a budget.',
    },
    {
      id: '20.4.r2',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d', 'c'],
      prompt:
        'A database has `max_connections` of 1,700 and 3 reserved superuser slots. `orders-api` uses at most 200 connections. You keep 20 slots for admin and migrations. Each function environment opens 3 connections. What is the maximum function concurrency that fits the budget?',
      unit: 'environments',
      answer: 492,
      tolerance: { kind: 'abs', value: 10 },
      steps: [
        'Budget: 1,700 − 3 − 200 − 20 = 1,477 connections.',
        'Cap: 1,477 ÷ 3 ≈ 492 environments.',
        'Use a lower number in practice, for example 400, so that deploys and new tasks still find slots.',
      ],
      explanation:
        'The cap is the budget divided by connections per environment. Cut connections per environment to 1, and the same budget allows three times more environments.',
    },
    {
      id: '20.4.r3',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c'],
      justify: true,
      prompt:
        'A synchronous API function on RDS for PostgreSQL (not Aurora) peaks at 800 concurrent invocations. Each invocation runs one short transaction with no session state. The database allows 1,700 connections and has other clients. Which access path do you select?',
      options: [
        {
          id: 'a',
          text: 'RDS Proxy with `MaxConnectionsPercent` set from the budget, plus reserved concurrency on the function.',
          correct: true,
          why: 'Short transactions with no session state multiplex well, so 800 clients share far fewer database connections. Reserved concurrency still bounds the waiters.',
        },
        {
          id: 'b',
          text: 'Raise `max_connections` to 5,000.',
          correct: false,
          why: 'It needs a reboot and memory for 5,000 server processes. The next traffic peak can pass any fixed number.',
        },
        {
          id: 'c',
          text: 'The Data API.',
          correct: false,
          why: 'The Data API works only with Aurora. This database is RDS for PostgreSQL.',
        },
        {
          id: 'd',
          text: 'Pool `max: 1` in each environment, with no other change.',
          correct: false,
          why: 'This still opens up to 800 connections at the peak. It limits connections per environment, not the number of environments.',
        },
      ],
      explanation:
        'A pooler fits when transactions are short and stateless. A cap is still needed, because clients that wait for a pooled connection hold their environments.',
    },
    {
      id: '20.4.r4',
      type: 'order',
      exercise: 'order',
      proofs: ['e'],
      prompt: 'Put the steps of a connection-exhaustion incident in order.',
      items: [
        { id: 'a', text: 'Declare the incident, set severity from user impact, and name an incident lead.' },
        { id: 'b', text: 'Find the client that holds the sessions with `pg_stat_activity` grouped by role.' },
        { id: 'c', text: 'Disable the event source mapping of the function that grew.' },
        { id: 'd', text: 'End the idle sessions of that role with `pg_terminate_backend`.' },
        { id: 'e', text: 'Verify that the other services recover and connections fall below the alarm level.' },
        { id: 'f', text: 'Enable the mapping again with a cap from the connection budget.' },
        { id: 'g', text: 'Write the timeline and a short postmortem with actions and owners.' },
      ],
      explanation:
        'Declare, find, mitigate at the entry point, clean up, verify, restore inside a limit, and record. Each step has a time in the timeline.',
    },
    {
      id: '20.4.r5',
      type: 'written',
      exercise: 'spec',
      proofs: ['e', 'c'],
      prompt:
        'Fill in a five-line postmortem for the 14:12 `import-fn` incident. Use these line names: Impact, Detection, Cause, Mitigation, Actions. All checkouts failed from 14:13 to 14:31.',
      modelAnswer: [
        'Impact: all checkouts failed from 14:13 to 14:31 (18 minutes); about 9,000 orders were not placed.',
        'Detection: checkout error alert at 14:14; no alarm existed on database connections.',
        'Cause: `import-fn` scaled to 600 environments × 3 connections with no cap, and took all connection slots of `orders-db`.',
        'Mitigation: 14:19 event source mapping disabled; 14:24 idle `import_fn` sessions ended; 14:31 errors at zero.',
        'Actions: a connection budget in every design that adds a DB client (platform lead). Mapping cap 100 and pool max 1 (import team). RDS Proxy (data team). Alarm at 80% of `max_connections` (on-call lead).',
      ],
      rubric: [
        { id: 'r1', text: 'Impact gives the duration and what users could not do.' },
        { id: 'r2', text: 'Detection says how the team found out, and names the missing alarm.' },
        { id: 'r3', text: 'Cause names the mechanism with numbers: environments × connections against the limit.' },
        { id: 'r4', text: 'Mitigation lists the actions with times, in order.' },
        { id: 'r5', text: 'Actions are specific, and each one has an owner.' },
      ],
      passCount: 4,
      explanation:
        'A short postmortem still needs numbers, times, and owners. "Be careful with connections" is not an action. A cap, an alarm, and a design rule are.',
    },
    {
      id: '20.4.r6',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'Functions connect through RDS Proxy. Each invocation starts with `SET search_path = tenant_42` and then runs its queries. Traffic doubles. What do you predict?',
      options: [
        {
          id: 'a',
          text: 'Each client is pinned to its own database connection, so the proxy stops multiplexing and the database connections grow with the clients.',
          correct: true,
          why: 'A session-level `SET` pins the client. `DatabaseConnectionsCurrentlySessionPinned` rises to about the client count, and waiters reach the borrow timeout.',
        },
        {
          id: 'b',
          text: 'The proxy multiplexes the clients as normal, because `SET` is a read-only command.',
          correct: false,
          why: '`SET` changes session state. The proxy cannot give that connection to another client without the wrong `search_path`.',
        },
        {
          id: 'c',
          text: 'The proxy rejects the `SET` command.',
          correct: false,
          why: 'The proxy accepts it and pins the session. The cost shows only in the pinning metric and the connection count.',
        },
        {
          id: 'd',
          text: 'Nothing changes, because the proxy caps its connections.',
          correct: false,
          why: 'The cap holds, but pinned clients then wait for a free connection. Their duration and concurrency rise until the borrow timeout.',
        },
      ],
      explanation:
        'A pooler only helps when sessions carry no state. Put the tenant scope in the query itself, for example with schema-qualified table names or a `tenant_id` filter.',
    },
  ],
  checklist: [
    'The design states the connection budget and the cap that keeps functions inside it.',
    'The cap is on the event source mapping or in reserved concurrency, not only in the pool size.',
    'Each environment opens at most the connections it uses in parallel, at module scope, and preferably one.',
    'A server-side idle timeout or a proxy handles the sessions of frozen environments.',
    'The function gets its database credential from a secret store or IAM authentication, not from a plain environment variable.',
  ],
  glossary: [
    'connection-budget',
    'connections-per-environment',
    'connection-churn',
    'idle-session-timeout',
    'rds-proxy',
    'connection-multiplexing',
    'borrow-timeout',
    'rds-data-api',
    'iam-database-authentication',
  ],
};
