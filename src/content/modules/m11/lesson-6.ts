import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'load-multiplier',
    term: 'Load multiplier (cache)',
    definition:
      'The factor by which the database load grows when the cache stops serving hits: 1 ÷ (1 − hit ratio). At a 95% hit ratio, the factor is 20.',
  },
  {
    id: 'fallback-limit',
    term: 'Fallback limit',
    definition:
      'A cap on the concurrent database calls that each pod makes when the cache fails. Requests over the cap get a stale value or a fast error. It is a short form of a bulkhead.',
  },
  {
    id: 'command-timeout',
    term: 'Command timeout',
    definition:
      'The longest time that a client waits for the reply to one cache command. In ioredis it is `commandTimeout`, and it has no default. Set it far below the request budget, for example 20 to 50 ms.',
  },
  {
    id: 'offline-queue',
    term: 'Offline queue',
    definition:
      'A client buffer that keeps commands while the connection is down and sends them after a reconnect. In ioredis, `enableOfflineQueue` is true by default, so requests wait instead of failing fast.',
  },
  {
    id: 'cache-failover',
    term: 'Failover (cache)',
    definition:
      'The promotion of a replica to primary after the primary fails. Clients must reconnect to the new primary through the endpoint DNS name. Writes that the replica did not receive are lost.',
    aws: 'ElastiCache Multi-AZ automatic failover',
    gcp: 'Memorystore automatic failover',
    azure: 'Azure Managed Redis high availability',
  },
  {
    id: 'cold-cache',
    term: 'Cold cache',
    definition:
      'A cache that is empty or almost empty, for example after a restart, a `FLUSHALL`, or a new node. The hit ratio is low, so the database gets almost the full read load until the cache fills.',
  },
  {
    id: 'cache-warming',
    term: 'Cache warming',
    definition:
      'Loading the most read keys into a cache at a controlled rate before it gets full traffic. The database then does not get the full miss load at once.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd11-load-multiplier',
    title: 'The cache multiplies the database load when it fails',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'svc', kind: 'service', label: 'catalog service', sub: '12,000 req/s', col: 0, row: 0 },
      { id: 'c', kind: 'cache', label: 'Redis', sub: 'hit ratio 95%', col: 2, row: 0 },
      { id: 'db', kind: 'datastore', label: 'PostgreSQL', sub: 'limit 2,500/s', col: 2, row: 1 },
    ],
    edges: [
      { id: 'h', from: 'svc', to: 'c', kind: 'sync', label: '12,000/s' },
      { id: 'm', from: 'svc', to: 'db', kind: 'sync', label: 'misses', labelSide: 'b' },
    ],
    steps: [
      { caption: 'Normal: Redis serves 95% of the reads. The database gets 12,000 × 0.05 = 600 reads per second.', active: ['svc', 'c', 'h', 'm', 'db'], packet: 'h' },
      { caption: 'Redis fails. Every read becomes a miss.', active: ['c'], failed: ['c', 'h'] },
      { caption: 'The database now gets 12,000 reads per second: 20 times the normal load and almost 5 times its limit.', active: ['svc', 'db', 'm'], failed: ['db'], packet: 'm' },
    ],
  },
  {
    id: 'd11-slow-cache',
    title: 'A slow cache holds every request',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'rq', kind: 'client', label: 'request', sub: 'budget 1,000 ms', col: 0, row: 0 },
      { id: 'svc', kind: 'service', label: 'service', col: 1, row: 0 },
      { id: 'c', kind: 'cache', label: 'Redis', sub: 'not answering', col: 3, row: 0 },
      { id: 'db', kind: 'datastore', label: 'PostgreSQL', col: 3, row: 1 },
    ],
    edges: [
      { id: 'in', from: 'rq', to: 'svc', kind: 'sync' },
      { id: 'g', from: 'svc', to: 'c', kind: 'sync', label: 'GET' },
      { id: 'q', from: 'svc', to: 'db', kind: 'sync', label: 'fallback', labelSide: 'b' },
      { id: 'out', from: 'svc', to: 'rq', kind: 'reply', label: 'too late', labelSide: 'b' },
    ],
    steps: [
      { caption: 'A request arrives with a budget of 1,000 ms.', active: ['rq', 'svc', 'in'], packet: 'in' },
      { caption: 'The `GET` goes to a primary that does not answer. A dead host sends no reset, so the client waits.', active: ['svc', 'c', 'g'], failed: ['c'], packet: 'g' },
      { caption: 'With no command timeout, the client waits for its retries and reconnects: here 2 s. The budget is gone.', active: ['svc', 'g'], failed: ['g'] },
      { caption: 'The service then falls back to the database, and the reply arrives after the caller gave up.', active: ['svc', 'db', 'q', 'out'], failed: ['out'], packet: 'q' },
      { caption: 'With a 50 ms command timeout, the fallback starts at 50 ms, and the request stays inside its budget.', active: ['svc', 'db', 'q'] },
    ],
  },
  {
    id: 'd11-fallback-limit',
    title: 'A cap on the fallback path',
    cols: 4,
    rows: 2,
    groups: [{ id: 'g-pod', label: 'one pod', col: 0, row: 0, w: 2, h: 2 }],
    nodes: [
      { id: 'h', kind: 'service', label: 'handler', sub: 'cache miss', col: 0, row: 0 },
      { id: 'lim', kind: 'process', label: 'fallback limit', sub: 'max 5 in flight', col: 1, row: 0 },
      { id: 'st', kind: 'cache', label: 'L1 stale copy', sub: 'or fast 503', col: 1, row: 1 },
      { id: 'db', kind: 'datastore', label: 'PostgreSQL', sub: 'safe 2,000/s', col: 3, row: 0 },
    ],
    edges: [
      { id: 'a', from: 'h', to: 'lim', kind: 'sync', label: 'acquire' },
      { id: 'b', from: 'lim', to: 'db', kind: 'sync', label: 'under cap' },
      { id: 'c', from: 'lim', to: 'st', kind: 'sync', label: 'over cap' },
    ],
    steps: [
      { caption: 'On a cache miss or a cache error, the handler asks the limiter for a slot.', active: ['h', 'lim', 'a'], packet: 'a' },
      { caption: 'Under the cap, the query runs. 20 pods × 5 slots ÷ 0.05 s = 2,000 queries per second at most.', active: ['lim', 'db', 'b'], packet: 'b' },
      { caption: 'Over the cap, the handler does not wait. It returns a stale L1 copy, or a fast 503 for a low-priority route.', active: ['lim', 'st', 'c'], packet: 'c' },
    ],
  },
  {
    id: 'd11-failover',
    title: 'Failover, reconnect, and a cold start',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'pods', kind: 'service', label: 'pods x20', sub: 'ioredis clients', col: 0, row: 1 },
      { id: 'dns', kind: 'balancer', label: 'primary endpoint', sub: 'DNS name', col: 1, row: 1 },
      { id: 'pri', kind: 'cache', label: 'primary', sub: 'AZ a', col: 2, row: 0 },
      { id: 'rep', kind: 'cache', label: 'replica', sub: 'AZ b', col: 2, row: 2 },
    ],
    edges: [
      { id: 'c1', from: 'pods', to: 'dns', kind: 'sync', label: 'resolve' },
      { id: 'p1', from: 'dns', to: 'pri', kind: 'link', label: 'before' },
      { id: 'p2', from: 'dns', to: 'rep', kind: 'link', label: 'after', labelSide: 'b' },
      { id: 'rp', from: 'pri', to: 'rep', kind: 'async', label: 'replicate' },
    ],
    steps: [
      { caption: 'Normal: the endpoint name points to the primary. Replication to the replica is asynchronous.', active: ['pods', 'dns', 'pri', 'c1', 'p1', 'rp'], packet: 'rp' },
      { caption: 'The primary fails. Writes that the replica did not receive are lost.', active: ['pri'], failed: ['pri', 'rp'] },
      { caption: 'The replica becomes the primary. The endpoint keeps its name, but its DNS record now points to the new primary. Clients see the change after the DNS TTL.', active: ['dns', 'rep', 'p2'] },
      { caption: 'All pods reconnect at the same moment. Each new connection needs a TCP handshake, a TLS handshake, and AUTH.', active: ['pods', 'dns', 'rep', 'c1', 'p2'], packet: 'c1' },
    ],
  },
];

export const lesson: Lesson = {
  id: '11.6',
  title: 'Cache failure modes',
  minutes: 25,
  objectives: [
    'Predict system behavior when the cache fails, and find a missing fallback limit.',
    'Diagnose a cache incident from metrics, and select the first mitigation before a root-cause action.',
    'Calculate the database load multiplier when the hit ratio goes to zero.',
  ],
  pretest: [
    {
      id: '11.6.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A cache has a 95% hit ratio, and the database gets 500 reads per second. The cache fails, and the service falls back to the database for every read. What load does the database get?',
      options: [
        {
          id: 'a',
          text: 'About 10,000 reads per second: 20 times the normal load.',
          correct: true,
          why: 'The total read rate is 500 ÷ 0.05 = 10,000. With no hits, all of it reaches the database.',
        },
        {
          id: 'b',
          text: 'About 525 reads per second: 5% more.',
          correct: false,
          why: 'The cache served 95% of the reads, not 5%. All of those reads move to the database.',
        },
        {
          id: 'c',
          text: 'About 1,000 reads per second: twice the load.',
          correct: false,
          why: 'The factor is 1 ÷ (1 − hit ratio), which is 20 at 95%. Doubling would be the factor at a 50% hit ratio.',
        },
      ],
      explanation: 'A cache with a high hit ratio is a load multiplier. Size the database or the fallback for the case when the cache is gone.',
    },
    {
      id: '11.6.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A service uses ioredis with default options. The connection to Redis drops, and reconnects keep failing. What happens to a request that sends `GET`?',
      options: [
        {
          id: 'a',
          text: 'The command waits in the offline queue and is retried for up to 20 reconnect attempts before it fails.',
          correct: true,
          why: 'By default, `enableOfflineQueue` is true and `maxRetriesPerRequest` is 20. The request waits for many seconds.',
        },
        {
          id: 'b',
          text: 'The command fails at once with a connection error.',
          correct: false,
          why: 'That needs `enableOfflineQueue: false`. The default keeps commands while the client reconnects.',
        },
        {
          id: 'c',
          text: 'The command fails after the default command timeout of 1 s.',
          correct: false,
          why: 'ioredis has no default command timeout. You must set `commandTimeout`.',
        },
      ],
      explanation: 'Client defaults favor delivery over latency. On a request path, set a short command timeout and fail fast.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'At 14:02 the only Redis node of the catalog service fails. The cluster has no replica, so ElastiCache replaces the node, and the new node starts empty. For 40 s, every cache call waits about 2 s and then fails. The service falls back to PostgreSQL for every request.',
    },
    {
      kind: 'p',
      text: 'Database reads go from 600 to 12,000 per second. The database can serve about 2,500. Database CPU is 100%, and the request p99 is 8 s. Redis is back at 14:03 with an empty cache, but the error rate stays high, and it does not recover by itself. You are the incident lead.',
    },
  ],
  segments: [
    {
      id: '11.6.s1',
      heading: 'The cache is a load multiplier',
      blocks: [
        {
          kind: 'p',
          text: 'The database is sized for the miss load. If the cache fails, the load grows by the {{term:load-multiplier}}: 1 ÷ (1 − hit ratio). At a 95% hit ratio, that is 20 times. At 99%, it is 100 times.',
        },
        { kind: 'diagram', diagramId: 'd11-load-multiplier', caption: 'Step through normal operation, then the failure.' },
      ],
    },
    {
      id: '11.6.s2',
      heading: 'A slow cache is worse than a dead cache',
      blocks: [
        {
          kind: 'p',
          text: 'A dead cache that refuses connections gives fast errors, if the client does not queue commands. A cache that does not answer makes each request wait for the cache, then for the database. With no {{term:command-timeout}}, requests wait with no limit.',
        },
        { kind: 'diagram', diagramId: 'd11-slow-cache', caption: 'The wait for the cache uses the whole request budget.' },
        {
          kind: 'p',
          text: 'In ioredis, the {{term:offline-queue}} is on by default (`enableOfflineQueue: true`), and `maxRetriesPerRequest` is 20. During a disconnect, commands queue and retry, and requests pile up in the event loop. The {{term:event-loop-lag}} rises, so all routes slow down.',
        },
        {
          kind: 'ask',
          question: 'Why does a short command timeout not make outages worse, even though more commands fail?',
          answer:
            'The command fails either way when Redis is down. A short timeout only changes how long each request waits first. The fallback starts sooner, and the requests do not pile up in memory.',
        },
      ],
    },
    {
      id: '11.6.s3',
      heading: 'The fallback limit',
      blocks: [
        {
          kind: 'p',
          text: 'Cap the concurrent database calls of the fallback path in each pod. This {{term:fallback-limit}} is a short form of a bulkhead. By Little’s law: cap = (safe database rate ÷ pods) × query latency.',
        },
        { kind: 'diagram', diagramId: 'd11-fallback-limit', caption: 'The database never gets more than the safe rate.' },
        {
          kind: 'list',
          items: [
            'Example: a safe rate of 2,000 queries per second, 20 pods, and 50 ms per query. Cap = 100 × 0.05 = 5 per pod.',
            'Over the cap, serve a stale L1 value, or fail fast with 503 for low-priority requests.',
            'Use a short cache command timeout, 20 to 50 ms, so that the fallback starts fast.',
          ],
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'A fallback with no cap turns a cache outage into a database outage. Then the cache cannot refill, because the loads time out before they can set the keys.',
        },
      ],
    },
    {
      id: '11.6.s4',
      heading: 'Failover, restart, and a cold cache',
      blocks: [
        {
          kind: 'p',
          text: 'In a {{term:cache-failover}}, the replica becomes the primary, and the DNS record of the endpoint changes to the new primary. Clients see the change after the {{term:dns-ttl|DNS TTL}}. Then all pods reconnect at once: a {{term:reconnect-storm}}.',
        },
        { kind: 'diagram', diagramId: 'd11-failover', caption: 'Step 4: every pod opens new connections in the same second.' },
        {
          kind: 'p',
          text: 'A restart or a `FLUSHALL` gives a {{term:cold-cache}}, so the miss load returns at full size. Reconnect with {{term:exponential-backoff}} and {{term:retry-jitter|jitter}}, restart nodes one at a time, and use {{term:cache-warming}} for the top keys before full traffic.',
        },
      ],
    },
    {
      id: '11.6.s5',
      heading: 'The cache as an accidental store',
      blocks: [
        {
          kind: 'p',
          text: 'Teams often put data in the cache that is not a copy of anything. A failover or a restart loses it. For each kind, state what happens when it is gone.',
        },
        {
          kind: 'table',
          head: ['Data in the cache', 'Effect of loss', 'Correct place'],
          rows: [
            ['Sessions', 'All users log out at once; a login spike follows', 'A durable store, or a cache with replicas and an accepted logout risk'],
            ['Rate-limit counters', 'Limits reset; clients get a new burst', 'Acceptable for most limits; state the risk'],
            ['Locks for jobs', 'Two workers run the same job', 'A database lease with a fencing token (later lesson)'],
            ['Write-behind data', 'Acknowledged writes are lost', 'The database first; see 11.2'],
          ],
        },
      ],
    },
  ],
  worked: {
    title: 'Failure drill: the catalog cache outage',
    problem: [
      {
        kind: 'p',
        text: 'Use the panels from the scenario. Find the cause, then select the first mitigation and the later root-cause actions. Open the hints only if you need them.',
      },
      {
        kind: 'metric',
        chart: {
          title: 'Catalog: cache hit ratio and database reads',
          unit: '% / x100 reads/s',
          x: ['14:00', '14:01', '14:02', '14:03', '14:04', '14:06', '14:08', '14:10'],
          series: [
            { label: 'cache hit ratio (%)', points: [95, 95, 0, 12, 14, 15, 16, 18] },
            { label: 'database reads (x100/s)', points: [6, 6, 120, 106, 103, 102, 101, 98] },
          ],
          threshold: { value: 25, label: 'database limit 2,500/s' },
        },
      },
      {
        kind: 'artifact',
        artifact: {
          title: 'catalog-api log, 14:02 to 14:04',
          language: 'log',
          lines: [
            '{"level":"warn","time":"2026-11-30T14:02:31.877Z","msg":"cache read failed, using database","key":"v4:product:51027","err":"MaxRetriesPerRequestError"}',
            '{"level":"error","time":"2026-11-30T14:04:11.207Z","msg":"pg pool: acquire timeout after 2000ms","waiting":212,"total":20}',
            '{"level":"warn","time":"2026-11-30T14:04:11.209Z","msg":"cache set skipped: load failed","key":"v4:product:88213"}',
            '{"level":"info","time":"2026-11-30T14:04:11.950Z","msg":"request done","route":"GET /v1/products/:id","status":503,"duration_ms":8012}',
          ],
        },
      },
      {
        kind: 'ask',
        question: 'Hint: why does the hit ratio stay low after Redis is back?',
        answer: 'The new node started empty. A key is set only when a database load succeeds. The overloaded database times out most loads, so few keys are set.',
      },
    ],
    steps: [
      { text: 'Read the timeline: the hit ratio falls to 0 at 14:02, and database reads jump at the same minute. The cache failure came first.', fade: 0 },
      { text: 'Calculate the load: 12,000 reads per second against a limit of 2,500, almost 5 times over. The loads time out, so the cache stays cold.', fade: 1 },
      { text: 'Find the defect in the service code: the fallback calls the database with no cap, and the cache client has no command timeout.', fade: 0 },
      {
        text: 'First mitigation: decrease the database load with controls that exist now. Lower the gateway rate limit on low-priority routes, or turn off a heavy feature with its flag.',
        fade: 1,
      },
      {
        text: 'Reject "restart all pods" and "FLUSHALL". Both empty caches, and a restart adds a reconnect storm. The fallback cap does not exist yet, so it cannot be the first action.',
        fade: 2,
      },
      { text: 'Root-cause actions after recovery: a command timeout, a fallback cap in code, reconnect backoff with jitter, and warming for the top keys.', fade: 0 },
    ],
    result:
      'The cause is an uncapped fallback that turned a 40 s cache outage into a database overload that did not end by itself. Shedding load lets the database recover and the cache refill. The code fixes stop a repeat.',
  },
  failureModes: [
    {
      title: 'Fallback overload',
      symptom: 'A short cache outage becomes a long outage of the whole service.',
      signals: 'The hit ratio is near 0, database reads are 20 times normal, the pool logs `acquire timeout`, and the p99 rises from milliseconds to seconds.',
      fix: 'Add a fallback cap per pod, serve stale values over the cap, and shed low-priority requests.',
    },
    {
      title: 'Slow cache stalls requests',
      symptom: 'All routes are slow, but the database looks normal.',
      signals: 'The cache call p99 sits at the client limit, for example 2,000 ms. The event-loop lag rises. Database CPU and query latency are normal.',
      fix: 'Set a command timeout of 20 to 50 ms and `enableOfflineQueue: false` for request-path calls. Fail fast to the capped fallback.',
    },
    {
      title: 'Reconnect storm and cold start',
      symptom: 'The cache is back, but errors continue, and Redis CPU is high with few commands.',
      signals: '`NewConnections` spikes, and `CurrConnections` comes near `maxclients` (65,000 on ElastiCache). After a restart or a node replacement, the hit ratio stays low.',
      fix: 'Reconnect with exponential backoff and jitter, restart nodes one at a time, and warm the top keys before full traffic.',
    },
  ],
  drill: {
    id: '11.6.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt: 'An agent wrote the cache client and the fallback helper for the catalog service. Review them against the dashboard notes. Mark every line with a defect.',
    artifact: {
      title: 'catalog/cache/client.ts and catalog/cache/get-with-fallback.ts (agent output)',
      language: 'ts',
      lines: [
        '// Dashboard (normal day): 12,000 req/s, cache hit ratio 95%, db reads 600/s, db safe limit 2,000/s, 20 pods.',
        "import Redis from 'ioredis';",
        "import { logger } from '../logger';",
        '',
        'export const redis = new Redis({',
        '  host: process.env.REDIS_HOST, // ElastiCache primary endpoint',
        '  port: 6379,',
        '  tls: {},',
        '  password: process.env.REDIS_AUTH_TOKEN,',
        '  connectTimeout: 1000,',
        '  enableOfflineQueue: true, // keep commands while we reconnect',
        '  maxRetriesPerRequest: 20,',
        '  retryStrategy: () => 50, // reconnect fast so the cache is back quickly',
        '});',
        '',
        'export async function getWithFallback<T>(key: string, load: () => Promise<T>, ttlSec: number): Promise<T> {',
        '  let cached: string | null = null;',
        '  try {',
        '    cached = await redis.get(key);',
        '  } catch (err) {',
        "    logger.warn({ err, key }, 'cache read failed, using database');",
        '  }',
        '  if (cached !== null) return JSON.parse(cached) as T;',
        '  const value = await load(); // PostgreSQL, pool max 20 per pod',
        '  redis',
        "    .set(key, JSON.stringify(value), 'EX', ttlSec)",
        "    .catch((err) => logger.warn({ err, key }, 'cache set failed'));",
        '  return value;',
        '}',
      ],
    },
    defects: [
      {
        lines: [11, 12],
        title: 'No command timeout, and commands queue during a disconnect',
        why: 'With the offline queue on, 20 retries, and no `commandTimeout`, a `GET` can wait for many seconds during a failover. Requests pile up, and each one waits longer than its budget.',
        fix: 'Set `commandTimeout: 50`, `enableOfflineQueue: false`, and `maxRetriesPerRequest: 1` for request-path calls. Fall back at once on an error.',
      },
      {
        lines: [24],
        title: 'The fallback has no concurrency cap',
        why: 'When the cache fails, all 12,000 requests per second go to the database, 6 times its safe limit. The pool of 20 per pod queues the rest, so requests time out and the cache cannot refill.',
        fix: 'Wrap `load()` in a per-pod limiter of about 5 in flight: (2,000 ÷ 20 pods) × 0.05 s per query. Over the cap, serve a stale L1 value or return 503 fast.',
      },
      {
        lines: [13],
        title: 'Reconnects every 50 ms with no backoff or jitter',
        why: 'All 20 pods retry together, 20 times per second each, during the whole failover. After it, they reconnect in the same instant: a reconnect storm with TLS and AUTH for every connection.',
        fix: 'Use exponential backoff with jitter and a cap: `retryStrategy: (n) => Math.min(2 ** n * 50, 2000) * (0.5 + Math.random() / 2)`.',
      },
    ],
    decoys: [
      {
        lines: [20, 21],
        why: 'A cache read error does not fail the request, and the warning log has the key for diagnosis. This is the correct behavior for a cache.',
      },
      {
        lines: [25, 26, 27],
        why: 'The set runs without `await`, and its error is caught and logged. The response does not wait for the cache write, which is correct.',
      },
      {
        lines: [8],
        why: '`tls: {}` turns on TLS with the default certificate checks. ElastiCache with in-transit encryption needs it.',
      },
    ],
    explanation:
      'The code tolerates a dead cache but not a slow one. With no timeout, no cap, and a fast reconnect loop, a 40 s cache outage becomes a database outage. Fix all three, then test with an injected cache failure.',
  },
  retrieval: [
    {
      id: '11.6.r1',
      type: 'drill',
      exercise: 'drill',
      proofs: ['e', 'a'],
      prompt:
        'Incident drill. At 09:31 the p99 of `GET /v1/feed` rises from 120 ms to 6 s, and 503 errors reach 20%. Find the cause, and select the first action. Each step has a hint if you need it.',
      steps: [
        {
          id: 's1',
          situation: [
            {
              kind: 'metric',
              chart: {
                title: 'Feed service, 09:25 to 09:45',
                unit: '% / x100 reads/s',
                x: ['09:25', '09:28', '09:31', '09:34', '09:37', '09:40', '09:43'],
                series: [
                  { label: 'cache hit ratio (%)', points: [97, 97, 3, 2, 8, 10, 11] },
                  { label: 'database reads (x100/s)', points: [3, 3, 97, 98, 92, 90, 89] },
                  { label: 'database CPU (%)', points: [22, 23, 100, 100, 100, 100, 100] },
                ],
              },
            },
            {
              kind: 'ask',
              question: 'Hint',
              answer: 'Compare the time when the hit ratio fell with the time when the database load rose. Which came first?',
            },
          ],
          prompt: 'What is the most probable chain of events?',
          options: [
            {
              id: 'a',
              text: 'The cache stopped serving hits, and the uncapped fallback sent almost all reads to the database.',
              correct: true,
              why: 'The hit ratio fell to 3% in the same minute as the database reads rose about 30 times. That is the load multiplier of a 97% hit ratio.',
            },
            {
              id: 'b',
              text: 'A slow query from a deploy overloaded the database, and the cache then failed.',
              correct: false,
              why: 'A slow query does not drop the hit ratio to 3%. The database read rate rose because the misses rose.',
            },
            {
              id: 'c',
              text: 'A traffic spike of 30 times normal.',
              correct: false,
              why: 'A traffic spike raises the hits too. The hit ratio would stay near 97%.',
            },
            {
              id: 'd',
              text: 'A network problem between the pods and the database.',
              correct: false,
              why: 'A network problem decreases the reads that reach the database. Here the database is at 100% CPU with 30 times more reads.',
            },
          ],
        },
        {
          id: 's2',
          situation: [
            {
              kind: 'artifact',
              artifact: {
                title: 'ElastiCache events and feed-api log',
                language: 'log',
                lines: [
                  '2026-11-30T09:31:04Z sns ElastiCache:CacheNodeReplaceStarted : feed-cache-001',
                  '2026-11-30T09:31:49Z sns ElastiCache:CacheNodeReplaceComplete : feed-cache-001',
                  '{"level":"error","time":"2026-11-30T09:38:02.611Z","msg":"pg pool: acquire timeout after 2000ms","waiting":340,"total":25}',
                  '{"level":"warn","time":"2026-11-30T09:38:02.640Z","msg":"cache set skipped: load failed","key":"v2:feed:user:5531"}',
                ],
              },
            },
            {
              kind: 'ask',
              question: 'Hint',
              answer: 'The feed cache has one node and no replica. The replaced node started empty. What must happen before a key is set again?',
            },
          ],
          prompt: 'The single cache node was replaced at 09:31:49, and it accepts commands. Why is the hit ratio still about 10% at 09:40?',
          options: [
            {
              id: 'a',
              text: 'The new node started empty. The overloaded database times out most loads, so the service sets few keys, and the cache stays cold.',
              correct: true,
              why: 'A key is set only after a successful load. The log shows failed loads and skipped sets.',
            },
            {
              id: 'b',
              text: 'The replacement lost all data, and Redis cannot store new keys.',
              correct: false,
              why: 'The new node accepts writes. The cache stays empty because the loads fail, not because Redis refuses sets.',
            },
            {
              id: 'c',
              text: 'The DNS name still points to the failed node.',
              correct: false,
              why: 'A replaced node keeps its DNS name. The log shows skipped sets because loads failed, not connection errors.',
            },
            {
              id: 'd',
              text: 'The cache TTL is too long, so old keys block new ones.',
              correct: false,
              why: 'A long TTL keeps entries, which raises the hit ratio. It cannot explain a cache that stays empty.',
            },
          ],
        },
        {
          id: 's3',
          situation: [
            {
              kind: 'p',
              text: 'Controls that exist now: a gateway rate limit per route and the deploy pipeline (12 minutes). A feature flag `feed.recommendations` adds 3 queries per feed request.',
            },
            {
              kind: 'ask',
              question: 'Hint',
              answer: 'Select the fast, reversible action that brings the database under its limit, so that loads succeed and the cache refills.',
            },
          ],
          prompt: 'What do you do first?',
          options: [
            {
              id: 'a',
              text: 'Turn off `feed.recommendations` and lower the gateway rate limit on low-priority routes. Watch the database CPU and the hit ratio.',
              correct: true,
              why: 'Both are fast and reversible, and both decrease the database load at once. When loads succeed again, the cache refills, and the load falls further.',
            },
            {
              id: 'b',
              text: 'Restart all feed pods to clear the bad state.',
              correct: false,
              why: 'Nothing in the pods is broken. A restart empties every L1 cache, drops in-flight requests, and adds a reconnect storm to Redis and PostgreSQL.',
            },
            {
              id: 'c',
              text: 'Run `FLUSHALL` on Redis so that the cache starts clean.',
              correct: false,
              why: 'The few keys that are in the cache are the only thing that protects the database. Flushing them adds load.',
            },
            {
              id: 'd',
              text: 'Write the fallback cap and deploy it now.',
              correct: false,
              why: 'It is the right root-cause fix, but it takes at least 12 minutes and restarts every pod. Mitigate first with controls that exist.',
            },
            {
              id: 'e',
              text: 'Scale the database to a larger instance class.',
              correct: false,
              why: 'A class change takes many minutes and can include a failover. The load is about 30 times normal, so one larger class does not cover it.',
            },
          ],
        },
      ],
      debrief: [
        'The hit ratio and the database read rate changed in the same minute. The cache failure was the trigger, and the uncapped fallback was the amplifier.',
        'A cache that is back does not mean a warm cache. Keys refill only when the database can answer.',
        'The first action shed load with existing controls. Restarts and flushes empty caches and make the overload worse.',
        'Root-cause actions: a command timeout, a fallback cap, reconnect backoff with jitter, and a runbook that forbids restarts and FLUSHALL as a first action.',
      ],
      explanation:
        'Diagnose from the order of events, then mitigate with controls that exist now. Code changes are root-cause actions, not mitigations.',
    },
    {
      id: '11.6.r2',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d', 'a'],
      prompt:
        'A cache has a 98% hit ratio, and the database normally gets 400 reads per second. If the cache fails and every read falls back, by what factor does the database read load grow?',
      unit: 'x',
      answer: 50,
      tolerance: { kind: 'ratio', factor: 1.1 },
      steps: [
        'Load multiplier = 1 ÷ (1 − hit ratio) = 1 ÷ 0.02 = 50.',
        'The database gets 400 × 50 = 20,000 reads per second.',
      ],
      explanation:
        'The higher the hit ratio, the larger the multiplier. A database sized for the miss load needs a fallback limit, or it fails with the cache.',
    },
    {
      id: '11.6.r3',
      type: 'order',
      exercise: 'order',
      proofs: ['e'],
      prompt: 'A cache outage emptied the cache and caused a database overload. Put the incident actions in order.',
      items: [
        { id: 'a', text: 'Confirm from the metrics that the hit ratio fell before the database load rose.' },
        { id: 'b', text: 'Shed load with existing controls: lower a rate limit, or turn off a heavy feature flag.' },
        { id: 'c', text: 'Watch the database CPU fall and the hit ratio rise as the cache refills.' },
        { id: 'd', text: 'Restore the shed traffic in steps, and watch the database at each step.' },
        { id: 'e', text: 'After recovery, add the command timeout, the fallback cap, and reconnect backoff in code.' },
      ],
      explanation:
        'Find the trigger, stop the impact, confirm recovery, then fix the cause. Restoring all traffic at once can start the overload again.',
    },
    {
      id: '11.6.r4',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'Case 1: the Redis host is down, and connections are refused at once. Case 2: the Redis host is up but frozen, and it accepts connections with no reply. The client has no command timeout, and its offline queue is off. Which case hurts the request latency more?',
      options: [
        {
          id: 'a',
          text: 'Case 2. Each request waits for a reply that never comes, and the requests pile up.',
          correct: true,
          why: 'With no timeout, nothing ends the wait. Requests hold memory and sockets, and the event loop slows down for all routes.',
        },
        {
          id: 'b',
          text: 'Case 1, because every command fails.',
          correct: false,
          why: 'Fast failures let the fallback start at once. The requests stay fast, if the fallback has a cap.',
        },
        {
          id: 'c',
          text: 'They are the same, because Redis is unavailable in both.',
          correct: false,
          why: 'Availability is the same, but the time to find out differs. A slow failure holds every request for the whole wait.',
        },
      ],
      explanation: 'A slow dependency is worse than a dead one. A short command timeout turns case 2 into case 1.',
    },
    {
      id: '11.6.r5',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c'],
      prompt:
        'The product page calls the cache and falls back to PostgreSQL with a cap of 5 in flight per pod. What should a request do when the cap is full?',
      options: [
        {
          id: 'a',
          text: 'Return a stale copy from the L1 cache if one exists, or a fast 503 with `Retry-After` if not.',
          correct: true,
          why: 'The user gets an answer at once, and the database stays at its safe rate. Stale product data for a short time is acceptable.',
        },
        {
          id: 'b',
          text: 'Wait in a queue until a slot is free, with no limit.',
          correct: false,
          why: 'An unbounded queue moves the overload into the pods. Requests time out while they wait, and memory grows.',
        },
        {
          id: 'c',
          text: 'Skip the cap for this request and call the database.',
          correct: false,
          why: 'Then the cap protects nothing. Under a cache failure, every request takes this path.',
        },
        {
          id: 'd',
          text: 'Retry the cache read 3 times in a row.',
          correct: false,
          why: 'The cache is failing, so the retries add load to it and delay the answer. They do not reduce the load on the database.',
        },
      ],
      explanation:
        'A fallback cap needs an over-cap behavior: stale data or a fast, retryable error. Waiting with no limit defeats the cap.',
    },
    {
      id: '11.6.r6',
      type: 'choice',
      multiple: true,
      exercise: 'recall',
      proofs: ['a', 'c'],
      prompt: 'A Redis cluster fails over and loses its last writes, then a restart empties it. Which data kinds in it cause a correctness or user problem? Select all that apply.',
      options: [
        { id: 'a', text: 'Login sessions with no other copy.', correct: true, why: 'Users are logged out at once, and a login spike follows.' },
        { id: 'b', text: 'Locks that stop two workers from running one job.', correct: true, why: 'A lost lock lets a second worker take the job, so it can run twice.' },
        { id: 'c', text: 'Write-behind balances not yet flushed.', correct: true, why: 'Acknowledged writes are gone. The database has old balances.' },
        { id: 'd', text: 'Product pages copied from PostgreSQL with a TTL.', correct: false, why: 'This is a pure cache. The loss costs database load, but the next read rebuilds correct data.' },
      ],
      explanation:
        'For each data kind in a cache, state what happens when it is gone. If the answer is not "a reload from the source", the cache is an accidental store.',
    },
  ],
  checklist: [
    'The database can take the full load at a hit ratio of 0, or a fallback cap per pod limits it.',
    'Every cache call on a request path has a command timeout far below the request budget, and the offline queue is off.',
    'Reconnects use exponential backoff with jitter and a cap.',
    'The runbook forbids `FLUSHALL` and fleet restarts as a first action, and names the load-shedding controls.',
    'No data that the system cannot lose, such as sessions, locks, or unflushed writes, lives only in the cache.',
  ],
  glossary: ['load-multiplier', 'fallback-limit', 'command-timeout', 'offline-queue', 'cache-failover', 'cold-cache', 'cache-warming'],
};
