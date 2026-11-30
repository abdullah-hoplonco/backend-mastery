import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'cgroup-v2',
    term: 'cgroup v2',
    definition:
      'The unified cgroup hierarchy, the default on current Linux distributions. Each group has files such as `cpu.max`, `memory.max`, and `pids.max` in `/sys/fs/cgroup/`. The older cgroup v1 is in maintenance mode.',
  },
  {
    id: 'cpu-max',
    term: 'cpu.max',
    definition:
      'The cgroup v2 file that sets a CPU cap as "quota period" in microseconds. `50000 100000` means 50 ms of CPU time in each 100 ms, which is 0.5 CPU.',
  },
  {
    id: 'cfs-quota',
    term: 'CFS quota',
    definition:
      'The CPU time that a cgroup can use in one period, summed over all its threads. The name comes from the CFS scheduler; the control and its metric names stayed after Linux 6.6 moved to EEVDF.',
  },
  {
    id: 'cfs-period',
    term: 'CFS period',
    definition:
      'The window in which the kernel counts the quota of a cgroup. The default is 100 ms. At the start of each period, the quota refills.',
  },
  {
    id: 'cpu-throttling',
    term: 'CPU throttling',
    definition:
      'The kernel stops all threads of a cgroup when it has used its quota for the current period. They wait until the next period, even if the host CPUs are idle.',
  },
  {
    id: 'cpu-weight',
    term: 'CPU weight',
    definition:
      'A relative share of CPU time under contention (`cpu.weight`, called CPU shares in cgroup v1). It never stops a process when idle CPU exists.',
  },
  {
    id: 'memory-max',
    term: 'memory.max',
    definition:
      'The hard memory limit of a cgroup in cgroup v2. When reclaim cannot keep the charge under it, the kernel OOM killer stops a process in the group.',
    aws: 'ECS task or container `memory`',
  },
  {
    id: 'memory-high',
    term: 'memory.high',
    definition:
      'A soft memory limit in cgroup v2. Above it, the kernel slows the group and reclaims memory hard, but it does not kill a process.',
  },
  {
    id: 'memory-events',
    term: 'memory.events',
    definition:
      'A cgroup v2 file with counters such as `high`, `max`, `oom`, and `oom_kill`. A rise in `oom_kill` proves that the kernel killed a process for the memory limit.',
  },
  {
    id: 'cgroup-oom-kill',
    term: 'cgroup OOM kill',
    definition:
      'A SIGKILL from the kernel to a process inside a cgroup that reached `memory.max`. No shutdown code runs. Other processes on the host are not affected.',
  },
  {
    id: 'exit-code-137',
    term: 'Exit code 137',
    definition:
      'The exit status 128 + 9: the process ended by SIGKILL. It can be an OOM kill or a SIGKILL after a stop timeout, so check the OOM counters to tell them apart.',
  },
  {
    id: 'memory-working-set',
    term: 'Memory working set',
    definition:
      'Memory usage of a container minus the inactive file cache that the kernel can reclaim. It is the value to compare with the limit. Prometheus name: `container_memory_working_set_bytes`.',
  },
  {
    id: 'heap-limit',
    term: 'Heap limit',
    definition:
      'The maximum heap size of a managed runtime, such as `--max-old-space-size` for Node.js. It is a setting of the runtime, not a kernel limit.',
  },
  {
    id: 'max-ram-percentage',
    term: 'MaxRAMPercentage',
    definition:
      'The JVM option that sets the maximum heap as a share of the container memory limit. The default is 25%, which leaves most of the container memory unused.',
  },
  {
    id: 'gomemlimit',
    term: 'GOMEMLIMIT',
    definition:
      'A soft memory limit for the Go runtime (Go 1.19 and later). The garbage collector runs more often near it. Go does not set it from the container limit, so you must set it.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd15-4-cfs-timeline',
    title: 'A 120 ms request under a 0.5 CPU quota',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'req', kind: 'client', label: 'report request', sub: '120 ms of CPU', col: 0, row: 0 },
      { id: 'p1', kind: 'process', label: '0–100 ms', sub: 'run 50, wait 50', col: 1, row: 0 },
      { id: 'p2', kind: 'process', label: '100–200 ms', sub: 'run 50, wait 50', col: 2, row: 0 },
      { id: 'p3', kind: 'process', label: '200–220 ms', sub: 'run 20, done', col: 3, row: 0 },
      { id: 'q', kind: 'note', label: 'cpu.max', sub: '50000 100000', col: 0, row: 1 },
      { id: 'tot', kind: 'note', label: 'wall time', sub: '220 ms', col: 3, row: 1 },
    ],
    edges: [
      { id: 'e0', from: 'req', to: 'p1', kind: 'sync', label: 'start' },
      { id: 'e1', from: 'p1', to: 'p2', kind: 'sync', label: 'throttled' },
      { id: 'e2', from: 'p2', to: 'p3', kind: 'sync', label: 'throttled' },
      { id: 'e3', from: 'p3', to: 'tot', kind: 'link' },
    ],
    steps: [
      {
        caption: 'The task has 0.5 vCPU: `cpu.max` is `50000 100000`. The request needs 120 ms of CPU on one thread, and nothing else runs.',
        active: ['req', 'q'],
      },
      {
        caption: 'Period 1: the thread runs 50 ms and uses all of the quota. The kernel stops it for the other 50 ms of the period.',
        active: ['p1', 'e0'],
        failed: ['p1'],
        packet: 'e0',
      },
      {
        caption: 'Period 2: the quota refills. The thread runs 50 ms more, then waits again.',
        active: ['p2', 'e1'],
        failed: ['p2'],
        packet: 'e1',
      },
      {
        caption: 'Period 3: the last 20 ms of CPU work finishes. The wall time is 220 ms, not 120 ms.',
        active: ['p3', 'tot', 'e2', 'e3'],
        packet: 'e2',
      },
      {
        caption: 'With four busy threads, the quota of 50 ms is gone after 12.5 ms of wall time. Then every thread waits 87.5 ms.',
        active: ['p1', 'q'],
        failed: ['p1'],
      },
    ],
  },
  {
    id: 'd15-4-memory-accounting',
    title: 'What the memory limit counts',
    cols: 3,
    rows: 5,
    nodes: [
      { id: 'heap', kind: 'note', label: 'V8 heap', sub: 'JS objects', col: 0, row: 0 },
      { id: 'off', kind: 'note', label: 'off-heap', sub: 'Buffers, native', col: 0, row: 1 },
      { id: 'stk', kind: 'note', label: 'thread stacks', sub: 'libuv, GC threads', col: 0, row: 2 },
      { id: 'pc', kind: 'note', label: 'page cache', sub: 'part reclaimable', col: 0, row: 3 },
      { id: 'tmp', kind: 'note', label: 'tmpfs files', sub: 'not reclaimable', col: 0, row: 4 },
      { id: 'lim', kind: 'note', label: 'memory.max', sub: '1024 MiB', col: 1, row: 2 },
      { id: 'proc', kind: 'process', label: 'node process', sub: 'SIGKILL, 137', col: 2, row: 2 },
    ],
    edges: [
      { id: 'c1', from: 'heap', to: 'lim', kind: 'link' },
      { id: 'c2', from: 'off', to: 'lim', kind: 'link' },
      { id: 'c3', from: 'stk', to: 'lim', kind: 'link' },
      { id: 'c4', from: 'pc', to: 'lim', kind: 'link' },
      { id: 'c5', from: 'tmp', to: 'lim', kind: 'link' },
      { id: 'kill', from: 'lim', to: 'proc', kind: 'async', label: 'oom_kill' },
    ],
    groups: [{ id: 'g-charge', label: 'cgroup charge', col: 0, row: 0, w: 1, h: 5 }],
    failures: ['proc', 'kill'],
  },
  {
    id: 'd15-4-heap-budget',
    title: 'Heap budget inside a 1 GiB limit',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'h', kind: 'note', label: 'heap 700 MiB', sub: 'max-old-space', col: 0, row: 0 },
      { id: 'o', kind: 'note', label: 'off-heap 200', sub: 'buffers, stacks', col: 1, row: 0 },
      { id: 'r', kind: 'note', label: 'headroom 124', sub: 'spikes, cache', col: 2, row: 0 },
      { id: 'lim', kind: 'note', label: 'limit 1024 MiB', sub: 'memory.max', col: 3, row: 0 },
      { id: 'bad', kind: 'process', label: 'agent heap', sub: '1536 MiB', col: 0, row: 1 },
    ],
    edges: [
      { id: 'e-bad', from: 'bad', to: 'lim', kind: 'sync', label: 'grows past' },
    ],
    groups: [{ id: 'g-budget', label: 'memory.max budget', col: 0, row: 0, w: 3, h: 1 }],
    failures: ['bad', 'e-bad'],
  },
];

export const lesson: Lesson = {
  id: '15.4',
  title: 'CPU and memory limits',
  minutes: 25,
  objectives: [
    'Predict CPU throttling from the CFS quota, and find a runtime heap size larger than the container memory limit.',
    'Calculate the minimum wall time of a CPU-bound request under a CPU quota.',
    'Diagnose an OOM kill and CPU throttling from exit codes and cgroup metrics, and select the first mitigation.',
  ],
  pretest: [
    {
      id: '15.4.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A container has a CPU limit of 0.5 CPU. The host has 16 idle CPUs. One request needs 120 ms of CPU time on one thread. What is its minimum wall time?',
      options: [
        {
          id: 'a',
          text: 'About 220 ms.',
          correct: true,
          why: 'The quota is 50 ms per 100 ms period. The thread runs 50 ms, waits 50 ms, runs 50 ms, waits 50 ms, then runs 20 ms.',
        },
        {
          id: 'b',
          text: 'About 120 ms, because the host has idle CPUs.',
          correct: false,
          why: 'A quota is a hard cap. The kernel stops the cgroup when its quota is used, even when the host is idle.',
        },
        {
          id: 'c',
          text: 'About 240 ms, because 0.5 CPU halves the speed.',
          correct: false,
          why: 'The thread runs at full speed while it has quota. Only the last part of the work, 20 ms, fits in a period with no wait.',
        },
      ],
      explanation:
        'A CPU limit is not a slower CPU. It is full speed with forced pauses, and the pauses land inside requests.',
    },
    {
      id: '15.4.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A container has a memory limit of 1024 MiB. The service starts Node.js with `--max-old-space-size=1536`. Load grows the heap slowly. What happens?',
      options: [
        {
          id: 'a',
          text: 'The kernel kills the process with SIGKILL before the heap reaches 1536 MiB. The exit code is 137.',
          correct: true,
          why: 'V8 thinks it may grow to 1.5 GiB, so it does not collect hard near 1 GiB. The cgroup reaches its limit first.',
        },
        {
          id: 'b',
          text: 'Node.js throws `JavaScript heap out of memory` at 1536 MiB.',
          correct: false,
          why: 'That error needs the heap to reach its own limit. The container limit is lower, so the kernel acts first.',
        },
        {
          id: 'c',
          text: 'V8 reads the container limit and stops the heap at 1024 MiB.',
          correct: false,
          why: 'An explicit flag overrides any default sizing. V8 trusts the flag.',
        },
      ],
      explanation:
        'A heap flag is a promise from the runtime, not a kernel limit. Set it below the container limit, with room for off-heap memory.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'The `pricing` service runs on Fargate with 0.5 vCPU and 1 GiB per task. After an agent change, p99 latency goes from 80 ms to 900 ms. Average CPU is only 40% of the limit, so the agent says CPU is not the cause.',
    },
    {
      kind: 'p',
      text: 'Each task also restarts about every 3 hours with exit code 137. The task definition sets `NODE_OPTIONS=--max-old-space-size=1536`. You must find both causes and select the first mitigation.',
    },
  ],
  segments: [
    {
      id: '15.4.s1',
      heading: 'CPU quota and period',
      blocks: [
        {
          kind: 'p',
          text: '{{term:cgroup-v2|cgroup v2}} sets a CPU cap in {{term:cpu-max|cpu.max}} as "quota period". A limit of 0.5 CPU is `50000 100000`: a {{term:cfs-quota|CFS quota}} of 50 ms in each {{term:cfs-period|CFS period}} of 100 ms. The quota counts the CPU time of all threads of the cgroup together.',
        },
        {
          kind: 'p',
          text: 'When the cgroup has used its quota, the kernel stops all its threads until the next period. This is {{term:cpu-throttling|CPU throttling}}. An average CPU graph hides it, because the average includes the idle periods.',
        },
        { kind: 'diagram', diagramId: 'd15-4-cfs-timeline', caption: 'Step through three periods, then see the effect of four parallel threads.' },
        {
          kind: 'ask',
          question: 'Average CPU is 40% of the limit, and p99 is 900 ms. How can both be true?',
          answer:
            'Requests arrive in bursts. In a burst, the main thread, the GC threads, and the libuv pool use the quota early in the period. Then every request in flight waits up to the end of the period. Between bursts the CPU is idle, so the average stays low.',
        },
      ],
    },
    {
      id: '15.4.s2',
      heading: 'Weight and cap; the host CPU count',
      blocks: [
        {
          kind: 'table',
          head: ['Control', 'File', 'When it acts', 'On an idle host'],
          rows: [
            ['CPU cap (quota)', '`cpu.max`', 'Every period, when the quota is used', 'The process still waits'],
            ['{{term:cpu-weight|CPU weight}}', '`cpu.weight`', 'Only when CPUs are busy', 'The process uses idle CPU'],
            ['ECS container `cpu`', 'maps to `cpu.weight`', 'Under contention on the host', 'No cap'],
            ['ECS task `cpu` (Fargate)', 'maps to `cpu.max`', 'Always', 'Hard cap'],
          ],
        },
        {
          kind: 'p',
          text: 'In Node.js, `os.cpus().length` reports the CPUs that the kernel shows, not the quota. A service that starts one worker per CPU on a host with 64 CPUs and a 2 CPU limit starts 64 workers. They use the quota in a few milliseconds and throttle.',
        },
        {
          kind: 'p',
          text: 'Some runtimes read the cgroup limit. The JVM does it since JDK 10, and Go sets `GOMAXPROCS` from it since Go 1.25. For Node.js, set worker and pool sizes from the limit yourself, and keep `UV_THREADPOOL_SIZE` small.',
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'More threads under a fixed quota do not add CPU. They use the same quota faster and add queueing, as lesson 01.5 shows for the event loop. Size pools to the limit.',
        },
      ],
    },
    {
      id: '15.4.s3',
      heading: 'Memory limit and the cgroup OOM kill',
      blocks: [
        {
          kind: 'p',
          text: '{{term:memory-max|memory.max}} is the hard limit. The charge includes the heap, off-heap buffers, thread stacks, page cache, and files in `tmpfs`. The soft limit {{term:memory-high|memory.high}} is different: above it, the kernel slows the group and reclaims, but kills nothing.',
        },
        {
          kind: 'p',
          text: 'At `memory.max`, the kernel reclaims page cache first. If that fails, the {{term:oom-killer|OOM killer}} sends SIGKILL to a process inside the cgroup. This is a {{term:cgroup-oom-kill|cgroup OOM kill}}: no shutdown code runs, and the result is {{term:exit-code-137|exit code 137}}.',
        },
        { kind: 'diagram', diagramId: 'd15-4-memory-accounting', caption: 'Everything in the group counts toward one limit.' },
        {
          kind: 'p',
          text: '{{term:memory-events|memory.events}} counts the kills in `oom_kill`. ECS reports `OutOfMemoryError: Container killed due to memory usage`. With no limit at all, the host OOM killer from lesson 02.5 can stop a different service on the host. For alerts, compare the {{term:memory-working-set|memory working set}} with the limit, not the total usage.',
        },
      ],
    },
    {
      id: '15.4.s4',
      heading: 'Runtime heap against the limit',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:heap-limit|heap limit}} is a promise from the runtime, not a kernel limit. `--max-old-space-size=1536` lets the Node.js heap grow to 1.5 GiB in a 1 GiB container. The garbage collector does not work hard near 1 GiB, so the kernel kills the process first.',
        },
        { kind: 'diagram', diagramId: 'd15-4-heap-budget', caption: 'A heap of about 70% of the limit leaves room for off-heap memory.' },
        {
          kind: 'table',
          head: ['Runtime', 'Default from the container limit', 'What to set'],
          rows: [
            ['Node.js', 'The default depends on the version and the memory that it detects; an explicit flag always wins', '`--max-old-space-size` at about 60–75% of the limit'],
            ['JVM (JDK 10+)', 'Heap = 25% of the limit ({{term:max-ram-percentage|MaxRAMPercentage}})', '`-XX:MaxRAMPercentage=70`'],
            ['Go 1.19+', 'No limit is set', '{{term:gomemlimit|GOMEMLIMIT}} at about 80–90% of the limit'],
          ],
        },
        {
          kind: 'ask',
          question: 'Why not set the heap to 95% of the limit?',
          answer:
            'Off-heap memory also counts: Buffers, native modules, thread stacks, and code. With 5% left, a burst of large Buffers reaches the limit while the heap is still under its own limit. The kernel then kills the process.',
        },
      ],
    },
  ],
  worked: {
    title: 'Find the causes in pricing and select the first mitigation',
    problem: [
      {
        kind: 'metric',
        chart: {
          title: 'pricing: CPU usage and throttled periods, per task',
          unit: '%',
          x: ['09:00', '09:30', '10:00', '10:30', '11:00'],
          series: [
            { label: 'CPU usage, % of limit (avg)', points: [31, 33, 40, 41, 39] },
            { label: 'throttled periods, % of periods', points: [2, 3, 35, 37, 34] },
          ],
          threshold: { value: 25, label: 'throttle alert' },
        },
      },
      {
        kind: 'artifact',
        artifact: {
          title: 'ECS task definition (revision 42, deployed 09:50) and stopped task',
          language: 'json',
          lines: [
            '"cpu": "512", "memory": "1024",',
            '"environment": [',
            '  { "name": "NODE_OPTIONS", "value": "--max-old-space-size=1536" },',
            '  { "name": "UV_THREADPOOL_SIZE", "value": "64" }',
            '],',
            '// src/main.ts: cluster.fork() once per os.cpus().length (returns 2 here)',
            '// stoppedReason: "OutOfMemoryError: Container killed due to memory usage", exitCode: 137',
          ],
        },
      },
    ],
    steps: [
      {
        text: 'Read the panels: throttled periods rose from 3% to 35% at 10:00, while average CPU stayed near 40%. The average hides bursts that use the quota early in each period.',
        fade: 0,
      },
      {
        text: 'Calculate the floor: a report request needs 120 ms of CPU. At 0.5 CPU it takes at least 220 ms, and more when other requests share the quota.',
        fade: 1,
      },
      {
        text: 'Find the agent change in revision 42: `UV_THREADPOOL_SIZE=64` and two cluster workers. Many threads now share 50 ms of quota per period.',
        fade: 0,
      },
      {
        text: 'Read the restarts: the stopped reason is an OOM kill with exit code 137. Two workers each may grow a heap to 1536 MiB inside one 1024 MiB task.',
        fade: 1,
      },
      {
        text: 'First mitigation: deploy revision 41, the last good task definition. If revision 41 is unknown, increase the task to 1 vCPU and 2 GiB.',
        fade: 2,
      },
      {
        text: 'Reject "restart all tasks": it resets memory for about 3 hours and does not change the throttling at all.',
        fade: 2,
      },
      {
        text: 'Root-cause fix: one worker, `UV_THREADPOOL_SIZE` at 4, heap at 700 MiB, and alerts on the throttled ratio and on OOM kills.',
        fade: 0,
      },
    ],
    result:
      'Two agent settings cause the two symptoms. Thread count against the quota causes the p99. Heap size against the limit causes the restarts. The rollback stops both, and the fix sizes each value from the cgroup limits.',
  },
  failureModes: [
    {
      title: 'CPU throttling',
      symptom: 'p99 latency rises sharply while average CPU looks normal.',
      signals:
        'p99 rises in steps of about 100 ms, the period. `rate(container_cpu_cfs_throttled_periods_total[5m]) / rate(container_cpu_cfs_periods_total[5m])` is above 0.25. `cpu.stat` shows `nr_throttled` growing fast.',
      fix: 'Increase the CPU limit, or decrease the parallel threads and workers to match the limit. Then alert on the throttled ratio.',
    },
    {
      title: 'OOM kill loop',
      symptom: 'Tasks restart every few hours, and requests in flight fail at each restart.',
      signals:
        'Exit code 137. `oom_kill` in `memory.events` increases. Memory grows to the limit and drops at each restart. The log has no shutdown line.',
      fix: 'Set the heap to about 70% of the limit. Then find the leak with the heap snapshot method from lesson 01.6. Note: 137 alone also matches a SIGKILL after a stop timeout, so check the OOM counter.',
    },
    {
      title: 'The wrong memory metric',
      symptom: 'A memory alert fires at 95% for hours, and no OOM kill happens.',
      signals:
        '`container_memory_usage_bytes` is near the limit, but `container_memory_working_set_bytes` is at 55%. The difference is page cache from log files and uploads, which the kernel can reclaim.',
      fix: 'Alert on the working set against the limit, and on `oom_kill` events. Keep the usage panel for context only.',
    },
  ],
  drill: {
    id: '15.4.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt:
      'An agent changed the `quotes` service to use all CPUs and give Node.js more memory. Since the change, average CPU is 38% of the limit. Throttled periods are 41%, and p99 went from 95 ms to 610 ms. Mark every line with a defect.',
    artifact: {
      title: 'quotes: taskdef.json (Fargate) and src/main.ts',
      language: 'json',
      lines: [
        '{',
        '  "family": "quotes",',
        '  "requiresCompatibilities": ["FARGATE"],',
        '  "cpu": "512",',
        '  "memory": "1024",',
        '  "containerDefinitions": [{',
        '    "name": "quotes",',
        '    "image": "123456789012.dkr.ecr.eu-west-1.amazonaws.com/quotes@sha256:0d7e…",',
        '    "memoryReservation": 768,',
        '    "environment": [',
        '      { "name": "NODE_OPTIONS", "value": "--max-old-space-size=1536" },',
        '      { "name": "UV_THREADPOOL_SIZE", "value": "64" }',
        '    ],',
        '    "stopTimeout": 30',
        '  }]',
        '}',
        '// src/main.ts',
        "import cluster from 'node:cluster';",
        "import os from 'node:os';",
        'const workers = Number(process.env.WORKERS) || os.cpus().length;',
        'if (cluster.isPrimary) { for (let i = 0; i < workers; i++) cluster.fork(); }',
        "else { await import('./server.js'); }",
      ],
    },
    defects: [
      {
        lines: [11],
        title: 'The heap limit (1536 MiB) is larger than the task memory (1024 MiB).',
        why: 'V8 may grow the heap past the container limit, so the kernel kills the process before the garbage collector works hard. With several workers, each one has its own heap, so the kill comes sooner.',
        fix: 'Set `--max-old-space-size` to about 700 for one worker, or divide the budget between the workers.',
      },
      {
        lines: [12, 20, 21],
        title: 'Thread and worker counts come from the host, not from the 0.5 vCPU quota.',
        why: '`os.cpus().length` reports the CPUs that the kernel shows, not `cpu.max`. Several workers plus 64 pool threads use 50 ms of quota early in each period, then all wait. This matches 41% throttled periods at 38% average CPU.',
        fix: 'Run one worker on a 0.5 vCPU task, and keep `UV_THREADPOOL_SIZE` at the default 4. Scale with more tasks, or raise the task `cpu`.',
      },
    ],
    decoys: [
      {
        lines: [9],
        why: '`memoryReservation` 768 is a soft reservation under the hard task limit of 1024. This is a valid combination.',
      },
      {
        lines: [14],
        why: 'A 30 s `stopTimeout` is the ECS default and fits a service that drains HTTP requests in well under 30 s.',
      },
    ],
    explanation:
      'Both defects come from one wrong model: the agent sized the runtime from the host, not from the cgroup. Every heap, pool, and worker value must come from the limits in the task definition.',
  },
  retrieval: [
    {
      id: '15.4.r1',
      type: 'drill',
      exercise: 'drill',
      proofs: ['e', 'a'],
      prompt:
        'Incident drill. The `search-api` service runs on ECS with 1 vCPU and 2 GiB per task. At 15:05 the p99 alert fires, and the error rate rises. Find the cause and select the first action.',
      steps: [
        {
          id: 's1',
          situation: [
            {
              kind: 'metric',
              chart: {
                title: 'search-api: memory working set, task 7f3a and its replacement after 15:00',
                unit: 'MiB',
                x: ['13:00', '13:30', '14:00', '14:30', '15:00', '15:30'],
                series: [{ label: 'working set', points: [720, 1150, 1610, 2010, 640, 1080] }],
                threshold: { value: 2048, label: 'task limit' },
              },
            },
            {
              kind: 'artifact',
              artifact: {
                title: 'aws ecs describe-tasks (stopped task) and service log',
                language: 'log',
                lines: [
                  '"stoppedReason": "OutOfMemoryError: Container killed due to memory usage"',
                  '"containers": [{ "name": "search-api", "exitCode": 137, "lastStatus": "STOPPED" }]',
                  '{"level":"info","time":"2026-11-30T14:58:12.004Z","msg":"request done","route":"GET /search","status":200,"duration_ms":41}',
                  '{"level":"info","time":"2026-11-30T15:01:37.518Z","msg":"server listening","port":8080}',
                ],
              },
            },
          ],
          prompt: 'What stopped the task at about 15:00?',
          options: [
            {
              id: 'a',
              text: 'The kernel OOM-killed the container at the 2 GiB limit. The process had no time to log a shutdown.',
              correct: true,
              why: 'The stopped reason, exit code 137, the working set at the limit, and the missing shutdown line all agree.',
            },
            {
              id: 'b',
              text: 'A deploy stopped the task, and SIGKILL came after the stop timeout.',
              correct: false,
              why: 'A deploy stop has a different stopped reason, such as a scaling or deployment event. The working set also reached the limit right before the stop.',
            },
            {
              id: 'c',
              text: 'Node.js threw `JavaScript heap out of memory`.',
              correct: false,
              why: 'That error exits with code 134 and prints a stack trace to the log. The log shows nothing, and the code is 137.',
            },
            {
              id: 'd',
              text: 'The health check failed, so ECS replaced the task.',
              correct: false,
              why: 'A health check stop has its own stopped reason, `Task failed container health checks`. This reason names memory.',
            },
          ],
        },
        {
          id: 's2',
          situation: [
            {
              kind: 'metric',
              chart: {
                title: 'search-api: p99 latency and throttled periods',
                unit: 'ms / %',
                x: ['14:30', '14:45', '15:00', '15:15', '15:30'],
                series: [
                  { label: 'p99 latency (ms)', points: [140, 150, 610, 580, 600] },
                  { label: 'throttled periods (%)', points: [4, 5, 46, 44, 45] },
                  { label: 'CPU usage, % of limit (avg)', points: [42, 44, 51, 50, 52] },
                ],
              },
            },
            {
              kind: 'artifact',
              artifact: {
                title: 'ECS service events',
                language: 'log',
                lines: [
                  '2026-11-30T14:59:40Z (service search-api) has started 1 tasks: (task 9c21…).',
                  '2026-11-30T15:00:05Z (service search-api) has started 6 tasks: (task 1b7e…) (task 44d0…) (task 7f3b…) …',
                  '2026-11-30T15:04:51Z (service search-api) (deployment ecs-svc/5172…) deployment completed.',
                ],
              },
            },
            {
              kind: 'p',
              text: 'Revision 19 was merged at 14:55. Its diff sets `WORKERS=8` and `UV_THREADPOOL_SIZE=32`. Revision 18 used one worker and the default pool.',
            },
          ],
          prompt: 'What explains the p99 since 15:00?',
          options: [
            {
              id: 'a',
              text: 'Revision 19 runs many more threads under the same 1 vCPU quota, so the tasks throttle.',
              correct: true,
              why: 'Throttled periods jumped from 5% to 46% at the deploy, while average CPU rose only a little. Many threads use the quota early in each period.',
            },
            {
              id: 'b',
              text: 'The OOM kill at 15:00 left the service with fewer tasks.',
              correct: false,
              why: 'The service had 6 running tasks again by 15:00. The latency stays high after capacity returned, and the throttle ratio explains it.',
            },
            {
              id: 'c',
              text: 'The new tasks have cold caches.',
              correct: false,
              why: 'Cold caches warm in minutes. The p99 stays at 600 ms for 30 minutes, and the throttle ratio moved at the same time.',
            },
          ],
        },
        {
          id: 's3',
          situation: [
            {
              kind: 'p',
              text: 'Revision 18 ran for two weeks with p99 near 140 ms. Its tasks were OOM-killed about every 2 hours, and ECS replaced them each time. Revision 19 adds the throttling.',
            },
          ],
          prompt: 'What do you do first?',
          options: [
            {
              id: 'a',
              text: 'Restart all tasks to clear the memory and the slow state.',
              correct: false,
              why: 'New tasks run revision 19 with the same thread count, so the throttling returns at once. A restart refills memory from zero but does not change the cause.',
            },
            {
              id: 'b',
              text: 'Roll back to revision 18. Then work on the memory growth with a heap snapshot.',
              correct: true,
              why: 'The rollback removes the new throttling in minutes. The memory growth is an older, separate problem with a known rate. ECS already replaces the killed tasks, so the leak fix can follow the rollback.',
            },
            {
              id: 'c',
              text: 'Remove the memory limit so that the tasks stop being killed.',
              correct: false,
              why: 'Fargate requires a task memory size. On EC2, no limit moves the risk to the host OOM killer, which can stop other services.',
            },
            {
              id: 'd',
              text: 'Double the number of tasks.',
              correct: false,
              why: 'Each task still throttles under its own quota, so each request stays slow. More tasks decrease the queue a little but not the per-request pause.',
            },
          ],
        },
      ],
      debrief: [
        'The stopped reason and exit code 137 named the OOM kill. The working set at the limit confirmed it.',
        'The throttled-period ratio, not the average CPU, explained the p99. It moved at the deploy time.',
        'The first action was a rollback, which is fast and reversible. A restart only refills the same state.',
        'Two problems were present. Separate them, mitigate the new one first, and plan the fix for the older one.',
      ],
      explanation:
        'Read the exit code with the OOM counter, and read latency with the throttle ratio. Then roll back the change that moved the metric.',
    },
    {
      id: '15.4.r2',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d', 'a'],
      prompt:
        'A task has 0.25 vCPU: `cpu.max` is `25000 100000`. A request needs 90 ms of CPU on one thread, and it starts at the start of a period with a full quota. Nothing else runs. What is the minimum wall time in milliseconds?',
      unit: 'ms',
      answer: 315,
      tolerance: { kind: 'abs', value: 15 },
      steps: [
        'Quota: 25 ms of CPU in each 100 ms period.',
        'Periods 1, 2, and 3: run 25 ms, then wait 75 ms. After 300 ms, 75 ms of CPU work is done.',
        'Period 4: run the last 15 ms. Wall time = 300 + 15 = 315 ms.',
      ],
      explanation:
        'Under a quota, wall time is about the CPU time divided by the limit, minus the unused wait of the last period. A CPU-heavy endpoint on a small task has a high latency floor even at low load.',
    },
    {
      id: '15.4.r3',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c'],
      justify: true,
      prompt:
        'A latency-critical service runs in containers on EC2 hosts with a 2 CPU limit. It throttles in 30% of periods, and average use is 0.8 CPU. Hosts have spare CPU. Which change do you select?',
      options: [
        {
          id: 'a',
          text: 'Decrease the worker and thread counts to match 2 CPUs, then raise the limit if throttling stays above 10%.',
          correct: true,
          why: 'Most throttling at low average use comes from too many parallel threads. Matching them to the limit removes the bursts. A higher limit then covers real peaks.',
        },
        {
          id: 'b',
          text: 'Remove the CPU limit and keep only a weight.',
          correct: false,
          why: 'This removes throttling, but a busy neighbor or a runaway loop can then take host CPU. Some teams accept it with a weight and good host monitoring, but it moves the risk to the host.',
        },
        {
          id: 'c',
          text: 'Raise the limit to 8 CPUs with no other change.',
          correct: false,
          why: 'Throttling drops, but you reserve capacity that the service uses only in bursts that its own threads cause. The cost grows, and the thread count stays wrong.',
        },
        {
          id: 'd',
          text: 'Keep the limit and add more replicas.',
          correct: false,
          why: 'Each replica still throttles inside its own quota. The pause inside each request stays.',
        },
      ],
      explanation:
        'Fix the thread count first, because it is the cause. Then select a limit from measured peaks. Removing limits is a valid choice only with a written decision about host contention.',
    },
    {
      id: '15.4.r4',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'A Java service runs in a container with a 4 GiB memory limit on JDK 21. Nobody sets a heap option. What is the maximum heap?',
      options: [
        {
          id: 'a',
          text: 'About 1 GiB, 25% of the container limit.',
          correct: true,
          why: 'The JVM reads the cgroup limit and uses the default `MaxRAMPercentage` of 25%. Three quarters of the memory stay unused by the heap.',
        },
        {
          id: 'b',
          text: 'A quarter of the host memory.',
          correct: false,
          why: 'This was true before JDK 10, which did not read cgroup limits. Current JVMs use the container limit.',
        },
        {
          id: 'c',
          text: 'The full 4 GiB.',
          correct: false,
          why: 'The JVM never sets the heap to the full limit by default. It leaves room for metaspace, threads, and native memory, and the default is cautious.',
        },
      ],
      explanation:
        'Set `-XX:MaxRAMPercentage` to about 70 for a service that is mostly heap. The default wastes memory and can cause early `OutOfMemoryError` in the JVM.',
    },
    {
      id: '15.4.r5',
      type: 'choice',
      exercise: 'predict',
      proofs: ['e', 'a'],
      prompt:
        'A container exits with code 137. `oom_kill` in `memory.events` did not change, and the working set was at 40% of the limit. What is the most probable cause?',
      options: [
        {
          id: 'a',
          text: 'The runtime sent SIGKILL after the stop timeout, because the process did not exit after SIGTERM.',
          correct: true,
          why: '137 means only "ended by SIGKILL". With no OOM event and low memory, the usual sender is the runtime at the end of a stop.',
        },
        {
          id: 'b',
          text: 'The cgroup OOM killer stopped it.',
          correct: false,
          why: 'An OOM kill increases `oom_kill`, and memory would be at the limit. Neither is true here.',
        },
        {
          id: 'c',
          text: 'The process crashed with a segmentation fault.',
          correct: false,
          why: 'A segmentation fault is SIGSEGV, signal 11, so the code is 139, not 137.',
        },
      ],
      explanation:
        'Exit code 137 has two common causes. Check the OOM counter and the stop events before you change memory settings.',
    },
  ],
  checklist: [
    'Every container has a memory limit, and a CPU cap or weight that the team chose on purpose.',
    'The runtime heap is at about 60–75% of the memory limit.',
    'Thread pools and worker counts come from the cgroup limit, not from the host CPU count.',
    'Alerts exist for the throttled-period ratio and for OOM kills.',
    'The memory alert uses the working set, not the total usage.',
  ],
  glossary: [
    'cgroup-v2',
    'cpu-max',
    'cfs-quota',
    'cfs-period',
    'cpu-throttling',
    'cpu-weight',
    'memory-max',
    'memory-high',
    'memory-events',
    'cgroup-oom-kill',
    'exit-code-137',
    'memory-working-set',
    'heap-limit',
    'max-ram-percentage',
    'gomemlimit',
  ],
};
