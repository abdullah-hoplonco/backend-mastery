import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'key-value-store',
    term: 'Key-value store',
    definition:
      'A data store that reads and writes one value by its full key. It cannot find items by a field inside the value. Each operation touches one key, so latency stays low at any data size.',
    aws: 'Amazon DynamoDB, Amazon ElastiCache, Amazon MemoryDB',
    gcp: 'Bigtable, Memorystore',
    azure: 'Azure Cosmos DB for NoSQL, Azure Cache for Redis',
  },
  {
    id: 'storage-partition',
    term: 'Partition (storage)',
    definition:
      'One slice of the data of a distributed store, kept on one node or one replica set. Each partition has a fixed throughput limit. In DynamoDB the limit is 3,000 RCU and 1,000 WCU per partition.',
  },
  {
    id: 'hash-partitioning',
    term: 'Hash partitioning',
    definition:
      'A scheme that hashes each key and uses the hash to select the partition. Keys with different values spread evenly, but all requests for one key go to the same partition.',
  },
  {
    id: 'hot-key',
    term: 'Hot key',
    definition:
      'One key that gets a large share of the traffic. Its partition reaches its limit and throttles, while the other partitions are almost idle. More total capacity does not help.',
  },
  {
    id: 'key-cardinality',
    term: 'Key cardinality',
    definition:
      'The number of distinct values that a key can have. A key with few values, such as a status, a country, or the date, puts most traffic on a few partitions.',
  },
  {
    id: 'write-sharding',
    term: 'Write sharding',
    definition:
      'A fix for a write-heavy hot key. The service adds a suffix from 0 to N-1 to the key, and each write goes to one suffix. Write capacity grows N times.',
  },
  {
    id: 'read-fan-in',
    term: 'Read fan-in',
    definition:
      'The read side of write sharding. A read gets all N sharded keys and combines the values, for example with a sum. The read cost grows N times.',
  },
  {
    id: 'adaptive-capacity',
    term: 'Adaptive capacity',
    definition:
      'A DynamoDB feature that gives unused table capacity to busy partitions, and can move a busy item to its own partition. It cannot raise the limit of one item above the partition limit.',
    aws: 'DynamoDB adaptive capacity and split for heat',
  },
  {
    id: 'hash-slot',
    term: 'Hash slot (Redis Cluster)',
    definition:
      'One of the 16,384 slots of Redis Cluster. The slot of a key is CRC16 of the key, mod 16,384. Each shard owns a range of slots.',
    aws: 'ElastiCache (cluster mode enabled), MemoryDB',
    gcp: 'Memorystore for Redis Cluster, Memorystore for Valkey',
    azure: 'Azure Cache for Redis (clustering), Azure Managed Redis',
  },
  {
    id: 'hash-tag',
    term: 'Hash tag (Redis Cluster)',
    definition:
      'A part of a key inside braces, such as `{user:42}`. Redis Cluster hashes only that part, so keys with the same tag share one slot and can be used in one multi-key command.',
  },
  {
    id: 'item-ttl',
    term: 'TTL (item expiry)',
    definition:
      'A time after which the store deletes an item. DynamoDB TTL deletes expired items in a background process, typically within a few days, so reads can still return them.',
    aws: 'DynamoDB Time to Live',
    gcp: 'Firestore TTL policies',
    azure: 'Azure Cosmos DB time to live',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd10-1-kv-model',
    title: 'The key-value model',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'c', kind: 'client', label: 'caller', col: 0, row: 0 },
      { id: 'svc', kind: 'service', label: 'session svc', col: 1, row: 0 },
      { id: 'kv', kind: 'datastore', label: 'key-value store', sub: 'DynamoDB, Redis', col: 2, row: 0 },
      { id: 'n', kind: 'note', label: 'key only', sub: 'no query by value', col: 2, row: 1 },
    ],
    edges: [
      { id: 'e1', from: 'c', to: 'svc', kind: 'sync', label: 'GET /session' },
      { id: 'e2', from: 'svc', to: 'kv', kind: 'sync', label: 'GET key' },
      { id: 'e3', from: 'kv', to: 'svc', kind: 'reply', label: 'value', labelSide: 'b' },
    ],
  },
  {
    id: 'd10-1-hash-partition',
    title: 'Hash partitioning and one hot key',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'svc', kind: 'service', label: 'checkout', col: 0, row: 1 },
      { id: 'h', kind: 'process', label: 'hash(key)', sub: 'router', col: 1, row: 1 },
      { id: 'p1', kind: 'datastore', label: 'partition 1', sub: '1,000 WCU max', col: 2, row: 0 },
      { id: 'p2', kind: 'datastore', label: 'partition 2', sub: '1,000 WCU max', col: 2, row: 1 },
      { id: 'p3', kind: 'datastore', label: 'partition 3', sub: '1,000 WCU max', col: 2, row: 2 },
    ],
    edges: [
      { id: 'e0', from: 'svc', to: 'h', kind: 'sync', label: 'write key' },
      { id: 'e1', from: 'h', to: 'p1', kind: 'sync', label: 'user#91' },
      { id: 'e2', from: 'h', to: 'p2', kind: 'sync', label: 'hot key' },
      { id: 'e3', from: 'h', to: 'p3', kind: 'sync', label: 'user#17' },
    ],
    steps: [
      {
        caption: 'The store hashes each key. Keys with many distinct values spread evenly over the partitions.',
        active: ['svc', 'h', 'p1', 'p3', 'e0', 'e1', 'e3'],
        packet: 'e1',
      },
      {
        caption: 'Every write to `stock#SKU-123` has the same hash, so every write goes to partition 2.',
        active: ['h', 'p2', 'e2'],
        packet: 'e2',
      },
      {
        caption: 'At 6,000 writes per second, partition 2 accepts 1,000 and throttles the rest. Partitions 1 and 3 stay almost idle.',
        active: ['p2', 'e2'],
        failed: ['p2'],
      },
    ],
  },
  {
    id: 'd10-1-write-shard',
    title: 'Write sharding with read fan-in',
    cols: 3,
    rows: 4,
    nodes: [
      { id: 'svc', kind: 'service', label: 'view counter', col: 0, row: 1 },
      { id: 'n', kind: 'note', label: 'read = sum of 4', sub: 'BatchGetItem', col: 0, row: 3 },
      { id: 's0', kind: 'datastore', label: 'views#v1#0', col: 2, row: 0 },
      { id: 's1', kind: 'datastore', label: 'views#v1#1', col: 2, row: 1 },
      { id: 's2', kind: 'datastore', label: 'views#v1#2', col: 2, row: 2 },
      { id: 's3', kind: 'datastore', label: 'views#v1#3', col: 2, row: 3 },
    ],
    edges: [
      { id: 'w0', from: 'svc', to: 's0', kind: 'sync', label: '+1 random' },
      { id: 'w1', from: 'svc', to: 's1', kind: 'sync' },
      { id: 'w2', from: 'svc', to: 's2', kind: 'sync' },
      { id: 'w3', from: 'svc', to: 's3', kind: 'sync' },
    ],
    steps: [
      {
        caption: 'Each write picks one suffix at random. Four keys hash to different partitions, so the write limit is four times higher.',
        active: ['svc', 's2', 'w2'],
        packet: 'w2',
      },
      {
        caption: 'The next write picks another suffix. Over many writes, each key gets about a quarter of the traffic.',
        active: ['svc', 's0', 'w0'],
        packet: 'w0',
      },
      {
        caption: 'A read must get all four keys and add the values. Each read of the count now costs four item reads.',
        active: ['svc', 's0', 's1', 's2', 's3', 'n'],
      },
    ],
  },
  {
    id: 'd10-1-redis-slots',
    title: 'Redis Cluster slots and a broad hash tag',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'svc', kind: 'service', label: 'api', col: 0, row: 1 },
      { id: 'a', kind: 'datastore', label: 'shard A', sub: 'slots 0-5460', col: 2, row: 0 },
      { id: 'b', kind: 'datastore', label: 'shard B', sub: 'slots 5461-10922', col: 2, row: 1 },
      { id: 'c', kind: 'datastore', label: 'shard C', sub: 'slots 10923-16383', col: 2, row: 2 },
      { id: 'n', kind: 'note', label: '{global}:* keys', sub: 'all in one slot', col: 1, row: 2 },
    ],
    edges: [
      { id: 'e1', from: 'svc', to: 'a', kind: 'sync', label: 'cart:42' },
      { id: 'e2', from: 'svc', to: 'b', kind: 'sync', label: '{global}:*' },
      { id: 'e3', from: 'svc', to: 'c', kind: 'sync', label: 'cart:77' },
    ],
    steps: [
      {
        caption: 'Without a hash tag, Redis hashes the full key. Keys such as `cart:42` and `cart:77` land in different slots.',
        active: ['svc', 'a', 'c', 'e1', 'e3'],
        packet: 'e1',
      },
      {
        caption: 'With the tag `{global}`, Redis hashes only the text `global`. Every such key lands in one slot on shard B.',
        active: ['svc', 'b', 'e2', 'n'],
        packet: 'e2',
      },
      {
        caption: 'Shard B runs all those commands on its one main thread. Its CPU reaches 100%, and every key on shard B gets slow.',
        active: ['b', 'e2'],
        failed: ['b'],
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '10.1',
  title: 'Key-value stores',
  minutes: 20,
  objectives: [
    'Select a key design that prevents hot keys for an access pattern.',
    'Calculate the shard count for a hot key from its request rate and the per-partition limit.',
    'Predict the Redis Cluster slot of a key, and find a hash tag that puts too many keys in one slot.',
  ],
  pretest: [
    {
      id: '10.1.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A DynamoDB table has 40,000 provisioned WCU. One item gets 6,000 writes per second of under 1 KB each. All other items are quiet. What happens?',
      options: [
        {
          id: 'a',
          text: 'About 1,000 writes per second succeed and the rest throttle, although the table uses only a small share of its capacity.',
          correct: true,
          why: 'One item lives on one partition. A partition accepts at most 1,000 WCU per second, whatever the table total is.',
        },
        {
          id: 'b',
          text: 'All writes succeed, because 6,000 WCU is far below 40,000 WCU.',
          correct: false,
          why: 'This treats the table limit as the only limit. The per-partition limit of 1,000 WCU applies first.',
        },
        {
          id: 'c',
          text: 'DynamoDB splits the item over several partitions after a few minutes, and then all writes succeed.',
          correct: false,
          why: 'Split for heat can move an item to its own partition. It cannot split one item, so the limit of 1,000 WCU stays.',
        },
        {
          id: 'd',
          text: 'The writes queue in DynamoDB and complete with higher latency, with no errors.',
          correct: false,
          why: 'DynamoDB does not queue writes. It rejects them with a throttle error, and the SDK retries them with backoff.',
        },
      ],
      explanation:
        'The capacity of a hash-partitioned store is the sum of many partition limits. One key can use only one of them.',
    },
    {
      id: '10.1.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A Redis Cluster has three shards. All rate-limit keys use the form `{ratelimit}:<userId>`. What does the cluster do with these keys?',
      options: [
        {
          id: 'a',
          text: 'It puts all of them in one slot, so one shard serves all rate-limit traffic.',
          correct: true,
          why: 'Redis hashes only the text inside the braces. Every key has the same text, so every key has the same slot.',
        },
        {
          id: 'b',
          text: 'It spreads them over the three shards by user ID.',
          correct: false,
          why: 'This would be true without the braces. The hash tag tells Redis to ignore the user ID for the slot.',
        },
        {
          id: 'c',
          text: 'It rejects the keys with a `CROSSSLOT` error.',
          correct: false,
          why: '`CROSSSLOT` happens when one multi-key command uses keys in different slots. Here all keys share a slot.',
        },
      ],
      explanation: 'A hash tag decides the slot. A tag that is the same for many keys puts all of them on one shard.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'A flash sale starts at 10:00. The agent keeps the stock counter of one product at the DynamoDB key `stock#SKU-123`. The checkout service sends 6,000 decrements per second to that key.',
    },
    {
      kind: 'p',
      text: '`WriteThrottleEvents` climbs to about 5,000 per second. The table uses only 15% of its 40,000 provisioned WCU. Checkout p99 goes from 40 ms to 900 ms. The agent proposes to double the table capacity.',
    },
  ],
  segments: [
    {
      id: '10.1.s1',
      heading: 'The key-value model',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:key-value-store}} reads and writes a value by its full key. It cannot find items by a field inside the value. Each operation touches one key, so latency stays in single-digit milliseconds at any table size.',
        },
        { kind: 'diagram', diagramId: 'd10-1-kv-model', caption: 'The service must know the full key. The store has no query by value.' },
        {
          kind: 'p',
          text: 'DynamoDB and Redis are the common examples. DynamoDB is durable and stores data on disk in three zones. Redis keeps data in memory. The key design decides both the access patterns that work and the load on each node.',
        },
      ],
    },
    {
      id: '10.1.s2',
      heading: 'Hash partitioning',
      blocks: [
        {
          kind: 'p',
          text: 'The store hashes the key and sends it to one {{term:storage-partition|partition}}. This is {{term:hash-partitioning}}. Each partition has a fixed limit. A DynamoDB partition accepts 1,000 WCU and 3,000 RCU per second. A Redis shard runs commands on one main thread.',
        },
        { kind: 'diagram', diagramId: 'd10-1-hash-partition', caption: 'Step through: many keys spread well, one key does not.' },
        {
          kind: 'ask',
          question: 'Why does adding partitions not help one hot key?',
          answer:
            'The hash of one key never changes, so all requests for that key go to one partition. More partitions take other keys. The hot key still has the limit of one partition.',
        },
        {
          kind: 'p',
          text: 'This lesson uses the short version of partitioning. Lesson 23.3 compares the full schemes: hash, range, and consistent hashing.',
        },
      ],
    },
    {
      id: '10.1.s3',
      heading: 'Hot keys and low-cardinality keys',
      blocks: [
        {
          kind: 'p',
          text: 'One item always lives on one partition. {{term:adaptive-capacity|Adaptive capacity}} and split for heat can move a {{term:hot-key}} to its own partition. They cannot split one item, so the item keeps the limit of one partition.',
        },
        {
          kind: 'p',
          text: 'Low {{term:key-cardinality|key cardinality}} has the same effect on a larger scale. A key with few values, such as status, country, or the date, puts most traffic on a few partitions. Random IDs such as UUID or ULID spread well in a hash-partitioned store.',
        },
        {
          kind: 'table',
          head: ['Key choice', 'Distinct values', 'Traffic spread', 'Verdict'],
          rows: [
            ['`status` (OPEN, CLOSED)', '2', 'One partition gets most writes', 'Reject'],
            ['`country`', 'About 200, skewed', 'Top 3 countries get 60%', 'Reject'],
            ['`date` (2026-11-30)', '1 active value', 'All writes of today on one key', 'Reject'],
            ['`stock#<sku>` in a flash sale', 'Many, but one is hot', 'One key gets 6,000 writes per second', 'Shard the hot key'],
            ['`session#<ULID>`', 'Millions', 'Even', 'Accept'],
          ],
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'More table capacity does not fix a hot key. The table bill goes up, and the throttles stay. Check the per-key rate first.',
        },
      ],
    },
    {
      id: '10.1.s4',
      heading: 'Fixes: write sharding and read fan-in',
      blocks: [
        {
          kind: 'p',
          text: '{{term:write-sharding|Write sharding}} adds a suffix from `#0` to `#N-1` to the key. Each write picks one suffix. Write capacity grows N times. The read side is {{term:read-fan-in}}: one `BatchGetItem` gets all N keys (up to 100) and adds the values.',
        },
        { kind: 'diagram', diagramId: 'd10-1-write-shard', caption: 'Writes spread over four keys. Reads collect all four.' },
        {
          kind: 'list',
          items: [
            'Shard count: peak rate ÷ per-partition limit, then about 2x for uneven spread between shards.',
            'Read cost: N item reads for each read of the value. State it in the design.',
            'A stock counter needs more care: each shard holds a share of the stock, and each decrement has the condition `stock > 0`.',
            'Batching is often better: each service instance adds up increments and writes once per second.',
            'A read-heavy hot key needs read copies or a cache in front of it (M11).',
          ],
        },
      ],
    },
    {
      id: '10.1.s5',
      heading: 'Redis Cluster slots and hash tags',
      blocks: [
        {
          kind: 'p',
          text: 'Redis Cluster maps each key to one of 16,384 {{term:hash-slot|hash slots}}: CRC16 of the key, mod 16,384. Each shard owns a range of slots. A multi-key command such as `MGET` needs all its keys in one slot, or Redis returns a `CROSSSLOT` error.',
        },
        {
          kind: 'p',
          text: 'A {{term:hash-tag}} solves this. If a key has text in braces, Redis hashes only that text. So `{user:42}:cart` and `{user:42}:profile` share a slot. A broad tag such as `{global}` or `{tenant-42}` puts all those keys on one shard.',
        },
        { kind: 'diagram', diagramId: 'd10-1-redis-slots', caption: 'A narrow tag groups the keys of one user. A broad tag makes one hot shard.' },
        {
          kind: 'ask',
          question: 'One shard is at 100% CPU because of a broad hash tag. Which keys get slower?',
          answer:
            'Every key on that shard gets slower, not only the tagged keys. Redis runs commands one at a time on one thread, so all commands wait in the same line.',
        },
      ],
    },
  ],
  worked: {
    title: 'Design keys for a video view counter',
    problem: [
      {
        kind: 'p',
        text: 'A popular video gets up to 20,000 view increments per second at peak. Design the DynamoDB keys for the view counter, and state the read cost.',
      },
    ],
    steps: [
      { text: 'Each increment is an `UpdateItem` with `ADD views :one` on an item under 1 KB. Cost: 1 WCU per write.', fade: 0 },
      { text: 'One item is limited to 1,000 WCU per second. Minimum shards: 20,000 ÷ 1,000 = 20.', fade: 1 },
      { text: 'Add 2x headroom, because random suffixes do not spread exactly evenly: 40 shards, `views#<videoId>#0` to `#39`.', fade: 1 },
      { text: 'Read path: one `BatchGetItem` with 40 keys, then the sum. Each read of the count costs 40 item reads.', fade: 2 },
      { text: 'Compare service-side batching: 50 instances each add up their increments and write once per second. That is 50 writes per second on one key.', fade: 0 },
      { text: 'Decide: batching if a count that is 1 second old is acceptable. Sharding if the count must include each write at once.', fade: 0 },
    ],
    result:
      'Use batching for a view count, because a delay of 1 second is acceptable. Keep sharding for cases where each write must count at once, and state its 40x read cost.',
  },
  failureModes: [
    {
      title: 'Hot item throttle',
      symptom: 'Writes to one item throttle. Latency of the endpoint rises because the SDK retries with backoff.',
      signals:
        '`WriteThrottleEvents` is high while `ConsumedWriteCapacityUnits` is far below the table limit. CloudWatch Contributor Insights for DynamoDB shows one key with most of the throttled requests.',
      fix: 'Write sharding or service-side batching. More table capacity does not help, because the limit is per partition.',
    },
    {
      title: 'Hot Redis slot',
      symptom: 'p99 latency rises for every key on one shard, not only for the hot key.',
      signals:
        '`EngineCPUUtilization` of one shard is at 100% while the other shards are at about 20%. `redis-cli --hotkeys` or the slow log shows one key pattern on that shard.',
      fix: 'Remove the broad hash tag, or split the hot key. Use a tag only for keys that one multi-key command needs.',
    },
    {
      title: 'Expired items still returned',
      symptom: 'Users stay signed in after their session expired. Locks stay held after their expiry time.',
      signals:
        'Reads return items whose `expiresAt` is in the past. A sample query finds many items with `expiresAt` hours or days in the past.',
      fix: 'Every read compares `expiresAt` with the current time. Use {{term:item-ttl|TTL}} only to free storage, never as a correctness rule.',
    },
  ],
  drill: {
    id: '10.1.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt:
      'An agent wrote the session, like-counter, and rate-limit module. The spec lines are in the file header. Mark the lines with defects.',
    artifact: {
      title: 'social/sessions-and-counters.ts (agent output)',
      language: 'ts',
      lines: [
        '// Spec: featured posts get up to 10,000 likes per second at launch.',
        '// Spec: rate limit is 100 requests per minute per user. Sessions last 24 hours.',
        "import { DynamoDBClient } from '@aws-sdk/client-dynamodb';",
        "import { DynamoDBDocumentClient, GetCommand, PutCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb';",
        "import { Cluster } from 'ioredis';",
        "import { ulid } from 'ulid';",
        '',
        'const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({}));',
        "const redis = new Cluster([{ host: 'cache.internal', port: 6379 }]);",
        "const TABLE = 'social-main';",
        'const SESSION_TTL_S = 86_400;',
        '',
        'export async function createSession(userId: string): Promise<string> {',
        '  const sessionId = ulid();',
        '  await ddb.send(new PutCommand({',
        '    TableName: TABLE,',
        '    Item: {',
        '      pk: `session#${sessionId}`,',
        '      userId,',
        '      expiresAt: Math.floor(Date.now() / 1000) + SESSION_TTL_S, // TTL attribute',
        '    },',
        '  }));',
        '  return sessionId;',
        '}',
        '',
        'export async function getSession(sessionId: string) {',
        '  const res = await ddb.send(new GetCommand({',
        '    TableName: TABLE,',
        '    Key: { pk: `session#${sessionId}` },',
        '    ConsistentRead: true,',
        '  }));',
        '  // DynamoDB TTL removes expired sessions, so any item found is valid.',
        '  return res.Item ?? null;',
        '}',
        '',
        'export async function likePost(postId: string): Promise<void> {',
        '  await ddb.send(new UpdateCommand({',
        '    TableName: TABLE,',
        '    Key: { pk: `likes#${postId}` },',
        "    UpdateExpression: 'ADD likeCount :one',",
        "    ExpressionAttributeValues: { ':one': 1 },",
        '  }));',
        '}',
        '',
        'export async function allowRequest(userId: string): Promise<boolean> {',
        '  const window = Math.floor(Date.now() / 60_000);',
        '  const key = `{ratelimit}:${userId}:${window}`;',
        '  const res = await redis.multi().incr(key).expire(key, 60).exec();',
        '  const count = Number(res?.[0]?.[1] ?? 0);',
        '  return count <= 100;',
        '}',
      ],
    },
    defects: [
      {
        lines: [32, 33],
        title: 'Session expiry depends on TTL deletion (security)',
        why: 'DynamoDB TTL deletes expired items in the background, typically within a few days. Until then `GetItem` returns the item, so an expired or stolen session stays valid for hours or days.',
        fix: 'Return the session only if `res.Item.expiresAt > Math.floor(Date.now() / 1000)`. Keep TTL only to free storage.',
      },
      {
        lines: [39],
        title: 'One counter key for a post with 10,000 likes per second',
        why: 'All likes of one post go to one item, and one item has the limit of one partition: 1,000 WCU. At launch about 9,000 likes per second throttle. More table capacity does not help.',
        fix: 'Batch the likes in the service and write once per second per instance. Or shard the key: `likes#<postId>#<0..19>`, with a read that sums all shards.',
      },
      {
        lines: [47],
        title: 'A broad hash tag puts all rate-limit keys in one slot',
        why: 'Redis hashes only `ratelimit`, so the keys of every user land in one slot on one shard. That shard runs every rate-limit command on one thread and becomes the bottleneck for all users.',
        fix: 'Remove the braces, or tag by user: `ratelimit:{${userId}}:${window}`. Each command here uses one key, so no shared tag is needed.',
      },
    ],
    decoys: [
      {
        lines: [14],
        why: 'A ULID is random in most of its bits, so session keys spread evenly in a hash-partitioned store. Its time prefix matters only in a range-partitioned store.',
      },
      {
        lines: [20],
        why: 'DynamoDB TTL needs a Number attribute with the epoch time in seconds. The code divides milliseconds by 1,000, so the value is correct.',
      },
    ],
    explanation:
      'Two defects are key-design defects that break under load: one hot item and one hot slot. The third is a security defect: correctness depends on a background delete with no time guarantee. Check each key against its peak rate, and check every expiry rule in the read path.',
  },
  retrieval: [
    {
      id: '10.1.r1',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'A leaderboard counter gets 9,000 increments per second at peak. Each item is 1.5 KB, so each write costs 2 WCU. One partition accepts 1,000 WCU per second. What is the minimum number of write shards, before headroom?',
      unit: 'shards',
      answer: 18,
      tolerance: { kind: 'ratio', factor: 1.5 },
      steps: [
        'Each write of a 1.5 KB item rounds up to 2 KB, so it costs 2 WCU.',
        'Total: 9,000 × 2 = 18,000 WCU per second on one logical counter.',
        'Minimum shards: 18,000 ÷ 1,000 = 18. With 2x headroom, use about 36.',
      ],
      explanation:
        'Calculate in capacity units, not in requests. Item size changes the units per write, and so the shard count.',
    },
    {
      id: '10.1.r2',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      multiple: true,
      prompt: 'In Redis Cluster, which pairs of keys always land in the same hash slot? Select all that apply.',
      options: [
        {
          id: 'a',
          text: '`{user:42}:cart` and `{user:42}:profile`',
          correct: true,
          why: 'Both keys have the tag `user:42`. Redis hashes only the tag, so the slot is the same.',
        },
        {
          id: 'b',
          text: '`user:42:cart` and `user:42:profile`',
          correct: false,
          why: 'With no braces, Redis hashes the full key. The two keys differ, so they usually land in different slots.',
        },
        {
          id: 'c',
          text: '`{global}:a` and `{global}:b`',
          correct: true,
          why: 'Both have the tag `global`. This is the broad-tag pattern that makes one hot shard.',
        },
        {
          id: 'd',
          text: '`{}:a` and `{}:b`',
          correct: false,
          why: 'An empty tag is ignored, so Redis hashes the full key. The keys usually land in different slots.',
        },
      ],
      explanation:
        'Redis uses the text between the first `{` and the next `}` if that text is not empty. Otherwise it hashes the full key.',
    },
    {
      id: '10.1.r3',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c', 'a'],
      justify: true,
      prompt:
        'A post shows its like count. A featured post gets 10,000 likes per second. The product owner accepts a count that is up to 2 seconds old. Which design do you approve?',
      options: [
        {
          id: 'a',
          text: 'Each service instance adds up likes in memory and writes one `ADD` per post per second.',
          correct: true,
          why: 'The write rate drops to one per instance per second, and a read is one item. The 1-second delay fits the requirement. A crash loses at most one second of likes on one instance.',
        },
        {
          id: 'b',
          text: 'Write sharding with 20 shards and a 20-key read for each view of the count.',
          correct: false,
          why: 'It works, but each read costs 20 item reads. The requirement allows a delay, so the cheaper batching design is enough.',
        },
        {
          id: 'c',
          text: 'Keep one key and switch the table to on-demand capacity.',
          correct: false,
          why: 'On-demand mode has the same per-partition limit of 1,000 WCU. The hot item still throttles.',
        },
        {
          id: 'd',
          text: 'Keep one key and raise the provisioned WCU of the table to 20,000.',
          correct: false,
          why: 'The table limit is not the bottleneck. One item stays on one partition with 1,000 WCU.',
        },
      ],
      explanation:
        'Start from the freshness the product accepts. A delay allows batching, which keeps both the write and the read cheap.',
    },
    {
      id: '10.1.r4',
      type: 'choice',
      exercise: 'recall',
      proofs: ['a'],
      prompt: 'Why can DynamoDB adaptive capacity not remove the throttle on one hot item?',
      options: [
        {
          id: 'a',
          text: 'It can move the item to its own partition, but one item cannot be split, so the item keeps the limit of one partition.',
          correct: true,
          why: 'Split for heat isolates hot items. The limit of 1,000 WCU per partition still applies to the item.',
        },
        {
          id: 'b',
          text: 'Adaptive capacity works only in on-demand mode.',
          correct: false,
          why: 'Adaptive capacity works in both capacity modes. The limit is per item, not per mode.',
        },
        {
          id: 'c',
          text: 'Adaptive capacity needs a few hours before it starts.',
          correct: false,
          why: 'Adaptive capacity reacts at once, and split for heat takes minutes. After both, one item still has the limit of one partition.',
        },
      ],
      explanation: 'A store can move data between partitions. It cannot make one key use more than one partition.',
    },
    {
      id: '10.1.r5',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a', 'b'],
      prompt:
        'A lock service writes a DynamoDB item with `expiresAt` 30 seconds ahead and a TTL on that attribute. A worker crashes while it holds the lock. The code takes a lock only if the item does not exist. When can another worker take the lock?',
      options: [
        {
          id: 'a',
          text: 'Only after the TTL process deletes the item, which can take hours or days.',
          correct: true,
          why: 'The condition checks that the item does not exist. The expired item still exists until the background delete, so every attempt fails.',
        },
        {
          id: 'b',
          text: 'After 30 seconds, when the item expires.',
          correct: false,
          why: 'Expiry does not delete the item at once. The TTL process deletes expired items in the background, typically within a few days.',
        },
        {
          id: 'c',
          text: 'At once, because a crashed worker releases its locks.',
          correct: false,
          why: 'The store does not know that the worker crashed. Nothing releases the item.',
        },
      ],
      explanation:
        'The condition must include the expiry: `attribute_not_exists(pk) OR expiresAt < :now`. Lesson 13.4 covers job locks and fencing tokens.',
    },
  ],
  checklist: [
    'For each key, find its peak request rate and compare it with the per-partition limit.',
    'Reject keys with few distinct values: status, date, country, or a constant.',
    'When the agent shards a key, check that the read path reads all shards and that the design states the read cost.',
    'Check every Redis hash tag. It must group only the keys that one multi-key command needs.',
    'Check that no correctness rule, such as session or lock expiry, depends on the TTL deletion time.',
  ],
  glossary: [
    'key-value-store',
    'storage-partition',
    'hash-partitioning',
    'hot-key',
    'key-cardinality',
    'write-sharding',
    'read-fan-in',
    'adaptive-capacity',
    'hash-slot',
    'hash-tag',
    'item-ttl',
  ],
};
