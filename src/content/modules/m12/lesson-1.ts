import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'message-queue',
    term: 'Message queue',
    definition:
      'A broker that stores messages and gives each message to one consumer. The consumer deletes the message after its work, and the queue then removes it for good.',
    aws: 'Amazon SQS',
    gcp: 'Pub/Sub pull subscription',
    azure: 'Service Bus queue; Storage Queues',
  },
  {
    id: 'competing-consumers',
    term: 'Competing consumers',
    definition:
      'Several consumers of one service that read from the same queue. Each message goes to one of them, so they share the work and scale out together.',
  },
  {
    id: 'message-log',
    term: 'Log (stream)',
    definition:
      'A broker that appends messages to ordered partitions and keeps them for a retention period. Reading does not delete a message, so many consumer groups can read it and replay it.',
    aws: 'Amazon MSK (Kafka); Kinesis Data Streams',
    gcp: 'Managed Service for Apache Kafka',
    azure: 'Event Hubs',
  },
  {
    id: 'log-partition',
    term: 'Partition (log)',
    definition:
      'One ordered, append-only sequence of messages inside a log topic. Each message in a partition has an offset. Order exists inside one partition only.',
  },
  {
    id: 'message-offset',
    term: 'Offset',
    definition:
      'The position of a message in a log partition, a number that increases by one for each message. A consumer group stores the offset of the next message it will read.',
  },
  {
    id: 'consumer-group',
    term: 'Consumer group',
    definition:
      'A set of consumers that share the partitions of a log topic and keep one set of offsets. Each group reads every message, independent of other groups.',
  },
  {
    id: 'message-topic',
    term: 'Topic (pub/sub)',
    definition:
      'A named channel that copies each published message to every subscription. In SNS the topic stores nothing; in Kafka a topic is a log with partitions.',
    aws: 'Amazon SNS topic; EventBridge bus',
    gcp: 'Pub/Sub topic',
    azure: 'Service Bus topic; Event Grid',
  },
  {
    id: 'topic-subscription',
    term: 'Subscription',
    definition:
      'One registered receiver of a topic, such as an SQS queue, a function, or an HTTP endpoint. The topic sends a copy of each message to each subscription.',
  },
  {
    id: 'message-retention',
    term: 'Retention (messages)',
    definition:
      'How long a broker keeps a message. SQS keeps a message for 4 days by default (maximum 14 days). Kafka keeps a log for 7 days by default.',
  },
  {
    id: 'message-replay',
    term: 'Replay',
    definition:
      'Reading old messages again from an earlier offset, for example after a consumer bug or for a new consumer. Only a log supports it, and only inside its retention.',
  },
  {
    id: 'long-polling',
    term: 'Long polling',
    definition:
      'A receive call that waits on the broker until a message arrives or a wait time ends. SQS allows a wait of up to 20 s. It decreases empty receives and their cost.',
  },
  {
    id: 'push-delivery',
    term: 'Push delivery',
    definition:
      'The broker calls the consumer, for example with an HTTP POST. The broker sets the rate. If the consumer is down, the broker retries for a limited time.',
  },
  {
    id: 'pull-delivery',
    term: 'Pull delivery',
    definition:
      'The consumer asks the broker for messages when it has capacity. The consumer sets the rate, and messages wait in the broker while the consumer is down.',
  },
  {
    id: 'amazon-sqs',
    term: 'Amazon SQS',
    definition:
      'The AWS managed message queue. Standard queues give at-least-once delivery with best-effort order. FIFO queues keep order per message group.',
  },
  {
    id: 'amazon-sns',
    term: 'Amazon SNS',
    definition:
      'The AWS managed pub/sub topic service. It pushes a copy of each message to each subscription and does not store messages for later reads.',
  },
  {
    id: 'amazon-msk',
    term: 'Amazon MSK',
    definition:
      'The AWS managed Apache Kafka service. AWS runs the brokers; you own the topic settings, such as partitions, replication, and retention.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd12-1-queue',
    title: 'Three services on one queue',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'prod', kind: 'service', label: 'orders', sub: 'producer', col: 0, row: 1 },
      { id: 'q', kind: 'queue', label: 'order-events', sub: 'SQS standard', col: 1, row: 1 },
      { id: 'bill', kind: 'service', label: 'billing', col: 2, row: 0 },
      { id: 'mail', kind: 'service', label: 'email', col: 2, row: 1 },
      { id: 'ana', kind: 'service', label: 'analytics', col: 2, row: 2 },
    ],
    edges: [
      { id: 'e-send', from: 'prod', to: 'q', kind: 'async', label: 'm1 m2 m3' },
      { id: 'e-bill', from: 'q', to: 'bill', kind: 'async', label: 'm1' },
      { id: 'e-mail', from: 'q', to: 'mail', kind: 'async', label: 'm2' },
      { id: 'e-ana', from: 'q', to: 'ana', kind: 'async', label: 'm3' },
    ],
    steps: [
      { caption: 'The orders service sends three messages to one SQS queue.', active: ['prod', 'q', 'e-send'], packet: 'e-send' },
      {
        caption: 'Billing receives m1 and deletes it after its work. The queue removes m1 for every reader.',
        active: ['q', 'bill', 'e-bill'],
        packet: 'e-bill',
      },
      { caption: 'Email receives m2. Billing never sees m2, so that order is never charged.', active: ['q', 'mail', 'e-mail'], packet: 'e-mail', failed: ['bill'] },
      {
        caption: 'Analytics receives m3. Each service sees about one third of the orders, and no service logs an error.',
        active: ['q', 'ana', 'e-ana'],
        packet: 'e-ana',
        failed: ['bill', 'mail'],
      },
    ],
  },
  {
    id: 'd12-1-log',
    title: 'Two consumer groups on one log',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'prod', kind: 'service', label: 'orders', sub: 'producer', col: 0, row: 1 },
      { id: 'p0', kind: 'queue', label: 'P0', sub: 'end offset 812', col: 1, row: 0 },
      { id: 'p1', kind: 'queue', label: 'P1', sub: 'end offset 790', col: 1, row: 1 },
      { id: 'p2', kind: 'queue', label: 'P2', sub: 'end offset 805', col: 1, row: 2 },
      { id: 'b1', kind: 'process', label: 'billing-1', sub: 'owns P0, P1', col: 2, row: 0 },
      { id: 'b2', kind: 'process', label: 'billing-2', sub: 'owns P2', col: 2, row: 2 },
      { id: 'a1', kind: 'process', label: 'analytics-1', sub: 'owns P0-P2', col: 3, row: 1 },
    ],
    edges: [
      { id: 'w0', from: 'prod', to: 'p0', kind: 'async' },
      { id: 'w1', from: 'prod', to: 'p1', kind: 'async' },
      { id: 'w2', from: 'prod', to: 'p2', kind: 'async' },
      { id: 'r-b0', from: 'p0', to: 'b1', kind: 'async', label: 'next 812' },
      { id: 'r-b2', from: 'p2', to: 'b2', kind: 'async', label: 'next 805' },
      { id: 'r-a1', from: 'p1', to: 'a1', kind: 'async', label: 'next 344' },
    ],
    groups: [
      { id: 'g-bill', label: 'group billing', col: 2, row: 0, w: 1, h: 3 },
      { id: 'g-ana', label: 'group analytics', col: 3, row: 0, w: 1, h: 3 },
    ],
    steps: [
      {
        caption: 'The producer appends each message to one partition. The partition gives it the next offset.',
        active: ['prod', 'p0', 'p1', 'p2', 'w0', 'w1', 'w2'],
        packet: 'w1',
      },
      {
        caption: 'Group billing has two consumers. Each partition goes to one of them. The group is at the end of the log.',
        active: ['g-bill', 'b1', 'b2', 'r-b0', 'r-b2'],
        packet: 'r-b0',
      },
      {
        caption: 'Group analytics keeps its own offsets. It is at offset 344 on P1 and reads the same messages that billing read.',
        active: ['g-ana', 'a1', 'r-a1'],
        packet: 'r-a1',
      },
      {
        caption: 'A new group can start at the oldest retained offset and replay the history. Reading deletes nothing.',
        active: ['p0', 'p1', 'p2', 'g-ana'],
      },
    ],
  },
  {
    id: 'd12-1-fanout',
    title: 'Topic with one queue per subscriber',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'prod', kind: 'service', label: 'orders', sub: 'producer', col: 0, row: 1 },
      { id: 'sns', kind: 'queue', label: 'order-placed', sub: 'SNS topic', col: 1, row: 1 },
      { id: 'qb', kind: 'queue', label: 'billing-q', sub: 'SQS + DLQ', col: 2, row: 0 },
      { id: 'qm', kind: 'queue', label: 'email-q', sub: 'SQS + DLQ', col: 2, row: 1 },
      { id: 'qa', kind: 'queue', label: 'analytics-q', sub: 'SQS + DLQ', col: 2, row: 2 },
      { id: 'cb', kind: 'service', label: 'billing', col: 3, row: 0 },
      { id: 'cm', kind: 'service', label: 'email', col: 3, row: 1 },
      { id: 'ca', kind: 'service', label: 'analytics', sub: 'maintenance', col: 3, row: 2 },
    ],
    edges: [
      { id: 'pub', from: 'prod', to: 'sns', kind: 'async', label: 'publish' },
      { id: 'cpb', from: 'sns', to: 'qb', kind: 'async', label: 'copy' },
      { id: 'cpm', from: 'sns', to: 'qm', kind: 'async', label: 'copy' },
      { id: 'cpa', from: 'sns', to: 'qa', kind: 'async', label: 'copy' },
      { id: 'rb', from: 'qb', to: 'cb', kind: 'async', label: 'pull' },
      { id: 'rm', from: 'qm', to: 'cm', kind: 'async', label: 'pull' },
      { id: 'ra', from: 'qa', to: 'ca', kind: 'async', label: 'pull' },
    ],
    steps: [
      { caption: 'The orders service publishes one message to the SNS topic.', active: ['prod', 'sns', 'pub'], packet: 'pub' },
      {
        caption: 'SNS copies the message to each subscribed SQS queue. Each queue stores its own copy.',
        active: ['sns', 'qb', 'qm', 'qa', 'cpb', 'cpm', 'cpa'],
        packet: 'cpa',
      },
      {
        caption: 'Billing and email pull their copies and delete them. Analytics is down for maintenance.',
        active: ['qb', 'qm', 'cb', 'cm', 'rb', 'rm'],
        failed: ['ca'],
        packet: 'rb',
      },
      {
        caption: 'The analytics copy waits in its queue for up to the queue retention. When analytics returns, it pulls the backlog.',
        active: ['qa', 'ca', 'ra'],
        packet: 'ra',
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '12.1',
  title: 'Queues, streams, and pub/sub',
  minutes: 20,
  objectives: [
    'Select a queue, a stream, or a topic for four use cases, and write the decision with the rejected option.',
    'State, for each model, what happens to a message after a consumer acknowledges it, and who can read it again.',
    'Find a fan-out design where a subscriber that is down loses messages, and a topic that any account can publish to.',
  ],
  pretest: [
    {
      id: '12.1.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'Billing and email both read `order.placed` from one SQS standard queue. Each service runs two consumers. The producer sends 10,000 messages. About how many messages does billing process?',
      options: [
        {
          id: 'a',
          text: 'About 5,000. The two services compete for the same messages.',
          correct: true,
          why: 'A queue gives each message to one consumer. Four consumers share 10,000 messages, so each service gets about half.',
        },
        {
          id: 'b',
          text: '10,000. Each service gets its own copy.',
          correct: false,
          why: 'This is how a topic or a log with two consumer groups works. A queue has one copy of each message, and the first delete removes it.',
        },
        {
          id: 'c',
          text: '20,000. Each message goes to every consumer.',
          correct: false,
          why: 'No broker model delivers to every consumer of one service. That would make every consumer repeat every piece of work.',
        },
        {
          id: 'd',
          text: 'About 2,500. Each consumer gets one quarter, and billing has one consumer that counts.',
          correct: false,
          why: 'Both billing consumers process messages. Billing has two of four consumers, so it gets about half.',
        },
      ],
      explanation:
        'A queue splits work between consumers. It does not copy messages between services. Two services that each need every message need two queues or two consumer groups.',
    },
    {
      id: '12.1.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A team finds a bug in its consumer. It wants to process the last 2 days of messages again. The messages came from an SQS queue, and the consumer deleted each one after its work. What can the team do?',
      options: [
        {
          id: 'a',
          text: 'Nothing from the queue. The deleted messages are gone. The team needs another copy, such as a log or an archive.',
          correct: true,
          why: 'A queue removes a message on delete. It keeps no history, so replay is not possible.',
        },
        {
          id: 'b',
          text: 'Move the queue position back by 2 days.',
          correct: false,
          why: 'A queue has no position. Offsets and replay belong to a log, such as Kafka.',
        },
        {
          id: 'c',
          text: 'Read the messages from the queue DLQ.',
          correct: false,
          why: 'The DLQ holds only messages that failed too many times. Messages processed with success never go there.',
        },
        {
          id: 'd',
          text: 'Wait: SQS keeps deleted messages for the 4-day retention period.',
          correct: false,
          why: 'Retention is the maximum time an unprocessed message waits. A delete removes the message at once.',
        },
      ],
      explanation:
        'Select the model by what must happen after the acknowledgment. A queue forgets. A log remembers until its retention ends.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'An agent connects billing, email, and analytics to one SQS queue for `order.placed`. After one day, billing has charged 33,412 of 100,240 orders. Email and analytics each show about one third of the orders too.',
    },
    {
      kind: 'p',
      text: 'No consumer logs an error. Each consumer did its job on every message it got. The defect is the model choice: the design used a work queue where each service needed every message.',
    },
  ],
  segments: [
    {
      id: '12.1.s1',
      heading: 'Queue: competing consumers',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:message-queue|message queue}} gives each message to one consumer. The consumer does the work and then deletes the message. Many consumers of one service share the work: these are {{term:competing-consumers|competing consumers}}. To scale, you add consumers.',
        },
        {
          kind: 'p',
          text: 'A second service on the same queue takes messages away from the first service. The queue does not know about services, only about consumers. In the diagram, each service gets one message of three.',
        },
        { kind: 'diagram', diagramId: 'd12-1-queue', caption: 'Step through: one queue, three services, each message to one consumer only.' },
        {
          kind: 'p',
          text: '{{term:amazon-sqs|Amazon SQS}} consumers use {{term:pull-delivery|pull delivery}} with {{term:long-polling|long polling}}. The call `ReceiveMessage` with `WaitTimeSeconds: 20` waits up to 20 s for a message. This decreases empty receives, which cost money and CPU.',
        },
      ],
    },
    {
      id: '12.1.s2',
      heading: 'Log: retained and replayable',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:message-log|log}} appends messages to ordered {{term:log-partition|partitions}} and keeps them for a retention period. Kafka keeps a topic for 7 days by default (`retention.ms`). Reading does not delete anything.',
        },
        {
          kind: 'p',
          text: 'A consumer keeps a position, the {{term:message-offset|offset}}. Each {{term:consumer-group|consumer group}} has its own offsets, so two services read every message. A new group can start at the oldest retained offset: this is {{term:message-replay|replay}}.',
        },
        { kind: 'diagram', diagramId: 'd12-1-log', caption: 'Two groups read the same partitions at different offsets.' },
        {
          kind: 'ask',
          question: 'Group billing has two consumers and the topic has three partitions. What happens if you start a fourth billing consumer?',
          answer:
            'Each partition goes to one consumer in a group. With three partitions, at most three consumers of one group do work. The fourth consumer stays idle. Lesson 12.5 covers this limit.',
        },
        {
          kind: 'p',
          text: 'On AWS, the managed Kafka service is {{term:amazon-msk|Amazon MSK}}. Kinesis Data Streams is a log with shards instead of partitions. Its retention is 24 hours by default.',
        },
      ],
    },
    {
      id: '12.1.s3',
      heading: 'Topic: fan-out copies',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:message-topic|topic}} copies each message to every {{term:topic-subscription|subscription}}. This is {{term:message-fan-out|message fan-out}}. {{term:amazon-sns|Amazon SNS}} uses {{term:push-delivery|push delivery}} and stores no messages.',
        },
        {
          kind: 'p',
          text: 'If an HTTP subscriber is down, SNS retries for a limited time. The default HTTP/S policy retries 3 times, 20 s apart. After the retries, the message is lost for that subscriber, unless the subscription has a DLQ.',
        },
        {
          kind: 'p',
          text: 'The fan-out pattern puts one SQS queue behind the topic for each subscribing service. Each queue stores its copy, with its own {{term:message-retention|retention}}, DLQ, and consumers.',
        },
        { kind: 'diagram', diagramId: 'd12-1-fanout', caption: 'Step through: the analytics copy waits in its queue during maintenance.' },
        {
          kind: 'notice',
          level: 'warning',
          text: 'A topic resource policy names who can publish. `"Principal": "*"` with `SNS:Publish` and no condition lets any AWS account send messages. Then any account can send fake orders to billing. Name the producer role, or add an `aws:SourceAccount` condition.',
        },
      ],
    },
    {
      id: '12.1.s4',
      heading: 'Pick by four questions',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'Does each service need every message? If yes, use a topic with one queue per service, or a log with one consumer group per service.',
            'Must a consumer replay old messages? If yes, use a log, and set its retention from the longest replay need.',
            'Must messages of one entity stay in order? A log keeps order per partition. SQS FIFO keeps order per message group.',
            'Who sets the rate? With pull, the consumer sets it. With push, the broker sets it, and the consumer must absorb peaks.',
          ],
        },
        {
          kind: 'table',
          head: ['Model', 'After ack', 'Replay', 'Readers per message', 'Order unit', 'Push or pull', 'AWS'],
          rows: [
            ['Queue', 'Deleted', 'No', 'One consumer', 'None (standard); group (FIFO)', 'Pull', 'SQS'],
            ['Log', 'Kept until retention ends', 'Yes, from any retained offset', 'One consumer per group; all groups', 'Partition', 'Pull', 'MSK, Kinesis'],
            ['Topic', 'Not stored', 'No', 'Every subscription', 'None (standard)', 'Push', 'SNS, EventBridge'],
            ['Topic + queue per service', 'Deleted from that queue', 'No', 'One consumer per queue; all queues', 'None (standard)', 'Push to queue, pull from queue', 'SNS + SQS'],
          ],
        },
        {
          kind: 'ask',
          question: 'Why is a topic with one queue per service often a better default than a log for three or four internal services?',
          answer:
            'It is fully managed with no partitions to plan. Each service gets its own retention, DLQ, and scaling. A log is the better choice when replay or per-key order is a requirement, or at a high volume.',
        },
      ],
    },
  ],
  worked: {
    title: 'Select a model for four use cases',
    problem: [
      {
        kind: 'list',
        items: [
          'Image resize jobs from one upload service. One resize service does the work.',
          '`order.placed` for billing, email, and analytics.',
          'Clickstream at 50,000 events/s. A new analytics job must read the last 7 days when it starts.',
          'Password-reset emails, about 2 per second.',
        ],
      },
    ],
    steps: [
      {
        text: 'Answer the four questions for each use case: every message per service, replay, order, and rate control.',
        fade: 0,
      },
      {
        text: 'Image resize: one service, no replay, no order. Use a queue with competing consumers.',
        fade: 0,
      },
      {
        text: '`order.placed`: three services each need every message. Use a topic with one queue per service, or a log with one consumer group per service.',
        fade: 1,
      },
      {
        text: 'Clickstream: replay of 7 days is a requirement, and the volume is high. Use a log with retention of at least 7 days.',
        fade: 1,
      },
      {
        text: 'Password reset: one service, low volume, no replay. Use a queue.',
        fade: 0,
      },
      {
        text: 'Decision note for `order.placed`: select SNS with one SQS queue per service. Reject a log: no replay need, and partitions add operations work. Revisit if a replay need appears.',
        fade: 2,
      },
    ],
    result:
      'Two queues, one topic with three queues, and one log. Each choice follows from the four questions, and the note records the rejected option and the revisit trigger.',
  },
  failureModes: [
    {
      title: 'Shared queue where fan-out is needed',
      symptom: 'Each service processes only part of the messages. Billing misses two thirds of the orders, and nobody sees an error.',
      signals:
        'The processed counts of the services add up to the total sent count. Each service sees about 1/N of the messages, where N is the number of services on the queue.',
      fix: 'Give each subscribing service its own queue behind a topic, or its own consumer group on a log. Reconcile the missed orders from the source database.',
    },
    {
      title: 'Push to a subscriber that is down',
      symptom: 'Analytics has a gap of 2 hours every Sunday. The gap matches its maintenance window.',
      signals:
        'SNS `NumberOfNotificationsFailed` rises during the window. The subscriber log has no requests for that time. The other subscribers have no gap.',
      fix: 'Subscribe an SQS queue for the service, and let the service pull from it. Add a DLQ to the subscription for deliveries that still fail.',
    },
    {
      title: 'Queue used as history',
      symptom: 'After a consumer bug, the team cannot process the orders of yesterday again. The queue deleted every processed message.',
      signals:
        'The queue depth is zero, and the DLQ is empty. The only copy of the events is in the logs of the consumer, which are incomplete.',
      fix: 'Use a log with a stated retention when replay is a requirement. Or add a separate archive consumer that writes every message to object storage.',
    },
  ],
  drill: {
    id: '12.1.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'c'],
    prompt: 'An agent wrote this design note for order events. Review it. Mark each line with a defect that loses messages, misroutes them, or lets an attacker in.',
    artifact: {
      title: 'design-notes/order-events.md (agent output)',
      language: 'markdown',
      lines: [
        '# Order events for billing, email, and analytics',
        '',
        '## Flow',
        '- `orders` publishes `order.placed` to SNS topic `order-placed` (one message per order).',
        '- SNS topic delivers to SQS queue `order-placed-q` (standard queue, DLQ after 5 receives).',
        '- `billing` and `email` both consume from `order-placed-q`. Each service runs 3 consumers.',
        '- Consumers use long polling: `WaitTimeSeconds: 20`, `MaxNumberOfMessages: 10`.',
        '- `analytics` subscribes to the topic with an HTTPS endpoint: `https://analytics.internal.example/hooks/orders`.',
        '- Analytics has a weekly maintenance window (Sunday 02:00-04:00 UTC). SNS retries cover it.',
        '',
        '## Access',
        '```json',
        '{',
        '  "Version": "2012-10-17",',
        '  "Statement": [{',
        '    "Sid": "AllowPublish",',
        '    "Effect": "Allow",',
        '    "Principal": "*",',
        '    "Action": "SNS:Publish",',
        '    "Resource": "arn:aws:sns:eu-west-1:111122223333:order-placed"',
        '  }]',
        '}',
        '```',
        '',
        '## Retention',
        '- `order-placed-q`: 4 days (default). DLQ: 14 days.',
      ],
    },
    defects: [
      {
        lines: [6],
        title: 'Two services compete on one queue',
        why: 'Billing and email share `order-placed-q`, so each message goes to one of six consumers. Billing charges about half of the orders, and email sends about half of the confirmations.',
        fix: 'Create one SQS queue per service, each subscribed to the topic, each with its own DLQ.',
      },
      {
        lines: [8, 9],
        title: 'Push subscriber with no queue and a 2-hour outage',
        why: 'SNS stores nothing. The default HTTPS policy retries 3 times, about 20 s apart, so a 2-hour window loses every order published in it.',
        fix: 'Subscribe an SQS queue for analytics and let analytics pull from it. The queue holds the messages during maintenance.',
      },
      {
        lines: [18],
        title: 'Any AWS account can publish',
        why: '`"Principal": "*"` with no condition allows `SNS:Publish` from every AWS account. An attacker can send fake `order.placed` messages, and billing acts on them.',
        fix: 'Set the principal to the `orders` service role ARN, or add a condition on `aws:SourceAccount` or `aws:PrincipalOrgID`.',
      },
    ],
    decoys: [
      {
        lines: [7],
        why: 'Long polling with a 20 s wait and batches of 10 is the correct SQS receive setting. It decreases empty receives.',
      },
      {
        lines: [26],
        why: 'A DLQ retention of 14 days, longer than the 4-day source retention, is correct. Failed messages have time for a fix and a redrive.',
      },
    ],
    explanation:
      'All three defects pass a quick read, because each line looks like normal AWS setup. Ask three questions of every messaging design. Does each service get every message? Where do messages wait while a consumer is down? Who can publish?',
  },
  retrieval: [
    {
      id: '12.1.r1',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c'],
      justify: true,
      prompt:
        'Decision note. Five internal services need `invoice.issued` (about 30 per second). Finance also wants to rebuild a report from the last 30 days of events after each report bug. Select the model and write one sentence for the rejected option.',
      options: [
        {
          id: 'a',
          text: 'A log (Kafka on MSK) with one consumer group per service and retention of at least 30 days.',
          correct: true,
          why: 'Replay of 30 days is a requirement. Of these options, only the log keeps processed messages. Five groups each read every message.',
        },
        {
          id: 'b',
          text: 'SNS with one SQS queue per service, retention 14 days.',
          correct: false,
          why: 'Fan-out works, but SQS deletes processed messages and keeps unprocessed ones for at most 14 days. The 30-day rebuild is not possible.',
        },
        {
          id: 'c',
          text: 'One SQS queue that all five services read.',
          correct: false,
          why: 'The services compete for messages. Each gets about one fifth, and replay is not possible.',
        },
        {
          id: 'd',
          text: 'SNS with HTTPS subscriptions to each service.',
          correct: false,
          why: 'Push with no storage loses messages while a service is down, and it gives no replay.',
        },
      ],
      explanation:
        'Replay is the deciding requirement. A good note also states the cost of the choice: partitions, retention storage, and broker operations. A revisit trigger can be "replay need removed".',
    },
    {
      id: '12.1.r2',
      type: 'match',
      exercise: 'label',
      proofs: ['a'],
      prompt: 'Match each model to what happens to a message after a consumer acknowledges it.',
      pairs: [
        { id: 'a', left: 'SQS standard queue', right: 'The message is deleted for every reader.' },
        { id: 'b', left: 'Kafka topic', right: 'The group offset moves; the message stays until retention ends.' },
        { id: 'c', left: 'SNS topic', right: 'Nothing is stored; each subscription got a copy at publish time.' },
        { id: 'd', left: 'SNS topic with an SQS queue per service', right: 'The copy is deleted from that service queue only.' },
      ],
      explanation:
        'The fate of a message after the ack decides who can read it again. Only the log lets another reader, or the same reader, read it later.',
    },
    {
      id: '12.1.r3',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'A Kafka topic has 6 partitions. Group `email` has 2 consumers. Group `audit` has 1 consumer. The producer writes 60,000 messages. How many messages does each group process?',
      options: [
        {
          id: 'a',
          text: 'Each group processes all 60,000. In `email`, each consumer handles about 30,000.',
          correct: true,
          why: 'Each group has its own offsets and reads every partition. Inside a group, the partitions are split between the consumers.',
        },
        {
          id: 'b',
          text: '`email` processes 40,000 and `audit` processes 20,000.',
          correct: false,
          why: 'This treats the three consumers as one shared pool, as in a queue. Groups do not compete with each other.',
        },
        {
          id: 'c',
          text: 'Each consumer processes 60,000.',
          correct: false,
          why: 'Inside one group each partition goes to one consumer, so the two email consumers split the work.',
        },
        {
          id: 'd',
          text: '`email` processes 60,000; `audit` processes 0 until `email` commits.',
          correct: false,
          why: 'Groups are independent. A commit by one group does not change the position of another.',
        },
      ],
      explanation: 'Groups give fan-out on a log. Consumers inside a group give scale-out.',
    },
    {
      id: '12.1.r4',
      type: 'defect',
      exercise: 'review',
      proofs: ['b'],
      prompt: 'An agent wrote the access policy for a new SQS queue that receives copies from an SNS topic. Review it.',
      artifact: {
        title: 'policies/shipping-q-policy.json (agent output)',
        language: 'json',
        lines: [
          '{',
          '  "Version": "2012-10-17",',
          '  "Statement": [{',
          '    "Sid": "AllowOrderTopic",',
          '    "Effect": "Allow",',
          '    "Principal": { "Service": "sns.amazonaws.com" },',
          '    "Action": "sqs:SendMessage",',
          '    "Resource": "arn:aws:sqs:eu-west-1:111122223333:shipping-q",',
          '    "Condition": {',
          '      "ArnEquals": { "aws:SourceArn": "arn:aws:sns:eu-west-1:111122223333:order-placed" }',
          '    }',
          '  }]',
          '}',
        ],
      },
      defects: [],
      decoys: [
        {
          lines: [6],
          why: 'The SNS service principal is correct for an SNS-to-SQS subscription. The condition on line 10 limits it to one topic.',
        },
      ],
      explanation:
        'Approve. The principal is the SNS service, the action is only `sqs:SendMessage`, and the `aws:SourceArn` condition allows one topic of your account. Without line 10, any SNS topic of any account could send to the queue.',
    },
    {
      id: '12.1.r5',
      type: 'choice',
      exercise: 'recall',
      proofs: ['a'],
      prompt: 'Which statement about push and pull delivery is correct?',
      options: [
        {
          id: 'a',
          text: 'With pull, messages wait in the broker while the consumer is down, and the consumer sets its own rate.',
          correct: true,
          why: 'The consumer asks for messages when it has capacity. Messages stay stored until the consumer reads them or retention ends.',
        },
        {
          id: 'b',
          text: 'With push, the broker slows down when the consumer is slow, so no message is lost.',
          correct: false,
          why: 'A push broker retries for a limited time and then drops the message or sends it to a DLQ. It does not wait without limit.',
        },
        {
          id: 'c',
          text: 'Pull always has higher latency than push, so it is wrong for user-facing work.',
          correct: false,
          why: 'With long polling, a waiting receive returns as soon as a message arrives. The added latency is small.',
        },
        {
          id: 'd',
          text: 'SNS stores messages for 4 days for subscribers that are down.',
          correct: false,
          why: 'SNS stores no messages. A subscriber that must not lose messages needs its own SQS queue.',
        },
      ],
      explanation: 'Pull puts the rate under consumer control. Push needs storage in front of any consumer that can be down.',
    },
  ],
  checklist: [
    'Each service that needs every message has its own queue or its own consumer group.',
    'The retention is stated, and no consumer needs a replay longer than the retention.',
    'For each subscriber, the design says where messages wait while the subscriber is down.',
    'The topic or queue policy names the producer. No statement allows `Principal: "*"` with no condition.',
    'The delivery model, push or pull, is stated, and the design says who controls the rate.',
  ],
  glossary: [
    'message-queue',
    'competing-consumers',
    'message-log',
    'log-partition',
    'message-offset',
    'consumer-group',
    'message-topic',
    'topic-subscription',
    'message-retention',
    'message-replay',
    'long-polling',
    'push-delivery',
    'pull-delivery',
    'amazon-sqs',
    'amazon-sns',
    'amazon-msk',
  ],
};
