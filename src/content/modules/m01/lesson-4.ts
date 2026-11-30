import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const diagrams: Diagram[] = [
  {
    id: 'd01-node-runtime',
    title: 'Node.js: event loop, thread pool, workers',
    cols: 3,
    rows: 2,
    groups: [{ id: 'nr-g-proc', label: 'Node.js process', col: 1, row: 0, w: 2, h: 2 }],
    nodes: [
      { id: 'nr-clients', kind: 'client', label: 'Clients', col: 0, row: 0 },
      { id: 'nr-epoll', kind: 'service', label: 'Kernel epoll', sub: 'socket readiness', col: 0, row: 1 },
      { id: 'nr-loop', kind: 'process', label: 'Event loop', sub: 'JS main thread', col: 1, row: 0 },
      { id: 'nr-poolq', kind: 'queue', label: 'Pool queue', sub: 'fs, dns, crypto', col: 2, row: 0 },
      { id: 'nr-pool', kind: 'process', label: 'libuv pool', sub: '4 threads', col: 2, row: 1 },
      { id: 'nr-worker', kind: 'process', label: 'Worker thread', sub: 'own V8 isolate', col: 1, row: 1 },
    ],
    edges: [
      { id: 'nr-e-c', from: 'nr-clients', to: 'nr-epoll', kind: 'async', label: 'requests' },
      { id: 'nr-e-r', from: 'nr-epoll', to: 'nr-loop', kind: 'reply', label: 'ready sockets' },
      { id: 'nr-e-q', from: 'nr-loop', to: 'nr-poolq', kind: 'async', label: 'fs.readFile' },
      { id: 'nr-e-p', from: 'nr-poolq', to: 'nr-pool', kind: 'async', label: 'next task' },
      { id: 'nr-e-done', from: 'nr-pool', to: 'nr-loop', kind: 'reply', label: 'callback', labelSide: 'b' },
      { id: 'nr-e-w', from: 'nr-loop', to: 'nr-worker', kind: 'async', label: 'postMessage' },
    ],
    steps: [
      {
        caption: 'epoll reports ready client sockets. The loop runs the JavaScript of each request, one request at a time.',
        active: ['nr-epoll', 'nr-loop'],
        packet: 'nr-e-r',
      },
      {
        caption: 'A handler calls `fs.readFile`. The loop puts a task on the pool queue and continues with other requests.',
        active: ['nr-loop', 'nr-poolq'],
        packet: 'nr-e-q',
      },
      {
        caption: 'One of the 4 pool threads takes the task. That thread blocks on the disk read, but the loop does not.',
        active: ['nr-poolq', 'nr-pool'],
        packet: 'nr-e-p',
      },
      {
        caption: 'The read completes. The loop runs the callback in a later iteration.',
        active: ['nr-pool', 'nr-loop'],
        packet: 'nr-e-done',
      },
      {
        caption: 'A handler must resize an image. The loop sends the job to a worker thread, so the loop stays free for other requests.',
        active: ['nr-loop', 'nr-worker'],
        packet: 'nr-e-w',
      },
      {
        caption: 'Four slow tasks hold all 4 pool threads. New `fs`, `dns.lookup`, and `crypto` tasks wait in the queue, and their requests slow down.',
        active: ['nr-pool'],
        failed: ['nr-poolq'],
      },
    ],
  },
];

export const glossary: GlossaryTerm[] = [
  {
    id: 'cpu-bound',
    term: 'CPU-bound',
    definition:
      'Work whose time is mostly CPU computation, for example image resizing, compression, or password hashing. Only more cores or less computation make it faster.',
  },
  {
    id: 'io-bound',
    term: 'I/O-bound',
    definition:
      'Work whose time is mostly waiting for the network or the disk. The CPU time per request is small compared with the wall time.',
  },
  {
    id: 'event-loop',
    term: 'Event loop',
    definition:
      'One thread that waits for ready I/O events and runs a short callback for each event. All callbacks on the loop run one at a time.',
  },
  {
    id: 'thread-pool',
    term: 'Thread pool',
    definition:
      'A fixed set of threads that take tasks from a queue. In Node.js, the libuv pool has 4 threads by default and runs file, `dns.lookup`, crypto, and zlib tasks.',
  },
  {
    id: 'worker-thread',
    term: 'Worker thread (Node.js)',
    definition:
      'An extra Node.js thread with its own V8 isolate, heap, and event loop. It runs CPU work and exchanges data with the main thread by messages.',
  },
  {
    id: 'lightweight-thread',
    term: 'Lightweight thread',
    definition:
      'A thread that the language runtime schedules on a few OS threads, for example a Go goroutine or a Java 21 virtual thread. Millions can exist, because each one starts with a small stack.',
  },
  {
    id: 'oversubscription',
    term: 'Oversubscription',
    definition:
      'More runnable CPU-bound threads than cores. The threads take turns, so each task takes longer, and context switches waste CPU time.',
  },
];

export const lesson: Lesson = {
  id: '01.4',
  title: 'Event loop and thread pool models',
  minutes: 22,
  objectives: [
    'Select an execution model for a CPU-bound and an I/O-bound workload, and give the reason.',
    'Calculate a thread pool size from the core count and the ratio of wait time to CPU time.',
    'Identify which Node.js operations run on the event loop, on the libuv pool, and on worker threads.',
  ],
  pretest: [
    {
      id: '01.4.p1',
      type: 'choice',
      exercise: 'predict',
      prompt: 'A Node.js process gets 50 requests per second. Each request runs 30 ms of image computation on the event loop. What happens to a health check request that needs 1 ms?',
      options: [
        { id: 'a', text: 'It answers in about 1 ms, because it is a different route.', correct: false, why: 'Routes share one loop. The health check waits behind every image job that is in progress or queued.' },
        { id: 'b', text: 'It often waits tens or hundreds of milliseconds, because the work needs 150% of one core.', correct: true, why: '50 × 30 ms = 1.5 seconds of CPU per second, but the loop has 1 second. The queue grows, and every request waits longer.' },
        { id: 'c', text: 'Node.js runs it on another thread, because the loop is busy.', correct: false, why: 'JavaScript callbacks always run on the loop thread. Node.js does not move them automatically.' },
        { id: 'd', text: 'It fails at once with HTTP 503.', correct: false, why: 'Nothing rejects it. It waits in the queue until the loop is free or the client times out.' },
      ],
      explanation: 'CPU work on the event loop delays every other request in the process. A load above one core of CPU makes the delay grow without limit.',
    },
    {
      id: '01.4.p2',
      type: 'choice',
      exercise: 'recall',
      prompt: 'A server has 4 cores. Its tasks are pure CPU work with no waits. Which pool size gives the best throughput?',
      options: [
        { id: 'a', text: 'About 4 threads, one per core', correct: true, why: 'Each core runs one task at full speed. More threads add context switches but no extra CPU.' },
        { id: 'b', text: '200 threads, so that all requests start at once', correct: false, why: 'The 200 threads share 4 cores. Each task takes 50 times longer, and switches waste CPU.' },
        { id: 'c', text: '1 thread, to avoid locks', correct: false, why: 'One thread uses one core. Three cores stay idle.' },
        { id: 'd', text: 'It does not matter for CPU work.', correct: false, why: 'Pool size decides both the CPU use and the latency of each task.' },
      ],
      explanation: 'For CPU-bound work, the useful parallelism is the core count. Threads beyond that only take turns.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: '`identity-api` is a Node.js service. It hashes passwords with `bcrypt` at cost 12, about 250 ms of CPU per hash. At a peak of 30 logins per second, outbound HTTP calls from the process slowed from 20 ms to 1.4 s.',
    },
    {
      kind: 'p',
      text: 'The event loop lag stayed below 5 ms, so the team decided that the loop was not blocked. The cause was the libuv thread pool: hashing held all 4 threads, and DNS lookups for outbound calls waited behind them.',
    },
  ],
  segments: [
    {
      id: '01.4.s1',
      heading: 'Two kinds of work',
      blocks: [
        {
          kind: 'p',
          text: 'Compare the CPU time of a request with its wall time. {{term:io-bound|I/O-bound}} work spends most of its time in waits. {{term:cpu-bound|CPU-bound}} work spends most of its time computing.',
        },
        {
          kind: 'table',
          head: ['Workload', 'CPU time', 'Wall time', 'Kind'],
          rows: [
            ['JSON API with one query', '2 ms', '50 ms', 'I/O-bound'],
            ['Chat gateway, mostly idle sockets', '0.2 ms per message', 'minutes per connection', 'I/O-bound'],
            ['Image resize to 3 sizes', '120 ms', '125 ms', 'CPU-bound'],
            ['`bcrypt` hash at cost 12', 'about 250 ms', 'about 250 ms', 'CPU-bound'],
            ['PDF render of a 40-page report', '1.5 s', '1.6 s', 'CPU-bound'],
          ],
        },
        {
          kind: 'ask',
          question: 'How do you find the CPU time per request of a running service?',
          answer: 'Divide CPU seconds per second by requests per second. For example, 1.2 cores of CPU at 600 requests per second is 2 ms of CPU per request. Compare it with the latency.',
        },
      ],
    },
    {
      id: '01.4.s2',
      heading: 'Execution models',
      blocks: [
        {
          kind: 'table',
          head: ['Model', 'Examples', 'Good for', 'Weak point'],
          rows: [
            ['Thread per request', 'Tomcat, Spring MVC', 'Simple blocking code', 'Thread count limits concurrency'],
            ['Single event loop', 'Node.js, Redis', 'Many idle connections', 'Any CPU work delays all requests'],
            ['Event loop + pools', 'Node.js with workers, Netty', 'Mixed I/O and CPU work', 'Pools need sizes and bounds'],
            ['Lightweight threads', 'Go, Java 21 virtual threads', 'I/O-bound work in blocking style', 'CPU work still needs cores'],
            ['Process per connection', 'PostgreSQL', 'Isolation per session', 'Memory per connection, limited count'],
          ],
        },
        {
          kind: 'p',
          text: 'No model makes CPU-bound work faster. A model only decides how waits use threads. CPU work always needs cores: one core-second per second of CPU work.',
        },
      ],
    },
    {
      id: '01.4.s3',
      heading: 'Inside the Node.js runtime',
      blocks: [
        {
          kind: 'p',
          text: 'Node.js runs all JavaScript on one {{term:event-loop}} thread. It also has a {{term:thread-pool}} of 4 threads by default, from libuv. You can add {{term:worker-thread|worker threads}} for your own CPU work.',
        },
        { kind: 'diagram', diagramId: 'd01-node-runtime', caption: 'Step through where each kind of task runs.' },
        {
          kind: 'list',
          items: [
            'Event loop, through epoll: sockets, timers, and all JavaScript callbacks.',
            'libuv pool: `fs` operations, `dns.lookup`, async `crypto` (`pbkdf2`, `scrypt`, `randomBytes`), async `zlib`, and many native addons such as `bcrypt`.',
            'Worker threads: CPU work that your code sends with `postMessage`, for example through a pool library such as Piscina.',
          ],
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'Outbound HTTP calls use `dns.lookup` by default, so they need a pool thread. CPU work on the pool can slow every outbound call. Set `UV_THREADPOOL_SIZE` at process start, before the pool is first used.',
        },
      ],
    },
    {
      id: '01.4.s4',
      heading: 'Lightweight threads',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:lightweight-thread}} lets code block in a simple style while the runtime multiplexes it onto a few OS threads. Go goroutines and Java 21 virtual threads work this way.',
        },
        {
          kind: 'p',
          text: 'When a goroutine waits for a socket, the Go runtime parks it and runs another goroutine on the same OS thread. So 100,000 goroutines that wait cost memory, but not threads.',
        },
        {
          kind: 'list',
          items: [
            'Go runs goroutines on at most `GOMAXPROCS` OS threads at a time. Since Go 1.25, the default on Linux follows the container CPU limit.',
            'Java 21 virtual threads park on blocking I/O. Before JDK 24, a virtual thread inside a `synchronized` block pins its carrier OS thread.',
            'For CPU-bound work, lightweight threads give no gain. The runtime still has only as many cores as the host gives it.',
          ],
        },
      ],
    },
    {
      id: '01.4.s5',
      heading: 'Choose and size the model',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'Measure the CPU time and the wall time of each request type.',
            'For I/O-bound work with many connections, use an event loop or lightweight threads.',
            'For CPU-bound work, use a pool with one thread per core, separate from the I/O path.',
            'Put a bounded queue in front of each pool, and reject work when the queue is full.',
          ],
        },
        {
          kind: 'p',
          text: 'For a pool whose tasks both compute and wait, use this rule: threads ≈ cores × (1 + wait time / CPU time). Then check the result against memory and downstream limits.',
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'More CPU-bound threads than cores is {{term:oversubscription}}. Each task takes longer, p99 latency rises, and context switches waste CPU time.',
        },
      ],
    },
  ],
  worked: {
    title: 'Choose a model for two workloads',
    problem: [
      {
        kind: 'p',
        text: 'Workload A is a notification gateway with 20,000 open connections. It sends 400 messages per second, at 0.2 ms of CPU each. Workload B hashes passwords with `bcrypt` at cost 12. Each hash takes 250 ms of CPU, and the peak is 40 logins per second.',
      },
    ],
    steps: [
      { text: 'Classify A: 400 × 0.2 ms = 80 ms of CPU per second, which is 8% of one core. The connections are mostly idle. A is I/O-bound.', fade: 0 },
      { text: 'Choose for A: an event loop or lightweight threads. Thread per request needs 20,000 threads, which wastes memory and adds context switches.', fade: 1 },
      { text: 'Classify B: 40 × 0.25 s = 10 CPU-seconds per second. B needs 10 cores at 100% use. B is CPU-bound.', fade: 1 },
      { text: 'Size B: at a 70% target, 10 / 0.7 = about 15 cores. Use one hashing thread per core, for example 4 pods × 4 vCPU = 16 threads.', fade: 2 },
      { text: 'Protect B: put a bounded queue in front of the hashing pool. When the queue is full, return HTTP 503 at once. Never hash on the event loop.', fade: 2 },
      { text: 'Keep A and B in separate pools or services. A slow hash must not delay a notification.', fade: 0 },
    ],
    result: 'A uses an event loop on one core. B uses a pool of about 16 hashing threads with a bounded queue. The two workloads do not share a pool.',
  },
  failureModes: [
    {
      title: 'libuv pool saturation',
      symptom: 'Outbound HTTP calls and file reads slow down in one Node.js process. Event loop lag stays low, so the loop looks healthy.',
      signals:
        'Traces show a long gap before the `connect` span of each outbound call. CPU use is close to 4 cores from the pool threads. The gap grows with the rate of `bcrypt` or `pbkdf2` calls.',
      fix: 'Move CPU work to a dedicated worker pool. Increase `UV_THREADPOOL_SIZE` at start if the pool must stay shared. Cache DNS results for outbound calls.',
    },
    {
      title: 'Oversubscribed CPU pool',
      symptom: 'An agent raised a CPU pool from 4 to 64 threads to improve throughput. Throughput stayed the same, memory use rose, and p99 latency rose several times.',
      signals:
        '`vmstat 1` shows `r` (runnable threads) at about 60 on 4 vCPU. Load average is close to 60. Each task takes about 16 times its CPU time from start to end.',
      fix: 'Set the CPU pool size to the CPU limit of the container. Add capacity with more pods, not more threads.',
    },
    {
      title: 'Unbounded queue in front of a pool',
      symptom: 'Under a burst, memory grows and latency grows. Clients time out, but the pool continues to compute results that nobody will read.',
      signals:
        'The queue length metric grows in a straight line during the burst. The gateway logs HTTP 504 while pool CPU stays at 100%. Memory follows the queue length.',
      fix: 'Bound the queue and reject new work with HTTP 503 when it is full. Pass a deadline or an abort signal, and skip tasks whose client is gone.',
    },
  ],
  drill: {
    id: '01.4.d',
    proofs: ['b'],
    type: 'defect',
    exercise: 'defect',
    prompt: 'An agent wrote this PDF export endpoint for a Node.js 22 API on Express 5. The pod has 2 vCPU and 2 GiB of memory. Each render takes about 1.5 s of CPU and 80 MiB of memory. Find the defects.',
    artifact: {
      title: 'src/exports/pdf.ts',
      language: 'ts',
      lines: [
        "import Piscina from 'piscina';",
        "import type { Request, Response } from 'express';",
        "import { loadReport } from './reports';",
        '',
        '// Pod limits: 2 vCPU, 2 GiB (see deploy/exports.yaml).',
        '// Offload PDF rendering so the event loop stays free.',
        'const pool = new Piscina({',
        "  filename: new URL('./render-pdf.worker.js', import.meta.url).href,",
        '  maxThreads: 64,',
        '  maxQueue: Infinity,',
        '});',
        '',
        'export async function exportPdf(req: Request, res: Response) {',
        '  const report = await loadReport(req.params.id); // about 2 MB of JSON',
        '  const pdf: Buffer = await pool.run(report);',
        "  res.type('application/pdf').send(pdf);",
        '}',
      ],
    },
    defects: [
      {
        lines: [9],
        title: '64 render threads on 2 vCPU',
        why: 'The renders are CPU-bound, so 64 threads share 2 cores. Each render takes up to 32 times longer. 64 renders in parallel × 80 MiB is about 5 GiB, so the kernel kills the container for memory.',
        fix: 'Set `maxThreads` to the CPU limit, here 2. Add pods for more throughput.',
      },
      {
        lines: [10],
        title: 'Unbounded queue',
        why: 'Under a burst, requests queue without limit. Memory holds each queued report, and latency grows until clients time out. The service never tells clients to retry later.',
        fix: 'Set a small `maxQueue`, for example 4. When `pool.run` rejects because the queue is full, return HTTP 503 with `Retry-After`.',
      },
      {
        lines: [15],
        title: 'No deadline and no cancel',
        why: 'When the client or the gateway times out, the queued job still runs later, and a running render continues to the end. The pool spends its CPU on results that nobody reads.',
        fix: 'Pass an `AbortSignal` to `pool.run` and abort it on `req.on("close")` or at a deadline below the gateway timeout.',
      },
    ],
    decoys: [
      { lines: [14], why: 'Loading the report is an I/O wait. `await` keeps the event loop free during the database call.' },
      { lines: [8], why: 'The worker file path is correct for an ES module. It is a normal Piscina pattern.' },
    ],
    explanation: 'A worker pool moves CPU work off the event loop, but it needs a size equal to the cores, a bounded queue, and a deadline.',
  },
  retrieval: [
    {
      id: '01.4.r1',
      proofs: ['c', 'd'],
      type: 'choice',
      exercise: 'tradeoff',
      justify: true,
      prompt: 'A Node.js service resizes uploaded images. Each image takes 120 ms of CPU, and the peak is 50 images per second. Which design do you approve? Write your reason.',
      options: [
        { id: 'a', text: 'Resize on the event loop, and add pods until latency is acceptable.', correct: false, why: 'Each resize blocks the loop for 120 ms, so every other request in the process waits. More pods spread the damage but do not remove it.' },
        { id: 'b', text: 'A worker pool with one thread per vCPU, a bounded queue, HTTP 503 when full, and about 9 vCPU in total.', correct: true, why: '50 × 0.12 s = 6 CPU-seconds per second. At 70% use, that is about 9 vCPU. The bounded queue keeps latency and memory under control.' },
        { id: 'c', text: 'A worker pool with 100 threads per pod, so all images start at once.', correct: false, why: 'This oversubscribes the CPU. Each image takes longer, context switches waste CPU, and memory grows with the thread count.' },
        { id: 'd', text: 'Rewrite it in Go with one goroutine per image, so it needs no extra CPU.', correct: false, why: 'Goroutines remove thread costs for waits, not CPU cost. The service still needs 6 CPU-seconds per second.' },
      ],
      explanation: 'CPU-bound work needs cores, a pool sized to the cores, and a bounded queue. The execution model cannot remove the CPU cost.',
    },
    {
      id: '01.4.r2',
      proofs: ['c'],
      type: 'written',
      exercise: 'spec',
      prompt: 'Write the execution-model section of a spec for an agent. The endpoint imports a 50 MB CSV file and validates it, which takes about 3 s of CPU. The service is Node.js on pods with 2 vCPU and 2 GiB of memory.',
      modelAnswer: [
        'The import is CPU-bound, so it must not run on the event loop. Run it on a worker pool with 2 threads per pod, one per vCPU.',
        'The pool queue holds at most 4 jobs. When the queue is full, return HTTP 503 with `Retry-After: 30`.',
        'Each job has a 60 s deadline and an abort signal. Abort the job when the client disconnects.',
        'Budget memory: 2 workers × peak job memory + base heap must stay below 1.5 GiB.',
        'Export metrics: queue length, queue wait time, job duration, and rejected jobs.',
      ],
      rubric: [
        { id: 'r1', text: 'Says that the work is CPU-bound and must stay off the event loop.' },
        { id: 'r2', text: 'Sizes the pool from the vCPU count, not from the request rate.' },
        { id: 'r3', text: 'Bounds the queue and states the rejection behavior.' },
        { id: 'r4', text: 'Sets a deadline or cancel on client disconnect.' },
        { id: 'r5', text: 'Includes a memory budget per worker.' },
        { id: 'r6', text: 'Names metrics for the queue and the job time.' },
      ],
      passCount: 4,
      explanation: 'A good spec states the class of work, the pool size and its source, the queue bound, the deadline, the memory budget, and the metrics. An agent can then build and test each item.',
    },
    {
      id: '01.4.r3',
      proofs: ['a'],
      type: 'match',
      exercise: 'label',
      diagramId: 'd01-node-runtime',
      prompt: 'Match each operation in a Node.js handler to where it runs.',
      pairs: [
        { id: 'a', left: 'Read of a request body from a socket', right: 'Event loop, through epoll' },
        { id: 'b', left: '`fs.readFile` of a template', right: 'libuv thread pool' },
        { id: 'c', left: '`crypto.pbkdf2Sync` in a handler', right: 'Event loop thread, which it blocks' },
        { id: 'd', left: 'Resize job sent with `postMessage`', right: 'Worker thread with its own isolate' },
      ],
      explanation: 'Sockets use the loop. Files, `dns.lookup`, and async crypto use the libuv pool. Sync calls run on the loop and block it. Worker threads run code that you send to them.',
    },
    {
      id: '01.4.r4',
      proofs: ['d'],
      type: 'numeric',
      exercise: 'estimate',
      prompt: 'A host has 8 cores. Each task computes for 10 ms and waits for 40 ms on a remote call. About how many threads does the pool need to keep the cores busy?',
      unit: 'threads',
      answer: 40,
      tolerance: { kind: 'abs', value: 5 },
      steps: [
        'Ratio of wait to CPU: 40 / 10 = 4.',
        'Threads ≈ cores × (1 + wait / CPU) = 8 × (1 + 4) = 40.',
        'Then check memory and the limits of the remote service for 40 calls in flight.',
      ],
      explanation: 'Each thread uses a core only 20% of the time, so 5 threads per core keep the cores busy.',
    },
    {
      id: '01.4.r5',
      proofs: ['a'],
      type: 'choice',
      exercise: 'predict',
      prompt: 'A Node.js service uses async `bcrypt` (on the libuv pool, 4 threads). Each hash takes 250 ms. Logins rise to 30 per second. What happens to outbound HTTP calls from the same process?',
      options: [
        { id: 'a', text: 'They slow down, because `dns.lookup` waits for a pool thread behind the hashes.', correct: true, why: '30 × 0.25 s = 7.5 thread-seconds per second, but the pool has 4. The queue grows, and DNS tasks wait in it.' },
        { id: 'b', text: 'Nothing changes, because async `bcrypt` does not block the event loop.', correct: false, why: 'The loop is free, but the pool is not. This mistake makes engineers trust a low event loop lag.' },
        { id: 'c', text: 'The event loop lag rises to 250 ms.', correct: false, why: 'The hashes run on pool threads, not on the loop. The lag stays low.' },
        { id: 'd', text: 'Node.js adds pool threads automatically under load.', correct: false, why: 'The libuv pool has a fixed size, set by `UV_THREADPOOL_SIZE` at start.' },
      ],
      explanation: 'The libuv pool is shared by `fs`, `dns.lookup`, crypto, zlib, and many native addons. CPU work there slows all of them.',
    },
  ],
  checklist: [
    'Each endpoint has a known CPU time and wall time, so its class (CPU-bound or I/O-bound) is clear.',
    'CPU-bound work runs off the event loop, on a pool sized to the CPU limit of the container.',
    'Every queue in front of a pool has a bound, and a full queue gives a fast rejection.',
    'Long tasks have a deadline or an abort signal that follows the client request.',
    'In Node.js, the review lists the work on the libuv pool (`fs`, `dns.lookup`, crypto, zlib, addons) and checks the pool size.',
    'Memory per worker × worker count fits the memory limit.',
  ],
  glossary: ['cpu-bound', 'io-bound', 'event-loop', 'thread-pool', 'worker-thread', 'lightweight-thread', 'oversubscription'],
};
