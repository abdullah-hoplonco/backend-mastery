import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const diagrams: Diagram[] = [
  {
    id: 'd02-use-map',
    title: 'USE method: one tool per check',
    cols: 4,
    rows: 4,
    nodes: [
      { id: 'cpu', kind: 'service', label: 'CPU', col: 0, row: 0 },
      { id: 'cpu-u', kind: 'note', label: 'mpstat -P ALL 1', sub: 'utilization', col: 1, row: 0 },
      { id: 'cpu-s', kind: 'note', label: 'vmstat 1: r', sub: 'saturation', col: 2, row: 0 },
      { id: 'cpu-e', kind: 'note', label: 'perf, dmesg', sub: 'errors', col: 3, row: 0 },
      { id: 'mem', kind: 'service', label: 'Memory', col: 0, row: 1 },
      { id: 'mem-u', kind: 'note', label: 'free -m', sub: 'utilization', col: 1, row: 1 },
      { id: 'mem-s', kind: 'note', label: 'vmstat: si, so', sub: 'saturation, PSI', col: 2, row: 1 },
      { id: 'mem-e', kind: 'note', label: 'dmesg: oom-kill', sub: 'errors', col: 3, row: 1 },
      { id: 'disk', kind: 'datastore', label: 'Disk', col: 0, row: 2 },
      { id: 'disk-u', kind: 'note', label: 'iostat -xz 1', sub: 'utilization', col: 1, row: 2 },
      { id: 'disk-s', kind: 'note', label: 'iostat: aqu-sz', sub: 'saturation', col: 2, row: 2 },
      { id: 'disk-e', kind: 'note', label: 'dmesg: I/O error', sub: 'errors', col: 3, row: 2 },
      { id: 'net', kind: 'service', label: 'Network', col: 0, row: 3 },
      { id: 'net-u', kind: 'note', label: 'sar -n DEV 1', sub: 'utilization', col: 1, row: 3 },
      { id: 'net-s', kind: 'note', label: 'nstat, ss -s', sub: 'saturation', col: 2, row: 3 },
      { id: 'net-e', kind: 'note', label: 'ip -s link', sub: 'errors, drops', col: 3, row: 3 },
    ],
    edges: [],
    steps: [
      {
        caption: 'CPU: check utilization per core, then the run queue (`r` in `vmstat`). A run queue above the core count means saturation.',
        active: ['cpu', 'cpu-u', 'cpu-s', 'cpu-e'],
      },
      {
        caption: 'Memory: read the `available` column, not `free`. Swap activity (`si`, `so`) and PSI show saturation. OOM kills are the errors.',
        active: ['mem', 'mem-u', 'mem-s', 'mem-e'],
      },
      {
        caption: 'Disk: high `r_await` and a long queue (`aqu-sz`) show saturation. The kernel log shows device errors.',
        active: ['disk', 'disk-u', 'disk-s', 'disk-e'],
      },
      {
        caption: 'Network: throughput against the link or instance limit, then drops, retransmits, and interface errors.',
        active: ['net', 'net-u', 'net-s', 'net-e'],
      },
    ],
  },
  {
    id: 'd02-port-conflict',
    title: 'Port 8080 already in use',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'systemd', kind: 'service', label: 'systemd', sub: 'orders-api.service', col: 0, row: 1 },
      { id: 'old', kind: 'process', label: 'node (old)', sub: 'PID 3121, manual', col: 0, row: 0 },
      { id: 'sock', kind: 'service', label: 'socket *:8080', sub: 'LISTEN', col: 1, row: 0 },
      { id: 'new', kind: 'process', label: 'node (new)', sub: 'PID 4410', col: 1, row: 1 },
      { id: 'ss', kind: 'note', label: 'ss -ltnp', sub: 'pid=3121,fd=19', col: 2, row: 0 },
    ],
    edges: [
      { id: 'e-hold', from: 'old', to: 'sock', kind: 'link', label: 'fd 19' },
      { id: 'e-start', from: 'systemd', to: 'new', kind: 'sync', label: 'start' },
      { id: 'e-bind', from: 'new', to: 'sock', kind: 'sync', label: 'bind()' },
      { id: 'e-ss', from: 'ss', to: 'sock', kind: 'link' },
    ],
    steps: [
      {
        caption: 'An engineer started the service by hand during a test. That process, PID 3121, still holds the listening socket on port 8080.',
        active: ['old', 'e-hold', 'sock'],
      },
      {
        caption: 'systemd starts the service. The new process calls `bind()` on 8080 and gets `EADDRINUSE`. It exits, and systemd restarts it in a loop.',
        active: ['systemd', 'e-start', 'new', 'e-bind'],
        packet: 'e-bind',
        failed: ['e-bind', 'new'],
      },
      {
        caption: '`ss -ltnp` shows the owner of the socket: process name, PID, and descriptor.',
        active: ['ss', 'e-ss', 'sock'],
      },
      {
        caption: 'Check who owns PID 3121 with `systemctl status 3121`, stop it in the correct way, and let systemd start the managed copy.',
        active: ['old', 'systemd'],
      },
    ],
  },
];

export const glossary: GlossaryTerm[] = [
  {
    id: 'use-method',
    term: 'USE method',
    definition:
      'A check list for performance faults: for every resource, check Utilization, Saturation, and Errors. It finds the busy or failing resource before you look at code.',
  },
  {
    id: 'load-average',
    term: 'load average',
    definition:
      'The average number of tasks that run, wait to run, or wait in uninterruptible sleep, over 1, 5, and 15 minutes. On Linux it includes tasks that wait for disk I/O.',
  },
  {
    id: 'iowait',
    term: 'iowait',
    definition:
      'CPU time in which a CPU is idle and at least one task waits for disk I/O. A high value points to the disk, not to the CPU.',
  },
  {
    id: 'steal-time',
    term: 'steal time',
    definition:
      'CPU time that the hypervisor gave to other work while this VM wanted to run. High steal time makes a VM slow while its own processes look idle.',
    aws: 'EC2 burstable credits (CPUCreditBalance)',
    gcp: 'Shared-core machine types',
    azure: 'B-series burstable VMs',
  },
  {
    id: 'ebpf',
    term: 'eBPF',
    definition:
      'A kernel feature that runs small, verified programs on kernel events. Tools such as `bpftrace`, `execsnoop`, and `biolatency` use it to trace production hosts with low overhead.',
  },
];

export const lesson: Lesson = {
  id: '02.6',
  title: 'Diagnostic tools (concept level)',
  minutes: 22,
  objectives: [
    'Select the correct tool for six symptoms (high CPU, port in use, disk full, and others).',
    'Use the USE method to move from a symptom to the saturated resource.',
    'Identify diagnostic actions that make an incident worse or destroy evidence.',
  ],
  pretest: [
    {
      id: '02.6.p1',
      type: 'choice',
      exercise: 'recall',
      prompt: 'A service fails at start with `Error: listen EADDRINUSE: address already in use :::8080`. Which command shows which process holds the port?',
      options: [
        {
          id: 'a',
          text: '`ss -ltnp \'sport = :8080\'`',
          correct: true,
          why: '`ss` lists listening TCP sockets with the owner process and descriptor. `-p` needs root to show processes of other users.',
        },
        {
          id: 'b',
          text: '`netstat -i`',
          correct: false,
          why: '`-i` shows interface counters, not sockets. Engineers who remember "netstat" but not the flags pick this often.',
        },
        {
          id: 'c',
          text: '`ping localhost`',
          correct: false,
          why: '`ping` uses ICMP and does not know about ports.',
        },
        {
          id: 'd',
          text: '`top`',
          correct: false,
          why: '`top` shows CPU and memory per process. It does not show which process owns a socket.',
        },
      ],
      explanation: 'Each symptom has a tool that answers it directly. For sockets and ports, that tool is `ss`.',
    },
    {
      id: '02.6.p2',
      type: 'choice',
      exercise: 'predict',
      prompt: 'A 4-vCPU VM shows a load average of 12. `top` shows CPU use of 10% user and 70% iowait. Where is the bottleneck?',
      options: [
        {
          id: 'a',
          text: 'The disk: many tasks wait for I/O.',
          correct: true,
          why: 'On Linux, load average counts tasks in uninterruptible sleep, which are mostly waiting for disk. High iowait confirms it.',
        },
        {
          id: 'b',
          text: 'The CPU: 12 tasks for 4 vCPUs.',
          correct: false,
          why: 'This is the usual misread. If the CPU were the limit, user and system time would be near 100%, not 10%.',
        },
        {
          id: 'c',
          text: 'Memory: the host is swapping.',
          correct: false,
          why: 'Swapping is possible, but you need `vmstat` `si` and `so` to show it. The data here points to disk waits.',
        },
        {
          id: 'd',
          text: 'The network: requests wait for the database.',
          correct: false,
          why: 'Tasks that wait for a network reply sleep in an interruptible state. They do not add to the load average or to iowait.',
        },
      ],
      explanation:
        'A {{term:load-average}} above the core count with idle CPUs means that tasks wait for something other than CPU. On Linux, that is usually disk.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'At 02:10, the p99 latency of `orders-db-1` clients rises from 120 ms to 2.4 s. The CPU graph shows 18%. The on-call engineer asks an agent for help, and the agent proposes three commands: `strace -f -p` on PostgreSQL, a reboot, and an instance with more CPUs.',
    },
    {
      kind: 'p',
      text: 'You must choose which commands run on a production host, in which order, and which answer each one gives. A wrong tool costs time. A heavy tool can make the incident worse.',
    },
  ],
  segments: [
    {
      id: '02.6.s1',
      heading: 'Start with the resource, not the code',
      blocks: [
        {
          kind: 'p',
          text: 'The {{term:use-method}} gives you a fixed order. For every resource, check utilization, saturation, and errors. Saturation means work waits in a queue, and it explains latency better than utilization.',
        },
        {
          kind: 'diagram',
          diagramId: 'd02-use-map',
          caption: 'Step through the rows. Each cell is one check and the tool that answers it.',
        },
        {
          kind: 'p',
          text: 'A fixed first minute on a host helps. Run `uptime`, `dmesg -T | tail`, `vmstat 1`, `mpstat -P ALL 1`, `pidstat 1`, `iostat -xz 1`, `free -m`, and `sar -n DEV 1`. These commands are read-only and cheap.',
        },
      ],
    },
    {
      id: '02.6.s2',
      heading: 'CPU: load, iowait, and steal',
      blocks: [
        {
          kind: 'p',
          text: 'Linux load average counts tasks that run, wait for CPU, or wait in uninterruptible sleep. A high load with idle CPUs points to disk waits. Compare it with the number of vCPUs.',
        },
        {
          kind: 'table',
          head: ['Field in `top` or `vmstat`', 'High value means', 'Next tool'],
          rows: [
            ['`us`, `sy`', 'the CPU runs code', '`pidstat 1`, then `perf top`'],
            ['`wa`', '{{term:iowait}}: tasks wait for disk', '`iostat -xz 1`, `pidstat -d 1`'],
            ['`st`', '{{term:steal-time}}: the hypervisor runs other work', 'cloud metrics, instance type'],
            ['`r` above vCPU count', 'tasks wait for a CPU', '`pidstat 1`, check CPU limits'],
            ['`b`', 'tasks blocked in uninterruptible sleep', '`iostat`, `ps -eo state,pid,cmd`'],
          ],
        },
        {
          kind: 'ask',
          question: 'A burstable VM shows 40% `st` and its own processes use little CPU. What happened?',
          answer:
            'The VM used all its CPU credits, so the hypervisor holds it at the baseline rate. The time that the VM wanted but did not get shows as steal. Use a fixed-performance instance, or the unlimited credit mode, for steady load.',
        },
      ],
    },
    {
      id: '02.6.s3',
      heading: 'Ports and sockets',
      blocks: [
        {
          kind: 'p',
          text: '`EADDRINUSE` means another socket already listens on the address and port. Usually it is an old copy of the same service, or a second service with the same default port.',
        },
        {
          kind: 'diagram',
          diagramId: 'd02-port-conflict',
          caption: 'Step through a port conflict. The fix is to find the owner, not to pick a new port.',
        },
        {
          kind: 'artifact',
          artifact: {
            title: 'find the owner of port 8080',
            language: 'shell',
            lines: [
              "$ sudo ss -ltnp 'sport = :8080'",
              'State  Recv-Q Send-Q Local Address:Port Peer Address:Port Process',
              'LISTEN 0      511                *:8080            *:*     users:(("node",pid=3121,fd=19))',
              '$ systemctl status 3121 | head -1',
              '● session-14.scope - Session 14 of User deploy',
            ],
          },
        },
        {
          kind: 'p',
          text: 'Here the owner is a login session, not a service unit. Someone started the process by hand. Stop it, then let systemd own the service.',
        },
      ],
    },
    {
      id: '02.6.s4',
      heading: 'Disk and memory',
      blocks: [
        {
          kind: 'table',
          head: ['Symptom', 'Tool', 'What to read'],
          rows: [
            ['disk full', '`df -h` and `df -i`', 'blocks and inodes'],
            ['`df` and `du` disagree', '`lsof +L1`', 'deleted files that are still open'],
            ['which directory is large', '`du -xh --max-depth=2`', 'stay on one filesystem with `-x`'],
            ['slow disk', '`iostat -xz 1`', '`r_await`, `w_await`, `aqu-sz`'],
            ['memory low', '`free -m`', 'the `available` column'],
            ['process killed with no log', '`journalctl -k`', '`Killed process` lines'],
          ],
        },
        {
          kind: 'p',
          text: 'In `free -m`, a low `free` value is normal, because the kernel uses idle memory as page cache. The `available` column estimates the memory that new work can get. Alert on `available`.',
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'For NVMe disks and cloud volumes, `%util` near 100% does not prove saturation. These devices serve many requests in parallel. Use the wait time and the queue size.',
        },
      ],
    },
    {
      id: '02.6.s5',
      heading: 'Heavy tools and their cost',
      blocks: [
        {
          kind: 'p',
          text: 'Some tools change the system that they measure. The {{term:strace}} tool stops the process at every system call. A busy service can become 10 times slower or more. `tcpdump` on a busy interface uses CPU and fills a disk fast.',
        },
        {
          kind: 'table',
          head: ['Tool', 'Overhead', 'Use in production'],
          rows: [
            ['`vmstat`, `iostat`, `ss`, `free`', 'very low', 'yes, at any time'],
            ['`perf top`, `perf record -F 99`', 'low, sampling', 'yes, for a short time'],
            ['{{term:ebpf}} tools: `execsnoop`, `biolatency`', 'low', 'yes, on Linux 5.x and 6.x kernels'],
            ['`strace -f -p`', 'very high', 'only on a host out of rotation, with a time limit'],
            ['`tcpdump` with no filter', 'high, and fills disk', 'with a filter, a count limit, and a file size limit'],
          ],
        },
        {
          kind: 'ask',
          question: 'Why is a reboot a bad first action in an incident?',
          answer:
            'A reboot deletes the evidence: process state, open files, kernel messages in memory, and the volatile journal. The fault often returns, and you no longer know why. Collect the evidence first, then restart only the process that you identified.',
        },
      ],
    },
  ],
  worked: {
    title: 'High latency with idle CPUs',
    problem: [
      {
        kind: 'p',
        text: '`orders-db-1` is a 4-vCPU VM with PostgreSQL on an EBS gp3 volume: 3,000 IOPS and 125 MiB/s. At 02:10, the p99 query latency rises from 120 ms to 2.4 s. CPU use is 18%.',
      },
    ],
    steps: [
      {
        text: 'Run `uptime`. The load average is `9.8, 7.1, 3.2` on 4 vCPUs. It rises fast while the CPU is idle, so tasks wait for something other than CPU.',
        fade: 0,
      },
      {
        text: 'Run `vmstat 1`. The values are `r 1`, `b 8`, and `wa 62`. Eight tasks wait in uninterruptible sleep, so they wait for disk.',
        fade: 1,
      },
      {
        text: 'Run `iostat -xz 1`. The volume shows `rkB/s 127800`, `r_await 48.2`, `aqu-sz 31.5`. Reads are at the 125 MiB/s volume limit. Each read waits 48 ms, where 1 to 2 ms is normal for this volume.',
        fade: 1,
      },
      {
        text: 'Run `pidstat -d 1`. One `postgres` backend reads 120 MB/s. `pg_stat_activity` shows that it serves a `pg_dump` backup, which started at 02:05.',
        fade: 2,
      },
      {
        text: 'Mitigate: stop the dump, or move backups to a replica or to volume snapshots. Provisioning more gp3 throughput is a cost decision for later.',
        fade: 2,
      },
      {
        text: 'Verify: `r_await` returns to 1 to 2 ms, and the p99 latency returns to 120 ms.',
        fade: 0,
      },
    ],
    result:
      'The bottleneck was the throughput limit of the volume. A larger CPU instance would not change anything. Four read-only commands and one query found the cause in about two minutes.',
  },
  failureModes: [
    {
      title: 'The diagnostic tool causes the outage',
      symptom: 'Latency gets much worse while an engineer debugs the service. It returns to normal when the session ends.',
      signals:
        'The p99 graph shows a spike that starts and ends with the debug session. `ps` shows `strace -f -p 2411` on the host. `ps` often shows the traced process in state `t` (tracing stop).',
      fix: 'Use sampling tools such as `perf` or eBPF tools. Run `strace` only on an instance out of rotation, with a filter and a time limit such as `timeout 10`.',
    },
    {
      title: 'Low free memory read as a fault',
      symptom: 'An alert on "free memory below 5%" fires every day. The team adds RAM or restarts services, and the alert comes back.',
      signals:
        '`free -m` shows `free 412` but `available 9870` on a 16 GiB host. The `buff/cache` column is large, and PSI memory shows `some avg10=0.00`.',
      fix: 'Alert on `MemAvailable` and on memory pressure (PSI), not on `MemFree`. Page cache is memory in use for a reason, and the kernel gives it back when needed.',
    },
    {
      title: 'Steal time on a burstable instance',
      symptom: 'A service gets slow every afternoon. Its own CPU use looks low, and no deploy happened.',
      signals:
        '`top` shows `st` at 40%. The cloud metric `CPUCreditBalance` is at 0 at the same time.',
      fix: 'Move steady workloads to a fixed-performance instance type, or enable unlimited credits with a cost alert. Do not size by the burst rate.',
    },
  ],
  drill: {
    id: '02.6.d',
    type: 'defect',
    exercise: 'defect',
    prompt:
      'An agent wrote this runbook for disk alerts on the API hosts. The API writes its logs to `/var/log/api/` and keeps the files open. Find the defects.',
    artifact: {
      title: 'runbooks/api-disk-alert.md',
      language: 'markdown',
      lines: [
        '# Runbook: disk usage alert on api hosts (draft by agent)',
        '',
        '1. Check usage: `df -h /`',
        '2. If Use% is above 90%, find large directories:',
        '   `du -xh / --max-depth=2 | sort -h | tail -20`',
        '3. Delete the current app logs to free space:',
        '   `rm /var/log/api/*.log`',
        '4. Confirm with `df -h /` that usage is below 80%.',
        '5. If usage is still high, reboot the host to release space.',
        '6. Open a ticket with the output of steps 1 and 2.',
      ],
    },
    defects: [
      {
        lines: [3, 4],
        title: 'The runbook checks only blocks, not inodes.',
        why: 'An inode alert, or `ENOSPC` with free blocks, shows nothing in `df -h`. The responder sees 61% used and closes the alert while writes still fail.',
        fix: 'Run `df -h /` and `df -i /` together in step 1.',
      },
      {
        lines: [6, 7],
        title: '`rm` on open log files frees no space and destroys evidence.',
        why: 'The API keeps the files open, so the blocks stay allocated until the process closes them. The logs that explain the incident are gone.',
        fix: 'Truncate instead: `truncate -s 0 /var/log/api/app.log`, or rotate with a reopen signal. Check `lsof +L1` for files that are already deleted.',
      },
      {
        lines: [9],
        title: 'A host reboot is the escalation step.',
        why: 'A reboot drops all traffic on the host and deletes process state and volatile logs. The space is usually held by one process.',
        fix: 'Run `lsof +L1` to find the process that holds deleted files. Restart only that service, with a graceful drain.',
      },
    ],
    decoys: [
      {
        lines: [5],
        why: '`du -x` stays on one filesystem, so mounts such as `/proc` or network volumes do not distort the result. This is correct.',
      },
      {
        lines: [8],
        why: 'A verification step after the action is correct. It tells the responder if the action worked.',
      },
    ],
    explanation:
      'A runbook step must be safe on a live host and must keep evidence. Ask three questions for each command. Does it work on the real fault? Does it lose data? What does it cost the service?',
  },
  retrieval: [
    {
      id: '02.6.r1',
      type: 'match',
      exercise: 'recall',
      prompt: 'Match each symptom to the first tool that answers it.',
      pairs: [
        { id: 'a', left: 'One process uses a lot of CPU', right: '`pidstat 1`' },
        { id: 'b', left: 'Port already in use at start', right: '`ss -ltnp`' },
        { id: 'c', left: 'Disk full alert', right: '`df -h` and `df -i`' },
        { id: 'd', left: '`df` and `du` disagree', right: '`lsof +L1`' },
        { id: 'e', left: 'Process killed with no log line', right: '`journalctl -k`' },
        { id: 'f', left: 'High latency, high iowait', right: '`iostat -xz 1`' },
      ],
      explanation:
        'Pick the tool that answers the question directly. A general tool such as `top` gives a hint, but it rarely gives the proof.',
    },
    {
      id: '02.6.r2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        '`iostat -xz 1` on an NVMe volume shows `%util 99.8`, `r_await 0.3`, and `aqu-sz 0.9`. The service latency is normal. What do you conclude?',
      options: [
        {
          id: 'a',
          text: 'The disk is busy but not saturated. Requests do not wait.',
          correct: true,
          why: 'NVMe devices serve many requests in parallel. `%util` shows only that the device was busy at each moment. A wait of 0.3 ms and a short queue show no saturation.',
        },
        {
          id: 'b',
          text: 'The disk is saturated, and the volume needs more IOPS.',
          correct: false,
          why: 'This is the common misread of `%util`. Buying more IOPS here costs money and changes nothing.',
        },
        {
          id: 'c',
          text: 'The disk is failing.',
          correct: false,
          why: 'Device failures show as I/O errors in the kernel log and as very high wait times, not as normal latency.',
        },
        {
          id: 'd',
          text: 'The output is wrong, because `-z` hides the real values.',
          correct: false,
          why: '`-z` only hides devices with no activity. It does not change the values of active devices.',
        },
      ],
      explanation: 'For saturation, read the wait time and the queue size. `%util` is a valid saturation signal only for a device that serves one request at a time, such as one spinning disk.',
    },
    {
      id: '02.6.r3',
      type: 'order',
      exercise: 'order',
      prompt: 'A systemd service cannot start because port 8080 is in use. Put the steps in the correct order.',
      items: [
        { id: 'a', text: 'Run `ss -ltnp \'sport = :8080\'` to find the PID that holds the port.' },
        { id: 'b', text: 'Run `systemctl status <pid>` to find the unit or login session that owns the process.' },
        { id: 'c', text: 'Stop the old process through its owner: its unit, or a SIGTERM for a manual process.' },
        { id: 'd', text: 'Run `systemctl restart <unit>` to start the managed service.' },
        { id: 'e', text: 'Run `ss -ltnp` again and confirm that the new PID of the unit holds port 8080.' },
      ],
      explanation:
        'Identify before you stop. The process on the port can be a different, important service, and a blind `kill -9` can stop it without a drain.',
    },
    {
      id: '02.6.r4',
      type: 'choice',
      exercise: 'predict',
      prompt:
        '`free -m` on a 16 GiB host shows `total 15890, used 5120, free 412, buff/cache 10358, available 9870`. An alert says "free memory below 5%". What do you do?',
      options: [
        {
          id: 'a',
          text: 'Nothing urgent. About 9.6 GiB is available, and most of the rest is page cache that the kernel can give back.',
          correct: true,
          why: 'The `available` column is the real headroom. The kernel fills idle memory with cache on purpose.',
        },
        {
          id: 'b',
          text: 'Restart the largest service to free memory.',
          correct: false,
          why: 'A restart drops traffic, and it also empties useful cache. Reads then go to disk and get slower.',
        },
        {
          id: 'c',
          text: 'Run `echo 3 > /proc/sys/vm/drop_caches` to free the cache.',
          correct: false,
          why: 'This makes `free` look better and makes the system slower, because every cached read must go to disk again.',
        },
        {
          id: 'd',
          text: 'Order a larger instance.',
          correct: false,
          why: 'The host has plenty of available memory. A larger instance adds cost and gets the same alert, because the cache grows again.',
        },
      ],
      explanation: 'Change the alert to `MemAvailable` or to memory PSI. An alert that fires on normal behavior trains people to ignore alerts.',
    },
    {
      id: '02.6.r5',
      type: 'written',
      exercise: 'spec',
      prompt:
        'Your team lets an AI agent run diagnostic commands on production Linux hosts during incidents. Write the rules for the agent: what it may run, what it must not run, and how it reports.',
      modelAnswer: [
        'The agent may run read-only, low-overhead commands at any time: `uptime`, `vmstat`, `iostat`, `ss`, `df`, `free`, `journalctl`, `pidstat`.',
        'Commands with high overhead, such as `strace` and an unfiltered `tcpdump`, need human approval, a time limit, and a host out of rotation.',
        'The agent must not run commands that change state: no `kill`, `rm`, reboot, restart, or config change, without approval for each action.',
        'Before any approved change, the agent saves the evidence: command output, kernel log, and the list of open files.',
        'Each report shows the command, its output, and the conclusion, so that a human can verify every claim.',
      ],
      rubric: [
        { id: 'a', text: 'Allows a named list of read-only, low-overhead commands.' },
        { id: 'b', text: 'Puts high-overhead tools behind approval, a time limit, or a host out of rotation.' },
        { id: 'c', text: 'Forbids state-changing actions (kill, delete, restart, reboot) without approval for each action.' },
        { id: 'd', text: 'Requires the agent to keep evidence before any change.' },
        { id: 'e', text: 'Requires the report to show the commands and raw output next to each conclusion.' },
      ],
      passCount: 4,
      explanation:
        'A good rule set separates observation from action. Observation is cheap and safe. Action needs a human, because the agent cannot see the full cost of a restart or a delete.',
    },
  ],
  checklist: [
    'The agent or runbook names the resource it suspects and the tool that proves it, not only a fix.',
    'Every command in a runbook is read-only, or the step states its cost and needs approval.',
    'High-overhead tools (`strace`, unfiltered `tcpdump`) have a time limit and run on a host out of rotation.',
    'No runbook deletes open files or reboots a host as a normal step.',
    'Memory alerts use `available` memory or PSI, and disk alerts use wait time, not `%util` alone.',
    'Evidence (command output, kernel log) is saved before any restart.',
  ],
  glossary: ['use-method', 'load-average', 'iowait', 'steal-time', 'ebpf'],
};
