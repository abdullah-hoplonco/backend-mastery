import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'back-of-envelope',
    term: 'Back-of-envelope estimate',
    definition:
      'A fast calculation with rounded inputs that gives the order of magnitude of a load, a size, or a cost. A result within a factor of 2 is good enough to make a decision.',
  },
  {
    id: 'peak-factor',
    term: 'Peak factor',
    definition:
      'The ratio of the peak request rate to the average request rate over a day. Peak rate = average rate × peak factor.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd05-load-per-hop',
    title: 'From daily users to the load at each hop',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'us', kind: 'client', label: 'Mobile users', sub: '2 M per day', col: 0, row: 0 },
      { id: 'cdn', kind: 'cache', label: 'CDN edge', sub: 'hit ratio 60%', col: 1, row: 0 },
      { id: 'lb', kind: 'balancer', label: 'ALB', sub: 'origin', col: 2, row: 0 },
      { id: 'svc', kind: 'service', label: 'orders-api', sub: '3 queries/req', col: 3, row: 0 },
      { id: 'db', kind: 'datastore', label: 'PostgreSQL', sub: 'one primary', col: 3, row: 1 },
    ],
    edges: [
      { id: 'e1', from: 'us', to: 'cdn', kind: 'sync', label: '1,700/s peak' },
      { id: 'e2', from: 'cdn', to: 'lb', kind: 'sync', label: '700/s' },
      { id: 'e3', from: 'lb', to: 'svc', kind: 'sync', label: '700/s' },
      { id: 'e4', from: 'svc', to: 'db', kind: 'sync', label: '2,100 q/s' },
    ],
    steps: [
      {
        caption: 'Write the assumptions: 2 million daily users, 25 API requests per user per day.',
        active: ['us'],
      },
      {
        caption: '2 M × 25 = 50 M requests per day. 50 M / 86,400 s ≈ 580 requests per second on average.',
        active: ['us', 'cdn', 'e1'],
      },
      {
        caption: 'The busiest hour has 3 times the average rate: about 1,700 requests per second reach the CDN edge.',
        active: ['us', 'cdn', 'e1'],
        packet: 'e1',
      },
      {
        caption: 'The edge answers 60% from its cache. The origin gets the other 40%: about 700 requests per second.',
        active: ['cdn', 'lb', 'svc', 'e2', 'e3'],
        packet: 'e2',
      },
      {
        caption: 'Each origin request runs 3 queries: about 2,100 queries per second at PostgreSQL.',
        active: ['svc', 'db', 'e4'],
        packet: 'e4',
      },
      {
        caption: 'Check each number against the reference card. 2,100 indexed reads per second is far below what one primary serves.',
        active: ['svc', 'db'],
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '05.8',
  title: 'Back-of-envelope method',
  minutes: 22,
  objectives: [
    'Estimate peak QPS from daily users, actions per user, and a peak factor, and check the result against a reference number.',
    'Calculate the load at each hop from the cache hit ratio and the queries per request.',
  ],
  pretest: [
    {
      id: '05.8.p1',
      type: 'numeric',
      exercise: 'estimate',
      prompt: 'A service gets 1 million requests per day, spread evenly. About how many requests per second is that?',
      unit: 'rps',
      answer: 12,
      tolerance: { kind: 'ratio', factor: 2 },
      steps: ['A day has 86,400 seconds.', '1,000,000 / 86,400 ≈ 11.6 requests per second.', 'Round to about 12 per second.'],
      explanation: 'One million per day is only about 12 per second. Large daily numbers become small per-second numbers.',
    },
    {
      id: '05.8.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A team sizes a service for its daily average of 600 requests per second, with no spare capacity. The traffic in the evening is 3 times the average. What happens at 19:00?',
      options: [
        {
          id: 'a',
          text: 'The service saturates. Requests queue, and the p99 latency and the error rate rise every evening.',
          correct: true,
          why: 'At 1,800 requests per second the service gets three times its capacity. The extra requests wait in queues until they time out.',
        },
        {
          id: 'b',
          text: 'Nothing, because the average already includes the evening traffic.',
          correct: false,
          why: 'The average includes the night, when traffic is low. Capacity must carry the busiest minute, not the mean of the day.',
        },
        {
          id: 'c',
          text: 'Latency rises a little, but no request fails.',
          correct: false,
          why: 'A system at three times its capacity cannot finish the work. Queues grow until timeouts fail the requests.',
        },
        {
          id: 'd',
          text: 'The CDN absorbs the extra load.',
          correct: false,
          why: 'A CDN helps only with responses it can store. API requests that change state or are personal go to the origin.',
        },
      ],
      explanation: 'Size for the peak, not for the average. The peak factor converts one to the other.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'An agent capacity note for the new `loyalty-api` says: "5 M daily users × 4 actions = 20 M requests per day, about 230 per second. One small PostgreSQL instance is enough."',
    },
    {
      kind: 'p',
      text: 'Each action makes 3 API requests. The launch is a push notification to all users at 10:00 on Monday. You have 5 minutes in the review meeting to say if the number is right within a factor of 2.',
    },
  ],
  segments: [
    {
      id: '05.8.s1',
      heading: 'The method in five steps',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:back-of-envelope|back-of-envelope estimate}} gives the order of magnitude, not an exact value. A result within a factor of 2 is good enough to decide: one instance or ten, one database or a sharded design.',
        },
        {
          kind: 'list',
          ordered: true,
          items: [
            'Write the inputs: daily users, actions per user per day, and API requests per action. Name the source of each number.',
            'Convert to an average per second: requests per day / 86,400.',
            'Multiply by the {{term:peak-factor|peak factor}} to get the peak rate.',
            'Follow the request through each hop: the cache hit ratio, the queries per request, and the writes.',
            'Check each result against a reference number. A claim far above the card needs a benchmark.',
          ],
        },
        { kind: 'diagram', diagramId: 'd05-load-per-hop', caption: 'Step through one estimate from daily users to queries per second.' },
      ],
    },
    {
      id: '05.8.s2',
      heading: 'From per day to per second',
      blocks: [
        {
          kind: 'p',
          text: 'A day has 86,400 seconds. Round it to 100,000 when you calculate in your head. The error is about 15%, far inside a factor of 2.',
        },
        {
          kind: 'table',
          head: ['Per day', 'Average per second', 'Peak per second (factor 3)'],
          rows: [
            ['1 million', 'about 12', 'about 35'],
            ['10 million', 'about 120', 'about 350'],
            ['100 million', 'about 1,200', 'about 3,500'],
            ['1 billion', 'about 12,000', 'about 35,000'],
          ],
        },
        {
          kind: 'ask',
          question: 'An agent writes "6,000 requests per minute, so we need capacity for 6,000 requests per second". What is wrong?',
          answer:
            'The unit changed from minutes to seconds with no division. 6,000 per minute is 100 per second. A unit error gives a factor of 60, so write the unit next to every number.',
        },
      ],
    },
    {
      id: '05.8.s3',
      heading: 'The peak factor',
      blocks: [
        {
          kind: 'p',
          text: 'Traffic follows the day of the users. A service with users in one region has a quiet night and a busy evening. The peak factor is the peak rate divided by the average rate over the day. Take it from the request-rate graph of a similar service.',
        },
        {
          kind: 'metric',
          chart: {
            title: 'Requests per second over one day, one region',
            unit: 'rps',
            x: ['00:00', '02:00', '04:00', '06:00', '08:00', '10:00', '12:00', '14:00', '16:00', '18:00', '20:00', '22:00'],
            series: [{ label: 'orders-api', points: [150, 80, 60, 120, 450, 700, 750, 800, 900, 1500, 1700, 900] }],
            threshold: { value: 680, label: 'daily average' },
          },
        },
        {
          kind: 'table',
          head: ['Traffic shape', 'Typical peak factor'],
          rows: [
            ['Consumer app, users in one region', '2 to 3'],
            ['Business app, used in working hours', '3 to 5'],
            ['Users in all time zones', '1.5 to 2'],
            ['Launch, sale, or push notification to all users', '10 or more, for minutes'],
          ],
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'A push notification to all users makes a spike in seconds. An autoscaler needs minutes to add capacity. Estimate the spike separately, and send the notification in batches.',
        },
      ],
    },
    {
      id: '05.8.s4',
      heading: 'Load at each hop',
      blocks: [
        {
          kind: 'p',
          text: 'The rate is different at each hop. The CDN removes the hits. The service can run several queries for each request, and writes cost more than reads. Calculate each hop from the hop before it.',
        },
        {
          kind: 'table',
          head: ['Hop', 'Multiplier', 'Load at 1,700 rps peak'],
          rows: [
            ['CDN edge', '× 1', '1,700 rps'],
            ['Origin ALB and service', '× (1 − hit ratio 0.6)', '700 rps'],
            ['PostgreSQL queries', '× 3 queries per request', '2,100 queries/s'],
            ['PostgreSQL commits', '× 0.1 write share', '70 commits/s'],
          ],
        },
        {
          kind: 'ask',
          question: 'Which number decides the database size: the 1,700 requests at the edge or the 2,100 queries per second?',
          answer:
            'The queries per second, split into reads and commits. The database never sees the edge rate. Take the queries per request from a trace, because agents often miss a query in a loop.',
        },
      ],
    },
    {
      id: '05.8.s5',
      heading: 'Check against the reference card',
      blocks: [
        {
          kind: 'p',
          text: 'An estimate is useful only when you compare it with what one unit can do. Lesson 03.8 gives the throughput card. The rows below add request rates. They are orders of magnitude for 2026 cloud hardware, so measure your own system.',
        },
        {
          kind: 'table',
          head: ['Resource', 'Reference rate', 'Review trap'],
          rows: [
            ['Node.js process, 1 vCPU, JSON handler with 1 to 2 queries', '1,000 to 3,000 rps', 'Heavy JSON or CPU work cuts it by 10'],
            ['PostgreSQL primary, 8 vCPU, indexed reads from memory', '10,000 to 50,000 queries/s', 'Reads from disk are far slower'],
            ['PostgreSQL, single-row write transactions', '2,000 to 10,000 commits/s', 'Each commit waits for a WAL flush'],
            ['Redis, one primary, simple GET and SET, no pipelining', 'about 100,000 ops/s', 'Commands run on one thread'],
            ['EBS gp3 volume (03.8)', '3,000 IOPS baseline', 'More only when provisioned'],
          ],
        },
        {
          kind: 'p',
          text: 'Also check the concurrency with {{term:littles-law|Little’s law}}: requests in flight = rate × latency. At 700 requests per second and 50 ms, about 35 requests are in flight. The connection pools and the database connection limit must carry that number.',
        },
      ],
    },
  ],
  worked: {
    title: 'Estimate the peak load of a food-ordering API',
    problem: [
      {
        kind: 'p',
        text: 'The app has 3 M daily users. Each user opens the app 2 times per day, and each session makes 15 API requests. 10% of requests write. A read runs 2 queries, and a write runs 4 queries in one transaction. The dinner peak factor is 3.',
      },
    ],
    steps: [
      { text: 'Requests per day: 3 M × 2 × 15 = 90 M.', fade: 0 },
      { text: 'Average rate: 90 M / 86,400 ≈ 1,000 requests per second. Rounding with 100,000 gives 900, which is also fine.', fade: 1 },
      { text: 'Peak rate: 1,000 × 3 = 3,000 requests per second.', fade: 1 },
      { text: 'Split: 10% writes = 300 write requests per second. The other 2,700 per second are reads.', fade: 2 },
      {
        text: 'Database: 2,700 × 2 + 300 × 4 = 6,600 queries per second, with 300 commits per second.',
        fade: 2,
      },
      {
        text: 'Check: 3,000 rps at about 1,500 rps per vCPU needs 2 vCPU at full load, so plan 4 or more. 6,600 queries and 300 commits per second are inside the card rows for one primary.',
        fade: 1,
      },
      { text: 'Decision: no number is above a card row. Approve the design, and require a load test at 3,000 rps before launch.', fade: 0 },
    ],
    result:
      'About 3,000 requests per second at peak, 6,600 queries per second, and 300 commits per second. One PostgreSQL primary and a few service instances fit. A load test confirms the estimate.',
  },
  failureModes: [
    {
      title: 'Capacity sized for the average',
      symptom: 'The service is slow every evening and normal at all other times.',
      signals:
        'CPU is above 95% from 19:00 to 21:00 every day, and the p99 rises from 200 ms to 2 s in the same hours. The request rate in those hours is about 2.8 times the daily average.',
      fix: 'Size for the peak rate with spare capacity. Take the peak factor from the request-rate graph, and alert on the utilization at peak.',
    },
    {
      title: 'A multiplier is missing',
      symptom: 'The API rate matches the estimate, but the database saturates at launch.',
      signals:
        'The database runs 8 times more queries per second than the API gets requests. `pg_stat_statements` shows one query with `calls` far above the request count, from a query in a loop.',
      fix: 'Estimate each hop separately. Take the queries per request from a trace of the real code path, not from the design note.',
    },
    {
      title: 'A unit error',
      symptom: 'An instance plan is 60 times too large or too small.',
      signals:
        'The design note mixes "per minute" and "per second", or "per day" and "per hour", with no conversion. A number appears in two places with different units.',
      fix: 'Write the unit next to every number. Convert all rates to per second before you compare them with the card.',
    },
  ],
  drill: {
    id: '05.8.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'd'],
    prompt: 'An agent wrote this capacity note for the new `loyalty-api`. Mark the lines with defects in the estimate.',
    artifact: {
      title: 'docs/loyalty-api-capacity.md (agent draft)',
      language: 'markdown',
      lines: [
        '# loyalty-api: capacity estimate',
        '',
        '## Inputs',
        '- Daily active users: 5,000,000 (from the current app analytics).',
        '- Actions per user per day: 4 (open the points page, scan a receipt).',
        '- Each action makes 3 API requests.',
        '- Launch: one push notification to all users at 10:00 on Monday.',
        '',
        '## Load',
        '- Requests per day: 5,000,000 × 4 = 20,000,000.',
        '- Average rate: 20,000,000 / 86,400 ≈ 230 requests/s.',
        '- Peak rate: we size for the average; the autoscaler adds pods for peaks.',
        '- Each request runs 2 indexed queries, so the database load is 2 × the request rate.',
        '',
        '## Capacity',
        '- loyalty-api: about 1,500 requests/s per vCPU, so 2 pods of 1 vCPU are enough.',
        '- PostgreSQL: one primary with 2 vCPU.',
        '- Redis for sessions: one primary, about 100,000 ops/s; sessions use 1 read per request.',
      ],
    },
    defects: [
      {
        lines: [10],
        title: 'The requests per action are missing',
        why: 'Line 6 says that each action makes 3 API requests, but the total uses only users × actions. The real total is 60 M requests per day, three times the note.',
        fix: 'Requests per day = 5 M × 4 × 3 = 60 M. Average rate = 60 M / 86,400 ≈ 700 requests per second.',
      },
      {
        lines: [12],
        title: 'No peak factor and no launch spike',
        why: 'The note sizes for the average. A push to 5 M users at once makes a spike in seconds, often 10 or more times the average. The autoscaler needs minutes, so the spike hits 2 pods.',
        fix: 'Size for the daily peak with a measured factor, and estimate the launch spike separately. Send the push in batches, or scale out before 10:00.',
      },
    ],
    decoys: [
      {
        lines: [11],
        why: '20,000,000 / 86,400 is about 231, so the division is correct. The defect is in the input to this line, not in the arithmetic.',
      },
      {
        lines: [18],
        why: 'About 100,000 simple operations per second is the right order of magnitude for one Redis primary. Even a large spike stays far below it.',
      },
    ],
    explanation:
      'Both defects make the number too small. One drops a multiplier that the note itself lists, and one uses the average for a launch with a known spike. Check every input line against the formula, then check the peak.',
  },
  retrieval: [
    {
      id: '05.8.r1',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'A service has 8 million daily users. Each user makes 30 API requests per day. The peak factor is 2.5. Estimate the peak requests per second.',
      unit: 'rps',
      answer: 7000,
      tolerance: { kind: 'ratio', factor: 2 },
      steps: [
        'Requests per day: 8 M × 30 = 240 M.',
        'Average: 240 M / 86,400 ≈ 2,800 requests per second.',
        'Peak: 2,800 × 2.5 ≈ 7,000 requests per second.',
      ],
      explanation: 'Users × requests per user / 86,400 × peak factor. Round each step, and keep the unit on every number.',
    },
    {
      id: '05.8.r2',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d', 'a'],
      prompt:
        'At peak, 4,000 requests per second reach the CDN. The cache hit ratio is 75%. Each origin request runs 4 database queries. Estimate the queries per second at the database.',
      unit: 'queries/s',
      answer: 4000,
      tolerance: { kind: 'ratio', factor: 2 },
      steps: [
        'Origin requests: 4,000 × (1 − 0.75) = 1,000 per second.',
        'Queries: 1,000 × 4 = 4,000 per second.',
      ],
      explanation: 'Calculate each hop from the hop before it. The cache decreases the load, and the queries per request increase it again.',
    },
    {
      id: '05.8.r3',
      type: 'choice',
      exercise: 'review',
      proofs: ['b', 'd'],
      prompt:
        'An agent design note says: "One Redis node serves our 2 million session reads per second. Redis keeps data in memory." What is your review result?',
      options: [
        {
          id: 'a',
          text: 'Reject the claim. One Redis primary serves about 100,000 simple operations per second without pipelining, so this is 20 times above the card.',
          correct: true,
          why: 'Redis runs commands on one thread. Memory speed does not remove the per-command cost of the network and the protocol. Ask for a sharded design or a benchmark.',
        },
        {
          id: 'b',
          text: 'Approve it, because memory reads take about 100 ns.',
          correct: false,
          why: 'The memory read is a small part of each command. Each request also costs a network round trip, parsing, and a system call.',
        },
        {
          id: 'c',
          text: 'Approve it if the instance has 64 vCPU.',
          correct: false,
          why: 'Commands still run on one thread. I/O threads move only the network work, and they can about double the rate, which is still far below 2 million.',
        },
        {
          id: 'd',
          text: 'Reject it, because Redis cannot serve reads from many clients.',
          correct: false,
          why: 'Redis serves many clients well. The problem is the rate, not the number of clients.',
        },
      ],
      explanation:
        'Compare each claim with the reference card. A number far above a row is a blocker until a benchmark or a different design supports it.',
    },
    {
      id: '05.8.r4',
      type: 'order',
      exercise: 'order',
      proofs: ['d'],
      prompt: 'Put the steps of a back-of-envelope load estimate in order.',
      items: [
        { id: 'a', text: 'Write the inputs: daily users, actions per user, and requests per action.' },
        { id: 'b', text: 'Divide the requests per day by 86,400 to get the average rate.' },
        { id: 'c', text: 'Multiply by the peak factor.' },
        { id: 'd', text: 'Calculate the load at each hop with the hit ratio and the queries per request.' },
        { id: 'e', text: 'Compare each result with the reference card.' },
      ],
      explanation: 'Inputs, average, peak, each hop, then the check. Each step uses the result of the step before it.',
    },
    {
      id: '05.8.r5',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'A service is sized for its daily peak of 1,200 requests per second, and it autoscales on CPU with a 3-minute reaction time. Marketing sends a push notification to 3 million users at once. What happens in the first minute?',
      options: [
        {
          id: 'a',
          text: 'A spike far above 1,200 requests per second arrives in seconds. Requests queue and fail before the autoscaler adds capacity.',
          correct: true,
          why: 'Even if only 10% of users open the app in the first minute, that is 300,000 sessions in 60 s. The autoscaler reacts after the spike.',
        },
        {
          id: 'b',
          text: 'The autoscaler adds capacity in time, because CPU rises at once.',
          correct: false,
          why: 'CPU rises at once, but new instances need minutes to start and pass their checks. The spike is over or has failed by then.',
        },
        {
          id: 'c',
          text: 'Nothing, because the daily peak already includes push traffic.',
          correct: false,
          why: 'A normal daily peak spreads over an hour. A push to all users puts the load into a few seconds.',
        },
        {
          id: 'd',
          text: 'The CDN absorbs the spike.',
          correct: false,
          why: 'App starts make personal API requests, which the CDN must not store. They go to the origin.',
        },
      ],
      explanation: 'Estimate spikes from events separately from the daily peak. Send notifications in batches, or add capacity before the event.',
    },
    {
      id: '05.8.r6',
      type: 'choice',
      exercise: 'tradeoff',
      justify: true,
      proofs: ['c', 'd'],
      prompt:
        'The estimate for a new service is 1,200 single-row write transactions per second at peak. The card says one PostgreSQL primary does 2,000 to 10,000 commits per second. Which plan do you choose?',
      options: [
        {
          id: 'a',
          text: 'One primary. Run a load test at 2 times the peak before launch, and watch the commit latency.',
          correct: true,
          why: 'The estimate is inside the card, but near its low end. A load test at 2,400 per second shows the real margin on this storage.',
        },
        {
          id: 'b',
          text: 'Shard the data over 4 databases now.',
          correct: false,
          why: 'Sharding adds routing, cross-shard queries, and operations work. The numbers do not need it, and the decision is hard to reverse.',
        },
        {
          id: 'c',
          text: 'One primary, with no test, because the estimate is below the card.',
          correct: false,
          why: 'The card gives orders of magnitude. 1,200 is near the low end, and slow storage or large rows can move the real limit below it.',
        },
        {
          id: 'd',
          text: 'Write to Redis first, and copy the writes to PostgreSQL every minute.',
          correct: false,
          why: 'Writes that Redis acknowledged can be lost before the copy. This changes the durability of the data to fix a problem that the numbers do not show.',
        },
      ],
      explanation:
        'An estimate within the card supports the simple design. An estimate near a limit asks for a measurement before launch, not a more complex design.',
    },
  ],
  checklist: [
    'The estimate lists its inputs: daily users, actions per user, and requests per action, each with a source.',
    'Every number has a unit, and per-day values become per-second values with 86,400 s.',
    'The plan uses a measured peak factor, and a separate number for launches and push notifications.',
    'The load is calculated at each hop, with the cache hit ratio, the queries per request, and the write share.',
    'Each result is compared with the reference card. A claim far above a row needs a benchmark.',
  ],
  glossary: ['back-of-envelope', 'peak-factor'],
};
