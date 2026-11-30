import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'working-set',
    term: 'Working set (cache)',
    definition:
      'The keys that requests read inside one TTL period. A cache that holds the working set gets most of its possible hits. Access is usually skewed, so a small share of the keys gives most of the hits.',
  },
  {
    id: 'eviction-policy',
    term: 'Eviction policy',
    definition:
      'The rule that a cache uses to select keys to remove when memory is full. In Redis it is `maxmemory-policy`.',
    aws: 'ElastiCache parameter `maxmemory-policy` (default group: `volatile-lru`)',
  },
  {
    id: 'lru',
    term: 'LRU (least recently used)',
    definition:
      'An eviction rule that removes the key that was read longest ago. Redis uses an approximation: it samples a few keys (`maxmemory-samples`, default 5) and evicts the best candidate.',
  },
  {
    id: 'lfu',
    term: 'LFU (least frequently used)',
    definition:
      'An eviction rule that removes the key with the lowest access frequency. A one-time scan of many keys does not push out keys that are read often.',
  },
  {
    id: 'noeviction',
    term: 'noeviction',
    definition:
      'The Redis policy that evicts nothing. When memory is full, write commands fail with an OOM error, and reads still work. It is the default of Redis OSS and Valkey.',
  },
  {
    id: 'maxmemory',
    term: 'maxmemory',
    definition:
      'The Redis setting for the memory limit of the dataset. At this limit the eviction policy acts. The value 0 means no limit on 64-bit systems.',
  },
  {
    id: 'fragmentation-ratio',
    term: 'Fragmentation ratio',
    definition:
      'The Redis metric `mem_fragmentation_ratio`: process memory (RSS) ÷ `used_memory`. Above 1.5 means much memory is lost to fragmentation. Below 1.0 usually means that part of Redis is in swap.',
  },
  {
    id: 'reserved-memory',
    term: 'Reserved memory (ElastiCache)',
    definition:
      'Node memory that ElastiCache keeps free for backups, replication buffers, and the operating system. The default parameter group reserves 25% (`reserved-memory-percent`).',
    aws: 'ElastiCache parameter `reserved-memory-percent`',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd11-memory-budget',
    title: 'Where the memory of a Redis node goes',
    cols: 3,
    rows: 3,
    groups: [{ id: 'g-node', label: 'node or container memory', col: 0, row: 0, w: 3, h: 3 }],
    nodes: [
      { id: 'data', kind: 'cache', label: 'keys + values', sub: 'your bytes', col: 0, row: 0 },
      { id: 'ovh', kind: 'note', label: 'per-key overhead', sub: 'about 50-100 B', col: 1, row: 0 },
      { id: 'frag', kind: 'note', label: 'fragmentation', sub: 'x 1.1 to 1.5', col: 2, row: 0 },
      { id: 'buf', kind: 'note', label: 'client buffers', sub: 'clients, replicas', col: 0, row: 2 },
      { id: 'fork', kind: 'note', label: 'fork for save', sub: 'copy-on-write', col: 1, row: 2 },
      { id: 'rsv', kind: 'note', label: 'reserved', sub: '25% on ElastiCache', col: 2, row: 2 },
      { id: 'mm', kind: 'process', label: 'maxmemory', sub: 'limits used_memory', col: 1, row: 1 },
    ],
    edges: [
      { id: 'a', from: 'data', to: 'mm', kind: 'link' },
      { id: 'b', from: 'ovh', to: 'mm', kind: 'link' },
    ],
    steps: [
      { caption: 'Your keys and values are the start of the budget. Count them from the working set.', active: ['data'] },
      { caption: 'Each key adds internal structures. Measure the real size of a sample key with `MEMORY USAGE <key>`.', active: ['ovh'] },
      { caption: '`maxmemory` limits `used_memory`: the data plus the overhead. Eviction starts at this limit.', active: ['data', 'ovh', 'mm', 'a', 'b'] },
      { caption: 'The allocator wastes some memory. The process size (RSS) is `used_memory` × the fragmentation ratio.', active: ['frag'] },
      { caption: 'Client output buffers, replication buffers, and a fork for a snapshot need memory outside `maxmemory`.', active: ['buf', 'fork'] },
      { caption: 'ElastiCache keeps 25% of the node free for these by default. On your own host, set `maxmemory` well below the limit.', active: ['rsv'] },
    ],
  },
  {
    id: 'd11-policy-tree',
    title: 'Select an eviction policy',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'q1', kind: 'note', label: 'pure cache?', sub: 'rebuildable', col: 1, row: 0 },
      { id: 'q2', kind: 'note', label: 'scan traffic?', sub: 'batch reads', col: 0, row: 1 },
      { id: 'q3', kind: 'note', label: 'loss allowed?', sub: 'if node fails', col: 2, row: 1 },
      { id: 'lru', kind: 'cache', label: 'allkeys-lru', col: 0, row: 2 },
      { id: 'lfu', kind: 'cache', label: 'allkeys-lfu', col: 1, row: 2 },
      { id: 'noev', kind: 'cache', label: 'own instance', sub: 'noeviction + alert', col: 2, row: 2 },
      { id: 'dur', kind: 'datastore', label: 'durable store', sub: 'MemoryDB, SQL', col: 3, row: 2 },
    ],
    edges: [
      { id: 'y1', from: 'q1', to: 'q2', kind: 'sync', label: 'yes' },
      { id: 'n1', from: 'q1', to: 'q3', kind: 'sync', label: 'no' },
      { id: 'n2', from: 'q2', to: 'lru', kind: 'sync', label: 'no' },
      { id: 'y2', from: 'q2', to: 'lfu', kind: 'sync', label: 'yes' },
      { id: 'y3', from: 'q3', to: 'noev', kind: 'sync', label: 'yes' },
      { id: 'n3', from: 'q3', to: 'dur', kind: 'sync', label: 'no' },
    ],
  },
];

export const lesson: Lesson = {
  id: '11.5',
  title: 'Eviction and memory sizing',
  minutes: 23,
  objectives: [
    'Calculate the cache memory for a working set, and select an eviction policy.',
    'Predict the error or the hit-ratio drop when memory is full, for a given policy.',
    'Find config defects that let the host kill the cache or let any client connect.',
  ],
  pretest: [
    {
      id: '11.5.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A self-managed Redis 7 has `maxmemory 2gb` and no other memory settings. The dataset reaches 2 GB. A client sends `SET`. What happens?',
      options: [
        {
          id: 'a',
          text: 'The SET fails with `OOM command not allowed when used memory > \'maxmemory\'`. Reads still work.',
          correct: true,
          why: 'The default policy of Redis OSS is `noeviction`. It evicts nothing and rejects commands that add memory.',
        },
        {
          id: 'b',
          text: 'Redis evicts the least recently used key and stores the new one.',
          correct: false,
          why: 'That is `allkeys-lru`, which you must set. The Redis OSS default is `noeviction`.',
        },
        {
          id: 'c',
          text: 'Redis grows past 2 GB until the host runs out of memory.',
          correct: false,
          why: 'With a `maxmemory` value, Redis enforces the limit. Growth with no limit happens when `maxmemory` is 0.',
        },
      ],
      explanation: 'Always set the policy on purpose. The default of Redis OSS and the default of the ElastiCache parameter group differ.',
    },
    {
      id: '11.5.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A cache with 4 GB of memory has a hit ratio of 91%. The team doubles it to 8 GB. Access follows a typical skewed pattern. What is a realistic new hit ratio?',
      options: [
        {
          id: 'a',
          text: 'About 95%: a few points better.',
          correct: true,
          why: 'With skewed access, the popular keys are already in memory. More memory adds the less popular keys, which give fewer hits.',
        },
        {
          id: 'b',
          text: 'About 100%, because the cache is twice as large.',
          correct: false,
          why: 'The hit ratio curve flattens. The last misses come from rare keys and first reads, which more memory does not fix.',
        },
        {
          id: 'c',
          text: 'The same 91%, because memory does not change the hit ratio.',
          correct: false,
          why: 'More memory keeps more of the working set, so fewer keys are evicted. The gain is smaller at each step, but it is not zero.',
        },
      ],
      explanation: 'Size the cache to the knee of the hit ratio curve. After the knee, each extra GB gives less.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'On Monday at 09:10, during the weekly login peak, the session service starts to log `OOM command not allowed when used memory > \'maxmemory\'`. Logins fail, and the errors do not stop. The ElastiCache cluster uses the default parameter group, so the policy is `volatile-lru`.',
    },
    {
      kind: 'p',
      text: 'An agent stores session keys and profile cache keys with no TTL. The CloudWatch metric `Evictions` stays at 0, and `DatabaseMemoryUsagePercentage` is at 100%. You must explain why nothing is evicted, size the cache, and select a policy.',
    },
  ],
  segments: [
    {
      id: '11.5.s1',
      heading: 'The working set and the hit curve',
      blocks: [
        {
          kind: 'p',
          text: 'The {{term:working-set}} is the set of keys that requests read inside one TTL period. Access is skewed, so a small share of keys gives most of the hits. The hit ratio rises fast with memory at first, then slowly.',
        },
        {
          kind: 'metric',
          chart: {
            title: 'Hit ratio against cache memory, product cache',
            unit: '%',
            x: ['1 GB', '2 GB', '4 GB', '8 GB', '16 GB', '32 GB'],
            series: [{ label: 'hit ratio', points: [62, 80, 91, 95, 97, 98] }],
            threshold: { value: 91, label: 'knee near 4 GB' },
          },
        },
        {
          kind: 'ask',
          question: 'From 4 GB to 8 GB the hit ratio goes from 91% to 95%. What does that do to the database reads?',
          answer:
            'The miss ratio falls from 9% to 5%, so database reads fall by about 44%. A small change in the hit ratio is a large change in the miss load.',
        },
      ],
    },
    {
      id: '11.5.s2',
      heading: 'The memory formula',
      blocks: [
        {
          kind: 'p',
          text: 'Memory = keys × (key bytes + value bytes + per-key overhead). The overhead is about 50 to 100 bytes for each key. Multiply by the {{term:fragmentation-ratio}}, usually 1.1 to 1.5.',
        },
        { kind: 'diagram', diagramId: 'd11-memory-budget', caption: 'Step through the parts of the memory budget.' },
        {
          kind: 'p',
          text: 'ElastiCache keeps {{term:reserved-memory}} free: 25% of the node in the default group. Each replica holds a full copy of the data, so a primary and one replica need twice the memory.',
        },
      ],
    },
    {
      id: '11.5.s3',
      heading: 'Eviction policies',
      blocks: [
        {
          kind: 'p',
          text: 'The {{term:eviction-policy}} acts when `used_memory` reaches {{term:maxmemory}}. Redis {{term:lru|LRU}} and {{term:lfu|LFU}} are approximate: Redis samples 5 keys by default (`maxmemory-samples`) and evicts the best candidate.',
        },
        {
          kind: 'table',
          head: ['Policy', 'Candidate keys', 'When memory is full'],
          rows: [
            ['`noeviction`', 'None', 'Writes fail with an OOM error; reads work'],
            ['`allkeys-lru`', 'All keys', 'Removes keys read longest ago'],
            ['`allkeys-lfu`', 'All keys', 'Removes keys read least often'],
            ['`volatile-lru`, `volatile-lfu`, `volatile-ttl`', 'Only keys with a TTL', 'If no key has a TTL, writes fail like `noeviction`'],
            ['`allkeys-random`, `volatile-random`', 'All keys, or keys with a TTL', 'Removes random keys'],
          ],
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'Redis OSS and Valkey default to {{term:noeviction}}. The ElastiCache default parameter group uses `volatile-lru`. With `volatile-lru`, keys with no TTL can never be evicted.',
        },
      ],
    },
    {
      id: '11.5.s4',
      heading: 'Policy choice',
      blocks: [
        {
          kind: 'p',
          text: 'A pure cache uses `allkeys-lru`. Use `allkeys-lfu` when a batch job reads many keys once, because LRU would then evict the popular keys. Data that must not be evicted goes in a separate instance with `noeviction` and a memory alert.',
        },
        { kind: 'diagram', diagramId: 'd11-policy-tree', caption: 'Do not mix cache keys and stored data in one instance.' },
        {
          kind: 'ask',
          question: 'Why is one instance with both sessions and cache keys a bad design, for any policy?',
          answer:
            'With `allkeys-*`, a burst of cache keys evicts sessions, and users log out. With `volatile-*` or `noeviction`, sessions with no TTL fill memory, and all writes fail. Separate instances let each data kind have its own policy.',
        },
      ],
    },
    {
      id: '11.5.s5',
      heading: 'Memory signals',
      blocks: [
        {
          kind: 'p',
          text: 'Watch `evicted_keys` (CloudWatch `Evictions`), `used_memory` against `maxmemory`, `mem_fragmentation_ratio`, and the hit ratio. Find large values with `redis-cli --bigkeys` or `redis-cli --memkeys`.',
        },
        {
          kind: 'metric',
          chart: {
            title: 'Profile cache, one week',
            unit: '%',
            x: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
            series: [
              { label: 'memory used of maxmemory', points: [71, 84, 96, 100, 100, 100, 100] },
              { label: 'hit ratio', points: [95, 95, 94, 86, 79, 76, 74] },
            ],
            threshold: { value: 90, label: 'memory alert' },
          },
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'On a self-managed host, `maxmemory 0` means no limit on 64-bit systems. Redis then grows until the {{term:oom-killer}} stops it, and the whole cache is lost. Set `maxmemory` well below the container or host limit.',
        },
      ],
    },
  ],
  worked: {
    title: 'Size a profile cache',
    problem: [
      {
        kind: 'p',
        text: 'A profile cache must hold the profiles of 1.5 million active users per day. Each value is about 2 KB, and each key is about 30 bytes. It runs on ElastiCache with the default parameter group, one primary and one replica.',
      },
    ],
    steps: [
      { text: 'Count the working set: 1.5 million keys, one for each active user of the day.', fade: 0 },
      { text: 'Bytes per entry: 2,000 + 30 + 80 overhead = 2,110 bytes. Confirm the overhead with `MEMORY USAGE` on a sample key.', fade: 0 },
      { text: 'Raw size: 1.5 million × 2,110 ≈ 3.2 GB.', fade: 0 },
      { text: 'Fragmentation of 1.2: 3.2 × 1.2 ≈ 3.8 GB.', fade: 1 },
      { text: 'Reserved memory of 25%: 3.8 ÷ 0.75 ≈ 5.1 GB of node memory.', fade: 1 },
      {
        text: 'Select a node: `cache.r7g.large` has 13.07 GiB, so it holds 5.1 GB with room for 2x growth. The replica needs the same node type.',
        fade: 2,
      },
      { text: 'Select `allkeys-lru`, because the cache holds only data that PostgreSQL can rebuild.', fade: 0 },
    ],
    result:
      'About 5.1 GB of node memory, so one `cache.r7g.large` primary and one replica. Compare the relative cost with two smaller shards before you decide; one node is simpler, and shards spread CPU.',
  },
  failureModes: [
    {
      title: 'Writes rejected',
      symptom: 'Every write to the cache fails. Logins or cache sets return errors, while reads still work.',
      signals:
        '`OOM command not allowed when used memory > \'maxmemory\'` in the service log. `Evictions` = 0 while `DatabaseMemoryUsagePercentage` is 100%. The policy is `volatile-lru`, and most keys have no TTL.',
      fix: 'Put a TTL on every cache key, or use `allkeys-lru` for a pure cache. Move stored data, such as sessions, to its own instance.',
    },
    {
      title: 'Eviction churn',
      symptom: 'Latency rises and the database load grows, with no change in traffic.',
      signals: '`Evictions` rises from 0 to thousands per second. The hit ratio falls from 95% to 70%, so database reads rise 6 times (5% to 30% misses).',
      fix: 'Add memory, make values smaller, or use `allkeys-lfu` if a batch scan causes the churn.',
    },
    {
      title: 'Host kill or swap on a self-managed host',
      symptom: 'Redis restarts with an empty dataset, or every command becomes slow.',
      signals:
        'Kernel log: `Out of memory: Killed process 2211 (redis-server)`, or the pod status `OOMKilled`. A `mem_fragmentation_ratio` below 1.0 shows swap.',
      fix: 'Set `maxmemory` below the container or host limit, with room for buffers and a fork. Turn on `activedefrag yes` for a high fragmentation ratio.',
    },
  ],
  drill: {
    id: '11.5.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'd'],
    prompt:
      'An agent wrote the config for a self-managed Redis 7 that runs as a Kubernetes pod with a 4 GiB memory limit. It is a pure product cache. Review it. Mark every line with a defect.',
    artifact: {
      title: 'deploy/redis/redis.conf (agent output)',
      language: 'text',
      lines: [
        '# Product cache. Pod limit: resources.limits.memory = 4Gi',
        '# Sizing: 1.2M keys x (1,000 B value + 40 B key + 80 B overhead) x 1.3 fragmentation = about 1.75 GB',
        'port 6379',
        'bind 0.0.0.0',
        'protected-mode no',
        '# requirepass: the platform team will add it later',
        'tcp-keepalive 300',
        'timeout 0',
        '',
        '# Memory',
        '# maxmemory 3gb',
        'maxmemory-policy noeviction',
        'maxmemory-samples 10',
        '',
        '# Persistence: pure cache, PostgreSQL can rebuild all data',
        'appendonly no',
        'save ""',
        '',
        '# Diagnostics',
        'slowlog-log-slower-than 10000',
        'latency-monitor-threshold 100',
      ],
    },
    defects: [
      {
        lines: [11],
        title: '`maxmemory` is not set',
        why: 'The line is a comment, so `maxmemory` is 0: no limit. Nothing stops growth. A traffic spike, a key-space explosion, or a larger catalog takes the process to 4 GiB, and the kernel kills Redis. The whole cache is lost, and the database gets the full miss load.',
        fix: 'Set `maxmemory 2500mb`. Leave room under 4 GiB for fragmentation, client buffers, and a fork.',
      },
      {
        lines: [12],
        title: '`noeviction` on a pure cache',
        why: 'When the limit is set, a full cache rejects every new `SET` with an OOM error. New products are never cached, and the service logs errors on each miss.',
        fix: 'Use `maxmemory-policy allkeys-lru`, or `allkeys-lfu` if batch jobs scan the catalog.',
      },
      {
        lines: [4, 5, 6],
        title: 'Any client can connect with no authentication (security)',
        why: 'Redis listens on all interfaces, protected mode is off, and no password or ACL user exists. Any pod that can reach it can read all data, change it, or run `FLUSHALL`.',
        fix: 'Turn on ACL users with a strong password from a Secret, with only the commands and key patterns the app needs. Add a NetworkPolicy that allows only the app pods.',
      },
    ],
    decoys: [
      {
        lines: [16],
        why: '`appendonly no` is correct for a pure cache. The data can be rebuilt, and an append-only file adds disk writes for no gain.',
      },
      {
        lines: [17],
        why: '`save ""` turns off snapshots. This is correct for a pure cache, and it also removes the fork that needs extra memory.',
      },
      {
        lines: [13],
        why: '`maxmemory-samples 10` makes the LRU approximation more accurate for a little more CPU. This is a valid setting.',
      },
    ],
    explanation:
      'The sizing note is correct, but the config does not apply it. A cache with no memory limit, the wrong policy, and no authentication fails under load and under attack.',
  },
  retrieval: [
    {
      id: '11.5.r1',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'A product cache must hold 4 million keys. Each value is 500 bytes, each key is 40 bytes, and the per-key overhead is 80 bytes. Use a fragmentation ratio of 1.25 and 25% reserved memory. About how many GB of node memory do you need?',
      unit: 'GB',
      answer: 4.1,
      tolerance: { kind: 'ratio', factor: 2 },
      steps: [
        'Bytes per entry: 500 + 40 + 80 = 620 bytes.',
        'Raw size: 4,000,000 × 620 = 2.48 GB.',
        'Fragmentation: 2.48 × 1.25 = 3.1 GB.',
        'Reserved memory: 3.1 ÷ 0.75 ≈ 4.1 GB.',
      ],
      explanation:
        'Keys × bytes per entry, then fragmentation, then reserved memory. A replica needs the same memory again.',
    },
    {
      id: '11.5.r2',
      type: 'choice',
      exercise: 'tradeoff',
      justify: true,
      proofs: ['c'],
      prompt:
        'A pure product cache works well during the day. Every night at 02:00, an export job reads all 5 million products once through the cache. In the morning, the hit ratio is low for an hour. Which policy do you select? Write your reason before you check.',
      options: [
        {
          id: 'a',
          text: '`allkeys-lfu`',
          correct: true,
          why: 'The export reads each key once, so those keys have a low frequency. The popular keys keep a high count and stay in memory.',
        },
        {
          id: 'b',
          text: '`allkeys-lru`',
          correct: false,
          why: 'The export makes every key "recently used". LRU then evicts the popular keys of the day, which causes the morning misses.',
        },
        {
          id: 'c',
          text: '`noeviction`',
          correct: false,
          why: 'When memory fills, new sets fail. The cache stops learning new popular keys.',
        },
        {
          id: 'd',
          text: '`volatile-ttl`',
          correct: false,
          why: 'It evicts the keys closest to expiry. That order has no relation to which keys are popular.',
        },
      ],
      explanation:
        'LFU protects frequently read keys from one-time scans. A second option is to let the export read the database directly, not the cache.',
    },
    {
      id: '11.5.r3',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'An ElastiCache cluster uses the default parameter group. All keys are written with no TTL. Memory reaches the limit. What do you see?',
      options: [
        {
          id: 'a',
          text: 'Writes fail with OOM errors, and `Evictions` stays at 0.',
          correct: true,
          why: 'The default group uses `volatile-lru`, which evicts only keys with a TTL. No key has a TTL, so nothing can be evicted.',
        },
        {
          id: 'b',
          text: 'Old keys are evicted, and `Evictions` rises.',
          correct: false,
          why: 'That needs `allkeys-*`, or keys with a TTL. Neither is true here.',
        },
        {
          id: 'c',
          text: 'ElastiCache adds a node automatically.',
          correct: false,
          why: 'A node-based cluster does not scale by itself on memory. ElastiCache Serverless scales, but only inside the limits that you set.',
        },
      ],
      explanation: 'With a `volatile-*` policy, every key that may be evicted needs a TTL. Check both the policy and the TTLs in a review.',
    },
    {
      id: '11.5.r4',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a', 'd'],
      prompt:
        'Eviction churn decreases the hit ratio of a cache from 95% to 70%. The request rate stays the same. By how much do the database reads change?',
      options: [
        {
          id: 'a',
          text: 'They rise 6 times: from 5% to 30% of requests.',
          correct: true,
          why: 'The database gets the misses. 30% ÷ 5% = 6.',
        },
        {
          id: 'b',
          text: 'They rise by about 25%.',
          correct: false,
          why: 'The hit ratio fell by 25 points, but the miss ratio grew from 5% to 30%. The load follows the miss ratio.',
        },
        {
          id: 'c',
          text: 'They rise 1.35 times: 95 ÷ 70.',
          correct: false,
          why: 'This divides the hit ratios. The database load is proportional to the miss ratio, not to the hit ratio.',
        },
      ],
      explanation: 'Always reason in miss ratios. A drop that looks small in hit ratio can multiply the database load.',
    },
    {
      id: '11.5.r5',
      type: 'match',
      exercise: 'recall',
      proofs: ['a'],
      prompt: 'Match each Redis signal to what it tells you.',
      pairs: [
        { id: 'a', left: '`mem_fragmentation_ratio` of 0.8', right: 'Part of Redis is in swap' },
        { id: 'b', left: '`mem_fragmentation_ratio` of 1.9', right: 'Much memory is lost to fragmentation' },
        { id: 'c', left: '`evicted_keys` rises fast and the hit ratio falls', right: 'The working set does not fit in memory' },
        { id: 'd', left: 'OOM errors on writes and `evicted_keys` stays at 0', right: 'The policy cannot evict any key' },
      ],
      explanation:
        'Read memory, evictions, fragmentation, and the hit ratio together. Each pattern points to a different fix: more memory, a TTL, a policy, or defragmentation.',
    },
  ],
  checklist: [
    'The sizing note shows keys, bytes per entry, overhead, fragmentation, reserved memory, and replicas.',
    'The eviction policy matches the data: `allkeys-*` for a pure cache, a separate `noeviction` instance for data that must stay.',
    'With a `volatile-*` policy, every cache key has a TTL.',
    '`maxmemory` is set below the host or container limit, with room for buffers and a fork.',
    'The cache requires authentication, and only the app can reach it on the private network.',
  ],
  glossary: ['working-set', 'eviction-policy', 'lru', 'lfu', 'noeviction', 'maxmemory', 'fragmentation-ratio', 'reserved-memory'],
};
