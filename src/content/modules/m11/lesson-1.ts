import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'cache-layer',
    term: 'Cache layer',
    definition:
      'One place on a request path that can answer from a stored copy. Examples are the client HTTP cache, a CDN, a gateway cache, an L1 or L2 cache, and the database buffer cache. A hit at one layer removes the work of all layers behind it.',
  },
  {
    id: 'private-cache',
    term: 'Private cache',
    definition:
      'A cache that stores data for one user or one client only, such as the HTTP cache of a mobile app. It never serves its entries to another user.',
  },
  {
    id: 'in-process-cache',
    term: 'In-process cache (L1)',
    definition:
      'A cache in the memory of one service process, such as a bounded LRU map. A read costs microseconds and no network call. Each pod has its own copy, so pods can hold different values.',
  },
  {
    id: 'distributed-cache',
    term: 'Distributed cache (L2)',
    definition:
      'A cache that runs as a separate server, such as Redis, Valkey or Memcached. All pods of a service share it. A read costs a network round trip, usually 0.2 to 1 ms inside one zone.',
    aws: 'Amazon ElastiCache (Valkey, Redis OSS, Memcached)',
    gcp: 'Memorystore',
    azure: 'Azure Managed Redis',
  },
  {
    id: 'key-normalization',
    term: 'Key normalization',
    definition:
      'The steps that turn equal requests into one equal cache key. Sort the query parameters, apply the defaults, drop unknown parameters, and fix the format of each value.',
  },
  {
    id: 'key-space-explosion',
    term: 'Key-space explosion',
    definition:
      'A fast growth in the number of distinct cache keys, usually from inputs that are not normalized. The hit ratio falls, evictions rise, and an attacker can fill the cache memory on purpose.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd11-cache-layers',
    title: 'Cache layers on one request path',
    cols: 4,
    rows: 3,
    groups: [
      { id: 'g-vpc', label: 'VPC', col: 2, row: 0, w: 2, h: 3 },
      { id: 'g-proc', label: 'service process', col: 2, row: 1, w: 2, h: 1 },
    ],
    nodes: [
      { id: 'cl', kind: 'client', label: 'Mobile app', sub: 'HTTP cache', col: 0, row: 0 },
      { id: 'cdn', kind: 'cache', label: 'CDN edge', sub: 'shared', col: 1, row: 0 },
      { id: 'gw', kind: 'balancer', label: 'API gateway', sub: 'response cache', col: 2, row: 0 },
      { id: 'svc', kind: 'service', label: 'orders service', sub: 'handler', col: 2, row: 1 },
      { id: 'l1', kind: 'cache', label: 'L1 map', sub: 'per pod', col: 3, row: 1 },
      { id: 'l2', kind: 'cache', label: 'Redis (L2)', sub: 'shared by pods', col: 2, row: 2 },
      { id: 'db', kind: 'datastore', label: 'PostgreSQL', sub: 'buffer cache', col: 3, row: 2 },
    ],
    edges: [
      { id: 'e1', from: 'cl', to: 'cdn', kind: 'sync', label: 'miss' },
      { id: 'e2', from: 'cdn', to: 'gw', kind: 'sync', label: 'miss' },
      { id: 'e3', from: 'gw', to: 'svc', kind: 'sync', label: 'miss' },
      { id: 'e4', from: 'svc', to: 'l1', kind: 'sync', label: 'get' },
      { id: 'e5', from: 'svc', to: 'l2', kind: 'sync', label: 'L1 miss' },
      { id: 'e6', from: 'svc', to: 'db', kind: 'sync', label: 'L2 miss' },
    ],
    steps: [
      {
        caption: 'The app checks its own HTTP cache first. A hit there sends no request at all.',
        active: ['cl'],
      },
      {
        caption: 'The CDN edge is a shared cache near the user. A hit there stops the request before it reaches your network.',
        active: ['cl', 'cdn', 'e1'],
        packet: 'e1',
      },
      {
        caption: 'The API gateway can keep a response cache. Its key holds only the parameters that you select.',
        active: ['cdn', 'gw', 'e2'],
        packet: 'e2',
      },
      {
        caption: 'Inside the service, the L1 map answers in microseconds. Each pod has its own copy.',
        active: ['gw', 'svc', 'l1', 'e3', 'e4', 'g-proc'],
        packet: 'e4',
      },
      {
        caption: 'On an L1 miss, the service asks Redis. All pods share this layer, so one write is visible to all of them.',
        active: ['svc', 'l2', 'e5'],
        packet: 'e5',
      },
      {
        caption: 'On an L2 miss, the query runs. PostgreSQL reads hot pages from its buffer cache, not from disk.',
        active: ['svc', 'db', 'e6'],
        packet: 'e6',
      },
    ],
  },
  {
    id: 'd11-key-builder',
    title: 'Inputs of a cache key',
    cols: 4,
    rows: 5,
    nodes: [
      { id: 'path', kind: 'note', label: 'path params', sub: 'resource id', col: 0, row: 0 },
      { id: 'tok', kind: 'note', label: 'verified token', sub: 'tenant, user', col: 0, row: 1 },
      { id: 'qry', kind: 'note', label: 'query params', sub: 'sorted, defaults', col: 0, row: 2 },
      { id: 'ver', kind: 'note', label: 'API version', sub: 'locale too', col: 0, row: 3 },
      { id: 'hdr', kind: 'external', label: 'X-User-Id header', sub: 'client controls', col: 0, row: 4 },
      { id: 'kb', kind: 'process', label: 'key builder', sub: 'join with ":"', col: 2, row: 2 },
      { id: 'key', kind: 'cache', label: 'cache key', sub: 'v3:ord:t:u:hash', col: 3, row: 2 },
    ],
    edges: [
      { id: 'k1', from: 'path', to: 'kb', kind: 'sync' },
      { id: 'k2', from: 'tok', to: 'kb', kind: 'sync', label: 'tenant, user' },
      { id: 'k3', from: 'qry', to: 'kb', kind: 'sync', label: 'hash' },
      { id: 'k4', from: 'ver', to: 'kb', kind: 'sync' },
      { id: 'k5', from: 'hdr', to: 'kb', kind: 'sync', label: 'never' },
      { id: 'k6', from: 'kb', to: 'key', kind: 'sync' },
    ],
    failures: ['k5'],
  },
  {
    id: 'd11-leak-path',
    title: 'A key with no user id leaks data',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'ua', kind: 'client', label: 'User A', col: 0, row: 0 },
      { id: 'ub', kind: 'client', label: 'User B', col: 0, row: 2 },
      { id: 'svc', kind: 'service', label: 'orders service', col: 1, row: 1 },
      { id: 'c', kind: 'cache', label: 'Redis', sub: 'orders:page:1', col: 2, row: 0 },
      { id: 'db', kind: 'datastore', label: 'PostgreSQL', col: 2, row: 2 },
    ],
    edges: [
      { id: 'a1', from: 'ua', to: 'svc', kind: 'sync', label: 'page 1' },
      { id: 'c1', from: 'svc', to: 'c', kind: 'sync', label: 'GET / SET' },
      { id: 'q1', from: 'svc', to: 'db', kind: 'sync', label: 'user_id = A' },
      { id: 'b1', from: 'ub', to: 'svc', kind: 'sync', label: 'page 1' },
      { id: 'r1', from: 'svc', to: 'ub', kind: 'reply', label: 'A orders', labelSide: 'b' },
    ],
    steps: [
      { caption: 'User A sends `GET /v1/me/orders?page=1`.', active: ['ua', 'svc', 'a1'], packet: 'a1' },
      { caption: 'The service reads the key `orders:page:1`. It is a miss.', active: ['svc', 'c', 'c1'], packet: 'c1' },
      { caption: 'The query filters by the user id of A from the token. The result is correct for A.', active: ['svc', 'db', 'q1'], packet: 'q1' },
      { caption: 'The service stores the orders of A under `orders:page:1`. The key has no user id.', active: ['svc', 'c', 'c1'], packet: 'c1' },
      { caption: 'User B sends the same path. The service builds the same key and gets a hit.', active: ['ub', 'svc', 'b1', 'c'], packet: 'b1' },
      { caption: 'User B receives the orders of user A. The database query never ran for B.', active: ['svc', 'ub', 'r1'], failed: ['r1'], packet: 'r1' },
    ],
  },
  {
    id: 'd11-authz-order',
    title: 'Cache below the authorization check',
    cols: 4,
    rows: 4,
    groups: [
      { id: 'g-ok', label: 'correct', col: 0, row: 0, w: 2, h: 4 },
      { id: 'g-bad', label: 'defect', col: 2, row: 0, w: 2, h: 4 },
    ],
    nodes: [
      { id: 's1', kind: 'service', label: 'handler', col: 0, row: 0 },
      { id: 'z1', kind: 'process', label: 'authz check', sub: 'every request', col: 0, row: 1 },
      { id: 'c1', kind: 'cache', label: 'cache', sub: 'data object', col: 0, row: 2 },
      { id: 'd1', kind: 'datastore', label: 'database', col: 0, row: 3 },
      { id: 's2', kind: 'service', label: 'handler', col: 2, row: 0 },
      { id: 'c2', kind: 'cache', label: 'cache', sub: 'full response', col: 2, row: 1 },
      { id: 'z2', kind: 'process', label: 'authz check', sub: 'misses only', col: 2, row: 2 },
      { id: 'd2', kind: 'datastore', label: 'database', col: 2, row: 3 },
    ],
    edges: [
      { id: 'o1', from: 's1', to: 'z1', kind: 'sync', label: 'allowed?' },
      { id: 'o2', from: 'z1', to: 'c1', kind: 'sync', label: 'then read' },
      { id: 'o3', from: 'c1', to: 'd1', kind: 'sync', label: 'miss' },
      { id: 'x1', from: 's2', to: 'c2', kind: 'sync', label: 'read first' },
      { id: 'x2', from: 'c2', to: 'z2', kind: 'sync', label: 'miss' },
      { id: 'x3', from: 'z2', to: 'd2', kind: 'sync' },
      { id: 'x4', from: 'c2', to: 's2', kind: 'reply', label: 'hit, no check', labelSide: 'b' },
    ],
    failures: ['x4'],
  },
  {
    id: 'd11-layer-markers',
    title: 'Unnamed cache layers',
    cols: 4,
    rows: 3,
    groups: [{ id: 'g-p', label: 'process', col: 2, row: 1, w: 2, h: 1 }],
    nodes: [
      { id: 'A', kind: 'client', label: 'Layer A', col: 0, row: 0 },
      { id: 'B', kind: 'cache', label: 'Layer B', col: 1, row: 0 },
      { id: 'C', kind: 'balancer', label: 'Layer C', col: 2, row: 0 },
      { id: 'svc', kind: 'service', label: 'service', col: 2, row: 1 },
      { id: 'D', kind: 'cache', label: 'Layer D', col: 3, row: 1 },
      { id: 'E', kind: 'cache', label: 'Layer E', col: 2, row: 2 },
      { id: 'F', kind: 'datastore', label: 'Layer F', col: 3, row: 2 },
    ],
    edges: [
      { id: 'm1', from: 'A', to: 'B', kind: 'sync' },
      { id: 'm2', from: 'B', to: 'C', kind: 'sync' },
      { id: 'm3', from: 'C', to: 'svc', kind: 'sync' },
      { id: 'm4', from: 'svc', to: 'D', kind: 'sync' },
      { id: 'm5', from: 'svc', to: 'E', kind: 'sync' },
      { id: 'm6', from: 'svc', to: 'F', kind: 'sync' },
    ],
  },
];

export const lesson: Lesson = {
  id: '11.1',
  title: 'Cache layers and cache keys',
  minutes: 20,
  objectives: [
    'Label the cache layers on a request path, and find a cache key that serves one user’s data to another user.',
    'State for each layer if it is shared or private, and who can invalidate it.',
    'List the request inputs that a cache key must contain for one endpoint.',
  ],
  pretest: [
    {
      id: '11.1.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'An agent caches `GET /v1/me/orders?page=1` in Redis under the key `orders:page:1` for 60 s. The query filters by the user id from the token. What do users see?',
      options: [
        {
          id: 'a',
          text: 'For 60 s after each miss, every user sees the first page of orders of the user who caused the miss.',
          correct: true,
          why: 'The key does not change from user to user. The first miss stores one user’s orders, and all other users get a hit on that entry.',
        },
        {
          id: 'b',
          text: 'Each user sees correct data, because the query filters by the user id.',
          correct: false,
          why: 'The query runs only on a miss. On a hit, the service returns the stored value and never runs the filter.',
        },
        {
          id: 'c',
          text: 'Users see correct data, but the hit ratio is low.',
          correct: false,
          why: 'The hit ratio is very high, because all users share one key. That high ratio is the symptom of the leak, not a sign of health.',
        },
        {
          id: 'd',
          text: 'Redis rejects the second SET, because the key exists.',
          correct: false,
          why: 'A plain `SET` replaces the value. Only `SET ... NX` refuses to replace an existing key.',
        },
      ],
      explanation:
        'The cache returns what it stored under the key. Every input that changes the response, here the user id, must be in the key.',
    },
    {
      id: '11.1.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A product price changes. The service deletes the Redis key at once. The CDN caches the product response for 3,600 s. When do all clients see the new price?',
      options: [
        {
          id: 'a',
          text: 'Up to 3,600 s later, unless somebody also purges the CDN.',
          correct: true,
          why: 'The CDN keeps its copy until its TTL ends. The service controls Redis, but it must send a purge call to change the CDN copy.',
        },
        {
          id: 'b',
          text: 'At once, because the Redis delete removes the old value.',
          correct: false,
          why: 'The CDN answers from its own copy and does not ask the service. The Redis delete has no effect on the outer layer.',
        },
        {
          id: 'c',
          text: 'After the Redis TTL ends.',
          correct: false,
          why: 'The Redis key is already gone. The outer layer, not the inner one, now holds the old price.',
        },
      ],
      explanation: 'Each layer keeps its copy until its own TTL ends or until somebody purges it. The service controls only its own layers.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'An agent adds Redis caching to `GET /v1/me/orders?page=1` in a shop API. The cache key is `orders:page:1`. The pull request passes all tests, because each test uses one user.',
    },
    {
      kind: 'p',
      text: 'In the next hour, support gets 14 tickets: customers see the orders of other customers. The service log shows `cache=hit key=orders:page:1` for 3,200 different user ids. You must stop the leak, find every key with the same defect, and add a review rule.',
    },
  ],
  segments: [
    {
      id: '11.1.s1',
      heading: 'Layers on the path',
      blocks: [
        {
          kind: 'p',
          text: 'A request can meet six {{term:cache-layer|cache layers}}. The outer layers are the client HTTP cache, the {{term:cdn|CDN}} and the {{term:api-gateway|API gateway}} cache. Inside the service, an {{term:in-process-cache}} sits in front of a {{term:distributed-cache}} such as Redis. The database buffer cache is the last layer.',
        },
        { kind: 'diagram', diagramId: 'd11-cache-layers', caption: 'Step through the layers from the outside in.' },
        {
          kind: 'p',
          text: 'A hit at one layer removes the cost of all layers behind it. The {{term:cache-hit-ratio|hit ratio}} of each layer decides the load on the next layer. Each layer also adds its own copy, so each layer adds its own stale time.',
        },
        {
          kind: 'ask',
          question: 'Why does an L1 cache in each pod show different values for the same key for a short time?',
          answer:
            'Each pod loads its copy at a different time. A write to the database and a delete in Redis do not reach the memory of the other pods. Each L1 copy changes only when its own TTL ends. Keep the L1 TTL short, for example 1 to 5 s.',
        },
      ],
    },
    {
      id: '11.1.s2',
      heading: 'Shared and private scope',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:shared-cache}} serves one stored entry to many users. A {{term:private-cache}} serves one user only. A shared layer must keep every user input in the key, or it leaks data across users.',
        },
        {
          kind: 'table',
          head: ['Layer', 'Scope', 'Who can invalidate', 'Typical TTL'],
          rows: [
            ['Client HTTP cache', 'Private', 'Nobody; wait for `max-age`', 'Seconds to hours'],
            ['CDN edge', 'Shared', 'Purge call (CloudFront invalidation) or TTL', 'Seconds to a day'],
            ['API gateway cache', 'Shared', 'Flush call or TTL; client `max-age=0` only if allowed', '0–3,600 s (API Gateway REST)'],
            ['L1 in-process', 'Shared by all users of the pod', 'The service, in its own pod only', '1–5 s'],
            ['L2 Redis', 'Shared by all pods and users', 'The service: `DEL`', 'Minutes'],
            ['Database buffer cache', 'Shared, always current', 'Not needed: the database keeps it correct', 'Not applicable'],
          ],
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'On AWS API Gateway (REST APIs), a client can send `Cache-Control: max-age=0` to invalidate the cached entry. Turn on "Require authorization" for invalidation, or any client can force misses on purpose.',
        },
      ],
    },
    {
      id: '11.1.s3',
      heading: 'Key anatomy',
      blocks: [
        {
          kind: 'p',
          text: 'Every input that changes the response must be in the {{term:cache-key}}. Usual inputs are the resource id, the tenant id, the user id, the locale, the API version, and the query parameters. Take the tenant and the user from the verified token. A client header such as `X-User-Id` is outside the {{term:trust-boundary}}, so a client can set any value.',
        },
        { kind: 'diagram', diagramId: 'd11-key-builder', caption: 'Identity comes from the verified token. A client header never goes into the key.' },
        {
          kind: 'p',
          text: '{{term:key-normalization|Normalize the query}} before it goes into the key. Sort the parameters, apply defaults, drop unknown parameters, and then hash the result. A version prefix such as `v3:` lets you drop all old keys at once when the value format changes.',
        },
      ],
    },
    {
      id: '11.1.s4',
      heading: 'Leak paths',
      blocks: [
        { kind: 'diagram', diagramId: 'd11-leak-path', caption: 'The query was correct. The key was not.' },
        {
          kind: 'list',
          items: [
            '**Identity not in the key.** The first user to miss fills the entry for all users.',
            '**No delimiter.** `"u" + 1 + 23` and `"u" + 12 + 3` both give `u123`. Two users share one entry.',
            '**A secret in the key.** A raw bearer token in the key is stored in Redis and printed in logs and slow-log entries.',
            '**Raw query parameters.** An attacker adds `&x=<random>` to each request. Every request is a miss and a new key: a {{term:key-space-explosion}}.',
          ],
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'A cross-user leak is a security incident. Stop it first: turn off the cache path or bump the key prefix. Then delete the bad keys and find the users who saw other users’ data.',
        },
      ],
    },
    {
      id: '11.1.s5',
      heading: 'Cache below the authorization check',
      blocks: [
        {
          kind: 'p',
          text: 'Cache the data object, and run the authorization check on every request. If the cached value is a full response that already passed a check, a hit skips the check. After a role change or an access removal, the old response still returns.',
        },
        { kind: 'diagram', diagramId: 'd11-authz-order', caption: 'Left: the check runs before every read. Right: a hit returns before the check.' },
        {
          kind: 'ask',
          question: 'An admin removes a user from a project at 10:00. The project response is cached for 300 s with the user id in the key. What can the user still do?',
          answer:
            'If the cached entry holds the response and the handler returns it before the check, the user reads the project until 10:05. Run the membership check first, on every request, and cache only the project data.',
        },
      ],
    },
  ],
  worked: {
    title: 'Design the cache key for a multi-tenant report endpoint',
    problem: [
      {
        kind: 'p',
        text: 'The endpoint is `GET /v1/tenants/{t}/reports?from&to&sort`. Each tenant sees only its own reports. Users with the role `analyst` see all reports of the tenant. Other users see only their own reports.',
      },
    ],
    steps: [
      {
        text: 'List the inputs that change the response: tenant, user (for non-analysts), role, `from`, `to`, `sort`, and the API version.',
        fade: 0,
      },
      {
        text: 'Mark the source of each input. Tenant, user and role come from the verified token. The path `{t}` must equal the token tenant, or the request gets 403.',
        fade: 0,
      },
      {
        text: 'Normalize the query: sort the parameters by name, set `sort=created_desc` when it is missing, and drop unknown parameters.',
        fade: 1,
      },
      {
        text: 'Build the key with a version prefix and a `:` delimiter, and hash the normalized query: `v3:rep:{tenant}:{scope}:{sha256(query)}`. The scope is `all` for analysts and the user id for others.',
        fade: 1,
      },
      {
        text: 'Put the cache read after the tenant check and the role check, so that every request passes both checks.',
        fade: 0,
      },
      {
        text: 'Write a test with two users of different tenants and the same query. The two responses must differ, and the second request must be a miss.',
        fade: 2,
      },
    ],
    result:
      'The key is `v3:rep:{tenant}:{scope}:{hash}`. Analysts of one tenant share entries, and other users get their own. The checks run before the cache, and a two-user test protects the key.',
  },
  failureModes: [
    {
      title: 'Cross-user data',
      symptom: 'Users see the data of other users. Support tickets arrive in a cluster after a deploy.',
      signals:
        'Many log lines with one cache key and different user ids, for example `cache=hit key=orders:page:1 user_id=u_1842`, then `user_id=u_7710`. The hit ratio of the route jumps to almost 100% after the deploy.',
      fix: 'Add the tenant and user id from the token to the key. Bump the key version prefix so that no old key is read again. Delete the old prefix with `SCAN` and `UNLINK`, not `KEYS`.',
    },
    {
      title: 'Key-space explosion',
      symptom: 'Redis memory fills, and the hit ratio of the route falls from 90% to 5%.',
      signals:
        'The key count grows 10 times in one day. `evicted_keys` rises. A sample of keys shows the same path with different raw query strings, such as unknown parameters or a different parameter order.',
      fix: 'Normalize the query, allow-list the parameters that change the response, and cap the key length. Rate-limit clients that send unknown parameters.',
    },
    {
      title: 'Two layers hide a fix',
      symptom: 'The service returns the new value, but clients get the old value for one hour.',
      signals:
        'A direct call to the service shows the new value. The CDN response has `Age: 2400` and `X-Cache: Hit from cloudfront`. The CDN TTL is 3,600 s and the Redis TTL is 300 s.',
      fix: 'Invalidate the inner layer first, then purge the outer layer. Set each outer TTL from the staleness limit of the data, not from the hit ratio.',
    },
  ],
  drill: {
    id: '11.1.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt:
      'An agent added a Redis cache to two endpoints of a multi-tenant billing API. Review the code. Mark every line with a defect.',
    artifact: {
      title: 'billing/cache.ts and billing/invoices.ts (agent output)',
      language: 'ts',
      lines: [
        '// billing/cache.ts',
        "import Redis from 'ioredis';",
        'export const redis = new Redis(process.env.REDIS_URL!);',
        '',
        'export function cacheKey(...parts: (string | number)[]): string {',
        "  return 'bill:v1:' + parts.join('');",
        '}',
        '',
        '// billing/invoices.ts',
        '// Table invoices: PRIMARY KEY (tenant_id, invoice_no). invoice_no restarts at 1 for each tenant.',
        '// req.auth is set by the JWT middleware after it verifies the token signature.',
        "router.get('/v1/invoices/:invoiceNo', async (req, res) => {",
        '  const { tenantId } = req.auth;',
        "  const key = cacheKey('inv:', req.params.invoiceNo, req.query.expand ?? '');",
        '  const hit = await redis.get(key);',
        '  if (hit) return res.json(JSON.parse(hit));',
        '  const invoice = await db.one(',
        "    'SELECT * FROM invoices WHERE tenant_id = $1 AND invoice_no = $2',",
        '    [tenantId, req.params.invoiceNo],',
        '  );',
        "  await redis.set(key, JSON.stringify(invoice), 'EX', 60);",
        '  res.json(invoice);',
        '});',
        '',
        "router.get('/v1/me/invoices', async (req, res) => {",
        '  const { tenantId, userId } = req.auth; // numeric user ids, unique across tenants',
        '  const page = Number(req.query.page ?? 1);',
        "  const key = cacheKey('mine:', userId, page);",
        '  const hit = await redis.get(key);',
        '  if (hit) return res.json(JSON.parse(hit));',
        '  const rows = await db.any(',
        "    'SELECT * FROM invoices WHERE tenant_id = $1 AND created_by = $2 ORDER BY invoice_no DESC LIMIT 20 OFFSET $3',",
        '    [tenantId, userId, (page - 1) * 20],',
        '  );',
        "  await redis.set(key, JSON.stringify(rows), 'EX', 60);",
        '  res.json(rows);',
        '});',
      ],
    },
    defects: [
      {
        lines: [14],
        title: 'The invoice key has no tenant id (security)',
        why: 'Invoice numbers restart at 1 for each tenant. Tenant B asks for invoice 1042 and gets the cached invoice 1042 of tenant A. The SQL filter by tenant runs only on a miss.',
        fix: "Put the tenant from the verified token in the key: `cacheKey('inv', tenantId, req.params.invoiceNo, expand)`. Allow-list the `expand` values. Bump the prefix to `bill:v2:` so that no old entry is read.",
      },
      {
        lines: [6, 28],
        title: 'Key parts are joined with no delimiter',
        why: 'Line 6 joins the parts with no delimiter. On line 28, user 4 on page 12 and user 41 on page 2 both get the key `bill:v1:mine:412`. One user receives the invoice list of the other user.',
        fix: "Join with a delimiter that cannot appear in a part, such as `parts.join(':')`, and hash or escape free-text parts. Add a two-user test that must miss.",
      },
    ],
    decoys: [
      {
        lines: [21],
        why: '`EX 60` gives the entry a 60 s TTL, and `JSON.stringify` stores the row as text. `JSON.parse` on line 16 restores it. This is correct.',
      },
      {
        lines: [13],
        why: 'The tenant comes from `req.auth`, which the middleware sets after it verifies the token signature. This is the trusted source. The defect is that line 14 does not use it.',
      },
    ],
    explanation:
      'Both endpoints filter correctly in SQL, so a one-user test passes. The cache sits in front of that filter, so the key must carry every identity input, in parts that cannot merge. Test keys with two users and two tenants.',
  },
  retrieval: [
    {
      id: '11.1.r1',
      type: 'match',
      exercise: 'label',
      proofs: ['a'],
      diagramId: 'd11-layer-markers',
      prompt: 'The diagram shows the cache layers of one request path with no names. Match each layer to its name.',
      pairs: [
        { id: 'a', left: 'Layer A', right: 'Client HTTP cache (private)' },
        { id: 'b', left: 'Layer B', right: 'CDN edge (shared, purge call needed)' },
        { id: 'c', left: 'Layer C', right: 'API gateway response cache' },
        { id: 'd', left: 'Layer D', right: 'In-process L1 cache (one copy per pod)' },
        { id: 'e', left: 'Layer E', right: 'Distributed L2 cache (shared by all pods)' },
        { id: 'f', left: 'Layer F', right: 'Database buffer cache (always current)' },
      ],
      explanation:
        'From the outside in: client, CDN, gateway, then the L1 cache inside the process, the shared L2 cache, and the database. A hit at each layer removes the work of the layers behind it.',
    },
    {
      id: '11.1.r2',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a', 'b'],
      prompt:
        'A search endpoint caches responses under `search:` plus the raw query string. A bot sends 500 requests per second, each with a random parameter `&r=<uuid>`. What happens to the cache?',
      options: [
        {
          id: 'a',
          text: 'Every bot request is a miss and adds a key. Memory fills, eviction removes the useful keys, and the hit ratio for real users falls.',
          correct: true,
          why: 'Each random value makes a new key. 500 new keys per second push out the popular entries, so real users also miss.',
        },
        {
          id: 'b',
          text: 'Nothing changes. Unknown parameters do not change the response, so the cache returns the same entry.',
          correct: false,
          why: 'The response is the same, but the key is not. The cache compares keys, not responses.',
        },
        {
          id: 'c',
          text: 'Redis rejects the new keys when the key count is too high.',
          correct: false,
          why: 'Redis has no key-count limit. Under an eviction policy it evicts old keys. Under `noeviction` it rejects writes only when memory is full.',
        },
        {
          id: 'd',
          text: 'Only the bot is affected, because its keys are separate.',
          correct: false,
          why: 'All keys share one memory. New bot keys evict the keys that real users read.',
        },
      ],
      explanation:
        'Normalize the query and allow-list the parameters. A key built from raw client input lets any client control the size and the hit ratio of a shared cache.',
    },
    {
      id: '11.1.r3',
      type: 'defect',
      exercise: 'review',
      proofs: ['b'],
      prompt:
        'An agent wrote this key builder for `GET /v2/projects/{id}/tasks`. Review it. Mark every line with a defect, or approve it if it has none.',
      artifact: {
        title: 'projects/task-cache-key.ts (agent output)',
        language: 'ts',
        lines: [
          "import { createHash } from 'node:crypto';",
          '',
          "const ALLOWED = ['status', 'assignee', 'sort'] as const;",
          "const DEFAULTS = { sort: 'due_asc' };",
          '',
          '// auth: set by middleware after JWT signature check; projectAccess checked before this call',
          'export function taskListKey(auth: { tenantId: string }, projectId: string, query: Record<string, string>) {',
          '  const q: Record<string, string> = { ...DEFAULTS };',
          '  for (const name of ALLOWED) if (query[name] !== undefined) q[name] = query[name];',
          '  const canonical = Object.keys(q).sort().map((k) => `${k}=${encodeURIComponent(q[k])}`).join(\'&\');',
          "  const hash = createHash('sha256').update(canonical).digest('hex').slice(0, 32);",
          '  // Task lists are the same for all members of a project, so no user id here.',
          '  return `v2:tasks:${auth.tenantId}:${projectId}:${hash}`;',
          '}',
        ],
      },
      defects: [],
      explanation:
        'Approve. The tenant comes from the verified token, and access is checked before the key is built. Only allowed parameters enter the key, in a sorted order, and the parts are joined with `:`. Line 10 encodes each value, so a value that contains `&` or `=` cannot copy another parameter. Line 12 correctly leaves out the user id, because the list does not change per user. Line 11 cuts the hash to 128 bits, which makes a collision practically impossible.',
    },
    {
      id: '11.1.r4',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a', 'b'],
      prompt:
        'A handler caches the full JSON response of `GET /v1/docs/{id}` for 600 s, under a key with the user id. On a hit it returns at once. The sharing check runs only on a miss. At 09:00 the owner removes a user from the document. What does that user see?',
      options: [
        {
          id: 'a',
          text: 'The user can still read the document until the cached entry expires, up to 09:10.',
          correct: true,
          why: 'A hit returns before the check runs. The access removal has no effect until the entry expires.',
        },
        {
          id: 'b',
          text: 'The user gets 403 at once, because the user id is in the key.',
          correct: false,
          why: 'The user id in the key stops a leak to other users. It does not re-run the check for this user.',
        },
        {
          id: 'c',
          text: 'The user gets 404, because the owner changed the document.',
          correct: false,
          why: 'A sharing change does not delete the cache entry. Nothing in the handler links the two.',
        },
      ],
      explanation:
        'Run the authorization check on every request and cache only the data object. Then an access change takes effect at the next request.',
    },
    {
      id: '11.1.r5',
      type: 'choice',
      multiple: true,
      exercise: 'recall',
      proofs: ['b'],
      prompt: 'Which values are safe and necessary inputs for the Redis key of `GET /v1/me/settings?lang=de`? Select all that apply.',
      options: [
        {
          id: 'a',
          text: 'The user id from the verified token.',
          correct: true,
          why: 'The response is per user, and the token is the trusted source of identity.',
        },
        {
          id: 'b',
          text: 'The normalized `lang` value.',
          correct: true,
          why: 'The language changes the response, so it must be in the key. Normalize the case first.',
        },
        {
          id: 'c',
          text: 'The raw bearer token.',
          correct: false,
          why: 'A token is a secret. In a key, it is stored in Redis and appears in logs and `MONITOR` output. It also changes at each refresh, so the hit ratio drops.',
        },
        {
          id: 'd',
          text: 'The value of an `X-User-Id` request header.',
          correct: false,
          why: 'A client controls this header. Another user can send any id and read that user’s cached settings.',
        },
        {
          id: 'e',
          text: 'The request id.',
          correct: false,
          why: 'It is new for each request, so every request misses and adds a key. It does not change the response.',
        },
      ],
      explanation: 'Put in the key every input that changes the response, from a trusted source. Leave out secrets and values that do not change the response.',
    },
  ],
  checklist: [
    'The key contains every input that changes the response, including the tenant id and the user id when the data is per user.',
    'Identity in the key comes from the verified token, never from a client header or a body field.',
    'Key parts are joined with a delimiter, the query is normalized and allow-listed, and the key has a version prefix.',
    'The authorization check runs on every request, before cached data returns.',
    'No secret, such as a token or a password, is in a key or in a cached value.',
    'A test with two users and two tenants proves that their entries do not mix.',
  ],
  glossary: ['cache-layer', 'private-cache', 'in-process-cache', 'distributed-cache', 'key-normalization', 'key-space-explosion'],
};
