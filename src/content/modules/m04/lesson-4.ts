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
      { id: 'a4', from: 'c2', to: 'tax', kind: 'sync', label: '4 RTT', labelSide: 'b' },
    ],
    groups: [{ id: 'pool', label: 'connection pool', col: 1, row: 0, w: 1, h: 3 }],
    steps: [
      {
        caption: 'The handler needs a connection to tax-api. The pool has an idle connection that is already open.',
        active: ['app', 'a1', 'c1', 'pool'],
        packet: 'a1',
      },
      {
        caption: 'The request goes out on the warm connection. Its window is already large, so the request and the full 40 KB response cost one RTT plus 20 ms of server time: 100 ms.',
        active: ['c1', 'a2', 'tax'],
        packet: 'a2',
      },
      {
        caption: 'A call from a second checkout starts while conn 1 is busy. The pool has no idle connection, so it opens conn 2.',
        active: ['app', 'a3', 'c2', 'pool'],
        packet: 'a3',
      },
      {
        caption: 'conn 2 pays two RTTs for TCP and TLS 1.3. Its window starts small, so the 40 KB response needs two flights. The call costs four RTTs plus server time: 340 ms.',
        active: ['c2', 'a4', 'tax'],
        packet: 'a4',
      },
      {
        caption: 'After the response, conn 2 stays in the pool with a larger window. The next call on it costs one RTT.',
        active: ['c2', 'pool'],
      },
    ],
  },
  {
    id: 'd04-slow-start',
    title: 'Slow start on a new connection',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'cl', kind: 'client', label: 'checkout-api', sub: 'new connection', col: 0, row: 0 },
      { id: 'srv', kind: 'service', label: 'tax-api', sub: '40 KB response', col: 3, row: 0 },
      { id: 'nc', kind: 'note', label: 'received', sub: '14.6 then 43.8 KB', col: 0, row: 1 },
      { id: 'ns', kind: 'note', label: 'cwnd', sub: '10, then 20 seg', col: 3, row: 1 },
    ],
    edges: [
      { id: 'q', from: 'cl', to: 'srv', kind: 'sync', label: 'POST' },
      { id: 'f', from: 'srv', to: 'cl', kind: 'reply', label: 'data flight', labelSide: 'b' },
      { id: 'k', from: 'cl', to: 'srv', kind: 'async', label: 'ACKs' },
    ],
    steps: [
      {
        caption: 'The handshakes are done. The client sends the request. It fits in one segment.',
        active: ['cl', 'srv', 'q'],
        packet: 'q',
      },
      {
        caption: 'The server may send only its initial window: 10 segments, about 14.6 KB. The rest of the response waits in the send buffer.',
        active: ['srv', 'f', 'ns'],
        packet: 'f',
      },
      {
        caption: 'The client acknowledges the segments. Each ACK grows the window by one segment, so the window doubles to 20 segments.',
        active: ['cl', 'k', 'ns'],
        packet: 'k',
      },
      {
        caption: 'The second flight carries up to 29.2 KB. The client now has 43.8 KB, so the 40 KB response is complete after one extra RTT.',
        active: ['srv', 'f', 'cl', 'nc'],
        packet: 'f',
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
      'The time that one side keeps an open connection with no traffic before it closes it. Each side of a connection, and each balancer or NAT device on the path, has its own idle timeout.',
    aws: 'ALB idle_timeout attribute (default 60 s); NLB and NAT gateway TCP idle timeout (350 s)',
    gcp: 'Application Load Balancer HTTP keepalive timeout (default 610 s)',
  },
  {
    id: 'http-connection-pool',
    term: 'HTTP connection pool',
    definition:
      'A set of open HTTP connections to one upstream that a client keeps and reuses. It has a size limit and an idle timeout. When all connections are busy, new requests wait or open a new connection.',
  },
  {
    id: 'initial-congestion-window',
    term: 'Initial congestion window',
    definition:
      'The congestion window of a new TCP connection before the first ACK arrives. Linux uses 10 segments (RFC 6928), about 14.6 KB. The `initcwnd` route option can change it.',
  },
];

export const lesson: Lesson = {
  id: '04.4',
  title: 'Connections: keep-alive, pooling, and slow start',
  minutes: 25,
  objectives: [
    'Calculate the latency gain from connection reuse, including the slow-start round trips of a cold connection.',
    "Size an HTTP connection pool from the request rate and the latency with Little's law.",
    'Select the connect, response and pool timeouts that an HTTP client needs.',
  ],
  pretest: [
    {
      id: '04.4.p1',
      type: 'numeric',
      exercise: 'estimate',
      prompt:
        'The RTT between two services is 50 ms. The client opens a new TCP connection with TLS 1.3 for one HTTPS request. The response is 2 KB, and the server time is 0. How many milliseconds pass before the full response arrives?',
      unit: 'ms',
      answer: 150,
      tolerance: { kind: 'abs', value: 10 },
      steps: [
        'TCP handshake: 1 RTT = 50 ms.',
        'TLS 1.3 handshake: 1 RTT = 50 ms.',
        'Request and response: 1 RTT = 50 ms. A 2 KB response fits in the first flight.',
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
        'A server sends a 60 KB response on a new TCP connection. Its initial congestion window is 10 segments of 1,460 bytes, and the window doubles each round trip. In how many flights does the response arrive?',
      options: [
        {
          id: 'a',
          text: 'Three: about 14.6 KB, then 29.2 KB, then the last 16.2 KB.',
          correct: true,
          why: 'Two flights carry only 43.8 KB. The third flight completes the response, so the call costs two extra RTTs.',
        },
        {
          id: 'b',
          text: 'One, because the link has 1 Gbit/s of bandwidth.',
          correct: false,
          why: 'The window limits a new connection, not the bandwidth. Engineers who forget this expect fast links to make cold calls fast.',
        },
        {
          id: 'c',
          text: 'Two, because the window doubles after the first flight.',
          correct: false,
          why: 'Two flights carry 14.6 + 29.2 = 43.8 KB. That is less than 60 KB.',
        },
        {
          id: 'd',
          text: 'About 42: one segment per round trip.',
          correct: false,
          why: 'TCP sends a full window per round trip, not one segment. The window also grows each round trip.',
        },
      ],
      explanation:
        'A new connection starts with a small window. A response larger than about 14.6 KB needs more than one round trip, even on a fast link.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'checkout-api in eu-west-1 calls tax-api in us-east-1 three times per checkout, one call after the other. The RTT between the regions is 80 ms. Each tax response is about 40 KB.',
    },
    {
      kind: 'p',
      text: 'The agent-written HTTP client sends `Connection: close` on every call. So every call opens a new TCP and TLS connection, and every response starts with a small send window. Checkout p50 latency is 1,060 ms. The product team asks for less than 400 ms, and the agent proposes a cache for tax rates.',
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
            ['Request and response (small response)', '1', '80 ms'],
            ['**New connection, total**', '**3**', '**240 ms**'],
            ['**Reused connection**', '**1**', '**80 ms**'],
          ],
        },
        {
          kind: 'p',
          text: 'A reused connection skips the first two rows, so the gain per call is at least 2 × RTT. With TLS 1.2, the handshake needs two RTTs, and the gain is 3 × RTT. The server also skips the TLS key exchange, which costs CPU for every new connection.',
        },
        {
          kind: 'diagram',
          diagramId: 'd04-conn-reuse',
          caption: 'A warm connection costs one RTT per call. A new connection costs the handshakes plus the slow-start flights.',
        },
      ],
    },
    {
      id: '04.4.s2',
      heading: 'Slow start: the cold window',
      blocks: [
        {
          kind: 'p',
          text: 'A new connection has one more cost. TCP does not know the capacity of the path, so the sender starts with a small {{term:congestion-window}}. On Linux, the {{term:initial-congestion-window}} is 10 segments, about 14.6 KB. This phase is {{term:slow-start}}.',
        },
        {
          kind: 'p',
          text: 'In slow start, the window doubles each round trip while no packet is lost. A response larger than the window needs more flights, and each extra flight costs one RTT. A warm connection with a large window sends the same response in one flight.',
        },
        {
          kind: 'table',
          head: ['Flight', 'Window', 'Sent in this flight', 'Total sent'],
          rows: [
            ['1', '10 segments', '14.6 KB', '14.6 KB'],
            ['2', '20 segments', '29.2 KB', '43.8 KB'],
            ['3', '40 segments', '58.4 KB', '102.2 KB'],
            ['4', '80 segments', '116.8 KB', '219 KB'],
          ],
        },
        {
          kind: 'diagram',
          diagramId: 'd04-slow-start',
          caption: 'A 40 KB response on a new connection needs two flights. The second flight costs one extra RTT.',
        },
        {
          kind: 'metric',
          chart: {
            title: 'Bytes received after each RTT, 60 KB response',
            unit: 'KB',
            x: ['RTT 1', 'RTT 2', 'RTT 3', 'RTT 4'],
            series: [
              { label: 'new connection (cold window)', points: [14.6, 43.8, 60, 60] },
              { label: 'warm connection', points: [60, 60, 60, 60] },
            ],
            threshold: { value: 60, label: 'response size' },
          },
        },
        {
          kind: 'ask',
          question: 'A 60 KB response goes out on a new TLS 1.3 connection. How many RTTs does the call cost in total?',
          answer:
            'Five. TCP and TLS cost two RTTs. The response then needs three flights: 14.6 KB, 29.2 KB, and the last 16.2 KB. A warm connection with an open window needs one RTT.',
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'A pooled connection can lose its window. Linux `net.ipv4.tcp_slow_start_after_idle=1` is the default. After an idle time longer than the retransmission timeout, the sender cuts the window back toward 10 segments. The setting acts on the sending side, so for large responses change it on the server host.',
        },
        {
          kind: 'notice',
          level: 'note',
          text: 'This model ignores the bytes of the TLS handshake. They grow the window a little before the response leaves, but the flight count rarely changes.',
        },
      ],
    },
    {
      id: '04.4.s3',
      heading: 'Keep-alive',
      blocks: [
        {
          kind: 'p',
          text: 'HTTP/1.1 connections are persistent by default. With {{term:http-keep-alive}}, the connection stays open after the response for the next request. The next request skips both handshakes, and it uses the window that the connection already has.',
        },
        {
          kind: 'p',
          text: 'Each side closes an idle connection after its own {{term:idle-timeout}}. Lesson 04.6 shows the errors that appear when the idle timeouts of two sides do not fit together.',
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'In nginx 1.26, the version in many Linux distributions, the `keepalive` directive in an `upstream` block does nothing alone. nginx also needs `proxy_http_version 1.1;` and `proxy_set_header Connection "";`. Without them, nginx opens a new connection for each request to the upstream. Defaults can change between releases, so set both lines explicitly in every version.',
        },
        {
          kind: 'ask',
          question: 'Why does `Connection: close` cost more than the two handshakes?',
          answer:
            'Each new connection also starts in slow start. A response larger than about 14.6 KB then needs extra round trips. Keep-alive removes both costs while the connection stays open and busy.',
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
            'Connections in use increase ten times, to 600. The pool reaches its limit, and new requests wait in the queue. A slow dependency becomes a queue in the caller. Lesson 04.6 shows the signals of a full pool, and lesson 05.5 shows how timeouts limit the wait.',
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
        text: 'checkout-api calls tax-api three times per checkout, in sequence. The RTT is 80 ms. tax-api needs 20 ms per call, and each response is 40 KB. The client uses TLS 1.3 and sends `Connection: close`. checkout-api adds 40 ms of its own work. Calculate the checkout p50 now and with connection reuse.',
      },
    ],
    steps: [
      {
        text: 'Handshakes on a new connection: TCP 80 ms + TLS 1.3 80 ms = 160 ms before the request leaves.',
        fade: 0,
      },
      {
        text: 'The request and the first flight take 80 ms, plus 20 ms of server time. A 40 KB response needs a second flight (14.6 + 29.2 = 43.8 KB), which adds 80 ms. One cold call: 160 + 80 + 20 + 80 = 340 ms.',
        fade: 1,
      },
      {
        text: 'Three sequential cold calls: 3 × 340 = 1,020 ms. With 40 ms of own work, checkout takes 1,060 ms. This matches the measured p50.',
        fade: 1,
      },
      {
        text: 'One call on a warm connection with an open window: 80 ms + 20 ms = 100 ms. Three calls: 300 ms. Checkout p50: 340 ms.',
        fade: 2,
      },
      {
        text: 'Gain: 1,060 − 340 = 720 ms per checkout. The handshakes give 480 ms of it, and slow start gives 240 ms. The 400 ms target is met with no cache.',
        fade: 2,
      },
      {
        text: 'Check the idle case. At night, a pooled connection can stay idle for seconds. With the Linux default `tcp_slow_start_after_idle=1` on the tax-api hosts, each response needs two flights again: 180 ms per call instead of 100 ms.',
        fade: 0,
      },
      {
        text: 'Check the cold start. After a deploy or a scale-out, the pool is empty, and the first calls still cost 340 ms. Open a few connections at startup if the first requests matter.',
        fade: 0,
      },
    ],
    result:
      'Connection reuse saves the two handshake RTTs and the slow-start RTTs on every call. Across regions it saves 720 ms per checkout and removes the need for the proposed cache. In one zone the latency gain is small, but the CPU and port savings remain.',
  },
  failureModes: [
    {
      title: 'No reuse: connection churn',
      symptom: 'High latency on every call, high CPU in TLS on both sides, and errors such as `connect EADDRNOTAVAIL` at peak.',
      signals:
        'On the nginx host, `ss -s` shows `TCP: 30112 (estab 96, closed 29870, orphaned 0, timewait 29860)`. The nginx 1.26 config has `keepalive 32;` in the upstream block but no `proxy_http_version 1.1;`.',
      fix: 'Add `proxy_http_version 1.1;` and `proxy_set_header Connection "";` to the location block. In service code, use one shared pool per upstream and remove `Connection: close`.',
    },
    {
      title: 'Slow start after idle',
      symptom: 'An endpoint with large responses is slower at low traffic than at peak, although the caller uses a connection pool.',
      signals:
        'The p50 of `GET /v1/reports/:id` (180 KB, RTT 70 ms) is 320 ms at 03:00 and 110 ms at 14:00. On the server, `ss -ti` for an idle pooled connection shows `cubic wscale:7,7 rto:272 rtt:70.4/0.3 mss:1448 cwnd:10`. Traces show three extra round trips in the body download.',
      fix: 'Set `net.ipv4.tcp_slow_start_after_idle=0` on the hosts that send the large responses. Compress the responses, so they need fewer flights.',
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
    proofs: ['b', 'd'],
    prompt:
      'An agent wrote the tax client of checkout-api. Read the comments for the environment. Mark the lines with defects.',
    artifact: {
      title: 'checkout-api/src/tax-client.ts (agent output)',
      language: 'ts',
      lines: [
        '// checkout-api runs in eu-west-1. tax-api runs in us-east-1. RTT: 80 ms.',
        '// Peak: 300 checkouts/s, 3 tax calls per checkout, one after the other.',
        '// tax-api: 20 ms server time at p50, 150 ms at p99. Responses: 30 to 60 KB.',
        "import { Agent, request } from 'undici';",
        "import type { Cart, TaxLine } from './types';",
        '',
        "const TAX_URL = process.env.TAX_URL ?? 'https://tax.internal.example.com';",
        'const CONNECT_TIMEOUT_MS = 2_000; // TCP + TLS 1.3 = 2 RTT = 160 ms, plus margin',
        '',
        'export async function getTaxLines(cart: Cart): Promise<TaxLine[]> {',
        '  // A new agent per call keeps the calls isolated from each other.',
        '  const dispatcher = new Agent({',
        '    connections: 8,',
        '    connect: { timeout: CONNECT_TIMEOUT_MS },',
        '    headersTimeout: 300_000,',
        '    bodyTimeout: 300_000,',
        '  });',
        '  const res = await request(`${TAX_URL}/v1/tax-lines`, {',
        "    method: 'POST',",
        '    dispatcher,',
        "    headers: { 'content-type': 'application/json' },",
        '    body: JSON.stringify(cart),',
        '  });',
        '  if (res.statusCode !== 200) {',
        '    await res.body.dump();',
        '    throw new Error(`tax-api returned ${res.statusCode}`);',
        '  }',
        '  return (await res.body.json()) as TaxLine[];',
        '}',
      ],
    },
    defects: [
      {
        lines: [11, 12],
        title: 'A new agent per call: no connection is reused',
        why: 'Each call opens a new connection. It pays TCP and TLS (160 ms) and slow start: a 60 KB response needs three flights. A cold call costs about 420 ms, a warm call 100 ms. The agents are also never closed, so idle sockets pile up.',
        fix: 'Create one `Agent` at module level and share it for all calls to tax-api. Close it only at shutdown.',
      },
      {
        lines: [13],
        title: 'The pool limit is far below the load',
        why: "Little's law: 900 calls/s × 0.1 s = 90 connections in use at p50. A limit of 8 serves at most 8 / 0.1 s = 80 calls/s. When the agent is shared, the queue grows without limit.",
        fix: 'Set `connections` from rate × latency with headroom for the p99: about 200. Add a metric for pool wait time.',
      },
      {
        lines: [15, 16],
        title: 'Response timeouts of 5 minutes',
        why: 'A slow tax-api holds each connection for up to 300 s. Checkout requests pile up behind it, and memory grows.',
        fix: 'Set `headersTimeout` and `bodyTimeout` near 1 s. That is above the p99 of 150 ms plus one RTT, and below the deadline of the caller.',
      },
    ],
    decoys: [
      {
        lines: [8],
        why: 'A 2 s connect timeout is correct across regions. TCP and TLS 1.3 setup takes 160 ms, and the margin covers one lost SYN.',
      },
      {
        lines: [19],
        why: 'POST is correct here. The call sends a cart in the body and gets a computed result. It changes no state, but GET with a body is not portable.',
      },
      {
        lines: [25],
        why: '`dump()` reads and discards the error body, so the connection goes back to the pool. An unread body keeps the connection busy. This is the correct pattern.',
      },
    ],
    explanation:
      'Check each connection setting against its partner. A client object must live as long as the process, or no connection is reused. Pool size goes against rate × latency. Timeouts go against the upstream p99 and the deadline of the caller.',
  },
  retrieval: [
    {
      id: '04.4.r1',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'A service in us-west-2 calls an API in eu-central-1 once per request. The RTT is 150 ms. The response is 3 KB. Today every call opens a new connection with TLS 1.3. How many milliseconds does connection reuse save per call?',
      unit: 'ms',
      answer: 300,
      tolerance: { kind: 'abs', value: 10 },
      steps: [
        'New connection: TCP 1 RTT + TLS 1.3 1 RTT + request 1 RTT = 3 RTT = 450 ms. A 3 KB response fits in the first flight.',
        'Reused connection: 1 RTT = 150 ms.',
        'Gain: 450 − 150 = 300 ms per call.',
      ],
      explanation:
        'For a small response, the gain is 2 × RTT per call with TLS 1.3. A larger response adds the slow-start flights to the gain.',
    },
    {
      id: '04.4.r2',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d', 'a'],
      prompt:
        'A client opens a new TLS 1.3 connection to a server with a 100 ms RTT and sends one request. The response is 100 KB. The server starts with 10 segments of 1,460 bytes and doubles the window each round trip. Ignore server time. How many milliseconds pass from the first SYN until the full response arrives?',
      unit: 'ms',
      answer: 500,
      tolerance: { kind: 'abs', value: 20 },
      steps: [
        'Handshakes: TCP 100 ms + TLS 1.3 100 ms = 200 ms.',
        'Flights: 14.6 KB, then 29.2 KB (43.8 KB in total), then 58.4 KB (102.2 KB in total). A 100 KB response needs three flights.',
        'The request and the three flights take 3 RTT = 300 ms.',
        'Total: 200 + 300 = 500 ms. On a warm connection with an open window, the same call takes 100 ms.',
      ],
      explanation:
        'For a cold connection, count the handshakes and the slow-start flights. Here the slow start costs as much as both handshakes together.',
    },
    {
      id: '04.4.r3',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'A pooled HTTPS connection to a report service has been idle for 20 s. The report service runs on Linux with default TCP settings. The RTT is 60 ms. The next response is 200 KB. What happens?',
      options: [
        {
          id: 'a',
          text: 'No handshake is needed, but the server starts again with a small window. The response needs about four flights.',
          correct: true,
          why: 'With `tcp_slow_start_after_idle=1`, an idle time longer than the retransmission timeout cuts the window. Flights of 14.6, 29.2, 58.4 and 116.8 KB reach 219 KB on the fourth.',
        },
        {
          id: 'b',
          text: 'The response arrives in one RTT, because the connection is warm.',
          correct: false,
          why: 'The connection is open, but its window is not warm after 20 s idle. Engineers who assume this underestimate the latency of large responses at low traffic.',
        },
        {
          id: 'c',
          text: 'The client must do a new TCP and TLS handshake, because the connection was idle.',
          correct: false,
          why: 'An idle connection stays open until an idle timeout closes it. Idle time alone does not force a new handshake.',
        },
        {
          id: 'd',
          text: 'The client receive window limits the download, so the client must raise its buffers.',
          correct: false,
          why: 'Linux receive buffers grow to megabytes. Here the congestion window of the sender is the limit, so a change on the client does not help.',
        },
      ],
      explanation:
        'Keep-alive saves the handshakes. It saves the slow-start flights only while the connection stays busy, or when the sender sets `tcp_slow_start_after_idle=0`.',
    },
    {
      id: '04.4.r4',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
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
      proofs: ['a'],
      prompt: 'Put the phases of an HTTPS call on a new connection in order.',
      items: [
        { id: 'a', text: 'Resolve the host name with DNS.' },
        { id: 'b', text: 'Open the TCP connection (SYN, SYN-ACK, ACK).' },
        { id: 'c', text: 'Do the TLS handshake and check the certificate.' },
        { id: 'd', text: 'Send the request headers and body.' },
        { id: 'e', text: 'Receive the response in slow-start flights: 10 segments, then 20, then 40.' },
        { id: 'f', text: 'Read the full body and return the connection to the pool.' },
      ],
      explanation:
        'Each phase needs its own timeout. A reused connection starts at the fourth step, and a busy one also skips most of the slow-start flights.',
    },
    {
      id: '04.4.r6',
      type: 'choice',
      exercise: 'predict',
      proofs: ['b'],
      prompt:
        'A server runs nginx 1.26, the version in many Linux distributions. An upstream block has `keepalive 32;`. The location block has `proxy_pass http://inventory;` but no `proxy_http_version` setting. What happens to connections to the upstream?',
      options: [
        {
          id: 'a',
          text: 'nginx opens a new connection for each request, because it speaks HTTP/1.0 to the upstream by default.',
          correct: true,
          why: 'In nginx 1.26, the default `proxy_http_version` is 1.0, and nginx sends `Connection: close`. The `keepalive` pool stays empty.',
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
        'This is a common config defect in agent output. Check for three lines together: `keepalive`, `proxy_http_version 1.1` and `proxy_set_header Connection ""`. Do not depend on the default of the installed version.',
    },
  ],
  checklist: [
    'Outbound HTTP clients reuse connections: no `Connection: close`, one shared pool per upstream, no new client or agent per request.',
    'Latency estimates for new connections count the handshakes and the slow-start flights for the response size.',
    'Hosts that send large responses on pooled connections set `net.ipv4.tcp_slow_start_after_idle=0`, or the design accepts the extra round trips.',
    "The pool limit comes from rate × latency with headroom (Little's law), and pool wait time has a metric.",
    'Every outbound call has connect, response-header and total timeouts below the deadline of the caller.',
    'nginx upstream keep-alive sets `proxy_http_version 1.1` and clears the `Connection` header explicitly, whatever the version default is.',
  ],
  glossary: ['http-keep-alive', 'idle-timeout', 'http-connection-pool', 'initial-congestion-window'],
};
