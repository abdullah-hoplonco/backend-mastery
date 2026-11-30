import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'message-backlog',
    term: 'Backlog',
    definition:
      'The messages that wait in a queue or a log for a consumer. It grows when arrival is above consumer capacity and falls when capacity is above arrival.',
  },
  {
    id: 'consumer-lag',
    term: 'Consumer lag',
    definition:
      'For Kafka, the log-end offset minus the committed offset of a group, per partition, in messages. It shows how far a group is behind.',
  },
  {
    id: 'lag-in-time',
    term: 'Lag in time',
    definition:
      'How old the oldest unprocessed message is, or lag in messages divided by the consumption rate. It is the delay that users feel.',
  },
  {
    id: 'age-of-oldest-message',
    term: 'Age of oldest message',
    definition:
      'The time since the oldest waiting message was sent. SQS reports it as `ApproximateAgeOfOldestMessage`. A poison message that loops keeps this value high.',
  },
  {
    id: 'drain-time',
    term: 'Drain time',
    definition:
      'The time to process a backlog to zero while new messages still arrive: backlog divided by (capacity minus arrival rate).',
  },
  {
    id: 'consumer-capacity',
    term: 'Consumer capacity',
    definition:
      'The messages per second that all consumers can process: consumers × concurrency per consumer ÷ processing time per message.',
  },
  {
    id: 'queue-based-load-leveling',
    term: 'Queue-based load leveling',
    definition:
      'Using a queue to absorb a peak, so that consumers work at a steady rate and users get a delay instead of errors. The backlog must drain before the next peak.',
  },
  {
    id: 'retention-deadline',
    term: 'Retention deadline',
    definition:
      'The point where lag in time reaches the retention period. After it, the broker deletes messages that no consumer has read, with no error.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd12-8-drain',
    title: 'Backlog after a 40-minute stop',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'prod', kind: 'service', label: 'notifications', sub: 'arrival 3,000/s', col: 0, row: 0 },
      { id: 'q', kind: 'queue', label: 'notify-q', sub: 'backlog 7.2 M', col: 1, row: 0 },
      { id: 'cons', kind: 'service', label: '20 consumers', sub: '200/s each', col: 2, row: 0 },
      { id: 'n', kind: 'note', label: 'net drain', sub: '1,000/s: 2 h', col: 1, row: 1 },
    ],
    edges: [
      { id: 'in', from: 'prod', to: 'q', kind: 'async', label: '3,000/s' },
      { id: 'out', from: 'q', to: 'cons', kind: 'async', label: '4,000/s' },
    ],
    steps: [
      {
        caption: 'A bad deploy stops the consumers for 40 minutes. Arrival continues: 3,000/s × 2,400 s = 7.2 million messages.',
        active: ['prod', 'q', 'in'],
        packet: 'in',
        failed: ['out'],
      },
      { caption: 'The consumers return with a capacity of 20 × 200 = 4,000 messages/s.', active: ['q', 'cons', 'out'], packet: 'out' },
      {
        caption: 'Arrival takes 3,000/s of that capacity. Only 1,000/s reduces the backlog: 7,200,000 ÷ 1,000 = 7,200 s, which is 2 hours.',
        active: ['q', 'n', 'in', 'out'],
      },
    ],
  },
  {
    id: 'd12-8-scale-limit',
    title: 'Where consumer scale-out stops',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'q', kind: 'queue', label: 'notifications.v1', sub: '24 partitions', col: 0, row: 0 },
      { id: 'cons', kind: 'service', label: 'consumers', sub: 'scaled 10 to 50', col: 1, row: 0 },
      { id: 'db', kind: 'datastore', label: 'PostgreSQL', sub: 'max 400 conns', col: 2, row: 0 },
      { id: 'api', kind: 'external', label: 'push provider', sub: 'limit 1,000/s', col: 2, row: 1 },
    ],
    edges: [
      { id: 'read', from: 'q', to: 'cons', kind: 'async', label: '24 owners max' },
      { id: 'sql', from: 'cons', to: 'db', kind: 'sync', label: '10 conns each' },
      { id: 'push', from: 'cons', to: 'api', kind: 'sync', label: 'HTTP 429' },
    ],
    steps: [
      { caption: 'Limit 1: 24 partitions give at most 24 working consumers in one group. Consumers 25 to 50 stay idle.', active: ['q', 'cons', 'read'] },
      {
        caption: 'Limit 2: each consumer pool opens up to 10 connections. 50 × 10 = 500 is above the 400 that PostgreSQL allows, so acquire timeouts start.',
        active: ['cons', 'db', 'sql'],
        failed: ['db'],
        packet: 'sql',
      },
      {
        caption: 'Limit 3: the push provider allows 1,000 requests/s. Above it, it returns 429, and retries add load.',
        active: ['cons', 'api', 'push'],
        failed: ['push'],
        packet: 'push',
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '12.8',
  title: 'Backlog, lag, and consumer scaling',
  minutes: 22,
  objectives: [
    'Calculate the time to drain a backlog from arrival rate and consumer throughput.',
    'Calculate the consumer count for a drain target, and find the limit that stops scaling: partitions, the database pool, or a downstream rate limit.',
    'Select a lag metric and an autoscaling signal: lag in time or age of the oldest message, not CPU.',
  ],
  pretest: [
    {
      id: '12.8.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A queue has a backlog of 3.6 million messages. Arrival is 2,000/s. Consumers process 3,000/s. How long until the backlog is empty?',
      options: [
        {
          id: 'a',
          text: '1 hour: 3,600,000 ÷ (3,000 − 2,000).',
          correct: true,
          why: 'Arrival uses 2,000/s of the capacity. Only the difference reduces the backlog.',
        },
        {
          id: 'b',
          text: '20 minutes: 3,600,000 ÷ 3,000.',
          correct: false,
          why: 'This ignores the new messages that keep arriving during the drain.',
        },
        {
          id: 'c',
          text: '12 minutes: 3,600,000 ÷ (3,000 + 2,000).',
          correct: false,
          why: 'Arrival adds work. It does not add capacity.',
        },
        {
          id: 'd',
          text: 'It never empties.',
          correct: false,
          why: 'Capacity is above arrival, so the backlog falls by 1,000 messages each second.',
        },
      ],
      explanation: 'Drain time = backlog ÷ (capacity − arrival). When capacity is at or below arrival, the backlog never drains.',
    },
    {
      id: '12.8.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A consumer calls an HTTP API for each message and waits 40 ms per call. Its lag grows. Its CPU is 20%. An autoscaler scales on CPU above 70%. What does the autoscaler do?',
      options: [
        {
          id: 'a',
          text: 'Nothing. CPU stays low because the consumer waits on I/O, so the lag keeps growing.',
          correct: true,
          why: 'An I/O-bound consumer is slow without using CPU. CPU is the wrong signal for it.',
        },
        {
          id: 'b',
          text: 'It scales out, because lag makes CPU rise.',
          correct: false,
          why: 'Lag is waiting messages in the broker. It uses no CPU in the consumer.',
        },
        {
          id: 'c',
          text: 'It scales in, because CPU is low.',
          correct: false,
          why: 'It can, if the minimum allows it. That makes the lag worse, which shows how wrong the signal is.',
        },
      ],
      explanation: 'Scale consumers on backlog per consumer or on lag in time. Those signals measure the work that waits.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'A bad deploy stops the notification consumers for 40 minutes. The backlog is 7.2 million messages. Arrival is 3,000 messages/s, and 20 consumers process 200 messages/s each.',
    },
    {
      kind: 'p',
      text: 'The product manager asks when users get their notifications on time again. An agent proposes to "scale to 100 consumers to be safe". You must give a number and check the limits first.',
    },
  ],
  segments: [
    {
      id: '12.8.s1',
      heading: 'Drain math',
      blocks: [
        {
          kind: 'list',
          items: [
            '{{term:consumer-capacity|Consumer capacity}} = consumers × concurrency per consumer ÷ processing time (lesson 01.3).',
            '{{term:drain-time|Drain time}} = {{term:message-backlog|backlog}} ÷ (capacity − arrival).',
            'If capacity is at or below arrival, the backlog grows with no limit.',
          ],
        },
        {
          kind: 'p',
          text: 'In the scenario, capacity is 20 × 200 = 4,000 messages/s. The drain time is 7,200,000 ÷ (4,000 − 3,000) = 7,200 s, which is 2 hours. After that, users get notifications on time again. A message sent at the end of the outage waits about 30 minutes: 7,200,000 ÷ 4,000 s.',
        },
        { kind: 'diagram', diagramId: 'd12-8-drain', caption: 'Step through the outage and the drain.' },
        {
          kind: 'metric',
          chart: {
            title: 'notify-q backlog: outage, then drain',
            unit: 'million messages',
            x: ['10:00', '10:20', '10:40', '11:00', '11:20', '11:40', '12:00', '12:20', '12:40'],
            series: [{ label: 'backlog', points: [0, 3.6, 7.2, 6.0, 4.8, 3.6, 2.4, 1.2, 0] }],
          },
        },
        {
          kind: 'ask',
          question: 'The agent wants 100 consumers. What would the drain time be with no other limit, and why is the number still wrong?',
          answer:
            'Capacity would be 20,000/s, so the drain takes 7,200,000 ÷ 17,000, about 7 minutes. But the topic, the database, or the provider limit stops the scale-out long before 100. Find the limit before you pick a number.',
        },
      ],
    },
    {
      id: '12.8.s2',
      heading: 'Lag metrics',
      blocks: [
        {
          kind: 'p',
          text: 'Kafka {{term:consumer-lag|consumer lag}} is the log-end offset minus the committed offset, per partition, in messages. Convert it to {{term:lag-in-time|lag in time}}: divide by the consumption rate, or measure the age of the oldest unprocessed record.',
        },
        {
          kind: 'table',
          head: ['Metric', 'Unit', 'What it hides', 'Alert use'],
          rows: [
            ['Sum of lag over partitions', 'Messages', 'One stuck partition; the meaning of the number', 'Weak'],
            ['Max lag per partition', 'Messages', 'Delay depends on the rate', 'Finds a stuck partition'],
            ['Lag in seconds (max over partitions)', 'Seconds', 'Little', 'Primary alert'],
            ['SQS `ApproximateNumberOfMessagesVisible`', 'Messages', 'Delay depends on the rate', 'Scaling input'],
            ['SQS `ApproximateAgeOfOldestMessage`', 'Seconds', 'A looping poison message keeps it high', 'Primary alert, with a DLQ'],
          ],
        },
        {
          kind: 'p',
          text: 'The {{term:age-of-oldest-message|age of the oldest message}} is what users feel. A sum across partitions hides one stuck partition, so alert on the maximum per partition or on age.',
        },
      ],
    },
    {
      id: '12.8.s3',
      heading: 'Scaling limits',
      blocks: [
        {
          kind: 'p',
          text: 'Kafka consumers stop at the partition count. SQS has no partition limit, but the downstream has one: the database {{term:connection-pool|connection pool}} (07.7), a provider rate limit, or database CPU.',
        },
        { kind: 'diagram', diagramId: 'd12-8-scale-limit', caption: 'Step through the three limits of a scale-out.' },
        {
          kind: 'p',
          text: 'Scaling consumers 5x can move the bottleneck and overload the database. Scale on backlog per consumer or on lag in time, not on CPU. An I/O-bound consumer can sit at 20% CPU while its lag grows.',
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'Do not restart consumers to clear a backlog. The backlog stays in the broker, and each restart adds a rebalance and repeats uncommitted work.',
        },
      ],
    },
    {
      id: '12.8.s4',
      heading: 'Retention deadline and load leveling',
      blocks: [
        {
          kind: 'p',
          text: 'If lag in time reaches the retention period, the broker deletes unread messages with no error. This is the {{term:retention-deadline|retention deadline}}. Defaults: Kafka 7 days, SQS 4 days, and Kinesis 24 hours.',
        },
        {
          kind: 'p',
          text: 'A queue can absorb a peak: this is {{term:queue-based-load-leveling|queue-based load leveling}}. Consumers run at full capacity, and users get a delay instead of errors. The backlog at the end of a peak is (arrival − capacity) × peak duration.',
        },
        {
          kind: 'ask',
          question: 'A queue absorbs a 2-hour peak each evening. Its backlog needs 26 hours to drain. What happens over a week?',
          answer:
            'The backlog never reaches zero before the next peak, so it grows each day. Delay rises until the retention deadline, and then messages are deleted. Leveling works only when the drain finishes before the next peak.',
        },
      ],
    },
  ],
  worked: {
    title: 'Size consumers for a sale',
    problem: [
      {
        kind: 'p',
        text: 'A sale sends 9,000 messages/s for 30 minutes. Capacity is 6,000 messages/s: 20 consumers at 300/s each. After the sale, arrival is 2,000/s. The topic has 24 partitions. Each consumer uses 4 database connections, and the database budget for this service is 120.',
      },
    ],
    steps: [
      { text: 'Backlog at the end of the peak: (9,000 − 6,000) × 1,800 s = 5.4 million messages.', fade: 0 },
      { text: 'Drain time after the peak: 5,400,000 ÷ (6,000 − 2,000) = 1,350 s, about 23 minutes.', fade: 1 },
      {
        text: 'A message that arrives at the end of the peak waits 5,400,000 ÷ 6,000 = 900 s, which is 15 minutes. The 10-minute target fails.',
        fade: 1,
      },
      {
        text: 'Capacity for 10 minutes: (9,000 − C) × 1,800 ÷ C ≤ 600 gives C ≥ 6,750/s. That is 23 consumers at 300/s.',
        fade: 0,
      },
      {
        text: 'Check the limits: 23 consumers fit the 24 partitions, and 23 × 4 = 92 connections fit the budget of 120.',
        fade: 2,
      },
      {
        text: 'Select the action: scale to 23 consumers before the sale. Move low-priority messages, such as marketing pushes, to a second topic.',
        fade: 2,
      },
    ],
    result:
      '23 consumers keep the delay under 10 minutes, inside both limits. Without the change, the backlog peaks at 5.4 million, and the worst delay is 15 minutes.',
  },
  failureModes: [
    {
      title: 'Capacity below arrival',
      symptom: 'Delay grows all day and does not recover after the peak.',
      signals: 'Lag rises in a straight line. The age of the oldest message rises with no end. Processed rate is flat at the capacity.',
      fix: 'Add consumers within the partition and database limits. Defer low-priority work to a second queue.',
    },
    {
      title: 'One stuck partition',
      symptom: 'Some users get no notifications while most users are fine.',
      signals: 'Total lag looks small. The maximum partition lag rises. One consumer logs the same error again and again.',
      fix: 'Alert on the maximum lag per partition. Handle the poison message (12.6).',
    },
    {
      title: 'Scale-out overloads the database',
      symptom: 'After autoscaling, throughput falls instead of rising.',
      signals:
        'After a scale-out from 10 to 50 consumers, database connections reach the limit. Pool acquire timeouts start, and processed messages per second fall.',
      fix: 'Cap the consumer count from database capacity, and limit concurrency per consumer. Do not restart consumers: the backlog stays, and a restart adds a rebalance.',
    },
  ],
  drill: {
    id: '12.8.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'd'],
    prompt: 'An agent wrote the scaling policy and the lag alert for the notification consumers. Review them. Mark each line with a defect.',
    artifact: {
      title: 'notify-consumer/scaling.yaml (agent output)',
      language: 'yaml',
      lines: [
        '# Topic notifications.v1: 24 partitions. Peak arrival 3,000 msg/s. One consumer: 200 msg/s.',
        '# Work per message: HTTP call to the push provider, about 40 ms, 8 in parallel. CPU about 20%.',
        'apiVersion: autoscaling/v2',
        'kind: HorizontalPodAutoscaler',
        'metadata:',
        '  name: notify-consumer',
        'spec:',
        '  scaleTargetRef: { apiVersion: apps/v1, kind: Deployment, name: notify-consumer }',
        '  minReplicas: 16',
        '  maxReplicas: 60',
        '  metrics:',
        '    - type: Resource',
        '      resource:',
        '        name: cpu',
        '        target: { type: Utilization, averageUtilization: 70 }',
        '  behavior:',
        '    scaleDown:',
        '      stabilizationWindowSeconds: 300',
        '---',
        'apiVersion: monitoring.coreos.com/v1',
        'kind: PrometheusRule',
        'metadata:',
        '  name: notify-lag',
        'spec:',
        '  groups:',
        '    - name: notify',
        '      rules:',
        '        - alert: NotifyConsumerLagHigh',
        '          expr: sum(kafka_consumergroup_lag{consumergroup="notify"}) > 500000',
        '          for: 10m',
        '          labels: { severity: page }',
      ],
    },
    defects: [
      {
        lines: [14, 15],
        title: 'Scaling on CPU for an I/O-bound consumer',
        why: 'The note says CPU is about 20% at full load, because the consumer waits on HTTP. CPU never reaches 70%, so the HPA never scales out while lag grows.',
        fix: 'Scale on lag per consumer, for example with the KEDA Kafka scaler and a lag threshold, or on lag in seconds.',
      },
      {
        lines: [10],
        title: 'More replicas than partitions',
        why: 'One group can use at most 24 consumers on 24 partitions. Replicas 25 to 60 get no partition, cost money, and add rebalances when they join.',
        fix: 'Set `maxReplicas: 24`. Also check the provider rate limit: 24 × 200 = 4,800 msg/s.',
      },
      {
        lines: [29],
        title: 'Alert on summed lag in messages',
        why: 'The sum hides one stuck partition, and 500,000 messages has no time meaning: it is 3 minutes at peak or hours at night.',
        fix: 'Alert on the maximum lag in seconds per partition, for example `max(kafka_consumergroup_group_max_lag_seconds{group="notify"}) > 300` from kafka-lag-exporter.',
      },
    ],
    decoys: [
      {
        lines: [18],
        why: 'A 300 s scale-down stabilization window stops the HPA from removing pods right after a short dip, which would cause scale-in and scale-out cycles and rebalances.',
      },
      {
        lines: [9],
        why: 'Peak needs 3,000 ÷ 200 = 15 consumers, so a minimum of 16 keeps capacity above peak arrival.',
      },
    ],
    explanation:
      'Each defect uses a signal or a limit that does not match how this consumer works. Ask what the consumer waits on, what caps its parallelism, and which number users feel.',
  },
  retrieval: [
    {
      id: '12.8.r1',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'A backlog has 1.8 million messages. Arrival is 1,500 messages/s. 10 consumers process 250 messages/s each. How many minutes until the backlog is empty?',
      unit: 'minutes',
      answer: 30,
      tolerance: { kind: 'abs', value: 2 },
      steps: [
        'Capacity: 10 × 250 = 2,500 messages/s.',
        'Net drain: 2,500 − 1,500 = 1,000 messages/s.',
        'Drain time: 1,800,000 ÷ 1,000 = 1,800 s = 30 minutes.',
      ],
      explanation: 'Always subtract arrival from capacity. A drain estimate that ignores arrival is wrong by a large factor.',
    },
    {
      id: '12.8.r2',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'Backlog is 7.2 million. Arrival is 3,000 messages/s. One consumer processes 200 messages/s. The topic has 24 partitions. You must drain in 1 hour. How many consumers do you need, before you check limits?',
      unit: 'consumers',
      answer: 25,
      tolerance: { kind: 'ratio', factor: 1.2 },
      steps: [
        'Backlog drain rate for 1 hour: 7,200,000 ÷ 3,600 = 2,000 messages/s.',
        'Required capacity: 3,000 + 2,000 = 5,000 messages/s.',
        'Consumers: 5,000 ÷ 200 = 25.',
        'Limit check: with 24 partitions, only 24 can work. The drain then takes about 7,200,000 ÷ 1,800 = 4,000 s, about 67 minutes.',
      ],
      explanation: 'Calculate the need first, then compare it with each limit. Here the partition count turns a 1-hour target into about 67 minutes.',
    },
    {
      id: '12.8.r3',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a', 'e'],
      prompt:
        'An SQS consumer scales from 10 to 50 replicas during a backlog. Each replica has a database pool of 10. PostgreSQL `max_connections` is 300. What happens to throughput?',
      options: [
        {
          id: 'a',
          text: 'It falls. Connection attempts fail above 300, pool acquire timeouts start, and messages fail and return.',
          correct: true,
          why: '50 × 10 = 500 connections exceed the limit. Failed messages come back after the visibility timeout and add load.',
        },
        {
          id: 'b',
          text: 'It rises 5x, because SQS has no partition limit.',
          correct: false,
          why: 'SQS has no partition limit, but the database has a connection limit. The bottleneck moves downstream.',
        },
        {
          id: 'c',
          text: 'It stays the same, because the database queues the extra connections.',
          correct: false,
          why: 'PostgreSQL rejects connections above `max_connections` with an error. It does not queue them.',
        },
      ],
      explanation: 'Cap the consumer count from the downstream capacity. Consumers × pool size must stay under the database limit with headroom.',
    },
    {
      id: '12.8.r4',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c'],
      justify: true,
      prompt: 'Which signal do you select to page the on-call engineer for a Kafka consumer group with 48 partitions?',
      options: [
        {
          id: 'a',
          text: 'The maximum lag in seconds over all partitions, above the delay target for 5 minutes.',
          correct: true,
          why: 'Seconds match what users feel, and the maximum finds one stuck partition. The `for` window stops pages on short spikes.',
        },
        {
          id: 'b',
          text: 'The sum of lag in messages over all partitions.',
          correct: false,
          why: 'The sum hides one stuck partition among 48, and a message count has no time meaning.',
        },
        {
          id: 'c',
          text: 'Consumer CPU above 80%.',
          correct: false,
          why: 'CPU does not show waiting messages. An I/O-bound consumer can be far behind at low CPU.',
        },
        {
          id: 'd',
          text: 'Broker disk usage above 80%.',
          correct: false,
          why: 'This is a broker capacity alert. It says nothing about one group being late.',
        },
      ],
      explanation: 'Alert on the symptom that users feel, at the worst place. For a log, that is the maximum lag in time per partition.',
    },
    {
      id: '12.8.r5',
      type: 'choice',
      exercise: 'recall',
      proofs: ['a'],
      prompt: 'An SQS queue keeps messages for 4 days, the default. Its consumer has been stopped for 5 days. What happened to the messages sent on the first day?',
      options: [
        {
          id: 'a',
          text: 'SQS deleted them after 4 days, with no error and no DLQ entry.',
          correct: true,
          why: 'Lag in time passed the retention deadline. Expiry is silent.',
        },
        {
          id: 'b',
          text: 'They moved to the DLQ.',
          correct: false,
          why: 'The DLQ gets messages that were received too often. Expired messages were never received.',
        },
        {
          id: 'c',
          text: 'They wait until the consumer returns.',
          correct: false,
          why: 'Retention is a hard limit. SQS does not keep unread messages past it.',
        },
      ],
      explanation: 'Set retention longer than the longest expected outage plus the drain time, and alert on age long before the deadline.',
    },
  ],
  checklist: [
    'Consumer capacity is above peak arrival, and the design shows the numbers.',
    'The design names what limits scale-out: partitions, the database pool, or a downstream rate limit.',
    'Autoscaling uses backlog per consumer or lag in time, not CPU.',
    'The lag alert uses the maximum per partition, or the age of the oldest message, in seconds.',
    'Retention is longer than the longest expected outage plus the drain time.',
  ],
  glossary: [
    'message-backlog',
    'consumer-lag',
    'lag-in-time',
    'age-of-oldest-message',
    'drain-time',
    'consumer-capacity',
    'queue-based-load-leveling',
    'retention-deadline',
  ],
};
