import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'message-ack',
    term: 'Acknowledgment (ack)',
    definition:
      'The signal from a consumer to the broker that it has finished a message. In SQS it is `DeleteMessage`. In Kafka it is an offset commit. In Pub/Sub and Service Bus it is an ack or complete call.',
  },
  {
    id: 'at-most-once',
    term: 'At-most-once',
    definition:
      'A delivery result where each message is processed once or not at all. It happens when the consumer acknowledges before the work. A crash after the ack loses the message.',
  },
  {
    id: 'exactly-once-claim',
    term: 'Exactly-once (claim)',
    definition:
      'A vendor or design claim that each message has its effect one time. It is true only inside a stated boundary, such as one Kafka transaction. Check which side effects are outside it.',
  },
  {
    id: 'effectively-once',
    term: 'Effectively-once processing',
    definition:
      'At-least-once delivery plus an idempotent consumer. Duplicates still arrive, but the second copy has no new effect.',
  },
  {
    id: 'offset-commit',
    term: 'Offset commit',
    definition:
      'A Kafka consumer group stores, per partition, the offset of the next message to read. It is a position, not an ack per message: all lower offsets count as done.',
  },
  {
    id: 'kafka-auto-commit',
    term: 'Auto commit',
    definition:
      'A Kafka consumer setting (`enable.auto.commit=true`, the default) that commits offsets on a timer, every 5 s by default. It can commit before the work ends, or repeat up to 5 s of work after a crash.',
  },
  {
    id: 'redelivery',
    term: 'Redelivery',
    definition:
      'The broker delivers a message again because it got no ack in time. Causes are a crash, a lost ack, a lease that expired, or a rebalance.',
  },
  {
    id: 'in-flight-message',
    term: 'In-flight message',
    definition:
      'A message that a consumer has received but not yet acknowledged. SQS hides it from other consumers until the visibility timeout ends.',
  },
  {
    id: 'auto-offset-reset',
    term: 'auto.offset.reset',
    definition:
      'The Kafka consumer setting that decides where a group starts when it has no valid committed offset. The default `latest` skips all existing messages; `earliest` starts at the oldest retained message.',
  },
  {
    id: 'idempotent-producer',
    term: 'Idempotent producer',
    definition:
      'A Kafka producer mode (`enable.idempotence=true`) that adds a producer id and a sequence number per partition. The broker drops duplicate retries inside one producer session only.',
  },
  {
    id: 'kafka-transaction',
    term: 'Kafka transaction',
    definition:
      'A producer feature (`transactional.id`) that writes to several partitions and commits consumer offsets as one atomic unit. It covers only Kafka topics, not databases or external calls.',
  },
  {
    id: 'kafka-read-committed',
    term: 'read_committed (Kafka)',
    definition:
      'A Kafka consumer isolation level that hides messages of open or aborted transactions. The default is `read_uncommitted`, which shows them.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd12-2-consume-loop',
    title: 'Crash points in the consume loop',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'q', kind: 'queue', label: 'receipts', sub: 'SQS standard', col: 0, row: 0 },
      { id: 'c', kind: 'service', label: 'consumer', col: 1, row: 0 },
      { id: 'db', kind: 'external', label: 'email provider', col: 2, row: 0 },
      { id: 'n', kind: 'note', label: 'crash points', sub: 'A: after ack', col: 1, row: 1 },
    ],
    edges: [
      { id: 'recv', from: 'q', to: 'c', kind: 'async', label: 'receive' },
      { id: 'work', from: 'c', to: 'db', kind: 'sync', label: 'send email' },
      { id: 'ack', from: 'c', to: 'q', kind: 'sync', label: 'delete', labelSide: 'b' },
    ],
    steps: [
      { caption: 'Step 1: the consumer receives a message. SQS hides it while the consumer works.', active: ['q', 'c', 'recv'], packet: 'recv' },
      {
        caption: 'Ack first: the consumer deletes the message, then the process dies before the email. The message is lost: at-most-once.',
        active: ['c', 'q', 'ack'],
        packet: 'ack',
        failed: ['work'],
      },
      { caption: 'Ack last: the consumer sends the email first.', active: ['c', 'db', 'work'], packet: 'work' },
      {
        caption: 'The process dies before the delete. The message returns, and a second email goes out: at-least-once.',
        active: ['c', 'q'],
        failed: ['ack'],
      },
      {
        caption: 'The delete call times out on the network. The consumer cannot know if SQS removed the message, so a duplicate is still possible.',
        active: ['c', 'q', 'ack'],
        failed: ['ack'],
        packet: 'ack',
      },
    ],
  },
  {
    id: 'd12-2-offset-commit',
    title: 'A commit that passes the work',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'p', kind: 'queue', label: 'orders P3', sub: 'offsets 100-110', col: 0, row: 0 },
      { id: 'c1', kind: 'process', label: 'consumer A', sub: 'done to 105', col: 1, row: 0 },
      { id: 'cm', kind: 'note', label: 'committed 110', sub: 'auto commit', col: 2, row: 0 },
      { id: 'c2', kind: 'process', label: 'consumer B', sub: 'starts at 110', col: 1, row: 1 },
      { id: 'lost', kind: 'note', label: '106-109 lost', sub: 'never processed', col: 2, row: 1 },
    ],
    edges: [
      { id: 'poll', from: 'p', to: 'c1', kind: 'async', label: 'poll 100-109' },
      { id: 'commit', from: 'c1', to: 'cm', kind: 'sync', label: 'commit 110' },
      { id: 'resume', from: 'p', to: 'c2', kind: 'async', label: 'from 110' },
    ],
    steps: [
      { caption: 'Consumer A polls offsets 100 to 109 and starts the work in the background.', active: ['p', 'c1', 'poll'], packet: 'poll' },
      {
        caption: 'The handler returns before the work ends. Auto commit stores 110, the next offset to read.',
        active: ['c1', 'cm', 'commit'],
        packet: 'commit',
      },
      { caption: 'Consumer A crashes. It finished only offsets 100 to 105.', active: ['c1'], failed: ['c1'] },
      {
        caption: 'Consumer B takes the partition and starts at 110. Offsets 106 to 109 are never processed, and no error is logged.',
        active: ['p', 'c2', 'resume', 'lost'],
        packet: 'resume',
        failed: ['lost'],
      },
    ],
  },
  {
    id: 'd12-2-eos-boundary',
    title: 'What a Kafka transaction covers',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'in', kind: 'queue', label: 'payments.v1', sub: 'input topic', col: 0, row: 0 },
      { id: 'proc', kind: 'service', label: 'processor', sub: 'transactional.id', col: 1, row: 0 },
      { id: 'out', kind: 'queue', label: 'ledger.v1', sub: 'output topic', col: 2, row: 0 },
      { id: 'offs', kind: 'queue', label: 'group offsets', sub: '__consumer_offsets', col: 1, row: 1 },
      { id: 'db', kind: 'external', label: 'PostgreSQL', sub: 'outside', col: 0, row: 2 },
      { id: 'mail', kind: 'external', label: 'email API', sub: 'outside', col: 2, row: 2 },
    ],
    edges: [
      { id: 'read', from: 'in', to: 'proc', kind: 'async', label: 'read' },
      { id: 'write', from: 'proc', to: 'out', kind: 'async', label: 'write' },
      { id: 'commit', from: 'proc', to: 'offs', kind: 'async', label: 'commit' },
      { id: 'sql', from: 'proc', to: 'db', kind: 'sync', label: 'INSERT' },
      { id: 'send', from: 'proc', to: 'mail', kind: 'sync', label: 'POST /send' },
    ],
    groups: [{ id: 'tx', label: 'Kafka transaction', col: 0, row: 0, w: 3, h: 2 }],
    steps: [
      { caption: 'The processor reads a payment from the input topic.', active: ['in', 'proc', 'read'], packet: 'read' },
      {
        caption: 'It writes the output message and commits the input offset in one Kafka transaction. Both happen, or neither.',
        active: ['tx', 'out', 'offs', 'write', 'commit'],
        packet: 'write',
      },
      {
        caption: 'Consumers of the output topic with `read_committed` see the message only after the commit.',
        active: ['out', 'tx'],
      },
      {
        caption: 'The INSERT and the email are outside the transaction. After an abort and a retry, they run a second time.',
        active: ['db', 'mail', 'sql', 'send'],
        failed: ['sql', 'send'],
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '12.2',
  title: 'Delivery semantics',
  minutes: 22,
  objectives: [
    'Predict duplicate and lost messages when a consumer acknowledges before or after work.',
    'Name the crash point in a consume loop that causes a loss and the one that causes a duplicate.',
    'Explain why a network cannot give exactly-once delivery, and state which steps an exactly-once claim covers end to end.',
  ],
  pretest: [
    {
      id: '12.2.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A consumer receives an SQS message, deletes it, and then writes a row to PostgreSQL. The pod is killed between the delete and the write. What happens to that message?',
      options: [
        {
          id: 'a',
          text: 'It is lost. SQS removed it, and no row exists.',
          correct: true,
          why: 'The ack came before the work. Nothing remains to deliver again, and no error appears anywhere.',
        },
        {
          id: 'b',
          text: 'SQS delivers it again after the visibility timeout.',
          correct: false,
          why: 'Redelivery happens only for messages that were not deleted. This message was deleted before the crash.',
        },
        {
          id: 'c',
          text: 'It moves to the dead-letter queue.',
          correct: false,
          why: 'A DLQ receives messages that were received too many times without a delete. A deleted message never goes there.',
        },
        {
          id: 'd',
          text: 'The row is written twice.',
          correct: false,
          why: 'Duplicates come from the other order: work first, ack second, crash in between.',
        },
      ],
      explanation: 'Ack before work gives at-most-once: a crash loses the message. Ack after work gives at-least-once: a crash repeats it.',
    },
    {
      id: '12.2.p2',
      type: 'choice',
      exercise: 'predict',
      prompt: 'A vendor page says its queue gives "exactly-once delivery". Your consumer writes to a database and then acknowledges. Can your consumer still write the same message twice?',
      options: [
        {
          id: 'a',
          text: 'Yes. If the consumer crashes or the ack is lost after the write, the message comes again.',
          correct: true,
          why: 'The broker cannot know whether your database write happened. The claim covers only the broker side.',
        },
        {
          id: 'b',
          text: 'No. Exactly-once means the broker never sends a message twice.',
          correct: false,
          why: 'An ack can be lost on the network. The broker must then choose between sending again and risking a loss.',
        },
        {
          id: 'c',
          text: 'No, if the consumer uses a transaction in the database.',
          correct: false,
          why: 'The database transaction and the broker ack are two systems. A crash between the commit and the ack still causes a redelivery.',
        },
      ],
      explanation:
        'Exactly-once is a claim inside a boundary. Your database and your external calls are outside the boundary unless you make them idempotent.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'A receipt consumer deletes each SQS message right after `ReceiveMessage`, then sends the email. A deploy kills the consumer processes 10 s after SIGTERM. After the deploy, 312 customers have no receipt.',
    },
    {
      kind: 'p',
      text: 'The previous version deleted after the email. It sent about 2% duplicate receipts during each deploy. An agent moved the delete to the top "to stop duplicates". It changed duplicates into silent loss.',
    },
  ],
  segments: [
    {
      id: '12.2.s1',
      heading: 'The consume loop',
      blocks: [
        {
          kind: 'p',
          text: 'A consumer does three steps: receive, work, and {{term:message-ack|acknowledge}}. A crash can happen between any two steps. While the consumer works, the message is an {{term:in-flight-message|in-flight message}}.',
        },
        {
          kind: 'p',
          text: 'The ack itself is a network call. It can time out, so the consumer does not know if the broker got it. This is the {{term:unknown-outcome|unknown outcome}} of lesson 05.5.',
        },
        { kind: 'diagram', diagramId: 'd12-2-consume-loop', caption: 'Step through the crash points: one loses the message, one repeats it.' },
      ],
    },
    {
      id: '12.2.s2',
      heading: 'At-most-once and at-least-once',
      blocks: [
        {
          kind: 'p',
          text: 'Ack before work gives {{term:at-most-once|at-most-once}}: a crash after the ack loses the message. Ack after work gives {{term:at-least-once-delivery|at-least-once}}: a crash after the work causes a {{term:redelivery|redelivery}} and a duplicate.',
        },
        {
          kind: 'table',
          head: ['Crash point', 'Ack before work', 'Ack after work'],
          rows: [
            ['After receive, before work', 'Lost if the ack was sent', 'Redelivered, done once'],
            ['After work, before ack', 'Not possible: ack already sent', 'Redelivered: duplicate'],
            ['Ack lost on the network', 'Lost if the broker got the ack and the work then fails', 'Duplicate if the broker did not get the ack'],
            ['During work, partial effects', 'Lost, partial effects stay', 'Redelivered, partial effects repeat'],
          ],
        },
        {
          kind: 'p',
          text: 'SQS standard, Kafka with a commit after the work, Pub/Sub by default, and Service Bus peek-lock are all at-least-once. For most business data, a loss is worse than a duplicate, because you can remove the effect of a duplicate.',
        },
        {
          kind: 'ask',
          question: 'Why did the agent change make the deploy worse, even though duplicates stopped?',
          answer:
            'A duplicate receipt is visible and harmless. A missing receipt is invisible: no error, no retry, no alert. The agent traded a problem that the consumer can fix with dedupe for a loss that nobody sees.',
        },
      ],
    },
    {
      id: '12.2.s3',
      heading: 'Kafka offsets are positions',
      blocks: [
        {
          kind: 'p',
          text: 'An {{term:offset-commit|offset commit}} stores the next offset to read for a partition. It is not an ack per message. Commit 110, and offsets 100 to 109 all count as done.',
        },
        {
          kind: 'p',
          text: 'The Java client uses {{term:kafka-auto-commit|auto commit}} by default: `enable.auto.commit=true` with `auto.commit.interval.ms=5000`. It commits offsets of records that poll returned. If the work runs outside the poll loop, the commit can pass the work.',
        },
        {
          kind: 'p',
          text: 'In the KafkaJS-style API, the client marks an offset done when the `eachMessage` promise resolves. A handler that does not `await` its work resolves at once. The offset then commits before the work ends.',
        },
        { kind: 'diagram', diagramId: 'd12-2-offset-commit', caption: 'The commit passed the work. A crash loses offsets 106 to 109.' },
      ],
    },
    {
      id: '12.2.s4',
      heading: 'Effectively once, and what exactly-once covers',
      blocks: [
        {
          kind: 'p',
          text: 'Exactly-once delivery is not possible across a network, because an ack can be lost. {{term:effectively-once|Effectively-once processing}} is at-least-once delivery plus an idempotent consumer, which lesson 12.4 teaches.',
        },
        {
          kind: 'p',
          text: 'Kafka has two features that an {{term:exactly-once-claim|exactly-once claim}} usually means. The {{term:idempotent-producer|idempotent producer}} lets the broker drop duplicate retries inside one producer session. A restarted process, or code that sends again, makes a new duplicate.',
        },
        {
          kind: 'p',
          text: 'A {{term:kafka-transaction|Kafka transaction}} writes output messages and commits input offsets as one unit. Consumers must use {{term:kafka-read-committed|read_committed}}, or they see aborted messages. The default isolation level is `read_uncommitted`.',
        },
        { kind: 'diagram', diagramId: 'd12-2-eos-boundary', caption: 'The guarantee ends at the Kafka boundary. The database and the email are outside.' },
        {
          kind: 'notice',
          level: 'caution',
          text: 'SQS FIFO removes a duplicate send with the same deduplication id only inside a 5-minute window. A resend after 6 minutes is a new message. No queue makes your consumer side effects exactly-once.',
        },
      ],
    },
    {
      id: '12.2.s5',
      heading: 'Shutdown and new consumer groups',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'On SIGTERM, stop receiving new messages.',
            'Finish the in-flight work.',
            'Delete the finished messages, or commit their offsets.',
            'Close the client and exit before the grace period ends.',
          ],
        },
        {
          kind: 'p',
          text: 'A new Kafka group, or a group whose offsets expired, starts at {{term:auto-offset-reset|auto.offset.reset}}. The default is `latest`, so the group skips every existing message. Kafka deletes the offsets of an empty group after `offsets.retention.minutes`, 7 days by default.',
        },
        {
          kind: 'ask',
          question: 'A consumer group is stopped for 9 days for a migration. What happens when it starts again with default settings?',
          answer:
            'Its committed offsets expired after 7 days. The group starts at `latest`, so it shows zero lag and skips 9 days of messages. Set `earliest` where a gap is not acceptable, and record the offsets before a long stop.',
        },
      ],
    },
  ],
  worked: {
    title: 'Predict loss and duplicates after a kill',
    problem: [
      {
        kind: 'p',
        text: 'The consumer below handles a batch of 10 messages in parallel. Receipts use ack-first; notices use ack-last. Kubernetes sends SIGKILL during the batch. The log shows the last lines before the kill.',
      },
      {
        kind: 'artifact',
        artifact: {
          title: 'consumers/notify.ts (excerpt)',
          language: 'ts',
          lines: [
            'async function handle(m: Message) {',
            '  const evt = JSON.parse(m.Body!) as NotifyEvent;',
            "  if (evt.type === 'receipt') {",
            '    await del(m); // ack first',
            '    await mailer.send(evt);',
            '  } else {',
            '    await mailer.send(evt);',
            '    await del(m); // ack last',
            '  }',
            '}',
            'await Promise.all(Messages.map(handle));',
          ],
        },
      },
      {
        kind: 'artifact',
        artifact: {
          title: 'consumer log before SIGKILL',
          language: 'log',
          lines: [
            'm1 receipt deleted | m1 sent',
            'm2 notice  sent    | m2 deleted',
            'm3 receipt deleted | m3 sent',
            'm4 notice  sent    | m4 deleted',
            'm5 receipt deleted',
            'm6 receipt deleted',
            'm7 notice  sent',
            'm8 notice  (no log line)',
            'm9 receipt (no log line)',
            'm10 notice (no log line)',
          ],
        },
      },
    ],
    steps: [
      { text: 'Mark the three loop steps: receive is the batch, work is `mailer.send`, and the ack is `del`.', fade: 0 },
      { text: 'Find the ack position per branch: receipts ack on line 4 before the work; notices ack on line 8 after it.', fade: 0 },
      { text: 'Mark the crash point: the kill happened while m5 to m10 were in flight.', fade: 0 },
      {
        text: 'Duplicates: work finished but no ack. m7 was sent and not deleted. SQS delivers it again, and the customer gets a second notice.',
        fade: 1,
      },
      {
        text: 'Losses: ack finished but no work. m5 and m6 were deleted and never sent. Nothing delivers them again.',
        fade: 1,
      },
      {
        text: 'Safe: m8, m9, and m10 have no ack and no work, so they return once. Fix: ack after the work in both branches, add a dedupe on the event id, and drain on SIGTERM.',
        fade: 2,
      },
    ],
    result: 'Two lost receipts (m5, m6), one duplicate notice (m7), and three clean redeliveries. The ack position, not the crash, decides which is which.',
  },
  failureModes: [
    {
      title: 'Ack before work',
      symptom: 'After each deploy, some customers get no email. Nobody finds an error.',
      signals:
        'Sent emails are fewer than received messages by about the number in flight at deploy time. The DLQ is empty, and the consumer logs no errors.',
      fix: 'Delete or commit after the work. Add a graceful shutdown that drains in-flight work inside the grace period.',
    },
    {
      title: 'Duplicates after a crash',
      symptom: 'Customers get two receipts after a restart or a deploy.',
      signals:
        'The duplicate receipt count spikes at deploy and restart times. With Kafka auto commit, up to about 5 s of messages per partition repeat after a crash.',
      fix: 'Make the consumer idempotent (lesson 12.4). Do not try to remove all duplicates with commit timing, because a lost ack still causes one.',
    },
    {
      title: 'A new or expired group skips messages',
      symptom: 'A downstream table has a gap of 9 days after a consumer group returns from a long stop.',
      signals: 'The group restarts with zero lag at once. The first processed offset is near the log end, not near the last processed record.',
      fix: 'Set `auto.offset.reset=earliest` where a gap is not acceptable. Alert on stopped groups. Record the offsets before a planned long stop.',
    },
  ],
  drill: {
    id: '12.2.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt: 'An agent wrote two consumers. Review both. Mark each line with a defect that can lose messages.',
    artifact: {
      title: 'consumers/receipts.ts and consumers/orders.ts (agent output)',
      language: 'ts',
      lines: [
        '// consumers/receipts.ts',
        "import { SQSClient, ReceiveMessageCommand, DeleteMessageCommand, type Message } from '@aws-sdk/client-sqs';",
        "import { setTimeout as sleep } from 'node:timers/promises';",
        "import { sendReceiptEmail } from './mailer';",
        '',
        "const sqs = new SQSClient({ region: 'eu-west-1' });",
        'const QUEUE_URL = process.env.RECEIPTS_QUEUE_URL!;',
        'const inFlight = new Set<Promise<void>>();',
        'let running = true;',
        '',
        'async function handle(msg: Message) {',
        '  const receipt = JSON.parse(msg.Body!) as ReceiptEvent;',
        '  await sqs.send(new DeleteMessageCommand({ QueueUrl: QUEUE_URL, ReceiptHandle: msg.ReceiptHandle }));',
        '  await sendReceiptEmail(receipt.customerEmail, receipt.orderId);',
        '}',
        '',
        'export async function pollReceipts() {',
        '  while (running) {',
        '    const { Messages = [] } = await sqs.send(',
        '      new ReceiveMessageCommand({ QueueUrl: QUEUE_URL, MaxNumberOfMessages: 10, WaitTimeSeconds: 20 }),',
        '    );',
        '    for (const msg of Messages) {',
        '      const p = handle(msg).finally(() => inFlight.delete(p));',
        '      inFlight.add(p);',
        '    }',
        '    await Promise.allSettled([...inFlight]); // finish this batch before the next receive',
        '  }',
        '}',
        '',
        "process.on('SIGTERM', async () => {",
        '  running = false; // stop polling',
        '  await Promise.race([Promise.allSettled([...inFlight]), sleep(25_000)]); // pod grace period is 30 s',
        '  process.exit(0);',
        '});',
        '',
        '// consumers/orders.ts',
        "import { KafkaJS } from '@confluentinc/kafka-javascript';",
        "import { processOrder } from './fulfilment';",
        '',
        "const kafka = new KafkaJS.Kafka({ kafkaJS: { brokers: ['kafka-1:9092', 'kafka-2:9092', 'kafka-3:9092'] } });",
        "const consumer = kafka.consumer({ kafkaJS: { groupId: 'fulfilment', autoCommit: true, autoCommitInterval: 5000 } });",
        '',
        'await consumer.connect();',
        "await consumer.subscribe({ topics: ['orders.v1'] });",
        'await consumer.run({',
        '  eachMessage: async ({ partition, message }) => {',
        '    const order = JSON.parse(message.value!.toString());',
        '    processOrder(order); // fulfilment takes 2-3 s; do not block the partition',
        "    log.debug({ partition, offset: message.offset }, 'order dispatched');",
        '  },',
        '});',
      ],
    },
    defects: [
      {
        lines: [13],
        title: 'The receipt consumer deletes before it sends',
        why: 'The delete is the ack. A crash, a kill, or a mailer error after line 13 loses the receipt: at-most-once with no error and no retry.',
        fix: 'Send the email first, then delete. Make the send idempotent with the event id, because a crash between the two now gives a duplicate.',
      },
      {
        lines: [48],
        title: 'The Kafka handler does not await its work',
        why: 'The promise resolves at once, so the client marks the offset done, and auto commit stores it within 5 s. A crash or a rebalance during the 2-3 s of work loses those orders. The work also runs with no limit on concurrency.',
        fix: '`await processOrder(order)`. For more throughput, add partitions or consumers, or process in parallel by key with a commit only after the work.',
      },
    ],
    decoys: [
      {
        lines: [32],
        why: 'This is a correct drain. Polling stops, and the process waits up to 25 s for in-flight work, inside the 30 s grace period.',
      },
      {
        lines: [26],
        why: 'Waiting for the batch before the next receive is correct. It limits the in-flight messages to one batch.',
      },
    ],
    explanation:
      'Both defects move the ack ahead of the work. Ask of every consumer: where is the ack, and can the handler return before its work ends? The shutdown code is correct, but it cannot save work that was already acknowledged.',
  },
  retrieval: [
    {
      id: '12.2.r1',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'A Kafka consumer processes a record, inserts a row, and commits the offset after the insert. The broker is unreachable for the commit, and then the consumer restarts. What happens?',
      options: [
        {
          id: 'a',
          text: 'The record is processed again, and the insert runs a second time unless the consumer is idempotent.',
          correct: true,
          why: 'The group restarts at the last stored offset, which is before this record. The work already happened once.',
        },
        {
          id: 'b',
          text: 'The record is lost.',
          correct: false,
          why: 'A loss needs the offset to pass the work. Here the commit failed, so the offset is behind the work.',
        },
        {
          id: 'c',
          text: 'Kafka finds that the row exists and skips the record.',
          correct: false,
          why: 'Kafka knows nothing about your database. Only your consumer can find the duplicate.',
        },
        {
          id: 'd',
          text: 'The consumer blocks until the commit succeeds, so nothing repeats.',
          correct: false,
          why: 'A restart ends the wait. The new process starts from the stored offset.',
        },
      ],
      explanation: 'Commit after work fails toward duplicates. That is the safe direction, if the consumer is idempotent.',
    },
    {
      id: '12.2.r2',
      type: 'match',
      exercise: 'label',
      proofs: ['a'],
      diagramId: 'd12-2-consume-loop',
      prompt: 'Match each crash point in a consume loop to its result.',
      pairs: [
        { id: 'a', left: 'Ack sent, then crash before the work', right: 'Message lost' },
        { id: 'b', left: 'Work done, then crash before the ack', right: 'Duplicate on redelivery' },
        { id: 'c', left: 'Crash after receive, before work and ack', right: 'Redelivered and processed once' },
        { id: 'd', left: 'Handler returns before its work; auto commit runs; then crash', right: 'Lost, with offsets already past it' },
      ],
      explanation: 'Find the ack, find the crash, then compare their order. The result follows.',
    },
    {
      id: '12.2.r3',
      type: 'order',
      exercise: 'order',
      proofs: ['e'],
      prompt: 'Put the steps of a safe consumer shutdown on SIGTERM in order.',
      items: [
        { id: 'a', text: 'Stop receiving or polling new messages.' },
        { id: 'b', text: 'Wait for the in-flight work to finish, up to a limit below the grace period.' },
        { id: 'c', text: 'Delete the finished messages, or commit their offsets.' },
        { id: 'd', text: 'Close the broker client.' },
        { id: 'e', text: 'Exit the process before the grace period ends.' },
      ],
      explanation:
        'Each step closes one crash window. Messages that do not finish in time stay unacknowledged, so they return. They are not lost.',
    },
    {
      id: '12.2.r4',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a', 'e'],
      prompt:
        'A Kafka consumer group was stopped for 9 days. It uses default settings. It restarts and shows zero lag at once. What happened to the messages of those 9 days?',
      options: [
        {
          id: 'a',
          text: 'The group offsets expired after 7 days, so it started at `latest` and skipped them.',
          correct: true,
          why: '`offsets.retention.minutes` defaults to 7 days for an empty group. With no offset, `auto.offset.reset=latest` starts at the log end.',
        },
        {
          id: 'b',
          text: 'The topic deleted them, because retention is 7 days.',
          correct: false,
          why: 'Retention removed only the messages older than 7 days, from the first 2 days of the stop. The last 7 days of messages were still in the log, and the group skipped them.',
        },
        {
          id: 'c',
          text: 'The group processed them at high speed after the restart.',
          correct: false,
          why: 'Zero lag at once means no work was done. 9 days of messages cannot drain in zero time.',
        },
        {
          id: 'd',
          text: 'They are in the dead-letter topic.',
          correct: false,
          why: 'Kafka has no built-in DLQ. Nothing moved the messages.',
        },
      ],
      explanation:
        'Zero lag after a long stop is a warning sign, not good news. Check the first processed offset against the last one before the stop.',
    },
    {
      id: '12.2.r5',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a', 'b'],
      prompt:
        'A design note says that Kafka exactly-once is on (idempotent producer and transactions). So the consumer that charges cards needs no dedupe. The consumer calls a payment API for each message. Is the note correct?',
      options: [
        {
          id: 'a',
          text: 'No. The payment API call is outside the Kafka transaction. A retry after a crash charges the card again.',
          correct: true,
          why: 'Kafka transactions cover only topics and offsets. The consumer needs a dedupe key, for example the event id as the provider idempotency key.',
        },
        {
          id: 'b',
          text: 'Yes. Transactions make the whole read-process-write loop exactly-once.',
          correct: false,
          why: 'Only when the write is to a Kafka topic. An external call cannot roll back with the transaction.',
        },
        {
          id: 'c',
          text: 'Yes, if consumers use `read_committed`.',
          correct: false,
          why: '`read_committed` hides aborted messages from readers. It does not stop your consumer from repeating its own side effects.',
        },
        {
          id: 'd',
          text: 'No, because the idempotent producer is off by default in every client.',
          correct: false,
          why: 'The Java client turns it on by default since Kafka 3.0. Either way, the producer setting does not protect consumer side effects.',
        },
      ],
      explanation:
        'For each "exactly-once" claim, draw the boundary and list the side effects outside it. Each of them needs its own idempotency.',
    },
  ],
  checklist: [
    'The ack or commit comes after the work, not before it.',
    'The handler awaits all of its work before it returns. No background promise outlives the handler.',
    'On SIGTERM the consumer stops receiving, drains in-flight work, acks it, and exits inside the grace period.',
    'The design lists which duplicates it can make, and states what removes their effect.',
    'The design states the start position of a new or long-stopped consumer group (`auto.offset.reset`).',
    'Every "exactly-once" claim names its boundary and the side effects outside it.',
  ],
  glossary: [
    'message-ack',
    'at-most-once',
    'exactly-once-claim',
    'effectively-once',
    'offset-commit',
    'kafka-auto-commit',
    'redelivery',
    'in-flight-message',
    'auto-offset-reset',
    'idempotent-producer',
    'kafka-transaction',
    'kafka-read-committed',
  ],
};
