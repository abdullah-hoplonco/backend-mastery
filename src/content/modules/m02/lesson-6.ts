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
  {
    id: 'd02-6-dns-path',
    title: 'Name lookup from a Node.js service',
    cols: 4,
    rows: 2,
    groups: [{ id: 'g-host', label: 'host vm-co-4', col: 0, row: 0, w: 2, h: 2 }],
    nodes: [
      { id: 'app', kind: 'process', label: 'checkout', sub: 'dns.lookup()', col: 0, row: 0 },
      { id: 'gai', kind: 'process', label: 'getaddrinfo', sub: 'libuv thread', col: 1, row: 0 },
      { id: 'hosts', kind: 'note', label: '/etc/hosts', sub: 'read first', col: 1, row: 1 },
      { id: 'vpc', kind: 'external', label: 'VPC resolver', sub: '10.0.0.2:53', col: 2, row: 0 },
      { id: 'auth', kind: 'external', label: 'authoritative', sub: 'Route 53 zone', col: 3, row: 0 },
      { id: 'limit', kind: 'note', label: '1,024 pkt/s', sub: 'per interface', col: 2, row: 1 },
    ],
    edges: [
      { id: 'e-call', from: 'app', to: 'gai', kind: 'sync', label: 'lookup' },
      { id: 'e-hosts', from: 'gai', to: 'hosts', kind: 'link', label: 'files' },
      { id: 'e-query', from: 'gai', to: 'vpc', kind: 'sync', label: 'UDP query' },
      { id: 'e-rec', from: 'vpc', to: 'auth', kind: 'sync', label: 'recursion' },
    ],
    steps: [
      {
        caption: 'The service calls `dns.lookup()`. Node.js runs `getaddrinfo` on one of the 4 threads of the libuv pool, so the event loop does not wait.',
        active: ['app', 'e-call', 'gai'],
        packet: 'e-call',
      },
      {
        caption: 'The file `/etc/nsswitch.conf` says `hosts: files dns`. So the library reads `/etc/hosts` first.',
        active: ['gai', 'e-hosts', 'hosts'],
      },
      {
        caption: 'With no match, the library sends a UDP query to the server in `/etc/resolv.conf`. On AWS, this is the VPC resolver.',
        active: ['gai', 'e-query', 'vpc'],
        packet: 'e-query',
      },
      {
        caption: 'The resolver answers from its cache, or asks the authoritative servers. The address goes back to the service.',
        active: ['vpc', 'e-rec', 'auth'],
        packet: 'e-rec',
      },
      {
        caption: 'Above 1,024 packets per second from one interface, the resolver drops queries. The library waits 5 s and sends the query again.',
        active: ['gai', 'vpc', 'limit'],
        failed: ['e-query'],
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
  {
    id: 'getaddrinfo',
    term: 'getaddrinfo',
    definition:
      'The C library function that turns a host name into addresses. It follows `/etc/nsswitch.conf`, reads `/etc/hosts`, and asks the DNS servers in `/etc/resolv.conf`. Node.js `dns.lookup()` uses it.',
  },
];

export const lesson: Lesson = {
  id: '02.6',
  title: 'Diagnostic tools (concept level)',
  minutes: 25,
  objectives: [
    'Select the correct tool for six symptoms: high CPU, memory growth, port in use, disk full, slow disk I/O, and DNS failure.',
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
          text: "`ss -ltnp 'sport = :8080'`",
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
          text: 'Start each host check with cheap, read-only commands: `uptime`, `dmesg -T | tail`, `vmstat 1`, `mpstat -P ALL 1`, `pidstat 1`, `iostat -xz 1`, `free -m`, and `sar -n DEV 1`. Other tools change the system that they measure. The {{term:strace}} tool stops the process at every system call, so a busy service can become 10 or more times slower.',
        },
        {
          kind: 'table',
          head: ['Tool', 'Overhead', 'Use in production'],
          rows: [
            ['`vmstat`, `iostat`, `ss`, `free`, `dig`', 'very low', 'yes, at any time'],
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
    {
      id: '02.6.s2',
      heading: 'High CPU: find the process, then the function',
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
          kind: 'p',
          text: 'When `us` is high, `pidstat 1` names the process. Then `perf top` or a {{term:flame-graph}} names the function. One core at 100% while the other cores are idle points to one busy thread, such as a Node.js event loop.',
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
      heading: 'Memory growth: a leak or the page cache',
      blocks: [
        {
          kind: 'p',
          text: 'Two kinds of growth look the same on a "used memory" graph. The page cache grows because the kernel keeps file data in idle memory, and it gives that memory back on demand. A {{term:memory-leak}} grows the anonymous memory of one process, and that memory never comes back.',
        },
        {
          kind: 'metric',
          chart: {
            title: 'vm-api-2 over 6 hours',
            unit: 'GiB',
            x: ['08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00'],
            series: [
              { label: 'orders-api RSS', points: [0.4, 0.7, 1.0, 1.3, 1.6, 1.9, 2.2] },
              { label: 'host buff/cache', points: [2.0, 4.6, 6.9, 8.8, 9.0, 8.9, 9.0] },
            ],
          },
        },
        {
          kind: 'table',
          head: ['Question', 'Tool', 'What to read'],
          rows: [
            ['Is the host short of memory?', '`free -m`', 'the `available` column, not `free`'],
            ['Which process grows?', '`pidstat -r 1`, or `ps -eo pid,rss,cmd --sort=-rss`', 'RSS of each process, sampled over hours'],
            ['Heap or file pages?', '`/proc/<pid>/smaps_rollup`', 'the `Anonymous` line'],
            ['Does the host stall?', '`cat /proc/pressure/memory`', 'the `some` and `full` averages'],
            ['Which code holds it?', 'two heap snapshots (01.6)', 'objects whose count grows between them'],
          ],
        },
        {
          kind: 'ask',
          question: 'In the graph, which line is the problem, and why?',
          answer:
            'The RSS of `orders-api` is the problem. It rises by about 300 MiB per hour and never falls. The cache rises fast and then stays flat at about 9 GiB, because the kernel balances it against the other memory demand.',
        },
      ],
    },
    {
      id: '02.6.s4',
      heading: 'Disk: full or slow',
      blocks: [
        {
          kind: 'table',
          head: ['Symptom', 'Tool', 'What to read'],
          rows: [
            ['disk full', '`df -h` and `df -i`', 'blocks and inodes'],
            ['`df` and `du` disagree', '`lsof +L1`', 'deleted files that are still open'],
            ['which directory is large', '`du -xh --max-depth=2`', 'stay on one filesystem with `-x`'],
            ['slow disk I/O', '`iostat -xz 1`', '`r_await`, `w_await`, `aqu-sz`'],
            ['which process does the I/O', '`pidstat -d 1`', 'kB read and written per second'],
            ['latency spread of the device', '`biolatency` (eBPF)', 'a histogram of I/O times'],
          ],
        },
        {
          kind: 'p',
          text: 'A cloud volume also has a provisioned limit. An EBS gp3 volume gives 3,000 IOPS and 125 MiB/s unless you buy more. At the limit, the wait time and the queue grow, and the CPUs show iowait.',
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
      heading: 'Port already in use',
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
      id: '02.6.s6',
      heading: 'DNS failure',
      blocks: [
        {
          kind: 'p',
          text: 'A service must turn a host name into an address before it connects. In Node.js, `dns.lookup()` and the HTTP clients call {{term:getaddrinfo}} on a thread of the libuv {{term:thread-pool}}. It reads `/etc/hosts` first, then asks the servers in `/etc/resolv.conf`.',
        },
        {
          kind: 'diagram',
          diagramId: 'd02-6-dns-path',
          caption: 'Step through one lookup. The last step shows why a lost query adds exactly 5 s.',
        },
        {
          kind: 'p',
          text: 'Node.js keeps no DNS cache, so each new connection makes a new lookup. If no answer comes, the C library waits 5 s and asks again. A lookup that fails twice returns an error after about 10 s.',
        },
        {
          kind: 'table',
          head: ['Symptom', 'Meaning', 'Tool'],
          rows: [
            ['`getaddrinfo ENOTFOUND payments.internal`', 'the name does not exist, or has no address record', '`dig payments.internal` shows `status: NXDOMAIN`, or `NOERROR` with no answer'],
            ['`getaddrinfo EAI_AGAIN payments.internal`', 'temporary failure: timeout or `SERVFAIL`', '`dig` shows `timed out` or `SERVFAIL`'],
            ['works in `dig`, fails in the service', '`/etc/hosts` or `nsswitch.conf` differ from DNS', '`getent ahosts payments.internal` uses the same path as the service'],
            ['calls take 5 s or 10 s longer', 'lost DNS packets, then a retry', 'a band at 5 s in the latency histogram'],
          ],
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'On AWS, each network interface can send at most 1,024 packets per second to the VPC resolver. The resolver drops the rest. Cache answers on the host, and reuse connections.',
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
      title: 'DNS queries dropped at the resolver limit',
      symptom: 'At peak traffic, 1% to 3% of outbound calls fail with `getaddrinfo EAI_AGAIN`, and others take 5 s longer. The called service is healthy.',
      signals:
        'The client latency histogram has bands at 5 s and 10 s. The log shows `Error: getaddrinfo EAI_AGAIN payments.internal`. One host sends more than 1,024 DNS packets per second.',
      fix: 'Reuse connections with keep-alive, so that fewer lookups happen. Add a local DNS cache on each host, such as systemd-resolved. Do not raise client timeouts to hide the 5 s wait.',
    },
  ],
  drill: {
    id: '02.6.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'e'],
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
        lines: [3, 4, 8],
        title: 'The runbook checks only blocks, not inodes.',
        why: 'An inode alert, or `ENOSPC` with free blocks, shows nothing in `df -h`. The responder sees 61% used and closes the alert while writes still fail. The check in step 4 has the same gap.',
        fix: 'Run `df -h /` and `df -i /` together in step 1 and in step 4.',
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
        lines: [10],
        why: 'The ticket keeps the command output as evidence for the follow-up. This is correct.',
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
      proofs: ['e'],
      prompt: 'Match each symptom to the first tool that answers it.',
      pairs: [
        { id: 'a', left: 'One process uses a lot of CPU', right: '`pidstat 1`, then `perf top`' },
        { id: 'b', left: 'Memory of a service grows for hours', right: '`pidstat -r 1` sampled over time' },
        { id: 'c', left: 'Port already in use at start', right: '`ss -ltnp`' },
        { id: 'd', left: 'Disk full alert', right: '`df -h` and `df -i`' },
        { id: 'e', left: 'High latency, high iowait', right: '`iostat -xz 1`' },
        { id: 'f', left: '`getaddrinfo EAI_AGAIN` in the log', right: '`getent ahosts <name>` and `dig <name>`' },
      ],
      explanation:
        'Pick the tool that answers the question directly. A general tool such as `top` gives a hint, but it rarely gives the proof.',
    },
    {
      id: '02.6.r2',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a', 'e'],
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
      explanation:
        'For saturation, read the wait time and the queue size. `%util` is a valid saturation signal only for a device that serves one request at a time, such as one spinning disk.',
    },
    {
      id: '02.6.r3',
      type: 'order',
      exercise: 'order',
      proofs: ['e'],
      prompt: 'A systemd service cannot start because port 8080 is in use. Put the steps in the correct order.',
      items: [
        { id: 'a', text: "Run `ss -ltnp 'sport = :8080'` to find the PID that holds the port." },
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
      proofs: ['e'],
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
      explanation:
        'Change the alert to `MemAvailable` or to memory PSI. An alert that fires on normal behavior trains people to ignore alerts.',
    },
    {
      id: '02.6.r5',
      type: 'written',
      exercise: 'spec',
      proofs: ['e', 'b'],
      prompt:
        'Your team lets an AI agent run diagnostic commands on production Linux hosts during incidents. Write the rules for the agent: what it may run, what it must not run, and how it reports.',
      modelAnswer: [
        'The agent may run read-only, low-overhead commands at any time: `uptime`, `vmstat`, `iostat`, `ss`, `df`, `free`, `journalctl`, `pidstat`, `dig`.',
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
    {
      id: '02.6.r6',
      type: 'drill',
      exercise: 'drill',
      proofs: ['e', 'a'],
      prompt:
        'You are on call. Since 18:05, 2% of `POST /api/checkout` requests fail with 502, and the p99 latency of checkout went from 300 ms to 5.3 s. The `payments` service reports no errors. Find the cause and pick the first action.',
      steps: [
        {
          id: 's1',
          situation: [
            {
              kind: 'metric',
              chart: {
                title: 'checkout: client latency of calls to payments',
                unit: 'ms',
                x: ['18:00', '18:05', '18:10', '18:15', '18:20'],
                series: [
                  { label: 'p50', points: [42, 44, 45, 44, 46] },
                  { label: 'p99', points: [180, 5210, 5240, 5230, 5250] },
                ],
              },
            },
            { kind: 'p', text: 'The server-side p99 of `payments` stays at 150 ms for the whole window.' },
          ],
          prompt: 'The p99 jumps to about 5.2 s, while `payments` measures 150 ms. What does this shape suggest?',
          options: [
            {
              id: 'a',
              text: 'A fixed wait before the call reaches `payments`, such as a DNS retry after 5 s.',
              correct: true,
              why: 'A flat band at one value is the signature of a timer, not of load. The time is spent before the request reaches the server.',
            },
            {
              id: 'b',
              text: '`payments` is slow for some requests.',
              correct: false,
              why: 'The server measures 150 ms at p99. The extra 5 s is outside the server.',
            },
            {
              id: 'c',
              text: 'The network between the services adds 5 s.',
              correct: false,
              why: 'Network time inside a region is about 1 ms, and the p50 is normal. Packet loss on TCP adds about 200 ms to 1 s, not exactly 5 s.',
            },
            {
              id: 'd',
              text: 'Garbage collection pauses in checkout.',
              correct: false,
              why: 'Collection pauses vary in length and also slow the p50. They do not make a flat band at exactly 5 s.',
            },
          ],
        },
        {
          id: 's2',
          situation: [
            {
              kind: 'artifact',
              artifact: {
                title: 'checkout log and host checks, vm-co-4',
                language: 'log',
                lines: [
                  'Nov 30 18:07:12 vm-co-4 checkout[2290]: {"level":"error","msg":"payment call failed","err":"getaddrinfo EAI_AGAIN payments.internal"}',
                  '$ getent ahosts payments.internal',
                  '10.0.4.21       STREAM payments.internal',
                  '$ dig +tries=1 +time=2 payments.internal',
                  ';; communications error to 10.0.0.2#53: timed out',
                ],
              },
            },
            {
              kind: 'metric',
              chart: {
                title: 'DNS packets per second from vm-co-4 to 10.0.0.2',
                unit: 'packets/s',
                x: ['18:00', '18:05', '18:10', '18:15', '18:20'],
                series: [{ label: 'packets', points: [610, 1180, 1220, 1240, 1210] }],
                threshold: { value: 1024, label: 'resolver limit per interface' },
              },
            },
            { kind: 'p', text: 'A release at 18:04 changed the payments client. It now opens a new connection for each request.' },
          ],
          prompt: 'What is the cause?',
          options: [
            {
              id: 'a',
              text: 'The host sends more than 1,024 DNS packets per second. The VPC resolver drops the rest, and those lookups wait for the 5 s retry or fail.',
              correct: true,
              why: 'The packet rate doubled with the release and crossed the limit. Some lookups work, as `getent` shows, and some time out, as `dig` shows.',
            },
            {
              id: 'b',
              text: 'The `payments.internal` record was deleted.',
              correct: false,
              why: 'A missing name gives `ENOTFOUND`, and `getent` would fail every time. Here the name resolves on most tries.',
            },
            {
              id: 'c',
              text: '`/etc/hosts` has a wrong entry for `payments.internal`.',
              correct: false,
              why: '`getent` returns the correct address, and a static entry would fail every call in the same way, not 2% of them.',
            },
            {
              id: 'd',
              text: 'The `payments` service refuses connections.',
              correct: false,
              why: 'A refused connection gives `ECONNREFUSED` after the lookup. The error here comes from the lookup itself.',
            },
          ],
        },
        {
          id: 's3',
          situation: [{ kind: 'p', text: 'The 18:04 release has no database change. A rollback takes about 4 minutes.' }],
          prompt: 'What do you do first?',
          options: [
            {
              id: 'a',
              text: 'Roll back the 18:04 release. Then add a local DNS cache on the hosts and restore connection reuse in the client.',
              correct: true,
              why: 'The rollback brings back connection reuse, so the lookup rate falls below the limit within minutes. The cache and the client fix stop a repeat.',
            },
            {
              id: 'b',
              text: 'Restart the checkout service.',
              correct: false,
              why: 'The errors can stop for a minute while traffic ramps up again. The new code still makes one lookup per request, so the drops return.',
            },
            {
              id: 'c',
              text: 'Raise the client timeout to 15 s.',
              correct: false,
              why: 'The errors come from the lookup, not from the client timer, so they stay. Each dropped query still waits 5 s, more requests stay in flight, and the latency gets worse.',
            },
            {
              id: 'd',
              text: 'Add `payments.internal` to `/etc/hosts` on all checkout hosts.',
              correct: false,
              why: 'It removes the lookups, but it fixes one address by hand on many hosts. When `payments` changes its address, every call fails.',
            },
          ],
        },
      ],
      debrief: [
        'A flat band at 5 s in the latency graph pointed to a timer, and the DNS retry timer is 5 s.',
        'The log error came from `getaddrinfo`, and the DNS packet rate crossed the resolver limit when the release removed connection reuse.',
        'The first action reverted the change that caused the load. The DNS cache was the second action, not the first.',
      ],
      explanation:
        'Read the shape of the metric before you read the code. A band at an exact value is a timeout, and the value tells you which timer fired.',
    },
  ],
  checklist: [
    'The agent or runbook names the resource it suspects and the tool that proves it, not only a fix.',
    'Every command in a runbook is read-only, or the step states its cost and needs approval.',
    'High-overhead tools (`strace`, unfiltered `tcpdump`) have a time limit and run on a host out of rotation.',
    'No runbook deletes open files or reboots a host as a normal step, and evidence is saved before any restart.',
    'Memory alerts use `available` memory or PSI, and disk alerts use wait time, not `%util` alone.',
    'Outbound clients reuse connections, and hosts cache DNS answers, so the lookup rate stays far below the resolver limit.',
  ],
  glossary: ['use-method', 'load-average', 'iowait', 'steal-time', 'ebpf', 'getaddrinfo'],
};
