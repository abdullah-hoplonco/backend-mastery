import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'max-connections',
    term: 'max_connections',
    definition:
      'The PostgreSQL limit on concurrent connections. The default is 100. On RDS the parameter group default is `LEAST({DBInstanceClassMemory/9531392},5000)`, so it depends on the instance class.',
    aws: 'RDS DB parameter group',
    gcp: 'Cloud SQL database flag',
    azure: 'Server parameter',
  },
  {
    id: 'backend-process',
    term: 'Backend process',
    definition:
      'The operating system process that PostgreSQL starts for each client connection. It uses several MB of memory, and more during sorts and hashes.',
  },
  {
    id: 'pool-hold-time',
    term: 'Pool hold time',
    definition:
      'The time from acquire to release of a pooled connection. It includes all service work done while the connection is held, not only the query time.',
  },
  {
    id: 'acquire-timeout',
    term: 'Acquire timeout',
    definition:
      'The longest time a request waits for a free pooled connection before it fails. In `pg`, it is `connectionTimeoutMillis`, and the default 0 means wait forever.',
  },
  {
    id: 'pool-wait-queue',
    term: 'Pool wait queue',
    definition:
      'The list of requests that wait for a connection when all pooled connections are busy. In `pg`, `pool.waitingCount` gives its length.',
  },
  {
    id: 'connection-leak',
    term: 'Connection leak',
    definition:
      'A code path that acquires a pooled connection and never releases it, often an error path. The pool loses one connection each time it runs.',
  },
  {
    id: 'external-pooler',
    term: 'External pooler',
    definition:
      'A proxy between clients and the database that lets many client connections share fewer server connections, such as PgBouncer or RDS Proxy.',
    aws: 'RDS Proxy',
    gcp: 'Cloud SQL managed connection pooling, or self-run PgBouncer',
    azure: 'Built-in PgBouncer (port 6432)',
  },
  {
    id: 'transaction-pooling',
    term: 'Transaction pooling',
    definition:
      'A pooler mode that gives a server connection to a client only for one transaction. It breaks session state such as `SET`, `LISTEN`, and session advisory locks.',
  },
  {
    id: 'session-pinning',
    term: 'Session pinning',
    definition:
      'RDS Proxy behavior: when a client uses session state, the proxy keeps that client on one server connection. Multiplexing then stops for that client.',
    aws: 'RDS Proxy pinning',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd07-pool-lend',
    title: 'A pool lends a few connections to many handlers',
    cols: 4,
    rows: 3,
    groups: [
      { id: 'gi', label: 'instance', col: 0, row: 0, w: 2, h: 3 },
      { id: 'gd', label: 'database', col: 3, row: 0, w: 1, h: 2 },
    ],
    nodes: [
      { id: 'h1', kind: 'process', label: 'handler 1', col: 0, row: 0 },
      { id: 'h2', kind: 'process', label: 'handler 2', col: 0, row: 1 },
      { id: 'h3', kind: 'process', label: 'handler 3', sub: 'waits', col: 0, row: 2 },
      { id: 'pl', kind: 'process', label: 'pool', sub: 'max 2', col: 1, row: 1 },
      { id: 'b1', kind: 'process', label: 'backend 1', sub: 'own process', col: 3, row: 0 },
      { id: 'b2', kind: 'process', label: 'backend 2', sub: 'own process', col: 3, row: 1 },
    ],
    edges: [
      { id: 'a1', from: 'h1', to: 'pl', kind: 'sync', label: 'acquire' },
      { id: 'a2', from: 'h2', to: 'pl', kind: 'sync', label: 'acquire' },
      { id: 'a3', from: 'h3', to: 'pl', kind: 'sync', label: 'wait' },
      { id: 'c1', from: 'pl', to: 'b1', kind: 'sync', label: 'query' },
      { id: 'c2', from: 'pl', to: 'b2', kind: 'sync', label: 'query' },
    ],
  },
  {
    id: 'd07-fleet-connections',
    title: 'Fleet connections at the autoscale maximum',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 's10', kind: 'service', label: 'orders-api x10', sub: 'pool max 20', col: 0, row: 0 },
      { id: 's40', kind: 'service', label: 'orders-api x40', sub: 'after scale-out', col: 0, row: 1 },
      { id: 'cr', kind: 'process', label: 'cron + workers', sub: '30 connections', col: 0, row: 2 },
      { id: 'db', kind: 'datastore', label: 'PostgreSQL', sub: 'max_conn 500', col: 2, row: 1 },
    ],
    edges: [
      { id: 'e10', from: 's10', to: 'db', kind: 'sync', label: '200' },
      { id: 'e40', from: 's40', to: 'db', kind: 'sync', label: '800' },
      { id: 'ec', from: 'cr', to: 'db', kind: 'sync', label: '30' },
    ],
    steps: [
      {
        caption: 'Normal day: 10 instances × 20 = 200 connections, plus 30 from cron and workers. 230 fits under 500.',
        active: ['s10', 'e10', 'cr', 'ec', 'db'],
        packet: 'e10',
      },
      {
        caption: 'Sale day: the autoscaler adds instances up to its maximum of 40. Each new pool opens connections as requests arrive.',
        active: ['s40', 'e40'],
        packet: 'e40',
      },
      {
        caption: 'The fleet can now open 40 × 20 + 30 = 830 connections. The database accepts about 497.',
        active: ['db'],
        failed: ['e40'],
      },
      {
        caption: 'New connections fail with `FATAL: sorry, too many clients already`. New instances fail readiness, so the scale-out adds no capacity.',
        failed: ['e40', 's40'],
      },
    ],
  },
  {
    id: 'd07-pool-queue',
    title: 'The pool wait queue and a leaked connection',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'cl', kind: 'client', label: 'callers', col: 0, row: 0 },
      { id: 'sv', kind: 'service', label: 'orders-api', col: 1, row: 0 },
      { id: 'q', kind: 'queue', label: 'pool wait queue', sub: 'waitingCount', col: 2, row: 0 },
      { id: 'pl', kind: 'process', label: 'pool (10)', sub: 'totalCount 10', col: 3, row: 0 },
      { id: 'db', kind: 'datastore', label: 'PostgreSQL', sub: 'CPU 15%', col: 3, row: 1 },
      { id: 'lk', kind: 'note', label: 'leaked client', sub: 'never released', col: 2, row: 1 },
    ],
    edges: [
      { id: 'r', from: 'cl', to: 'sv', kind: 'sync', label: 'request' },
      { id: 'w', from: 'sv', to: 'q', kind: 'sync', label: 'acquire' },
      { id: 'g', from: 'q', to: 'pl', kind: 'sync', label: 'next free' },
      { id: 'd', from: 'pl', to: 'db', kind: 'sync', label: 'query' },
      { id: 'x', from: 'lk', to: 'pl', kind: 'link', label: 'held' },
    ],
    steps: [
      {
        caption: 'A request acquires a connection, runs its query, and releases the connection in about 5 ms.',
        active: ['cl', 'r', 'sv', 'w', 'q', 'g', 'pl', 'd', 'db'],
        packet: 'd',
      },
      {
        caption: 'An error path acquires a connection and never releases it. The pool now has 9 usable connections, then 8, then fewer.',
        active: ['lk', 'x', 'pl'],
        failed: ['x'],
      },
      {
        caption: 'When all 10 are leaked or busy, new requests wait in the queue. The database is idle, because the leaked connections run nothing.',
        active: ['q', 'pl', 'db'],
        failed: ['g'],
      },
      {
        caption: 'With no acquire timeout, requests wait until the caller gives up at 30 s. With a 2 s timeout, they fail fast with 503.',
        active: ['cl', 'sv', 'q'],
        failed: ['w'],
      },
    ],
  },
  {
    id: 'd07-external-pooler',
    title: 'An external pooler shares server connections',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'a', kind: 'service', label: 'api pods x40', sub: 'pool max 10', col: 0, row: 0 },
      { id: 'w', kind: 'service', label: 'workers x15', sub: 'pool max 10', col: 0, row: 1 },
      { id: 'c', kind: 'service', label: 'cron x5', sub: 'pool max 10', col: 0, row: 2 },
      { id: 'pb', kind: 'balancer', label: 'pooler', sub: 'transaction mode', col: 1, row: 1 },
      { id: 'db', kind: 'datastore', label: 'PostgreSQL', sub: 'max_conn 200', col: 2, row: 1 },
    ],
    edges: [
      { id: 'e1', from: 'a', to: 'pb', kind: 'sync', label: '400 clients' },
      { id: 'e2', from: 'w', to: 'pb', kind: 'sync', label: '150 clients' },
      { id: 'e3', from: 'c', to: 'pb', kind: 'sync', label: '50 clients' },
      { id: 'e4', from: 'pb', to: 'db', kind: 'sync', label: '60 server' },
    ],
  },
];

export const lesson: Lesson = {
  id: '07.7',
  title: 'Connection pools and connection limits',
  minutes: 25,
  objectives: [
    'Calculate the pool size from request rate and hold time, and find a pool-size defect or a missing acquire timeout.',
    'Calculate the total connections of a fleet at its autoscale maximum, and compare the total with `max_connections`.',
    'Diagnose pool exhaustion from pool metrics and logs, and select the first mitigation.',
  ],
  pretest: [
    {
      id: '07.7.p1',
      type: 'numeric',
      exercise: 'estimate',
      prompt:
        'A fleet serves 1,500 requests per second. Each request holds a database connection for 12 ms in total. On average, how many connections are busy at the same time?',
      unit: 'connections',
      answer: 18,
      tolerance: { kind: 'ratio', factor: 1.5 },
      steps: [
        'Little’s law: busy connections = arrival rate × hold time.',
        '1,500 per second × 0.012 s = 18 busy connections for the whole fleet.',
      ],
      explanation:
        'The number of busy connections depends on hold time, not on the number of requests in flight. A short hold time needs a small pool.',
    },
    {
      id: '07.7.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A `pg` pool has `max: 10` and no `connectionTimeoutMillis`. All 10 connections are held by slow requests. A new request calls `pool.query()`. What happens to it?',
      options: [
        {
          id: 'a',
          text: 'It waits in the pool queue with no limit, until a connection is free or the caller gives up.',
          correct: true,
          why: 'The default `connectionTimeoutMillis` is 0, which means wait forever. The request holds memory and a socket while it waits.',
        },
        {
          id: 'b',
          text: 'The pool opens an 11th connection for it.',
          correct: false,
          why: '`max` is a hard limit. The pool never opens more connections than `max`.',
        },
        {
          id: 'c',
          text: 'It fails at once with an error.',
          correct: false,
          why: 'It fails only when an acquire timeout is set. Without one, it waits.',
        },
      ],
      explanation:
        'Set an acquire timeout below the request timeout. Then a full pool returns a fast 503 instead of a 30 s hang.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'On a sale day, the autoscaler takes `orders-api` from 10 to 40 instances. Each instance has a pool with `max: 20`, so the fleet can open 800 connections. The RDS instance has `max_connections = 500`.',
    },
    {
      kind: 'p',
      text: 'New instances log `FATAL: sorry, too many clients already` and fail their readiness check. The old instances serve requests with p99 = 30 s, because the pool has no acquire timeout and requests wait in the pool queue.',
    },
  ],
  segments: [
    {
      id: '07.7.s1',
      heading: 'A database connection is expensive',
      blocks: [
        {
          kind: 'p',
          text: 'PostgreSQL starts one {{term:backend-process|backend process}} per connection. Each one uses several MB of memory, and more during sorts and hashes. More active queries than database vCPUs do not add throughput. They add CPU queueing and lock contention.',
        },
        {
          kind: 'p',
          text: 'The default {{term:max-connections}} is 100. On RDS the parameter group default is `LEAST({DBInstanceClassMemory/9531392},5000)`, so a smaller instance class gives fewer connections. A {{term:connection-pool|connection pool}} keeps a few connections open and lends them to requests.',
        },
        { kind: 'diagram', diagramId: 'd07-pool-lend', caption: 'Three handlers share two connections. The third one waits.' },
      ],
    },
    {
      id: '07.7.s2',
      heading: 'Pool size from Little’s law',
      blocks: [
        {
          kind: 'p',
          text: 'By {{term:littles-law|Little’s law}} (01.3), busy connections = query rate × {{term:pool-hold-time|hold time}}. Hold time runs from acquire to release. It includes the service work done while the connection is held, not only the query time.',
        },
        {
          kind: 'p',
          text: 'Example: 1,500 requests per second for the fleet, each holding a connection for 12 ms, gives 18 busy connections. With 6 instances, that is 3 per instance on average. A burst factor of 2 to 3 gives a pool `max` of 8 to 10. A larger pool does not make queries faster. It moves the queue into the database.',
        },
        {
          kind: 'table',
          head: ['Rate per instance', 'Hold time', 'Busy on average', 'Pool max (burst ×3)'],
          rows: [
            ['250 per second', '12 ms', '3', '9 to 10'],
            ['300 per second', '2 ms', '0.6', '3 to 5 (keep a floor)'],
            ['100 per second', '80 ms (holds during an HTTP call)', '8', '24: fix the hold time first'],
          ],
        },
        {
          kind: 'ask',
          question: 'The hold time of a handler goes from 5 ms to 80 ms after an agent adds an HTTP call between two queries. What happens to the pool?',
          answer:
            'Busy connections grow 16 times at the same request rate. The pool fills, and requests wait in its queue. Move the HTTP call outside the acquire and release, or use `pool.query()` for each query, so the connection is not held during the call.',
        },
      ],
    },
    {
      id: '07.7.s3',
      heading: 'Fleet math',
      blocks: [
        {
          kind: 'p',
          text: 'Fleet total = instances at the autoscale maximum × pool `max` + other clients. Other clients are workers, cron jobs, migrations, admin sessions, and monitoring. Use the autoscale maximum, not today’s count.',
        },
        {
          kind: 'p',
          text: 'The total must stay below `max_connections` minus the reserved slots. `superuser_reserved_connections` is 3 by default, and RDS also reserves slots for its own admin user. Alert on the connection count before it reaches the limit: CloudWatch `DatabaseConnections` on AWS.',
        },
        { kind: 'diagram', diagramId: 'd07-fleet-connections', caption: 'Step through the scale-out of the scenario.' },
      ],
    },
    {
      id: '07.7.s4',
      heading: 'Acquire timeout and the pool queue',
      blocks: [
        {
          kind: 'p',
          text: 'When all connections are busy, the next request waits in the {{term:pool-wait-queue|pool wait queue}}. In `pg`, the {{term:acquire-timeout|acquire timeout}} `connectionTimeoutMillis` defaults to 0: wait forever. Set it below the request timeout (05.5: inner shorter than outer), for example 1 to 2 s. Return 503 when it fires.',
        },
        {
          kind: 'p',
          text: 'The queue length, `pool.waitingCount`, is a {{term:backpressure}} signal. A {{term:connection-leak|connection leak}} is a code path that acquires a client and does not release it, for example on an error path. The pool drains slowly until {{term:pool-exhaustion|pool exhaustion}}, and a restart "fixes" it for some hours.',
        },
        { kind: 'diagram', diagramId: 'd07-pool-queue', caption: 'Step through a leak that leads to pool exhaustion.' },
        {
          kind: 'artifact',
          artifact: {
            title: 'A leak and its fix (pg)',
            language: 'ts',
            lines: [
              '// Leak: release() is skipped when the query throws.',
              'const client = await pool.connect();',
              "const { rows } = await client.query('SELECT ...', [id]);",
              'client.release();',
              '',
              '// Fix: release on every path, or use pool.query() for one statement.',
              'const client2 = await pool.connect();',
              'try {',
              "  const { rows: r2 } = await client2.query('SELECT ...', [id]);",
              '} finally {',
              '  client2.release();',
              '}',
            ],
          },
        },
      ],
    },
    {
      id: '07.7.s5',
      heading: 'External poolers',
      blocks: [
        {
          kind: 'p',
          text: 'An {{term:external-pooler|external pooler}} lets many client connections share fewer database connections. Examples are PgBouncer, RDS Proxy on AWS, and the built-in PgBouncer of Azure flexible server. {{term:transaction-pooling|Transaction pooling}} gives a server connection to a client only for one transaction.',
        },
        { kind: 'diagram', diagramId: 'd07-external-pooler', caption: '600 client connections share 60 server connections.' },
        {
          kind: 'p',
          text: 'Transaction pooling breaks session state: `SET`, session advisory locks, `LISTEN`, and named prepared statements. PgBouncer 1.21 and later can track protocol-level prepared statements with `max_prepared_statements`. RDS Proxy uses {{term:session-pinning|session pinning}} when a client uses session state, and multiplexing stops for that client.',
        },
      ],
    },
  ],
  worked: {
    title: 'Size the pool for orders-api and check the fleet total',
    problem: [
      {
        kind: 'table',
        head: ['Fact', 'Value'],
        rows: [
          ['Peak request rate, whole fleet', '2,400 per second'],
          ['Hold time per request, acquire to release', '10 ms'],
          ['Autoscale', 'min 8, max 40 instances'],
          ['Other clients', '6 workers × 5, cron 10, migrations 5, monitoring 5'],
          ['RDS `max_connections`', '500'],
          ['Request timeout at the load balancer', '30 s'],
        ],
      },
    ],
    steps: [
      {
        text: 'Read the inputs: 2,400 requests per second for the fleet, and 10 ms of hold time for each request.',
        fade: 0,
      },
      {
        text: 'Little’s law: 2,400 × 0.010 = 24 busy connections for the whole fleet at peak.',
        fade: 1,
      },
      {
        text: 'Per instance at the minimum count: 24 ÷ 8 = 3 busy. With a burst factor of about 2.5, set the pool `max` to 8.',
        fade: 0,
      },
      {
        text: 'Fleet total at the autoscale maximum: 40 × 8 = 320, plus 30 + 10 + 5 + 5 = 50 other connections. Total: 370.',
        fade: 1,
      },
      {
        text: 'Compare: 500 − 3 reserved − a few RDS admin slots ≈ 495 available. 370 fits, with room for a migration or an incident session.',
        fade: 0,
      },
      {
        text: 'Set `connectionTimeoutMillis: 2000`, below the 30 s request timeout. Return 503 with `Retry-After` when it fires.',
        fade: 0,
      },
      {
        text: 'Decide. A pool of 8 per instance fits, so no pooler is needed now. Add a pooler when the fleet maximum × pool `max` passes about 80% of the limit.',
        fade: 2,
      },
    ],
    result:
      'Pool `max: 8`, acquire timeout 2 s, fleet total 370 of about 495. The worst case fits, and a full pool fails fast instead of hanging.',
  },
  failureModes: [
    {
      title: 'Pool exhaustion from a leak',
      symptom: 'Requests slow down and fail a few hours after each deploy. Database CPU is low.',
      signals:
        '`pool.totalCount` equals `max`, `pool.waitingCount` grows, and the logs show `Error: timeout exceeded when trying to connect`. `pg_stat_activity` shows connections from the service in state `idle` for many minutes.',
      fix: 'Mitigate: restart instances one at a time. That refills the pool, but it is not the fix, and the fault returns in about 3 hours. Fix: release the client in a `finally` block, or use `pool.query()`. Log the hold time when it is above a limit.',
    },
    {
      title: 'A connection storm at scale-out',
      symptom: 'On a traffic peak, new instances never become ready, and the scale-out adds no capacity.',
      signals:
        'New instances log `FATAL: sorry, too many clients already`. CloudWatch `DatabaseConnections` stays flat at the maximum.',
      fix: 'Make the fleet total fit: a smaller pool `max`, a lower autoscale maximum, or a pooler. Let idle connections close (`idleTimeoutMillis`), so that quiet instances do not hold connections.',
    },
    {
      title: 'No acquire timeout',
      symptom: 'Request p99 equals the client timeout, 30 s.',
      signals: 'Database CPU is low, and the event loop lag is normal. `pool.waitingCount` is high: the queue is in the pool.',
      fix: 'Set `connectionTimeoutMillis` to 1 to 2 s and return 503. Then find what holds the connections.',
    },
  ],
  drill: {
    id: '07.7.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'd'],
    prompt:
      'An agent wrote the database module of `orders-api` and filled in the deployment facts. Review the pool settings against the facts. Mark each line with a defect.',
    artifact: {
      title: 'src/db.ts, src/handlers/getOrder.ts, deploy/orders-api.md (agent output)',
      language: 'ts',
      lines: [
        "import { Pool } from 'pg';",
        '',
        'const base = {',
        '  host: process.env.PGHOST,',
        "  database: 'orders',",
        "  user: 'orders_api',",
        '  password: process.env.PGPASSWORD,',
        '  ssl: { rejectUnauthorized: false }, // RDS uses its own CA',
        '};',
        '',
        '// Request handlers. Design note: about 200 requests in flight per instance.',
        'export const pool = new Pool({',
        '  ...base,',
        '  max: 10,',
        '  idleTimeoutMillis: 30_000,',
        '});',
        '',
        '// Long export queries get their own pool, so that they never starve the API.',
        'export const exportPool = new Pool({',
        '  ...base,',
        '  max: 50,',
        '  idleTimeoutMillis: 30_000,',
        '  connectionTimeoutMillis: 5_000,',
        '  statement_timeout: 120_000,',
        '});',
        '',
        '// src/handlers/getOrder.ts',
        'export async function getOrder(req: Request, res: Response) {',
        '  const { rows } = await pool.query(',
        "    'SELECT id, status, total_cents FROM orders WHERE tenant_id = $1 AND id = $2',",
        '    [req.auth.tenantId, req.params.id],',
        '  );',
        '  if (rows.length === 0) return res.status(404).end();',
        '  res.json(rows[0]);',
        '}',
        '',
        '// deploy/orders-api.md',
        '// instances (HPA): min 4, max 40. Request timeout (ALB): 30 s.',
        '// Per instance: 300 requests/s, hold time p50 2 ms, p99 9 ms.',
        '// RDS max_connections: 1,000 (parameter group).',
        '// Other clients: 6 workers x 5, cron 10, admin 5.',
      ],
    },
    defects: [
      {
        lines: [21],
        title: 'The export pool breaks the fleet connection budget',
        why: 'Each of the 40 instances can open 50 export connections: 2,000, plus 400 for the API pools and 45 for other clients. The total of 2,445 is far above 1,000. During an export peak, new connections fail with `too many clients already`, for the API too.',
        fix: 'Run exports in a separate worker with a small pool, for example 2 workers × 5. Or set `max: 2` and check that 40 × (10 + 2) + 45 stays under about 900.',
      },
      {
        lines: [12, 15],
        title: 'The API pool has no acquire timeout',
        why: 'Without `connectionTimeoutMillis`, a request waits forever when the pool is full. One slow query or a leak makes every request hang until the 30 s ALB timeout, and the instance holds all of them in memory.',
        fix: 'Add `connectionTimeoutMillis: 1_500`, below the 30 s request timeout, and return 503 when it fires.',
      },
      {
        lines: [8],
        title: 'Security: the service does not check the database certificate',
        why: '`rejectUnauthorized: false` encrypts the connection but accepts any certificate. An attacker on the network path can act as the database and read the password and all data (03.7).',
        fix: "Load the RDS CA bundle: `ssl: { ca: readFileSync('/etc/ssl/rds/global-bundle.pem', 'utf8') }`. Keep certificate checks on.",
      },
    ],
    decoys: [
      {
        lines: [14],
        why: 'In-flight requests are not busy connections. 300 requests per second × 2 ms hold time ≈ 0.6 busy connections on average, and about 3 at p99 hold time. A pool of 10 is enough.',
      },
      {
        lines: [29],
        why: '`pool.query()` acquires and releases the connection on every path, including errors. It cannot leak.',
      },
    ],
    explanation:
      'Do the fleet math for every pool in the process, at the autoscale maximum. Then check the acquire timeout and the TLS settings of each pool. A second pool is a second budget line.',
  },
  retrieval: [
    {
      id: '07.7.r1',
      type: 'drill',
      exercise: 'drill',
      proofs: ['a', 'b'],
      prompt:
        'Failure drill. At 14:20, `orders-api` p99 rises from 120 ms to 30 s. Errors rise to 8%. A release went out at 11:05. Diagnose the cause, then select the mitigation and the fix.',
      steps: [
        {
          id: 's1',
          situation: [
            {
              kind: 'metric',
              chart: {
                title: 'orders-api pool, one instance',
                unit: 'connections',
                x: ['11:00', '12:00', '13:00', '14:00', '14:20', '14:30'],
                series: [
                  { label: 'totalCount', points: [4, 10, 10, 10, 10, 10] },
                  { label: 'idleCount', points: [3, 6, 3, 1, 0, 0] },
                  { label: 'waitingCount', points: [0, 0, 0, 2, 140, 310] },
                ],
                threshold: { value: 10, label: 'pool max' },
              },
            },
            {
              kind: 'metric',
              chart: {
                title: 'Database',
                unit: '% | connections',
                x: ['11:00', '12:00', '13:00', '14:00', '14:20', '14:30'],
                series: [
                  { label: 'CPU %', points: [35, 33, 30, 24, 15, 12] },
                  { label: 'DatabaseConnections', points: [160, 400, 400, 400, 400, 400] },
                ],
              },
            },
            {
              kind: 'ask',
              question: 'Do you want a hint?',
              answer: 'The pool is full, but the database does less work each hour. What do the held connections do?',
            },
          ],
          prompt: 'What is the most likely cause?',
          options: [
            {
              id: 'a',
              text: 'A connection leak: connections are held but not used, so the usable pool shrinks each hour.',
              correct: true,
              why: '`idleCount` falls to 0 while database CPU falls. The connections are checked out of the pool but run no queries. The trend starts after the 11:05 release.',
            },
            {
              id: 'b',
              text: 'The database is overloaded.',
              correct: false,
              why: 'Database CPU drops from 35% to 12%. An overloaded database shows high CPU or lock waits.',
            },
            {
              id: 'c',
              text: 'Traffic grew above the pool size.',
              correct: false,
              why: 'Traffic growth would raise database CPU with the busy connections. Here the work goes down while the pool fills.',
            },
          ],
        },
        {
          id: 's2',
          situation: [
            {
              kind: 'artifact',
              artifact: {
                title: 'orders-api logs and pg_stat_activity, 14:31',
                language: 'log',
                lines: [
                  '{"level":"error","time":"2026-11-30T14:31:02.118Z","msg":"Error: timeout exceeded when trying to connect","route":"GET /orders/:id"}',
                  '{"level":"error","time":"2026-11-30T14:31:02.410Z","msg":"refund failed","err":"PaymentDeclined","route":"POST /refunds"}',
                  "=> SELECT state, count(*), max(now() - state_change) FROM pg_stat_activity WHERE usename = 'orders_api' GROUP BY 1;",
                  ' state  | count |       max',
                  '--------+-------+-----------------',
                  ' idle   |   392 | 03:12:48.21',
                  ' active |     8 | 00:00:00.004',
                ],
              },
            },
            {
              kind: 'ask',
              question: 'Do you want a hint?',
              answer: 'Select the action that restores service now. A code fix takes longer than the users can wait.',
            },
          ],
          prompt: 'What is your first mitigation?',
          options: [
            {
              id: 'a',
              text: 'Restart the instances one at a time to refill the pools, and keep the incident open until the leak is fixed.',
              correct: true,
              why: 'A rolling restart returns the leaked connections and keeps capacity during the restart. The leak continues, so the incident stays open.',
            },
            {
              id: 'b',
              text: 'Restart all instances at once and close the incident.',
              correct: false,
              why: 'The restart refills the pools, but the leak stays. The fault returns in about 3 hours. A restart of all instances at once also drops every request in flight.',
            },
            {
              id: 'c',
              text: 'Raise the pool `max` from 10 to 100.',
              correct: false,
              why: '40 instances × 100 is far above `max_connections`. The leak fills the larger pool too, a little later.',
            },
            {
              id: 'd',
              text: 'Move the database to a larger instance class.',
              correct: false,
              why: 'The database is idle. A larger class costs more and does not return the leaked connections.',
            },
          ],
        },
        {
          id: 's3',
          situation: [
            {
              kind: 'artifact',
              artifact: {
                title: 'src/handlers/refund.ts (release 11:05)',
                language: 'ts',
                lines: [
                  'const client = await pool.connect();',
                  "const { rows } = await client.query('SELECT payment_id FROM orders WHERE id = $1', [orderId]);",
                  'await payments.refund(rows[0].payment_id, amount); // throws PaymentDeclined',
                  "await client.query('INSERT INTO refunds (order_id, amount_cents) VALUES ($1, $2)', [orderId, amount]);",
                  'client.release();',
                ],
              },
            },
          ],
          prompt: 'What is the fix?',
          options: [
            {
              id: 'a',
              text: 'Use `pool.query()` for each statement, or call `release()` in a `finally` block. Do not hold a connection during the payment call.',
              correct: true,
              why: 'A declined refund throws before `release()`, so each one leaks a connection. `pool.query()` releases on every path, and the HTTP call no longer holds a connection.',
            },
            {
              id: 'b',
              text: 'Add a nightly restart of all instances.',
              correct: false,
              why: 'This hides the leak, and an afternoon peak still drains the pools. The cause stays in the code.',
            },
            {
              id: 'c',
              text: 'Set `idleTimeoutMillis` to 1 s, so idle connections close.',
              correct: false,
              why: '`idleTimeoutMillis` closes connections that are idle inside the pool. A leaked client is checked out, so the pool never sees it as idle.',
            },
          ],
        },
      ],
      debrief: [
        'A full pool with low database CPU and falling idle connections points to a leak, not to load.',
        '`pg_stat_activity` showed 392 connections idle for up to 3 hours, the time since the release.',
        'A rolling restart was the mitigation. Closing the incident after it would let the fault return.',
        'The fix released the connection on every path and moved the HTTP call out of the held connection.',
      ],
      explanation:
        'Pool metrics and database metrics together separate a leak from load. Restart refills the pool; only a code fix stops the leak.',
    },
    {
      id: '07.7.r2',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'A service autoscales from 6 to 30 instances, each with pool `max: 15`. It also has 8 workers with pool `max: 5`, a cron runner with 10, and monitoring with 3. How many connections can the fleet open at the autoscale maximum?',
      unit: 'connections',
      answer: 503,
      tolerance: { kind: 'ratio', factor: 1.1 },
      steps: [
        'Service at the maximum: 30 × 15 = 450.',
        'Workers: 8 × 5 = 40. Cron: 10. Monitoring: 3.',
        'Total: 450 + 40 + 10 + 3 = 503.',
        'With `max_connections = 500`, this does not fit, before the reserved slots and any admin session.',
      ],
      explanation:
        'Use the autoscale maximum and every client type. The total must stay below `max_connections` minus the reserved slots, with room for an incident session.',
    },
    {
      id: '07.7.r3',
      type: 'choice',
      exercise: 'tradeoff',
      justify: true,
      proofs: ['c'],
      prompt:
        'A fleet autoscales from 10 to 60 instances. At 60 instances, each one needs about 2 busy connections, with bursts to 3. Other clients use 30 connections. The database has `max_connections = 300`. Each instance uses `LISTEN` to invalidate its local cache, and session-level `SET` for the search path. Which design do you select?',
      options: [
        {
          id: 'a',
          text: 'In-service pools of `max: 3`, plus one dedicated `LISTEN` connection per instance. Move the session `SET` into the role settings.',
          correct: true,
          why: '60 × (3 + 1) = 240, plus 30 for other clients, is 270. That fits under 300 minus the reserved slots. No pooler means no session-state breakage. `ALTER ROLE ... SET search_path` replaces the per-session `SET`.',
        },
        {
          id: 'b',
          text: 'PgBouncer in transaction mode in front of the database, with no code change.',
          correct: false,
          why: 'Transaction pooling breaks `LISTEN` and session-level `SET`. Cache invalidation stops working without any error.',
        },
        {
          id: 'c',
          text: 'In-service pools of `max: 6` and no other change.',
          correct: false,
          why: '60 × 6 = 360 is above 300. The scale-out fails with `too many clients already`.',
        },
        {
          id: 'd',
          text: 'Raise `max_connections` to 2,000.',
          correct: false,
          why: 'More backend processes need more memory, and more active queries than vCPUs add contention. This hides the budget problem and can cause memory pressure.',
        },
      ],
      explanation:
        'A pooler is the right tool when the fleet math does not fit. Check session state first, because transaction pooling changes the behavior of the code.',
    },
    {
      id: '07.7.r4',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'The database has 8 vCPUs. Queries are CPU-bound. An agent raises each pool from 10 to 50 "to handle more load". The fleet now runs 300 active queries at peak instead of 60. What do you predict?',
      options: [
        {
          id: 'a',
          text: 'Throughput stays about the same, and query latency rises. The queue moves from the pools into the database CPU run queue.',
          correct: true,
          why: '8 vCPUs run about 8 queries at a time. The other active queries wait for CPU and hold locks and memory longer.',
        },
        {
          id: 'b',
          text: 'Throughput grows about 5 times.',
          correct: false,
          why: 'CPU-bound work cannot grow past the CPU count. More connections add contention, not capacity.',
        },
        {
          id: 'c',
          text: 'Nothing changes, because the pool size only matters at startup.',
          correct: false,
          why: 'Pools open connections as demand grows. At peak, the larger pools open more connections and run more queries at once.',
        },
      ],
      explanation:
        'Size pools from rate × hold time. When the database is the limit, a larger pool raises latency and the risk of memory and lock problems.',
    },
    {
      id: '07.7.r5',
      type: 'choice',
      exercise: 'recall',
      proofs: ['b'],
      prompt:
        'A service moves behind PgBouncer in transaction mode. Which code behavior breaks? Select the best answer.',
      options: [
        {
          id: 'a',
          text: 'A session advisory lock taken in one request and released in a later request.',
          correct: true,
          why: 'The two requests can get different server connections. The release call runs on a connection that does not hold the lock, and the lock stays.',
        },
        {
          id: 'b',
          text: 'A parameterized `SELECT` with `pool.query()`.',
          correct: false,
          why: 'A single statement is its own transaction, and unnamed statements work in transaction mode.',
        },
        {
          id: 'c',
          text: 'A transaction with `BEGIN`, two updates, and `COMMIT` on one client.',
          correct: false,
          why: 'Transaction mode keeps the server connection for the whole transaction. This works.',
        },
      ],
      explanation:
        'Before you add a transaction-mode pooler, search the code for session state: `SET`, `LISTEN`, session advisory locks, temporary tables, and named prepared statements.',
    },
  ],
  checklist: [
    'The pool `max` comes from rate × hold time with a burst factor, not a round number.',
    'Instances at the autoscale maximum × pool `max` + other clients fit under `max_connections` minus the reserved slots, for every pool in the process.',
    'The acquire timeout is below the request timeout, and each acquired client is released on all paths, or the code uses `pool.query()`.',
    'Pool metrics (total, idle, waiting) and the database connection count have a dashboard and an alert.',
    'The database connection checks the TLS certificate.',
  ],
  glossary: [
    'max-connections',
    'backend-process',
    'pool-hold-time',
    'acquire-timeout',
    'pool-wait-queue',
    'connection-leak',
    'external-pooler',
    'transaction-pooling',
    'session-pinning',
  ],
};
