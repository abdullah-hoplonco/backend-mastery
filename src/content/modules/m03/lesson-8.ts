import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const diagrams: Diagram[] = [
  {
    id: 'd03-request-path',
    title: 'Latency of each hop in a checkout request',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'cl', kind: 'client', label: 'API client', sub: 'internet', col: 0, row: 1 },
      { id: 'lb', kind: 'balancer', label: 'Load balancer', sub: 'eu-west-1a', col: 1, row: 0 },
      { id: 'svc', kind: 'service', label: 'Checkout svc', sub: 'eu-west-1a', col: 1, row: 1 },
      { id: 'rd', kind: 'cache', label: 'Redis', sub: 'eu-west-1a', col: 1, row: 2 },
      { id: 'db', kind: 'datastore', label: 'PostgreSQL', sub: 'primary, 1b', col: 2, row: 1 },
      { id: 'fr', kind: 'external', label: 'Fraud API', sub: 'us-east-1', col: 3, row: 1 },
    ],
    edges: [
      { id: 'e-cl', from: 'cl', to: 'lb', kind: 'sync', label: 'HTTPS' },
      { id: 'e-lb', from: 'lb', to: 'svc', kind: 'sync', label: '0.5 ms' },
      { id: 'e-rd', from: 'svc', to: 'rd', kind: 'sync', label: '0.5 ms' },
      { id: 'e-db', from: 'svc', to: 'db', kind: 'sync', label: '3 x 1.8 ms' },
      { id: 'e-fr', from: 'svc', to: 'fr', kind: 'sync', label: '70 + 30 ms', labelSide: 'b' },
    ],
    groups: [
      { id: 'g1a', label: 'AZ eu-west-1a', col: 1, row: 0, w: 1, h: 3 },
      { id: 'g1b', label: 'AZ eu-west-1b', col: 2, row: 0, w: 1, h: 3 },
      { id: 'gue', label: 'region us-east-1', col: 3, row: 0, w: 1, h: 3 },
    ],
    steps: [
      {
        caption: 'The load balancer forwards the request to a checkout pod in the same zone. The hop costs about 0.5 ms.',
        active: ['lb', 'svc', 'e-lb'],
        packet: 'e-lb',
      },
      {
        caption: 'Checkout reads the cart from Redis in the same zone: about 0.5 ms including the network.',
        active: ['svc', 'rd', 'e-rd'],
        packet: 'e-rd',
      },
      {
        caption: 'Checkout runs 3 queries, one after another, on the primary in the other zone. Each costs 1 ms RTT plus 0.8 ms execution.',
        active: ['svc', 'db', 'e-db', 'g1b'],
        packet: 'e-db',
      },
      {
        caption: 'Checkout calls the fraud API in another region on a warm connection: 70 ms RTT plus 30 ms server time.',
        active: ['svc', 'fr', 'e-fr', 'gue'],
        packet: 'e-fr',
      },
      {
        caption: 'Total: about 107 ms. The cross-region call is 94% of it. Optimize that hop first; the other hops do not matter yet.',
        active: ['e-fr'],
        failed: ['e-fr'],
      },
    ],
  },
  {
    id: 'd03-8-copy-bottleneck',
    title: 'The slowest stage sets the copy rate',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 's3', kind: 'datastore', label: 'S3 bucket', sub: 'parallel GETs', col: 0, row: 0 },
      { id: 'wk', kind: 'service', label: 'Restore worker', sub: 'NIC 12.5 Gbit/s', col: 1, row: 0 },
      { id: 'vol', kind: 'datastore', label: 'EBS gp3', sub: '125 MB/s base', col: 2, row: 1 },
      { id: 'pg', kind: 'process', label: 'pg_restore', sub: '4 jobs', col: 3, row: 0 },
    ],
    edges: [
      { id: 'get', from: 's3', to: 'wk', kind: 'sync', label: 'dump files' },
      { id: 'stage', from: 'wk', to: 'vol', kind: 'sync', label: 'write' },
      { id: 'load', from: 'vol', to: 'pg', kind: 'sync', label: 'read' },
    ],
    groups: [{ id: 'host', label: 'one EC2 instance', col: 1, row: 0, w: 3, h: 2 }],
    steps: [
      {
        caption: 'S3 delivers several GB/s when the worker uses many parallel GET requests. It is not the limit here.',
        active: ['s3', 'wk', 'get'],
        packet: 'get',
      },
      {
        caption: 'The instance NIC can burst to 12.5 Gbit/s, about 1.5 GB/s. Its baseline is lower, but still above the next stage.',
        active: ['wk'],
      },
      {
        caption: 'The gp3 volume gives 125 MB/s at its baseline, unless the team provisions more. All data passes through it twice: write, then read.',
        active: ['wk', 'vol', 'pg', 'stage', 'load'],
        failed: ['vol'],
        packet: 'stage',
      },
      {
        caption: 'The copy runs at the rate of the slowest stage. 400 GB at 125 MB/s takes 3,200 s, about 53 minutes, before the restore work starts.',
        active: ['vol'],
        failed: ['vol'],
      },
    ],
  },
];

export const glossary: GlossaryTerm[] = [
  {
    id: 'latency',
    term: 'Latency',
    definition:
      'The time from the start of an operation to its result, for example from sending a request to getting the last byte of the response.',
  },
  {
    id: 'throughput',
    term: 'Throughput',
    definition:
      'The amount of data or work per unit of time, for example MB/s or requests per second. The slowest stage of a path sets the throughput of the whole path.',
  },
  {
    id: 'propagation-delay',
    term: 'Propagation delay',
    definition:
      'The time a signal needs to travel a distance. In optical fiber, light covers about 200 km per millisecond. No software change can decrease it.',
  },
  {
    id: 'availability-zone',
    term: 'Availability zone',
    definition:
      'One or more data centers in a region, with separate power and network. Zones in one region are up to about 100 km apart. A round trip between them takes about 0.5 to 2 ms.',
    aws: 'Availability Zone (AZ)',
    gcp: 'Zone',
    azure: 'Availability zone',
  },
  {
    id: 'cloud-region',
    term: 'Region',
    definition:
      'A geographic area with several availability zones, for example `eu-west-1` in Ireland. Round trips between regions take tens to hundreds of milliseconds.',
    aws: 'Region',
    gcp: 'Region',
    azure: 'Region',
  },
  {
    id: 'latency-budget',
    term: 'Latency budget',
    definition:
      'The share of a latency target that each hop or step of a request may use. The sum of the serial steps must stay below the target.',
  },
  {
    id: 'critical-path',
    term: 'Critical path',
    definition:
      'The longest chain of steps that must run one after another in a request. Its length sets the minimum latency. Parallel work outside it does not add time.',
  },
  {
    id: 'burst-baseline',
    term: 'Burst and baseline',
    definition:
      'Two limits of a cloud resource. The baseline is the rate it can keep for hours. The burst is a higher rate for a short time, often shown as "up to".',
    aws: 'EC2 and EBS baseline and burst bandwidth',
  },
];

export const lesson: Lesson = {
  id: '03.8',
  title: 'Latency and throughput numbers',
  minutes: 25,
  objectives: [
    'Estimate the latency of a request path from latency constants, and check a throughput claim against the reference card.',
    'Calculate the minimum round-trip time from the fiber distance.',
    'Calculate the transfer time of a large copy from the slowest stage on its path.',
  ],
  pretest: [
    {
      id: '03.8.p1',
      type: 'choice',
      exercise: 'recall',
      prompt: 'What is a typical round-trip time between AWS `eu-west-1` (Ireland) and `us-east-1` (Virginia)?',
      options: [
        {
          id: 'a',
          text: 'About 70 ms.',
          correct: true,
          why: 'The fiber path is about 6,000 to 7,000 km. Physics alone gives about 60 ms, and real routes add some more.',
        },
        {
          id: 'b',
          text: 'About 7 ms.',
          correct: false,
          why: 'This is ten times too small. Agents and engineers often use a same-region number for a cross-region call, and the budget fails.',
        },
        {
          id: 'c',
          text: 'About 700 ms.',
          correct: false,
          why: 'This is ten times too large. The fiber minimum to the other side of the earth is about 200 ms, and real routes stay well below 700 ms.',
        },
      ],
      explanation:
        'Round trips across the Atlantic are 60 to 100 ms. Europe to East Asia is 150 to 250 ms. Learn these orders of magnitude.',
    },
    {
      id: '03.8.p2',
      type: 'choice',
      exercise: 'predict',
      prompt: 'A handler makes two calls that each take 50 ms. The second call does not need the result of the first. What is the minimum handler latency?',
      options: [
        {
          id: 'a',
          text: 'About 50 ms, if the calls run in parallel.',
          correct: true,
          why: 'Independent calls can run at the same time. The latency is the slower of the two.',
        },
        {
          id: 'b',
          text: 'About 100 ms in all cases.',
          correct: false,
          why: '100 ms is the sequential time. Code often runs independent calls one after another without need.',
        },
        {
          id: 'c',
          text: 'About 25 ms, because the work is shared.',
          correct: false,
          why: 'Parallel calls do not make each call faster. The minimum is the longest single call.',
        },
      ],
      explanation:
        'Serial steps add. Parallel steps take the maximum. Only the critical path counts.',
    },
    {
      id: '03.8.p3',
      type: 'choice',
      exercise: 'estimate',
      prompt: 'A link runs at a steady 10 Gbit/s. About how long does it take to move 10 GB over it?',
      options: [
        {
          id: 'a',
          text: 'About 8 s.',
          correct: true,
          why: '10 Gbit/s is 1.25 GB/s. 10 GB / 1.25 GB/s = 8 s.',
        },
        {
          id: 'b',
          text: 'About 1 s.',
          correct: false,
          why: 'This mixes bits and bytes. Network speeds use bits, file sizes use bytes, and the factor is 8.',
        },
        {
          id: 'c',
          text: 'About 80 s.',
          correct: false,
          why: 'This applies the factor of 8 in the wrong direction, or twice. Write the units in each step to catch it.',
        },
      ],
      explanation: 'Divide a bit rate by 8 to get bytes per second. The most common throughput error in design notes is this factor of 8.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'An agent changed the checkout service in `eu-west-1` to read customer profiles from the primary database in `us-east-1`, "for a single source of truth". The pull request said "adds about 5 ms".',
    },
    {
      kind: 'p',
      text: 'After the deploy, checkout p50 latency increased from 40 ms to 190 ms. The handler makes two queries, one after another, to the database in Virginia. Each query costs one round trip of about 72 ms.',
    },
    {
      kind: 'trace',
      title: 'POST /checkout after the change',
      spans: [
        { name: 'POST /checkout', service: 'checkout', start: 0, duration: 189, depth: 0 },
        { name: 'redis GET cart', service: 'checkout', start: 1, duration: 0.5, depth: 1 },
        { name: 'SELECT customer', service: 'pg us-east-1', start: 2, duration: 73, depth: 1 },
        { name: 'SELECT addresses', service: 'pg us-east-1', start: 76, duration: 74, depth: 1 },
        { name: 'INSERT order', service: 'pg eu-west-1', start: 152, duration: 4, depth: 1 },
        { name: 'POST /check', service: 'risk-svc', start: 157, duration: 31, depth: 1 },
      ],
    },
    {
      kind: 'p',
      text: 'The same pull request claims that the launch backfill copies 400 GB "in under a minute on a 10 Gbit/s instance". A reference card of numbers catches both claims in the review.',
    },
  ],
  segments: [
    {
      id: '03.8.s1',
      heading: 'The latency numbers to know',
      blocks: [
        {
          kind: 'p',
          text: '{{term:latency}} estimates start from a small set of numbers. The table runs from nanoseconds to hundreds of milliseconds, more than six orders of magnitude. Know the orders of magnitude, and measure your own system for exact values.',
        },
        {
          kind: 'table',
          head: ['Operation', 'Typical time (2026 cloud)'],
          rows: [
            ['Main memory reference', '100 ns'],
            ['Read 1 MB sequentially from memory', '50 to 100 µs'],
            ['Random 4 KB read, local NVMe SSD', '0.1 ms'],
            ['Round trip in the same zone', '0.1 to 0.3 ms'],
            ['Random 4 KB read, network volume (EBS gp3)', '0.5 to 2 ms'],
            ['Round trip between zones in one region', '0.5 to 2 ms'],
            ['Round trip US East to US West', '60 to 70 ms'],
            ['Round trip US East to EU West', '65 to 80 ms'],
            ['Round trip Europe to East Asia', '150 to 250 ms'],
          ],
        },
        {
          kind: 'notice',
          level: 'note',
          text: 'A same-zone call through a real stack, with TLS, a proxy and serialization, often takes 0.5 to 1 ms. Use the network number as a floor, not as the total.',
        },
      ],
    },
    {
      id: '03.8.s2',
      heading: 'Physics sets the floor',
      blocks: [
        {
          kind: 'p',
          text: 'Light in fiber travels at about 200,000 km/s. So the {{term:propagation-delay}} is about 5 µs per km in one direction, or 1 ms of round trip per 100 km. Real fiber routes are 1.3 to 2 times longer than the straight line.',
        },
        {
          kind: 'table',
          head: ['Fiber distance', 'Minimum RTT', 'Example'],
          rows: [
            ['50 km', '0.5 ms', 'Zones in one region (AWS: under 100 km)'],
            ['1,000 km', '10 ms', 'Amsterdam to Milan'],
            ['6,000 km', '60 ms', 'Ireland to Virginia'],
            ['10,000 km', '100 ms', 'Frankfurt to Singapore, straight line'],
          ],
        },
        {
          kind: 'ask',
          question: 'Why can faster servers or better code not fix a slow cross-region call?',
          answer:
            'Most of the time is propagation delay in the fiber. It depends only on distance. To make it shorter, you must move the data or the computation closer, or make fewer round trips.',
        },
      ],
    },
    {
      id: '03.8.s3',
      heading: 'Add up a request path',
      blocks: [
        {
          kind: 'p',
          text: 'Draw the path and give each hop its number. Serial steps add. Parallel steps cost the slowest one. The {{term:critical-path}} is the longest chain of serial steps, and it sets the latency.',
        },
        {
          kind: 'diagram',
          diagramId: 'd03-request-path',
          caption: 'Each hop gets its cost from the table. The hop that crosses a {{term:cloud-region}} costs more than all others together.',
        },
        {
          kind: 'p',
          text: 'A {{term:latency-budget}} gives each hop a share of the target. Check that the budget uses the right row of the table for each hop. A cross-{{term:availability-zone}} hop costs about 1 ms. A cross-region hop costs about 70 ms or more.',
        },
      ],
    },
    {
      id: '03.8.s4',
      heading: 'Round trips multiply',
      blocks: [
        {
          kind: 'p',
          text: 'One cross-zone query costs about 1 ms of network time. A loop that runs 200 queries one after another costs 200 ms. The same loop in one zone costs about 40 ms, and in one batched query it costs about 2 ms.',
        },
        {
          kind: 'table',
          head: ['Pattern', 'Round trips', 'Time across zones (1 ms RTT)'],
          rows: [
            ['One batched query', '1', '1 ms + execution'],
            ['20 calls in a sequential loop', '20', '20 ms + execution'],
            ['20 calls in parallel', '1 (plus the slowest tail)', 'about 1 to 3 ms'],
            ['New TCP + TLS 1.3 connection per call', '+2 per call', '+2 ms per call'],
            ['Same loop, cross-region (70 ms RTT)', '20', '1,400 ms'],
          ],
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'A database failover can move the primary to another zone. A chatty endpoint that was fast in one zone then becomes several times slower, with no code change.',
        },
      ],
    },
    {
      id: '03.8.s5',
      heading: 'The throughput reference card',
      blocks: [
        {
          kind: 'p',
          text: 'Latency answers "how long does one operation take". {{term:throughput}} answers "how much per second". Large copies, backups and restores depend on throughput. Check every agent claim against these orders of magnitude.',
        },
        {
          kind: 'table',
          head: ['Resource', 'Sustained throughput', 'Review trap'],
          rows: [
            ['Memory, one core, sequential', 'about 10 GB/s', 'Rarely the limit for services'],
            ['Memory, one server, all channels', '100 to 400 GB/s', 'Shared by all cores'],
            ['Local NVMe SSD, one drive', '2 to 7 GB/s sequential, 100,000+ random 4 KB reads/s', 'Instance store data is lost when the instance stops'],
            ['Network volume, EBS gp3', '125 MB/s and 3,000 IOPS baseline', 'More only when provisioned; the instance has its own EBS limit'],
            ['Instance network, "up to 12.5 Gbit/s"', 'Burst value; the baseline is lower on small sizes', 'Use the baseline for long copies'],
            ['One TCP flow in AWS, outside a placement group', '5 Gbit/s', 'Use parallel flows for more'],
            ['One TCP flow across regions', 'window / RTT, 6 MB / 70 ms ≈ 690 Mbit/s', 'Long paths need large buffers'],
            ['Link of 10 Gbit/s', '1.25 GB/s', 'Divide bits by 8 for bytes'],
            ['S3, one key prefix', '5,500 GET and 3,500 PUT requests/s', 'Spread keys over prefixes'],
          ],
        },
        {
          kind: 'notice',
          level: 'note',
          text: 'Bytes also cost money. Traffic between zones is billed, and internet egress costs several times more per GB. Module M16 gives the prices.',
        },
      ],
    },
    {
      id: '03.8.s6',
      heading: 'Check a throughput claim',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'List every stage that the data passes: source, network, disk, process.',
            'Write the limit of each stage from the card. Use the {{term:burst-baseline|baseline}}, not the burst, for copies longer than a few minutes.',
            'Convert all limits to one unit, for example MB/s. Divide bit rates by 8.',
            'Take the slowest stage. Time = size / slowest rate.',
            'Compare with the claim. A difference of 3 times or more is a finding.',
          ],
        },
        {
          kind: 'diagram',
          diagramId: 'd03-8-copy-bottleneck',
          caption: 'A fast NIC does not help when a gp3 volume at its baseline sits on the path.',
        },
        {
          kind: 'ask',
          question: 'An agent says "the instance has 12.5 Gbit/s, so 400 GB takes 32 s". Name two errors before you look at the disk.',
          answer:
            'First, 400 GB / 12.5 treats Gbit/s as GB/s. 12.5 Gbit/s is about 1.56 GB/s, so even the burst needs about 256 s. Second, "up to 12.5 Gbit/s" is a burst value. A copy of several minutes runs near the lower baseline.',
        },
      ],
    },
  ],
  worked: {
    title: 'Estimate the latency of a checkout request',
    problem: [
      {
        kind: 'p',
        text: 'A checkout pod runs in zone `eu-west-1a`. Per request, it reads one Redis key in the same zone. It runs 3 sequential queries on the PostgreSQL primary in `eu-west-1b`, each with 0.8 ms of execution. It reads a 4 KB rule file from local NVMe SSD. Then it calls a fraud API in `us-east-1` on a warm connection; the fraud server needs 30 ms.',
      },
    ],
    steps: [
      {
        text: 'Load balancer to pod, same zone: about 0.5 ms with the proxy.',
        fade: 0,
      },
      {
        text: 'Redis GET in the same zone: about 0.5 ms including the network.',
        fade: 1,
      },
      {
        text: 'Database queries: 3 × (1 ms cross-zone RTT + 0.8 ms execution) = 5.4 ms.',
        fade: 1,
      },
      {
        text: 'Rule file from local NVMe: about 0.1 ms.',
        fade: 0,
      },
      {
        text: 'Fraud call: 1 RTT of about 70 ms on the warm connection + 30 ms server time = 100 ms.',
        fade: 2,
      },
      {
        text: 'Total: 0.5 + 0.5 + 5.4 + 0.1 + 100 ≈ 107 ms. The fraud call is about 94% of the total.',
        fade: 1,
      },
    ],
    result:
      'Estimate about 107 ms. To decrease it, use a fraud endpoint in `eu-west-1`, which removes about 70 ms. Running the fraud call in parallel with the queries saves only about 6 ms.',
  },
  failureModes: [
    {
      title: 'A cross-region call on the critical path',
      symptom: 'p50 latency jumps by a multiple of 70 ms right after a deploy. Error rates stay normal.',
      signals:
        'Traces show sequential spans of 70 ms or more to a service or database in another region. Each span has almost no server time.',
      fix: 'Read from a replica or cache in the local region, or move the call off the critical path. Do not accept "adds 5 ms" for any cross-region hop.',
    },
    {
      title: 'Failover makes a chatty endpoint slow',
      symptom: 'After a database failover, one endpoint becomes 3 to 5 times slower. Other endpoints change little.',
      signals:
        'Latency steps up at the time of the event "Multi-AZ instance failover completed". Traces of the slow endpoint show hundreds of short database spans.',
      fix: 'Batch the queries, or fetch the data in one query with a join. Test latency with the primary in the other zone.',
    },
    {
      title: 'A restore takes hours instead of minutes',
      symptom: 'During an incident, a database restore that the runbook estimated at 10 minutes is still running after an hour.',
      signals:
        'CloudWatch `VolumeWriteBytes` on the staging volume is flat at about 7.5 GB per minute, which is 125 MB/s, the gp3 baseline. Instance network and CPU are far below their limits.',
      fix: 'Provision volume throughput before the restore, or restore straight to the target. Measure a real restore once per quarter, and write the measured rate in the runbook.',
    },
  ],
  drill: {
    id: '03.8.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'd'],
    prompt:
      'An agent wrote a latency budget and a backfill plan for a new feature on the product page in `eu-west-1`. Mark the lines where an estimate is wrong by an order of magnitude or more.',
    artifact: {
      title: 'design-notes/recently-viewed.md',
      language: 'markdown',
      lines: [
        '## Design: "recently viewed" on the product page (eu-west-1)',
        'Budget for the new backend work: p50 30 ms.',
        '',
        '### Steps',
        '- product-api calls history-svc (same region, can be another AZ): 1 ms',
        '- history-svc reads the last 20 item ids from Redis (same AZ): 0.5 ms',
        '- history-svc calls catalog-svc GET /items/{id} for each id in a for-await loop (cross-AZ): 1 ms',
        '- catalog-svc reads each item by primary key from PostgreSQL (same AZ): 1 ms',
        '- Prices come from pricing-svc in us-east-1 (single source of truth): 5 ms',
        '- Response: 20 items × 2 KB = 40 KB on a warm connection',
        '',
        'Total: about 8.5 ms. Well inside the 30 ms budget.',
        '',
        '### Launch backfill',
        '- Copy 400 GB of view history from S3 into Redis with 8 parallel workers on one c7i.2xlarge.',
        '- The instance network is "up to 12.5 Gbit/s", so the copy takes about 400 GB / 12.5 = 32 s.',
      ],
    },
    defects: [
      {
        lines: [7, 8, 12],
        title: 'A sequential loop of 20 calls is counted as one call',
        why: 'A for-await loop runs the 20 calls one after another. Each costs about 1 ms cross-zone plus about 1 ms for the query. That is about 40 ms, more than the whole budget. So the total of 8.5 ms on line 12 is also wrong.',
        fix: 'Add a batch endpoint, for example `GET /items?ids=...`, that runs one query. Or run the calls in parallel and budget for the slowest one.',
      },
      {
        lines: [9],
        title: 'A cross-region call is budgeted at 5 ms',
        why: 'A round trip from `eu-west-1` to `us-east-1` is 65 to 80 ms. Physics sets this floor. The step alone is more than twice the budget.',
        fix: 'Read prices from a replica or cache in `eu-west-1`, and accept a short staleness. Or remove prices from this feature.',
      },
      {
        lines: [16],
        title: 'The backfill time mixes bits and bytes and uses the burst rate',
        why: '12.5 Gbit/s is about 1.56 GB/s, so even a full burst needs about 256 s, not 32 s. "Up to" is a burst value, and a copy of minutes runs near the lower baseline.',
        fix: 'Convert to bytes, use the baseline from the instance documentation, and check the Redis write rate too. Plan for tens of minutes, or measure a 10 GB sample.',
      },
    ],
    decoys: [
      {
        lines: [6],
        why: 'A Redis GET in the same zone takes about 0.3 to 0.5 ms. The number is correct.',
      },
      {
        lines: [10],
        why: '40 KB on a warm connection inside one region needs one or two round trips, about 1 to 2 ms. The line has no error of an order of magnitude.',
      },
      {
        lines: [15],
        why: 'Parallel workers are correct for S3. Several connections avoid the limit of one flow, and S3 serves many parallel GET requests.',
      },
    ],
    explanation:
      'Check each hop against the latency card, and check the shape of the code: loops multiply round trips. The real total is over 110 ms. For copies, check units and the baseline against the throughput card.',
  },
  retrieval: [
    {
      id: '03.8.r1',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt: 'Two data centers are connected by a fiber path of 6,000 km. What is the minimum possible round-trip time in milliseconds?',
      unit: 'ms',
      answer: 60,
      tolerance: { kind: 'abs', value: 5 },
      steps: [
        'Light in fiber travels about 200 km per millisecond.',
        'One direction: 6,000 / 200 = 30 ms.',
        'Round trip: 2 × 30 = 60 ms. Real routes and equipment add more.',
      ],
      explanation: 'Use 1 ms of RTT per 100 km of fiber. It is a floor that no software can beat.',
    },
    {
      id: '03.8.r2',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'A job copies 2 TB between two EC2 instances in one zone over one TCP connection. The instances are not in a cluster placement group, and both disks are fast. About how many minutes does the copy take?',
      unit: 'minutes',
      answer: 53,
      tolerance: { kind: 'ratio', factor: 2 },
      steps: [
        'One TCP flow between instances outside a placement group is limited to 5 Gbit/s.',
        '5 Gbit/s / 8 = 0.625 GB/s.',
        '2,000 GB / 0.625 GB/s = 3,200 s ≈ 53 minutes.',
        'Several parallel connections can use more of the instance bandwidth.',
      ],
      explanation:
        'Find the slowest limit on the path. Here it is the per-flow limit, not the disk or the instance link.',
    },
    {
      id: '03.8.r3',
      type: 'order',
      exercise: 'order',
      proofs: ['a'],
      prompt: 'Put these operations in order, from the fastest to the slowest.',
      items: [
        { id: 'a', text: 'Main memory reference.' },
        { id: 'b', text: 'Random 4 KB read from a local NVMe SSD.' },
        { id: 'c', text: 'Round trip between two zones in one region.' },
        { id: 'd', text: 'Round trip from US East to EU West.' },
        { id: 'e', text: 'Round trip from Europe to East Asia.' },
      ],
      explanation:
        'Each step is slower than the one before: 100 ns, 0.1 ms, 1 ms, 70 ms, 200 ms. Agent budgets often swap a cross-zone number for a cross-region number.',
    },
    {
      id: '03.8.r4',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a', 'd'],
      prompt:
        'An endpoint runs 50 queries one after another. The primary database fails over from the same zone (0.2 ms RTT) to another zone (1 ms RTT). How much does the endpoint latency increase?',
      options: [
        {
          id: 'a',
          text: 'About 40 ms.',
          correct: true,
          why: 'Each query pays 0.8 ms more of round trip. 50 × 0.8 ms = 40 ms.',
        },
        {
          id: 'b',
          text: 'About 0.8 ms.',
          correct: false,
          why: 'This counts the extra round trip once. Sequential queries pay it once each.',
        },
        {
          id: 'c',
          text: 'About 400 ms.',
          correct: false,
          why: 'This is ten times too large. It uses 8 ms per round trip, which is not a cross-zone number.',
        },
        {
          id: 'd',
          text: 'No change, because the query execution time is the same.',
          correct: false,
          why: 'The execution time is the same, but the network time per query increases. For short queries, network time dominates.',
        },
      ],
      explanation:
        'Multiply the extra RTT by the number of sequential round trips. Chatty code is sensitive to every topology change.',
    },
    {
      id: '03.8.r5',
      type: 'choice',
      exercise: 'tradeoff',
      justify: true,
      proofs: ['c', 'a'],
      prompt:
        'A service in `eu-west-1` reads customer profiles on every request. The profile database primary is in `us-east-1`. Profiles change a few times per year. Which design do you select?',
      options: [
        {
          id: 'a',
          text: 'A read replica in `eu-west-1`. Accept replication lag of about one second for profile reads.',
          correct: true,
          why: 'Reads take about 1 ms instead of 70 ms. Profiles change rarely, so a short lag has almost no effect. Writes still go to the primary.',
        },
        {
          id: 'b',
          text: 'Call the primary in `us-east-1` on every request, with a warm connection pool.',
          correct: false,
          why: 'A pool removes handshakes, but every query still costs a 70 ms round trip. The request also depends on the cross-region path.',
        },
        {
          id: 'c',
          text: 'Move the service to `us-east-1`, next to the primary.',
          correct: false,
          why: 'European clients then pay the 70 ms round trip on every request, plus more for each connection setup.',
        },
        {
          id: 'd',
          text: 'Cache profiles in process memory with no expiry.',
          correct: false,
          why: 'Reads are fast, but changes never arrive. A support fix to an address could stay wrong until the next deploy.',
        },
      ],
      explanation:
        'Move the data close to the reads when staleness is acceptable. State the accepted staleness in the design.',
    },
    {
      id: '03.8.r6',
      type: 'choice',
      exercise: 'review',
      proofs: ['b', 'd'],
      prompt:
        'A runbook says: "Restore the 900 GB dump from S3 to a new gp3 volume with default settings. The instance has local NVMe at 3 GB/s, so staging takes about 5 minutes." What is your review finding?',
      options: [
        {
          id: 'a',
          text: 'The claim uses the wrong device. The gp3 volume at its 125 MB/s baseline sets the rate, so staging takes about 2 hours.',
          correct: true,
          why: '900 GB / 0.125 GB/s = 7,200 s. The NVMe speed does not matter, because the data goes to the gp3 volume.',
        },
        {
          id: 'b',
          text: 'The claim is correct. 900 GB at 3 GB/s is 5 minutes.',
          correct: false,
          why: 'The arithmetic is correct for the NVMe drive, but the data does not go there. Always find the slowest stage that the data really passes.',
        },
        {
          id: 'c',
          text: 'The claim is too slow. S3 delivers more than 3 GB/s, so staging takes about 1 minute.',
          correct: false,
          why: 'A fast source does not help when the destination is slower. The rate of a copy is the rate of its slowest stage.',
        },
        {
          id: 'd',
          text: 'The claim is fine, because gp3 bursts to the instance limit.',
          correct: false,
          why: 'A gp3 volume has a fixed baseline of 125 MB/s unless you provision more. It does not use burst credits for throughput.',
        },
      ],
      explanation:
        'A throughput claim names one fast part. The review finds the slowest part on the real data path, at its baseline.',
    },
  ],
  checklist: [
    'Every hop in a latency budget uses the correct row: same zone, cross-zone, or cross-region.',
    'No cross-region call is on the critical path without an explicit budget of 70 ms or more per round trip.',
    'Loops over remote calls or queries are counted per iteration, or replaced by a batch.',
    'The design states latency with the primary database in another zone, for the failover case.',
    'Throughput claims use bytes per second, the baseline rate, and the slowest stage on the real data path.',
    'Copy and restore times in runbooks come from a measured run, not only from a vendor maximum.',
  ],
  glossary: ['latency', 'throughput', 'propagation-delay', 'availability-zone', 'cloud-region', 'latency-budget', 'critical-path', 'burst-baseline'],
};
