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
    id: 'd04-h3-streams',
    title: 'HTTP/3: a lost packet stops one stream',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'cl', kind: 'client', label: 'mobile client', sub: 'HTTP/3', col: 0, row: 0 },
      { id: 'conn', kind: 'process', label: '1 QUIC conn', sub: 'streams 0, 4, 8', col: 1, row: 0 },
      { id: 'srv', kind: 'service', label: 'edge server', sub: 'udp/443', col: 3, row: 0 },
      { id: 'qs', kind: 'process', label: 'QUIC stack', sub: 'order per stream', col: 1, row: 1 },
    ],
    edges: [
      { id: 'q1', from: 'cl', to: 'conn', kind: 'sync', label: '3 requests' },
      { id: 'q2', from: 'conn', to: 'srv', kind: 'sync', label: 'STREAM frames' },
      { id: 'q3', from: 'srv', to: 'conn', kind: 'reply', label: 'UDP packets', labelSide: 'b' },
      { id: 'q4', from: 'qs', to: 'cl', kind: 'reply', label: 'streams 4, 8' },
    ],
    steps: [
      {
        caption: 'The client opens streams 0, 4 and 8 on one QUIC connection. All three requests leave at once.',
        active: ['cl', 'q1', 'conn', 'q2', 'srv'],
        packet: 'q2',
      },
      {
        caption: 'The server sends data for all three streams. One UDP packet with data of stream 0 is lost.',
        active: ['srv', 'q3', 'conn'],
        failed: ['q3'],
        packet: 'q3',
      },
      {
        caption: 'QUIC keeps the byte order per stream, not per connection. The data of streams 4 and 8 goes to the application at once.',
        active: ['qs', 'q4', 'cl'],
        packet: 'q4',
      },
      {
        caption: 'Only stream 0 waits for the retransmit, about one RTT. The other two responses complete on time.',
        active: ['qs', 'conn'],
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
  {
    id: 'quic',
    term: 'QUIC',
    definition:
      'A transport protocol on UDP (RFC 9000). It gives reliable, encrypted streams with TLS 1.3 built in. A loss on one stream does not stop the other streams.',
    aws: 'Amazon CloudFront (HTTP/3 to viewers)',
    gcp: 'External Application Load Balancer (QUIC)',
  },
  {
    id: 'http3',
    term: 'HTTP/3',
    definition:
      'HTTP on QUIC (RFC 9114). It has the same methods, status codes and headers as HTTP/2. It compresses headers with QPACK instead of HPACK.',
    aws: 'Amazon CloudFront (HTTP/3 to viewers)',
    gcp: 'External Application Load Balancer (HTTP/3)',
  },
  {
    id: 'connection-migration',
    term: 'Connection migration',
    definition:
      'A QUIC feature: the connection continues when the client address changes, for example from Wi-Fi to a mobile network. The connection ID, not the address, identifies the connection.',
  },
  {
    id: 'quic-connection-id',
    term: 'QUIC connection ID',
    definition:
      'An identifier in each QUIC packet that tells the receiver which connection the packet belongs to. Load balancers can route by it instead of by the IP addresses and ports.',
  },
  {
    id: 'alt-svc',
    term: 'Alt-Svc header',
    definition:
      'A response header that tells the client that the same service is available by another protocol or port, for example `alt-svc: h3=":443"; ma=86400` for HTTP/3.',
  },
];

export const lesson: Lesson = {
  id: '04.5',
  title: 'HTTP/2 and HTTP/3',
  minutes: 25,
  objectives: [
    'Compare HTTP/1.1, HTTP/2, and HTTP/3 behavior when one response is slow or packets are lost.',
    'Find an HTTP/2 balancing defect where one backend gets all the streams.',
    'Decide where HTTP/3 and 0-RTT early data are worth their cost and risk.',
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
    {
      id: '04.5.p3',
      type: 'choice',
      exercise: 'recall',
      prompt: 'A client opens a new QUIC connection with no earlier session. How many RTTs pass before it can send the first HTTP request?',
      options: [
        {
          id: 'a',
          text: 'One',
          correct: true,
          why: 'QUIC does the transport and TLS 1.3 handshakes in the same round trip.',
        },
        {
          id: 'b',
          text: 'Two',
          correct: false,
          why: 'That is TCP plus TLS 1.3, where the two handshakes happen one after the other.',
        },
        {
          id: 'c',
          text: 'Three',
          correct: false,
          why: 'That is TCP plus TLS 1.2, where TLS needs two round trips.',
        },
        {
          id: 'd',
          text: 'Zero',
          correct: false,
          why: '0-RTT needs a resumed session from an earlier connection. A first connection cannot use it.',
        },
      ],
      explanation: 'QUIC saves one RTT on each new connection. 0-RTT saves one more, but only on resumed sessions.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'report-api serves 2 s exports and 20 ms lookups. Internal clients use HTTP/1.1 with a pool of 4 connections. At month end, exports fill all 4 connections, and lookup p99 rises from 25 ms to 2,100 ms.',
    },
    {
      kind: 'p',
      text: 'The same API serves a mobile app on cellular networks, with a 120 ms RTT and 1% to 2% packet loss. An agent proposes HTTP/2 inside the cluster and HTTP/3 with 0-RTT at the edge. Its design note says that HTTP/2 "removes head-of-line blocking". You must decide what each protocol fixes, what it keeps, and what it breaks.',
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
      heading: 'HTTP/2: streams on one TCP connection',
      blocks: [
        {
          kind: 'p',
          text: '{{term:http2}} splits each request and response into frames. Each request-response pair is a stream with its own ID. Frames of many streams mix on one TCP connection: this is {{term:multiplexing}}. A slow stream does not block the other streams. The peer limits open streams with {{term:max-concurrent-streams}}, and {{term:hpack}} compresses the headers.',
        },
        {
          kind: 'p',
          text: 'TCP below still gives the receiver bytes in order. One lost segment stops delivery for every stream on the connection until the retransmit arrives. With fast retransmit, that is about one RTT. When the {{term:retransmission-timeout}} fires instead, it is 200 ms or more on Linux.',
        },
        {
          kind: 'diagram',
          diagramId: 'd04-h2-streams',
          caption: 'Steps 1 to 3 show multiplexing. Steps 4 and 5 show what TCP still does when a segment is lost.',
        },
        {
          kind: 'ask',
          question: 'An agent writes: "HTTP/2 removes head-of-line blocking, so packet loss no longer slows other requests." What is wrong?',
          answer:
            'The first half is true for the HTTP layer only. The second half is false. TCP still delivers bytes in order, so a lost segment delays all streams on the connection. On a link with 1% to 2% loss, one HTTP/2 connection can be slower than several HTTP/1.1 connections.',
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'Keep HTTP/2 servers and proxies patched. The Rapid Reset attack (CVE-2023-44487) opens and cancels streams at a high rate and uses all server CPU. Fixed versions limit stream resets per connection.',
        },
      ],
    },
    {
      id: '04.5.s3',
      heading: 'HTTP/3: a lost packet stops one stream',
      blocks: [
        {
          kind: 'p',
          text: '{{term:http3}} runs on {{term:quic}}, a transport protocol on {{term:udp|UDP}}. QUIC keeps the byte order per stream, not per connection. So a lost packet delays only the streams whose data it carried. QUIC also puts TLS 1.3 inside its own handshake, so a new connection needs one RTT instead of two.',
        },
        {
          kind: 'diagram',
          diagramId: 'd04-h3-streams',
          caption: 'The same loss as in the HTTP/2 diagram. Here only stream 0 waits.',
        },
        {
          kind: 'table',
          head: ['Event', 'HTTP/1.1 (pool)', 'HTTP/2 (1 TCP conn)', 'HTTP/3 (1 QUIC conn)'],
          rows: [
            ['One slow response', 'Holds its connection', 'Holds only its stream', 'Holds only its stream'],
            ['One lost packet', 'Stops one connection', 'Stops all streams', 'Stops the streams in that packet'],
            ['New connection setup', 'TCP + TLS: 2 RTT', 'TCP + TLS: 2 RTT', 'QUIC: 1 RTT, 0 with 0-RTT'],
            ['Connection identity', 'IP addresses and ports', 'IP addresses and ports', 'Connection ID'],
            ['Header compression', 'None', 'HPACK', 'QPACK'],
          ],
        },
        {
          kind: 'notice',
          level: 'note',
          text: 'QUIC usually runs in user space, not in the kernel. It can use more CPU per byte than kernel TCP with hardware offloads.',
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
          text: 'The fix is per-request balancing. Use an L7 proxy such as Envoy, a mesh sidecar, or client-side balancing over a headless Service. On AWS, an ALB target group with protocol version HTTP2 or gRPC also balances each request. A maximum connection age on the server is a weaker fix.',
        },
        {
          kind: 'list',
          items: [
            'QUIC adds one more rule. With {{term:connection-migration}}, a phone keeps its connection when it moves from Wi-Fi to LTE. The address and port change, but the {{term:quic-connection-id}} stays.',
            'A UDP balancer that hashes the address and port sends the moved connection to a server with no state for it, and the connection fails. The balancer must route by connection ID.',
          ],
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
      heading: 'Where HTTP/3 helps, and how clients find it',
      blocks: [
        {
          kind: 'table',
          head: ['Path', 'RTT and loss', 'New connections', 'HTTP/3 gain'],
          rows: [
            ['Mobile client to CDN edge', '50 to 200 ms, 1% to 2% loss', 'Many', 'High'],
            ['Service to service, same region', 'Below 1 ms, near 0 loss', 'Few, pooled', 'None, or negative (CPU)'],
            ['Data center to partner API, cross-region', '80 ms, low loss', 'Few, if pooled', 'Low'],
          ],
        },
        {
          kind: 'p',
          text: 'Usually, a client first connects with TCP. The server advertises HTTP/3 with the {{term:alt-svc}} header, and an HTTPS record in DNS can also advertise it. Clients that cannot reach UDP port 443 stay on HTTP/2, so the TCP listener must stay on.',
        },
        {
          kind: 'p',
          text: 'Amazon CloudFront and the Google Cloud external Application Load Balancer accept HTTP/3 from clients and use TCP to the origin. Managed support changes over time, so check the current documentation before you plan a rollout.',
        },
        {
          kind: 'ask',
          question: 'What happens if Alt-Svc advertises HTTP/3, but a firewall blocks UDP 443?',
          answer:
            'Clients try QUIC, get no answer, and fall back to TCP after a delay. Users get no gain, and some first requests get slower. The HTTP/3 share in the edge logs stays near 0%.',
        },
      ],
    },
    {
      id: '04.5.s6',
      heading: '0-RTT early data and replay',
      blocks: [
        {
          kind: 'p',
          text: 'On a resumed session, a QUIC or TLS 1.3 client can send a request in its first flight. This is {{term:zero-rtt}}. An attacker on the path can copy this early data and send it again, also to another server. TLS 1.3 does not fully prevent the replay.',
        },
        {
          kind: 'p',
          text: 'Accept early data only for safe methods such as GET. The proxy adds `Early-Data: 1` to each request that came in early data. The service answers `425 Too Early` for any other method, and the client sends the request again after the handshake (RFC 8470).',
        },
        {
          kind: 'artifact',
          artifact: {
            title: 'nginx: pass the early-data flag to the service',
            language: 'text',
            lines: [
              'ssl_early_data on;',
              'proxy_set_header Early-Data $ssl_early_data;  # "1" when the request came in early data',
              '# The service returns 425 for Early-Data: 1 on any method except GET, HEAD and OPTIONS.',
            ],
          },
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'Never accept a POST, a payment or any other state change in 0-RTT data. A replay repeats the action. An idempotent DELETE is not safe either: a delayed replay can remove data that the user created later.',
        },
      ],
    },
  ],
  worked: {
    title: 'One slow response and one lost packet: compare the three protocols',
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
        text: 'Move the same load to the mobile path: 120 ms RTT and one lost packet while the lookups are in flight. In C, every stream waits for the retransmit: about 120 ms, or 200 ms or more if the timer fires. In A, only one of four connections waits.',
        fade: 0,
      },
      {
        text: 'Add option D for the mobile path: HTTP/3 on one QUIC connection. Only the streams with data in the lost packet wait. The other lookups complete on time.',
        fade: 2,
      },
    ],
    result:
      'With no loss, the last lookup completes at 63 ms in A, 2,190 ms in B and 21 ms in C. HTTP/2 keeps fast requests fast when one response is slow. Under loss, HTTP/2 shares each stall with all streams, and HTTP/3 limits it to the affected streams.',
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
      title: 'Packet loss stalls a shared connection',
      symptom: 'p99 latency rises for all request types at the same moment, on a cross-region or mobile path.',
      signals:
        'The rate of `node_netstat_Tcp_RetransSegs` rises. Traces show spans of different endpoints that stop and restart at the same timestamps.',
      fix: 'Use several connections per client for lossy paths. For public clients on lossy networks, use HTTP/3 at the edge.',
    },
    {
      title: 'UDP 443 blocked',
      symptom: 'After the HTTP/3 rollout, latency does not improve. Some first requests become slower.',
      signals:
        'Edge logs show an HTTP/3 share near 0% after Alt-Svc goes live. The security group allows only `tcp/443`. Client connect-time metrics show a delay before the TCP fallback.',
      fix: 'Allow `udp/443` in security groups, network ACLs and firewalls. Measure the HTTP/3 share before and after the change.',
    },
  ],
  drill: {
    id: '04.5.d',
    type: 'defect',
    exercise: 'review',
    proofs: ['b', 'a'],
    prompt:
      'An agent wrote this design note. Review it before the team starts the work. Mark the lines with wrong claims or unsafe decisions.',
    artifact: {
      title: 'docs/design/report-api-protocols.md (agent output)',
      language: 'markdown',
      lines: [
        '# Design note: HTTP/2 inside, HTTP/3 at the edge for report-api',
        '',
        '## Problem',
        '- Lookups wait behind 2 s exports on the 4-connection HTTP/1.1 pool.',
        '- Mobile users on lossy networks see slow first requests and p99 spikes.',
        '',
        '## Proposal: internal clients',
        '- Switch the clients and report-api to HTTP/2 (h2c, cleartext inside the cluster).',
        '- Each client pod opens 2 connections and sends all requests on them.',
        '- Keep the Kubernetes ClusterIP Service. It balances each request across pods.',
        '- HTTP/2 removes head-of-line blocking, so packet loss no longer slows other requests.',
        '- HPACK compresses repeated headers, such as content-type and user-agent.',
        '- Peak per client pod: 200 requests/s at 0.5 s mean = 100 streams, below 2 x 128.',
        '',
        '## Proposal: public edge',
        '- Enable HTTP/3 on the edge. Keep the TCP listener for HTTP/1.1 and HTTP/2.',
        '- Advertise it with alt-svc: h3=":443"; ma=86400. Allow udp/443 in the security group.',
        '- Accept 0-RTT early data on all routes, so repeat requests from phones start at once.',
      ],
    },
    defects: [
      {
        lines: [9, 10],
        title: 'ClusterIP does not balance per request',
        why: 'A ClusterIP Service balances TCP connections. With 2 connections per client pod, all streams of a pod go to at most two server pods.',
        fix: 'Use an L7 proxy or client-side balancing over a headless Service. Or use a mesh that balances each request.',
      },
      {
        lines: [11],
        title: 'Packet loss still stops all streams',
        why: 'HTTP/2 removes blocking at the HTTP layer only. TCP still delivers in order, so one lost segment stops every stream on the connection.',
        fix: 'Write the correct claim. Keep several connections where loss matters, and use HTTP/3 only where the path is lossy.',
      },
      {
        lines: [18],
        title: '0-RTT on all routes permits replay of state changes',
        why: 'The API has POST routes. An attacker can copy early data and replay it, and the service repeats the action.',
        fix: 'Pass `Early-Data` to the service and return 425 for every method that is not safe. Or turn 0-RTT off.',
      },
    ],
    decoys: [
      {
        lines: [8],
        why: 'Cleartext HTTP/2 (h2c) inside a cluster is a valid choice when the network policy permits it. TLS is a separate security decision.',
      },
      {
        lines: [12],
        why: 'This is true. HPACK keeps a table of recent headers, so a repeated `content-type` value costs a few bytes.',
      },
      {
        lines: [13],
        why: "The numbers fit. Little's law gives 200 × 0.5 = 100 streams in flight, and two connections permit 256.",
      },
      {
        lines: [17],
        why: 'The Alt-Svc port matches the QUIC listener on 443, and the rule opens UDP 443. Both are needed for HTTP/3 discovery.',
      },
    ],
    explanation:
      'Review each protocol claim against three questions. What does TCP still do below HTTP/2? What does the balancer see: connections or requests? Which requests can a replay of early data repeat?',
  },
  retrieval: [
    {
      id: '04.5.r1',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c'],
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
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'A client has requests in flight to one server. One packet with response data for request 1 is lost. Match each setup to its behavior.',
      pairs: [
        {
          id: 'a',
          left: 'HTTP/1.1 with a pool of 4 connections',
          right: 'Only request 1 waits, because its connection carries no other request',
        },
        {
          id: 'b',
          left: 'HTTP/2 on one TCP connection',
          right: 'Every stream on the connection waits for the retransmit',
        },
        {
          id: 'c',
          left: 'HTTP/3 on one QUIC connection',
          right: 'Only the streams with data in the lost packet wait',
        },
      ],
      explanation:
        'HTTP/1.1 isolates loss per connection but has one response per connection. HTTP/2 shares one TCP byte order. HTTP/3 keeps the byte order per stream.',
    },
    {
      id: '04.5.r3',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a', 'd'],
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
      explanation:
        'Calculate streams in flight per connection in the same way as an HTTP/1.1 pool size: rate × latency. When the need is above the limit, the queue grows until the load decreases or requests time out.',
    },
    {
      id: '04.5.r4',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c'],
      justify: true,
      prompt:
        'A team asks to enable HTTP/3 for all service-to-service calls inside one region. The services use pooled HTTP/2 connections today. What do you decide? Write your reason.',
      options: [
        {
          id: 'a',
          text: 'Do not enable it. Keep pooled HTTP/2 or HTTP/1.1 inside the region.',
          correct: true,
          why: 'The connections are warm and loss is rare, so there is almost no gain. QUIC adds CPU per byte, UDP firewall rules and new balancer needs.',
        },
        {
          id: 'b',
          text: 'Enable it, because it removes head-of-line blocking and is always faster.',
          correct: false,
          why: 'TCP head-of-line blocking costs little where loss is near 0. The change costs CPU and operations work for no measurable gain.',
        },
        {
          id: 'c',
          text: 'Enable it with 0-RTT for all requests, to remove the handshake cost.',
          correct: false,
          why: 'Pooled connections have no handshake per request. 0-RTT for all methods also opens a replay risk for POST requests.',
        },
        {
          id: 'd',
          text: 'Enable it, because UDP has a smaller header than TCP.',
          correct: false,
          why: 'QUIC adds its own headers, encryption and acknowledgments on UDP. The total overhead is not smaller.',
        },
      ],
      explanation: 'Put HTTP/3 where its gains exist: high RTT, loss, and new connections. That is usually the public edge.',
    },
    {
      id: '04.5.r5',
      type: 'choice',
      multiple: true,
      exercise: 'review',
      proofs: ['b'],
      prompt: 'The edge accepts 0-RTT early data. Which requests can the service safely process from early data? Select all that apply.',
      options: [
        {
          id: 'a',
          text: '`GET /v1/parcels/77`',
          correct: true,
          why: 'A safe method. A replay returns the same data and changes nothing.',
        },
        {
          id: 'b',
          text: '`HEAD /v1/parcels/77`',
          correct: true,
          why: 'A safe method, like GET without the body.',
        },
        {
          id: 'c',
          text: '`POST /v1/parcels/77/redirect`',
          correct: false,
          why: 'A replay repeats the redirect. The service must answer 425 and wait for the full handshake.',
        },
        {
          id: 'd',
          text: '`DELETE /v1/parcels/77/note`',
          correct: false,
          why: 'Idempotent is not enough. An attacker can replay it later, after the user creates a new note, and delete that note.',
        },
      ],
      explanation:
        'Early data needs safe methods, not only idempotent ones. A delayed replay of an idempotent write can still undo a later change.',
    },
    {
      id: '04.5.r6',
      type: 'written',
      exercise: 'spec',
      proofs: ['c'],
      prompt:
        'An agent gets the ticket "Enable HTTP/3 on the public edge of the tracking API". Write its acceptance criteria: the checks that must pass before the ticket is done.',
      modelAnswer: [
        'The TCP listener (HTTP/1.1 and HTTP/2) stays on. A test with UDP blocked shows the fallback works.',
        'Security groups, network ACLs and firewalls allow `udp/443` to the QUIC listener.',
        'The `Alt-Svc` port matches the QUIC listener port.',
        '0-RTT is off, or the edge passes `Early-Data` and the service returns 425 for non-safe methods.',
        'The balancer routes QUIC by connection ID, or the design states the migration limit.',
        'Dashboards show the HTTP/3 share and p50/p99 latency before and after the change.',
      ],
      rubric: [
        { id: 'a', text: 'Keeps the TCP path and tests the fallback.' },
        { id: 'b', text: 'Opens UDP 443 in every network control on the path.' },
        { id: 'c', text: 'Checks that Alt-Svc matches the QUIC listener.' },
        { id: 'd', text: 'Limits 0-RTT to safe methods, or turns it off.' },
        { id: 'e', text: 'States the balancer requirement for connection IDs.' },
        { id: 'f', text: 'Defines a measurement: HTTP/3 share and latency, before and after.' },
      ],
      passCount: 4,
      explanation:
        'Good acceptance criteria check the discovery path, the network path, the replay risk and the result. Each one maps to a failure mode of this lesson.',
    },
  ],
  checklist: [
    'A claim that HTTP/2 "removes head-of-line blocking" says that it applies to the HTTP layer only.',
    'HTTP/2 and gRPC traffic gets per-request balancing, not only an L4 Service.',
    'Streams in flight per connection (rate × latency) stay below the stream limit, or the client opens more connections.',
    'HTTP/3 is enabled where RTT is high, loss is common and connections are new, and the TCP fallback stays on.',
    'UDP 443 is open on the path, `Alt-Svc` advertises the QUIC listener port, and QUIC balancing routes by connection ID.',
    '0-RTT is off, or limited to safe methods with 425 for the others. HTTP/2 servers have the Rapid Reset fix (CVE-2023-44487).',
  ],
  glossary: [
    'head-of-line-blocking',
    'http2',
    'multiplexing',
    'max-concurrent-streams',
    'hpack',
    'quic',
    'http3',
    'connection-migration',
    'quic-connection-id',
    'alt-svc',
  ],
};
