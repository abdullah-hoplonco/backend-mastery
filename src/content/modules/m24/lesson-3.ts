import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'utilization',
    term: 'Utilization (ρ)',
    definition:
      'The share of time a server is busy: arrival rate × service time ÷ number of servers. A server can be a CPU core, a Node.js process, a worker, or one pooled connection.',
    aws: 'CloudWatch CPUUtilization (per instance, averaged over the period)',
    gcp: 'compute.googleapis.com/instance/cpu/utilization',
    azure: 'Percentage CPU',
  },
  {
    id: 'service-time',
    term: 'Service time (S)',
    definition:
      'The time a server needs to do one unit of work when nothing waits, for example 10 ms of CPU per request. The capacity of one server is 1 ÷ S.',
  },
  {
    id: 'mm1-queue',
    term: 'M/M/1 queue',
    definition:
      'A queueing model with random arrivals, random service times, and one server. Mean time in the system is `S ÷ (1 − ρ)`. Use it for the shape of the latency curve, not for exact values.',
  },
  {
    id: 'mmc-queue',
    term: 'M/M/c queue',
    definition:
      'A queueing model with random arrivals, random service times, and c servers that share one queue. At the same utilization it waits less than c separate single-server queues.',
  },
  {
    id: 'queueing-knee',
    term: 'Queueing knee',
    definition:
      'The part of the latency curve where waiting time starts to grow fast with utilization, usually above 70–80% for one server. Small load changes there cause large latency changes.',
  },
  {
    id: 'kingman-approximation',
    term: 'Kingman approximation',
    definition:
      'A formula for the mean wait in a single-server queue with any arrival and service pattern: `Wq ≈ ρ ÷ (1 − ρ) × (ca² + cs²) ÷ 2 × S`. More variability means more waiting at the same utilization.',
  },
  {
    id: 'coefficient-of-variation',
    term: 'Coefficient of variation',
    definition:
      'The standard deviation divided by the mean. For arrivals (ca) it measures burstiness. For service times (cs) it measures the mix of short and long work. Random (Poisson) arrivals have ca = 1.',
  },
  {
    id: 'overload',
    term: 'Overload (ρ ≥ 1)',
    definition:
      'The state where work arrives faster than the servers finish it. The queue grows by the difference every second, with no limit, until memory, timeouts, or rejection stop it.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd24-single-queue',
    title: 'One queue in front of one server',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'arr', kind: 'client', label: 'arrivals', sub: 'λ = 70 /s', col: 0, row: 0 },
      { id: 'q', kind: 'queue', label: 'queue', sub: 'waiting: Lq', col: 1, row: 0 },
      { id: 'srv', kind: 'process', label: 'Node.js process', sub: 'S = 10 ms', col: 2, row: 0 },
      { id: 'out', kind: 'note', label: 'done', sub: 'time in system W', col: 3, row: 0 },
      { id: 'rho', kind: 'note', label: 'ρ = λ × S', sub: '70 × 0.01 = 0.7', col: 1, row: 1 },
      { id: 'll', kind: 'note', label: 'L = λ × W', sub: 'Little’s law', col: 2, row: 1 },
    ],
    edges: [
      { id: 'a1', from: 'arr', to: 'q', kind: 'async', label: 'requests' },
      { id: 'a2', from: 'q', to: 'srv', kind: 'sync', label: 'next one' },
      { id: 'a3', from: 'srv', to: 'out', kind: 'sync', label: 'reply' },
    ],
    steps: [
      {
        caption: 'Requests arrive at random times, 70 per second on average.',
        active: ['arr', 'a1', 'q'],
        packet: 'a1',
      },
      {
        caption: 'The process serves one request at a time for 10 ms of CPU. It is busy 70% of the time, so ρ = 0.7.',
        active: ['q', 'srv', 'a2', 'rho'],
        packet: 'a2',
      },
      {
        caption: 'When a request arrives while the process is busy, it waits in the queue. Random arrivals make this happen often, even at 70%.',
        active: ['q'],
      },
      {
        caption: 'Time in the system W is the wait plus the service time. Little’s law gives the count in the system: L = λ × W.',
        active: ['srv', 'out', 'a3', 'll'],
        packet: 'a3',
      },
    ],
  },
  {
    id: 'd24-pooled-vs-split',
    title: 'One shared queue or one queue per server',
    cols: 4,
    rows: 5,
    groups: [
      { id: 'g1', label: 'one shared queue', col: 0, row: 0, w: 2, h: 4 },
      { id: 'g2', label: 'a queue per server', col: 2, row: 0, w: 2, h: 4 },
    ],
    nodes: [
      { id: 'sq', kind: 'queue', label: 'shared queue', col: 0, row: 1 },
      { id: 'w1', kind: 'process', label: 'worker 1', col: 1, row: 0 },
      { id: 'w2', kind: 'process', label: 'worker 2', col: 1, row: 1 },
      { id: 'w3', kind: 'process', label: 'worker 3', col: 1, row: 2 },
      { id: 'w4', kind: 'process', label: 'worker 4', col: 1, row: 3 },
      { id: 'q1', kind: 'queue', label: 'queue 1', col: 2, row: 0 },
      { id: 'q2', kind: 'queue', label: 'queue 2', col: 2, row: 1 },
      { id: 'q3', kind: 'queue', label: 'queue 3', col: 2, row: 2 },
      { id: 'q4', kind: 'queue', label: 'queue 4', col: 2, row: 3 },
      { id: 'p1', kind: 'process', label: 'process 1', col: 3, row: 0 },
      { id: 'p2', kind: 'process', label: 'process 2', col: 3, row: 1 },
      { id: 'p3', kind: 'process', label: 'process 3', col: 3, row: 2 },
      { id: 'p4', kind: 'process', label: 'process 4', col: 3, row: 3 },
      { id: 'n1', kind: 'note', label: 'ρ 0.9: W ≈ 3 S', sub: 'M/M/c, c = 4', col: 0, row: 4 },
      { id: 'n2', kind: 'note', label: 'ρ 0.9: W ≈ 10 S', sub: 'random split', col: 3, row: 4 },
    ],
    edges: [
      { id: 'e1', from: 'sq', to: 'w1', kind: 'sync' },
      { id: 'e2', from: 'sq', to: 'w2', kind: 'sync' },
      { id: 'e3', from: 'sq', to: 'w3', kind: 'sync' },
      { id: 'e4', from: 'sq', to: 'w4', kind: 'sync' },
      { id: 'f1', from: 'q1', to: 'p1', kind: 'sync' },
      { id: 'f2', from: 'q2', to: 'p2', kind: 'sync' },
      { id: 'f3', from: 'q3', to: 'p3', kind: 'sync' },
      { id: 'f4', from: 'q4', to: 'p4', kind: 'sync' },
    ],
    steps: [
      {
        caption: 'Left: any free worker takes the next request from one shared queue. A request waits only when all four workers are busy.',
        active: ['g1', 'sq', 'w1', 'w2', 'w3', 'w4', 'e1', 'e2', 'e3', 'e4', 'n1'],
        packet: 'e2',
      },
      {
        caption: 'Right: the balancer assigns each request to one process at arrival. A request can wait behind a long one while another process is idle.',
        active: ['g2', 'q1', 'q2', 'q3', 'q4', 'p1', 'p2', 'p3', 'p4', 'f1', 'f2', 'f3', 'f4', 'n2'],
        failed: ['q3'],
        packet: 'f3',
      },
      {
        caption: 'At the same ρ = 0.9, the shared queue gives about 3 S. Four queues with random assignment give 10 S. Round-robin is a little better, but still far worse.',
        active: ['n1', 'n2'],
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '24.3',
  title: 'Utilization and queueing',
  minutes: 24,
  objectives: [
    'Predict queue growth and latency when utilization goes from 70% to 95%.',
    'Calculate the utilization of a server, a worker set, or a pool from arrival rate and service time.',
    'Predict how bursts and the number of servers per queue move the knee of the latency curve.',
  ],
  pretest: [
    {
      id: '24.3.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'One Node.js process serves requests with 10 ms of CPU each. Traffic rises, and its utilization goes from 70% to 95%. About how much does the mean latency change?',
      options: [
        {
          id: 'a',
          text: 'It grows about 6 times, from about 33 ms to about 200 ms.',
          correct: true,
          why: 'Mean time in the system is S ÷ (1 − ρ). That is 10 ÷ 0.3 ≈ 33 ms at 70% and 10 ÷ 0.05 = 200 ms at 95%.',
        },
        {
          id: 'b',
          text: 'It grows by about 36%, the same as the traffic.',
          correct: false,
          why: 'This assumes latency grows in a straight line with load. Waiting grows with 1 ÷ (1 − ρ), which is steep near 100%.',
        },
        {
          id: 'c',
          text: 'It stays about 10 ms, because the CPU is not yet at 100%.',
          correct: false,
          why: 'Random arrivals often find the process busy before 100%. The waits add to the 10 ms of service.',
        },
      ],
      explanation:
        'Latency is not linear in utilization. The last 25% of utilization costs more latency than the first 70%.',
    },
    {
      id: '24.3.p2',
      type: 'numeric',
      exercise: 'estimate',
      prompt:
        'A worker set has 8 workers. Jobs arrive at 300 per second, and each job takes 20 ms of worker time. What is the utilization of the worker set, in percent?',
      unit: '%',
      answer: 75,
      tolerance: { kind: 'abs', value: 2 },
      steps: ['ρ = λ × S ÷ c = 300 × 0.020 ÷ 8 = 6 ÷ 8 = 0.75.', 'So the workers are busy 75% of the time.'],
      explanation: 'Utilization is work arriving per second divided by the work the servers can do per second.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: '`pricing-api` runs 4 Node.js processes per instance. Each request uses 10 ms of CPU. Traffic per instance grows from 280 to 380 requests per second over two weeks.',
    },
    {
      kind: 'p',
      text: 'Request p99 goes from 150 ms to 920 ms. Mean latency goes from 33 ms to 200 ms. The agent weekly report says: "CPU 95%. 5% headroom left. No action needed." You must decide if the report is correct.',
    },
  ],
  segments: [
    {
      id: '24.3.s1',
      heading: 'Utilization',
      blocks: [
        {
          kind: 'p',
          text: '{{term:utilization|Utilization}} ρ is the arrival rate × the {{term:service-time|service time}} ÷ the number of servers. One Node.js process is one server for CPU work. A pool of 20 connections is 20 servers.',
        },
        { kind: 'diagram', diagramId: 'd24-single-queue', caption: 'Step through one queue and one server.' },
        {
          kind: 'p',
          text: '{{term:littles-law|Little’s law}} (01.3) gives the count in the system: L = λ × W. It holds for any queue that is stable, so you can check a model with two measured numbers.',
        },
      ],
    },
    {
      id: '24.3.s2',
      heading: 'The knee',
      blocks: [
        {
          kind: 'p',
          text: 'For one server with random arrivals, the {{term:mm1-queue|M/M/1}} model gives the mean time in the system: `W = S ÷ (1 − ρ)`. The p99 is about 4.6 × W. The model gives the shape of the curve, not exact values. Check it against measurements.',
        },
        {
          kind: 'metric',
          chart: {
            title: 'Mean time in system ÷ service time, one server (M/M/1)',
            unit: 'W ÷ S',
            x: ['50%', '60%', '70%', '80%', '85%', '90%', '95%', '98%'],
            series: [{ label: 'W ÷ S', points: [2, 2.5, 3.3, 5, 6.7, 10, 20, 50] }],
            threshold: { value: 3.3, label: 'ρ = 70%' },
          },
        },
        {
          kind: 'table',
          head: ['ρ', 'W (S = 10 ms)', 'p99 ≈ 4.6 W', 'Requests in system L'],
          rows: [
            ['0.5', '20 ms', '92 ms', '1'],
            ['0.7', '33 ms', '154 ms', '2.3'],
            ['0.8', '50 ms', '230 ms', '4'],
            ['0.9', '100 ms', '460 ms', '9'],
            ['0.95', '200 ms', '920 ms', '19'],
          ],
        },
        {
          kind: 'ask',
          question: 'The agent says "CPU 95%, 5% headroom left". What is wrong with the word "headroom"?',
          answer:
            'Headroom implies that the service is fine until 100%. The curve says the opposite. At 95%, mean latency is 20 times the service time. A load rise of about 5% puts the queue into unlimited growth. The {{term:queueing-knee|queueing knee}} is far below 100%.',
        },
      ],
    },
    {
      id: '24.3.s3',
      heading: 'Bursts and variable work',
      blocks: [
        {
          kind: 'p',
          text: 'Waiting grows with variability. The {{term:kingman-approximation|Kingman approximation}} gives `Wq ≈ ρ ÷ (1 − ρ) × (ca² + cs²) ÷ 2 × S`. Here ca and cs are the {{term:coefficient-of-variation|coefficients of variation}} of arrivals and of service times.',
        },
        {
          kind: 'p',
          text: 'Bursty arrivals raise ca. A mix of 10 ms requests and 2 s exports raises cs. Both raise the wait at the same ρ. A one-minute average of 70% can also hide 10 seconds at 100%.',
        },
        {
          kind: 'metric',
          chart: {
            title: 'CPU of one process: per second and 1-minute average',
            unit: '%',
            x: [':00', ':10', ':20', ':30', ':40', ':50', ':60'],
            series: [
              { label: 'CPU per second', points: [55, 100, 100, 50, 60, 100, 55] },
              { label: 'CPU 1-min average', points: [74, 74, 74, 74, 74, 74, 74] },
            ],
            threshold: { value: 100, label: 'saturated' },
          },
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'Do not size from a one-minute or five-minute CPU average alone. Check a per-second view, the event-loop delay, and the queue wait during the peak minute.',
        },
      ],
    },
    {
      id: '24.3.s4',
      heading: 'More servers per queue',
      blocks: [
        {
          kind: 'p',
          text: 'One shared queue in front of c servers waits less than c separate queues at the same ρ. The {{term:mmc-queue|M/M/c}} model shows this. At ρ = 0.9, W is 1.9 S for c = 8 and 1.14 S for c = 32. At ρ = 0.95, waits still rise fast.',
        },
        { kind: 'diagram', diagramId: 'd24-pooled-vs-split', caption: 'Compare a shared queue with one queue per server.' },
        {
          kind: 'p',
          text: 'Single-threaded processes behind a balancer behave like c separate queues. The Node.js cluster module and many balancers assign work at arrival, not when a process is free. Random assignment gives c separate M/M/1 queues. Round-robin is a little better, but still far worse than one shared queue. A connection pool, in contrast, is one shared queue with c servers.',
        },
        {
          kind: 'ask',
          question: 'Why can a large pool run at a higher utilization than a single Node.js process with the same latency?',
          answer:
            'With many servers behind one queue, a request waits only when all servers are busy at once. That is rare until ρ is high. One process has no other server to take the request.',
        },
      ],
    },
    {
      id: '24.3.s5',
      heading: 'Overload',
      blocks: [
        {
          kind: 'p',
          text: 'At ρ ≥ 1 the system is in {{term:overload}}. The queue grows by λ − μ every second, with no limit. Latency and memory grow until timeouts start. Callers then retry (18.3) and raise λ again.',
        },
        {
          kind: 'metric',
          chart: {
            title: 'In-process queue depth, one instance',
            unit: 'requests',
            x: ['18:00', '18:01', '18:02', '18:03', '18:04', '18:05', '18:06'],
            series: [{ label: 'queue depth', points: [8, 10, 12, 1210, 2410, 3610, 4810] }],
            threshold: { value: 4000, label: 'memory limit' },
          },
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'An unbounded queue turns overload into memory growth and then a crash. Bound the queue and reject early with 503 and `Retry-After`. Lesson 26.5 teaches bounded queues, and lesson 26.4 teaches load shedding.',
        },
      ],
    },
  ],
  worked: {
    title: 'Predict and size pricing-api',
    problem: [
      {
        kind: 'p',
        text: 'Predict `pricing-api` latency at 280, 380, and 420 requests per second per instance. Each instance has 4 processes, and each request uses 10 ms of CPU. Then size the fleet for ρ ≤ 0.7 at a peak of 380 requests per second per current instance.',
      },
    ],
    steps: [
      {
        text: 'Capacity: μ = 1 ÷ 10 ms = 100 requests per second per process, so 400 per instance.',
        fade: 0,
      },
      {
        text: 'At 280 requests per second: ρ = 0.7. W = 10 ÷ 0.3 ≈ 33 ms, and p99 ≈ 4.6 × 33 ≈ 154 ms.',
        fade: 1,
      },
      {
        text: 'At 380 requests per second: ρ = 0.95. W = 10 ÷ 0.05 = 200 ms, and p99 ≈ 920 ms. This matches the measured values.',
        fade: 1,
      },
      {
        text: 'Count in the system per process: L = ρ ÷ (1 − ρ) goes from 2.3 to 19.',
        fade: 0,
      },
      {
        text: 'At 420 requests per second: ρ = 1.05. Each process gets 105 per second and finishes 100, so the queue grows by 20 per second per instance: about 1,200 per minute.',
        fade: 2,
      },
      {
        text: 'Size: capacity needed = 380 ÷ 0.7 ≈ 543 requests per second per current instance. That is 1.36 times the current instance count.',
        fade: 0,
      },
    ],
    result:
      'The agent report is wrong. At 95% the service is deep in the knee, and about 5% more traffic puts it in overload. Add about 36% more instances, and set the scaling target near 70% CPU.',
  },
  failureModes: [
    {
      title: 'Latency cliff at peak with normal-looking CPU',
      symptom: 'p99 is 5 times higher at 18:00 every day, but the CPU dashboard looks fine.',
      signals:
        'The one-minute CPU is 82%. A per-second view shows bursts at 100%. The queue-wait span grows while the handler span is flat.',
      fix: 'Lower the utilization target. Measure the queue wait and the {{term:event-loop-lag|event-loop delay}}, not only the CPU average.',
    },
    {
      title: 'Unbounded in-process queue under overload',
      symptom: 'Instances restart one after another during a traffic peak.',
      signals:
        'Heap grows in a straight line. Event-loop delay grows. Then the log shows `FATAL ERROR: Reached heap limit Allocation failed - JavaScript heap out of memory` and the process restarts.',
      fix: 'Bound the queue, and return 503 with `Retry-After` (06.3) when it is full. The full pattern is lesson 26.5.',
    },
    {
      title: 'Workers sized at ρ = 1',
      symptom: 'After a burst, the job backlog never returns to zero.',
      signals:
        'Queue age grows after each burst and falls only at night. The drain-time calculation (12.8) gives an infinite result, because spare capacity is zero.',
      fix: 'Size workers for ρ ≤ 0.7–0.8 at peak. Check the drain time after the largest expected burst.',
    },
  ],
  drill: {
    id: '24.3.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt:
      'An agent wrote the capacity section of a design note and the worker code for `pdf-render`. Mark the lines that make the service slow or unstable under peak load.',
    artifact: {
      title: 'design/pricing-and-pdf.md, section 5 (agent output)',
      language: 'markdown',
      lines: [
        '## 5. Capacity',
        '',
        '### 5.1 pricing-api (latency-sensitive, p99 target 250 ms)',
        '- Instance: c7g.xlarge, 4 vCPU, 4 Node.js processes (one per vCPU).',
        '- CPU per request: 10 ms (profile of 2026-11-20, production mix).',
        '- Peak: 4,800 requests/s across the fleet.',
        '- Autoscaling: target tracking on `ASGAverageCPUUtilization`, target value 90,',
        '  to cut cost. Each instance serves up to 400 requests/s at 100% CPU.',
        '',
        '### 5.2 Database pool (pricing-api, per process)',
        '- Peak 75 queries/s per process, connection hold time 20 ms.',
        '- In use = 75 × 0.020 = 1.5 connections. At 70% target: 1.5 ÷ 0.7 ≈ 2.1.',
        '- Pool `max: 3`, `connectionTimeoutMillis: 2000`; on timeout return 503 + Retry-After.',
        '',
        '### 5.3 pdf-render workers',
        '- Peak 40 jobs/s from the HTTP API. Each job uses 0.5 s of one worker.',
        '- Workers = 40 × 0.5 = 20. We run exactly 20 workers to avoid idle cost.',
        '- Jobs wait in a local in-process buffer until a worker is free.',
        '',
        '```ts',
        '// pdf-render/queue.ts',
        "import { render, type RenderJob } from './render'; // each job runs in a worker thread",
        '',
        'export const WORKERS = 20;',
        'const buffer: RenderJob[] = [];',
        'let busy = 0;',
        '',
        'export function enqueue(job: RenderJob): void {',
        '  buffer.push(job);',
        '  drain();',
        '}',
        '',
        'function drain(): void {',
        '  while (busy < WORKERS && buffer.length > 0) {',
        '    const job = buffer.shift()!;',
        '    busy++;',
        '    render(job).finally(() => { busy--; drain(); });',
        '  }',
        '}',
        '```',
      ],
    },
    defects: [
      {
        lines: [7, 8],
        title: 'Scaling target of 90% CPU for a latency-sensitive API',
        why: 'Each process is a single server. At ρ = 0.9 the M/M/1 mean is 10 × S = 100 ms and p99 ≈ 460 ms, above the 250 ms target. The fleet scales out only after it is already deep in the knee.',
        fix: 'Set the target near 60–70% CPU, and check the p99 at that point in a load test. State the extra instance cost in the note.',
      },
      {
        lines: [17, 24],
        title: 'Workers sized at ρ = 1.0',
        why: '40 jobs/s × 0.5 s = 20 busy workers on average. With exactly 20 workers, ρ = 1.0: any burst creates a backlog that never drains, and waits have no upper limit.',
        fix: 'Size for ρ ≤ 0.7–0.8: 20 ÷ 0.7 ≈ 29 workers. Check the drain time after the largest burst.',
      },
      {
        lines: [18, 25, 29],
        title: 'Unbounded in-memory job buffer',
        why: 'With ρ at 1.0, the buffer grows during every burst. It has no size limit, so overload becomes heap growth and then an out-of-memory crash that loses every buffered job.',
        fix: 'Set a maximum buffer length, and return 503 with `Retry-After` when it is full. Better, put jobs in a durable queue with a depth alarm.',
      },
    ],
    decoys: [
      {
        lines: [12, 13],
        why: 'The pool follows Little’s law at a 70% target: 1.5 connections in use, so 3 gives room. A 2 s acquire timeout with 503 fails fast instead of waiting forever.',
      },
      {
        lines: [37],
        why: '`finally` frees the worker slot on success and on failure, so `busy` cannot leak. Calling `drain()` again starts the next job.',
      },
    ],
    explanation:
      'The three defects interact. The workers run at ρ = 1.0, so every burst adds a backlog. The unbounded buffer turns that backlog into memory growth and a crash. The 90% target means the API scales only after its p99 has already failed. The pool section shows the correct method: Little’s law plus a utilization target.',
  },
  retrieval: [
    {
      id: '24.3.r1',
      type: 'drill',
      exercise: 'drill',
      proofs: ['e', 'a'],
      prompt:
        'Failure drill. `invoice-worker` reads jobs from an in-process queue. At 18:02 the queue depth starts to grow. Diagnose the state and select the first action.',
      steps: [
        {
          id: 's1',
          situation: [
            {
              kind: 'metric',
              chart: {
                title: 'invoice-worker: arrivals, completions, queue depth',
                unit: 'jobs/s and jobs',
                x: ['18:00', '18:01', '18:02', '18:03', '18:04', '18:05'],
                series: [
                  { label: 'arrivals per s', points: [70, 72, 110, 110, 112, 110] },
                  { label: 'completions per s', points: [70, 72, 100, 100, 100, 100] },
                  { label: 'queue depth', points: [12, 14, 15, 620, 1240, 1830] },
                ],
              },
            },
            {
              kind: 'p',
              text: 'The worker set has 10 workers. Each job takes 100 ms. Heap use grows by about 40 MB per minute.',
            },
          ],
          prompt: 'What is the state of the worker set?',
          options: [
            {
              id: 'a',
              text: 'Overload: arrivals are above the maximum completion rate of 100 per second, so the queue grows by about 10 per second.',
              correct: true,
              why: 'Capacity is 10 ÷ 0.1 s = 100 jobs/s. Arrivals of 110 give ρ = 1.1. The depth grows about 600 per minute, which matches the chart.',
            },
            {
              id: 'b',
              text: 'A slow dependency: each job takes longer than before.',
              correct: false,
              why: 'Completions are flat at 100 per second, the full capacity of 10 workers at 100 ms. The job time did not change; the arrivals did.',
            },
            {
              id: 'c',
              text: 'A memory leak in the worker code.',
              correct: false,
              why: 'Heap grows because the queue holds more jobs. The growth follows the queue depth, not time.',
            },
            {
              id: 'd',
              text: 'Normal load: the queue will drain when the peak ends.',
              correct: false,
              why: 'It drains only if arrivals fall below 100 per second. With no limit, the heap can run out first.',
            },
          ],
        },
        {
          id: 's2',
          situation: [
            {
              kind: 'p',
              text: 'The arrivals stay at 110 per second for the next hour. The heap limit is reached in about 25 minutes. The job store and the downstream API run at 40% CPU.',
            },
          ],
          prompt: 'What do you do first?',
          options: [
            {
              id: 'a',
              text: 'Raise the worker count to 16, so ρ = 110 × 0.1 ÷ 16 ≈ 0.69, and watch the depth fall.',
              correct: true,
              why: 'The downstream has spare capacity. With 16 workers, capacity is 160 per second, and the backlog drains at about 50 jobs per second.',
            },
            {
              id: 'b',
              text: 'Restart the workers to clear the memory.',
              correct: false,
              why: 'The restart loses the jobs in memory, and the queue grows again at once, because arrivals are still above capacity.',
            },
            {
              id: 'c',
              text: 'Raise the heap limit to 8 GB.',
              correct: false,
              why: 'It delays the crash but does not stop the growth. The queue age, and so the job latency, keeps rising.',
            },
            {
              id: 'd',
              text: 'Raise the worker count to 11, so capacity is 110 per second.',
              correct: false,
              why: 'At ρ = 1.0 the backlog never drains, and any new burst grows it again.',
            },
          ],
        },
        {
          id: 's3',
          situation: [
            {
              kind: 'p',
              text: 'After the change, the queue holds 1,830 jobs. Arrivals are 110 per second, and capacity is 160 per second.',
            },
          ],
          prompt: 'About how long does the backlog take to drain?',
          options: [
            {
              id: 'a',
              text: 'About 37 seconds: 1,830 ÷ (160 − 110).',
              correct: true,
              why: 'Only the spare capacity drains the backlog: 50 jobs per second.',
            },
            {
              id: 'b',
              text: 'About 11 seconds: 1,830 ÷ 160.',
              correct: false,
              why: 'This ignores new arrivals. The workers must also serve the 110 jobs per second that keep coming.',
            },
            {
              id: 'c',
              text: 'It never drains.',
              correct: false,
              why: 'Capacity is now above arrivals, so the depth falls by 50 per second.',
            },
          ],
        },
      ],
      debrief: [
        'Arrivals above the maximum completion rate is overload. The queue grows by the difference every second.',
        'The fix is capacity above arrivals with a margin, not a restart and not more memory.',
        'Drain time uses spare capacity only: backlog ÷ (μ − λ).',
        'The long-term fix is a bounded queue with rejection or a durable queue (26.5).',
      ],
      explanation:
        'Compare the arrival rate with the completion rate first. When completions are flat at the capacity and arrivals are higher, you have overload, not a slow dependency.',
    },
    {
      id: '24.3.r2',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d', 'a'],
      prompt:
        'One Node.js process serves requests with 20 ms of CPU each. It receives 45 requests per second with random arrivals. Use the M/M/1 model: what is the mean time in the system, in ms?',
      unit: 'ms',
      answer: 200,
      tolerance: { kind: 'abs', value: 10 },
      steps: [
        'ρ = 45 × 0.020 = 0.9.',
        'W = S ÷ (1 − ρ) = 20 ÷ 0.1 = 200 ms.',
        'The p99 is about 4.6 × 200 ≈ 920 ms.',
      ],
      explanation: 'At 90% utilization, the mean is 10 times the service time. Most of it is waiting.',
    },
    {
      id: '24.3.r3',
      type: 'match',
      exercise: 'label',
      proofs: ['a'],
      diagramId: 'd24-single-queue',
      prompt: 'Match each symbol in the queue diagram to its meaning.',
      pairs: [
        { id: 'a', left: 'λ', right: 'Arrival rate, requests per second' },
        { id: 'b', left: 'S', right: 'Service time of one request when nothing waits' },
        { id: 'c', left: 'ρ', right: 'Share of time the server is busy' },
        { id: 'd', left: 'W', right: 'Mean time in the system: wait plus service' },
        { id: 'e', left: 'L', right: 'Mean count of requests in the system' },
      ],
      explanation: 'ρ = λ × S for one server, and L = λ × W for any stable queue.',
    },
    {
      id: '24.3.r4',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'Service A has one shared queue and 4 worker threads. Service B has 4 single-threaded processes, and a balancer sends each request to a random process. Both run at ρ = 0.9 with the same service time. Which one waits longer?',
      options: [
        {
          id: 'a',
          text: 'Service B: its mean time in the system is about 10 S, against about 3 S for service A.',
          correct: true,
          why: 'In B a request can wait behind a busy process while another is idle. In A a request waits only when all four are busy.',
        },
        {
          id: 'b',
          text: 'They wait the same, because the utilization is the same.',
          correct: false,
          why: 'The same ρ gives different waits for different queue layouts. The number of servers per queue matters.',
        },
        {
          id: 'c',
          text: 'Service A, because 4 threads compete for one queue.',
          correct: false,
          why: 'Taking the next item from a shared queue is cheap. The shared queue removes waits behind one busy server.',
        },
      ],
      explanation:
        'A shared queue in front of many servers moves the knee to the right. Separate queues per process do not get this benefit. Round-robin helps a little, but much less than a shared queue.',
    },
    {
      id: '24.3.r5',
      type: 'choice',
      exercise: 'recall',
      proofs: ['b'],
      prompt:
        'A dashboard shows 1-minute average CPU of 70% for an API at its daily peak, and the p99 is 4 times its normal value. Which explanation fits?',
      options: [
        {
          id: 'a',
          text: 'Bursts inside the minute reach 100%, and requests wait during them. The average hides the bursts.',
          correct: true,
          why: 'Waiting depends on the variability of arrivals, not only the mean. Short bursts at 100% create queues that the average does not show.',
        },
        {
          id: 'b',
          text: 'CPU cannot cause the latency, because 70% leaves 30% free.',
          correct: false,
          why: 'Free capacity on average does not mean free capacity when the requests arrive. Check per-second CPU and queue wait.',
        },
        {
          id: 'c',
          text: 'The p99 metric is broken, because latency follows CPU in a straight line.',
          correct: false,
          why: 'Latency grows with 1 ÷ (1 − ρ) and with burstiness. A large p99 change at a moderate average is normal for bursty traffic.',
        },
      ],
      explanation:
        'Read utilization at the time scale of the waits. Per-second CPU, event-loop delay, and queue wait show what a 1-minute average hides.',
    },
  ],
  checklist: [
    'For each server, worker set, and pool, the design states ρ at peak.',
    'The utilization target for latency-sensitive work is about 70% or lower.',
    'Utilization numbers come from a window short enough to show bursts.',
    'Every queue has a size limit and a rejection path.',
    'One shared queue is used where any server can take any request.',
  ],
  glossary: [
    'utilization',
    'service-time',
    'mm1-queue',
    'mmc-queue',
    'queueing-knee',
    'kingman-approximation',
    'coefficient-of-variation',
    'overload',
  ],
};
