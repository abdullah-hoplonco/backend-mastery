import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'deadline',
    term: 'Deadline',
    definition:
      'The point in time when a whole request must end, for all hops and all attempts together. Each hop converts it to the time that remains.',
  },
  {
    id: 'per-attempt-timeout',
    term: 'Per-attempt timeout',
    definition:
      'The time limit for one try of a call. A retry starts a new attempt with a new per-attempt timeout, so it is not a limit for the whole call.',
  },
  {
    id: 'overall-timeout',
    term: 'Overall timeout',
    definition:
      'The time limit for all attempts of a call together, backoff included. It must fit inside the remaining budget of the request.',
  },
  {
    id: 'remaining-budget',
    term: 'Remaining budget',
    definition:
      'The time a hop still has for its work: the received budget minus the time already spent at this hop, minus a safety margin. A monotonic timer measures the spent time.',
  },
  {
    id: 'fail-fast',
    term: 'Fail fast',
    definition:
      'Return an error at once when the remaining budget is too small to finish the work. The hop makes no downstream call that nobody will wait for.',
  },
  {
    id: 'cancellation-propagation',
    term: 'Cancellation propagation',
    definition:
      'When a caller stops waiting, each hop below it stops its own work and its outbound calls. Without it, the inner hops create orphaned work.',
  },
  {
    id: 'abort-signal',
    term: 'AbortSignal',
    definition:
      'The Node.js object that carries a cancel event to `fetch` and other APIs. `AbortSignal.timeout(ms)` fires after a time, and `AbortSignal.any()` combines several signals.',
  },
  {
    id: 'client-side-timeout',
    term: 'Client-side timeout',
    definition:
      'A limit that only stops the wait in the caller. The server does not know about it and continues its work, for example the node-postgres `query_timeout`.',
  },
  {
    id: 'server-side-timeout',
    term: 'Server-side timeout',
    definition:
      'A limit that the server enforces on its own work, so the work stops when the time ends. The PostgreSQL `statement_timeout` is an example.',
  },
  {
    id: 'api-gateway-integration-timeout',
    term: 'API Gateway integration timeout',
    definition:
      'The time API Gateway waits for the backend before it returns 504. REST APIs allow 50 ms to 29 s by default, and Regional or private APIs can raise it by a quota request. HTTP APIs allow up to 30 s.',
    aws: 'timeout_milliseconds on aws_api_gateway_integration',
    gcp: 'Backend service timeout (30 s default)',
    azure: 'API Management forward-request timeout',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd18-2-nested-timeouts',
    title: 'Nested budgets: each inner limit fits inside the outer one',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'cl', kind: 'client', label: 'mobile app', col: 0, row: 0 },
      { id: 'gw', kind: 'balancer', label: 'API Gateway', sub: 'deadline 2000 ms', col: 1, row: 0 },
      { id: 'ord', kind: 'service', label: 'order', sub: 'local work 100 ms', col: 2, row: 0 },
      { id: 'pri', kind: 'service', label: 'pricing', sub: 'p99 300 ms', col: 2, row: 1 },
      { id: 'pg', kind: 'datastore', label: 'PostgreSQL', col: 1, row: 1 },
    ],
    edges: [
      { id: 'e1', from: 'cl', to: 'gw', kind: 'sync', label: 'POST /checkout' },
      { id: 'e2', from: 'gw', to: 'ord', kind: 'sync', label: '2000 ms' },
      { id: 'e3', from: 'ord', to: 'pri', kind: 'sync', label: '600 ms/try' },
      { id: 'e4', from: 'pri', to: 'pg', kind: 'sync', label: '500 ms' },
    ],
    steps: [
      {
        caption: 'The gateway sets the deadline of the whole request: 2,000 ms. After that time it returns 504, whatever the backend does.',
        active: ['cl', 'gw', 'e1', 'e2'],
        packet: 'e2',
      },
      {
        caption: 'Order needs 100 ms of local work and keeps a 50 ms network margin. 1,850 ms remain for the call to pricing.',
        active: ['ord'],
      },
      {
        caption: 'Each attempt to pricing has a 600 ms limit. Two attempts and a 100 ms backoff take at most 1,300 ms, which fits in 1,850 ms.',
        active: ['ord', 'pri', 'e3'],
        packet: 'e3',
      },
      {
        caption: 'Pricing gives its query a server-side limit of 500 ms. The query stops inside the attempt that waits for it.',
        active: ['pri', 'pg', 'e4'],
        packet: 'e4',
      },
      {
        caption: 'If any inner limit is longer than the outer one, the inner hop keeps working after the gateway has returned 504.',
        active: ['gw', 'ord', 'pri', 'e2', 'e3'],
        failed: ['e3'],
      },
    ],
  },
  {
    id: 'd18-2-deadline-propagation',
    title: 'Deadline propagation: each hop sends the time that remains',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'gw', kind: 'balancer', label: 'API Gateway', col: 0, row: 0 },
      { id: 'ord', kind: 'service', label: 'order', col: 1, row: 0 },
      { id: 'pri', kind: 'service', label: 'pricing', col: 2, row: 0 },
      { id: 'pg', kind: 'datastore', label: 'PostgreSQL', col: 3, row: 0 },
      { id: 'n', kind: 'note', label: 'remaining 20 ms', sub: 'skip the query', col: 2, row: 1 },
    ],
    edges: [
      { id: 'h1', from: 'gw', to: 'ord', kind: 'sync', label: 'budget 2000' },
      { id: 'h2', from: 'ord', to: 'pri', kind: 'sync', label: 'budget 600' },
      { id: 'h3', from: 'pri', to: 'pg', kind: 'sync', label: 'timeout 450' },
    ],
    steps: [
      {
        caption: 'The gateway sends the budget of the request to order as a relative value: 2,000 ms.',
        active: ['gw', 'ord', 'h1'],
        packet: 'h1',
      },
      {
        caption: 'Order measures its elapsed time with a monotonic timer. 1,850 ms remain, but one attempt can use only 600 ms. Order sends the smaller value: 600 ms.',
        active: ['ord', 'pri', 'h2'],
        packet: 'h2',
      },
      {
        caption: 'Pricing uses 100 ms for its own work, so 500 ms remain. It sets the query limit to min(500 − 50, 500) = 450 ms. The database stops the query at that time.',
        active: ['pri', 'pg', 'h3'],
        packet: 'h3',
      },
      {
        caption: 'Under a slowdown, pricing receives the request with only 20 ms left. It fails fast and sends no query that nobody will wait for.',
        active: ['pri', 'n'],
        failed: ['h3'],
      },
    ],
  },
  {
    id: 'd18-2-orphan-work',
    title: 'Orphaned work: the caller left, the query did not',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'cl', kind: 'client', label: 'client', col: 0, row: 0 },
      { id: 'gw', kind: 'balancer', label: 'API Gateway', sub: 'timeout 2 s', col: 1, row: 0 },
      { id: 'pri', kind: 'service', label: 'pricing', col: 2, row: 0 },
      { id: 'pg', kind: 'datastore', label: 'PostgreSQL', col: 3, row: 0 },
      { id: 'n', kind: 'note', label: 'caller left 2 s', sub: 'query runs 70 s', col: 2, row: 1 },
    ],
    edges: [
      { id: 'a1', from: 'cl', to: 'gw', kind: 'sync', label: 'request' },
      { id: 'a2', from: 'gw', to: 'pri', kind: 'sync', label: 'request' },
      { id: 'a3', from: 'pri', to: 'pg', kind: 'sync', label: 'SELECT' },
      { id: 'a4', from: 'gw', to: 'cl', kind: 'reply', label: '504 at 2 s', labelSide: 'b' },
    ],
    steps: [
      {
        caption: 'The request reaches pricing, and pricing starts a slow query.',
        active: ['cl', 'gw', 'pri', 'pg', 'a1', 'a2', 'a3'],
        packet: 'a3',
      },
      {
        caption: 'At 2 s the gateway gives up and returns 504 to the client. Nobody waits for the result any more.',
        active: ['gw', 'cl', 'a4'],
        packet: 'a4',
      },
      {
        caption: 'Pricing and the query do not know this. The query runs for 70 s and holds a pool slot and database CPU for nobody.',
        active: ['pri', 'pg', 'a3', 'n'],
        failed: ['a3'],
      },
      {
        caption: 'Fix: pass cancellation down, and give the query a server-side `statement_timeout` from the budget. The database then stops the work.',
        active: ['pri', 'pg'],
      },
    ],
  },
  {
    id: 'd18-2-deadline-cap',
    title: 'A deadline from outside crosses a trust boundary',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'cl', kind: 'client', label: 'public caller', col: 0, row: 0 },
      { id: 'gw', kind: 'balancer', label: 'API Gateway', col: 1, row: 0 },
      { id: 'ord', kind: 'service', label: 'order', sub: 'max budget 2 s', col: 2, row: 0 },
      { id: 'n', kind: 'note', label: 'cap 2 s', sub: 'strip x-deadline', col: 1, row: 1 },
    ],
    edges: [
      { id: 'b1', from: 'cl', to: 'gw', kind: 'sync', label: 'deadline 600 s' },
      { id: 'b2', from: 'gw', to: 'ord', kind: 'sync', label: 'budget 2000 ms' },
    ],
    steps: [
      {
        caption: 'A public caller sends an internal deadline header that asks for 10 minutes.',
        active: ['cl', 'gw', 'b1'],
        packet: 'b1',
      },
      {
        caption: 'The gateway removes the internal header and sets its own budget of 2 s.',
        active: ['gw', 'n'],
      },
      {
        caption: 'The service uses the smaller of the received budget and its own maximum. One caller cannot hold a pool slot for minutes.',
        active: ['gw', 'ord', 'b2'],
        packet: 'b2',
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '18.2',
  title: 'Timeouts and deadlines across hops',
  minutes: 25,
  objectives: [
    'Set timeout budgets for a three-hop call chain with deadline propagation.',
    'Find an inner timeout or retry schedule that exceeds the remaining deadline, and a caller-supplied deadline with no cap.',
    'Predict the wasted work when a server continues after its caller has left.',
  ],
  pretest: [
    {
      id: '18.2.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'API Gateway has a 29 s integration timeout. The order service calls pricing with axios and sets no `timeout`. Pricing becomes very slow. What happens?',
      options: [
        {
          id: 'a',
          text: 'Clients get 504 after 29 s. The order service keeps waiting for pricing, and its open requests grow with no limit.',
          correct: true,
          why: 'The axios default timeout is 0, which means no limit. The gateway gives up at 29 s, but nothing tells the order service to stop.',
        },
        {
          id: 'b',
          text: 'Axios stops the call after its default timeout of 30 s.',
          correct: false,
          why: 'Axios has no default limit. Many engineers assume one, and so ship clients that can wait forever.',
        },
        {
          id: 'c',
          text: 'The gateway cancels the call to pricing when it returns 504.',
          correct: false,
          why: 'The gateway closes its own connection to the order service. The order service does not cancel its outbound call unless its code does it.',
        },
        {
          id: 'd',
          text: 'Clients get 503 at once, because pricing is slow.',
          correct: false,
          why: 'Nothing returns an error early. Each hop waits until the outermost timeout.',
        },
      ],
      explanation:
        'A timeout at the edge does not stop work inside. Every hop needs its own limit, and the limits must nest.',
    },
    {
      id: '18.2.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A node-postgres pool sets `query_timeout: 1500`. A query takes 20 s on the server. What happens after 1.5 s?',
      options: [
        {
          id: 'a',
          text: 'The promise in the service rejects, but PostgreSQL keeps running the query until it ends.',
          correct: true,
          why: '`query_timeout` is a client-side timeout. The server gets no cancel, so its backend process keeps the query running and uses CPU.',
        },
        {
          id: 'b',
          text: 'PostgreSQL cancels the query with `canceling statement due to statement timeout`.',
          correct: false,
          why: 'That message comes from the server-side `statement_timeout`. The pool did not set it.',
        },
        {
          id: 'c',
          text: 'The pool closes the connection, so the query stops.',
          correct: false,
          why: '`pool.query` does discard a client after an error. But PostgreSQL does not check the socket while the query runs, so the query continues to the end.',
        },
        {
          id: 'd',
          text: 'Nothing: the promise waits for the query to end.',
          correct: false,
          why: 'The promise rejects after 1.5 s. The problem is that the work below it continues.',
        },
      ],
      explanation:
        'Know which side enforces a limit. A client-side limit stops the wait. Only a server-side limit stops the work.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'A checkout request goes through API Gateway (REST, integration timeout 29 s), the order service, the pricing service, and PostgreSQL. Order calls pricing with axios and no timeout. Pricing queries have no `statement_timeout`.',
    },
    {
      kind: 'p',
      text: 'During a pricing slowdown, clients get 504 after 29 s, and the queries run up to 70 s. `pg_stat_activity` shows that 62% of database time goes to queries whose caller already got a 504. You must set budgets that stop the work when the caller leaves.',
    },
  ],
  segments: [
    {
      id: '18.2.s1',
      heading: 'Timeout and deadline',
      blocks: [
        {
          kind: 'p',
          text: 'A timeout is a duration for one call. A {{term:deadline}} is the point in time when the whole request must end. A {{term:per-attempt-timeout}} limits one try, and an {{term:overall-timeout}} limits all tries together.',
        },
        {
          kind: 'p',
          text: 'Lesson 05.5 set the rule for a {{term:timeout-budget}}. Each inner limit must be shorter than the outer limit minus the local work. Step through the nested budgets of the checkout path.',
        },
        { kind: 'diagram', diagramId: 'd18-2-nested-timeouts', caption: 'Each hop gets less time than the hop above it.' },
        {
          kind: 'ask',
          question: 'Order uses a per-attempt timeout of 1,500 ms with 3 attempts under a 2,000 ms gateway deadline. What do attempts 2 and 3 do?',
          answer:
            'They start after 1,500 ms or later, and they can run until 4,500 ms or more. The gateway returns 504 at 2,000 ms. So attempts 2 and 3 mostly run for nobody and add load to pricing during its slowdown.',
        },
      ],
    },
    {
      id: '18.2.s2',
      heading: 'The budget method',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'Start from the edge deadline.',
            'At each hop, subtract the local work and a network margin.',
            'Set the per-attempt timeout from the dependency p99 or p99.9 latency plus a margin (01.7).',
            'Check the rule: attempts × per-attempt timeout + total backoff ≤ remaining budget.',
            'Give the database a server-side limit that is shorter than the attempt that waits for it.',
          ],
        },
        {
          kind: 'table',
          head: ['Hop', 'Local work', 'Per-attempt timeout', 'Attempts', 'Backoff', 'Total', 'Remaining'],
          rows: [
            ['API Gateway', '—', '2,000 ms', '1', '—', '2,000 ms', '2,000 ms'],
            ['order → pricing', '100 ms + 50 ms margin', '600 ms', '2', '100 ms', '1,300 ms', '1,850 ms'],
            ['pricing → PostgreSQL', '50 ms margin', '500 ms (`statement_timeout`)', '1', '—', '500 ms', '550 ms per attempt'],
          ],
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'A per-attempt timeout below the dependency p99 causes retries for normal requests. A timeout far above it lets a slow dependency hold every caller. Base it on the measured latency, not on a round number.',
        },
      ],
    },
    {
      id: '18.2.s3',
      heading: 'Deadline propagation',
      blocks: [
        {
          kind: 'p',
          text: 'With {{term:deadline-propagation}}, each hop sends the time that remains to the next hop. The gRPC protocol sends it in the `grpc-timeout` header, for example `grpc-timeout: 1500m` for 1,500 ms. The server code must pass it on: grpc-js uses the `parent` call option, and Go uses `context`.',
        },
        {
          kind: 'p',
          text: 'HTTP has no standard header, so teams define one, such as `x-request-budget-ms`. Send a relative duration, not an absolute wall-clock time, because host clocks differ (18.5). If the call has a per-attempt timeout, send the smaller of the two values.',
        },
        { kind: 'diagram', diagramId: 'd18-2-deadline-propagation', caption: 'Step through the budget value at each hop.' },
        {
          kind: 'p',
          text: 'Each hop calculates its {{term:remaining-budget}}: the received budget, minus the elapsed time from a monotonic timer, minus a margin. If too little time remains, the hop must {{term:fail-fast}} with no downstream call.',
        },
      ],
    },
    {
      id: '18.2.s4',
      heading: 'Cancellation and orphaned work',
      blocks: [
        {
          kind: 'p',
          text: 'When a caller stops waiting, the server can keep working. Lesson 05.5 called this {{term:orphaned-work}}. It uses database time and pool slots for nobody, and it makes the slowdown worse for the callers that still wait.',
        },
        { kind: 'diagram', diagramId: 'd18-2-orphan-work', caption: 'The gateway timeout ends the wait, not the work.' },
        {
          kind: 'p',
          text: '{{term:cancellation-propagation}} stops the work below a caller that left. In Node.js, pass an {{term:abort-signal}} to `fetch`. Combine the budget timer and the inbound request signal with `AbortSignal.any()`.',
        },
        {
          kind: 'artifact',
          artifact: {
            title: 'pricing client: one signal for the budget and for the inbound request',
            language: 'ts',
            lines: [
              'const signal = AbortSignal.any([',
              '  AbortSignal.timeout(Math.min(remainingMs - 50, 600)), // per-attempt limit inside the budget',
              '  inbound.signal, // aborts when the caller closes the connection',
              ']);',
              "const res = await fetch(`${PRICING_URL}/v1/quotes`, { method: 'POST', body, signal });",
            ],
          },
        },
        {
          kind: 'table',
          head: ['Limit', 'Side', 'Effect when it fires'],
          rows: [
            ['node-postgres `query_timeout`', '{{term:client-side-timeout|Client side}}', 'The promise rejects. The query keeps running on the server.'],
            ['PostgreSQL `statement_timeout` (for example `SET LOCAL`)', '{{term:server-side-timeout|Server side}}', 'The server cancels the statement with SQLSTATE `57014`.'],
            ['PostgreSQL 17 `transaction_timeout`', 'Server side', 'The server ends the session when one transaction runs too long.'],
          ],
        },
        {
          kind: 'ask',
          question: 'Why is `SET LOCAL statement_timeout` inside the transaction better than one value for the whole pool?',
          answer:
            'Each request has a different remaining budget. `SET LOCAL` applies only until the transaction ends, so the next request on the same pooled connection does not inherit the value.',
        },
      ],
    },
    {
      id: '18.2.s5',
      heading: 'Defaults and the trust boundary',
      blocks: [
        {
          kind: 'p',
          text: 'Many clients and servers have no total limit by default. An agent that does not set a value ships these defaults.',
        },
        {
          kind: 'table',
          head: ['Component', 'Default', 'Effect'],
          rows: [
            ['axios `timeout`', '0 (no limit)', 'A call can wait forever'],
            ['Node.js `fetch` (undici)', '`headersTimeout` 300 s, `bodyTimeout` 300 s, no overall limit', 'A slow body can hold a call for minutes'],
            ['Node.js HTTP server `requestTimeout`', '300 s', 'A slow client can hold a request for 5 minutes'],
            ['PostgreSQL `statement_timeout`', '0 (no limit)', 'An orphaned query runs to the end'],
            ['{{term:api-gateway-integration-timeout|API Gateway integration timeout}} (REST)', '29 s', 'Usually far longer than the product needs'],
          ],
        },
        {
          kind: 'p',
          text: 'A deadline that comes from outside is untrusted input. Use the smaller of the caller value and the server maximum. The gateway must remove internal deadline headers from public requests.',
        },
        { kind: 'diagram', diagramId: 'd18-2-deadline-cap', caption: 'Cap the budget at the edge and again in the service.' },
        {
          kind: 'notice',
          level: 'warning',
          text: 'A service that accepts a 10-minute deadline from any caller lets one client hold pool slots and database connections for minutes. A few such requests can exhaust the pool for all users.',
        },
      ],
    },
  ],
  worked: {
    title: 'Set the budgets for gateway, order, pricing, and PostgreSQL',
    problem: [
      {
        kind: 'p',
        text: 'The product needs a checkout response or an error within 2 s. Order has 100 ms of local work. Pricing has a p99 of 300 ms. Set every limit on the path, and write one acceptance check.',
      },
    ],
    steps: [
      {
        text: 'Set the gateway integration timeout to 2,000 ms: `timeout_milliseconds = 2000`. This is the edge deadline.',
        fade: 0,
      },
      {
        text: 'Order: 100 ms local work and a 50 ms network margin. 2,000 − 150 = 1,850 ms remain for the call to pricing.',
        fade: 0,
      },
      {
        text: 'Pricing call: per-attempt timeout 600 ms (2 × p99), 2 attempts, 100 ms backoff. Total 600 + 100 + 600 = 1,300 ms, which is ≤ 1,850 ms.',
        fade: 1,
      },
      {
        text: 'Pricing reads the propagated budget and runs `SELECT set_config(\'statement_timeout\', $1, true)` with min(remaining − 50 ms, 500 ms) inside the transaction.',
        fade: 1,
      },
      {
        text: 'Add the fail-fast rule: if the remaining budget is below 50 ms, return 504 with no query.',
        fade: 0,
      },
      {
        text: 'Acceptance check: inject a 5 s delay into pricing. Expect 504 at the edge by 2.05 s, and no pricing query older than 600 ms in `pg_stat_activity`.',
        fade: 2,
      },
    ],
    result:
      'Every limit nests inside the one above it, and the database stops its own work. When pricing slows down, callers get a fast 504 and the database does no work for callers that left.',
  },
  failureModes: [
    {
      title: 'No inner timeout',
      symptom: 'Clients get 504 at the edge limit. The service behind the edge keeps more and more requests open.',
      signals:
        'Gateway 504 responses all have an integration latency of exactly 29.0 s. The in-flight request gauge of the order service rises with no limit. Open sockets and memory grow.',
      fix: 'Nested budgets with a per-attempt timeout on every outbound client, and an overall limit that fits the remaining budget.',
    },
    {
      title: 'Orphaned queries',
      symptom: 'Database CPU is at 100% during a slowdown, although the edge never waits more than 2 s.',
      signals:
        '`pg_stat_activity` shows queries with `now() - query_start` over 60 s. The logs have no `canceling statement due to statement timeout` errors.',
      fix: 'A server-side `statement_timeout` from the budget for each transaction, and cancellation passed down from the inbound request.',
    },
    {
      title: 'Retry after the deadline',
      symptom: 'The dependency gets about 3 times its normal load during a slowdown. Most of the extra calls help nobody.',
      signals:
        'Logs show `attempt=3` for request IDs whose edge response was already a 504. The retry counter rises at the same time as the edge 504 count.',
      fix: 'Before each attempt, check the remaining budget. Skip the attempt when the budget cannot cover the per-attempt timeout.',
    },
  ],
  drill: {
    id: '18.2.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'd'],
    prompt:
      'An agent added timeouts and retries to the checkout path. Review the change. Mark each line that lets work continue after the caller has left, or lets a caller control resource use.',
    artifact: {
      title: 'infra/api.tf, order/http.ts, order/db.ts, order/checkout.ts',
      language: 'ts',
      lines: [
        '// infra/api.tf (Terraform, AWS provider 5.x)',
        'resource "aws_api_gateway_integration" "checkout" {',
        '  rest_api_id             = aws_api_gateway_rest_api.shop.id',
        '  resource_id             = aws_api_gateway_resource.checkout.id',
        '  http_method             = "POST"',
        '  type                    = "HTTP_PROXY"',
        '  integration_http_method = "POST"',
        '  uri                     = "http://${aws_lb.orders_nlb.dns_name}/checkout"',
        '  connection_type         = "VPC_LINK"',
        '  connection_id           = aws_api_gateway_vpc_link.orders.id',
        '  timeout_milliseconds    = 2000',
        '}',
        '',
        '// order/http.ts',
        "import { setTimeout as sleep } from 'node:timers/promises';",
        "import { Agent } from 'undici';",
        '',
        'const agent = new Agent({ connect: { timeout: 1000 } }); // TCP + TLS connect limit',
        '',
        'export async function postJson(url: string, body: unknown, timeoutMs = 1500) {',
        '  let lastErr: unknown;',
        '  for (let attempt = 1; attempt <= 3; attempt++) {',
        '    try {',
        '      const res = await fetch(url, {',
        "        method: 'POST', // quote is a pure calculation: safe to retry",
        "        headers: { 'content-type': 'application/json' },",
        '        body: JSON.stringify(body),',
        '        signal: AbortSignal.timeout(timeoutMs),',
        '        dispatcher: agent,',
        '      } as RequestInit);',
        '      if (res.status >= 500) throw new Error(`upstream ${res.status}`);',
        '      return await res.json();',
        '    } catch (err) {',
        '      lastErr = err;',
        '      await sleep(100 * 2 ** attempt); // 200, 400, 800 ms',
        '    }',
        '  }',
        '  throw lastErr;',
        '}',
        '',
        '// order/db.ts',
        "import { Pool } from 'pg';",
        'export const pool = new Pool({',
        '  max: 20,',
        '  connectionTimeoutMillis: 1000, // wait at most 1 s for a free connection',
        '  query_timeout: 1500, // stop slow queries',
        '  idleTimeoutMillis: 30000,',
        '});',
        '',
        '// order/checkout.ts',
        'export async function checkout(req: Request, res: Response) {',
        "  const timeoutMs = Number(req.header('x-request-timeout-ms') ?? 1500);",
        '  const quote = await postJson(`${PRICING_URL}/v1/quotes`, { items: req.body.items }, timeoutMs);',
        '  const { rows } = await pool.query(',
        "    'INSERT INTO orders (customer_id, total_cents, items) VALUES ($1, $2, $3) RETURNING id',",
        '    [req.auth.customerId, quote.totalCents, JSON.stringify(req.body.items)],',
        '  );',
        '  res.status(201).json({ orderId: rows[0].id });',
        '}',
      ],
    },
    defects: [
      {
        lines: [20, 22, 28, 35],
        title: 'The retry schedule does not fit the 2,000 ms deadline',
        why: 'Three attempts of 1,500 ms plus 1,400 ms of backoff can run for 5.9 s. The last sleep even runs after the last attempt. The gateway returns 504 at 2 s, so attempts 2 and 3 run for nobody and triple the load on a slow pricing service.',
        fix: 'Pass the remaining budget into `postJson`. Use a 600 ms per-attempt timeout and at most 2 attempts. Before each attempt, stop if the remaining budget is smaller than the per-attempt timeout.',
      },
      {
        lines: [46],
        title: 'Client-side query timeout with no server-side limit',
        why: '`query_timeout` only rejects the promise. The pool discards that client and opens a new one, but PostgreSQL keeps running the old statement. Orphaned backends pile up above the pool `max` of 20. The INSERT can also commit after the handler has returned an error.',
        fix: 'Set `statement_timeout` (pool option or `SET LOCAL` per transaction) from the remaining budget, so the server cancels the work.',
      },
      {
        lines: [52, 53],
        title: 'A caller-supplied timeout with no cap',
        why: 'Any public caller can send `x-request-timeout-ms: 600000`. Each attempt then waits up to 10 minutes after the gateway has left. A few such requests hold sockets, memory, and pricing capacity for everyone.',
        fix: 'Strip the header at the gateway. In the service, use min(received budget, server maximum) and default to the server budget.',
      },
    ],
    decoys: [
      {
        lines: [18],
        why: 'A separate 1 s connect timeout is correct. It fails fast when the pricing host is not reachable, and the per-attempt limit still covers the whole attempt.',
      },
      {
        lines: [45],
        why: '`connectionTimeoutMillis` is the pool acquire timeout (07.7). A 1 s limit stops requests from waiting forever for a free connection.',
      },
      {
        lines: [25],
        why: 'A quote is a calculation with no side effects, so a retry of this POST is safe. The retry problem is its schedule, not its idempotency.',
      },
    ],
    explanation:
      'The three defects multiply each other. Attempts run after the deadline, their queries continue after the client-side limit, and one caller can stretch both. Check every limit against the edge deadline, and check which side enforces it.',
  },
  retrieval: [
    {
      id: '18.2.r1',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'The edge deadline is 3,000 ms. The order service has 150 ms of local work and a 50 ms margin. Each attempt to pricing has an 800 ms timeout, with 100 ms backoff between attempts. How many attempts fit in the remaining budget?',
      unit: 'attempts',
      answer: 3,
      tolerance: { kind: 'abs', value: 0 },
      steps: [
        'Remaining budget for pricing: 3,000 − 150 − 50 = 2,800 ms.',
        'Three attempts: 3 × 800 + 2 × 100 = 2,600 ms. This fits.',
        'Four attempts: 4 × 800 + 3 × 100 = 3,500 ms. This does not fit.',
        'Answer: 3 attempts at most.',
      ],
      explanation:
        'Use the rule attempts × per-attempt timeout + total backoff ≤ remaining budget. In practice, also check the budget before each attempt, because local work can take longer than planned.',
    },
    {
      id: '18.2.r2',
      type: 'order',
      exercise: 'order',
      proofs: ['a', 'c'],
      prompt: 'A service receives a request with a propagated budget. Put its steps in order.',
      items: [
        { id: 'a', text: 'When the request arrives, start a monotonic timer for the local elapsed time.' },
        { id: 'b', text: 'Read the received budget, and cap it at the server maximum.' },
        { id: 'c', text: 'Before the downstream call, calculate the remaining budget minus a margin.' },
        { id: 'd', text: 'If the remaining budget is too small, fail fast with no downstream call.' },
        { id: 'e', text: 'Set the per-attempt timeout and the query `statement_timeout` from the remaining budget.' },
        { id: 'f', text: 'Make the downstream call, and send the new remaining budget in its header as a relative value.' },
      ],
      explanation:
        'Start the timer first, so that all local work counts. Cap the received value, because it is input. Decide before you call, and pass on a relative value so that clock differences do not matter.',
    },
    {
      id: '18.2.r3',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'The edge returns 504 after 2 s. Pricing queries have no server-side limit and run 70 s during a slowdown. Pricing gets 40 requests per second. How many concurrent queries does this load ask the database for?',
      options: [
        {
          id: 'a',
          text: 'About 2,800. The pool limit and the database connection limit stop it long before that, so requests queue and fail.',
          correct: true,
          why: 'Little\'s Law: 40 per second × 70 s = 2,800 concurrent queries. The pool fills, new requests wait for connections, and every request fails, not only the slow ones.',
        },
        {
          id: 'b',
          text: 'About 80, because each query stops when the client leaves at 2 s.',
          correct: false,
          why: '40 × 2 s = 80 is correct only if the work stops with the caller. With no server-side limit, the work runs for 70 s.',
        },
        {
          id: 'c',
          text: 'About 40, one per request per second.',
          correct: false,
          why: 'Concurrency is arrival rate times duration, not the arrival rate alone.',
        },
        {
          id: 'd',
          text: 'Zero, because the gateway timeout cancels the queries.',
          correct: false,
          why: 'The gateway has no connection to the database. Its timeout ends only its own wait.',
        },
      ],
      explanation:
        'Orphaned work multiplies concurrency by the ratio of the work time to the caller wait time. Here that ratio is 35.',
    },
    {
      id: '18.2.r4',
      type: 'choice',
      exercise: 'review',
      proofs: ['b'],
      prompt:
        'A public API reads the `x-deadline-ms` header and passes it as the timeout of every downstream call. What is the correct review comment?',
      options: [
        {
          id: 'a',
          text: 'Blocker: an untrusted caller controls how long the service holds resources. Strip the header at the edge, and use min(header, server maximum).',
          correct: true,
          why: 'The deadline crosses a trust boundary. A cap keeps the protection for honest callers and removes the abuse path.',
        },
        {
          id: 'b',
          text: 'Approve: deadline propagation is a recommended practice.',
          correct: false,
          why: 'Propagation is correct between internal hops. A value from the public internet must be capped like any other input.',
        },
        {
          id: 'c',
          text: 'Minor: validate that the header is a number.',
          correct: false,
          why: 'A valid number such as 600000 is still the attack. Type validation without a cap does not remove the risk.',
        },
        {
          id: 'd',
          text: 'Blocker: remove deadline propagation from the service.',
          correct: false,
          why: 'Without propagation, inner hops work after the caller has left. The fix is a cap at the boundary, not removal.',
        },
      ],
      explanation:
        'Treat every value that sets a resource limit as untrusted when it comes from outside: deadlines, page sizes, and batch sizes.',
    },
    {
      id: '18.2.r5',
      type: 'choice',
      exercise: 'recall',
      proofs: ['a'],
      prompt: 'Why does a hop send the remaining budget as a duration, such as `grpc-timeout: 1500m`, and not as an absolute time of day?',
      options: [
        {
          id: 'a',
          text: 'Host clocks differ. A duration does not depend on the clock of the receiver, and each hop measures elapsed time with its own monotonic timer.',
          correct: true,
          why: 'An absolute time read on a host with a clock that is 2 s fast makes every deadline look 2 s shorter. A relative value avoids the comparison.',
        },
        {
          id: 'b',
          text: 'A duration uses fewer bytes in the header.',
          correct: false,
          why: 'Size is not the reason. Both forms are a few bytes.',
        },
        {
          id: 'c',
          text: 'Absolute times are not permitted in HTTP headers.',
          correct: false,
          why: 'HTTP headers such as `Date` carry absolute times. The problem is clock skew between hosts.',
        },
        {
          id: 'd',
          text: 'gRPC servers ignore deadlines that are in the past.',
          correct: false,
          why: 'A deadline in the past makes the server fail the call at once. The reason for a duration is skew, not server behavior.',
        },
      ],
      explanation:
        'Clock skew between hosts is normal (18.5). Durations measured on one host with a monotonic clock are safe. The `m` in `1500m` means milliseconds.',
    },
  ],
  checklist: [
    'Every outbound call has a per-attempt timeout and an overall limit. No client uses a default of "no limit".',
    'Each inner budget fits inside the outer budget minus the local work, retries and backoff included.',
    'The remaining deadline goes to the next hop as a relative value, and each hop fails fast when it is too small.',
    'The database stops the work on the server side when the budget ends: `statement_timeout`, not only `query_timeout`.',
    'A caller-supplied deadline is capped, and the gateway removes internal deadline headers from public requests.',
  ],
  glossary: [
    'deadline',
    'per-attempt-timeout',
    'overall-timeout',
    'remaining-budget',
    'fail-fast',
    'cancellation-propagation',
    'abort-signal',
    'client-side-timeout',
    'server-side-timeout',
    'api-gateway-integration-timeout',
  ],
};
