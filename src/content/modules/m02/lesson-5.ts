import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const diagrams: Diagram[] = [
  {
    id: 'd02-5-limit-sources',
    title: 'Where a process gets its rlimits',
    cols: 4,
    rows: 2,
    groups: [
      { id: 'g-login', label: 'login path', col: 0, row: 0, w: 4, h: 1 },
      { id: 'g-svc', label: 'service path', col: 0, row: 1, w: 4, h: 1 },
    ],
    nodes: [
      { id: 'lconf', kind: 'note', label: 'limits.conf', sub: '/etc/security', col: 0, row: 0 },
      { id: 'pam', kind: 'service', label: 'PAM session', sub: 'pam_limits', col: 1, row: 0 },
      { id: 'bash', kind: 'process', label: 'bash (ssh)', sub: 'nofile 65536', col: 2, row: 0 },
      { id: 'manual', kind: 'process', label: 'node (by hand)', sub: 'inherits 65536', col: 3, row: 0 },
      { id: 'unit', kind: 'note', label: 'unit file', sub: 'LimitNOFILE=4096', col: 0, row: 1 },
      { id: 'systemd', kind: 'service', label: 'systemd', sub: 'PID 1', col: 1, row: 1 },
      { id: 'svc', kind: 'process', label: 'orders-api', sub: 'nofile 4096', col: 2, row: 1 },
      { id: 'proc', kind: 'note', label: '/proc/PID/limits', sub: 'the real values', col: 3, row: 1 },
    ],
    edges: [
      { id: 'e-read', from: 'lconf', to: 'pam', kind: 'link', label: 'reads' },
      { id: 'e-set', from: 'pam', to: 'bash', kind: 'sync', label: 'setrlimit' },
      { id: 'e-fork', from: 'bash', to: 'manual', kind: 'sync', label: 'fork + exec' },
      { id: 'e-unit', from: 'unit', to: 'systemd', kind: 'link', label: 'reads' },
      { id: 'e-start', from: 'systemd', to: 'svc', kind: 'sync', label: 'setrlimit+exec' },
      { id: 'e-check', from: 'proc', to: 'svc', kind: 'link', label: 'shows' },
    ],
    steps: [
      {
        caption: 'An SSH login goes through PAM. The `pam_limits` module reads `/etc/security/limits.conf` and sets the limits of the login shell.',
        active: ['lconf', 'e-read', 'pam', 'e-set', 'bash'],
        packet: 'e-set',
      },
      {
        caption: 'A process that you start from that shell inherits its limits. A test by hand shows 65536 open files.',
        active: ['bash', 'e-fork', 'manual'],
        packet: 'e-fork',
      },
      {
        caption: 'systemd starts a service without PAM. It sets the limits from the unit file, or its own defaults, before it runs the program.',
        active: ['unit', 'e-unit', 'systemd', 'e-start', 'svc'],
        packet: 'e-start',
      },
      {
        caption: 'The service never sees `limits.conf`. Read `/proc/<pid>/limits` of the running service to know the real values.',
        active: ['proc', 'e-check', 'svc'],
        failed: ['lconf'],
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
      'A kernel group of processes with shared limits and accounting for memory, CPU, I/O, and process count. systemd runs each service in its own cgroup. Module M15 teaches cgroup limits.',
    aws: 'ECS task and container limits',
    gcp: 'Cloud Run memory and CPU limits',
    azure: 'Container Apps resource limits',
  },
  {
    id: 'memory-overcommit',
    term: 'memory overcommit',
    definition:
      'The Linux default that lets processes reserve more memory than the host has. The kernel gives a physical page only at the first write, so a shortage appears later as an OOM kill.',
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
    id: 'psi',
    term: 'pressure stall information (PSI)',
    definition:
      'Kernel counters that show the share of time tasks wait for CPU, memory, or I/O. Read them in `/proc/pressure/`.',
  },
];

export const lesson: Lesson = {
  id: '02.5',
  title: 'Resource limits: ulimit and the host OOM killer',
  minutes: 24,
  objectives: [
    'Predict which process the OOM killer stops. Identify the evidence in kernel logs.',
    'Find where a service gets its per-process limits, and predict the error when it reaches one.',
    'Tell a host OOM kill from a runtime heap error by the exit code and the log lines.',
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
      exercise: 'predict',
      prompt:
        'A host has 16 GiB of RAM and no swap. `MemAvailable` is 2 GiB. A process calls `malloc` for 4 GiB, then writes to all of it. When does the problem appear?',
      options: [
        {
          id: 'a',
          text: 'The `malloc` succeeds. The problem appears during the writes, when the kernel runs out of pages and starts the OOM killer.',
          correct: true,
          why: 'With the default overcommit mode, the kernel accepts the reservation. It gives a physical page only at the first write to it.',
        },
        {
          id: 'b',
          text: 'The `malloc` returns NULL at once, and the process handles the error.',
          correct: false,
          why: 'The default heuristic refuses only a request that is larger than all RAM and swap. Code that expects NULL never sees it, so its error path does not help.',
        },
        {
          id: 'c',
          text: 'The kernel kills the process at the `malloc` call.',
          correct: false,
          why: 'A reservation uses no physical memory, so nothing runs out at the call. The kill can come later, and it can hit a different process.',
        },
        {
          id: 'd',
          text: 'The kernel moves other processes to disk to make space.',
          correct: false,
          why: 'Without swap, the kernel cannot move anonymous memory to disk. It can only drop page cache, and then it must kill.',
        },
      ],
      explanation:
        'With {{term:memory-overcommit}}, a memory shortage does not show as an error code. It shows as a SIGKILL, often to another process.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'At 02:40, `report-worker` disappears from `vm-app-1`, an 8 GiB VM with no swap. The service log stops in the middle of a job and has no error line. systemd restarts it, and 20 minutes later it disappears again.',
    },
    {
      kind: 'p',
      text: 'During the same night, `redis-server` on the same VM also restarts once. No service on the VM has a memory limit. An agent proposes to double the RAM. Before you approve a cost, you need the evidence: which limit was reached, and who stopped the processes.',
    },
  ],
  segments: [
    {
      id: '02.5.s1',
      heading: 'Per-process limits and where they come from',
      blocks: [
        {
          kind: 'p',
          text: 'An {{term:rlimit}} is a limit on one process. The kernel enforces the soft value. The hard value is the ceiling: a process without root can raise its soft value up to the hard value, but not above it.',
        },
        {
          kind: 'table',
          head: ['Limit', 'Shell', 'Unit file', 'At the limit'],
          rows: [
            ['`RLIMIT_NOFILE`: open descriptors', '`ulimit -n`', '`LimitNOFILE=`', '`EMFILE` on `open`, `socket`, `accept`'],
            ['`RLIMIT_NPROC`: processes and threads of the user', '`ulimit -u`', '`LimitNPROC=`', '`EAGAIN` on `fork` or a new thread'],
            ['`RLIMIT_CORE`: core file size', '`ulimit -c`', '`LimitCORE=`', 'no core dump after a crash'],
            ['`RLIMIT_STACK`: main thread stack', '`ulimit -s`', '`LimitSTACK=`', '`SIGSEGV` at deep recursion'],
            ['`RLIMIT_AS`: virtual memory', '`ulimit -v`', '`LimitAS=`', '`ENOMEM` from `mmap` and `malloc`'],
          ],
        },
        {
          kind: 'p',
          text: 'A child process inherits the limits of its parent. So the review question is: which process set the limits of this service? Under systemd, the answer is the unit file, or the systemd defaults.',
        },
        {
          kind: 'diagram',
          diagramId: 'd02-5-limit-sources',
          caption: 'Step through both paths. A test from an SSH shell shows the login limits, not the service limits.',
        },
        {
          kind: 'notice',
          level: 'caution',
          text: '`/etc/security/limits.conf` applies only to PAM login sessions, such as SSH. A systemd service never reads it. Set the limit in the unit file, then check `/proc/<pid>/limits`.',
        },
        {
          kind: 'ask',
          question: 'Two services run as the same user `reports`, with `LimitNPROC=512`. Why can one service stop the other from starting threads?',
          answer:
            'The kernel counts all processes and threads of the user on the whole host. It compares that count with the limit of the process that calls `fork` or creates a thread. A busy service uses up the shared budget. Give each service its own user.',
        },
        {
          kind: 'notice',
          level: 'note',
          text: 'Limits for a whole service or container, such as `MemoryMax=`, use {{term:cgroup|cgroups}}, which module M15 teaches.',
        },
      ],
    },
    {
      id: '02.5.s2',
      heading: 'When the host runs out of memory',
      blocks: [
        {
          kind: 'p',
          text: 'Linux uses {{term:memory-overcommit}} by default (`vm.overcommit_memory=0`). The kernel gives a physical page only when a process first writes to it. When no free page exists, the kernel reclaims memory. It drops clean {{term:page-cache}} pages and writes dirty ones to disk. With swap, it also moves anonymous pages out. Only when reclaim fails does it run the {{term:oom-killer}}.',
        },
        {
          kind: 'artifact',
          artifact: {
            title: 'cat /proc/pressure/memory, 3 minutes before an OOM kill',
            language: 'shell',
            lines: [
              '$ cat /proc/pressure/memory',
              'some avg10=41.27 avg60=22.84 avg300=7.19 total=91234412',
              'full avg10=28.65 avg60=14.02 avg300=4.11 total=60411873',
            ],
          },
        },
        {
          kind: 'p',
          text: '{{term:psi}} shows the share of time in which tasks stall for memory. The `some` line means at least one task waits. The `full` line means all non-idle tasks wait at the same time.',
        },
        {
          kind: 'ask',
          question: 'Why does a host often become slow some minutes before the OOM kill?',
          answer:
            'Reclaim drops the page cache, so reads that were in memory now go to disk. Then it drops the code pages of running programs, and the programs read them back again and again. Latency and PSI rise before any process is killed.',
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
            ['default for a new process', '0, or the value of its parent'],
            ['systemd `OOMScoreAdjust=`', 'any value from -1000 to 1000'],
            ['OpenSSH `sshd` listener', '-1000, so that you can still log in'],
            ['PostgreSQL unit in the PGDG RPM packages', '-1000 for the postmaster; backends reset to 0'],
          ],
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'A child process inherits `oom_score_adj`. A value of -1000 on a service makes every process that it starts exempt too, such as a browser or a shell command.',
        },
      ],
    },
    {
      id: '02.5.s4',
      heading: 'Read the evidence',
      blocks: [
        {
          kind: 'p',
          text: 'An OOM kill leaves no line in the log of the victim, because SIGKILL gives it no time. The evidence is in the kernel log and in the systemd log. Read them with `journalctl -k` and `journalctl -u <unit>`.',
        },
        {
          kind: 'artifact',
          artifact: {
            title: 'journalctl -k and journalctl -u report-worker (Linux 6.6)',
            language: 'log',
            lines: [
              '[183422.120311] redis-server invoked oom-killer: gfp_mask=0x140cca(GFP_HIGHUSER_MOVABLE|__GFP_COMP), order=0, oom_score_adj=0',
              '[183422.120688] oom-kill:constraint=CONSTRAINT_NONE,nodemask=(null),cpuset=/,mems_allowed=0,global_oom,task_memcg=/system.slice/report-worker.service,task=node,pid=48213,uid=998',
              '[183422.120731] Out of memory: Killed process 48213 (node) total-vm:22873420kB, anon-rss:3301112kB, file-rss:31244kB, shmem-rss:0kB, UID:998 pgtables:7520kB oom_score_adj:0',
              "Nov 30 02:40:12 vm-app-1 systemd[1]: report-worker.service: A process of this unit has been killed by the OOM killer.",
              'Nov 30 02:40:12 vm-app-1 systemd[1]: report-worker.service: Main process exited, code=killed, status=9/KILL',
              "Nov 30 02:40:12 vm-app-1 systemd[1]: report-worker.service: Failed with result 'oom-kill'.",
            ],
          },
        },
        {
          kind: 'table',
          head: ['Evidence', 'Meaning'],
          rows: [
            ['`Out of memory: Killed process` with `global_oom`', 'the whole host ran out of memory'],
            ['`Memory cgroup out of memory` with `CONSTRAINT_MEMCG`', 'a cgroup limit was reached (module M15)'],
            ["systemd: `Failed with result 'oom-kill'`", 'the kernel killed a process of this unit'],
            ['`JavaScript heap out of memory`, `status=6/ABRT`, exit code 134', 'the V8 heap limit, not the kernel'],
            ['`systemd-oomd[...]: Killed ... due to memory pressure`', 'systemd-oomd acted on PSI before the kernel'],
          ],
        },
        {
          kind: 'ask',
          question: 'In the log above, why is the `anon-rss` value the important one?',
          answer:
            'Anonymous memory is the heap and other private data. Without swap, the kernel cannot drop it. 3,301,112 kB is about 3.2 GiB, or 40% of the 8 GiB host. The worker holds the largest share of memory that the kernel cannot free.',
        },
      ],
    },
  ],
  worked: {
    title: 'Predict the victim and confirm it',
    problem: [
      {
        kind: 'p',
        text: 'The VM `vm-app-1` has 8 GiB of RAM and no swap. No service has a memory limit. The table shows the processes when memory runs out.',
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
        text: 'Find the scope. No service has a memory limit, so this is a host-wide OOM, and every process is in scope.',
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
        text: 'Predict: the kernel stops `report-worker`. The worker restarts, grows again, and is the victim of the next OOM too. The Redis restart is a separate event, so find its own `Killed process` line before you explain it.',
        fade: 1,
      },
      {
        text: 'Confirm: `journalctl -k | grep -e oom-kill: -e "Killed process"` shows `global_oom` and `Out of memory: Killed process 48213 (node)`.',
        fade: 2,
      },
      {
        text: 'Decide: set `OOMScoreAdjust=500` on `report-worker`, so it stays the first victim. Lower its job concurrency, then find why it grows.',
        fade: 2,
      },
    ],
    result:
      'More RAM would only delay the fault. The kernel log names the victim and the scope. A positive `oom_score_adj` and fewer parallel jobs protect Redis now, and a per-service memory limit is the stronger fix.',
  },
  failureModes: [
    {
      title: 'Host OOM stops the database',
      symptom: 'Other processes on a shared host use more memory. The database restarts, and all its connections drop.',
      signals:
        'PostgreSQL logs `server process (PID 4122) was terminated by signal 9: Killed`, then `terminating any other active server processes`, then crash recovery. The kernel log shows `constraint=CONSTRAINT_NONE`.',
      fix: 'Run the database on its own host, or bound the memory of the other services. For PostgreSQL, set `OOMScoreAdjust=-1000` for the postmaster. Set `PG_OOM_ADJUST_FILE=/proc/self/oom_score_adj` and `PG_OOM_ADJUST_VALUE=0`, so that its backends stay killable.',
    },
    {
      title: 'Thread limit of the user reached',
      symptom: 'A worker cannot start child processes or threads. Some jobs fail and others work, and the failures grow with concurrency.',
      signals:
        'The service logs `Error: spawn /usr/lib/chromium/chromium EAGAIN`. The count from `ps -L -u reports --no-headers | wc -l` is close to `Max processes` in `/proc/<pid>/limits`.',
      fix: 'Count the threads of the whole user at peak load. Set `LimitNPROC=` above that count with a margin, bound the concurrency, and give each service its own user.',
    },
    {
      title: 'A heap error read as a memory shortage',
      symptom: 'The service crashes on large requests, and the team asks for a larger VM.',
      signals:
        'The log ends with `FATAL ERROR: Reached heap limit Allocation failed - JavaScript heap out of memory`. systemd shows `status=6/ABRT`. Host `MemAvailable` stays at 5 GiB, and the kernel log has no OOM line.',
      fix: 'Treat it as a runtime limit or a {{term:memory-leak}}, not a host problem. Stream large data or bound the request size. Raise `--max-old-space-size` only after a measurement, and keep it below the free host memory.',
    },
  ],
  drill: {
    id: '02.5.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt:
      'An agent wrote this unit file. Each render starts a Chromium instance with about 40 threads and up to 350 MiB. Node.js itself uses about 10 threads. Find the defects.',
    artifact: {
      title: 'deploy/report-worker.service',
      language: 'text',
      lines: [
        '# deploy/report-worker.service (agent PR #611)',
        '# vm-rpt-1: 16 GiB RAM, no swap. PostgreSQL 16 on the same VM uses about 6 GiB.',
        '[Unit]',
        'Description=Report worker (PDF rendering with headless Chromium)',
        'After=network-online.target postgresql.service',
        '',
        '[Service]',
        'User=reports',
        'Group=reports',
        '# large reports build the whole dataset in memory',
        'ExecStart=/usr/bin/node --max-old-space-size=12288 /opt/reports/worker.js',
        'Environment=WORKER_CONCURRENCY=8',
        '# Chromium opens many sockets and files',
        'LimitNOFILE=65536',
        '# guard against a fork loop in the renderer',
        'LimitNPROC=128',
        '# batch work: let the OOM killer pick this service first',
        'OOMScoreAdjust=300',
        'Restart=on-failure',
        'RestartSec=5',
        '',
        '[Install]',
        'WantedBy=multi-user.target',
      ],
    },
    defects: [
      {
        lines: [11],
        title: 'The V8 heap limit (12 GiB) is larger than the memory that the host can give.',
        why: 'PostgreSQL uses about 6 GiB and 8 renders use up to 2.8 GiB, so the heap has less than 7 GiB. V8 never reaches its limit and never reports a heap error. The host runs out first: reclaim slows PostgreSQL, then the OOM killer sends SIGKILL. The jobs stop with no error line.',
        fix: 'Set the heap limit below the free host memory, for example `--max-old-space-size=4096`. Stream large reports instead of loading the whole dataset.',
      },
      {
        lines: [16, 12],
        title: '`LimitNPROC=128` is lower than the threads that the worker needs.',
        why: 'The limit counts every thread of the user `reports`. Eight renders need about 8 × 40 + 10 = 330 threads. From the third parallel render on, Chromium cannot create threads or processes and fails with `EAGAIN`. Jobs fail at random under load.',
        fix: 'Measure the thread count at peak and set the limit above it with a margin, for example `LimitNPROC=1024`. Bound the job concurrency in the worker.',
      },
    ],
    decoys: [
      {
        lines: [14],
        why: 'A high descriptor limit is normal for a service with many sockets. Unused descriptor slots cost almost nothing.',
      },
      {
        lines: [18],
        why: 'A positive value marks the batch worker as the first victim. On a shared host, this protects PostgreSQL. This is correct.',
      },
    ],
    explanation:
      'Every limit must fit the real workload and the host. A runtime limit above the host memory hides the error behind a SIGKILL. A thread limit below the peak thread count turns load into random job failures.',
  },
  retrieval: [
    {
      id: '02.5.r1',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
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
          why: '-1000 exempts the postmaster. Its backends can still be selected if they have a higher value.',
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
      proofs: ['e', 'a'],
      prompt:
        'You are on call. At 11:20, all `orders-api` requests fail for 40 s with `Connection terminated unexpectedly`. Then the database recovers by itself. The VM `vm-db-1` has 16 GiB, no swap, PostgreSQL 16, and a report worker. Work through the evidence.',
      steps: [
        {
          id: 's1',
          situation: [
            {
              kind: 'artifact',
              artifact: {
                title: 'PostgreSQL log, vm-db-1',
                language: 'log',
                lines: [
                  '2026-11-30 11:20:04.311 UTC [1187] LOG:  server process (PID 52210) was terminated by signal 9: Killed',
                  '2026-11-30 11:20:04.312 UTC [1187] LOG:  terminating any other active server processes',
                  '2026-11-30 11:20:04.402 UTC [1187] LOG:  all server processes terminated; reinitializing',
                  '2026-11-30 11:20:04.455 UTC [52391] LOG:  database system was interrupted; last known up at 2026-11-30 11:15:01 UTC',
                  '2026-11-30 11:20:04.871 UTC [52391] LOG:  database system was not properly shut down; automatic recovery in progress',
                  '2026-11-30 11:20:41.930 UTC [1187] LOG:  database system is ready to accept connections',
                ],
              },
            },
          ],
          prompt: 'What is the best first hypothesis?',
          options: [
            {
              id: 'a',
              text: 'Something sent SIGKILL to one backend, most probably the kernel OOM killer. The postmaster then restarted all backends.',
              correct: true,
              why: 'Signal 9 comes from outside the process. After a backend dies this way, the postmaster stops all backends, because shared memory can be damaged, and runs crash recovery.',
            },
            {
              id: 'b',
              text: 'A query hit a bug in PostgreSQL and crashed the server.',
              correct: false,
              why: 'A bug in the server code shows as signal 11 (segmentation fault) or signal 6 (abort). Signal 9 comes from another process or from the kernel.',
            },
            {
              id: 'c',
              text: 'An operator restarted PostgreSQL.',
              correct: false,
              why: 'A restart logs `received fast shutdown request` and a clean shutdown. This log shows a crash and recovery.',
            },
            {
              id: 'd',
              text: 'The disk is full.',
              correct: false,
              why: 'A full disk gives `No space left on device` and a `PANIC` on a WAL write. It does not kill a backend with signal 9.',
            },
          ],
        },
        {
          id: 's2',
          situation: [
            {
              kind: 'metric',
              chart: {
                title: 'Memory on vm-db-1',
                unit: 'GiB',
                x: ['11:00', '11:04', '11:08', '11:12', '11:16', '11:20', '11:24'],
                series: [
                  { label: 'MemAvailable', points: [6.3, 5.1, 3.9, 2.7, 1.5, 0.1, 1.2] },
                  { label: 'report-worker RSS', points: [0.7, 1.9, 3.1, 4.3, 5.5, 6.6, 7.0] },
                ],
              },
            },
            {
              kind: 'artifact',
              artifact: {
                title: 'journalctl -k and process check',
                language: 'log',
                lines: [
                  '[90211.402118] oom-kill:constraint=CONSTRAINT_NONE,nodemask=(null),cpuset=/,mems_allowed=0,global_oom,task_memcg=/system.slice/postgresql.service,task=postgres,pid=52210,uid=114',
                  '[90211.402177] Out of memory: Killed process 52210 (postgres) total-vm:4521188kB, anon-rss:181220kB, file-rss:10240kB, shmem-rss:3920112kB, UID:114 pgtables:8044kB oom_score_adj:0',
                  '$ cat /proc/$(pgrep -f worker.js)/oom_score_adj',
                  '-1000',
                ],
              },
            },
          ],
          prompt: 'The report worker uses the most memory. Why did the kernel kill a PostgreSQL backend?',
          options: [
            {
              id: 'a',
              text: 'The worker has `oom_score_adj` -1000, so the kernel cannot select it. The backend, with its shared buffers in its RSS, had the next highest score.',
              correct: true,
              why: 'A value of -1000 removes the worker from the candidates. The backend counts 3.9 GiB of shared memory in its RSS, so it scores high.',
            },
            {
              id: 'b',
              text: 'The PostgreSQL backend asked for the last page, so the kernel killed it.',
              correct: false,
              why: 'The requester is not the victim by rule. The kernel selects by score among the candidates.',
            },
            {
              id: 'c',
              text: 'PostgreSQL has a memory limit, and the backend reached it.',
              correct: false,
              why: 'The log shows `CONSTRAINT_NONE` and `global_oom`. The whole host ran out, not a limit of one service.',
            },
            {
              id: 'd',
              text: 'The kernel kills database processes first to protect the other services.',
              correct: false,
              why: 'The kernel has no rule for process types. Only the score and `oom_score_adj` decide.',
            },
          ],
        },
        {
          id: 's3',
          situation: [
            {
              kind: 'p',
              text: 'The worker uses 7.0 GiB and still grows by about 100 MiB per minute. MemAvailable is 1.2 GiB. A change last week added `OOMScoreAdjust=-1000` to the worker unit, with the comment "jobs are expensive".',
            },
          ],
          prompt: 'What do you do first?',
          options: [
            {
              id: 'a',
              text: 'Stop the report worker now, then remove `OOMScoreAdjust=-1000` from its unit before you start it again.',
              correct: true,
              why: 'The next OOM is about 12 minutes away, and it would kill PostgreSQL again. Stopping the worker frees the memory at once, and the unit fix makes the worker the next victim.',
            },
            {
              id: 'b',
              text: 'Restart PostgreSQL to give it fresh memory.',
              correct: false,
              why: 'A restart drops all connections again and frees nothing that the worker holds. The worker keeps growing, and the next OOM hits PostgreSQL again.',
            },
            {
              id: 'c',
              text: 'Set `OOMScoreAdjust=-1000` on PostgreSQL too.',
              correct: false,
              why: 'The OOM then selects the next candidate, such as `orders-api` or a monitoring agent. The outage moves to another service, and the worker keeps growing.',
            },
            {
              id: 'd',
              text: 'Resize the VM to 32 GiB.',
              correct: false,
              why: 'A resize stops the database VM, which is a planned outage now. The growth continues, so a larger VM only delays the next OOM.',
            },
          ],
        },
      ],
      debrief: [
        'Signal 9 in the PostgreSQL log pointed to an outside kill, so the next place to look was the kernel log.',
        'The kernel log and `oom_score_adj` showed why the victim was not the largest process.',
        'The first action removed the growing process from the host. The config fix and the leak hunt came after.',
      ],
      explanation:
        'A -1000 on the wrong process moves every OOM kill to another service. Prove the scope and the victim from the kernel log before you change any limit.',
    },
    {
      id: '02.5.r3',
      type: 'match',
      exercise: 'recall',
      proofs: ['e'],
      prompt: 'Match each piece of evidence to its cause.',
      pairs: [
        { id: 'a', left: '`Out of memory: Killed process` with `global_oom`', right: 'the whole host ran out of memory' },
        { id: 'b', left: '`JavaScript heap out of memory`, exit code 134', right: 'the V8 heap limit was reached' },
        { id: 'c', left: '`Error: spawn /usr/bin/gs EAGAIN`', right: 'a process or thread limit was reached' },
        { id: 'd', left: '`Error: accept EMFILE`', right: 'the open-file limit of the process was reached' },
      ],
      explanation:
        'Each limit leaves a different trace. Read the trace before you decide which limit to change.',
    },
    {
      id: '02.5.r4',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['a'],
      prompt:
        'A host has 8 GiB of RAM and no swap. A process uses 2 GiB and has `oom_score_adj` 250. What is its OOM score in per mille, with the formula `1000 × usage / total + oom_score_adj`?',
      unit: 'points',
      answer: 500,
      tolerance: { kind: 'abs', value: 10 },
      steps: ['Memory share: 2 / 8 = 0.25.', 'Base score: 1000 × 0.25 = 250.', 'Add the adjustment: 250 + 250 = 500.'],
      explanation:
        'A process with 4 GiB and adjustment 0 also scores 500. The adjustment can make a small process the first victim.',
    },
    {
      id: '02.5.r5',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'In an SSH login as `reports`, `ulimit -n` prints 65536, from `/etc/security/limits.d/reports.conf`. A Python worker runs as `reports` under systemd 255, with no `Limit*=` lines. What does `/proc/<pid>/limits` show for `Max open files`?',
      options: [
        {
          id: 'a',
          text: 'Soft 1024 and hard 524288: the systemd defaults.',
          correct: true,
          why: 'systemd does not use PAM to start a service, so `limits.conf` has no effect. Since version 240, systemd gives services a soft limit of 1024 and a hard limit of 524288.',
        },
        {
          id: 'b',
          text: 'Soft and hard 65536, from `limits.conf`.',
          correct: false,
          why: 'This is the most common mistake. The SSH test shows the login path, and the service never takes that path.',
        },
        {
          id: 'c',
          text: '65536, but only after a reboot.',
          correct: false,
          why: 'A reboot does not change the path. systemd still starts the service without PAM.',
        },
        {
          id: 'd',
          text: 'The host-wide value of `fs.file-max`.',
          correct: false,
          why: '`fs.file-max` is a limit for the whole host. It is not the per-process limit.',
        },
      ],
      explanation:
        'Read `/proc/<pid>/limits` of the running service to know its real limits. A shell test proves only the limits of the shell.',
    },
  ],
  checklist: [
    'Each limit that the service needs is in its unit file; `limits.conf` changes do not apply to systemd services.',
    '`LimitNPROC=` covers all threads of the user at peak load, and each service has its own user.',
    'Runtime heap limits, such as `--max-old-space-size`, fit in the free host memory next to the other services.',
    'No service sets `OOMScoreAdjust=-1000` except the database postmaster or host agents, and each value has a reason.',
    'Batch workers on a shared host have a positive `OOMScoreAdjust`, so they are the first victims.',
    'Alerts watch `MemAvailable` and memory PSI, and an OOM line in the kernel log reaches a human.',
  ],
  glossary: ['cgroup', 'memory-overcommit', 'oom-killer', 'oom-score-adj', 'psi'],
};
