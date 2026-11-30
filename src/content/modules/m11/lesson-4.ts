import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'cache-stampede',
    term: 'Cache stampede',
    definition:
      'A load spike when a popular key expires: every request misses and runs the same rebuild query until the first result is stored. Also called a thundering herd or dog-pile.',
  },
  {
    id: 'lock-with-ttl',
    term: 'Lock with TTL',
    definition:
      'A lock stored as a key with an expiry, such as `SET lock:k <token> NX PX 3000`. If the holder crashes, the lock frees itself. The holder deletes it only if the token still matches.',
  },
  {
    id: 'soft-expiry',
    term: 'Soft expiry',
    definition:
      'A refresh time stored inside the cached value, earlier than the key TTL (the hard expiry). After it, one request refreshes the value, and the other requests still get the old value.',
  },
  {
    id: 'probabilistic-early-refresh',
    term: 'Probabilistic early refresh',
    definition:
      'A method where each read refreshes the value early with a probability that grows as the expiry comes closer. One reader usually refreshes before the key expires. Published as XFetch (VLDB 2015).',
  },
  {
    id: 'ttl-jitter',
    term: 'TTL jitter',
    definition:
      'A random part added to each TTL, for example 300 s + 0–30 s. Keys set at the same time then do not expire at the same second.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd11-stampede',
    title: 'A hot key expires',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'p1', kind: 'service', label: 'pod 1', sub: '800 req/s', col: 0, row: 0 },
      { id: 'p2', kind: 'service', label: 'pod 2', sub: '800 req/s', col: 0, row: 1 },
      { id: 'p50', kind: 'service', label: 'pod 50', sub: '800 req/s', col: 0, row: 2 },
      { id: 'c', kind: 'cache', label: 'Redis', sub: 'home:config', col: 1, row: 0 },
      { id: 'db', kind: 'datastore', label: 'PostgreSQL', sub: 'rebuild 250 ms', col: 2, row: 1 },
    ],
    edges: [
      { id: 'g', from: 'p1', to: 'c', kind: 'sync', label: 'GET: miss' },
      { id: 'q1', from: 'p1', to: 'db', kind: 'sync', label: 'rebuild' },
      { id: 'q2', from: 'p2', to: 'db', kind: 'sync', label: 'rebuild' },
      { id: 'q3', from: 'p50', to: 'db', kind: 'sync', label: 'rebuild', labelSide: 'b' },
    ],
    steps: [
      { caption: 'At 12:00:00 the 60 s TTL of `home:config` ends. The key is gone.', active: ['c'] },
      { caption: 'Every request now misses. 40,000 requests per second arrive, and none of them finds the value.', active: ['p1', 'c', 'g'], packet: 'g' },
      { caption: 'Each miss starts the same rebuild query. In 250 ms, 40,000 × 0.25 = 10,000 requests miss.', active: ['p1', 'p2', 'p50', 'db', 'q1', 'q2', 'q3'], packet: 'q2' },
      { caption: 'The database saturates, so each rebuild takes seconds, not 250 ms. More requests miss while they wait.', active: ['db'], failed: ['db'] },
      { caption: 'The pools fill, and requests log `acquire timeout`. The misses stop only when the first rebuild sets the key.', active: ['p1', 'p2', 'p50', 'c'] },
    ],
  },
  {
    id: 'd11-coalesce',
    title: 'One rebuild per pod or per cluster',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'p1', kind: 'service', label: 'pod 1', sub: 'single-flight', col: 0, row: 0 },
      { id: 'p2', kind: 'service', label: 'pod 2', sub: 'single-flight', col: 0, row: 1 },
      { id: 'p50', kind: 'service', label: 'pod 50', sub: 'single-flight', col: 0, row: 2 },
      { id: 'lk', kind: 'cache', label: 'lock key', sub: 'NX PX 3000', col: 1, row: 0 },
      { id: 'db', kind: 'datastore', label: 'PostgreSQL', col: 2, row: 1 },
    ],
    edges: [
      { id: 'l1', from: 'p1', to: 'lk', kind: 'sync', label: 'SET NX: OK' },
      { id: 'l2', from: 'p2', to: 'lk', kind: 'sync', label: 'SET NX: nil' },
      { id: 'q1', from: 'p1', to: 'db', kind: 'sync', label: '1 query' },
      { id: 'q50', from: 'p50', to: 'db', kind: 'sync', label: 'no lock', labelSide: 'b' },
    ],
    steps: [
      { caption: 'Single-flight in each pod: in 250 ms, one pod gets 200 misses, and they share one rebuild. With 50 pods, the database gets 50 queries, not 10,000.', active: ['p1', 'p2', 'p50', 'db', 'q1', 'q50'] },
      { caption: 'With a cluster lock, each pod first tries `SET lock:home:config <token> NX PX 3000`. Pod 1 gets `OK`.', active: ['p1', 'lk', 'l1'], packet: 'l1' },
      { caption: 'Pod 2 gets nil. It waits a bounded time for the new value, or it serves the old value.', active: ['p2', 'lk', 'l2'], packet: 'l2' },
      { caption: 'Pod 1 runs the only query and sets the key. If pod 1 crashes, the lock ends after 3 s and another pod can try.', active: ['p1', 'db', 'q1'], packet: 'q1' },
    ],
  },
  {
    id: 'd11-soft-ttl',
    title: 'Serve stale while one request refreshes',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'rq', kind: 'service', label: 'requests', col: 0, row: 0 },
      { id: 'c', kind: 'cache', label: 'Redis', sub: 'soft 60, hard 600', col: 1, row: 0 },
      { id: 'bg', kind: 'process', label: 'refresh task', sub: 'one at a time', col: 1, row: 1 },
      { id: 'db', kind: 'datastore', label: 'PostgreSQL', col: 2, row: 1 },
    ],
    edges: [
      { id: 'g', from: 'rq', to: 'c', kind: 'sync', label: 'GET' },
      { id: 'r', from: 'c', to: 'rq', kind: 'reply', label: 'value', labelSide: 'b' },
      { id: 'q', from: 'bg', to: 'db', kind: 'sync', label: 'SELECT' },
      { id: 's', from: 'bg', to: 'c', kind: 'sync', label: 'SET' },
    ],
    steps: [
      { caption: 'The value holds `softExpiresAt = 12:01:00`. The key has a hard TTL of 600 s.', active: ['c'] },
      { caption: 'Before 12:01:00, requests get a fresh value.', active: ['rq', 'c', 'g', 'r'], packet: 'r' },
      { caption: 'After 12:01:00, one request wins a short refresh lock and starts the refresh in the background. It does not wait.', active: ['rq', 'bg', 'db', 'q'], packet: 'q' },
      { caption: 'All requests still get the old value, with no added latency.', active: ['rq', 'c', 'r'], packet: 'r' },
      { caption: 'The refresh sets the new value with a new soft expiry. If the database is down, requests get the old value until the hard TTL ends.', active: ['bg', 'c', 's'], packet: 's' },
    ],
  },
  {
    id: 'd11-hot-shard',
    title: 'One hot key, one hot shard',
    cols: 3,
    rows: 3,
    groups: [{ id: 'g-cl', label: 'Redis Cluster', col: 2, row: 0, w: 1, h: 3 }],
    nodes: [
      { id: 'pods', kind: 'service', label: 'pods x50', sub: 'L1 TTL 2 s', col: 0, row: 1 },
      { id: 's1', kind: 'cache', label: 'shard 1', sub: 'CPU 20%', col: 2, row: 0 },
      { id: 's2', kind: 'cache', label: 'shard 2', sub: 'home:config', col: 2, row: 1 },
      { id: 's3', kind: 'cache', label: 'shard 3', sub: 'CPU 20%', col: 2, row: 2 },
    ],
    edges: [
      { id: 'h', from: 'pods', to: 's2', kind: 'sync', label: '40,000/s' },
      { id: 'c1', from: 'pods', to: 's1', kind: 'sync', label: 'copy #1' },
      { id: 'c3', from: 'pods', to: 's3', kind: 'sync', label: 'copy #3', labelSide: 'b' },
    ],
    steps: [
      { caption: 'The key `home:config` maps to one hash slot, so all 40,000 reads per second go to shard 2.', active: ['pods', 's2', 'h'], packet: 'h' },
      { caption: 'Shard 2 runs commands on one main thread. Its CPU reaches 95% while the other shards stay at 20%.', active: ['s2'], failed: ['s2'] },
      { caption: 'Fix 1: an L1 cache in each pod with a 2 s TTL. Each pod reads Redis once per 2 s: 50 ÷ 2 = 25 reads per second.', active: ['pods', 's2', 'h'] },
      { caption: 'Fix 2: store copies under keys such as `home:config#1` to `#4` on other slots. Each read picks one copy at random.', active: ['pods', 's1', 's3', 'c1', 'c3'], packet: 'c1' },
    ],
  },
];

export const lesson: Lesson = {
  id: '11.4',
  title: 'Stampedes and hot keys',
  minutes: 25,
  objectives: [
    'Predict the database load after a hot key expires, and select a protection.',
    'Calculate the number of concurrent misses from the request rate and the rebuild time.',
    'Find the shard limit that a hot key reaches, and select a way to spread its load.',
  ],
  pretest: [
    {
      id: '11.4.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A key gets 20,000 reads per second. Its rebuild query takes 200 ms. The key expires. About how many requests miss before the first rebuild stores the new value?',
      options: [
        {
          id: 'a',
          text: 'About 4,000, and more if the database slows down under the load.',
          correct: true,
          why: 'Misses in flight = rate × rebuild time = 20,000 × 0.2 s = 4,000. The extra load makes the rebuild slower, so the real number is often higher.',
        },
        {
          id: 'b',
          text: 'One. The other requests wait for the first rebuild.',
          correct: false,
          why: 'Plain cache-aside has no coordination. Each miss runs its own rebuild until one of them sets the key.',
        },
        {
          id: 'c',
          text: 'About 200, one per millisecond of rebuild time.',
          correct: false,
          why: 'This leaves out the request rate. The number is the rate multiplied by the time, from Little’s law.',
        },
      ],
      explanation: 'The miss storm is the request rate × the rebuild time. A hot key with a slow rebuild needs a protection.',
    },
    {
      id: '11.4.p2',
      type: 'choice',
      exercise: 'predict',
      prompt: 'One Redis Cluster shard is at 95% CPU because of one hot key. The other shards are at 20%. The team doubles the number of shards. What happens?',
      options: [
        {
          id: 'a',
          text: 'Nothing changes for the hot key. It still lives in one slot on one shard.',
          correct: true,
          why: 'A key maps to exactly one hash slot. More shards spread other keys, but one key cannot be split across shards.',
        },
        {
          id: 'b',
          text: 'The load of the hot key is split across twice as many shards.',
          correct: false,
          why: 'Resharding moves whole slots. All reads of one key still go to the shard that owns its slot.',
        },
        {
          id: 'c',
          text: 'CPU on the hot shard falls by half.',
          correct: false,
          why: 'Only the load of other keys on that shard can move. The hot key, which causes most of the load, stays.',
        },
      ],
      explanation: 'A hot key needs a fix at the key: an L1 cache, key copies, or replica reads.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'The key `home:config` gets 40,000 reads per second from 50 pods. Its TTL is 60 s, and the rebuild query takes 250 ms. Every 60 s, database CPU goes to 100% for about 20 s.',
    },
    {
      kind: 'artifact',
      artifact: {
        title: 'home-api log, 12:00:01',
        language: 'log',
        lines: [
          '{"level":"warn","time":"2026-11-30T12:00:01.412Z","pod":"home-api-7d9f8-x2k4q","msg":"cache miss","key":"home:config"}',
          '{"level":"error","time":"2026-11-30T12:00:03.415Z","pod":"home-api-7d9f8-x2k4q","msg":"pg pool: acquire timeout after 2000ms","waiting":184,"total":20}',
          '{"level":"info","time":"2026-11-30T12:00:03.902Z","pod":"home-api-7d9f8-x2k4q","msg":"request done","route":"GET /v1/home","status":503,"duration_ms":3011}',
        ],
      },
    },
    {
      kind: 'p',
      text: 'The request p99 goes from 40 ms to 3 s in each spike. You must explain the sawtooth, estimate the miss storm, and select a protection.',
    },
  ],
  segments: [
    {
      id: '11.4.s1',
      heading: 'Stampede mechanics',
      blocks: [
        {
          kind: 'p',
          text: 'When a hot key expires, every request misses until the first rebuild sets the key. By {{term:littles-law|Little’s law}}, the misses in flight are the request rate × the rebuild time. For `home:config`: 40,000 × 0.25 s = 10,000 identical queries.',
        },
        { kind: 'diagram', diagramId: 'd11-stampede', caption: 'Step 4: the load makes the rebuild slower, so more requests miss.' },
        {
          kind: 'p',
          text: 'This {{term:cache-stampede}} feeds itself. The pool caps the queries in flight, so the other misses wait for a connection and fail with an acquire timeout. Requests for other keys wait in the same pool, so the whole service slows down.',
        },
      ],
    },
    {
      id: '11.4.s2',
      heading: 'Coalescing and locks',
      blocks: [
        {
          kind: 'p',
          text: '{{term:request-collapsing|Request coalescing}} in each process, also called single-flight, lets concurrent misses of one key share one rebuild. With 50 pods, that is 50 queries. A {{term:lock-with-ttl}} in Redis gives one rebuild for the whole cluster.',
        },
        { kind: 'diagram', diagramId: 'd11-coalesce', caption: 'Single-flight per pod, then one lock per cluster.' },
        {
          kind: 'list',
          items: [
            'The lock always has an expiry, such as `PX 3000`. Without it, a crashed holder blocks every rebuild for that key.',
            'The holder releases the lock with a script that deletes it only if the token still matches. A full fencing design comes in a later lesson.',
            'Waiters wait a bounded time, for example 3 tries 50 ms apart, then serve the old value or fail fast.',
          ],
        },
        {
          kind: 'ask',
          question: 'A waiter loops on `GET` with no delay until the value appears. What does this do to Redis during a slow rebuild?',
          answer:
            'Each waiting request sends thousands of `GET` commands per second. With many waiters, the loop becomes its own load spike on the shard that owns the key. Add a delay and a limit.',
        },
      ],
    },
    {
      id: '11.4.s3',
      heading: 'Serve stale and refresh early',
      blocks: [
        {
          kind: 'p',
          text: 'Store a {{term:soft-expiry}} inside the value, and give the key a longer hard TTL. After the soft expiry, one request refreshes in the background, and the others get the old value with no wait.',
        },
        { kind: 'diagram', diagramId: 'd11-soft-ttl', caption: 'No request waits for the rebuild. The cost is a short stale window.' },
        {
          kind: 'p',
          text: '{{term:probabilistic-early-refresh|Probabilistic early refresh}} starts the refresh before the expiry. Each read refreshes with a small chance that grows near the expiry, so usually one reader refreshes early. {{term:ttl-jitter|TTL jitter}} spreads the expiry of keys that were set together, for example after a deploy or a cache warm-up.',
        },
      ],
    },
    {
      id: '11.4.s4',
      heading: 'Hot keys and shards',
      blocks: [
        {
          kind: 'p',
          text: 'Short version of 10.1: a {{term:hot-key}} gets a large share of all reads. In Redis Cluster, a key maps to one of 16,384 {{term:hash-slot|hash slots}}, so it lives on one shard. A shard runs commands on one main thread, so one shard has a fixed command capacity. More shards do not help, because the key stays in one slot.',
        },
        { kind: 'diagram', diagramId: 'd11-hot-shard', caption: 'Step through the problem and two fixes.' },
        {
          kind: 'list',
          items: [
            'Large values also hit the network limit of a node: 40,000 reads × 20 KB = 800 MB/s, about 6.4 Gbit/s.',
            'Read from replicas to spread the load, and accept the replica lag.',
            'Find hot keys with client-side metrics per key prefix, or with `redis-cli --hotkeys`. That command needs an LFU eviction policy.',
          ],
        },
        {
          kind: 'notice',
          level: 'note',
          text: 'On ElastiCache, a hot shard shows as `EngineCPUUtilization` near 100% on one node and low on the others. `NetworkBandwidthOutAllowanceExceeded` rises when values are large.',
        },
      ],
    },
    {
      id: '11.4.s5',
      heading: 'Misses for keys that do not exist',
      blocks: [
        {
          kind: 'p',
          text: 'If "not found" is not cached, every request for a missing id reaches the database. An attacker can send random ids at a high rate, and the cache never helps. Cache the "not found" result with a short TTL: {{term:negative-caching}}.',
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'An unbounded miss path for unknown ids is a denial-of-service path. Validate the id format first, cache "not found" for 30 to 60 s, and rate-limit clients with a high miss rate.',
        },
      ],
    },
  ],
  worked: {
    title: 'Estimate the stampede for home:config and select a protection',
    problem: [
      {
        kind: 'p',
        text: '`home:config` gets 40,000 reads per second from 50 pods. The rebuild takes 250 ms. A stale value for up to 60 s is acceptable to the product team. The database can take about 200 extra queries per second.',
      },
    ],
    steps: [
      { text: 'State the inputs: rate 40,000 per second, rebuild time 0.25 s, 50 pods.', fade: 0 },
      { text: 'Calculate the misses at expiry: 40,000 × 0.25 = 10,000 identical queries, far above what the database can take.', fade: 0 },
      { text: 'With single-flight in each pod: one rebuild per pod, so 50 queries.', fade: 1 },
      { text: 'With a cluster lock: 1 query. The requests on the other 49 pods wait a bounded time or serve the old value.', fade: 1 },
      { text: 'With serve-stale and a background refresh, no request waits. Single-flight per pod sends 50 refresh queries. A refresh lock sends 1.', fade: 0 },
      {
        text: 'Select serve-stale with single-flight per pod. 50 queries per refresh fit the budget of 200, so no cluster lock is necessary. Use a soft expiry of 50 s and a hard TTL of 600 s.',
        fade: 2,
      },
      {
        text: 'State the cost. A normal value is at most about 50 s plus one rebuild old, inside the 60 s limit. If the database is down, values can be up to 600 s old. The product team must accept this.',
        fade: 0,
      },
    ],
    result:
      'The miss storm drops from 10,000 queries to 50 per refresh, inside the budget, and no request waits. The trade-off is a stale window that the product team accepts in writing.',
  },
  failureModes: [
    {
      title: 'Expiry stampede',
      symptom: 'Latency spikes and 503 errors repeat on a fixed period.',
      signals:
        'Database CPU and pool `acquire timeout` errors in a sawtooth with the same period as the TTL of a hot key. Cache misses for one key jump from 0 to thousands per second at each spike.',
      fix: 'Add single-flight and serve-stale for the hot key. Use a lock with an expiry if one rebuild per cluster is necessary.',
    },
    {
      title: 'Synchronized expiry',
      symptom: 'Misses spike exactly one TTL after a deploy or a cache warm-up.',
      signals: 'The miss rate graph shows a tall spike at deploy time + 300 s, then smaller echoes every 300 s.',
      fix: 'Add TTL jitter, for example 300 s + a random 0 to 30 s. Warm the cache in batches.',
    },
    {
      title: 'Hot shard',
      symptom: 'Timeouts only for keys on one slot, while the cluster average CPU looks normal.',
      signals:
        '`EngineCPUUtilization` near 100% on one node and about 20% on the others. `NetworkBandwidthOutAllowanceExceeded` rises. The client error log shows `Command timed out` for keys of one prefix.',
      fix: 'Add an L1 cache with a 1 to 5 s TTL for the hot key, or store key copies on other slots. Make large values smaller.',
    },
  ],
  drill: {
    id: '11.4.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt: 'An agent wrote a shared helper to protect hot keys from stampedes. Review it. Mark every line with a defect.',
    artifact: {
      title: 'cache/get-or-load.ts (agent output)',
      language: 'ts',
      lines: [
        "import { randomUUID } from 'node:crypto';",
        "import { redis } from './redis'; // ioredis, Redis Cluster",
        '',
        'const RELEASE_LOCK =',
        "  \"if redis.call('GET', KEYS[1]) == ARGV[1] then return redis.call('DEL', KEYS[1]) else return 0 end\";",
        '',
        'export async function getOrLoad<T>(key: string, load: () => Promise<T | null>): Promise<T | null> {',
        '  const cached = await redis.get(key);',
        '  if (cached !== null) return JSON.parse(cached) as T;',
        '',
        '  const lockKey = `lock:{${key}}`;',
        '  const token = randomUUID();',
        "  const gotLock = await redis.set(lockKey, token, 'NX');",
        "  if (gotLock !== 'OK') {",
        '    // another pod is rebuilding: wait for its value',
        '    while (true) {',
        '      const v = await redis.get(key);',
        '      if (v !== null) return JSON.parse(v) as T;',
        '    }',
        '  }',
        '',
        '  try {',
        '    const value = await load();',
        '    if (value === null) return null; // not found: nothing to cache',
        '    const ttl = 300 + Math.floor(Math.random() * 30);',
        "    await redis.set(key, JSON.stringify(value), 'EX', ttl);",
        '    return value;',
        '  } finally {',
        '    await redis.eval(RELEASE_LOCK, 1, lockKey, token);',
        '  }',
        '}',
        '',
        '// Used by GET /v1/products/:id (public):',
        '// getOrLoad(`v2:product:${req.params.id}`, () => repo.findProduct(req.params.id))',
      ],
    },
    defects: [
      {
        lines: [13],
        title: 'The lock has no expiry',
        why: 'If the holder crashes or its pod is killed during `load()`, the `finally` block never runs. The lock stays forever, and no pod can rebuild that key again.',
        fix: "Add an expiry longer than the slowest rebuild: `redis.set(lockKey, token, 'PX', 3000, 'NX')`.",
      },
      {
        lines: [16, 17, 18, 19],
        title: 'Waiters loop with no delay and no limit',
        why: 'Each waiter sends `GET` in a tight loop, which floods the shard that owns the key. If the load returns "not found", nobody sets the key, so the waiters loop forever and hold their requests open.',
        fix: 'Wait a bounded time, for example 3 tries 50 ms apart. Then serve a stale value, load once without the lock, or fail fast.',
      },
      {
        lines: [24],
        title: '"Not found" is not cached (security)',
        why: 'The endpoint is public. Requests for random ids miss every time, take the lock, and run a database query. An attacker can drive the database load with no limit.',
        fix: 'Cache a "not found" marker with a short TTL, such as 60 s. Validate the id format before the cache read.',
      },
    ],
    decoys: [
      {
        lines: [25],
        why: 'A TTL of 300 s plus a random 0 to 29 s is correct TTL jitter. It stops keys set together from expiring together.',
      },
      {
        lines: [5],
        why: 'The release script deletes the lock only if the token matches. This stops a holder from deleting a lock that another pod took after an expiry.',
      },
      {
        lines: [11],
        why: 'The braces make a hash tag. In Redis Cluster, the lock then lives in the same slot as the key. This is valid and harmless.',
      },
    ],
    explanation:
      'A lock protects the database only if it always ends and if the waiters are bounded. The miss path must also be bounded for ids that do not exist, because an attacker controls those ids.',
  },
  retrieval: [
    {
      id: '11.4.r1',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d', 'a'],
      prompt:
        'A product key gets 12,000 reads per second during a sale. The rebuild query takes 400 ms. The key expires and the service has no stampede protection. About how many identical rebuild queries start before the first one sets the key?',
      unit: 'queries',
      answer: 4800,
      tolerance: { kind: 'ratio', factor: 2 },
      steps: [
        'Misses in flight = request rate × rebuild time (Little’s law).',
        '12,000 × 0.4 s = 4,800 queries.',
        'Under this load the rebuild slows down, so the real number can be higher.',
      ],
      explanation:
        'Compare the miss storm with what the database can take. Thousands of identical queries need single-flight, a lock, or serve-stale.',
    },
    {
      id: '11.4.r2',
      type: 'choice',
      exercise: 'tradeoff',
      justify: true,
      proofs: ['c'],
      prompt:
        'A feature-flag key gets 30,000 reads per second. It has a 30 s TTL today, and its rebuild takes 300 ms. A value up to 30 s old is acceptable. p99 latency must not rise during a refresh. Which protection do you select? Write your reason before you check.',
      options: [
        {
          id: 'a',
          text: 'Serve-stale: a soft expiry of 25 s inside the value, a longer hard TTL, and one background refresh.',
          correct: true,
          why: 'No request waits for the rebuild, and the database gets one query per refresh. A value is at most about 25 s plus one rebuild old, inside the 30 s limit.',
        },
        {
          id: 'b',
          text: 'A cluster lock, and the other requests wait for the new value.',
          correct: false,
          why: 'The database load is right, but every waiting request adds up to 300 ms or more. The p99 rises at each refresh.',
        },
        {
          id: 'c',
          text: 'A shorter TTL of 5 s, so that each miss storm is smaller.',
          correct: false,
          why: 'The storm size depends on the rate and the rebuild time, not on the TTL. A shorter TTL makes the storms six times more frequent.',
        },
        {
          id: 'd',
          text: 'More database replicas to absorb the 9,000 queries.',
          correct: false,
          why: 'This buys capacity for a load that a cache design can remove. It also leaves the p99 spike in place.',
        },
      ],
      explanation:
        'When a short stale window is acceptable, serve-stale removes both the database spike and the latency spike. A lock removes only the database spike.',
    },
    {
      id: '11.4.r3',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'A deploy at 09:00 warms the cache: it sets 200,000 keys in 20 s, all with `EX 300`. No other change happens. What does the database read graph show?',
      options: [
        {
          id: 'a',
          text: 'A spike of misses at about 09:05, and smaller echoes about every 5 minutes after it.',
          correct: true,
          why: 'All keys expire in the same 20 s window. The reloads set new 300 s TTLs at about the same time, so the spike repeats.',
        },
        {
          id: 'b',
          text: 'A flat line, because the warm-up loaded every key.',
          correct: false,
          why: 'The warm-up gives all keys the same expiry. It moves the spike to 09:05; it does not remove it.',
        },
        {
          id: 'c',
          text: 'A slow rise over the day as keys expire one by one.',
          correct: false,
          why: 'With no jitter, the keys do not expire one by one. They expire within the 20 s window in which they were set.',
        },
      ],
      explanation: 'Add TTL jitter to every key that is set in a batch. A random 10% on top of the TTL is a common choice.',
    },
    {
      id: '11.4.r4',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a', 'd'],
      prompt:
        'A 50-pod service reads one hot key 40,000 times per second. The team adds an in-process L1 cache with a 2 s TTL for that key. About how many reads per second now reach Redis for it?',
      options: [
        {
          id: 'a',
          text: 'About 25: each of the 50 pods reads once per 2 s.',
          correct: true,
          why: 'Each pod refreshes its own copy once per TTL: 50 ÷ 2 s = 25 reads per second, whatever the request rate.',
        },
        {
          id: 'b',
          text: 'About 20,000: the L1 cache halves the reads.',
          correct: false,
          why: 'The L1 serves every read inside its TTL. Only one read per pod per TTL reaches Redis.',
        },
        {
          id: 'c',
          text: 'About 800: one pod’s share of the traffic.',
          correct: false,
          why: 'The per-pod request rate does not matter here. Each pod reads Redis once per 2 s.',
        },
      ],
      explanation:
        'An L1 cache turns a hot key into a fixed load: pods ÷ TTL. The cost is up to 2 s of extra staleness, and different values across pods for a short time.',
    },
    {
      id: '11.4.r5',
      type: 'choice',
      exercise: 'review',
      proofs: ['b'],
      prompt:
        'A public endpoint `GET /v1/users/{id}/avatar` uses cache-aside. A security review asks how the miss path behaves for ids that do not exist. Which design do you approve?',
      options: [
        {
          id: 'a',
          text: 'Validate the id format, cache "not found" for 60 s, and rate-limit clients with a high miss rate.',
          correct: true,
          why: 'Each unknown id reaches the database at most once per minute, and malformed ids never reach it.',
        },
        {
          id: 'b',
          text: 'Return 404 and cache nothing, because there is nothing to store.',
          correct: false,
          why: 'An attacker can send random ids at any rate. Every request reaches the database.',
        },
        {
          id: 'c',
          text: 'Cache "not found" with no TTL.',
          correct: false,
          why: 'When a user with that id is created later, the endpoint keeps returning 404 until somebody deletes the key.',
        },
      ],
      explanation:
        'Negative caching with a short TTL bounds the miss path. Input validation and rate limits stop the rest.',
    },
  ],
  checklist: [
    'For the top keys, request rate × rebuild time is known, and the database can take that number of queries, or a protection exists.',
    'Every lock has an expiry, the release checks the token, and waiters have a delay and a limit.',
    'Keys set together, for example in a warm-up, have TTL jitter.',
    '"Not found" results are cached with a short TTL, and the id format is validated before the cache read.',
    'The read rate of the hottest key is below the capacity of one shard, with room for a spike. If not, an L1 cache or key copies spread it.',
  ],
  glossary: ['cache-stampede', 'lock-with-ttl', 'soft-expiry', 'probabilistic-early-refresh', 'ttl-jitter'],
};
