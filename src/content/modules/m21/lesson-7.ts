import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'iops',
    term: 'IOPS',
    definition:
      'Input/output operations per second that a volume completes. On EBS SSD volumes, one I/O of up to 256 KiB counts as one operation.',
    aws: 'EBS IOPS, RDS `ReadIOPS` and `WriteIOPS`',
    gcp: 'Persistent Disk and Hyperdisk IOPS',
    azure: 'Managed Disk IOPS',
  },
  {
    id: 'io-size',
    term: 'I/O size',
    definition:
      'The bytes in one read or write operation. PostgreSQL reads 8 KiB pages. Throughput equals IOPS multiplied by the I/O size.',
  },
  {
    id: 'queue-depth',
    term: 'Queue depth (storage)',
    definition:
      'The number of I/O operations that wait or run on a volume at one time. By Little\'s Law, queue depth equals IOPS multiplied by the average latency.',
    aws: 'RDS `DiskQueueDepth`, EBS `VolumeQueueLength`',
  },
  {
    id: 'gp2-volume',
    term: 'gp2',
    definition:
      'An older EBS SSD type. It gives 3 IOPS per GiB (minimum 100, maximum 16,000). A volume under 1,000 GiB can burst to 3,000 IOPS from a credit bucket.',
  },
  {
    id: 'gp3-volume',
    term: 'gp3',
    definition:
      'The current EBS SSD type. It gives a baseline of 3,000 IOPS and 125 MiB/s at any size, with no credits. You can pay for more IOPS and throughput.',
  },
  {
    id: 'baseline-iops',
    term: 'Baseline IOPS',
    definition:
      'The IOPS that a volume or an instance can keep for as long as needed. On gp2 it is 3 per GiB. When burst credits run out, the volume falls to this rate.',
  },
  {
    id: 'ebs-burst-credits',
    term: 'Burst credits (EBS gp2)',
    definition:
      'A bucket of 5.4 million I/O credits per gp2 volume. It refills at the baseline rate and drains when the volume runs above the baseline, up to 3,000 IOPS.',
  },
  {
    id: 'burst-balance-metric',
    term: '`BurstBalance`',
    definition:
      'The CloudWatch metric with the percentage of gp2 burst credits left in a volume. A straight fall to 0 means that the load is steadily above the baseline.',
  },
  {
    id: 'ebs-bandwidth',
    term: 'EBS bandwidth (instance)',
    definition:
      'The maximum EBS throughput and IOPS of an instance type. Smaller types have a baseline and can burst above it for about 30 minutes per 24 hours.',
  },
  {
    id: 'ebs-io-balance',
    term: '`EBSIOBalance%` and `EBSByteBalance%`',
    definition:
      'RDS and EC2 metrics with the percentage of the instance EBS burst left, for IOPS and for throughput. At 0, the instance limits I/O to its baseline.',
  },
  {
    id: 'aurora-io-optimized',
    term: 'Aurora I/O-Optimized',
    definition:
      'An Aurora storage configuration with no charge per I/O and higher instance and storage prices. AWS suggests it when I/O is more than 25% of the Aurora bill.',
  },
  {
    id: 'on-demand-capacity',
    term: 'On-demand capacity (DynamoDB)',
    definition:
      'A billing mode with a charge per request and no capacity to set. A table serves up to double its previous peak at once, and can throttle above that.',
    gcp: 'Firestore (billed per operation)',
    azure: 'Cosmos DB serverless',
  },
  {
    id: 'provisioned-capacity',
    term: 'Provisioned capacity (DynamoDB)',
    definition:
      'A billing mode where you set read and write units and pay per unit-hour, used or not. Auto scaling can change the units, but it reacts in minutes.',
    gcp: 'Bigtable provisioned nodes',
    azure: 'Cosmos DB provisioned throughput',
  },
  {
    id: 'warm-throughput',
    term: 'Warm throughput',
    definition:
      'A DynamoDB setting that prepares a table or index for a stated number of reads and writes per second before a known spike.',
  },
  {
    id: 'dynamodb-target-utilization',
    term: 'Target utilization (DynamoDB auto scaling)',
    definition:
      'The share of provisioned capacity that auto scaling tries to keep in use, for example 70%. The gap above it absorbs short rises while auto scaling reacts.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd21-7-iops-cap',
    title: 'A volume at its IOPS cap',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'pg', kind: 'service', label: 'PostgreSQL', sub: 'wants 3,000/s', col: 0, row: 0 },
      { id: 'q', kind: 'queue', label: 'I/O queue', sub: 'depth 40', col: 1, row: 0 },
      { id: 'vol', kind: 'datastore', label: 'gp2 300 GiB', sub: 'cap 900 IOPS', col: 2, row: 0 },
      { id: 'nt', kind: 'note', label: 'depth=IOPS x lat', sub: '40 = 900 x 44 ms', col: 1, row: 1 },
    ],
    edges: [
      { id: 'e1', from: 'pg', to: 'q', kind: 'sync', label: 'page reads' },
      { id: 'e2', from: 'q', to: 'vol', kind: 'sync', label: '900 IOPS' },
    ],
    steps: [
      {
        caption: 'Normal load: PostgreSQL asks for 600 reads per second. The volume serves them at about 1 ms, and the queue holds less than one I/O.',
        active: ['pg', 'q', 'vol', 'e1', 'e2'],
        packet: 'e2',
      },
      {
        caption: 'The report starts and asks for 3,000 reads per second. The volume serves them from burst credits, and latency stays near 1 ms.',
        active: ['pg', 'q', 'vol', 'e1'],
        packet: 'e1',
      },
      {
        caption: 'The credits run out. The volume serves 900 per second. The extra requests wait, so the queue grows to about 40.',
        active: ['q', 'vol', 'e2'],
        failed: ['e2'],
      },
      {
        caption: "By Little's Law, latency = depth ÷ IOPS = 40 ÷ 900 ≈ 44 ms. The IOPS graph is flat, and latency and queue depth rise.",
        active: ['nt', 'q'],
      },
    ],
  },
  {
    id: 'd21-7-burst-bucket',
    title: 'The gp2 burst bucket',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'src', kind: 'note', label: 'baseline', sub: '3 IOPS per GiB', col: 0, row: 0 },
      { id: 'bkt', kind: 'queue', label: 'burst bucket', sub: '5.4M credits', col: 1, row: 0 },
      { id: 'use', kind: 'service', label: 'volume I/O', sub: 'up to 3,000/s', col: 2, row: 0 },
      { id: 'nt', kind: 'note', label: 'bucket empty', sub: 'I/O = baseline', col: 1, row: 1 },
    ],
    edges: [
      { id: 'in', from: 'src', to: 'bkt', kind: 'async', label: 'refill 900/s' },
      { id: 'out', from: 'bkt', to: 'use', kind: 'async', label: 'use 3,000/s' },
    ],
    steps: [
      {
        caption: 'A 300 GiB gp2 volume earns 900 credits per second. Below the baseline, credits collect up to 5.4 million.',
        active: ['src', 'bkt', 'in'],
        packet: 'in',
      },
      {
        caption: 'At 3,000 IOPS the volume spends 3,000 credits per second and earns 900. The bucket drains by 2,100 per second.',
        active: ['bkt', 'use', 'out', 'in'],
        packet: 'out',
      },
      {
        caption: 'After 5,400,000 ÷ 2,100 ≈ 2,570 s, about 43 minutes, the bucket is empty. The volume now gives 900 IOPS.',
        active: ['bkt', 'nt'],
        failed: ['bkt'],
      },
    ],
  },
  {
    id: 'd21-7-limit-chain',
    title: 'The lowest limit in the chain wins',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'app', kind: 'service', label: 'dashboards', sub: '10,000 IOPS need', col: 0, row: 0 },
      { id: 'inst', kind: 'service', label: 'db.m6g.large', sub: 'EBS base 3,600', col: 1, row: 0 },
      { id: 'vol', kind: 'datastore', label: 'gp3 volume', sub: '12,000 IOPS', col: 2, row: 0 },
      { id: 'nt', kind: 'note', label: 'lowest wins', sub: '3,600 IOPS', col: 1, row: 1 },
    ],
    edges: [
      { id: 'a1', from: 'app', to: 'inst', kind: 'sync', label: 'SQL' },
      { id: 'a2', from: 'inst', to: 'vol', kind: 'sync', label: 'EBS link' },
    ],
    steps: [
      {
        caption: 'The volume is set to 12,000 IOPS. The team expects 10,000 IOPS to fit.',
        active: ['vol'],
      },
      {
        caption: 'The instance can burst to 20,000 IOPS for about 30 minutes per day. Its baseline is 3,600 IOPS.',
        active: ['inst', 'a2'],
        packet: 'a2',
      },
      {
        caption: 'After the instance burst runs out, `EBSIOBalance%` is 0, and I/O is flat at 3,600 IOPS. The volume limit never binds.',
        active: ['inst', 'nt', 'a2'],
        failed: ['a2'],
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '21.7',
  title: 'Storage performance limits: IOPS, burst, and throttling',
  minutes: 25,
  objectives: [
    'Predict database latency from IOPS limits and burst-balance graphs, and select on-demand or provisioned capacity for two traffic shapes.',
    'Calculate the time until a gp2 burst bucket is empty, and the queue depth at an IOPS cap.',
    'Find the limit that binds first: volume IOPS, volume throughput, or the instance EBS bandwidth.',
  ],
  pretest: [
    {
      id: '21.7.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'An RDS database is on a 300 GiB gp2 volume. A report needs 3,000 IOPS for 90 minutes. CPU is 35%. What do you expect after about 45 minutes?',
      options: [
        {
          id: 'a',
          text: 'IOPS falls to 900 and stays flat. Read latency and queue depth rise. CPU stays about the same.',
          correct: true,
          why: 'The burst bucket empties after about 43 minutes. Then the volume gives its baseline of 3 × 300 = 900 IOPS, and the extra I/O waits in the queue.',
        },
        {
          id: 'b',
          text: 'Nothing changes: the volume supports 3,000 IOPS.',
          correct: false,
          why: '3,000 IOPS is the burst rate of a small gp2 volume, not its baseline. It holds only while credits remain.',
        },
        {
          id: 'c',
          text: 'CPU rises to 100% and the report slows down.',
          correct: false,
          why: 'Processes that wait for I/O do not use CPU. An I/O limit shows as flat IOPS with rising latency, not as high CPU.',
        },
      ],
      explanation:
        'A flat line on IOPS with rising latency and normal CPU is the signature of a storage cap.',
    },
    {
      id: '21.7.p2',
      type: 'choice',
      exercise: 'recall',
      prompt: 'What is the baseline IOPS of a 100 GiB EBS gp3 volume with no extra IOPS bought?',
      options: [
        {
          id: 'a',
          text: '3,000 IOPS, at any size.',
          correct: true,
          why: 'gp3 gives 3,000 IOPS and 125 MiB/s at any size, with no credits. You can buy more.',
        },
        {
          id: 'b',
          text: '300 IOPS: 3 per GiB.',
          correct: false,
          why: 'This is the gp2 rule. gp3 does not scale IOPS with size.',
        },
        {
          id: 'c',
          text: '3,000 IOPS for 30 minutes, then 300.',
          correct: false,
          why: 'gp3 has no burst bucket. Its baseline holds all the time.',
        },
      ],
      explanation:
        'For small volumes with a steady load above 3 IOPS per GiB, gp3 removes the burst cliff at no extra storage price on RDS.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'RDS for PostgreSQL runs on a 300 GiB gp2 volume. A nightly report starts at 01:00 and needs about 3,000 IOPS. `BurstBalance` falls from 100% to 0% by 01:43. Then `ReadIOPS` is flat at 900, and `ReadLatency` goes from 1 ms to 45 ms.',
    },
    {
      kind: 'p',
      text: '`DiskQueueDepth` rises to 40. Checkout p99 goes to 2.8 s. CPU stays at 35%. The on-call engineer wants to reboot the database. You must find the saturated resource and select the right action.',
    },
  ],
  segments: [
    {
      id: '21.7.s1',
      heading: 'IOPS, throughput, latency, and queue depth',
      blocks: [
        {
          kind: 'p',
          text: 'On EBS SSD volumes, one I/O of up to 256 KiB counts as one operation in {{term:iops|IOPS}}. {{term:throughput|Throughput}} is IOPS times the {{term:io-size|I/O size}}. PostgreSQL reads 8 KiB pages, so it usually hits an IOPS limit before a throughput limit.',
        },
        {
          kind: 'p',
          text: "By {{term:littles-law|Little's Law}} (lesson 01.3), {{term:queue-depth|queue depth}} equals IOPS times latency. At the cap, IOPS stays flat and the extra demand waits. So queue depth and latency rise together.",
        },
        { kind: 'diagram', diagramId: 'd21-7-iops-cap', caption: 'Step through the scenario volume before and after the cap.' },
        {
          kind: 'ask',
          question: 'A volume serves a flat 3,000 IOPS, and `DiskQueueDepth` is 60. What is the average I/O latency?',
          answer:
            'Latency = depth ÷ IOPS = 60 ÷ 3,000 = 0.02 s = 20 ms. A flat IOPS line with that latency means that the volume is at its cap.',
        },
      ],
    },
    {
      id: '21.7.s2',
      heading: 'gp2 burst credits and the gp3 baseline',
      blocks: [
        {
          kind: 'p',
          text: '{{term:gp2-volume|gp2}} gives a {{term:baseline-iops|baseline}} of 3 IOPS per GiB, minimum 100. Below 1,000 GiB, it can burst to 3,000 IOPS from a bucket of 5.4 million {{term:ebs-burst-credits|burst credits}}. The bucket refills at the baseline rate.',
        },
        { kind: 'diagram', diagramId: 'd21-7-burst-bucket', caption: 'Step through the bucket for the scenario volume.' },
        {
          kind: 'p',
          text: 'Time to empty = 5,400,000 ÷ (demand − baseline). {{term:burst-balance-metric|`BurstBalance`}} shows the bucket as a percentage. {{term:gp3-volume|gp3}} gives a fixed 3,000 IOPS and 125 MiB/s at any size, with no credits.',
        },
        {
          kind: 'p',
          text: 'On RDS for PostgreSQL, gp3 at 400 GiB or more gives a baseline of 12,000 IOPS and 500 MiB/s. RDS prices gp2 and gp3 storage the same per GB.',
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'A reboot does not refill burst credits. It also empties the buffer cache, so more reads go to the volume after the restart.',
        },
      ],
    },
    {
      id: '21.7.s3',
      heading: 'The instance is a limit too',
      blocks: [
        {
          kind: 'p',
          text: 'Each instance class has a maximum {{term:ebs-bandwidth|EBS bandwidth}} and IOPS. Smaller classes can burst to the maximum for about 30 minutes per 24 hours. RDS shows this burst as {{term:ebs-io-balance|`EBSIOBalance%` and `EBSByteBalance%`}}.',
        },
        { kind: 'diagram', diagramId: 'd21-7-limit-chain', caption: 'Step through a volume that is faster than its instance.' },
        {
          kind: 'p',
          text: 'Aurora has no volume IOPS to set. Aurora Standard charges per I/O. {{term:aurora-io-optimized|Aurora I/O-Optimized}} has no I/O charge and a higher instance and storage price. AWS suggests it when I/O is more than 25% of the Aurora bill.',
        },
        {
          kind: 'ask',
          question: '`EBSIOBalance%` is 0, and `ReadIOPS` is flat at 3,600. The gp3 volume has 12,000 IOPS. Which change fixes the latency?',
          answer:
            'An instance class with a baseline EBS limit above the need. More volume IOPS changes nothing, because the instance is the lowest limit in the chain.',
        },
      ],
    },
    {
      id: '21.7.s4',
      heading: 'DynamoDB: on-demand or provisioned',
      blocks: [
        {
          kind: 'p',
          text: 'This segment builds on lesson 10.4. {{term:on-demand-capacity|On-demand}} charges $0.625 per million write units and $0.125 per million read units. It serves up to double the previous peak at once. {{term:warm-throughput|Warm throughput}} can prepare a table for a known spike.',
        },
        {
          kind: 'p',
          text: '{{term:provisioned-capacity|Provisioned}} charges $0.00065 per WCU-hour and $0.00013 per RCU-hour. Auto scaling follows a {{term:dynamodb-target-utilization|target utilization}} and reacts in minutes. {{term:burst-capacity|Burst capacity}} covers only about 300 seconds of unused capacity.',
        },
        {
          kind: 'p',
          text: 'A fully used WCU costs about $0.18 per million writes, so on-demand costs about 3.5 times more per request. Provisioned is cheaper when the average use is above about 29% of what you provision.',
        },
        {
          kind: 'table',
          head: ['Traffic shape', 'Mode', 'Cost', 'Throttle risk'],
          rows: [
            ['Steady, ±10%', 'Provisioned, auto scaling at 70%', 'Lowest', 'Low'],
            ['Daily curve, 3x peak', 'Provisioned with auto scaling, or on-demand', 'Compare at the 29% break-even', 'Low with either'],
            ['50x spike for 2 minutes', 'On-demand with warm throughput set before the event', 'Higher per request, no idle cost', 'High with provisioned auto scaling'],
            ['New table, unknown load', 'On-demand', 'Higher per request', 'Low below 2x the previous peak'],
          ],
        },
      ],
    },
  ],
  worked: {
    title: 'Predict the burst cliff of the scenario volume and select the fix',
    problem: [
      {
        kind: 'p',
        text: 'The scenario volume is gp2, 300 GiB. The report needs 3,000 IOPS from 01:00 for about 90 minutes. Predict when the volume runs out of burst, what happens after, and select the fix.',
      },
    ],
    steps: [
      {
        text: 'Baseline = 3 IOPS × 300 GiB = 900 IOPS.',
        fade: 0,
      },
      {
        text: 'Net use of credits = 3,000 − 900 = 2,100 credits per second.',
        fade: 1,
      },
      {
        text: 'Time = 5,400,000 ÷ 2,100 ≈ 2,570 s ≈ 43 minutes. This matches the empty bucket at 01:43.',
        fade: 1,
      },
      {
        text: 'After that, the volume gives 900 IOPS against a demand of 3,000. The queue and the latency grow until client queries time out.',
        fade: 0,
      },
      {
        text: 'Options: change to gp3 (3,000 baseline, same RDS storage price), or grow gp2 to 1,000 GiB (3,000 baseline, 3.3 times the storage cost). Or move the report to a read replica.',
        fade: 0,
      },
      {
        text: 'Compare: gp3 removes the cliff at no extra cost and is an online change. The read replica also protects checkout from any future report load, at the cost of a second instance.',
        fade: 2,
      },
      {
        text: 'Check the next cap: the instance EBS baseline of `db.r6g.xlarge` must be above 3,000 IOPS, or the instance becomes the new limit.',
        fade: 2,
      },
    ],
    result:
      'The bucket empties after about 43 minutes, and checkout latency follows the 900 IOPS cap. Change to gp3 first. Consider a read replica for reports, and confirm the instance EBS limit.',
  },
  failureModes: [
    {
      title: 'Burst credits run out',
      symptom: 'Database latency jumps at the same time each night, and CPU is normal.',
      signals:
        '`BurstBalance` falls in a straight line to 0. Total IOPS is then flat at 3 × the size in GiB. `DiskQueueDepth` and read latency rise.',
      fix: 'Change to gp3, or grow the gp2 volume. Alarm on `BurstBalance` below 30%.',
    },
    {
      title: 'The instance EBS burst runs out',
      symptom: 'I/O-heavy queries slow down after about 30 minutes of load, though the volume is far below its IOPS setting.',
      signals: '`EBSIOBalance%` falls to 0. IOPS is flat at a value below the provisioned IOPS of the volume.',
      fix: 'Select an instance class with a higher baseline EBS bandwidth.',
    },
    {
      title: 'A spike on an on-demand table',
      symptom: 'The first minutes of a launch fail for some users, then recover.',
      signals:
        '`WriteThrottleEvents` in the first minutes of a 20x spike on a new table. The previous peak of the table was low.',
      fix: 'Set warm throughput before the event, or ramp the traffic. Check for a hot partition key (lesson 10.3).',
    },
  ],
  drill: {
    id: '21.7.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a', 'd'],
    prompt:
      'An agent wrote the storage and capacity config for four workloads. Review it against the capacity note at the top. Mark each line that will throttle or slow down under the stated load.',
    artifact: {
      title: 'data/capacity.tf (agent output)',
      language: 'hcl',
      lines: [
        '# Capacity note: orders-db nightly report needs ~3,000 IOPS for ~90 min.',
        '# analytics-db: dashboards need 10,000 IOPS steady, 09:00-18:00.',
        '# flash-sale table: 200 writes/s normal; 10,000 writes/s for 2 min at sale start.',
        '# ledger table: 1,500 writes/s all day, +/- 10%. All items are under 1 KB.',
        '',
        'resource "aws_db_instance" "orders" {',
        '  identifier        = "orders-prod"',
        '  engine            = "postgres"',
        '  instance_class    = "db.r6g.xlarge"',
        '  storage_type      = "gp2"',
        '  allocated_storage = 300',
        '  multi_az          = true',
        '}',
        '',
        'resource "aws_db_instance" "analytics" {',
        '  identifier        = "analytics-prod"',
        '  engine            = "postgres"',
        '  instance_class    = "db.m6g.large"',
        '  storage_type      = "gp3"',
        '  allocated_storage = 500',
        '  iops              = 12000',
        '}',
        '',
        'resource "aws_dynamodb_table" "flash_sale" {',
        '  name           = "flash-sale-orders"',
        '  billing_mode   = "PROVISIONED"',
        '  write_capacity = 300',
        '  read_capacity  = 300',
        '  hash_key       = "order_id"',
        '}',
        '# flash-sale auto scaling: min 300, max 12,000 WCU, target tracking at 70%',
        '',
        'resource "aws_dynamodb_table" "ledger" {',
        '  name           = "ledger-entries"',
        '  billing_mode   = "PROVISIONED"',
        '  write_capacity = 2200',
        '  hash_key       = "account_id"',
        '  range_key      = "entry_id"',
        '}',
        '# ledger auto scaling: min 1,800, max 3,000 WCU, target tracking at 70%',
      ],
    },
    defects: [
      {
        lines: [10, 11],
        title: 'gp2 at 300 GiB for a 90-minute load above its baseline',
        why: 'The baseline is 900 IOPS. At 3,000 IOPS the bucket empties in about 43 minutes. For the last 47 minutes of the report, every query on this database waits in the I/O queue, also checkout.',
        fix: 'Set `storage_type = "gp3"`. It gives 3,000 IOPS at any size for the same RDS storage price. Alarm on `DiskQueueDepth`.',
      },
      {
        lines: [18, 21],
        title: 'The instance EBS baseline is far below the volume IOPS',
        why: '`db.m6g.large` has a baseline of about 3,600 EBS IOPS and can burst higher for only about 30 minutes per day. A 9-hour need of 10,000 IOPS hits the instance limit, not the volume limit.',
        fix: 'Select a class with a baseline of at least 10,000 IOPS, such as `db.m6g.2xlarge` or larger. Check the EBS table of the instance type.',
      },
      {
        lines: [26, 31],
        title: 'Provisioned auto scaling for a 2-minute 50x spike',
        why: 'Auto scaling reacts in minutes, and burst capacity holds only about 300 seconds of unused 300 WCU. The 10,000 writes per second at sale start throttle for most of the spike.',
        fix: 'Use on-demand with warm throughput of 10,000 writes per second set before the sale. Or raise the provisioned minimum with a scheduled action before the sale.',
      },
    ],
    decoys: [
      {
        lines: [36, 40],
        why: 'The ledger is steady at about 1,500 writes per second. 2,200 WCU at a 70% target is correct, and provisioned mode is the cheapest mode for a steady load.',
      },
      {
        lines: [12],
        why: '`multi_az = true` is correct for the orders database. It does not change the volume IOPS limit.',
      },
    ],
    explanation:
      'Each defect is a limit lower in the chain than the one the agent tuned. The orders volume has a burst cliff. The analytics volume is faster than its instance. The flash-sale table depends on a reaction that is slower than the spike. For each workload, write the need, then check every limit on its path.',
  },
  retrieval: [
    {
      id: '21.7.r1',
      type: 'drill',
      exercise: 'drill',
      proofs: ['e', 'a'],
      prompt:
        'Incident drill. Checkout p99 is 2.8 s since 01:45. The orders database is RDS for PostgreSQL, Multi-AZ, on gp2. It is 02:00.',
      steps: [
        {
          id: 's1',
          situation: [
            {
              kind: 'metric',
              chart: {
                title: 'orders-prod: BurstBalance and CPUUtilization',
                unit: '%',
                x: ['01:00', '01:10', '01:20', '01:30', '01:40', '01:50', '02:00'],
                series: [
                  { label: 'BurstBalance', points: [100, 77, 54, 31, 7, 0, 0] },
                  { label: 'CPUUtilization', points: [35, 36, 35, 34, 36, 33, 35] },
                ],
              },
            },
            {
              kind: 'metric',
              chart: {
                title: 'orders-prod: ReadIOPS',
                unit: 'IOPS',
                x: ['01:00', '01:10', '01:20', '01:30', '01:40', '01:50', '02:00'],
                series: [{ label: 'ReadIOPS', points: [3000, 3000, 3000, 3000, 3000, 900, 900] }],
              },
            },
            {
              kind: 'metric',
              chart: {
                title: 'orders-prod: DiskQueueDepth, ReadLatency, DatabaseConnections',
                unit: 'count / ms',
                x: ['01:00', '01:10', '01:20', '01:30', '01:40', '01:50', '02:00'],
                series: [
                  { label: 'DiskQueueDepth', points: [3, 3, 3, 3, 3, 40, 41] },
                  { label: 'ReadLatency ms', points: [1, 1, 1, 1, 1, 44, 45] },
                  { label: 'DatabaseConnections', points: [120, 121, 119, 122, 125, 310, 480] },
                ],
              },
            },
          ],
          prompt: 'Which resource is saturated?',
          options: [
            {
              id: 'a',
              text: 'The volume IOPS: the burst credits are gone, and the volume is at its 900 IOPS baseline.',
              correct: true,
              why: 'BurstBalance reached 0, ReadIOPS is flat at 900 (3 × 300 GiB), and queue depth and latency rose together. 41 ÷ 900 ≈ 45 ms, as Little\'s Law predicts.',
            },
            {
              id: 'b',
              text: 'CPU on the database.',
              correct: false,
              why: 'This is a false lead. CPU is flat at about 35% for the whole hour. Processes that wait for I/O do not use CPU.',
            },
            {
              id: 'c',
              text: 'The connection limit of the database.',
              correct: false,
              why: 'The connection count rises as an effect: queries take longer, so each request holds a connection longer, and pools open more. It is not the cause.',
            },
            {
              id: 'd',
              text: 'The network between the API and the database.',
              correct: false,
              why: 'The latency rise is in `ReadLatency`, which RDS measures at the volume. A network problem would not flatten the IOPS line at exactly 900.',
            },
          ],
        },
        {
          id: 's2',
          situation: [
            {
              kind: 'artifact',
              artifact: {
                title: 'SELECT pid, wait_event_type, wait_event, query_start, left(query, 60) FROM pg_stat_activity WHERE state = \'active\'',
                language: 'text',
                lines: [
                  '  pid  | wait_event_type |  wait_event  | query_start |                         query',
                  ' 48113 | IO              | DataFileRead | 01:00:02    | /* nightly_revenue_report */ SELECT o.region, sum(oi.total',
                  ' 51207 | IO              | DataFileRead | 01:59:41    | SELECT * FROM carts WHERE id = $1',
                  ' 51219 | IO              | DataFileRead | 01:59:42    | SELECT * FROM order_items WHERE order_id = $1',
                  ' 51230 | IO              | DataFileRead | 01:59:42    | INSERT INTO orders (id, customer_id, total) VALUES ($1',
                  '(312 rows)',
                ],
              },
            },
          ],
          prompt: 'What is the first mitigation?',
          options: [
            {
              id: 'a',
              text: 'Cancel the report query with `pg_cancel_backend(48113)`, and pause its schedule until the fix.',
              correct: true,
              why: 'The report is the source of the 3,000 IOPS demand. Without it, the demand falls below 900 IOPS, the queue drains in seconds, and credits start to refill.',
            },
            {
              id: 'b',
              text: 'Reboot the database instance.',
              correct: false,
              why: 'A reboot does not refill burst credits. It drops all connections and empties the buffer cache, so after the restart even more reads hit the capped volume. The report job may also start again.',
            },
            {
              id: 'c',
              text: 'Change to a larger instance class.',
              correct: false,
              why: 'The limit is the gp2 volume baseline, which depends on the volume size, not the instance. On Multi-AZ, the class change also causes a failover.',
            },
            {
              id: 'd',
              text: 'Raise `max_connections` so that waiting requests get a connection.',
              correct: false,
              why: 'More connections send more I/O to the same capped volume. The queue and the latency grow further.',
            },
          ],
        },
        {
          id: 's3',
          situation: [
            {
              kind: 'p',
              text: 'At 02:03 the report is cancelled. Checkout p99 is back to 180 ms at 02:05. The report must still run tonight.',
            },
          ],
          prompt: 'Which follow-up do you select?',
          options: [
            {
              id: 'a',
              text: 'Change the storage to gp3. It is an online change, but storage optimization takes time, and the next storage change must wait 6 hours.',
              correct: true,
              why: 'gp3 gives 3,000 IOPS at any size for the same RDS price, so the report no longer has a cliff. Run the report after the optimization ends.',
            },
            {
              id: 'b',
              text: 'Change to io2 with 20,000 IOPS.',
              correct: false,
              why: 'It works, but it costs much more per GB and per IOPS. The need is 3,000 IOPS, which gp3 gives at no extra cost.',
            },
            {
              id: 'c',
              text: 'Set `statement_timeout = 1s` for all roles.',
              correct: false,
              why: 'This kills the report and many valid queries. It hides the capacity problem and adds errors.',
            },
          ],
        },
        {
          id: 's4',
          situation: [{ kind: 'p', text: 'You write the first three timeline lines for the incident record.' }],
          prompt: 'Which three lines are correct?',
          options: [
            {
              id: 'a',
              text: '01:00 the nightly report starts at about 3,000 IOPS on a 300 GiB gp2 volume. About 01:43 burst credits reach 0; IOPS is capped at 900, checkout p99 2.8 s. 02:03 the report is cancelled; p99 recovers by 02:05.',
              correct: true,
              why: 'Each line has a time, the evidence, and the effect. The cause chain is clear: report, empty bucket, cap, latency, mitigation.',
            },
            {
              id: 'b',
              text: '01:45 database slow. 01:50 high connection count. 02:03 database recovers.',
              correct: false,
              why: 'The lines record symptoms only. They do not show the cause, and the last line credits the database for the cancel action.',
            },
            {
              id: 'c',
              text: '01:00 report starts. 01:45 database CPU problem. 02:03 instance rebooted.',
              correct: false,
              why: 'The CPU line follows the false lead, and the reboot never happened. A timeline must state what the evidence shows.',
            },
          ],
        },
      ],
      debrief: [
        'The signature of a storage cap: a flat IOPS line, rising latency and queue depth, and normal CPU.',
        'BurstBalance fell in a straight line, so the load was steadily above the baseline. The time to empty matched 5,400,000 ÷ 2,100.',
        'The first mitigation removed the demand. The follow-up removed the cliff with gp3 at the same price.',
        'Add alarms on `BurstBalance` below 30% and on `DiskQueueDepth`, and move reports off the primary.',
      ],
      explanation:
        'When latency rises and CPU does not, look at the storage limits first. Find the flat line, then find the workload that pushes against it.',
    },
    {
      id: '21.7.r2',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d', 'a'],
      prompt:
        'A 200 GiB gp2 volume starts with a full burst bucket of 5.4 million credits. A batch job drives a steady 2,400 IOPS. After how many minutes does the volume fall to its baseline?',
      unit: 'minutes',
      answer: 50,
      tolerance: { kind: 'abs', value: 5 },
      steps: [
        'Baseline = 3 × 200 = 600 IOPS.',
        'Net drain = 2,400 − 600 = 1,800 credits per second.',
        'Time = 5,400,000 ÷ 1,800 = 3,000 s = 50 minutes.',
      ],
      explanation:
        'After 50 minutes, the volume gives 600 IOPS against a demand of 2,400. Use the formula in every review of a gp2 volume with a batch load.',
    },
    {
      id: '21.7.r3',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d', 'c'],
      prompt:
        'A DynamoDB table takes a steady 1,000 writes per second (items under 1 KB) for a 30-day month. How many dollars per month more does on-demand cost than provisioned at a 70% target utilization? Use $0.625 per million writes and $0.00065 per WCU-hour.',
      unit: '$ per month',
      answer: 950,
      tolerance: { kind: 'ratio', factor: 1.5 },
      steps: [
        'Writes: 1,000 × 86,400 × 30 = 2,592 million. On-demand: 2,592 × $0.625 ≈ $1,620.',
        'Provisioned units: 1,000 ÷ 0.7 ≈ 1,430 WCU. Hours: 720.',
        'Provisioned: 1,430 × 720 × $0.00065 ≈ $670.',
        'Difference: $1,620 − $670 ≈ $950 per month.',
      ],
      explanation:
        'At 70% utilization, provisioned costs about 40% of on-demand. The break-even is near 29% average utilization. Check the current price page before a decision.',
    },
    {
      id: '21.7.r4',
      type: 'choice',
      exercise: 'tradeoff',
      justify: true,
      proofs: ['c'],
      prompt:
        'Two new DynamoDB tables. A `ledger` table has a steady 1,500 writes per second all day. A `drops` table has 50 writes per second, and 25,000 writes per second for 90 seconds at each product drop. Drops happen twice a week, at known times. Which capacity modes do you select?',
      options: [
        {
          id: 'a',
          text: 'Ledger: provisioned with auto scaling at 70%. Drops: on-demand, with warm throughput set for 25,000 writes per second before each drop.',
          correct: true,
          why: 'The steady table is far above the 29% break-even, so provisioned is cheaper. The spike table is idle most of the time and needs capacity at once, which on-demand with warm throughput gives.',
        },
        {
          id: 'b',
          text: 'Both provisioned with auto scaling at 70%.',
          correct: false,
          why: 'The drop spike lasts 90 seconds. Auto scaling reacts in minutes, and burst capacity holds about 300 seconds of the low base. Most drop writes throttle.',
        },
        {
          id: 'c',
          text: 'Both on-demand.',
          correct: false,
          why: 'Ledger works, but costs about 2.4 times more each month for a load that does not change. The drops table still needs warm throughput, because its previous peak is low.',
        },
        {
          id: 'd',
          text: 'Ledger on-demand, drops provisioned at 25,000 WCU all the time.',
          correct: false,
          why: 'This is the inverse of the right choice. 25,000 WCU kept all week costs about $11,700 per month for a table that uses it for 3 minutes a week.',
        },
      ],
      explanation:
        'Match the mode to the shape: steady load fits provisioned, short and rare spikes fit on-demand. Prepare any known spike with warm throughput, or a scheduled scale-up.',
    },
    {
      id: '21.7.r5',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'An RDS instance has a gp3 volume with 16,000 IOPS. Under a steady load, `ReadIOPS` is flat at 3,600, `EBSIOBalance%` is 0, and `BurstBalance` has no data. Which limit binds?',
      options: [
        {
          id: 'a',
          text: 'The EBS baseline of the instance class.',
          correct: true,
          why: '`EBSIOBalance%` at 0 shows that the instance burst is used up. The instance now limits I/O to its baseline, which is below the volume setting.',
        },
        {
          id: 'b',
          text: 'The gp3 burst credits.',
          correct: false,
          why: 'gp3 has no burst credits. That is why `BurstBalance` has no data.',
        },
        {
          id: 'c',
          text: 'The volume IOPS setting.',
          correct: false,
          why: 'The volume allows 16,000 IOPS, and the flat line is at 3,600. Something lower in the chain binds.',
        },
        {
          id: 'd',
          text: 'The throughput limit of the volume.',
          correct: false,
          why: 'At 8 KiB per I/O, 3,600 IOPS is about 28 MiB/s, far below the gp3 baseline of 125 MiB/s.',
        },
      ],
      explanation:
        'Read the metrics of each limit in the chain: the volume credits, the volume IOPS and throughput, and the instance EBS balance. The flat line matches the lowest one.',
    },
  ],
  checklist: [
    'The design states the IOPS and throughput need at peak, including batch jobs and reports.',
    'No database runs on gp2 under 1,000 GiB with a steady load above its baseline.',
    'The instance EBS baseline is at or above the volume limit and the stated need.',
    'Alarms exist on `BurstBalance`, `EBSIOBalance%`, and `DiskQueueDepth`.',
    'The DynamoDB capacity mode matches the traffic shape, and the note gives the break-even number.',
  ],
  glossary: [
    'iops',
    'io-size',
    'queue-depth',
    'gp2-volume',
    'gp3-volume',
    'baseline-iops',
    'ebs-burst-credits',
    'burst-balance-metric',
    'ebs-bandwidth',
    'ebs-io-balance',
    'aurora-io-optimized',
    'on-demand-capacity',
    'provisioned-capacity',
    'warm-throughput',
    'dynamodb-target-utilization',
  ],
};
