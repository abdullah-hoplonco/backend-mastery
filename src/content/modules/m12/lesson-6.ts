import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'visibility-timeout',
    term: 'Visibility timeout',
    definition:
      'The time SQS hides a received message from other consumers. Default 30 s, range 0 s to 12 h. If the consumer does not delete the message in time, SQS delivers it again.',
    aws: 'SQS visibility timeout',
    gcp: 'Pub/Sub ack deadline (default 10 s, max 600 s)',
    azure: 'Service Bus lock duration (default 1 min, max 5 min)',
  },
  {
    id: 'message-lease',
    term: 'Lease (message)',
    definition:
      'A time-limited right of one consumer to process a message. The visibility timeout, the Pub/Sub ack deadline, and the Service Bus lock are leases.',
  },
  {
    id: 'visibility-heartbeat',
    term: 'Heartbeat (lease extension)',
    definition:
      'A periodic call that extends the lease while work continues, for example `ChangeMessageVisibility` every 30 s with a new timeout of 60 s. In SQS the total cannot pass 12 h from the first receive.',
  },
  {
    id: 'receive-count',
    term: 'Receive count',
    definition:
      'The number of times a message has been received. SQS returns it as the `ApproximateReceiveCount` attribute when the consumer asks for it.',
  },
  {
    id: 'poison-message',
    term: 'Poison message',
    definition:
      'A message that fails every time, for example because of a malformed body. With no limit, it loops forever and uses consumer capacity.',
  },
  {
    id: 'dead-letter-queue',
    term: 'Dead-letter queue (DLQ)',
    definition:
      'A queue that receives messages that failed too many times. It keeps them out of the main flow for inspection and a later redrive.',
    aws: 'SQS dead-letter queue',
    gcp: 'Pub/Sub dead-letter topic',
    azure: 'Service Bus dead-letter subqueue',
  },
  {
    id: 'redrive-policy',
    term: 'Redrive policy',
    definition:
      'The SQS queue attribute that names the DLQ and `maxReceiveCount`. SQS moves a message to the DLQ when its receive count passes the maximum.',
  },
  {
    id: 'max-receive-count',
    term: 'maxReceiveCount',
    definition:
      'The number of receives (1 to 1,000) before SQS moves a message to the DLQ. Use 3 to 10. A value of 1 sends good messages to the DLQ after one slow attempt.',
  },
  {
    id: 'dlq-redrive',
    term: 'Redrive',
    definition:
      'Moving messages from a DLQ back to the source queue after a fix. In SQS, `StartMessageMoveTask` does it with an optional rate limit.',
  },
  {
    id: 'max-poll-interval',
    term: 'max.poll.interval.ms',
    definition:
      'The Kafka consumer setting for the longest time between two polls, 300 s by default. A consumer that works longer leaves the group, and its partitions move to another consumer.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd12-6-visibility',
    title: 'The lease ends during the work',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'q', kind: 'queue', label: 'invoices', sub: 'timeout 30 s', col: 0, row: 0 },
      { id: 'a', kind: 'process', label: 'consumer A', sub: 'work 48 s', col: 1, row: 0 },
      { id: 'b', kind: 'process', label: 'consumer B', col: 1, row: 1 },
      { id: 'mail', kind: 'external', label: 'email API', col: 2, row: 0 },
    ],
    edges: [
      { id: 'ra', from: 'q', to: 'a', kind: 'async', label: 'receive' },
      { id: 'rb', from: 'q', to: 'b', kind: 'async', label: 'receive again' },
      { id: 'ma', from: 'a', to: 'mail', kind: 'sync', label: 'send invoice' },
      { id: 'mb', from: 'b', to: 'mail', kind: 'sync', label: 'send invoice' },
    ],
    steps: [
      { caption: 'At 0 s, consumer A receives the message. SQS hides it for 30 s.', active: ['q', 'a', 'ra'], packet: 'ra' },
      { caption: 'At 30 s, A is still rendering the PDF. The lease ends, and the message is visible again.', active: ['a', 'q'], failed: ['ra'] },
      {
        caption: 'At 31 s, consumer B receives the same message with a new receipt handle and starts the same work.',
        active: ['q', 'b', 'rb'],
        packet: 'rb',
      },
      {
        caption: 'At 48 s, A sends the invoice. At 79 s, B sends it again. The customer gets two copies, and both consumers used CPU for one invoice.',
        active: ['a', 'b', 'mail', 'ma', 'mb'],
        packet: 'mb',
        failed: ['mail'],
      },
    ],
  },
  {
    id: 'd12-6-dlq',
    title: 'Source queue, DLQ, alarm, and redrive',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'prod', kind: 'service', label: 'billing', sub: 'producer', col: 0, row: 0 },
      { id: 'src', kind: 'queue', label: 'invoices', sub: 'retention 4 d', col: 1, row: 0 },
      { id: 'cons', kind: 'service', label: 'invoice worker', col: 2, row: 0 },
      { id: 'dlq', kind: 'queue', label: 'invoices-dlq', sub: 'retention 14 d', col: 1, row: 1 },
      { id: 'alarm', kind: 'note', label: 'alarm: DLQ > 0', sub: 'owner: billing', col: 2, row: 1 },
    ],
    edges: [
      { id: 'send', from: 'prod', to: 'src', kind: 'async', label: 'send' },
      { id: 'recv', from: 'src', to: 'cons', kind: 'async', label: 'receive' },
      { id: 'move', from: 'src', to: 'dlq', kind: 'async', label: 'count > 5' },
      { id: 'redrive', from: 'dlq', to: 'src', kind: 'async', label: 'redrive', labelSide: 'b' },
      { id: 'watch', from: 'dlq', to: 'alarm', kind: 'link', label: 'visible > 0' },
    ],
    steps: [
      { caption: 'The producer sends invoices. The worker receives them.', active: ['prod', 'src', 'cons', 'send', 'recv'], packet: 'recv' },
      {
        caption: 'A malformed message fails five times. On the next receive, SQS moves it to the DLQ instead.',
        active: ['src', 'dlq', 'move'],
        packet: 'move',
      },
      { caption: 'The first DLQ message fires an alarm to the owning team.', active: ['dlq', 'alarm', 'watch'] },
      {
        caption: 'After the fix, the team redrives the DLQ to the source queue at a limited rate. The idempotent consumer absorbs any message that was partly done.',
        active: ['dlq', 'src', 'redrive'],
        packet: 'redrive',
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '12.6',
  title: 'Visibility timeouts, retries, and dead-letter queues',
  minutes: 25,
  objectives: [
    'Find a visibility-timeout defect, and design a dead-letter policy with alerts.',
    'Calculate a visibility timeout from the processing p99, and set a retry delay with backoff.',
    'Diagnose a redelivery loop from queue metrics, and select the first mitigation.',
  ],
  pretest: [
    {
      id: '12.6.p1',
      type: 'choice',
      exercise: 'predict',
      prompt: 'An SQS consumer takes 48 s per message. The visibility timeout is 30 s, the default. What happens to each message?',
      options: [
        {
          id: 'a',
          text: 'It becomes visible again at 30 s, and a second consumer processes it too.',
          correct: true,
          why: 'The lease ends before the delete. SQS cannot know that the first consumer is still working.',
        },
        {
          id: 'b',
          text: 'SQS extends the timeout because the consumer is still connected.',
          correct: false,
          why: 'SQS has no connection to watch. Only an explicit `ChangeMessageVisibility` call extends the lease.',
        },
        {
          id: 'c',
          text: 'The delete at 48 s fails, and the message goes to the DLQ.',
          correct: false,
          why: 'The message goes to the DLQ only after more receives than `maxReceiveCount`, and only if a redrive policy exists.',
        },
      ],
      explanation: 'A lease shorter than the work makes every slow message a duplicate and multiplies the load.',
    },
    {
      id: '12.6.p2',
      type: 'choice',
      exercise: 'predict',
      prompt: 'A queue has no DLQ. Twelve messages have a malformed body, and the consumer throws on each. What happens to them?',
      options: [
        {
          id: 'a',
          text: 'They return after each visibility timeout and fail again, until retention deletes them.',
          correct: true,
          why: 'With no redrive policy, nothing stops the loop. Each attempt uses a consumer slot.',
        },
        {
          id: 'b',
          text: 'SQS deletes them after 3 failures.',
          correct: false,
          why: 'SQS does not count failures. With no redrive policy, there is no limit.',
        },
        {
          id: 'c',
          text: 'The consumer skips them because they failed before.',
          correct: false,
          why: 'Only if the code reads the receive count and acts on it. The default consumer does not.',
        },
      ],
      explanation: 'Every queue needs a DLQ, so that a poison message leaves the main flow after a few tries.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'An invoice consumer makes PDFs. Processing p99 is 48 s at month end. The visibility timeout is 30 s, the default.',
    },
    {
      kind: 'p',
      text: '`NumberOfMessagesReceived` is 4x `NumberOfMessagesDeleted`. Consumer CPU is 100%. Customers get 3 copies of one invoice. The queue has no DLQ, and twelve malformed messages each show `ApproximateReceiveCount` above 2,000.',
    },
  ],
  segments: [
    {
      id: '12.6.s1',
      heading: 'The lease',
      blocks: [
        {
          kind: 'p',
          text: 'On receive, SQS hides the message for the {{term:visibility-timeout|visibility timeout}}. This is a {{term:message-lease|lease}}. If the consumer does not delete the message in time, the message returns, and another consumer gets it with a new receipt handle.',
        },
        { kind: 'diagram', diagramId: 'd12-6-visibility', caption: 'Step through: the lease ends at 30 s, and a second consumer repeats the work.' },
        {
          kind: 'p',
          text: 'Set the timeout above the processing p99.9 with a margin. For variable work, use a {{term:visibility-heartbeat|heartbeat}}: call `ChangeMessageVisibility` while the work runs. SQS allows at most 12 h from the first receive.',
        },
        {
          kind: 'p',
          text: 'Kafka has the same risk. Work longer than {{term:max-poll-interval|max.poll.interval.ms}}, 300 s by default, removes the consumer from the group. Its partitions move, and the new owner repeats the uncommitted work.',
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'A change to the queue visibility timeout applies only to messages received after the change. Messages already in flight keep their old timeout.',
        },
      ],
    },
    {
      id: '12.6.s2',
      heading: 'Retries with backoff',
      blocks: [
        {
          kind: 'p',
          text: 'A failed message returns after the visibility timeout. That is a fixed delay with no backoff. To add backoff, read the {{term:receive-count|receive count}} and call `ChangeMessageVisibility` with an exponential delay and jitter (05.7).',
        },
        {
          kind: 'table',
          head: ['Receive count', 'Delay before next try', 'Action'],
          rows: [
            ['1', '30 s', 'Retry'],
            ['2', '60 s', 'Retry'],
            ['3', '120 s', 'Retry'],
            ['4', '240 s', 'Retry'],
            ['5', '-', 'Next receive moves it to the DLQ (`maxReceiveCount` 5)'],
          ],
        },
        {
          kind: 'p',
          text: 'Classify the error first. A timeout or a 503 from a dependency is retryable. A validation or schema error is not: send that message to the DLQ at once, because each retry fails the same way.',
        },
        {
          kind: 'ask',
          question: 'A dependency is down for 10 minutes, and every message fails. What does a fixed 30 s retry do to the dependency?',
          answer:
            'Every in-flight message tries again every 30 s, so the dependency gets the full load while it tries to recover. Backoff with jitter spreads the retries and lowers the load. The receive count also grows more slowly, so fewer good messages reach the DLQ.',
        },
      ],
    },
    {
      id: '12.6.s3',
      heading: 'Dead-letter queue',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:redrive-policy|redrive policy}} moves a message to the {{term:dead-letter-queue|dead-letter queue (DLQ)}} after {{term:max-receive-count|maxReceiveCount}} receives. Use 3 to 10. A value of 1 sends a good message to the DLQ after one slow attempt.',
        },
        {
          kind: 'list',
          items: [
            'The DLQ must have the same type (standard or FIFO), account, and Region as the source.',
            'A standard DLQ keeps the original enqueue time. Retention counts from the first send, not from the move.',
            'So set DLQ retention longer than source retention, for example 14 days for a 4-day source.',
          ],
        },
        { kind: 'diagram', diagramId: 'd12-6-dlq', caption: 'Step through: poison message, DLQ, alarm, and redrive.' },
      ],
    },
    {
      id: '12.6.s4',
      heading: 'Alerts and redrive',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:poison-message|poison message}} in a DLQ with no alarm and no owner is silent loss. Alarm on DLQ `ApproximateNumberOfMessagesVisible > 0`. Also alarm on source `ApproximateAgeOfOldestMessage`, which shows a stuck flow.',
        },
        {
          kind: 'list',
          ordered: true,
          items: [
            'The alarm fires on the first DLQ message and pages the owning team.',
            'Inspect a sample of messages and the consumer errors.',
            'Fix the consumer or the producer.',
            'Start a {{term:dlq-redrive|redrive}} with `StartMessageMoveTask` and a rate limit, for example 50 messages/s.',
            'Check that the DLQ is empty and that the source flow is normal.',
          ],
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'A redrive delivers messages that may have partly succeeded before. The consumer must be idempotent (12.4), and its dedupe window must cover the DLQ retention.',
        },
      ],
    },
  ],
  worked: {
    title: 'Diagnose the invoice redelivery loop',
    problem: [
      {
        kind: 'p',
        text: 'Month end, 08:00 to 12:00. Customers report 3 copies of each invoice. Use the panels and the log to find the cause and select the first mitigation. Hints are in the panel titles.',
      },
      {
        kind: 'metric',
        chart: {
          title: 'invoices queue: received vs deleted (per minute)',
          unit: 'messages/min',
          x: ['08:00', '09:00', '10:00', '11:00', '12:00'],
          series: [
            { label: 'NumberOfMessagesReceived', points: [400, 1600, 2200, 2400, 2400] },
            { label: 'NumberOfMessagesDeleted', points: [400, 520, 560, 600, 600] },
          ],
        },
      },
      {
        kind: 'metric',
        chart: {
          title: 'invoices queue: depth and age',
          unit: 'messages / hours',
          x: ['08:00', '09:00', '10:00', '11:00', '12:00'],
          series: [
            { label: 'Visible (thousands)', points: [0.2, 9, 25, 41, 57] },
            { label: 'NotVisible (thousands)', points: [0.1, 0.8, 1.1, 1.2, 1.2] },
            { label: 'AgeOfOldestMessage (hours)', points: [61, 62, 63, 64, 65] },
          ],
        },
      },
      {
        kind: 'artifact',
        artifact: {
          title: 'invoice-worker log (the error line repeats all day for twelve message ids)',
          language: 'log',
          lines: [
            '{"level":"error","time":"2026-11-30T11:42:07.311Z","msg":"invoice failed","messageId":"6f1c2a9e-0b4d-4e8f-9a1b-3c5d7e9f1a2b","receiveCount":2147,"error":"TypeError: Cannot read properties of undefined (reading \'lines\')"}',
            '{"level":"info","time":"2026-11-30T11:42:09.870Z","msg":"invoice sent","invoiceId":"INV-2026-118342","durationMs":47210,"receiveCount":3}',
          ],
        },
      },
    ],
    steps: [
      { text: 'Read the panels: received is 4x deleted, so the queue delivers most messages several times.', fade: 0 },
      {
        text: 'Find two causes. The 30 s timeout is below the 48 s p99, so slow invoices repeat. Twelve poison messages loop with no DLQ, at receive counts above 2,000 and an age of 65 hours.',
        fade: 1,
      },
      {
        text: 'First mitigation: raise the queue visibility timeout to 300 s, and add a DLQ with `maxReceiveCount` 5. The poison messages move to the DLQ on their next receive.',
        fade: 1,
      },
      {
        text: 'Reject "restart all consumers". In-flight messages return at once, the timeout is still 30 s, and the loop continues.',
        fade: 2,
      },
      {
        text: 'Reject "purge the queue". It deletes about 57,000 good invoices with the twelve bad ones.',
        fade: 2,
      },
      {
        text: 'Estimate the waste: 4 receives per delete means 3 extra runs of 48 s for each slow invoice. That is why CPU is at 100%.',
        fade: 0,
      },
      {
        text: 'Root-cause actions: a heartbeat that extends the lease, and error classification that sends schema errors to the DLQ at once. Add a DLQ alarm with an owner and a redrive runbook.',
        fade: 0,
      },
    ],
    result:
      'Two causes, one fast mitigation. The longer lease stops the duplicates for new receives, and the DLQ removes the poison loop. Neither needs a code deploy.',
  },
  failureModes: [
    {
      title: 'Timeout shorter than the work',
      symptom: 'Customers get duplicate side effects, and consumer CPU rises with no rise in real traffic.',
      signals:
        '`NumberOfMessagesReceived` is much larger than `NumberOfMessagesDeleted`. One `MessageId` appears in the logs of two consumers at the same time.',
      fix: 'Set the timeout above the p99.9 with a margin, or extend it with a heartbeat. Make the consumer idempotent for the duplicates that remain.',
    },
    {
      title: 'Poison message with no DLQ',
      symptom: 'A few messages use consumer capacity all day, and the backlog of good messages grows.',
      signals:
        'A few messages have receive counts in the thousands. One error repeats every 30 s with the same `MessageId`. `ApproximateAgeOfOldestMessage` grows for days.',
      fix: 'Add a DLQ with `maxReceiveCount` 3 to 10. Send non-retryable errors to the DLQ at once.',
    },
    {
      title: 'DLQ expiry',
      symptom: 'Failed messages disappear before anybody fixes the cause.',
      signals:
        'The DLQ count falls with no redrive and no consumer. The DLQ retention equals the source retention, so messages expire soon after they arrive.',
      fix: 'Set DLQ retention to 14 days, longer than the 4-day source retention. Alarm on the first DLQ message.',
    },
  ],
  drill: {
    id: '12.6.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt: 'An agent wrote the queue setup and the worker for invoices. Review both. Mark each line with a defect.',
    artifact: {
      title: 'invoices/queues.json and invoices/worker.ts (agent output)',
      language: 'text',
      lines: [
        '// queues.json',
        '{',
        '  "invoices": {',
        '    "VisibilityTimeout": "30",',
        '    "MessageRetentionPeriod": "345600",',
        '    "ReceiveMessageWaitTimeSeconds": "20",',
        '    "RedrivePolicy": "{\\"deadLetterTargetArn\\":\\"arn:aws:sqs:eu-west-1:111122223333:invoices-dlq\\",\\"maxReceiveCount\\":\\"5\\"}"',
        '  },',
        '  "invoices-dlq": {',
        '    "MessageRetentionPeriod": "345600"',
        '  },',
        '  "alarms": [',
        '    { "name": "invoices-age", "metric": "ApproximateAgeOfOldestMessage", "queue": "invoices", "threshold": 900, "notify": "pager-billing" }',
        '  ]',
        '}',
        '',
        '// worker.ts',
        '// Processing time: p50 9 s, p99 48 s at month end (PDF render + upload).',
        'export async function handle(msg: Message) {',
        '  const job = parseInvoiceJob(msg.Body!);',
        '  const pdf = await renderInvoicePdf(job);',
        '  await s3.send(new PutObjectCommand({ Bucket: BUCKET, Key: `invoices/${job.invoiceId}.pdf`, Body: pdf }));',
        '  await mailer.sendInvoice(job.customerId, job.invoiceId, { idempotencyKey: job.eventId });',
        '  await sqs.send(new DeleteMessageCommand({ QueueUrl: QUEUE_URL, ReceiptHandle: msg.ReceiptHandle }));',
        '}',
      ],
    },
    defects: [
      {
        lines: [4],
        title: 'Visibility timeout below the processing p99',
        why: 'The worker documents a p99 of 48 s, and the lease is 30 s with no heartbeat. At month end, every slow invoice is processed two or more times, and the extra work raises latency for all.',
        fix: 'Set the timeout above the p99.9 with a margin, for example 180 s. Or extend the lease with `ChangeMessageVisibility` every 30 s while the work runs.',
      },
      {
        lines: [10],
        title: 'DLQ retention equals source retention',
        why: 'A standard DLQ keeps the original enqueue time. A message that spent 3 days in the source expires 1 day after it reaches the DLQ.',
        fix: 'Set the DLQ `MessageRetentionPeriod` to 1209600 (14 days).',
      },
      {
        lines: [13],
        title: 'No alarm on the DLQ',
        why: 'The only alarm watches the source age. A poison message moves to the DLQ, the source age stays normal, and nobody learns about the failed invoice until it expires.',
        fix: 'Add an alarm on `invoices-dlq` `ApproximateNumberOfMessagesVisible > 0` that pages the owning team, and link a redrive runbook.',
      },
    ],
    decoys: [
      {
        lines: [7],
        why: '`maxReceiveCount` 5 is in the 3-10 range. Transient failures get several tries, and poison messages leave after five.',
      },
      {
        lines: [23],
        why: 'The event id as the mailer idempotency key is correct. It stops a duplicate email if a redelivery happens.',
      },
    ],
    explanation:
      'A queue setup is a reliability contract. Check the lease against the measured work time and the DLQ retention against the source. Check that someone is paged on the first DLQ message.',
  },
  retrieval: [
    {
      id: '12.6.r1',
      type: 'drill',
      exercise: 'drill',
      proofs: ['e', 'a'],
      prompt:
        'Failure drill. At 14:05 a new version of the order worker ships. At 14:20 the DLQ alarm fires. Diagnose and select the first mitigation. Open a hint only if you need it.',
      steps: [
        {
          id: 's1',
          situation: [
            {
              kind: 'metric',
              chart: {
                title: 'orders queue and orders-dlq',
                unit: 'messages',
                x: ['14:00', '14:05', '14:10', '14:15', '14:20'],
                series: [
                  { label: 'orders-dlq visible', points: [0, 0, 900, 2100, 3400] },
                  { label: 'orders received/min', points: [240, 250, 1300, 1290, 1310] },
                  { label: 'orders deleted/min', points: [240, 250, 2, 1, 3] },
                ],
              },
            },
            {
              kind: 'artifact',
              artifact: {
                title: 'order-worker log',
                language: 'log',
                lines: [
                  '{"level":"error","time":"2026-11-30T14:06:12.004Z","version":"2.8.0","msg":"handler failed","messageId":"a3e1...","receiveCount":5,"error":"ValidationError: currency must be one of [EUR,USD,GBP]; got \\"eur\\""}',
                ],
              },
            },
            { kind: 'p', text: 'Deploy log: 14:05 order-worker 2.7.4 to 2.8.0. No producer of the orders queue deployed today.' },
            { kind: 'ask', question: 'Hint', answer: 'Compare the times of the deploy and of the first DLQ messages. What changed at 14:05?' },
          ],
          prompt: 'What is the cause?',
          options: [
            {
              id: 'a',
              text: 'Version 2.8.0 rejects lowercase currency codes that the producer has always sent. Every message fails five times and moves to the DLQ.',
              correct: true,
              why: 'The DLQ starts at the deploy, deletes drop to almost zero, and the error is a validation of a field the old version accepted.',
            },
            {
              id: 'b',
              text: 'The visibility timeout is too short.',
              correct: false,
              why: 'A short lease gives duplicates, not failures. Deletes would still happen.',
            },
            {
              id: 'c',
              text: 'The producer sends malformed messages since 14:05.',
              correct: false,
              why: 'The producer did not deploy. The change is on the consumer side, and the error names a rule in 2.8.0.',
            },
            {
              id: 'd',
              text: 'The DLQ is too small.',
              correct: false,
              why: 'SQS queues have no size limit that matters here. The DLQ is a symptom, not the cause.',
            },
          ],
        },
        {
          id: 's2',
          situation: [
            { kind: 'p', text: 'Orders stop flowing to the warehouse. Version 2.7.4 ran for 3 weeks with no DLQ messages.' },
            { kind: 'ask', question: 'Hint', answer: 'Select the fast, reversible action that stops new messages from failing.' },
          ],
          prompt: 'What do you do first?',
          options: [
            {
              id: 'a',
              text: 'Roll back the worker to 2.7.4. Keep the messages in the DLQ for a redrive after the rollback.',
              correct: true,
              why: 'The rollback stops new failures in minutes and needs no code change. The DLQ holds the failed orders safely.',
            },
            {
              id: 'b',
              text: 'Redrive the DLQ now.',
              correct: false,
              why: 'Version 2.8.0 still runs, so every redriven message fails again and returns to the DLQ.',
            },
            {
              id: 'c',
              text: 'Raise `maxReceiveCount` to 100.',
              correct: false,
              why: 'The messages fail the same way every time. More tries only use more capacity before they reach the DLQ.',
            },
            {
              id: 'd',
              text: 'Restart the workers.',
              correct: false,
              why: 'The restarted workers run the same 2.8.0 code. Nothing changes.',
            },
            {
              id: 'e',
              text: 'Purge the DLQ so that the alarm stops.',
              correct: false,
              why: 'This deletes 3,400 real orders. The alarm is correct.',
            },
          ],
        },
        {
          id: 's3',
          situation: [
            {
              kind: 'p',
              text: 'The rollback is done, and new orders flow. The source queue retention is 4 days, and the DLQ retention is also 4 days. The oldest DLQ message was first sent at 14:01 today.',
            },
            { kind: 'ask', question: 'Hint', answer: 'Which enqueue time does a standard DLQ keep?' },
          ],
          prompt: 'How do you finish the recovery?',
          options: [
            {
              id: 'a',
              text: 'Redrive with `StartMessageMoveTask` at a limited rate today, check that the DLQ is empty, and raise DLQ retention to 14 days.',
              correct: true,
              why: 'The messages expire 4 days after their first send. A rate limit protects the warehouse. The retention change removes the expiry risk for the next incident.',
            },
            {
              id: 'b',
              text: 'Wait for the weekly release with the fix, then redrive.',
              correct: false,
              why: 'The rolled-back version already processes these messages. Waiting risks the expiry and keeps orders late.',
            },
            {
              id: 'c',
              text: 'Redrive all 3,400 at full speed.',
              correct: false,
              why: 'A burst can overload the warehouse API and send messages back to the DLQ. Use a rate.',
            },
          ],
        },
      ],
      debrief: [
        'The DLQ alarm and the deploy marker together point to the new consumer version.',
        'The first mitigation is a rollback. A redrive before the rollback only moves the failures around.',
        'The DLQ kept the orders safe, but its retention was the same as the source. The fix is 14 days.',
        'Root-cause action: the validation in 2.8.0 needs a contract test against real producer messages (lesson 12.9).',
      ],
      explanation:
        'A DLQ turns a consumer defect into a delay instead of a loss. It needs an alarm, a long enough retention, and an idempotent redrive.',
    },
    {
      id: '12.6.r2',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'At month end, 20,000 invoices each take 48 s. With a 30 s visibility timeout, each one runs 4 times in total. How many worker-hours are wasted on extra runs?',
      unit: 'hours',
      answer: 800,
      tolerance: { kind: 'ratio', factor: 1.5 },
      steps: [
        'Extra runs per invoice: 4 − 1 = 3.',
        'Wasted seconds: 20,000 × 3 × 48 = 2,880,000 s.',
        'In hours: 2,880,000 ÷ 3,600 = 800 worker-hours.',
      ],
      explanation:
        'A short lease makes four times the needed work at the worst time. The waste also slows every other message, which makes more leases expire.',
    },
    {
      id: '12.6.r3',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'A queue has `maxReceiveCount` 1. A dependency has a 5-second outage, and 300 messages fail once during it. What happens to them?',
      options: [
        {
          id: 'a',
          text: 'All 300 move to the DLQ on their next receive, although a retry would have succeeded.',
          correct: true,
          why: 'One receive is the limit, so one transient failure is enough. The team must redrive good messages by hand.',
        },
        {
          id: 'b',
          text: 'They are retried once, then go to the DLQ if they fail again.',
          correct: false,
          why: 'With a maximum of 1, the second receive attempt moves the message to the DLQ instead of delivering it.',
        },
        {
          id: 'c',
          text: 'Nothing: `maxReceiveCount` applies only to malformed messages.',
          correct: false,
          why: 'SQS does not know why a message failed. It counts receives.',
        },
      ],
      explanation: 'Use 3 to 10 receives. Classify errors in code, and send only non-retryable ones to the DLQ at once.',
    },
    {
      id: '12.6.r4',
      type: 'order',
      exercise: 'order',
      proofs: ['e'],
      prompt: 'Put the steps of a DLQ runbook in order.',
      items: [
        { id: 'a', text: 'The alarm on the first DLQ message pages the owning team.' },
        { id: 'b', text: 'Inspect a sample of the DLQ messages and the consumer errors.' },
        { id: 'c', text: 'Fix or roll back the consumer or the producer.' },
        { id: 'd', text: 'Redrive the DLQ to the source queue at a limited rate.' },
        { id: 'e', text: 'Check that the DLQ is empty and the source flow is normal.' },
      ],
      explanation: 'The redrive comes after the fix, at a rate the downstream can take. Idempotent consumers make it safe.',
    },
    {
      id: '12.6.r5',
      type: 'choice',
      exercise: 'recall',
      proofs: ['a'],
      prompt: 'A source queue and its standard DLQ both keep messages for 4 days. A message fails on day 3 after its first send and moves to the DLQ. When does it expire?',
      options: [
        {
          id: 'a',
          text: 'About 1 day later, 4 days after its first send.',
          correct: true,
          why: 'A standard DLQ keeps the original enqueue time, so retention counts from the first send.',
        },
        {
          id: 'b',
          text: '4 days after it reaches the DLQ.',
          correct: false,
          why: 'That is true for FIFO DLQs, which reset the enqueue time. Standard DLQs keep the original time.',
        },
        {
          id: 'c',
          text: 'Never, because a DLQ keeps messages until a redrive.',
          correct: false,
          why: 'A DLQ is a normal queue with normal retention.',
        },
      ],
      explanation: 'Set DLQ retention longer than source retention. 14 days is the SQS maximum.',
    },
  ],
  checklist: [
    'The visibility timeout is above the processing p99.9, or a heartbeat extends it.',
    'The retry delay increases with the receive count, and non-retryable errors go to the DLQ at once.',
    'Every queue has a DLQ with a `maxReceiveCount` between 3 and 10.',
    'DLQ retention is longer than source retention.',
    'An alarm with an owner fires on the first DLQ message, and a redrive runbook exists.',
  ],
  glossary: [
    'visibility-timeout',
    'message-lease',
    'visibility-heartbeat',
    'receive-count',
    'poison-message',
    'dead-letter-queue',
    'redrive-policy',
    'max-receive-count',
    'dlq-redrive',
    'max-poll-interval',
  ],
};
