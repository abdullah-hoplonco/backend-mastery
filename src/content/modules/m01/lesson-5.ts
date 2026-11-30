import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const diagrams: Diagram[] = [
  {
    id: 'd01-loop-starvation',
    title: 'One synchronous task stops the loop',
    cols: 3,
    rows: 3,
    groups: [{ id: 'ls-g-proc', label: 'Node.js process', col: 1, row: 0, w: 2, h: 3 }],
    nodes: [
      { id: 'ls-export', kind: 'client', label: 'Export request', sub: '400k rows', col: 0, row: 0 },
      { id: 'ls-users', kind: 'client', label: 'Other requests', sub: '2 ms of CPU each', col: 0, row: 1 },
      { id: 'ls-probe', kind: 'service', label: 'kubelet', sub: 'probe timeout 1 s', col: 0, row: 2 },
      { id: 'ls-q', kind: 'queue', label: 'Ready callbacks', sub: 'wait for the loop', col: 1, row: 1 },
      { id: 'ls-loop', kind: 'process', label: 'Event loop', sub: '1 thread', col: 2, row: 1 },
    ],
    edges: [
      { id: 'ls-e-x', from: 'ls-export', to: 'ls-q', kind: 'sync', label: 'GET /export' },
      { id: 'ls-e-u', from: 'ls-users', to: 'ls-q', kind: 'sync', label: 'API calls' },
      { id: 'ls-e-p', from: 'ls-probe', to: 'ls-q', kind: 'sync', label: 'GET /healthz' },
      { id: 'ls-e-run', from: 'ls-q', to: 'ls-loop', kind: 'async', label: 'next callback' },
    ],
    steps: [
      {
        caption: 'The export request reaches the loop. Its handler builds a CSV file from 400,000 rows in one synchronous call.',
        active: ['ls-export', 'ls-q', 'ls-loop'],
        packet: 'ls-e-run',
      },
      {
        caption: 'The handler runs for 1.8 s. The loop cannot start any other callback until the handler returns.',
        failed: ['ls-loop'],
      },
      {
        caption: 'Other requests arrive. Their sockets are ready, but their callbacks wait in the queue.',
        active: ['ls-users'],
        failed: ['ls-q'],
        packet: 'ls-e-u',
      },
      {
        caption: 'The liveness probe times out after 1 s. If blocks continue for 3 probes in a row, the kubelet restarts the container.',
        failed: ['ls-probe', 'ls-e-p'],
        packet: 'ls-e-p',
      },
      {
        caption: 'The handler returns. The loop runs the queued callbacks, and each response is late by up to 1.8 s.',
        active: ['ls-q', 'ls-loop'],
        packet: 'ls-e-run',
      },
    ],
  },
];

export const glossary: GlossaryTerm[] = [
  {
    id: 'event-loop-lag',
    term: 'Event loop lag',
    definition:
      'The delay between the time a callback is ready and the time the event loop runs it. A healthy Node.js service keeps p99 lag below about 20 ms.',
  },
  {
    id: 'catastrophic-backtracking',
    term: 'Catastrophic backtracking (ReDoS)',
    definition:
      'A regular expression with nested or overlapping quantifiers tries an exponential number of paths on some inputs. One short input can use the CPU for seconds or longer.',
  },
  {
    id: 'flame-graph',
    term: 'Flame graph',
    definition:
      'A chart of CPU profile samples. Each bar is a function, and its width shows the share of CPU time. The widest bar near the top is usually the hot code.',
  },
  {
    id: 'liveness-probe',
    term: 'Liveness probe',
    definition:
      'A periodic check from the orchestrator. If it fails a set number of times in a row, the orchestrator restarts the container.',
    aws: 'ECS container health check',
    gcp: 'GKE or Cloud Run liveness probe',
    azure: 'AKS liveness probe, Container Apps health probe',
  },
  {
    id: 'backpressure',
    term: 'Backpressure',
    definition:
      'A signal from a slow consumer that makes a fast producer slow down or stop. In Node.js streams, `write()` returns false when the buffer is full, and `pipeline` pauses the source until the buffer drains.',
  },
];

export const lesson: Lesson = {
  id: '01.5',
  title: 'CPU-bound work and event-loop starvation',
  minutes: 22,
  objectives: [
    'Find the code that blocks an event loop in an agent-written handler, and state the latency effect.',
    'Estimate the p99 latency effect of a recurring synchronous block on all endpoints of a process.',
    'Select a fix for a blocking task: less work, a stream, a worker pool, or chunks.',
  ],
  pretest: [
    {
      id: '01.5.p1',
      type: 'choice',
      exercise: 'predict',
      prompt: 'A Node.js handler runs a synchronous loop for 500 ms. Ten other requests arrive 100 ms after the loop starts. When do these requests start to run?',
      options: [
        { id: 'a', text: 'At once, on other threads of the process', correct: false, why: 'All JavaScript callbacks run on the one loop thread. This mistake comes from thread-per-request models.' },
        { id: 'b', text: 'After the loop ends, about 400 ms after they arrived', correct: true, why: 'The loop runs one callback to completion. The ten requests wait until the 500 ms loop returns.' },
        { id: 'c', text: 'After 10 ms, because Node.js interrupts long callbacks', correct: false, why: 'Node.js has no preemption of JavaScript callbacks. A long callback runs until it returns.' },
        { id: 'd', text: 'Never; Node.js drops them.', correct: false, why: 'The kernel keeps the data in socket buffers. The requests run late, unless the clients time out.' },
      ],
      explanation: 'A synchronous task holds the loop. Every ready callback in the process waits for it.',
    },
    {
      id: '01.5.p2',
      type: 'choice',
      exercise: 'recall',
      prompt: 'Which metric shows event loop starvation most directly?',
      options: [
        { id: 'a', text: 'Event loop lag, for example `nodejs_eventloop_lag_max_seconds`', correct: true, why: 'Lag measures how late the loop runs ready callbacks. The maximum lag rises with each synchronous block, even a single one.' },
        { id: 'b', text: 'Process CPU use', correct: false, why: 'CPU can be high for healthy reasons, and a block of 1.8 s per minute barely shows in a 1-minute average.' },
        { id: 'c', text: 'Heap size', correct: false, why: 'Heap size shows memory, not how long the loop is busy.' },
        { id: 'd', text: 'Request count', correct: false, why: 'Request count can stay normal while every request is late.' },
      ],
      explanation: 'Use event loop lag to detect a blocked loop. Use a CPU profile to find the code that blocks it.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'At 09:14, the p99 latency of every route of `reports-api` rose from 15 ms to about 1.3 s. Two pods restarted after failed liveness probes. Request rate and database latency were normal.',
    },
    {
      kind: 'p',
      text: 'An agent had added a CSV export the day before. A finance user started large exports that morning. Each export was slow, so the user started it again, and exports ran back to back on one pod. You must find the line that blocks the loop and say what it costs the other routes.',
    },
  ],
  segments: [
    {
      id: '01.5.s1',
      heading: 'One thread runs every callback',
      blocks: [
        {
          kind: 'p',
          text: 'The event loop runs each callback to completion. Nothing interrupts a callback in the middle. So a callback that computes for 1.8 s delays every other request in the process by up to 1.8 s.',
        },
        { kind: 'diagram', diagramId: 'd01-loop-starvation', caption: 'Step through one export that blocks the loop for 1.8 s.' },
        {
          kind: 'ask',
          question: 'Why does a health endpoint fail when only the export endpoint has heavy work?',
          answer: 'Both endpoints share one loop thread. The health check callback is ready, but it waits in the queue behind the export. The probe times out, though the health code itself needs 1 ms.',
        },
      ],
    },
    {
      id: '01.5.s2',
      heading: 'Common blockers in agent code',
      blocks: [
        {
          kind: 'table',
          head: ['Code on the loop', 'Why it blocks', 'Typical cost'],
          rows: [
            ['`JSON.parse` or `JSON.stringify` of 50 MB', 'One synchronous call', '0.2–0.5 s'],
            ['`zlib.gzipSync` of 60 MB', 'Synchronous compression', 'about 1 s'],
            ['`crypto.pbkdf2Sync`, `bcrypt.hashSync`', 'Synchronous hash', '100–300 ms each'],
            ['`rows.map(...).join()` over 400,000 rows', 'One long loop', '0.3–1 s'],
            ['Regex with nested quantifiers on long input', 'Catastrophic backtracking', 'seconds or more'],
            ['`fs.readFileSync`, `execSync`', 'Waits for a disk or a child process', 'ms to seconds'],
          ],
        },
        {
          kind: 'p',
          text: 'Look for three signs in a review. The input size has no limit. The call has a `Sync` suffix. The code builds the full result in memory before it sends any bytes.',
        },
      ],
    },
    {
      id: '01.5.s3',
      heading: 'Catastrophic backtracking',
      blocks: [
        {
          kind: 'p',
          text: 'The default regex engine in V8 backtracks. A pattern such as `^([a-z0-9]+[._-]?)+@` can split the same text in many ways. On a long input that does not match, the engine tries them all.',
        },
        {
          kind: 'p',
          text: 'This is {{term:catastrophic-backtracking}}. Each extra character can double the work, so 30 characters can take seconds. In July 2016, a backtracking regex on a post with 20,000 spaces stopped Stack Overflow for 34 minutes. That pattern was quadratic, not exponential, but one request still held the CPU.',
        },
        {
          kind: 'list',
          items: [
            'Limit the input length before the regex runs, for example 254 characters for an email.',
            'Remove nested quantifiers. Start each repeated group with a fixed character: `^[a-z0-9]+([._-][a-z0-9]+)*@` runs in linear time.',
            'For patterns that users supply, use a linear-time engine such as RE2.',
          ],
        },
      ],
    },
    {
      id: '01.5.s4',
      heading: 'Measure the loop',
      blocks: [
        {
          kind: 'p',
          text: '{{term:event-loop-lag|Event loop lag}} is the delay before the loop runs a ready callback. Node.js measures it with `perf_hooks.monitorEventLoopDelay()`. The prom-client library exports it as `nodejs_eventloop_lag_p99_seconds` and `nodejs_eventloop_lag_max_seconds`.',
        },
        {
          kind: 'metric',
          chart: {
            title: 'reports-api pod 7f9c: event loop lag max and HTTP p99',
            unit: 'ms',
            x: ['09:10', '09:11', '09:12', '09:13', '09:14', '09:15', '09:16', '09:17', '09:18', '09:19', '09:20'],
            series: [
              { label: 'Event loop lag max', points: [18, 20, 17, 19, 1800, 21, 1750, 19, 18, 1820, 20] },
              { label: 'HTTP p99, all routes', points: [14, 15, 13, 16, 1250, 15, 1210, 16, 14, 1300, 15] },
            ],
            threshold: { value: 100, label: 'Lag alert: 100 ms' },
          },
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'The lag monitor takes a sample about every 10 ms. One block of 1.8 s gives one large sample among about 1,500 in a 15 s scrape, so lag p99 can stay low. Alert on lag max as well as lag p99.',
        },
        {
          kind: 'p',
          text: 'When lag and HTTP p99 rise together on all routes, the loop is blocked. To find the code, take a CPU profile with `node --cpu-prof` or `perf` and read the {{term:flame-graph}}. The widest synchronous frame is the blocker.',
        },
        {
          kind: 'notice',
          level: 'note',
          text: 'The flag `--trace-sync-io` prints a warning with a stack trace each time synchronous I/O runs after the first loop iteration. Use it in staging to find `Sync` calls.',
        },
      ],
    },
    {
      id: '01.5.s5',
      heading: 'Fix patterns, in order of preference',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'Do less work: limit the input size, paginate, or move large exports to a background job.',
            'Stream the work: read rows with a cursor, and pipe them through a CSV transform and `zlib.createGzip()`. The stream gives {{term:backpressure}}: a slow client pauses the cursor, so memory stays bounded.',
            'Move the work to a worker pool sized to the vCPU count, with a bounded queue.',
            'Split the work into chunks of about 10 ms, and call `setImmediate` between chunks.',
          ],
        },
        {
          kind: 'p',
          text: 'Chunks decrease the longest block, but the work still uses the same core. A {{term:liveness-probe}} with a longer timeout hides the symptom, and it does not fix the latency of other routes.',
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'A blocked loop fails its liveness probe, and the kubelet restarts the pod. A restart drops every in-flight request on the pod, so one slow export can cause errors for all users.',
        },
      ],
    },
  ],
  worked: {
    title: 'Estimate the latency effect of a block',
    problem: [
      {
        kind: 'p',
        text: 'A Node.js process serves 100 requests per second. Each request uses 2 ms of CPU. Once per second, an export request blocks the loop for 300 ms. Estimate the p50 and p99 latency of the other requests.',
      },
    ],
    steps: [
      { text: 'Find the loop use: 100 × 2 ms = 200 ms, plus 300 ms for the export. The loop is busy 500 ms of each second, so it is not saturated.', fade: 0 },
      { text: 'Find the share of requests that arrive during a block: 300 ms of each 1,000 ms, so 30%.', fade: 1 },
      { text: 'Find the wait for those requests: between 0 and 300 ms, on average 150 ms. The backlog adds a little more, because about 30 requests queue during each block.', fade: 1 },
      { text: 'Find the p50: 70% of requests arrive outside a block, so the median request does not wait. The p50 stays at about 2 ms.', fade: 0 },
      { text: 'Find the p99: 30% of requests wait, and the slowest 1% of all requests wait close to the full block. The p99 is about 300 ms.', fade: 2 },
      { text: 'Choose the fix: stream the export with a cursor and `zlib.createGzip()`. Each chunk then blocks for a few ms, and the p99 returns to about 5 ms.', fade: 2 },
    ],
    result: 'The p50 stays at about 2 ms, but the p99 of every route rises from about 5 ms to about 300 ms. A dashboard with only averages or p50 does not show the problem.',
  },
  failureModes: [
    {
      title: 'ReDoS in input validation',
      symptom: 'One pod stops answering all requests for seconds or minutes. Other pods are fine until the same input reaches them, for example through client retries.',
      signals:
        'Process CPU is flat at about 1.0 core. Event loop lag is many seconds. A CPU profile shows almost all samples in the regex engine. An access log shows one request with a long, unusual field value.',
      fix: 'Limit the input length before the regex. Rewrite the pattern without nested quantifiers. Add a test with a long input that does not match.',
    },
    {
      title: 'Liveness probe restart loop',
      symptom: 'Pods restart many times under load. Each restart drops in-flight requests, and the load balancer returns HTTP 502 for them.',
      signals:
        '`kubectl describe pod` shows `Liveness probe failed: Get "http://10.0.3.17:8080/healthz": context deadline exceeded (Client.Timeout exceeded while awaiting headers)` and then `Container api failed liveness probe, will be restarted`. The restart count increases.',
      fix: 'Remove the synchronous work from the loop. Keep the liveness probe simple, and set its failure threshold above the longest expected pause.',
    },
    {
      title: 'Serialization of a large response',
      symptom: 'An endpoint that returns a large JSON list slows all routes when it runs. The database part of the request is fast.',
      signals:
        'A trace shows the database span end at 120 ms, then a gap of 800 ms with no child spans before the response starts. Event loop lag spikes at the same time.',
      fix: 'Paginate the endpoint with a maximum page size. For large downloads, stream the JSON or move the export to a background job.',
    },
  ],
  drill: {
    id: '01.5.d',
    proofs: ['b', 'a'],
    type: 'defect',
    exercise: 'defect',
    prompt: 'An agent wrote these two routes for `reports-api` on Node.js 22. Find each line that can block the event loop, and think about the latency effect on other routes.',
    artifact: {
      title: 'src/routes/reports.ts',
      language: 'ts',
      lines: [
        "import zlib from 'node:zlib';",
        "import bcrypt from 'bcrypt';",
        "import { router } from './router';",
        "import { db, toCsvLine } from '../db';",
        '',
        '// Export all line items of a report as gzipped CSV (up to 400k rows).',
        "router.get('/reports/:id/export.csv', async (req, res) => {",
        "  const result = await db.query('SELECT * FROM line_items WHERE report_id = $1', [req.params.id]);",
        "  const csv = result.rows.map(toCsvLine).join('\\n');",
        '  const body = zlib.gzipSync(csv);',
        "  res.set({ 'Content-Type': 'text/csv', 'Content-Encoding': 'gzip' }).send(body);",
        '});',
        '',
        '// Sign-up with a company email address.',
        'const EMAIL = /^([a-zA-Z0-9]+[._-]?)+@acme\\.com$/;',
        '',
        "router.post('/signup', async (req, res) => {",
        '  const { email, password } = req.body;',
        "  if (!EMAIL.test(email)) return res.status(400).json({ error: 'invalid_email' });",
        '  const hash = await bcrypt.hash(password, 12);',
        "  await db.query('INSERT INTO users (email, pw_hash) VALUES ($1, $2)', [email, hash]);",
        '  res.status(201).end();',
        '});',
      ],
    },
    defects: [
      {
        lines: [8, 9],
        title: 'Full result set and CSV built on the loop',
        why: 'The driver keeps all 400,000 rows in memory. Then `map().join()` builds one large string in one synchronous call, so the loop blocks for hundreds of ms. Memory holds the rows and the string at once.',
        fix: 'Read rows with a cursor, for example `pg-query-stream`. Pipe them through a CSV transform, and use `stream.pipeline` for backpressure.',
      },
      {
        lines: [10],
        title: 'Synchronous gzip of the full file',
        why: '`gzipSync` compresses about 60 MB in one call, which takes about 1 s. Every other route waits during this time.',
        fix: 'Pipe the CSV stream through `zlib.createGzip()` into the response.',
      },
      {
        lines: [15, 19],
        title: 'Regex with catastrophic backtracking',
        why: 'The group `([a-zA-Z0-9]+[._-]?)+` can split letters in many ways, because the separator is optional. A 30-character input that does not match can block the loop for seconds. Longer inputs block it for minutes or more.',
        fix: 'Check the length first. Then use a pattern in which each repeated group starts with a fixed character, such as `/^[a-zA-Z0-9]+([._-][a-zA-Z0-9]+)*@acme\\.com$/`.',
      },
    ],
    decoys: [
      { lines: [20], why: 'The async `bcrypt.hash` runs on the libuv pool, not on the loop. At a low sign-up rate, it does not block other routes.' },
      { lines: [21], why: 'The insert is an asynchronous I/O wait. The loop serves other requests during it.' },
    ],
    explanation: 'Look for unbounded input, `Sync` calls, results built fully in memory, and regexes with nested quantifiers. Each one blocks every route of the process, not only its own.',
  },
  retrieval: [
    {
      id: '01.5.r1',
      proofs: ['d', 'a'],
      type: 'numeric',
      exercise: 'estimate',
      prompt: 'A synchronous task blocks a Node.js event loop for 200 ms. It runs once every 2 seconds. Requests arrive at random times. What percentage of requests arrive during a block?',
      unit: '%',
      answer: 10,
      tolerance: { kind: 'abs', value: 2 },
      steps: [
        'The loop is blocked 200 ms out of each 2,000 ms.',
        '200 / 2,000 = 0.1, so 10% of requests arrive during a block.',
        'Those requests wait up to 200 ms, so the p99 rises to almost 200 ms, while the p50 does not change.',
      ],
      explanation: 'The share of blocked time is the share of requests that wait. If that share is above 1%, the p99 includes the block.',
    },
    {
      id: '01.5.r2',
      proofs: ['b'],
      type: 'choice',
      exercise: 'recall',
      prompt: 'Which of these calls blocks the Node.js event loop?',
      options: [
        { id: 'a', text: '`crypto.pbkdf2Sync(password, salt, 600000, 32, "sha256")`', correct: true, why: 'The `Sync` version runs the full hash on the loop thread. At 600,000 iterations, this takes hundreds of ms.' },
        { id: 'b', text: '`crypto.pbkdf2(password, salt, 600000, 32, "sha256", cb)`', correct: false, why: 'The async version runs on the libuv pool. It costs pool capacity, but the loop stays free.' },
        { id: 'c', text: '`await fs.promises.readFile(path)`', correct: false, why: 'The read runs on a pool thread. The loop serves other callbacks during the wait.' },
        { id: 'd', text: '`await db.query(sql)`', correct: false, why: 'The query is a socket write and a later read. The loop waits for it in `epoll`, not in the handler.' },
      ],
      explanation: 'A `Sync` suffix means that the work runs on the calling thread. On the loop thread, that blocks every request.',
    },
    {
      id: '01.5.r3',
      proofs: ['a'],
      type: 'choice',
      exercise: 'predict',
      prompt: 'A pod has a liveness probe with `timeoutSeconds: 1`, `periodSeconds: 10`, and `failureThreshold: 3`. A ReDoS input makes one handler block the event loop for 5 minutes without a break. What happens?',
      options: [
        { id: 'a', text: 'Probes fail 3 times in a row, the kubelet restarts the container, and in-flight requests fail.', correct: true, why: 'Each probe waits behind the block and times out after 1 s. After 3 failures in a row, about 20–30 s, the kubelet restarts the container.' },
        { id: 'b', text: 'Nothing happens, because the probe uses a separate thread.', correct: false, why: 'The probe handler is a JavaScript callback on the same loop. It waits like every other request.' },
        { id: 'c', text: 'The pod becomes not ready, but it never restarts.', correct: false, why: 'That describes a readiness probe. A liveness probe failure restarts the container.' },
        { id: 'd', text: 'The kubelet moves the blocked requests to another pod.', correct: false, why: 'The kubelet cannot move requests. In-flight requests on the restarted container are lost.' },
      ],
      explanation: 'A blocked loop fails every probe that it serves. A liveness failure turns slow requests into lost requests.',
    },
    {
      id: '01.5.r4',
      proofs: ['a'],
      type: 'order',
      exercise: 'order',
      prompt: 'Put the steps to diagnose event loop starvation in production in order.',
      items: [
        { id: 'a', text: 'See that HTTP p99 rises on all routes at the same time.' },
        { id: 'b', text: 'Check event loop lag max, and see that it rises with HTTP p99.' },
        { id: 'c', text: 'Take a CPU profile on one instance during a lag spike.' },
        { id: 'd', text: 'Find the widest synchronous frame in the flame graph.' },
        { id: 'e', text: 'Deploy a fix, and confirm that lag max stays below the alert threshold.' },
      ],
      explanation: 'The metric proves that the loop is blocked. The profile shows which code blocks it. Only then change code, and confirm with the same metric.',
    },
    {
      id: '01.5.r5',
      proofs: ['b', 'c'],
      type: 'choice',
      exercise: 'review',
      prompt: 'A handler runs 2 s of CPU work to build a monthly report. The agent proposes a fix. Which fix do you approve?',
      options: [
        { id: 'a', text: 'Split the work into chunks, with `setImmediate` between chunks.', correct: false, why: 'Chunks decrease the longest block, but 2 s of CPU per request still runs on the loop core. At a few reports per second, the loop saturates.' },
        { id: 'b', text: 'Run the work on a worker pool sized to the vCPU count, with a bounded queue.', correct: true, why: 'The loop stays free for other routes. The pool limits the CPU use, and the bounded queue rejects excess load.' },
        { id: 'c', text: 'Add more replicas of the service.', correct: false, why: 'More replicas decrease the chance of a hit per pod, but every pod still blocks when a report runs there.' },
        { id: 'd', text: 'Increase the liveness probe timeout to 5 s.', correct: false, why: 'This stops the restarts but hides the cause. Other routes still wait 2 s behind each report.' },
      ],
      explanation: 'Large CPU tasks belong off the loop. Probe changes and replicas only change the symptom.',
    },
  ],
  checklist: [
    'No `Sync` call (`readFileSync`, `gzipSync`, `pbkdf2Sync`, `execSync`) runs in a request handler.',
    'Every endpoint that returns or processes collections has a maximum size, pagination, or a stream.',
    'Every regex on user input runs after a length check and has no nested quantifiers.',
    'The service exports event loop lag max and p99, and an alert fires when lag max stays above about 100 ms.',
    'CPU tasks above about 10 ms run on a worker pool or in a background job.',
    'The liveness probe checks only that the process is alive, and its threshold covers the longest expected pause.',
  ],
  glossary: ['event-loop-lag', 'catastrophic-backtracking', 'flame-graph', 'liveness-probe', 'backpressure'],
};
