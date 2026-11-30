import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const diagrams: Diagram[] = [
  {
    id: 'd01-thread-per-request',
    title: 'Blocking server: one thread per request',
    cols: 4,
    rows: 3,
    groups: [{ id: 'tp-g-pool', label: 'Pool: 200 threads', col: 2, row: 0, w: 1, h: 3 }],
    nodes: [
      { id: 'tp-clients', kind: 'client', label: 'Clients', sub: '800 req/s', col: 0, row: 1 },
      { id: 'tp-accept', kind: 'queue', label: 'Wait queue', sub: 'backlog or tasks', col: 1, row: 1 },
      { id: 'tp-t1', kind: 'process', label: 'Thread 1', sub: 'blocked in read', col: 2, row: 0 },
      { id: 'tp-t2', kind: 'process', label: 'Threads 2–199', sub: 'blocked in read', col: 2, row: 1 },
      { id: 'tp-t200', kind: 'process', label: 'Thread 200', sub: 'blocked in read', col: 2, row: 2 },
      { id: 'tp-ext', kind: 'external', label: 'Payments API', sub: '250 ms per call', col: 3, row: 1 },
    ],
    edges: [
      { id: 'tp-e-c', from: 'tp-clients', to: 'tp-accept', kind: 'sync', label: 'connect' },
      { id: 'tp-e-a1', from: 'tp-accept', to: 'tp-t1', kind: 'async', label: 'take next' },
      { id: 'tp-e-a2', from: 'tp-accept', to: 'tp-t2', kind: 'async' },
      { id: 'tp-e-a3', from: 'tp-accept', to: 'tp-t200', kind: 'async' },
      { id: 'tp-e-d1', from: 'tp-t1', to: 'tp-ext', kind: 'sync', label: 'HTTP call' },
      { id: 'tp-e-d2', from: 'tp-t2', to: 'tp-ext', kind: 'sync' },
      { id: 'tp-e-d3', from: 'tp-t200', to: 'tp-ext', kind: 'sync' },
    ],
    steps: [
      {
        caption: 'Thread 1 takes the next request from the wait queue.',
        active: ['tp-accept', 'tp-t1'],
        packet: 'tp-e-a1',
      },
      {
        caption: 'Thread 1 calls the payments API. It blocks in `read()` and does no other work until the reply arrives.',
        active: ['tp-t1', 'tp-ext'],
        packet: 'tp-e-d1',
      },
      {
        caption: 'At 800 requests per second and 250 ms per request, 200 requests are in flight. All 200 threads are blocked.',
        active: ['tp-t1', 'tp-t2', 'tp-t200', 'tp-g-pool'],
      },
      {
        caption: 'New requests wait in the queue. No thread is free to take them, so their latency grows with each second.',
        active: ['tp-clients'],
        failed: ['tp-accept'],
        packet: 'tp-e-c',
      },
      {
        caption: 'The payments API slows to 2 s. The same 200 threads now complete only 100 requests per second, and CPU use stays low.',
        failed: ['tp-ext', 'tp-g-pool'],
      },
    ],
  },
  {
    id: 'd01-epoll-loop',
    title: 'Non-blocking server: one thread, many sockets',
    cols: 4,
    rows: 2,
    groups: [
      { id: 'el-g-k', label: 'Kernel', col: 1, row: 0, w: 1, h: 2 },
      { id: 'el-g-p', label: 'Server process', col: 2, row: 0, w: 1, h: 2 },
    ],
    nodes: [
      { id: 'el-sockets', kind: 'client', label: '10,000 sockets', sub: 'mostly idle', col: 0, row: 0 },
      { id: 'el-epoll', kind: 'service', label: 'epoll', sub: 'ready list', col: 1, row: 0 },
      { id: 'el-loop', kind: 'process', label: 'Event loop', sub: '1 thread', col: 2, row: 0 },
      { id: 'el-db', kind: 'datastore', label: 'PostgreSQL', col: 3, row: 0 },
      { id: 'el-note', kind: 'note', label: 'Never waits', sub: 'on one socket', col: 2, row: 1 },
    ],
    edges: [
      { id: 'el-e-s', from: 'el-sockets', to: 'el-epoll', kind: 'async', label: 'data arrives' },
      { id: 'el-e-w', from: 'el-loop', to: 'el-epoll', kind: 'sync', label: 'epoll_wait' },
      { id: 'el-e-r', from: 'el-epoll', to: 'el-loop', kind: 'reply', label: 'ready fds', labelSide: 'b' },
      { id: 'el-e-q', from: 'el-loop', to: 'el-db', kind: 'async', label: 'send query' },
      { id: 'el-e-d', from: 'el-db', to: 'el-epoll', kind: 'async', label: 'reply bytes', labelSide: 'b' },
    ],
    steps: [
      {
        caption: 'The event loop calls `epoll_wait`. The thread sleeps until at least one socket is ready.',
        active: ['el-loop', 'el-epoll'],
        packet: 'el-e-w',
      },
      {
        caption: 'Data arrives on 3 of the 10,000 sockets. The kernel puts these 3 sockets on the ready list.',
        active: ['el-sockets', 'el-epoll'],
        packet: 'el-e-s',
      },
      {
        caption: '`epoll_wait` returns the 3 ready descriptors. The loop reads each one with a non-blocking `read`.',
        active: ['el-epoll', 'el-loop'],
        packet: 'el-e-r',
      },
      {
        caption: 'One request needs a query. The loop writes the query to the database socket and does not wait for the reply.',
        active: ['el-loop', 'el-db'],
        packet: 'el-e-q',
      },
      {
        caption: 'The reply arrives later as one more ready event. The loop runs the callback and writes the response.',
        active: ['el-db', 'el-epoll', 'el-loop'],
        packet: 'el-e-d',
      },
    ],
  },
  {
    id: 'd01-3-threads-needed',
    title: 'Little’s law: threads needed for a load',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'tn-arr', kind: 'client', label: 'Arrivals', sub: 'λ = 1,200 req/s', col: 0, row: 0 },
      { id: 'tn-pool', kind: 'process', label: 'Thread pool', sub: 'L = in flight', col: 1, row: 0 },
      { id: 'tn-api', kind: 'external', label: 'Inventory API', sub: 'W = 150 ms', col: 2, row: 0 },
      { id: 'tn-done', kind: 'note', label: 'Completed', sub: '1,200 req/s', col: 3, row: 0 },
      { id: 'tn-calc', kind: 'note', label: 'L = λ × W', sub: '1,200 × 0.15 = 180', col: 1, row: 1 },
    ],
    edges: [
      { id: 'tn-e-in', from: 'tn-arr', to: 'tn-pool', kind: 'sync', label: 'requests' },
      { id: 'tn-e-call', from: 'tn-pool', to: 'tn-api', kind: 'sync', label: 'call' },
      { id: 'tn-e-back', from: 'tn-api', to: 'tn-pool', kind: 'reply', label: 'reply', labelSide: 'b' },
      { id: 'tn-e-out', from: 'tn-pool', to: 'tn-done', kind: 'reply', label: 'response' },
    ],
    steps: [
      {
        caption: 'Requests arrive at λ = 1,200 per second. Each request takes one thread from the pool.',
        active: ['tn-arr', 'tn-pool'],
        packet: 'tn-e-in',
      },
      {
        caption: 'Each thread waits W = 150 ms for the inventory API. During the wait, the thread does no other work.',
        active: ['tn-pool', 'tn-api'],
        packet: 'tn-e-call',
      },
      {
        caption: 'In flight: L = λ × W = 1,200 × 0.15 s = 180 threads. At a 70% target, the pool needs 180 / 0.7 = about 258 threads.',
        active: ['tn-calc', 'tn-pool'],
      },
      {
        caption: 'The API slows to 600 ms. Now L = 1,200 × 0.6 = 720, but the pool has 258 threads. New requests queue for a thread.',
        active: ['tn-api', 'tn-arr'],
        failed: ['tn-pool'],
      },
    ],
  },
];

export const glossary: GlossaryTerm[] = [
  {
    id: 'blocking-io',
    term: 'Blocking I/O',
    definition:
      'An I/O call that does not return until the operation completes. The calling thread sleeps during the wait and cannot do other work.',
  },
  {
    id: 'non-blocking-io',
    term: 'Non-blocking I/O',
    definition:
      'An I/O call that returns at once. If no data is ready, it returns `EAGAIN`, and the program asks the kernel later which descriptors are ready.',
  },
  {
    id: 'context-switch',
    term: 'Context switch',
    definition:
      'The kernel stops one thread on a CPU and starts another. It saves and loads registers. A switch costs about 1–5 µs, plus the cost of cold CPU caches.',
  },
  {
    id: 'thread-per-request',
    term: 'Thread-per-request model',
    definition:
      'A server model in which each in-flight request holds one thread from a fixed pool for its full duration, including all waits.',
  },
  {
    id: 'littles-law',
    term: 'Little’s law',
    definition:
      'In a stable system, the mean number of items in flight equals the arrival rate multiplied by the mean time in the system: L = λ × W.',
  },
  {
    id: 'epoll',
    term: 'epoll',
    definition:
      'The Linux API that tells one thread which of many descriptors are ready for I/O. Event-loop runtimes such as Node.js (libuv), nginx, and Netty use it.',
  },
  {
    id: 'accept-queue',
    term: 'Accept queue',
    definition:
      'The kernel queue of completed TCP connections that the server has not accepted yet. Its limit is the listen backlog: the smaller of the `listen()` argument and `net.core.somaxconn`. When it is full, the kernel drops new connection attempts.',
  },
];

export const lesson: Lesson = {
  id: '01.3',
  title: 'Blocking and non-blocking I/O',
  minutes: 25,
  objectives: [
    'Predict concurrent request capacity for blocking and non-blocking servers, and calculate the threads needed from request rate and latency (Little’s law).',
    'Size a thread pool or a connection pool with headroom, and check it at the latency of a slow period.',
    'Identify the limit that replaces the thread count in a non-blocking server.',
  ],
  pretest: [
    {
      id: '01.3.p1',
      type: 'choice',
      exercise: 'predict',
      prompt: 'A blocking server has 100 threads. Each request waits 500 ms on a downstream call and uses almost no CPU. What is the maximum throughput?',
      options: [
        { id: 'a', text: '200 requests per second', correct: true, why: 'Each thread completes 2 requests per second. 100 threads × 2 = 200 requests per second.' },
        { id: 'b', text: '100 requests per second', correct: false, why: 'This assumes 1 second per request. The wait is 500 ms, so each thread completes 2 requests per second.' },
        { id: 'c', text: '50 requests per second', correct: false, why: 'This multiplies the thread count by the time (100 × 0.5 s). Throughput is threads divided by the time per request.' },
        { id: 'd', text: 'No limit, because the CPU is idle', correct: false, why: 'Idle CPU does not help. Each thread is held during the wait, so the thread count sets the limit.' },
      ],
      explanation: 'For a blocking server, maximum throughput = thread count / time per request. CPU is not the limit when threads wait.',
    },
    {
      id: '01.3.p2',
      type: 'choice',
      exercise: 'recall',
      prompt: 'What does a thread do while it waits in a blocking `read()` on a socket with no data?',
      options: [
        { id: 'a', text: 'It sleeps. The kernel takes it off the CPU until data arrives.', correct: true, why: 'The kernel marks the thread as waiting and runs other threads. The thread uses no CPU but keeps its stack and its slot in the pool.' },
        { id: 'b', text: 'It checks the socket in a loop at 100% CPU.', correct: false, why: 'That is busy waiting. A blocking read does not spin; the kernel wakes the thread when data arrives.' },
        { id: 'c', text: 'It serves other requests until the data arrives.', correct: false, why: 'A blocked thread cannot run other code. Only a non-blocking design serves other work during the wait.' },
        { id: 'd', text: 'It returns `EAGAIN` and continues.', correct: false, why: 'That is the behavior of a non-blocking descriptor. A blocking descriptor waits.' },
      ],
      explanation: 'A blocked thread uses no CPU, but it is not available for other work. That is why thread count limits a blocking server.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: '`billing-service` runs on Tomcat with the default pool of 200 threads. It calls a payments API that usually answers in 250 ms. At 18:40 the payments API slowed to 2 s. Billing latency rose to 30 s, and health checks failed.',
    },
    {
      kind: 'p',
      text: 'During the incident, CPU use on billing pods was 6%. An engineer proposed more CPU. A second engineer proposed a rewrite to a non-blocking model. You must say which limit was hit, and what each proposal changes.',
    },
  ],
  segments: [
    {
      id: '01.3.s1',
      heading: 'Blocking I/O holds a thread during the wait',
      blocks: [
        {
          kind: 'p',
          text: 'With {{term:blocking-io}}, a call such as `read()` does not return until the data arrives. The kernel takes the thread off the CPU and runs other threads. Each switch is a {{term:context-switch}}.',
        },
        {
          kind: 'p',
          text: 'In the {{term:thread-per-request}} model, each request holds one thread for its full duration. The thread count is the maximum number of requests in flight. Tomcat uses 200 threads by default.',
        },
        { kind: 'diagram', diagramId: 'd01-thread-per-request', caption: 'Step through the pool when the downstream API slows.' },
        {
          kind: 'p',
          text: 'Requests that wait for a thread stay in a queue. In a simple blocking server, this is the kernel {{term:accept-queue}}. Tomcat first accepts up to 8,192 connections and queues their requests inside the process. When a queue is full, new connections fail or time out.',
        },
      ],
    },
    {
      id: '01.3.s2',
      heading: 'Little’s law sets the limit',
      blocks: [
        {
          kind: 'p',
          text: '{{term:littles-law|Little’s law}} connects three numbers: in-flight requests = arrival rate × time per request. For a blocking server, in-flight requests cannot be more than the thread count.',
        },
        {
          kind: 'table',
          head: ['Threads', 'Time per request', 'Maximum throughput'],
          rows: [
            ['200', '50 ms', '200 / 0.05 = 4,000 req/s'],
            ['200', '250 ms', '200 / 0.25 = 800 req/s'],
            ['200', '2 s', '200 / 2 = 100 req/s'],
            ['1,000', '2 s', '1,000 / 2 = 500 req/s'],
          ],
        },
        {
          kind: 'ask',
          question: 'Why does CPU use stay low when a blocking server reaches its limit?',
          answer: 'The threads sleep while they wait for the downstream reply. The pool is full, but the CPUs have no work to run. More CPU does not help, because the limit is the thread count.',
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'More threads move the limit but do not remove it. Each thread reserves stack memory, often 1 MiB in Java and 8 MiB of virtual memory with glibc, and thousands of threads increase context switches.',
        },
      ],
    },
    {
      id: '01.3.s3',
      heading: 'Calculate the threads a load needs',
      blocks: [
        {
          kind: 'p',
          text: 'Little’s law also works in the other direction. Start from the load, and find the threads: threads needed = arrival rate × time per request. Write the time in seconds.',
        },
        { kind: 'diagram', diagramId: 'd01-3-threads-needed', caption: 'Step through the calculation, then see what a slow downstream does to the pool.' },
        {
          kind: 'table',
          head: ['Arrival rate', 'Time per request', 'In flight: λ × W', 'Pool at a 70% target'],
          rows: [
            ['1,200 req/s', '150 ms', '1,200 × 0.15 = 180', '180 / 0.7 = 258 threads'],
            ['1,200 req/s', '600 ms (slow downstream)', '1,200 × 0.6 = 720', '720 / 0.7 = 1,029 threads'],
            ['300 req/s per process', '40 ms per query', '300 × 0.04 = 12', '12 / 0.7 = 18 connections'],
          ],
        },
        {
          kind: 'p',
          text: 'The law gives the mean number in flight from the mean time per request. Requests arrive in bursts, so the real count often goes above the mean. Plan the pool for about 70% use. Then check it again with the mean latency of a slow period. The p99 of a normal period is a simple and safe value for this check.',
        },
        {
          kind: 'ask',
          question: 'The inventory API slows from 150 ms to 600 ms. The rate stays at 1,200 requests per second. What happens to a pool of 258 threads?',
          answer:
            'The load now needs 1,200 × 0.6 = 720 threads. The pool completes at most 258 / 0.6 = 430 requests per second, and the rest queue. A timeout on the downstream call caps W, so it caps the threads that one slow dependency can hold.',
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'Use one unit for the time. An agent that multiplies 1,200 requests per second by "150" gets 180,000 threads. Convert milliseconds to seconds before you multiply.',
        },
      ],
    },
    {
      id: '01.3.s4',
      heading: 'Non-blocking I/O and epoll',
      blocks: [
        {
          kind: 'p',
          text: 'With {{term:non-blocking-io}}, a socket `read()` returns at once. If no data is ready, it returns `EAGAIN`. The program then asks the kernel which sockets are ready.',
        },
        {
          kind: 'p',
          text: 'On Linux, {{term:epoll}} gives this answer. One thread waits on thousands of sockets in one `epoll_wait` call. This is the {{term:event-loop}} model, which Node.js, nginx, Netty, and Redis use.',
        },
        { kind: 'diagram', diagramId: 'd01-epoll-loop', caption: 'One event loop thread serves many connections. It waits only in `epoll_wait`.' },
        {
          kind: 'p',
          text: 'An idle connection costs only memory: a few KiB of kernel buffers and application state. So a non-blocking server can hold 10,000 or more connections in flight with one thread.',
        },
      ],
    },
    {
      id: '01.3.s5',
      heading: 'The limit moves, it does not disappear',
      blocks: [
        {
          kind: 'p',
          text: 'A non-blocking server has no thread limit per request. Other limits take its place. Find them before you accept a capacity claim.',
        },
        {
          kind: 'table',
          head: ['Question', 'Blocking (thread per request)', 'Non-blocking (event loop)'],
          rows: [
            ['Maximum in-flight requests', 'Thread count, for example 200', 'Memory and descriptor limit, often 10,000+'],
            ['Throughput limit', 'Threads / time per request', 'Cores / CPU time per request'],
            ['Effect of a slow downstream', 'Threads fill, new requests queue', 'In-flight count and memory grow'],
            ['Effect of CPU-heavy code', 'Other threads continue', 'Every request on the loop waits'],
            ['Hidden limit', 'Accept queue size', 'Downstream {{term:connection-pool}} size'],
          ],
        },
        {
          kind: 'p',
          text: 'The pool size is the hidden limit. A database pool of 10 connections allows 10 queries in flight, so the server can be non-blocking and still queue. Use Little’s law on each pool too.',
        },
        {
          kind: 'notice',
          level: 'note',
          text: '`epoll` does not accept regular files: `epoll_ctl` returns `EPERM`. A disk read can still wait, so Node.js runs file operations on a small thread pool. Linux `io_uring` (5.1+) gives true asynchronous file I/O.',
        },
      ],
    },
  ],
  worked: {
    title: 'Compare the two models for one workload',
    problem: [
      {
        kind: 'p',
        text: 'A service receives 1,500 requests per second. Each request uses 2 ms of CPU and waits 120 ms for an inventory API. Option A is a blocking server with 200 threads. Option B is Node.js with an HTTP pool of 50 sockets per process.',
      },
      { kind: 'p', text: 'Check both options at normal latency. Then check them when the inventory API slows to 400 ms.' },
    ],
    steps: [
      { text: 'Find the in-flight requests for option A: 1,500 × 0.122 s = 183. The pool of 200 threads is 92% busy at normal latency.', fade: 0 },
      { text: 'Check option A at 400 ms: 1,500 × 0.402 s = 603 threads are necessary. The pool has 200, so the limit is 200 / 0.402 = about 500 requests per second.', fade: 1 },
      { text: 'Find the CPU for option B: 1,500 × 2 ms = 3 CPU-seconds per second. One event loop uses one core, so at a 70% target you need 3 / 0.7 = about 5 processes.', fade: 1 },
      { text: 'Check the sockets per process for option B: 1,500 / 5 = 300 requests per second. In flight: 300 × 0.12 s = 36 sockets. The pool of 50 is enough.', fade: 0 },
      { text: 'Check option B at 400 ms: 300 × 0.4 s = 120 sockets are necessary. The pool has 50, so each process completes at most 50 / 0.4 = 125 requests per second.', fade: 2 },
      { text: 'State the decision: both options queue when the downstream slows. Size each pool with Little’s law at p99 latency, and set a timeout below the client timeout.', fade: 0 },
    ],
    result: 'Option A stops at about 500 requests per second. Option B stops at about 625 for 5 processes. The non-blocking model moved the limit from the threads to the socket pool.',
  },
  failureModes: [
    {
      title: 'Thread pool exhaustion',
      symptom: 'A downstream dependency slows. All requests time out, including requests that do not use that dependency. Health checks fail, and the orchestrator restarts healthy pods.',
      signals:
        '`tomcat_threads_busy_threads` is flat at `tomcat_threads_config_max_threads` (200). CPU use is low, at 5–10%. Latency rises to the client timeout. Thread dumps show 200 threads in a socket read, `NioSocketImpl.read` on JDK 17+.',
      fix: 'Set a downstream timeout well below the client timeout. Give each dependency its own bounded pool, so one slow dependency cannot take all threads.',
    },
    {
      title: 'Wait for a pool connection in a non-blocking server',
      symptom: 'Latency rises, but event loop lag and CPU stay normal. Requests wait in the pool queue for a database connection.',
      signals:
        'With `connectionTimeoutMillis` set, node-postgres throws `Error: timeout exceeded when trying to connect`. `pool.waitingCount` grows. Database-side query time is normal.',
      fix: 'Size the pool with Little’s law: rate × query time at p99, per process. Check the total against `max_connections`. Decrease query time where possible.',
    },
    {
      title: 'Accept queue overflow',
      symptom: 'Clients see connection timeouts, not HTTP errors. The server logs show nothing, because the connections never reach the application.',
      signals:
        '`nstat -az TcpExtListenOverflows` increases. `ss -lnt` shows the listen socket with `Recv-Q` at or above `Send-Q`, which means the queue is full.',
      fix: 'Remove the cause: free threads with timeouts, or add capacity. Reject excess load early with HTTP 503, so clients do not wait for a TCP retry.',
    },
  ],
  drill: {
    id: '01.3.d',
    proofs: ['b', 'd'],
    type: 'defect',
    exercise: 'review',
    prompt: 'An agent wrote this capacity plan for a new `report-api`. Find the defects in the numbers.',
    artifact: {
      title: 'docs/capacity/report-api.md (agent draft)',
      language: 'markdown',
      lines: [
        '# Capacity plan: report-api',
        '',
        '- Runtime: Node.js 22, one process per pod, 1 vCPU per pod.',
        '- Model: non-blocking I/O, so concurrency is not limited by threads.',
        '- Per request: 3 ms CPU, then one PostgreSQL query (p50 40 ms, p99 250 ms).',
        '- Peak load: 3,000 requests per second.',
        '- CPU: 1 core / 3 ms = 333 req/s per pod, so 10 pods cover the peak.',
        '- DB access: node-postgres Pool with `max: 10` per pod.',
        '- Total DB connections: 10 pods x 10 = 100, which fits `max_connections = 100`.',
        '- Temp PDF files: written with `fs.promises.writeFile` to /tmp and deleted after the response, so the event loop does not block.',
        '- Query timeout: `statement_timeout = 1s`, 4 times the p99 query time.',
        '- Autoscaling: HPA adds pods when CPU > 70%.',
      ],
    },
    defects: [
      {
        lines: [8],
        title: 'Pool of 10 is below the concurrency that the load needs',
        why: 'Each pod gets 300 requests per second. At p50: 300 × 0.04 s = 12 connections are necessary, and at p99 far more. With 10 connections, a pod completes at most 10 / 0.04 = 250 queries per second.',
        fix: 'Size the pool from rate × query time at p99 for one pod, or add pods. Then check the database total again.',
      },
      {
        lines: [7],
        title: 'Plan runs the CPU at 100% at peak',
        why: '333 requests per second is the limit at 100% CPU. At that load, the queue in front of the event loop grows, and latency rises sharply. The HPA in the plan also scales at 70%, so it disagrees with 10 pods.',
        fix: 'Plan for about 70% CPU: 3,000 / (333 × 0.7) = about 13 pods at peak.',
      },
      {
        lines: [9],
        title: 'Total connections equal the database limit',
        why: 'PostgreSQL reserves 3 slots for superusers by default, so only 97 are available to the app. The HPA and rolling deploys add pods, and each new pod opens 10 more. The 98th connection fails with `FATAL: remaining connection slots are reserved for roles with the SUPERUSER attribute`.',
        fix: 'Calculate connections at the maximum pod count during a deploy. Keep them below the limit, or put a pooler such as PgBouncer in front.',
      },
    ],
    decoys: [
      { lines: [10], why: '`fs.promises.writeFile` runs the file write on the libuv thread pool, so the event loop continues to serve other requests. The plan deletes each file after the response, so the disk does not fill.' },
      { lines: [11], why: 'A 1 s statement timeout is 4 times the p99 query time. It stops runaway queries, so one slow query cannot hold a pool connection for long.' },
      { lines: [4], why: 'The statement is correct: no thread is held per request. The limit moves to CPU and to the pool, which lines 7–9 must handle.' },
    ],
    explanation: 'A non-blocking model removes the thread limit. Apply Little’s law to the CPU, the pool, and the database limit instead.',
  },
  retrieval: [
    {
      id: '01.3.r1',
      proofs: ['d'],
      type: 'numeric',
      exercise: 'estimate',
      prompt: 'A blocking Java server has 200 threads. Each request takes 250 ms, almost all of it in a wait for a downstream API. What is the maximum throughput in requests per second?',
      unit: 'req/s',
      answer: 800,
      tolerance: { kind: 'abs', value: 40 },
      steps: [
        'Each thread completes 1 / 0.25 s = 4 requests per second.',
        '200 threads × 4 = 800 requests per second.',
        'Above this rate, requests queue for a thread, and latency grows without limit.',
      ],
      explanation: 'Little’s law: throughput = in-flight requests / time per request. The thread count caps the in-flight requests.',
    },
    {
      id: '01.3.r2',
      proofs: ['a'],
      type: 'choice',
      exercise: 'predict',
      prompt: 'A blocking server with 200 threads calls a downstream API. The API latency changes from 50 ms to 2 s. What do you see on the server?',
      options: [
        { id: 'a', text: 'All 200 threads are busy, CPU use is low, and latency rises to the timeout.', correct: true, why: 'The threads wait for the API. They hold the pool but use no CPU. New requests wait for a free thread.' },
        { id: 'b', text: 'CPU use rises to 100%, because the threads work harder.', correct: false, why: 'Blocked threads sleep. This mistake leads to the wrong fix: more CPU.' },
        { id: 'c', text: 'Nothing changes for requests that do not use the API.', correct: false, why: 'All requests share one pool. When the pool is full, every request waits, whatever it needs.' },
        { id: 'd', text: 'The server creates more threads until the latency recovers.', correct: false, why: 'A bounded pool does not grow beyond its maximum. An unbounded pool would run out of memory instead.' },
      ],
      explanation: 'Low CPU with a full pool and high latency is the signature of thread exhaustion.',
    },
    {
      id: '01.3.r3',
      proofs: ['a'],
      type: 'choice',
      exercise: 'recall',
      multiple: true,
      prompt: 'A Node.js service uses non-blocking I/O. Which limits still cap its throughput or its concurrency? Select all that apply.',
      options: [
        { id: 'a', text: 'CPU time per request on the event loop thread', correct: true, why: 'One loop runs on one core. Throughput cannot be more than 1 / CPU time per request.' },
        { id: 'b', text: 'The size of the database connection pool', correct: true, why: 'Each query holds a connection. The pool caps queries in flight, as Little’s law shows.' },
        { id: 'c', text: 'The open descriptor limit of the process', correct: true, why: 'Each connection uses one descriptor. At the limit, new connections fail.' },
        { id: 'd', text: 'One thread per in-flight request', correct: false, why: 'This is the limit of the blocking model. The event loop does not hold a thread per request.' },
      ],
      explanation: 'Non-blocking I/O removes the thread limit. CPU, pools, descriptors, and memory remain.',
    },
    {
      id: '01.3.r4',
      proofs: ['a'],
      type: 'order',
      exercise: 'order',
      prompt: 'Put the event loop steps in order for one request that needs one database query.',
      items: [
        { id: 'a', text: 'The loop calls `epoll_wait` and sleeps until a descriptor is ready.' },
        { id: 'b', text: 'The kernel reports the client socket as ready, and the loop reads the request.' },
        { id: 'c', text: 'The loop writes the query to the database socket and returns to `epoll_wait`.' },
        { id: 'd', text: 'The kernel reports the database socket as ready, and the loop reads the reply.' },
        { id: 'e', text: 'The loop runs the callback and writes the response to the client socket.' },
      ],
      explanation: 'The loop never waits on one socket. It waits only in `epoll_wait`, and it serves other requests between the query and the reply.',
    },
    {
      id: '01.3.r5',
      proofs: ['a'],
      type: 'choice',
      exercise: 'recall',
      prompt: 'Why does Node.js run `fs.readFile` on a thread pool, while it handles sockets on the event loop?',
      options: [
        { id: 'a', text: 'Linux has no readiness events for regular files. `epoll` rejects them, and a read can still wait for the disk.', correct: true, why: 'Without readiness events for files, the loop can avoid the wait only with another thread or with `io_uring`.' },
        { id: 'b', text: 'File reads need more CPU than socket reads.', correct: false, why: 'The CPU cost is similar. The problem is the wait for the device, not the CPU.' },
        { id: 'c', text: 'The thread pool makes file reads faster than a direct read.', correct: false, why: 'The read takes the same time. The pool only keeps the wait off the event loop thread.' },
        { id: 'd', text: 'Sockets are always in memory, so they never wait.', correct: false, why: 'Sockets wait for the network all the time. `epoll` tells the loop when they are ready, so the loop does not block.' },
      ],
      explanation: 'Readiness events work for sockets and pipes, not for regular files. That is why event-loop runtimes keep a thread pool for disk work.',
    },
    {
      id: '01.3.r6',
      proofs: ['d'],
      type: 'numeric',
      exercise: 'estimate',
      prompt:
        'A blocking service receives 900 requests per second at peak. Each request holds a thread for 200 ms on average. You want the pool to be at most 75% busy. How many threads does the pool need?',
      unit: 'threads',
      answer: 240,
      tolerance: { kind: 'abs', value: 10 },
      steps: [
        'Convert the time to seconds: 200 ms = 0.2 s.',
        'Little’s law: in flight = 900 × 0.2 = 180 threads on average.',
        'Add headroom for the 75% target: 180 / 0.75 = 240 threads.',
        'Then check the pool at a slow period. At 400 ms, the load needs 360 threads, so set a downstream timeout that caps the wait.',
      ],
      explanation:
        'Threads needed = arrival rate × time per request, divided by the target use. The result is a mean with headroom. A slow dependency raises the time per request, so the timeout decides the worst case.',
    },
  ],
  checklist: [
    'The design states the concurrency limit of the model: thread count for blocking, CPU and pools for non-blocking.',
    'Every pool size comes from Little’s law (rate × time per request, per process), with headroom, and is checked at p99 latency.',
    'Total connections at the maximum pod count, including deploy surge, stay below the database limit.',
    'Every downstream call has a timeout below the client timeout, so a slow dependency cannot hold threads or sockets forever.',
    'CPU capacity is planned at about 70% at peak, not at 100%.',
    'The plan says how the service rejects excess load, for example with HTTP 503, before queues grow.',
  ],
  glossary: ['blocking-io', 'non-blocking-io', 'context-switch', 'thread-per-request', 'littles-law', 'epoll', 'accept-queue'],
};
