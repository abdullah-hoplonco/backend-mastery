import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'reverse-proxy',
    term: 'Reverse proxy',
    definition:
      'A server that accepts client connections and forwards each request to an upstream server. The client sees one address and does not know the upstream servers.',
    aws: 'Application Load Balancer, Amazon API Gateway',
    gcp: 'Application Load Balancer',
    azure: 'Azure Application Gateway',
  },
  {
    id: 'local-rate-limit',
    term: 'Local rate limit',
    definition:
      'A rate limit that each proxy instance counts in its own memory. With N instances, the real limit is up to N times the configured limit.',
  },
  {
    id: 'global-rate-limit',
    term: 'Global rate limit',
    definition:
      'A rate limit that all proxy instances count in one shared store, such as Redis. All instances see the same count, at the cost of one network call per request.',
    aws: 'API Gateway usage plans, AWS WAF rate-based rules',
    gcp: 'Cloud Armor rate limiting',
    azure: 'API Management rate-limit-by-key policy',
  },
  {
    id: 'defense-in-depth',
    term: 'Defense in depth',
    definition:
      'A design rule: more than one layer checks the same security property. When one layer is skipped or fails, the next layer still blocks the request.',
  },
  {
    id: 'trust-boundary',
    term: 'Trust boundary',
    definition:
      'A point on a path where a request or data comes from a source with less trust. The hop behind the boundary must check identity and input itself.',
  },
  {
    id: 'response-flag',
    term: 'Response flag (Envoy)',
    definition:
      'A short code in the Envoy access log that says why Envoy ended a request. Examples: `UH` means no healthy upstream, and `UT` means an upstream timeout.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd05-gateway-chain',
    title: 'The filter chain of an API gateway',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'cl', kind: 'client', label: 'Client', sub: 'bearer token', col: 0, row: 0 },
      { id: 'au', kind: 'process', label: 'Authn filter', sub: 'JWT check', col: 1, row: 0 },
      { id: 'rl', kind: 'process', label: 'Rate limit', sub: 'per API key', col: 2, row: 0 },
      { id: 'rt', kind: 'process', label: 'Router', sub: 'by path', col: 3, row: 0 },
      { id: 'jw', kind: 'external', label: 'IdP keys', sub: 'JWKS, cached', col: 1, row: 1 },
      { id: 'rd', kind: 'cache', label: 'Redis', sub: 'shared counters', col: 2, row: 1 },
      { id: 'os', kind: 'service', label: 'orders', sub: 'owner check', col: 3, row: 1 },
      { id: 'rs', kind: 'service', label: 'returns', sub: 'refund rules', col: 2, row: 2 },
    ],
    edges: [
      { id: 'e1', from: 'cl', to: 'au', kind: 'sync', label: 'request' },
      { id: 'e2', from: 'au', to: 'rl', kind: 'sync' },
      { id: 'e3', from: 'rl', to: 'rt', kind: 'sync' },
      { id: 'k1', from: 'au', to: 'jw', kind: 'link', label: 'keys' },
      { id: 'k2', from: 'rl', to: 'rd', kind: 'sync', label: 'INCR' },
      { id: 'r1', from: 'rt', to: 'os', kind: 'sync', label: '/api/orders' },
      { id: 'r2', from: 'rt', to: 'rs', kind: 'sync', label: '/api/returns' },
    ],
    groups: [{ id: 'g-gw', label: 'API gateway', col: 1, row: 0, w: 3, h: 1 }],
    steps: [
      { caption: 'The request arrives with a bearer token. TLS ends at the gateway.', active: ['cl', 'au', 'e1', 'g-gw'], packet: 'e1' },
      {
        caption: 'The authn filter checks the signature with cached keys, then the expiry and the audience. A bad token gets 401 here.',
        active: ['au', 'jw', 'k1'],
      },
      {
        caption: 'The rate-limit filter adds one to a shared counter in Redis. Over the limit, the client gets 429 here.',
        active: ['au', 'rl', 'rd', 'e2', 'k2'],
        packet: 'k2',
      },
      {
        caption: 'The router picks the upstream by path. The gateway knows nothing about orders or refunds.',
        active: ['rl', 'rt', 'os', 'e3', 'r1'],
        packet: 'r1',
      },
      {
        caption: 'The orders service loads the order and checks that the caller owns it. Only the service has this data.',
        active: ['os'],
      },
    ],
  },
  {
    id: 'd05-trust-boundaries',
    title: 'Trust boundaries on the orders path',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'cl', kind: 'client', label: 'Internet client', sub: 'untrusted', col: 0, row: 0 },
      { id: 'cdn', kind: 'cache', label: 'CDN edge', sub: 'TLS, WAF', col: 1, row: 0 },
      { id: 'alb', kind: 'balancer', label: 'ALB', sub: 'origin', col: 2, row: 0 },
      { id: 'gw', kind: 'balancer', label: 'API gateway', sub: 'token, limits', col: 3, row: 0 },
      { id: 'job', kind: 'process', label: 'Batch job', sub: 'in the cluster', col: 2, row: 1 },
      { id: 'svc', kind: 'service', label: 'orders', sub: 'owner, fields', col: 3, row: 1 },
      { id: 'db', kind: 'datastore', label: 'PostgreSQL', sub: 'parameters', col: 3, row: 2 },
    ],
    edges: [
      { id: 'b1', from: 'cl', to: 'cdn', kind: 'sync', label: 'HTTPS' },
      { id: 'b2', from: 'cdn', to: 'alb', kind: 'sync', label: 'origin req' },
      { id: 'b3', from: 'alb', to: 'gw', kind: 'sync' },
      { id: 'b4', from: 'gw', to: 'svc', kind: 'sync', label: 'token + body' },
      { id: 'b5', from: 'job', to: 'svc', kind: 'sync', label: 'direct call' },
      { id: 'b6', from: 'svc', to: 'db', kind: 'sync', label: 'SQL' },
    ],
    groups: [{ id: 'g-vpc', label: 'VPC', col: 2, row: 0, w: 2, h: 3 }],
    steps: [
      {
        caption: 'Boundary 1: the internet meets the edge. Every byte is untrusted. The edge ends TLS and applies size limits and firewall rules.',
        active: ['cl', 'cdn', 'b1'],
        packet: 'b1',
      },
      {
        caption: 'Boundary 2: the origin. Only the CDN may call the ALB. A managed prefix list and a secret header prove the source.',
        active: ['cdn', 'alb', 'b2', 'g-vpc'],
        packet: 'b2',
      },
      {
        caption: 'Boundary 3: the gateway checks the token, removes client identity headers, and limits the size and the rate.',
        active: ['alb', 'gw', 'b3'],
        packet: 'b3',
      },
      {
        caption: 'Boundary 4: the service. A batch job can call it without the gateway, so the service verifies the token and validates each field.',
        active: ['gw', 'job', 'svc', 'b4', 'b5'],
        packet: 'b5',
      },
      {
        caption: 'Boundary 5: the database. The service sends input values as query parameters, never as SQL text built from strings.',
        active: ['svc', 'db', 'b6'],
        packet: 'b6',
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '05.4',
  title: 'API gateways, reverse proxies, and trust boundaries',
  minutes: 24,
  objectives: [
    'Assign concerns to the gateway or the service, and mark the trust boundaries where a hop must check identity and input.',
    'Predict the real limit of a rate limit that each gateway instance counts locally.',
    'Find a gateway route or header rule that lets a caller skip authentication.',
  ],
  pretest: [
    {
      id: '05.4.p1',
      type: 'choice',
      exercise: 'predict',
      prompt: 'A rule says: a customer can read only their own orders. Where must this check run?',
      options: [
        {
          id: 'a',
          text: 'In the orders service, after it loads the order and compares the owner with the caller.',
          correct: true,
          why: 'Only the service has the order row and its owner. The check needs data, so it belongs where the data is.',
        },
        {
          id: 'b',
          text: 'In the gateway, by a comparison of the token subject with the order ID in the path.',
          correct: false,
          why: 'The path has the order ID, not the owner. The gateway cannot know who owns order 42 without a call to the data.',
        },
        {
          id: 'c',
          text: 'In the CDN, with a rule per customer.',
          correct: false,
          why: 'The CDN knows even less than the gateway. It also must not store personal responses.',
        },
        {
          id: 'd',
          text: 'In the mobile app, which shows only the orders of the user.',
          correct: false,
          why: 'The client is under the control of the caller. Any check there is skipped by a direct API call.',
        },
      ],
      explanation:
        'A gateway decides with request metadata. A service decides with business data. Object ownership is business data.',
    },
    {
      id: '05.4.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A gateway runs 5 replicas behind a load balancer. Each replica counts a limit of 100 requests per minute per API key in its own memory. A client spreads its requests evenly over the replicas. About how many requests per minute pass?',
      options: [
        {
          id: 'a',
          text: 'About 500.',
          correct: true,
          why: 'Each replica allows 100 for the key, and the requests are spread over 5 replicas. The real limit is 5 × 100.',
        },
        {
          id: 'b',
          text: 'About 100.',
          correct: false,
          why: 'That is true only for a shared counter. Local counters do not see the requests on the other replicas.',
        },
        {
          id: 'c',
          text: 'About 20.',
          correct: false,
          why: 'This divides the limit instead of multiplying it. No replica knows the other replicas exist.',
        },
        {
          id: 'd',
          text: 'No limit, because local counters reset on every request.',
          correct: false,
          why: 'Local counters keep their count for the window. They work, but only per replica.',
        },
      ],
      explanation: 'A local limit multiplies by the number of replicas. With autoscaling, the real limit changes all day.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'The shop runs a Kong API gateway in front of 14 services. Two agent pull requests wait for your review.',
    },
    {
      kind: 'p',
      text: 'The first adds a Lua function to the gateway that computes loyalty discounts from the cart total. The second removes token checks from the `orders` service, with the comment "the gateway already checks tokens".',
    },
    {
      kind: 'p',
      text: 'Last month a batch job called `orders` directly inside the cluster, with no gateway in between. You must decide what the gateway does, what the service does, and what both do.',
    },
  ],
  segments: [
    {
      id: '05.4.s1',
      heading: 'Reverse proxy and API gateway',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:reverse-proxy|reverse proxy}} accepts client connections and forwards requests to {{term:upstream}} servers. The client sees one address and does not know the upstream servers. Common reverse proxies are nginx, HAProxy, and Envoy.',
        },
        {
          kind: 'p',
          text: 'An {{term:api-gateway|API gateway}} is a reverse proxy with API rules. It runs a chain of filters on each request: authentication, rate limits, size limits, then routing. A filter can stop the request and answer at once, for example with 401 or 429.',
        },
        { kind: 'diagram', diagramId: 'd05-gateway-chain', caption: 'Step through one request. Each filter can end the request early.' },
        {
          kind: 'ask',
          question: 'Why does the order of the filters matter?',
          answer:
            'Cheap checks that reject the most traffic go first. Authentication before the rate limit lets the limit use the user ID from the token. A size limit before the body is read stops large uploads before they use memory.',
        },
      ],
    },
    {
      id: '05.4.s2',
      heading: 'The placement rule',
      blocks: [
        {
          kind: 'p',
          text: 'Put a concern in the gateway when it needs only the request itself: the token, the path, the headers, or the size. Put it in the service when it needs business data or business rules. The gateway does not know who owns order 42.',
        },
        {
          kind: 'table',
          head: ['Concern', 'Place', 'Reason'],
          rows: [
            ['TLS termination', 'Gateway', 'The same for all routes'],
            ['Token validation: signature, expiry, audience', 'Gateway and service', 'The gateway rejects early; the service must not trust the network'],
            ['Scope check, such as `orders:read`', 'Gateway', 'Needs only the token and the route'],
            ['Rate limits and quotas per API key', 'Gateway', 'Needs only the key and a shared counter'],
            ['Request size limit', 'Gateway', 'Stops large bodies before they reach service memory'],
            ['Ownership: can user 7 read order 42?', 'Service', 'Needs the order row'],
            ['Discount, price, and stock rules', 'Service', 'Business logic that needs data, tests, and an owner'],
            ['Validation of business fields', 'Service', 'Only the service knows the valid values'],
          ],
        },
        {
          kind: 'ask',
          question: 'Why not put the discount rule in the gateway, if it is only ten lines of Lua?',
          answer:
            'The gateway is shared by 14 services. A bug or a slow script there affects every route. The rule also needs tests, versions, and data that live with the pricing service. The gateway team would own business logic that they do not know.',
        },
      ],
    },
    {
      id: '05.4.s3',
      heading: 'Trust boundaries: where a hop must check',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:trust-boundary|trust boundary}} is a point where a request or data comes from a source with less trust. At each boundary, the hop behind it checks identity and input itself. It must not depend on a check that an earlier hop possibly did.',
        },
        { kind: 'diagram', diagramId: 'd05-trust-boundaries', caption: 'Step through the five boundaries on the orders path.' },
        {
          kind: 'table',
          head: ['Boundary', 'Check identity', 'Check input'],
          rows: [
            ['Internet → CDN edge', 'None yet; TLS only', 'Size limits, firewall rules'],
            ['CDN edge → origin', 'The caller is your CDN: prefix list and secret header', 'Remove headers that only your proxies may set'],
            ['ALB → gateway', 'Token signature, expiry, audience, scope', 'Body size, content type, rate per key'],
            ['Gateway or batch job → service', 'Verify the token again; ownership with business data', 'Schema and business rules for every field'],
            ['Service → database', 'A database role with least privilege', 'Query parameters, never SQL built from strings'],
          ],
        },
        {
          kind: 'p',
          text: 'After the gateway validates a token, it often passes the identity in a header such as `X-User-Id`. The service can trust that header only if no other caller can set it. This is {{term:defense-in-depth|defense in depth}}: the gateway rejects most bad traffic early, and the service stays correct for traffic from other sources.',
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'Internal callers, batch jobs, and a misconfigured route can reach the service without the gateway. If the service trusts a plain `X-User-Id` header, any of them can act as any user. Pass the signed token, and verify it in the service.',
        },
        {
          kind: 'ask',
          question: 'The VPC has a security group that allows only the gateway and the batch job to reach `orders`. Is the service then inside the trust boundary of the gateway?',
          answer:
            'No. The batch job is a second entry point with its own code and credentials. A bug or a stolen credential there reaches `orders` with no gateway check. The network rule decreases the callers, but the service must still verify the token and the input.',
        },
      ],
    },
    {
      id: '05.4.s4',
      heading: 'Rate limits: local and global',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:rate-limit|rate limit}} caps the requests of a caller in a time window. When each gateway replica counts in its own memory, it is a {{term:local-rate-limit|local rate limit}}. It is fast, but the real limit becomes the configured limit × the number of replicas.',
        },
        {
          kind: 'p',
          text: 'A {{term:global-rate-limit|global rate limit}} keeps the counter in a shared store, such as Redis. Every replica sees the same count. The cost is one network call per request, about 0.5 to 1 ms in the same zone, and a new dependency that can fail.',
        },
        {
          kind: 'table',
          head: ['Type', 'Real limit: 6 replicas, limit 100/min', 'Extra latency', 'If the store fails'],
          rows: [
            ['Local', 'Up to 600/min', 'None', 'Not applicable'],
            ['Global (Redis)', '100/min', 'About 1 ms per request', 'You choose: allow all (fail open) or reject all (fail closed)'],
          ],
        },
        {
          kind: 'ask',
          question: 'The gateway autoscales from 3 to 12 replicas at peak. What happens to a local limit of 100 per minute?',
          answer:
            'The real limit moves from 300 to 1,200 per minute. The abuse protection is weakest at peak, when it matters most.',
        },
      ],
    },
    {
      id: '05.4.s5',
      heading: 'The gateway is a shared failure point',
      blocks: [
        {
          kind: 'p',
          text: 'Every request crosses the gateway. One bad route or filter change can break all 14 services at once. Treat gateway config as code: review it, test it in CI, and roll it out in steps.',
        },
        {
          kind: 'p',
          text: 'The gateway log tells you if the gateway itself ended the request. Envoy-based gateways write a {{term:response-flag|response flag}} in each access log line. A flag of `-` means that the upstream answered.',
        },
        {
          kind: 'table',
          head: ['Envoy flag', 'Meaning', 'Typical status'],
          rows: [
            ['`NR`', 'No route matches the request', '404'],
            ['`UH`', 'No healthy upstream host', '503'],
            ['`UF`', 'Upstream connection failure', '503'],
            ['`UT`', 'Upstream request timeout', '504'],
            ['`URX`', 'Retry or connect attempt limit reached', '503'],
            ['`RL`', 'Rate limited by a rate-limit filter', '429'],
          ],
        },
        {
          kind: 'artifact',
          artifact: {
            title: 'Envoy access log, default format',
            language: 'log',
            lines: [
              '[2026-11-30T10:04:01.512Z] "GET /api/orders/42 HTTP/2" 404 NR 0 0 0 - "198.51.100.24" "okhttp/4.12.0" "5f1c9a7e-2b4d-4c1e-9e0a-6b8f3d2a1c77" "api.shop.example" "-"',
              '[2026-11-30T10:04:01.530Z] "GET /api/cart HTTP/2" 503 UH 0 19 0 - "198.51.100.31" "okhttp/4.12.0" "0b7d3e21-94c6-4f0e-a2d8-1e5f7c9b3a40" "api.shop.example" "-"',
            ],
          },
        },
      ],
    },
  ],
  worked: {
    title: 'Place seven concerns for a new returns API',
    problem: [
      {
        kind: 'p',
        text: 'An agent spec for `POST /api/returns` lists seven concerns. Place each concern in the gateway, in the service, or in both. Give the reason.',
      },
      {
        kind: 'list',
        ordered: true,
        items: [
          'Validate the JWT signature and expiry.',
          'Check that the order belongs to the caller.',
          'Limit each user to 20 requests per minute.',
          'Reject request bodies above 1 MB.',
          'Compute the refund amount.',
          'Map the field names of API v1 to the v2 model.',
          'Add `X-Request-Id` and `traceparent` when they are missing.',
        ],
      },
    ],
    steps: [
      {
        text: 'Concern 1, token validation: both. The gateway rejects bad tokens early. The service verifies again, because internal callers can skip the gateway.',
        fade: 0,
      },
      { text: 'Concern 2, ownership: service. Only the service can read the owner of the order.', fade: 1 },
      { text: 'Concern 3, rate limit: gateway, with a global counter. The rule needs only the user ID from the token.', fade: 0 },
      { text: 'Concern 4, size limit: gateway. It stops large bodies before they reach service memory.', fade: 1 },
      { text: 'Concern 5, refund amount: service. It needs the order, the price history, and the return policy.', fade: 2 },
      {
        text: 'Concern 6, field mapping: service, or an adapter that the service team owns. The mapping changes with the business model, so it needs the same tests.',
        fade: 2,
      },
      { text: 'Concern 7, correlation IDs: gateway. Correlation must start at the first hop that you control.', fade: 0 },
    ],
    result:
      'The gateway owns rate limits, size limits, and correlation IDs. The service owns ownership, refunds, and field mapping. Token validation runs in both.',
  },
  failureModes: [
    {
      title: 'The rate limit is multiplied by the replica count',
      symptom: 'A scraper sends 540 requests per minute with one API key. The limit is 100 per minute, but almost no request gets 429.',
      signals:
        'Gateway logs grouped by key show 540 requests per minute over 6 replicas, about 90 per replica. The 429 count is near zero. The config has `policy: local` or an Envoy local rate-limit filter.',
      fix: 'Use a global counter for limits that protect against abuse or cost. Keep local limits only as a coarse overload guard, sized per replica.',
    },
    {
      title: 'A spoofed identity header',
      symptom: 'Requests act as a different user. The token subject at the gateway does not match the user ID that the service logs.',
      signals:
        'For the same request ID, the gateway log shows `sub=4417` and the service log shows `user_id=1001`. The client sent its own `X-User-Id` header, and the gateway forwarded it.',
      fix: 'Strip identity headers from client requests at the gateway. Verify a signed token in the service instead of a plain header.',
    },
    {
      title: 'One gateway change breaks every route',
      symptom: 'Right after a gateway config deploy, all services return 404 or 503.',
      signals:
        'Envoy access logs show `404 NR` on routes that worked before, or `503 UH`. The error rate rises on all services in the same minute, which points at the shared hop.',
      fix: 'Validate the config in CI. Deploy gateway config to one replica or one zone first, and roll back automatically when the error rate rises.',
    },
  ],
  drill: {
    id: '05.4.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b'],
    prompt: 'An agent wrote this declarative Kong config for the public gateway. Mark the lines with defects.',
    artifact: {
      title: 'gateway/kong.yaml',
      language: 'yaml',
      lines: [
        '# kong.yaml (agent output). Gateway: 6 replicas behind a public NLB, HPA max 20.',
        '_format_version: "3.0"',
        'services:',
        '  - name: orders',
        '    url: http://orders.shop.svc.cluster.local:8080',
        '    plugins:',
        '      - name: rate-limiting',
        '        config:',
        '          minute: 120',
        '          limit_by: consumer',
        '          policy: local',
        '      - name: request-size-limiting',
        '        config:',
        '          allowed_payload_size: 1',
        '          size_unit: megabytes',
        '    routes:',
        '      - name: orders-public',
        '        paths: ["/api/orders"]',
        '        strip_path: false',
        '        plugins:',
        '          - name: jwt',
        '            config:',
        '              claims_to_verify: [exp]',
        '      - name: orders-admin',
        '        paths: ["/api/admin/orders"]',
        '        strip_path: false',
        '        # Admins connect through the VPN, so no auth plugin here.',
        '  - name: checkout',
        '    url: http://checkout.shop.svc.cluster.local:8080',
        '    routes:',
        '      - name: checkout-public',
        '        paths: ["/api/checkout"]',
        '        strip_path: false',
        '        plugins:',
        '          - { name: jwt, config: { claims_to_verify: [exp] } }',
        '          - name: pre-function   # loyalty discount at the edge, so checkout stays simple',
        '            config:',
        '              access:',
        '                - |',
        '                  local total = tonumber(kong.request.get_header("x-cart-total"))',
        '                  if total and total > 200 then',
        '                    kong.service.request.set_header("x-discount-pct", "10")',
        '                  end',
      ],
    },
    defects: [
      {
        lines: [11],
        title: 'The rate limit counts per replica',
        why: 'With `policy: local`, each of the 6 to 20 replicas counts alone. The real limit is 720 to 2,400 requests per minute, not 120, and it grows at peak.',
        fix: 'Use `policy: redis` with a shared Redis, and decide the behavior when Redis fails.',
      },
      {
        lines: [24, 25, 27],
        title: 'The admin route has no authentication on a public gateway',
        why: 'The route is on the public NLB, so anybody on the internet can call `/api/admin/orders`. The VPN comment is an assumption that the config does not enforce.',
        fix: 'Remove the admin route from the public gateway, or add the `jwt` plugin and an `acl` plugin that allows only the admin group.',
      },
      {
        lines: [36, 40, 41, 42],
        title: 'Business logic in the gateway trusts a client header',
        why: 'The client sets `x-cart-total`, so any client can claim a total above 200 and get a discount. The function also does not remove a client-sent `x-discount-pct` header. Pricing logic in the gateway has no tests and no owner in the checkout team.',
        fix: 'Delete the function. Compute discounts in the pricing or checkout service from the cart data that the service loads itself.',
      },
    ],
    decoys: [
      {
        lines: [14, 15],
        why: 'A 1 MB body limit at the gateway is a correct request-level concern. It protects service memory.',
      },
      {
        lines: [23],
        why: 'The jwt plugin always checks the signature against the consumer credential. Listing `exp` adds the expiry check, which is the normal setting.',
      },
    ],
    explanation:
      'Each defect passes a quick read. The local policy looks like a normal default. The comment makes the open route look intended, and the Lua looks like a small helper. Check what the config enforces, not what its comments say.',
  },
  retrieval: [
    {
      id: '05.4.r1',
      type: 'match',
      exercise: 'recall',
      proofs: ['a'],
      prompt: 'Match each Envoy response flag to its meaning.',
      pairs: [
        { id: 'a', left: '`NR`', right: 'No route matches the request' },
        { id: 'b', left: '`UH`', right: 'No healthy upstream host' },
        { id: 'c', left: '`UF`', right: 'Upstream connection failure' },
        { id: 'd', left: '`UT`', right: 'Upstream request timeout' },
        { id: 'e', left: '`RL`', right: 'Rate limited by a filter' },
      ],
      explanation:
        'A response flag tells you whether the gateway ended the request, and why. A flag of `-` means that the upstream sent the status.',
    },
    {
      id: '05.4.r2',
      type: 'choice',
      exercise: 'review',
      proofs: ['b'],
      multiple: true,
      prompt: 'An agent design puts these concerns in the API gateway. Which ones belong there? Select all that apply.',
      options: [
        { id: 'a', text: 'TLS termination.', correct: true, why: 'It is the same for every route and needs no business data.' },
        {
          id: 'b',
          text: 'A limit of 1,000 requests per hour per API key.',
          correct: true,
          why: 'It needs only the key and a shared counter, so the gateway can reject early.',
        },
        {
          id: 'c',
          text: 'A check that a refund is not larger than the order total.',
          correct: false,
          why: 'This needs the order data and the refund policy. In the gateway, it would duplicate business logic without the data to check it.',
        },
        {
          id: 'd',
          text: 'A request body limit of 1 MB.',
          correct: true,
          why: 'It stops large bodies before they reach service memory, and it needs only the request size.',
        },
        {
          id: 'e',
          text: 'A check that the user owns the address that the request changes.',
          correct: false,
          why: 'Ownership needs the address row. Only the service can check it correctly.',
        },
      ],
      explanation: 'The gateway decides with the request itself. The service decides with business data.',
    },
    {
      id: '05.4.r3',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d', 'c'],
      prompt:
        'Amazon API Gateway HTTP APIs cost about $1.00 per million requests for the first 300 million each month, and $0.90 per million after that. Estimate the monthly cost at an average of 2,000 requests per second over 30 days.',
      unit: 'USD',
      answer: 4700,
      tolerance: { kind: 'ratio', factor: 1.5 },
      steps: [
        'Seconds in 30 days: 30 × 86,400 = 2,592,000.',
        'Requests: 2,000 × 2,592,000 ≈ 5.18 billion.',
        'First 300 million: 300 × $1.00 = $300.',
        'The rest: about 4,884 million × $0.90 per million ≈ $4,400.',
        'Total: about $4,700 per month.',
      ],
      explanation:
        'Managed gateways charge per request, so the cost grows with traffic. A self-hosted gateway on a few instances costs a few hundred dollars per month, plus the team time to run it. Compare both at your real peak and average rates.',
    },
    {
      id: '05.4.r4',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c'],
      justify: true,
      prompt:
        'A public API uses a global rate limit with Redis to stop abuse. Redis becomes unreachable. What must the gateway do?',
      options: [
        {
          id: 'a',
          text: 'Fail open, and apply a coarse local limit per replica as a backstop.',
          correct: true,
          why: 'Normal users keep working during the Redis outage. The local backstop still caps a single abuser at limit × replicas.',
        },
        {
          id: 'b',
          text: 'Fail closed: reject every request until Redis returns.',
          correct: false,
          why: 'A cache outage becomes a full API outage. Use this only where an overrun has a direct cost, such as a paid quota.',
        },
        {
          id: 'c',
          text: 'Fail open with no limit at all.',
          correct: false,
          why: 'Users keep working, but abuse has no limit for the length of the outage. Attackers can also cause the Redis failure on purpose.',
        },
        {
          id: 'd',
          text: 'Retry Redis 3 times, 100 ms apart, before each decision.',
          correct: false,
          why: 'Every request gets about 300 ms slower during the outage. In-flight requests and connections at the gateway rise fast.',
        },
      ],
      explanation:
        'Decide the failure mode of every shared dependency in the gateway before the outage. Write the decision and its reason in the design.',
    },
    {
      id: '05.4.r5',
      type: 'written',
      exercise: 'spec',
      proofs: ['c'],
      prompt:
        'Write the rule for how a service behind the gateway gets the identity of the caller. The rule goes into the platform spec that agents follow.',
      modelAnswer: [
        'The gateway validates the bearer token and forwards it unchanged in `Authorization`.',
        'The gateway removes `X-User-Id` and any other identity header that the client sent.',
        'Each service verifies the token signature, expiry, and audience itself, with cached keys.',
        'Services never trust a plain identity header, because internal callers can skip the gateway.',
        'Object-level checks, such as order ownership, run in the service with its own data.',
      ],
      rubric: [
        { id: 'r1', text: 'The gateway validates the token and passes a signed token on, not only a plain header.' },
        { id: 'r2', text: 'The gateway strips client-sent identity headers.' },
        { id: 'r3', text: 'The service verifies the token itself.' },
        { id: 'r4', text: 'It says why: callers can reach the service without the gateway.' },
        { id: 'r5', text: 'Ownership checks stay in the service.' },
      ],
      passCount: 4,
      explanation:
        'Identity must be verifiable at every hop that makes a decision with it. A plain header is only as safe as every path to the service.',
    },
    {
      id: '05.4.r6',
      type: 'match',
      exercise: 'label',
      proofs: ['b', 'a'],
      diagramId: 'd05-trust-boundaries',
      prompt: 'The diagram shows the trust boundaries on a request path. Match each boundary to the check that the hop behind it must do.',
      pairs: [
        { id: 'a', left: 'CDN edge → ALB', right: 'Prove that the caller is your CDN, with a prefix list and a secret header' },
        { id: 'b', left: 'ALB → API gateway', right: 'Verify the token, remove client identity headers, limit size and rate' },
        { id: 'c', left: 'Batch job → orders', right: 'Verify the token again and validate every field, because the gateway is not on this path' },
        { id: 'd', left: 'orders → PostgreSQL', right: 'Send input as query parameters with a least-privilege role' },
      ],
      explanation:
        'Each boundary has its own check, because each one has a caller with less trust. A check at one boundary does not protect a path that skips it.',
    },
  ],
  checklist: [
    'Business rules and data checks are in services, not in gateway scripts.',
    'Every route on a public gateway has an authentication plugin, or a written reason why it is public.',
    'The design marks each trust boundary, and the hop behind it checks identity and input itself.',
    'The gateway strips client-sent identity headers, and services verify a signed token.',
    'Abuse and cost limits use a global counter, and the design states fail-open or fail-closed behavior.',
    'Gateway config changes have CI validation and a staged rollout.',
  ],
  glossary: ['reverse-proxy', 'local-rate-limit', 'global-rate-limit', 'defense-in-depth', 'trust-boundary', 'response-flag'],
};
