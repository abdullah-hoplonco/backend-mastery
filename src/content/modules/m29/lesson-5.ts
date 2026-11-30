import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'event-sourcing',
    term: 'Event sourcing',
    definition:
      'A design where the source of truth is the ordered list of events of each entity, not its current row. The current state is the result of all its events.',
  },
  {
    id: 'event-store',
    term: 'Event store',
    definition:
      'The database that holds the event streams and rejects an append with a stale expected version. It can be a product such as KurrentDB, or a table with a unique stream version.',
    aws: 'No managed event store: PostgreSQL (Aurora) or DynamoDB with a unique stream version',
    gcp: 'Same pattern on Cloud SQL, AlloyDB, or Spanner',
    azure: 'Same pattern on Cosmos DB or Azure Database for PostgreSQL',
  },
  {
    id: 'es-stream',
    term: 'Stream (event sourcing)',
    definition:
      'The ordered events of one aggregate, such as all events of wallet 17. Each event has a version: 1, 2, 3, and so on, with no gaps.',
  },
  {
    id: 'es-aggregate',
    term: 'Aggregate (event sourcing)',
    definition:
      'The unit of consistency that one stream holds, such as one wallet. A command changes one aggregate, and its rules are checked against that aggregate only.',
  },
  {
    id: 'expected-version',
    term: 'Expected version',
    definition:
      'The stream version that a writer read before it decided. The store appends only if the stream is still at that version; otherwise it rejects the append. This is optimistic concurrency for streams.',
  },
  {
    id: 'es-snapshot',
    term: 'Snapshot (event sourcing)',
    definition:
      'A saved state of an aggregate at one version. Loading starts from the snapshot and replays only later events. It is a cache: the system can rebuild it from events.',
  },
  {
    id: 'cqrs',
    term: 'CQRS',
    definition:
      'Command Query Responsibility Segregation: separate models for writes and for reads. Commands change the write model; queries read read models built for each query shape.',
  },
  {
    id: 'write-model',
    term: 'Write model',
    definition: 'The model that commands change and that checks the business rules. In event sourcing, it is the event store.',
  },
  {
    id: 'read-model',
    term: 'Read model',
    definition:
      'A store shaped for one kind of query, such as balances by wallet or history by day. A projection builds it from events, so it is behind the write model by the projection lag.',
  },
  {
    id: 'projection',
    term: 'Projection',
    definition: 'The logic that turns a sequence of events into a read model. A change of the logic needs a replay of the events.',
  },
  {
    id: 'projector',
    term: 'Projector',
    definition:
      'The process that runs a projection: it reads events in order, updates the read model, and saves its position. One projector per partition can run in parallel.',
  },
  {
    id: 'projection-lag',
    term: 'Projection lag',
    definition:
      'The time between an append and its effect in the read model. Lag = backlog ÷ projector throughput. Users who read the read model see old data during the lag.',
  },
  {
    id: 'projection-rebuild',
    term: 'Rebuild (projection)',
    definition:
      'A replay of all events into a new read model, after a bug fix or a new query shape. Its time is set by the event count and the slowest of projector rate and read-store write rate.',
  },
  {
    id: 'kurrentdb',
    term: 'KurrentDB',
    definition:
      'A database built for event sourcing, formerly EventStoreDB. It stores streams, checks the expected version on append, and supports subscriptions for projectors.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd29-5-event-store',
    title: 'Append with an expected version',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'ha', kind: 'process', label: 'handler A', sub: 'withdraw 80', col: 0, row: 0 },
      { id: 'hb', kind: 'process', label: 'handler B', sub: 'withdraw 50', col: 0, row: 1 },
      { id: 'st', kind: 'datastore', label: 'event store', sub: 'wallet-17', col: 1, row: 0 },
      { id: 'n', kind: 'note', label: 'stream v41', sub: 'balance 100', col: 2, row: 0 },
    ],
    edges: [
      { id: 'a-st', from: 'ha', to: 'st', kind: 'sync', label: 'expected 41' },
      { id: 'b-st', from: 'hb', to: 'st', kind: 'sync', label: 'expected 41', labelSide: 'b' },
    ],
    steps: [
      { caption: 'Both handlers load stream `wallet-17` at version 41. Each one sees a balance of 100 and decides that its withdrawal is allowed.', active: ['ha', 'hb', 'st', 'n'] },
      { caption: 'Handler A appends `Withdrawn 80` with expected version 41. The stream is at 41, so the store accepts it as version 42.', active: ['ha', 'st', 'a-st'], packet: 'a-st' },
      { caption: 'Handler B appends `Withdrawn 50` with expected version 41. The stream is now at 42, so the store rejects it with a conflict.', active: ['hb', 'st', 'b-st'], failed: ['b-st'], packet: 'b-st' },
      { caption: 'Handler B loads the stream again, sees a balance of 20, and rejects the withdrawal. The rule holds with no lock.', active: ['hb', 'st'] },
    ],
  },
  {
    id: 'd29-5-cqrs',
    title: 'CQRS with projections',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'cmd', kind: 'service', label: 'command handler', col: 1, row: 0 },
      { id: 'cl', kind: 'client', label: 'wallet client', col: 0, row: 1 },
      { id: 'es', kind: 'datastore', label: 'event store', sub: 'write model', col: 2, row: 0 },
      { id: 'pj', kind: 'process', label: 'projectors', sub: 'per partition', col: 3, row: 0 },
      { id: 'rm1', kind: 'datastore', label: 'balances', sub: 'read model', col: 3, row: 1 },
      { id: 'qh', kind: 'service', label: 'query handler', col: 1, row: 2 },
      { id: 'rm2', kind: 'datastore', label: 'history', sub: 'read model', col: 2, row: 2 },
    ],
    edges: [
      { id: 'c-cmd', from: 'cl', to: 'cmd', kind: 'sync', label: 'command' },
      { id: 'cmd-es', from: 'cmd', to: 'es', kind: 'sync', label: 'append' },
      { id: 'es-pj', from: 'es', to: 'pj', kind: 'async', label: 'events' },
      { id: 'pj-r1', from: 'pj', to: 'rm1', kind: 'sync' },
      { id: 'pj-r2', from: 'pj', to: 'rm2', kind: 'sync' },
      { id: 'c-q', from: 'cl', to: 'qh', kind: 'sync', label: 'query' },
      { id: 'q-r1', from: 'qh', to: 'rm1', kind: 'sync' },
      { id: 'q-r2', from: 'qh', to: 'rm2', kind: 'sync' },
    ],
  },
  {
    id: 'd29-5-projection-lag',
    title: 'Read-model lag after a write',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'u', kind: 'client', label: 'user', col: 0, row: 0 },
      { id: 'api', kind: 'service', label: 'wallet API', col: 1, row: 0 },
      { id: 'es', kind: 'datastore', label: 'event store', sub: 'position 9,001', col: 2, row: 0 },
      { id: 'pj', kind: 'process', label: 'projector', col: 2, row: 1 },
      { id: 'rm', kind: 'datastore', label: 'balances', sub: 'at 8,700', col: 1, row: 1 },
    ],
    edges: [
      { id: 'u-api', from: 'u', to: 'api', kind: 'sync' },
      { id: 'api-es', from: 'api', to: 'es', kind: 'sync', label: 'append' },
      { id: 'es-pj', from: 'es', to: 'pj', kind: 'async' },
      { id: 'pj-rm', from: 'pj', to: 'rm', kind: 'sync' },
      { id: 'api-rm', from: 'api', to: 'rm', kind: 'sync', label: 'read' },
    ],
    steps: [
      { caption: 'The payment appends at global position 9,001. The API returns 201 to the user.', active: ['u', 'api', 'es', 'u-api', 'api-es'], packet: 'api-es' },
      { caption: 'The projector has applied events up to position 8,700. It is 301 events behind.', active: ['es', 'pj', 'rm', 'es-pj', 'pj-rm'] },
      { caption: 'The user reads the balance at once. The read model does not have the payment yet, so the user sees the old balance.', active: ['u', 'api', 'rm', 'api-rm'], failed: ['api-rm'], packet: 'api-rm' },
      { caption: 'Fix: the API waits until the read model reaches position 9,001, with a short limit, or returns the new balance in the command response.', active: ['api', 'rm', 'api-rm'] },
    ],
  },
  {
    id: 'd29-5-rebuild',
    title: 'Rebuild beside the old read model',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'es', kind: 'datastore', label: 'event store', sub: '2 billion events', col: 0, row: 0 },
      { id: 'pj', kind: 'process', label: '16 projectors', sub: '20k events/s each', col: 1, row: 0 },
      { id: 'nrm', kind: 'datastore', label: 'balances_v2', sub: '50k rows/s max', col: 2, row: 0 },
      { id: 'n', kind: 'note', label: 'min(320k, 50k)', sub: '= 50k rows/s', col: 0, row: 1 },
      { id: 'q', kind: 'service', label: 'query handler', col: 1, row: 1 },
      { id: 'orm', kind: 'datastore', label: 'balances_v1', sub: 'still serves', col: 2, row: 1 },
    ],
    edges: [
      { id: 'es-pj', from: 'es', to: 'pj', kind: 'async', label: 'replay' },
      { id: 'pj-n', from: 'pj', to: 'nrm', kind: 'sync', label: 'write' },
      { id: 'q-o', from: 'q', to: 'orm', kind: 'sync', label: 'read' },
    ],
  },
];

export const lesson: Lesson = {
  id: '29.5',
  title: 'Event sourcing and CQRS',
  minutes: 25,
  objectives: [
    'Decide if event sourcing fits a domain, and estimate the projection rebuild time and the read-model lag that users see.',
    'Find a missing expected-version check on an event append.',
    'State how CQRS works with and without event sourcing.',
  ],
  pretest: [
    {
      id: '29.5.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'Two handlers load wallet 17 at version 41 with a balance of 100. Each appends a withdrawal of 80 as version 42. The events table has no unique key on `(stream_id, version)`. What is the result?',
      options: [
        {
          id: 'a',
          text: 'Both events are stored as version 42, and the wallet balance becomes −60.',
          correct: true,
          why: 'Nothing rejects the second append. Both handlers decided from the same old state, so the rule "no negative balance" breaks.',
        },
        {
          id: 'b',
          text: 'The second insert fails, because version 42 already exists.',
          correct: false,
          why: 'Only a unique constraint or a conditional write makes the store reject it. Without one, both rows insert.',
        },
        {
          id: 'c',
          text: 'PostgreSQL serializes the two inserts, so the second handler sees the first event.',
          correct: false,
          why: 'Row locks do not apply to new rows with different primary keys. Each handler decided before it inserted.',
        },
        {
          id: 'd',
          text: 'The projection detects the duplicate version and fixes the balance.',
          correct: false,
          why: 'A projection reads events; it does not decide which event is valid. The source of truth already holds both.',
        },
      ],
      explanation:
        'Event sourcing needs an expected-version check on every append. The store must reject the second writer, and the handler retries with fresh state.',
    },
    {
      id: '29.5.p2',
      type: 'choice',
      exercise: 'recall',
      prompt: 'Does CQRS need event sourcing?',
      options: [
        {
          id: 'a',
          text: 'No. A normal database with an outbox or CDC can feed the read models.',
          correct: true,
          why: 'CQRS only separates the write model from the read models. Any reliable change feed can build the read models.',
        },
        {
          id: 'b',
          text: 'Yes. Read models can only be built from an event store.',
          correct: false,
          why: 'A CDC stream from PostgreSQL or an outbox table is also a change feed. Many CQRS systems use it.',
        },
        {
          id: 'c',
          text: 'Yes, because CQRS needs a full audit trail.',
          correct: false,
          why: 'An audit trail is a reason for event sourcing, not a requirement of CQRS.',
        },
        {
          id: 'd',
          text: 'No, because CQRS means only a read replica of the database.',
          correct: false,
          why: 'A replica has the same shape as the primary. CQRS read models have different shapes for each query.',
        },
      ],
      explanation: 'Event sourcing and CQRS are separate choices. Event sourcing usually needs CQRS, but CQRS does not need event sourcing.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'An agent proposes event sourcing for `wallet` and for `product-catalog`. `wallet` holds balances, with 300 events/s on average and 3,000 at peak. `product-catalog` is plain create, update, and delete.',
    },
    {
      kind: 'p',
      text: 'The current `wallet` store has 2 billion events. A projection bug needs a full rebuild. In a batched rebuild, one projector does 20,000 events/s, and the read store accepts 50,000 rows/s. In live mode, the projector writes one event per transaction and does 2,500 events/s.',
    },
  ],
  segments: [
    {
      id: '29.5.s1',
      heading: 'The event store is the source of truth',
      blocks: [
        {
          kind: 'p',
          text: 'In {{term:event-sourcing}}, each {{term:es-aggregate|aggregate}}, such as one wallet, has an {{term:es-stream|event stream}}. Its state is the result of all its events in order. The {{term:event-store}} is the source of truth.',
        },
        {
          kind: 'p',
          text: 'An append gives the {{term:expected-version}}. The store rejects it if another append came first. A {{term:es-snapshot|snapshot}} makes the load of a long stream fast. Products such as {{term:kurrentdb}} check the version for you; a PostgreSQL table needs `UNIQUE (stream_id, version)`.',
        },
        { kind: 'diagram', diagramId: 'd29-5-event-store', caption: 'Step through two concurrent withdrawals. The version check rejects the second.' },
        {
          kind: 'table',
          head: ['Event sourcing fits', 'Event sourcing does not fit'],
          rows: [
            ['A ledger that needs a full audit trail', 'Plain create, update, delete data'],
            ['Questions about past states: "balance on 1 March"', 'Data that is only read as its current state'],
            ['Many read shapes from one write stream', 'One read shape that a table already serves'],
          ],
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'Costs that you accept: storage that only grows, event versions that you support for life (12.9), and hard deletion of personal data in events (30.6).',
        },
      ],
    },
    {
      id: '29.5.s2',
      heading: 'CQRS: separate write and read models',
      blocks: [
        {
          kind: 'p',
          text: '{{term:cqrs|CQRS}} separates the {{term:write-model}} from the {{term:read-model|read models}}. Commands change the write model. A {{term:projection}} reads events and writes a read model for each query shape. A {{term:projector}} runs it.',
        },
        { kind: 'diagram', diagramId: 'd29-5-cqrs', caption: 'Commands go to the event store. Queries read the read models.' },
        {
          kind: 'p',
          text: 'CQRS does not need event sourcing. A normal database with an outbox or CDC can feed the read models (12.7, 23.6). For `product-catalog`, CDC from the products table into a search index is CQRS with no event store.',
        },
      ],
    },
    {
      id: '29.5.s3',
      heading: 'Read-model lag',
      blocks: [
        {
          kind: 'p',
          text: 'Projections run asynchronously. {{term:projection-lag|Projection lag}} = backlog ÷ projector throughput (12.8). A user who writes and then reads the read model can see old data (19.3).',
        },
        { kind: 'diagram', diagramId: 'd29-5-projection-lag', caption: 'Step through: the write, the lag, the stale read, and the fix.' },
        {
          kind: 'list',
          items: [
            'Return the new state in the command response.',
            'Read the write model for the user\'s own recent writes.',
            'Wait until the read model reaches the position of the write, with a time limit (the same idea as the LSN wait in 23.1).',
          ],
        },
        {
          kind: 'ask',
          question: 'At peak, 3,000 events/s arrive and the projector does 2,500/s. What happens to the lag during a 10-minute peak?',
          answer:
            'The backlog grows by 500 events/s, so it reaches 300,000 after 600 s. At 2,500 events/s, that backlog is 120 s of lag. The lag keeps growing until the peak ends.',
        },
      ],
    },
    {
      id: '29.5.s4',
      heading: 'Rebuild cost',
      blocks: [
        {
          kind: 'p',
          text: 'A fix in a projection needs a {{term:projection-rebuild|rebuild}}: a replay of all events. Rebuild time = events ÷ the lowest of two rates. The first is projector rate × parallel partitions. The second is the read-store write rate.',
        },
        { kind: 'diagram', diagramId: 'd29-5-rebuild', caption: 'The read store, not the projectors, sets the rate here.' },
        {
          kind: 'p',
          text: 'Build the new read model beside the old one. Switch the queries when the new one is caught up and checked. The old model keeps serving, with its known bug, during the rebuild.',
        },
      ],
    },
  ],
  worked: {
    title: 'Decide event sourcing and estimate rebuild and lag',
    problem: [
      {
        kind: 'p',
        text: 'Use the scenario numbers. The event store has 16 partitions. A sale peak lasts 10 minutes at 3,000 events/s.',
      },
    ],
    steps: [
      {
        text: 'One projector: 2,000,000,000 ÷ 20,000/s = 100,000 s ≈ 28 hours.',
        fade: 0,
      },
      {
        text: 'Sixteen partitions give 320,000 events/s, but the read store accepts 50,000 rows/s. So 2,000,000,000 ÷ 50,000 = 40,000 s ≈ 11 hours.',
        fade: 1,
      },
      {
        text: 'Peak backlog: 3,000 arrive and 2,500 are applied each second. The backlog grows 500/s × 600 s = 300,000 events.',
        fade: 0,
      },
      {
        text: 'Lag at the end of the peak: 300,000 ÷ 2,500/s = 120 s. A user can wait two minutes to see a payment in the balance.',
        fade: 1,
      },
      {
        text: 'Decide: `wallet` yes, because it is a ledger with audit and past balances, plus a read-your-writes path for the balance. `product-catalog` no: CRUD with CDC to a search read model.',
        fade: 2,
      },
    ],
    result:
      'Event sourcing for `wallet` only. The runbook states 11 hours for a full rebuild, and the balance API has a read-your-writes path for the 120 s peak lag.',
  },
  failureModes: [
    {
      title: 'Concurrent append with no version check',
      symptom: 'Some wallets show a negative balance, although the rules forbid it.',
      signals:
        'Two `Withdrawn` events with `version = 42` in stream `wallet-17`. No `duplicate key value violates unique constraint` errors appear in the logs.',
      fix: 'Add `UNIQUE (stream_id, version)` or a conditional write. Retry the command with fresh state on a conflict.',
    },
    {
      title: 'Read-model lag at peak',
      symptom: 'During a sale, users say "payment done, balance unchanged".',
      signals:
        '`projection_lag_seconds` rises from 1 to 120 during the sale. Consumer lag on the wallet topic grows by about 500 messages/s.',
      fix: 'More partitions and projectors, and batched writes. Add the read-your-writes path for the user\'s own balance.',
    },
    {
      title: 'Rebuild longer than the incident limit',
      symptom: 'A wrong read model serves users for 28 hours after the projection fix.',
      signals:
        'The replay runs on one projector at 20,000 events/s. The runbook has no rebuild time.',
      fix: 'Parallel replay by partition into a new read model beside the old one. Measure the rebuild time and write it in the runbook.',
    },
  ],
  drill: {
    id: '29.5.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt:
      'Review the agent design for the event-sourced wallet: the note, the events table, and the projector. Mark the defects. Each defect needs at least two of the parts to see.',
    artifact: {
      title: 'design/wallet-es.md, db/events.sql, projector/balances.ts',
      language: 'ts',
      lines: [
        '# Event-sourced wallet (agent note)',
        '- Source of truth: wallet.events. Each wallet is one stream: wallet-<id>.',
        '- Append: load the stream, decide, insert the new event with version = last + 1.',
        '- Snapshots every 500 events in wallet.snapshots; rebuilt from events if lost.',
        '- An outbox relay publishes events to Kafka topic wallet-events, key = stream_id.',
        '- The projector updates wallet_read.balances. GET /wallets/{id}/balance reads it.',
        '- After a payment, the user sees the new balance at once.',
        '',
        '-- db/events.sql',
        'CREATE TABLE wallet.events (',
        '  event_id   uuid PRIMARY KEY,',
        '  stream_id  text NOT NULL,',
        '  version    integer NOT NULL,',
        '  type       text NOT NULL,',
        '  data       jsonb NOT NULL,',
        '  created_at timestamptz NOT NULL DEFAULT now()',
        ');',
        'CREATE INDEX events_stream_idx ON wallet.events (stream_id, version);',
        '',
        '// projector/balances.ts (kafkajs, autoCommit: false)',
        'await consumer.run({',
        '  eachMessage: async ({ topic, partition, message }) => {',
        '    const e = JSON.parse(message.value!.toString());',
        '    const next = (BigInt(message.offset) + 1n).toString();',
        '    await consumer.commitOffsets([{ topic, partition, offset: next }]);',
        '    await db.query(',
        '      `INSERT INTO wallet_read.balances (wallet_id, balance_cents, version)',
        '       VALUES ($1, $2, $3)',
        '       ON CONFLICT (wallet_id) DO UPDATE',
        '         SET balance_cents = EXCLUDED.balance_cents, version = EXCLUDED.version',
        '         WHERE wallet_read.balances.version < EXCLUDED.version`,',
        '      [e.walletId, e.balanceAfterCents, e.version]);',
        '  },',
        '});',
      ],
    },
    defects: [
      {
        lines: [3, 11, 18],
        title: 'No unique `(stream_id, version)`, so two appends with one version both succeed',
        why: 'The note appends `last + 1` with no check. The primary key is `event_id`, and the stream index is not unique. Two concurrent withdrawals both insert version 42 and break the balance rule.',
        fix: 'Make the index `UNIQUE (stream_id, version)`. On a unique violation, reload the stream and retry the command.',
      },
      {
        lines: [24, 25],
        title: 'The projector commits the offset before it writes the read model',
        why: 'If the process crashes after the commit and before the upsert, the restarted projector starts after that event. The balance misses the event until a full rebuild.',
        fix: 'Write the read model first, then commit the offset. The versioned upsert already makes a replayed event harmless.',
      },
      {
        lines: [6, 7],
        title: 'The note promises the new balance at once, but the balance API reads the projection',
        why: 'The projection is asynchronous. At peak the lag reaches about 120 s, so a user who pays and reads the balance sees the old value.',
        fix: 'Return the new balance in the payment response, or read the user\'s own recent writes from the event stream. State the lag in the note.',
      },
    ],
    decoys: [
      {
        lines: [4],
        why: 'A snapshot is a cache of the stream. It is correct to keep it in a separate table and rebuild it from events.',
      },
      {
        lines: [5],
        why: 'The key `stream_id` puts all events of one wallet in one partition, so the projector sees them in order. This is correct.',
      },
      {
        lines: [29, 30, 31],
        why: 'The upsert writes only newer versions, so a duplicate or replayed event changes nothing. This is correct.',
      },
    ],
    explanation:
      'Each defect crosses two parts. The note says how to append, and the table must enforce it. The projector must save its position after its write. The note\'s promise to users must match what the balance API reads.',
  },
  retrieval: [
    {
      id: '29.5.r1',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c'],
      prompt:
        '`product-catalog` has create, update, and delete of products. Nobody asks for past states. Search needs the products in a search index. The agent proposes event sourcing. What do you decide?',
      options: [
        {
          id: 'a',
          text: 'Reject event sourcing. Keep the products table, and feed the search index by CDC as a read model.',
          correct: true,
          why: 'This gives the read model that search needs, with no event store, no event versions for life, and no rebuild runbook.',
        },
        {
          id: 'b',
          text: 'Accept event sourcing, because it gives an audit trail for free.',
          correct: false,
          why: 'The audit trail is not free: storage grows, events need versions for life, and deletion is hard. Nobody asked for it here.',
        },
        {
          id: 'c',
          text: 'Accept event sourcing, because CQRS needs it.',
          correct: false,
          why: 'CQRS works with CDC or an outbox. The search index is a read model either way.',
        },
        {
          id: 'd',
          text: 'Let search query the products table directly.',
          correct: false,
          why: 'Full-text search on the primary table adds load and gives poor search. The read model exists for this query shape.',
        },
      ],
      explanation: 'Use event sourcing where its costs buy something: an audit trail, past states, or many read shapes. Plain CRUD needs CQRS at most.',
    },
    {
      id: '29.5.r2',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'A projection rebuild must replay 2 billion events. You run 16 projectors in parallel, each at 20,000 events/s. The new read store accepts 50,000 rows/s. How many hours does the rebuild take?',
      unit: 'hours',
      answer: 11,
      tolerance: { kind: 'ratio', factor: 2 },
      steps: [
        'Projector capacity: 16 × 20,000 = 320,000 events/s.',
        'The read store accepts 50,000 rows/s, which is lower, so it sets the rate.',
        '2,000,000,000 ÷ 50,000 = 40,000 s ≈ 11 hours.',
      ],
      explanation:
        'Find the slowest stage. Adding projectors past the read-store limit does not make the rebuild faster.',
    },
    {
      id: '29.5.r3',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d', 'a'],
      prompt:
        'During a 10-minute peak, 3,000 events/s arrive. The live projector applies 2,500 events/s. The backlog starts at zero. What is the projection lag at the end of the peak, in seconds?',
      unit: 's',
      answer: 120,
      tolerance: { kind: 'ratio', factor: 2 },
      steps: [
        'The backlog grows by 3,000 − 2,500 = 500 events/s.',
        'After 600 s: 500 × 600 = 300,000 events.',
        'Lag = backlog ÷ throughput = 300,000 ÷ 2,500 = 120 s.',
      ],
      explanation:
        'Lag grows during the whole peak when arrivals exceed throughput. The design must state this number and the path for users who read their own writes.',
    },
    {
      id: '29.5.r4',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'The payment API appends an event and returns 201. The app then calls `GET /balance`, which reads the projected read model. The projection lag is 2 s. What does the user see, and what is the best fix?',
      options: [
        {
          id: 'a',
          text: 'The old balance. Return the new balance in the payment response, or wait for the read model to reach the write position with a short limit.',
          correct: true,
          why: 'Both give read-your-writes for the user who wrote. Other users can still read the lagging read model.',
        },
        {
          id: 'b',
          text: 'The new balance, because the append completed before the 201.',
          correct: false,
          why: 'The append updates the event store. The read model gets the event only after the projector runs.',
        },
        {
          id: 'c',
          text: 'The old balance. Make the projector synchronous inside the payment request.',
          correct: false,
          why: 'It adds the read-model write to every payment and couples the write path to every read store. A read-model failure then fails payments.',
        },
        {
          id: 'd',
          text: 'An error, because the read model is locked during the update.',
          correct: false,
          why: 'Reads in PostgreSQL do not wait for writers under MVCC. The read returns the last committed row.',
        },
      ],
      explanation: 'Read-model lag is normal. Design the read-your-writes path for the user who wrote.',
    },
    {
      id: '29.5.r5',
      type: 'choice',
      exercise: 'recall',
      proofs: ['b'],
      prompt: 'A reviewer finds a `wallet.snapshots` table that holds the state of each wallet every 500 events. What is correct about it?',
      options: [
        {
          id: 'a',
          text: 'It is a cache of the streams. Loss of the table costs only load time, because the system rebuilds it from events.',
          correct: true,
          why: 'The events stay the source of truth. A snapshot only shortens the replay when a stream loads.',
        },
        {
          id: 'b',
          text: 'It is a second source of truth and must be backed up with the events.',
          correct: false,
          why: 'If a snapshot and the events disagree, the events win. The snapshot can be thrown away.',
        },
        {
          id: 'c',
          text: 'It replaces old events, so the system can delete them.',
          correct: false,
          why: 'Deleting events loses the audit trail and past states, which are the reasons for event sourcing.',
        },
        {
          id: 'd',
          text: 'It must be written in the same transaction as every event.',
          correct: false,
          why: 'A snapshot can be written later and asynchronously. A missing snapshot only means a longer replay.',
        },
      ],
      explanation: 'Know which data is the source of truth and which is derived. Derived data can be rebuilt, at a known cost in time.',
    },
  ],
  checklist: [
    'The domain needs an audit trail, past states, or many read shapes. If not, event sourcing is rejected.',
    'Every append gives an expected version, and the store enforces it with a unique key or a condition.',
    'The projector saves its position only after the read-model write.',
    'The design states the read-model lag at peak, and the read-your-writes path for the user who wrote.',
    'The runbook gives the rebuild time from the event count, the partitions, and the read-store write rate.',
  ],
  glossary: [
    'event-sourcing',
    'event-store',
    'es-stream',
    'es-aggregate',
    'expected-version',
    'es-snapshot',
    'cqrs',
    'write-model',
    'read-model',
    'projection',
    'projector',
    'projection-lag',
    'projection-rebuild',
    'kurrentdb',
  ],
};
