import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'hop-bandwidth',
    term: 'Hop bandwidth',
    definition:
      'The bytes per second that cross one hop of a pipeline, such as agent to gateway or gateway to broker. It changes at each hop with compression, encoding, and replication.',
  },
  {
    id: 'compression-ratio',
    term: 'Compression ratio',
    definition:
      'Raw size divided by compressed size. A 5:1 ratio turns 360 MB/s of JSON into 72 MB/s on the wire. The ratio depends on the data, so measure it on real events.',
  },
  {
    id: 'broker-write-rate',
    term: 'Broker write rate',
    definition:
      'The total bytes per second that all brokers write to disk: the produce rate times the replication factor. It sizes broker disks and network.',
  },
  {
    id: 'parquet-ratio',
    term: 'Parquet ratio',
    definition:
      'Raw JSON size divided by the size of the same events in Parquet files. Columnar layout and compression often give about 10:1 for telemetry.',
  },
  {
    id: 'client-rack',
    term: 'client.rack',
    definition:
      'A Kafka consumer setting that names the zone of the client, such as `use1-az1`. With a rack-aware replica selector on the brokers, the consumer fetches from a replica in its own zone.',
  },
  {
    id: 'cross-zone-client-traffic',
    term: 'Cross-zone client traffic',
    definition:
      'Bytes that producers and consumers send to or fetch from a broker in another availability zone. AWS charges $0.01 per GB in each direction. MSK does not charge for replication between its own brokers.',
  },
  {
    id: 'per-tenant-freshness-slo',
    term: 'Per-tenant freshness SLO',
    definition:
      'A freshness target that each tenant must meet on its own, such as 99% of events queryable within 180 s over 28 days. It shows a late tenant that a fleet-wide number hides.',
  },
  {
    id: 'flush-interval',
    term: 'Flush interval',
    definition:
      'The time a sink buffers events before it writes a file, such as 60 s. An event waits between 0 s and the full interval, so the freshness threshold must be above it.',
  },
  {
    id: 'queryable-time',
    term: 'Queryable time',
    definition:
      'The moment an event can be found by a query in the store that users read. Freshness = queryable time minus the time the gateway accepted the event.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd36-bandwidth-hops',
    title: 'Bandwidth at each hop at peak',
    cols: 4,
    rows: 1,
    nodes: [
      { id: 'ag', kind: 'client', label: 'Agents', sub: '600,000 events/s', col: 0, row: 0 },
      { id: 'gw', kind: 'service', label: 'ingest-gw', sub: 'zstd 5:1', col: 1, row: 0 },
      { id: 'ld', kind: 'queue', label: 'Leaders', sub: '72 MB/s in', col: 2, row: 0 },
      { id: 'fl', kind: 'queue', label: 'Followers', sub: '2 × 72 MB/s', col: 3, row: 0 },
    ],
    edges: [
      { id: 'w1', from: 'ag', to: 'gw', kind: 'sync', label: '360 MB/s' },
      { id: 'w2', from: 'gw', to: 'ld', kind: 'async', label: '72 MB/s' },
      { id: 'w3', from: 'ld', to: 'fl', kind: 'link', label: '144 MB/s' },
    ],
    steps: [
      {
        caption: 'At peak, agents send 600,000 × 600 B = 360 MB/s of JSON, about 2.9 Gbit/s, to the gateways.',
        active: ['ag', 'gw', 'w1'],
        packet: 'w1',
      },
      {
        caption: 'The producer compresses batches with zstd at 5:1, so 72 MB/s goes to the partition leaders.',
        active: ['gw', 'ld', 'w2'],
        packet: 'w2',
      },
      {
        caption: 'Each leader replicates to two followers. All brokers together write 3 × 72 = 216 MB/s to disk.',
        active: ['ld', 'fl', 'w3'],
      },
    ],
  },
  {
    id: 'd36-az-traffic',
    title: 'Client traffic across zones',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'ga', kind: 'service', label: 'Gateway', sub: 'zone a', col: 0, row: 0 },
      { id: 'gb', kind: 'service', label: 'Gateway', sub: 'zone b', col: 1, row: 0 },
      { id: 'gc', kind: 'service', label: 'Gateway', sub: 'zone c', col: 2, row: 0 },
      { id: 'ld', kind: 'queue', label: 'Leader', sub: 'zone a', col: 0, row: 1 },
      { id: 'fb', kind: 'queue', label: 'Follower', sub: 'zone b', col: 1, row: 1 },
      { id: 'fc', kind: 'queue', label: 'Follower', sub: 'zone c', col: 2, row: 1 },
      { id: 'ca', kind: 'process', label: 'Consumer', sub: 'zone a', col: 0, row: 2 },
      { id: 'cb', kind: 'process', label: 'Consumer', sub: 'zone b', col: 1, row: 2 },
      { id: 'cc', kind: 'process', label: 'Consumer', sub: 'zone c', col: 2, row: 2 },
    ],
    edges: [
      { id: 'z1', from: 'ga', to: 'ld', kind: 'sync', label: 'same zone' },
      { id: 'z2', from: 'gb', to: 'ld', kind: 'sync', label: 'cross-AZ $' },
      { id: 'z3', from: 'gc', to: 'ld', kind: 'sync', label: 'cross-AZ $' },
      { id: 'z4', from: 'ld', to: 'fb', kind: 'link', label: 'free in MSK' },
      { id: 'z5', from: 'ld', to: 'cb', kind: 'async', label: 'cross-AZ $' },
      { id: 'z6', from: 'fb', to: 'cb', kind: 'async', label: 'same zone' },
      { id: 'z7', from: 'fc', to: 'cc', kind: 'async', label: 'same zone' },
      { id: 'z8', from: 'ld', to: 'ca', kind: 'async', label: 'same zone' },
    ],
    groups: [
      { id: 'za', label: 'zone a', col: 0, row: 0, w: 1, h: 3 },
      { id: 'zb', label: 'zone b', col: 1, row: 0, w: 1, h: 3 },
      { id: 'zc', label: 'zone c', col: 2, row: 0, w: 1, h: 3 },
    ],
    steps: [
      {
        caption: 'Each partition has one leader. With clients spread over three zones, two of three producers send to a leader in another zone.',
        active: ['ga', 'gb', 'gc', 'ld', 'z1', 'z2', 'z3'],
        packet: 'z2',
      },
      {
        caption: 'Replication between MSK brokers is not charged, even across zones.',
        active: ['ld', 'fb', 'z4'],
      },
      {
        caption: 'By default, consumers fetch from the leader. Two of three consumers pay cross-zone transfer for every byte they read.',
        active: ['ld', 'cb', 'z5'],
        packet: 'z5',
      },
      {
        caption: 'With fetch-from-follower, each consumer reads a replica in its own zone. The consumer part of the zone bill goes away.',
        active: ['fb', 'cb', 'fc', 'cc', 'z6', 'z7'],
        packet: 'z6',
      },
    ],
  },
  {
    id: 'd36-freshness-sli',
    title: 'Freshness: from accept to queryable',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'acc', kind: 'service', label: 'Accepted', sub: 't = 0', col: 0, row: 0 },
      { id: 'kf', kind: 'queue', label: 'Kafka', sub: '+0.1 s', col: 1, row: 0 },
      { id: 'buf', kind: 'process', label: 'Sink buffer', sub: 'waits 0–60 s', col: 2, row: 0 },
      { id: 's3', kind: 'datastore', label: 'S3 file', sub: '+2 s write', col: 3, row: 0 },
      { id: 'q', kind: 'note', label: 'Queryable', sub: '+3 s register', col: 3, row: 1 },
    ],
    edges: [
      { id: 'f1', from: 'acc', to: 'kf', kind: 'async', label: 'produce' },
      { id: 'f2', from: 'kf', to: 'buf', kind: 'async', label: 'consume' },
      { id: 'f3', from: 'buf', to: 's3', kind: 'sync', label: 'flush' },
      { id: 'f4', from: 's3', to: 'q', kind: 'link' },
    ],
    steps: [
      {
        caption: 'The gateway accepts the event. This is the start of the freshness clock.',
        active: ['acc'],
      },
      {
        caption: 'Produce and consume take about 0.1 s when the partition has no lag.',
        active: ['acc', 'kf', 'buf', 'f1', 'f2'],
        packet: 'f2',
      },
      {
        caption: 'The event waits in the sink buffer until the next flush: between 0 and 60 s, about 30 s on average.',
        active: ['buf'],
      },
      {
        caption: 'The flush writes the file and registers it, about 5 s. Normal freshness is up to about 65 s, so a 30 s threshold fails for most events.',
        active: ['s3', 'q', 'f3', 'f4'],
        packet: 'f3',
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '36.7',
  title: 'Decide: telemetry ingestion pipeline',
  minutes: 25,
  objectives: [
    'Estimate ingest bandwidth, storage, and monthly cost within 2x, and write the decision with a freshness SLO.',
    'Find the cost line that the agent leaves out: client traffic across zones.',
    'Predict per-tenant freshness from partition lag during a soak test, and select the first action.',
  ],
  pretest: [
    {
      id: '36.7.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'An Amazon MSK cluster runs brokers in three zones. Producers and consumers run in all three zones. Which traffic adds a cross-zone data transfer charge?',
      options: [
        {
          id: 'a',
          text: 'Producer and consumer traffic to a broker in another zone. Replication between the brokers is not charged.',
          correct: true,
          why: 'MSK includes replication between its brokers in the price. Client traffic is normal EC2 data transfer between zones.',
        },
        {
          id: 'b',
          text: 'Only replication between the brokers.',
          correct: false,
          why: 'This is the opposite. MSK does not charge for replication inside the cluster. Client traffic across zones is charged.',
        },
        {
          id: 'c',
          text: 'No traffic, because all of it stays inside one VPC.',
          correct: false,
          why: 'A VPC spans zones. AWS charges for traffic between zones also inside one VPC.',
        },
        {
          id: 'd',
          text: 'All traffic, both client and replication.',
          correct: false,
          why: 'Self-managed Kafka on EC2 pays for replication across zones too, but MSK does not.',
        },
      ],
      explanation:
        'In MSK cost estimates, count client bytes across zones and leave out replication. Fetch-from-follower removes the consumer part.',
    },
    {
      id: '36.7.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A sink buffers events and flushes a file every 60 s. The freshness SLO says "99.9% of events queryable within 30 s". What does the SLI show from day 1?',
      options: [
        {
          id: 'a',
          text: 'About 40% good. Events wait 0 to 60 s for the flush, plus a few seconds to write, so most events take longer than 30 s.',
          correct: true,
          why: 'The wait in the buffer is spread evenly from 0 to 60 s. With about 5 s to write and register, only events that arrive in the last 25 s before a flush are fresh enough.',
        },
        {
          id: 'b',
          text: 'About 99.9% good, because the pipeline is fast.',
          correct: false,
          why: 'Kafka is fast, but the sink holds events until the next flush. The flush interval sets the freshness.',
        },
        {
          id: 'c',
          text: '0% good, because every event waits 60 s.',
          correct: false,
          why: 'Only the first event after a flush waits the full 60 s. An event that arrives just before a flush waits almost 0 s.',
        },
        {
          id: 'd',
          text: 'It depends only on the consumer lag.',
          correct: false,
          why: 'With no lag, the flush interval still adds 0 to 60 s. Lag adds on top of that.',
        },
      ],
      explanation:
        'Set the threshold from the pipeline stages: flush interval plus write time plus normal lag. A target that the design cannot meet is a defect.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'Inputs: 300,000 events/s average and 600,000/s at peak, 600 bytes per event as JSON. zstd gives 5:1 into Kafka. Replication factor 3, Kafka retention 3 days. S3 Parquet gives 10:1 against raw JSON and is kept for 13 months.',
    },
    {
      kind: 'p',
      text: 'The agent decision note proposes "freshness SLO: 99.9% of events queryable within 30 s, fleet-wide". The sink flushes to S3 every 60 s. The review findings from 36.6 are known.',
    },
  ],
  segments: [
    {
      id: '36.7.s1',
      heading: 'Bandwidth at each hop',
      blocks: [
        {
          kind: 'p',
          text: 'Compute the {{term:hop-bandwidth}} at each hop, because each hop has its own limit. The {{term:compression-ratio}} applies between the gateway and the broker. Replication multiplies the {{term:broker-write-rate}}.',
        },
        { kind: 'diagram', diagramId: 'd36-bandwidth-hops', caption: 'Step through the hops at peak.' },
        {
          kind: 'table',
          head: ['Hop', 'Peak', 'Average'],
          rows: [
            ['Agents to gateways (JSON)', '600,000 × 600 B = 360 MB/s', '180 MB/s'],
            ['Gateways to leaders (zstd 5:1)', '72 MB/s', '36 MB/s'],
            ['All broker disk writes (× 3)', '216 MB/s', '108 MB/s'],
          ],
        },
        {
          kind: 'ask',
          question: 'The NLB and the gateways must take 360 MB/s at peak. Why does the broker side see only 72 MB/s from producers?',
          answer:
            'The gateway decodes JSON, encodes Avro, and the producer compresses each batch with zstd before it sends. Measure the ratio on real events, because a 3:1 ratio would raise every downstream number by two thirds.',
        },
      ],
    },
    {
      id: '36.7.s2',
      heading: 'Storage at each tier',
      blocks: [
        {
          kind: 'p',
          text: 'Each tier has its own rate, retention, and copies. Kafka keeps compressed data on three replicas. S3 keeps Parquet at the {{term:parquet-ratio}} against raw JSON, and S3 Standard includes its own copies in the price.',
        },
        {
          kind: 'table',
          head: ['Tier', 'Rate', 'Retention', 'Copies', 'Size'],
          rows: [
            ['Kafka', '36 MB/s (average, compressed)', '3 days = 259,200 s', '3', '≈ 28 TB'],
            ['S3 Parquet', '180 MB/s ÷ 10 = 18 MB/s', '13 months', '1 (billed)', '≈ 47 TB per month, ≈ 600 TB steady'],
          ],
        },
        {
          kind: 'notice',
          level: 'note',
          text: 'Prices in this lesson are AWS `us-east-1` list prices, given as inputs. S3 Standard costs $0.023 per GB-month for the first 50 TB and a little less above that. The flat $0.023 is a small overestimate. Check the current price pages.',
        },
        {
          kind: 'ask',
          question: 'Why does the S3 tier dominate the long-term cost, although Kafka writes more bytes per second?',
          answer:
            'Kafka deletes data after 3 days, so its size stays near 28 TB. S3 keeps 13 months, so it grows to about 600 TB. Retention, not the write rate, sets most of the storage bill.',
        },
      ],
    },
    {
      id: '36.7.s3',
      heading: 'Cost lines that hide: zone traffic',
      blocks: [
        {
          kind: 'p',
          text: 'MSK does not charge for replication between brokers. But {{term:cross-zone-client-traffic}} costs $0.01 per GB in each direction. With clients in three zones, about two thirds of the produce and fetch bytes cross a zone.',
        },
        { kind: 'diagram', diagramId: 'd36-az-traffic', caption: 'Step through producer, replication, and consumer traffic.' },
        {
          kind: 'p',
          text: '{{term:fetch-from-follower}} removes the consumer part. The brokers set `replica.selector.class` to the rack-aware selector, and each consumer sets {{term:client-rack}} to its zone ID.',
        },
        {
          kind: 'table',
          head: ['Traffic', 'Monthly GB', 'Cross-zone share', 'Cost at $0.02/GB'],
          rows: [
            ['Produce: 36 MB/s', '93,000', '2/3', '≈ $1,240'],
            ['Consume: 2 groups × 36 MB/s', '187,000', '2/3', '≈ $2,490'],
            ['Total', '', '', '≈ $3,700'],
          ],
        },
      ],
    },
    {
      id: '36.7.s4',
      heading: 'Freshness SLO per tenant',
      blocks: [
        {
          kind: 'p',
          text: 'A good event has {{term:queryable-time}} minus accept time at or below the threshold. Measure it at the query store, per tenant, over 28 days. This is the {{term:freshness-sli}} of lesson 26.1.',
        },
        { kind: 'diagram', diagramId: 'd36-freshness-sli', caption: 'Step through the stages and the time each one adds.' },
        {
          kind: 'p',
          text: 'The threshold must be above the {{term:flush-interval}} plus write time plus normal lag. With a 60 s flush, 30 s is not possible. A fleet-wide SLI also hides one late tenant, so write a {{term:per-tenant-freshness-slo}}.',
        },
        {
          kind: 'ask',
          question: 'Fleet freshness is 99.6% good, but `acme` sends 40% of the events and is at 71%. How can both be true?',
          answer:
            'They cannot both be true if the fleet SLI counts events, because 40% of events at 71% would pull the fleet near 88%. They are both true if the fleet SLI averages over tenants: one late tenant out of 1,200 moves the average very little. Either way, only a per-tenant SLI shows the late tenant.',
        },
      ],
    },
  ],
  worked: {
    title: 'Estimate a smaller pipeline and set its SLO',
    problem: [
      {
        kind: 'p',
        text: 'A pipeline takes 20,000 events/s of 400 bytes each. Compression is 4:1, replication factor 3, Kafka retention 7 days. The sink flushes every 30 s. MSK storage costs $0.10 per GB-month (given). Estimate, then set the freshness SLO.',
      },
    ],
    steps: [
      {
        text: 'Gateway bandwidth: 20,000 × 400 B = 8 MB/s.',
        fade: 0,
      },
      {
        text: 'Into Kafka after 4:1 compression: 8 ÷ 4 = 2 MB/s.',
        fade: 0,
      },
      {
        text: 'Broker writes with three replicas: 2 × 3 = 6 MB/s.',
        fade: 1,
      },
      {
        text: 'Kafka storage: 2 MB/s × 604,800 s × 3 ≈ 3.6 TB.',
        fade: 1,
      },
      {
        text: 'Storage cost: 3,600 GB × $0.10 ≈ $360 per month, before headroom.',
        fade: 0,
      },
      {
        text: 'SLO: 99% of events per tenant queryable within 120 s, over 28 days. 120 s is above the 30 s flush plus write time plus normal lag.',
        fade: 2,
      },
    ],
    result:
      'Traffic: 8 MB/s at the gateway, 2 MB/s into Kafka and 6 MB/s of broker writes. Storage: 3.6 TB in Kafka, about $360 per month. SLO: one per tenant, with a reachable threshold.',
  },
  failureModes: [
    {
      title: 'An SLO that the design cannot meet',
      symptom: 'The freshness SLO burns its error budget from the first day, and the alerts page every night.',
      signals:
        'The freshness SLI is about 40% good from day 1. The wait in the buffer is spread from 0 to 60 s, plus about 5 s to write and register the file. The SLO says 30 s.',
      fix: 'Set the threshold from the pipeline stages. Or shorten the flush, and accept more S3 requests and smaller files.',
    },
    {
      title: 'A fleet-wide SLI that hides one tenant',
      symptom: 'The largest customer reports stale dashboards, while the SLO dashboard is green.',
      signals:
        'Fleet freshness, averaged over tenants, is 99.6% good. `acme` is at 71%, because partition 17 lags. The lag metric per partition shows one line far above the others.',
      fix: 'Measure freshness per tenant, and alert on the worst tenant in each tier. Show partition lag next to tenant freshness.',
    },
    {
      title: 'Zone traffic left out of the cost',
      symptom: 'The first bill is about $3,700 higher than the estimate.',
      signals:
        'Cost Explorer shows an EC2 data transfer line, usage type that ends in `DataTransfer-Regional-Bytes`, of about $3,700 per month. The estimate has no such line.',
      fix: 'Count producer and consumer bytes across zones at $0.01 per GB each way. Set fetch-from-follower for both consumer groups.',
    },
  ],
  drill: {
    id: '36.7.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'd'],
    prompt: 'Review the agent decision note and cost table for `ingest` v2. Mark each line that makes the estimate, the SLO, or the decision wrong.',
    artifact: {
      title: 'docs/design.md — Decision note and cost (agent draft)',
      language: 'markdown',
      lines: [
        '## Decision note: ingest v2',
        '',
        '### Inputs',
        '- 300,000 events/s average, 600,000 events/s peak. 600 bytes per event (JSON).',
        '- zstd gives 5:1 into Kafka. Replication factor 3. Kafka retention 3 days.',
        '- S3 Parquet gives 10:1 against raw JSON. Kept for 13 months.',
        '',
        '### Bandwidth',
        '- Gateway at peak: 600,000 x 600 B = 360 MB/s.',
        '- Into Kafka at peak: 72 MB/s. Broker writes with RF 3: 216 MB/s.',
        '',
        '### Storage',
        '- Kafka: 36 MB/s x 259,200 s = 9.3 TB.',
        '- S3: 18 MB/s x 2,592,000 s = 46.7 TB per month; 607 TB after 13 months.',
        '- Replay: Kafka keeps 3 days. Older data is replayed from the S3 Parquet archive.',
        '',
        '### Monthly cost at steady state (us-east-1, given prices)',
        '| Line | Calculation | Monthly |',
        '|---|---|---|',
        '| S3 Standard | 607,000 GB x $0.023 | $13,961 |',
        '| MSK brokers | 6 x $0.80/h x 730 h | $3,504 |',
        '| MSK storage | 9,300 GB x 1.2 headroom x $0.10 | $1,116 |',
        '| Compute (gateway, sink, alert) | given | $2,300 |',
        '| **Total** | | **$20,881** |',
        '',
        '### Freshness SLO',
        '- SLI: an event is good if it is queryable within 30 s of acceptance at the gateway.',
        '- SLO: 99.9% good events over 28 days, measured over the whole fleet.',
        '- The sink flushes each partition to S3 every 60 s.',
        '',
        '### Consumers',
        '- Two consumer groups (sink, alert) run in three zones and fetch from the partition leaders.',
        '',
        '### Decision',
        'Approve. The design fits the budget, and one SLO covers all tenants.',
      ],
    },
    defects: [
      {
        lines: [27, 29],
        title: 'A 30 s freshness threshold with a 60 s flush',
        why: 'Events wait 0 to 60 s in the sink buffer, plus about 5 s to write and register the file. Most events miss 30 s, so the SLI is about 40% good from day 1, against a 99.9% target.',
        fix: 'Set the threshold above the flush interval plus write time plus normal lag, for example 180 s. Or shorten the flush and price the extra S3 requests and small files.',
      },
      {
        lines: [28, 35],
        title: 'Freshness measured over the whole fleet',
        why: 'A fleet-wide number hides one late tenant. `acme`, the largest tenant, can be at 71% while the fleet looks green. The decision line then claims that one SLO covers all tenants.',
        fix: 'Measure the SLI per tenant at the query store, and alert on the worst tenant per tier.',
      },
      {
        lines: [13, 22],
        title: 'Kafka storage counts one copy, not three',
        why: 'With replication factor 3, each byte is stored on three brokers. Kafka storage is about 28 TB, not 9.3 TB. The MSK storage line is about $3,400, not $1,116.',
        fix: 'Multiply by the replication factor: 36 MB/s × 259,200 s × 3 ≈ 28 TB. Price 28 TB × 1.2 headroom at $0.10 per GB-month.',
      },
      {
        lines: [24, 32],
        title: 'No zone traffic line, and consumers fetch from leaders',
        why: 'Producers and consumers in three zones send about two thirds of their bytes across a zone, at $0.01 per GB each way. That is about $3,700 per month, missing from the total. Fetching from leaders keeps the consumer part.',
        fix: 'Add a zone traffic line. Turn on fetch-from-follower: the rack-aware replica selector on the brokers and `client.rack` on both consumer groups.',
      },
    ],
    decoys: [
      {
        lines: [15],
        why: 'Kafka keeps 3 days, and the S3 Parquet archive is the replay source after that. This is a valid design: short broker retention keeps disks small, and the archive holds history.',
      },
    ],
    explanation:
      'The bandwidth and S3 numbers are right. The note fails on the SLO (threshold and scope), on Kafka copies, and on zone traffic. The real total is about $27,000. Decision: change.',
  },
  retrieval: [
    {
      id: '36.7.r1',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'A pipeline takes 600,000 events/s at peak, 600 bytes each as JSON. The producer compresses 5:1. The topic has replication factor 3. Estimate the total broker disk write rate at peak, in MB/s.',
      unit: 'MB/s',
      answer: 216,
      tolerance: { kind: 'ratio', factor: 2 },
      steps: [
        'Raw at the gateway: 600,000 × 600 B = 360 MB/s.',
        'Into Kafka after 5:1: 360 ÷ 5 = 72 MB/s.',
        'Broker writes with three replicas: 72 × 3 = 216 MB/s.',
      ],
      explanation:
        'Each hop has its own number. The gateway sizes for raw JSON, the brokers size for compressed bytes times replication.',
    },
    {
      id: '36.7.r2',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'A pipeline takes 300,000 events/s on average, 600 bytes each as JSON. Parquet in S3 is 10:1 against raw JSON. Files are kept for 13 months. Estimate the S3 size at steady state, in TB.',
      unit: 'TB',
      answer: 600,
      tolerance: { kind: 'ratio', factor: 2 },
      steps: [
        'Raw rate: 300,000 × 600 B = 180 MB/s.',
        'Parquet rate: 180 ÷ 10 = 18 MB/s.',
        'Per 30-day month: 18 MB/s × 2,592,000 s ≈ 46.7 TB.',
        'At 13 months: 46.7 × 13 ≈ 607 TB, about 600 TB.',
      ],
      explanation:
        'Retention sets the steady-state size. Check it against the 03.8 card: about 1.5 TB per day of Parquet.',
    },
    {
      id: '36.7.r3',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'Given prices: S3 607 TB at $0.023 per GB-month, 6 brokers at $0.80/h, Kafka storage 28 TB × 1.2 headroom at $0.10 per GB-month. Add compute of $2,300 and zone traffic of about $3,700. Use 730 hours per month. Estimate the monthly total in US dollars.',
      unit: 'USD',
      answer: 27000,
      tolerance: { kind: 'ratio', factor: 2 },
      steps: [
        'S3: 607,000 GB × $0.023 ≈ $13,960.',
        'Brokers: 6 × $0.80 × 730 ≈ $3,500.',
        'Kafka storage: 28,000 × 1.2 × $0.10 ≈ $3,360.',
        'Total: 13,960 + 3,500 + 3,360 + 2,300 + 3,700 ≈ $26,800, about $27,000.',
      ],
      explanation:
        'S3 retention is about half the bill. Zone traffic and the replicated Kafka storage are the two lines that the agent draft missed.',
    },
    {
      id: '36.7.r4',
      type: 'written',
      exercise: 'spec',
      proofs: ['c'],
      prompt:
        'Write the freshness SLO for `ingest` v2. The sink flushes every 60 s, and writing and registering a file takes about 5 s. There are 1,200 tenants, and one sends 40% of the events.',
      modelAnswer: [
        'SLI: an event is good when its queryable time in the query store minus its accept time at the gateway is 180 s or less.',
        'Scope: measure per tenant, from a sample of events per tenant per minute.',
        'SLO: 99% good events per tenant, over a rolling 28-day window.',
        'Why 180 s: the 60 s flush plus about 5 s to write plus normal lag, with room for one slow flush.',
        'Alert: burn-rate alerts on the worst tenant in each tier, with a page for the top tier.',
      ],
      rubric: [
        { id: 'a', text: 'The SLI defines a good event as queryable time minus accept time at or below a threshold.' },
        { id: 'b', text: 'The SLI is measured at the store that users query, not inside the pipeline.' },
        { id: 'c', text: 'The SLO is per tenant, not fleet-wide.' },
        { id: 'd', text: 'The threshold is above the flush interval plus write time plus normal lag.' },
        { id: 'e', text: 'The SLO has a target percentage and a window, such as 99% over 28 days.' },
        { id: 'f', text: 'The answer names the alert: burn rate or worst tenant per tier.' },
      ],
      passCount: 4,
      explanation:
        'A freshness SLO must be reachable by design and must show the worst tenant. Derive the threshold from the stages, and measure where users read.',
    },
    {
      id: '36.7.r5',
      type: 'choice',
      exercise: 'tradeoff',
      justify: true,
      proofs: ['c'],
      prompt:
        'The `ingest` v2 estimate is about $27,000 per month, not $20,881. The proposed SLO is 30 s fleet-wide with a 60 s flush. One tenant sends 40% of events on one partition. Which decision do you write?',
      options: [
        {
          id: 'a',
          text: 'Change: a per-tenant SLO of 99% within 180 s over 28 days, sub-keys for the largest tenants, and fetch-from-follower for both consumer groups.',
          correct: true,
          why: 'The design works with these changes. Each condition has a number, and fetch-from-follower removes most of the zone bill.',
        },
        {
          id: 'b',
          text: 'Approve, because the bandwidth and S3 numbers are right.',
          correct: false,
          why: 'The SLO fails from day 1, and the hot tenant has no fix. Correct parts do not cancel blockers.',
        },
        {
          id: 'c',
          text: 'Change: flush every 10 s so that the 30 s SLO holds.',
          correct: false,
          why: 'Six times more files and PUT requests, and small Parquet files that slow every query. The fleet-wide scope and the hot partition stay.',
        },
        {
          id: 'd',
          text: 'Reject: go back to direct database writes.',
          correct: false,
          why: 'The old design caused the migration. The new design meets the need with fixes, so reject is too strong.',
        },
      ],
      explanation:
        'A change decision names reachable targets and the fixes that make them true, each with a number.',
    },
    {
      id: '36.7.r6',
      type: 'drill',
      exercise: 'drill',
      proofs: ['a'],
      prompt:
        'Failure drill. During the 2-hour agent soak test at 90,000 events/s, freshness for `acme` falls. Read the evidence and decide. Some signals are noise.',
      steps: [
        {
          id: 's1',
          situation: [
            {
              kind: 'metric',
              chart: {
                title: 'Sink consumer lag, events.v1',
                unit: 'messages',
                x: ['00:00', '00:20', '00:40', '01:00', '01:20', '01:40', '02:00'],
                series: [
                  { label: 'partition 17', points: [0, 1200000, 2400000, 3600000, 4800000, 6000000, 7200000] },
                  { label: 'max of other 47', points: [800, 1200, 1500, 900, 1800, 1300, 1600] },
                ],
              },
            },
            {
              kind: 'metric',
              chart: {
                title: 'Freshness since test start, share of good events (180 s threshold)',
                unit: '%',
                x: ['00:00', '00:20', '00:40', '01:00', '01:20', '01:40', '02:00'],
                series: [
                  { label: 'acme', points: [99.8, 99.8, 99.8, 99.7, 92, 83, 71] },
                  { label: 'fleet (tenant average)', points: [99.9, 99.8, 99.7, 99.7, 99.6, 99.6, 99.6] },
                ],
                threshold: { value: 99, label: 'SLO' },
              },
            },
            {
              kind: 'metric',
              chart: {
                title: 'Broker CPU',
                unit: '%',
                x: ['00:00', '00:20', '00:40', '01:00', '01:20', '01:40', '02:00'],
                series: [
                  { label: 'broker 2', points: [70, 72, 71, 73, 72, 72, 72] },
                  { label: 'broker 4 (leader of p17)', points: [41, 43, 42, 44, 43, 43, 42] },
                ],
              },
            },
          ],
          prompt: 'What is the scope of the problem?',
          options: [
            {
              id: 'a',
              text: 'One partition, one tenant: partition 17 holds the `acme` key, and its lag grows by about 1,000 messages per second.',
              correct: true,
              why: 'Only partition 17 lags, and only `acme` freshness falls. 7.2 million in 7,200 s is about 1,000 per second of growth.',
            },
            {
              id: 'b',
              text: 'Broker 2 is overloaded at 72% CPU and slows the whole cluster.',
              correct: false,
              why: 'Broker 2 is flat at 72% from the start, and the other partitions have no lag. The CPU matches the partition leaders it holds. It is noise.',
            },
            {
              id: 'c',
              text: 'The sink consumer group is too small for the whole topic.',
              correct: false,
              why: 'Then lag would grow on many partitions. The other 47 stay below 2,000 messages.',
            },
            {
              id: 'd',
              text: 'S3 throttles the sink with `503 SlowDown` responses.',
              correct: false,
              why: 'Throttling would slow the files of many partitions. No evidence shows S3 errors, and only one partition lags.',
            },
          ],
        },
        {
          id: 's2',
          situation: [
            {
              kind: 'artifact',
              artifact: {
                title: 'kafka-consumer-groups.sh --describe --group ingest-sink (excerpt, 02:00)',
                language: 'log',
                lines: [
                  'GROUP        TOPIC      PARTITION  CURRENT-OFFSET  LOG-END-OFFSET  LAG      CONSUMER-ID                                   HOST          CLIENT-ID',
                  'ingest-sink  events.v1  16         412880113       412881020       907      sink-3-6b0f2d1e-8c4a-4a51-9d2e-1f7c3b9a0e11   /10.0.2.41    sink-3',
                  'ingest-sink  events.v1  17         1590034411      1597234411      7200000  sink-4-0c9e7a52-31b8-4f60-a7d4-5e2b8c1f9d03   /10.0.1.18    sink-4',
                  'ingest-sink  events.v1  18         409112874       409114078       1204     sink-4-0c9e7a52-31b8-4f60-a7d4-5e2b8c1f9d03   /10.0.1.18    sink-4',
                ],
              },
            },
            {
              kind: 'p',
              text: 'The sink drains at most 35,000 events per second from one partition. `acme` sends 40% of 90,000, which is 36,000 per second, all on partition 17. Order matters only per device.',
            },
          ],
          prompt: 'What is the first action?',
          options: [
            {
              id: 'a',
              text: 'Key `acme` events by tenant ID plus a hash of the device ID into 8 sub-keys, so they spread over up to 8 partitions. Keep per-device order.',
              correct: true,
              why: 'Each sub-key gets about 4,500 per second, far below the 35,000 drain rate. Per-device order holds, because one device always maps to one sub-key.',
            },
            {
              id: 'b',
              text: 'Restart the sink consumer group to clear the slow state.',
              correct: false,
              why: 'A restart starts a rebalance that pauses partitions while they move, which adds lag. The hot key comes back at once, because the cause is the key, not the consumer.',
            },
            {
              id: 'c',
              text: 'Add 8 more sink consumers.',
              correct: false,
              why: 'One partition goes to one consumer in a group. The new consumers get other partitions or stay idle. Partition 17 still drains at 35,000 per second.',
            },
            {
              id: 'd',
              text: 'Move the partition leaders away from broker 2.',
              correct: false,
              why: 'Broker 2 is not the leader of partition 17 and shows no change. This acts on the false lead.',
            },
            {
              id: 'e',
              text: 'Increase the partition count from 48 to 96.',
              correct: false,
              why: 'The key still hashes to one partition, so `acme` stays on one. The change also moves other keys to new partitions, which breaks their order during the change.',
            },
          ],
        },
        {
          id: 's3',
          situation: [
            {
              kind: 'metric',
              chart: {
                title: 'After the re-key at 02:10',
                unit: 'messages',
                x: ['02:10', '02:11', '02:12', '02:13', '02:14', '02:15'],
                series: [
                  { label: 'partition 17 lag', points: [7300000, 5500000, 3700000, 1900000, 100000, 2100] },
                  { label: 'max lag of acme sub-key partitions', points: [900, 1400, 1100, 1300, 1200, 1000] },
                ],
              },
            },
          ],
          prompt: 'Which evidence shows that the mitigation worked?',
          options: [
            {
              id: 'a',
              text: 'Partition 17 drains to normal lag, the sub-key partitions stay low, and `acme` freshness is back above 99% per tenant.',
              correct: true,
              why: 'The old backlog drains, the new spread holds, and the tenant-level SLO is met. That is the user-facing result.',
            },
            {
              id: 'b',
              text: 'Fleet freshness is 99.6%.',
              correct: false,
              why: 'Fleet freshness stayed above 99.5% during the whole problem. It cannot show that `acme` recovered.',
            },
            {
              id: 'c',
              text: 'Broker 2 CPU drops below 70%.',
              correct: false,
              why: 'Broker 2 was never part of the problem. Its CPU says nothing about `acme`.',
            },
            {
              id: 'd',
              text: 'The total consumer lag of the group falls.',
              correct: false,
              why: 'A sum hides the distribution. Check the hot partition and the tenant SLI.',
            },
          ],
        },
      ],
      debrief: [
        'Scope first: one partition and one tenant point to a hot key, not to brokers or consumers.',
        'Broker 2 CPU was flat from the start. A signal that does not change with the symptom is noise.',
        'One partition has one consumer per group. More consumers and restarts do not help, and a restart adds a rebalance pause.',
        'Verify with the tenant SLI, not the fleet SLI. The fleet number stayed green during the whole problem.',
      ],
      explanation:
        'A hot key shows as one lagging partition and one late tenant. Spread the key while you keep the order that the contract needs, then verify per tenant.',
    },
  ],
  checklist: [
    'Does each hop have a bandwidth number, before and after compression and replication?',
    'Does each storage tier count its copies and its retention?',
    'Does the cost table include producer and consumer traffic across zones?',
    'Is the freshness threshold above the flush interval plus normal lag?',
    'Is freshness measured per tenant, so one hot tenant is visible?',
  ],
  glossary: [
    'hop-bandwidth',
    'compression-ratio',
    'broker-write-rate',
    'parquet-ratio',
    'client-rack',
    'cross-zone-client-traffic',
    'per-tenant-freshness-slo',
    'flush-interval',
    'queryable-time',
  ],
};
