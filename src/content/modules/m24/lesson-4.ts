import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'tuple-header',
    term: 'Tuple header',
    definition:
      'The fixed header that PostgreSQL stores with every row version: 23 bytes, padded to 24. It holds the transaction IDs and flags. A row with null values also has a null bitmap.',
  },
  {
    id: 'line-pointer',
    term: 'Line pointer',
    definition:
      'A 4-byte slot in each PostgreSQL 8 KB page that points to one row version in that page. Each row costs one line pointer in addition to its header and data.',
  },
  {
    id: 'index-overhead',
    term: 'Index overhead',
    definition:
      'The storage that indexes add to a table. Each B-tree index stores the key and a row pointer for every row. Three or four indexes often add 50–100% of the table size.',
  },
  {
    id: 'billed-copy',
    term: 'Billed copy',
    definition:
      'A copy of data that appears on the bill. Some services include their internal copies in one price, such as S3 Standard and Aurora. Others bill each copy, such as an RDS Multi-AZ standby or three EBS volumes.',
    aws: 'S3 Standard and Aurora storage billed once; RDS Multi-AZ instance bills standby storage',
    gcp: 'Cloud Storage regional billed once; Cloud SQL HA bills the standby',
    azure: 'ZRS billed once at the ZRS rate; flexible server HA bills the standby',
  },
  {
    id: 'network-allowance',
    term: 'Network allowance',
    definition:
      'The per-instance limits on bandwidth, packets per second, and tracked connections. When traffic passes a limit, the network drops or queues packets. ENA counters such as `bw_in_allowance_exceeded` count these events.',
    aws: 'ENA allowance counters (ethtool -S): bw_in, bw_out, pps, conntrack',
    gcp: 'Per-VM egress bandwidth cap by machine type',
    azure: 'Expected network bandwidth per VM size',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd24-copies',
    title: 'Which copies appear on the bill',
    cols: 3,
    rows: 3,
    groups: [
      { id: 'za', label: 'zone a', col: 0, row: 0, w: 1, h: 2 },
      { id: 'zb', label: 'zone b', col: 1, row: 0, w: 1, h: 2 },
      { id: 'zc', label: 'zone c', col: 2, row: 0, w: 1, h: 2 },
    ],
    nodes: [
      { id: 'pri', kind: 'datastore', label: 'RDS primary', sub: 'gp3 volume', col: 0, row: 0 },
      { id: 'sby', kind: 'datastore', label: 'RDS standby', sub: 'gp3 volume', col: 1, row: 0 },
      { id: 'rep', kind: 'datastore', label: 'read replica', sub: 'gp3 volume', col: 2, row: 0 },
      { id: 'k1', kind: 'datastore', label: 'Kafka broker 1', sub: 'EBS 1 copy', col: 0, row: 1 },
      { id: 'k2', kind: 'datastore', label: 'Kafka broker 2', sub: 'EBS 1 copy', col: 1, row: 1 },
      { id: 'k3', kind: 'datastore', label: 'Kafka broker 3', sub: 'EBS 1 copy', col: 2, row: 1 },
      { id: 'n1', kind: 'note', label: 'RDS: billed ×3', sub: 'pri, standby, rep', col: 0, row: 2 },
      { id: 'n2', kind: 'note', label: 'Kafka RF 3: ×3', sub: 'three volumes', col: 1, row: 2 },
      { id: 'n3', kind: 'note', label: 'S3, Aurora: ×1', sub: 'copies in price', col: 2, row: 2 },
    ],
    edges: [
      { id: 'l1', from: 'pri', to: 'sby', kind: 'link', label: 'sync copy' },
      { id: 'l3', from: 'k1', to: 'k2', kind: 'link', label: 'replica' },
      { id: 'l4', from: 'k2', to: 'k3', kind: 'link', label: 'replica' },
    ],
    steps: [
      {
        caption: 'An RDS Multi-AZ instance keeps a synchronous standby in another zone. The bill charges storage for both.',
        active: ['pri', 'sby', 'l1', 'za', 'zb'],
      },
      {
        caption: 'A read replica copies from the primary with asynchronous replication. It is a separate instance with its own volume, so it bills the full data set again.',
        active: ['rep', 'zc', 'n1'],
      },
      {
        caption: 'A Kafka topic with replication factor 3 writes each partition to three brokers. Each broker has its own EBS volume, so you pay three times.',
        active: ['k1', 'k2', 'k3', 'l3', 'l4', 'n2'],
      },
      {
        caption: 'S3 Standard and Aurora also keep copies in several zones, but the price per GB already includes them. Count one copy for these.',
        active: ['n3'],
      },
    ],
  },
  {
    id: 'd24-storage-formula',
    title: 'From rows per day to stored bytes',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'f1', kind: 'note', label: 'rows/day', sub: '20 M', col: 0, row: 0 },
      { id: 'f2', kind: 'note', label: '× bytes/row', sub: '220 B, not 180', col: 1, row: 0 },
      { id: 'f3', kind: 'note', label: '× (1 + indexes)', sub: '+60%', col: 2, row: 0 },
      { id: 'f4', kind: 'note', label: '× days kept', sub: '1,095', col: 2, row: 1 },
      { id: 'f5', kind: 'note', label: '× copies', sub: '+ free space', col: 1, row: 1 },
    ],
    edges: [
      { id: 'g1', from: 'f1', to: 'f2', kind: 'link' },
      { id: 'g2', from: 'f2', to: 'f3', kind: 'link' },
      { id: 'g3', from: 'f3', to: 'f4', kind: 'link' },
      { id: 'g4', from: 'f4', to: 'f5', kind: 'link' },
    ],
    steps: [
      { caption: 'Start from the row count per day at the planned growth, not today.', active: ['f1'] },
      {
        caption: 'Use the stored row size: payload plus the 24-byte header, the 4-byte line pointer, and page slack.',
        active: ['f2', 'g1'],
      },
      { caption: 'Add every index. Three B-tree indexes often add 50–100%.', active: ['f3', 'g2'] },
      {
        caption: 'Multiply by the days you keep. With a retention rule, the curve becomes flat after that many days.',
        active: ['f4', 'g3'],
      },
      {
        caption: 'Multiply by the billed copies, and add a free-space margin of about 20% for vacuum, growth, and safety.',
        active: ['f5', 'g4'],
      },
    ],
  },
  {
    id: 'd24-fanout-bw',
    title: 'Inbound bandwidth at a fan-out aggregator',
    cols: 4,
    rows: 4,
    nodes: [
      { id: 'c', kind: 'client', label: 'clients', sub: '1,500 QPS', col: 0, row: 1 },
      { id: 'agg', kind: 'service', label: 'aggregator', sub: 'one instance size', col: 1, row: 1 },
      { id: 's1', kind: 'datastore', label: 'shard 1', col: 2, row: 0 },
      { id: 's2', kind: 'datastore', label: 'shard 2', col: 2, row: 1 },
      { id: 's3', kind: 'datastore', label: 'shard 3', col: 2, row: 2 },
      { id: 's4', kind: 'datastore', label: 'shard ... 20', col: 2, row: 3 },
      { id: 'n', kind: 'note', label: '480 MB/s inbound', sub: '= 3.84 Gbps', col: 3, row: 1 },
    ],
    edges: [
      { id: 'q', from: 'c', to: 'agg', kind: 'sync', label: 'query' },
      { id: 'r1', from: 's1', to: 'agg', kind: 'reply', label: '16 KB' },
      { id: 'r2', from: 's2', to: 'agg', kind: 'reply', label: '16 KB' },
      { id: 'r3', from: 's3', to: 'agg', kind: 'reply', label: '16 KB' },
      { id: 'r4', from: 's4', to: 'agg', kind: 'reply', label: '20 × 16 KB' },
    ],
    steps: [
      { caption: 'Each client query is small. The outbound query traffic is not the problem.', active: ['c', 'agg', 'q'], packet: 'q' },
      {
        caption: 'Each shard sends back 16 KB. The aggregator receives 20 replies per query.',
        active: ['s1', 's2', 's3', 's4', 'r1', 'r2', 'r3', 'r4', 'agg'],
        packet: 'r4',
      },
      {
        caption: '1,500 × 20 × 16 KB = 480 MB/s inbound. In bits that is 3.84 Gbps. Compare it with the sustained baseline of the instance size.',
        active: ['agg', 'n'],
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '24.4',
  title: 'Storage, bandwidth, and fan-out estimates',
  minutes: 24,
  objectives: [
    'Estimate three-year storage with replication and index overhead, and the bandwidth of a request with fan-out.',
    'Identify which data copies a provider bills once and which copies you pay for each time.',
    'Find a bits-and-bytes unit error in a bandwidth claim.',
  ],
  pretest: [
    {
      id: '24.4.p1',
      type: 'numeric',
      exercise: 'estimate',
      prompt: 'A link carries 1 Gbps. What is its maximum throughput in megabytes per second, before protocol overhead?',
      unit: 'MB/s',
      answer: 125,
      tolerance: { kind: 'abs', value: 3 },
      steps: ['1 Gbps = 1,000 megabits per second.', '1,000 ÷ 8 bits per byte = 125 MB/s.'],
      explanation: 'Network links are rated in bits. Storage and payload sizes are in bytes. Divide by 8 before you compare.',
    },
    {
      id: '24.4.p2',
      type: 'choice',
      exercise: 'recall',
      prompt:
        'A PostgreSQL table holds 1 TB on an RDS Multi-AZ DB instance (one primary and one standby). How much storage does the bill charge for?',
      options: [
        {
          id: 'a',
          text: 'About 2 TB: the Multi-AZ storage rate covers the primary and the standby.',
          correct: true,
          why: 'An RDS Multi-AZ instance bills storage at about twice the Single-AZ rate, because the standby has its own volume.',
        },
        {
          id: 'b',
          text: '1 TB: AWS includes the standby in the price.',
          correct: false,
          why: 'This is true for Aurora and S3 Standard, not for an RDS Multi-AZ DB instance.',
        },
        {
          id: 'c',
          text: '6 TB: RDS keeps six copies in three zones.',
          correct: false,
          why: 'Six copies in three zones is the Aurora storage layer, and Aurora bills them as one copy.',
        },
      ],
      explanation:
        'Count copies per service. Some services include their copies in one price, and others bill each one. Check the current price page.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'An agent design note says: "`events`: 20 million rows/day × 180 B = 3.6 GB/day. 3 years = 4 TB. One 5 TB volume is enough." After 14 months, the primary holds 3.0 TB. The plan said 1.5 TB.',
    },
    {
      kind: 'p',
      text: 'The standby and the read replica hold the same 3.0 TB each, so the bill shows 9 TB. `FreeStorageSpace` on the primary falls by 7 GB per day, not 3.6 GB. You must find what the estimate missed and fix the method.',
    },
  ],
  segments: [
    {
      id: '24.4.s1',
      heading: 'Logical size to physical size',
      blocks: [
        {
          kind: 'p',
          text: 'The stored row is larger than the payload. PostgreSQL adds a {{term:tuple-header|tuple header}} of 23 bytes, padded to 24, and a 4-byte {{term:line-pointer|line pointer}} to each {{term:row-version|row version}}. Rows live in 8 KB pages, and each page has some slack that no row fills.',
        },
        {
          kind: 'table',
          head: ['Part', 'Bytes per row', 'Note'],
          rows: [
            ['Payload (column data)', '180', 'From the schema'],
            ['Tuple header', '24', '23 bytes, padded to 8-byte alignment'],
            ['Line pointer', '4', 'One per row in the page'],
            ['Alignment and page slack', 'about 12', 'Padding to 8 bytes, and unused space at the page end'],
            ['Heap total', 'about 220', '22% above the payload'],
            ['Three B-tree indexes', 'about 130', 'Key + row pointer + header, pages 90% full'],
            ['Total per row', 'about 350', 'Nearly 2 times the payload'],
          ],
        },
        {
          kind: 'p',
          text: 'Each {{term:b-tree-index|B-tree index}} stores the key and a row pointer for every row. This {{term:index-overhead|index overhead}} is often 50–100% of the table for three indexes. Other stores have their own overhead: DynamoDB adds 100 bytes per item to the billed size.',
        },
        {
          kind: 'ask',
          question: 'Why did `FreeStorageSpace` fall by 7 GB per day when the plan said 3.6 GB?',
          answer:
            'The plan used 180 bytes of payload. The heap row is about 220 bytes, so the table grows by 4.4 GB per day. The indexes add about 60%, which gives about 7 GB per day.',
        },
      ],
    },
    {
      id: '24.4.s2',
      heading: 'Copies',
      blocks: [
        {
          kind: 'p',
          text: 'Count every copy: the {{term:replication-factor|replication factor}} (19.1), the standby, the read replicas, and the stream replicas. Then check which copies are a {{term:billed-copy|billed copy}}. Some providers include the copies in the price per GB.',
        },
        { kind: 'diagram', diagramId: 'd24-copies', caption: 'Step through the copies and the bill.' },
        {
          kind: 'table',
          head: ['Store', 'Physical copies', 'Billed copies'],
          rows: [
            ['S3 Standard', 'At least 3 zones', '1'],
            ['Aurora cluster volume', '6 copies in 3 zones', '1 (replicas share the volume)'],
            ['RDS Multi-AZ DB instance', 'Primary + standby', '2 (Multi-AZ storage rate)'],
            ['RDS read replica', 'Its own volume', '1 more per replica'],
            ['Self-managed Kafka, RF 3 on EBS', '3 broker volumes', '3'],
            ['GCP Cloud Storage regional / Azure ZRS', 'Several zones', '1 (at the class rate)'],
          ],
        },
      ],
    },
    {
      id: '24.4.s3',
      heading: 'Growth and retention',
      blocks: [
        {
          kind: 'p',
          text: 'Storage = rows per day × bytes per row × (1 + index share) × days × copies × (1 + free-space margin). Use the row count at the planned growth. A {{term:data-retention|retention}} rule makes the curve flat after the retention period.',
        },
        { kind: 'diagram', diagramId: 'd24-storage-formula', caption: 'Step through the storage formula.' },
        {
          kind: 'p',
          text: 'A Kafka topic holds ingress × retention × replication factor. For example, 50 MB/s for 7 days with RF 3 is 50 × 86,400 × 7 × 3 ≈ 91 TB, not 30 TB.',
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'A PostgreSQL volume that fills stops all writes. Alert on the days until full, from the measured daily growth, not only on a percentage.',
        },
      ],
    },
    {
      id: '24.4.s4',
      heading: 'Bandwidth with fan-out',
      blocks: [
        {
          kind: 'p',
          text: 'Aggregator inbound = QPS × fan-out × reply size. Replication traffic = write bytes per second × (copies − 1). Write bits and bytes on every line: 1 GB/s = 8 Gbps.',
        },
        { kind: 'diagram', diagramId: 'd24-fanout-bw', caption: 'Step through the replies to one aggregator.' },
        {
          kind: 'p',
          text: 'An instance size "up to 12.5 Gbps" has a lower sustained {{term:burst-baseline|baseline}}, for example about 1.9 Gbps on a c7g.xlarge. It runs above the baseline only while burst credits last. When traffic passes the {{term:network-allowance|network allowance}}, the instance drops or queues packets.',
        },
        {
          kind: 'table',
          head: ['Signal', 'AWS', 'GCP', 'Azure'],
          rows: [
            ['Per-instance network limit', 'ENA `bw_in_allowance_exceeded`, `bw_out_allowance_exceeded`, `pps_allowance_exceeded`', 'Per-VM egress cap by machine type and vCPU count', 'Expected bandwidth per VM size'],
            ['Cross-zone transfer cost', 'About $0.01 per GB in each direction', 'Inter-zone egress charge', 'Inter-zone transfer charge'],
          ],
        },
        {
          kind: 'ask',
          question: 'A 10-minute load test of the aggregator at 3.8 Gbps passes on a c7g.xlarge. Why can production still fail?',
          answer:
            'The test ran on burst credits. After the credits run out, the instance drops to its baseline of about 1.9 Gbps. Then `bw_in_allowance_exceeded` grows, TCP retransmits rise, and the p99 grows at peak.',
        },
      ],
    },
  ],
  worked: {
    title: 'Three-year storage and aggregator bandwidth',
    problem: [
      {
        kind: 'p',
        text: 'Estimate the three-year storage of `events`: 20 million rows per day, 180 B payload, 3 indexes, RDS Multi-AZ with one read replica. Then estimate the peak inbound bandwidth of the `search-api` aggregator: 1,500 QPS, fan-out 20, 16 KB per reply.',
      },
    ],
    steps: [
      { text: 'Row size: 180 + 28 (header and line pointer) + page slack ≈ 220 B.', fade: 0 },
      { text: 'Heap per day: 20 M × 220 B = 4.4 GB.', fade: 0 },
      { text: 'With indexes at +60%: 4.4 × 1.6 ≈ 7.0 GB per day.', fade: 1 },
      { text: 'Three years: 7.0 × 1,095 ≈ 7.7 TB per copy.', fade: 0 },
      {
        text: 'Copies: primary, standby, and replica give 3 × 7.7 = 23.1 TB. With 20% free space, about 28 TB on the bill.',
        fade: 1,
      },
      {
        text: 'Bandwidth: 1,500 × 20 × 16 KB = 480 MB/s = 3.84 Gbps at peak. Compare it with the instance baseline, not the burst value.',
        fade: 2,
      },
    ],
    result:
      'The plan of 4 TB on one volume was low by a factor of 7. The design needs about 28 TB billed, or a retention rule. The aggregator needs more instances or a size with a baseline above 3.84 Gbps plus a margin.',
  },
  failureModes: [
    {
      title: 'Disk full before the plan said',
      symptom: 'All writes to the database fail. The application returns 500 on every insert.',
      signals:
        '`FreeStorageSpace` falls 2–3 times faster than the plan. PostgreSQL logs `ERROR: could not extend file "base/16384/24576.112": No space left on device`.',
      fix: 'Recalculate with header, index, and copy overhead. Add a retention or partition-drop plan. Alert on the days until full.',
    },
    {
      title: 'Network allowance at the aggregator',
      symptom: 'The p99 of `search-api` grows at the daily peak only, while CPU is low.',
      signals:
        'ENA counter `bw_in_allowance_exceeded` grows. TCP retransmits rise. Aggregator CPU is 30%.',
      fix: 'Add aggregator instances, or use a size with a higher baseline. Send smaller replies, such as IDs and scores only.',
    },
    {
      title: 'Unit error by 8 times',
      symptom: 'A link saturates at a load that the plan said used a small share of it.',
      signals:
        'The plan says "1 Gbps link, 480 MB/s fits". Interface throughput stays flat at about 118 MB/s, and the queue on the sender grows.',
      fix: 'Write bits and bytes in every bandwidth line. Convert to one unit before you compare.',
    },
  ],
  drill: {
    id: '24.4.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'd'],
    prompt:
      'An agent wrote the capacity table for an event-ingestion system. Mark the lines where the estimate is wrong by a large factor.',
    artifact: {
      title: 'design/ingest-capacity.md (agent output)',
      language: 'markdown',
      lines: [
        '## 6. Capacity estimate: event ingestion',
        '',
        'Inputs (product brief, 2026-11):',
        '- Ingest: 50 MB/s average, 200 MB/s peak (JSON, before compression).',
        '- Summary rows: 20 million per day into `events_summary`, payload 180 B.',
        '- `events_summary` has 3 indexes: (tenant_id, ts), (device_id, ts), (event_type).',
        '',
        '### 6.1 Kafka (self-managed, 6 brokers on EC2, gp3 volumes)',
        '- Topic `events.raw`: 48 partitions, `replication.factor=3`, `min.insync.replicas=2`.',
        '- Retention: `retention.ms=604800000` (7 days).',
        '- Storage: 50 MB/s × 86,400 s × 7 days ≈ 30 TB.',
        '- Provision 6 brokers × 6 TB gp3 = 36 TB (20% free).',
        '- Network: peak ingest 200 MB/s ≈ 0.2 Gbps, about 3% of the brokers combined',
        '  link capacity (6 × 12.5 Gbps). No network risk.',
        '',
        '### 6.2 PostgreSQL (RDS, db.r7g.2xlarge, Multi-AZ, one read replica)',
        '- `events_summary`: 20 M rows/day × 180 B = 3.6 GB/day.',
        '- 3 years: 3.6 GB × 1,095 ≈ 3.9 TB. Allocate 5 TB gp3.',
        '- Storage cost: 5 TB × $0.115 per GB-month ≈ $590/month.',
        '',
        '### 6.3 Archive (S3 Standard)',
        '- Raw events compressed with zstd, measured ratio 5:1: 10 MB/s.',
        '- 1-year retention by lifecycle rule, then delete.',
        '- Storage at steady state: 10 MB/s × 86,400 × 365 ≈ 315 TB, one billed copy.',
        '- Cost: 315,000 GB × about $0.022 (tiered) ≈ $6,900/month. Check the current price page.',
        '',
        '### 6.4 Summary',
        '- Kafka 36 TB, PostgreSQL 5 TB, S3 315 TB. All within one-year budget.',
      ],
    },
    defects: [
      {
        lines: [11, 12],
        title: 'Kafka storage counts one copy with replication factor 3',
        why: 'Each partition has three replicas on three brokers, and each broker has its own EBS volume. The topic needs about 30 × 3 ≈ 91 TB, plus free space. With 36 TB the brokers fill in about 2.8 days and stop accepting writes.',
        fix: 'Storage = ingress × retention × replication factor × (1 + margin) ≈ 109 TB. That is about 18 TB per broker, above the 16 TiB limit of one gp3 volume. Add brokers, or shorten the retention.',
      },
      {
        lines: [17, 18, 19],
        title: 'PostgreSQL storage uses payload bytes only',
        why: 'The estimate leaves out the 28-byte header and line pointer, page slack, three indexes, and two extra copies. The real growth is about 7 GB per day per copy, so 5 TB fills in about 2 years. The bill also covers the standby and the replica.',
        fix: 'Use about 220 B per heap row plus about 60% for indexes: 7.7 TB per copy, about 28 TB billed with margin. Add a retention or partition-drop rule.',
      },
      {
        lines: [13, 14],
        title: 'Megabytes treated as gigabits',
        why: '200 MB/s is 1.6 Gbps, not 0.2 Gbps. Replication factor 3 adds two more copies between brokers, so broker traffic is about 4.8 Gbps before consumers read. The 12.5 Gbps figure is also a burst value, not the baseline.',
        fix: 'Write bits and bytes on each line. Compare 1.6 Gbps ingest plus 3.2 Gbps replication plus consumer reads with the baseline bandwidth of the broker size.',
      },
    ],
    decoys: [
      {
        lines: [24],
        why: 'S3 Standard stores data in at least three zones, but the price per GB includes those copies. One billed copy is correct.',
      },
      {
        lines: [10],
        why: '604,800,000 ms is exactly 7 days. The retention setting matches the storage formula.',
      },
    ],
    explanation:
      'Each section misses a different factor: the copy count for Kafka, the row and index overhead for PostgreSQL, and a factor of 8 for units. Together they put the plan off by 3 to 7 times. The S3 section shows the correct method: one billed copy, a compression ratio from a measurement, and a retention rule.',
  },
  retrieval: [
    {
      id: '24.4.r1',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'A PostgreSQL table gets 5 million rows per day with 300 B payload. Two indexes add about 40%. It runs on RDS Multi-AZ (2 billed copies), with 20% free-space margin. Estimate the billed storage after 3 years, in TB.',
      unit: 'TB',
      answer: 6.3,
      tolerance: { kind: 'ratio', factor: 2 },
      steps: [
        'Row size: 300 + 28 + slack ≈ 340 B.',
        'Heap per day: 5 M × 340 B = 1.7 GB. With indexes: 1.7 × 1.4 ≈ 2.4 GB per day.',
        'Three years: 2.4 × 1,095 ≈ 2.6 TB per copy.',
        'Two copies with 20% margin: 2.6 × 2 × 1.2 ≈ 6.3 TB.',
      ],
      explanation:
        'Payload × days alone gives 1.6 TB, four times too low. Row overhead, indexes, copies, and margin each add a factor.',
    },
    {
      id: '24.4.r2',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d', 'a'],
      prompt:
        'An aggregator handles 2,000 queries per second. Each query reads from 10 shards, and each shard reply is 8 KB. What is the inbound bandwidth at the aggregator, in Gbps?',
      unit: 'Gbps',
      answer: 1.28,
      tolerance: { kind: 'abs', value: 0.1 },
      steps: [
        'Bytes: 2,000 × 10 × 8 KB = 160,000 KB/s = 160 MB/s.',
        'Bits: 160 × 8 = 1,280 Mbps = 1.28 Gbps.',
      ],
      explanation:
        'Fan-out multiplies reply bytes. Convert to bits before you compare with an instance network baseline.',
    },
    {
      id: '24.4.r3',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'An aggregator needs 3.5 Gbps inbound at the 2-hour evening peak. It runs on a size rated "up to 12.5 Gbps" with a baseline of about 1.9 Gbps. A 10-minute load test passed. What do you expect in production?',
      options: [
        {
          id: 'a',
          text: 'After some minutes at peak, burst credits run out. `bw_in_allowance_exceeded` grows, retransmits rise, and the p99 grows.',
          correct: true,
          why: 'The instance can run above its baseline only while credits last. A 2-hour peak at almost twice the baseline uses them up.',
        },
        {
          id: 'b',
          text: 'No problem, because 3.5 Gbps is far below 12.5 Gbps.',
          correct: false,
          why: '"Up to" is a burst value. The sustained limit is the baseline.',
        },
        {
          id: 'c',
          text: 'CPU reaches 100% first, because network work uses CPU.',
          correct: false,
          why: 'The network allowance is enforced by the platform. It drops packets while CPU can stay low.',
        },
      ],
      explanation:
        'Short tests run on burst credits for CPU, disk, and network. Size from the baseline, and run soak tests for long peaks.',
    },
    {
      id: '24.4.r4',
      type: 'match',
      exercise: 'label',
      proofs: ['d', 'b'],
      diagramId: 'd24-copies',
      prompt: 'Match each storage setup to how its copies appear on the bill.',
      pairs: [
        { id: 'a', left: 'S3 Standard object', right: 'Billed once, although stored in three or more zones' },
        { id: 'b', left: 'Aurora cluster volume', right: 'Billed once, although stored as six copies' },
        { id: 'c', left: 'RDS Multi-AZ DB instance', right: 'Primary and standby storage both billed' },
        { id: 'd', left: 'Kafka topic, RF 3, on EBS', right: 'Three volumes billed' },
      ],
      explanation:
        'The physical copy count and the billed copy count differ by service. Check both before you approve a storage estimate, and check the current price page.',
    },
    {
      id: '24.4.r5',
      type: 'choice',
      exercise: 'recall',
      multiple: true,
      proofs: ['b'],
      prompt: 'An agent estimates PostgreSQL storage as rows × payload bytes × days. Which parts are missing? Select all that apply.',
      options: [
        {
          id: 'a',
          text: 'The tuple header and line pointer: about 28 bytes per row.',
          correct: true,
          why: 'Every row version has a 24-byte padded header and a 4-byte line pointer.',
        },
        {
          id: 'b',
          text: 'The indexes: often 50–100% of the table for three indexes.',
          correct: true,
          why: 'Each B-tree index stores a key and a row pointer per row.',
        },
        {
          id: 'c',
          text: 'Billed copies such as a standby and read replicas.',
          correct: true,
          why: 'An RDS standby and each read replica have their own billed storage.',
        },
        {
          id: 'd',
          text: 'A factor of 8 for bits per byte.',
          correct: false,
          why: 'Storage is in bytes on both sides. The factor of 8 applies to network rates in bits.',
        },
      ],
      explanation:
        'A storage estimate needs row overhead, index overhead, every billed copy, retention, and a free-space margin.',
    },
  ],
  checklist: [
    'The storage estimate uses the stored row size and includes every index.',
    'It counts each copy and states which copies the bill includes.',
    'It has a retention rule, or it states that the data grows forever.',
    'Every bandwidth line states bits or bytes, and conversions are correct.',
    'Bandwidth is compared with the sustained baseline, not the burst value.',
  ],
  glossary: ['tuple-header', 'line-pointer', 'index-overhead', 'billed-copy', 'network-allowance'],
};
