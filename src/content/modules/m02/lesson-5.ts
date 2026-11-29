import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const diagrams: Diagram[] = [
  {
    id: 'd02-cgroup-tree',
    title: 'A cgroup v2 tree on one host',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'root', kind: 'service', label: 'cgroup root', sub: '/sys/fs/cgroup', col: 1, row: 0 },
      { id: 'sys', kind: 'service', label: 'system.slice', col: 0, row: 1 },
      { id: 'kube', kind: 'service', label: 'kubepods.slice', col: 2, row: 1 },
      { id: 'api', kind: 'process', label: 'orders-api', sub: 'memory.max 1G', col: 0, row: 2 },
      { id: 'worker', kind: 'process', label: 'report-worker', sub: 'memory.max 2G', col: 1, row: 2 },
      { id: 'pod', kind: 'process', label: 'checkout pod', sub: 'memory.max 512M', col: 2, row: 2 },
      { id: 'note', kind: 'note', label: 'limits nest', sub: 'child within parent', col: 3, row: 1 },
    ],
    edges: [
      { id: 'e-rs', from: 'root', to: 'sys', kind: 'link' },
      { id: 'e-rk', from: 'root', to: 'kube', kind: 'link' },
      { id: 'e-sa', from: 'sys', to: 'api', kind: 'link' },
      { id: 'e-sw', from: 'sys', to: 'worker', kind: 'link' },
      { id: 'e-kp', from: 'kube', to: 'pod', kind: 'link' },
    ],
    steps: [
      {
        caption: 'Every process belongs to one cgroup. Memory that `report-worker` uses is charged to its cgroup and to each parent.',
        active: ['worker', 'e-sw', 'sys', 'e-rs', 'root'],
      },
      {
        caption: 'At `memory.high`, the kernel reclaims memory from this cgroup and slows its allocations. Nothing is killed.',
        active: ['worker'],
      },
      {
        caption: 'At `memory.max`, if reclaim cannot free enough, the kernel runs the OOM killer inside this cgroup only.',
        active: ['worker'],
        failed: ['worker'],
      },
      {
        caption: 'The other services keep running. A per-service limit turns a host-wide outage into the failure of one service.',
        active: ['api', 'pod'],
      },
    ],
  },
  {
    id: 'd02-oom-choice',
    title: 'How the OOM killer selects a victim',
    cols: 4,
    rows: 2,
    groups: [{ id: 'g-host', label: 'host 8 GiB, no swap', col: 0, row: 0, w: 4, h: 2 }],
    nodes: [
      { id: 'api', kind: 'process', label: 'orders-api', sub: '1.6 GiB, adj 0', col: 0, row: 0 },
      { id: 'redis', kind: 'process', label: 'redis-server', sub: '2.0 GiB, adj 0', col: 1, row: 0 },
      { id: 'worker', kind: 'process', label: 'report-worker', sub: '3.2 GiB, adj 0', col: 2, row: 0 },
      { id: 'sshd', kind: 'process', label: 'sshd', sub: '8 MiB, adj -1000', col: 3, row: 0 },
      { id: 'oom', kind: 'service', label: 'OOM killer', sub: 'kernel', col: 1, row: 1 },
    ],
    edges: [
      { id: 'e-alloc', from: 'api', to: 'oom', kind: 'sync', label: 'page fault' },
      { id: 'e-kill', from: 'oom', to: 'worker', kind: 'async', label: 'SIGKILL' },
    ],
    steps: [
      {
        caption: '`orders-api` needs a new page. Reclaim cannot free enough memory, so the kernel starts the OOM killer.',
        active: ['api', 'e-alloc', 'oom'],
        packet: 'e-alloc',
      },
      {
        caption: 'The kernel scores each process: its share of memory plus its `oom_score_adj`. A process with -1000 is never a candidate.',
        active: ['api', 'redis', 'worker', 'sshd'],
      },
      {
        caption: '`report-worker` has the highest score: 1000 × 3.2 / 8 = 400. The process that asked for memory is not the victim.',
        active: ['worker'],
      },
      {
        caption: 'The kernel sends SIGKILL to `report-worker` and frees its memory. The allocation of `orders-api` then succeeds.',
        active: ['oom', 'e-kill', 'worker'],
        packet: 'e-kill',
        failed: ['worker'],
      },
    ],
  },
];

export const glossary: GlossaryTerm[] = [
  {
    id: 'cgroup',
    term: 'cgroup (control group)',
    definition:
      'A kernel group of processes with shared limits and accounting for memory, CPU, I/O, and process count. cgroup v2 is the current version, under `/sys/fs/cgroup`. Container limits are cgroup limits.',
    aws: 'ECS task and container limits',
    gcp: 'Cloud Run memory and CPU limits',
    azure: 'Container Apps resource limits',
  },
  {
    id: 'oom-killer',
    term: 'OOM killer',
    definition:
      'The kernel function that stops a process with SIGKILL when memory cannot be freed in any other way. It runs for the whole host, or inside one cgroup that reached its memory limit.',
  },
  {
    id: 'oom-score-adj',
    term: 'oom_score_adj',
    definition:
      'A per-process value from -1000 to 1000 that changes how likely the OOM killer is to select the process. The value -1000 means never. The systemd setting is `OOMScoreAdjust=`.',
  },
  {
    id: 'memory-high',
    term: 'memory.high and memory.max',
    definition:
      'cgroup v2 memory limits. At `memory.high`, the kernel slows the group and reclaims memory. At `memory.max`, the kernel runs the OOM killer in the group.',
  },
  {
    id: 'psi',
    term: 'pressure stall information (PSI)',
    definition:
      'Kernel counters that show the share of time tasks wait for CPU, memory, or I/O. Read them in `/proc/pressure/` or in the `*.pressure` files of a cgroup.',
  },
  {
    id: 'cpu-throttling',
    term: 'CPU throttling',
    definition:
      'The kernel stops a cgroup from running for the rest of a period when it has used its CPU quota, set in `cpu.max`. The process gets slower but does not stop.',
  },
];

export const lesson: Lesson = {
  id: '02.5',
  title: 'Resource limits: ulimit, cgroups, OOM killer',
  minutes: 24,
  objectives: [
    'Predict which process the OOM killer stops. Identify the evidence in kernel logs.',
    'Tell a cgroup OOM kill from a host OOM kill and from a runtime heap error.',
    'Find limit settings in a unit file that cause a kill without evidence, or a hang.',
  ],
  pretest: [
    {
      id: '02.5.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A host has no free memory. `orders-api` uses 1.6 GiB and asks for more. `report-worker` uses 3.2 GiB. Both have `oom_score_adj` 0. Which process does the OOM killer stop?',
      options: [
        {
          id: 'a',
          text: '`report-worker`, because it uses the largest share of memory.',
          correct: true,
          why: 'The kernel selects by score, and the score is mostly the share of memory. The process that asked for memory does not matter.',
        },
        {
          id: 'b',
          text: '`orders-api`, because it made the request that failed.',
          correct: false,
          why: 'This is the most common wrong model. The kernel log names the requester in the `invoked oom-killer` line, but the victim is chosen by score.',
        },
        {
          id: 'c',
          text: 'The process that started last.',
          correct: false,
          why: 'Start time is not part of the score in current kernels.',
        },
        {
          id: 'd',
          text: 'Neither: the kernel returns an error to `orders-api`.',
          correct: false,
          why: 'Linux overcommits memory by default. A page fault cannot return an error, so the kernel must free memory by stopping a process.',
        },
      ],
      explanation:
        'The {{term:oom-killer}} stops the process with the highest score in the scope that ran out of memory.',
    },
    {
      id: '02.5.p2',
      type: 'choice',
      exercise: 'recall',
      prompt: 'A container has a CPU limit of 0.5 CPU and a memory limit of 512 MiB. It needs more of both. What happens?',
      options: [
        {
          id: 'a',
          text: 'CPU use is throttled, so it gets slower. Memory use above 512 MiB gets the process OOM-killed.',
          correct: true,
          why: 'CPU is compressible: the kernel can delay a process. Memory is not: without swap, the kernel cannot take back pages in use without a kill.',
        },
        {
          id: 'b',
          text: 'Both limits throttle the process, and nothing is killed.',
          correct: false,
          why: 'Only `memory.high` throttles memory. The container limit is `memory.max`, which kills.',
        },
        {
          id: 'c',
          text: 'Both limits kill the process.',
          correct: false,
          why: 'A CPU quota never kills. The process waits for the next period.',
        },
        {
          id: 'd',
          text: 'The kernel moves the extra memory to swap.',
          correct: false,
          why: 'Most Kubernetes nodes run without swap. Even with swap, the cgroup limit decides when the kill happens.',
        },
      ],
      explanation:
        'A {{term:cgroup}} limit on CPU causes {{term:cpu-throttling}}. A limit on memory causes an OOM kill.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'At 02:40, `report-worker` disappears from a VM. The service log stops in the middle of a job and has no error line. systemd restarts it, and 20 minutes later it disappears again. During the same night, `redis-server` on the same VM also restarts once.',
    },
    {
      kind: 'p',
      text: 'An agent proposes to add more RAM. Before you approve a cost, you need the evidence: which limit was reached, who stopped the processes, and why both services were hit.',
    },
  ],
  segments: [
    {
      id: '02.5.s1',
      heading: 'Three layers of limits',
      blocks: [
        {
          kind: 'p',
          text: 'Limits exist at three layers. An {{term:rlimit}} applies to one process. A {{term:cgroup}} limit applies to a group of processes, such as a service or a container. The physical memory of the host applies to everything.',
        },
        {
          kind: 'table',
          head: ['Layer', 'Examples', 'Set with', 'What happens at the limit'],
          rows: [
            ['rlimit (per process)', 'open files, processes per user, core size', '`ulimit`, `LimitNOFILE=`', 'the system call fails, for example `EMFILE` or `EAGAIN`'],
            ['cgroup (per group)', '`memory.max`, `cpu.max`, `pids.max`', '`MemoryMax=`, `CPUQuota=`, `TasksMax=`, container limits', 'OOM kill in the group, throttling, or `fork` fails'],
            ['host', 'RAM and swap', 'instance size', 'host-wide OOM kill'],
          ],
        },
        {
          kind: 'diagram',
          diagramId: 'd02-cgroup-tree',
          caption: 'Step through a charge in the tree. A limit on one service keeps its failure inside that service.',
        },
      ],
    },
    {
      id: '02.5.s2',
      heading: 'cgroup v2 files and what they mean',
      blocks: [
        {
          kind: 'table',
          head: ['File', 'Example value', 'Meaning', 'systemd directive'],
          rows: [
            ['`memory.max`', '`2147483648`', 'hard limit: OOM kill above it', '`MemoryMax=2G`'],
            ['`memory.high`', '`1610612736`', 'soft limit: reclaim and slow down', '`MemoryHigh=1536M`'],
            ['`memory.current`', '`1873420288`', 'usage now, page cache included', 'none'],
            ['`memory.events`', '`oom_kill 3`', 'counters of limit events', 'none'],
            ['`cpu.max`', '`50000 100000`', '50 ms of CPU per 100 ms: 0.5 CPU', '`CPUQuota=50%`'],
            ['`pids.max`', '`512`', 'max processes and threads', '`TasksMax=512`'],
          ],
        },
        {
          kind: 'p',
          text: '`memory.current` includes {{term:page-cache}} pages of files that the group reads and writes. The kernel can drop clean cache pages, so a high value is not always a problem. Anonymous memory, such as the heap, cannot be dropped when there is no swap.',
        },
        {
          kind: 'p',
          text: 'Use {{term:memory-high}} as an early brake below the hard limit. The group slows down, and {{term:psi}} shows the memory pressure before any process is killed.',
        },
        {
          kind: 'ask',
          question: 'Why does a CPU limit slow a process, while a memory limit kills it?',
          answer:
            'The kernel can pause a process and give it CPU time later, so CPU is compressible. Memory in use holds data that the process needs. Without swap, the only way to take it back is to end the process.',
        },
      ],
    },
    {
      id: '02.5.s3',
      heading: 'How the OOM killer selects',
      blocks: [
        {
          kind: 'p',
          text: 'The kernel computes a score for each process in the scope. The base is its memory: {{term:resident-set-size}}, swap, and page tables, as a share of the allowed memory. Then it adds {{term:oom-score-adj}}, scaled to the same range.',
        },
        {
          kind: 'p',
          text: 'In per mille, the score is about `1000 × usage / total + oom_score_adj`. A process with -1000 is never selected. `/proc/<pid>/oom_score` shows a scaled form of the score, so compare processes with each other, not with a fixed number.',
        },
        {
          kind: 'diagram',
          diagramId: 'd02-oom-choice',
          caption: 'Step through one host-wide OOM. The requester and the victim are different processes.',
        },
        {
          kind: 'table',
          head: ['Who sets oom_score_adj', 'Value'],
          rows: [
            ['kubelet, Guaranteed pod', '-997'],
            ['kubelet, Burstable pod', '2 to 999, lower for a larger memory request'],
            ['kubelet, BestEffort pod', '1000'],
            ['systemd `OOMScoreAdjust=`', 'any value from -1000 to 1000'],
          ],
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'Since Kubernetes 1.28 on cgroup v2, the kubelet sets `memory.oom.group`. An OOM in a container then kills every process in that container, not only the largest one.',
        },
      ],
    },
    {
      id: '02.5.s4',
      heading: 'Read the evidence',
      blocks: [
        {
          kind: 'p',
          text: 'An OOM kill leaves no line in the log of the victim, because SIGKILL gives it no time. The evidence is in the kernel log. Read it with `journalctl -k` or `dmesg -T`.',
        },
        {
          kind: 'artifact',
          artifact: {
            title: 'dmesg (cgroup OOM, Linux 6.6)',
            language: 'log',
            lines: [
              '[183422.120311] node invoked oom-killer: gfp_mask=0xcc0(GFP_KERNEL), order=0, oom_score_adj=0',
              '[183422.120502] memory: usage 2097152kB, limit 2097152kB, failcnt 1832',
              '[183422.120688] oom-kill:constraint=CONSTRAINT_MEMCG,nodemask=(null),cpuset=/,mems_allowed=0,oom_memcg=/system.slice/report-worker.service,task_memcg=/system.slice/report-worker.service,task=node,pid=48213,uid=998',
              '[183422.120731] Memory cgroup out of memory: Killed process 48213 (node) total-vm:22873420kB, anon-rss:2051112kB, file-rss:31244kB, shmem-rss:0kB, UID:998 pgtables:4520kB oom_score_adj:0',
            ],
          },
        },
        {
          kind: 'table',
          head: ['Evidence', 'Meaning'],
          rows: [
            ['`constraint=CONSTRAINT_MEMCG` and `Memory cgroup out of memory`', 'the group reached `memory.max`'],
            ['`constraint=CONSTRAINT_NONE` and `Out of memory: Killed process`', 'the whole host ran out of memory'],
            ['Kubernetes `Reason: OOMKilled`, exit code 137', 'the container cgroup reached its limit'],
            ['`JavaScript heap out of memory`, exit code 134', 'the V8 heap limit, not the kernel'],
            ['`systemd-oomd[...]: Killed ... due to memory pressure`', 'systemd-oomd acted on PSI before the kernel'],
          ],
        },
        {
          kind: 'ask',
          question: 'In the log above, why is the `anon-rss` value the important one?',
          answer:
            'Anonymous memory is the heap and other private data. The kernel cannot drop it without swap. 2,051,112 kB of anonymous memory against a 2 GiB limit shows that the process itself filled the group.',
        },
      ],
    },
  ],
  worked: {
    title: 'Predict the victim and confirm it',
    problem: [
      {
        kind: 'p',
        text: 'A VM has 8 GiB of RAM and no swap. No cgroup limits are set. The table shows the processes when memory runs out.',
      },
      {
        kind: 'table',
        head: ['Process', 'RSS', 'oom_score_adj'],
        rows: [
          ['`orders-api`', '1.6 GiB', '0'],
          ['`redis-server`', '2.0 GiB', '0'],
          ['`report-worker`', '3.2 GiB', '0'],
          ['`sshd`', '8 MiB', '-1000'],
        ],
      },
    ],
    steps: [
      {
        text: 'Find the scope. No cgroup limit is set, so this is a host-wide OOM, and every process is in scope.',
        fade: 0,
      },
      {
        text: 'Remove the exempt processes. `sshd` has -1000, so the kernel never selects it.',
        fade: 0,
      },
      {
        text: 'Score the rest: `report-worker` 1000 × 3.2 / 8 = 400, `redis-server` 250, `orders-api` 200.',
        fade: 1,
      },
      {
        text: 'Predict: the kernel stops `report-worker`. The worker restarts and grows again. An OOM while it is below 2.0 GiB selects `redis-server`, which explains the Redis restart.',
        fade: 1,
      },
      {
        text: 'Confirm: `journalctl -k | grep -e oom-kill: -e "Killed process"` shows `constraint=CONSTRAINT_NONE` and `Out of memory: Killed process 48213 (node)`.',
        fade: 2,
      },
      {
        text: 'Decide: set `MemoryMax=3G` and `MemoryHigh=2560M` on `report-worker`. Its growth then kills only itself, and Redis stays up.',
        fade: 0,
      },
    ],
    result:
      'More RAM would only delay the fault. A cgroup limit on the growing service keeps the failure inside it, and the kernel log names the victim and the scope.',
  },
  failureModes: [
    {
      title: 'Container OOM-killed in a loop',
      symptom: 'A pod restarts every few minutes under normal traffic. Requests in flight fail at each restart.',
      signals:
        '`container_memory_working_set_bytes` rises to the 512 MiB limit and drops to 0, again and again. `kubectl describe pod` shows `Last State: Terminated, Reason: OOMKilled, Exit Code: 137`, and the restart count grows.',
      fix: 'Measure the peak working set under load. Set the limit above the peak with a margin, and bound the concurrency of memory-heavy work. If the growth never stops, find the leak.',
    },
    {
      title: 'Host OOM stops the database',
      symptom: 'Other processes on a shared host use more memory. The database restarts, and all its connections drop.',
      signals:
        'PostgreSQL logs `server process (PID 4122) was terminated by signal 9: Killed`, then `terminating any other active server processes`, then crash recovery. The kernel log shows `constraint=CONSTRAINT_NONE`.',
      fix: 'Run the database on its own host, or put cgroup limits on the other services. For PostgreSQL, set `OOMScoreAdjust=-1000` for the postmaster. Set `PG_OOM_ADJUST_FILE=/proc/self/oom_score_adj` and `PG_OOM_ADJUST_VALUE=0`, so that its children stay killable.',
    },
    {
      title: 'Process limit reached',
      symptom: 'A service cannot start child processes or threads. Some jobs fail, and others work.',
      signals:
        'The service logs `Error: spawn /usr/bin/gs EAGAIN`. A shell shows `fork: retry: Resource temporarily unavailable`. The `max` counter in `pids.events` of the cgroup increases.',
      fix: 'Bound the number of child processes with a queue or a pool. Raise `TasksMax=` only when the count is known and bounded.',
    },
  ],
  drill: {
    id: '02.5.d',
    type: 'defect',
    exercise: 'defect',
    prompt:
      'An agent wrote this unit file for a Node.js PDF worker. The goal: the worker must never use more than 2 GiB and must restart cleanly after a memory fault. Find the defects.',
    artifact: {
      title: '/etc/systemd/system/report-worker.service',
      language: 'text',
      lines: [
        '# /etc/systemd/system/report-worker.service',
        '[Unit]',
        'Description=Report worker (PDF rendering)',
        '',
        '[Service]',
        'User=reports',
        'ExecStart=/usr/bin/node --max-old-space-size=3072 /opt/reports/worker.js',
        'Environment=WORKER_CONCURRENCY=8',
        'MemoryHigh=1536M',
        'MemoryMax=2G',
        'OOMScoreAdjust=-1000',
        'LimitNOFILE=65536',
        'TasksMax=512',
        'Restart=always',
        'RestartSec=1',
        '',
        '[Install]',
        'WantedBy=multi-user.target',
      ],
    },
    defects: [
      {
        lines: [7],
        title: 'The V8 heap limit (3 GiB) is above the cgroup limit (2 GiB).',
        why: 'The heap can grow past `MemoryMax` before V8 runs a full collection or reports an error. The kernel then sends SIGKILL, so you get no `heap out of memory` line and no chance to write a heap snapshot.',
        fix: 'Set the heap limit well below the cgroup limit, for example `--max-old-space-size=1280`. Native buffers and code also use memory outside the heap.',
      },
      {
        lines: [11],
        title: '`OOMScoreAdjust=-1000` makes every process of the worker exempt from the OOM killer.',
        why: 'Child processes inherit the value. At the cgroup limit, the kernel finds no process that it may kill and logs `Out of memory and no killable processes...`. Allocations in the group keep failing and retrying, so the worker hangs at the limit. It does not exit, so `Restart=always` never acts.',
        fix: 'Remove the line. Or set a positive value, such as 500, to make the worker the preferred victim on this host.',
      },
    ],
    decoys: [
      {
        lines: [9],
        why: '`MemoryHigh` below `MemoryMax` is a correct early brake. The kernel slows the worker and reclaims memory before the hard limit.',
      },
      {
        lines: [13],
        why: 'A process and thread limit of 512 is enough for a worker with 8 concurrent jobs. It protects the host from a fork loop.',
      },
    ],
    explanation:
      'Limits must agree with each other. The runtime limit must be lower than the cgroup limit. The cgroup limit works only if the kernel can kill a process inside the group.',
  },
  retrieval: [
    {
      id: '02.5.r1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A 16 GiB host with no swap runs out of memory. A Java API uses 6 GiB with `oom_score_adj` 0. A Python batch job uses 4 GiB with `oom_score_adj` 500. The PostgreSQL postmaster has -1000. Which process does the kernel stop first?',
      options: [
        {
          id: 'a',
          text: 'The Python batch job.',
          correct: true,
          why: 'Java scores about 1000 × 6 / 16 = 375. Python scores about 250 + 500 = 750. The adjustment makes the batch job the preferred victim.',
        },
        {
          id: 'b',
          text: 'The Java API, because it uses the most memory.',
          correct: false,
          why: 'Memory share is only the base of the score. Engineers who ignore `oom_score_adj` predict the wrong victim.',
        },
        {
          id: 'c',
          text: 'The PostgreSQL postmaster.',
          correct: false,
          why: '-1000 exempts the postmaster. Its child processes can still be selected if they have a higher value.',
        },
        {
          id: 'd',
          text: 'The process that asked for the last page.',
          correct: false,
          why: 'The requester appears in the `invoked oom-killer` line, but the kernel selects the victim by score.',
        },
      ],
      explanation:
        'Score = memory share in per mille + `oom_score_adj`. Use positive values to mark batch work as the first victim on shared hosts.',
    },
    {
      id: '02.5.r2',
      type: 'drill',
      exercise: 'drill',
      prompt: 'You are on call. Since 10:00, the `checkout-api` pods restart again and again. Work through the evidence.',
      steps: [
        {
          id: 's1',
          situation: [
            {
              kind: 'metric',
              chart: {
                title: 'container_memory_working_set_bytes, pod checkout-api-6c9d',
                unit: 'MiB',
                x: ['09:56', '09:58', '10:00', '10:02', '10:04', '10:06', '10:08', '10:10', '10:12', '10:14'],
                series: [{ label: 'working set', points: [210, 215, 260, 340, 420, 505, 40, 130, 215, 300] }],
                threshold: { value: 512, label: 'limit 512 MiB' },
              },
            },
            { kind: 'p', text: 'This pod restarted at 10:07. Its log ends with a normal request line before the restart. The other `checkout-api` pods show the same curve.' },
          ],
          prompt: 'What is the best first hypothesis?',
          options: [
            {
              id: 'a',
              text: 'The container reaches its memory limit and is OOM-killed.',
              correct: true,
              why: 'Memory rises to the limit and then drops to near zero at a restart. A log that ends with no error line matches a SIGKILL.',
            },
            {
              id: 'b',
              text: 'The liveness probe fails because the service is slow.',
              correct: false,
              why: 'A liveness failure shows `Liveness probe failed` events. It does not match a memory curve that stops exactly at the limit.',
            },
            {
              id: 'c',
              text: 'The node ran out of memory.',
              correct: false,
              why: 'A node OOM selects victims by score across the node, at random points of the curve. Here each pod resets exactly when it reaches its own limit.',
            },
            {
              id: 'd',
              text: 'CPU throttling stops the process.',
              correct: false,
              why: 'Throttling slows a process. It never ends it, so it cannot explain restarts.',
            },
          ],
        },
        {
          id: 's2',
          situation: [
            {
              kind: 'artifact',
              artifact: {
                title: 'kubectl describe pod and node kernel log',
                language: 'log',
                lines: [
                  '    Last State:     Terminated',
                  '      Reason:       OOMKilled',
                  '      Exit Code:    137',
                  '[912204.554120] oom-kill:constraint=CONSTRAINT_MEMCG,nodemask=(null),cpuset=cri-containerd-4f1c.scope,mems_allowed=0,oom_memcg=/kubepods.slice/kubepods-burstable.slice/kubepods-burstable-pod7a1e.slice/cri-containerd-4f1c.scope,task=node,pid=3381,uid=10001',
                  '[912204.554170] Memory cgroup out of memory: Killed process 3381 (node) total-vm:1349012kB, anon-rss:518204kB, file-rss:22180kB, shmem-rss:0kB, UID:10001 pgtables:2012kB oom_score_adj:986',
                ],
              },
            },
          ],
          prompt: 'What does this evidence prove?',
          options: [
            {
              id: 'a',
              text: 'The container cgroup reached its own limit. The node had free memory.',
              correct: true,
              why: '`CONSTRAINT_MEMCG` and the container scope in `oom_memcg` show a group limit. A node-wide event shows `CONSTRAINT_NONE`.',
            },
            {
              id: 'b',
              text: 'The node ran out of memory, and the kubelet selected this pod.',
              correct: false,
              why: 'The kernel selected the process inside the container group. A node-wide OOM has a different constraint value.',
            },
            {
              id: 'c',
              text: 'V8 hit its heap limit.',
              correct: false,
              why: 'A V8 heap error ends with exit code 134 and a `heap out of memory` line. Here the kernel sent SIGKILL: exit code 137.',
            },
          ],
        },
        {
          id: 's3',
          situation: [
            {
              kind: 'p',
              text: 'Release v412 went out at 09:58. Under constant traffic, the working set grows about 40 MiB per minute and never falls after garbage collection. Release v411 ran for a week at a flat 210 MiB.',
            },
          ],
          prompt: 'What do you do first?',
          options: [
            {
              id: 'a',
              text: 'Roll back to v411, then find the growth in v412.',
              correct: true,
              why: 'The growth started with the release, and v411 has a known flat profile. A rollback stops the customer impact in minutes.',
            },
            {
              id: 'b',
              text: 'Raise the memory limit to 2 GiB and keep v412.',
              correct: false,
              why: 'Unbounded growth reaches any limit. At 40 MiB per minute, 2 GiB lasts under an hour, and larger pods can push the node into a host-wide OOM.',
            },
            {
              id: 'c',
              text: 'Set `oom_score_adj` to -1000 for the container.',
              correct: false,
              why: 'The adjustment does not help inside the container group. With no killable process, the container hangs at the limit.',
            },
            {
              id: 'd',
              text: 'Add swap to the nodes.',
              correct: false,
              why: 'Swap makes the leak slower and the service slower. It does not stop the growth, and most Kubernetes nodes run without swap.',
            },
          ],
        },
      ],
      debrief: [
        'The metric shape gave the hypothesis: growth to a flat line at the limit, then a reset.',
        'The kernel log proved the scope: `CONSTRAINT_MEMCG` with the container cgroup.',
        'The release timeline gave the mitigation: roll back first, then find the leak.',
      ],
      explanation:
        'In an OOM incident, prove the scope from the kernel log before you change limits. Change the limit only when the peak is real load and stays flat.',
    },
    {
      id: '02.5.r3',
      type: 'match',
      exercise: 'recall',
      prompt: 'Match each piece of evidence to its cause.',
      pairs: [
        { id: 'a', left: '`Reason: OOMKilled`, exit code 137', right: 'container cgroup reached its memory limit' },
        { id: 'b', left: '`JavaScript heap out of memory`, exit code 134', right: 'the V8 heap limit was reached' },
        { id: 'c', left: '`constraint=CONSTRAINT_NONE` in the kernel log', right: 'the whole host ran out of memory' },
        { id: 'd', left: '`Error: spawn /usr/bin/gs EAGAIN`', right: 'a process or thread limit was reached' },
      ],
      explanation:
        'Each limit leaves a different trace. Read the trace before you decide which limit to change.',
    },
    {
      id: '02.5.r4',
      type: 'numeric',
      exercise: 'estimate',
      prompt:
        'A host has 8 GiB of RAM and no swap. A process uses 2 GiB and has `oom_score_adj` 250. What is its OOM score in per mille, with the formula `1000 × usage / total + oom_score_adj`?',
      unit: 'points',
      answer: 500,
      tolerance: { kind: 'abs', value: 10 },
      steps: [
        'Memory share: 2 / 8 = 0.25.',
        'Base score: 1000 × 0.25 = 250.',
        'Add the adjustment: 250 + 250 = 500.',
      ],
      explanation:
        'A process with 4 GiB and adjustment 0 also scores 500. The adjustment can make a small process the first victim.',
    },
    {
      id: '02.5.r5',
      type: 'choice',
      exercise: 'recall',
      prompt: 'A cgroup has `cpu.max` set to `150000 100000`. The service tries to use 4 CPUs. What happens?',
      options: [
        {
          id: 'a',
          text: 'It gets 1.5 CPUs on average and is throttled for the rest of each 100 ms period.',
          correct: true,
          why: 'The quota is 150 ms of CPU time per 100 ms period. When the group uses it, the kernel stops it until the next period.',
        },
        {
          id: 'b',
          text: 'The kernel stops the service when it goes above 1.5 CPUs.',
          correct: false,
          why: 'CPU limits never kill. Engineers who expect a kill miss the real symptom, which is higher latency.',
        },
        {
          id: 'c',
          text: 'It is limited to 1 CPU, because 150000 is rounded down.',
          correct: false,
          why: 'Quotas are not rounded to whole CPUs. Fractions and values above 1 CPU are both valid.',
        },
        {
          id: 'd',
          text: 'It can use all 4 CPUs, because the limit applies only when the host is busy.',
          correct: false,
          why: 'That describes `cpu.weight`, which shares CPU only under contention. `cpu.max` is a hard cap.',
        },
      ],
      explanation:
        'Throttling shows in `cpu.stat` as `nr_throttled` and `throttled_usec`. It appears as latency spikes, not as errors.',
    },
  ],
  checklist: [
    'Each memory-heavy service has `MemoryMax` (or a container limit), and `MemoryHigh` sits below it.',
    'Runtime heap limits, such as `--max-old-space-size` or `-Xmx`, are well below the cgroup limit.',
    'No service sets `OOMScoreAdjust=-1000` except the database postmaster or the host agents, and each value has a reason.',
    'Limits come from measured peak usage under load, not from a guess.',
    'Alerts use `memory.events` `oom_kill` or the `OOMKilled` reason, not only the restart count.',
    'Databases do not share a host with services that have no memory limit.',
  ],
  glossary: ['cgroup', 'oom-killer', 'oom-score-adj', 'memory-high', 'psi', 'cpu-throttling'],
};
