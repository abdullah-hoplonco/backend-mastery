import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'consistency-model',
    term: 'Consistency model',
    definition:
      'A rule that states which values a read can return in a replicated store, given the writes that happened before it. Examples: linearizable, causal, eventual.',
  },
  {
    id: 'linearizability',
    term: 'Linearizability',
    definition:
      'A consistency model for one object: each read returns the latest completed write, as if only one copy exists. It is about recency, not about transactions.',
    aws: 'DynamoDB `ConsistentRead: true` on the base table (in one Region)',
    gcp: 'Spanner strong reads',
    azure: 'Cosmos DB Strong consistency',
  },
  {
    id: 'strong-consistency',
    term: 'Strong consistency',
    definition:
      'A general name that vendors use for reads that return the latest acknowledged write. Check the scope: one Region, one partition, or the base table only.',
  },
  {
    id: 'causal-consistency',
    term: 'Causal consistency',
    definition:
      'A consistency model in which every reader sees an effect after its cause. A reply is never visible before the comment it answers. Unrelated writes can appear in any order.',
  },
  {
    id: 'eventual-consistency',
    term: 'Eventual consistency',
    definition:
      'A consistency model in which copies become equal if writes stop. It gives no time bound and no order, so a read can return any recent version.',
    aws: 'DynamoDB default reads, GSI reads',
    azure: 'Cosmos DB Eventual consistency',
  },
  {
    id: 'session-guarantee',
    term: 'Session guarantee',
    definition:
      'A promise that holds for one client session only: read-your-writes, monotonic reads, consistent prefix, or monotonic writes. It is weaker and cheaper than linearizability.',
    azure: 'Cosmos DB Session consistency (the default level)',
  },
  {
    id: 'monotonic-reads',
    term: 'Monotonic reads',
    definition:
      'A session guarantee: after a client sees a version of the data, it never sees an older version. Reads that switch between replicas with different lag break it.',
  },
  {
    id: 'monotonic-writes',
    term: 'Monotonic writes',
    definition: 'A session guarantee: the writes of one client apply on every replica in the order the client made them.',
  },
  {
    id: 'consistent-prefix',
    term: 'Consistent prefix',
    definition:
      'A guarantee that a reader sees writes in the order they happened, possibly with the newest missing. A reply then never appears before its question.',
    azure: 'Cosmos DB Consistent Prefix level',
  },
  {
    id: 'strict-serializability',
    term: 'Strict serializability',
    definition:
      'Serializability plus linearizability: transactions behave as if they ran one at a time, in an order that matches real time. Spanner provides it.',
    gcp: 'Spanner (external consistency)',
  },
  {
    id: 'session-token',
    term: 'Session token',
    definition:
      'A value that a store returns after a write, such as a version or an LSN. The client sends it with later reads, and the store serves the read only from a copy at least that new.',
    azure: 'Cosmos DB `x-ms-session-token` header',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd19-3-monotonic-reads',
    title: 'Monotonic reads break across two replicas',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'cl', kind: 'client', label: 'reader session', col: 0, row: 0 },
      { id: 'lb', kind: 'balancer', label: 'read pool', col: 1, row: 0 },
      { id: 'a', kind: 'datastore', label: 'Replica A', sub: 'lag 0.1 s', col: 2, row: 0 },
      { id: 'b', kind: 'datastore', label: 'Replica B', sub: 'lag 8 s', col: 2, row: 1 },
      { id: 'pri', kind: 'datastore', label: 'Primary', sub: 'new comment', col: 3, row: 0 },
    ],
    edges: [
      { id: 'q', from: 'cl', to: 'lb', kind: 'sync', label: 'GET thread' },
      { id: 'ra', from: 'lb', to: 'a', kind: 'sync' },
      { id: 'rb', from: 'lb', to: 'b', kind: 'sync' },
      { id: 'wa', from: 'pri', to: 'a', kind: 'async', label: 'WAL' },
      { id: 'wb', from: 'pri', to: 'b', kind: 'async', label: 'WAL, 8 s late', labelSide: 'b' },
    ],
    steps: [
      {
        caption: 'A comment commits on the primary. Replica A applies it within 0.1 s. Replica B is 8 s behind.',
        active: ['pri', 'a', 'b', 'wa', 'wb'],
        packet: 'wa',
      },
      {
        caption: 'The reader loads the thread. The pool sends the read to replica A, and the comment is there.',
        active: ['cl', 'lb', 'a', 'q', 'ra'],
        packet: 'ra',
      },
      {
        caption: 'The reader refreshes. The pool sends the read to replica B, and the comment is gone. The session saw time go backwards.',
        active: ['cl', 'lb', 'b', 'q', 'rb'],
        failed: ['rb'],
        packet: 'rb',
      },
    ],
  },
  {
    id: 'd19-3-flow-guarantee',
    title: 'Pick the guarantee for a flow',
    cols: 2,
    rows: 4,
    nodes: [
      { id: 'q1', kind: 'note', label: 'own write?', col: 0, row: 0 },
      { id: 'm1', kind: 'note', label: 'read-your-writes', sub: 'strong read/token', col: 1, row: 0 },
      { id: 'q2', kind: 'note', label: 'decision?', sub: 'money, stock, name', col: 0, row: 1 },
      { id: 'm2', kind: 'note', label: 'linearizable', sub: 'conditional write', col: 1, row: 1 },
      { id: 'q3', kind: 'note', label: 'order matters?', col: 0, row: 2 },
      { id: 'm3', kind: 'note', label: 'prefix order', sub: 'one partition', col: 1, row: 2 },
      { id: 'q4', kind: 'note', label: 'none of these', col: 0, row: 3 },
      { id: 'm4', kind: 'note', label: 'eventual', sub: 'stated bound', col: 1, row: 3 },
    ],
    edges: [
      { id: 'y1', from: 'q1', to: 'm1', kind: 'link', label: 'yes' },
      { id: 'n1', from: 'q1', to: 'q2', kind: 'link', label: 'no' },
      { id: 'y2', from: 'q2', to: 'm2', kind: 'link', label: 'yes' },
      { id: 'n2', from: 'q2', to: 'q3', kind: 'link', label: 'no' },
      { id: 'y3', from: 'q3', to: 'm3', kind: 'link', label: 'yes' },
      { id: 'n3', from: 'q3', to: 'q4', kind: 'link', label: 'no' },
      { id: 'y4', from: 'q4', to: 'm4', kind: 'link' },
    ],
  },
];

export const lesson: Lesson = {
  id: '19.3',
  title: 'Consistency models and session guarantees',
  minutes: 25,
  objectives: [
    'Identify the guarantee each of four user flows needs, and find the flow where the store setting gives less.',
    'Separate linearizability from serializability in a review comment.',
    'Write the consistency line of a spec for one flow: the guarantee, the store setting, the stale window, and one acceptance check.',
  ],
  pretest: [
    {
      id: '19.3.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A service writes a comment with `PutItem`, then reads it back at once with a default `GetItem` on the same DynamoDB table. Sometimes the read returns no item. Why?',
      options: [
        {
          id: 'a',
          text: 'A default `GetItem` is eventually consistent. It can read a storage replica that has not applied the write yet.',
          correct: true,
          why: 'DynamoDB keeps three copies per partition. A default read can go to any copy, and one copy can be a short time behind the leader.',
        },
        {
          id: 'b',
          text: 'The `PutItem` is asynchronous, so the item is not stored when the call returns.',
          correct: false,
          why: 'A successful `PutItem` is durable on a majority of the copies when it returns. The read, not the write, is the weak part.',
        },
        {
          id: 'c',
          text: 'The read is throttled, and the SDK returns an empty result.',
          correct: false,
          why: 'Throttling returns `ProvisionedThroughputExceededException` or a throttling error. It never returns an empty item silently.',
        },
        {
          id: 'd',
          text: 'The partition key is wrong in the read.',
          correct: false,
          why: 'A wrong key would fail every time. "Sometimes" points at a timing effect, which is replica lag.',
        },
      ],
      explanation:
        'A default DynamoDB read gives eventual consistency. `ConsistentRead: true` on the base table gives the latest write in that Region.',
    },
    {
      id: '19.3.p2',
      type: 'choice',
      exercise: 'recall',
      prompt:
        'A design note says: "The account database uses SERIALIZABLE isolation, so balance reads from the asynchronous read replicas are always current." Is the claim correct?',
      options: [
        {
          id: 'a',
          text: 'No. Serializable is about how transactions on one node interleave. A replica read can still miss recent commits.',
          correct: true,
          why: 'Isolation controls concurrency inside one database. Replication lag decides how old a replica read is. The two are separate properties.',
        },
        {
          id: 'b',
          text: 'Yes. Serializable transactions replicate in order, so replicas are always current.',
          correct: false,
          why: 'They replicate in order, but later. In-order replication gives a consistent past snapshot, not the current state.',
        },
        {
          id: 'c',
          text: 'Yes, if the replicas also run SERIALIZABLE.',
          correct: false,
          why: 'A PostgreSQL hot standby refuses SERIALIZABLE, with `cannot use serializable mode in a hot standby`. Even REPEATABLE READ on a replica shows only the replayed past.',
        },
      ],
      explanation:
        'Serializable answers "do concurrent transactions behave as if one at a time?". Linearizable answers "does a read see the latest write?". A review must check both separately.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'A comment service stores comments in DynamoDB and reads them with the default `GetItem` and `Query`, which are eventually consistent.',
    },
    {
      kind: 'p',
      text: 'After posting, 2% of users refresh the page and do not see their comment. They post it again, which creates 1,800 duplicate comments each day. On busy threads, a reply sometimes shows before the comment it answers.',
    },
    {
      kind: 'p',
      text: 'You must name the guarantee that each flow needs and find the flows where the store setting gives less. Then you write the consistency line of the spec.',
    },
  ],
  segments: [
    {
      id: '19.3.s1',
      heading: 'Three strengths',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:consistency-model|consistency model}} states which values a read can return. Three models cover most reviews. Stronger models cost latency during normal operation, or availability during a partition (lesson 19.4).',
        },
        {
          kind: 'table',
          head: ['Model', 'What a read can return', 'Cost', 'Example setting'],
          rows: [
            ['{{term:linearizability|Linearizable}}', 'The latest completed write, as if one copy exists', 'Reads go to the leader or a quorum', 'PostgreSQL primary; DynamoDB `ConsistentRead: true`'],
            ['{{term:causal-consistency|Causal}}', 'Any version, but an effect never appears before its cause', 'Track dependencies or keep related data together', 'One thread in one partition, read in order'],
            ['{{term:eventual-consistency|Eventual}}', 'Any recent version; copies become equal if writes stop', 'Lowest latency; no time bound', 'DynamoDB default read; GSI read; async replica'],
          ],
        },
        {
          kind: 'p',
          text: 'Vendors often say {{term:strong-consistency|strong consistency}}. Always check its scope. DynamoDB strong reads cover one Region and the base table only. Cosmos DB Strong covers one write Region.',
        },
      ],
    },
    {
      id: '19.3.s2',
      heading: 'Session guarantees',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:session-guarantee|session guarantee}} holds for one client session only. It is cheaper than linearizability, and it fixes most user-visible anomalies. There are four.',
        },
        {
          kind: 'list',
          items: [
            '{{term:read-your-writes|Read-your-writes}}: you see your own writes.',
            '{{term:monotonic-reads|Monotonic reads}}: after you see new data, you never see older data.',
            '{{term:consistent-prefix|Consistent prefix}}: you see writes in the order they happened, so a reply never comes before its question.',
            '{{term:monotonic-writes|Monotonic writes}}: your writes apply in the order you made them.',
          ],
        },
        { kind: 'diagram', diagramId: 'd19-3-monotonic-reads', caption: 'One session reads two replicas with different lag.' },
        {
          kind: 'ask',
          question: 'Both replicas in the diagram are "eventually consistent". Why does the user still see an anomaly?',
          answer:
            'Eventual consistency says nothing about which copy a session reads next. The pool sends one session to two copies with 0.1 s and 8 s of lag. Pin the session to one replica, or send a session token so that a lagging replica refuses the read.',
        },
      ],
    },
    {
      id: '19.3.s3',
      heading: 'Linearizable is not serializable',
      blocks: [
        {
          kind: 'p',
          text: 'Teams often mix up these two words. {{term:serializable|Serializable}} is about transactions over many rows: the result equals some serial order (lesson 09.3). Linearizable is about recency for one object. A SERIALIZABLE database read from an asynchronous replica is not linearizable.',
        },
        {
          kind: 'table',
          head: ['Property', 'Scope', 'Question it answers', 'Example'],
          rows: [
            ['Serializable', 'Many objects, inside transactions', 'Do concurrent transactions act as if one at a time?', 'PostgreSQL SERIALIZABLE on the primary'],
            ['Linearizable', 'One object, across copies', 'Does every read see the latest completed write?', 'etcd reads; DynamoDB strong read'],
            ['{{term:strict-serializability|Strictly serializable}}', 'Both', 'Both, with the order matching real time', 'Spanner'],
          ],
        },
        {
          kind: 'ask',
          question: 'A reviewer writes "the replicas are safe because the database is SERIALIZABLE". What is the correct review comment?',
          answer:
            'Serializable controls how transactions interleave on the primary. It does not make a replica current. A balance read from an asynchronous replica can miss the last commits. Read decisions from the primary, or check the replay LSN.',
        },
      ],
    },
    {
      id: '19.3.s4',
      heading: 'Map the store setting to the guarantee',
      blocks: [
        {
          kind: 'table',
          head: ['Store and setting', 'Guarantee', 'Gap a reviewer looks for'],
          rows: [
            ['DynamoDB `GetItem`, `Query` default', 'Eventual', 'Read after own write; decisions on this read'],
            ['DynamoDB `ConsistentRead: true`', 'Latest write in that Region, base table and LSI', 'Not allowed on a GSI (lesson 10.4)'],
            ['Global tables MREC, strong read', 'Latest write made in this Region only', 'Writes from the other Region arrive later'],
            ['S3 `GET` or `LIST` after `PUT` or `DELETE`','Strong read-after-write since December 2020', 'None for one object; no multi-object transaction'],
            ['PostgreSQL primary', 'Linearizable single-row reads', 'None, if every read goes there'],
            ['PostgreSQL async replica', 'No session guarantee', 'A pool across replicas breaks monotonic reads'],
            ['Cosmos DB Session level', 'All four session guarantees inside one {{term:session-token|session token}}', 'A new client instance without the token loses them'],
          ],
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'A strong read alone does not protect a decision. Two requests can both read "1 item in stock" and both sell it. The decision needs a conditional write on the base table, as lesson 10.4 taught.',
        },
      ],
    },
    {
      id: '19.3.s5',
      heading: 'Choose per flow, then write it down',
      blocks: [
        {
          kind: 'p',
          text: 'For each flow, ask "what breaks if this read is stale?". Then follow the decision flow below. A missing own action needs read-your-writes. A decision on money, stock, or uniqueness needs a linearizable read plus a conditional write.',
        },
        { kind: 'diagram', diagramId: 'd19-3-flow-guarantee', caption: 'Ask the questions in order. The first "yes" decides the guarantee.' },
        {
          kind: 'p',
          text: 'Ordered content needs consistent prefix: keep one thread in one partition with a time-ordered sort key. A dashboard can be eventual with a stated bound. The spec line has five parts: flow, guarantee, setting, maximum {{term:maximum-staleness|stale window}}, and acceptance check.',
        },
        {
          kind: 'artifact',
          artifact: {
            title: 'Spec line format, with one example',
            language: 'markdown',
            lines: [
              '| Flow | Guarantee | Store setting | Max stale window | Acceptance check |',
              '|---|---|---|---|---|',
              '| Author views own comment | Read-your-writes | `Query` on base table, `ConsistentRead: true` | 0 s for the author | Post then read 10,000 times in staging: 0 misses |',
            ],
          },
        },
      ],
    },
  ],
  worked: {
    title: 'Assign guarantees to four marketplace flows',
    problem: [
      {
        kind: 'p',
        text: 'A marketplace on DynamoDB has four flows. (1) A seller edits a price and views the listing. (2) A buyer reserves the last item. (3) A message thread shows replies. (4) A seller views a sales dashboard. The agent code reads stock for a reservation with a GSI `Query` on `bySku`.',
      },
    ],
    steps: [
      {
        text: 'State what breaks if each read is stale. (1) The seller thinks the edit failed and edits again. (2) Two buyers get the last item. (3) A reply appears before its question. (4) A number is a minute old, which is acceptable.',
        fade: 0,
      },
      {
        text: 'Assign the guarantee. (1) Read-your-writes. (2) Linearizable read plus a conditional write. (3) Consistent prefix. (4) Eventual, with a bound of 60 s.',
        fade: 1,
      },
      {
        text: 'Map each to a setting. (1) `GetItem` with `ConsistentRead: true` on the base table. (2) `UpdateItem` with `ConditionExpression: stock > :zero` on the base table. (3) One partition per thread, with a time-ordered sort key, read in order. (4) A GSI read.',
        fade: 1,
      },
      {
        text: 'Find the gap in the agent code. The reservation checks stock with a GSI `Query`, which is always eventual. Two buyers can both see stock 1, so the check must become a conditional write on the base table.',
        fade: 0,
      },
      {
        text: 'Write the spec line for the reservation: "Reserve item. Linearizable decision. `UpdateItem` on `items` with `stock > :zero`. Stale window: 0 s. Check: 50 parallel reservations of 1 unit give exactly 1 success."',
        fade: 2,
      },
    ],
    result:
      'Each flow has a guarantee, a setting, and a stale window. The reservation flow had a gap: an eventual GSI read made the decision. A conditional write on the base table closes it.',
  },
  failureModes: [
    {
      title: 'Monotonic-read flicker',
      symptom: 'A comment shows, then disappears on refresh, then shows again. Users report "the site is broken".',
      signals:
        'Per-replica lag differs, for example 1 s on one replica and 8 s on another. The balancer spreads reads of one session across replicas. Logs show one session ID served by two replica hosts within seconds.',
      fix: 'Pin a session to one replica. Or send a session token or an LSN, and serve the read only from a copy at least that new.',
    },
    {
      title: 'A decision on a stale source',
      symptom: 'Confirmed orders exceed stock. Two users hold the same username for a short time.',
      signals:
        'The code reads a GSI or a replica, checks a value, then writes with no condition. Logs never show `ConditionalCheckFailedException`, because no code path can produce it.',
      fix: 'Decide with a conditional write on the base table. A strong read alone still has a race between the read and the write.',
    },
    {
      title: 'Read-your-writes breaks across Regions',
      symptom: 'The "my change is missing" rate rises during some hours. It affects users near the edge of two Regions.',
      signals:
        'A Route 53 health check or latency change moves users to the other Region. The DynamoDB `ReplicationLatency` metric is about 1 s. The user wrote in one Region and read in the other.',
      fix: 'Pin each user to a home Region for reads after writes, or use multi-Region strong consistency (MRSC) for that table.',
    },
  ],
  drill: {
    id: '19.3.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt:
      'An agent wrote the comments repository and a one-page design note that also covers the account store. The product needs: authors see their comment at once, replies never show before their parent, and balances are current. Mark the lines with defects.',
    artifact: {
      title: 'comments/DESIGN.md (excerpt) and comments/repo.ts',
      language: 'ts',
      lines: [
        '// DESIGN.md (agent draft)',
        '// - comments: DynamoDB table, pk = COMMENT#<id>. GSI byThread (pk threadId, sk createdAt).',
        '// - accounts: PostgreSQL 16 primary + 2 async read replicas. Isolation is SERIALIZABLE,',
        '//   so the read replicas are consistent. Balance reads use the replica pool.',
        '// - seller dashboard: reads GSI byAuthor. Product accepts numbers up to 60 s stale.',
        '',
        "import { DynamoDBClient } from '@aws-sdk/client-dynamodb';",
        "import { DynamoDBDocumentClient, GetCommand, PutCommand, QueryCommand } from '@aws-sdk/lib-dynamodb';",
        'const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({}));',
        '',
        'export async function postComment(c: NewComment) {',
        '  await ddb.send(new PutCommand({',
        "    TableName: 'comments',",
        '    Item: { pk: `COMMENT#${c.id}`, threadId: c.threadId, createdAt: c.createdAt, authorId: c.authorId, body: c.body },',
        "    ConditionExpression: 'attribute_not_exists(pk)',",
        '  }));',
        '  return getComment(c.id); // return the stored comment to the author',
        '}',
        '',
        'export async function getComment(id: string) {',
        "  const out = await ddb.send(new GetCommand({ TableName: 'comments', Key: { pk: `COMMENT#${id}` } }));",
        '  return out.Item;',
        '}',
        '',
        'export async function listThread(threadId: string) {',
        '  const out = await ddb.send(new QueryCommand({',
        "    TableName: 'comments', IndexName: 'byThread',",
        "    KeyConditionExpression: 'threadId = :t', ExpressionAttributeValues: { ':t': threadId },",
        '  }));',
        '  return out.Items;',
        '}',
        '',
        'export async function sellerStats(authorId: string) {',
        "  return ddb.send(new QueryCommand({ TableName: 'comments', IndexName: 'byAuthor',",
        "    KeyConditionExpression: 'authorId = :a', ExpressionAttributeValues: { ':a': authorId } }));",
        '}',
      ],
    },
    defects: [
      {
        lines: [17, 21],
        title: 'The read after the author write is eventually consistent',
        why: 'The `GetCommand` has no `ConsistentRead: true`, so it can hit a copy that has not applied the put. The author gets an empty result, thinks the post failed, and posts again.',
        fix: 'Return the item that the code just wrote, or read with `ConsistentRead: true` on the base table.',
      },
      {
        lines: [2, 27],
        title: 'The thread is read from a GSI, which breaks order and own writes',
        why: 'A GSI is updated asynchronously, item by item. A reply can reach the index before its parent, and the author refresh can miss the new comment. A GSI read cannot be strongly consistent.',
        fix: 'Store comments under `pk = THREAD#<threadId>` with a time-ordered sort key, such as a ULID. Read the thread with a base-table `Query` and `ConsistentRead: true`.',
      },
      {
        lines: [3, 4],
        title: 'SERIALIZABLE is confused with linearizable reads',
        why: 'Serializable isolation controls transactions on the primary. The replicas are asynchronous, so a balance read there can miss recent commits. A payment decision on that balance can overdraw an account.',
        fix: 'Read balances for decisions from the primary. Use replicas only for reads with a stated stale window.',
      },
    ],
    decoys: [
      {
        lines: [5, 34],
        why: 'The dashboard reads a GSI, which is eventual, and the note states the bound that product accepts. This is a correct use of an eventual read.',
      },
      {
        lines: [15],
        why: '`attribute_not_exists(pk)` makes a retry with the same client-chosen ID fail instead of writing a duplicate. It is a correct idempotency guard.',
      },
    ],
    explanation:
      'Three reads give less than the flow needs. The post-then-read and the thread list both use eventual reads where the author needs read-your-writes, and the GSI also breaks reply order. The note treats an isolation level as a replica guarantee. The dashboard uses the same eventual reads correctly, because its stale window is stated and accepted.',
  },
  retrieval: [
    {
      id: '19.3.r1',
      type: 'written',
      exercise: 'spec',
      proofs: ['c'],
      prompt:
        'Write the consistency line of the spec for this flow: "a seller changes the price of a listing and then views the listing page". The store is DynamoDB in one Region. Other buyers may see the new price up to 30 s late. Give the guarantee, the setting, the stale window, and one acceptance check.',
      modelAnswer: [
        'Flow: seller edits the price and views the listing.',
        'Guarantee: read-your-writes for the seller. Buyers: eventual, up to 30 s.',
        'Setting: the seller view uses `GetItem` with `ConsistentRead: true` on the base table. Buyer pages may use the cache or a GSI.',
        'Stale window: 0 s for the seller, 30 s for buyers.',
        'Acceptance check: in staging, 10,000 edit-then-view runs show the new price every time. A metric counts seller views that show an older version than the last edit.',
      ],
      rubric: [
        { id: 'g', text: 'Names read-your-writes for the seller.' },
        { id: 's', text: 'Names a concrete setting, such as `ConsistentRead: true` on the base table, not a GSI.' },
        { id: 'w', text: 'States two stale windows: 0 s for the seller and 30 s for buyers.' },
        { id: 'c', text: 'Gives a testable acceptance check with a number, or a metric that would show a violation.' },
      ],
      passCount: 3,
      explanation:
        'A good spec line separates the writer from other readers. The writer needs read-your-writes. Other readers can accept a stated window, which keeps their reads cheap.',
    },
    {
      id: '19.3.r2',
      type: 'match',
      exercise: 'label',
      proofs: ['a'],
      prompt: 'Match each user-visible anomaly to the session guarantee it breaks.',
      pairs: [
        { id: 'a', left: 'The author does not see the comment that they just posted.', right: 'Read-your-writes' },
        { id: 'b', left: 'A comment shows, then disappears on refresh.', right: 'Monotonic reads' },
        { id: 'c', left: 'A reply appears before the question it answers.', right: 'Consistent prefix' },
        { id: 'd', left: 'A user renames a file twice, and a replica ends with the first name.', right: 'Monotonic writes' },
      ],
      explanation:
        'Name the anomaly first, then the guarantee. Each guarantee has a known fix: a strong read, one replica per session, one ordered partition, or ordered writes through one leader.',
    },
    {
      id: '19.3.r3',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'A DynamoDB global table (MREC) runs in `us-east-1` and `eu-west-1`. A user updates an item in `us-east-1`. 300 ms later, a request in `eu-west-1` reads the item with `ConsistentRead: true`. `ReplicationLatency` is about 900 ms. What does the read return?',
      options: [
        {
          id: 'a',
          text: 'Probably the old version. A strong read covers writes made in its own Region, and the update has not arrived yet.',
          correct: true,
          why: 'In MREC, a strongly consistent read returns the latest version only for writes in the same Region. Cross-Region replication is asynchronous.',
        },
        {
          id: 'b',
          text: 'The new version, because `ConsistentRead: true` waits for all Regions.',
          correct: false,
          why: 'Only multi-Region strong consistency (MRSC) waits across Regions. MREC strong reads are local.',
        },
        {
          id: 'c',
          text: 'An error, because a strong read is not allowed on a global table.',
          correct: false,
          why: 'Strong reads are allowed. Their scope is the local Region.',
        },
      ],
      explanation:
        'Check the scope of each "strong" setting. For read-your-writes across Regions, pin the user to a home Region or use MRSC.',
    },
    {
      id: '19.3.r4',
      type: 'choice',
      exercise: 'review',
      proofs: ['b'],
      prompt:
        'A pull request moves the `GET /orders/:id/status` read to the replica pool "because the database runs SERIALIZABLE, so all reads are consistent". The checkout page polls this endpoint right after payment. What is the best review comment?',
      options: [
        {
          id: 'a',
          text: 'Block: serializable does not make replicas current. The poll right after payment needs read-your-writes, so read from the primary or check the replay LSN.',
          correct: true,
          why: 'The poll follows the user write, so a lagging replica shows "pending" after payment. Users then pay twice or call support.',
        },
        {
          id: 'b',
          text: 'Approve: SERIALIZABLE gives the strongest guarantee PostgreSQL has.',
          correct: false,
          why: 'It is the strongest isolation level, but isolation does not cover replication lag.',
        },
        {
          id: 'c',
          text: 'Block: replicas must also run SERIALIZABLE.',
          correct: false,
          why: 'A hot standby refuses SERIALIZABLE, and even if it allowed it, the replica would still show the past.',
        },
        {
          id: 'd',
          text: 'Approve, if a 5 s cache is added in front of the endpoint.',
          correct: false,
          why: 'A cache adds a second source of staleness. It makes the read-after-payment problem worse.',
        },
      ],
      explanation:
        'Separate the two words in every review. Serializable is about concurrent transactions. Linearizable is about the age of a read.',
    },
    {
      id: '19.3.r5',
      type: 'choice',
      exercise: 'recall',
      proofs: ['a'],
      prompt: 'Since December 2020, what does Amazon S3 return for a `GET` right after a successful `PUT` that overwrites an object?',
      options: [
        {
          id: 'a',
          text: 'The new object. S3 gives strong read-after-write consistency for `PUT`, `DELETE`, and `LIST`.',
          correct: true,
          why: 'S3 changed its model in December 2020. Code that waits or retries for S3 consistency is no longer needed.',
        },
        {
          id: 'b',
          text: 'Either version for some seconds, because overwrites are eventually consistent.',
          correct: false,
          why: 'This was the old model before December 2020. Agents trained on old documentation still write it.',
        },
        {
          id: 'c',
          text: 'The new object only if the request sets a consistency header.',
          correct: false,
          why: 'S3 has no such header. Strong consistency is the default for all requests.',
        },
      ],
      explanation:
        'Store guarantees change over time. Check the current documentation when an agent adds sleeps or retries for consistency.',
    },
  ],
  checklist: [
    'Each user flow names its guarantee and its maximum stale window.',
    'No decision on money, stock, or uniqueness reads from an eventually consistent source, and each decision uses a conditional write.',
    'Reads after a user write use a strong read, the primary, or a session token.',
    'The design does not treat serializable isolation as a guarantee about replica reads.',
    'No session can read from two replicas with different lag without a session token or an LSN check.',
  ],
  glossary: [
    'consistency-model',
    'linearizability',
    'strong-consistency',
    'causal-consistency',
    'eventual-consistency',
    'session-guarantee',
    'monotonic-reads',
    'monotonic-writes',
    'consistent-prefix',
    'strict-serializability',
    'session-token',
  ],
};
