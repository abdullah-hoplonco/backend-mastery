import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'conditional-write',
    term: 'Conditional write',
    definition:
      'A write that the store applies only if a condition on the current item is true. The check and the write are one atomic step, so no other writer can change the item between them.',
    aws: 'DynamoDB ConditionExpression',
    gcp: 'Firestore transactions and preconditions, Bigtable CheckAndMutateRow',
    azure: 'Azure Cosmos DB optimistic concurrency with ETag (If-Match)',
  },
  {
    id: 'condition-expression',
    term: 'Condition expression',
    definition:
      'The DynamoDB parameter that holds the condition of a conditional write, such as `version = :v` or `attribute_not_exists(pk)`.',
  },
  {
    id: 'conditional-check-failed',
    term: 'ConditionalCheckFailedException',
    definition:
      'The DynamoDB error for a write whose condition was false. The item does not change, and the write still uses write capacity. The caller reads again or reports a conflict.',
  },
  {
    id: 'global-secondary-index',
    term: 'Global secondary index (GSI)',
    definition:
      'A DynamoDB index with its own partition key and sort key. It is a separate copy of the items, updated asynchronously after each base write. Reads from it are eventually consistent only.',
    aws: 'DynamoDB global secondary index',
    gcp: 'Firestore composite index (updated in the same write)',
    azure: 'Azure Cosmos DB global secondary index',
  },
  {
    id: 'local-secondary-index',
    term: 'Local secondary index (LSI)',
    definition:
      'A DynamoDB index with the same partition key as the table and another sort key. It allows strongly consistent reads. You create it with the table, and it limits each partition key to 10 GB.',
  },
  {
    id: 'index-projection',
    term: 'Projection (index)',
    definition:
      'The attributes that an index copies from the base item: `KEYS_ONLY`, `INCLUDE` with a list, or `ALL`. A larger projection costs more write capacity and storage.',
  },
  {
    id: 'sparse-index',
    term: 'Sparse index',
    definition:
      'An index that holds only the items that have the index key attribute. Items without the attribute are not copied, so the index is small and cheap to write.',
  },
  {
    id: 'eventually-consistent-read',
    term: 'Eventually consistent read',
    definition:
      'A read that can return data that misses the most recent writes, usually by less than a second. In DynamoDB it costs half of a strongly consistent read.',
  },
  {
    id: 'strongly-consistent-read',
    term: 'Strongly consistent read',
    definition:
      'A read that returns every write that was acknowledged before the read. In DynamoDB it is `ConsistentRead: true`, it costs 1 RCU per 4 KB, and a GSI does not support it.',
  },
  {
    id: 'read-capacity-unit',
    term: 'Read capacity unit (RCU)',
    definition:
      'The DynamoDB unit of read throughput: one strongly consistent read per second of an item up to 4 KB, or two eventually consistent reads. A transactional read costs 2 RCU.',
    aws: 'DynamoDB RCU (provisioned) or read request unit (on-demand)',
    azure: 'Azure Cosmos DB request unit (RU)',
  },
  {
    id: 'write-capacity-unit',
    term: 'Write capacity unit (WCU)',
    definition:
      'The DynamoDB unit of write throughput: one write per second of an item up to 1 KB. Larger items round up to the next 1 KB. A transactional write costs 2 WCU.',
    aws: 'DynamoDB WCU (provisioned) or write request unit (on-demand)',
    azure: 'Azure Cosmos DB request unit (RU)',
  },
  {
    id: 'capacity-throttling',
    term: 'Throttling (capacity)',
    definition:
      'The store rejects a request because a table, a partition, or an index is above its throughput limit. DynamoDB returns `ProvisionedThroughputExceededException`, and the SDK retries with backoff.',
  },
  {
    id: 'burst-capacity',
    term: 'Burst capacity',
    definition:
      'DynamoDB keeps up to 300 seconds of unused provisioned capacity per partition. A short spike can use it. A long spike throttles when it is empty.',
  },
  {
    id: 'gsi-back-pressure',
    term: 'GSI back-pressure',
    definition:
      'When a global secondary index has too little write capacity, DynamoDB throttles writes to the base table, even if the base table has free capacity.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd10-4-conditional-write',
    title: 'Optimistic locking with a version condition',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'a', kind: 'service', label: 'writer A', sub: 'top-up +500', col: 0, row: 0 },
      { id: 'b', kind: 'service', label: 'writer B', sub: 'top-up +300', col: 0, row: 2 },
      { id: 'db', kind: 'datastore', label: 'wallets', sub: 'WALLET#9', col: 2, row: 1 },
    ],
    edges: [
      { id: 'ra', from: 'db', to: 'a', kind: 'reply', label: 'version 7' },
      { id: 'rb', from: 'db', to: 'b', kind: 'reply', label: 'version 7', labelSide: 'b' },
      { id: 'wa', from: 'a', to: 'db', kind: 'sync', label: 'if version=7' },
      { id: 'wb', from: 'b', to: 'db', kind: 'sync', label: 'if version=7', labelSide: 'b' },
    ],
    steps: [
      {
        caption: 'Both writers read the wallet. Both see balance 1,000 and version 7.',
        active: ['a', 'b', 'db', 'ra', 'rb'],
        packet: 'ra',
      },
      {
        caption: 'Writer A sends balance 1,500 and version 8 with the condition `version = :7`. The condition is true, so the write succeeds.',
        active: ['a', 'db', 'wa'],
        packet: 'wa',
      },
      {
        caption: 'Writer B sends balance 1,300 with the same condition. The item now has version 8, so DynamoDB rejects it with `ConditionalCheckFailedException`.',
        active: ['b', 'db', 'wb'],
        packet: 'wb',
        failed: ['wb'],
      },
      {
        caption: 'Writer B reads again: balance 1,500, version 8. It writes 1,800 with `version = :8`. No top-up is lost.',
        active: ['b', 'db', 'rb', 'wb'],
        packet: 'rb',
      },
    ],
  },
  {
    id: 'd10-4-gsi-propagation',
    title: 'A GSI is an asynchronous copy',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'w', kind: 'service', label: 'order service', sub: 'writer', col: 0, row: 0 },
      { id: 'base', kind: 'datastore', label: 'orders (base)', col: 1, row: 0 },
      { id: 'gsi', kind: 'datastore', label: 'GSI byStatus', sub: 'eventual only', col: 2, row: 0 },
      { id: 'r', kind: 'service', label: 'ops dashboard', sub: 'reader', col: 2, row: 1 },
      { id: 'n', kind: 'note', label: 'may miss the', sub: 'last write', col: 1, row: 1 },
    ],
    edges: [
      { id: 'e1', from: 'w', to: 'base', kind: 'sync', label: 'PutItem' },
      { id: 'e2', from: 'base', to: 'gsi', kind: 'async', label: 'propagate' },
      { id: 'e3', from: 'r', to: 'gsi', kind: 'sync', label: 'Query' },
    ],
    steps: [
      {
        caption: 'The writer puts order 981 with status `PAID`. DynamoDB acknowledges after the base table has the item.',
        active: ['w', 'base', 'e1'],
        packet: 'e1',
      },
      {
        caption: 'The reader queries the GSI for `PAID` orders a few milliseconds later. The copy has not arrived, so order 981 is missing.',
        active: ['r', 'gsi', 'e3', 'n'],
        packet: 'e3',
        failed: ['e3'],
      },
      {
        caption: 'DynamoDB copies the item to the GSI, usually within a fraction of a second, and longer under load. The next query finds it.',
        active: ['base', 'gsi', 'e2'],
        packet: 'e2',
      },
    ],
  },
  {
    id: 'd10-4-throttle-paths',
    title: 'A full GSI throttles base writes',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'svc', kind: 'service', label: 'order service', col: 0, row: 0 },
      { id: 'base', kind: 'datastore', label: 'base table', sub: '40% of WCU', col: 1, row: 0 },
      { id: 'gsi', kind: 'datastore', label: 'GSI byMerchant', sub: '100% of WCU', col: 2, row: 0 },
      { id: 'n', kind: 'note', label: 'GSI full', sub: 'base throttles', col: 1, row: 1 },
    ],
    edges: [
      { id: 'e1', from: 'svc', to: 'base', kind: 'sync', label: 'PutItem' },
      { id: 'e2', from: 'base', to: 'gsi', kind: 'async', label: 'index write' },
    ],
    steps: [
      {
        caption: 'Each order write also needs a write to the GSI. With projection `ALL`, the GSI write costs the same units as the base write.',
        active: ['svc', 'base', 'gsi', 'e1', 'e2'],
        packet: 'e2',
      },
      {
        caption: 'The GSI uses all of its provisioned WCU. DynamoDB cannot fall behind without a limit, so it rejects the base write.',
        active: ['base', 'gsi', 'e1', 'n'],
        failed: ['gsi', 'e1'],
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '10.4',
  title: 'Secondary indexes, conditional writes, and throttling',
  minutes: 25,
  objectives: [
    'Find a read-modify-write with no condition expression, and predict a stale read from a secondary index and a throttle from capacity limits.',
    'Calculate the read and write capacity units for a workload, including the extra write cost of each global secondary index.',
    'Diagnose a throttle from CloudWatch metrics, and select the first mitigation.',
  ],
  pretest: [
    {
      id: '10.4.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A wallet service runs `GetItem`, adds the amount in code, and runs `PutItem` with no condition. Two top-ups of 500 and 300 for one wallet with balance 1,000 arrive 5 ms apart. What is the final balance?',
      options: [
        {
          id: 'a',
          text: '1,500 or 1,300: both requests can read 1,000, and the last `PutItem` wins.',
          correct: true,
          why: 'DynamoDB has no row lock. Each write replaces the item with a value computed from an old read, so one top-up disappears with no error.',
        },
        {
          id: 'b',
          text: 'Always 1,800, because DynamoDB applies writes to one item in order.',
          correct: false,
          why: 'DynamoDB does apply the writes in order, but each write carries a full balance computed from the same old read.',
        },
        {
          id: 'c',
          text: 'The second `PutItem` fails with a conflict error.',
          correct: false,
          why: 'A `PutItem` without a condition never fails because of another writer. It overwrites the item.',
        },
      ],
      explanation: 'This is the lost update from lesson 09.6. In DynamoDB the fix is an atomic update or a condition expression.',
    },
    {
      id: '10.4.p2',
      type: 'choice',
      exercise: 'predict',
      prompt: 'An agent sends a `Query` on a global secondary index with `ConsistentRead: true`. What happens?',
      options: [
        {
          id: 'a',
          text: 'DynamoDB rejects the request with a `ValidationException`.',
          correct: true,
          why: 'A GSI supports only eventually consistent reads. The request fails at once, so the agent code never worked on this path.',
        },
        {
          id: 'b',
          text: 'The read is strongly consistent and costs twice as much.',
          correct: false,
          why: 'Only base tables and local secondary indexes support strong reads. A GSI is an asynchronous copy.',
        },
        {
          id: 'c',
          text: 'DynamoDB ignores the flag and returns an eventually consistent result.',
          correct: false,
          why: 'DynamoDB does not ignore it silently. It returns an error, which is better: the wrong assumption shows in the first test.',
        },
      ],
      explanation: 'A GSI can always miss the latest writes. No flag changes that.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'A wallet service tops up a balance with `GetItem`, an addition in code, and `PutItem`. Two top-ups for one wallet arrive 5 ms apart, and one of them is lost.',
    },
    {
      kind: 'p',
      text: 'Nightly reconciliation shows 0.3% of wallets with a balance below the sum of their top-ups. The logs have no errors, and DynamoDB shows no throttles. The same agent also wrote the sign-up path, which checks email uniqueness with a query on an index.',
    },
  ],
  segments: [
    {
      id: '10.4.s1',
      heading: 'Read-modify-write and conditional writes',
      blocks: [
        {
          kind: 'p',
          text: 'DynamoDB has no row lock. Two writers that read the same item both write, and the last write wins. This read-modify-write pattern causes a {{term:lost-update}}, as lesson 09.6 shows for SQL. A {{term:conditional-write}} closes the gap.',
        },
        {
          kind: 'list',
          items: [
            'Atomic update on the server: `UpdateItem` with `ADD balance :x` or `SET balance = balance + :x`.',
            '{{term:optimistic-locking|Optimistic locking}}: a {{term:condition-expression}} `version = :v`, and the write sets `version = :v + 1`.',
            'Create once: `attribute_not_exists(pk)` rejects a second item with the same key.',
            'Several items: `TransactWriteItems` with up to 100 actions, at 2x the write cost.',
          ],
        },
        { kind: 'diagram', diagramId: 'd10-4-conditional-write', caption: 'Step through: the second writer gets a conflict, reads again, and retries.' },
        {
          kind: 'p',
          text: 'A false condition returns {{term:conditional-check-failed}}. The item does not change, and the write still uses capacity. The code must catch this error, read again, and retry, or return a conflict to the caller.',
        },
      ],
    },
    {
      id: '10.4.s2',
      heading: 'Global secondary indexes are asynchronous copies',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:global-secondary-index}} is a separate copy of the items with other keys. DynamoDB updates it after it acknowledges the base write, usually within a fraction of a second. Under load the delay grows.',
        },
        { kind: 'diagram', diagramId: 'd10-4-gsi-propagation', caption: 'The write is acknowledged before the index has it.' },
        {
          kind: 'list',
          items: [
            'GSI reads are {{term:eventually-consistent-read|eventually consistent}} only. `ConsistentRead: true` on a GSI returns a `ValidationException`.',
            'A GSI cannot enforce uniqueness. Two items with the same GSI key can both exist.',
            'A {{term:local-secondary-index}} allows {{term:strongly-consistent-read|strongly consistent reads}}. You must create it with the table, and it limits each partition key to 10 GB.',
            'A {{term:sparse-index}} copies only items that have the key attribute, so it is small and cheap.',
          ],
        },
        {
          kind: 'ask',
          question: 'Why can a check on a GSI not stop two sign-ups with the same email?',
          answer:
            'Both requests query the index within milliseconds. Neither new item is in the index yet, so both checks pass and both writes succeed. Use a separate item `EMAIL#<email>` with `attribute_not_exists(pk)` in the same transaction.',
        },
      ],
    },
    {
      id: '10.4.s3',
      heading: 'Capacity units',
      blocks: [
        {
          kind: 'p',
          text: 'One {{term:read-capacity-unit|RCU}} is one strongly consistent read per second of up to 4 KB, or two eventually consistent reads. One {{term:write-capacity-unit|WCU}} is one write per second of up to 1 KB. Sizes round up.',
        },
        {
          kind: 'table',
          head: ['Operation', 'Item size', 'Units'],
          rows: [
            ['Strongly consistent `GetItem`', '6 KB', '2 RCU (6 KB rounds up to 8 KB)'],
            ['Eventually consistent `GetItem`', '6 KB', '1 RCU'],
            ['`PutItem`', '2.5 KB', '3 WCU'],
            ['`PutItem` in a transaction', '2.5 KB', '6 WCU'],
            ['GSI write, {{term:index-projection|projection}} `KEYS_ONLY`', 'under 1 KB', '1 WCU on the GSI'],
            ['Update that changes a GSI key', '2.5 KB, projection `ALL`', 'Base 3 WCU + GSI delete 3 + GSI put 3'],
          ],
        },
        {
          kind: 'notice',
          level: 'note',
          text: 'Each GSI that holds the item costs another write, sized by its projection. Agent capacity numbers often count only the base table.',
        },
      ],
    },
    {
      id: '10.4.s4',
      heading: 'Throttling and back-pressure',
      blocks: [
        {
          kind: 'p',
          text: '{{term:capacity-throttling|Throttling}} happens at three limits: the table in provisioned mode, each partition (3,000 RCU and 1,000 WCU), and each GSI. If a GSI has too little write capacity, DynamoDB throttles writes to the base table. This is {{term:gsi-back-pressure}}.',
        },
        { kind: 'diagram', diagramId: 'd10-4-throttle-paths', caption: 'The base table has free capacity, but the full GSI blocks its writes.' },
        {
          kind: 'p',
          text: 'On-demand mode also throttles at the partition limit, and when traffic grows past double its previous peak within 30 minutes. {{term:burst-capacity|Burst capacity}} keeps up to 300 seconds of unused capacity. Lesson 21.7 compares the capacity modes.',
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'The AWS SDK v3 retries throttles with backoff (default: 3 attempts). Latency rises before errors appear, so alert on `ThrottledRequests`, not only on errors.',
        },
      ],
    },
  ],
  worked: {
    title: 'Calculate write capacity with two GSIs',
    problem: [
      {
        kind: 'p',
        text: 'An orders table gets 2,000 writes per second of 2.5 KB items. It has two GSIs, and both project `ALL`. One GSI, `byStatus`, has partition key `status` with 4 values. Calculate the WCU and check the GSI keys.',
      },
    ],
    steps: [
      { text: 'Base write: 2.5 KB rounds up to 3 KB, so 3 WCU per write. 2,000 × 3 = 6,000 WCU.', fade: 0 },
      { text: 'Both GSIs project `ALL`, so each index write also costs 3 WCU: 2 × 6,000 = 12,000 WCU.', fade: 1 },
      { text: 'Total: 18,000 WCU. Every partition of the base table and of each GSI must stay below 1,000 WCU.', fade: 0 },
      { text: 'Change both GSIs to `KEYS_ONLY`, under 1 KB: 1 WCU each, so 2 × 2,000 = 4,000. New total: 10,000 WCU.', fade: 2 },
      {
        text: 'Key check: `byStatus` has 4 values. At best each gets 500 writes per second. At peak `PENDING` gets 1,500, so the GSI throttles and the base table throttles with it.',
        fade: 2,
      },
      { text: 'Fix: add a shard suffix to the GSI key (`PENDING#0` to `#7`), or make the index sparse so only open orders carry the attribute.', fade: 1 },
    ],
    result:
      'Projection and key choice decide the GSI cost. `KEYS_ONLY` cuts the total from 18,000 to 10,000 WCU. The status key needs a shard suffix or a sparse design.',
  },
  failureModes: [
    {
      title: 'Lost update with no error',
      symptom: 'Balances or counters drift from the event record. Nobody sees an error.',
      signals:
        'Reconciliation finds a difference on a small share of items. There are no throttles and no exceptions. The code has a `GetItem` and a `PutItem` on the same key.',
      fix: 'Use `ADD` or a version condition. Then repair the balances from the event record.',
    },
    {
      title: 'GSI back-pressure',
      symptom: 'Writes to the base table throttle, while the base table uses less than half of its capacity.',
      signals:
        '`WriteThrottleEvents` with the dimension `GlobalSecondaryIndexName` is high. The GSI `ConsumedWriteCapacityUnits` is flat at its provisioned value. `ThrottledRequests` for `PutItem` on the table rises.',
      fix: 'First raise the GSI write capacity. Later, project fewer attributes, or fix a GSI key with few values.',
    },
    {
      title: 'Retries hide a throttle',
      symptom: 'Write p99 goes from 8 ms to 400 ms. Errors appear only later.',
      signals:
        '`ThrottledRequests` rises at the same minute as the latency. Later, logs show `ProvisionedThroughputExceededException` after the SDK runs out of attempts.',
      fix: 'Alert on `ThrottledRequests`. Set a client timeout below the caller timeout. Find the hot key or the full index.',
    },
  ],
  drill: {
    id: '10.4.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt: 'An agent wrote the sign-up and wallet module for DynamoDB. Mark the lines with defects.',
    artifact: {
      title: 'wallet/wallet-repo.ts (agent output)',
      language: 'ts',
      lines: [
        '// Tables: `users` (pk = USER#<id>, GSI byEmail on `email`), `wallets` (pk = WALLET#<id>).',
        "import { DynamoDBClient } from '@aws-sdk/client-dynamodb';",
        "import { DynamoDBDocumentClient, GetCommand, PutCommand, QueryCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb';",
        "import { randomUUID } from 'node:crypto';",
        '',
        'const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({ maxAttempts: 3 }));',
        'export class ConflictError extends Error {}',
        '',
        'export async function signUp(email: string, passwordHash: string): Promise<string> {',
        '  const normalized = email.trim().toLowerCase();',
        '  const existing = await ddb.send(new QueryCommand({',
        "    TableName: 'users',",
        "    IndexName: 'byEmail',",
        "    KeyConditionExpression: 'email = :e',",
        "    ExpressionAttributeValues: { ':e': normalized },",
        '    Limit: 1,',
        '  }));',
        "  if ((existing.Items ?? []).length > 0) throw new ConflictError('email_taken');",
        '  const userId = randomUUID();',
        '  await ddb.send(new PutCommand({',
        "    TableName: 'users',",
        '    Item: { pk: `USER#${userId}`, email: normalized, passwordHash, createdAt: new Date().toISOString() },',
        "    ConditionExpression: 'attribute_not_exists(pk)',",
        '  }));',
        '  return userId;',
        '}',
        '',
        'export async function topUp(walletId: string, amountCents: number): Promise<number> {',
        '  const res = await ddb.send(new GetCommand({',
        "    TableName: 'wallets',",
        '    Key: { pk: `WALLET#${walletId}` },',
        '  }));',
        '  const balance = (res.Item?.balanceCents ?? 0) + amountCents;',
        '  await ddb.send(new PutCommand({',
        "    TableName: 'wallets',",
        '    Item: { pk: `WALLET#${walletId}`, balanceCents: balance, updatedAt: new Date().toISOString() },',
        '  }));',
        '  return balance;',
        '}',
        '',
        'export async function payout(walletId: string, amountCents: number): Promise<void> {',
        '  const res = await ddb.send(new GetCommand({',
        "    TableName: 'wallets',",
        '    Key: { pk: `WALLET#${walletId}` },',
        '    ConsistentRead: true,',
        '  }));',
        "  if ((res.Item?.balanceCents ?? 0) < amountCents) throw new ConflictError('insufficient_funds');",
        '  await ddb.send(new UpdateCommand({',
        "    TableName: 'wallets',",
        '    Key: { pk: `WALLET#${walletId}` },',
        "    UpdateExpression: 'SET balanceCents = balanceCents - :a',",
        "    ConditionExpression: 'balanceCents >= :a',",
        "    ExpressionAttributeValues: { ':a': amountCents },",
        '  }));',
        '}',
      ],
    },
    defects: [
      {
        lines: [11, 13, 18, 23],
        title: 'Email uniqueness checked on a GSI',
        why: 'The GSI is an asynchronous copy, and it cannot enforce uniqueness. Two sign-ups 50 ms apart both find no item and both write. The condition on line 23 checks only the random user id, so it never fails.',
        fix: 'In one `TransactWriteItems`, put the user item and an item `EMAIL#<email>`, both with `attribute_not_exists(pk)`. A duplicate fails the whole transaction.',
      },
      {
        lines: [29, 33, 34, 36],
        title: 'Top-up is a read-modify-write with no condition',
        why: 'Two top-ups can read the same balance. Each `PutItem` writes a full balance from that old read, so the last write wins and one top-up is lost with no error. The read is also eventually consistent.',
        fix: "Use `UpdateItem` with `UpdateExpression: 'ADD balanceCents :a'` and `ReturnValues: 'UPDATED_NEW'`. No read is needed.",
      },
    ],
    decoys: [
      {
        lines: [45],
        why: 'A strongly consistent read before a payout costs 1 RCU instead of 0.5. It gives a correct early error. The condition on line 52 still protects the balance.',
      },
      {
        lines: [52],
        why: 'The condition makes the check and the subtraction one atomic step. Two concurrent payouts cannot make the balance negative.',
      },
    ],
    explanation:
      'Both defects pass every single-user test. They fail only under concurrency, and they fail silently. Compare `topUp` with `payout`: the payout path puts the rule in a condition, the top-up path does not.',
  },
  retrieval: [
    {
      id: '10.4.r1',
      type: 'drill',
      exercise: 'drill',
      proofs: ['e', 'a'],
      prompt:
        'Failure drill. A marketing campaign starts at 14:00. Order writes rise from 1,000 to 1,400 per second, and checkout p99 goes from 12 ms to 400 ms. Each order item is 2.5 KB. Find the throttled resource and select the first mitigation.',
      steps: [
        {
          id: 's1',
          situation: [
            {
              kind: 'metric',
              chart: {
                title: 'ConsumedWriteCapacityUnits, table `orders`',
                unit: 'WCU',
                x: ['14:00', '14:05', '14:10', '14:15', '14:20', '14:25'],
                series: [{ label: 'orders (base)', points: [3000, 3300, 3900, 4000, 4000, 4000] }],
                threshold: { value: 10000, label: 'provisioned 10,000' },
              },
            },
            {
              kind: 'metric',
              chart: {
                title: 'ConsumedWriteCapacityUnits, GSI `byMerchant`',
                unit: 'WCU',
                x: ['14:00', '14:05', '14:10', '14:15', '14:20', '14:25'],
                series: [{ label: 'byMerchant', points: [3000, 3300, 3900, 4000, 4000, 4000] }],
                threshold: { value: 4000, label: 'provisioned 4,000' },
              },
            },
            {
              kind: 'metric',
              chart: {
                title: 'Throttle metrics',
                unit: 'count/s',
                x: ['14:00', '14:05', '14:10', '14:15', '14:20', '14:25'],
                series: [
                  { label: 'WriteThrottleEvents, GSI byMerchant', points: [0, 0, 40, 120, 130, 128] },
                  { label: 'ThrottledRequests, PutItem on orders', points: [0, 0, 40, 120, 130, 128] },
                ],
              },
            },
          ],
          prompt: 'Which resource is throttling the order writes?',
          options: [
            {
              id: 'a',
              text: 'The GSI `byMerchant`. It is flat at its provisioned 4,000 WCU, and its throttles match the `PutItem` throttles.',
              correct: true,
              why: 'A flat line at the provisioned value is a capacity ceiling. The base table is at 40%, so the GSI blocks the base writes.',
            },
            {
              id: 'b',
              text: 'The base table, because `PutItem` requests on `orders` are throttled.',
              correct: false,
              why: 'The base table uses 4,000 of 10,000 WCU. A GSI throttle shows on the base `PutItem`, because the base write cannot complete without its index write.',
            },
            {
              id: 'c',
              text: 'The checkout service CPU, because p99 rose.',
              correct: false,
              why: 'The latency rise starts with the throttles. SDK retries with backoff add the latency.',
            },
          ],
        },
        {
          id: 's2',
          situation: [
            {
              kind: 'artifact',
              artifact: {
                title: 'Contributor Insights, GSI byMerchant, throttled keys, 14:15-14:20',
                language: 'text',
                lines: [
                  'Rank  Partition key      Throttled requests  Share',
                  '1     MERCHANT#m-2041    3,412               8.7%',
                  '2     MERCHANT#m-0007    3,198               8.2%',
                  '3     MERCHANT#m-1180    2,976               7.6%',
                  '4     MERCHANT#m-0432    2,811               7.2%',
                  '...   (412 keys with throttled requests)',
                  'Most-accessed key m-2041: about 310 WCU per second at peak',
                ],
              },
            },
          ],
          prompt: 'Will more GSI write capacity remove the throttles?',
          options: [
            {
              id: 'a',
              text: 'Yes. The throttles spread over hundreds of keys, and the busiest key uses about 310 WCU, far below the 1,000 WCU partition limit.',
              correct: true,
              why: 'The limit that is reached is the index total, not a partition. More provisioned capacity raises the total.',
            },
            {
              id: 'b',
              text: 'No. A hot key needs write sharding, so capacity cannot help.',
              correct: false,
              why: 'This is true only when one key has most of the throttles and is near 1,000 WCU. Here no key is near that limit.',
            },
            {
              id: 'c',
              text: 'No. GSI capacity cannot change without rebuilding the index.',
              correct: false,
              why: 'You can change the provisioned capacity of a GSI at any time with `UpdateTable`. Only the keys and projection need a new index.',
            },
          ],
        },
        {
          id: 's3',
          situation: [
            {
              kind: 'p',
              text: 'The GSI `byMerchant` projects `ALL`. It serves the merchant order list, which shows only order id, date, and total.',
            },
          ],
          prompt: 'What do you do first?',
          options: [
            {
              id: 'a',
              text: 'Raise the GSI provisioned WCU to about 6,000, or switch the table to on-demand for now. Plan a new index with an `INCLUDE` projection later.',
              correct: true,
              why: 'A capacity change takes effect in minutes and stops the user impact. The projection change needs a new index and a backfill, so it is the root-cause action.',
            },
            {
              id: 'b',
              text: 'Raise the base table WCU to 20,000.',
              correct: false,
              why: 'The base table is not the bottleneck. The cost goes up, and the GSI still throttles at 4,000.',
            },
            {
              id: 'c',
              text: 'Restart the checkout pods to clear the retry queues.',
              correct: false,
              why: 'The retries stop for about a minute while the pods start. Then the same write rate meets the same GSI limit, and the throttles return.',
            },
            {
              id: 'd',
              text: 'Raise the SDK `maxAttempts` from 3 to 10.',
              correct: false,
              why: 'More retries send more requests to the full index and make latency worse. The capacity stays the same.',
            },
            {
              id: 'e',
              text: 'Delete the GSI now and create a new one with `KEYS_ONLY`.',
              correct: false,
              why: 'The merchant order list breaks until the new index finishes its backfill, which can take hours. Do it after the mitigation, with a planned switch.',
            },
          ],
        },
      ],
      debrief: [
        'A metric flat at its provisioned value names the full resource. Here it was the GSI, not the base table.',
        'The key spread decided the mitigation. Throttles over many keys mean a total limit, so more capacity helps.',
        'If one key had most throttles near 1,000 WCU, more capacity would not help. Then write sharding is the fix (10.1).',
        'Root cause: projection `ALL` made each index write cost 3 WCU. `INCLUDE` with three attributes costs 1 WCU.',
      ],
      explanation:
        'Find the flat line, check the key spread, then mitigate with the fast reversible action. Fix the index design after the impact stops.',
    },
    {
      id: '10.4.r2',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'A table gets 1,200 writes per second of 3.5 KB items. GSI A projects `ALL`. GSI B projects `KEYS_ONLY`, under 1 KB. No write changes a GSI key. How many WCU does the workload need in total?',
      unit: 'WCU',
      answer: 10800,
      tolerance: { kind: 'ratio', factor: 1.5 },
      steps: [
        'Base: 3.5 KB rounds up to 4 KB, so 4 WCU per write. 1,200 × 4 = 4,800 WCU.',
        'GSI A copies the full item: another 4,800 WCU.',
        'GSI B copies under 1 KB: 1,200 × 1 = 1,200 WCU.',
        'Total: 4,800 + 4,800 + 1,200 = 10,800 WCU.',
      ],
      explanation:
        'Count each index that holds the item, sized by its projection. A projection `ALL` doubles the write cost of a table.',
    },
    {
      id: '10.4.r3',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'A handler creates an order with `PutItem`, then at once queries the GSI `byCustomer` to return the list of orders of that customer. What does the caller see?',
      options: [
        {
          id: 'a',
          text: 'Usually the new order, but sometimes the list misses it, more often under load.',
          correct: true,
          why: 'The GSI updates asynchronously after the base write. A query a few milliseconds later can run before the copy arrives.',
        },
        {
          id: 'b',
          text: 'Always the new order, because the `PutItem` returned before the query started.',
          correct: false,
          why: 'The acknowledgement covers the base table only. The index copy comes later.',
        },
        {
          id: 'c',
          text: 'Always the new order, if the query sets `ConsistentRead: true`.',
          correct: false,
          why: 'A GSI does not support strong reads. The request fails with a `ValidationException`.',
        },
      ],
      explanation:
        'Return the item that you just wrote from the write itself, or read it from the base table. Use the GSI only where a short delay is acceptable.',
    },
    {
      id: '10.4.r4',
      type: 'choice',
      exercise: 'recall',
      proofs: ['b'],
      multiple: true,
      prompt: 'Which statements about `ConditionalCheckFailedException` are true? Select all that apply.',
      options: [
        {
          id: 'a',
          text: 'The item did not change.',
          correct: true,
          why: 'The condition was false, so DynamoDB applied nothing.',
        },
        {
          id: 'b',
          text: 'The failed write still uses write capacity.',
          correct: true,
          why: 'DynamoDB charges for the condition check. A retry loop under high conflict costs capacity.',
        },
        {
          id: 'c',
          text: 'The SDK retries it with backoff, like a throttle.',
          correct: false,
          why: 'It is not retryable at the SDK level. The code must read again and decide.',
        },
        {
          id: 'd',
          text: 'It means another writer changed the item, or the item is in a state the code did not expect.',
          correct: true,
          why: 'The condition protects a rule. The handler must report a conflict or retry with fresh data.',
        },
      ],
      explanation: 'Treat this error as a normal business outcome. Agent code that ignores it, or retries blindly, hides conflicts.',
    },
    {
      id: '10.4.r5',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a', 'e'],
      prompt:
        'One partition starts to throttle at 10:00. The service uses the AWS SDK v3 defaults. What do the dashboards show first?',
      options: [
        {
          id: 'a',
          text: 'Write latency rises and `ThrottledRequests` rises. Error rates rise later, when retries run out.',
          correct: true,
          why: 'The SDK retries a throttle up to 3 attempts with backoff. Most requests succeed on a retry, so the first signal is latency.',
        },
        {
          id: 'b',
          text: 'The error rate jumps at once, and latency stays flat.',
          correct: false,
          why: 'This would be true with retries turned off. With the defaults, retries turn throttles into latency first.',
        },
        {
          id: 'c',
          text: 'Nothing, because burst capacity absorbs all throttles.',
          correct: false,
          why: 'Burst capacity covers a short spike of up to 300 seconds of unused capacity. A sustained hot partition empties it.',
        },
      ],
      explanation: 'Alert on throttle metrics, not only on errors. Set a client timeout below the caller timeout, so retries cannot use the full budget.',
    },
  ],
  checklist: [
    'Find every read followed by a write to the same item. Each one needs an atomic update or a condition expression.',
    'Reject a uniqueness or authorization decision that reads a GSI.',
    'For each GSI, check its partition key for hot values, and check that its projection is the smallest that serves the query.',
    'Recalculate the agent capacity numbers with item size, consistency, transactions, and index writes.',
    'Check that throttles have an alert, and that the client timeout is below the caller timeout.',
  ],
  glossary: [
    'conditional-write',
    'condition-expression',
    'conditional-check-failed',
    'global-secondary-index',
    'local-secondary-index',
    'index-projection',
    'sparse-index',
    'eventually-consistent-read',
    'strongly-consistent-read',
    'read-capacity-unit',
    'write-capacity-unit',
    'capacity-throttling',
    'burst-capacity',
    'gsi-back-pressure',
  ],
};
