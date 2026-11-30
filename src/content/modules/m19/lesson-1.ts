import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'replication',
    term: 'Replication',
    definition:
      'Keeping copies of the same data on several nodes. It gives durability, read scale, and availability during a node loss. Each copy costs lag, a wait, or a conflict risk.',
    aws: 'RDS read replicas, Aurora Replicas, DynamoDB global tables',
    gcp: 'Cloud SQL read replicas, Spanner replicas',
    azure: 'Azure Database for PostgreSQL read replicas, Cosmos DB geo-replication',
  },
  {
    id: 'data-replica',
    term: 'Replica (data)',
    definition:
      'One copy of a data set on one node. A replica can be a leader that takes writes or a follower that applies the changes of a leader. Do not confuse it with a service replica.',
  },
  {
    id: 'single-leader-replication',
    term: 'Single-leader replication',
    definition:
      'A replication model in which one leader takes all writes and followers apply its log in the same order. It has no write conflicts. Writes stop while the leader is down.',
    aws: 'RDS for PostgreSQL, Aurora (one writer)',
    gcp: 'Cloud SQL for PostgreSQL',
    azure: 'Azure Database for PostgreSQL flexible server',
  },
  {
    id: 'multi-leader-replication',
    term: 'Multi-leader replication',
    definition:
      'A replication model in which a leader in each region accepts local writes and sends them to the other leaders asynchronously. Writes continue during a region loss, but two leaders can change the same key.',
    aws: 'DynamoDB global tables, multi-Region eventual consistency (MREC)',
    gcp: 'Bigtable replication with multi-cluster routing',
    azure: 'Cosmos DB with multi-region writes',
  },
  {
    id: 'leaderless-replication',
    term: 'Leaderless replication',
    definition:
      'A replication model with no leader. A client or a coordinator sends each write to all N replicas and waits for W replies. Reads ask R replicas. Concurrent writes resolve by timestamp.',
    aws: 'Amazon Keyspaces (Apache Cassandra-compatible)',
    azure: 'Azure Managed Instance for Apache Cassandra',
  },
  {
    id: 'coordinator-node',
    term: 'Coordinator node',
    definition:
      'In a leaderless store, the node that receives a request from the client, sends it to the replicas of the key, and counts their replies. Any node can be the coordinator.',
  },
  {
    id: 'write-conflict',
    term: 'Write conflict',
    definition:
      'Two writes to the same key on different leaders or replicas, where neither write saw the other. The store must keep one, merge them, or keep both for the application.',
  },
  {
    id: 'active-active',
    term: 'Active-active',
    definition:
      'A deployment in which two or more regions take writes at the same time. With a multi-leader store, it gives write availability during a region loss and adds conflict risk.',
  },
  {
    id: 'home-region',
    term: 'Home region',
    definition:
      'The one region that takes all writes for a given key, such as a user or a wallet. Other regions forward writes for that key to it. It removes write conflicts for that key.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd19-1-single-leader',
    title: 'Single-leader replication across three zones',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'svc', kind: 'service', label: 'orders service', col: 1, row: 0 },
      { id: 'ldr', kind: 'datastore', label: 'Leader', sub: 'takes all writes', col: 1, row: 1 },
      { id: 'f1', kind: 'datastore', label: 'Follower 1', sub: 'applies WAL', col: 0, row: 2 },
      { id: 'f2', kind: 'datastore', label: 'Follower 2', sub: 'applies WAL', col: 2, row: 2 },
    ],
    edges: [
      { id: 'w', from: 'svc', to: 'ldr', kind: 'sync', label: 'INSERT' },
      { id: 'r1', from: 'ldr', to: 'f1', kind: 'link', label: 'WAL stream' },
      { id: 'r2', from: 'ldr', to: 'f2', kind: 'link', label: 'WAL stream', labelSide: 'b' },
    ],
    groups: [
      { id: 'za', label: 'Zone A', col: 1, row: 1, w: 1, h: 1 },
      { id: 'zb', label: 'Zone B', col: 0, row: 2, w: 1, h: 1 },
      { id: 'zc', label: 'Zone C', col: 2, row: 2, w: 1, h: 1 },
    ],
    steps: [
      {
        caption: 'The service sends every write to the leader. The leader writes the change to its WAL and commits it.',
        active: ['svc', 'ldr', 'w'],
        packet: 'w',
      },
      {
        caption: 'The leader streams the WAL to each follower. Each follower applies the changes in the same order as the leader.',
        active: ['ldr', 'f1', 'f2', 'r1', 'r2'],
        packet: 'r1',
      },
      {
        caption: 'The leader fails. The followers still serve reads, but no node accepts writes until a failover promotes a follower.',
        active: ['f1', 'f2', 'svc'],
        failed: ['ldr', 'w'],
      },
    ],
  },
  {
    id: 'd19-1-multi-leader',
    title: 'Multi-leader replication between two regions',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'us', kind: 'service', label: 'wallet API', sub: 'us-east-1', col: 0, row: 0 },
      { id: 'ldrUs', kind: 'datastore', label: 'Leader US', sub: 'local writes', col: 0, row: 1 },
      { id: 'eu', kind: 'service', label: 'wallet API', sub: 'eu-west-1', col: 3, row: 0 },
      { id: 'ldrEu', kind: 'datastore', label: 'Leader EU', sub: 'local writes', col: 3, row: 1 },
      { id: 'q', kind: 'note', label: 'same key twice?', col: 1, row: 2 },
    ],
    edges: [
      { id: 'wUs', from: 'us', to: 'ldrUs', kind: 'sync', label: 'debit 120' },
      { id: 'wEu', from: 'eu', to: 'ldrEu', kind: 'sync', label: 'debit 120' },
      { id: 'rep1', from: 'ldrUs', to: 'ldrEu', kind: 'async', label: 'replicate' },
      { id: 'rep2', from: 'ldrEu', to: 'ldrUs', kind: 'async', label: 'replicate', labelSide: 'b' },
    ],
    groups: [
      { id: 'gUs', label: 'Region us-east-1', col: 0, row: 0, w: 1, h: 2 },
      { id: 'gEu', label: 'Region eu-west-1', col: 3, row: 0, w: 1, h: 2 },
    ],
    steps: [
      {
        caption: 'Each region writes to its local leader. The write returns after the local commit, with local latency.',
        active: ['us', 'ldrUs', 'eu', 'ldrEu', 'wUs', 'wEu'],
        packet: 'wUs',
      },
      {
        caption: 'The link between the regions fails. Both leaders still accept writes, so both debits of the same wallet pass.',
        active: ['ldrUs', 'ldrEu', 'wEu'],
        failed: ['rep1', 'rep2'],
        packet: 'wEu',
      },
      {
        caption: 'The link returns. Each leader sends its version of the item to the other. The store must resolve the conflict.',
        active: ['ldrUs', 'ldrEu', 'rep1', 'rep2', 'q'],
        packet: 'rep1',
      },
    ],
  },
  {
    id: 'd19-1-leaderless',
    title: 'Leaderless write with N = 3 and W = 2',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'cl', kind: 'client', label: 'app (driver)', col: 1, row: 0 },
      { id: 'co', kind: 'service', label: 'Coordinator', sub: 'any node', col: 1, row: 1 },
      { id: 'n1', kind: 'datastore', label: 'Replica 1', col: 0, row: 2 },
      { id: 'n2', kind: 'datastore', label: 'Replica 2', col: 1, row: 2 },
      { id: 'n3', kind: 'datastore', label: 'Replica 3', col: 2, row: 2 },
    ],
    edges: [
      { id: 'req', from: 'cl', to: 'co', kind: 'sync', label: 'write QUORUM' },
      { id: 's1', from: 'co', to: 'n1', kind: 'sync', label: 'write' },
      { id: 's2', from: 'co', to: 'n2', kind: 'sync' },
      { id: 's3', from: 'co', to: 'n3', kind: 'sync', label: 'write' },
      { id: 'a1', from: 'n1', to: 'co', kind: 'reply', label: 'ack' },
      { id: 'a2', from: 'n2', to: 'co', kind: 'reply' },
    ],
    steps: [
      {
        caption: 'The driver sends the write to one node. That node becomes the {{term:coordinator-node|coordinator}} for this request.',
        active: ['cl', 'co', 'req'],
        packet: 'req',
      },
      {
        caption: 'The coordinator sends the write to all three replicas of the key at the same time.',
        active: ['co', 'n1', 'n2', 'n3', 's1', 's2', 's3'],
        packet: 's1',
      },
      {
        caption: 'Replicas 1 and 2 acknowledge. W = 2 is reached, so the coordinator returns success. No failover step exists.',
        active: ['co', 'n1', 'n2', 'a1', 'a2'],
        failed: ['n3'],
        packet: 'a1',
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '19.1',
  title: 'Replication: single-leader, multi-leader, leaderless',
  minutes: 22,
  objectives: [
    'Compare replication models for write availability and conflict risk.',
    'Predict which writes fail and which conflicts appear for each model when one region loses its link to the others.',
    'Name the replication model of five stores: PostgreSQL streaming replication, Aurora, a Kafka partition, DynamoDB global tables (MREC), and Apache Cassandra.',
  ],
  pretest: [
    {
      id: '19.1.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A wallet table is a DynamoDB global table in `us-east-1` and `eu-west-1`, in the default mode. The link between the Regions fails for 4 minutes. The balance is 150 EUR. One debit of 120 EUR arrives in each Region, each with `ConditionExpression: balance >= :amt`. What is the result after the link returns?',
      options: [
        {
          id: 'a',
          text: 'Both debits succeed. After replication, one Region version overwrites the other, so the balance shows only one debit.',
          correct: true,
          why: 'Each condition runs against the local copy, where the balance is 150. Both pass. Replication then resolves the item by last writer wins, and one debit disappears with no error.',
        },
        {
          id: 'b',
          text: 'The second debit fails the condition, because the balance is 30 after the first debit.',
          correct: false,
          why: 'This is true only in one Region. The other Region never saw the first debit, because the link was down. The condition does not check the other Region.',
        },
        {
          id: 'c',
          text: 'Both debits succeed, and the balance becomes −90 after replication.',
          correct: false,
          why: 'Replication does not add the two changes. It copies whole item versions, and the store keeps only one version per item.',
        },
        {
          id: 'd',
          text: 'Both writes fail with an error, because the table cannot replicate.',
          correct: false,
          why: 'In the default mode, each Region accepts writes on its own. Replication is asynchronous, so a broken link does not block local writes.',
        },
      ],
      explanation:
        'A multi-leader store accepts writes on both sides of a broken link. A condition check protects only the copy it reads. The conflict resolves later and silently.',
    },
    {
      id: '19.1.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A PostgreSQL primary runs in `us-east-1`, with a streaming replica in `eu-west-1`. The link between the regions fails. EU services connect to the primary for writes and to the local replica for reads. What do EU users see?',
      options: [
        {
          id: 'a',
          text: 'Writes fail or time out. Reads from the EU replica continue, but they show data that gets older each minute.',
          correct: true,
          why: 'Only the leader accepts writes, and the EU side cannot reach it. The replica serves reads from the last WAL it applied.',
        },
        {
          id: 'b',
          text: 'The EU replica accepts writes and sends them to the primary when the link returns.',
          correct: false,
          why: 'A PostgreSQL standby is read-only. A write on it returns `cannot execute INSERT in a read-only transaction`.',
        },
        {
          id: 'c',
          text: 'Nothing changes, because the replica has a full copy of the data.',
          correct: false,
          why: 'A full copy can serve reads. It cannot accept writes, and it receives no new changes while the link is down.',
        },
        {
          id: 'd',
          text: 'The replica promotes itself to primary after a timeout.',
          correct: false,
          why: 'PostgreSQL has no built-in automatic promotion. A failover tool must promote the replica, and lesson 19.8 shows why that is dangerous during a partition.',
        },
      ],
      explanation:
        'Single-leader replication has no write conflicts. The cost is that writes stop for every client that cannot reach the leader.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'An agent built a wallet service on DynamoDB global tables in `us-east-1` and `eu-west-1`. The design note says "two regions for write availability". Each Region writes to its local copy.',
    },
    {
      kind: 'p',
      text: 'During a 4-minute network problem between the Regions, one user spends 120 EUR in each Region. Each debit passes the `balance >= :amt` condition in its own Region. After replication, the item shows only one debit. The ledger is short by 120 EUR, and no log has an error.',
    },
    {
      kind: 'p',
      text: 'You must find which replication model the design uses, which writes it can lose, and which model each data set needs.',
    },
  ],
  segments: [
    {
      id: '19.1.s1',
      heading: 'Why replicate, and what it costs',
      blocks: [
        {
          kind: 'p',
          text: '{{term:replication|Replication}} keeps copies of the same data on several nodes. Each copy is a {{term:data-replica|replica}}. Each replica needs a path for changes, and each path costs lag, a wait, or a conflict risk.',
        },
        {
          kind: 'table',
          head: ['Goal', 'What a copy gives', 'The cost'],
          rows: [
            ['Durability', 'Data survives the loss of one disk, node, or zone', 'A commit waits for a copy, or the last writes can be lost'],
            ['Read scale', 'More nodes serve reads', 'Reads from a copy can be stale (lag)'],
            ['Low read latency', 'A copy near the users', 'Cross-region lag, often under 1 s, more under load'],
            ['Availability', 'Another node serves when one node fails', 'Writes stop until failover, or two writers conflict'],
          ],
        },
        {
          kind: 'ask',
          question: 'Why does no replication model give all four goals with no cost?',
          answer:
            'A change must travel to each copy, and travel takes time. Either the writer waits for the copies, which adds latency, or it does not wait, which allows lag and loss. If several nodes accept writes to save the wait, two writes can collide.',
        },
      ],
    },
    {
      id: '19.1.s2',
      heading: 'Single-leader',
      blocks: [
        {
          kind: 'p',
          text: 'In {{term:single-leader-replication|single-leader replication}}, all writes go to one {{term:leader-replica|leader}}. Each {{term:follower-replica|follower}} applies the leader log in the same order. Lesson 09.2 taught this log as the {{term:write-ahead-log|WAL}}, and lesson 12.3 taught the same model for Kafka.',
        },
        { kind: 'diagram', diagramId: 'd19-1-single-leader', caption: 'Step through a write, the WAL stream, and a leader loss.' },
        {
          kind: 'list',
          items: [
            'No write conflicts: one node decides the order of all writes.',
            'Writes stop while the leader is down, until a failover promotes a follower (lesson 19.8).',
            'A client far from the leader pays one cross-region round trip for each write, about 70–80 ms between `us-east-1` and `eu-west-1`.',
            'Examples: PostgreSQL streaming replication, RDS, Aurora (one writer on shared storage), a Kafka partition, and one DynamoDB partition inside one Region.',
          ],
        },
      ],
    },
    {
      id: '19.1.s3',
      heading: 'Multi-leader',
      blocks: [
        {
          kind: 'p',
          text: 'In {{term:multi-leader-replication|multi-leader replication}}, each region has a leader. A leader commits local writes and then sends them to the other leaders asynchronously. This gives an {{term:active-active|active-active}} setup: writes have local latency and continue during a region loss.',
        },
        { kind: 'diagram', diagramId: 'd19-1-multi-leader', caption: 'Two debits of one wallet during a broken link.' },
        {
          kind: 'p',
          text: 'Two leaders can change the same key at the same time. This is a {{term:write-conflict|write conflict}}, and the store must resolve it (lesson 19.7). DynamoDB global tables in MREC mode and Cosmos DB keep the last writer by default. PostgreSQL 16 can run bidirectional logical replication with `origin = none`, but it has no automatic conflict merge.',
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'In MREC mode, a {{term:condition-expression|condition expression}} and a transaction apply only in the Region that receives the write. A rule such as "balance must not go below zero" is not enforced across Regions. Money, stock, and uniqueness rules need one {{term:home-region|home region}} per key, or a strongly consistent store.',
        },
      ],
    },
    {
      id: '19.1.s4',
      heading: 'Leaderless',
      blocks: [
        {
          kind: 'p',
          text: 'In {{term:leaderless-replication|leaderless replication}}, a {{term:coordinator-node|coordinator node}} sends each write to all N replicas of the key. The write succeeds when W replicas reply. A read asks R replicas, as lesson 19.5 teaches. Any replica can take writes, so there is no failover step.',
        },
        { kind: 'diagram', diagramId: 'd19-1-leaderless', caption: 'A write reaches W = 2 of 3 replicas while one replica is down.' },
        {
          kind: 'p',
          text: 'Concurrent writes to one key resolve by timestamp. A write that reaches fewer than W replicas returns an error, but the replicas that got it keep it. The caller sees a failure, and a later read can still return the value. Treat this as an {{term:unknown-outcome|unknown outcome}}. Examples: Apache Cassandra, ScyllaDB, and Amazon Keyspaces.',
        },
        {
          kind: 'ask',
          question: 'A Cassandra write at `QUORUM` times out with one acknowledgment of the two it needed. Is the value lost?',
          answer:
            'Not always. The one replica that acknowledged keeps the value, and nothing rolls it back. A later read can return it, and repair can copy it to the other replicas. Retry the write with the same key and value, so the retry is idempotent.',
        },
      ],
    },
    {
      id: '19.1.s5',
      heading: 'Compare the models',
      blocks: [
        {
          kind: 'table',
          head: ['Model', 'Writes during a leader or region loss', 'Conflict risk', 'Write latency', 'Order of writes'],
          rows: [
            ['Single-leader', 'Stop until failover; far clients cannot write', 'None', 'One round trip to the leader', 'One total order'],
            ['Multi-leader', 'Continue in each region', 'Conflicts on keys that two regions write', 'Local', 'No global order'],
            ['Leaderless', 'Continue while W replicas are up', 'Conflicts on concurrent writes to a key', 'Waits for the W-th reply', 'No global order'],
          ],
        },
        {
          kind: 'p',
          text: 'Select the model per data set, not per system. Ask two questions for each data set. What does a lost or overwritten write cost? Which writes must continue when one region is cut off?',
        },
        {
          kind: 'ask',
          question: 'A team says "we use multi-leader, so we have no single point of failure". What must the review ask next?',
          answer:
            'Ask which keys two regions can write at the same time, and what resolves each conflict. If the answer for a balance or a unique name is "last writer wins", the design loses data with no error. Ask also which writes a region loss drops before they replicate.',
        },
      ],
    },
  ],
  worked: {
    title: 'Select a replication model for three data sets',
    problem: [
      {
        kind: 'p',
        text: 'A company has three data sets. An order ledger lives in one region. User preferences (language, theme of email, time zone) serve users in three regions. Sensor readings arrive at 50,000 appends per second from devices in many countries. Select a model for each data set and write the decision note.',
      },
    ],
    steps: [
      {
        text: 'State the cost of a lost or overwritten write. Ledger: money is wrong, and audits fail. Preferences: a user sets the time zone again. Sensor readings: one lost point in a time series.',
        fade: 0,
      },
      {
        text: 'State the write availability that each data set needs during a region loss. Ledger: a short write stop is acceptable. Preferences: writes should continue. Readings: writes must continue, or devices drop data.',
        fade: 0,
      },
      {
        text: 'Ledger: single-leader, for example PostgreSQL with a standby in another zone. A conflict on money cannot be merged, so the ledger accepts a write stop during failover.',
        fade: 0,
      },
      {
        text: 'Preferences: multi-leader, such as DynamoDB global tables. Last writer wins per item is acceptable, because a lost edit costs little and the user can repeat it.',
        fade: 1,
      },
      {
        text: 'Sensor readings: leaderless, such as Cassandra. Each reading has a unique key (device ID plus timestamp), so no two writes touch the same key and conflicts do not occur.',
        fade: 1,
      },
      {
        text: 'Write the {{term:decision-note|decision note}}. For each data set, give the model, the rejected model with its reason, and the writes that a region loss can lose.',
        fade: 2,
      },
    ],
    result:
      'Ledger: single-leader (multi-leader rejected: conflicts on money). Preferences: multi-leader (single-leader rejected: EU writes would stop during a link loss). Readings: leaderless (single-leader rejected: one leader limits write throughput and stops writes during failover).',
  },
  failureModes: [
    {
      title: 'Silent overwrite in a multi-leader store',
      symptom: 'Users report "my change disappeared". Balances or counters do not match the event log. No service logs an error.',
      signals:
        'The DynamoDB `ReplicationLatency` metric rose at the same time, or the inter-region link had errors. Support tickets cluster in that time window. The lost changes are all on keys that both Regions wrote.',
      fix: 'Give each key one home region for writes, or move invariants such as balances to a strongly consistent store. Add a reconciliation job that compares the ledger with the balances.',
    },
    {
      title: 'Writes stop with the single leader',
      symptom: 'All writes fail for 1–2 minutes while reads continue. A service in another region cannot write while the link is down.',
      signals:
        'Logs show `ERROR:  cannot execute INSERT in a read-only transaction` when a service connects to a follower. Other logs show connection errors to the writer endpoint until the failover ends.',
      fix: 'Automate failover with fencing (lesson 19.8). Services use only the writer endpoint for writes. The design states the expected write stop in seconds.',
    },
    {
      title: 'Partial write in a leaderless store',
      symptom: 'A client gets a write error and retries. Later, reads sometimes return the value from the "failed" write.',
      signals:
        'The service logs the driver error `ResponseError: Operation timed out - received only 1 responses.` The error has code 4352 (write timeout), `received: 1`, and `blockFor: 2`.',
      fix: 'Treat the timeout as an unknown outcome. Make the write idempotent with a client-chosen key, so a retry writes the same row and does not create a second one.',
    },
  ],
  drill: {
    id: '19.1.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt:
      'An agent wrote the storage section of the wallet design and the debit function. The service runs in `us-east-1` and `eu-west-1`, and Route 53 latency routing sends each user to the nearest Region. Mark the lines with defects.',
    artifact: {
      title: 'wallet/DESIGN.md (excerpt) and wallet/debit.ts',
      language: 'ts',
      lines: [
        '// DESIGN.md, section 4: storage (agent draft)',
        '// - Table `wallets`: DynamoDB global table (version 2019.11.21) in us-east-1 and eu-west-1.',
        '// - Mode: multi-Region eventual consistency (MREC), the default.',
        "// - Each Region's API writes to its local replica for low latency and write availability.",
        '// - The debit condition stops overdrafts in both Regions, so a balance never goes below zero.',
        '// - A Region failure loses no data: every write exists in both Regions.',
        '// - Table `catalog`: same global table setup. The admin tool writes it in us-east-1 only;',
        '//   EU readers accept a product change that shows up to a few seconds late.',
        '',
        "import { DynamoDBClient } from '@aws-sdk/client-dynamodb';",
        "import { DynamoDBDocumentClient, UpdateCommand } from '@aws-sdk/lib-dynamodb';",
        '',
        'const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({ region: process.env.AWS_REGION }));',
        '',
        'export async function debit(walletId: string, amountCents: number, requestId: string) {',
        '  return ddb.send(new UpdateCommand({',
        "    TableName: 'wallets',",
        '    Key: { pk: `WALLET#${walletId}` },',
        "    UpdateExpression: 'SET balance = balance - :amt, lastRequestId = :rid',",
        "    ConditionExpression: 'balance >= :amt AND (attribute_not_exists(lastRequestId) OR lastRequestId <> :rid)',",
        "    ExpressionAttributeValues: { ':amt': amountCents, ':rid': requestId },",
        '  }));',
        '}',
      ],
    },
    defects: [
      {
        lines: [5, 20],
        title: 'The overdraft guard runs only in the local Region',
        why: 'In MREC, the condition reads the local copy only. Two debits in two Regions inside the replication window both pass. Last writer wins then keeps one item version, so one debit disappears and the money is gone with no error.',
        fix: 'Give each wallet a home Region and send all its debits there. Or move balances to a strongly consistent store, such as MRSC global tables. Reconcile balances against the ledger each hour.',
      },
      {
        lines: [6],
        title: 'The note claims no data loss at a Region failure',
        why: 'MREC replication is asynchronous, usually under a second. A write that the failed Region acknowledged but did not yet replicate is missing in the other Region. If the Region does not return, that write is lost.',
        fix: 'State the loss: "writes acknowledged in the last seconds before a Region loss can be missing". Use a synchronous store for data that cannot be lost, and alert on `ReplicationLatency`.',
      },
    ],
    decoys: [
      {
        lines: [7, 8],
        why: 'One writer Region means no write conflicts on the catalog, and the note states the stale window. Multi-leader replication is a correct choice for this data.',
      },
      {
        lines: [13],
        why: 'The client uses the Region of the host. Writing to the local replica is the normal use of a global table. The defect is the data that uses it, not this line.',
      },
      {
        lines: [19],
        why: 'The `SET balance = balance - :amt` update is atomic inside one Region, so two debits in the same Region cannot interleave. The loss happens only across Regions.',
      },
    ],
    explanation:
      'The two defects interact. Latency routing sends one user to two Regions, the local condition lets both debits pass, and asynchronous replication with last writer wins drops one. The note then hides the loss with a false durability claim. The catalog uses the same setup correctly, because only one Region writes it.',
  },
  retrieval: [
    {
      id: '19.1.r1',
      type: 'match',
      exercise: 'label',
      proofs: ['a'],
      prompt: 'Match each store to its replication model.',
      pairs: [
        { id: 'a', left: 'PostgreSQL streaming replication', right: 'Single-leader: one primary streams WAL to read-only standbys' },
        { id: 'b', left: 'Aurora', right: 'Single-leader: one writer instance on a shared storage volume' },
        { id: 'c', left: 'A Kafka partition', right: 'Single-leader per partition: followers fetch the leader log' },
        { id: 'd', left: 'DynamoDB global tables (MREC)', right: 'Multi-leader: each Region accepts writes, last writer wins' },
        { id: 'e', left: 'Apache Cassandra', right: 'Leaderless: a coordinator writes to N replicas and waits for W' },
      ],
      explanation:
        'The model decides what happens to writes during a loss. Single-leader stores stop writes until failover. Multi-leader and leaderless stores keep writing and resolve conflicts later.',
    },
    {
      id: '19.1.r2',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c'],
      justify: true,
      prompt:
        'A ticket service sells numbered seats for concerts. Buyers are in the US and in Europe. The service must never sell one seat twice. A write stop of 60 s during a rare failover is acceptable. Which replication model do you select for the seat table?',
      options: [
        {
          id: 'a',
          text: 'Single-leader: one primary in one region, with a synchronous standby in a second zone. EU buyers pay a cross-region round trip on each reservation.',
          correct: true,
          why: 'One leader orders all reservations, so a conditional write or a unique constraint stops a double sale. The extra 70–80 ms for EU buyers and the failover pause are the accepted costs.',
        },
        {
          id: 'b',
          text: 'Multi-leader with global tables in both Regions, and a condition `attribute_not_exists(buyerId)` on each seat.',
          correct: false,
          why: 'The condition runs only in the local Region. Two buyers in two Regions can both pass it inside the replication window, and last writer wins keeps one of them. The seat is sold twice.',
        },
        {
          id: 'c',
          text: 'Leaderless with `QUORUM` writes, because a quorum stops two writers.',
          correct: false,
          why: 'A quorum gives read-write overlap, not mutual exclusion. Two concurrent writes to one seat both succeed, and the timestamp picks a winner. Cassandra needs lightweight transactions (Paxos) for a check-and-set.',
        },
        {
          id: 'd',
          text: 'Multi-leader, with a nightly job that finds double sales and refunds one buyer.',
          correct: false,
          why: 'This accepts the defect and moves it to customers. Refunds after a concert sale cost money and trust, and the requirement says "never".',
        },
      ],
      explanation:
        'Data with a uniqueness rule needs one place that decides. A single leader, a home region per key, or a consensus-backed store gives it. A multi-leader store cannot.',
    },
    {
      id: '19.1.r3',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'A Cassandra table has 3 replicas per key. A client writes with consistency `QUORUM`. One replica is down, and a second replica is slow, so the write times out with one acknowledgment. The client logs an error and does not retry. What can a read at `ONE` return a minute later?',
      options: [
        {
          id: 'a',
          text: 'Either the old value or the new value, depending on which replica answers.',
          correct: true,
          why: 'The replica that acknowledged keeps the new value. Nothing rolls it back. A read at `ONE` asks one replica, so the answer depends on which replica it asks.',
        },
        {
          id: 'b',
          text: 'Only the old value, because the write failed.',
          correct: false,
          why: 'A failed leaderless write is not rolled back. "Failed" means only that fewer than W replicas confirmed it in time.',
        },
        {
          id: 'c',
          text: 'Only the new value, because the slow replica finishes the write later.',
          correct: false,
          why: 'The slow replica may apply it, but the down replica does not have it. A read at `ONE` that reaches a replica without the write returns the old value.',
        },
        {
          id: 'd',
          text: 'An error, because the key is in a failed state.',
          correct: false,
          why: 'Cassandra has no failed state per key. Each replica answers with what it stores.',
        },
      ],
      explanation:
        'In a leaderless store, a write error is an unknown outcome. Design writes to be idempotent, and retry them with the same key and value.',
    },
    {
      id: '19.1.r4',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a', 'c'],
      prompt:
        'Which statement about write availability during the loss of one region is correct for a two-region deployment?',
      options: [
        {
          id: 'a',
          text: 'Multi-leader keeps writes in the surviving region and can lose the writes that the lost region did not replicate.',
          correct: true,
          why: 'Each region commits locally and replicates later. The surviving region continues, and the lag window of the lost region is missing.',
        },
        {
          id: 'b',
          text: 'Single-leader keeps writes in both regions, because the follower takes writes when the leader is far away.',
          correct: false,
          why: 'A follower never takes writes. Clients that cannot reach the leader cannot write until a failover promotes a follower.',
        },
        {
          id: 'c',
          text: 'Multi-leader loses no data, because each write is stored in two regions.',
          correct: false,
          why: 'The second copy arrives asynchronously. A write is in two regions only after replication completes.',
        },
        {
          id: 'd',
          text: 'All three models stop writes until an operator acts.',
          correct: false,
          why: 'Multi-leader and leaderless models continue without an operator. Only single-leader needs a promotion.',
        },
      ],
      explanation:
        'Write availability and conflict risk come together. A model that keeps writing on both sides of a break must handle conflicts and the unreplicated window.',
    },
    {
      id: '19.1.r5',
      type: 'choice',
      exercise: 'recall',
      proofs: ['b'],
      prompt: 'A design uses DynamoDB global tables (MREC) and claims "our `TransactWriteItems` keeps the transfer between two accounts atomic everywhere". What is correct?',
      options: [
        {
          id: 'a',
          text: 'The transaction is atomic only in the Region that runs it. Other Regions receive its changes later, and a concurrent write there can conflict with them.',
          correct: true,
          why: 'AWS states that MREC transactions and conditions apply in the Region of the request. Replication to other Regions is asynchronous and resolves per item by last writer wins.',
        },
        {
          id: 'b',
          text: 'The claim is correct: global tables replicate transactions as one unit with a global lock.',
          correct: false,
          why: 'MREC has no global lock. Each item replicates on its own, so another Region can see part of a transaction for a short time.',
        },
        {
          id: 'c',
          text: 'Transactions are not supported on global tables at all.',
          correct: false,
          why: 'They are supported. The scope of their guarantee is the local Region.',
        },
      ],
      explanation:
        'Check the scope of every guarantee in a multi-leader store. A guarantee that holds in one Region does not hold across Regions.',
    },
  ],
  checklist: [
    'The design names the replication model of each store.',
    'For a multi-leader store, the design lists the keys that two regions can write at the same time, and the rule that resolves each conflict.',
    'For a single-leader store, the design states what happens to writes during a leader loss, and for how many seconds.',
    'No money, stock, or uniqueness rule depends on a condition check in a multi-leader store.',
    'The design states which acknowledged writes a region loss can lose.',
  ],
  glossary: [
    'replication',
    'data-replica',
    'single-leader-replication',
    'multi-leader-replication',
    'leaderless-replication',
    'coordinator-node',
    'write-conflict',
    'active-active',
    'home-region',
  ],
};
