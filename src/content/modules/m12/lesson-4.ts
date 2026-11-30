import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'idempotent-consumer',
    term: 'Idempotent consumer',
    definition:
      'A consumer for which a second delivery of the same message has no new effect. It finds the duplicate with a stable key and skips the work, or its write cannot apply twice.',
  },
  {
    id: 'event-id',
    term: 'Event id',
    definition:
      'A unique id that the producer sets in the message envelope when the event happens. It stays the same on every redelivery, resend, redrive, and replay.',
  },
  {
    id: 'dedupe-key',
    term: 'Dedupe key',
    definition:
      'The value a consumer uses to find a duplicate. It must be the same for every copy of one event and different for different events, for example the event id.',
  },
  {
    id: 'inbox-table',
    term: 'Dedupe record (inbox table)',
    definition:
      'A table of processed event ids with a unique constraint. The consumer inserts the event id in the same transaction as its business write, so a duplicate insert fails.',
  },
  {
    id: 'dedupe-window',
    term: 'Dedupe window',
    definition:
      'How long a consumer keeps its dedupe records. It must be longer than the longest path to a duplicate, such as a DLQ redrive or a replay inside retention.',
  },
  {
    id: 'natural-idempotency',
    term: 'Natural idempotency',
    definition:
      'An operation that has the same result when it runs twice, such as "set status to shipped" or an upsert of a full row. "Add 50 points" is not naturally idempotent.',
  },
  {
    id: 'conditional-state-change',
    term: 'Conditional state change',
    definition:
      'An UPDATE that applies only from an expected state, for example `WHERE id = $1 AND status = \'paid\'`. A second copy finds the new state and changes zero rows.',
  },
  {
    id: 'receipt-handle',
    term: 'Receipt handle',
    definition:
      'The SQS token for one receive of a message. The consumer needs it to delete the message or change its visibility. It is different on each receive, so it cannot find duplicates.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd12-4-race',
    title: 'Check-then-act dedupe with two pods',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'q', kind: 'queue', label: 'order-paid-q', sub: 'SQS standard', col: 0, row: 0 },
      { id: 'a', kind: 'process', label: 'pod A', sub: 'pool wait 30 s', col: 1, row: 0 },
      { id: 'b', kind: 'process', label: 'pod B', sub: 'redelivery', col: 1, row: 1 },
      { id: 'db', kind: 'datastore', label: 'PostgreSQL', sub: 'processed_events', col: 2, row: 0 },
    ],
    edges: [
      { id: 'ra', from: 'q', to: 'a', kind: 'async', label: 'receive' },
      { id: 'rb', from: 'q', to: 'b', kind: 'async', label: 'receive again' },
      { id: 'wa', from: 'a', to: 'db', kind: 'sync', label: 'SELECT, credit' },
      { id: 'wb', from: 'b', to: 'db', kind: 'sync', label: 'SELECT, credit' },
    ],
    steps: [
      { caption: 'Pod A receives event `e-91`. It waits 30 s for a database connection, and the 30 s visibility timeout ends.', active: ['q', 'a', 'ra'], packet: 'ra' },
      { caption: 'SQS delivers `e-91` again to pod B.', active: ['q', 'b', 'rb'], packet: 'rb' },
      {
        caption: 'Both pods run `SELECT` on `processed_events` within 40 ms. Neither finds `e-91`, because neither has inserted it yet.',
        active: ['a', 'b', 'db', 'wa', 'wb'],
        packet: 'wb',
      },
      {
        caption: 'Both pods credit the points and insert the event id. No unique constraint stops the second insert. The customer gets the points two times.',
        active: ['db'],
        failed: ['db'],
      },
    ],
  },
  {
    id: 'd12-4-inbox-tx',
    title: 'Dedupe record in the business transaction',
    cols: 2,
    rows: 3,
    nodes: [
      { id: 'q', kind: 'queue', label: 'order-paid-q', col: 0, row: 0 },
      { id: 'c', kind: 'service', label: 'points consumer', col: 0, row: 1 },
      { id: 'inbox', kind: 'datastore', label: 'processed_events', sub: 'PK event_id', col: 1, row: 1 },
      { id: 'ledger', kind: 'datastore', label: 'points_ledger', col: 1, row: 2 },
    ],
    edges: [
      { id: 'recv', from: 'q', to: 'c', kind: 'async', label: 'receive' },
      { id: 'ins', from: 'c', to: 'inbox', kind: 'sync', label: 'INSERT first' },
      { id: 'upd', from: 'c', to: 'ledger', kind: 'sync', label: 'credit' },
      { id: 'ack', from: 'c', to: 'q', kind: 'sync', label: 'delete', labelSide: 'b' },
    ],
    groups: [{ id: 'tx', label: 'one transaction', col: 1, row: 1, w: 1, h: 2 }],
    steps: [
      { caption: 'The consumer receives `e-91` and starts a transaction.', active: ['q', 'c', 'recv'], packet: 'recv' },
      {
        caption: 'It inserts the event id first, with `ON CONFLICT DO NOTHING`. One row inserted means a new event. Zero rows means a duplicate: skip to the ack.',
        active: ['c', 'inbox', 'ins', 'tx'],
        packet: 'ins',
      },
      { caption: 'For a new event, it credits the points in the same transaction, then commits.', active: ['c', 'ledger', 'upd', 'tx'], packet: 'upd' },
      { caption: 'After the commit, it deletes the message.', active: ['c', 'q', 'ack'], packet: 'ack' },
      {
        caption: 'If the pod dies before the delete, the copy returns. The insert finds the existing row and changes nothing, so the points are not credited twice.',
        active: ['inbox', 'c'],
        failed: ['ack'],
      },
    ],
  },
  {
    id: 'd12-4-side-effect',
    title: 'Idempotency key to an external provider',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'c', kind: 'service', label: 'refund consumer', col: 0, row: 0 },
      { id: 'pay', kind: 'external', label: 'payment API', sub: 'stores keys 24 h', col: 2, row: 0 },
      { id: 'db', kind: 'datastore', label: 'PostgreSQL', sub: 'refunds', col: 1, row: 1 },
    ],
    edges: [
      { id: 'call', from: 'c', to: 'pay', kind: 'sync', label: 'key = event_id' },
      { id: 'rep', from: 'pay', to: 'c', kind: 'reply', label: 'refund id', labelSide: 'b' },
      { id: 'save', from: 'c', to: 'db', kind: 'sync', label: 'save result' },
    ],
    steps: [
      {
        caption: 'The consumer calls the payment API with `Idempotency-Key: <event_id>`. The provider refunds and stores the key with its result.',
        active: ['c', 'pay', 'call'],
        packet: 'call',
      },
      { caption: 'The pod dies before it saves the result or deletes the message.', active: ['c'], failed: ['save'] },
      {
        caption: 'The copy returns. The consumer calls again with the same key. The provider returns the first result and does not refund twice.',
        active: ['c', 'pay', 'call', 'rep'],
        packet: 'rep',
      },
      { caption: 'The consumer saves the refund id and deletes the message.', active: ['c', 'db', 'save'], packet: 'save' },
    ],
  },
];

export const lesson: Lesson = {
  id: '12.4',
  title: 'Idempotent consumers',
  minutes: 23,
  objectives: [
    'Find the defect in a consumer that is not idempotent, and state the fix: a dedupe record, a unique constraint, or a conditional write.',
    'Select the dedupe key: an event id that the producer sets, not a value that changes on each receive.',
    'State a dedupe window that covers redelivery, DLQ redrive, and replay.',
  ],
  pretest: [
    {
      id: '12.4.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A consumer runs `SELECT 1 FROM processed_events WHERE event_id = $1`. If no row exists, it credits points and then inserts the event id. Two pods receive the same event 40 ms apart. What can happen?',
      options: [
        {
          id: 'a',
          text: 'Both pods find no row, and both credit the points.',
          correct: true,
          why: 'This is a check-then-act race. Neither pod has inserted when the other checks.',
        },
        {
          id: 'b',
          text: 'The second pod waits for a lock and then skips.',
          correct: false,
          why: 'A plain SELECT takes no lock that blocks another SELECT. Nothing makes the second pod wait.',
        },
        {
          id: 'c',
          text: 'The second insert fails, so the second credit rolls back.',
          correct: false,
          why: 'Only if a unique constraint exists and both writes are in one transaction. The prompt has neither.',
        },
      ],
      explanation: 'A separate check cannot stop a concurrent duplicate. The database must reject the second write.',
    },
    {
      id: '12.4.p2',
      type: 'choice',
      exercise: 'predict',
      prompt: 'An SQS consumer dedupes on `message.ReceiptHandle`. A message is delivered again after a visibility timeout. Does the dedupe catch it?',
      options: [
        {
          id: 'a',
          text: 'No. Each receive gets a new receipt handle, so the second copy looks new.',
          correct: true,
          why: 'The receipt handle identifies one receive, not one message. It is for delete and visibility calls.',
        },
        {
          id: 'b',
          text: 'Yes. The receipt handle is fixed for the life of the message.',
          correct: false,
          why: 'That describes `MessageId`. The receipt handle changes on every receive.',
        },
        {
          id: 'c',
          text: 'Yes, but only on FIFO queues.',
          correct: false,
          why: 'FIFO queues also issue a new receipt handle per receive.',
        },
      ],
      explanation: 'A dedupe key must be the same on every copy. The event id that the producer sets is the safe choice.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'A consumer credits loyalty points on `order.paid`. Finance finds 18,000 extra points each day: 0.4% of orders get their points two times.',
    },
    {
      kind: 'p',
      text: 'The consumer runs `SELECT` on `processed_events`, credits the points, then inserts the event id. Logs show two pods with the same event id, 40 ms apart, after a visibility timeout ended.',
    },
  ],
  segments: [
    {
      id: '12.4.s1',
      heading: 'Duplicates are normal, so pick a stable key',
      blocks: [
        {
          kind: 'p',
          text: 'An {{term:idempotent-consumer|idempotent consumer}} gets duplicates and makes them harmless. Duplicates come from many places, so you cannot prevent all of them.',
        },
        {
          kind: 'list',
          items: [
            'A consumer crash after the work and before the ack (12.2).',
            'A producer resend after a timeout (12.3).',
            'A lease that expires during slow work (12.6), or a rebalance (12.5).',
            'A DLQ redrive, or a replay of a log.',
          ],
        },
        {
          kind: 'p',
          text: 'The {{term:dedupe-key|dedupe key}} must be the same on every copy. Use the {{term:event-id|event id}} that the producer sets in the envelope, like an {{term:idempotency-key|idempotency key}} (06.5).',
        },
        {
          kind: 'table',
          head: ['Candidate key', 'Same on redelivery', 'Same on producer resend', 'Verdict'],
          rows: [
            ['SQS {{term:receipt-handle|receipt handle}}', 'No', 'No', 'Never use'],
            ['SQS `MessageId`', 'Yes', 'No: a resend is a new message', 'Misses resends'],
            ['Kafka partition + offset', 'Yes', 'No: a resend gets a new offset', 'Misses resends'],
            ['Event id from the producer', 'Yes', 'Yes', 'Use it'],
            ['Business key, such as `order_id` + reason', 'Yes', 'Yes', 'Use it when one event per key is the rule'],
          ],
        },
      ],
    },
    {
      id: '12.4.s2',
      heading: 'Dedupe record in the same transaction',
      blocks: [
        {
          kind: 'p',
          text: 'The scenario consumer checks first and acts second. This is the {{term:check-then-act|check-then-act}} race of lesson 09.6.',
        },
        { kind: 'diagram', diagramId: 'd12-4-race', caption: 'Step through: two pods pass the same check.' },
        {
          kind: 'p',
          text: 'Instead, insert first. An {{term:inbox-table|inbox table}} has the event id as its primary key. The insert uses {{term:on-conflict|ON CONFLICT DO NOTHING}}. If no row is inserted, the event is a duplicate, so skip the work.',
        },
        {
          kind: 'artifact',
          artifact: {
            title: 'dedupe in one transaction',
            language: 'sql',
            lines: [
              'CREATE TABLE processed_events (',
              '  event_id     uuid PRIMARY KEY,',
              '  processed_at timestamptz NOT NULL DEFAULT now()',
              ');',
              '',
              'BEGIN;',
              'INSERT INTO processed_events (event_id) VALUES ($1) ON CONFLICT DO NOTHING;',
              '-- rowCount = 0: duplicate. COMMIT, then ack.',
              'UPDATE accounts SET points = points + $2 WHERE user_id = $3;',
              'COMMIT;',
              '-- then delete the message or commit the offset',
            ],
          },
        },
        { kind: 'diagram', diagramId: 'd12-4-inbox-tx', caption: 'Step through: the insert and the credit commit together, then the ack.' },
        {
          kind: 'ask',
          question: 'What goes wrong if the dedupe insert commits in its own transaction, before the business write?',
          answer:
            'A crash after the dedupe commit and before the credit leaves a dedupe row with no work. The redelivery sees the row and skips. The points are missing, not doubled, and no error shows it.',
        },
      ],
    },
    {
      id: '12.4.s3',
      heading: 'Other fixes',
      blocks: [
        {
          kind: 'p',
          text: 'An inbox table works for any consumer with a database. Often the business data offers a better guard. Some operations have {{term:natural-idempotency|natural idempotency}}: a second run gives the same result.',
        },
        {
          kind: 'table',
          head: ['Fix', 'Example', 'What it stops', 'What it does not stop'],
          rows: [
            ['Unique constraint on a business key', '`UNIQUE (order_id, reason)` on `points_ledger`', 'A second ledger row for one order', 'Duplicates of events with no natural key'],
            ['{{term:conditional-state-change|Conditional state change}}', "`UPDATE orders SET status = 'shipped' WHERE id = $1 AND status = 'paid'`; check the row count", 'A second transition', 'Side effects that run before the UPDATE'],
            ['{{term:conditional-write|Conditional write}} (DynamoDB)', '`PutItem` with `attribute_not_exists(pk)`', 'A second item for one key', 'Writes to other tables'],
            ['Offset in the same transaction (Kafka)', 'Store `(partition, offset)` with the business write', 'Redelivery after a crash', 'A producer resend: it has a new offset'],
          ],
        },
      ],
    },
    {
      id: '12.4.s4',
      heading: 'Side effects outside the database',
      blocks: [
        {
          kind: 'p',
          text: 'A payment call or an email cannot join the database transaction. For a payment provider, send the event id as the provider idempotency key. The provider then returns the first result for a repeated call.',
        },
        { kind: 'diagram', diagramId: 'd12-4-side-effect', caption: 'Step through: the provider removes the duplicate refund.' },
        {
          kind: 'p',
          text: 'Most email APIs have no idempotency key. Record a "sending" state, send, then record "sent". A crash between the send and the "sent" record still gives one duplicate. State this small window in the design.',
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'A provider keeps idempotency keys for a limited time, often 24 hours. A redrive from a DLQ after 10 days is outside that window. Your own dedupe record must cover it.',
        },
      ],
    },
    {
      id: '12.4.s5',
      heading: 'The dedupe window and untrusted input',
      blocks: [
        {
          kind: 'p',
          text: 'Keep dedupe rows longer than the longest path to a duplicate. This is the {{term:dedupe-window|dedupe window}}. A Kafka replay can reach back 7 days by default, and an SQS DLQ can keep a message for 14 days.',
        },
        {
          kind: 'p',
          text: 'Delete old dedupe rows in small batches, for example 10,000 rows per statement. One large DELETE holds locks and makes dead tuples that vacuum must clean (09.4).',
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'A message crosses a {{term:trust-boundary|trust boundary}} (05.4). Validate its fields, and pass them as query parameters (07.9). A consumer that builds SQL from message fields lets any producer, or any attacker who can publish, run SQL.',
        },
        {
          kind: 'ask',
          question: 'The dedupe job deletes rows older than 3 days. A DLQ redrive runs on day 10. What happens?',
          answer:
            'The dedupe rows for those events are gone. Any event that was processed before it reached the DLQ runs a second time. Set the window from the DLQ retention, not from the normal delay.',
        },
      ],
    },
  ],
  worked: {
    title: 'Make the order.paid points consumer idempotent',
    problem: [
      {
        kind: 'p',
        text: 'The consumer credits points per paid order. The source is an SQS standard queue with a DLQ that keeps messages for 14 days. Each event has an envelope with `event_id`, `order_id`, `user_id`, and `points`.',
      },
    ],
    steps: [
      { text: 'List the duplicate sources: crash before the ack, visibility timeout, producer resend, and DLQ redrive.', fade: 0 },
      { text: 'Select the key: `event_id` from the envelope. Reject the receipt handle and `MessageId`.', fade: 0 },
      {
        text: 'Select the fix: a ledger row per order with `UNIQUE (order_id, reason)` on `points_ledger`. The business rule is one credit per paid order.',
        fade: 1,
      },
      {
        text: 'Order the steps: BEGIN; insert the ledger row with `ON CONFLICT DO NOTHING`; update the balance only if one row was inserted; COMMIT; then delete the message.',
        fade: 1,
      },
      { text: 'Set the dedupe window: keep ledger rows with no expiry. For an inbox table, keep rows longer than 14 days.', fade: 0 },
      {
        text: 'Write a test: deliver one event twice at the same time from two workers. Expect one ledger row and one balance change.',
        fade: 2,
      },
    ],
    result:
      'The database rejects the second ledger row, so a duplicate changes nothing. The test proves it under concurrency, where the old SELECT check failed.',
  },
  failureModes: [
    {
      title: 'Check-then-act dedupe',
      symptom: 'Duplicate effects appear only when two or more consumers run.',
      signals:
        'Two log lines with one event id from two pods within milliseconds. `processed_events` has two rows for one event id, because it has no unique constraint.',
      fix: 'Add a primary key or unique constraint on the dedupe key, and insert first with `ON CONFLICT DO NOTHING`.',
    },
    {
      title: 'Wrong dedupe key',
      symptom: 'The duplicate rate stays the same after the dedupe table ships.',
      signals: 'The dedupe table has several different keys for one business event, for example one row per receipt handle.',
      fix: 'Dedupe on the producer event id. Add the event id to the envelope if the producer does not set one.',
    },
    {
      title: 'Dedupe row commits before the work',
      symptom: 'After a crash, some orders have no points. Nothing is doubled.',
      signals: 'An event has a dedupe row but no ledger row. The dedupe insert and the credit run in two transactions.',
      fix: 'Put the dedupe row and the business write in one transaction, and ack after the commit.',
    },
  ],
  drill: {
    id: '12.4.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt: 'An agent made the points consumer "idempotent". Review the consumer and its schema. Mark each line with a defect.',
    artifact: {
      title: 'points/consumer.ts and points/schema.sql (agent output)',
      language: 'ts',
      lines: [
        '// points/schema.sql',
        '// CREATE TABLE processed_messages (',
        '//   message_key  text NOT NULL,',
        '//   processed_at timestamptz NOT NULL DEFAULT now()',
        '// );',
        '// Nightly job: DELETE FROM processed_messages WHERE processed_at < now() - interval \'30 days\' (batches of 10,000).',
        '// DLQ retention: 14 days.',
        '',
        '// points/consumer.ts',
        "import { DeleteMessageCommand, type Message } from '@aws-sdk/client-sqs';",
        "import { pool } from './db';",
        '',
        'export async function handle(msg: Message) {',
        '  const evt = JSON.parse(msg.Body!) as OrderPaid;',
        '  const key = msg.ReceiptHandle!;',
        '  const client = await pool.connect();',
        '  try {',
        "    await client.query('BEGIN');",
        "    const seen = await client.query('SELECT 1 FROM processed_messages WHERE message_key = $1', [key]);",
        '    if (seen.rowCount === 0) {',
        '      await client.query(',
        "        `UPDATE accounts SET points = points + ${evt.points} WHERE user_id = '${evt.userId}'`,",
        '      );',
        "      await client.query('INSERT INTO processed_messages (message_key) VALUES ($1)', [key]);",
        '    }',
        "    await client.query('COMMIT');",
        '  } catch (err) {',
        "    await client.query('ROLLBACK');",
        '    throw err;',
        '  } finally {',
        '    client.release();',
        '  }',
        '  await sqs.send(new DeleteMessageCommand({ QueueUrl: QUEUE_URL, ReceiptHandle: msg.ReceiptHandle }));',
        '}',
      ],
    },
    defects: [
      {
        lines: [15],
        title: 'Dedupe on the receipt handle',
        why: 'SQS issues a new receipt handle on every receive. A redelivered copy has a new key, so the dedupe never matches it.',
        fix: 'Use the producer `event_id` from the envelope as the key.',
      },
      {
        lines: [3, 19],
        title: 'SELECT before INSERT with no unique constraint',
        why: 'Two pods can both find no row and both credit the points. The table has no primary key, so the second INSERT also succeeds. A transaction at READ COMMITTED does not prevent this.',
        fix: 'Make `event_id` the primary key. Insert first with `ON CONFLICT DO NOTHING`, and credit only if `rowCount` is 1.',
      },
      {
        lines: [22],
        title: 'SQL built from message fields',
        why: '`userId` and `points` come from the message, which crosses a trust boundary. A value such as `x\' OR \'1\'=\'1` credits every account. Anyone who can publish can run SQL.',
        fix: "Use parameters: `client.query('UPDATE accounts SET points = points + $1 WHERE user_id = $2', [evt.points, evt.userId])`. Validate `points` as a positive integer.",
      },
    ],
    decoys: [
      {
        lines: [6],
        why: 'A 30-day window is longer than the 14-day DLQ retention, and the delete runs in batches. This is correct.',
      },
      {
        lines: [33],
        why: 'The delete comes after the COMMIT, so a crash before it gives a redelivery, not a loss. This order is correct.',
      },
    ],
    explanation:
      'The consumer has all the parts of a dedupe, and none of them works. The key changes, the check races, and the SQL is open to injection. Check the key, the constraint, and the parameters in every consumer.',
  },
  retrieval: [
    {
      id: '12.4.r1',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c'],
      justify: true,
      prompt:
        'A consumer of `shipment.dispatched` sets an order from `paid` to `shipped` in PostgreSQL. It sends no external call. Which dedupe fix do you select?',
      options: [
        {
          id: 'a',
          text: "A conditional state change: `UPDATE orders SET status = 'shipped' WHERE id = $1 AND status = 'paid'`, then check the row count.",
          correct: true,
          why: 'The business state is the guard. A duplicate finds `shipped` and changes zero rows. No extra table or cleanup job is needed.',
        },
        {
          id: 'b',
          text: 'An inbox table with the event id, in the same transaction.',
          correct: false,
          why: 'This works, but it adds a table and a cleanup job where the state machine already gives the guard. Use it when no natural guard exists.',
        },
        {
          id: 'c',
          text: 'A `SELECT status` first, then an UPDATE if the status is `paid`.',
          correct: false,
          why: 'This is check-then-act. Two copies can both read `paid` before either updates.',
        },
        {
          id: 'd',
          text: 'Nothing: setting a status twice gives the same result.',
          correct: false,
          why: 'The final value is the same. But an unconditional UPDATE can move a `cancelled` or `delivered` order back to `shipped` when an old copy arrives late.',
        },
      ],
      explanation:
        'Prefer a guard in the business data when it exists: a state condition, a unique business key, or a conditional write. Add an inbox table when it does not.',
    },
    {
      id: '12.4.r2',
      type: 'order',
      exercise: 'order',
      proofs: ['b'],
      prompt: 'Put the steps of an idempotent consumer with an inbox table in order.',
      items: [
        { id: 'a', text: 'Receive the message and parse the event id from the envelope.' },
        { id: 'b', text: 'BEGIN a transaction.' },
        { id: 'c', text: 'INSERT the event id with ON CONFLICT DO NOTHING.' },
        { id: 'd', text: 'If one row was inserted, do the business write.' },
        { id: 'e', text: 'COMMIT.' },
        { id: 'f', text: 'Delete the message or commit the offset.' },
      ],
      explanation:
        'The dedupe row and the business write commit together. The ack comes last, so a crash at any point gives a redelivery that the insert then finds.',
    },
    {
      id: '12.4.r3',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'A producer times out on a Kafka send and sends the same event again. Both copies reach the topic. The consumer dedupes on `(partition, offset)`. What happens?',
      options: [
        {
          id: 'a',
          text: 'Both copies are processed. Each copy has its own offset.',
          correct: true,
          why: 'A resend is a new append. Only a key that the producer sets survives a resend.',
        },
        {
          id: 'b',
          text: 'The second copy is skipped, because the offset is the same.',
          correct: false,
          why: 'Every append gets the next offset. Two appends never share one.',
        },
        {
          id: 'c',
          text: 'The idempotent producer always removes the second copy.',
          correct: false,
          why: 'It removes retries inside one producer session. A send from new application code, or after a restart, is a new message.',
        },
      ],
      explanation: 'Broker positions identify copies, not events. The event id identifies the event.',
    },
    {
      id: '12.4.r4',
      type: 'defect',
      exercise: 'review',
      proofs: ['b'],
      prompt: 'An agent wrote this shipping consumer. Review it.',
      artifact: {
        title: 'shipping/consumer.ts (agent output)',
        language: 'ts',
        lines: [
          'export async function onDispatched(evt: ShipmentDispatched, ack: () => Promise<void>) {',
          '  if (!isUuid(evt.orderId)) throw new NonRetryableError(`bad orderId in ${evt.eventId}`);',
          '  const res = await pool.query(',
          "    `UPDATE orders SET status = 'shipped', shipped_at = $2",
          "     WHERE id = $1 AND status = 'paid'`,",
          '    [evt.orderId, evt.dispatchedAt],',
          '  );',
          '  if (res.rowCount === 0) {',
          "    const cur = await pool.query('SELECT status FROM orders WHERE id = $1', [evt.orderId]);",
          '    const status = cur.rows[0]?.status;',
          "    if (status !== 'shipped' && status !== 'delivered') {",
          '      // not paid yet or cancelled: SQS delivers it again; the DLQ takes it after 5 receives',
          '      throw new RetryableError(`order ${evt.orderId} is ${status}, expected paid`);',
          '    }',
          "    log.info({ eventId: evt.eventId, orderId: evt.orderId }, 'duplicate: order already shipped');",
          '  }',
          '  await ack();',
          '}',
        ],
      },
      defects: [],
      decoys: [
        {
          lines: [9, 10, 11],
          why: 'This SELECT is not a check-then-act race. The conditional UPDATE already made the decision. The SELECT only sorts a zero-row result into "duplicate" or "too early", and a race here only causes one more retry.',
        },
        {
          lines: [17],
          why: 'The ack comes after the UPDATE has committed. A crash before it gives a redelivery that changes zero rows and is logged as a duplicate.',
        },
      ],
      explanation:
        'Approve. The UPDATE is a conditional state change, so a duplicate changes nothing. An event that arrives before the order is paid is not dropped: it fails, returns, and reaches the DLQ if it never applies. Fields are validated and passed as parameters, and the ack comes last.',
    },
    {
      id: '12.4.r5',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'An inbox table keeps rows for 3 days. The source queue has a DLQ with 14-day retention. On day 10, an engineer redrives 2,000 messages from the DLQ. Some of them had succeeded before a later failure sent them to the DLQ. What happens?',
      options: [
        {
          id: 'a',
          text: 'Those messages run again, because their dedupe rows are already deleted.',
          correct: true,
          why: 'The dedupe window is shorter than the path to the duplicate. The consumer cannot know that the work was done.',
        },
        {
          id: 'b',
          text: 'Nothing runs twice, because SQS keeps the original MessageId.',
          correct: false,
          why: 'The inbox table, not SQS, decides. Its rows are gone after 3 days.',
        },
        {
          id: 'c',
          text: 'The redrive fails, because the messages are older than 3 days.',
          correct: false,
          why: 'The redrive follows queue retention, which is 14 days. The dedupe table has no effect on it.',
        },
      ],
      explanation: 'Set the dedupe window from the longest path to a duplicate: DLQ retention, replay range, or provider key expiry.',
    },
  ],
  checklist: [
    'The dedupe key is the producer event id, or a business key. It is the same on every copy.',
    'A primary key or unique constraint, not a SELECT, stops the second write.',
    'The dedupe record and the business write are in one transaction, and the ack comes after the commit.',
    'Each external side effect has its own guard, such as a provider idempotency key, and the design states the duplicate window that is left.',
    'The dedupe window is longer than DLQ retention and the replay range.',
    'The consumer validates message fields and uses query parameters.',
  ],
  glossary: [
    'idempotent-consumer',
    'event-id',
    'dedupe-key',
    'inbox-table',
    'dedupe-window',
    'natural-idempotency',
    'conditional-state-change',
    'receipt-handle',
  ],
};
