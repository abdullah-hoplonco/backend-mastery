import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'wide-column-store',
    term: 'Wide-column store',
    definition:
      'A data store that groups rows by a partition key and sorts the rows inside each partition by a second key. Queries name one partition and read a sorted range of it.',
    aws: 'Amazon DynamoDB, Amazon Keyspaces (for Apache Cassandra)',
    gcp: 'Bigtable',
    azure: 'Azure Cosmos DB for NoSQL, Azure Managed Instance for Apache Cassandra',
  },
  {
    id: 'partition-key',
    term: 'Partition key',
    definition:
      'The part of the primary key that the store hashes to select the partition. All items with the same partition key live on the same partition.',
  },
  {
    id: 'sort-key',
    term: 'Sort key',
    definition:
      'The part of the primary key that orders the items inside one partition key. A query can read a range of sort-key values in order.',
  },
  {
    id: 'composite-primary-key',
    term: 'Composite primary key',
    definition: 'A primary key made of a partition key and a sort key. The pair must be unique. Many items can share one partition key.',
  },
  {
    id: 'item-collection',
    term: 'Item collection',
    definition:
      'All items that share one partition key, stored in sort-key order. In DynamoDB it has a 10 GB limit only when the table has a local secondary index.',
  },
  {
    id: 'dynamodb-query',
    term: 'Query (DynamoDB)',
    definition:
      'A read that names one partition key and an optional sort-key condition (`=`, `<`, `>`, `BETWEEN`, `begins_with`). It reads only the matching range, at most 1 MB per page.',
  },
  {
    id: 'dynamodb-scan',
    term: 'Scan (DynamoDB)',
    definition:
      'A read that reads every item of a table or index, page by page. A filter does not decrease the read cost. Its cost grows with the table size.',
  },
  {
    id: 'access-pattern-list',
    term: 'Access-pattern list',
    definition:
      'A table of every read and write that the service needs, with its key condition, result order, peak rate, and the largest partition it touches. You write it before the key design.',
  },
  {
    id: 'key-overloading',
    term: 'Key overloading',
    definition:
      'Using a type prefix in a key attribute, such as `CUST#123` or `ORDER#2026-11-30#981`, so that one key attribute can hold several item types.',
  },
  {
    id: 'single-table-design',
    term: 'Single-table design',
    definition:
      'A DynamoDB model that keeps several item types in one table with overloaded keys, so one query can return related items together.',
  },
  {
    id: 'time-bucket',
    term: 'Time bucket',
    definition:
      'A time window, such as a day or a month, added to a partition key. It limits the size of each partition and spreads writes over time.',
  },
  {
    id: 'clustering-column',
    term: 'Clustering column',
    definition:
      'In Cassandra and Amazon Keyspaces, a primary-key column after the partition key. It sorts the rows inside a partition, like a sort key.',
    aws: 'Amazon Keyspaces',
    azure: 'Azure Managed Instance for Apache Cassandra',
  },
  {
    id: 'last-evaluated-key',
    term: 'LastEvaluatedKey',
    definition:
      'The key that DynamoDB returns when a query or scan page stops early. The next request sends it as `ExclusiveStartKey`. If it is absent, the read is complete.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd10-3-pk-sk-layout',
    title: 'Partition keys and sorted items',
    cols: 3,
    rows: 4,
    nodes: [
      { id: 'c1', kind: 'datastore', label: 'CUST#1', sub: 'partition key', col: 0, row: 0 },
      { id: 'c2', kind: 'datastore', label: 'CUST#2', sub: 'partition key', col: 1, row: 0 },
      { id: 'c3', kind: 'datastore', label: 'CUST#3', sub: 'partition key', col: 2, row: 0 },
      { id: 'o1', kind: 'note', label: 'ORDER#2026-10-12', sub: 'sort key, first', col: 0, row: 1 },
      { id: 'o2', kind: 'note', label: 'ORDER#2026-11-15', sub: 'sort key', col: 0, row: 2 },
      { id: 'o3', kind: 'note', label: 'ORDER#2026-11-30', sub: 'sort key, last', col: 0, row: 3 },
      { id: 'q2', kind: 'note', label: 'ORDER#2026-10-03', sub: 'CUST#2 item', col: 1, row: 1 },
    ],
    edges: [
      { id: 'l1', from: 'c1', to: 'o1', kind: 'link' },
      { id: 'l2', from: 'o1', to: 'o2', kind: 'link' },
      { id: 'l3', from: 'o2', to: 'o3', kind: 'link' },
      { id: 'l4', from: 'c2', to: 'q2', kind: 'link' },
    ],
  },
  {
    id: 'd10-3-hot-partition',
    title: 'A time-based partition key and the fix',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'dev', kind: 'client', label: '50,000 devices', sub: '1 write per 10 s', col: 0, row: 1 },
      { id: 'ing', kind: 'service', label: 'ingest', col: 1, row: 1 },
      { id: 'day', kind: 'datastore', label: '2026-11-30', sub: 'pk = day', col: 2, row: 0 },
      { id: 'd17', kind: 'datastore', label: 'dev#17#11-30', sub: 'pk = device+day', col: 2, row: 1 },
      { id: 'd88', kind: 'datastore', label: 'dev#88#11-30', sub: 'pk = device+day', col: 2, row: 2 },
    ],
    edges: [
      { id: 'e0', from: 'dev', to: 'ing', kind: 'sync', label: '5,000/s' },
      { id: 'e1', from: 'ing', to: 'day', kind: 'sync', label: 'all writes' },
      { id: 'e2', from: 'ing', to: 'd17', kind: 'sync', label: '0.1/s' },
      { id: 'e3', from: 'ing', to: 'd88', kind: 'sync', label: '0.1/s' },
    ],
    steps: [
      {
        caption: 'With partition key `day`, all 5,000 writes per second of today go to one key, `2026-11-30`.',
        active: ['dev', 'ing', 'day', 'e0', 'e1'],
        packet: 'e1',
      },
      {
        caption: 'One partition accepts 1,000 WCU. The sort key `ts#deviceId` only grows, so DynamoDB cannot split the hot range. About 4,000 writes per second throttle.',
        active: ['day', 'e1'],
        failed: ['day'],
      },
      {
        caption: 'The new partition key is `device#<id>#<day>`. Each key gets one write per 10 seconds.',
        active: ['ing', 'd17', 'e2'],
        packet: 'e2',
      },
      {
        caption: 'The 50,000 keys hash over many partitions. Each partition carries a small, even share of the 5,000 writes per second.',
        active: ['ing', 'd17', 'd88', 'e2', 'e3'],
        packet: 'e3',
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '10.3',
  title: 'Wide-column stores: partition keys and sort keys',
  minutes: 25,
  objectives: [
    'Design partition and sort keys for three access patterns. Find a hot-partition defect.',
    'Write an access-pattern list (pattern, key condition, peak rate, items per partition) before the table design.',
    'Estimate the growth of one partition, and find a partition that grows without a bound.',
  ],
  pretest: [
    {
      id: '10.3.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'An orders table has partition key `CUST#<customerId>` and sort key `ORDER#<ISO-8601 time>#<orderId>`. Which request can a `Query` NOT serve?',
      options: [
        {
          id: 'a',
          text: 'All orders of all customers created today.',
          correct: true,
          why: 'A query must name one partition key. This request names no customer, so it needs a scan or a different key layout.',
        },
        {
          id: 'b',
          text: 'The 20 newest orders of customer 42.',
          correct: false,
          why: 'Name `CUST#42`, read in reverse sort order, and stop at 20 items. This is a normal query.',
        },
        {
          id: 'c',
          text: 'The orders of customer 42 in November.',
          correct: false,
          why: 'A sort-key range on `ORDER#2026-11` serves it, because ISO-8601 strings sort in time order.',
        },
      ],
      explanation: 'A wide-column store answers questions that start from a partition key. Every other question needs another key layout.',
    },
    {
      id: '10.3.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'An IoT table uses the date as partition key and `ts#deviceId` as sort key. 50,000 devices write every 10 seconds. What happens at 00:01?',
      options: [
        {
          id: 'a',
          text: 'Writes throttle from the first minute, because all 5,000 writes per second go to one partition key.',
          correct: true,
          why: 'The partition limit is 1,000 WCU. Writes always go to the newest sort-key value, so a split by sort-key range cannot spread them.',
        },
        {
          id: 'b',
          text: 'Writes are fine, because the sort key has 50,000 distinct device ids.',
          correct: false,
          why: 'The sort key does not select the partition. The partition key does, and it has one value per day.',
        },
        {
          id: 'c',
          text: 'Writes are fine until the partition reaches 10 GB.',
          correct: false,
          why: 'The throughput limit is reached long before any size limit.',
        },
      ],
      explanation: 'A partition key that follows time puts all current traffic on one key.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'An IoT table has partition key `day`, for example `2026-11-30`, and sort key `ts#deviceId`. 50,000 devices write every 10 seconds: 5,000 writes per second, all with today as the key.',
    },
    {
      kind: 'p',
      text: 'Writes throttle from the first minute of each day. CloudWatch Contributor Insights shows one key with 99% of the throttled requests. The agent design note lists the table keys, but no access patterns and no peak rate per key.',
    },
  ],
  segments: [
    {
      id: '10.3.s1',
      heading: 'Partition key and sort key',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:wide-column-store}} has a {{term:composite-primary-key}}. The store hashes the {{term:partition-key}} to select a partition. Items with the same partition key form an {{term:item-collection}}, kept in {{term:sort-key}} order.',
        },
        {
          kind: 'p',
          text: 'A {{term:dynamodb-query|Query}} names one partition key and an optional sort-key condition: `=`, `<`, `>`, `BETWEEN`, or `begins_with`. It reads only that range. A {{term:dynamodb-scan|Scan}} reads the full table.',
        },
        { kind: 'diagram', diagramId: 'd10-3-pk-sk-layout', caption: 'Each customer is one partition key. Its orders are sorted by the time in the sort key.' },
        {
          kind: 'ask',
          question: 'Which query can this layout not answer?',
          answer:
            'It cannot get one order by its order id alone, or list orders across customers. Both requests name no customer. They need a secondary index (lesson 10.4) or a different key.',
        },
      ],
    },
    {
      id: '10.3.s2',
      heading: 'Access patterns first',
      blocks: [
        {
          kind: 'p',
          text: 'In a relational store you model the data, then write queries. In a wide-column store you list the queries first, then design the keys. The {{term:access-pattern-list}} is the input of the design, and the reviewer asks for it first.',
        },
        {
          kind: 'p',
          text: '{{term:key-overloading|Key overloading}} puts a type prefix in the key, such as `CUST#123` or `ORDER#<ts>#<id>`. Then one table can hold several item types: this is {{term:single-table-design}}. Sort keys with ISO-8601 UTC times sort in time order as strings.',
        },
        {
          kind: 'table',
          head: ['Pattern', 'Peak rate', 'Partition key', 'Sort-key condition', 'Result order'],
          rows: [
            ['Get one order of a customer', '800/s', '`CUST#<id>`', '`= ORDER#<ts>#<orderId>`', 'One item'],
            ['Last 20 orders of a customer', '300/s', '`CUST#<id>`', '`begins_with ORDER#`', 'Newest first, `Limit: 20`'],
            ['Orders of a customer in a date range', '20/s', '`CUST#<id>`', '`BETWEEN ORDER#<from> AND ORDER#<to>~`', 'Time order'],
          ],
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'A sort key must sort in the needed order as a string. Pad numbers with zeros (`0042`, not `42`), and use ISO-8601 UTC times with a fixed format.',
        },
      ],
    },
    {
      id: '10.3.s3',
      heading: 'Hot partitions',
      blocks: [
        {
          kind: 'p',
          text: 'A partition key with few values, or one that follows time, sends most traffic to one partition. DynamoDB can split a hot partition key by sort-key range. It cannot help when every write goes to the newest sort-key value.',
        },
        { kind: 'diagram', diagramId: 'd10-3-hot-partition', caption: 'Step through: one day key throttles; device plus day spreads the load.' },
        {
          kind: 'list',
          items: [
            'Entity plus {{term:time-bucket}}: `device#123#2026-11-30`. Each key gets the writes of one device.',
            'Bucket plus shard suffix: `day#2026-11-30#07`, with 0 to N-1. A read of the day queries all N keys.',
            'Check the peak rate of the busiest key, not the average key.',
          ],
        },
      ],
    },
    {
      id: '10.3.s4',
      heading: 'Partition growth',
      blocks: [
        {
          kind: 'p',
          text: 'An item collection with no time bound grows forever. Queries that page through it get slower. One large partition stays on one replica set. In DynamoDB, an item collection has a 10 GB limit only when the table has a local secondary index.',
        },
        {
          kind: 'p',
          text: 'Cassandra logs `Writing large partition` when a partition passes its warning threshold. The common guidance is to keep partitions under about 100 MB. The fix in every store is the same: put a time bucket in the partition key.',
        },
        {
          kind: 'ask',
          question: 'A table uses `CUST#<id>` with no time bucket. When is this acceptable?',
          answer:
            'It is acceptable when the largest customer stays small. Calculate items per year × item size for the biggest customer. If it stays far below the limits for the life of the data, a time bucket adds cost with no benefit.',
        },
      ],
    },
    {
      id: '10.3.s5',
      heading: 'Vendor differences',
      blocks: [
        {
          kind: 'p',
          text: 'The idea is the same in every wide-column store, but the key parts and the limits differ. Cassandra and Amazon Keyspaces use a partition key plus {{term:clustering-column|clustering columns}}. Bigtable has one row key, sorted and split by range.',
        },
        {
          kind: 'table',
          head: ['Store', 'Key parts', 'Hashed or sorted', 'Limit per key'],
          rows: [
            ['DynamoDB', 'Partition key + sort key', 'Partition key hashed', '1,000 WCU, 3,000 RCU per partition; 10 GB per collection with an LSI'],
            ['Cassandra, Keyspaces', 'Partition key + clustering columns', 'Partition key hashed', 'Keep partitions under about 100 MB'],
            ['Bigtable', 'One row key', 'Sorted by row key', 'A timestamp prefix makes one hot node'],
            ['Cosmos DB', 'Partition key + id', 'Partition key hashed', '20 GB per logical partition; 10,000 RU/s per physical partition'],
          ],
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'In Bigtable, never start the row key with a timestamp. Rows sort by key, so all new writes go to the end of the range on one node.',
        },
      ],
    },
  ],
  worked: {
    title: 'Design keys for an orders table',
    problem: [
      {
        kind: 'p',
        text: 'The service needs three patterns. Get one order of a customer. List the last 20 orders of a customer. List the orders of a customer in a date range. Design the keys and check the largest partition.',
      },
    ],
    steps: [
      { text: 'Write the access-pattern list with peak rates: get one order 800 per second, last 20 orders 300 per second, date range 20 per second.', fade: 0 },
      { text: 'Partition key `CUST#<customerId>`. All three patterns name the customer.', fade: 0 },
      { text: 'Sort key `ORDER#<ISO-8601 UTC time>#<orderId>`. The time gives the order, and the order id makes each key unique. The API returns the full sort key as the order reference, so a get is one `GetItem`.', fade: 1 },
      { text: 'Last 20: `Query` with `ScanIndexForward: false` and `Limit: 20`, and no filter.', fade: 0 },
      { text: "Date range: `sk BETWEEN 'ORDER#2026-11-01' AND 'ORDER#2026-11-30~'`. The `~` sorts after every digit and letter, so the whole last day is included.", fade: 1 },
      {
        text: 'Largest key: the biggest B2B customer creates 30 orders per second at peak, so 30 WCU, far below 1,000. Worst-case growth, if the peak lasts all day: 30 × 86,400 × 1 KB ≈ 2.6 GB per day. With a local secondary index, the key could reach the 10 GB limit within days.',
        fade: 2,
      },
      { text: 'Record the decisions: "no LSI on this table", and "get order by order id alone needs a secondary index (10.4)".', fade: 0 },
    ],
    result:
      'Keys: `CUST#<id>` and `ORDER#<time>#<id>`. All three patterns are single queries. The largest customer is safe for throughput, and the design forbids a local secondary index.',
  },
  failureModes: [
    {
      title: 'Hot partition from a time-based key',
      symptom: 'Writes throttle every day from the first minute, although the table capacity is far above the total write rate.',
      signals:
        '`WriteThrottleEvents` rise only for the current day or hour key. Contributor Insights shows one partition key with most of the throttled requests.',
      fix: 'Use entity plus time bucket as the partition key, or add a shard suffix to the bucket.',
    },
    {
      title: 'Scan in the request path',
      symptom: 'An endpoint gets slower every week, and its read cost grows with the table.',
      signals:
        '`ConsumedReadCapacityUnits` per request grows with the item count. Traces show many `Scan` pages for one request.',
      fix: 'Use a `Query` on a key, or add a secondary index for the pattern. Reject a `Scan` in any request path.',
    },
    {
      title: 'Silent truncation of a page',
      symptom: 'Lists show fewer items than expected, or empty pages, with no error.',
      signals:
        'Responses have fewer than `Limit` items but a `LastEvaluatedKey`. `Limit` applies before `FilterExpression`, and one page holds at most 1 MB.',
      fix: 'Follow {{term:last-evaluated-key|LastEvaluatedKey}} until the page is full or the key is absent. Move the filter into the key condition where possible.',
    },
  ],
  drill: {
    id: '10.3.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt: 'An agent wrote the design and the query code for the support queue. Mark the lines with defects.',
    artifact: {
      title: 'support/queue-design.md and support/queue-repo.ts (agent output)',
      language: 'ts',
      lines: [
        '// Design note: table `support-queue`, on-demand capacity. The `tickets` table stays the record.',
        '// AP1: list OPEN tickets, newest first, 20 per page, optional priority filter. 150 reads/s.',
        '// AP2: list PENDING tickets, newest first, 20 per page. 10 reads/s.',
        '// Writes: 1,500 ticket events/s at peak (create, status change, priority change).',
        '// About 90% of live tickets are OPEN. Closed tickets stay in the table for audit.',
        '// Keys:',
        '//   pk = status               (OPEN | PENDING | CLOSED)',
        '//   sk = createdAt#ticketId   (createdAt is ISO-8601 UTC, e.g. 2026-11-30T09:14:02.117Z#T-88123)',
        '// Item: { pk, sk, ticketId, customerId, priority, subject }, about 1 KB.',
        '// A status change deletes the old item and puts a new one.',
        '',
        "import { DynamoDBClient } from '@aws-sdk/client-dynamodb';",
        "import { DynamoDBDocumentClient, QueryCommand } from '@aws-sdk/lib-dynamodb';",
        '',
        'const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({}));',
        '',
        'export async function listQueue(',
        "  status: 'OPEN' | 'PENDING',",
        '  priority?: string,',
        '  cursor?: Record<string, unknown>,',
        ') {',
        '  const res = await ddb.send(new QueryCommand({',
        "    TableName: 'support-queue',",
        "    KeyConditionExpression: 'pk = :status',",
        "    FilterExpression: priority ? 'priority = :p' : undefined,",
        "    ExpressionAttributeValues: { ':status': status, ...(priority ? { ':p': priority } : {}) },",
        '    ScanIndexForward: false,',
        '    Limit: 20,',
        '    ExclusiveStartKey: cursor,',
        '  }));',
        '  return { items: res.Items ?? [] };',
        '}',
      ],
    },
    defects: [
      {
        lines: [7],
        title: 'Partition key `status` makes one hot and unbounded partition',
        why: 'The key has three values. About 90% of 1,500 writes per second go to `OPEN`: about 1,350 WCU on one key, above the 1,000 WCU limit. New items always take the newest sort key, so a split cannot help. `CLOSED` also grows forever.',
        fix: 'Add a shard suffix and a time bucket: `OPEN#2026-11-30#<0..9>`, and query all shards for the page. Move closed tickets out of this table, or bucket them by month.',
      },
      {
        lines: [25, 28, 31],
        title: 'Limit applies before the filter, and the cursor is never returned',
        why: '`Limit: 20` reads 20 items, then the filter removes the other priorities. A page can return 2 items or none. The code also drops `LastEvaluatedKey`, so the caller cannot get the next page.',
        fix: 'Put the priority in the key, for example `OPEN#P1`, or loop until 20 items match. Return `res.LastEvaluatedKey` as the next cursor.',
      },
    ],
    decoys: [
      {
        lines: [8],
        why: 'ISO-8601 UTC strings with a fixed format sort in time order, so the sort key gives the newest-first order. The ticket id makes the key unique.',
      },
      {
        lines: [27],
        why: '`ScanIndexForward: false` reads the sort key in descending order. This is correct for newest first.',
      },
    ],
    explanation:
      'The note has no peak rate per key, so the hot key is hidden. Compute it yourself: rate × share of the busiest value. The paging defect is silent: no error, only short pages.',
  },
  retrieval: [
    {
      id: '10.3.r1',
      type: 'written',
      exercise: 'spec',
      proofs: ['c'],
      prompt:
        'Fill in the access-pattern list for a new returns feature. The largest customer has 40 returns per year. The busiest of 12 warehouses gets 30,000 returns per year. Each item is 1 KB. Return ids are ULIDs, so they sort in creation order. Row 1: get a return by customer and return id, 200/s. Row 2: list the returns of a customer, newest first, 50/s. Row 3: list the returns of a warehouse in a date range, 5/s. For each row, give the partition key, the sort-key condition, the peak rate, and the largest partition after one year.',
      modelAnswer: [
        '(1) pk `CUST#<customerId>`, sk `= RETURN#<returnId>`, 200/s, largest: 40 items, 40 KB. The ULID sorts by time, so the same sort key also serves row 2.',
        '(2) pk `CUST#<customerId>`, sk `begins_with RETURN#`, `ScanIndexForward: false` for newest first, 50/s, largest: 40 items, 40 KB.',
        '(3) Second key layout (an index): pk `WH#<warehouseId>`, sk `<ISO time>#<returnId>`, condition `BETWEEN <from> AND <to>~`, 5/s.',
        'Row 3 largest partition: the busiest warehouse has 30,000 items, about 30 MB per year. This is acceptable with no LSI. Add a year bucket if the data stays for many years.',
        'Open item: row 3 needs a secondary index, and a date range over two months queries two keys.',
      ],
      rubric: [
        { id: 'r1', text: 'Rows 1 and 2 use the customer as partition key and a time-ordered sort key.' },
        { id: 'r2', text: 'Row 3 uses the warehouse as partition key and a time-ordered sort key, and checks the size of the busiest warehouse.' },
        { id: 'r3', text: 'Each row states a sort-key condition, not a filter.' },
        { id: 'r4', text: 'Each row states the peak rate and the largest partition after one year, with a number.' },
        { id: 'r5', text: 'The answer notes that row 3 needs a second key layout (secondary index).' },
      ],
      passCount: 4,
      explanation:
        'The list makes the design reviewable. Each partition key has a rate and a size, so a reviewer can compare them with the limits.',
    },
    {
      id: '10.3.r2',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'A table uses partition key `device#<id>` with no time bucket. Each device writes one 200-byte item every 10 seconds. About how many MB does one device partition hold after one year?',
      unit: 'MB',
      answer: 630,
      tolerance: { kind: 'ratio', factor: 2 },
      steps: [
        'Writes per year: 365 × 86,400 ÷ 10 = 3,153,600 items.',
        'Size: 3,153,600 × 200 B ≈ 630,000,000 B ≈ 630 MB.',
        'In Cassandra this is far above the guidance of about 100 MB. Add a day or month bucket to the key.',
      ],
      explanation: 'A low rate per key can still give a large partition over time. Calculate both the rate and the size of the biggest key.',
    },
    {
      id: '10.3.r3',
      type: 'match',
      exercise: 'label',
      proofs: ['a'],
      diagramId: 'd10-3-pk-sk-layout',
      prompt: 'Use the layout in the diagram. Match each read to the items it returns.',
      pairs: [
        { id: 'a', left: "`pk = CUST#1 AND begins_with(sk, 'ORDER#2026-11')`", right: 'The 11-15 and 11-30 items of CUST#1' },
        { id: 'b', left: '`pk = CUST#1`, `ScanIndexForward: false`, `Limit: 1`', right: 'Only the 11-30 item of CUST#1' },
        { id: 'c', left: "`Scan` with filter `sk >= 'ORDER#2026-11'`", right: 'Reads every item of every customer, then filters' },
        { id: 'd', left: "`pk = CUST#2 AND sk BETWEEN 'ORDER#2026-10-01' AND 'ORDER#2026-10-31~'`", right: 'Only the October item of CUST#2' },
      ],
      explanation:
        'A query reads one sorted range of one partition key. A scan reads everything and filters after the read, so you pay for every item.',
    },
    {
      id: '10.3.r4',
      type: 'order',
      exercise: 'order',
      proofs: ['c'],
      prompt: 'Put the steps of a wide-column key design in order.',
      items: [
        { id: 'a', text: 'List every access pattern with its peak rate and result order.' },
        { id: 'b', text: 'Select a partition key that the main patterns all name.' },
        { id: 'c', text: 'Select a sort key that gives the needed order and ranges.' },
        { id: 'd', text: 'Check the busiest key: its peak rate against the partition limit, and its size after one year.' },
        { id: 'e', text: 'If a check fails, change the key with a shard suffix or a time bucket, and check again.' },
        { id: 'f', text: 'Write the final keys, and the patterns that need a secondary index, into the design note.' },
      ],
      explanation: 'The patterns come first. The rate and size checks come after the key choice, and a failed check changes the key before anybody writes code.',
    },
    {
      id: '10.3.r5',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'A Bigtable table stores sensor readings with row key `<timestamp>#<sensorId>`. 10,000 sensors write every second. What happens?',
      options: [
        {
          id: 'a',
          text: 'All new writes go to the last row range, so one node is hot while the others are idle.',
          correct: true,
          why: 'Bigtable sorts rows by key and splits by range. New timestamps always sort at the end, on one tablet.',
        },
        {
          id: 'b',
          text: 'Writes spread evenly, because Bigtable hashes the row key.',
          correct: false,
          why: 'Bigtable does not hash row keys. It keeps them sorted, which is why the key prefix matters.',
        },
        {
          id: 'c',
          text: 'Writes spread evenly, because the sensor id is in the key.',
          correct: false,
          why: 'The sensor id comes after the timestamp, so it does not change the sort position much. Put the sensor id first.',
        },
      ],
      explanation:
        'In a range-partitioned store, the key prefix decides the spread. Start the key with a high-cardinality field, and put the time after it.',
    },
    {
      id: '10.3.r6',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a', 'b'],
      prompt:
        'A `Query` with `Limit: 20` and `FilterExpression: priority = P1` returns 3 items and a `LastEvaluatedKey`. What does this mean?',
      options: [
        {
          id: 'a',
          text: 'DynamoDB read 20 items, 3 matched the filter, and more items may match after the key.',
          correct: true,
          why: '`Limit` caps the items read before the filter. The key shows that the partition has more items to read.',
        },
        {
          id: 'b',
          text: 'Only 3 items in the partition have priority P1.',
          correct: false,
          why: 'The `LastEvaluatedKey` shows that the read stopped early. Later items can also match.',
        },
        {
          id: 'c',
          text: 'The query hit the 1 MB page limit.',
          correct: false,
          why: '20 items of about 1 KB are far below 1 MB. The stop comes from `Limit`.',
        },
      ],
      explanation: 'Follow `LastEvaluatedKey` until the page is full or the key is absent. Better: put the filter value into the key.',
    },
  ],
  checklist: [
    'Ask for the access-pattern list before you review the table design.',
    'For each partition key, state its peak rate and its largest partition after one year.',
    'Reject a `Scan` in any request path.',
    'Check that every `Query` loop follows `LastEvaluatedKey`, and that filters do not replace key conditions.',
    'Check that sort-key strings sort in the needed order: zero-padded numbers and ISO-8601 UTC times.',
  ],
  glossary: [
    'wide-column-store',
    'partition-key',
    'sort-key',
    'composite-primary-key',
    'item-collection',
    'dynamodb-query',
    'dynamodb-scan',
    'access-pattern-list',
    'key-overloading',
    'single-table-design',
    'time-bucket',
    'clustering-column',
    'last-evaluated-key',
  ],
};
