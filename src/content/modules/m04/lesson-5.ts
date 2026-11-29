import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const diagrams: Diagram[] = [
  {
    id: 'd04-h1-slow',
    title: 'HTTP/1.1: a slow response holds its connection',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'cl', kind: 'client', label: 'report client', sub: 'pool max 2', col: 0, row: 1 },
      { id: 'c1', kind: 'process', label: 'conn 1', sub: 'busy: export', col: 1, row: 0 },
      { id: 'c2', kind: 'process', label: 'conn 2', sub: 'busy: export', col: 1, row: 2 },
      { id: 'srv', kind: 'service', label: 'report-api', sub: 'export takes 2 s', col: 3, row: 1 },
    ],
    edges: [
      { id: 'h1', from: 'cl', to: 'c1', kind: 'sync', label: 'export A' },
      { id: 'h2', from: 'cl', to: 'c2', kind: 'sync', label: 'export B', labelSide: 'b' },
      { id: 'h3', from: 'c1', to: 'srv', kind: 'sync', label: 'GET /export' },
      { id: 'h4', from: 'c2', to: 'srv', kind: 'sync', label: 'GET /export', labelSide: 'b' },
      { id: 'h5', from: 'srv', to: 'c1', kind: 'reply', label: 'after 2 s', labelSide: 'b' },
    ],
    groups: [{ id: 'pool', label: 'HTTP/1.1 pool', col: 1, row: 0, w: 1, h: 3 }],
    steps: [
      {
        caption: 'Two exports start. Each one takes one connection of the pool.',
        active: ['cl', 'h1', 'h2', 'c1', 'c2'],
        packet: 'h1',
      },
      {
        caption: 'Both requests reach report-api. Each connection now waits 2 s for its response and can carry nothing else.',
        active: ['c1', 'c2', 'h3', 'h4', 'srv'],
        packet: 'h3',
      },
      {
        caption: 'A 20 ms lookup arrives. The pool has no free connection and is at its limit, so the lookup waits in the client.',
        active: ['cl', 'pool'],
        failed: ['c1', 'c2'],
      },
      {
        caption: 'After 2 s, export A completes and conn 1 is free. The lookup leaves now and completes at about 2,020 ms instead of 20 ms.',
        active: ['srv', 'h5', 'c1'],
        packet: 'h5',
      },
    ],
  },
  {
    id: 'd04-h2-streams',
    title: 'HTTP/2: streams on one TCP connection',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'cl', kind: 'client', label: 'report client', col: 0, row: 0 },
      { id: 'conn', kind: 'process', label: '1 TCP conn', sub: 'streams 1, 3, 5', col: 1, row: 0 },
      { id: 'srv', kind: 'service', label: 'report-api', col: 3, row: 0 },
      { id: 'kq', kind: 'process', label: 'kernel buffer', sub: 'bytes in order', col: 1, row: 1 },
    ],
    edges: [
      { id: 's1', from: 'cl', to: 'conn', kind: 'sync', label: '3 requests' },
      { id: 's2', from: 'conn', to: 'srv', kind: 'sync', label: 'HEADERS frames' },
      { id: 's3', from: 'srv', to: 'conn', kind: 'reply', label: 'DATA frames', labelSide: 'b' },
      { id: 's4', from: 'kq', to: 'cl', kind: 'reply', label: 'in-order bytes' },
    ],
    steps: [
      {
        caption: 'The client opens stream 1 (export), stream 3 and stream 5 (lookups) on one connection. All three requests leave at once.',
        active: ['cl', 's1', 'conn', 's2', 'srv'],
        packet: 's2',
      },
      {
        caption: 'The server answers streams 3 and 5 after 20 ms. Their DATA frames go out before the export is ready.',
        active: ['srv', 's3', 'conn'],
        packet: 's3',
      },
      {
        caption: 'Stream 1 sends its frames 2 s later. At the HTTP layer, no request waited for another.',
        active: ['conn', 's3'],
      },
      {
        caption: 'Now one TCP segment with stream 1 data is lost. TCP gives bytes to the application in order only.',
        active: ['kq'],
        failed: ['s3'],
      },
      {
        caption: 'The kernel holds all later bytes, including frames of streams 3 and 5, until the retransmit arrives. Every stream on the connection stops.',
        active: ['kq', 's4', 'cl'],
        failed: ['kq'],
        packet: 's4',
      },
    ],
  },
  {
    id: 'd04-h2-pinning',
    title: 'HTTP/2 behind an L4 balancer',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'cp', kind: 'client', label: 'client pod', sub: '1 h2 connection', col: 0, row: 1 },
      { id: 'l4', kind: 'balancer', label: 'ClusterIP', sub: 'L4, per conn', col: 1, row: 1 },
      { id: 'p1', kind: 'service', label: 'server pod 1', sub: 'CPU 90%', col: 3, row: 0 },
      { id: 'p2', kind: 'service', label: 'server pod 2', sub: 'CPU 5%', col: 3, row: 1 },
      { id: 'p3', kind: 'service', label: 'server pod 3', sub: 'new, idle', col: 3, row: 2 },
    ],
    edges: [
      { id: 'x1', from: 'cp', to: 'l4', kind: 'sync', label: '1 connection' },
      { id: 'x2', from: 'l4', to: 'p1', kind: 'sync', label: 'all streams' },
      { id: 'x3', from: 'l4', to: 'p2', kind: 'sync' },
      { id: 'x4', from: 'l4', to: 'p3', kind: 'sync' },
    ],
    steps: [
      {
        caption: 'The client pod opens one HTTP/2 connection. The L4 balancer picks server pod 1 for that TCP connection.',
        active: ['cp', 'x1', 'l4'],
        packet: 'x1',
      },
      {
        caption: 'Every stream on the connection goes to pod 1. Pod 1 runs at 90% CPU.',
        active: ['l4', 'x2', 'p1'],
        failed: ['p1'],
        packet: 'x2',
      },
      {
        caption: 'Pod 2 gets no streams from this client. Pod 3 is new after a scale-out, and it gets nothing until a client opens a new connection.',
        active: ['p2', 'p3'],
      },
      {
        caption: 'An L7 proxy or client-side balancing picks a backend for each request. Streams then spread over all three pods.',
        active: ['x2', 'x3', 'x4', 'p1', 'p2', 'p3'],
        packet: 'x3',
      },
    ],
  },
];

export const glossary: GlossaryTerm[] = [
  {
    id: 'head-of-line-blocking',
    term: 'Head-of-line blocking',
    definition:
      'A delay where one slow or lost item at the front of a sequence stops the items behind it. HTTP/1.1 has it per connection. TCP has it per connection for lost segments.',
  },
  {
    id: 'http2',
    term: 'HTTP/2',
    definition:
      'The binary version of HTTP (RFC 9113). It sends many requests at the same time as streams on one TCP connection, and it compresses headers with HPACK.',
    aws: 'ALB (HTTP/2 to clients; HTTP2 or gRPC target groups)',
    gcp: 'Application Load Balancer (HTTP/2 backends)',
    azure: 'Application Gateway (HTTP/2 to clients)',
  },
  {
    id: 'multiplexing',
    term: 'Stream multiplexing',
    definition:
      'Sending frames of many independent streams over one connection, mixed together. Each frame carries a stream ID, so the receiver can rebuild each stream.',
  },
  {
    id: 'max-concurrent-streams',
    term: 'SETTINGS_MAX_CONCURRENT_STREAMS',
    definition:
      'An HTTP/2 setting that limits how many streams the peer may open at the same time on one connection. nginx uses 128 by default.',
  },
  {
    id: 'hpack',
    term: 'HPACK',
    definition:
      'The header compression format of HTTP/2. Both sides keep a table of recent headers, so a repeated header costs a few bytes after the first request. Many stacks never put sensitive headers such as `authorization` in the table.',
  },
];

export const lesson: Lesson = {
  id: '04.5',
  title: 'HTTP/2: multiplexing and head-of-line blocking',
  minutes: 22,
  objectives: [
    'Compare HTTP/1.1 and HTTP/2 behavior when one response is slow.',
    'Explain why one lost TCP segment stops all streams on an HTTP/2 connection.',
    'Find an HTTP/2 balancing defect where one backend gets all the streams.',
  ],
  pretest: [
    {
      id: '04.5.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A client has one HTTP/1.1 connection to a server. It sends a request that takes 2 s, then a request that takes 20 ms. When does the second response arrive?',
      options: [
        {
          id: 'a',
          text: 'After the first response, at about 2,020 ms.',
          correct: true,
          why: 'An HTTP/1.1 connection carries one response at a time, in order. The fast request waits behind the slow one.',
        },
        {
          id: 'b',
          text: 'At about 20 ms, because the server answers requests in parallel.',
          correct: false,
          why: 'The server can work in parallel, but it must send responses on the connection in request order.',
        },
        {
          id: 'c',
          text: 'Never. The client must open a second connection.',
          correct: false,
          why: 'The request does arrive. It waits until the connection is free.',
        },
        {
          id: 'd',
          text: 'At about 20 ms if the client uses pipelining.',
          correct: false,
          why: 'With pipelining, responses must still come back in order. The fast response waits for the slow one.',
        },
      ],
      explanation:
        'On HTTP/1.1, parallel requests need parallel connections. This is head-of-line blocking at the HTTP layer.',
    },
    {
      id: '04.5.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'Streams 1 and 3 share one HTTP/2 connection. A TCP segment with data of stream 1 is lost. What happens to stream 3?',
      options: [
        {
          id: 'a',
          text: 'Stream 3 also waits until TCP retransmits the lost segment.',
          correct: true,
          why: 'TCP delivers bytes in order. Later bytes of stream 3 sit in the kernel buffer until the gap is filled.',
        },
        {
          id: 'b',
          text: 'Nothing. HTTP/2 streams are independent.',
          correct: false,
          why: 'They are independent at the HTTP layer only. TCP below does not know about streams.',
        },
        {
          id: 'c',
          text: 'The server resets stream 1 and resends it on a new stream.',
          correct: false,
          why: 'TCP repairs the loss itself with a retransmit. HTTP/2 does not see the loss.',
        },
        {
          id: 'd',
          text: 'The client opens a second connection for stream 3.',
          correct: false,
          why: 'Clients do not move streams between connections. The stream stays on its connection.',
        },
      ],
      explanation:
        'HTTP/2 removes blocking between requests at the HTTP layer. It does not remove blocking in TCP.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'report-api serves 2 s exports and 20 ms lookups to the same clients. The clients use HTTP/1.1 with a pool of 4 connections. At month end, exports fill all 4 connections. Lookup p99 rises from 25 ms to 2,100 ms.',
    },
    {
      kind: 'p',
      text: 'An agent proposes a move to HTTP/2. Its design note says that HTTP/2 "removes head-of-line blocking". You must decide what HTTP/2 removes, what it keeps, and what it changes for the load balancer.',
    },
  ],
  segments: [
    {
      id: '04.5.s1',
      heading: 'HTTP/1.1: one response at a time per connection',
      blocks: [
        {
          kind: 'p',
          text: 'On an HTTP/1.1 connection, a client sends a request and waits for the full response before the next request. Pipelining exists, but responses must return in order, and most clients and proxies do not use it.',
        },
        {
          kind: 'p',
          text: 'So a slow response holds its connection. Other requests need another connection, and when the pool is full, they wait. This is {{term:head-of-line-blocking}} at the HTTP layer.',
        },
        {
          kind: 'diagram',
          diagramId: 'd04-h1-slow',
          caption: 'Two slow exports take the whole pool. A fast lookup waits for one of them.',
        },
      ],
    },
    {
      id: '04.5.s2',
      heading: 'HTTP/2: streams on one connection',
      blocks: [
        {
          kind: 'p',
          text: '{{term:http2}} splits each request and response into frames. Each request-response pair is a stream with its own ID. Frames of many streams mix on one TCP connection. This is {{term:multiplexing}}.',
        },
        {
          kind: 'p',
          text: 'A slow stream does not block other streams. The lookup leaves at once on the same connection as the export. The peer limits open streams with {{term:max-concurrent-streams}}. HTTP/2 also compresses headers with {{term:hpack}}.',
        },
        {
          kind: 'diagram',
          diagramId: 'd04-h2-streams',
          caption: 'Steps 1 to 3 show multiplexing. Steps 4 and 5 show what TCP still does when a segment is lost.',
        },
      ],
    },
    {
      id: '04.5.s3',
      heading: 'TCP head-of-line blocking remains',
      blocks: [
        {
          kind: 'p',
          text: 'TCP gives the receiver bytes in order. One lost segment stops delivery for every stream on the connection until the retransmit arrives. With fast retransmit, that is about one RTT. When the {{term:retransmission-timeout}} fires instead, it is 200 ms or more on Linux.',
        },
        {
          kind: 'p',
          text: 'Inside one data center, loss is rare and the cost is small. On a link with 1% to 2% loss, one HTTP/2 connection can be slower than several HTTP/1.1 connections. A loss on one HTTP/1.1 connection stops only that connection. Lesson 04.6 shows how HTTP/3 removes this problem.',
        },
        {
          kind: 'ask',
          question: 'An agent writes: "HTTP/2 removes head-of-line blocking, so packet loss no longer slows other requests." What is wrong?',
          answer:
            'The first half is true for the HTTP layer only. The second half is false. TCP still delivers bytes in order, so a lost segment delays all streams on the connection.',
        },
      ],
    },
    {
      id: '04.5.s4',
      heading: 'Load balancing long-lived connections',
      blocks: [
        {
          kind: 'p',
          text: 'HTTP/2 clients open few connections and keep them for hours. An L4 balancer, such as a Kubernetes ClusterIP Service, picks a backend one time per TCP connection. All streams on that connection go to the same backend.',
        },
        {
          kind: 'diagram',
          diagramId: 'd04-h2-pinning',
          caption: 'The balancer sees one connection, not hundreds of requests. A scale-out does not move existing connections.',
        },
        {
          kind: 'p',
          text: 'The fix is per-request balancing. One option is an L7 proxy such as Envoy or a service mesh sidecar. Other options are client-side balancing over a headless Service, or an ALB target group with protocol version HTTP2 or gRPC. A maximum connection age on the server is a weaker fix: clients reconnect and spread again over time.',
        },
        {
          kind: 'ask',
          question: 'Why does adding pods not reduce the CPU of pod 1?',
          answer:
            'New pods get traffic only from new connections. The existing connection stays on pod 1, and HTTP/2 clients rarely open new connections. So the load stays where it is.',
        },
      ],
    },
    {
      id: '04.5.s5',
      heading: 'Comparison',
      blocks: [
        {
          kind: 'table',
          head: ['Behavior', 'HTTP/1.1', 'HTTP/2'],
          rows: [
            ['Requests in flight per connection', '1', 'Up to the stream limit, for example 128'],
            ['One slow response', 'Blocks its connection', 'Blocks only its stream'],
            ['One lost TCP segment', 'Stops one connection', 'Stops all streams on the connection'],
            ['Connections per client', 'Many (pool)', 'Few, long-lived'],
            ['Repeated headers', 'Full size on every request', 'A few bytes with HPACK'],
            ['L4 balancing', 'Spreads per connection, many connections', 'Pins all streams to one backend'],
          ],
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'Keep HTTP/2 servers and proxies patched. The Rapid Reset attack (CVE-2023-44487) opens and cancels streams at a high rate and uses all server CPU. Fixed versions limit stream resets per connection.',
        },
      ],
    },
  ],
  worked: {
    title: 'One slow response: HTTP/1.1 compared with HTTP/2',
    problem: [
      {
        kind: 'p',
        text: 'At t = 0, a client sends 10 requests to report-api: 1 export (2,000 ms) and 9 lookups (20 ms each). The RTT is 1 ms, connections are warm, and the server works on all requests in parallel. Find when the last lookup completes for each option.',
      },
      {
        kind: 'list',
        items: [
          'Option A: HTTP/1.1, pool of 4 connections. The export goes first.',
          'Option B: HTTP/1.1, pool of 1 connection. The export goes first.',
          'Option C: HTTP/2, one connection, stream limit 128.',
        ],
      },
    ],
    steps: [
      {
        text: 'One lookup costs 1 ms RTT + 20 ms server time = 21 ms. The export costs 2,001 ms.',
        fade: 0,
      },
      {
        text: 'Option A: the export holds conn 1. The 9 lookups share conns 2 to 4, three at a time. They complete in three rounds: at 21, 42 and 63 ms.',
        fade: 1,
      },
      {
        text: 'Option B: all 9 lookups wait for the export. They then run one after the other. The last lookup completes at 2,001 + 9 × 21 = 2,190 ms.',
        fade: 1,
      },
      {
        text: 'Option C: all 10 requests leave at once as streams. Each lookup completes at about 21 ms. The export completes at 2,001 ms.',
        fade: 2,
      },
      {
        text: 'Add 1% packet loss. In option C, each loss stops all streams in flight on the one connection. In option A, a loss stops one of four connections.',
        fade: 0,
      },
    ],
    result:
      'Last lookup: A at 63 ms, B at 2,190 ms, C at 21 ms. HTTP/2 keeps fast requests fast when one response is slow. Under packet loss, all streams share each stall.',
  },
  failureModes: [
    {
      title: 'All streams on one backend',
      symptom: 'One pod is at high CPU and high latency. The other pods are almost idle. A scale-out does not help.',
      signals:
        'Requests per second by pod: pod-1 2,400, pod-2 30, pod-3 0. `grpc_server_handled_total` rises on one pod only. The client service has one HTTP/2 connection per client pod.',
      fix: 'Add per-request balancing: an L7 proxy, a mesh sidecar or client-side balancing. As a short-term step, set a maximum connection age on the server.',
    },
    {
      title: 'Stream limit reached',
      symptom: 'Latency is flat up to a certain concurrency, and then it jumps. CPU on the server is low.',
      signals:
        'p99 latency jumps when in-flight requests per connection pass 128. Client metrics show requests that wait for a free stream. Some servers answer extra streams with `REFUSED_STREAM`.',
      fix: 'Calculate streams in flight per connection (rate × latency). Let the client open more connections, or raise the stream limit on the server.',
    },
    {
      title: 'Packet loss stalls a shared connection',
      symptom: 'p99 latency rises for all request types at the same moment, on a cross-region link.',
      signals:
        'The rate of `node_netstat_Tcp_RetransSegs` rises. Traces show spans of different endpoints that stop and restart at the same timestamps.',
      fix: 'Use several connections per client for lossy paths. For public clients on lossy networks, consider HTTP/3 at the edge.',
    },
  ],
  drill: {
    id: '04.5.d',
    type: 'defect',
    exercise: 'review',
    prompt:
      'An agent wrote this design note. Review it before the team starts the work. Mark the lines with wrong claims, and the lines whose numbers do not fit together.',
    artifact: {
      title: 'docs/design/report-api-http2.md (agent output)',
      language: 'markdown',
      lines: [
        '# Design note: move report-api clients to HTTP/2',
        '',
        '## Problem',
        'Lookups wait behind 2 s exports on the 4-connection HTTP/1.1 pool.',
        '',
        '## Proposal',
        '- Switch the client and report-api to HTTP/2 (h2c, cleartext inside the cluster).',
        '- Each client pod opens 1 connection and sends all requests on it.',
        '- Keep the Kubernetes ClusterIP Service. It balances each request across pods.',
        '- HTTP/2 removes head-of-line blocking, so packet loss no longer slows other requests.',
        '- HPACK compresses repeated headers, such as content-type and user-agent, on each request.',
        '- report-api sets SETTINGS_MAX_CONCURRENT_STREAMS to 128 per connection.',
        '',
        '## Capacity',
        '- Peak: 30 client pods, 6,000 requests/s in total, 200 requests/s per pod.',
        '- Mean latency at peak: 0.8 s (exports are most of the time).',
        '- In flight per client pod at peak: 200/s x 0.8 s = 160 requests.',
      ],
    },
    defects: [
      {
        lines: [9],
        title: 'ClusterIP does not balance per request',
        why: 'A ClusterIP Service balances TCP connections. With 1 connection per client pod, all its streams go to one server pod.',
        fix: 'Use an L7 proxy or client-side balancing over a headless Service. Or use a mesh that balances each request.',
      },
      {
        lines: [10],
        title: 'Packet loss still stops all streams',
        why: 'HTTP/2 removes blocking at the HTTP layer only. TCP still delivers in order, so one lost segment stops every stream on the connection.',
        fix: 'Write the correct claim. Keep several connections where loss matters.',
      },
      {
        lines: [8, 12, 17],
        title: 'One connection cannot carry the peak load',
        why: 'Each pod needs 160 requests in flight, but one connection permits 128 streams. 128 streams at 0.8 s carry at most 160 requests/s, below the 200/s peak. The client queue grows without limit.',
        fix: 'Open 2 or more connections per client pod, or raise the stream limit. Recalculate with the p99 latency, not only the mean.',
      },
    ],
    decoys: [
      {
        lines: [7],
        why: 'Cleartext HTTP/2 (h2c) inside a cluster is a valid choice when the network policy permits it. TLS is a separate security decision.',
      },
      {
        lines: [11],
        why: 'This is true. HPACK keeps a table of recent headers, so a repeated `content-type` value costs a few bytes.',
      },
    ],
    explanation:
      'Review each claim about HTTP/2 against two questions. What does TCP still do below it? What does the balancer see: connections or requests? Then check the numbers with rate × latency.',
  },
  retrieval: [
    {
      id: '04.5.r1',
      type: 'choice',
      exercise: 'tradeoff',
      justify: true,
      prompt:
        'Internal gRPC traffic goes through a Kubernetes ClusterIP Service. One server pod runs at 90% CPU, and the other four pods are below 10%. Which change do you approve? Write your reason.',
      options: [
        {
          id: 'a',
          text: 'Add per-request balancing: a mesh sidecar or client-side balancing over a headless Service.',
          correct: true,
          why: 'It balances each request, not each connection. Load spreads over all pods at once and after every scale-out. The cost is a new component or client configuration to operate.',
        },
        {
          id: 'b',
          text: 'Increase the replica count from 5 to 10.',
          correct: false,
          why: 'New pods get no traffic from existing connections. The hot pod stays hot, and the cost doubles.',
        },
        {
          id: 'c',
          text: 'Switch the clients to HTTP/1.1 with one connection each.',
          correct: false,
          why: 'One HTTP/1.1 connection carries one request at a time. Throughput falls, and the balancing stays per connection.',
        },
        {
          id: 'd',
          text: 'Set a maximum connection age of 30 s on the servers and change nothing else.',
          correct: false,
          why: 'It helps over time, but balance is still per connection. Load is uneven between reconnects, and each reconnect costs a handshake. Use it as a short-term step only.',
        },
      ],
      explanation:
        'HTTP/2 moves balancing from connections to requests. Only a component that sees requests can balance them.',
    },
    {
      id: '04.5.r2',
      type: 'match',
      exercise: 'label',
      diagramId: 'd04-h2-pinning',
      prompt: 'Look at the diagram. Match each node to its behavior.',
      pairs: [
        { id: 'a', left: 'client pod', right: 'Opens one long-lived HTTP/2 connection' },
        { id: 'b', left: 'ClusterIP', right: 'Picks a backend one time per TCP connection' },
        { id: 'c', left: 'server pod 1', right: 'Receives every stream of that connection' },
        { id: 'd', left: 'server pod 3', right: 'Gets traffic only from new connections' },
      ],
      explanation: 'An L4 balancer sees connections. HTTP/2 puts many requests on one connection, so the balancer cannot spread them.',
    },
    {
      id: '04.5.r3',
      type: 'choice',
      exercise: 'recall',
      prompt: 'What does HTTP/2 multiplexing change compared with HTTP/1.1?',
      options: [
        {
          id: 'a',
          text: 'Many requests can be in flight on one connection, and responses can complete in any order.',
          correct: true,
          why: 'Frames of different streams mix on the connection. A slow response no longer blocks its connection.',
        },
        {
          id: 'b',
          text: 'It removes all head-of-line blocking, including in TCP.',
          correct: false,
          why: 'TCP still delivers bytes in order. A lost segment stops all streams.',
        },
        {
          id: 'c',
          text: 'It sends each request on its own TCP connection.',
          correct: false,
          why: 'This describes an HTTP/1.1 pool. HTTP/2 uses few connections.',
        },
        {
          id: 'd',
          text: 'It makes the server process requests faster.',
          correct: false,
          why: 'Server processing time does not change. Only the queueing on the connection changes.',
        },
      ],
      explanation: 'Multiplexing removes queueing between requests on a connection. It does not change server work or TCP behavior.',
    },
    {
      id: '04.5.r4',
      type: 'numeric',
      exercise: 'predict',
      prompt:
        'A client has one HTTP/1.1 connection. A 500 ms request is first in line. Four requests of 10 ms each wait behind it. The RTT is negligible. At what time does the last 10 ms request complete?',
      unit: 'ms',
      answer: 540,
      tolerance: { kind: 'abs', value: 5 },
      steps: [
        'The first request holds the connection until 500 ms.',
        'The four short requests then run one after the other: 4 × 10 ms = 40 ms.',
        'The last one completes at 500 + 40 = 540 ms. On HTTP/2, it would complete at about 10 ms.',
      ],
      explanation: 'On one HTTP/1.1 connection, every request pays the time of all requests before it.',
    },
    {
      id: '04.5.r5',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A client pod sends 400 requests per second to one server over one HTTP/2 connection. The mean latency is 0.5 s. The server allows 128 concurrent streams. What happens?',
      options: [
        {
          id: 'a',
          text: 'The connection carries at most 256 requests per second. The client queue grows without limit, and requests time out.',
          correct: true,
          why: "Little's law: the load needs 400 × 0.5 = 200 streams in flight. 128 streams at 0.5 s carry at most 256 requests per second. The other 144 requests per second wait in the client.",
        },
        {
          id: 'b',
          text: 'Nothing. HTTP/2 has no limit on streams.',
          correct: false,
          why: 'The peer sets the limit with SETTINGS_MAX_CONCURRENT_STREAMS. The client must respect it.',
        },
        {
          id: 'c',
          text: 'The server opens a second connection to the client.',
          correct: false,
          why: 'Servers do not open connections to clients. The client must open more connections itself.',
        },
        {
          id: 'd',
          text: 'The connection fails with a protocol error.',
          correct: false,
          why: 'A correct client queues extra requests. A server can refuse extra streams, but the connection stays open.',
        },
      ],
      explanation: 'Calculate streams in flight per connection in the same way as an HTTP/1.1 pool size: rate × latency. When the need is above the limit, the queue does not stay small. It grows until the load decreases or requests time out.',
    },
  ],
  checklist: [
    'A claim that HTTP/2 "removes head-of-line blocking" says that it applies to the HTTP layer only.',
    'HTTP/2 and gRPC traffic gets per-request balancing, not only an L4 Service.',
    'Streams in flight per connection (rate × latency) stay below the stream limit, or the client opens more connections.',
    'HTTP/2 servers and proxies have the Rapid Reset fix (CVE-2023-44487) and a stream limit.',
    'Slow endpoints such as exports do not share a small pool with fast endpoints.',
  ],
  glossary: ['head-of-line-blocking', 'http2', 'multiplexing', 'max-concurrent-streams', 'hpack'],
};
