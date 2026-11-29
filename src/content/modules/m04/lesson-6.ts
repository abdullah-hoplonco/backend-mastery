import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const diagrams: Diagram[] = [
  {
    id: 'd04-handshake-rtt',
    title: 'Round trips before the first request',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'c1', kind: 'client', label: 'h2 client', sub: 'TCP + TLS 1.3', col: 0, row: 0 },
      { id: 's1', kind: 'service', label: 'edge server', sub: 'tcp/443', col: 2, row: 0 },
      { id: 'c2', kind: 'client', label: 'h3 client', sub: 'QUIC, new', col: 0, row: 1 },
      { id: 's2', kind: 'service', label: 'edge server', sub: 'udp/443', col: 2, row: 1 },
      { id: 'c3', kind: 'client', label: 'h3 client', sub: 'QUIC, resumed', col: 0, row: 2 },
      { id: 's3', kind: 'service', label: 'edge server', sub: 'udp/443', col: 2, row: 2 },
    ],
    edges: [
      { id: 'r1', from: 'c1', to: 's1', kind: 'sync', label: '2 RTT, then req' },
      { id: 'r2', from: 'c2', to: 's2', kind: 'sync', label: '1 RTT, then req' },
      { id: 'r3', from: 'c3', to: 's3', kind: 'sync', label: 'req at once' },
    ],
    steps: [
      {
        caption: 'TCP and TLS 1.3: SYN and SYN-ACK, then ClientHello and ServerHello. The request leaves after two RTTs.',
        active: ['c1', 's1', 'r1'],
        packet: 'r1',
      },
      {
        caption: 'QUIC: the first packet carries the transport parameters and the TLS ClientHello together. The request leaves after one RTT.',
        active: ['c2', 's2', 'r2'],
        packet: 'r2',
      },
      {
        caption: 'QUIC with a resumed session: the client sends the request in its first flight, as early data. The request leaves at once.',
        active: ['c3', 's3', 'r3'],
        packet: 'r3',
      },
      {
        caption: 'TLS 1.3 does not guarantee that early data arrives only one time. Only safe requests, such as GET, may use it.',
        active: ['r3'],
        failed: ['r3'],
      },
    ],
  },
  {
    id: 'd04-quic-migration',
    title: 'Connection migration and the load balancer',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'wf', kind: 'client', label: 'phone on Wi-Fi', sub: '198.51.100.7', col: 0, row: 0 },
      { id: 'lte', kind: 'client', label: 'phone on LTE', sub: '203.0.113.40', col: 0, row: 2 },
      { id: 'lb', kind: 'balancer', label: 'UDP balancer', sub: 'udp/443', col: 2, row: 1 },
      { id: 'sa', kind: 'service', label: 'edge server A', sub: 'holds conn state', col: 3, row: 0 },
      { id: 'sb', kind: 'service', label: 'edge server B', sub: 'no conn state', col: 3, row: 2 },
    ],
    edges: [
      { id: 'm1', from: 'wf', to: 'lb', kind: 'sync', label: 'conn ID 7f3a' },
      { id: 'm2', from: 'lte', to: 'lb', kind: 'sync', label: 'conn ID 7f3a', labelSide: 'b' },
      { id: 'm3', from: 'lb', to: 'sa', kind: 'sync', label: 'by conn ID' },
      { id: 'm4', from: 'lb', to: 'sb', kind: 'sync', label: 'by 4-tuple', labelSide: 'b' },
    ],
    steps: [
      {
        caption: 'The phone opens a QUIC connection on Wi-Fi. Its packets carry connection ID `7f3a`.',
        active: ['wf', 'm1', 'lb'],
        packet: 'm1',
      },
      {
        caption: 'The balancer sends the connection to server A. Server A holds the keys and the stream state.',
        active: ['lb', 'm3', 'sa'],
        packet: 'm3',
      },
      {
        caption: 'The phone moves to LTE. The source address and port change, but the connection ID stays the same.',
        active: ['lte', 'm2', 'lb'],
        packet: 'm2',
      },
      {
        caption: 'A balancer that hashes the 4-tuple sees a new flow and sends it to server B. Server B has no state for `7f3a`, so the connection fails.',
        active: ['lb', 'm4', 'sb'],
        failed: ['m4', 'sb'],
        packet: 'm4',
      },
      {
        caption: 'A balancer that routes by connection ID sends the packets to server A. The connection continues without a new handshake.',
        active: ['lb', 'm3', 'sa'],
        packet: 'm3',
      },
    ],
  },
];

export const glossary: GlossaryTerm[] = [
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
  id: '04.6',
  title: 'HTTP/3 and QUIC',
  minutes: 22,
  objectives: [
    'Identify when HTTP/3 decreases latency, and what it changes for load balancers.',
    'Find which requests are safe to send as 0-RTT early data.',
    'Check that an HTTP/3 rollout keeps a TCP fallback and opens UDP port 443.',
  ],
  pretest: [
    {
      id: '04.6.p1',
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
    {
      id: '04.6.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'Two services in the same zone use pooled HTTP/2 connections. The RTT is 0.3 ms and the loss is near 0. A team proposes HTTP/3 between them. What change in p50 latency do you expect?',
      options: [
        {
          id: 'a',
          text: 'Almost none. The connections are already open, and loss is rare.',
          correct: true,
          why: 'HTTP/3 saves handshake round trips and loss stalls. A warm pool in one zone has neither.',
        },
        {
          id: 'b',
          text: 'About 50% less, because UDP has less overhead than TCP.',
          correct: false,
          why: 'QUIC builds reliability and encryption on UDP in user space. It often uses more CPU per byte than kernel TCP.',
        },
        {
          id: 'c',
          text: 'One RTT less on every request.',
          correct: false,
          why: 'The RTT saving applies to new connections only. Pooled connections pay no setup per request.',
        },
        {
          id: 'd',
          text: 'Higher latency, because QUIC needs a new handshake per request.',
          correct: false,
          why: 'QUIC connections are long-lived and carry many requests, like HTTP/2.',
        },
      ],
      explanation: 'HTTP/3 helps where RTT is high, loss is common, and connections are new. Inside a data center, that is rarely true.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'A delivery-tracking API serves mobile clients on cellular networks. The median RTT is 120 ms, and the loss is 1% to 2%. 40% of requests start on a new connection, because phones sleep and change networks.',
    },
    {
      kind: 'p',
      text: 'The team plans to enable HTTP/3 on the CDN edge and in the internal service mesh. An agent also enables 0-RTT "for speed". You must say where HTTP/3 helps, where it adds only cost, and what can break.',
    },
  ],
  segments: [
    {
      id: '04.6.s1',
      heading: 'QUIC: a transport on UDP',
      blocks: [
        {
          kind: 'p',
          text: '{{term:http3}} runs on {{term:quic}}, a transport protocol on {{term:udp|UDP}}. QUIC puts TLS 1.3 inside its own handshake. It also keeps each stream separate in the transport, not only in HTTP.',
        },
        {
          kind: 'table',
          head: ['Layer', 'HTTP/2', 'HTTP/3'],
          rows: [
            ['Transport', 'TCP, in the kernel', 'QUIC on UDP, often in user space'],
            ['Encryption', 'TLS 1.3 on top of TCP', 'TLS 1.3 inside QUIC'],
            ['Header compression', 'HPACK', 'QPACK'],
            ['One lost packet', 'Stops all streams', 'Stops only the streams in that packet'],
            ['Connection identity', 'IP addresses and ports', 'Connection ID'],
          ],
        },
        {
          kind: 'p',
          text: 'Because streams are separate in the transport, a lost packet delays only the streams whose data it carried. This removes the TCP {{term:head-of-line-blocking}} from lesson 04.5.',
        },
      ],
    },
    {
      id: '04.6.s2',
      heading: 'Fewer round trips at connection start',
      blocks: [
        {
          kind: 'p',
          text: 'TCP plus TLS 1.3 needs two RTTs before the first request. QUIC combines the two handshakes, so it needs one RTT. On a resumed session, the client can send a request in its first flight: {{term:zero-rtt}}.',
        },
        {
          kind: 'diagram',
          diagramId: 'd04-handshake-rtt',
          caption: 'Each row is one way to open a connection. The label shows the wait before the request leaves.',
        },
        {
          kind: 'table',
          head: ['Setup', 'RTTs before the request', 'At 120 ms RTT'],
          rows: [
            ['TCP + TLS 1.2', '3', '360 ms'],
            ['TCP + TLS 1.3', '2', '240 ms'],
            ['QUIC, new connection', '1', '120 ms'],
            ['QUIC, 0-RTT on a resumed session', '0', '0 ms'],
          ],
        },
        {
          kind: 'p',
          text: 'The gain applies to new connections only. A pooled connection between two services already pays zero setup RTTs per request.',
        },
      ],
    },
    {
      id: '04.6.s3',
      heading: '0-RTT and replay',
      blocks: [
        {
          kind: 'p',
          text: 'An attacker on the path can copy 0-RTT data and send it again, also to a different server. TLS 1.3 does not fully prevent this replay. So the service can receive the same early request two or more times.',
        },
        {
          kind: 'p',
          text: 'Accept early data only for safe methods such as GET. The proxy adds the header `Early-Data: 1` to each request that came in early data. The service answers `425 Too Early` when such a request has a method that is not safe. The client then sends the request again after the handshake completes (RFC 8470).',
        },
        {
          kind: 'p',
          text: 'Some sources permit idempotent methods in early data. This course uses the stricter rule: safe methods only. An attacker can delay a replay, and a late `DELETE` can remove data that a user created after the first request.',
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
          text: 'Never accept a POST, a payment or any other state change in 0-RTT data. A replay repeats the action.',
        },
        {
          kind: 'ask',
          question: 'Why is 0-RTT acceptable for `GET /v1/parcels/77`?',
          answer:
            'The GET is a {{term:safe-method}}. A replay returns the same data and changes nothing on the server. The attacker gets no effect that a normal repeated request would not give.',
        },
      ],
    },
    {
      id: '04.6.s4',
      heading: 'What changes for load balancers',
      blocks: [
        {
          kind: 'p',
          text: 'A TCP balancer routes by the 4-tuple: source and destination addresses and ports. QUIC can move a connection to a new address, for example from Wi-Fi to LTE. This is {{term:connection-migration}}. The 4-tuple changes, but the {{term:quic-connection-id}} stays.',
        },
        {
          kind: 'diagram',
          diagramId: 'd04-quic-migration',
          caption: 'Routing by 4-tuple breaks migration. Routing by connection ID keeps the connection on the server that holds its state.',
        },
        {
          kind: 'list',
          items: [
            'The balancer must forward UDP and route by connection ID. The QUIC-LB IETF draft lets servers encode their identity in the connection ID.',
            'Firewalls, security groups and network ACLs must allow UDP port 443, not only TCP port 443.',
            'QUIC encrypts most transport headers. Middleboxes and packet captures see less than with TCP.',
            'QUIC usually runs in user space. It can use more CPU per byte than kernel TCP with hardware offloads.',
          ],
        },
      ],
    },
    {
      id: '04.6.s5',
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
          text: 'Usually, a client first connects with TCP. The server advertises HTTP/3 with the {{term:alt-svc}} header. An HTTPS record in DNS can also advertise HTTP/3 before the first connection. Clients that cannot reach UDP 443 stay on HTTP/2, so the TCP listener must stay on.',
        },
        {
          kind: 'p',
          text: 'Managed support differs between providers and changes over time. Amazon CloudFront and the Google Cloud external Application Load Balancer accept HTTP/3 from clients and use TCP to the origin. Check the current documentation before you plan a rollout.',
        },
        {
          kind: 'ask',
          question: 'What happens if Alt-Svc advertises HTTP/3, but a firewall blocks UDP 443?',
          answer:
            'Clients try QUIC, get no answer, and fall back to TCP after a delay. Users get no gain, and some first requests get slower. The HTTP/3 share in the CDN logs stays near 0%.',
        },
      ],
    },
  ],
  worked: {
    title: 'Estimate the HTTP/3 gain for the mobile API',
    problem: [
      {
        kind: 'p',
        text: 'The RTT is 120 ms. 40% of requests open a new connection, today with TCP and TLS 1.3 and no early data. 25% of all requests are GETs that open a new connection on a resumed session. They are part of the 40%, and they can use 0-RTT. Estimate the mean latency gain per request, and decide for the edge and for the mesh.',
      },
    ],
    steps: [
      {
        text: 'Setup today on a new connection: TCP 1 RTT + TLS 1.3 1 RTT = 240 ms.',
        fade: 0,
      },
      {
        text: 'Setup with QUIC: 1 RTT = 120 ms. Saving: 120 ms on each request that opens a new connection.',
        fade: 1,
      },
      {
        text: 'Mean saving from the handshake: 40% × 120 ms = 48 ms per request.',
        fade: 1,
      },
      {
        text: 'Add 0-RTT for resumed GETs. They save one more RTT: 25% × 120 ms = 30 ms more. Total mean saving: about 78 ms per request. The p99 also improves, because a loss no longer stops all streams.',
        fade: 2,
      },
      {
        text: 'Mesh: RTT 0.3 ms and pooled connections. The setup saving is near 0, and QUIC costs more CPU per byte. Do not enable it there.',
        fade: 0,
      },
      {
        text: 'Fallback: clients that cannot use UDP stay on HTTP/2 and get no gain. Keep the TCP listener, and test the fallback time with UDP blocked.',
        fade: 0,
      },
    ],
    result:
      'Enable HTTP/3 at the CDN edge: about 78 ms mean gain and a better p99 under loss. Allow 0-RTT for GET only. Keep pooled HTTP/1.1 or HTTP/2 inside the mesh.',
  },
  failureModes: [
    {
      title: 'UDP 443 blocked',
      symptom: 'After the rollout, latency does not improve. Some first requests become slower.',
      signals:
        'CDN or edge logs show an HTTP/3 share near 0% after Alt-Svc goes live. The security group allows only `tcp/443`. Client connect-time metrics show a delay before the TCP fallback.',
      fix: 'Allow `udp/443` in security groups, network ACLs and firewalls. Measure the HTTP/3 share before and after the change.',
    },
    {
      title: 'Replay of a state change in 0-RTT',
      symptom: 'Duplicate actions, such as two delivery redirects or two orders, with arrival times a few milliseconds apart.',
      signals:
        'The access log includes `$ssl_early_data`. Two identical `POST /v1/parcels/77/redirect` lines arrive within 5 ms, both with `early=1`.',
      fix: 'Pass `Early-Data` to the service and return 425 for every method that is not safe. Or turn 0-RTT off.',
    },
    {
      title: 'Connections fail after a network change',
      symptom: 'Mobile clients get connection errors when they switch networks, or when the balancer adds or removes servers.',
      signals:
        'Servers log packets for unknown connection IDs and send stateless resets. Client error rates rise in the minutes after network changes.',
      fix: 'Use a balancer that routes QUIC by connection ID. Configure the servers to encode their identity in the IDs they issue.',
    },
  ],
  drill: {
    id: '04.6.d',
    type: 'defect',
    exercise: 'defect',
    prompt:
      'An agent wrote this nginx config to enable HTTP/3 for the tracking API. The API has GET and POST endpoints under `/v1/`. Mark the lines with defects.',
    artifact: {
      title: '/etc/nginx/conf.d/api.conf (agent output, nginx 1.30)',
      language: 'text',
      lines: [
        'server {',
        '    listen 443 ssl;',
        '    listen 443 quic reuseport;',
        '    http2 on;',
        '    server_name api.example.com;',
        '',
        '    ssl_certificate     /etc/nginx/tls/api.crt;',
        '    ssl_certificate_key /etc/nginx/tls/api.key;',
        '    ssl_protocols       TLSv1.2 TLSv1.3;',
        '    ssl_early_data      on;   # 0-RTT for faster mobile requests',
        '',
        '    add_header Alt-Svc \'h3=":8443"; ma=86400\' always;',
        '',
        '    location /v1/ {',
        '        proxy_pass http://tracking_api;',
        '        proxy_http_version 1.1;',
        '        proxy_set_header Connection "";',
        '    }',
        '}',
      ],
    },
    defects: [
      {
        lines: [10],
        title: '0-RTT is on for every method, with no replay protection',
        why: 'POST requests under `/v1/` can arrive in early data. An attacker can replay them, and the service repeats the action.',
        fix: 'Add `proxy_set_header Early-Data $ssl_early_data;` and return 425 in the service for non-safe methods. Or set `ssl_early_data off;`.',
      },
      {
        lines: [12],
        title: 'Alt-Svc advertises the wrong port',
        why: 'QUIC listens on UDP 443, but the header sends clients to port 8443. Clients try UDP 8443, fail, and stay on HTTP/2.',
        fix: "Advertise the port of the QUIC listener: `add_header Alt-Svc 'h3=\":443\"; ma=86400' always;`.",
      },
    ],
    decoys: [
      {
        lines: [2, 3],
        why: 'TCP and UDP listeners on the same port number are correct. `listen 443 ssl` serves HTTP/1.1 and HTTP/2, and `listen 443 quic` serves HTTP/3.',
      },
      {
        lines: [9],
        why: 'TLS 1.2 serves older TCP clients. QUIC uses TLS 1.3 only, and the list includes it, so the QUIC listener works.',
      },
      {
        lines: [16, 17],
        why: 'These lines enable connection reuse to the upstream. nginx 1.30 already uses these values by default, so the explicit lines are correct and harmless.',
      },
    ],
    explanation:
      'An HTTP/3 rollout has two common defects: replayable early data and a discovery path that does not match the listener. Also check the firewall, which this file does not show.',
  },
  retrieval: [
    {
      id: '04.6.r1',
      type: 'choice',
      exercise: 'tradeoff',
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
      id: '04.6.r2',
      type: 'numeric',
      exercise: 'estimate',
      prompt:
        'A public API has a 100 ms RTT to its clients. 30% of requests open a new connection with TCP and TLS 1.3. With HTTP/3 and no 0-RTT, what is the mean saving per request in milliseconds?',
      unit: 'ms',
      answer: 30,
      tolerance: { kind: 'abs', value: 3 },
      steps: [
        'Setup today: 2 RTT = 200 ms. Setup with QUIC: 1 RTT = 100 ms.',
        'Saving per new-connection request: 100 ms.',
        'Mean saving: 30% × 100 ms = 30 ms per request.',
      ],
      explanation: 'The handshake gain is one RTT multiplied by the share of requests on new connections.',
    },
    {
      id: '04.6.r3',
      type: 'choice',
      multiple: true,
      exercise: 'predict',
      prompt: 'The edge accepts 0-RTT early data. Which requests can it safely process from early data? Select all that apply.',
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
      id: '04.6.r4',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A phone moves from Wi-Fi to LTE during a QUIC connection. The UDP balancer in front of the servers hashes the source address and port. What happens?',
      options: [
        {
          id: 'a',
          text: 'The balancer can send the packets to a different server, which has no state for the connection. The connection fails.',
          correct: true,
          why: 'The source address and port changed, so the hash changes. Only routing by connection ID keeps the server.',
        },
        {
          id: 'b',
          text: 'The connection continues, because QUIC supports migration.',
          correct: false,
          why: 'Migration needs the packets to reach the same server. The balancer decides that, not QUIC.',
        },
        {
          id: 'c',
          text: 'The client always falls back to TCP.',
          correct: false,
          why: 'The client sees a failed connection first. It can open a new QUIC connection, which costs a handshake.',
        },
        {
          id: 'd',
          text: 'Nothing changes, because the destination address is the same.',
          correct: false,
          why: 'The hash includes the source address and port, and both changed.',
        },
      ],
      explanation: 'QUIC moves connection identity from the 4-tuple to the connection ID. The balancer must follow.',
    },
    {
      id: '04.6.r5',
      type: 'order',
      exercise: 'order',
      prompt: 'Put the steps of HTTP/3 discovery with Alt-Svc in order.',
      items: [
        { id: 'a', text: 'The client sends its first request over TCP, with HTTP/2.' },
        { id: 'b', text: 'The response includes `alt-svc: h3=":443"; ma=86400`.' },
        { id: 'c', text: 'The client stores the alternative for up to 86,400 s.' },
        { id: 'd', text: 'For a new connection, the client tries QUIC on UDP port 443.' },
        { id: 'e', text: 'If QUIC gets no answer, the client continues on the TCP connection.' },
      ],
      explanation: 'HTTP/3 depends on a working TCP path for discovery and fallback. Never remove the TCP listener.',
    },
    {
      id: '04.6.r6',
      type: 'written',
      exercise: 'spec',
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
    'HTTP/3 is enabled where RTT is high and connections are new, for example at the public edge.',
    'The TCP listener stays on, and the fallback is tested with UDP blocked.',
    'Security groups, network ACLs and firewalls allow `udp/443` where QUIC listens.',
    '`Alt-Svc` advertises the same port as the QUIC listener.',
    '0-RTT is off, or limited to safe methods. Non-safe early requests get 425.',
    'The balancer in front of QUIC servers forwards UDP and routes by connection ID.',
  ],
  glossary: ['quic', 'http3', 'connection-migration', 'quic-connection-id', 'alt-svc'],
};
