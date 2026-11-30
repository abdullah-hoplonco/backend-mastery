import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'metastable-failure',
    term: 'Metastable failure',
    definition:
      'A failure that continues after its trigger ends, because a sustaining effect keeps the load above capacity. The system recovers only when the load falls below the recovery point.',
  },
  {
    id: 'vulnerable-state',
    term: 'Vulnerable state',
    definition:
      'A state in which load is near capacity and the system works, but a short trigger can push it into a metastable state. Most efficient systems run here.',
  },
  {
    id: 'metastable-trigger',
    term: 'Trigger (metastable failure)',
    definition:
      'The short event that starts a metastable failure, such as a cache restart, a deploy, or a network blip. Removing it does not end the failure.',
  },
  {
    id: 'sustaining-effect',
    term: 'Sustaining effect',
    definition:
      'A feedback loop that keeps a system overloaded after the trigger ends. Examples: retries, cache fills that time out, work for clients that left, and connection storms.',
  },
  {
    id: 'recovery-point',
    term: 'Recovery point (load)',
    definition:
      'The load below which an overloaded system can recover by itself. It is lower than the load that the system carried before the trigger.',
  },
  {
    id: 'offered-load',
    term: 'Offered load',
    definition:
      'All work that arrives at a component, including retries and repeated cache misses. It can be far higher than the user request rate.',
  },
  {
    id: 'attempts-per-request',
    term: 'Attempts per request',
    definition:
      'Calls to a dependency ÷ user requests that needed it. About 1.05 is normal. A value near the retry limit shows that retries multiply the load.',
  },
  {
    id: 'connection-storm',
    term: 'Connection storm',
    definition:
      'Many new connections at once, for example after a restart of all instances. Each one needs a TCP and TLS handshake and authentication, which loads the database when it is weakest.',
  },
  {
    id: 'load-ramp',
    term: 'Load ramp',
    definition:
      'Admitting traffic back in steps after a recovery, for example +25% at a time, with a metric check at each step before the next one.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd26-7-states',
    title: 'Stable, vulnerable, metastable',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'st', kind: 'process', label: 'Stable', sub: 'load << capacity', col: 0, row: 1 },
      { id: 'vu', kind: 'process', label: 'Vulnerable', sub: 'load near capacity', col: 1, row: 0 },
      { id: 'me', kind: 'process', label: 'Metastable', sub: 'stuck overloaded', col: 2, row: 1 },
      { id: 'loop', kind: 'note', label: 'sustaining loop', col: 2, row: 2 },
    ],
    edges: [
      { id: 'v1', from: 'st', to: 'vu', kind: 'sync', label: 'load grows' },
      { id: 'v2', from: 'vu', to: 'me', kind: 'sync', label: 'trigger' },
      { id: 'v3', from: 'me', to: 'loop', kind: 'link', label: 'kept by' },
      { id: 'v4', from: 'me', to: 'st', kind: 'sync', label: 'load < point' },
    ],
    steps: [
      {
        caption: 'Stable: load is well under capacity. A short fault, such as a slow second, recovers by itself.',
        active: ['st'],
      },
      {
        caption: 'Vulnerable: load grows near capacity. The system works well, and the cache hides how little spare capacity the database has.',
        active: ['st', 'vu', 'v1'],
        packet: 'v1',
      },
      {
        caption: 'A trigger, such as a cache restart, pushes the system over capacity. The trigger ends after 30 s.',
        active: ['vu', 'me', 'v2'],
        packet: 'v2',
        failed: ['me'],
      },
      {
        caption: 'A sustaining loop keeps the load above capacity. The system stays down although the trigger is gone.',
        active: ['me', 'loop', 'v3'],
        failed: ['me'],
      },
      {
        caption: 'Only a load below the recovery point brings it back. That point is lower than the load before the trigger.',
        active: ['me', 'st', 'v4'],
        packet: 'v4',
      },
    ],
  },
  {
    id: 'd26-7-loops',
    title: 'The sustaining loop after a cache restart',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'db', kind: 'datastore', label: 'PostgreSQL', sub: 'CPU 100%', col: 1, row: 0 },
      { id: 'to', kind: 'process', label: 'Reads time out', sub: '1 s timeout', col: 2, row: 1 },
      { id: 'ca', kind: 'cache', label: 'Redis', sub: 'stays empty', col: 1, row: 2 },
      { id: 'more', kind: 'process', label: 'More DB reads', sub: 'misses × attempts', col: 0, row: 1 },
    ],
    edges: [
      { id: 'o1', from: 'db', to: 'to', kind: 'sync', label: 'slow reads' },
      { id: 'o2', from: 'to', to: 'ca', kind: 'sync', label: 'no fill' },
      { id: 'o3', from: 'ca', to: 'more', kind: 'sync', label: 'misses' },
      { id: 'o4', from: 'more', to: 'db', kind: 'sync', label: 'load' },
      { id: 'o5', from: 'to', to: 'more', kind: 'sync', label: 'retry' },
    ],
    steps: [
      {
        caption: 'The database is saturated, so reads take longer than the 1 s client timeout.',
        active: ['db', 'to', 'o1'],
        packet: 'o1',
        failed: ['db'],
      },
      {
        caption: 'A read that times out never writes its value to the cache. The cache stays empty, so the hit ratio stays at 20%.',
        active: ['to', 'ca', 'o2'],
        failed: ['o2'],
      },
      {
        caption: 'Every miss reads the database again. The client also retries each timeout, up to 3 attempts.',
        active: ['ca', 'more', 'to', 'o3', 'o5'],
        packet: 'o5',
      },
      {
        caption: 'The extra reads keep the database saturated, and the loop closes. Nothing in the loop needs the trigger any more.',
        active: ['more', 'db', 'o4'],
        packet: 'o4',
        failed: ['db'],
      },
    ],
  },
  {
    id: 'd26-7-recovery',
    title: 'Recovery: decrease the load below the recovery point',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'shed', kind: 'balancer', label: 'Shed 60%', sub: 'at the edge', col: 0, row: 0 },
      { id: 'retry', kind: 'service', label: 'Retries to 1', sub: 'config change', col: 1, row: 0 },
      { id: 'fill', kind: 'cache', label: 'Cache fills', sub: 'coalesced misses', col: 2, row: 0 },
      { id: 'ramp', kind: 'service', label: 'Ramp back', sub: '+25% per step', col: 3, row: 0 },
      { id: 'rs', kind: 'service', label: 'Restart all', col: 0, row: 1 },
      { id: 'storm', kind: 'note', label: 'connection storm', col: 1, row: 1 },
    ],
    edges: [
      { id: 'r1', from: 'shed', to: 'retry', kind: 'sync' },
      { id: 'r2', from: 'retry', to: 'fill', kind: 'sync' },
      { id: 'r3', from: 'fill', to: 'ramp', kind: 'sync' },
      { id: 'r4', from: 'rs', to: 'storm', kind: 'sync' },
    ],
    steps: [
      {
        caption: 'Shed traffic at the edge, sheddable classes first (26.4). Fewer requests reach `orders-api`, so fewer misses reach the database.',
        active: ['shed'],
      },
      {
        caption: 'Cut client retries to one attempt through config. The offered load at the database now equals the misses.',
        active: ['shed', 'retry', 'r1'],
        packet: 'r1',
      },
      {
        caption: 'The database is under capacity, so reads finish inside the timeout and fill the cache. Coalescing makes one read per key, not one per request.',
        active: ['retry', 'fill', 'r2'],
        packet: 'r2',
      },
      {
        caption: 'Ramp traffic back in steps. At each step, check database CPU and the hit ratio before the next step.',
        active: ['fill', 'ramp', 'r3'],
        packet: 'r3',
      },
      {
        caption: 'A restart of all instances empties the local caches and opens 600 connections at once. The database gets more work when it is weakest.',
        active: ['rs', 'storm', 'r4'],
        failed: ['rs', 'storm'],
        packet: 'r4',
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '26.7',
  title: 'Metastable failures and retry storms',
  minutes: 25,
  objectives: [
    'Identify a metastable failure from metrics. Select the recovery actions.',
    'Find the sustaining effect that keeps the failure after the trigger ends.',
    'Declare the incident with a severity, mitigate with no hints, and record a timeline and a five-line postmortem.',
  ],
  pretest: [
    {
      id: '26.7.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A Redis cache restarts with no data and is back after 30 s. Forty minutes later, the database is still at 100% CPU and the cache hit ratio is 20% instead of 95%. Each database read makes up to 3 attempts, each with a 1 s timeout. Why does the outage continue?',
      options: [
        {
          id: 'a',
          text: 'Reads time out before they can fill the cache, and retries multiply the reads, so the database stays saturated.',
          correct: true,
          why: 'Each timeout leaves the cache empty and adds a retry. The loop keeps the load above capacity with no help from the trigger.',
        },
        {
          id: 'b',
          text: 'Redis is still broken.',
          correct: false,
          why: 'Redis is back and answers. A low hit ratio means that values are not written into it, not that it fails.',
        },
        {
          id: 'c',
          text: 'The database lost its indexes in the restart.',
          correct: false,
          why: 'A Redis restart does not change the database. The database is slow because of the read volume.',
        },
        {
          id: 'd',
          text: 'It is a normal warm-up and ends by itself.',
          correct: false,
          why: 'A normal warm-up fills the cache in minutes. Here the hit ratio does not rise after 40 minutes, which shows a loop that prevents the fill.',
        },
      ],
      explanation: 'When the trigger has ended and the failure stays, look for the loop that sustains it.',
    },
    {
      id: '26.7.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'The database is saturated after the cache restart. A responder restarts all 30 `orders-api` instances to "reset the connection pools". What happens?',
      options: [
        {
          id: 'a',
          text: 'The errors get worse: 600 new connections open at once, local caches are empty, and the database load rises.',
          correct: true,
          why: 'Each new connection costs the database a handshake, authentication, and a backend process. Cold local caches add more reads.',
        },
        {
          id: 'b',
          text: 'The errors stop, because the pools are fresh.',
          correct: false,
          why: 'The pools were not broken. They are full because the database is slow. New pools fill again in seconds.',
        },
        {
          id: 'c',
          text: 'Nothing changes.',
          correct: false,
          why: 'In-flight requests fail at the restart, and the reconnects add load. A restart is not neutral.',
        },
        {
          id: 'd',
          text: 'The cache fills during the restart, so the system recovers.',
          correct: false,
          why: 'Nothing fills the cache while the instances are down. When they come back, the misses return at full rate.',
        },
      ],
      explanation: 'Do not restart while the load is above the recovery point. Decrease the load first.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: '`orders-api` runs 30 instances at 1,500 requests/s. A Redis cache serves 95% of product reads. PostgreSQL can serve about 600 reads/s. Each instance has a pool of 20 connections, and `max_connections` is 600.',
    },
    {
      kind: 'p',
      text: 'At 10:02:00 UTC, the Redis node restarts with an empty cache. It is available again at 10:02:30. At 10:40, the error ratio is still 70%. Database CPU is 100%, and the cache hit ratio is 20%. A database read makes up to 3 attempts, each with a 1 s timeout. You take the incident lead.',
    },
  ],
  segments: [
    {
      id: '26.7.s1',
      heading: 'Three states',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:metastable-failure}} has three states. Stable: load is under capacity, and a short fault recovers by itself. {{term:vulnerable-state|Vulnerable}}: load is near capacity, and the system is fine until a {{term:metastable-trigger|trigger}}.',
        },
        {
          kind: 'p',
          text: 'Metastable: after the trigger ends, a {{term:sustaining-effect}} keeps the load above capacity. The {{term:recovery-point}} is lower than the load that the system carried before the trigger.',
        },
        { kind: 'diagram', diagramId: 'd26-7-states', caption: 'Step through the three states and the way out.' },
        {
          kind: 'ask',
          question: 'Why is the recovery point lower than the load before the trigger?',
          answer:
            'Before the trigger, the cache served 95% of reads, so the database saw 75 reads/s. Now the cache is empty and retries multiply each miss. The same user traffic offers many times more work, so the system can only recover at a lower traffic.',
        },
      ],
    },
    {
      id: '26.7.s2',
      heading: 'Sustaining effects',
      blocks: [
        {
          kind: 'p',
          text: 'A sustaining effect is a loop. Each one turns overload into more {{term:offered-load}}. Find the loop, because removing the trigger does nothing.',
        },
        { kind: 'diagram', diagramId: 'd26-7-loops', caption: 'Step through the loop after the cache restart.' },
        {
          kind: 'list',
          items: [
            'Retries multiply the load on the slow dependency (18.3). This is a {{term:retry-storm}}.',
            'Cache misses go to the database, time out, and never fill the cache.',
            '{{term:wasted-work|Work for clients that left}} uses capacity for nothing (26.5).',
            'A restart of many instances makes a {{term:connection-storm}} and empties local caches.',
            'Queues grow memory and garbage-collection time.',
          ],
        },
      ],
    },
    {
      id: '26.7.s3',
      heading: 'Find it in the metrics',
      blocks: [
        {
          kind: 'p',
          text: 'The trigger metric is back to normal, but {{term:goodput}} stays low. The offered load at the dependency is higher than before the trigger. {{term:attempts-per-request|Attempts per request}} is 2.8 against a normal 1.05. Latency sits at the timeout value.',
        },
        {
          kind: 'metric',
          chart: {
            title: 'Trigger and resource, orders-api incident',
            unit: '%',
            x: ['10:00', '10:02', '10:05', '10:10', '10:20', '10:30', '10:40'],
            series: [
              { label: 'Redis available', points: [100, 0, 100, 100, 100, 100, 100] },
              { label: 'cache hit ratio', points: [95, 0, 12, 18, 20, 19, 20] },
              { label: 'PostgreSQL CPU', points: [35, 60, 100, 100, 100, 100, 100] },
            ],
          },
        },
        {
          kind: 'metric',
          chart: {
            title: 'Retries and goodput, orders-api incident',
            unit: 'see label',
            x: ['10:00', '10:02', '10:05', '10:10', '10:20', '10:30', '10:40'],
            series: [
              { label: 'attempts per request (×10)', points: [10.5, 14, 26, 28, 28, 28, 28] },
              { label: 'goodput, % of normal', points: [100, 60, 35, 30, 30, 31, 30] },
            ],
          },
        },
        {
          kind: 'ask',
          question: 'Utilization is 100% while successful throughput falls. What does this pair tell you?',
          answer:
            'The resource is busy with work that does not help users: retries, timed-out reads, and reads for clients that left. More capacity alone would also fill with this work. The load must decrease first.',
        },
      ],
    },
    {
      id: '26.7.s4',
      heading: 'Recovery: decrease the load below the recovery point',
      blocks: [
        {
          kind: 'p',
          text: 'Shed traffic at the edge, sheddable classes first (26.4). Turn client retries down to one attempt through config. Let the cache fill while the database is under capacity, with {{term:request-collapsing|request coalescing}} (11.4).',
        },
        { kind: 'diagram', diagramId: 'd26-7-recovery', caption: 'Step through the recovery, and the restart that makes it worse.' },
        {
          kind: 'p',
          text: 'Then do a {{term:load-ramp}}: admit traffic back in steps, for example +25% at a time. Check database CPU and the hit ratio at each step.',
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'Do not restart all instances: caches go cold and a connection storm starts. Do not scale out the callers: more instances open more connections and send more retries to the same database.',
        },
      ],
    },
  ],
  worked: {
    title: 'Is the orders-api incident metastable?',
    problem: [
      {
        kind: 'p',
        text: 'Decide if the `orders-api` incident is metastable, and name its sustaining effects. Data at 10:40: 1,500 requests/s, hit ratio 20%, attempts per request 2.8, PostgreSQL capacity about 600 reads/s, goodput 30% of normal.',
      },
    ],
    steps: [
      { text: 'Find the trigger: the Redis restart from 10:02:00 to 10:02:30.', fade: 0 },
      { text: 'Check the trigger: Redis is available from 10:02:30, so the trigger has ended.', fade: 0 },
      {
        text: 'Offered load at PostgreSQL: misses are 80% of 1,500 = 1,200 reads/s. With 2.8 attempts, that is about 3,400 attempts/s against a capacity of about 600.',
        fade: 1,
      },
      { text: 'Goodput: 30% of normal, while database CPU is 100%.', fade: 1 },
      { text: 'Conclusion: metastable. The sustaining effects are retries and cache fills that time out.', fade: 0 },
      {
        text: 'Recovery point: offered reads must fall below about 600/s. Shed 60% and cut retries to 1: 0.4 × 1,500 × 0.8 = 480 reads/s. Then the cache can fill.',
        fade: 2,
      },
    ],
    result:
      'The trigger ended 38 minutes ago, and the offered load is about 5.7 times the database capacity. Only a lower load ends it. The declaration, the mitigation, the timeline, and the postmortem are the drill, with no hints.',
  },
  failureModes: [
    {
      title: 'A retry storm keeps the overload',
      symptom: 'The error ratio stays at 70% long after the trigger ended.',
      signals:
        'Attempts per request are above 2.5. Database connections are at `max_connections`. Client errors are `timeout after 1000ms`. The trigger ended 30 minutes ago.',
      fix: 'Cut retries through config, and shed at the edge until the dependency is under capacity.',
    },
    {
      title: 'A restart makes it worse',
      symptom: 'After a restart of all instances, the error ratio rises from 70% to 85%.',
      signals:
        '600 new connections open in 20 s. PostgreSQL logs many `connection authorized` lines, and database CPU stays at 100%.',
      fix: 'Do not restart while the load is above the recovery point. Shed and ramp instead.',
    },
    {
      title: 'A scale-out makes it worse',
      symptom: 'Autoscaling adds 30 instances on high CPU, and the error ratio rises.',
      signals:
        'PostgreSQL logs `FATAL: sorry, too many clients already`. The new instances fail their first queries and retry.',
      fix: 'Cap the autoscaling maximum to the {{term:connection-budget}} of the database. Shed first.',
    },
  ],
  drill: {
    id: '26.7.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'e'],
    prompt:
      'An agent drafted the recovery plan for the `orders-api` incident and a config change to ship with it. Review both. Mark each line that keeps the load above the recovery point or adds load.',
    artifact: {
      title: 'incident/recovery-plan.md (agent draft, 10:44 UTC)',
      language: 'markdown',
      lines: [
        '# Recovery plan: orders-api errors after the Redis restart',
        '',
        'Status: SEV1. Redis is back since 10:02:30 UTC, but 70% of orders-api requests fail.',
        '',
        '## Steps',
        '1. Restart all orders-api instances to clear the connection pools.',
        '2. Scale orders-api from 30 to 60 instances to add capacity for the cache misses.',
        '3. Turn off the recommendations widget at the edge (sheddable traffic).',
        '4. Watch the error ratio for 15 minutes. If it stays high, raise max_connections to 1,200.',
        '',
        '## Config change shipped with the plan',
        '```ts',
        '// orders-api/src/db-read.ts',
        'export const readRetry = { attempts: 3, timeoutMs: 1000, backoffMs: 100 }; // fixed backoff',
        '',
        'export async function getProduct(id: string): Promise<Product> {',
        '  const cached = await redis.get(`product:${id}`);',
        '  if (cached) return JSON.parse(cached);',
        "  const row = await withRetry(() => pg.query('SELECT * FROM products WHERE id = $1', [id]), readRetry);",
        "  await redis.set(`product:${id}`, JSON.stringify(row.rows[0]), 'EX', 3600);",
        '  return row.rows[0];',
        '}',
        '```',
      ],
    },
    defects: [
      {
        lines: [6],
        title: 'Step 1 restarts all instances',
        why: 'The pools are full because the database is slow, not because they are broken. A full restart opens 600 connections at once, drops in-flight requests, and empties local caches.',
        fix: 'Remove the restart. Shed traffic at the edge and cut retries first.',
      },
      {
        lines: [7, 9],
        title: 'Steps 2 and 4 add connections to a saturated database',
        why: '60 instances × 20 connections = 1,200, twice `max_connections`. Each new instance also sends its misses and retries to the same database. Raising `max_connections` adds memory per backend on a database that is already at 100% CPU.',
        fix: 'Keep the caller count inside the connection budget. Add database capacity only after the load is below the recovery point, and then as a planned change.',
      },
      {
        lines: [14, 19],
        title: 'The config keeps 3 attempts with no jitter, no budget, and no coalescing',
        why: 'Each miss can still make 3 database reads with a fixed 100 ms gap, so retries stay in step across instances. Every concurrent miss for the same key reads the database separately.',
        fix: 'Set attempts to 1 during the incident. Add jittered backoff, a retry budget, and single-flight coalescing per key on the cache-fill path.',
      },
    ],
    decoys: [
      {
        lines: [8],
        why: 'Turning off a sheddable widget at the edge decreases the load. This step is correct, but it is too small to reach the recovery point alone.',
      },
      {
        lines: [3],
        why: 'SEV1 is correct: a core flow fails for 70% of requests, which is more than 25% of users.',
      },
    ],
    explanation:
      'The plan treats the incident as missing capacity. It is a load loop, so every step that adds callers or connections feeds it. The only correct step sheds a little load. A good plan sheds, cuts retries, lets the cache fill, and ramps.',
  },
  retrieval: [
    {
      id: '26.7.r1',
      type: 'drill',
      exercise: 'drill',
      proofs: ['e', 'a'],
      prompt:
        'Module failure drill. You take the incident lead for `orders-api` at 10:41 UTC. Use the evidence to declare, diagnose, and mitigate.',
      steps: [
        {
          id: 's1',
          situation: [
            {
              kind: 'metric',
              chart: {
                title: 'orders-api error ratio and request rate',
                unit: '%',
                x: ['10:00', '10:02', '10:05', '10:10', '10:20', '10:30', '10:40'],
                series: [
                  { label: 'error ratio', points: [0.1, 30, 62, 70, 71, 69, 70] },
                  { label: 'requests, % of normal', points: [100, 100, 104, 108, 109, 108, 109] },
                ],
              },
            },
            {
              kind: 'p',
              text: '`orders-api` serves order creation and order status for all customers. Support reports that most customers cannot place orders.',
            },
          ],
          prompt: 'What severity do you declare?',
          options: [
            {
              id: 'a',
              text: 'SEV1.',
              correct: true,
              why: 'A core flow fails for about 70% of requests, which is far above 25% of users.',
            },
            {
              id: 'b',
              text: 'SEV2.',
              correct: false,
              why: 'SEV2 is for 1–25% of users on a core flow. The impact here is about three times that limit.',
            },
            {
              id: 'c',
              text: 'SEV3, because some requests still succeed.',
              correct: false,
              why: 'SEV3 is degraded with little user impact. Most customers cannot order.',
            },
            {
              id: 'd',
              text: 'No severity yet. Declare after the root cause is known.',
              correct: false,
              why: 'Severity comes from impact, not from cause. A late declaration delays the people and the authority that the incident needs.',
            },
          ],
        },
        {
          id: 's2',
          situation: [
            {
              kind: 'metric',
              chart: {
                title: 'Cache, database, and retries',
                unit: 'see label',
                x: ['10:00', '10:02', '10:05', '10:10', '10:20', '10:30', '10:40'],
                series: [
                  { label: 'cache hit ratio (%)', points: [95, 0, 12, 18, 20, 19, 20] },
                  { label: 'PostgreSQL CPU (%)', points: [35, 60, 100, 100, 100, 100, 100] },
                  { label: 'attempts per request (×10)', points: [10.5, 14, 26, 28, 28, 28, 28] },
                ],
              },
            },
            {
              kind: 'artifact',
              artifact: {
                title: 'orders-api log, PostgreSQL log, node metrics, deploy log',
                language: 'log',
                lines: [
                  '{"level":"warn","time":"2026-11-30T10:40:12.018Z","svc":"orders-api","msg":"db read failed","err":"timeout after 1000ms","attempt":3,"key":"product:88412"}',
                  '{"level":"warn","time":"2026-11-30T10:40:12.044Z","svc":"orders-api","msg":"db read failed","err":"timeout after 1000ms","attempt":2,"key":"product:88412"}',
                  '2026-11-30 10:40:13.207 UTC [48812] FATAL:  sorry, too many clients already',
                  'node ip-10-0-3-17: disk_used_percent=94 (root volume); orders-api pod error ratio 70%, same as other nodes',
                  'redis-orders-001: uptime_in_seconds=2290, connected_clients=30, used_memory=410mb (normal 6.1gb)',
                  'deploys: orders-api v2.41 at 2026-11-28T15:20Z; no change since',
                ],
              },
            },
          ],
          prompt: 'Which diagnosis fits all the evidence?',
          options: [
            {
              id: 'a',
              text: 'A metastable failure: the Redis restart ended, but timeouts stop the cache from filling and retries keep PostgreSQL saturated.',
              correct: true,
              why: 'Redis is up with a small dataset, the hit ratio is stuck, attempts are near the limit of 3, and reads time out. The loop needs no trigger.',
            },
            {
              id: 'b',
              text: 'The full disk on node ip-10-0-3-17 makes `orders-api` fail.',
              correct: false,
              why: 'The error ratio on that node equals the other nodes. A local disk problem would make that node worse than the rest. Record it as a ruled-out false lead.',
            },
            {
              id: 'c',
              text: 'Redis is still failing and must be repaired.',
              correct: false,
              why: 'Redis has been up for 2,290 s and has a connection from each of the 30 instances. It is almost empty because nothing fills it, not because it fails.',
            },
            {
              id: 'd',
              text: 'A bad deploy of `orders-api`.',
              correct: false,
              why: 'The last deploy was two days ago, and the errors started with the Redis restart. A rollback would change nothing.',
            },
          ],
        },
        {
          id: 's3',
          situation: [
            {
              kind: 'p',
              text: 'Available now: an edge rule that sheds a share of traffic by priority class, and a runtime config for the database read attempts. Each takes about 2 minutes.',
            },
          ],
          prompt: 'What do you do first?',
          options: [
            {
              id: 'a',
              text: 'Shed 60% of traffic at the edge, sheddable classes first, and set read attempts to 1.',
              correct: true,
              why: 'Offered reads fall to about 0.4 × 1,500 × 0.8 = 480/s with one attempt. That is below the 600 reads/s capacity, so reads finish and the cache can fill.',
            },
            {
              id: 'b',
              text: 'Restart all `orders-api` instances to clear the connection pools.',
              correct: false,
              why: 'The pools are full because the database is slow. A restart opens 600 connections at once and empties local caches, so the load rises.',
            },
            {
              id: 'c',
              text: 'Scale `orders-api` out to 60 instances.',
              correct: false,
              why: 'More callers send more misses and retries to the same database. The new pools need 600 more connections, which the database refuses.',
            },
            {
              id: 'd',
              text: 'Raise `max_connections` to 2,000.',
              correct: false,
              why: 'Each connection is a backend process with its own memory. More connections on a saturated database add contention, not capacity.',
            },
            {
              id: 'e',
              text: 'Flush Redis to remove bad entries.',
              correct: false,
              why: 'The few entries that did fill are the only reads the database does not serve. A flush lowers the hit ratio further.',
            },
          ],
        },
        {
          id: 's4',
          situation: [
            {
              kind: 'metric',
              chart: {
                title: 'After shedding 60% and setting attempts to 1 at 10:46',
                unit: '%',
                x: ['10:46', '10:48', '10:50', '10:52', '10:54'],
                series: [
                  { label: 'cache hit ratio', points: [20, 48, 71, 86, 92] },
                  { label: 'PostgreSQL CPU', points: [100, 82, 64, 51, 44] },
                  { label: 'error ratio, admitted traffic', points: [40, 9, 3, 1, 0.4] },
                ],
              },
            },
          ],
          prompt: 'What is the next action?',
          options: [
            {
              id: 'a',
              text: 'Ramp the admitted traffic in steps, for example from 40% to 65% to 90% to 100%, and check CPU and hit ratio before each step.',
              correct: true,
              why: 'The cache is warm for the hot keys, but new keys still miss. Steps keep the database under capacity while the rest of the cache fills.',
            },
            {
              id: 'b',
              text: 'Remove all shedding at once, because the error ratio is 0.4%.',
              correct: false,
              why: 'Traffic jumps 2.5 times in one step. Cold keys and any remaining retries can push the database back over the recovery point.',
            },
            {
              id: 'c',
              text: 'Keep shedding 60% until the next business day.',
              correct: false,
              why: 'The system has recovered enough to ramp. Keeping the shed blocks 60% of customers for no reason.',
            },
            {
              id: 'd',
              text: 'Set read attempts back to 3 now.',
              correct: false,
              why: 'The retry config is a sustaining effect. Restore retries only with a budget and jitter, after the incident, as a reviewed change.',
            },
          ],
        },
      ],
      debrief: [
        'Severity came from impact: about 70% failures on a core flow is SEV1.',
        'The trigger had ended. Stuck hit ratio, attempts near the limit, and CPU at 100% showed the sustaining loop.',
        'The full disk on one node was a false lead. Equal error ratios on all nodes ruled it out.',
        'The mitigation decreased offered load below the recovery point. The ramp then brought traffic back without re-entering the loop.',
      ],
      explanation:
        'In a metastable failure, actions that add callers, connections, or retries feed the loop. Actions that decrease offered load end it.',
    },
    {
      id: '26.7.r2',
      type: 'written',
      exercise: 'spec',
      proofs: ['e', 'c'],
      prompt:
        'Complete the incident record for the `orders-api` drill. The timeline skeleton has the times from the evidence. Postmortem lines 1 and 2 are given. Write the action and the evidence for each open timeline line, and write postmortem lines 3, 4, and 5.',
      artifact: {
        title: 'incident/orders-api-2026-11-30.md (skeleton)',
        language: 'markdown',
        lines: [
          '## Timeline (UTC)',
          '10:02:00  Redis node restarts with an empty cache (trigger). Source: Redis log.',
          '10:02:30  Redis available again. Source: Redis uptime.',
          '10:05     Page OrdersBudgetBurnFast fires. Error ratio 62%. Source: Alertmanager.',
          '10:41     Incident lead takes over. SEV1 declared. Source: incident channel.',
          '10:43     ___ (false lead)',
          '10:46     ___ (mitigation)',
          '10:54     ___ (result)',
          '11:10     ___ (recovery)',
          '',
          '## Five-line postmortem',
          '1. Impact: 10:02 to 11:10 UTC, up to 70% of orders-api requests failed; most customers could not order.',
          '2. Trigger: the Redis cache node restarted at 10:02:00 with an empty cache.',
          '3. ___',
          '4. ___',
          '5. ___',
        ],
      },
      modelAnswer: [
        '10:43 Disk 94% on node ip-10-0-3-17 checked: error ratio equal on all nodes. Ruled out.',
        '10:46 Shed 60% at the edge (sheddable first) and set read attempts to 1. Expected: offered reads about 480/s, under 600.',
        '10:54 Hit ratio 92%, database CPU 44%, error ratio 0.4% on admitted traffic. Ramp started: 65%, 90%, 100%.',
        '11:10 All traffic admitted, error ratio 0.1%. Incident resolved.',
        '3. Contributing factors: read retries with 3 attempts and no budget; cache fills that time out never write; no coalescing; database capacity below the miss load.',
        '4. Detection: the fast-burn page at 10:05. Mitigation: edge shedding and attempts set to 1 at 10:46, then a stepped ramp; time to mitigate 41 minutes.',
        '5. Action: owner orders-team lead adds a retry budget, jitter, and single-flight cache fill to `db-read.ts`, with a load test of an empty cache, by 2026-12-14.',
      ],
      rubric: [
        { id: 'a', text: 'Each open timeline line has the action or finding, and the evidence that supports it.' },
        { id: 'b', text: 'The false lead is recorded as ruled out, with the evidence.' },
        { id: 'c', text: 'The mitigation line states its expected effect, and the next line records the measured result.' },
        { id: 'd', text: 'Line 3 names the sustaining effects as contributing factors, with no names of people.' },
        { id: 'e', text: 'Line 4 states what detected the incident and what stopped it, with a time.' },
        { id: 'f', text: 'Line 5 has one action item with an owner, a mechanism, and a date.' },
      ],
      passCount: 4,
      explanation:
        'A useful record shows what was checked, what was done, and what each action changed. The contributing factors must be the loop, not the trigger, because the next trigger will be different.',
    },
    {
      id: '26.7.r3',
      type: 'order',
      exercise: 'order',
      proofs: ['e'],
      prompt: 'Put the recovery actions for a metastable failure after a cache restart in order.',
      items: [
        { id: 'a', text: 'Confirm that the trigger has ended and name the sustaining effect.' },
        { id: 'b', text: 'Shed traffic at the edge, sheddable classes first.' },
        { id: 'c', text: 'Cut client retries to one attempt through config.' },
        { id: 'd', text: 'Let the cache fill while the database is under capacity.' },
        { id: 'e', text: 'Ramp traffic back in steps, with a metric check at each step.' },
      ],
      explanation:
        'Diagnose first, then decrease the load, then let the state recover, then add load back slowly. Each step needs the one before it.',
    },
    {
      id: '26.7.r4',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'During a database overload, autoscaling adds 30 instances to the 30 `orders-api` instances. Each has a pool of 20 connections. `max_connections` is 600. What do you expect?',
      options: [
        {
          id: 'a',
          text: 'New instances get `FATAL: sorry, too many clients already`, retry, and the error ratio rises.',
          correct: true,
          why: 'The existing pools already use all 600 connections. The new instances cannot connect, and their retries add more load.',
        },
        {
          id: 'b',
          text: 'The error ratio falls, because there are twice as many instances.',
          correct: false,
          why: 'The bottleneck is the database, not `orders-api`. More callers do not add database capacity.',
        },
        {
          id: 'c',
          text: 'Nothing changes, because the new instances wait for free connections.',
          correct: false,
          why: 'A refused connection is an error, not a wait. The instances fail requests and retry.',
        },
        {
          id: 'd',
          text: 'The database raises its connection limit automatically.',
          correct: false,
          why: 'PostgreSQL `max_connections` is fixed at server start. It does not change with demand.',
        },
      ],
      explanation: 'Cap the autoscaling maximum to the connection budget of the shared database, and shed before you scale callers.',
    },
    {
      id: '26.7.r5',
      type: 'choice',
      exercise: 'recall',
      proofs: ['a', 'e'],
      prompt: 'Which set of signals shows a metastable failure, and not a normal overload?',
      options: [
        {
          id: 'a',
          text: 'The trigger has ended, offered load at the dependency is above its pre-trigger level, utilization is 100%, and goodput stays low.',
          correct: true,
          why: 'The load stays high with no trigger, which only a sustaining loop explains.',
        },
        {
          id: 'b',
          text: 'Traffic doubled, CPU is 100%, and latency is high.',
          correct: false,
          why: 'This is a normal overload with an active cause. It ends when the traffic falls.',
        },
        {
          id: 'c',
          text: 'One instance has high latency, and the others are normal.',
          correct: false,
          why: 'This is a local fault, such as a gray failure on one host, not a system-wide loop.',
        },
        {
          id: 'd',
          text: 'Error ratio is high right after a deploy, and drops after a rollback.',
          correct: false,
          why: 'The failure ends when the trigger is removed, so it is not metastable.',
        },
      ],
      explanation: 'The test is simple: is the trigger gone, and is the failure still there? If yes, find the loop and decrease the load.',
    },
  ],
  checklist: [
    'The diagnosis checks that the trigger ended, and names the sustaining effect.',
    'The first action decreases the offered load (shed, cut retries) below the recovery point.',
    'The plan avoids a full restart and a caller scale-out while the dependency is saturated.',
    'The ramp back has steps, with a metric check at each step.',
    'The action items add a retry budget, jitter, and request coalescing.',
  ],
  glossary: [
    'metastable-failure',
    'vulnerable-state',
    'metastable-trigger',
    'sustaining-effect',
    'recovery-point',
    'offered-load',
    'attempts-per-request',
    'connection-storm',
    'load-ramp',
  ],
};
