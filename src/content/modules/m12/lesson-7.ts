import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'dual-write',
    term: 'Dual write',
    definition:
      'Code that writes to two systems, such as a database and a broker, with no shared transaction. A crash or an error between the two writes leaves them inconsistent.',
  },
  {
    id: 'phantom-event',
    term: 'Phantom event',
    definition:
      'A published event for a change that never committed. Consumers act on data that does not exist, for example a shipment for an order that rolled back.',
  },
  {
    id: 'transactional-outbox',
    term: 'Transactional outbox',
    definition:
      'A pattern that inserts the event as a row in an outbox table, in the same database transaction as the business write. A separate relay publishes the row later.',
  },
  {
    id: 'outbox-relay',
    term: 'Outbox relay',
    definition:
      'The process that reads unpublished outbox rows, publishes them, waits for the broker ack, and marks them published. It delivers at least once.',
  },
  {
    id: 'relay-lag',
    term: 'Relay lag',
    definition:
      'The age of the oldest unpublished outbox row. It shows how late events reach the broker, and it grows without limit when the relay stops.',
  },
  {
    id: 'change-data-capture',
    term: 'Change data capture (CDC)',
    definition:
      'Reading committed changes from the database write-ahead log and publishing them as events. Debezium is a common tool. Lesson 23.6 covers it in full.',
    aws: 'AWS DMS change data capture; MSK Connect with Debezium',
    gcp: 'Datastream',
    azure: 'Azure SQL change data capture; Event Hubs with Debezium',
  },
  {
    id: 'listen-to-yourself',
    term: 'Listen to yourself',
    definition:
      'A pattern where a service publishes an event first, and its own consumer of that event writes the database. Reads of the service see the change late.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd12-7-dual-write',
    title: 'Two writes, two failure points',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'svc', kind: 'service', label: 'orders', sub: 'POST /orders', col: 1, row: 0 },
      { id: 'db', kind: 'datastore', label: 'PostgreSQL', sub: 'orders', col: 0, row: 1 },
      { id: 'brk', kind: 'queue', label: 'order.placed', sub: 'broker', col: 2, row: 1 },
      { id: 'wh', kind: 'service', label: 'warehouse', col: 2, row: 0 },
    ],
    edges: [
      { id: 'commit', from: 'svc', to: 'db', kind: 'sync', label: 'COMMIT' },
      { id: 'pub', from: 'svc', to: 'brk', kind: 'async', label: 'publish' },
      { id: 'cons', from: 'brk', to: 'wh', kind: 'async', label: 'consume' },
    ],
    steps: [
      { caption: 'Commit, then publish. The order commits.', active: ['svc', 'db', 'commit'], packet: 'commit' },
      {
        caption: 'The broker is down, or the pod dies. The publish never happens. The order exists, and the warehouse never ships it: a lost event.',
        active: ['svc', 'brk', 'pub'],
        failed: ['pub'],
      },
      { caption: 'Publish, then commit. The event goes out first, and the warehouse starts to pick the order.', active: ['svc', 'brk', 'wh', 'pub', 'cons'], packet: 'cons' },
      {
        caption: 'The commit fails on a constraint. The warehouse ships an order that does not exist: a phantom event.',
        active: ['svc', 'db', 'commit', 'wh'],
        failed: ['commit', 'wh'],
      },
    ],
  },
  {
    id: 'd12-7-outbox',
    title: 'Transactional outbox and relay',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'svc', kind: 'service', label: 'orders', col: 0, row: 0 },
      { id: 'orders', kind: 'datastore', label: 'orders table', col: 1, row: 0 },
      { id: 'outbox', kind: 'datastore', label: 'outbox table', sub: 'published_at', col: 1, row: 1 },
      { id: 'relay', kind: 'process', label: 'relay', sub: 'one replica', col: 2, row: 1 },
      { id: 'brk', kind: 'queue', label: 'order.placed', col: 3, row: 1 },
    ],
    edges: [
      { id: 'w1', from: 'svc', to: 'orders', kind: 'sync', label: 'INSERT order' },
      { id: 'w2', from: 'svc', to: 'outbox', kind: 'sync', label: 'INSERT event' },
      { id: 'poll', from: 'relay', to: 'outbox', kind: 'sync', label: 'read, mark' },
      { id: 'pub', from: 'relay', to: 'brk', kind: 'async', label: 'acks=all' },
    ],
    groups: [{ id: 'tx', label: 'one transaction', col: 1, row: 0, w: 1, h: 2 }],
    steps: [
      {
        caption: 'The handler inserts the order and the outbox row in one transaction. Both commit, or neither does.',
        active: ['svc', 'orders', 'outbox', 'w1', 'w2', 'tx'],
        packet: 'w2',
      },
      { caption: 'The relay reads unpublished rows in id order.', active: ['relay', 'outbox', 'poll'], packet: 'poll' },
      { caption: 'It publishes each row and waits for the broker ack.', active: ['relay', 'brk', 'pub'], packet: 'pub' },
      { caption: 'It sets `published_at` on the rows the broker confirmed. If the broker is down, rows wait in the table.', active: ['relay', 'outbox', 'poll'] },
    ],
  },
  {
    id: 'd12-7-relay-gap',
    title: 'A cursor on id skips a row',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 't1', kind: 'process', label: 'transaction T1', sub: 'row id 101', col: 0, row: 0 },
      { id: 't2', kind: 'process', label: 'transaction T2', sub: 'row id 102', col: 0, row: 1 },
      { id: 'ob', kind: 'datastore', label: 'outbox table', col: 1, row: 0 },
      { id: 'relay', kind: 'process', label: 'relay', sub: 'WHERE id > last', col: 2, row: 0 },
    ],
    edges: [
      { id: 'c1', from: 't1', to: 'ob', kind: 'sync', label: 'commit late' },
      { id: 'c2', from: 't2', to: 'ob', kind: 'sync', label: 'commit first' },
      { id: 'rd', from: 'relay', to: 'ob', kind: 'sync', label: 'poll' },
    ],
    steps: [
      { caption: 'T1 inserts its outbox row and gets id 101 from the sequence. T1 is still open.', active: ['t1'] },
      { caption: 'T2 inserts a row with id 102 and commits first.', active: ['t2', 'ob', 'c2'], packet: 'c2' },
      { caption: 'The relay polls `id > 100`. It sees only 102, because 101 is not committed. It saves `last_id = 102`.', active: ['relay', 'ob', 'rd'], packet: 'rd' },
      { caption: 'T1 commits row 101.', active: ['t1', 'ob', 'c1'], packet: 'c1' },
      {
        caption: 'The relay polls `id > 102`. Row 101 is never read, and its event is never published.',
        active: ['relay', 'ob', 'rd'],
        failed: ['c1'],
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '12.7',
  title: 'The dual-write problem and the outbox pattern',
  minutes: 23,
  objectives: [
    'Find the dual-write defect in an agent design, and replace it with an outbox.',
    'Predict the lost or phantom event for each crash point in write-then-publish and publish-then-write.',
    'Find a relay defect that skips rows or stops with no alert.',
  ],
  pretest: [
    {
      id: '12.7.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A handler commits an order, then publishes `order.placed`. The broker is unreachable for 4 minutes. The publish error is caught and logged. What happens to the orders of those 4 minutes?',
      options: [
        {
          id: 'a',
          text: 'They exist in the database, and no event is ever published for them.',
          correct: true,
          why: 'Nothing retries the publish after the request ends. The log line is the only trace.',
        },
        {
          id: 'b',
          text: 'The client library keeps them and publishes them when the broker returns.',
          correct: false,
          why: 'A client buffer is in process memory, and it gives up after its delivery timeout. The handler also already reported the error.',
        },
        {
          id: 'c',
          text: 'The database transaction rolls back, so nothing is inconsistent.',
          correct: false,
          why: 'The commit finished before the publish. A later error cannot undo it.',
        },
      ],
      explanation: 'Two systems with no shared transaction can disagree. The handler must not be the only place that remembers the event.',
    },
    {
      id: '12.7.p2',
      type: 'choice',
      exercise: 'predict',
      prompt: 'A handler publishes `order.placed` first, then commits. The commit fails on a unique constraint. What do consumers see?',
      options: [
        {
          id: 'a',
          text: 'An event for an order that does not exist.',
          correct: true,
          why: 'The publish cannot be undone. Consumers act on a phantom event.',
        },
        {
          id: 'b',
          text: 'Nothing, because the broker discards events of failed transactions.',
          correct: false,
          why: 'The broker does not know about the database transaction.',
        },
        {
          id: 'c',
          text: 'The event, followed by an automatic cancel event.',
          correct: false,
          why: 'Only if your code publishes a cancel. It is a second dual write with the same problems.',
        },
      ],
      explanation: 'Neither order of the two writes is safe. The fix is to make the event part of the database transaction.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'The order service commits the order, then publishes `order.placed`. The broker is down for 4 minutes. 1,930 orders commit with no event, and the warehouse never ships them. The publish error is only logged.',
    },
    {
      kind: 'p',
      text: 'An earlier version published before the commit. When a constraint failed the commit, the warehouse shipped 37 orders that do not exist. An agent "fixed" each problem by swapping the order. Neither order is safe.',
    },
  ],
  segments: [
    {
      id: '12.7.s1',
      heading: 'Two systems, no shared transaction',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:dual-write|dual write}} writes to the database and to the broker with no shared transaction. Commit, then publish: a crash or a failed publish loses the event. Publish, then commit: a failed commit leaves a {{term:phantom-event|phantom event}}.',
        },
        { kind: 'diagram', diagramId: 'd12-7-dual-write', caption: 'Step through both orders and their failure.' },
        {
          kind: 'p',
          text: 'A publish inside the open transaction does not help. It holds locks and a pool connection during a network call (09.7). A rollback after the publish still leaves a phantom event.',
        },
      ],
    },
    {
      id: '12.7.s2',
      heading: 'The outbox',
      blocks: [
        {
          kind: 'p',
          text: 'The {{term:transactional-outbox|transactional outbox}} turns the event into a database row. The handler inserts the order and the event row in one transaction. Both commit, or neither does.',
        },
        {
          kind: 'artifact',
          artifact: {
            title: 'outbox table and handler transaction',
            language: 'sql',
            lines: [
              'CREATE TABLE outbox (',
              '  id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,',
              '  event_id     uuid NOT NULL UNIQUE,',
              '  aggregate_id uuid NOT NULL,',
              '  type         text NOT NULL,',
              '  payload      jsonb NOT NULL,',
              '  created_at   timestamptz NOT NULL DEFAULT now(),',
              '  published_at timestamptz',
              ');',
              'CREATE INDEX outbox_unpublished ON outbox (id) WHERE published_at IS NULL;',
              '',
              'BEGIN;',
              'INSERT INTO orders (id, customer_id, total_minor) VALUES ($1, $2, $3);',
              "INSERT INTO outbox (event_id, aggregate_id, type, payload) VALUES ($4, $1, 'order.placed', $5);",
              'COMMIT;',
            ],
          },
        },
        {
          kind: 'p',
          text: 'An {{term:outbox-relay|outbox relay}} reads unpublished rows, publishes them, waits for the broker ack, and marks them published. If the broker is down, the rows wait. Nothing is lost, and nothing is published for a rolled-back order.',
        },
        { kind: 'diagram', diagramId: 'd12-7-outbox', caption: 'Step through: one transaction, then an asynchronous relay.' },
      ],
    },
    {
      id: '12.7.s3',
      heading: 'The relay is at-least-once',
      blocks: [
        {
          kind: 'p',
          text: 'A relay crash after the publish and before the mark publishes the row again after the restart. So consumers must dedupe on the outbox `event_id` (12.4).',
        },
        {
          kind: 'p',
          text: 'For per-key order, run one active relay per outbox, or split the rows by aggregate id between relays. Several relays that share rows can publish them out of order.',
        },
        {
          kind: 'ask',
          question: 'Why is one relay replica acceptable, when a single instance is usually a risk?',
          answer:
            'A relay outage only delays events: the rows wait in the table. With a restart policy and an alert on relay lag, the delay is short. Several active relays would add reorder risk for little gain.',
        },
      ],
    },
    {
      id: '12.7.s4',
      heading: 'Relay defects',
      blocks: [
        {
          kind: 'p',
          text: 'A poll on `WHERE id > $last_id` skips rows. A sequence value is assigned at insert, not at commit. So row 101 can commit after the relay has already read row 102.',
        },
        { kind: 'diagram', diagramId: 'd12-7-relay-gap', caption: 'Step through: the slow transaction commits behind the cursor.' },
        {
          kind: 'p',
          text: 'Poll on `published_at IS NULL` with a partial index, or use {{term:change-data-capture|change data capture}} from the WAL. Delete published rows in batches, or the table and its indexes bloat (09.4).',
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'A stopped relay is silent. Consumer lag stays at zero, because nothing is published. Alert on {{term:relay-lag|relay lag}}: the age of the oldest unpublished outbox row.',
        },
      ],
    },
    {
      id: '12.7.s5',
      heading: 'Relay options',
      blocks: [
        {
          kind: 'table',
          head: ['Option', 'Delay', 'Operations load', 'Order', 'Main risk'],
          rows: [
            ['Polling relay', 'Poll interval, for example 200 ms', 'Low: one small process', 'Per outbox with one relay', 'Polling load; skipped rows with an id cursor'],
            ['CDC relay (Debezium outbox event router)', 'Low, tens of ms', 'A connector, replication slot, and monitoring', 'WAL commit order', 'A stuck slot keeps WAL and fills the disk'],
            ['{{term:listen-to-yourself|Listen to yourself}}', 'Reads see the change late', 'No outbox table', 'Partition order', 'Read-your-writes breaks for the caller'],
            ['Kafka transactions', '-', '-', '-', 'Do not cover the database: not an option here'],
          ],
        },
        {
          kind: 'ask',
          question: 'A team has one PostgreSQL database and 50 events per second. Which relay do you start with?',
          answer:
            'A polling relay on `published_at IS NULL`. It is a small process with no new infrastructure, and 50 events per second is a light load. Move to CDC if the delay or the polling load becomes a problem.',
        },
      ],
    },
  ],
  worked: {
    title: 'Replace the dual write in the order service',
    problem: [
      {
        kind: 'p',
        text: 'The order handler commits the order, then publishes `order.placed` with a `try/catch` that logs the error. Peak rate is 300 orders/s. Replace the dual write.',
      },
    ],
    steps: [
      { text: 'Find the two writes and list the crash points: after the commit and before the publish, and during the publish.', fade: 0 },
      {
        text: 'Add the `outbox` table: `id`, `event_id`, `aggregate_id`, `type`, `payload`, `created_at`, and `published_at`, with a partial index on unpublished rows.',
        fade: 0,
      },
      { text: 'Insert the outbox row in the order transaction, and remove the direct publish from the handler.', fade: 1 },
      {
        text: 'Write the relay loop: read up to 500 rows where `published_at IS NULL` in id order, publish with `acks=all`, and set `published_at` on the confirmed rows.',
        fade: 1,
      },
      { text: 'Make consumers dedupe on `event_id`, because a relay restart republishes rows.', fade: 0 },
      {
        text: 'Add a job that deletes published rows older than 7 days in batches. Add an alert when the oldest unpublished row is older than 60 s.',
        fade: 2,
      },
    ],
    result:
      'The order and its event commit together. A broker outage delays events but loses none, and the alert shows a stopped relay within a minute.',
  },
  failureModes: [
    {
      title: 'Lost event in a broker outage',
      symptom: 'Orders exist that downstream services never saw.',
      signals:
        'Reconciliation shows more orders than `order.placed` events per minute during the outage. Logs show `publish failed` right after `order committed` for the same order id.',
      fix: 'Use a transactional outbox. Republish the missing events from the database with stable event ids.',
    },
    {
      title: 'Relay stopped',
      symptom: 'Downstream services receive no new events, and nothing alerts.',
      signals:
        'The count of unpublished outbox rows and the age of the oldest one grow in a straight line. Consumer lag is zero, because nothing is published.',
      fix: 'Alert on the age of the oldest unpublished row. Run the relay with a health check and a restart policy.',
    },
    {
      title: 'Skipped row from a sequence gap',
      symptom: 'A few events are missing each day, with no error.',
      signals: 'A few outbox rows stay unpublished for hours. Their ids are a little below a batch boundary that the relay already passed.',
      fix: 'Poll on `published_at IS NULL`, not on an id cursor, or use CDC. Republish the stuck rows.',
    },
  ],
  drill: {
    id: '12.7.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt: 'An agent added order events with an outbox. Review the handlers and the relay. Mark each line with a defect.',
    artifact: {
      title: 'orders/events (agent output)',
      language: 'ts',
      lines: [
        '// Design note: order events use a transactional outbox. The relay runs as 1 replica',
        '// (Kubernetes Deployment, restartPolicy Always) to keep per-order event order.',
        '',
        '// POST /orders',
        'export async function placeOrder(req: Request, res: Response) {',
        '  const order = buildOrder(req.body);',
        '  await db.tx(async (t) => {',
        '    await t.query(insertOrderSql, [order.id, order.customerId, order.totalMinor]);',
        '    await t.query(insertOutboxSql, [randomUUID(), order.id, "order.placed", order]);',
        '  });',
        '  res.status(201).json({ id: order.id });',
        '}',
        '',
        '// POST /orders/:id/cancel',
        'export async function cancelOrder(req: Request, res: Response) {',
        "  await db.query(\"UPDATE orders SET status = 'cancelled' WHERE id = $1 AND status = 'placed'\", [req.params.id]);",
        '  try {',
        "    await producer.send({ topic: 'orders.v1', messages: [{ key: req.params.id, value: cancelEvent(req.params.id) }] });",
        '  } catch (err) {',
        "    log.error({ err, orderId: req.params.id }, 'publish order.cancelled failed');",
        '  }',
        '  res.status(204).end();',
        '}',
        '',
        '// relay.ts',
        'let lastId = await loadCursor(); // stored in relay_cursor table',
        'while (true) {',
        "  const rows = await db.query('SELECT * FROM outbox WHERE id > $1 ORDER BY id LIMIT 500', [lastId]);",
        '  for (const r of rows) {',
        "    await producer.send({ topic: 'orders.v1', messages: [{ key: r.aggregate_id, value: JSON.stringify(r) }] });",
        '    lastId = r.id;',
        '  }',
        '  await saveCursor(lastId);',
        '  if (rows.length === 0) await sleep(200);',
        '}',
      ],
    },
    defects: [
      {
        lines: [16, 18],
        title: 'The cancel endpoint is a dual write',
        why: 'It commits the status change, then publishes outside any transaction. A broker outage or a crash after line 16 loses `order.cancelled`, and the warehouse ships a cancelled order. The catch only logs.',
        fix: 'Insert an `order.cancelled` outbox row in the same transaction as the UPDATE, and only when the UPDATE changed one row.',
      },
      {
        lines: [28],
        title: 'The relay cursor on id skips rows',
        why: 'Identity values are assigned at insert, not at commit. A row from a slow transaction commits with an id below `lastId`, and the relay never reads it.',
        fix: "Select `WHERE published_at IS NULL ORDER BY id LIMIT 500`, and set `published_at` after each confirmed send. Or use CDC from the WAL.",
      },
    ],
    decoys: [
      {
        lines: [1, 2],
        why: 'One relay replica with a restart policy is correct for per-order event order. An outage only delays events, which wait in the table.',
      },
      {
        lines: [30],
        why: 'The relay awaits each send, so it moves on only after the broker confirms. A crash here gives a duplicate, which consumers absorb with `event_id`.',
      },
    ],
    explanation:
      'The outbox exists, but one endpoint bypasses it, and the relay can still lose rows. Review every write path that produces events, and the relay cursor, not only the main handler.',
  },
  retrieval: [
    {
      id: '12.7.r1',
      type: 'match',
      exercise: 'predict',
      proofs: ['a'],
      prompt: 'Match each crash or failure point with its result.',
      pairs: [
        { id: 'a', left: 'Commit, then publish; the publish fails', right: 'Lost event' },
        { id: 'b', left: 'Publish, then commit; the commit fails', right: 'Phantom event' },
        { id: 'c', left: 'Outbox relay crashes after the publish, before the mark', right: 'Duplicate event' },
        { id: 'd', left: 'Outbox; the broker is down for 4 minutes', right: 'Delayed events, none lost' },
      ],
      explanation: 'The outbox changes loss and phantoms into delay and duplicates. Consumers absorb duplicates with the event id.',
    },
    {
      id: '12.7.r2',
      type: 'order',
      exercise: 'order',
      proofs: ['b'],
      prompt: 'Put the steps of the outbox flow in order.',
      items: [
        { id: 'a', text: 'BEGIN; insert the business row and the outbox row; COMMIT.' },
        { id: 'b', text: 'The relay reads unpublished outbox rows in id order.' },
        { id: 'c', text: 'The relay publishes each row with `acks=all` and waits for the ack.' },
        { id: 'd', text: 'The relay sets `published_at` on the confirmed rows.' },
        { id: 'e', text: 'The consumer dedupes on `event_id` and processes the event.' },
      ],
      explanation: 'Each step is safe to repeat. A crash at any point gives a delay or a duplicate, never a loss.',
    },
    {
      id: '12.7.r3',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c'],
      justify: true,
      prompt:
        'A team has 4,000 events/s from one PostgreSQL primary. Consumers need events within 100 ms. The platform team already runs Kafka Connect. Which relay do you select?',
      options: [
        {
          id: 'a',
          text: 'A CDC relay with the Debezium outbox event router, with an alert on replication slot lag.',
          correct: true,
          why: 'CDC reads the WAL with low delay and adds no polling load. The platform team can operate the connector. The slot alert covers its main risk.',
        },
        {
          id: 'b',
          text: 'A polling relay every 5 s.',
          correct: false,
          why: 'A 5 s interval breaks the 100 ms target. Polling fast enough at 4,000 events/s adds steady query load on the primary.',
        },
        {
          id: 'c',
          text: 'Publish from the handler after the commit, with retries.',
          correct: false,
          why: 'This is the dual write. Retries in the handler die with the pod.',
        },
        {
          id: 'd',
          text: 'Kafka transactions around the database write.',
          correct: false,
          why: 'Kafka transactions cover Kafka only. They cannot include a PostgreSQL commit.',
        },
      ],
      explanation:
        'At low volume, a polling relay is the simpler choice. At high volume with a tight delay target and an existing Connect platform, CDC fits better. A stuck replication slot keeps WAL on the primary, so alert on it.',
    },
    {
      id: '12.7.r4',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'Three relay replicas poll the same outbox with `FOR UPDATE SKIP LOCKED`, 100 rows each. Two events of one order are in different batches. What can happen?',
      options: [
        {
          id: 'a',
          text: 'The later event can be published before the earlier one.',
          correct: true,
          why: 'The replicas publish in parallel. The batch with the later event can finish first.',
        },
        {
          id: 'b',
          text: 'Nothing: SKIP LOCKED keeps the order.',
          correct: false,
          why: 'SKIP LOCKED stops two relays from taking the same row. It says nothing about the publish order between relays.',
        },
        {
          id: 'c',
          text: 'Each event is published three times.',
          correct: false,
          why: 'Each row is locked by one relay, so each row goes out once in the normal case.',
        },
      ],
      explanation: 'Parallel relays trade order for throughput. For per-key order, use one relay, or split rows by aggregate id.',
    },
    {
      id: '12.7.r5',
      type: 'choice',
      exercise: 'review',
      proofs: ['b', 'e'],
      prompt:
        'A relay has been down for 6 hours. Consumer lag dashboards show zero the whole time, so no alert fired. Which alert finds this failure?',
      options: [
        {
          id: 'a',
          text: 'The age of the oldest row where `published_at IS NULL`, above 60 s.',
          correct: true,
          why: 'Unpublished rows age at once when the relay stops. The alert fires within a minute.',
        },
        {
          id: 'b',
          text: 'Consumer lag above 10,000 messages.',
          correct: false,
          why: 'Nothing reaches the topic, so consumers have no lag. This alert never fires for a stopped relay.',
        },
        {
          id: 'c',
          text: 'Broker CPU above 80%.',
          correct: false,
          why: 'The broker gets less traffic, not more.',
        },
        {
          id: 'd',
          text: 'Outbox table size above 10 GB.',
          correct: false,
          why: 'It fires late, after hours or days of delay.',
        },
      ],
      explanation: 'Alert where the work waits. For an outbox, that is the age of the oldest unpublished row.',
    },
  ],
  checklist: [
    'No handler writes to the database and to a broker with no shared transaction.',
    'Every event-producing write path inserts its outbox row in the same transaction as the business write.',
    'The relay polls on `published_at IS NULL` or uses CDC. It never uses an id cursor.',
    'Consumers dedupe on the outbox `event_id`.',
    'An alert fires on the age of the oldest unpublished row, and a job deletes published rows in batches.',
  ],
  glossary: ['dual-write', 'phantom-event', 'transactional-outbox', 'outbox-relay', 'relay-lag', 'change-data-capture', 'listen-to-yourself'],
};
