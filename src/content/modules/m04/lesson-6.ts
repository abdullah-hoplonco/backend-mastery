import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const diagrams: Diagram[] = [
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
    id: 'tcp-reset',
    term: 'TCP reset (RST)',
    definition:
      'A TCP segment that aborts a connection at once. A host sends it when data arrives for a closed socket. A balancer or NAT device sends it when it has no state for the connection. Clients report it as `ECONNRESET`.',
  },
  {
    id: 'pool-exhaustion',
    term: 'Pool exhaustion',
    definition:
      'The state where every connection of a pool is in use, so new requests wait in the caller for a free connection. The wait adds latency and timeouts, although the upstream can look healthy.',
  },
];

export const lesson: Lesson = {
  id: '04.6',
  title: 'Connection failures: resets, idle timeouts, and pool exhaustion',
  minutes: 25,
  objectives: [
    'Find an idle-timeout mismatch between a server and a client pool, and predict the reset errors in the logs.',
    'Name the failed hop from a connection error: `ECONNRESET`, `socket hang up`, `ECONNREFUSED`, `ETIMEDOUT`, or a balancer 502.',
    'Identify pool exhaustion from pool metrics and a trace, and select the first mitigation.',
  ],
  pretest: [
    {
      id: '04.6.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'An AWS ALB has the default idle timeout of 60 s. Behind it, a Node.js 24 service keeps idle connections for 5 s, the default. What do you expect to see?',
      options: [
        {
          id: 'a',
          text: 'A small number of random 502 errors that the service never logs.',
          correct: true,
          why: 'The service closes idle connections that the ALB still plans to reuse. Some requests hit a closed socket, and the ALB returns 502.',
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
    {
      id: '04.6.p2',
      type: 'choice',
      exercise: 'recall',
      prompt: 'A Node.js service logs `Error: read ECONNRESET` on a call to another service. What does this error mean?',
      options: [
        {
          id: 'a',
          text: 'The peer, or a device on the path, sent a TCP reset on a connection that was open.',
          correct: true,
          why: 'ECONNRESET is the errno for a reset on an open connection. The connection is gone, and no HTTP response arrived.',
        },
        {
          id: 'b',
          text: 'The other service returned HTTP 500.',
          correct: false,
          why: 'A 500 is a complete HTTP response. The client would see a status code, not a socket error.',
        },
        {
          id: 'c',
          text: 'The DNS lookup for the host name failed.',
          correct: false,
          why: 'A DNS failure gives `ENOTFOUND` or `EAI_AGAIN`, before any connection exists.',
        },
        {
          id: 'd',
          text: 'The client gave up after its own timeout.',
          correct: false,
          why: 'A client timeout gives a timeout error, such as `TimeoutError`. A reset is an active signal from the other side.',
        },
      ],
      explanation:
        'Socket errors live below HTTP. Each code tells you what the other side, or the path, did to the connection.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'orders-api calls inventory-api through an internal ALB. After a platform change, orders-api logs about 40 errors per hour: `socket hang up` and `read ECONNRESET`. Most of them happen at night. inventory-api logs no failed request at those times.',
    },
    {
      kind: 'p',
      text: 'The ALB access log shows a second signal: a few 502 responses with `target_status_code` set to `-`. Three teams changed timeouts in the last month. You must find which pairs of idle timeouts do not fit, and predict which log shows which error.',
    },
  ],
  segments: [
    {
      id: '04.6.s1',
      heading: 'How a connection ends: FIN and RST',
      blocks: [
        {
          kind: 'p',
          text: 'A TCP connection ends in one of two ways. A FIN is a normal close: the sender has no more data, and the peer reads the end of the stream. A {{term:tcp-reset|reset (RST)}} is an abort: the connection is gone at once, and data in flight is lost.',
        },
        {
          kind: 'p',
          text: 'A host sends a RST when data arrives for a socket that is already closed. A balancer or NAT device sends a RST when it no longer has state for the connection. The client then gets an {{term:errno}} code, not an HTTP status.',
        },
        {
          kind: 'table',
          head: ['Error in a Node.js client', 'What happened', 'Look next at'],
          rows: [
            ['`read ECONNRESET`', 'A RST arrived on an open connection', 'Idle timeouts on the path, a crash of the peer'],
            ['`socket hang up` (code `ECONNRESET`)', 'The connection closed before a response arrived', 'Server idle timeout, server crash'],
            ['undici `SocketError: other side closed`', 'The peer closed the connection during the request', 'Server or balancer idle timeout'],
            ['`write EPIPE`', 'The client wrote to a connection that the peer closed', 'A stale pooled connection'],
            ['`connect ECONNREFUSED`', 'A RST answered the SYN: nothing listens on the port', 'Stopped pod, wrong port'],
            ['`connect ETIMEDOUT`', 'No answer to the SYN', 'Host down, firewall or route drops packets'],
          ],
        },
        {
          kind: 'ask',
          question: 'The client logs `read ECONNRESET`, but the server logs nothing at that time. How can both be true?',
          answer:
            'The server kernel sent the RST, not the application. The socket was already closed on the server side, so the request never reached the handler. A balancer or NAT device can also send the RST without the server knowing.',
        },
      ],
    },
    {
      id: '04.6.s2',
      heading: 'The idle-timeout race',
      blocks: [
        {
          kind: 'p',
          text: 'A client pool and a server each close idle connections after their own {{term:idle-timeout}}. When the server closes first, the client can send a request on the connection at the same moment. The FIN is still in flight, so the client does not know yet.',
        },
        {
          kind: 'diagram',
          diagramId: 'd04-keepalive-race',
          caption: 'Here the ALB is the client pool. The race needs a request and a close at almost the same time. With thousands of connections per day, it happens every day.',
        },
        {
          kind: 'table',
          head: ['Component', 'Default idle timeout'],
          rows: [
            ['AWS ALB (client and target connections)', '60 s'],
            ['AWS NLB and NAT gateway (TCP)', '350 s'],
            ['nginx `keepalive_timeout` (client side)', '75 s'],
            ['Node.js `server.keepAliveTimeout`', '5 s (Node.js 24 LTS)'],
            ['undici `keepAliveTimeout` (Node.js `fetch`)', '4 s'],
            ['Node.js `new http.Agent({ keepAlive: true })`', 'No limit, unless you set `timeout`'],
            ['Envoy upstream cluster `idle_timeout`', '1 hour'],
          ],
        },
        {
          kind: 'p',
          text: 'The rule: the side that reuses connections must close idle connections first. So every client pool and balancer needs a shorter idle timeout than the server behind it. Behind an ALB at 60 s, set the server to 65 s or more.',
        },
        {
          kind: 'notice',
          level: 'note',
          text: 'Defaults change between versions. Check the default of the version that you run. Set the value explicitly in every service, and do not depend on the default.',
        },
        {
          kind: 'ask',
          question: 'Why is the error rate from this race highest at night, when traffic is low?',
          answer:
            'At high traffic, each connection gets a new request within a few seconds, so it never reaches the server idle timeout. At low traffic, connections stay idle longer. The server then closes more of them, and each close is a chance for the race.',
        },
      ],
    },
    {
      id: '04.6.s3',
      heading: 'Predict the error at each hop',
      blocks: [
        {
          kind: 'p',
          text: 'The same race gives a different error at each kind of client. The server logs nothing in every case, because no request reached the handler. Use the error to find the pair of hops whose idle timeouts do not fit.',
        },
        {
          kind: 'table',
          head: ['Client that reuses the connection', 'What it reports'],
          rows: [
            ['Node.js `http.Agent`', '`socket hang up` or `read ECONNRESET`'],
            ['undici or `fetch`', '`TypeError: fetch failed`, cause `SocketError: other side closed`'],
            ['AWS ALB', '502, `target_status_code` `-`, `HTTPCode_ELB_502_Count` above 0'],
            ['Envoy sidecar', '503 with flag `UC` (upstream connection termination)'],
          ],
        },
        {
          kind: 'ask',
          question: 'A request fails with a reset on a reused connection. Can the client retry it?',
          answer:
            'Only when a retry is harmless. In the idle race, the server never saw the request. But a reset can also come after the server did the work, for example when it crashes before the response. Retry GET, PUT and DELETE once on a new connection. Retry a POST only with an {{term:idempotency-key}}.',
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'NAT gateways and network load balancers also drop idle connections, after 350 s on AWS. TCP keepalive probes keep their state. Node.js `fetch` and an `http.Agent` with `keepAlive: true` turn the probes on by default. Many other clients and drivers do not. The probes carry no data, so they do not reset an ALB idle timer.',
        },
      ],
    },
    {
      id: '04.6.s4',
      heading: 'Pool exhaustion',
      blocks: [
        {
          kind: 'p',
          text: '{{term:pool-exhaustion}} means that every connection of the pool is in use, and new requests wait for one. The upstream can look healthy, because the wait happens in the caller. Lesson 04.4 gave the size: connections in use = rate × time held.',
        },
        {
          kind: 'p',
          text: 'Three causes are common. The upstream becomes slower, so each request holds its connection longer. Code does not read or cancel a response body, so the connection does not return to the pool. A traffic spike or a retry storm raises the rate above what the pool can carry.',
        },
        {
          kind: 'metric',
          chart: {
            title: 'orders-api pool to inventory-api (limit 100)',
            unit: 'count',
            x: ['10:00', '10:05', '10:10', '10:15', '10:20', '10:25'],
            series: [
              { label: 'connections in use', points: [42, 45, 100, 100, 100, 100] },
              { label: 'requests waiting for a connection', points: [0, 0, 180, 950, 2400, 2400] },
            ],
            threshold: { value: 100, label: 'pool limit' },
          },
        },
        {
          kind: 'trace',
          title: 'POST /v1/orders during the plateau',
          spans: [
            { name: 'POST /v1/orders', service: 'orders-api', start: 0, duration: 1010, depth: 0 },
            { name: 'GET /v1/stock/:sku (client)', service: 'orders-api', start: 5, duration: 960, depth: 1 },
            { name: 'GET /v1/stock/:sku (server)', service: 'inventory-api', start: 918, duration: 42, depth: 2 },
          ],
        },
        {
          kind: 'ask',
          question: 'The client span lasts 960 ms, and the server span lasts 42 ms. Where did the other 918 ms go?',
          answer:
            'The request waited in the client pool for a free connection. Network time inside one region cannot explain 900 ms. Check the in-use and waiting metrics of the pool for the same minute.',
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'A restart does not fix exhaustion. It gives an empty pool, and the same load fills it again in seconds. First limit the wait with a pool-acquire timeout that fails fast, or decrease the load. Then fix the cause.',
        },
      ],
    },
  ],
  worked: {
    title: 'Find the mismatches on one path and predict the logs',
    problem: [
      {
        kind: 'p',
        text: 'Use the configuration of the scenario path. Find each pair of hops whose idle timeouts do not fit, and predict where each error appears.',
      },
      {
        kind: 'artifact',
        artifact: {
          title: 'configuration of the path',
          language: 'text',
          lines: [
            'orders-api (client): new http.Agent({ keepAlive: true, maxSockets: 100 })   # no timeout set',
            'internal ALB:        idle_timeout.timeout_seconds = 60',
            'inventory-api:       server.keepAliveTimeout = 30_000; server.headersTimeout = 31_000',
          ],
        },
      },
    ],
    steps: [
      {
        text: 'List each pair of hops where one side reuses connections: orders-api to the ALB, and the ALB to inventory-api.',
        fade: 0,
      },
      {
        text: 'Pair 1: the orders-api agent has no idle limit, and the ALB closes idle connections after 60 s. The ALB closes first, but the reusing side must close first. This is a mismatch.',
        fade: 1,
      },
      {
        text: 'Errors for pair 1: orders-api logs `socket hang up` or `read ECONNRESET`. The ALB access log has no line for these requests, and inventory-api logs nothing.',
        fade: 1,
      },
      {
        text: 'Pair 2: inventory-api closes idle connections after 30 s, but the ALB reuses them for up to 60 s. The server closes first. This is a second mismatch.',
        fade: 2,
      },
      {
        text: 'Errors for pair 2: the ALB access log has lines with `elb_status_code` 502 and `target_status_code` `-`. `HTTPCode_ELB_502_Count` rises above 0. orders-api receives a 502 response, not a socket error.',
        fade: 2,
      },
      {
        text: 'Fix: set `timeout: 30_000` on the orders-api agent, below the ALB 60 s. Set inventory-api `keepAliveTimeout` to 65 s and `headersTimeout` to 66 s, above the ALB.',
        fade: 0,
      },
    ],
    result:
      'One path has two mismatches, and each one shows in a different log. Socket errors in orders-api point to the client pool and the ALB. ALB-made 502s point to the ALB and inventory-api. The inventory-api logs show neither.',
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
      title: 'Socket errors from a client pool that idles too long',
      symptom: 'A caller logs `socket hang up` and `read ECONNRESET` at a low rate, mostly on the first request after a quiet period. The upstream logs no failed request.',
      signals:
        'orders-api log: `{"level":50,"msg":"inventory call failed","err":{"type":"Error","message":"socket hang up","code":"ECONNRESET"}}`. With an Envoy sidecar as the client, the access log shows `503 UC` instead.',
      fix: 'Set the client pool idle timeout below the idle timeout of the server and of every balancer on the path. Retry idempotent requests once on a new connection.',
    },
    {
      title: 'Pool exhaustion',
      symptom: 'Caller latency rises in a step, and timeouts appear. The upstream latency is normal or only a little higher.',
      signals:
        'Pool in-use stays at the limit, and waiting requests grow. Client spans are much longer than the matching server spans. Logs show `TimeoutError: The operation was aborted due to timeout`. With Envoy, `upstream_rq_pending_overflow` rises and responses carry the flag `UO`.',
      fix: 'Add a pool-acquire timeout, so requests fail fast. Read or cancel every response body. Size the pool from rate × latency, and fix the slow upstream.',
    },
  ],
  drill: {
    id: '04.6.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt:
      'An agent wrote the inventory client of orders-api and the server setup of inventory-api. Read the first comment for the path. Mark the lines with defects.',
    artifact: {
      title: 'orders-api/src/inventory-client.ts and inventory-api/src/server.ts (agent output)',
      language: 'ts',
      lines: [
        '// Path: orders-api -> internal ALB (idle timeout 60 s, the default) -> inventory-api pods.',
        '// orders-api/src/inventory-client.ts',
        "import { Agent, request } from 'undici';",
        '',
        "const INVENTORY_URL = 'http://inventory.internal.example.com';",
        'export const inventoryPool = new Agent({',
        '  connections: 128, // peak: 900 req/s x 0.05 s = 45 in use',
        '  keepAliveTimeout: 120_000, // keep idle sockets 2 min to save handshakes',
        '  connect: { timeout: 1_000 },',
        '  headersTimeout: 2_000,',
        '  bodyTimeout: 2_000,',
        '});',
        '',
        "async function call(method: 'GET' | 'POST', path: string, body?: unknown) {",
        '  for (let attempt = 1; ; attempt++) {',
        '    try {',
        '      const res = await request(INVENTORY_URL + path, {',
        "        method, dispatcher: inventoryPool, headers: { 'content-type': 'application/json' },",
        '        body: body === undefined ? undefined : JSON.stringify(body),',
        '      });',
        '      return { status: res.statusCode, json: await res.body.json() };',
        '    } catch (err) {',
        '      // A reset means the socket was stale. The server never saw the request, so retry once.',
        "      const stale = (err as { code?: string }).code === 'UND_ERR_SOCKET';",
        '      if (stale && attempt === 1) continue;',
        '      throw err;',
        '    }',
        '  }',
        '}',
        '',
        "export const getStock = (sku: string) => call('GET', `/v1/stock/${encodeURIComponent(sku)}`);",
        "export const reserve = (orderId: string, items: Item[]) => call('POST', '/v1/reservations', { orderId, items });",
        '',
        '// inventory-api/src/server.ts',
        'const server = http.createServer(app);',
        'server.keepAliveTimeout = 5_000;',
        'server.headersTimeout = 6_000;',
        'server.listen(8080);',
      ],
    },
    defects: [
      {
        lines: [8],
        title: 'The client pool idles longer than the ALB',
        why: 'The ALB closes idle connections after 60 s, but the pool keeps them for 120 s. At low traffic, orders-api sends requests on connections that the ALB closed and gets `SocketError: other side closed` or `ECONNRESET`.',
        fix: 'Set `keepAliveTimeout` below the ALB idle timeout, for example 30_000.',
      },
      {
        lines: [23, 24, 25],
        title: 'The reset retry also repeats the POST',
        why: 'The comment is true only for the idle race. A reset can also arrive after inventory-api reserved the stock, for example when a pod stops during the request. The retry of `POST /v1/reservations` can then reserve the stock two times.',
        fix: 'Retry only GET on a reset. For the POST, send an `Idempotency-Key` header, such as the order ID, so that the server can detect the repeat.',
      },
      {
        lines: [36, 37],
        title: 'The server idles shorter than the ALB',
        why: 'inventory-api closes idle connections after 5 s, but the ALB reuses them for up to 60 s. The ALB then returns 502 with `target_status_code` `-`.',
        fix: 'Set `server.keepAliveTimeout = 65_000` and `server.headersTimeout = 66_000`.',
      },
    ],
    decoys: [
      {
        lines: [7],
        why: "The pool limit is well above the 45 connections that Little's law gives. The headroom covers a slower upstream.",
      },
      {
        lines: [21],
        why: 'The code reads the full body, so the connection returns to the pool. This prevents a connection leak.',
      },
      {
        lines: [31],
        why: 'A GET is safe. One retry on a new connection after a reset is correct.',
      },
    ],
    explanation:
      'Check each pair of hops on the path: the reusing side must close idle connections first. Then check what the code does after a reset. A retry is correct only when a repeat of the request is harmless.',
  },
  retrieval: [
    {
      id: '04.6.r1',
      type: 'drill',
      exercise: 'drill',
      proofs: ['e', 'a'],
      prompt: 'You are on call for orders-api. Work through the alert.',
      steps: [
        {
          id: 's1',
          situation: [
            {
              kind: 'p',
              text: 'An alert fires for ALB 5xx errors on orders-api. The day before, the team moved the service from an nginx-based platform to Node.js 24 behind an ALB. The request rate falls from 2,400/s at 20:00 to 250/s at 02:00.',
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
              text: 'Restart the orders-api pods to clear the bad connections.',
              correct: false,
              why: 'The restart gives new connections, and they go idle in the same way. The race comes back the next night.',
            },
            {
              id: 'e',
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
        'The cause was a default: Node.js 24 keeps idle server connections for 5 s. The old nginx platform had used 75 s. Set the value explicitly, because defaults change between versions.',
      ],
      explanation:
        'The keep-alive race gives ALB-made 502s with `-1` processing times and no target logs. The fix is a server idle timeout longer than the balancer idle timeout.',
    },
    {
      id: '04.6.r2',
      type: 'match',
      exercise: 'recall',
      proofs: ['e'],
      prompt: 'Match each Node.js client error to what happened on the connection.',
      pairs: [
        { id: 'a', left: '`connect ECONNREFUSED`', right: 'A RST answered the SYN: nothing listens on the port' },
        { id: 'b', left: '`connect ETIMEDOUT`', right: 'No answer to the SYN' },
        { id: 'c', left: '`read ECONNRESET`', right: 'A RST arrived on an open connection' },
        { id: 'd', left: '`socket hang up`', right: 'The connection closed before a response arrived' },
        { id: 'e', left: '`write EPIPE`', right: 'The client wrote to a connection that the peer had closed' },
      ],
      explanation:
        'Connect errors point to the target host or the network path. Reset, hang-up and pipe errors on a reused connection point to idle timeouts or a crash of the peer.',
    },
    {
      id: '04.6.r3',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'Service A calls service B through an Envoy sidecar. The Envoy upstream cluster keeps idle connections for 1 hour, the default. Service B is a Node.js server with `keepAliveTimeout` of 5 s. What do you expect?',
      options: [
        {
          id: 'a',
          text: 'A low rate of 503 responses with the flag `UC` in the sidecar access log, mostly at low traffic. Service B logs nothing.',
          correct: true,
          why: 'Envoy reuses connections that service B closed after 5 s. Envoy reports the closed upstream connection as `UC` and returns 503.',
        },
        {
          id: 'b',
          text: 'Many 504 responses, because service B is slow.',
          correct: false,
          why: 'No request waits. The failure is a closed connection on reuse. Engineers who read it as slowness tune the wrong timeout.',
        },
        {
          id: 'c',
          text: 'No errors, because Envoy retries every failed request.',
          correct: false,
          why: 'Envoy retries only with a retry policy. Without one, the client gets the 503.',
        },
        {
          id: 'd',
          text: 'Service B logs `ECONNRESET` for each failed request.',
          correct: false,
          why: 'The socket of service B was already closed. Its kernel sent the RST, and the application never saw the request.',
        },
      ],
      explanation:
        'The idle rule applies to sidecars too. Set the Envoy cluster `idle_timeout` below the server keep-alive timeout, or raise the server value.',
    },
    {
      id: '04.6.r4',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'orders-api sends 800 requests per second to inventory-api through a pool of 100 connections. The inventory latency rises from 50 ms to 600 ms. About how many connections does the pool need now to carry the load?',
      unit: 'connections',
      answer: 480,
      tolerance: { kind: 'ratio', factor: 1.5 },
      steps: [
        "Little's law: connections in use = rate × time held = 800 × 0.6 s = 480.",
        'The pool of 100 carries at most 100 / 0.6 s ≈ 167 requests per second.',
        'The other 633 requests per second wait in the caller. The queue grows until the requests time out.',
      ],
      explanation:
        'A 12 times slower upstream needs 12 times more connections at the same rate. A larger pool only moves more load to a slow upstream, so fix the latency or shed load first.',
    },
    {
      id: '04.6.r5',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c'],
      justify: true,
      prompt:
        'A client gets rare `ECONNRESET` errors on reused pooled connections. An agent proposes a retry policy. Which policy do you approve? Write your reason.',
      options: [
        {
          id: 'a',
          text: 'Retry once on a new connection for GET, PUT and DELETE, and for POST only with an idempotency key.',
          correct: true,
          why: 'It hides the idle race from users and keeps the effect of each write single. The cost is an idempotency key on POST endpoints.',
        },
        {
          id: 'b',
          text: 'Retry every request once, because a reset means the server never saw it.',
          correct: false,
          why: 'A reset can also come after the server did the work. A repeated POST can create a second order or charge.',
        },
        {
          id: 'c',
          text: 'Never retry. Return every reset to the caller as an error.',
          correct: false,
          why: 'Users see errors that a harmless retry would hide. It is safe, but it costs availability for no gain on idempotent requests.',
        },
        {
          id: 'd',
          text: 'Retry up to 5 times at once, with no delay.',
          correct: false,
          why: 'Repeated instant retries add load when the peer is down, and they repeat writes. One retry is enough for a stale connection.',
        },
      ],
      explanation:
        'A retry after a reset is a decision about idempotency, not about networking. Fix the idle timeouts first, then keep one safe retry for the race that remains.',
    },
    {
      id: '04.6.r6',
      type: 'choice',
      exercise: 'predict',
      proofs: ['e', 'a'],
      prompt:
        'A trace shows a client span `GET /v1/stock/:sku` of 960 ms in orders-api. The matching server span in inventory-api lasts 42 ms and starts 913 ms after the client span. The pool in-use metric is at its limit of 100. What is the most probable cause?',
      options: [
        {
          id: 'a',
          text: 'The request waited about 900 ms in the orders-api pool for a free connection.',
          correct: true,
          why: 'The client span starts when the code makes the call, before the pool gives it a connection. A full pool explains the wait.',
        },
        {
          id: 'b',
          text: 'Network latency between the two services.',
          correct: false,
          why: 'Network time inside one region is about a millisecond. It cannot explain 900 ms.',
        },
        {
          id: 'c',
          text: 'inventory-api is slow and needs more pods.',
          correct: false,
          why: 'The server span is 42 ms, so inventory-api is fast once the request arrives. More pods do not shorten a wait in the caller.',
        },
        {
          id: 'd',
          text: 'The clocks of the two hosts differ.',
          correct: false,
          why: 'Clock skew shifts start times. It does not explain a full pool or a 960 ms client duration that one host measured.',
        },
      ],
      explanation:
        'A long client span and a short server span bracket the wait. With the pool at its limit, the wait is in the caller, not in the upstream.',
    },
  ],
  checklist: [
    'For each pair of hops that reuses connections, the reusing side has the shorter idle timeout: client pool, then balancer, then server.',
    'Server keep-alive timeouts are set explicitly, above the balancer idle timeout, for example 65 s behind an ALB.',
    'Client pools set an explicit idle timeout below the server and below every balancer on the path.',
    'Retries after a reset cover idempotent methods only, or a POST with an idempotency key.',
    'Every response body is read or cancelled, so its connection returns to the pool.',
    'Pools have metrics for in-use connections, waiting requests and wait time, and an acquire timeout that fails fast.',
  ],
  glossary: ['tcp-reset', 'pool-exhaustion'],
};
