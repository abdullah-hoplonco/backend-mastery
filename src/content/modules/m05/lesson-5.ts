import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'orphaned-work',
    term: 'Orphaned work',
    definition:
      'Work that an inner hop continues after the outer hop has given up. Nobody reads the result, but the work still holds connections, locks, and CPU.',
  },
  {
    id: 'unknown-outcome',
    term: 'Unknown outcome',
    definition:
      'The result of a call that timed out or lost its connection. The server possibly did nothing, possibly still works, or possibly finished the change. The caller cannot tell which.',
  },
  {
    id: 'timeout-budget',
    term: 'Timeout budget',
    definition:
      'The total time that the outermost caller accepts for a request, split into a smaller part for each inner hop. Each part leaves time for the work of the hop itself.',
  },
  {
    id: 'deadline-propagation',
    term: 'Deadline propagation',
    definition:
      'Sending the remaining time of a request to the next hop, so each hop stops when the caller has given up. The gRPC protocol sends it in the `grpc-timeout` header.',
  },
  {
    id: 'statement-timeout',
    term: 'statement_timeout',
    definition:
      'A PostgreSQL setting that cancels any statement that runs longer than the limit. The default is 0, which means no limit. You can set it per role, per session, or per transaction.',
    aws: 'RDS and Aurora parameter group setting',
    gcp: 'Cloud SQL database flag',
    azure: 'Azure Database for PostgreSQL server parameter',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd05-timeout-nesting',
    title: 'Timeouts on the export path',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'cl', kind: 'client', label: 'Client', sub: 'gives up at 20 s', col: 0, row: 0 },
      { id: 'cdn', kind: 'cache', label: 'CDN edge', sub: 'origin 30 s', col: 1, row: 0 },
      { id: 'lb', kind: 'balancer', label: 'ALB', sub: 'idle 60 s', col: 2, row: 0 },
      { id: 'gw', kind: 'balancer', label: 'Gateway', sub: 'route 15 s', col: 3, row: 0 },
      { id: 'svc', kind: 'service', label: 'reports', sub: 'no call limit', col: 3, row: 1 },
      { id: 'db', kind: 'datastore', label: 'PostgreSQL', sub: 'no stmt limit', col: 2, row: 1 },
    ],
    edges: [
      { id: 'e1', from: 'cl', to: 'cdn', kind: 'sync' },
      { id: 'e2', from: 'cdn', to: 'lb', kind: 'sync' },
      { id: 'e3', from: 'lb', to: 'gw', kind: 'sync' },
      { id: 'e4', from: 'gw', to: 'svc', kind: 'sync' },
      { id: 'e5', from: 'svc', to: 'db', kind: 'sync', label: 'export query' },
    ],
    steps: [
      {
        caption: 'The client sends the export request. It passes the CDN, the ALB, and the gateway in a few milliseconds.',
        active: ['cl', 'cdn', 'lb', 'gw', 'svc', 'e1', 'e2', 'e3', 'e4'],
        packet: 'e1',
      },
      {
        caption: 'The service starts a query that needs 4 minutes. Neither the service nor the database has a limit.',
        active: ['svc', 'db', 'e5'],
        packet: 'e5',
      },
      {
        caption: 'At 15 s the gateway stops waiting and returns 504. The ALB and the CDN pass the 504 to the client.',
        active: ['gw', 'lb', 'cdn', 'cl', 'e1', 'e2', 'e3'],
        failed: ['e4'],
      },
      {
        caption: 'The query keeps running. It holds one pool connection and database CPU for minutes more, and nobody reads the result.',
        active: ['svc', 'db', 'e5'],
      },
      {
        caption: 'The client retries. Each retry starts one more 4-minute query, and the pool fills.',
        active: ['cl', 'e1', 'svc', 'db', 'e5'],
        failed: ['svc'],
        packet: 'e1',
      },
    ],
  },
  {
    id: 'd05-unknown-outcome',
    title: 'Three server states behind one timeout',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'co', kind: 'service', label: 'checkout', sub: 'timeout 4 s', col: 0, row: 0 },
      { id: 'pay', kind: 'external', label: 'payments API', sub: 'provider', col: 1, row: 0 },
      { id: 'led', kind: 'datastore', label: 'Charge ledger', sub: 'provider side', col: 2, row: 0 },
      { id: 'nt', kind: 'note', label: 'Same timeout', sub: 'in all 3 states', col: 0, row: 1 },
    ],
    edges: [
      { id: 'e1', from: 'co', to: 'pay', kind: 'sync', label: 'POST /charges' },
      { id: 'e2', from: 'pay', to: 'led', kind: 'sync', label: 'INSERT' },
    ],
    steps: [
      {
        caption: 'checkout sends `POST /v1/charges` with a 4 s timeout. At 4 s no response has arrived.',
        active: ['co', 'pay', 'e1'],
        packet: 'e1',
      },
      {
        caption: 'State A: the request was lost before the provider read it. No charge exists.',
        active: ['co', 'pay', 'e1'],
        failed: ['e1'],
      },
      {
        caption: 'State B: the provider received the request and still works on it. The charge can complete after checkout gave up.',
        active: ['pay', 'led', 'e2'],
        packet: 'e2',
      },
      {
        caption: 'State C: the provider committed the charge, but the response was lost or late. The money moved.',
        active: ['pay', 'led', 'e2'],
      },
      {
        caption: 'checkout sees the same timeout in all three states. Only a question to the provider can tell them apart.',
        active: ['co', 'nt'],
        failed: ['co'],
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '05.5',
  title: 'Timeouts and unknown outcomes',
  minutes: 24,
  objectives: [
    'Predict the server states after a client timeout, and find an inner timeout that is longer than the outer timeout.',
    'Calculate a per-try timeout from a total budget.',
  ],
  pretest: [
    {
      id: '05.5.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'The gateway route timeout is 10 s. The service waits up to 30 s for a pricing call. Today the pricing call takes 25 s. What happens?',
      options: [
        {
          id: 'a',
          text: 'The client gets 504 at 10 s. The service waits 15 s more, and its result goes nowhere.',
          correct: true,
          why: 'The gateway gives up first. The service does not know this, so it keeps waiting and holds its resources.',
        },
        {
          id: 'b',
          text: 'The client gets the response at 25 s.',
          correct: false,
          why: 'The gateway limit is 10 s. The response arrives after the gateway has already answered with 504.',
        },
        {
          id: 'c',
          text: 'The service stops at 10 s, because the gateway closes the connection.',
          correct: false,
          why: 'The service code does not see the closed connection unless it checks for it. The pricing call has its own 30 s timer.',
        },
        {
          id: 'd',
          text: 'The gateway extends its timeout because the upstream is still working.',
          correct: false,
          why: 'Proxies use fixed timers. No proxy extends a route timeout because the upstream is busy.',
        },
      ],
      explanation: 'An inner timeout that is longer than the outer timeout creates work that nobody waits for.',
    },
    {
      id: '05.5.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A request makes PostgreSQL run a query for 4 minutes. After 15 s the gateway returns 504 and closes its connection to the service. The service uses a connection pool. When does the query stop?',
      options: [
        {
          id: 'a',
          text: 'When it finishes, after 4 minutes, unless a statement timeout or a cancel stops it.',
          correct: true,
          why: 'The pool connection to PostgreSQL stays open. The database has no information that the HTTP caller left.',
        },
        {
          id: 'b',
          text: 'At 15 s, because the gateway closed the connection.',
          correct: false,
          why: 'The gateway closed the HTTP connection to the service, not the database connection. The two are separate legs.',
        },
        {
          id: 'c',
          text: 'At once, because PostgreSQL checks the client connection on each row.',
          correct: false,
          why: 'PostgreSQL can check a lost client with `client_connection_check_interval`, but here the client is the pool, and it is still connected.',
        },
        {
          id: 'd',
          text: 'At 30 s, the default PostgreSQL statement timeout.',
          correct: false,
          why: 'The default `statement_timeout` is 0, which means no limit.',
        },
      ],
      explanation: 'A timeout at an outer hop never stops the work at an inner hop. Only a limit or a cancel at the inner hop stops it.',
    },
    {
      id: '05.5.p3',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'The checkout service calls `POST /v1/charges` at the payment provider with a 4 s timeout. The call times out. What does checkout know about the charge?',
      options: [
        {
          id: 'a',
          text: 'Nothing certain. The charge possibly does not exist, possibly is in progress, or possibly is complete.',
          correct: true,
          why: 'A timeout says only that no response arrived in time. The request or the response can be lost, or the work can still run.',
        },
        {
          id: 'b',
          text: 'The charge failed, because no success response arrived.',
          correct: false,
          why: 'This is the most common mistake. If the provider committed the charge and the response was lost, the money moved. Code that assumes failure can charge the customer twice.',
        },
        {
          id: 'c',
          text: 'The charge succeeded, because the provider accepted the connection.',
          correct: false,
          why: 'An open connection proves nothing about the request. The provider can reject the charge, or never read the request.',
        },
        {
          id: 'd',
          text: 'The provider rolled back the charge when the client timed out.',
          correct: false,
          why: 'The provider does not know the timeout of its client. It finishes the work that it started.',
        },
      ],
      explanation:
        'A timeout on a call that changes state is an unknown outcome. The caller must find the real result before it acts again.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'A client calls `POST /api/reports/export` and gets 504 after 15 seconds. The PostgreSQL dashboard shows export queries that run for 4 minutes.',
    },
    {
      kind: 'p',
      text: 'The connection pool of the service is full, and other routes fail with pool timeouts. Clients retry the export, and each retry starts one more 4-minute query.',
    },
    {
      kind: 'p',
      text: 'The agent who wrote the service set no statement timeout and no call timeout. It also marks an order as failed after any payment timeout. Your job is to list the timeouts, fix their order, and find what a timeout really tells the service.',
    },
  ],
  segments: [
    {
      id: '05.5.s1',
      heading: 'Every hop has its own timers',
      blocks: [
        {
          kind: 'p',
          text: 'Each hop has a {{term:timeout}} for the connection setup, for the response, and for idle connections. These timers are independent. No hop knows the timeouts of the other hops unless you design it that way.',
        },
        {
          kind: 'table',
          head: ['Hop', 'Setting', 'Default'],
          rows: [
            ['CloudFront', 'Origin response timeout', '30 s (1–60 s; more with a quota increase)'],
            ['CloudFront', 'Origin keep-alive timeout', '5 s'],
            ['AWS ALB', 'Idle timeout', '60 s'],
            ['nginx', '`proxy_read_timeout`', '60 s'],
            ['Envoy', 'Route `timeout`', '15 s'],
            ['Envoy', 'Cluster `connect_timeout`', '5 s'],
            ['Envoy', 'Upstream connection `idle_timeout`', '1 hour'],
            ['Node.js `fetch` (undici)', '`headersTimeout`, `bodyTimeout`', '300 s each'],
            ['PostgreSQL', '`statement_timeout`', '0 (no limit)'],
          ],
        },
        {
          kind: 'notice',
          level: 'note',
          text: 'Defaults change between versions. Read the value in your config, and do not assume that a default is safe. Many defaults mean "no limit".',
        },
      ],
    },
    {
      id: '05.5.s2',
      heading: 'Inner timeouts must be shorter',
      blocks: [
        {
          kind: 'p',
          text: 'When the outer hop has the shorter timeout, it gives up first and returns 504 to its caller. The inner hops do not know this. They keep working, and the result goes nowhere. This is {{term:orphaned-work|orphaned work}}.',
        },
        {
          kind: 'p',
          text: 'Orphaned work holds connections, pool slots, locks, and CPU. When clients retry, each retry adds more of it. The rule: each inner timeout is shorter than the timeout of the hop that calls it, with a margin.',
        },
        { kind: 'diagram', diagramId: 'd05-timeout-nesting', caption: 'Step through an export request on a path with no inner limits.' },
        {
          kind: 'ask',
          question: 'The CDN waits 30 s and the ALB waits 60 s, but the gateway stops at 15 s. Do the CDN and ALB values cause orphaned work?',
          answer:
            'Not on this route. The gateway answers with 504 at 15 s, so the ALB and the CDN get a response before their limits. The inner hops are the problem: the service and the database have no limit, so their work continues after the 504.',
        },
      ],
    },
    {
      id: '05.5.s3',
      heading: 'A budget for each hop',
      blocks: [
        {
          kind: 'p',
          text: 'Start from the outermost limit that the user accepts. Give each inner hop a smaller part of this {{term:timeout-budget|timeout budget}}, and keep time for the work of each hop. If a hop retries, all attempts and the backoff must fit in its part.',
        },
        {
          kind: 'table',
          head: ['Hop', 'Timeout', 'Reason'],
          rows: [
            ['Client', '20 s', 'Product requirement'],
            ['Gateway route', '15 s', 'Below the client, with a margin for the network'],
            ['Service handler, total', '14 s', 'Below the gateway'],
            ['Service → report engine call', '12 s', 'Leaves 2 s for the own work of the service'],
            ['PostgreSQL `statement_timeout`', '10 s', 'Below the call that waits for it'],
          ],
        },
        {
          kind: 'p',
          text: 'A fixed timeout per hop does not know how much time is left. With {{term:deadline-propagation|deadline propagation}}, each request carries its remaining time, for example in the gRPC `grpc-timeout` header. Each hop then uses the smaller of its own timeout and the remaining time.',
        },
      ],
    },
    {
      id: '05.5.s4',
      heading: 'A timeout is an unknown outcome',
      blocks: [
        {
          kind: 'p',
          text: 'When a call times out, the caller knows only that no response arrived in time. It does not know what the server did. The result is an {{term:unknown-outcome|unknown outcome}}, with three possible server states.',
        },
        { kind: 'diagram', diagramId: 'd05-unknown-outcome', caption: 'Step through the three server states behind one client timeout.' },
        {
          kind: 'table',
          head: ['Server state', 'What happened', 'Safe next step'],
          rows: [
            ['A: request not received', 'Nothing', 'A new attempt is safe'],
            ['B: request in progress', 'The work continues and can finish later', 'Wait, then ask for the status'],
            ['C: done, response lost', 'The change is committed', 'Do not repeat the change; read the result'],
          ],
        },
        {
          kind: 'p',
          text: 'Treat a timeout on a call that changes state as "unknown", not as "failed". Record the unknown state, then find the real result. Ask the server by an ID that you sent, wait for its callback, or repeat the call with the same idempotency key. Lesson 05.7 teaches the retry rules.',
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'Code that marks an order as failed after a payment timeout can charge the customer twice. In state C the first charge succeeded, and the customer then pays again.',
        },
        {
          kind: 'ask',
          question: 'A `GET` request times out. Is its outcome also unknown?',
          answer:
            'Yes, the server can be in any of the three states. But a safe method changes nothing, so all three states have the same effect, and a new attempt is harmless. The unknown outcome matters for calls that change state.',
        },
      ],
    },
    {
      id: '05.5.s5',
      heading: 'Stop the work when the caller leaves',
      blocks: [
        {
          kind: 'p',
          text: 'A timeout in the caller does not stop the work in the callee. The service must pass the cancellation down. In Node.js, pass an `AbortSignal` to `fetch`. In PostgreSQL, a {{term:statement-timeout|statement timeout}} makes the server cancel the query itself.',
        },
        {
          kind: 'list',
          items: [
            '`statement_timeout`: limits one statement. Set it per role, or per transaction with `SET LOCAL`.',
            '`lock_timeout`: limits the wait for a lock.',
            '`idle_in_transaction_session_timeout`: ends a session that keeps a transaction open and does nothing.',
            '`transaction_timeout` (PostgreSQL 17 and later): limits a whole transaction.',
          ],
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'When the HTTP caller disconnects, PostgreSQL does not stop a query that runs on a pooled connection. The pool connection is still open. Only a statement timeout or an explicit cancel stops the query.',
        },
      ],
    },
  ],
  worked: {
    title: 'Check the timeout chain of the export route',
    problem: [
      { kind: 'p', text: 'Find the timeout defects on the export path. Then propose new values.' },
      {
        kind: 'table',
        head: ['Hop', 'Setting', 'Value'],
        rows: [
          ['Client SDK', 'Total request timeout', '20 s'],
          ['CloudFront', 'Origin response timeout', '30 s'],
          ['ALB', 'Idle timeout', '60 s'],
          ['Envoy gateway', 'Route timeout', '15 s'],
          ['reports service', '`fetch` to report engine', 'Not set (undici default 300 s)'],
          ['report engine', 'PostgreSQL `statement_timeout`', '0'],
        ],
      },
    ],
    steps: [
      { text: 'List the request timeouts from outer to inner: 20 s, 30 s, 60 s, 15 s, 300 s, no limit.', fade: 0 },
      {
        text: 'Find the first short limit: the gateway at 15 s. It bounds the CDN and the ALB, so their longer values do no harm on this route.',
        fade: 1,
      },
      {
        text: 'Find the inner values above 15 s: the `fetch` call at 300 s and the query with no limit. Both create orphaned work after the 504.',
        fade: 1,
      },
      { text: 'Set the budget: handler 14 s, report-engine call 12 s, `statement_timeout` 10 s.', fade: 2 },
      {
        text: 'Name the server state at the 504: the query possibly has not started, possibly runs, or possibly is done. The export only reads data, so a new attempt is safe, but each attempt adds load.',
        fade: 2,
      },
      {
        text: 'Check the workload: an export that needs 4 minutes cannot fit any synchronous budget. Move it to a background job that returns 202 and a status URL.',
        fade: 0,
      },
    ],
    result:
      'Two request-timeout defects. After the fix, the query stops at 10 s, and the service answers before the gateway limit. The real fix for a 4-minute export is a background job.',
  },
  failureModes: [
    {
      title: 'Orphaned queries fill the pool',
      symptom: 'Clients get 504 from the gateway on one route. Then other routes of the same service fail, too.',
      signals:
        'In `pg_stat_activity`, many `active` queries have `now() - query_start` above the gateway timeout. The service logs `Error: timeout exceeded when trying to connect` from the pool. Pool wait time rises to the acquire timeout.',
      fix: 'Set `statement_timeout` below the request budget. Pass an `AbortSignal` to outbound calls. Give slow workloads a separate pool, or move them to a background job.',
    },
    {
      title: 'An order is marked failed after a successful charge',
      symptom: 'Customers report two charges for one order. The first order shows `payment_failed`, and the customer paid again on a second order.',
      signals:
        'The service logs `{"level":"error","msg":"charge failed","order_id":"ord_8f2c","err":"TimeoutError: The operation was aborted due to timeout"}`. The provider dashboard shows a `succeeded` charge for `ord_8f2c` in the same second.',
      fix: 'On a timeout, set the order to `payment_unknown`. Find the result with a status query or the provider callback. Repeat the charge only with the same idempotency key.',
    },
    {
      title: 'Retries multiply orphaned work',
      symptom: 'Database CPU goes to 100% a few minutes after one slow query pattern appears.',
      signals:
        '`pg_stat_activity` shows the same query text many times, with start times 15 s apart. Gateway logs show the same client sending the request again after each 504.',
      fix: 'Stop the inner work at the budget, so a retry replaces the old attempt instead of adding to it. Let clients retry only with backoff and a retry limit.',
    },
  ],
  drill: {
    id: '05.5.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt: 'An agent wrote this setup code for the `checkout` service. The first comment lists the hops in front of it. Mark the lines with defects.',
    artifact: {
      title: 'checkout/server.ts',
      language: 'ts',
      lines: [
        '// checkout/server.ts (agent output)',
        '// Path: CDN (origin timeout 30 s) -> ALB (idle 60 s) -> Envoy (route timeout 10 s, upstream idle 60 s) -> this service',
        "import http from 'node:http';",
        "import { Pool } from 'pg';",
        "import { app } from './app';",
        "import { UpstreamError, PaymentDeclined, type Quote } from './errors';",
        "import { payments, orders } from './clients';",
        '',
        'export const pool = new Pool({',
        '  max: 20,',
        '  connectionTimeoutMillis: 2_000,',
        '  idleTimeoutMillis: 30_000,',
        '  statement_timeout: 0, // some reports are slow; do not cut them',
        '});',
        '',
        'export async function quote(cartId: string): Promise<Quote> {',
        '  const res = await fetch(`${process.env.PRICING_URL}/v1/quote/${cartId}`, {',
        '    signal: AbortSignal.timeout(20_000), // pricing is slow at peak',
        '  });',
        "  if (!res.ok) throw new UpstreamError('pricing', res.status);",
        '  return (await res.json()) as Quote;',
        '}',
        '',
        'export async function pay(orderId: string, amountCents: number): Promise<void> {',
        '  try {',
        '    await payments.charge({ orderId, amountCents }, { signal: AbortSignal.timeout(4_000) });',
        "    await orders.setStatus(orderId, 'paid');",
        '  } catch (err) {',
        '    // Timeout or error: the charge did not go through.',
        "    await orders.setStatus(orderId, 'payment_failed');",
        '    throw new PaymentDeclined(orderId);',
        '  }',
        '}',
        '',
        'const server = http.createServer(app);',
        'server.keepAliveTimeout = 65_000; // longer than the Envoy upstream idle timeout',
        'server.headersTimeout = 66_000;',
        'server.listen(8080);',
      ],
    },
    defects: [
      {
        lines: [13],
        title: 'No statement timeout on the database',
        why: 'A slow query keeps running after Envoy gives up at 10 s. It holds one of 20 pool connections, and a few slow reports block checkout for everybody.',
        fix: 'Set `statement_timeout` to about 8 s for this pool. Run slow reports in a separate pool or a background job with its own limit.',
      },
      {
        lines: [18],
        title: 'The pricing call waits longer than the gateway',
        why: 'The call can wait 20 s, but Envoy returns 504 at 10 s. The extra 10 s is orphaned work that holds a socket and memory.',
        fix: 'Use a timeout below the handler budget, for example `AbortSignal.timeout(7_000)`, or the remaining time from a propagated deadline.',
      },
      {
        lines: [29, 30],
        title: 'A payment timeout is treated as a failed payment',
        why: 'After a timeout the charge is unknown. In state C the provider committed it, but the order says `payment_failed`, and the customer pays again. The error path also hides real declines and timeouts under one status.',
        fix: 'On a timeout, set `payment_unknown` and find the result with a status query or the provider callback. Set `payment_failed` only for a definite decline from the provider.',
      },
    ],
    decoys: [
      {
        lines: [11],
        why: 'A 2 s limit to get a pool connection makes a full pool fail fast inside the 10 s budget. This is correct.',
      },
      {
        lines: [36, 37],
        why: 'The server keeps idle connections 65 s, longer than the 60 s of Envoy, so Envoy always closes first. A `headersTimeout` above `keepAliveTimeout` is a safe setting, and older Node.js versions need it. This is correct.',
      },
    ],
    explanation:
      'Two defects break the nesting rule for request timeouts. The third reads a timeout as a known failure. Read each timeout next to the timeout of its caller, and ask what the code assumes when the timer fires.',
  },
  retrieval: [
    {
      id: '05.5.r1',
      type: 'drill',
      exercise: 'drill',
      proofs: ['e', 'a'],
      prompt:
        'Incident drill. The `orders` service serves `/api/checkout` and `/api/reports/export` from one PostgreSQL pool of 20 connections per pod. The gateway route timeout is 10 s. Work through the signals.',
      steps: [
        {
          id: 's1',
          situation: [
            { kind: 'p', text: 'It is 14:20. Checkout requests start to fail with 504 from the gateway. Checkout normally takes 120 ms.' },
            {
              kind: 'metric',
              chart: {
                title: 'Gateway 504 responses, checkout route',
                unit: 'per s',
                x: ['14:08', '14:10', '14:12', '14:14', '14:16', '14:18', '14:20'],
                series: [{ label: 'checkout 504', points: [0, 0, 1, 6, 18, 35, 42] }],
              },
            },
            {
              kind: 'metric',
              chart: {
                title: 'Pool connections, orders pod',
                unit: 'connections',
                x: ['14:08', '14:10', '14:12', '14:14', '14:16', '14:18', '14:20'],
                series: [
                  { label: 'in use', points: [6, 7, 12, 17, 20, 20, 20] },
                  { label: 'waiting', points: [0, 0, 0, 3, 21, 48, 57] },
                ],
                threshold: { value: 20, label: 'pool max' },
              },
            },
          ],
          prompt: 'What do the two graphs show first?',
          options: [
            {
              id: 'a',
              text: 'The pool is full, and requests wait for a free connection until the gateway gives up.',
              correct: true,
              why: 'In-use connections sit at the maximum, and the waiting count rises with the 504 rate. The time goes into the pool queue.',
            },
            {
              id: 'b',
              text: 'The gateway is overloaded and drops requests.',
              correct: false,
              why: 'A gateway writes 504 when its upstream is slow. The pool graph shows the slow part is inside the service.',
            },
            {
              id: 'c',
              text: 'The database is down.',
              correct: false,
              why: 'A down database gives connection errors and zero connections in use. Here all 20 connections are open and busy.',
            },
            {
              id: 'd',
              text: 'Packets are lost between the gateway and the service.',
              correct: false,
              why: 'Packet loss shows as connect failures and retransmits, not as a growing pool queue.',
            },
          ],
        },
        {
          id: 's2',
          situation: [
            {
              kind: 'trace',
              title: 'Slow checkout request',
              spans: [
                { name: 'POST /api/checkout', service: 'gateway', start: 0, duration: 10000, depth: 0, error: true },
                { name: 'POST /api/checkout', service: 'orders', start: 2, duration: 9998, depth: 1, error: true },
                { name: 'pg-pool.connect', service: 'orders', start: 5, duration: 9995, depth: 2, error: true },
              ],
            },
            {
              kind: 'artifact',
              artifact: {
                title: 'psql: pg_stat_activity, 14:21',
                language: 'text',
                lines: [
                  "SELECT pid, usename, state, now() - query_start AS running, left(query, 40) AS query",
                  "FROM pg_stat_activity WHERE client_addr = '10.42.5.18' AND state <> 'idle'",
                  'ORDER BY running DESC;',
                  '',
                  ' pid  | usename | state  | running  | query',
                  '------+---------+--------+----------+------------------------------------------',
                  ' 8812 | orders  | active | 00:03:41 | SELECT o.id, o.created_at, sum(oi.qty*oi',
                  ' 8815 | orders  | active | 00:03:12 | SELECT o.id, o.created_at, sum(oi.qty*oi',
                  ' 8831 | orders  | active | 00:02:58 | SELECT o.id, o.created_at, sum(oi.qty*oi',
                  ' ...  (17 more rows with the same query text from this pod)',
                ],
              },
            },
          ],
          prompt: 'What is the cause of the checkout 504 errors?',
          options: [
            {
              id: 'a',
              text: 'Export queries run for minutes with no statement timeout. They hold all 20 pool connections, so checkout waits for a connection.',
              correct: true,
              why: 'The trace shows the whole 10 s in `pg-pool.connect`, not in a query. The activity list shows 20 long export queries.',
            },
            {
              id: 'b',
              text: 'The checkout query is slow and needs an index.',
              correct: false,
              why: 'The checkout query never starts. The trace has no query span, only the wait for a connection.',
            },
            {
              id: 'c',
              text: 'PostgreSQL has reached `max_connections`.',
              correct: false,
              why: 'The limit that is full is the pool of 20 in the pod. At `max_connections`, the server rejects new connections with `FATAL: sorry, too many clients already`.',
            },
            {
              id: 'd',
              text: 'The gateway timeout of 10 s is too short for checkout.',
              correct: false,
              why: 'Checkout normally takes 120 ms. A longer gateway timeout only makes the clients wait longer for the same failure.',
            },
          ],
        },
        {
          id: 's3',
          situation: [
            {
              kind: 'p',
              text: 'You have confirmed the cause. The export job is not urgent. Checkout loses orders every minute.',
            },
          ],
          prompt: 'Which action stops the outage now and prevents a repeat?',
          options: [
            {
              id: 'a',
              text: 'Cancel the export queries with `pg_cancel_backend`. Then set a `statement_timeout` for exports and give exports their own small pool.',
              correct: true,
              why: 'The cancel frees the pool at once. The timeout and the separate pool stop one workload from taking all connections again.',
            },
            {
              id: 'b',
              text: 'Increase the pool size to 200 connections per pod.',
              correct: false,
              why: 'More exports run in parallel and the database CPU saturates. With many pods, the total can also pass `max_connections` and block other services.',
            },
            {
              id: 'c',
              text: 'Increase the gateway route timeout to 60 s.',
              correct: false,
              why: 'Checkout requests wait longer and still fail. The export queries keep the pool full.',
            },
            {
              id: 'd',
              text: 'Restart the PostgreSQL primary.',
              correct: false,
              why: 'A restart stops every session of every service and can start a failover. The clients retry the exports, and the queries come back.',
            },
          ],
        },
      ],
      debrief: [
        'The hop that wrote the 504 was the gateway, but the failure was a shared pool two hops further in.',
        'A long query with no limit on a shared pool turns one slow workload into an outage of every route.',
        'Fix the inner limit first, then separate the workloads. Never fix it with a longer outer timeout.',
      ],
      explanation:
        'Follow the time from the outer hop inward: the 504, the pool wait, then the queries that hold the pool. Each signal points one hop further in.',
    },
    {
      id: '05.5.r2',
      type: 'order',
      exercise: 'order',
      proofs: ['c'],
      prompt:
        'Put these timeouts in order for a correct chain. Start with the one that must be the longest, and end with the one that must be the shortest.',
      items: [
        { id: 'a', text: 'Client total request timeout' },
        { id: 'b', text: 'Gateway route timeout' },
        { id: 'c', text: 'Service handler deadline' },
        { id: 'd', text: 'Service call to the report engine' },
        { id: 'e', text: 'PostgreSQL `statement_timeout` of the report engine' },
      ],
      explanation:
        'Each hop must stop before the hop that waits for it. The outermost caller has the longest timeout, and the innermost work has the shortest.',
    },
    {
      id: '05.5.r3',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'The gateway gives a service 2,000 ms in total. After the inventory call, the service needs 300 ms for its own work. It allows 2 attempts for the inventory call, 50 ms apart, and keeps a 150 ms margin. What is the largest per-try timeout?',
      unit: 'ms',
      answer: 750,
      tolerance: { kind: 'abs', value: 25 },
      steps: [
        'Time left for the inventory call: 2,000 − 300 − 150 = 1,550 ms.',
        'Subtract the backoff between the attempts: 1,550 − 50 = 1,500 ms.',
        'Divide by the number of attempts: 1,500 / 2 = 750 ms per try.',
      ],
      explanation:
        'All attempts, the backoff, and the own work must fit inside the budget of the caller. A per-try timeout that ignores the retry count breaks the nesting rule.',
    },
    {
      id: '05.5.r4',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      multiple: true,
      prompt:
        'A service calls `POST /v1/transfers` at a bank API with a 3 s timeout. At 3 s the call times out. In which states can the bank server be? Select all that apply.',
      options: [
        {
          id: 'a',
          text: 'It never received the request.',
          correct: true,
          why: 'The request can be lost on the network or in a full queue before the server reads it.',
        },
        {
          id: 'b',
          text: 'It received the request and is still working on it.',
          correct: true,
          why: 'The server does not know the timeout of its client, so it continues and can finish later.',
        },
        {
          id: 'c',
          text: 'It completed the transfer, and the response was lost or late.',
          correct: true,
          why: 'The change is committed, but the caller never sees the result. This is the state that causes double transfers.',
        },
        {
          id: 'd',
          text: 'It rolled back the transfer because the client stopped waiting.',
          correct: false,
          why: 'A server does not roll back work because a client timer fired somewhere else. Code that assumes this repeats completed transfers.',
        },
      ],
      explanation:
        'A timeout hides three different server states. Before a call that changes state is repeated, the caller must find out which state is true, or use an idempotency key.',
    },
    {
      id: '05.5.r5',
      type: 'choice',
      exercise: 'recall',
      proofs: ['a'],
      multiple: true,
      prompt:
        'The gateway timed out at 10 s. The service had started a long PostgreSQL query on a pooled connection. Which mechanisms stop that query? Select all that apply.',
      options: [
        {
          id: 'a',
          text: 'A `statement_timeout` set for the role or the transaction.',
          correct: true,
          why: 'The database cancels the statement itself when the limit is reached.',
        },
        {
          id: 'b',
          text: 'A cancel from the service, such as `pg_cancel_backend`, when the request ends.',
          correct: true,
          why: 'The service knows that its caller left and can tell the database to stop.',
        },
        {
          id: 'c',
          text: 'The gateway closes its HTTP connection to the service.',
          correct: false,
          why: 'That connection is a different leg. The database connection from the pool stays open.',
        },
        {
          id: 'd',
          text: 'The client retries the request.',
          correct: false,
          why: 'A retry starts a second query. The first one keeps running.',
        },
      ],
      explanation:
        'Only a limit inside the database or an explicit cancel stops a running query. Outer hops cannot reach it.',
    },
  ],
  checklist: [
    'The design lists every timeout on the path, outer to inner, with its configured value.',
    'Each request timeout is shorter than the timeout of its caller, with a margin.',
    'Every outbound call and every query has an explicit timeout, not a default of "no limit".',
    'A timeout on a call that changes state leads to an "unknown" status and a check of the real result, never to an assumed failure.',
    'Retries fit inside the budget: attempts × per-try timeout + backoff is less than the hop budget.',
    'Work that needs longer than the synchronous budget runs as a background job.',
  ],
  glossary: ['orphaned-work', 'unknown-outcome', 'timeout-budget', 'deadline-propagation', 'statement-timeout'],
};
