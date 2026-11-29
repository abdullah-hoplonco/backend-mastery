import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const diagrams: Diagram[] = [
  {
    id: 'd04-conn-reuse',
    title: 'Warm and new connections in a pool',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'app', kind: 'process', label: 'checkout handler', sub: 'eu-west-1', col: 0, row: 1 },
      { id: 'c1', kind: 'process', label: 'conn 1', sub: 'idle, warm', col: 1, row: 0 },
      { id: 'c2', kind: 'process', label: 'conn 2', sub: 'new', col: 1, row: 2 },
      { id: 'tax', kind: 'external', label: 'tax-api', sub: 'us-east-1', col: 3, row: 1 },
    ],
    edges: [
      { id: 'a1', from: 'app', to: 'c1', kind: 'sync', label: 'acquire' },
      { id: 'a2', from: 'c1', to: 'tax', kind: 'sync', label: '1 RTT' },
      { id: 'a3', from: 'app', to: 'c2', kind: 'sync', label: 'no idle conn', labelSide: 'b' },
      { id: 'a4', from: 'c2', to: 'tax', kind: 'sync', label: '3 RTT', labelSide: 'b' },
    ],
    groups: [{ id: 'pool', label: 'connection pool', col: 1, row: 0, w: 1, h: 3 }],
    steps: [
      {
        caption: 'The handler needs a connection to tax-api. The pool has an idle connection that is already open.',
        active: ['app', 'a1', 'c1', 'pool'],
        packet: 'a1',
      },
      {
        caption: 'The request goes out on the warm connection. The request and the response cost one RTT: 80 ms.',
        active: ['c1', 'a2', 'tax'],
        packet: 'a2',
      },
      {
        caption: 'A second call starts while conn 1 is busy. The pool has no idle connection, so it opens conn 2.',
        active: ['app', 'a3', 'c2', 'pool'],
        packet: 'a3',
      },
      {
        caption: 'conn 2 pays for TCP and TLS 1.3 first. The call costs three RTTs: 240 ms. After the response, conn 2 stays in the pool for later calls.',
        active: ['c2', 'a4', 'tax'],
        packet: 'a4',
      },
    ],
  },
  {
    id: 'd04-keepalive-race',
    title: 'The keep-alive race behind a load balancer',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'cl', kind: 'client', label: 'API client', col: 0, row: 0 },
      { id: 'alb', kind: 'balancer', label: 'ALB', sub: 'idle timeout 60s', col: 1, row: 0 },
      { id: 'svc', kind: 'service', label: 'orders-api', sub: 'keep-alive 5s', col: 2, row: 0 },
      { id: 'n1', kind: 'note', label: 'log: target -', sub: 'elb_status 502', col: 1, row: 1 },
    ],
    edges: [
      { id: 'k1', from: 'cl', to: 'alb', kind: 'sync', label: 'POST /orders' },
      { id: 'k2', from: 'alb', to: 'svc', kind: 'sync', label: 'reused conn' },
      { id: 'k3', from: 'svc', to: 'alb', kind: 'async', label: 'FIN at 5 s', labelSide: 'b' },
      { id: 'k4', from: 'alb', to: 'cl', kind: 'reply', label: '502', labelSide: 'b' },
    ],
    steps: [
      {
        caption: 'Earlier, the ALB sent a request on this pooled connection. Since then, the connection is idle.',
        active: ['alb', 'svc', 'k2'],
      },
      {
        caption: 'After 5 s idle, orders-api closes the connection and sends a FIN. The ALB keeps idle connections for 60 s, so it still plans to reuse it.',
        active: ['svc', 'k3', 'alb'],
        packet: 'k3',
      },
      {
        caption: 'A new request arrives. At the same moment, the ALB sends it on the connection. The FIN has not arrived yet.',
        active: ['cl', 'k1', 'alb', 'k2'],
        packet: 'k2',
      },
      {
        caption: 'The orders-api socket is closed. Its kernel answers the request bytes with a TCP reset. The service never sees the request.',
        active: ['svc'],
        failed: ['k2'],
      },
      {
        caption: 'The ALB returns 502 to the client. The access log shows `target_status_code` as `-`, because no target answered.',
        active: ['alb', 'k4', 'cl', 'n1'],
        packet: 'k4',
      },
    ],
  },
];

export const glossary: GlossaryTerm[] = [
  {
    id: 'http-keep-alive',
    term: 'HTTP keep-alive',
    definition:
      'An HTTP connection that stays open after a response, so the next request can use it without a new TCP and TLS handshake. It is the default in HTTP/1.1. It is not the same as TCP keepalive probes.',
  },
  {
    id: 'idle-timeout',
    term: 'Idle timeout',
    definition:
      'The time that one side keeps an open connection with no traffic before it closes it. Each side of a connection has its own idle timeout.',
    aws: 'ALB idle_timeout attribute (default 60 s)',
    gcp: 'Application Load Balancer HTTP keepalive timeout (default 610 s)',
  },
  {
    id: 'http-connection-pool',
    term: 'HTTP connection pool',
    definition:
      'A set of open HTTP connections to one upstream that a client keeps and reuses. It has a size limit and an idle timeout. When all connections are busy, new requests wait or open a new connection.',
  },
];

export const lesson: Lesson = {
  id: '04.4',
  title: 'Connections: keep-alive, pooling, timeouts',
  minutes: 25,
  objectives: [
    'Calculate the latency gain from connection reuse between two services.',
    'Find an idle-timeout mismatch between a load balancer and a service that causes 502 errors.',
    'Size a connection pool from traffic and latency, and select the timeouts that an HTTP client needs.',
  ],
  pretest: [
    {
      id: '04.4.p1',
      type: 'numeric',
      exercise: 'estimate',
      prompt:
        'The RTT between two services is 50 ms. The client opens a new TCP connection with TLS 1.3 for one HTTPS request. The server time is 0. How many milliseconds pass before the full response arrives?',
      unit: 'ms',
      answer: 150,
      tolerance: { kind: 'abs', value: 10 },
      steps: [
        'TCP handshake: 1 RTT = 50 ms.',
        'TLS 1.3 handshake: 1 RTT = 50 ms.',
        'Request and response: 1 RTT = 50 ms.',
        'Total: 3 RTT = 150 ms. On a reused connection, the same call takes 50 ms.',
      ],
      explanation:
        'A new HTTPS connection costs two extra RTTs before the request can leave. Connection reuse removes them.',
    },
    {
      id: '04.4.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'An AWS ALB has the default idle timeout of 60 s. Behind it, a Node.js 24 service keeps idle connections for 5 s, the default. What do you expect to see?',
      options: [
        {
          id: 'a',
          text: 'A small number of random 502 errors that the service never logs.',
          correct: true,
          why: 'The service closes idle connections that the ALB still plans to reuse. Some requests hit a closed socket and the ALB returns 502.',
        },
        {
          id: 'b',
          text: 'Many 504 errors after 5 s of waiting.',
          correct: false,
          why: 'No request waits for 5 s. The failure is a reset on reuse, which the ALB reports as 502.',
        },
        {
          id: 'c',
          text: 'No effect, because the ALB opens a new connection when the old one closes.',
          correct: false,
          why: 'It does, after it sees the close. The race happens before the FIN reaches the ALB.',
        },
        {
          id: 'd',
          text: 'Higher latency on every request, because each one opens a new connection.',
          correct: false,
          why: 'Under steady load the connections stay busy and are reused. The problem is a low error rate, not latency.',
        },
      ],
      explanation:
        'When two sides have different idle timeouts, the side with the shorter timeout must be the one that opens and reuses connections.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'checkout-api in eu-west-1 calls tax-api in us-east-1 three times per checkout, one call after the other. The RTT between the regions is 80 ms.',
    },
    {
      kind: 'p',
      text: 'The agent-written HTTP client sends `Connection: close` on every call. So every call opens a new TCP and TLS connection. Checkout p50 latency is 820 ms. The product team asks for less than 400 ms, and the agent proposes a cache for tax rates.',
    },
  ],
  segments: [
    {
      id: '04.4.s1',
      heading: 'The cost of a new connection',
      blocks: [
        {
          kind: 'p',
          text: 'An HTTPS request on a new connection pays for setup before the request can leave. {{term:tcp|TCP}} needs one {{term:round-trip-time|round trip (RTT)}} for its {{term:three-way-handshake}}. {{term:tls|TLS}} 1.3 needs one more RTT. Then the request and the response take one RTT.',
        },
        {
          kind: 'table',
          head: ['Phase', 'Round trips', 'At 80 ms RTT'],
          rows: [
            ['TCP handshake', '1', '80 ms'],
            ['TLS 1.3 handshake', '1', '80 ms'],
            ['Request and response', '1', '80 ms'],
            ['**New connection, total**', '**3**', '**240 ms**'],
            ['**Reused connection**', '**1**', '**80 ms**'],
          ],
        },
        {
          kind: 'p',
          text: 'A reused connection skips the first two rows, so the gain per call is 2 × RTT. With TLS 1.2, the handshake needs two RTTs, and the gain is 3 × RTT. The server also skips the TLS key exchange, which costs CPU for every new connection.',
        },
        {
          kind: 'diagram',
          diagramId: 'd04-conn-reuse',
          caption: 'A warm connection costs one RTT per call. A new connection costs three.',
        },
      ],
    },
    {
      id: '04.4.s2',
      heading: 'Keep-alive and idle timeouts',
      blocks: [
        {
          kind: 'p',
          text: 'HTTP/1.1 connections are persistent by default. With {{term:http-keep-alive}}, the connection stays open after the response for the next request. Each side closes an idle connection after its own {{term:idle-timeout}}.',
        },
        {
          kind: 'table',
          head: ['Component', 'Default idle timeout'],
          rows: [
            ['AWS ALB', '60 s'],
            ['nginx `keepalive_timeout` (client side)', '75 s'],
            ['Node.js `server.keepAliveTimeout`', '5 s (Node.js 26 and earlier)'],
            ['undici `keepAliveTimeout` (Node.js `fetch`)', '4 s'],
          ],
        },
        {
          kind: 'p',
          text: 'The rule: the side that reuses connections must close idle connections first. So the server idle timeout must be longer than the idle timeout of the client or balancer in front of it.',
        },
        {
          kind: 'notice',
          level: 'note',
          text: 'Defaults change between versions. The Node.js main branch changes the server default to 65 s for Node.js 27. Set the value explicitly in every service, and do not depend on the default.',
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'In nginx before 1.29.7, the `keepalive` directive in an `upstream` block does nothing alone. nginx also needs `proxy_http_version 1.1;` and `proxy_set_header Connection "";`. Without them, nginx opens a new connection for each request to the upstream. From 1.29.7 (stable 1.30), upstream keep-alive is on by default. Many Linux distributions still ship older versions, so check the version first.',
        },
      ],
    },
    {
      id: '04.4.s3',
      heading: 'The keep-alive race',
      blocks: [
        {
          kind: 'p',
          text: 'Behind an ALB with a 60 s idle timeout, a Node.js service with the default 5 s keep-alive closes idle connections first. The ALB does not know yet. It can send the next request on the connection at the moment the service closes it.',
        },
        {
          kind: 'diagram',
          diagramId: 'd04-keepalive-race',
          caption: 'The race needs a request and a close at almost the same time. With thousands of connections per day, it happens every day.',
        },
        {
          kind: 'p',
          text: 'The result is a low, random 502 rate. The service logs show nothing, because the request never reached the application. The fix is one setting: `server.keepAliveTimeout = 65_000`, longer than the ALB timeout.',
        },
        {
          kind: 'ask',
          question: 'Why is the 502 rate from this race highest at night, when traffic is low?',
          answer:
            'At high traffic, each connection gets a new request within 5 s, so it never reaches the service idle timeout. At low traffic, connections stay idle longer than 5 s. The service then closes more connections, and each close is a chance for the race.',
        },
      ],
    },
    {
      id: '04.4.s4',
      heading: "Pool size and Little's law",
      blocks: [
        {
          kind: 'p',
          text: 'An {{term:http-connection-pool}} keeps open connections to one upstream. Size it with {{term:littles-law}}: connections in use = request rate × time that each request holds a connection.',
        },
        {
          kind: 'p',
          text: 'Example: 1,500 requests per second × 0.04 s = 60 connections in use on average. Add headroom for bursts and slow responses: a limit of about 100. A limit of 8 serves at most 8 / 0.04 s = 200 requests per second. At 1,500 per second, the pool queue then grows without limit until requests time out.',
        },
        {
          kind: 'ask',
          question: 'What happens to the pool when the upstream latency increases from 40 ms to 400 ms at the same request rate?',
          answer:
            'Connections in use increase ten times, to 600. The pool reaches its limit, and new requests wait in the queue. A slow dependency becomes a queue in the caller. Lesson 05.5 and module M16 show how timeouts limit this.',
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'A pool without a limit opens connections until the server or the kernel refuses. A pool with a small limit adds queue time. Set the limit from the calculation, and add a metric for pool wait time.',
        },
      ],
    },
    {
      id: '04.4.s5',
      heading: 'Client timeouts',
      blocks: [
        {
          kind: 'p',
          text: 'An HTTP client needs a {{term:timeout}} for each phase of a call. Without them, one slow upstream holds connections and memory for minutes.',
        },
        {
          kind: 'table',
          head: ['Timeout', 'Protects against', 'Typical value, same region'],
          rows: [
            ['Connect (TCP and TLS)', 'A host that is down or drops packets', '0.5 to 2 s'],
            ['Response headers', 'An upstream that accepts but does not answer', 'Above the upstream p99.9'],
            ['Body or read idle', 'An upstream that stops in the middle of a body', 'A few seconds between bytes'],
            ['Pool acquire', 'A full pool', '100 to 500 ms'],
            ['Total deadline', 'The whole call, with retries', 'From the budget of the caller'],
          ],
        },
        {
          kind: 'p',
          text: 'Know the defaults. Node.js `http.request` has no response timeout. undici, the client behind Node.js `fetch`, waits up to 300 s for headers and 300 s between body chunks.',
        },
      ],
    },
  ],
  worked: {
    title: 'Calculate the gain from reuse for checkout',
    problem: [
      {
        kind: 'p',
        text: 'checkout-api calls tax-api three times per checkout, in sequence. The RTT is 80 ms. tax-api needs 20 ms per call. The client uses TLS 1.3 and sends `Connection: close`. checkout-api adds 40 ms of its own work. Calculate the checkout p50 now and with connection reuse.',
      },
    ],
    steps: [
      {
        text: 'One call on a new connection: TCP 80 ms + TLS 80 ms + request 80 ms + server 20 ms = 260 ms.',
        fade: 0,
      },
      {
        text: 'Three sequential calls on new connections: 3 × 260 ms = 780 ms. With 40 ms of own work, checkout takes 820 ms. This matches the measured p50.',
        fade: 1,
      },
      {
        text: 'One call on a warm connection: 80 ms + 20 ms = 100 ms. Three calls: 300 ms.',
        fade: 1,
      },
      {
        text: 'Gain: 780 − 300 = 480 ms per checkout. Checkout p50 decreases from 820 ms to about 340 ms, below the 400 ms target, with no cache.',
        fade: 2,
      },
      {
        text: 'Check the cold start. After a deploy or a scale-out, the pool is empty, and the first call to tax-api still costs 260 ms. Open a few connections at startup if the first requests matter.',
        fade: 0,
      },
      {
        text: 'Compare one region. At 0.5 ms RTT, the gain is 3 × 2 × 0.5 = 3 ms per checkout. Reuse then matters for CPU and port use more than for latency.',
        fade: 0,
      },
    ],
    result:
      'Connection reuse saves 2 × RTT per call with TLS 1.3. Across regions it saves 480 ms per checkout and removes the need for the proposed cache. In one zone, the latency gain is small, but the CPU and port savings remain.',
  },
  failureModes: [
    {
      title: '502 errors from the keep-alive race',
      symptom: 'A low, steady 502 rate of 0.01% to 0.1%, higher at night. The service logs show no error for these requests.',
      signals:
        'ALB access log: `https 2026-11-12T03:15:02.118071Z app/prod-api/50dc6c495c0c9188 203.0.113.7:51234 10.0.4.12:8080 0.001 -1 -1 502 - 312 293 "POST https://api.example.com:443/v1/orders HTTP/1.1"`. The `target_processing_time` is -1 and the target status is `-`. `HTTPCode_ELB_502_Count` rises while `HTTPCode_Target_5XX_Count` stays at 0.',
      fix: 'Set `server.keepAliveTimeout` above the ALB idle timeout, for example 65 s, and `server.headersTimeout` slightly above that, for example 66 s.',
    },
    {
      title: 'No reuse: connection churn',
      symptom: 'High latency on every call, high CPU in TLS on both sides, and errors such as `connect EADDRNOTAVAIL` at peak.',
      signals:
        'On the nginx host, `ss -s` shows `TCP: 30112 (estab 96, closed 29870, orphaned 0, timewait 29860)`. The nginx 1.26 config has `keepalive 32;` in the upstream block but no `proxy_http_version 1.1;`.',
      fix: 'In nginx before 1.29.7, add `proxy_http_version 1.1;` and `proxy_set_header Connection "";`. In service code, use one shared pool per upstream and remove `Connection: close`.',
    },
    {
      title: 'Missing response timeout',
      symptom: 'One slow dependency makes the caller slow. In-flight requests and memory rise, and the pool stays full.',
      signals:
        'In-flight calls to inventory-api rise from 40 to 2,000. After 300 s, the logs show `TypeError: fetch failed` with the cause `HeadersTimeoutError` and `code: UND_ERR_HEADERS_TIMEOUT`.',
      fix: 'Set `headersTimeout` and `bodyTimeout` on the undici Agent, or pass `AbortSignal.timeout()` on each call. Use values below the deadline of the caller.',
    },
  ],
  drill: {
    id: '04.4.d',
    type: 'defect',
    exercise: 'defect',
    prompt:
      'An agent wrote the startup file of a Node.js service. Read the comments for the environment. Mark the lines with defects.',
    artifact: {
      title: 'src/server.ts (agent output)',
      language: 'ts',
      lines: [
        '// Runs behind an AWS ALB (idle timeout: 60 s, the default).',
        '// Calls inventory-api (same region): about 1,500 requests/s at p50 40 ms, p99 120 ms.',
        '// inventory-api server keep-alive timeout: 65 s.',
        "import http from 'node:http';",
        "import { Agent, setGlobalDispatcher } from 'undici';",
        "import { app } from './app';",
        '',
        'setGlobalDispatcher(',
        '  new Agent({',
        '    connections: 8, // max connections per origin',
        '    keepAliveTimeout: 4_000, // close idle pooled connections after 4 s',
        '    connect: { timeout: 1_000 },',
        '    headersTimeout: 300_000,',
        '    bodyTimeout: 300_000,',
        '  }),',
        ');',
        '',
        'const server = http.createServer(app);',
        'server.keepAliveTimeout = 5_000;',
        'server.headersTimeout = 6_000;',
        'server.listen(8080);',
      ],
    },
    defects: [
      {
        lines: [10],
        title: 'The pool is far too small for the traffic',
        why: "Little's law: 1,500/s × 0.04 s = 60 connections in use. 8 connections serve at most 8 / 0.04 s = 200 requests/s, so the pool queue grows without limit.",
        fix: 'Set `connections` to about 100, from the calculation plus headroom. Add a metric for pool wait time.',
      },
      {
        lines: [13, 14],
        title: 'Response timeouts of 5 minutes',
        why: 'A slow inventory-api holds each connection for up to 300 s. With a small pool, a few slow calls block all other calls.',
        fix: 'Set `headersTimeout` and `bodyTimeout` near 1 s. That is above the inventory p99 of 120 ms and below the deadline of the caller.',
      },
      {
        lines: [19],
        title: 'Server keep-alive is shorter than the ALB idle timeout',
        why: 'The service closes idle connections after 5 s, but the ALB reuses them for 60 s. Some requests hit a closed socket and get 502.',
        fix: 'Set `server.keepAliveTimeout = 65_000` and `server.headersTimeout = 66_000`.',
      },
    ],
    decoys: [
      {
        lines: [11],
        why: 'The client pool closes idle connections after 4 s. That is shorter than the 65 s timeout of inventory-api, so the client closes first. This is the correct order.',
      },
      {
        lines: [12],
        why: 'A 1 s connect timeout is reasonable in one region, where TCP and TLS setup take a few milliseconds.',
      },
    ],
    explanation:
      'Check each connection setting against its partner. Pool size goes against rate × latency. Client timeouts go against the upstream latency. Server keep-alive goes against the balancer idle timeout.',
  },
  retrieval: [
    {
      id: '04.4.r1',
      type: 'numeric',
      exercise: 'estimate',
      prompt:
        'A service in us-west-2 calls an API in eu-central-1 once per request. The RTT is 150 ms. Today every call opens a new connection with TLS 1.3. How many milliseconds does connection reuse save per call?',
      unit: 'ms',
      answer: 300,
      tolerance: { kind: 'abs', value: 10 },
      steps: [
        'New connection: TCP 1 RTT + TLS 1.3 1 RTT + request 1 RTT = 3 RTT = 450 ms.',
        'Reused connection: 1 RTT = 150 ms.',
        'Gain: 450 − 150 = 300 ms per call.',
      ],
      explanation: 'The gain is 2 × RTT per call with TLS 1.3. It is large across regions and small inside one zone.',
    },
    {
      id: '04.4.r2',
      type: 'drill',
      exercise: 'drill',
      prompt: 'You are on call for orders-api. Work through the alert.',
      steps: [
        {
          id: 's1',
          situation: [
            {
              kind: 'p',
              text: 'An alert fires for ALB 5xx errors on orders-api. The day before, the team moved the service from an nginx-based platform to Node.js behind an ALB. The request rate falls from 2,400/s at 20:00 to 250/s at 02:00.',
            },
            {
              kind: 'metric',
              chart: {
                title: 'orders-api ALB 5xx, per 5 minutes',
                unit: 'count',
                x: ['20:00', '21:00', '22:00', '23:00', '00:00', '01:00', '02:00', '03:00'],
                series: [
                  { label: 'HTTPCode_ELB_502_Count', points: [3, 5, 9, 14, 18, 21, 19, 16] },
                  { label: 'HTTPCode_Target_5XX_Count', points: [0, 0, 0, 0, 0, 1, 0, 0] },
                ],
              },
            },
          ],
          prompt: 'What is the best first hypothesis?',
          options: [
            {
              id: 'a',
              text: 'A connection problem between the ALB and the targets, for example an idle-timeout mismatch.',
              correct: true,
              why: 'The ALB makes the 502s, the targets report no errors, and the rate rises as traffic falls. That matches the keep-alive race.',
            },
            {
              id: 'b',
              text: 'Unhandled exceptions in the new Node.js handlers.',
              correct: false,
              why: 'Handler errors appear in `HTTPCode_Target_5XX_Count`, which stays near 0.',
            },
            {
              id: 'c',
              text: 'The ALB is overloaded and needs more capacity.',
              correct: false,
              why: 'The errors increase while traffic decreases. Overload follows traffic.',
            },
            {
              id: 'd',
              text: 'The targets are too slow and hit the ALB timeout.',
              correct: false,
              why: 'A target timeout gives 504, not 502. Low traffic also makes targets faster, not slower.',
            },
          ],
        },
        {
          id: 's2',
          situation: [
            {
              kind: 'artifact',
              artifact: {
                title: 'ALB access log and server config',
                language: 'log',
                lines: [
                  'https 2026-11-12T01:42:17.093220Z app/prod-api/50dc6c495c0c9188 203.0.113.7:51234 10.0.4.12:8080 0.001 -1 -1 502 - 412 293 "POST https://api.example.com:443/v1/orders HTTP/1.1"',
                  '# src/server.ts',
                  'server.keepAliveTimeout = 5_000;  // Node.js default',
                  '# ALB attribute idle_timeout.timeout_seconds = 60',
                ],
              },
            },
          ],
          prompt: 'Which change fixes the cause?',
          options: [
            {
              id: 'a',
              text: 'Set `server.keepAliveTimeout` to 65 s and `server.headersTimeout` to 66 s.',
              correct: true,
              why: 'The service then keeps idle connections longer than the ALB. The ALB always closes first, so it never reuses a connection that the service closed.',
            },
            {
              id: 'b',
              text: 'Set the ALB idle timeout to 4 s.',
              correct: false,
              why: 'This removes the race, but the ALB idle timeout also limits time without data. Any request that sends nothing for 4 s then fails, and reuse decreases.',
            },
            {
              id: 'c',
              text: 'Make the client retry every 502.',
              correct: false,
              why: 'This hides the symptom. For `POST /v1/orders`, a retry is safe only with an idempotency key.',
            },
            {
              id: 'd',
              text: 'Add two more instances.',
              correct: false,
              why: 'More instances means more idle connections at night. The race happens more often, not less.',
            },
          ],
        },
      ],
      debrief: [
        'Separate balancer-made errors from target-made errors first. Here, the targets reported nothing.',
        'A 5xx rate that rises when traffic falls points to idle connections, not to load.',
        'The cause was a default: Node.js 26 and earlier keep idle connections for 5 s. The old nginx platform had used 75 s. Set the value explicitly, because defaults change between versions.',
      ],
      explanation:
        'The keep-alive race gives ALB-made 502s with `-1` processing times and no target logs. The fix is a server idle timeout longer than the balancer idle timeout.',
    },
    {
      id: '04.4.r3',
      type: 'choice',
      exercise: 'recall',
      prompt: 'Two sides share pooled HTTP connections. Which idle-timeout rule prevents requests on closed connections?',
      options: [
        {
          id: 'a',
          text: 'The side that reuses connections (client or balancer) has the shorter idle timeout.',
          correct: true,
          why: 'Then the reusing side always closes first. It never sends a request on a connection that the other side already closed.',
        },
        {
          id: 'b',
          text: 'The server has the shorter idle timeout, to free resources fast.',
          correct: false,
          why: 'This is the configuration that causes the race. The client reuses a connection that the server closed.',
        },
        {
          id: 'c',
          text: 'Both sides use the same value.',
          correct: false,
          why: 'Equal values still race, because the two timers do not start at the same moment.',
        },
        {
          id: 'd',
          text: 'Idle timeouts do not matter if TCP keepalive is on.',
          correct: false,
          why: 'TCP keepalive probes check that the peer exists. They do not stop the server from closing an idle HTTP connection.',
        },
      ],
      explanation: 'Client idle timeout < server idle timeout. For an ALB at 60 s, set the service to 65 s or more.',
    },
    {
      id: '04.4.r4',
      type: 'numeric',
      exercise: 'estimate',
      prompt:
        'A service sends 1,200 requests per second to one upstream. Each request holds a connection for 50 ms. How many connections are in use on average?',
      unit: 'connections',
      answer: 60,
      tolerance: { kind: 'abs', value: 5 },
      steps: [
        "Little's law: connections in use = rate × time held.",
        '1,200 per second × 0.05 s = 60 connections.',
        'Set the pool limit with headroom above 60, for bursts and slow responses.',
      ],
      explanation:
        'The pool size follows from rate and latency. If the upstream latency doubles, the connections in use double too.',
    },
    {
      id: '04.4.r5',
      type: 'order',
      exercise: 'order',
      prompt: 'Put the phases of an HTTPS call on a new connection in order.',
      items: [
        { id: 'a', text: 'Resolve the host name with DNS.' },
        { id: 'b', text: 'Open the TCP connection (SYN, SYN-ACK, ACK).' },
        { id: 'c', text: 'Do the TLS handshake and check the certificate.' },
        { id: 'd', text: 'Send the request headers and body.' },
        { id: 'e', text: 'Wait for the first byte of the response headers.' },
        { id: 'f', text: 'Read the response body and return the connection to the pool.' },
      ],
      explanation:
        'Each phase needs its own timeout. A reused connection starts at the fourth step, so it skips DNS, TCP and TLS.',
    },
    {
      id: '04.4.r6',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A server runs nginx 1.26, the version in many Linux distributions. An upstream block has `keepalive 32;`. The location block has `proxy_pass http://inventory;` but no `proxy_http_version` setting. What happens to connections to the upstream?',
      options: [
        {
          id: 'a',
          text: 'nginx opens a new connection for each request, because it speaks HTTP/1.0 to the upstream by default.',
          correct: true,
          why: 'Before nginx 1.29.7, the default `proxy_http_version` is 1.0, and nginx sends `Connection: close`. The `keepalive` pool stays empty.',
        },
        {
          id: 'b',
          text: 'nginx keeps up to 32 idle connections and reuses them.',
          correct: false,
          why: 'This is the intended effect, but it needs `proxy_http_version 1.1;` and an empty `Connection` header too.',
        },
        {
          id: 'c',
          text: 'nginx opens at most 32 connections and queues other requests.',
          correct: false,
          why: '`keepalive 32` limits idle connections that nginx keeps. It is not a limit on open connections.',
        },
        {
          id: 'd',
          text: 'nginx switches to HTTP/2 to the upstream.',
          correct: false,
          why: 'nginx does not change the upstream protocol by itself. The `keepalive` directive controls idle connections, not the protocol version.',
        },
      ],
      explanation:
        'This is a common config defect in agent output. Before nginx 1.29.7, check for three lines together: `keepalive`, `proxy_http_version 1.1` and `proxy_set_header Connection ""`. From 1.29.7, upstream keep-alive is the default.',
    },
  ],
  checklist: [
    'Outbound HTTP clients reuse connections: no `Connection: close`, one shared pool per upstream, no new client per request.',
    'The server keep-alive timeout is longer than the idle timeout of the balancer or proxy in front of it.',
    "The pool limit comes from rate × latency with headroom (Little's law), and pool wait time has a metric.",
    'Every outbound call has connect, response-header and total timeouts below the deadline of the caller.',
    'On nginx before 1.29.7, upstream keep-alive uses `proxy_http_version 1.1` and clears the `Connection` header.',
  ],
  glossary: ['http-keep-alive', 'idle-timeout', 'http-connection-pool'],
};
