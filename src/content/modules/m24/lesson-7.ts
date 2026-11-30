import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'saturation',
    term: 'Saturation',
    definition:
      'The amount of work that waits for a resource because the resource is fully busy. Examples are the run queue for CPU and the waiters for a pool. A saturated resource adds wait time to every request that needs it.',
  },
  {
    id: 'db-load',
    term: 'DBLoad (average active sessions)',
    definition:
      'The average number of database sessions that run or wait at the same time. Above the vCPU count, sessions wait. The wait event shows if they wait for CPU, I/O, or a lock.',
    aws: 'CloudWatch Database Insights / Performance Insights DBLoad',
    gcp: 'Cloud SQL Query Insights',
    azure: 'Query Store and Query Performance Insight',
  },
  {
    id: 'wait-event',
    term: 'Wait event',
    definition:
      'The name of the thing a database session waits for, such as `Lock:transactionid`, `IO:DataFileRead`, or `LWLock:BufferMapping`. In PostgreSQL, `pg_stat_activity` shows `wait_event_type` and `wait_event`.',
  },
  {
    id: 'listen-queue-overflow',
    term: 'Listen-queue overflow',
    definition:
      'A connection that the kernel drops because the accept queue of a listening socket is full. The process does not accept connections fast enough. `nstat` shows it as `TcpExtListenOverflows`.',
  },
  {
    id: 'node-inspector',
    term: 'Node.js inspector',
    definition:
      'The debugging interface that `--inspect` opens on a TCP port, 9229 by default. Any client that connects can run code in the process, so it must never listen on a network interface in production.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd24-red-then-use',
    title: 'RED along the path, then USE inside one service',
    cols: 4,
    rows: 3,
    groups: [{ id: 'inside', label: 'inside checkout-api', col: 0, row: 2, w: 4, h: 1 }],
    nodes: [
      { id: 'gw', kind: 'balancer', label: 'gateway', sub: 'p99 2.6 s', col: 0, row: 0 },
      { id: 'co', kind: 'service', label: 'checkout-api', sub: 'p99 2.6 s', col: 1, row: 0 },
      { id: 'pay', kind: 'service', label: 'payments-api', sub: 'p99 90 ms, flat', col: 2, row: 0 },
      { id: 'db', kind: 'datastore', label: 'PostgreSQL', sub: 'query 4 ms, flat', col: 3, row: 0 },
      { id: 'n1', kind: 'note', label: 'deploy 11:58', sub: 'checkout-api', col: 1, row: 1 },
      { id: 'cpu', kind: 'process', label: 'CPU per core', sub: 'core 2: 100%', col: 0, row: 2 },
      { id: 'el', kind: 'process', label: 'event loop', sub: 'delay p99 1.9 s', col: 1, row: 2 },
      { id: 'pool', kind: 'process', label: 'pg pool', sub: '6 of 20, 0 wait', col: 2, row: 2 },
      { id: 'net', kind: 'process', label: 'network', sub: '3% of baseline', col: 3, row: 2 },
    ],
    edges: [
      { id: 'e1', from: 'gw', to: 'co', kind: 'sync' },
      { id: 'e2', from: 'co', to: 'pay', kind: 'sync' },
      { id: 'e3', from: 'pay', to: 'db', kind: 'sync' },
      { id: 'e4', from: 'co', to: 'n1', kind: 'link' },
    ],
    steps: [
      {
        caption: 'Check the change events first. A deploy of `checkout-api` finished at 11:58, six minutes before the p99 rose.',
        active: ['n1', 'co', 'e4'],
      },
      {
        caption: 'RED along the path: the gateway and `checkout-api` both show p99 2.6 s. `payments-api` and the query time are flat.',
        active: ['gw', 'co', 'pay', 'db', 'e1', 'e2', 'e3'],
        failed: ['co'],
        packet: 'e1',
      },
      {
        caption: 'The latency starts in `checkout-api`, the first service on the path whose own duration grew. Now apply USE inside it.',
        active: ['co', 'inside'],
        failed: ['co'],
      },
      {
        caption: 'USE inside: one core at 100% and an event-loop delay of 1.9 s. The pool has no waiters and the network is idle.',
        active: ['cpu', 'el', 'pool', 'net'],
        failed: ['el', 'cpu'],
      },
    ],
  },
  {
    id: 'd24-wrong-fix',
    title: 'Scale-out and restart against a lock bottleneck',
    cols: 3,
    rows: 3,
    groups: [{ id: 'app', label: 'orders-api fleet', col: 0, row: 0, w: 1, h: 3 }],
    nodes: [
      { id: 'a1', kind: 'service', label: '20 instances', sub: 'pool 10 each', col: 0, row: 0 },
      { id: 'a2', kind: 'service', label: '+10 instances', sub: 'pool 10 each', col: 0, row: 2 },
      { id: 'db', kind: 'datastore', label: 'PostgreSQL', sub: '1 hot row lock', col: 2, row: 1 },
      { id: 'n', kind: 'note', label: 'DB waits 190→290', sub: 'same row lock', col: 1, row: 1 },
    ],
    edges: [
      { id: 'c1', from: 'a1', to: 'db', kind: 'sync', label: '200 conns' },
      { id: 'c2', from: 'a2', to: 'db', kind: 'sync', label: '+100 conns', labelSide: 'b' },
    ],
    steps: [
      {
        caption: '20 instances hold 200 connections. About 190 of them wait in the database for one row lock. The pools are full, and 180 requests wait in the app for a connection.',
        active: ['a1', 'c1', 'db'],
        packet: 'c1',
      },
      {
        caption: 'The team adds 10 instances. They open 100 more connections that queue on the same lock.',
        active: ['a2', 'c2', 'db'],
        packet: 'c2',
      },
      {
        caption: 'Database lock waiters grow from about 190 to about 290. Each transaction waits longer, and timeouts rise. The scale-out added load to the saturated resource.',
        active: ['n', 'db', 'c1', 'c2'],
        failed: ['db', 'n'],
      },
      {
        caption: 'A restart empties every pool for about a minute. The same code takes the same lock, and the waiters return.',
        active: ['a1', 'a2', 'db'],
        failed: ['db'],
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '24.7',
  title: 'Bottleneck analysis with USE and RED',
  minutes: 25,
  objectives: [
    'Apply the USE method to identify the saturated resource from metrics.',
    'Use RED metrics per service to find the service where the latency starts, before you apply USE inside it.',
    'In a failure drill with no hints, select the first mitigation and record a timeline with the evidence for each action.',
  ],
  pretest: [
    {
      id: '24.7.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A host has 4 vCPUs and runs one Node.js process for the API. Host CPU shows 26%. Event-loop delay p99 is 1.5 s. What is the state of the CPU for this API?',
      options: [
        {
          id: 'a',
          text: 'Saturated: the one process uses one full core, and the host average hides it.',
          correct: true,
          why: 'One single-threaded process at 100% of one core shows as about 25% on 4 vCPUs. The event-loop delay confirms the wait.',
        },
        {
          id: 'b',
          text: 'Fine: 74% of the CPU is free.',
          correct: false,
          why: 'The free CPU is on other cores, which this process cannot use. The host average is the wrong unit for a single-threaded server.',
        },
        {
          id: 'c',
          text: 'Unknown: CPU and event-loop delay are not related.',
          correct: false,
          why: 'CPU-bound work on the event loop is the most common cause of event-loop delay (01.5).',
        },
      ],
      explanation: 'Measure CPU per process or per core for single-threaded servers. A host average can hide a full core.',
    },
    {
      id: '24.7.p2',
      type: 'choice',
      exercise: 'recall',
      prompt: 'What is the order of the RED and USE methods in a latency incident?',
      options: [
        {
          id: 'a',
          text: 'RED per service along the path finds where the latency starts. USE inside that service finds which resource is saturated.',
          correct: true,
          why: 'RED is per service and finds the location. USE is per resource and finds the cause inside one location.',
        },
        {
          id: 'b',
          text: 'USE on every host first, then RED for the service with the highest CPU.',
          correct: false,
          why: 'USE on every host produces many tables, and the busiest host is often not the cause. Find the service first.',
        },
        {
          id: 'c',
          text: 'They answer the same question, so use one of them.',
          correct: false,
          why: 'RED answers "where", and USE answers "why". You need both, in this order.',
        },
      ],
      explanation: 'Go from the request path to one service, then from the service to one resource.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: '`checkout-api` p99 goes from 220 ms to 2.6 s at 12:04. The error rate is 0.3%. Host CPU is 31% on 4 vCPUs. The database {{term:db-load|DBLoad}} is 2 on 8 vCPUs.',
    },
    {
      kind: 'p',
      text: 'An agent triage note says: "CPU is fine. The database is the likely cause. Double the database instance size." You must find the saturated resource with evidence, and stop the impact.',
    },
  ],
  segments: [
    {
      id: '24.7.s1',
      heading: 'RED to find where, USE to find why',
      blocks: [
        {
          kind: 'p',
          text: 'The {{term:red-method|RED method}} gives each service its rate, errors, and duration. Follow the duration along the request path to the first service where its own time grows. Then apply the {{term:use-method|USE method}} inside that service: for each resource, its utilization, {{term:saturation}}, and errors.',
        },
        { kind: 'diagram', diagramId: 'd24-red-then-use', caption: 'Step through RED along the path, then USE inside one service.' },
        {
          kind: 'p',
          text: 'Check change events before any metric: deploys, config changes, feature flags, and traffic shifts. Many incidents start soon after a change, and a rollback is often the fastest {{term:mitigation}}.',
        },
        {
          kind: 'ask',
          question: 'The gateway p99 and the `checkout-api` p99 both rose to 2.6 s. Why is the gateway not the place to apply USE?',
          answer:
            'The gateway duration includes the time it waits for `checkout-api`. Its own time did not grow. The first service whose own time grew is `checkout-api`, because its dependencies stayed flat.',
        },
      ],
    },
    {
      id: '24.7.s2',
      heading: 'The resource list',
      blocks: [
        {
          kind: 'p',
          text: 'List hardware and software resources. Hardware: CPU, memory, disk, and network. Software: the event loop, the libuv {{term:thread-pool|thread pool}} (4 threads by default), connection pools, locks, file descriptors, worker slots, and queues.',
        },
        {
          kind: 'table',
          head: ['Resource', 'Utilization', 'Saturation', 'Errors'],
          rows: [
            ['CPU', 'Per-core and per-process %', 'Run queue; {{term:psi|PSI}} `/proc/pressure/cpu`; `cpu.stat` `nr_throttled`', 'Machine-check errors (rare)'],
            ['Memory', '`mem_used_percent` (agent needed on EC2)', 'PSI `/proc/pressure/memory`; swapping; GC time', 'OOM kills; `heap out of memory`'],
            ['Disk', 'Busy time', 'Queue depth; `await` in `iostat -x`', 'I/O errors in `dmesg`'],
            ['Network', 'Throughput against the baseline', 'ENA `*_allowance_exceeded`; retransmits', 'Interface drops'],
            ['Listen socket', 'Accept rate', '`ss -ltn` Recv-Q near backlog', '{{term:listen-queue-overflow|Listen overflows}}: `TcpExtListenOverflows`'],
            ['Event loop', 'Event-loop utilization', '{{term:event-loop-lag|Event-loop delay}} (`monitorEventLoopDelay`)', 'Request timeouts'],
            ['Connection pool', 'In use ÷ max', '{{term:pool-wait-queue|Waiters}} (`pool.waitingCount`)', '`timeout exceeded when trying to connect`'],
            ['Database', '{{term:db-load|DBLoad}} ÷ vCPUs', '{{term:wait-event|Wait events}}, for example `Lock:transactionid`', 'Deadlocks; `lock_timeout` errors'],
          ],
        },
        {
          kind: 'notice',
          level: 'note',
          text: 'Default EC2 metrics have no memory metric. Without the CloudWatch agent, the USE table of an EC2 host has no memory row. GCP needs the Ops Agent for the same data.',
        },
      ],
    },
    {
      id: '24.7.s3',
      heading: 'Utilization traps',
      blocks: [
        {
          kind: 'p',
          text: 'An average over cores hides one full core: one Node.js process at 100% shows 25% on 4 vCPUs. An average over time hides bursts (24.3). So read CPU per process or per core, at a short interval.',
        },
        {
          kind: 'metric',
          chart: {
            title: 'checkout-api host: average CPU and core 2',
            unit: '%',
            x: ['11:55', '11:58', '12:01', '12:04', '12:07', '12:10'],
            series: [
              { label: 'host CPU average', points: [14, 15, 29, 31, 31, 30] },
              { label: 'core 2 (checkout process)', points: [38, 40, 98, 100, 100, 100] },
            ],
            threshold: { value: 100, label: '100% of one core' },
          },
        },
        {
          kind: 'p',
          text: 'Disk `%util` near 100% does not mean that an SSD is full, because SSDs serve many requests in parallel. Use the wait time and the queue depth. A software resource can be saturated while all hardware is idle, for example a hot row lock with many {{term:lock-wait|lock waits}}.',
        },
        {
          kind: 'ask',
          question: 'Database CPU is 35%, but `DBLoad` is 190 on 16 vCPUs, and 96% of it is `Lock:transactionid`. Is the database hardware the bottleneck?',
          answer:
            'No. A lock is the bottleneck, not the database hardware. `DBLoad` counts sessions that wait, and these sessions wait for one transaction to release a row. Lock waits use no CPU, so a larger instance does not help. Find the transaction that holds the lock.',
        },
      ],
    },
    {
      id: '24.7.s4',
      heading: 'Wrong fixes',
      blocks: [
        {
          kind: 'p',
          text: 'More app instances add load to a downstream bottleneck: more connections and more lock waiters. A restart empties the pool queue for a minute, and then it fills again. Check the pool with Little’s law: connections in use = query rate × hold time.',
        },
        { kind: 'diagram', diagramId: 'd24-wrong-fix', caption: 'Step through two wrong fixes for a lock bottleneck.' },
        {
          kind: 'p',
          text: 'Mitigate by removing the cause, for example roll back the change, or by shedding work. Then confirm the recovery with the same metric that showed the problem.',
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'Do not open the {{term:node-inspector|Node.js inspector}} on a network interface to profile production. `--inspect=0.0.0.0:9229` lets any host that can reach the port run code in the process. Use `--cpu-prof` or a profiler that writes a file, or bind to 127.0.0.1 and use an SSH tunnel.',
        },
      ],
    },
  ],
  worked: {
    title: 'Find the saturated resource in checkout-api',
    problem: [
      {
        kind: 'p',
        text: 'A deploy of `checkout-api` finished at 11:58. At 12:04 its p99 is 2.6 s. Use the RED data and the USE table to find the saturated resource, then select the mitigation.',
      },
      {
        kind: 'table',
        head: ['Signal', 'Value at 12:06'],
        rows: [
          ['`checkout-api` duration p99', '2.6 s (was 220 ms)'],
          ['`payments-api` duration p99; query time p99', '90 ms, flat; 4 ms, flat'],
          ['Host CPU; checkout process CPU', '31%; 100% of one core'],
          ['Event-loop delay p99', '1.9 s'],
          ['Memory; disk await; ENA allowance counters', 'Flat; 0.4 ms; zero'],
          ['pg pool', '6 of 20 in use, 0 waiters'],
          ['Diff of the 11:58 deploy', 'Adds `zlib.gzipSync()` of a 2 MB audit payload in each request'],
        ],
      },
    ],
    steps: [
      {
        text: 'RED: `checkout-api` duration grows, while `payments-api` and the query time stay flat. So the latency starts in `checkout-api`.',
        fade: 0,
      },
      {
        text: 'CPU: host CPU is 31%, but the checkout process uses 100% of one core, and the event-loop delay p99 is 1.9 s. So the event loop is saturated.',
        fade: 1,
      },
      {
        text: 'Memory, disk, and network show no saturation: memory is flat, disk await is low, and the ENA counters are zero.',
        fade: 0,
      },
      {
        text: 'Pool: 6 of 20 in use with no waiters. The pool is not the bottleneck.',
        fade: 1,
      },
      {
        text: 'Change: the 11:58 deploy runs `zlib.gzipSync()` on a 2 MB payload on the event loop in each request. This is CPU work that blocks all other requests.',
        fade: 2,
      },
      {
        text: 'Mitigation: roll back the deploy, and confirm that the event-loop delay and the p99 recover. The fix then moves the compression off the request path, for example async `zlib.gzip()` in a background job.',
        fade: 0,
      },
    ],
    result:
      'The saturated resource is the event loop of `checkout-api`, hidden by a host CPU average. The database is not involved, so doubling it would cost money and change nothing.',
  },
  failureModes: [
    {
      title: 'Event-loop saturation hidden by host CPU',
      symptom: 'p99 rises by 10 times while the CPU dashboard looks normal.',
      signals:
        'Host CPU 25–35%. One process at 100% of a core. Event-loop delay p99 above 1 s. Client-side spans for database calls grow while the server-side query time is flat.',
      fix: 'Roll back the CPU-heavy change. Move the work off the event loop, to a worker thread or a background job.',
    },
    {
      title: 'Pool saturation from a hot row lock',
      symptom: 'Requests time out waiting for a database connection, while the database CPU is low.',
      signals:
        'Pool waiters grow. The pool logs `Error: timeout exceeded when trying to connect`. `Lock:transactionid` dominates `DBLoad`. Database CPU is about 30%.',
      fix: 'Roll back, or shorten the lock scope. Set `lock_timeout` (09.5). Do not scale out the app.',
    },
    {
      title: 'Network allowance exceeded',
      symptom: 'p99 and timeouts rise at peak on hosts with low CPU and memory use.',
      signals:
        '`pps_allowance_exceeded` or `bw_out_allowance_exceeded` rise in `ethtool -S`. TCP retransmits go up. CPU and memory stay low.',
      fix: 'Use a size with a higher network baseline. Send fewer, larger packets. Spread the load over more instances.',
    },
  ],
  drill: {
    id: '24.7.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'e'],
    prompt:
      'An agent wrote a triage note for the `checkout-api` incident and proposes changes. Mark the lines with a wrong conclusion, a fix that does not fit the evidence, or a change that adds risk.',
    artifact: {
      title: 'incidents/2026-11-30-checkout-latency.md (agent output)',
      language: 'markdown',
      lines: [
        '# Triage: checkout-api latency, 2026-11-30',
        '',
        '## Symptoms',
        '- 12:04: checkout-api p99 2.6 s (normal 220 ms). Error rate 0.3%.',
        '- payments-api p99 90 ms, flat. Query time p99 4 ms, flat.',
        '- Last change: checkout-api deploy v2.31 at 11:58.',
        '',
        '## Resource check',
        '- CPU: host average 31% on 4 vCPUs. CPU is fine, not the bottleneck.',
        '- Memory: 58% used, flat. No OOM kills.',
        '- Network: throughput is 3% of the instance baseline, and the ENA',
        '  allowance counters (bw_in, bw_out, pps) are zero. Not the bottleneck.',
        '- Database: DBLoad 2 on 8 vCPUs, CPU 22%. Wait events mostly CPU.',
        '- pg pool: 6 of 20 in use, 0 waiters.',
        '',
        '## Likely cause',
        '- The application resources look healthy, so the database is the likely',
        '  cause. Checkout reads several tables per request.',
        '',
        '## Proposed actions',
        '1. Double the database instance (db.r7g.2xlarge to db.r7g.4xlarge)',
        '   and add two read replicas for the checkout reads.',
        '2. To profile live, set on all production instances and restart:',
        '   NODE_OPTIONS="--inspect=0.0.0.0:9229"',
        '   Then attach a debugger from the bastion host.',
        '3. Keep v2.31; it contains the new audit feature that product needs.',
        '',
        '## Timeline',
        '- 11:58 deploy v2.31. 12:04 p99 alert. 12:15 this note.',
      ],
    },
    defects: [
      {
        lines: [9],
        title: 'CPU judged from the host average',
        why: 'A Node.js process is single-threaded. One process at 100% of one core shows about 25–31% on 4 vCPUs. The note checks no per-process CPU and no event-loop delay, so it misses the saturated resource.',
        fix: 'Check CPU per process or per core and `monitorEventLoopDelay`. Here one core is at 100%, and the event-loop delay p99 is 1.9 s.',
      },
      {
        lines: [17, 18, 21, 22, 26],
        title: 'Database scale-up against the evidence, and no rollback',
        why: '`DBLoad` is 2 on 8 vCPUs and the query time is flat, so the database is not saturated. The scale-up adds cost and a failover risk and does not change the latency. The note also keeps v2.31, the only change, six minutes before the p99 rose.',
        fix: 'Roll back v2.31 first and confirm recovery. Then follow RED into `checkout-api`, apply USE inside it, and leave the database unchanged.',
      },
      {
        lines: [23, 24, 25],
        title: 'Inspector opened on all interfaces in production',
        why: '`--inspect=0.0.0.0:9229` lets any host that can reach port 9229 run code in the process. This includes reading secrets and customer data. The restart of all instances also adds impact during the incident.',
        fix: 'Profile one instance with `--cpu-prof` or a profiler that writes a file. If you need the inspector, bind it to 127.0.0.1 and use an SSH tunnel.',
      },
    ],
    decoys: [
      {
        lines: [11, 12],
        why: 'Throughput at 3% of the baseline and zero ENA allowance counters is a correct check. The network is not the bottleneck.',
      },
      {
        lines: [14],
        why: 'Six of 20 connections in use with no waiters shows the pool is not saturated. This is a correct USE line.',
      },
    ],
    explanation:
      'The defects interact. The host CPU average hides the saturated event loop, so the note looks away from `checkout-api` and toward the database. It then proposes a costly scale-up that the evidence contradicts, and a debug port that opens the service to code execution. The fast mitigation, a rollback of the 11:58 deploy, is missing.',
  },
  retrieval: [
    {
      id: '24.7.r1',
      type: 'drill',
      exercise: 'drill',
      proofs: ['e', 'a'],
      prompt:
        'Failure drill. You are the incident lead for `orders-api`: 20 instances, each with one pool of 10 database connections. Diagnose the saturated resource, select the first mitigation, and record the timeline.',
      steps: [
        {
          id: 's1',
          situation: [
            {
              kind: 'metric',
              chart: {
                title: 'orders-api: p99 and error rate',
                unit: 'ms and %',
                x: ['13:55', '14:00', '14:05', '14:10', '14:15'],
                series: [
                  { label: 'p99 (ms)', points: [180, 190, 3100, 3200, 3150] },
                  { label: 'errors (%)', points: [0.1, 0.1, 4.1, 4.3, 4.0] },
                ],
              },
            },
            {
              kind: 'metric',
              chart: {
                title: 'orders-api: pg pool per instance (max 10)',
                unit: 'connections',
                x: ['13:55', '14:00', '14:05', '14:10', '14:15'],
                series: [
                  { label: 'in use (each instance)', points: [3, 3, 10, 10, 10] },
                  { label: 'waiters (fleet)', points: [0, 0, 170, 180, 182] },
                ],
                threshold: { value: 10, label: 'pool max' },
              },
            },
            {
              kind: 'artifact',
              artifact: {
                title: 'orders-api logs, 14:06',
                language: 'log',
                lines: [
                  '{"level":"error","time":"2026-11-30T14:06:11.204Z","msg":"db acquire failed","err":"Error: timeout exceeded when trying to connect","route":"POST /orders","pool_waiting":9}',
                  '{"level":"info","time":"2026-11-30T14:06:11.388Z","msg":"request done","route":"GET /orders/:id","status":200,"duration_ms":2870}',
                  '{"level":"info","time":"2026-11-30T13:58:40.002Z","msg":"deploy finished","version":"v4.12","service":"orders-api"}',
                ],
              },
            },
            {
              kind: 'p',
              text: 'Instance CPU is 22% on every host, and the per-core view shows no core above 40%. Event-loop delay p99 is 12 ms.',
            },
          ],
          prompt: 'Which resource is saturated in `orders-api`?',
          options: [
            {
              id: 'a',
              text: 'The connection pool: every instance has 10 of 10 in use and requests wait for a connection.',
              correct: true,
              why: 'Utilization is 100% and saturation is visible as 180 waiters and acquire timeouts. CPU and the event loop are not saturated.',
            },
            {
              id: 'b',
              text: 'CPU: the p99 is high, so the hosts are overloaded.',
              correct: false,
              why: 'Per-core CPU is below 40% and the event-loop delay is 12 ms. A high p99 does not show which resource waits.',
            },
            {
              id: 'c',
              text: 'The network: the errors are timeouts.',
              correct: false,
              why: 'The timeout is a pool acquire timeout, in the error text. It is not a network timeout.',
            },
            {
              id: 'd',
              text: 'Nothing in `orders-api`: the logs show normal requests.',
              correct: false,
              why: 'The `GET` took 2,870 ms, and `POST` requests fail at acquire. The pool is full on every instance.',
            },
          ],
        },
        {
          id: 's2',
          situation: [
            {
              kind: 'metric',
              chart: {
                title: 'PostgreSQL primary (16 vCPUs): CPU and DBLoad',
                unit: '% and sessions',
                x: ['13:55', '14:00', '14:05', '14:10', '14:15'],
                series: [
                  { label: 'CPU (%)', points: [28, 29, 35, 34, 35] },
                  { label: 'DBLoad', points: [4.6, 4.7, 186, 190, 191] },
                ],
              },
            },
            {
              kind: 'table',
              head: ['Wait event', 'Share of DBLoad'],
              rows: [
                ['`Lock:transactionid`', '96%'],
                ['CPU', '3%'],
                ['`IO:DataFileRead`', '1%'],
              ],
            },
            {
              kind: 'artifact',
              artifact: {
                title: 'Diff of v4.12 (orders/create.ts)',
                language: 'ts',
                lines: [
                  "+  const { rows } = await tx.query('SELECT value FROM counters WHERE name = $1 FOR UPDATE', ['order_number']);",
                  '+  const orderNumber = rows[0].value + 1;',
                  "+  await tx.query('UPDATE counters SET value = $1 WHERE name = $2', [orderNumber, 'order_number']);",
                  '+  await paymentsClient.authorize(order); // HTTP call, p50 150 ms, inside the transaction',
                ],
              },
            },
          ],
          prompt: 'Why is the pool full?',
          options: [
            {
              id: 'a',
              text: 'Every order transaction waits for one row lock on the shared counter, and the lock is held across a payment call. Connections are held while they wait.',
              correct: true,
              why: 'The transactions serialize on one row. Each holds the lock for the payment call too, so lock waiters hold pool connections and the pools fill.',
            },
            {
              id: 'b',
              text: 'The database is short of CPU.',
              correct: false,
              why: 'DBLoad is far above the 16 vCPUs, but only 3% of it is CPU, and CPU is 35%. The sessions wait for a lock, not for CPU.',
            },
            {
              id: 'c',
              text: 'The database needs more memory, because some reads go to disk.',
              correct: false,
              why: '`IO:DataFileRead` is 1% of DBLoad. It is not the main wait.',
            },
          ],
        },
        {
          id: 's3',
          situation: [
            {
              kind: 'p',
              text: 'It is 14:12. Checkout errors are at 4%. v4.11 has no schema change, and a rollback takes about 4 minutes.',
            },
          ],
          prompt: 'What is the first mitigation?',
          options: [
            {
              id: 'a',
              text: 'Roll back `orders-api` to v4.11.',
              correct: true,
              why: 'The deploy at 13:58 matches the start, the rollback is fast and reversible, and it removes the lock on the counter row.',
            },
            {
              id: 'b',
              text: 'Double the database instance size.',
              correct: false,
              why: 'DBLoad is high, but the sessions wait for a lock, and CPU is 35%. A larger instance gives the same waits, plus a failover during the incident.',
            },
            {
              id: 'c',
              text: 'Add 10 `orders-api` instances.',
              correct: false,
              why: 'New instances open more connections that wait on the same row lock. Waiters grow, and so do timeouts.',
            },
            {
              id: 'd',
              text: 'Restart all `orders-api` instances to clear the pool.',
              correct: false,
              why: 'The restart drops in-flight requests. The same code takes the same lock, and the pool fills again within a minute.',
            },
          ],
        },
        {
          id: 's4',
          situation: [
            {
              kind: 'p',
              text: 'The rollback finished at 14:17. At 14:20 the p99 is 190 ms, waiters are 0, and DBLoad is 4.7.',
            },
          ],
          prompt: 'Which timeline entry do you record?',
          options: [
            {
              id: 'a',
              text: '13:58 deploy v4.12. 14:05 p99 3.1 s, errors 4%, pool 10/10, 170 waiters. 14:09 DBLoad 190, 96% `Lock:transactionid`; v4.12 locks the counter row. 14:13 rollback started. 14:17 rollback done. 14:20 p99 190 ms, 0 waiters: recovered.',
              correct: true,
              why: 'Each line has a time, the evidence, and the action or result. A postmortem can use it with no other source.',
            },
            {
              id: 'b',
              text: '14:05 orders slow. 14:17 fixed by rollback.',
              correct: false,
              why: 'It has no evidence, no cause, and no time of detection. Nobody can check the decision from it.',
            },
            {
              id: 'c',
              text: '14:05 database issue. 14:13 rollback. 14:20 OK.',
              correct: false,
              why: '"Database issue" is wrong: the database hardware was not saturated. A timeline records evidence, not guesses.',
            },
          ],
        },
      ],
      debrief: [
        'USE inside `orders-api` found the pool: 100% in use, 180 waiters, acquire timeouts.',
        'The database view explained why: one row lock held across a payment call. The high DBLoad was the false lead: the sessions waited for a lock, not for CPU.',
        'The first mitigation was the rollback of the change that matched the start time. Scale-out and restart add load or return in a minute.',
        'The timeline records time, evidence, and action. Severity and the postmortem follow in 25.8.',
      ],
      explanation:
        'Follow the waits, not the busy-looking numbers. A pool full of lock waiters is a software bottleneck. Removing the change that created the lock is the fastest safe action.',
    },
    {
      id: '24.7.r2',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d', 'e'],
      prompt:
        'One `orders-api` process runs 450 transactions per second. Each transaction holds a database connection for 40 ms. The pool size is 10. How many connections are in use on average?',
      unit: 'connections',
      answer: 18,
      tolerance: { kind: 'abs', value: 1 },
      steps: [
        'Little’s law: in use = rate × hold time.',
        '450 × 0.040 s = 18 connections.',
        'The pool has 10, so requests wait, and the waiters grow until the hold time or the rate falls.',
      ],
      explanation:
        'A pool needs at least rate × hold time connections, plus room for bursts. A longer hold time, for example a lock wait or an HTTP call inside the transaction, raises the need at the same rate.',
    },
    {
      id: '24.7.r3',
      type: 'match',
      exercise: 'label',
      proofs: ['e'],
      diagramId: 'd24-red-then-use',
      prompt: 'In a USE check of a Node.js service on EC2, match each resource to its saturation signal.',
      pairs: [
        { id: 'a', left: 'CPU', right: 'Run queue or PSI `some` in `/proc/pressure/cpu`' },
        { id: 'b', left: 'Event loop', right: 'Event-loop delay from `monitorEventLoopDelay`' },
        { id: 'c', left: 'Connection pool', right: 'Waiting count of the pool' },
        { id: 'd', left: 'Listen socket', right: '`TcpExtListenOverflows`' },
        { id: 'e', left: 'Instance network', right: 'ENA `bw_in_allowance_exceeded`' },
        { id: 'f', left: 'Database', right: 'DBLoad above vCPUs, with its wait events' },
      ],
      explanation:
        'Utilization says how busy a resource is. Saturation says how much work waits for it. Each resource needs its own saturation signal.',
    },
    {
      id: '24.7.r4',
      type: 'order',
      exercise: 'order',
      proofs: ['e'],
      prompt: 'Put the steps of a latency diagnosis in order.',
      items: [
        { id: 'a', text: 'Check change events: deploys, config, flags, traffic shifts.' },
        { id: 'b', text: 'Read RED for each service along the request path.' },
        { id: 'c', text: 'Pick the first service whose own duration grew.' },
        { id: 'd', text: 'Apply USE to each resource inside that service, including software resources.' },
        { id: 'e', text: 'Apply the fast mitigation, such as a rollback, and confirm recovery on the same metric.' },
        { id: 'f', text: 'Complete the timeline with the time, the evidence, and the action for each step.' },
      ],
      explanation:
        'Changes first, because they are a common cause and a rollback is fast. Then RED for where, USE for why, mitigation, and the record.',
    },
    {
      id: '24.7.r5',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'A service is slow because transactions wait on one hot row lock. Database CPU is 30%. The team adds 50% more app instances. What happens to the latency?',
      options: [
        {
          id: 'a',
          text: 'It gets worse: more connections wait on the same lock, so each transaction waits longer.',
          correct: true,
          why: 'The lock lets one transaction through at a time. More callers only make the queue in front of it longer.',
        },
        {
          id: 'b',
          text: 'It improves by about 33%, because each instance gets less traffic.',
          correct: false,
          why: 'The app instances are not the bottleneck. Spreading requests does not change the rate at which the lock lets them through.',
        },
        {
          id: 'c',
          text: 'It does not change, because the database CPU is low.',
          correct: false,
          why: 'Lock waits use no CPU, but more waiters still mean longer waits and more pool timeouts.',
        },
      ],
      explanation:
        'Before a scale-out, find the saturated resource. If it is downstream, more callers add load to it.',
    },
    {
      id: '24.7.r6',
      type: 'choice',
      exercise: 'recall',
      proofs: ['b'],
      prompt: 'An NVMe SSD shows `%util` at 100% in `iostat -x`. `await` is 0.3 ms, and the queue depth is 2. What does this mean?',
      options: [
        {
          id: 'a',
          text: 'The disk is busy at every sample, but it is not saturated: requests do not wait.',
          correct: true,
          why: 'An SSD serves many requests in parallel. `%util` counts time with at least one request in flight, so it reaches 100% long before the device is full.',
        },
        {
          id: 'b',
          text: 'The disk is saturated, and it is the bottleneck.',
          correct: false,
          why: 'A saturated disk shows growing `await` and queue depth. Here both are low.',
        },
        {
          id: 'c',
          text: 'The disk is failing.',
          correct: false,
          why: 'Errors show in `dmesg` and SMART data, not in `%util`.',
        },
      ],
      explanation:
        'For devices that work in parallel, use wait time and queue depth as the saturation signal, not `%util`.',
    },
  ],
  checklist: [
    'The triage follows RED along the request path before it applies USE inside one service.',
    'Each resource in the USE table has a saturation signal, not only a utilization number.',
    'CPU is checked per process or per core, not only per host.',
    'The proposed fix does not add load to the saturated resource, and change events were checked first.',
    'No fix opens a debug port or a profiler to the network.',
  ],
  glossary: ['saturation', 'db-load', 'wait-event', 'listen-queue-overflow', 'node-inspector'],
};
