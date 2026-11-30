import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const diagrams: Diagram[] = [
  {
    id: 'd04-revalidation',
    title: 'Fresh hit, revalidation and 304',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'cl', kind: 'client', label: 'API client', col: 0, row: 0 },
      { id: 'ch', kind: 'cache', label: 'Shared cache', sub: 'stores ETag "v7"', col: 1, row: 0 },
      { id: 'org', kind: 'service', label: 'catalog-api', sub: 'origin', col: 3, row: 0 },
      { id: 'db', kind: 'datastore', label: 'catalog DB', col: 3, row: 1 },
    ],
    edges: [
      { id: 'e1', from: 'cl', to: 'ch', kind: 'sync', label: 'GET /items/42' },
      { id: 'e2', from: 'ch', to: 'cl', kind: 'reply', label: '200 HIT', labelSide: 'b' },
      { id: 'e3', from: 'ch', to: 'org', kind: 'sync', label: 'If-None-Match' },
      { id: 'e4', from: 'org', to: 'ch', kind: 'reply', label: '304 or 200', labelSide: 'b' },
      { id: 'e5', from: 'org', to: 'db', kind: 'sync', label: 'read version' },
    ],
    steps: [
      {
        caption: 't = 30 s. The stored response has `max-age=60` and `Age: 30`. It is fresh, so the cache answers and does not contact the origin.',
        active: ['cl', 'ch', 'e1', 'e2'],
        packet: 'e2',
      },
      {
        caption: 't = 90 s. The response is stale. The cache sends a conditional request with `If-None-Match: "v7"`.',
        active: ['ch', 'org', 'e3'],
        packet: 'e3',
      },
      {
        caption: 'The origin reads the current version. It is still v7, so the origin does not build the body.',
        active: ['org', 'db', 'e5'],
        packet: 'e5',
      },
      {
        caption: 'The origin returns `304 Not Modified` with no body. The cache marks its copy fresh again and serves the stored body.',
        active: ['org', 'ch', 'e4', 'e2'],
        packet: 'e4',
      },
      {
        caption: 'Later the item changes. The next revalidation gets `200` with a new body and `ETag: "v8"`. The cache replaces its copy.',
        active: ['org', 'ch', 'e4'],
        packet: 'e4',
      },
    ],
  },
  {
    id: 'd04-trace-propagation',
    title: 'traceparent across three hops',
    cols: 4,
    rows: 1,
    nodes: [
      { id: 'cl', kind: 'client', label: 'API client', sub: 'no trace header', col: 0, row: 0 },
      { id: 'gw', kind: 'balancer', label: 'API gateway', sub: 'starts trace', col: 1, row: 0 },
      { id: 'ord', kind: 'service', label: 'orders-api', sub: 'child span', col: 2, row: 0 },
      { id: 'pay', kind: 'service', label: 'payments-api', sub: 'new trace', col: 3, row: 0 },
    ],
    edges: [
      { id: 'e1', from: 'cl', to: 'gw', kind: 'sync', label: 'request' },
      { id: 'e2', from: 'gw', to: 'ord', kind: 'sync', label: 'traceparent' },
      { id: 'e3', from: 'ord', to: 'pay', kind: 'sync', label: 'no header' },
    ],
    steps: [
      {
        caption: 'The request arrives without a trace header. The gateway starts trace `4bf9…4736` and records the root span.',
        active: ['cl', 'gw', 'e1'],
        packet: 'e1',
      },
      {
        caption: 'The gateway sends `traceparent` to orders-api. orders-api keeps the trace ID, creates a child span, and writes the trace ID in each log line.',
        active: ['gw', 'ord', 'e2'],
        packet: 'e2',
      },
      {
        caption: 'orders-api calls payments-api with a new HTTP client that sends no `traceparent`. payments-api starts a new, unrelated trace.',
        active: ['ord', 'pay', 'e3'],
        failed: ['e3'],
        packet: 'e3',
      },
      {
        caption: 'The trace of the request now stops at orders-api. The payments-api logs have a different trace ID, so nobody can join them to this request.',
        active: ['gw', 'ord'],
        failed: ['pay'],
      },
    ],
  },
];

export const glossary: GlossaryTerm[] = [
  {
    id: 'cache-control',
    term: 'Cache-Control',
    definition:
      'The HTTP header that tells caches if they may store a response and how long it stays fresh. It also says when a cache must check with the origin. Examples: `max-age=60`, `no-store`, `private`.',
  },
  {
    id: 'shared-cache',
    term: 'Shared cache',
    definition:
      'A cache that stores responses and serves them to many users, such as a CDN, a reverse proxy cache or a gateway cache. A private cache serves one client only.',
    aws: 'Amazon CloudFront',
    gcp: 'Cloud CDN',
    azure: 'Azure Front Door',
  },
  {
    id: 'etag',
    term: 'ETag',
    definition:
      'A response header that identifies one version of a resource, for example `"v7"`. Caches send it back in `If-None-Match` to revalidate. Writers send it in `If-Match` to prevent lost updates.',
  },
  {
    id: 'conditional-request',
    term: 'Conditional request',
    definition:
      'A request with a condition header such as `If-None-Match` or `If-Match`. The server answers `304 Not Modified` or `412 Precondition Failed` when the condition does not hold.',
  },
  {
    id: 'content-negotiation',
    term: 'Content negotiation',
    definition:
      'The client lists what it accepts in request headers such as `Accept`, `Accept-Encoding` and `Accept-Language`. The server chooses one representation and says which one in the response headers.',
  },
  {
    id: 'vary',
    term: 'Vary header',
    definition:
      'A response header that lists the request headers that changed the response. A cache adds the values of those headers to the cache key.',
  },
  {
    id: 'correlation-id',
    term: 'Correlation ID',
    definition:
      'An identifier that every hop of one request keeps and writes in its logs. It lets you join the logs of all services for that request. Common headers: `traceparent`, `X-Request-ID`.',
  },
  {
    id: 'trace-context',
    term: 'W3C Trace Context',
    definition:
      'The standard for the `traceparent` and `tracestate` headers. `traceparent` carries a version, a 16-byte trace ID, an 8-byte parent span ID and sampling flags.',
    aws: 'AWS X-Ray (accepts W3C trace IDs)',
    gcp: 'Cloud Trace',
    azure: 'Azure Monitor Application Insights',
  },
];

export const lesson: Lesson = {
  id: '04.3',
  title: 'Headers: caching, negotiation, correlation',
  minutes: 25,
  objectives: [
    'Predict cache behavior from Cache-Control, ETag, and Vary headers.',
    'Find a response that a shared cache can store and serve to the wrong user.',
    'Find a hop that does not pass the correlation header to the next service.',
  ],
  pretest: [
    {
      id: '04.3.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A response has `Cache-Control: max-age=60` and an `ETag`. A shared cache stored it 90 seconds ago. A new request for the same URL arrives. What does the cache do?',
      options: [
        {
          id: 'a',
          text: 'It sends a conditional request to the origin, or fetches the response again, before it serves it.',
          correct: true,
          why: 'After 60 s the response is stale. With an ETag, the cache can revalidate with `If-None-Match` and maybe get a 304.',
        },
        {
          id: 'b',
          text: 'It serves the stored copy until memory pressure evicts it.',
          correct: false,
          why: 'Eviction and freshness are separate. A stale response needs validation, unless a directive such as `stale-while-revalidate` permits it.',
        },
        {
          id: 'c',
          text: 'It deletes the copy and stops caching this URL.',
          correct: false,
          why: 'A stale copy is still useful. The cache keeps it so that a 304 can confirm it.',
        },
        {
          id: 'd',
          text: 'It sends `304 Not Modified` to the client.',
          correct: false,
          why: 'A 304 goes to a client only when the client sent a conditional request. This client sent a plain GET.',
        },
      ],
      explanation:
        'Freshness decides if the cache can answer alone. A stale response with a validator costs a small round trip to the origin, not a full response.',
    },
    {
      id: '04.3.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'The handler of `GET /v1/me` returns the profile of the caller with `Cache-Control: public, max-age=300`. A CDN is in front of the API. What can happen?',
      options: [
        {
          id: 'a',
          text: 'The CDN stores the profile of user A and serves it to user B for up to 5 minutes.',
          correct: true,
          why: '`public` permits a shared cache to store a response even when the request had an `Authorization` header.',
        },
        {
          id: 'b',
          text: 'Nothing, because the CDN never stores responses to authenticated requests.',
          correct: false,
          why: 'That is the default only without `public`, `s-maxage` or `must-revalidate`. The handler removed the protection.',
        },
        {
          id: 'c',
          text: 'Only the client of user A stores it, because `max-age` is for private caches.',
          correct: false,
          why: '`max-age` applies to all caches. `s-maxage` is the directive for shared caches only.',
        },
        {
          id: 'd',
          text: 'The CDN stores it, but adds the cookie to the cache key automatically.',
          correct: false,
          why: 'A cache adds request headers to the key only when `Vary` or the CDN configuration says so.',
        },
      ],
      explanation: 'A single word in Cache-Control can turn a personal response into a shared one. Treat it as a security review item.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'A retail API adds a CDN in front of `/v1/catalog` and `/v1/me`. After the change, origin requests decrease by 85%, and catalog p50 latency decreases from 140 ms to 12 ms.',
    },
    {
      kind: 'p',
      text: 'Two days later, a customer in Germany sees the catalog in Japanese. Another customer sees the saved address of a different person. Both responses have the header `x-cache: Hit from cloudfront`.',
    },
  ],
  segments: [
    {
      id: '04.3.s1',
      heading: 'Freshness: Cache-Control',
      blocks: [
        {
          kind: 'p',
          text: 'A cache stores a response and serves it again without the origin. The {{term:cache-control}} header says who may store the response and how long it stays fresh. A {{term:shared-cache}} serves many users. A private cache serves one client only.',
        },
        {
          kind: 'table',
          head: ['Directive', 'Effect'],
          rows: [
            ['`max-age=60`', 'Fresh for 60 s after the origin made it, in all caches'],
            ['`s-maxage=300`', 'Replaces `max-age` in shared caches only'],
            ['`no-cache`', 'A cache may store it, but must revalidate before each use'],
            ['`no-store`', 'No cache may store it'],
            ['`private`', 'Only a private cache may store it'],
            ['`public`', 'A shared cache may store it, even for a request with `Authorization`'],
            ['`stale-while-revalidate=30`', 'Serve a stale copy for up to 30 s while the cache fetches a new one'],
          ],
        },
        {
          kind: 'p',
          text: 'The `Age` response header shows how many seconds the response has been in caches. A response is fresh while its age is less than its freshness lifetime.',
        },
        {
          kind: 'notice',
          level: 'caution',
          text: '`no-cache` does not mean "do not cache". Use `no-store` for data that a cache must never keep.',
        },
        {
          kind: 'ask',
          question: 'What can a cache do with a response that has no Cache-Control header?',
          answer:
            'It can still store it. RFC 9111 permits a heuristic freshness when the response has `Last-Modified`. A common rule is 10% of the time since that date. So set Cache-Control explicitly on every API response.',
        },
      ],
    },
    {
      id: '04.3.s2',
      heading: 'Validation: ETag and 304',
      blocks: [
        {
          kind: 'p',
          text: 'When a stored response becomes stale, the cache does not need the full body again. It sends a {{term:conditional-request}} with the stored {{term:etag}}. If the resource did not change, the origin answers `304 Not Modified` without a body.',
        },
        {
          kind: 'diagram',
          diagramId: 'd04-revalidation',
          caption: 'A 304 costs one round trip and a version check. It saves the body transfer and the work to build the body.',
        },
        {
          kind: 'p',
          text: 'A strong ETag such as `"v7"` changes when any byte changes. A weak ETag such as `W/"v7"` says that two bodies are equivalent but maybe not identical. Writers use the same ETag in `If-Match`. The origin then returns 412 if another writer changed the resource first.',
        },
        {
          kind: 'ask',
          question: 'What goes wrong if the ETag comes from the item row, but the body also includes live stock data from another service?',
          answer:
            'The stock changes, but the ETag does not. Revalidation returns 304, and caches keep serving the old stock value. The ETag must change when any part of the body changes.',
        },
      ],
    },
    {
      id: '04.3.s3',
      heading: 'Vary and content negotiation',
      blocks: [
        {
          kind: 'p',
          text: 'In {{term:content-negotiation}}, the client lists what it accepts, and the server chooses. `Accept-Encoding: br, gzip` lets the server send `Content-Encoding: br`. `Accept-Language: de` selects German text.',
        },
        {
          kind: 'p',
          text: 'The {{term:vary}} header tells caches which request headers changed the response. The cache adds those header values to the cache key. A missing Vary serves one variant to everybody. A Vary on a header with many values splits the cache into small pieces.',
        },
        {
          kind: 'table',
          head: ['Response header', 'Effect on a shared cache'],
          rows: [
            ['No Vary, body depends on `Accept-Language`', 'Some users get the wrong language'],
            ['`Vary: Accept-Encoding`', 'Correct. Few variants, because CDNs normalize the value'],
            ['`Vary: Accept-Encoding, Accept-Language`', 'Correct, but normalize the language to the supported list'],
            ['`Vary: User-Agent`', 'Thousands of variants. The hit ratio collapses.'],
            ['`Vary: *`', 'No stored response matches. Caching stops working.'],
          ],
        },
        {
          kind: 'ask',
          question: 'The catalog handler reads `Accept-Language` but sends only `Vary: Accept-Encoding`. What do users see?',
          answer:
            'The cache key ignores the language. The first response for each encoding goes into the cache. A German user can then get the Japanese response that a Japanese user caused the cache to store.',
        },
      ],
    },
    {
      id: '04.3.s4',
      heading: 'Personal data and shared caches',
      blocks: [
        {
          kind: 'p',
          text: 'By default, a shared cache does not store a response to a request with `Authorization`. RFC 9111 removes this protection when the response says `public`, `s-maxage` or `must-revalidate`. Agents often add `public` to make a cache rule work, and that one word makes personal data shareable.',
        },
        {
          kind: 'p',
          text: 'This protection covers the `Authorization` header only. A request with a session cookie has no default protection. For that request, `max-age` alone lets a shared cache store the response.',
        },
        {
          kind: 'p',
          text: '`Set-Cookie` does not stop caching. RFC 9111 says that a cacheable response with `Set-Cookie` can be stored and served to later requests. The next user can then receive the session cookie of the first user.',
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'Send `Cache-Control: private, no-store` on every response that depends on the caller. Also check the CDN settings. On CloudFront, a minimum TTL above 0 can make the CDN store a response that says `no-store`.',
        },
      ],
    },
    {
      id: '04.3.s5',
      heading: 'Correlation headers',
      blocks: [
        {
          kind: 'p',
          text: 'One request crosses many services. A {{term:correlation-id}} joins the logs of all hops for that request. The {{term:trace-context}} standard carries it in the `traceparent` header.',
        },
        {
          kind: 'artifact',
          artifact: {
            title: 'traceparent header fields',
            language: 'http',
            lines: [
              'traceparent: 00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01',
              '#            |  |                                |                |',
              '#            |  trace ID: 16 bytes, same on all  parent span ID   flags: 01 = sampled',
              '#            version (00)                        8 bytes, new per hop',
            ],
          },
        },
        {
          kind: 'p',
          text: 'Each service keeps the trace ID, creates a new span ID, and sends the header on every outbound call. A hop that does not forward the header starts a new trace. OpenTelemetry instrumentation of the HTTP client does this for you, but only for clients that it instruments.',
        },
        {
          kind: 'diagram',
          diagramId: 'd04-trace-propagation',
          caption: 'One missing header at one hop breaks the trace for every downstream service.',
        },
        {
          kind: 'ask',
          question: 'What happens if a service creates a new random request ID for each outbound call?',
          answer:
            'Each downstream log line gets an ID that no upstream log has. You cannot join the logs of one request across hops. During an incident, engineers must search by time window and guess.',
        },
      ],
    },
  ],
  worked: {
    title: 'Predict four requests through a CDN',
    problem: [
      {
        kind: 'p',
        text: 'A CDN stores this response for `GET /v1/products/42` at t = 0. The product does not change during the example. Predict the result of each request.',
      },
      {
        kind: 'artifact',
        artifact: {
          title: 'stored response headers',
          language: 'http',
          lines: [
            'HTTP/1.1 200 OK',
            'Content-Type: application/json',
            'Content-Encoding: br',
            'Cache-Control: public, max-age=60, s-maxage=300',
            'ETag: "v7"',
            'Vary: Accept-Encoding',
          ],
        },
      },
      {
        kind: 'list',
        items: [
          'Request A at t = 30 s, `Accept-Encoding: br`.',
          'Request B at t = 40 s, `Accept-Encoding: gzip`.',
          'Request C at t = 200 s, `Accept-Encoding: br`.',
          'Request D at t = 400 s, `Accept-Encoding: br`.',
        ],
      },
    ],
    steps: [
      {
        text: 'Find the lifetime for this cache. The CDN is a shared cache, so `s-maxage=300` replaces `max-age=60`. The response is fresh until t = 300 s.',
        fade: 0,
      },
      {
        text: 'Request A: the key matches (same URL, `br`). Age 30 is less than 300. The CDN serves a HIT and does not contact the origin.',
        fade: 0,
      },
      {
        text: 'Request B: `Vary: Accept-Encoding` puts the encoding in the key. The stored variant is `br`, so this is a MISS. The origin sends a gzip variant, and the CDN stores it too.',
        fade: 1,
      },
      {
        text: 'Request C: age 200 is less than 300, so it is a HIT. A private cache in the client would treat the same response as stale after 60 s.',
        fade: 1,
      },
      {
        text: 'Request D: age 400 is more than 300, so the copy is stale. The CDN sends `If-None-Match: "v7"`. The origin answers 304, and the CDN serves the stored body with a new age of 0.',
        fade: 2,
      },
    ],
    result:
      'The origin does work for two requests only: one full response (B) and one 304 (D). Requests A and C cost the origin nothing.',
  },
  failureModes: [
    {
      title: 'Personal data served from a shared cache',
      symptom: 'Users see the profile, address or orders of another user. This is a security incident, not a cache bug.',
      signals:
        'CDN logs for `/v1/me` show `x-cache: Hit from cloudfront`. The origin response has `Cache-Control: public, max-age=300`. The same `ETag` appears in responses to different user IDs.',
      fix: 'Send `private, no-store` on caller-specific responses. Invalidate the CDN paths at once. Start the security incident process to find and notify the affected users.',
    },
    {
      title: 'Cache key split by Vary',
      symptom: 'Origin load increases about 11 times after a deploy. Latency rises, and the origin autoscaler adds instances.',
      signals:
        'The CDN hit ratio drops from 92% to 11% within one hour of a deploy that added `Vary: User-Agent`. Total traffic stays at 5,000 requests per second. Origin requests per second rise from 400 to about 4,450.',
      fix: 'Remove `Vary: User-Agent`. If the body depends on a device type, normalize it to a small header such as `X-Device-Class` and vary on that.',
    },
    {
      title: 'Trace breaks at one hop',
      symptom: 'Traces end in the middle of the call chain. Incident triage takes longer, because nobody can join the logs of two services.',
      signals:
        'In the tracing backend, payments-api spans are root spans with no parent. The `trace_id` values in payments-api logs do not appear in orders-api logs.',
      fix: 'Forward `traceparent` on every outbound call. Use the instrumented HTTP client of the service, and add a test that checks the header on outbound requests.',
    },
  ],
  drill: {
    id: '04.3.d',
    proofs: ['b'],
    type: 'defect',
    exercise: 'defect',
    prompt:
      'An agent wrote these handlers. A CDN is in front of the service, and the gateway sets `x-request-id` on every incoming request. Mark the lines with defects.',
    artifact: {
      title: 'catalog/handlers.ts (agent output)',
      language: 'ts',
      lines: [
        "import express from 'express';",
        "import { catalog, users, inventory, requireAuth } from './deps';",
        "import { randomUUID } from 'node:crypto';",
        '',
        'export const app = express();',
        '',
        "app.get('/v1/me', requireAuth, async (req, res) => {",
        '  const me = await users.get(req.user.id);',
        "  res.set('Cache-Control', 'public, max-age=300'); // offload the origin",
        "  res.set('ETag', `\"${me.version}\"`);",
        '  res.json(me);',
        '});',
        '',
        "app.get('/v1/catalog', async (req, res) => {",
        "  const lang = catalog.pickLanguage(req.get('Accept-Language'));",
        '  const items = await catalog.list(lang);',
        "  res.set('Cache-Control', 'public, s-maxage=600, stale-while-revalidate=60');",
        "  res.set('Vary', 'Accept-Encoding');",
        '  res.json(items);',
        '});',
        '',
        "app.get('/v1/catalog/:id', async (req, res) => {",
        '  const item = await catalog.get(req.params.id);',
        '  const etag = `"${item.version}"`;',
        "  res.set('Cache-Control', 'public, max-age=60');",
        "  res.set('ETag', etag);",
        "  if (req.get('If-None-Match') === etag) return res.status(304).end();",
        '  res.json(item);',
        '});',
        '',
        "app.get('/v1/catalog/:id/stock', async (req, res) => {",
        '  const r = await fetch(`${inventory.url}/v1/stock/${req.params.id}`, {',
        "    headers: { 'x-request-id': randomUUID() },",
        '    signal: AbortSignal.timeout(500),',
        '  });',
        "  res.set('Cache-Control', 'no-store');",
        '  res.status(r.status).json(await r.json());',
        '});',
      ],
    },
    defects: [
      {
        lines: [9],
        title: 'Personal data marked public',
        why: '`public` lets the CDN store the profile of one user and serve it to others for 5 minutes. It removes the default protection for requests with `Authorization`.',
        fix: "Use `res.set('Cache-Control', 'private, no-store')` for `/v1/me`.",
      },
      {
        lines: [15, 18],
        title: 'Vary does not include Accept-Language',
        why: 'The body depends on `Accept-Language` (line 15), but the cache key does not. The CDN serves the first stored language to every user.',
        fix: 'Send `Vary: Accept-Encoding, Accept-Language`. Normalize the language header at the CDN to the supported languages, so the variant count stays small.',
      },
      {
        lines: [33],
        title: 'A new request ID replaces the incoming one',
        why: 'The gateway ID of the incoming request is lost. inventory-api logs cannot be joined to this request.',
        fix: "Forward the incoming value: `'x-request-id': req.get('x-request-id')`. Also forward `traceparent`, or use the instrumented client.",
      },
    ],
    decoys: [
      {
        lines: [17],
        why: 'The catalog is the same for all callers, so `public` with `s-maxage` is correct. `stale-while-revalidate=60` keeps latency low while the CDN fetches a new copy.',
      },
      {
        lines: [27],
        why: 'This is a correct conditional response. The ETag comes from the item version, and the body has no other data.',
      },
      {
        lines: [36],
        why: '`no-store` is correct for live stock data that must not be served stale.',
      },
    ],
    explanation:
      'For each response, ask three questions. Who may store it? What request headers change it? Does the outbound call carry the ID of the incoming request?',
  },
  retrieval: [
    {
      id: '04.3.r1',
      proofs: ['a'],
      type: 'choice',
      exercise: 'recall',
      prompt: 'What is the difference between `Cache-Control: no-cache` and `Cache-Control: no-store`?',
      options: [
        {
          id: 'a',
          text: '`no-cache` permits storage but requires revalidation before each use. `no-store` forbids storage.',
          correct: true,
          why: 'This is the RFC 9111 meaning. `no-cache` with an ETag still saves bandwidth through 304 responses.',
        },
        {
          id: 'b',
          text: 'They mean the same: the response is never stored.',
          correct: false,
          why: 'A team that believes this uses `no-cache` for secrets. The secret then sits in caches.',
        },
        {
          id: 'c',
          text: '`no-cache` is for shared caches only. `no-store` is for private caches only.',
          correct: false,
          why: 'Both directives apply to all caches. `private` and `s-maxage` are the directives that target one kind of cache.',
        },
        {
          id: 'd',
          text: '`no-store` permits storage on disk but not in memory.',
          correct: false,
          why: '`no-store` forbids storage in any medium. It says nothing about memory or disk.',
        },
      ],
      explanation: 'Use `no-store` for data that must not stay in any cache. Use `no-cache` when you want caching with a check on each use.',
    },
    {
      id: '04.3.r2',
      proofs: ['a'],
      type: 'order',
      exercise: 'order',
      prompt: 'Put the steps of a cache revalidation in the correct order.',
      items: [
        { id: 'a', text: 'A request arrives for a stored response that is stale.' },
        { id: 'b', text: 'The cache sends the request to the origin with `If-None-Match` and the stored ETag.' },
        { id: 'c', text: 'The origin compares the ETag with the current version of the resource.' },
        { id: 'd', text: 'The origin answers `304 Not Modified` without a body.' },
        { id: 'e', text: 'The cache updates the stored headers, resets the age, and serves the stored body.' },
      ],
      explanation:
        'Revalidation moves headers only. The body stays in the cache. The origin still does a version check, so it must stay fast.',
    },
    {
      id: '04.3.r3',
      proofs: ['d'],
      type: 'numeric',
      exercise: 'estimate',
      prompt:
        'A `200 OK` response has no Cache-Control and no Expires header. Its `Last-Modified` date is 10 days before its `Date` header. A cache uses the common 10% heuristic. For how many hours can the cache treat the response as fresh?',
      unit: 'hours',
      answer: 24,
      tolerance: { kind: 'abs', value: 1 },
      steps: [
        'Time since the last change: 10 days = 240 hours.',
        'Heuristic freshness: 10% of 240 hours = 24 hours.',
        'The cache can serve the response for 24 hours without contact with the origin.',
      ],
      explanation:
        'A missing Cache-Control does not mean "do not cache". A changed price or status can stay stale for a day. Set the header explicitly on every API response.',
    },
    {
      id: '04.3.r4',
      proofs: ['a', 'b'],
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A request has an `Authorization` header. The response has `Cache-Control: max-age=120` and nothing more. Can a shared cache store it?',
      options: [
        {
          id: 'a',
          text: 'No. A shared cache must not store a response to an authorized request unless the response has `public`, `s-maxage` or `must-revalidate`.',
          correct: true,
          why: 'This is the default protection in RFC 9111. `max-age` alone does not remove it.',
        },
        {
          id: 'b',
          text: 'Yes. `max-age=120` permits every cache to store it for 2 minutes.',
          correct: false,
          why: '`max-age` sets freshness, but the authorization rule comes first for shared caches.',
        },
        {
          id: 'c',
          text: 'Yes, but only if the response also has an ETag.',
          correct: false,
          why: 'An ETag enables revalidation. It does not give permission to store.',
        },
        {
          id: 'd',
          text: 'No. Shared caches never store responses with a `Cache-Control` header.',
          correct: false,
          why: 'Cache-Control is the normal way to tell caches what to do. Shared caches read it on every response.',
        },
      ],
      explanation:
        'A single `public` or `s-maxage` on a personal response removes the protection. Check CDN rules too, because they can override origin headers.',
    },
    {
      id: '04.3.r5',
      proofs: ['e'],
      type: 'choice',
      exercise: 'recall',
      prompt:
        'A request passes the gateway, orders-api and payments-api. Which part of `traceparent` must stay the same at every hop?',
      options: [
        {
          id: 'a',
          text: 'The trace ID, the 32 hex characters after the version.',
          correct: true,
          why: 'The trace ID joins all spans and logs of one request. Each hop keeps it.',
        },
        {
          id: 'b',
          text: 'The parent span ID.',
          correct: false,
          why: 'Each hop creates its own span and sends its own span ID as the new parent. A fixed parent ID makes every span a child of the root.',
        },
        {
          id: 'c',
          text: 'The full header value, byte for byte.',
          correct: false,
          why: 'The parent span ID must change at each hop. Copying the full header produces a wrong trace tree.',
        },
        {
          id: 'd',
          text: 'Nothing. Each service starts a new trace for its own work.',
          correct: false,
          why: 'Then no trace shows the full request path, and logs from two services cannot be joined.',
        },
      ],
      explanation: 'Keep the trace ID, replace the parent span ID, and forward the header on every outbound call.',
    },
  ],
  checklist: [
    'Every API response sets Cache-Control explicitly. Caller-specific responses use `private, no-store`.',
    'No response that depends on `Authorization` has `public`, `s-maxage` or `must-revalidate`. No response that depends on a cookie has any shared-cache lifetime.',
    'Every request header that changes the body appears in `Vary`, and none of them has unbounded values.',
    'The ETag changes when any part of the body changes, including data from other services.',
    'Outbound HTTP calls forward `traceparent` or the request-ID header. They do not create a new ID.',
    'CDN cache rules do not override `no-store` from the origin, for example with a minimum TTL above 0.',
  ],
  glossary: [
    'cache-control',
    'shared-cache',
    'etag',
    'conditional-request',
    'content-negotiation',
    'vary',
    'correlation-id',
    'trace-context',
  ],
};
