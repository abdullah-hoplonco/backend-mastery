import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'replication-factor',
    term: 'Replication factor',
    definition:
      'The number of copies of each partition, on different brokers. Kafka broker default `default.replication.factor` is 1. Use 3 for data that must survive a broker loss.',
  },
  {
    id: 'leader-replica',
    term: 'Leader replica',
    definition:
      'The one replica of a partition that takes all writes and, by default, all reads. If its broker fails, the controller elects a new leader from the in-sync replicas.',
  },
  {
    id: 'follower-replica',
    term: 'Follower replica',
    definition:
      'A replica that fetches and copies the log of the leader. A follower that falls behind can miss the last writes of the leader.',
  },
  {
    id: 'in-sync-replica',
    term: 'In-sync replica (ISR)',
    definition:
      'A replica that has caught up with the leader within `replica.lag.time.max.ms` (default 30 s). Only ISR members can become leader in a clean election.',
  },
  {
    id: 'producer-acks',
    term: 'acks (producer)',
    definition:
      'The producer setting that decides when the broker confirms a write. `0`: no wait. `1`: the leader wrote it. `all`: every replica in the current ISR wrote it.',
  },
  {
    id: 'min-insync-replicas',
    term: 'min.insync.replicas',
    definition:
      'The smallest ISR size for which the broker accepts an `acks=all` write. Below it, the write fails with `NOT_ENOUGH_REPLICAS`. It has no effect on `acks=0` or `acks=1` producers.',
  },
  {
    id: 'under-replicated-partition',
    term: 'Under-replicated partition',
    definition:
      'A partition whose ISR is smaller than its replication factor. The broker metric `UnderReplicatedPartitions` counts them; any value above zero means less protection.',
  },
  {
    id: 'unclean-leader-election',
    term: 'Unclean leader election',
    definition:
      'A leader election that picks an out-of-sync replica when no ISR member is available. The partition returns faster, but it loses acknowledged messages. Off by default.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd12-3-replicas',
    title: 'One partition on three brokers',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'prod', kind: 'service', label: 'payments-api', sub: 'producer', col: 0, row: 1 },
      { id: 'b1', kind: 'datastore', label: 'broker 1', sub: 'P7 leader', col: 1, row: 1 },
      { id: 'b2', kind: 'datastore', label: 'broker 2', sub: 'P7 follower', col: 2, row: 0 },
      { id: 'b3', kind: 'datastore', label: 'broker 3', sub: 'P7 follower', col: 2, row: 2 },
    ],
    edges: [
      { id: 'w', from: 'prod', to: 'b1', kind: 'sync', label: 'produce' },
      { id: 'f2', from: 'b2', to: 'b1', kind: 'sync', label: 'fetch' },
      { id: 'f3', from: 'b3', to: 'b1', kind: 'sync', label: 'fetch' },
    ],
    groups: [
      { id: 'za', label: 'zone a', col: 1, row: 1, w: 1, h: 1 },
      { id: 'zb', label: 'zone b', col: 2, row: 0, w: 1, h: 1 },
      { id: 'zc', label: 'zone c', col: 2, row: 2, w: 1, h: 1 },
    ],
    steps: [
      { caption: 'The producer sends every write of partition 7 to its leader on broker 1.', active: ['prod', 'b1', 'w'], packet: 'w' },
      {
        caption: 'Followers fetch from the leader and append the same messages. Broker 2 is caught up, so it is in the ISR.',
        active: ['b1', 'b2', 'f2'],
        packet: 'f2',
      },
      {
        caption: 'Broker 3 has a slow disk and falls more than 30 s behind. The leader removes it from the ISR.',
        active: ['b3', 'f3'],
        failed: ['b3'],
      },
      {
        caption: 'With `acks=all`, the leader confirms a write when brokers 1 and 2, the current ISR, have it. The ISR can shrink, so `acks=all` alone is not a number of copies.',
        active: ['prod', 'b1', 'b2', 'w', 'f2'],
        packet: 'w',
      },
    ],
  },
  {
    id: 'd12-3-unclean',
    title: 'Unclean election truncates the log',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'b1', kind: 'datastore', label: 'broker 1', sub: 'leader, end 540', col: 0, row: 0 },
      { id: 'b2', kind: 'datastore', label: 'broker 2', sub: 'ISR, end 540', col: 1, row: 0 },
      { id: 'b3', kind: 'datastore', label: 'broker 3', sub: 'out of ISR, 500', col: 2, row: 0 },
      { id: 'lost', kind: 'note', label: '501-540 gone', sub: 'acked, then lost', col: 1, row: 1 },
    ],
    edges: [
      { id: 'f2', from: 'b2', to: 'b1', kind: 'sync', label: 'fetch' },
      { id: 'f3', from: 'b3', to: 'b2', kind: 'link', label: 'behind' },
    ],
    steps: [
      { caption: 'Brokers 1 and 2 hold offsets up to 540. Broker 3 is out of the ISR at offset 500.', active: ['b1', 'b2', 'b3', 'f2'] },
      { caption: 'Brokers 1 and 2 are in one rack, and the rack loses power. No ISR member is left.', active: ['b1', 'b2'], failed: ['b1', 'b2'] },
      {
        caption: 'With `unclean.leader.election.enable=true`, broker 3 becomes leader at offset 500. Producers write new messages at 501.',
        active: ['b3'],
      },
      {
        caption: 'When brokers 1 and 2 return, they truncate their logs to match the new leader. The acknowledged offsets 501 to 540 are gone.',
        active: ['b1', 'b2', 'lost'],
        failed: ['lost'],
      },
    ],
  },
  {
    id: 'd12-3-producer-path',
    title: 'Where a producer loses messages',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'h', kind: 'process', label: 'handler', sub: 'calls send()', col: 0, row: 0 },
      { id: 'buf', kind: 'process', label: 'send buffer', sub: 'batch + retries', col: 1, row: 0 },
      { id: 'brk', kind: 'queue', label: 'payments.v1', sub: 'leader', col: 2, row: 0 },
      { id: 'cb', kind: 'note', label: 'delivery result', sub: 'checked?', col: 1, row: 1 },
    ],
    edges: [
      { id: 'send', from: 'h', to: 'buf', kind: 'async', label: 'enqueue' },
      { id: 'prod', from: 'buf', to: 'brk', kind: 'sync', label: 'ProduceRequest' },
      { id: 'res', from: 'buf', to: 'cb', kind: 'reply', label: 'ok or error' },
    ],
    steps: [
      {
        caption: '`send()` puts the message in a memory buffer and returns. The handler can reply 200 before any broker has the message.',
        active: ['h', 'buf', 'send'],
        packet: 'send',
      },
      { caption: 'The client sends batches and retries failed batches until `delivery.timeout.ms` ends: 120 s in Java, 300 s in librdkafka.', active: ['buf', 'brk', 'prod'], packet: 'prod' },
      {
        caption: 'After the timeout, the client reports an error. If no code checks the result, the message is lost with no log line.',
        active: ['buf', 'cb', 'res'],
        failed: ['res'],
      },
      {
        caption: 'A process that exits on SIGTERM with no flush loses everything still in the buffer.',
        active: ['buf'],
        failed: ['buf'],
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '12.3',
  title: 'Producer and broker durability',
  minutes: 25,
  objectives: [
    'Find producer and topic settings, such as acks and in-sync replicas, that lose acknowledged messages, and state what an exactly-once claim covers end to end.',
    'Predict which acknowledged messages one broker failure loses for `acks=0`, `acks=1`, and `acks=all`, with the replication factor and `min.insync.replicas`.',
    'Select the first mitigation in an ISR-shrink incident, and reject the change that stops the errors by accepting silent loss.',
  ],
  pretest: [
    {
      id: '12.3.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A topic has replication factor 3. The producer uses `acks=1`. The leader broker fails 2 s after a burst of writes, and a follower that was 2 s behind becomes leader. What happens to the writes of those 2 s?',
      options: [
        {
          id: 'a',
          text: 'They are lost, although the producer got a success for each one.',
          correct: true,
          why: 'With `acks=1` the leader confirms before any follower copies. The follower was in the ISR (2 s is under 30 s), so the election was clean. The old leader truncates its log on return.',
        },
        {
          id: 'b',
          text: 'They are safe, because the replication factor is 3.',
          correct: false,
          why: 'Three replicas protect only data that reached them. With `acks=1` the producer does not wait for the copies.',
        },
        {
          id: 'c',
          text: 'The producer gets errors and retries them.',
          correct: false,
          why: 'The producer already got success for these writes. It has no reason to retry.',
        },
        {
          id: 'd',
          text: 'The new leader fetches them from the old leader when it returns.',
          correct: false,
          why: 'The opposite happens. The returning broker becomes a follower and truncates its log to the new leader.',
        },
      ],
      explanation: 'A replication factor is not durability by itself. Durability needs the producer to wait for the copies.',
    },
    {
      id: '12.3.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'Replication factor 3, `min.insync.replicas=2`, producer `acks=all`. Two of the three brokers fail. What do producers see?',
      options: [
        {
          id: 'a',
          text: 'Writes fail with `NOT_ENOUGH_REPLICAS`. No acknowledged message is lost.',
          correct: true,
          why: 'The ISR has one replica, below the minimum of 2. The broker rejects writes instead of confirming writes that live on one disk.',
        },
        {
          id: 'b',
          text: 'Writes continue on the one broker that is left.',
          correct: false,
          why: 'That is what happens with `min.insync.replicas=1`. With 2, the broker refuses to confirm a write that has one copy.',
        },
        {
          id: 'c',
          text: 'Writes continue, but some are lost later.',
          correct: false,
          why: 'With `acks=all` and a minimum of 2, the broker never confirms a write with one copy. It rejects them.',
        },
      ],
      explanation:
        'This setting chooses errors over silent loss. A visible error is the safe failure: the producer can retry or fail the request.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'An agent sets `acks=1` on the payment-events producer "to cut p99 latency by 4 ms". At 09:14 the leader broker of 30 partitions fails. A follower that was 2 s behind becomes leader.',
    },
    {
      kind: 'p',
      text: 'Reconciliation finds 4,812 payments in the database with no event in the topic. The producers logged success for all of them. The 4 ms saving cost a reconciliation incident and a week of ledger corrections.',
    },
  ],
  segments: [
    {
      id: '12.3.s1',
      heading: 'Replicas and the ISR',
      blocks: [
        {
          kind: 'p',
          text: 'Each partition has a {{term:replication-factor|replication factor}}: the number of copies on different brokers. One copy is the {{term:leader-replica|leader}}. The others are {{term:follower-replica|followers}} that fetch and copy the leader log.',
        },
        {
          kind: 'p',
          text: 'The {{term:in-sync-replica|in-sync replica set (ISR)}} holds the replicas that caught up within `replica.lag.time.max.ms`, 30 s by default. A follower 2 s behind is still in the ISR, but it does not have the last 2 s. A partition whose ISR is smaller than its replication factor is an {{term:under-replicated-partition|under-replicated partition}}.',
        },
        { kind: 'diagram', diagramId: 'd12-3-replicas', caption: 'Step through: a slow follower leaves the ISR.' },
        {
          kind: 'p',
          text: 'Put each replica in a different zone with `broker.rack`. Then one zone failure removes one copy, not all of them. Lessons 19.1 and 19.2 teach replication in full.',
        },
      ],
    },
    {
      id: '12.3.s2',
      heading: 'acks and min.insync.replicas',
      blocks: [
        {
          kind: 'list',
          items: [
            '`acks=0`: the producer does not wait. A lost request is a lost message.',
            '`acks=1`: the leader wrote it. A leader failure before the copy loses it.',
            '`acks=all`: every replica in the current ISR wrote it.',
          ],
        },
        {
          kind: 'p',
          text: 'The ISR can shrink to the leader alone. Then {{term:producer-acks|acks=all}} confirms a write that exists on one broker. {{term:min-insync-replicas|min.insync.replicas}} stops this: below the minimum, the broker rejects `acks=all` writes with `NOT_ENOUGH_REPLICAS`.',
        },
        {
          kind: 'table',
          head: ['Setting (RF 3)', 'One broker lost', 'Two brokers lost'],
          rows: [
            ['`acks=1`, any minimum', 'Loss possible on leader failover', 'Loss possible; writes continue'],
            ['`acks=all`, min ISR 1', 'Safe if the ISR was full. If it had shrunk to the leader, the leader held the only copy', 'Writes continue on one copy; the loss of that disk loses them'],
            ['`acks=all`, min ISR 2', 'No loss; writes continue', 'Writes rejected with `NOT_ENOUGH_REPLICAS`; no silent loss'],
          ],
        },
        {
          kind: 'p',
          text: 'Use replication factor 3, `min.insync.replicas=2`, and `acks=all`. One broker loss then loses no acknowledged message, and writes continue. The broker defaults are `default.replication.factor=1` and `min.insync.replicas=1`, so check each topic config.',
        },
        {
          kind: 'notice',
          level: 'warning',
          text: '`min.insync.replicas` has no effect on producers with `acks=1` or `acks=0`. A topic with a minimum of 2 still loses acknowledged messages if its producer uses `acks=1`.',
        },
        {
          kind: 'p',
          text: 'Amazon MSK sets `default.replication.factor=3` and `min.insync.replicas=2` for clusters in three zones. Self-managed Kafka uses 1 and 1.',
        },
      ],
    },
    {
      id: '12.3.s3',
      heading: 'Unclean election and fsync',
      blocks: [
        {
          kind: 'p',
          text: 'If no ISR member is available, the partition goes offline. {{term:unclean-leader-election|Unclean leader election}} lets an out-of-sync replica become leader instead. The partition returns, but the log loses acknowledged messages. `unclean.leader.election.enable` is false by default; keep it false.',
        },
        { kind: 'diagram', diagramId: 'd12-3-unclean', caption: 'Step through: the unclean leader writes over acknowledged offsets.' },
        {
          kind: 'p',
          text: 'Kafka acknowledges from the {{term:page-cache|page cache}}. It does not {{term:fsync|fsync}} each message by default. Durability comes from copies in separate failure domains, not from the disk of one broker (lesson 09.2).',
        },
        {
          kind: 'ask',
          question: 'All three replicas of a topic run in one zone. What can a zone power loss do to messages with `acks=all`?',
          answer:
            'Every copy can sit in page cache when power goes. All three brokers can lose the same last writes. `acks=all` does not help, because the copies share one failure domain.',
        },
      ],
    },
    {
      id: '12.3.s4',
      heading: 'Loss on the producer side',
      blocks: [
        {
          kind: 'p',
          text: 'A send is asynchronous. If the code does not check the result, a message is lost when the client gives up. The limit is `delivery.timeout.ms`: 120 s by default in the Java client, 300 s in librdkafka. A process that exits with no flush loses its buffer.',
        },
        { kind: 'diagram', diagramId: 'd12-3-producer-path', caption: 'Step through the two producer-side loss points.' },
        {
          kind: 'p',
          text: 'Client defaults differ. The Java client since Kafka 3.0 uses `acks=all` and `enable.idempotence=true`. Clients built on librdkafka use `acks=all` but `enable.idempotence=false`. Set both values in the config so a review can see them.',
        },
        {
          kind: 'p',
          text: 'SQS stores a message in several zones before it confirms the send. So most SQS loss is in producer code. `SendMessageBatch` returns HTTP 200 with a per-entry `Failed` list, and code that checks only the status loses those entries.',
        },
        {
          kind: 'ask',
          question: 'A design note claims "exactly-once" for a payment flow. Which question from lesson 12.2 do you ask?',
          answer:
            'Ask which steps are inside the guarantee. The idempotent producer and Kafka transactions cover topics and offsets only. A database write, an email, or an HTTP call is outside and needs its own dedupe.',
        },
      ],
    },
  ],
  worked: {
    title: 'ISR shrink stops payment writes',
    problem: [
      {
        kind: 'p',
        text: 'Broker 3 of 3 is down for a planned OS patch. At 14:20 the disk of broker 2 gets slow. The payments API starts to return 503. Find the cause and select the first mitigation. Hints are in the panels.',
      },
      {
        kind: 'metric',
        chart: {
          title: 'Kafka broker metrics (cluster sum)',
          unit: 'partitions',
          x: ['14:10', '14:15', '14:20', '14:25', '14:30'],
          series: [
            { label: 'UnderReplicatedPartitions', points: [80, 80, 120, 120, 120] },
            { label: 'UnderMinIsrPartitionCount', points: [0, 0, 40, 40, 40] },
          ],
          threshold: { value: 0, label: 'alert above 0 (under min ISR)' },
        },
      },
      {
        kind: 'metric',
        chart: {
          title: 'Producer errors and payments API 5xx',
          unit: 'per second / %',
          x: ['14:10', '14:15', '14:20', '14:25', '14:30'],
          series: [
            { label: 'NOT_ENOUGH_REPLICAS errors/s', points: [0, 0, 310, 1250, 1240] },
            { label: 'payments API 5xx %', points: [0.1, 0.1, 4, 18, 18] },
          ],
        },
      },
      {
        kind: 'artifact',
        artifact: {
          title: 'broker 1 server.log and payments-api log',
          language: 'log',
          lines: [
            '[2026-11-30 14:20:41,118] INFO [Partition payments.v1-7 broker=1] Shrinking ISR from 1,2 to 1. Leader: (highWatermark: 88121004, endOffset: 88123622). Out of sync replicas: (brokerId: 2, endOffset: 88121004, lastCaughtUpTimeMs: 1796048411097). (kafka.cluster.Partition)',
            '{"level":"error","time":"2026-11-30T14:21:03.552Z","msg":"produce failed","topic":"payments.v1","partition":7,"code":19,"error":"Broker: Not enough in-sync replicas"}',
          ],
        },
      },
    ],
    steps: [
      {
        text: 'Read the timeline. Broker 3 is down, and broker 2 left the ISR at 14:20. 40 partitions have an ISR of one replica.',
        fade: 0,
      },
      {
        text: 'State why writes stop: ISR 1 is below `min.insync.replicas` 2, so the leader rejects `acks=all` writes with code 19. The payments API turns the failed sends into 503.',
        fade: 1,
      },
      {
        text: 'First mitigation: return broker 3 to service to restore the ISR to two replicas. Producers retry inside `delivery.timeout.ms`, so many requests then succeed.',
        fade: 1,
      },
      {
        text: 'Reject "set `min.insync.replicas=1`" and "enable unclean election". Both stop the errors and accept silent loss of acknowledged payments on the next failure.',
        fade: 2,
      },
      {
        text: 'Reject "restart all brokers". Each restart removes one more replica from the ISR, so more partitions go below the minimum.',
        fade: 0,
      },
      {
        text: 'Root-cause actions: patch one broker at a time, only after `UnderReplicatedPartitions` is 0. Alert on `UnderMinIsrPartitionCount > 0`, and replace the slow disk of broker 2.',
        fade: 0,
      },
    ],
    result:
      'The errors were the safe failure. The fix restores replicas, not the setting. A setting change would turn a visible outage into a silent loss of payments.',
  },
  failureModes: [
    {
      title: '`acks=1` loss on failover',
      symptom: 'After a leader change, some payments exist in the database but have no event. Downstream ledgers miss them.',
      signals:
        'Database-to-topic reconciliation shows missing events in the seconds before the leader election. Producer logs show success for every one of them. Broker logs show `Truncating partition ... to offset` on the returning broker.',
      fix: 'Use replication factor 3, `min.insync.replicas=2`, and `acks=all`. Republish the missing events from the database, and let consumers dedupe on the event id.',
    },
    {
      title: 'ISR shrink stops writes',
      symptom: 'Producers fail, and the API that depends on them returns 503.',
      signals:
        '`NotEnoughReplicasException` or `Broker: Not enough in-sync replicas` in producer logs. `UnderMinIsrPartitionCount > 0`. Producer latency rises to the delivery timeout.',
      fix: 'Restore the missing replicas. Keep `min.insync.replicas=2`. Alert on under-min-ISR partitions and stop maintenance while the alert fires.',
    },
    {
      title: 'Unflushed buffer at shutdown',
      symptom: 'At each deploy, a few events are missing for the last milliseconds of each old pod.',
      signals: 'Gaps in event sequence numbers at pod stop times. No error in the logs, because the process exited before the error callback.',
      fix: 'Flush and disconnect the producer in the SIGTERM handler. Check every send result, and log or fail the request on an error.',
    },
  ],
  drill: {
    id: '12.3.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt:
      'An agent prepared the Kafka setup for payment events: broker config, topic, two producers, and a design note. Review all parts. Mark each line that can lose acknowledged messages, breaks a claim, or exposes the cluster.',
    artifact: {
      title: 'kafka/payments setup (agent output)',
      language: 'text',
      lines: [
        '# server.properties (broker 1 of 3, Kafka 4.1, KRaft)',
        'process.roles=broker,controller',
        'node.id=1',
        'controller.quorum.bootstrap.servers=kafka-1:9093,kafka-2:9093,kafka-3:9093',
        'listeners=PLAINTEXT://0.0.0.0:9092,CONTROLLER://:9093',
        'advertised.listeners=PLAINTEXT://kafka-1.shared.internal:9092',
        'controller.listener.names=CONTROLLER',
        'broker.rack=eu-west-1a',
        'unclean.leader.election.enable=false',
        '# network: shared VPC with the analytics and data-science teams',
        '',
        '# topic payments.v1',
        'kafka-topics.sh --bootstrap-server kafka-1:9092 --create --topic payments.v1 --partitions 30 --replication-factor 3 \\',
        '  --config min.insync.replicas=1 --config retention.ms=604800000',
        '',
        '# producer: payments-api (librdkafka)',
        'acks=1                      # cut p99 by 4 ms',
        'enable.idempotence=false',
        'delivery.timeout.ms=120000',
        '',
        '# producer: ledger-relay (librdkafka)',
        'acks=all',
        'enable.idempotence=true',
        'max.in.flight.requests.per.connection=5',
        'transactional.id=ledger-relay-1',
        '',
        '# design note',
        '- ledger-relay uses Kafka exactly-once (idempotence + transactions).',
        '- So the receipt-email consumer of ledger.v1 needs no dedupe.',
      ],
    },
    defects: [
      {
        lines: [14],
        title: 'Topic minimum ISR is 1',
        why: 'With `min.insync.replicas=1`, an `acks=all` write is confirmed when the ISR has shrunk to the leader alone. One more failure then loses confirmed payments.',
        fix: 'Set `min.insync.replicas=2` on the topic. With replication factor 3, writes continue after one broker loss.',
      },
      {
        lines: [17, 18],
        title: 'The payments producer uses acks=1',
        why: 'The leader confirms before any follower copies. A leader failover loses the last writes, and the producer has already reported success. The topic minimum does not apply to `acks=1`.',
        fix: 'Set `acks=all` and `enable.idempotence=true`. The 4 ms is the price of a write that survives a broker loss.',
      },
      {
        lines: [28, 29],
        title: 'The exactly-once claim is applied to an email',
        why: 'Kafka transactions cover topics and offsets only. The email consumer reads, sends, and commits; a crash before the commit sends the email again.',
        fix: 'Dedupe in the email consumer on the event id, and send the event id as the provider idempotency key.',
      },
      {
        lines: [5, 6],
        title: 'Plaintext listener with no authentication on a shared network',
        why: 'Any host in the shared VPC can connect to port 9092 and produce fake payment events or read real ones. No SASL, no TLS, and no authorizer are set.',
        fix: 'Use `SASL_SSL` (or mTLS) listeners, set an authorizer with ACLs per principal, and restrict port 9092 with security groups to the producer and consumer services.',
      },
    ],
    decoys: [
      {
        lines: [24],
        why: 'With idempotence on, up to 5 requests in flight keep their order. The broker uses the sequence numbers to reject out-of-order batches.',
      },
      {
        lines: [9],
        why: 'Unclean election off is the correct, safe default. The partition waits for an ISR member instead of losing acknowledged messages.',
      },
    ],
    explanation:
      'The settings look normal one at a time. The review question is a chain: how many copies exist when the producer gets success, and what removes the duplicates that remain? The security question is who can reach port 9092.',
  },
  retrieval: [
    {
      id: '12.3.r1',
      type: 'drill',
      exercise: 'drill',
      proofs: ['e', 'a'],
      prompt:
        'Failure drill. At 09:14 broker 4 of the payments cluster crashes. Producers report no errors. At 10:00 the ledger team reports payments with no event. Diagnose and select the first mitigation. Open a hint only if you need it.',
      steps: [
        {
          id: 's1',
          situation: [
            {
              kind: 'metric',
              chart: {
                title: 'Producer and reconciliation signals',
                unit: 'count per minute',
                x: ['09:12', '09:13', '09:14', '09:15', '09:16'],
                series: [
                  { label: 'leader elections', points: [0, 0, 30, 0, 0] },
                  { label: 'producer errors', points: [0, 0, 0, 0, 0] },
                  { label: 'payments with no event', points: [0, 0, 4812, 0, 0] },
                ],
              },
            },
            { kind: 'ask', question: 'Hint', answer: 'The producer saw success. What must be true about the copies when it saw success?' },
          ],
          prompt: 'What kind of problem is this?',
          options: [
            {
              id: 'a',
              text: 'Acknowledged writes were lost in the leader failover.',
              correct: true,
              why: 'The gap is at the election minute, and producers saw no error. The writes were confirmed before enough copies existed.',
            },
            {
              id: 'b',
              text: 'A consumer bug skipped the events.',
              correct: false,
              why: 'Reconciliation compares the database with the topic, not with a consumer. The events are missing from the log itself.',
            },
            {
              id: 'c',
              text: 'The producers failed and did not retry.',
              correct: false,
              why: 'The producer error count is zero for the whole window.',
            },
            {
              id: 'd',
              text: 'Retention deleted the events.',
              correct: false,
              why: 'Retention is 7 days. The events are minutes old.',
            },
          ],
        },
        {
          id: 's2',
          situation: [
            {
              kind: 'artifact',
              artifact: {
                title: 'payments-api producer config and broker 4 log',
                language: 'log',
                lines: [
                  'acks=1',
                  'enable.idempotence=false',
                  '[2026-11-30 09:31:07,902] INFO [UnifiedLog partition=payments.v1-12, dir=/var/lib/kafka] Truncating to offset 51200340 (kafka.log.UnifiedLog)',
                ],
              },
            },
            { kind: 'ask', question: 'Hint', answer: 'Broker 4 came back at 09:31. What did it do with its own last writes?' },
          ],
          prompt: 'Which setting allowed the loss?',
          options: [
            {
              id: 'a',
              text: '`acks=1`: broker 4 confirmed writes before the followers had them, and then truncated them on return.',
              correct: true,
              why: 'The truncation removed the writes that only the old leader had. The new leader never got them.',
            },
            {
              id: 'b',
              text: 'Unclean leader election.',
              correct: false,
              why: 'The new leaders were ISR members, a clean election. `acks=1` loses data even in a clean election, because the ISR can lag by up to 30 s.',
            },
            {
              id: 'c',
              text: 'No fsync on each message.',
              correct: false,
              why: 'The broker disk survived, and the log shows a truncation, not corruption. Copies, not fsync, are the protection.',
            },
            {
              id: 'd',
              text: '`enable.idempotence=false`.',
              correct: false,
              why: 'Idempotence removes duplicates from retries. It does not decide how many copies exist before the ack.',
            },
          ],
        },
        {
          id: 's3',
          situation: [
            {
              kind: 'p',
              text: 'The database holds all 4,812 payments. Consumers of `payments.v1` dedupe on `event_id`. The ledger team waits for the missing events.',
            },
            { kind: 'ask', question: 'Hint', answer: 'Select the action that gives the ledger its events fast. The config fix comes next.' },
          ],
          prompt: 'What do you do first?',
          options: [
            {
              id: 'a',
              text: 'Republish the 4,812 events from the database with their original event ids. Then set `acks=all` and `min.insync.replicas=2`.',
              correct: true,
              why: 'The database is the source of truth. Original event ids let consumers drop any copy that did arrive. The config change stops the next loss.',
            },
            {
              id: 'b',
              text: 'Restart all brokers so that the cluster is clean.',
              correct: false,
              why: 'A restart does not bring back truncated data, and each restart starts more leader elections.',
            },
            {
              id: 'c',
              text: 'Enable unclean leader election so that partitions recover faster next time.',
              correct: false,
              why: 'This adds a second way to lose acknowledged messages. It does nothing for the missing events.',
            },
            {
              id: 'd',
              text: 'Replay the topic from the earliest offset for the ledger consumer.',
              correct: false,
              why: 'The events are not in the topic. Replay reads the same log that lost them.',
            },
          ],
        },
      ],
      debrief: [
        'Success at the producer and a gap in the log at the election minute point to a loss of acknowledged writes.',
        'The broker log shows the truncation, and the producer config shows `acks=1`.',
        'The first mitigation restores the data from the source of truth, with stable event ids so that consumers dedupe.',
        'The root-cause action is `acks=all` with `min.insync.replicas=2` and a reconciliation job that runs every hour.',
      ],
      explanation:
        'Loss with no errors is the hardest failure to see. A reconciliation between the source database and the topic is the signal that found it.',
    },
    {
      id: '12.3.r2',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c'],
      justify: true,
      prompt:
        'Broker maintenance will take one broker of three offline for 20 minutes per broker. An agent proposes `min.insync.replicas=1` during the window "so that writes never fail". The topic carries payment events. Which choice do you approve?',
      options: [
        {
          id: 'a',
          text: 'Keep `min.insync.replicas=2`. Patch one broker at a time, and start the next only after `UnderReplicatedPartitions` returns to 0.',
          correct: true,
          why: 'With RF 3 and one broker down, the ISR is 2, so writes continue with no change. The minimum has an effect only if a second broker fails, and then an error is the correct result.',
        },
        {
          id: 'b',
          text: 'Approve the change, and set it back after the window.',
          correct: false,
          why: 'If a second broker fails during the window, the cluster confirms payments that exist on one disk. The change buys nothing in the normal case and risks loss in the bad case.',
        },
        {
          id: 'c',
          text: 'Stop all payment producers during the window.',
          correct: false,
          why: 'This causes an outage that the correct settings do not need. RF 3 with a minimum of 2 tolerates one broker down.',
        },
        {
          id: 'd',
          text: 'Switch producers to `acks=1` for the window.',
          correct: false,
          why: 'This loses acknowledged messages on any leader failover, which maintenance itself causes.',
        },
      ],
      explanation:
        'The trade-off is availability against loss. For payments, a rejected write is better than a confirmed write that disappears. The maintenance plan, not the setting, keeps writes available.',
    },
    {
      id: '12.3.r3',
      type: 'match',
      exercise: 'label',
      proofs: ['a'],
      prompt: 'Match each setting with its effect when a broker fails.',
      pairs: [
        { id: 'a', left: '`acks=1`', right: 'The last writes of the leader can be lost on failover.' },
        { id: 'b', left: '`acks=all`, `min.insync.replicas=2`, RF 3', right: 'No loss and no write errors after one broker loss.' },
        { id: 'c', left: '`unclean.leader.election.enable=true`', right: 'An out-of-sync replica can lead and truncate confirmed writes.' },
        { id: 'd', left: 'All replicas in one zone', right: 'A zone power loss can remove every copy of recent writes.' },
      ],
      explanation:
        'Each setting answers one question: how many copies, in how many failure domains, exist before the ack? Any setting that lowers that number can lose acknowledged messages.',
    },
    {
      id: '12.3.r4',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a', 'b'],
      prompt:
        'A producer calls `SendMessageBatch` with 10 entries. It checks only that the call did not throw, then marks all 10 orders as published. The response lists two entries in `Failed`. What happens?',
      options: [
        {
          id: 'a',
          text: 'Two orders are never published, and nothing logs an error.',
          correct: true,
          why: 'The batch call returns HTTP 200 with a `Failed` list. Code that checks only for an exception treats failed entries as sent.',
        },
        {
          id: 'b',
          text: 'The SDK throws, and the producer retries the batch.',
          correct: false,
          why: 'Partial failure is not an exception. The response has `Successful` and `Failed` lists, and the caller must read both.',
        },
        {
          id: 'c',
          text: 'SQS retries the two entries in the background.',
          correct: false,
          why: 'SQS does not keep failed entries. The producer must send them again.',
        },
        {
          id: 'd',
          text: 'SQS rejects the whole batch, so nothing is marked published.',
          correct: false,
          why: 'Batch entries succeed or fail one by one. Eight entries were stored.',
        },
      ],
      explanation:
        'SQS is durable after it confirms an entry. The loss is in producer code that does not read the per-entry result. Retry only the entries in `Failed`, with backoff.',
    },
    {
      id: '12.3.r5',
      type: 'choice',
      exercise: 'recall',
      proofs: ['a'],
      prompt: 'Why does Kafka not need an fsync for each message to keep `acks=all` writes durable?',
      options: [
        {
          id: 'a',
          text: 'Durability comes from copies on several brokers in separate failure domains. A broker that loses its page cache recovers the data from the other replicas.',
          correct: true,
          why: 'The replicas are unlikely to fail at the same time if they are in different zones. That is why `broker.rack` matters.',
        },
        {
          id: 'b',
          text: 'Kafka writes each message to the disk before it acks, so fsync is not needed.',
          correct: false,
          why: 'Kafka writes to the page cache, and the OS flushes later. The default does not force each write to disk.',
        },
        {
          id: 'c',
          text: 'The producer keeps a copy until the consumer reads it.',
          correct: false,
          why: 'The producer drops a message after the broker ack. It does not wait for consumers.',
        },
        {
          id: 'd',
          text: 'Disks in the cloud never lose data.',
          correct: false,
          why: 'Instances and zones fail. A copy in page cache is lost with the instance power.',
        },
      ],
      explanation: 'Copies in separate failure domains replace the fsync. All copies in one zone remove that protection.',
    },
  ],
  checklist: [
    'Each topic states its replication factor, `min.insync.replicas`, and producer `acks`. One broker loss cannot lose an acknowledged message.',
    '`unclean.leader.election.enable` is false.',
    'Replicas are in different zones (`broker.rack` is set per broker).',
    'The producer code checks every send result, reads per-entry failures of batch calls, and flushes on shutdown.',
    'Every "exactly-once" claim names the steps inside the guarantee and the side effects outside it.',
    'Listeners use TLS and authentication, and ACLs name who can produce to each topic.',
  ],
  glossary: [
    'replication-factor',
    'leader-replica',
    'follower-replica',
    'in-sync-replica',
    'producer-acks',
    'min-insync-replicas',
    'under-replicated-partition',
    'unclean-leader-election',
  ],
};
