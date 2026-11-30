import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'cache-key',
    term: 'Cache key',
    definition:
      'The value that a cache uses to find a stored response. A CDN key is usually the host and the path, plus the query parameters, headers, or cookies that you add.',
    aws: 'CloudFront cache policy',
    gcp: 'Cloud CDN cache key policy',
    azure: 'Front Door caching rules',
  },
  {
    id: 'cache-hit-ratio',
    term: 'Cache hit ratio',
    definition:
      'The share of requests that a cache answers from a stored copy. The origin receives the rest: total rate × (1 − hit ratio).',
  },
  {
    id: 'origin-shield',
    term: 'Origin shield',
    definition:
      'A middle cache tier between the CDN edges and the origin. All edges send their misses to the shield, so the origin sees fewer requests.',
    aws: 'CloudFront Origin Shield',
  },
  {
    id: 'request-collapsing',
    term: 'Request collapsing',
    definition:
      'A cache feature that merges identical concurrent misses into one origin request. The other requests wait for that response.',
  },
  {
    id: 'cache-poisoning',
    term: 'Cache poisoning',
    definition:
      'An attack where a request changes the response through an input that is not in the cache key. The cache then stores the bad response and serves it to all users.',
  },
  {
    id: 'cdn-invalidation',
    term: 'CDN invalidation',
    definition:
      'A command that removes stored copies from all edges before their TTL ends. It is not instant, and the next requests all go to the origin.',
    aws: 'CloudFront invalidation',
    gcp: 'Cloud CDN cache invalidation',
    azure: 'Front Door purge',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd05-cdn-tiers',
    title: 'Two edges and one origin shield',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'ca', kind: 'client', label: 'Client A', sub: 'Paris', col: 0, row: 0 },
      { id: 'pa', kind: 'cache', label: 'Edge POP', sub: 'Paris', col: 1, row: 0 },
      { id: 'sh', kind: 'cache', label: 'Origin shield', sub: 'Frankfurt', col: 2, row: 0 },
      { id: 'or', kind: 'balancer', label: 'Origin', sub: 'ALB us-east-1', col: 3, row: 0 },
      { id: 'cb', kind: 'client', label: 'Client B', sub: 'Madrid', col: 0, row: 1 },
      { id: 'pb', kind: 'cache', label: 'Edge POP', sub: 'Madrid', col: 1, row: 1 },
    ],
    edges: [
      { id: 'a1', from: 'ca', to: 'pa', kind: 'sync', label: 'GET /p/7' },
      { id: 'a2', from: 'pa', to: 'sh', kind: 'sync', label: 'miss' },
      { id: 'a3', from: 'sh', to: 'or', kind: 'sync', label: 'miss' },
      { id: 'b1', from: 'cb', to: 'pb', kind: 'sync', label: 'GET /p/7' },
      { id: 'b2', from: 'pb', to: 'sh', kind: 'sync', label: 'miss' },
    ],
    steps: [
      { caption: 'Client A asks the Paris POP for `/p/7`. The POP has no copy, so this is a miss.', active: ['ca', 'pa', 'a1'], packet: 'a1' },
      { caption: 'The Paris POP asks the shield. The shield has no copy either.', active: ['pa', 'sh', 'a2'], packet: 'a2' },
      {
        caption: 'The shield sends one request to the origin. Identical requests that arrive now wait for this one.',
        active: ['sh', 'or', 'a3'],
        packet: 'a3',
      },
      {
        caption: 'The origin answers with `Cache-Control: public, s-maxage=300`. The shield and the Paris POP both store the response.',
        active: ['or', 'sh', 'pa', 'ca', 'a1', 'a2', 'a3'],
      },
      { caption: 'Client B asks the Madrid POP for `/p/7`. This POP has no copy, so this is a miss.', active: ['cb', 'pb', 'b1'], packet: 'b1' },
      {
        caption: 'The Madrid POP asks the shield. The shield has a fresh copy, so this is a hit. The origin sees no second request.',
        active: ['pb', 'sh', 'b2'],
        packet: 'b2',
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '05.2',
  title: 'CDN and edge caching',
  minutes: 25,
  objectives: [
    'Predict edge cache hits for a set of requests, and find a CDN rule that caches an authenticated or Set-Cookie response.',
    'Calculate the origin request rate from the total rate and the cache hit ratio.',
    'Find a response that a shared cache must not store.',
  ],
  pretest: [
    {
      id: '05.2.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A CDN builds the cache key from the host and the path only. The first request is `GET /api/products/7?lang=de`, and the response has `Cache-Control: public, s-maxage=300`. One minute later, `GET /api/products/7?lang=fr` arrives at the same POP. What does it get?',
      options: [
        {
          id: 'a',
          text: 'The stored German response, because the query string is not in the key.',
          correct: true,
          why: 'The key is the same for both requests. The CDN returns the stored copy, and the French client gets German text.',
        },
        {
          id: 'b',
          text: 'A miss, because the URL is different.',
          correct: false,
          why: 'The CDN compares keys, not full URLs. This mistake hides wrong-content bugs until users report them.',
        },
        {
          id: 'c',
          text: 'A `304 Not Modified` from the origin.',
          correct: false,
          why: 'A 304 answers a conditional revalidation. Here the stored copy is fresh, so the CDN does not contact the origin.',
        },
        {
          id: 'd',
          text: 'An error, because the CDN detects the conflict.',
          correct: false,
          why: 'A CDN does not know which inputs change a response. It serves whatever the key finds.',
        },
      ],
      explanation:
        'The cache key decides which requests are the same. Every input that changes the response must be in the key.',
    },
    {
      id: '05.2.p2',
      type: 'choice',
      exercise: 'predict',
      prompt: 'The edge hit ratio of an API falls from 98% to 96%. The total request rate does not change. What happens to the origin load?',
      options: [
        {
          id: 'a',
          text: 'It doubles.',
          correct: true,
          why: 'The origin receives the misses. The miss ratio goes from 2% to 4%, so the origin load doubles.',
        },
        {
          id: 'b',
          text: 'It increases by about 2%.',
          correct: false,
          why: 'This reads the hit ratio as if it were the origin load. A small change in hit ratio is a large change in miss ratio.',
        },
        {
          id: 'c',
          text: 'It decreases, because fewer responses are stored.',
          correct: false,
          why: 'Fewer hits mean more requests reach the origin, not fewer.',
        },
        {
          id: 'd',
          text: 'It does not change, because the CDN collapses the misses.',
          correct: false,
          why: 'Request collapsing merges only concurrent misses for the same key. It does not hide a general rise in misses.',
        },
      ],
      explanation: 'Origin rate = total rate × (1 − hit ratio). Watch the miss ratio when you plan origin capacity.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'The catalog API runs behind a CDN. The edge hit ratio is 92%, and the origin serves 400 requests per second. A mobile release adds the query parameter `session=<uuid>` to every product request for analytics.',
    },
    {
      kind: 'p',
      text: 'Within ten minutes the hit ratio drops to 9%. The origin receives 4,500 requests per second. Database CPU is at 95%, and the catalog p99 is 3 s. Nobody changed the API code.',
    },
  ],
  segments: [
    {
      id: '05.2.s1',
      heading: 'Edge, shield, and origin',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:cdn|CDN}} has many {{term:pop|POPs}}, and each POP keeps its own cache. Some CDNs add a middle tier, the {{term:origin-shield|origin shield}}. All POPs then send their misses to one place.',
        },
        {
          kind: 'p',
          text: 'On a miss at the edge, the edge asks the shield. On a miss at the shield, the shield asks the {{term:origin-server|origin}}. The shield also merges identical concurrent misses into one origin request. This is {{term:request-collapsing|request collapsing}}.',
        },
        { kind: 'diagram', diagramId: 'd05-cdn-tiers', caption: 'Step through two misses at two POPs. Only the first miss reaches the origin.' },
        {
          kind: 'ask',
          question: 'Why does the origin see fewer requests with a shield, when the hit ratio at each POP is the same?',
          answer:
            'Without a shield, each POP fetches each object from the origin once per TTL. With 50 POPs, that is up to 50 origin requests per object per TTL. With a shield, the shield fetches it once, and the POPs fetch from the shield.',
        },
      ],
    },
    {
      id: '05.2.s2',
      heading: 'The cache key decides which requests are the same',
      blocks: [
        {
          kind: 'p',
          text: 'The CDN finds a stored response by the {{term:cache-key|cache key}}. The default key is usually the host and the path. You add query parameters, headers, or cookies to the key in the CDN configuration.',
        },
        {
          kind: 'p',
          text: 'Every input that changes the response must be in the key. Every input that does not change the response must stay out of the key. A missing input serves the wrong response. An extra input splits the cache and decreases the {{term:cache-hit-ratio|hit ratio}}.',
        },
        {
          kind: 'table',
          head: ['Request (key = host + path + `lang`)', 'Already stored', 'Result'],
          rows: [
            ['`GET /p/7?lang=de`', 'Nothing', 'Miss: first request for this key'],
            ['`GET /p/7?lang=de&utm_source=mail`', '`/p/7` + `lang=de`', 'Hit: `utm_source` is not in the key'],
            ['`GET /p/7?lang=fr`', '`/p/7` + `lang=de`', 'Miss: a different `lang` value'],
            ['`GET /p/7?lang=de` with another `Authorization`', '`/p/7` + `lang=de`', 'Hit: the header is not in the key'],
            ['`GET /p/7?lang=de&session=9f1c…`, key has all parameters', '`/p/7` + `lang=de`', 'Miss: each session value makes a new key'],
          ],
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'A CDN that honors {{term:vary|Vary}} stores one copy for each value of the named header. `Vary: User-Agent` can create thousands of copies of one object, and the hit ratio falls near zero. Normalize the header, or put a small derived value in the key.',
        },
      ],
    },
    {
      id: '05.2.s3',
      heading: 'Freshness: how long the edge keeps a response',
      blocks: [
        {
          kind: 'p',
          text: 'The origin controls freshness with {{term:cache-control}}. A shared cache uses `s-maxage` first, then `max-age`. The directives `private` and `no-store` tell a shared cache not to store the response. Most CDNs also have minimum, default, and maximum TTL settings that can override the origin.',
        },
        {
          kind: 'p',
          text: 'When a stored copy is stale, the edge revalidates it with `If-None-Match` and the stored {{term:etag|ETag}}. A `304 Not Modified` is small, but it is still one origin request. With `stale-while-revalidate`, the edge serves the stale copy while it refreshes in the background.',
        },
        {
          kind: 'table',
          head: ['Origin header', 'Edge behavior', 'Use for'],
          rows: [
            ['`public, s-maxage=600`', 'Stores for 10 minutes', 'Data that is the same for all users'],
            ['`private, max-age=60`', 'Does not store; the client can store', 'Data for one user'],
            ['`no-store`', 'Nobody stores it', 'Tokens, payment data'],
            ['`s-maxage=60, stale-if-error=600`', 'Serves a stale copy for up to 10 minutes if the origin fails', 'Read paths that must survive an origin outage'],
            ['No `Cache-Control` header', 'Uses the CDN default TTL, which can be 24 hours', 'Nothing: always send an explicit header'],
          ],
        },
        {
          kind: 'notice',
          level: 'note',
          text: 'CloudFront stores some 4xx and 5xx error responses for 10 seconds by default. Other CDNs use other values. Check the error caching TTL of your CDN.',
        },
      ],
    },
    {
      id: '05.2.s4',
      heading: 'Unkeyed inputs and cache poisoning',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:shared-cache|shared cache}} serves one stored copy to every request with the same key. The origin header rules for personal data still apply. At the CDN you must also check the inputs that the origin reads but the key does not contain.',
        },
        {
          kind: 'p',
          text: '{{term:cache-poisoning|Cache poisoning}} uses such an unkeyed input. The attacker sends a header that is not in the key, such as `X-Forwarded-Host`. The origin uses it to build a URL in the response, and the edge stores that response for all users.',
        },
        {
          kind: 'table',
          head: ['Input the origin reads', 'In the key?', 'Risk'],
          rows: [
            ['`Authorization` or session cookie', 'No', 'One user gets the data of another user'],
            ['`Accept-Language`', 'No', 'Users get the language of the first caller'],
            ['`X-Forwarded-Host`, `X-Original-URL`', 'No', 'Attacker-controlled links or redirects stored for all users'],
            ['Query parameter `lang`', 'Yes', 'None; each value gets its own copy'],
          ],
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'A CDN setting can override the origin. On CloudFront, a minimum TTL above 0 can store a response that says `no-store`. A personal route then leaks data even when the service code is correct.',
        },
        {
          kind: 'ask',
          question: 'The origin sends `Cache-Control: public, s-maxage=60` on `GET /api/me`. The key is the host and the path. What do users see?',
          answer:
            'For 60 seconds after each miss, every user who calls `/api/me` through that POP gets the profile of the user who caused the miss. The fix is `Cache-Control: private, no-store` on that route, and a CDN rule that never stores `/api/me`.',
        },
      ],
    },
    {
      id: '05.2.s5',
      heading: 'CDN rules that store private responses',
      blocks: [
        {
          kind: 'p',
          text: 'The origin header is only one input. The CDN rule for the path can override it. A correct `Cache-Control: private` from the service does not help when the edge rule ignores it.',
        },
        {
          kind: 'table',
          head: ['Rule setting', 'Effect', 'Safe value'],
          rows: [
            ['Minimum TTL above 0 (CloudFront `min_ttl`)', 'Stores every response for at least that time, even with `private` or `no-store`', '0 on any path that can return personal data'],
            ['"Cache everything" or "ignore origin headers" rule (other CDNs)', 'Stores responses whatever the origin says', 'Only on paths with static, public content'],
            ['Session cookie or token sent to the origin, but not in the key', 'The origin builds a personal response, and the edge stores it under a shared key', 'No session data on a cached path'],
            ['Default TTL above 0, and a route with no `Cache-Control`', 'Stores the personal response of a route that forgot the header', 'Default TTL 0 on API paths; an explicit header on every route'],
          ],
        },
        {
          kind: 'p',
          text: 'A response with `Set-Cookie` is the worst case. If the edge stores it, every user who gets the stored copy also gets the same session cookie. Those users then act as the first user. CDN defaults for `Set-Cookie` differ, so do not depend on them.',
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'On CloudFront, the managed policy `CachingOptimized` has a minimum TTL of 1 s. At 1,000 requests per second to `/api/me` at one POP, 1 s of storage gives one profile to about 1,000 users. Use the managed `CachingDisabled` policy on personal API paths.',
        },
        {
          kind: 'ask',
          question: 'Why is a CDN rule that never stores `/api/*` safer than a correct header on each personal route?',
          answer:
            'A header must be correct on every route, and one new route can forget it. A path rule protects all routes under the path, including routes that do not exist yet. Then list the public API paths that you want to cache as exceptions.',
        },
      ],
    },
    {
      id: '05.2.s6',
      heading: 'Hit ratio and origin load',
      blocks: [
        {
          kind: 'p',
          text: 'The origin receives only the misses: origin rate = total rate × (1 − hit ratio). The miss ratio drives the origin load. A change from 99% to 98% hit ratio doubles the origin load.',
        },
        {
          kind: 'table',
          head: ['Total rate', 'Hit ratio', 'Origin rate'],
          rows: [
            ['10,000 rps', '99%', '100 rps'],
            ['10,000 rps', '95%', '500 rps'],
            ['10,000 rps', '90%', '1,000 rps'],
            ['10,000 rps', '0% (full invalidation or CDN bypass)', '10,000 rps'],
          ],
        },
        {
          kind: 'p',
          text: 'A full {{term:cdn-invalidation|invalidation}} sends all traffic to the origin until the caches fill again. Size the origin for that cold-cache rate, or invalidate a few paths at a time. Where you can, put a version in the path, so a new version gets a new key.',
        },
      ],
    },
  ],
  worked: {
    title: 'Predict hits and misses for six requests',
    problem: [
      {
        kind: 'p',
        text: 'The CDN key is the host, the path, and the query parameter `lang`. The origin sends `Cache-Control: public, s-maxage=300` for products and `private, no-store` for `/api/cart`. All requests go to one POP, and the cache is empty at the start.',
      },
      {
        kind: 'artifact',
        artifact: {
          title: 'requests at one POP',
          language: 'text',
          lines: [
            '1  10:00:00  GET /api/products/7?lang=en',
            '2  10:00:20  GET /api/products/7?lang=en&utm_source=mail',
            '3  10:01:00  GET /api/products/7?lang=de',
            '4  10:02:00  GET /api/cart            (user A)',
            '5  10:02:10  GET /api/cart            (user A)',
            '6  10:06:10  GET /api/products/7?lang=en',
          ],
        },
      },
    ],
    steps: [
      {
        text: 'Request 1: the key `/api/products/7` + `lang=en` is not stored. Miss. The edge keeps the response for 300 s, until 10:05:00.',
        fade: 0,
      },
      { text: 'Request 2: `utm_source` is not in the key, so the key is the same as for request 1. Hit.', fade: 1 },
      { text: 'Request 3: `lang=de` makes a new key. Miss. The edge now keeps a second copy.', fade: 1 },
      {
        text: 'Requests 4 and 5: the origin sends `private, no-store`, so the edge stores nothing. Both are misses, and both go to the origin.',
        fade: 0,
      },
      {
        text: 'Request 6: the copy from request 1 expired at 10:05:00. The edge must contact the origin, with a revalidation if it has an `ETag`. It counts as origin load.',
        fade: 2,
      },
      { text: 'Count: 1 hit out of 6 requests. The hit ratio of this sample is about 17%.', fade: 2 },
    ],
    result:
      'Only request 2 is a hit. Parameters outside the key help the hit ratio. Personal responses and expired copies always reach the origin.',
  },
  failureModes: [
    {
      title: 'Cache-key explosion',
      symptom: 'The hit ratio falls from above 90% to below 10% after a client release. The origin load rises tenfold, and the API code did not change.',
      signals:
        'The CDN hit-ratio metric drops in one step. The origin request rate at the ALB rises from 400 to 4,500 per second. CDN logs show a new query parameter with a unique value on each request.',
      fix: 'Use an allow list of query parameters in the key, never "all". Strip unknown parameters at the edge. Alert on a drop in hit ratio.',
    },
    {
      title: 'One user sees the data of another user',
      symptom: 'Users report that they see the name or the orders of a different account.',
      signals:
        'CDN logs show `Hit` results for `/api/me` or `/api/session`. Several users get the same `Set-Cookie` value. The origin sends `public` or no header, or the cache policy of the path has a minimum TTL above zero.',
      fix: 'Treat it as a security incident. Invalidate the path, send `private, no-store` on personal routes, and add a CDN rule that never stores authenticated routes. Add a test that checks the header on every route.',
    },
    {
      title: 'Cached errors make an outage longer',
      symptom: 'The origin recovers at 10:04, but clients get 503 until 10:09.',
      signals:
        'CDN logs show stored 503 responses after the origin recovered. The origin sent `Cache-Control: max-age=300` on its 503 response, or the CDN error caching TTL is 300 s.',
      fix: 'Send `Cache-Control: no-store` on 5xx responses, and keep the error caching TTL at a few seconds. Use `stale-if-error` to serve the last good copy instead of the error.',
    },
  ],
  drill: {
    id: '05.2.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt:
      'An agent wrote this CloudFront change to decrease the origin load of the shop API. The origin sends `Cache-Control: private, no-store` on `/api/me`, `/api/cart`, and `/api/session`. Mark the lines with defects.',
    artifact: {
      title: 'infra/cdn.tf',
      language: 'hcl',
      lines: [
        '# cdn.tf (agent output). Goal: decrease the origin load of the shop API.',
        '# /api/products/* is public, but shows member prices when the sid cookie is present. GET /api/session renews sid.',
        'resource "aws_cloudfront_cache_policy" "api_short" {',
        '  name        = "api-short"',
        '  min_ttl     = 30 # keep hot API responses at the edge',
        '  default_ttl = 60',
        '  max_ttl     = 300',
        '  parameters_in_cache_key_and_forwarded_to_origin {',
        '    cookies_config { cookie_behavior = "none" }',
        '    headers_config { header_behavior = "none" }',
        '    query_strings_config {',
        '      query_string_behavior = "whitelist"',
        '      query_strings { items = ["lang", "page"] }',
        '    }',
        '    enable_accept_encoding_brotli = true',
        '    enable_accept_encoding_gzip   = true',
        '  }',
        '}',
        '',
        'resource "aws_cloudfront_origin_request_policy" "api" {',
        '  name = "api-forward"',
        '  cookies_config {',
        '    cookie_behavior = "whitelist"',
        '    cookies { items = ["sid"] }',
        '  }',
        '  headers_config {',
        '    header_behavior = "whitelist"',
        '    headers { items = ["X-Request-Id"] }',
        '  }',
        '  query_strings_config { query_string_behavior = "none" }',
        '}',
        '',
        'resource "aws_cloudfront_distribution" "shop" {',
        '  # origin, viewer_certificate, and default_cache_behavior are unchanged.',
        '  ordered_cache_behavior {',
        '    path_pattern             = "/api/products/*"',
        '    target_origin_id         = "shop-alb"',
        '    viewer_protocol_policy   = "https-only"',
        '    allowed_methods          = ["GET", "HEAD", "OPTIONS"]',
        '    cached_methods           = ["GET", "HEAD"]',
        '    cache_policy_id          = aws_cloudfront_cache_policy.api_short.id',
        '    origin_request_policy_id = aws_cloudfront_origin_request_policy.api.id',
        '  }',
        '  ordered_cache_behavior {',
        '    path_pattern             = "/api/*"',
        '    target_origin_id         = "shop-alb"',
        '    viewer_protocol_policy   = "https-only"',
        '    allowed_methods          = ["GET", "HEAD", "OPTIONS", "PUT", "POST", "PATCH", "DELETE"]',
        '    cached_methods           = ["GET", "HEAD"]',
        '    cache_policy_id          = aws_cloudfront_cache_policy.api_short.id',
        '    origin_request_policy_id = aws_cloudfront_origin_request_policy.api.id',
        '  }',
        '}',
      ],
    },
    defects: [
      {
        lines: [5, 50],
        title: 'A minimum TTL stores private and Set-Cookie responses on all `/api/*` paths',
        why: 'With `min_ttl = 30`, CloudFront stores each response for at least 30 s, even with `private, no-store`. The `/api/*` behavior uses this policy, so the `/api/me` profile goes to every caller of that POP. A stored `/api/session` response can also give its `Set-Cookie` value to other callers.',
        fix: 'Use the managed `CachingDisabled` policy on `/api/*`. Keep `min_ttl = 0` on every policy that a personal path can use, so the origin header decides.',
      },
      {
        lines: [23, 24],
        title: 'The session cookie goes to the origin, but not into the cache key',
        why: 'The products behavior sends `sid` to the origin, and the origin returns member prices for it. The key has no cookie, so the first caller after a miss sets the price for all callers. Guests see member prices, and members see guest prices.',
        fix: 'Do not send `sid` on a cached behavior. Return one public product response, and load member prices in a separate call that the edge does not store.',
      },
    ],
    decoys: [
      {
        lines: [28],
        why: 'The origin gets `X-Request-Id` for log correlation, and the response does not change with it. A forwarded value that does not change the response can stay out of the key.',
      },
      {
        lines: [48],
        why: 'CloudFront stores only `GET` and `HEAD` responses. A `POST` to `/api/session` or `/api/cart` always goes to the origin, so the long method list is safe.',
      },
    ],
    explanation:
      'Both defects pass a review of the service code, because the service sends correct headers. The edge rule overrides the header, or sends the session to the origin without a key for it. Review the CDN config as part of every cached route.',
  },
  retrieval: [
    {
      id: '05.2.r1',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d', 'a'],
      prompt:
        'A product API gets 20,000 requests per second at the CDN, with a hit ratio of 95%. A new key setting drops the hit ratio to 80%. Estimate the new origin request rate.',
      unit: 'rps',
      answer: 4000,
      tolerance: { kind: 'ratio', factor: 1.5 },
      steps: [
        'Before: 20,000 × (1 − 0.95) = 1,000 rps at the origin.',
        'After: 20,000 × (1 − 0.80) = 4,000 rps at the origin.',
        'The hit ratio dropped by 15 points, but the origin load is four times larger.',
      ],
      explanation:
        'Plan origin capacity from the miss ratio. A key change that looks small can multiply origin load, so test the key with real traffic samples first.',
    },
    {
      id: '05.2.r2',
      type: 'choice',
      exercise: 'review',
      proofs: ['b'],
      multiple: true,
      prompt:
        'The CDN key is the host and the path only. Each response below has `Cache-Control: public, s-maxage=60`. Which responses are unsafe to store? Select all that apply.',
      options: [
        {
          id: 'a',
          text: '`GET /api/me`, which returns the profile of the caller.',
          correct: true,
          why: 'The response depends on the caller, and the key does not. Other users get this profile.',
        },
        {
          id: 'b',
          text: '`GET /api/products/7`, which is the same for every caller.',
          correct: false,
          why: 'No input outside the key changes this response. It is a correct use of a shared cache.',
        },
        {
          id: 'c',
          text: 'A login response that contains `Set-Cookie` with a session ID.',
          correct: true,
          why: 'RFC 9111 lets a shared cache store a response with `Set-Cookie`. Other users would receive the stored cookie and take over the session.',
        },
        {
          id: 'd',
          text: '`GET /api/prices?region=eu`, where the price depends on `region`.',
          correct: true,
          why: 'The query string is not in this key. A US caller can get the EU price, which is a wrong result.',
        },
      ],
      explanation:
        'A response is safe in a shared cache only when every input that changes it is in the key. Personal data and session cookies must never be stored there.',
    },
    {
      id: '05.2.r3',
      type: 'order',
      exercise: 'order',
      proofs: ['a'],
      prompt: 'Put the events of an edge miss with an origin shield in order.',
      items: [
        { id: 'a', text: 'The client sends the request to the nearest POP.' },
        { id: 'b', text: 'The POP finds no fresh copy for the key.' },
        { id: 'c', text: 'The POP sends the request to the origin shield.' },
        { id: 'd', text: 'The shield misses, sends one request to the origin, and holds identical requests.' },
        { id: 'e', text: 'The origin answers with a `Cache-Control` header.' },
        { id: 'f', text: 'The shield stores the response and answers the POP.' },
        { id: 'g', text: 'The POP stores the response and answers the client.' },
      ],
      explanation:
        'Each tier checks its own cache before it asks the next tier. Both tiers store the response on the way back, so the next miss at any POP stops at the shield.',
    },
    {
      id: '05.2.r4',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c'],
      justify: true,
      prompt:
        'Product prices change several times a day. The product API gets 15,000 requests per second at peak. A price change must be visible within 1 minute. Which caching plan do you choose?',
      options: [
        {
          id: 'a',
          text: '`public, s-maxage=30, stale-while-revalidate=30` on the product responses.',
          correct: true,
          why: 'The worst case staleness is 30 + 30 = 60 s, inside the requirement. Each POP refreshes each key about once per 30 s, so the origin load stays small.',
        },
        {
          id: 'b',
          text: '`public, s-maxage=86400`, and invalidate each product path on every price change.',
          correct: false,
          why: 'Invalidation is asynchronous, and some CDNs charge per path. A missed or failed invalidation leaves a wrong price for a day, so the correctness depends on a side process.',
        },
        {
          id: 'c',
          text: '`no-store`, so every request gets the current price.',
          correct: false,
          why: 'All 15,000 rps reach the origin. The requirement allows 1 minute of staleness, so this pays a large capacity cost for nothing.',
        },
        {
          id: 'd',
          text: '`public, max-age=3600` so that clients also keep the response.',
          correct: false,
          why: 'Clients keep the old price for an hour, and no CDN invalidation can reach a client cache. This breaks the 1 minute requirement.',
        },
      ],
      explanation:
        'Bound staleness with a TTL when a short delay is acceptable. Use invalidation as an extra, not as the only way to be correct.',
    },
    {
      id: '05.2.r5',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'A response has `Cache-Control: public, s-maxage=60, stale-if-error=600`. The edge stored it at 12:00:00. The origin starts to return 503 at 12:03:00. What does a client get from the edge at 12:05:00?',
      options: [
        {
          id: 'a',
          text: 'The stale stored copy, because it is less than 600 s past its freshness time.',
          correct: true,
          why: 'The copy expired at 12:01:00. At 12:05:00 it is 240 s stale, inside the 600 s window, so the edge serves it instead of the error.',
        },
        {
          id: 'b',
          text: 'The 503 from the origin, because the copy expired at 12:01:00.',
          correct: false,
          why: 'That is the behavior without `stale-if-error`. The directive exists for this case.',
        },
        {
          id: 'c',
          text: 'A 504 from the edge.',
          correct: false,
          why: 'The origin answered with a 503, so there is no timeout. And the edge has a usable stale copy.',
        },
        {
          id: 'd',
          text: 'The stale copy only if the client sent `max-stale`.',
          correct: false,
          why: '`stale-if-error` in the response is enough for a CDN that supports it. The client does not need to ask.',
        },
      ],
      explanation:
        '`stale-if-error` turns the CDN into a fallback during origin failures. Check that your CDN supports it, and that stale data is acceptable for the route.',
    },
    {
      id: '05.2.r6',
      type: 'defect',
      exercise: 'defect',
      proofs: ['b'],
      prompt:
        'An agent wrote these routes for the catalog API. The CDN key is the host, the path, and all query parameters. The CDN forwards all headers to the origin, ignores `Vary`, and obeys `Cache-Control`. Mark the lines with defects.',
      artifact: {
        title: 'catalog/routes.ts',
        language: 'ts',
        lines: [
          '// catalog/routes.ts (agent output)',
          "import { Router } from 'express';",
          "import { products, pricing, auth } from './deps';",
          '',
          'export const router = Router();',
          '',
          "router.get('/api/products/:id', async (req, res) => {",
          "  const lang = req.acceptsLanguages('en', 'de', 'fr') || 'en';",
          '  const product = await products.get(req.params.id, lang);',
          '  if (!product) {',
          '    // Protect the origin from repeated misses.',
          "    res.set('Cache-Control', 'public, s-maxage=86400');",
          "    return res.status(404).json({ error: 'not_found' });",
          '  }',
          "  res.set('Cache-Control', 'public, max-age=60, s-maxage=600, stale-while-revalidate=30');",
          "  res.set('ETag', `\"${product.version}-${lang}\"`);",
          '  return res.json(product);',
          '});',
          '',
          "router.get('/api/products/:id/price', async (req, res) => {",
          '  const user = await auth.optionalUser(req.headers.authorization);',
          "  const quote = await pricing.quote(req.params.id, user?.tier ?? 'guest');",
          "  res.set('Cache-Control', 'public, s-maxage=60');",
          '  return res.json(quote);',
          '});',
        ],
      },
      defects: [
        {
          lines: [8],
          title: 'The language comes from a header that is not in the key',
          why: 'The response depends on `Accept-Language`, but the key has only the host, path, and query. The first caller after each miss sets the language for all callers of that POP for 10 minutes.',
          fix: 'Take the language from a `lang` query parameter, which is in the key. Or add a normalized language value to the CDN key.',
        },
        {
          lines: [12],
          title: 'A 404 is stored for one day',
          why: 'A product that is created after the first miss stays "not found" at the edge for up to 24 hours. Invalidation is then the only way to show it.',
          fix: 'Store 404 responses for a short time, such as `public, s-maxage=30`, or send `no-store` and protect the origin with request collapsing.',
        },
        {
          lines: [23],
          title: 'A price for one customer tier is stored for everybody',
          why: 'The price depends on the caller tier from `Authorization`, which is not in the key. A gold-tier price can go to guests, and a guest price can go to gold customers.',
          fix: 'Send `private, no-store` on this route. If the load is too high, return a tier-independent list price that can be cached, and compute the tier price in a separate uncached call.',
        },
      ],
      decoys: [
        {
          lines: [15],
          why: 'Different TTLs for clients and the CDN are correct. Clients keep it 60 s, and the CDN keeps it 10 minutes and refreshes in the background.',
        },
        {
          lines: [16],
          why: 'An `ETag` from the product version and the language is different for each representation. It lets the edge revalidate with a cheap 304.',
        },
      ],
      explanation:
        'Each defect is a mismatch between the inputs of a response and the cache key, or a TTL that does not fit the data. None of them fail in a test with one user. They fail in production, when many users share one POP.',
    },
  ],
  checklist: [
    'Each cached route lists the inputs that change its response. Each input is in the key through an allow list, never "all".',
    'API paths with personal data or `Set-Cookie` use a CDN policy with all TTLs at 0, and no session cookie goes to a cached path.',
    'Routes that depend on `Authorization` or a session cookie send `private` or `no-store`.',
    'Error responses send `no-store` or a TTL of a few seconds.',
    'The origin can carry the load of a cold cache, or the plan avoids full invalidations.',
    'The response does not use headers outside the key, such as `X-Forwarded-Host`, to build URLs.',
  ],
  glossary: ['cache-key', 'cache-hit-ratio', 'origin-shield', 'request-collapsing', 'cache-poisoning', 'cdn-invalidation'],
};
