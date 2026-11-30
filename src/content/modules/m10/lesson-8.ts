import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'access-pattern',
    term: 'Access pattern',
    definition:
      'One way that the service reads or writes data, with its key or filter, its result order, its peak rate, and its consistency need. Example: "get cart by id, 4,000 per second, must read own write".',
  },
  {
    id: 'query-shape',
    term: 'Query shape',
    definition:
      'The kind of access a pattern needs: by key, by key range, ad hoc filter, full text, or aggregate over many rows. Each store serves some shapes well and others badly.',
  },
  {
    id: 'source-of-truth',
    term: 'Source of truth',
    definition:
      'The one store whose data wins when copies disagree. Backups, restores, and rebuilds of other copies start from it.',
  },
  {
    id: 'derived-store',
    term: 'Derived store',
    definition:
      'A store that holds a copy of data from the source of truth, such as a search index, a cache, or a warehouse. It has lag, and you can rebuild it from the source.',
  },
  {
    id: 'polyglot-persistence',
    term: 'Polyglot persistence',
    definition:
      'Using several kinds of data stores in one system, each for the patterns it serves best. Each added store adds a sync path, backups, and on-call work.',
  },
  {
    id: 'cost-shape',
    term: 'Cost shape',
    definition:
      'How the bill of a store changes with use: flat for a provisioned instance, linear for per-request pricing, or tied to data scanned. It matters more than one price point.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd10-8-store-sprawl',
    title: 'One source of truth and its copies',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'svc', kind: 'service', label: 'marketplace', col: 0, row: 1 },
      { id: 'pg', kind: 'datastore', label: 'PostgreSQL', sub: 'source of truth', col: 1, row: 1 },
      { id: 'os', kind: 'datastore', label: 'OpenSearch', sub: 'lag: seconds', col: 2, row: 0 },
      { id: 'wh', kind: 'datastore', label: 'warehouse', sub: 'lag: 1 hour', col: 2, row: 1 },
      { id: 'rd', kind: 'cache', label: 'Redis', sub: 'lag: TTL', col: 2, row: 2 },
      { id: 'n', kind: 'note', label: 'each copy adds', sub: 'lag drift restore', col: 0, row: 2 },
    ],
    edges: [
      { id: 'e1', from: 'svc', to: 'pg', kind: 'sync', label: 'writes' },
      { id: 'e2', from: 'pg', to: 'os', kind: 'async', label: 'change sync' },
      { id: 'e3', from: 'pg', to: 'wh', kind: 'async', label: 'hourly load' },
      { id: 'e4', from: 'pg', to: 'rd', kind: 'async', label: 'cache fill' },
    ],
    steps: [
      {
        caption: 'Every write goes to the source of truth first. Its backups and restore tests protect the data.',
        active: ['svc', 'pg', 'e1'],
        packet: 'e1',
      },
      {
        caption: 'The search index gets changes through a sync path. It can drift, and it must be rebuildable from PostgreSQL.',
        active: ['pg', 'os', 'e2'],
        packet: 'e2',
      },
      {
        caption: 'The warehouse is one hour behind. The cache can serve data until its TTL ends.',
        active: ['pg', 'wh', 'rd', 'e3', 'e4'],
        packet: 'e3',
      },
      {
        caption: 'Each copy needs a lag metric, access control, an owner on call, and one more place to delete personal data from.',
        active: ['os', 'wh', 'rd', 'n'],
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '10.8',
  title: 'Store selection',
  minutes: 25,
  objectives: [
    'Compare five stores by access pattern, consistency, scale, and relative cost, and write the decision.',
    'Find a store choice in a design note where the access pattern or the consistency need does not match the store.',
    'State the extra copy, sync lag, and operations load that each added store brings.',
  ],
  pretest: [
    {
      id: '10.8.p1',
      type: 'choice',
      exercise: 'recall',
      multiple: true,
      prompt: 'A team of four engineers adds a fifth data store. What new work comes with it? Select all that apply.',
      options: [
        {
          id: 'a',
          text: 'A sync path from the source of truth, with lag and drift to monitor.',
          correct: true,
          why: 'Every copy can fall behind or disagree. Somebody must measure the lag and reconcile.',
        },
        {
          id: 'b',
          text: 'Backups and tested restores.',
          correct: true,
          why: 'An untested restore fails when it is needed. Each store has its own restore method.',
        },
        {
          id: 'c',
          text: 'On-call knowledge and runbooks.',
          correct: true,
          why: 'An incident on a store that nobody on call knows takes hours to mitigate.',
        },
        {
          id: 'd',
          text: 'Nothing, if the store is a managed cloud service.',
          correct: false,
          why: 'A managed service runs the servers. The team still owns the data model, capacity, access control, restores, and the sync path.',
        },
      ],
      explanation: 'A store has a cost beyond its bill. Count that cost before you accept "the best store for each data type".',
    },
    {
      id: '10.8.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A design note says: "username uniqueness: strongly consistent check on the `byUsername` GSI". What happens when the code runs?',
      options: [
        {
          id: 'a',
          text: 'The strongly consistent query fails with a `ValidationException`. An eventually consistent check lets duplicates through.',
          correct: true,
          why: 'A GSI supports only eventually consistent reads, and it cannot enforce uniqueness (10.4).',
        },
        {
          id: 'b',
          text: 'It works, at twice the read cost.',
          correct: false,
          why: 'That is true for a base table or an LSI, not for a GSI.',
        },
        {
          id: 'c',
          text: 'It works, because the GSI is in the same table.',
          correct: false,
          why: 'A GSI is a separate, asynchronous copy, even though it belongs to the table.',
        },
      ],
      explanation: 'Check each consistency claim in a design against what the store can give.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'An agent design for a marketplace uses six stores: PostgreSQL, DynamoDB, MongoDB, OpenSearch, Redis, and a warehouse. The team has four engineers and one on-call rotation.',
    },
    {
      kind: 'p',
      text: 'The note says that each data type uses the best store for it. Nobody can say who restores MongoDB, or how stale the OpenSearch data can be. You must approve or reject the design.',
    },
  ],
  segments: [
    {
      id: '10.8.s1',
      heading: 'Start from patterns and rules',
      blocks: [
        {
          kind: 'p',
          text: 'List each {{term:access-pattern}} with its rate, its consistency need, and its {{term:query-shape}}. Then list the rules that the data must keep, such as "username is unique" or "balance never negative". The store list comes after this table.',
        },
        {
          kind: 'table',
          head: ['Pattern', 'Rate', 'Shape', 'Consistency', 'Rule'],
          rows: [
            ['Sign up a user', '20/s', 'By key, create once', 'Must read own write', 'Username is unique'],
            ['Get cart by id', '4,000/s', 'By key', 'Must read own write', 'Expires after 30 days'],
            ['Search products', '800/s', 'Full text, facets', 'May be seconds old', 'Only public products'],
            ['Revenue by region', '1/min', 'Aggregate, 3 years', 'May be 1 hour old', 'Matches the order record'],
          ],
        },
        {
          kind: 'notice',
          level: 'note',
          text: 'A rule such as uniqueness needs a store that can enforce it in one atomic step. That rules out a GSI, a search index, and a cache.',
        },
      ],
    },
    {
      id: '10.8.s2',
      heading: 'The comparison matrix',
      blocks: [
        {
          kind: 'p',
          text: 'Compare the candidates on the same columns. The last column is the most useful in a review: it names the pattern that the store serves badly.',
        },
        {
          kind: 'table',
          head: ['Store', 'Best pattern', 'Consistency, transactions', 'Scale limit shape', 'Bad at'],
          rows: [
            ['PostgreSQL', 'Relations, ad-hoc queries, constraints', 'Strong, multi-row transactions', 'One primary for writes', 'Very high write rates; full-text relevance'],
            ['DynamoDB', 'By key and key range at any scale', 'Strong on base table; GSI eventual; transactions up to 100 items', 'Per-partition limits', 'Ad-hoc queries, joins, aggregates'],
            ['MongoDB, DocumentDB', 'Read and write one aggregate', 'Atomic per document; transactions cost more', 'Shard key choice', 'Unbounded arrays; cross-document rules'],
            ['OpenSearch', 'Full text, relevance, facets', 'Near real time; no transactions', 'Shards and memory', 'Being the source of truth'],
            ['Warehouse', 'Aggregates over many rows', 'Minutes to hours behind', 'Data scanned', 'Single-row reads and writes; live data'],
          ],
        },
        {
          kind: 'ask',
          question: 'Why is "bad at" the most useful column?',
          answer:
            'Agent designs fail where a pattern meets the weak side of its store: ad-hoc filters on DynamoDB, truth in OpenSearch, live numbers from a warehouse. The column turns each mismatch into a check.',
        },
      ],
    },
    {
      id: '10.8.s3',
      heading: 'Relative cost shape',
      blocks: [
        {
          kind: 'p',
          text: 'Before M16, compare the {{term:cost-shape}}, not prices. A shape tells you how the bill moves when traffic or data grows. Prices in currency start in lesson 16.6.',
        },
        {
          kind: 'table',
          head: ['Store', 'You pay for', 'Grows with'],
          rows: [
            ['PostgreSQL instance', 'Instance hours, storage, I/O', 'Flat until you resize the instance'],
            ['DynamoDB on-demand', 'Each read and write request, storage', 'Traffic, in a line'],
            ['DynamoDB provisioned', 'Capacity per hour, storage', 'The capacity you set, used or not'],
            ['OpenSearch cluster', 'Nodes all day, with replicas and memory', 'Data size and query load, in node steps'],
            ['Warehouse', 'Data scanned, or compute time', 'Query volume and bytes read'],
          ],
        },
      ],
    },
    {
      id: '10.8.s4',
      heading: 'Each store has a cost beyond its bill',
      blocks: [
        {
          kind: 'p',
          text: '{{term:polyglot-persistence|Polyglot persistence}} has a price. Each {{term:derived-store}} needs a sync path with lag and drift, backups, restore tests, access control, and on-call knowledge. It is also one more place to delete personal data from.',
        },
        { kind: 'diagram', diagramId: 'd10-8-store-sprawl', caption: 'Step through the copies. Each one adds lag and work.' },
        {
          kind: 'p',
          text: 'Name one {{term:source-of-truth}} for each kind of data, and make every other copy rebuildable from it. Default to the relational store until a pattern needs more, and write down that pattern.',
        },
      ],
    },
    {
      id: '10.8.s5',
      heading: 'The decision note',
      blocks: [
        {
          kind: 'p',
          text: 'Use the {{term:decision-note}} format from 00.3. Write the options, the criteria with weights, the choice, the reason with numbers, and the {{term:revisit-trigger}} that would change the decision.',
        },
        {
          kind: 'ask',
          question: 'What evidence would make you add a second store?',
          answer:
            'A named pattern that the current store cannot serve within its target, with numbers. Examples: typo-tolerant search over 200 ms at p99, or writes above what one primary can take. "It is the best tool" is not evidence.',
        },
      ],
    },
  ],
  worked: {
    title: 'Select the store for a shopping-cart service',
    problem: [
      {
        kind: 'p',
        text: 'The cart service has 2,000 writes per second at peak. It reads and writes carts by cart id only. Carts expire after 30 days, and there are no queries across carts.',
      },
    ],
    steps: [
      { text: 'Patterns: get cart by id, put cart, expire after 30 days. Consistency: a user must read their own last write.', fade: 0 },
      { text: 'Candidates: PostgreSQL, DynamoDB, and Redis on ElastiCache.', fade: 0 },
      { text: 'Criteria: key access, durability of acknowledged writes, operations load, and relative cost at 2,000 writes per second.', fade: 0 },
      { text: 'Remove Redis as the only store: ElastiCache replicates asynchronously, so a failover can lose acknowledged writes.', fade: 1 },
      {
        text: 'Choose DynamoDB: key access only, TTL to free storage with an `expiresAt` check on each read (10.1), and a strongly consistent `GetItem` for read-your-write.',
        fade: 0,
      },
      { text: 'Revisit trigger: a new requirement for queries across carts, for example "carts that contain product X".', fade: 2 },
    ],
    result:
      'DynamoDB fits the key-only pattern with durable writes and a cost that grows with traffic. The note states the trigger that would bring back a relational or analytics store.',
  },
  failureModes: [
    {
      title: 'Key-value store used for ad-hoc queries',
      symptom: 'Admin pages get slower each month. Checkout throttles while the support team works.',
      signals: 'Admin requests run `Scan` with `FilterExpression`. `ConsumedReadCapacityUnits` spikes in office hours, and Contributor Insights shows reads over all keys.',
      fix: 'Add a GSI for each known admin pattern, or export the data to the analytics store for ad-hoc filters.',
    },
    {
      title: 'Search index used as the source of truth',
      symptom: 'After a cluster recovery or a mapping change, records are missing, and no other copy has them.',
      signals: 'The design has no rebuild path. The index count is lower than before the incident. Nobody can run a reindex from a database.',
      fix: 'Keep the record in the database. Make the index a derived store with a tested reindex and alias swap.',
    },
    {
      title: 'Store sprawl',
      symptom: 'An incident hits a store that no on-call engineer knows. Time to mitigate is hours.',
      signals: 'The store has no runbook, no restore test in the last quarter, and no named owner. Its alerts go to a channel that nobody reads.',
      fix: 'Remove the store, or add it to the runbooks, the restore tests, and the on-call training.',
    },
  ],
  drill: {
    id: '10.8.d',
    type: 'defect',
    exercise: 'review',
    proofs: ['b', 'c'],
    prompt: 'Review the agent design note for the marketplace stores. Mark the lines with defects.',
    artifact: {
      title: 'docs/design/marketplace-stores.md (agent draft v2)',
      language: 'markdown',
      lines: [
        '# Design note: marketplace data stores',
        '',
        '## Context',
        'Marketplace with 40,000 sellers and 2 million buyers. Peak: 3,000 requests per second.',
        'Team: four engineers, one on-call rotation.',
        '',
        '## Store per data type',
        '| Data | Store | Access pattern | Consistency |',
        '|---|---|---|---|',
        '| Users | DynamoDB `users`, pk USER#<id> | get by user id | strong read on base table |',
        '| Username uniqueness | DynamoDB GSI `byUsername` | strongly consistent query before sign-up | strong |',
        '| Carts | DynamoDB `carts`, TTL 30 days | get and put by cart id | strong read on base table |',
        '| Orders | PostgreSQL `orders` | by id, by buyer, by seller | transactions |',
        '| Order history (> 90 days) | OpenSearch only | buyers search past orders by text | near real time |',
        '| Product catalog | PostgreSQL, synced to OpenSearch | search and facets | search lag about 5 s |',
        '| Sessions | Redis (ElastiCache), record in DynamoDB | get by session id | Redis is a cache |',
        '| Admin user search | DynamoDB `Scan` with `FilterExpression` | filter by any field | eventual |',
        '| Finance reports | Warehouse, hourly load | aggregates | 1 hour, shown as "data as of" |',
        '',
        '## Notes',
        '- DynamoDB serves the key-only data at peak. PostgreSQL keeps the relational order data.',
        '- Order history moves from PostgreSQL to OpenSearch after 90 days, to keep the orders table small.',
        '- OpenSearch runs 3 data nodes with one replica per shard, so the order history is safe.',
        '- Admin user search runs only a few times per hour, so a Scan is acceptable.',
        '- Carts: a read returns 404 when `expiresAt` is in the past. TTL only frees storage.',
        '- Each store has a named owner, a runbook, and a restore test each quarter.',
        '- Revisit trigger: any pattern that needs a join between DynamoDB and PostgreSQL data.',
      ],
    },
    defects: [
      {
        lines: [11],
        title: 'Uniqueness on a GSI, with a strong read that a GSI does not support',
        why: 'A GSI supports only eventually consistent reads, so the "strongly consistent" query fails. An eventual check lets two sign-ups with the same name both pass.',
        fix: 'Write an item `USERNAME#<name>` with `attribute_not_exists(pk)` in one `TransactWriteItems` with the user item.',
      },
      {
        lines: [14, 22, 23],
        title: 'OpenSearch is the only copy of old orders',
        why: 'A search index is a derived store. A mapping change, a reindex, or a cluster loss can drop documents, and no source exists to rebuild from. Replicas protect against a node loss, not against these.',
        fix: 'Keep the order record in PostgreSQL, partitioned by month, or in object storage. Index it into OpenSearch for search, with a tested rebuild path.',
      },
      {
        lines: [17, 24],
        title: 'Ad-hoc admin filters as a full-table Scan',
        why: 'A `Scan` reads every user item and pays for every item, whatever the filter keeps. With 2 million users, each search reads the full table, and its read spikes can throttle the user path.',
        fix: 'Add a GSI for each known admin pattern, such as by email. Send ad-hoc filters to the warehouse or a search index of users.',
      },
    ],
    decoys: [
      {
        lines: [12, 25],
        why: 'Carts use TTL only to free storage. The read checks `expiresAt`, so an expired cart is never served. This is correct.',
      },
      {
        lines: [16],
        why: 'Redis is a cache in front of a durable record in DynamoDB. A Redis failover loses only cached copies.',
      },
    ],
    explanation:
      'Each defect puts a pattern on the weak side of its store. A rule sits on an eventual index, truth sits in a search index, and ad-hoc filters run on a key-value store. The note looks complete, because it fills every column.',
  },
  retrieval: [
    {
      id: '10.8.r1',
      type: 'written',
      exercise: 'spec',
      proofs: ['c'],
      prompt:
        'Write a decision note for the "recently viewed products" feature. It gets 10,000 writes and 3,000 reads per second at peak. Each read shows the last 20 products of one user. 5 million users are active in 30 days, and data stays 30 days. The loss of a few entries is acceptable. Compare PostgreSQL, DynamoDB, and Redis on ElastiCache.',
      modelAnswer: [
        'Patterns: append a view (10,000/s), read the last 20 for one user (3,000/s). By key, no queries across users. Loss of a few entries is acceptable.',
        'Criteria: write rate on one store, read latency, durability need (low), operations load, cost shape.',
        'PostgreSQL: 10,000 inserts per second on the main primary adds load and vacuum work for low-value data. Reject.',
        'Redis: a list per user, `LPUSH` plus `LTRIM 0 19`, and `EXPIRE` 30 days. Memory: 5 million active users × 20 × about 50 B ≈ 5 GB plus overhead. A failover can lose recent entries, which the product accepts.',
        'Choice: Redis. DynamoDB also works, but costs more per write at this rate, and its durability is not needed.',
        'Revisit trigger: the product needs the history to survive failovers, or to query views across users.',
      ],
      rubric: [
        { id: 'r1', text: 'Names at least two options and the criteria.' },
        { id: 'r2', text: 'States the access patterns with rates.' },
        { id: 'r3', text: 'Gives the reason with at least one number, such as a write rate or a memory size.' },
        { id: 'r4', text: 'States what data the choice can lose or how stale it can be, and why that is acceptable.' },
        { id: 'r5', text: 'States a measurable revisit trigger.' },
      ],
      passCount: 4,
      explanation:
        'The loss tolerance decides this case. When the product accepts loss, an in-memory store is a valid primary store for the feature.',
    },
    {
      id: '10.8.r2',
      type: 'match',
      exercise: 'label',
      proofs: ['a'],
      diagramId: 'd10-8-store-sprawl',
      prompt: 'Match each store in the diagram to the risk that a review must check.',
      pairs: [
        { id: 'a', left: 'OpenSearch', right: 'Must be rebuildable; results seconds old' },
        { id: 'b', left: 'warehouse', right: 'Numbers up to one hour old; needs "data as of"' },
        { id: 'c', left: 'Redis', right: 'Serves old data until its TTL ends' },
        { id: 'd', left: 'PostgreSQL', right: 'Every rebuild depends on its tested restore' },
      ],
      explanation: 'Each copy has its own failure. A design must state the lag and the rebuild path for each one.',
    },
    {
      id: '10.8.r3',
      type: 'defect',
      exercise: 'review',
      proofs: ['b'],
      prompt: 'Review the agent store choice for the cart service. Mark the lines with defects, or approve the note.',
      artifact: {
        title: 'docs/design/cart-store.md (agent)',
        language: 'markdown',
        lines: [
          '# Design note: cart service store',
          'Patterns: get cart by cart id (4,000/s peak), put cart (1,000/s peak). No query across carts.',
          'Consistency: a user must read their own last write.',
          'Store: DynamoDB table `carts`, pk = CART#<cartId> (UUIDv4), on-demand capacity.',
          'Reads: `GetItem` with `ConsistentRead: true`. Cost: 1 RCU per read, because items stay under 4 KB.',
          "Writes: a new cart uses `attribute_not_exists(pk)`. An update uses `ConditionExpression: 'version = :v'` and sets version + 1. A conflict returns HTTP 409.",
          'Expiry: `expiresAt` in epoch seconds, TTL on. A read with `expiresAt` <= now returns 404.',
          'Item size: at most 30 lines × about 90 B, so under 3 KB in total. The API rejects a 31st line.',
          'Capacity at peak: 4,000 RCU and 3,000 WCU. Each cart key gets at most a few writes per second.',
          'Backups: point-in-time recovery on. A restore test runs each quarter.',
          'Revisit trigger: any requirement for queries across carts, such as "carts that contain product X".',
        ],
      },
      defects: [],
      decoys: [
        {
          lines: [5],
          why: 'A strong read costs twice an eventual read, but the read-your-write need justifies it. The cost is stated.',
        },
        {
          lines: [7],
          why: 'TTL frees storage, and the read checks `expiresAt`. An expired cart is never served.',
        },
        {
          lines: [4],
          why: 'Random UUID keys spread evenly. A new on-demand table serves about 4,000 write and 12,000 read request units at once, so 3,000 and 4,000 fit.',
        },
        {
          lines: [6],
          why: 'A new cart has no item yet, so it uses `attribute_not_exists(pk)`. Updates use the version condition, so two clients cannot overwrite each other.',
        },
      ],
      explanation:
        'Approve. Every pattern is by key, and the strong base-table read matches the consistency need. Creates and updates both have a condition, expiry does not depend on TTL timing, and the API enforces the size bound. The strong read and the TTL look suspicious, but both are correct here.',
    },
    {
      id: '10.8.r4',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c'],
      justify: true,
      prompt:
        'A notifications inbox gets 20,000 writes per second. Each user reads the newest 50, and data stays 90 days. The team already runs PostgreSQL at 70% CPU, and DynamoDB. Which store do you approve?',
      options: [
        {
          id: 'a',
          text: 'DynamoDB: pk `USER#<id>`, sk `<ISO time>#<id>`, TTL 90 days with an `expiresAt` filter on read.',
          correct: true,
          why: 'All patterns name the user, the write rate spreads over millions of keys, and the team already operates DynamoDB.',
        },
        {
          id: 'b',
          text: 'The existing PostgreSQL primary, in a new table.',
          correct: false,
          why: 'The primary is at 70% CPU. 20,000 inserts per second plus vacuum on 90 days of rows would put checkout at risk.',
        },
        {
          id: 'c',
          text: 'A new MongoDB cluster, because notifications are documents.',
          correct: false,
          why: 'A new store adds restores and on-call work for a pattern that an existing store serves well.',
        },
        {
          id: 'd',
          text: 'OpenSearch, so users can search their notifications later.',
          correct: false,
          why: 'A search index is not a source of truth. Add search later as a derived copy, if the product asks for it.',
        },
      ],
      explanation:
        'Prefer a store that the team already runs, when it fits the pattern. Check the load on a shared primary before you add a new workload to it.',
    },
    {
      id: '10.8.r5',
      type: 'choice',
      exercise: 'recall',
      proofs: ['c'],
      multiple: true,
      prompt: 'Which bills grow in a line with use, with no fixed base for compute? Select all that apply.',
      options: [
        {
          id: 'a',
          text: 'DynamoDB on-demand requests.',
          correct: true,
          why: 'Each read and write request is charged. Twice the traffic gives about twice the request bill.',
        },
        {
          id: 'b',
          text: 'A PostgreSQL instance.',
          correct: false,
          why: 'The instance costs the same per hour at 5% or 80% CPU, until you resize it.',
        },
        {
          id: 'c',
          text: 'An OpenSearch cluster.',
          correct: false,
          why: 'The nodes run all day. The bill grows in steps when you add nodes, not with each query.',
        },
        {
          id: 'd',
          text: 'Athena queries charged per byte scanned.',
          correct: true,
          why: 'Each query pays for the bytes it reads. Column choice and partitions change the bill.',
        },
      ],
      explanation: 'A linear shape is cheap at low use and expensive at high use. A flat shape is the opposite. Compare at the expected peak.',
    },
  ],
  checklist: [
    'Ask for the access-pattern list with rates and consistency needs before the store list.',
    'For each store, find the source of truth, its sync path, and its stated lag.',
    'Check each consistency claim against what the store gives: no strong reads on a GSI or a search index.',
    'Count the stores. For each one, ask who restores it and who is on call for it.',
    'Check that the decision note states the revisit trigger that would change the choice.',
  ],
  glossary: ['access-pattern', 'query-shape', 'source-of-truth', 'derived-store', 'polyglot-persistence', 'cost-shape'],
};
