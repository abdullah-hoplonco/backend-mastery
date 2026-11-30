import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'message-key',
    term: 'Message key (partition key)',
    definition:
      'The value a producer attaches to a Kafka message to select its partition. All messages with one key go to one partition, so they keep their order.',
    aws: 'Kinesis partition key; SQS FIFO message group id',
    gcp: 'Pub/Sub ordering key',
    azure: 'Event Hubs partition key; Service Bus session id',
  },
  {
    id: 'partitioner',
    term: 'Partitioner',
    definition:
      'The producer function that maps a key to a partition, usually hash(key) mod partition count. Java uses murmur2; librdkafka defaults to CRC32 (`consistent_random`).',
  },
  {
    id: 'sticky-partitioner',
    term: 'Sticky partitioner',
    definition:
      'The Java producer behavior for messages with no key. It fills a batch for one partition, then moves to another. It spreads load, but gives no order between messages.',
  },
  {
    id: 'hot-partition',
    term: 'Hot partition',
    definition:
      'A partition that gets a much larger share of traffic than the others, because one key is large. Its consumer falls behind while the other consumers are idle.',
  },
  {
    id: 'consumer-rebalance',
    term: 'Rebalance',
    definition:
      'The step where a consumer group moves partitions between its members, after a consumer joins, leaves, or misses its deadline. The new owner starts at the last committed offset.',
  },
  {
    id: 'cooperative-rebalancing',
    term: 'Cooperative rebalancing',
    definition:
      'A rebalance that moves only the partitions that change owner. The other consumers keep working. Eager rebalancing stops every consumer of the group.',
  },
  {
    id: 'message-group-id',
    term: 'Message group id (SQS FIFO)',
    definition:
      'The SQS FIFO field that sets the unit of order. Messages of one group are delivered in order, and the group waits while one of its messages is in flight.',
  },
  {
    id: 'ordering-key',
    term: 'Ordering key (Pub/Sub)',
    definition:
      'The Pub/Sub field that keeps messages with the same key in publish order, when the subscription has message ordering turned on.',
  },
  {
    id: 'retry-topic',
    term: 'Retry topic',
    definition:
      'A separate Kafka topic where a consumer sends a failed message so that the main partition can continue. A second consumer retries it after a delay. Order against later messages of the key is lost.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd12-5-partitions',
    title: 'Order per partition only',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'prod', kind: 'service', label: 'accounts', sub: 'producer', col: 0, row: 1 },
      { id: 'p0', kind: 'queue', label: 'P0', col: 1, row: 0 },
      { id: 'p1', kind: 'queue', label: 'P1', sub: 'A1, A2', col: 1, row: 1 },
      { id: 'p2', kind: 'queue', label: 'P2', sub: 'B1', col: 1, row: 2 },
      { id: 'c1', kind: 'process', label: 'consumer 1', sub: 'owns P0, P1', col: 2, row: 0 },
      { id: 'c2', kind: 'process', label: 'consumer 2', sub: 'owns P2', col: 2, row: 2 },
    ],
    edges: [
      { id: 'w1', from: 'prod', to: 'p1', kind: 'async', label: 'key acct-A' },
      { id: 'w2', from: 'prod', to: 'p2', kind: 'async', label: 'key acct-B' },
      { id: 'w0', from: 'prod', to: 'p0', kind: 'async' },
      { id: 'r1', from: 'p1', to: 'c1', kind: 'async', label: 'A1 then A2' },
      { id: 'r0', from: 'p0', to: 'c1', kind: 'async' },
      { id: 'r2', from: 'p2', to: 'c2', kind: 'async', label: 'B1' },
    ],
    steps: [
      {
        caption: 'The producer hashes key `acct-A`. Both A1 and A2 go to P1, in send order.',
        active: ['prod', 'p1', 'w1'],
        packet: 'w1',
      },
      { caption: 'B1 has key `acct-B`, so it goes to P2.', active: ['prod', 'p2', 'w2'], packet: 'w2' },
      { caption: 'Consumer 1 reads P1 in offset order. A2 is never processed before A1.', active: ['p1', 'c1', 'r1'], packet: 'r1' },
      {
        caption: 'Consumer 2 reads P2 at its own speed. B1 can be processed before or after A1: no order exists across partitions.',
        active: ['p2', 'c2', 'r2'],
        packet: 'r2',
      },
    ],
  },
  {
    id: 'd12-5-hot-partition',
    title: 'One tenant key makes a hot partition',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'p0', kind: 'queue', label: 'P0', sub: '400/s', col: 0, row: 0 },
      { id: 'p1', kind: 'queue', label: 'P1', sub: '4,800/s', col: 1, row: 0 },
      { id: 'p2', kind: 'queue', label: 'P2', sub: '400/s', col: 2, row: 0 },
      { id: 'p3', kind: 'queue', label: 'P3', sub: '400/s', col: 3, row: 0 },
      { id: 'c0', kind: 'process', label: 'consumer 0', sub: 'CPU 10%', col: 0, row: 1 },
      { id: 'c1', kind: 'process', label: 'consumer 1', sub: 'CPU 100%, lag up', col: 1, row: 1 },
      { id: 'c2', kind: 'process', label: 'consumer 2', sub: 'CPU 10%', col: 2, row: 1 },
      { id: 'c3', kind: 'process', label: 'consumer 3', sub: 'CPU 10%', col: 3, row: 1 },
    ],
    edges: [
      { id: 'e0', from: 'p0', to: 'c0', kind: 'async' },
      { id: 'e1', from: 'p1', to: 'c1', kind: 'async', label: 'tenant 7' },
      { id: 'e2', from: 'p2', to: 'c2', kind: 'async' },
      { id: 'e3', from: 'p3', to: 'c3', kind: 'async' },
    ],
    failures: ['c1'],
  },
  {
    id: 'd12-5-rebalance',
    title: 'A third consumer joins the group',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'p0', kind: 'queue', label: 'P0', col: 0, row: 0 },
      { id: 'p1', kind: 'queue', label: 'P1', col: 1, row: 0 },
      { id: 'p2', kind: 'queue', label: 'P2', col: 2, row: 0 },
      { id: 'p3', kind: 'queue', label: 'P3', sub: 'committed 4,100', col: 3, row: 0 },
      { id: 'c1', kind: 'process', label: 'consumer 1', col: 0, row: 1 },
      { id: 'c2', kind: 'process', label: 'consumer 2', sub: 'done to 4,180', col: 2, row: 1 },
      { id: 'c3', kind: 'process', label: 'consumer 3', sub: 'new', col: 3, row: 1 },
    ],
    edges: [
      { id: 'a0', from: 'p0', to: 'c1', kind: 'async' },
      { id: 'a1', from: 'p1', to: 'c1', kind: 'async' },
      { id: 'a2', from: 'p2', to: 'c2', kind: 'async' },
      { id: 'a3', from: 'p3', to: 'c2', kind: 'async' },
      { id: 'n3', from: 'p3', to: 'c3', kind: 'async', label: 'from 4,100' },
    ],
    steps: [
      { caption: 'Two consumers own two partitions each.', active: ['p0', 'p1', 'p2', 'p3', 'c1', 'c2', 'a0', 'a1', 'a2', 'a3'] },
      {
        caption: 'Consumer 3 joins. With eager rebalancing, every consumer stops and gives up its partitions. With cooperative rebalancing, only P3 moves.',
        active: ['c3', 'p3', 'a3'],
      },
      {
        caption: 'Consumer 3 starts P3 at the last commit, 4,100. Consumer 2 had processed up to 4,180, so offsets 4,100 to 4,179 run again.',
        active: ['p3', 'c3', 'n3'],
        packet: 'n3',
        failed: ['a3'],
      },
    ],
  },
  {
    id: 'd12-5-kafka-retry',
    title: 'Retry topic and DLQ topic',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'main', kind: 'queue', label: 'accounts.v2', sub: 'main topic', col: 0, row: 0 },
      { id: 'c', kind: 'service', label: 'consumer', col: 1, row: 0 },
      { id: 'retry', kind: 'queue', label: 'accounts.retry', sub: 'delay 5 min', col: 2, row: 0 },
      { id: 'rc', kind: 'service', label: 'retry consumer', col: 2, row: 1 },
      { id: 'dlq', kind: 'queue', label: 'accounts.dlq', sub: 'after 3 tries', col: 1, row: 1 },
    ],
    edges: [
      { id: 'read', from: 'main', to: 'c', kind: 'async', label: 'A2, A3' },
      { id: 'toretry', from: 'c', to: 'retry', kind: 'async', label: 'A2 failed' },
      { id: 'reread', from: 'retry', to: 'rc', kind: 'async', label: 'after delay' },
      { id: 'todlq', from: 'rc', to: 'dlq', kind: 'async', label: 'give up' },
    ],
    steps: [
      { caption: 'The consumer fails on A2. It writes A2 to the retry topic and commits, so the partition continues.', active: ['main', 'c', 'retry', 'toretry'], packet: 'toretry' },
      {
        caption: 'The consumer processes A3 of the same account before A2. Per-key order is now broken.',
        active: ['main', 'c', 'read'],
        packet: 'read',
        failed: ['c'],
      },
      { caption: 'The retry consumer reads A2 after the delay and tries again.', active: ['retry', 'rc', 'reread'], packet: 'reread' },
      { caption: 'After three failed tries, A2 goes to the DLQ topic. An alert and an owner must follow.', active: ['rc', 'dlq', 'todlq'], packet: 'todlq' },
    ],
  },
];

export const lesson: Lesson = {
  id: '12.5',
  title: 'Ordering, partitions, and consumer groups',
  minutes: 23,
  objectives: [
    'Predict message order across partitions, and find a partition-key defect.',
    'Calculate the partition count from the target rate and the rate of one consumer, and state why consumers above the partition count stay idle.',
    'Predict the effect of a rebalance, a partition-count increase, and a retry topic on order.',
  ],
  pretest: [
    {
      id: '12.5.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A topic has 12 partitions. Events of one account are `opened`, `deposit`, and `closed`. The producer uses a random event id as the key. Can a consumer group apply `closed` before `deposit`?',
      options: [
        {
          id: 'a',
          text: 'Yes. The three events can go to three partitions, and each partition is read at its own speed.',
          correct: true,
          why: 'Order exists only inside one partition. A random key spreads the events of one account.',
        },
        {
          id: 'b',
          text: 'No. Kafka keeps the order of a topic.',
          correct: false,
          why: 'Kafka keeps order per partition, not per topic.',
        },
        {
          id: 'c',
          text: 'No, if the group has one consumer.',
          correct: false,
          why: 'One consumer reads several partitions in batches, and it can read a later batch of one partition before an earlier batch of another.',
        },
      ],
      explanation: 'The key decides the unit of order. Use the id of the entity whose events must stay in order.',
    },
    {
      id: '12.5.p2',
      type: 'choice',
      exercise: 'predict',
      prompt: 'A topic has 24 partitions. Autoscaling starts 40 consumers in one group. How many consumers do work?',
      options: [
        {
          id: 'a',
          text: '24. Each partition goes to one consumer in the group, so 16 consumers stay idle.',
          correct: true,
          why: 'The partition count is the maximum parallelism of one group.',
        },
        {
          id: 'b',
          text: '40. Kafka splits each partition between consumers.',
          correct: false,
          why: 'A partition is never split inside one group. That rule keeps per-partition order.',
        },
        {
          id: 'c',
          text: '20. Kafka gives two consumers to each partition for safety.',
          correct: false,
          why: 'Kafka does not run standby consumers. Each partition has one owner per group.',
        },
      ],
      explanation: 'Plan the partition count from the peak. Consumers above it cost money and do nothing.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'Account events (`opened`, `deposit`, `closed`) go to a 12-partition topic. The producer uses the random `eventId` as the key. For 0.2% of accounts, the balance projection applies `closed` before the last `deposit`.',
    },
    {
      kind: 'p',
      text: 'Last week, an agent also increased the partition count from 12 to 24 during peak traffic, "to reduce lag". The version-gap errors doubled for an hour after the change.',
    },
  ],
  segments: [
    {
      id: '12.5.s1',
      heading: 'Order exists per partition only',
      blocks: [
        {
          kind: 'p',
          text: 'The producer maps a {{term:message-key|message key}} to a partition with a {{term:partitioner|partitioner}}: hash(key) mod partition count. Two messages are in order only when they have the same key and land in the same partition.',
        },
        { kind: 'diagram', diagramId: 'd12-5-partitions', caption: 'Step through: A1 and A2 keep order; B1 has no order against them.' },
        {
          kind: 'p',
          text: 'With a null key, the Java client uses the {{term:sticky-partitioner|sticky partitioner}}: it spreads batches across partitions with no order. Hash functions also differ by client. Java uses murmur2, and plain librdkafka defaults to CRC32. The KafkaJS-style API of `@confluentinc/kafka-javascript` sets murmur2 to match Java.',
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'Two producers of one topic in different languages can send one key to two partitions. Set librdkafka `partitioner=murmur2_random` to match Java, or produce from one client type.',
        },
      ],
    },
    {
      id: '12.5.s2',
      heading: 'Select the key and the count',
      blocks: [
        {
          kind: 'p',
          text: 'Use the id of the entity whose events must stay in order, for example `account_id`. A random key gives no order. A coarse key, such as `tenant_id`, makes a {{term:hot-partition|hot partition}} when one tenant has a large share of traffic.',
        },
        { kind: 'diagram', diagramId: 'd12-5-hot-partition', caption: 'One tenant at 4,800/s holds one partition and one consumer.' },
        {
          kind: 'p',
          text: 'A new partition count changes hash mod N, so many keys move to a new partition. New events of a key can then pass older events that still wait in the old partition. Plan the count from the peak with headroom, so you do not change it later.',
        },
        {
          kind: 'ask',
          question: 'Why did the version-gap errors double for an hour after the increase from 12 to 24?',
          answer:
            'After the change, half of the keys mapped to new partitions. New events of those accounts went to partitions with no lag. Older events of the same accounts still waited in the lagging old partitions, so the projection saw them out of order.',
        },
      ],
    },
    {
      id: '12.5.s3',
      heading: 'Consumer groups and rebalances',
      blocks: [
        {
          kind: 'p',
          text: 'Each partition goes to one consumer in a group. The partition count is the maximum parallelism, so consumers above it stay idle. A {{term:consumer-rebalance|rebalance}} moves partitions when consumers join or leave.',
        },
        { kind: 'diagram', diagramId: 'd12-5-rebalance', caption: 'Step through: the new owner repeats uncommitted work.' },
        {
          kind: 'p',
          text: 'Eager rebalancing stops every consumer of the group. {{term:cooperative-rebalancing|Cooperative rebalancing}} moves only the changed partitions. Kafka 4.0 makes the new group protocol (`group.protocol=consumer`) generally available, and it also moves only changed partitions.',
        },
      ],
    },
    {
      id: '12.5.s4',
      heading: 'Order breakers in code',
      blocks: [
        {
          kind: 'table',
          head: ['Breaker', 'Signal', 'Fix'],
          rows: [
            ['`Promise.all` over one partition batch', 'Version gaps for keys with bursts', 'Process in sequence per key; parallel only across keys'],
            ['Retry by sending to the end of the topic', 'Later events of a key applied before the retried one', 'Retry in place for transient errors, or park the key'],
            ['Producer retries, several requests in flight, no idempotence', 'Rare reorder after broker errors', '`enable.idempotence=true`'],
            ['SQS standard queue', 'Best-effort order only', 'SQS FIFO with a {{term:message-group-id|message group id}} per entity'],
            ['Pub/Sub with no ordering', 'Out-of-order events per entity', 'An {{term:ordering-key|ordering key}} and ordering on the subscription'],
          ],
        },
        {
          kind: 'p',
          text: 'SQS FIFO keeps order per message group, and it holds a group while one of its messages is in flight. A single group id for all messages makes the whole queue serial.',
        },
        {
          kind: 'p',
          text: 'Kafka has no built-in DLQ. A blocking retry stops the whole partition: {{term:head-of-line-blocking|head-of-line blocking}}. Skipping the message loses it. A common pattern sends it to a {{term:retry-topic|retry topic}} with a delay, then to a DLQ topic.',
        },
        { kind: 'diagram', diagramId: 'd12-5-kafka-retry', caption: 'Step through: the retry topic keeps the partition moving but breaks per-key order.' },
        {
          kind: 'ask',
          question: 'An account projection needs strict per-account order. Is a retry topic acceptable for it?',
          answer:
            'Only with extra logic. The consumer must park all later events of that account until the retried event succeeds. Otherwise the projection applies them out of order. For strict order, retry in place for transient errors and alert fast.',
        },
      ],
    },
  ],
  worked: {
    title: 'Key and partition count for account events',
    problem: [
      {
        kind: 'p',
        text: 'Account events need per-account order. Peak rate is 12,000 events/s. One consumer processes 800 events/s. The largest account makes less than 1% of the events.',
      },
    ],
    steps: [
      { text: 'State the order requirement: events of one account, in send order.', fade: 0 },
      { text: 'Select `account_id` as the key. Reject `eventId` (no order) and `tenant_id` (hot partition risk).', fade: 0 },
      { text: 'Check the largest key share: below 1%, so no partition gets a large share.', fade: 0 },
      { text: 'Calculate the minimum: 12,000 ÷ 800 = 15 consumers, so at least 15 partitions.', fade: 1 },
      {
        text: 'Add 2x headroom for growth, because a later increase moves keys: 30, rounded up to 32.',
        fade: 1,
      },
      {
        text: 'Plan for more growth: create a new topic with more partitions and migrate consumers in a quiet hour. Do not increase the count during a peak.',
        fade: 2,
      },
    ],
    result:
      '`account_id` as the key and 32 partitions. Up to 32 consumers can work in parallel, and the plan avoids a key move under load.',
  },
  failureModes: [
    {
      title: 'Random or null key',
      symptom: 'Projections apply events of one entity out of order.',
      signals: 'Consumer logs show `version 5 applied, expected 4`, or a version-gap counter rises. The producer config or code sets the key to an event id or to null.',
      fix: 'Key by the entity id. Have the consumer check a version or a sequence number per entity and park events that arrive early.',
    },
    {
      title: 'Hot partition',
      symptom: 'One tenant gets slow processing while the others are fine.',
      signals: 'Lag grows on one partition while the others stay near zero. One consumer is at 100% CPU, and the others are idle.',
      fix: 'Use a finer key, such as `account_id` instead of `tenant_id`. Or move the large tenant to its own topic.',
    },
    {
      title: 'Idle consumers',
      symptom: 'Autoscaling adds consumers, and the lag does not fall.',
      signals: 'After scaling to 40 consumers on 24 partitions, 16 consumers have no assigned partition. The group describe output shows them with no partitions.',
      fix: 'Cap the consumer count at the partition count. Plan the partition count from the peak with headroom.',
    },
  ],
  drill: {
    id: '12.5.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt: 'An agent wrote version 2 of the account events. Review the producer, the note, and the consumer. Mark each line with a defect.',
    artifact: {
      title: 'accounts-v2 (agent output)',
      language: 'ts',
      lines: [
        '// design note: Account events v2',
        '// - Requirement: the balance projection applies the events of one account in order.',
        '// - Topic accounts.v2: 12 partitions, RF 3. Consumer group balance-projection: 3 consumers.',
        '// - Scaling: if lag grows, increase partitions from 12 to 48 at peak, then add consumers.',
        '',
        '// producer.ts',
        'export async function publish(evt: AccountEvent) {',
        '  await producer.send({',
        "    topic: 'accounts.v2',",
        '    messages: [{ key: evt.eventId, value: JSON.stringify(evt), headers: { type: evt.type } }],',
        '  });',
        '}',
        '',
        '// projection-consumer.ts',
        'await consumer.run({',
        '  eachBatch: async ({ batch, resolveOffset, heartbeat }) => {',
        '    await Promise.all(',
        '      batch.messages.map(async (m) => {',
        '        const evt = JSON.parse(m.value!.toString()) as AccountEvent;',
        '        await projection.apply(evt); // checks evt.version === current + 1',
        '      }),',
        '    );',
        '    resolveOffset(batch.messages[batch.messages.length - 1].offset);',
        '    await heartbeat();',
        '  },',
        '});',
      ],
    },
    defects: [
      {
        lines: [10],
        title: 'The key is the event id',
        why: 'Each event gets a random partition, so events of one account spread across partitions and lose their order. The note requires per-account order.',
        fix: 'Use `key: evt.accountId`.',
      },
      {
        lines: [17, 18],
        title: 'Parallel apply inside one partition batch',
        why: 'A batch holds messages of one partition, in order. `Promise.all` starts them all at once, so `deposit` and `closed` of one account race. The version check then fails or applies them in the wrong order.',
        fix: 'Apply in sequence. For more throughput, group the batch by account id and run the groups in parallel, each group in order.',
      },
      {
        lines: [4],
        title: 'Partition increase at peak',
        why: 'A new count changes hash mod N, so most accounts move to new partitions: three of four for 12 to 48. New events pass older events that wait in lagging old partitions. Doing it at peak makes the reorder window largest.',
        fix: 'Plan the count from the peak with headroom now. For more growth, migrate to a new topic in a quiet hour.',
      },
    ],
    decoys: [
      {
        lines: [3],
        why: 'Three consumers on 12 partitions is correct: each owns 4 partitions, and up to 12 consumers can join later.',
      },
      {
        lines: [23],
        why: 'Resolving the last offset after the whole batch has finished is correct. A crash before it repeats the batch, which the version check absorbs.',
      },
    ],
    explanation:
      'Each defect breaks per-account order in a different layer: the producer key, the consumer code, and the operations plan. Trace one account through all three when you review an ordering claim.',
  },
  retrieval: [
    {
      id: '12.5.r1',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'Peak rate is 30,000 messages/s. One consumer processes 1,500 messages/s. You want 2x headroom so that the count does not change for two years. How many partitions do you plan?',
      unit: 'partitions',
      answer: 40,
      tolerance: { kind: 'ratio', factor: 1.5 },
      steps: [
        'Minimum consumers: 30,000 ÷ 1,500 = 20.',
        'One partition per consumer, so at least 20 partitions.',
        'Add 2x headroom: 40 partitions. Some teams round up to 48 for even spread across brokers.',
      ],
      explanation:
        'The partition count caps the parallelism of a group. Plan it from the peak with headroom, because a later increase moves keys.',
    },
    {
      id: '12.5.r2',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'Consumer 2 owns partition P3 and has processed up to offset 4,180. Its last commit is 4,100. A new consumer joins, and P3 moves to it. What does the new owner do?',
      options: [
        {
          id: 'a',
          text: 'It starts at 4,100 and processes 4,100 to 4,179 a second time.',
          correct: true,
          why: 'The new owner knows only the committed offset. Work after the last commit repeats, so the consumer must be idempotent.',
        },
        {
          id: 'b',
          text: 'It starts at 4,180, because consumer 2 tells it where it stopped.',
          correct: false,
          why: 'Consumers do not exchange progress. Only the committed offset moves with the partition.',
        },
        {
          id: 'c',
          text: 'It starts at the log end, because it is a new consumer.',
          correct: false,
          why: 'The group has a committed offset for P3. `auto.offset.reset` applies only when no valid offset exists.',
        },
      ],
      explanation: 'A rebalance is a normal source of duplicates. Commit after the work, and before giving up a partition when possible.',
    },
    {
      id: '12.5.r3',
      type: 'match',
      exercise: 'label',
      proofs: ['a'],
      prompt: 'Match each design with the order it gives.',
      pairs: [
        { id: 'a', left: 'Kafka, key = `account_id`, sequential consumer', right: 'In order per account' },
        { id: 'b', left: 'Kafka, null key', right: 'No order per entity; batches spread over partitions' },
        { id: 'c', left: 'SQS FIFO, one message group id for all messages', right: 'Total order, one receive batch in flight at a time' },
        { id: 'd', left: 'SQS standard queue', right: 'Best-effort order only' },
      ],
      explanation:
        'Name the unit of order in every design: the key, the message group, or nothing. A single group or partition for everything gives order but no parallelism.',
    },
    {
      id: '12.5.r4',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'A topic keyed by `account_id` grows from 12 to 24 partitions while three partitions have 10 minutes of lag. What do consumers see in the next 10 minutes?',
      options: [
        {
          id: 'a',
          text: 'Some accounts get new events processed before their older events that wait in the lagging partitions.',
          correct: true,
          why: 'Keys that now hash to a new partition skip the lag. Their old events are still behind it.',
        },
        {
          id: 'b',
          text: 'Nothing changes for existing accounts. Only new accounts use the new partitions.',
          correct: false,
          why: 'Hash mod N changes for many keys when N changes. From 12 to 24, half of the existing accounts move.',
        },
        {
          id: 'c',
          text: 'Kafka moves the waiting messages to the new partitions.',
          correct: false,
          why: 'Kafka never moves existing messages between partitions.',
        },
        {
          id: 'd',
          text: 'The lag clears at once, with no side effects.',
          correct: false,
          why: 'New partitions add capacity only for new messages. The lagging partitions keep their backlog and their consumers.',
        },
      ],
      explanation: 'A partition increase is a key migration. Do it with no lag, at a quiet time, or move to a new topic.',
    },
    {
      id: '12.5.r5',
      type: 'choice',
      exercise: 'recall',
      proofs: ['b'],
      prompt: 'A Kafka consumer sends each failed message to a retry topic and commits. Which statement is correct?',
      options: [
        {
          id: 'a',
          text: 'The partition keeps moving, but later messages of the same key can be processed before the retried one.',
          correct: true,
          why: 'The failed message leaves its partition. Nothing holds back the next message of the same key.',
        },
        {
          id: 'b',
          text: 'Order is kept, because the retry topic has the same partitions.',
          correct: false,
          why: 'The retried message is read by another consumer, later. The main partition does not wait for it.',
        },
        {
          id: 'c',
          text: 'The retry topic replaces the need for an idempotent consumer.',
          correct: false,
          why: 'A retry can repeat partial work. The consumer still needs a dedupe.',
        },
      ],
      explanation:
        'A retry topic trades per-key order for progress. That is acceptable for independent messages, not for an ordered projection.',
    },
  ],
  checklist: [
    'The entity that needs order is named, and its id is the message key.',
    'No single key can take a large share of traffic.',
    'The partition count is planned from the peak, with headroom, and the plan never increases it under load.',
    'No code processes one partition batch in parallel, or retries by sending to the end of the topic for ordered data.',
    'All producers of the topic use the same partitioner.',
  ],
  glossary: [
    'message-key',
    'partitioner',
    'sticky-partitioner',
    'hot-partition',
    'consumer-rebalance',
    'cooperative-rebalancing',
    'message-group-id',
    'ordering-key',
    'retry-topic',
  ],
};
