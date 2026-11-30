import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const diagrams: Diagram[] = [
  {
    id: 'd01-process-thread',
    title: 'Two processes: what threads share',
    cols: 4,
    rows: 2,
    groups: [
      { id: 'g-pa', label: 'Process A · PID 4101', col: 0, row: 0, w: 2, h: 2 },
      { id: 'g-pb', label: 'Process B · PID 4102', col: 2, row: 0, w: 2, h: 2 },
    ],
    nodes: [
      { id: 'a-t1', kind: 'process', label: 'Thread 1', sub: 'own stack', col: 0, row: 0 },
      { id: 'a-t2', kind: 'process', label: 'Thread 2', sub: 'own stack', col: 1, row: 0 },
      { id: 'a-heap', kind: 'datastore', label: 'Heap + globals', sub: 'shared in PID', col: 0, row: 1 },
      { id: 'a-fd', kind: 'datastore', label: 'FD table', sub: 'sockets, files', col: 1, row: 1 },
      { id: 'b-t1', kind: 'process', label: 'Thread 1', sub: 'own stack', col: 2, row: 0 },
      { id: 'b-heap', kind: 'datastore', label: 'Heap + globals', sub: 'private to PID', col: 2, row: 1 },
      { id: 'b-fd', kind: 'datastore', label: 'FD table', sub: 'sockets, files', col: 3, row: 1 },
    ],
    edges: [
      { id: 'e-a1h', from: 'a-t1', to: 'a-heap', kind: 'link' },
      { id: 'e-a2h', from: 'a-t2', to: 'a-heap', kind: 'link' },
      { id: 'e-a1f', from: 'a-t1', to: 'a-fd', kind: 'link' },
      { id: 'e-a2f', from: 'a-t2', to: 'a-fd', kind: 'link' },
      { id: 'e-b1h', from: 'b-t1', to: 'b-heap', kind: 'link' },
      { id: 'e-b1f', from: 'b-t1', to: 'b-fd', kind: 'link' },
    ],
    steps: [
      {
        caption: 'Process A has two threads. Both threads read and write the same heap and use the same open sockets.',
        active: ['g-pa', 'a-t1', 'a-t2', 'a-heap', 'a-fd', 'e-a1h', 'e-a2h', 'e-a1f', 'e-a2f'],
      },
      {
        caption: 'Process B has its own address space and its own FD table. Process A cannot read the heap of B.',
        active: ['g-pb', 'b-t1', 'b-heap', 'b-fd', 'e-b1h', 'e-b1f'],
      },
      {
        caption: 'Thread 2 reads an invalid address. The kernel sends `SIGSEGV` to thread 2, and the default action ends all of process A.',
        active: ['a-t2'],
        failed: ['a-t2'],
      },
      {
        caption: 'The kernel stops every thread of process A. All its sockets close, so all its in-flight requests fail.',
        failed: ['a-t1', 'a-t2', 'a-heap', 'a-fd'],
      },
      {
        caption: 'Process B continues to serve. Its requests do not see the crash.',
        active: ['g-pb', 'b-t1', 'b-heap', 'b-fd'],
      },
    ],
  },
  {
    id: 'd01-prefork',
    title: 'Worker processes behind one port',
    cols: 4,
    rows: 3,
    groups: [{ id: 'g-vm', label: 'VM · 4 vCPU', col: 1, row: 0, w: 2, h: 3 }],
    nodes: [
      { id: 'pf-clients', kind: 'client', label: 'Clients', col: 0, row: 1 },
      { id: 'pf-primary', kind: 'process', label: 'Primary', sub: 'listens on :8080', col: 1, row: 1 },
      { id: 'pf-w1', kind: 'process', label: 'Worker 1', sub: 'own heap', col: 2, row: 0 },
      { id: 'pf-w2', kind: 'process', label: 'Worker 2', sub: 'own heap', col: 2, row: 1 },
      { id: 'pf-w3', kind: 'process', label: 'Worker 3', sub: 'own heap', col: 2, row: 2 },
      { id: 'pf-db', kind: 'datastore', label: 'PostgreSQL', col: 3, row: 1 },
    ],
    edges: [
      { id: 'pf-e-c', from: 'pf-clients', to: 'pf-primary', kind: 'sync', label: 'TCP :8080' },
      { id: 'pf-e-1', from: 'pf-primary', to: 'pf-w1', kind: 'async', label: 'pass socket' },
      { id: 'pf-e-2', from: 'pf-primary', to: 'pf-w2', kind: 'async' },
      { id: 'pf-e-3', from: 'pf-primary', to: 'pf-w3', kind: 'async' },
      { id: 'pf-e-d1', from: 'pf-w1', to: 'pf-db', kind: 'sync' },
      { id: 'pf-e-d2', from: 'pf-w2', to: 'pf-db', kind: 'sync', label: 'query' },
      { id: 'pf-e-d3', from: 'pf-w3', to: 'pf-db', kind: 'sync' },
    ],
    steps: [
      {
        caption: 'A client opens a TCP connection to port 8080. The primary process owns the listening socket.',
        active: ['pf-clients', 'pf-primary'],
        packet: 'pf-e-c',
      },
      {
        caption: 'The primary passes the new connection to the next worker in round-robin order.',
        active: ['pf-primary', 'pf-w2'],
        packet: 'pf-e-2',
      },
      {
        caption: 'Worker 2 handles the request in its own process, with its own heap and its own database connections.',
        active: ['pf-w2', 'pf-db'],
        packet: 'pf-e-d2',
      },
      {
        caption: 'Worker 2 crashes. Only the connections that worker 2 owned fail.',
        failed: ['pf-w2', 'pf-e-2'],
      },
      {
        caption: 'The primary gets an exit event and starts a new worker. Workers 1 and 3 serve all traffic during the restart.',
        active: ['pf-primary', 'pf-w1', 'pf-w3'],
      },
    ],
  },
];

export const glossary: GlossaryTerm[] = [
  {
    id: 'process',
    term: 'Process',
    definition:
      'A running program that the kernel isolates. It has its own address space, its own file descriptor table, a process ID (PID), and one or more threads.',
  },
  {
    id: 'thread',
    term: 'Thread',
    definition:
      'A unit of execution that the kernel schedules on a CPU. All threads of one process share its memory and open files. Each thread has its own stack and registers.',
  },
  {
    id: 'address-space',
    term: 'Address space',
    definition:
      'The range of virtual memory addresses that one process can use. The kernel maps these addresses to physical memory pages. Two processes cannot see each other’s pages unless they map shared memory.',
  },
  {
    id: 'vcpu',
    term: 'vCPU',
    definition:
      'A virtual CPU that a cloud provider sells. On most x86 instances, one vCPU is one hyperthread of a physical core. On AWS Graviton, one vCPU is one physical core.',
    aws: 'vCPU (EC2, ECS, Lambda)',
    gcp: 'vCPU (Compute Engine)',
    azure: 'vCPU (Virtual Machines)',
  },
  {
    id: 'resident-set-size',
    term: 'Resident set size (RSS)',
    definition:
      'The physical memory that a process uses now. RSS counts shared pages in full for every process that maps them, so a sum of RSS over processes is too high.',
  },
  {
    id: 'proportional-set-size',
    term: 'Proportional set size (PSS)',
    definition:
      'Physical memory of a process in which each shared page is divided by the number of processes that share it. The sum of PSS over processes is the real total.',
  },
  {
    id: 'copy-on-write',
    term: 'Copy-on-write',
    definition:
      'After a fork, the parent and child share the same physical pages. The kernel copies a page only when one of them writes to it.',
  },
];

export const lesson: Lesson = {
  id: '01.1',
  title: 'Processes, threads, and memory',
  minutes: 20,
  objectives: [
    'Identify which resources the threads of one process share and which resources each process keeps private.',
    'Predict the effect of a crash in a thread and in a process: what stops and which requests fail.',
    'Calculate a memory budget for a fixed number of worker processes on one host.',
  ],
  pretest: [
    {
      id: '01.1.p1',
      type: 'choice',
      exercise: 'recall',
      multiple: true,
      prompt: 'Two threads run in the same process. Which resources do they share? Select all that apply.',
      options: [
        { id: 'a', text: 'The heap and global variables', correct: true, why: 'All threads of a process use one address space. A write by one thread is visible to the other thread.' },
        { id: 'b', text: 'Open file descriptors, including sockets', correct: true, why: 'The file descriptor table belongs to the process. Any thread can read or close a socket that another thread opened.' },
        { id: 'c', text: 'The call stack', correct: false, why: 'Each thread has its own stack for its local variables and return addresses. Engineers often think that local variables are shared, but they are not.' },
        { id: 'd', text: 'The CPU registers and the program counter', correct: false, why: 'Each thread has its own registers and program counter. The kernel saves and restores them on each switch between threads.' },
        { id: 'e', text: 'The process ID that `getpid()` returns', correct: true, why: 'All threads return the same PID. Each thread also has its own thread ID, which tools such as `top -H` show.' },
      ],
      explanation: 'Threads share the memory and the open files of their process. Each thread keeps its own stack and registers.',
    },
    {
      id: '01.1.p2',
      type: 'choice',
      exercise: 'predict',
      prompt: 'A service runs as one process with 16 threads. One thread reads an invalid address in a native library and gets `SIGSEGV`. What happens?',
      options: [
        { id: 'a', text: 'Only that thread stops. The other 15 threads continue to serve.', correct: false, why: 'A fatal signal goes to the whole process. This mistake makes engineers think that a thread pool isolates crashes.' },
        { id: 'b', text: 'The whole process stops. The in-flight requests on all 16 threads fail.', correct: true, why: 'The kernel ends every thread of the process, because they share the memory that may now be corrupt.' },
        { id: 'c', text: 'The kernel restarts the failed thread and retries the request.', correct: false, why: 'The kernel never restarts threads or retries work. A supervisor, such as systemd or Kubernetes, restarts the whole process.' },
        { id: 'd', text: 'The process continues, but it marks the heap as read-only.', correct: false, why: 'No such recovery exists. The default action for `SIGSEGV` is to end the process and write a core dump if enabled.' },
      ],
      explanation: 'The crash domain is the process. When one thread gets a fatal signal, every thread of the process stops.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'At 14:02, `checkout-api` returns HTTP 500 for 9 seconds. The PostgreSQL 16 server has 180 client connections. One analytics query hit a bug in a database extension, and its server process crashed.',
    },
    {
      kind: 'artifact',
      artifact: {
        title: 'postgresql.log',
        language: 'log',
        lines: [
          '2026-11-12 14:02:07.311 UTC [1] LOG:  server process (PID 48213) was terminated by signal 11: Segmentation fault',
          '2026-11-12 14:02:07.311 UTC [1] DETAIL:  Failed process was running: SELECT region, geo_cluster(points) FROM visits ...',
          '2026-11-12 14:02:07.311 UTC [1] LOG:  terminating any other active server processes',
          '2026-11-12 14:02:07.402 UTC [1] LOG:  all server processes terminated; reinitializing',
          '2026-11-12 14:02:07.455 UTC [48990] LOG:  database system was not properly shut down; automatic recovery in progress',
          '2026-11-12 14:02:15.870 UTC [1] LOG:  database system is ready to accept connections',
        ],
      },
    },
    {
      kind: 'p',
      text: 'Only one process crashed, but all 180 connections dropped. An agent now proposes to move the API from 4 worker processes to 1 process with 4 threads "to save memory". You must predict what each design does when one unit crashes.',
    },
  ],
  segments: [
    {
      id: '01.1.s1',
      heading: 'A process is an isolated program',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:process}} is a running program. The kernel gives each process its own {{term:address-space}}, its own table of open files and sockets, and a PID. One process cannot read the memory of another process.',
        },
        {
          kind: 'p',
          text: 'Linux shows these resources in `/proc/<pid>/status`. Read the thread count and the memory fields first when you check a server process.',
        },
        {
          kind: 'artifact',
          artifact: {
            title: 'cat /proc/4101/status (excerpt)',
            language: 'text',
            lines: [
              'Name:   node',
              'State:  S (sleeping)',
              'Tgid:   4101',
              'Pid:    4101',
              'PPid:   1',
              'VmSize:  1342100 kB',
              'VmRSS:    187412 kB',
              'RssAnon:  141200 kB',
              'RssFile:   46212 kB',
              'Threads:        11',
            ],
          },
        },
        {
          kind: 'list',
          items: [
            '`Threads: 11` shows that one Node.js process has 11 threads, not one. The runtime adds threads for garbage collection and for its I/O pool.',
            '`VmSize` is the virtual memory that the process reserved. It is often much larger than the memory in use.',
            '`VmRSS` is the {{term:resident-set-size}}: the physical memory in use now. Many memory alerts use this number.',
          ],
        },
      ],
    },
    {
      id: '01.1.s2',
      heading: 'Threads share the process',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:thread}} is a unit of execution that the kernel schedules on a CPU. All threads of a process share one {{term:heap}} and one {{term:file-descriptor|file descriptor}} table. Each thread has its own {{term:call-stack|stack}} and registers.',
        },
        {
          kind: 'table',
          head: ['Resource', 'Threads in one process', 'Separate processes'],
          rows: [
            ['Heap and globals', 'Shared', 'Private (copy-on-write after fork)'],
            ['Open files and sockets', 'Shared', 'Private (a child gets copies at fork)'],
            ['Stack and registers', 'One per thread', 'One per thread'],
            ['PID', 'Same PID, own thread ID', 'Own PID'],
            ['Crash domain', 'Whole process', 'One process'],
            ['Cost to start', 'About 10–50 µs', 'About 0.1–1 ms, plus runtime start'],
          ],
        },
        { kind: 'diagram', diagramId: 'd01-process-thread', caption: 'Step through the diagram to see what one bad memory access stops.' },
        {
          kind: 'ask',
          question: 'Why does the kernel stop all threads when one thread reads an invalid address?',
          answer: 'The threads share one address space. After a bad memory access, the shared heap can be corrupt. No thread can continue safely, so the kernel ends the whole process.',
        },
      ],
    },
    {
      id: '01.1.s3',
      heading: 'What one crash stops',
      blocks: [
        {
          kind: 'p',
          text: 'Two kinds of failure exist. A fatal signal is an OS-level failure, and it always stops the whole process. A language exception is a runtime-level failure, and its effect depends on the runtime.',
        },
        {
          kind: 'table',
          head: ['Failure', 'What stops'],
          rows: [
            ['`SIGSEGV`, `SIGABRT`, `SIGKILL` from the OOM killer', 'The whole process, in every runtime'],
            ['Uncaught exception in the Node.js main thread', 'The whole process (default behavior)'],
            ['Uncaught exception in a Java thread', 'Only that thread. Shared state can stay half-updated.'],
            ['Unrecovered panic in any Go goroutine', 'The whole process'],
            ['Go `fatal error: concurrent map writes`', 'The whole process. `recover()` cannot catch it.'],
          ],
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'A thread pool does not isolate crashes. If a design says "a bad request only kills its thread", ask which runtime and which failure the author means.',
        },
      ],
    },
    {
      id: '01.1.s4',
      heading: 'Worker processes: isolation for memory',
      blocks: [
        {
          kind: 'p',
          text: 'Many servers run several worker processes on one host. Examples are Node.js `cluster`, PM2, gunicorn workers, and nginx workers. A crash stops one worker, and the other workers continue to serve.',
        },
        { kind: 'diagram', diagramId: 'd01-prefork', caption: 'Node.js cluster on Linux: the primary accepts connections and passes them to workers in round-robin order.' },
        {
          kind: 'p',
          text: 'The cost is memory. Each worker loads its own copy of the runtime, the code, and every in-memory cache. Each worker also opens its own database connections, so 8 workers with a pool of 10 open 80 connections.',
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'Separate processes can still fail together. PostgreSQL runs one process per connection, but all processes map one shared memory segment. When one process crashes, the postmaster resets every process because the shared memory may be corrupt.',
        },
      ],
    },
    {
      id: '01.1.s5',
      heading: 'Count memory correctly',
      blocks: [
        {
          kind: 'p',
          text: 'After a fork, the child shares the physical pages of the parent through {{term:copy-on-write}}. The kernel copies a page only when one process writes to it. So shared code pages appear in the RSS of every worker.',
        },
        {
          kind: 'p',
          text: 'A sum of RSS over workers counts each shared page many times. Use the {{term:proportional-set-size}} from `/proc/<pid>/smaps_rollup` to get the real total. For capacity plans, use the private memory of one worker at peak.',
        },
        {
          kind: 'notice',
          level: 'note',
          text: 'Node.js `cluster` starts each worker as a new `node` process, not as a copy of the primary. The workers share only file-backed pages, such as the `node` binary and its libraries.',
        },
        {
          kind: 'artifact',
          artifact: {
            title: 'grep -E "^(Rss|Pss|Private_Clean|Private_Dirty):" /proc/4102/smaps_rollup',
            language: 'text',
            lines: ['Rss:              412300 kB', 'Pss:              371950 kB', 'Private_Clean:      1820 kB', 'Private_Dirty:    352400 kB'],
          },
        },
        {
          kind: 'ask',
          question: 'Four Node.js workers each show an RSS of 400 MiB. Is the total memory use 1.6 GiB?',
          answer: 'It is close, but slightly lower. Most of a V8 heap is private dirty memory, so it does not share pages. Only the binary and shared libraries are shared, and they are small compared with the heap.',
        },
        {
          kind: 'notice',
          level: 'note',
          text: 'The {{term:vcpu}} count of a cloud instance sets the CPU budget. On most x86 instances, one vCPU is one hyperthread. On AWS Graviton, one vCPU is one physical core.',
        },
      ],
    },
  ],
  worked: {
    title: 'Size workers and predict the blast radius',
    problem: [
      {
        kind: 'p',
        text: 'A Node.js API runs on a VM with 4 vCPU and 8 GiB of RAM. It runs one worker process per vCPU. Each worker uses 700 MiB of private memory at peak. The OS and agents use 1 GiB.',
      },
      {
        kind: 'p',
        text: 'At peak, 400 requests are in flight, spread evenly over the workers. A new worker needs 2 seconds to start. Check the memory budget and predict the effect of one crash.',
      },
    ],
    steps: [
      { text: 'Add the peak memory: 4 workers × 700 MiB = 2,800 MiB. Add the OS: 2,800 + 1,024 = 3,824 MiB. This is below 8,192 MiB, so 4,368 MiB of headroom remains.', fade: 0 },
      { text: 'Find the in-flight requests per worker: 400 / 4 = 100 requests. One worker crash fails these 100 requests.', fade: 1 },
      { text: 'Find the capacity during the restart: 3 of 4 workers remain, so 75% of capacity serves all traffic for about 2 seconds.', fade: 1 },
      { text: 'Compare the agent design: 1 process with 4 threads. A fatal signal stops the whole process, so all 400 requests fail, and capacity is 0% during the restart.', fade: 2 },
      { text: 'Check the memory gain of the agent design. Each thread still needs its own working memory per request. The gain is mainly the duplicate runtime and code, about 50–100 MiB per removed worker.', fade: 0 },
    ],
    result: 'Keep 4 worker processes. The memory budget fits with 4.3 GiB of headroom. One crash fails 25% of in-flight requests, not 100%.',
  },
  failureModes: [
    {
      title: 'One crash resets a shared-memory server',
      symptom: 'All database connections drop at the same moment, though only one query failed. Every client sees errors for the length of crash recovery, often 5–30 seconds.',
      signals:
        'PostgreSQL logs `server process (PID 48213) was terminated by signal 11` and then `terminating any other active server processes`. Clients get `WARNING: terminating connection because of crash of another server process`, and then the connection closes. New connections fail with `FATAL: the database system is in recovery mode` until recovery ends.',
      fix: 'Find the crashing extension or query and disable it. Make clients retry a failed connection with backoff. Keep analytics queries on a replica, so a crash there does not reset the primary.',
    },
    {
      title: 'In-process cache multiplies with the worker count',
      symptom: 'Memory use grows when the team adds workers, and the cache hit ratio drops. Each worker fills its own copy of the same 300 MiB cache.',
      signals:
        'Container memory increases by about 300 MiB per added worker. The cache hit ratio per worker is lower than expected, because each worker warms only its own copy.',
      fix: 'Keep the per-process cache small and bounded, or move shared data to a shared cache such as Redis. Include cache size × worker count in the memory budget.',
    },
    {
      title: 'Data race in shared memory between threads',
      symptom: 'A multi-threaded service crashes or returns wrong data under load, but never in tests. In Go, the crash stops all requests on the instance.',
      signals:
        'A Go service logs `fatal error: concurrent map writes` with a goroutine dump. A Java service shows corrupt counters or a `ConcurrentModificationException` under load.',
      fix: 'Protect shared mutable data with a lock, or use a concurrent data structure. Run tests with the race detector, for example `go test -race`.',
    },
  ],
  drill: {
    id: '01.1.d',
    proofs: ['b'],
    type: 'defect',
    exercise: 'defect',
    prompt: 'An agent wrote this entry point for a Node.js API. It runs in a Kubernetes pod with a limit of 2 CPU and 2 GiB of memory, on nodes with 48 cores. Each worker uses about 250 MiB. Find the defects.',
    artifact: {
      title: 'src/server.ts',
      language: 'ts',
      lines: [
        "import cluster from 'node:cluster';",
        "import os from 'node:os';",
        "import { createApp, type Session } from './app';",
        '',
        '// One worker per CPU core for maximum throughput.',
        'const WORKERS = os.cpus().length;',
        '',
        'if (cluster.isPrimary) {',
        '  for (let i = 0; i < WORKERS; i++) cluster.fork();',
        '',
        "  cluster.on('exit', (worker, code, signal) => {",
        '    console.error(`worker ${worker.process.pid} died (${signal ?? code})`);',
        '    cluster.fork(); // keep capacity',
        '  });',
        '} else {',
        '  // Session store for logged-in users.',
        '  const sessions = new Map<string, Session>();',
        '  createApp({ sessions }).listen(8080);',
        '}',
      ],
    },
    defects: [
      {
        lines: [6],
        title: 'Worker count comes from the host, not from the pod limit',
        why: '`os.cpus()` returns the 48 cores of the node, not the 2-CPU limit. The primary forks 48 workers × 250 MiB = about 12 GiB in a 2 GiB pod, so the kernel kills the container for memory at start.',
        fix: 'Read the worker count from configuration, for example `WORKERS=2`, and set it to the CPU limit of the pod.',
      },
      {
        lines: [17],
        title: 'Session state lives in one worker',
        why: 'Each worker has its own heap, so each worker has its own `Map`. The primary gives each new connection to the next worker. The next connection of a user often reaches a worker without the session, so users are logged out at random.',
        fix: 'Store sessions in a shared store, such as Redis, or use signed stateless tokens.',
      },
      {
        lines: [13],
        title: 'Restart without backoff',
        why: 'If a worker crashes at start, for example from a bad config value, the primary forks again at once. This makes a tight crash loop that uses CPU and fills the logs. Kubernetes never sees a failure, because the primary stays alive.',
        fix: 'Add a restart delay with exponential backoff. Stop and exit after N crashes in a time window, so Kubernetes reports the failure.',
      },
    ],
    decoys: [
      { lines: [18], why: 'Every worker calls `listen(8080)`, but no port conflict occurs. In cluster mode, the primary owns the port and passes connections to the workers.' },
      { lines: [9], why: 'Forking in a loop at start is the normal cluster pattern. The defect is the count, not the loop.' },
    ],
    explanation: 'Worker processes isolate crashes but duplicate memory and state. Check where the worker count comes from, where the shared state lives, and how restarts behave.',
  },
  retrieval: [
    {
      id: '01.1.r1',
      proofs: ['a'],
      type: 'match',
      exercise: 'label',
      diagramId: 'd01-process-thread',
      prompt: 'Match each resource in the diagram to how it is shared.',
      pairs: [
        { id: 'a', left: 'Stack of thread 1 in process A', right: 'Used by one thread only' },
        { id: 'b', left: 'Heap + globals of process A', right: 'Objects that all threads of process A read and write' },
        { id: 'c', left: 'FD table of process A', right: 'Open sockets that any thread of process A can use' },
        { id: 'd', left: 'Heap + globals of process B', right: 'Not reachable from process A' },
      ],
      explanation: 'Threads share the heap and the open files of their process. Each thread has its own stack. One process cannot read the memory of another process.',
    },
    {
      id: '01.1.r2',
      proofs: ['d'],
      type: 'numeric',
      exercise: 'estimate',
      prompt: 'A VM has 16 GiB of RAM. The OS and agents use 1.5 GiB. Each worker process uses 600 MiB of private memory at peak. You keep 2 GiB free as headroom. How many workers fit?',
      unit: 'workers',
      answer: 21,
      tolerance: { kind: 'abs', value: 0 },
      steps: [
        'Convert to MiB: 16 GiB = 16,384 MiB. The OS uses 1,536 MiB and the headroom is 2,048 MiB.',
        'Memory for workers: 16,384 − 1,536 − 2,048 = 12,800 MiB.',
        'Workers: 12,800 / 600 = 21.3. Round down, because 22 workers need 13,200 MiB. So 21 workers fit.',
        'Then check the CPU: 21 workers only help if the VM has enough vCPU for them.',
      ],
      explanation: 'Use private memory at peak, not the sum of RSS. Subtract the OS and a fixed headroom before you divide.',
    },
    {
      id: '01.1.r3',
      proofs: ['a'],
      type: 'choice',
      exercise: 'predict',
      prompt: 'One PostgreSQL 16 server process crashes with signal 11 while it runs a query. The server has 150 open client connections. What do the other 149 clients see?',
      options: [
        { id: 'a', text: 'Nothing. Each connection has its own process, so the crash is isolated.', correct: false, why: 'This mistake ignores the shared memory segment. The postmaster cannot trust shared memory after a crash, so it resets all processes.' },
        { id: 'b', text: 'Their connections are closed. The server runs crash recovery and then accepts connections again.', correct: true, why: 'The postmaster stops all server processes, reinitializes shared memory, and replays the WAL. Clients must reconnect.' },
        { id: 'c', text: 'Their current transactions commit, and the connections stay open.', correct: false, why: 'In-flight transactions roll back, and the connections close. Assuming a commit causes silent data loss in client logic.' },
        { id: 'd', text: 'Only clients that used the same table lose their connection.', correct: false, why: 'The reset is for the whole server. Tables do not limit the blast radius of a process crash.' },
      ],
      explanation: 'Separate processes isolate crashes only when they do not share memory. PostgreSQL processes share one memory segment, so one crash resets them all.',
    },
    {
      id: '01.1.r4',
      proofs: ['b'],
      type: 'choice',
      exercise: 'review',
      prompt: 'An agent adds an in-process LRU cache of 500 MiB to a service that runs 6 worker processes per VM. The VM has 4 GiB free. What is the main problem?',
      options: [
        { id: 'a', text: 'Each worker holds its own 500 MiB copy, so the cache needs 3 GiB, and each copy has a lower hit ratio.', correct: true, why: 'Workers do not share heaps. Memory multiplies by the worker count, and each copy warms on its own traffic share.' },
        { id: 'b', text: 'The workers race on the cache and corrupt it.', correct: false, why: 'Separate processes cannot race on a heap they do not share. Races happen between threads of one process.' },
        { id: 'c', text: 'The cache is shared, so a crash of one worker empties it for all.', correct: false, why: 'There is no shared copy. This mistake assumes that processes share memory like threads do.' },
        { id: 'd', text: 'No problem. Copy-on-write shares the cache pages between workers.', correct: false, why: 'Copy-on-write shares only pages that nobody writes after the fork. A cache fills after start, so its pages are private.' },
      ],
      explanation: 'Per-process memory multiplies with the worker count. Budget cache size × workers, or move shared data to a shared cache.',
    },
    {
      id: '01.1.r5',
      proofs: ['a'],
      type: 'choice',
      exercise: 'recall',
      prompt: 'Why is a sum of RSS over 8 worker processes higher than the real memory use?',
      options: [
        { id: 'a', text: 'RSS counts shared pages, such as code and libraries, in full for each process.', correct: true, why: 'Each process that maps a shared page counts it. PSS divides each shared page by the number of sharers.' },
        { id: 'b', text: 'RSS includes memory that is reserved but not used.', correct: false, why: 'That is `VmSize`, the virtual size. RSS counts only pages in physical memory.' },
        { id: 'c', text: 'RSS includes swap.', correct: false, why: 'Swapped pages are not resident, so RSS does not count them.' },
        { id: 'd', text: 'RSS counts the kernel page cache of the host.', correct: false, why: 'RSS counts the pages that the process maps. It does not include the general page cache of the host.' },
      ],
      explanation: 'Use PSS from `smaps_rollup` for a real total, and private memory at peak for a capacity plan.',
    },
  ],
  checklist: [
    'The worker count comes from the CPU limit of the container or VM, not from the host core count.',
    'Per-process state (sessions, caches, rate-limit counters) is in a shared store, or the design accepts it as per-worker.',
    'The memory budget holds: workers × peak private memory + OS + headroom is below the memory limit.',
    'The design states the crash blast radius: which in-flight work one crash loses, and what restarts the process with backoff.',
    'Mutable data that threads share has a lock or a thread-safe structure.',
    'Database connections per host = workers × pool size, and the total fits the database limit.',
  ],
  glossary: ['process', 'thread', 'address-space', 'vcpu', 'resident-set-size', 'proportional-set-size', 'copy-on-write'],
};
