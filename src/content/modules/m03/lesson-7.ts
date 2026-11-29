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
];

export const glossary: GlossaryTerm[] = [
  {
    id: 'latency',
    term: 'Latency',
    definition:
      'The time from the start of an operation to its result, for example from sending a request to getting the last byte of the response.',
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
];

export const lesson: Lesson = {
  id: '03.7',
  title: 'Latency numbers',
  minutes: 20,
  objectives: [
    'Estimate the latency of a request path from memory, disk, same-zone, and cross-region numbers.',
    'Calculate the minimum round-trip time from the fiber distance.',
    'Estimate the monthly cost of cross-zone data transfer.',
  ],
  pretest: [
    {
      id: '03.7.p1',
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
          why: 'This is ten times too large. Even a fiber round trip to the other side of the earth is under 350 ms.',
        },
      ],
      explanation:
        'Round trips across the Atlantic are 60 to 100 ms. Europe to East Asia is 150 to 250 ms. Learn these orders of magnitude.',
    },
    {
      id: '03.7.p2',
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
  ],
  segments: [
    {
      id: '03.7.s1',
      heading: 'The numbers to know',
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
            ['Read 1 MB sequentially from memory', '50 µs'],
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
      id: '03.7.s2',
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
      id: '03.7.s3',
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
      id: '03.7.s4',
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
      id: '03.7.s5',
      heading: 'Bandwidth and the cost of bytes',
      blocks: [
        {
          kind: 'p',
          text: 'Large payloads add transfer time: size divided by bandwidth. 1 GB over a 10 Gbit/s link takes at least 0.8 s. On new connections, slow start adds round trips, as lesson 03.2 shows.',
        },
        {
          kind: 'p',
          text: 'Bytes also cost money. AWS charges about $0.01 per GB in each direction for traffic between zones, so $0.02 per GB moved. Traffic between regions costs about $0.02 per GB, and internet egress about $0.09 per GB.',
        },
        {
          kind: 'table',
          head: ['Traffic per month', 'Path', 'Approximate AWS cost'],
          rows: [
            ['50 TB', 'Between zones, same region', '50,000 GB × $0.02 = $1,000'],
            ['50 TB', 'Between two regions', '50,000 GB × $0.02 = $1,000'],
            ['50 TB', 'To the internet', 'about $4,300, with volume tiers'],
          ],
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
      title: 'An unexpected cross-zone transfer bill',
      symptom: 'The monthly bill increases by thousands of dollars without a traffic increase.',
      signals:
        'Cost Explorer shows growth in the usage type that ends with `DataTransfer-Regional-Bytes`. Flow logs show large traffic between pods in different zones.',
      fix: 'Keep chatty traffic in one zone. In Kubernetes 1.31 and later, set `trafficDistribution: PreferClose` on the Service. Kubernetes 1.34 also names this value `PreferSameZone`. Compress large payloads.',
    },
  ],
  drill: {
    id: '03.7.d',
    type: 'defect',
    exercise: 'defect',
    prompt:
      'An agent wrote a latency budget for a new feature on the product page in `eu-west-1`. Mark the lines where the estimate is wrong by an order of magnitude or more.',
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
      ],
    },
    defects: [
      {
        lines: [7, 8],
        title: 'A sequential loop of 20 calls is counted as one call',
        why: 'A for-await loop runs the 20 calls one after another. Each costs about 1 ms cross-zone plus about 1 ms for the query. That is about 40 ms, more than the whole budget.',
        fix: 'Add a batch endpoint, for example `GET /items?ids=...`, that runs one query. Or run the calls in parallel and budget for the slowest one.',
      },
      {
        lines: [9],
        title: 'A cross-region call is budgeted at 5 ms',
        why: 'A round trip from `eu-west-1` to `us-east-1` is 65 to 80 ms. Physics sets this floor. The step alone is more than twice the budget.',
        fix: 'Read prices from a replica or cache in `eu-west-1`, and accept a short staleness. Or remove prices from this feature.',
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
    ],
    explanation:
      'Check each hop against the latency table, and check the shape of the code: loops multiply round trips. The real total here is over 110 ms.',
  },
  retrieval: [
    {
      id: '03.7.r1',
      type: 'numeric',
      exercise: 'estimate',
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
      id: '03.7.r2',
      type: 'numeric',
      exercise: 'estimate',
      prompt:
        'Services in two AWS zones of one region exchange 20 TB per month. AWS charges $0.01 per GB in each direction for traffic between zones. What is the approximate monthly cost in dollars?',
      unit: 'USD',
      answer: 400,
      tolerance: { kind: 'ratio', factor: 2 },
      steps: [
        '20 TB ≈ 20,000 GB.',
        'Each GB is charged on the sending side and on the receiving side: $0.01 + $0.01 = $0.02.',
        '20,000 × $0.02 = $400 per month.',
      ],
      explanation:
        'Cross-zone traffic is charged twice, once in each direction. Engineers often count only $0.01 and halve the estimate.',
    },
    {
      id: '03.7.r3',
      type: 'order',
      exercise: 'order',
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
      id: '03.7.r4',
      type: 'choice',
      exercise: 'predict',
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
      id: '03.7.r5',
      type: 'choice',
      exercise: 'tradeoff',
      justify: true,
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
  ],
  checklist: [
    'Every hop in a latency budget uses the correct row: same zone, cross-zone, or cross-region.',
    'No cross-region call is on the critical path without an explicit budget of 70 ms or more per round trip.',
    'Loops over remote calls or queries are counted per iteration, or replaced by a batch.',
    'The design states latency with the primary database in another zone, for the failover case.',
    'Cross-zone and cross-region traffic has a monthly cost estimate.',
  ],
  glossary: ['latency', 'propagation-delay', 'availability-zone', 'cloud-region', 'latency-budget', 'critical-path'],
};
