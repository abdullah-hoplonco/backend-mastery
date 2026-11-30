import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'hop',
    term: 'Hop',
    definition:
      'One program on the request path that receives a request and sends it on. Examples are a CDN edge, a load balancer, and an API gateway.',
  },
  {
    id: 'cdn',
    term: 'CDN (content delivery network)',
    definition:
      'A network of proxy servers in many cities. It ends client connections near the client, keeps cached responses, and forwards the other requests to the origin.',
    aws: 'Amazon CloudFront',
    gcp: 'Cloud CDN',
    azure: 'Azure Front Door',
  },
  {
    id: 'pop',
    term: 'POP (point of presence)',
    definition: 'One CDN site in one city. It has the edge servers that clients connect to. Each POP keeps its own cache.',
    aws: 'CloudFront edge location',
    gcp: 'Cloud CDN edge location',
    azure: 'Front Door edge location',
  },
  {
    id: 'origin-server',
    term: 'Origin',
    definition:
      'The server behind a CDN that has the real content. On an API path, the origin is usually the load balancer of your region.',
  },
  {
    id: 'load-balancer',
    term: 'Load balancer',
    definition: 'A proxy that spreads connections or requests over a set of healthy targets.',
    aws: 'Elastic Load Balancing (ALB, NLB)',
    gcp: 'Cloud Load Balancing',
    azure: 'Azure Load Balancer, Azure Application Gateway',
  },
  {
    id: 'api-gateway',
    term: 'API gateway',
    definition:
      'A reverse proxy that applies API rules to each request before it routes the request. Typical rules are authentication, rate limits, size limits, and routing by path.',
    aws: 'Amazon API Gateway',
    gcp: 'API Gateway, Apigee',
    azure: 'Azure API Management',
  },
  {
    id: 'x-forwarded-for',
    term: 'X-Forwarded-For',
    definition:
      'An HTTP request header. Each proxy appends the address that it received the connection from. Only the entries that your own proxies added are trustworthy.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd05-request-path',
    title: 'The request path of GET /api/orders/42',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'client', kind: 'client', label: 'Mobile client', sub: 'HTTP/3', col: 0, row: 0 },
      { id: 'dns', kind: 'external', label: 'DNS resolver', sub: 'cached by TTL', col: 1, row: 0 },
      { id: 'cdn', kind: 'cache', label: 'CDN edge', sub: 'POP, TLS 1.3', col: 0, row: 1 },
      { id: 'lb', kind: 'balancer', label: 'Load balancer', sub: 'ALB, 3 zones', col: 1, row: 1 },
      { id: 'gw', kind: 'balancer', label: 'API gateway', sub: 'Envoy', col: 2, row: 1 },
      { id: 'svc', kind: 'service', label: 'orders-api', sub: 'Node.js, 6 pods', col: 3, row: 1 },
      { id: 'db', kind: 'datastore', label: 'PostgreSQL 16', sub: 'primary', col: 3, row: 2 },
    ],
    edges: [
      { id: 'e-dns', from: 'client', to: 'dns', kind: 'sync', label: 'lookup' },
      { id: 'e-edge', from: 'client', to: 'cdn', kind: 'sync', label: 'HTTPS' },
      { id: 'e-origin', from: 'cdn', to: 'lb', kind: 'sync', label: 'origin request' },
      { id: 'e-lb', from: 'lb', to: 'gw', kind: 'sync', label: 'pick target' },
      { id: 'e-gw', from: 'gw', to: 'svc', kind: 'sync', label: 'route' },
      { id: 'e-sql', from: 'svc', to: 'db', kind: 'sync', label: 'SQL' },
    ],
    groups: [{ id: 'g-region', label: 'Region us-east-1', col: 1, row: 1, w: 3, h: 2 }],
    steps: [
      {
        caption:
          'The client asks the resolver for `api.shop.example`. On a cache hit this costs nothing. On a miss it costs 20 to 100 ms.',
        active: ['client', 'dns', 'e-dns'],
        packet: 'e-dns',
      },
      {
        caption:
          'The client opens TCP and TLS 1.3 to the nearest CDN edge and sends the request. A cache hit ends the path here.',
        active: ['client', 'cdn', 'e-edge'],
        packet: 'e-edge',
      },
      {
        caption: 'On a miss, the edge sends the request to the origin on a pooled connection. Here the origin is the load balancer.',
        active: ['cdn', 'lb', 'e-origin'],
        packet: 'e-origin',
      },
      {
        caption: 'The load balancer picks a healthy gateway instance. It sends the request on its own connection.',
        active: ['lb', 'gw', 'e-lb', 'g-region'],
        packet: 'e-lb',
      },
      {
        caption: 'The gateway checks the token and the rate limit. Then it routes the request by path to `orders-api`.',
        active: ['gw', 'svc', 'e-gw'],
        packet: 'e-gw',
      },
      {
        caption: 'The service runs the business logic. It sends SQL to PostgreSQL through its connection pool.',
        active: ['svc', 'db', 'e-sql'],
        packet: 'e-sql',
      },
      {
        caption:
          'The response goes back through the same hops in reverse order. Each hop adds its own time and writes its own log line.',
        active: ['client', 'cdn', 'lb', 'gw', 'svc', 'db', 'e-edge', 'e-origin', 'e-lb', 'e-gw', 'e-sql'],
      },
    ],
  },
  {
    id: 'd05-path-markers',
    title: 'Request path with unnamed hops',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'm-client', kind: 'client', label: 'Client', col: 0, row: 0 },
      { id: 'm-a', kind: 'external', label: 'Hop A', col: 1, row: 0 },
      { id: 'm-b', kind: 'cache', label: 'Hop B', col: 0, row: 1 },
      { id: 'm-c', kind: 'balancer', label: 'Hop C', col: 1, row: 1 },
      { id: 'm-d', kind: 'balancer', label: 'Hop D', col: 2, row: 1 },
      { id: 'm-e', kind: 'service', label: 'Hop E', col: 3, row: 1 },
      { id: 'm-f', kind: 'datastore', label: 'Hop F', col: 3, row: 2 },
    ],
    edges: [
      { id: 'm-e1', from: 'm-client', to: 'm-a', kind: 'sync' },
      { id: 'm-e2', from: 'm-client', to: 'm-b', kind: 'sync' },
      { id: 'm-e3', from: 'm-b', to: 'm-c', kind: 'sync' },
      { id: 'm-e4', from: 'm-c', to: 'm-d', kind: 'sync' },
      { id: 'm-e5', from: 'm-d', to: 'm-e', kind: 'sync' },
      { id: 'm-e6', from: 'm-e', to: 'm-f', kind: 'sync' },
    ],
  },
];

export const lesson: Lesson = {
  id: '05.1',
  title: 'DNS → CDN → load balancer → gateway → service → database',
  minutes: 20,
  objectives: [
    'Label each hop on a request-path diagram. Give its main function.',
    'Identify which hop writes an error status when a hop behind it fails.',
    'Find code that reads the client address from the wrong hop.',
  ],
  pretest: [
    {
      id: '05.1.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A Node.js service runs behind an AWS Application Load Balancer (ALB). The service logs `req.socket.remoteAddress` for each request. What address does the log show?',
      options: [
        {
          id: 'a',
          text: 'The private IP address of an ALB node.',
          correct: true,
          why: 'The ALB ends the TCP connection from the client and opens its own connection to the target. The socket peer of the service is the ALB node.',
        },
        {
          id: 'b',
          text: 'The public IP address of the client.',
          correct: false,
          why: 'This is the common mistake. The client connection ends at the ALB, so the client address reaches the service only in the `X-Forwarded-For` header.',
        },
        {
          id: 'c',
          text: 'The IP address of the DNS resolver that the client used.',
          correct: false,
          why: 'DNS is not on the data path. The resolver only gives the client an address, and it never forwards the request.',
        },
        {
          id: 'd',
          text: 'The loopback address `127.0.0.1`.',
          correct: false,
          why: 'Loopback appears only when a proxy runs on the same host as the service, such as a sidecar. An ALB is a separate network hop.',
        },
      ],
      explanation:
        'Each proxy hop ends the connection and opens a new one. The socket address is always the previous hop. The client address travels in headers.',
    },
    {
      id: '05.1.p2',
      type: 'order',
      exercise: 'order',
      prompt: 'A client sends its first request to `https://api.shop.example/api/orders/42`. Put the events in order.',
      items: [
        { id: 'a', text: 'The resolver changes `api.shop.example` into an IP address.' },
        { id: 'b', text: 'The client completes the TLS 1.3 handshake with the nearest CDN edge.' },
        { id: 'c', text: 'The CDN edge finds no cached copy and sends the request to the origin load balancer.' },
        { id: 'd', text: 'The load balancer sends the request to a healthy gateway instance.' },
        { id: 'e', text: 'The gateway validates the token and routes the request to `orders-api`.' },
        { id: 'f', text: '`orders-api` reads the order from PostgreSQL.' },
      ],
      explanation:
        'Name resolution comes before any connection. The CDN is the first hop that receives the request. The database is the last hop, and only the service talks to it.',
    },
    {
      id: '05.1.p3',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'The ALB returns 503 for every request. The service logs show no requests in the same minutes. Which cause fits these facts best?',
      options: [
        {
          id: 'a',
          text: 'The target group has no registered targets, so the ALB had no place to send the requests.',
          correct: true,
          why: 'The ALB writes 503 when no target is registered. The requests never reach the service, so the service logs are empty.',
        },
        {
          id: 'b',
          text: 'The service throws an exception on every request.',
          correct: false,
          why: 'An exception in the service gives 500 from the service, and the service logs it. Here the service logs nothing.',
        },
        {
          id: 'c',
          text: 'The database is down.',
          correct: false,
          why: 'A database failure happens behind the service. The service would receive the requests and log errors.',
        },
        {
          id: 'd',
          text: 'The DNS record for the API name has expired.',
          correct: false,
          why: 'If DNS fails, no request reaches the ALB at all, so the ALB cannot return 503.',
        },
      ],
      explanation:
        'A proxy writes 5xx codes for failures behind it. Empty logs at the next hop tell you that the request stopped at the proxy.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'The `orders-api` team gets a ticket: "Order pages are slow." The p99 latency of `GET /api/orders/{id}` is 1.8 s at the CDN. The service dashboard shows a p99 of 120 ms.',
    },
    {
      kind: 'p',
      text: 'Two engineers say that the database is slow. A third engineer says that the network is slow. Nobody can name every hop between the client and the database.',
    },
    {
      kind: 'p',
      text: 'You must find where most of the 1.8 s goes. First you must know the hops, what each hop does, and what each hop can see.',
    },
  ],
  segments: [
    {
      id: '05.1.s1',
      heading: 'Six hops for one request',
      blocks: [
        {
          kind: 'p',
          text: 'A request from a mobile client to a database crosses about six {{term:hop|hops}}. Each hop is a separate program with its own connections, timeouts, and logs. A hop can add latency, reject the request, or fail.',
        },
        {
          kind: 'diagram',
          diagramId: 'd05-request-path',
          caption: 'Step through the path. The region group holds the hops that you run yourself.',
        },
        {
          kind: 'list',
          ordered: true,
          items: [
            '{{term:recursive-resolver|DNS resolver}}: changes the API name into an IP address, before any connection opens.',
            '{{term:cdn|CDN}} edge: ends TLS near the client in a {{term:pop|POP}}, serves cached responses, and forwards misses to the {{term:origin-server|origin}}.',
            '{{term:load-balancer|Load balancer}}: spreads requests over healthy targets in your region.',
            '{{term:api-gateway|API gateway}}: checks tokens and rate limits, then routes by path to a service.',
            'Service: runs the business logic. It keeps no durable state, and it reaches the database through a {{term:connection-pool|connection pool}}.',
            'Database: keeps the durable data and enforces constraints.',
          ],
        },
        {
          kind: 'ask',
          question: 'Is DNS a hop on every request?',
          answer:
            'No. The client resolves the name once and keeps the answer for the {{term:dns-ttl|record TTL}}. DNS is on the path only on a cache miss. When DNS fails, no request reaches your servers, so your logs show nothing.',
        },
      ],
    },
    {
      id: '05.1.s2',
      heading: 'What each hop does and what it costs',
      blocks: [
        {
          kind: 'table',
          head: ['Hop', 'Main function', 'State it keeps', 'Typical added time'],
          rows: [
            ['DNS resolver', 'Name to IP address', 'Records, for the TTL', '0 ms cached; 20–100 ms on a miss'],
            ['CDN edge (POP)', 'TLS near the client, cache, origin protection', 'Cached responses', '1–5 ms, plus the client RTT to the edge'],
            ['Load balancer', 'Spread connections or requests over healthy targets', 'Target health, connection table', '0.1–2 ms'],
            ['API gateway', 'Authentication, rate limits, routing', 'Rate-limit counters, route table', '1–5 ms'],
            ['Service', 'Business logic', 'Nothing durable', '5–200 ms, depends on the work'],
            ['Database', 'Durable data, constraints, transactions', 'All durable state', '0.5–10 ms per indexed query'],
          ],
        },
        {
          kind: 'p',
          text: 'Only the database keeps durable state. All other hops can restart without data loss. That is why you can add copies of them to scale out.',
        },
        {
          kind: 'notice',
          level: 'note',
          text: 'The numbers are typical for one region on AWS, GCP, or Azure. Vendor and configuration change them. Measure your own path.',
        },
      ],
    },
    {
      id: '05.1.s3',
      heading: 'Each hop opens a new connection',
      blocks: [
        {
          kind: 'p',
          text: 'Most hops end the connection from the previous hop and open a new one to the next hop. The load balancer ends the TCP and TLS connection from the CDN. Then it sends the request on its own pooled connection to a gateway instance.',
        },
        {
          kind: 'table',
          head: ['Leg', 'Typical protocol', 'Connection reuse'],
          rows: [
            ['Client → CDN edge', 'HTTP/3 (QUIC) or HTTP/2 over TLS 1.3', 'One per client'],
            ['CDN edge → load balancer', 'HTTP/1.1 or HTTP/2 over TLS', 'Pooled, shared by many clients'],
            ['Load balancer → gateway', 'HTTP/1.1 or HTTP/2', 'Pooled'],
            ['Gateway → service', 'HTTP/1.1, HTTP/2, or gRPC', 'Pooled'],
            ['Service → database', 'PostgreSQL wire protocol', 'Connection pool, for example 20 per instance'],
          ],
        },
        {
          kind: 'p',
          text: 'Because of this, the next hop sees the address of the previous hop, not of the client. Each proxy appends the address it received the connection from to the {{term:x-forwarded-for}} header. The service must count the entries from the right and trust only the entries that its own proxies added.',
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'The client can send its own `X-Forwarded-For` header with any value. If the code trusts the first entry, an attacker chooses the address that rate limits, audit logs, and allow lists use.',
        },
        {
          kind: 'ask',
          question:
            'The proxies are CDN, ALB, and gateway. The service receives `X-Forwarded-For: 1.2.3.4, 198.51.100.24, 130.176.9.13, 10.0.4.12`. Which entry is the real client?',
          answer:
            'Count from the right. The gateway added `10.0.4.12`, the ALB node. The ALB added `130.176.9.13`, the CDN edge. The CDN added `198.51.100.24`, the real client. The client itself sent `1.2.3.4`, so that entry is not trustworthy.',
        },
      ],
    },
    {
      id: '05.1.s4',
      heading: 'Which hop writes the error',
      blocks: [
        {
          kind: 'p',
          text: 'The hop that sends an error status is often not the hop that failed. A proxy writes 502, 503, or 504 when the hop behind it fails. To find the failed hop, find the hop that wrote the status, then look one hop further in.',
        },
        {
          kind: 'table',
          head: ['Status', 'Written by', 'Usual meaning (AWS ALB terms)'],
          rows: [
            ['502', 'Load balancer or gateway', 'The target closed the connection or sent a response that is not valid'],
            ['503', 'Load balancer or gateway', 'No registered targets (ALB); no healthy targets (most proxies)'],
            ['504', 'CDN, load balancer, or gateway', 'The target did not respond before the timeout'],
            ['460', 'ALB only (log, not sent)', 'The client closed the connection before the ALB answered'],
            ['500', 'Service', 'The service code failed, for example on a database error'],
            ['NXDOMAIN, SERVFAIL', 'DNS resolver', 'No answer for the name; no request is sent at all'],
          ],
        },
        {
          kind: 'ask',
          question: 'The CDN returns 504 for `/api/orders/42`. The ALB access log has no line for the request. Where is the fault?',
          answer:
            'On the leg between the CDN and the ALB. The CDN could not open a connection to the ALB before its timeout. Check the ALB security group and the origin DNS name. On CloudFront, a certificate problem on this leg gives 502, not 504.',
        },
      ],
    },
  ],
  worked: {
    title: 'Find the largest part of a first request',
    problem: [
      {
        kind: 'p',
        text: 'A client in Paris sends its first request to `https://api.shop.example/api/orders/42`. The service runs in `us-east-1`. The resolver has the DNS answer in its cache. The edge has no cached copy. Calculate the time to the first response byte, and find the largest part.',
      },
      {
        kind: 'table',
        head: ['Part of the path', 'Value'],
        rows: [
          ['Client ↔ Paris edge, {{term:round-trip-time|round-trip time (RTT)}}', '10 ms'],
          ['Paris edge ↔ us-east-1, RTT, warm pooled connection', '80 ms'],
          ['ALB', '1 ms'],
          ['Gateway', '2 ms'],
          ['Service, own work', '15 ms'],
          ['Database: 2 queries in sequence', '2 ms each'],
        ],
      },
    ],
    steps: [
      { text: 'DNS: the resolver has the answer in its cache. Cost: 0 ms.', fade: 0 },
      { text: 'Connection to the edge: TCP costs 1 RTT, and TLS 1.3 costs 1 more RTT. Cost: 2 × 10 ms = 20 ms.', fade: 0 },
      { text: 'Request and first response byte between client and edge: 1 RTT. Cost: 10 ms.', fade: 1 },
      {
        text: 'Cache miss: the edge forwards the request to the origin on a pooled connection. No new handshake is necessary. Cost: 1 RTT of 80 ms.',
        fade: 1,
      },
      { text: 'Inside the region: ALB 1 ms + gateway 2 ms + service 15 ms + database 2 × 2 ms = 22 ms.', fade: 0 },
      { text: 'Total: 0 + 20 + 10 + 80 + 22 = 132 ms. The edge-to-origin leg is 80 ms, the largest single part.', fade: 2 },
      {
        text: 'Decision: a cache hit removes the 80 ms leg. A region near the users also removes it. The database is only 4 ms of 132 ms.',
        fade: 2,
      },
    ],
    result:
      'About 132 ms to the first byte. The cross-region leg is the largest part, so work on the database does not help this path.',
  },
  failureModes: [
    {
      title: 'Load balancer returns 503 and the service has no logs',
      symptom: 'Every request gets 503 from the load balancer. The service logs show no requests at all.',
      signals:
        'The ALB metric `HTTPCode_ELB_5XX_Count` rises. The access log lines show `503`, target `-`, and processing times of `-1`. A deploy registered the new targets in a different target group, so this group is empty.',
      fix: 'Make the deploy pipeline wait until new targets are registered and healthy before it removes old targets. Alert when `HealthyHostCount` is below the minimum.',
    },
    {
      title: 'The rate limiter blocks many users at once',
      symptom: 'After a move behind a CDN, many users get 429 at the same time. The traffic per user did not change.',
      signals:
        'The gateway log shows the same few addresses for all requests, such as `client_ip=130.176.9.13`. These are CDN edge addresses. The limiter puts thousands of users in one bucket.',
      fix: 'Key the limit on the real client address from the trusted `X-Forwarded-For` entry, or on the user or API key. Configure the number of trusted proxy hops.',
    },
    {
      title: 'A CDN error hides the origin problem',
      symptom: 'Clients get 504 from the CDN. The service p99 latency and error rate are normal.',
      signals:
        'The CDN log shows status 504 with result type `Error`. The ALB log has no line for those requests. A security group change dropped the CDN address ranges at the origin.',
      fix: 'Compare the request count at the CDN and at the ALB for the same minute. A gap means that the leg between them fails. Keep the origin firewall rule in code, based on the CDN managed prefix list.',
    },
  ],
  drill: {
    id: '05.1.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt:
      'An agent wrote this request-path note for `orders-api`. The CDN is CloudFront, the load balancer is an ALB, and the gateway is Envoy. Mark the lines with defects.',
    artifact: {
      title: 'docs/orders-api-request-path.md (agent draft)',
      language: 'markdown',
      lines: [
        '# orders-api: request path',
        '',
        '## Hops',
        '1. DNS: `api.shop.example` is a CNAME to the CDN. TTL 300 s.',
        '2. CDN: ends TLS 1.3 and HTTP/3. Forwards `/api/*` to the origin. No caching for `/api/*`.',
        '3. ALB in 3 zones: forwards to the gateway target group on port 8443.',
        '4. Gateway (Envoy, 4 replicas): JWT check, rate limit per client IP, routes by path.',
        '5. orders-api (Node.js, 6 pods): business logic.',
        '6. PostgreSQL 16 on RDS, Multi-AZ, one primary.',
        '',
        '## Client identity',
        '- The gateway takes the client IP from the first entry of `X-Forwarded-For`.',
        '- orders-api writes `req.socket.remoteAddress` to the audit log as `client_ip`.',
        '',
        '## Origin access',
        '- The ALB security group allows `0.0.0.0/0` on port 443, so the CDN can reach it.',
        '',
        '## Errors',
        '- If PostgreSQL is not reachable, orders-api returns 503 with `Retry-After: 5`.',
      ],
    },
    defects: [
      {
        lines: [12],
        title: 'The gateway trusts the first `X-Forwarded-For` entry',
        why: 'The client controls the first entry. An attacker sends a new random value on each request and gets a new rate-limit bucket each time.',
        fix: 'Count from the right. With the CDN and the ALB in front, use the entry that the CDN added. In Envoy, set `use_remote_address: true` and `xff_num_trusted_hops: 2`.',
      },
      {
        lines: [13],
        title: 'The audit log records the proxy address, not the client',
        why: 'The socket peer of `orders-api` is the gateway pod. Every audit line gets the same internal address, so the audit log cannot show who sent a request.',
        fix: 'Log the client address that the gateway resolved from the trusted `X-Forwarded-For` entry. Pass it in a header that the gateway sets and overwrites.',
      },
      {
        lines: [16],
        title: 'The origin is open to the whole internet',
        why: 'Anybody can send requests to the ALB and skip the CDN. That skips the CDN rate limits and firewall rules, and it lets attackers forge `X-Forwarded-For` entries.',
        fix: 'Allow only the CloudFront origin-facing managed prefix list on port 443. Also check a secret header that the CDN adds to each origin request.',
      },
    ],
    decoys: [
      { lines: [4], why: 'A CNAME to the CDN with a 300 s TTL is a normal setup. The TTL is short enough for a planned change.' },
      {
        lines: [19],
        why: 'A dependency outage is temporary, so 503 with `Retry-After` is the correct contract. It tells clients to retry later.',
      },
    ],
    explanation:
      'Two defects come from one fact: each hop ends the connection, so the client address exists only in headers. The third defect lets traffic skip the CDN. All three pass a quick read because each line looks like normal setup.',
  },
  retrieval: [
    {
      id: '05.1.r1',
      type: 'match',
      exercise: 'label',
      proofs: ['a'],
      diagramId: 'd05-path-markers',
      prompt: 'The diagram shows a request path with unnamed hops. Match each hop to its main function.',
      pairs: [
        { id: 'a', left: 'Hop A', right: 'Changes the name into an IP address' },
        { id: 'b', left: 'Hop B', right: 'Ends TLS near the client and serves cached responses' },
        { id: 'c', left: 'Hop C', right: 'Spreads requests over healthy targets' },
        { id: 'd', left: 'Hop D', right: 'Checks tokens and rate limits, then routes by path' },
        { id: 'e', left: 'Hop E', right: 'Runs the business logic' },
        { id: 'f', left: 'Hop F', right: 'Keeps the durable data' },
      ],
      explanation:
        'The order is DNS, CDN edge, load balancer, API gateway, service, database. Only the database keeps durable state, and DNS is off the data path.',
    },
    {
      id: '05.1.r2',
      type: 'choice',
      exercise: 'recall',
      proofs: ['a'],
      prompt: 'An AWS ALB returns 504 for 2% of requests. What does this status tell you?',
      options: [
        {
          id: 'a',
          text: 'The target did not respond before the ALB timeout, or the ALB could not connect to it in time.',
          correct: true,
          why: 'The ALB writes 504 when the connection to the target or the response from the target takes too long. The slow part is at the target or behind it.',
        },
        {
          id: 'b',
          text: 'The target group has no healthy or registered targets.',
          correct: false,
          why: 'That condition gives 503, not 504. If you confuse the two, you examine target health instead of latency.',
        },
        {
          id: 'c',
          text: 'The service code threw an exception.',
          correct: false,
          why: 'An exception gives a 500 that the service writes and the ALB passes on. The ALB itself does not write 504 for it.',
        },
        {
          id: 'd',
          text: 'The client closed the connection too early.',
          correct: false,
          why: 'The ALB logs that case as 460. It is a client-side event, not a target timeout.',
        },
      ],
      explanation:
        'Read a 5xx code together with the hop that wrote it. A 504 from a proxy points at the time spent behind that proxy.',
    },
    {
      id: '05.1.r3',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'Requests pass a CDN and then an ALB. Both append to `X-Forwarded-For`. The service receives `X-Forwarded-For: 203.0.113.9, 198.51.100.24, 130.176.9.13`. Which address is the real client?',
      options: [
        {
          id: 'a',
          text: '`198.51.100.24`',
          correct: true,
          why: 'The ALB appended `130.176.9.13`, the CDN edge. The CDN appended `198.51.100.24`, the address that connected to it. That is the client.',
        },
        {
          id: 'b',
          text: '`203.0.113.9`',
          correct: false,
          why: 'The client sent this entry itself, so it can be any value. Code that takes the first entry is open to spoofing.',
        },
        {
          id: 'c',
          text: '`130.176.9.13`',
          correct: false,
          why: 'This is the CDN edge that connected to the ALB. Using it puts all users of one POP in one bucket.',
        },
        {
          id: 'd',
          text: 'The header cannot identify the client, so use the socket address.',
          correct: false,
          why: 'The socket address is the ALB node. The header is reliable when you count only the entries that your own proxies added.',
        },
      ],
      explanation:
        'Count from the right, one entry per trusted proxy. Two trusted proxies means the second entry from the right is the client.',
    },
    {
      id: '05.1.r4',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'A client is 20 ms RTT from its CDN edge. The edge is 90 ms RTT from the origin, on a warm pooled connection. The origin needs 30 ms. Estimate the time to the first response byte for a first request with a cache miss. TCP and TLS 1.3 are new.',
      unit: 'ms',
      answer: 180,
      tolerance: { kind: 'abs', value: 15 },
      steps: [
        'TCP handshake to the edge: 1 RTT = 20 ms.',
        'TLS 1.3 handshake: 1 RTT = 20 ms.',
        'Request and response between client and edge: 1 RTT = 20 ms.',
        'Edge to origin on the pooled connection: 1 RTT = 90 ms, plus 30 ms of origin work.',
        'Total: 20 + 20 + 20 + 90 + 30 = 180 ms.',
      ],
      explanation:
        'The pooled connection behind the edge removes handshakes on the long leg. The long leg still costs one full RTT on every miss.',
    },
    {
      id: '05.1.r5',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'For 10 minutes, a large public resolver returns SERVFAIL for your API name. What do your server dashboards show in that time?',
      options: [
        {
          id: 'a',
          text: 'The request rate drops, and the 5xx rate does not rise.',
          correct: true,
          why: 'Clients of that resolver cannot get an address, so their requests never start. Your servers see less traffic, not more errors.',
        },
        {
          id: 'b',
          text: 'The ALB 5xx rate rises sharply.',
          correct: false,
          why: 'The ALB never receives the failed requests. An alert on 5xx alone stays silent in a DNS outage.',
        },
        {
          id: 'c',
          text: 'The gateway returns 504 for those clients.',
          correct: false,
          why: 'No request reaches the gateway, so it cannot answer with any status.',
        },
        {
          id: 'd',
          text: 'Nothing changes, because the CDN keeps its own copy of the DNS answer.',
          correct: false,
          why: 'The CDN cannot help a client that has no address for the CDN itself. Resolution happens before the first hop.',
        },
      ],
      explanation:
        'A failure before the first hop shows as missing traffic. Alert on a drop in request rate as well as on errors.',
    },
  ],
  checklist: [
    'The design names every hop from the client to the data store, and the main function of each.',
    'The code reads the client address from `X-Forwarded-For` with a fixed count of trusted proxies, never from the first entry.',
    'The origin accepts traffic only from the CDN, for example with the CDN managed prefix list and a secret header.',
    'Each hop writes an access log with a shared request ID, so you can compare counts between hops.',
    'The error design says which hop writes each 5xx status and what it means.',
  ],
  glossary: ['hop', 'cdn', 'pop', 'origin-server', 'load-balancer', 'api-gateway', 'x-forwarded-for'],
};
