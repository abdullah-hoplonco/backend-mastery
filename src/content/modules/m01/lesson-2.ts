import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const diagrams: Diagram[] = [
  {
    id: 'd01-syscall-path',
    title: 'A system call crosses the kernel boundary',
    cols: 4,
    rows: 3,
    groups: [
      { id: 'g-user', label: 'User space', col: 0, row: 0, w: 2, h: 3 },
      { id: 'g-kern', label: 'Kernel space', col: 2, row: 0, w: 2, h: 2 },
      { id: 'g-hw', label: 'Hardware', col: 2, row: 2, w: 2, h: 1 },
    ],
    nodes: [
      { id: 'sc-h', kind: 'process', label: 'Request handler', sub: 'user mode', col: 0, row: 0 },
      { id: 'sc-rt', kind: 'process', label: 'Runtime / libc', sub: 'write(fd, buf)', col: 1, row: 0 },
      { id: 'sc-k', kind: 'service', label: 'Kernel', sub: 'kernel mode', col: 2, row: 0 },
      { id: 'sc-sb', kind: 'queue', label: 'Socket buffer', sub: 'send queue', col: 3, row: 0 },
      { id: 'sc-pc', kind: 'cache', label: 'Page cache', sub: 'file pages in RAM', col: 2, row: 1 },
      { id: 'sc-disk', kind: 'datastore', label: 'Disk', sub: 'NVMe or EBS', col: 2, row: 2 },
      { id: 'sc-nic', kind: 'service', label: 'Network card', col: 3, row: 2 },
    ],
    edges: [
      { id: 'sc-e-hr', from: 'sc-h', to: 'sc-rt', kind: 'sync', label: 'res.send()' },
      { id: 'sc-e-rk', from: 'sc-rt', to: 'sc-k', kind: 'sync', label: 'syscall' },
      { id: 'sc-e-ks', from: 'sc-k', to: 'sc-sb', kind: 'async', label: 'copy bytes' },
      { id: 'sc-e-sn', from: 'sc-sb', to: 'sc-nic', kind: 'async', label: 'DMA' },
      { id: 'sc-e-kp', from: 'sc-k', to: 'sc-pc', kind: 'sync', label: 'read()' },
      { id: 'sc-e-pd', from: 'sc-pc', to: 'sc-disk', kind: 'sync', label: 'page miss' },
      { id: 'sc-e-kr', from: 'sc-k', to: 'sc-rt', kind: 'reply', label: 'return', labelSide: 'b' },
    ],
    steps: [
      {
        caption: 'The handler calls `res.send()`. This code runs in user mode and makes no system call yet.',
        active: ['sc-h', 'sc-rt'],
        packet: 'sc-e-hr',
      },
      {
        caption: 'The runtime calls `write()` on the socket. The CPU switches to kernel mode. The switch costs about 0.1–1 µs.',
        active: ['sc-rt', 'sc-k'],
        packet: 'sc-e-rk',
      },
      {
        caption: 'The kernel copies the bytes into the socket send buffer. It does not wait for the peer to receive them.',
        active: ['sc-k', 'sc-sb'],
        packet: 'sc-e-ks',
      },
      {
        caption: 'The kernel returns the byte count. The CPU switches back to user mode, and the handler continues.',
        active: ['sc-k', 'sc-rt'],
        packet: 'sc-e-kr',
      },
      {
        caption: 'The kernel TCP stack passes the packets to the network card when the peer window allows. The handler does not wait for this step.',
        active: ['sc-sb', 'sc-nic'],
        packet: 'sc-e-sn',
      },
      {
        caption: 'A file `read()` for a page that is not in the page cache must wait for the disk. The thread sleeps until the device answers.',
        active: ['sc-k', 'sc-pc', 'sc-disk'],
        packet: 'sc-e-pd',
      },
    ],
  },
];

export const glossary: GlossaryTerm[] = [
  {
    id: 'system-call',
    term: 'System call',
    definition:
      'A request from a process to the kernel, for example `read`, `write`, `open`, or `epoll_wait`. The CPU switches to kernel mode, the kernel does the work, and then it returns.',
  },
  {
    id: 'kernel-mode',
    term: 'Kernel mode',
    definition:
      'The CPU mode in which the kernel runs and can access hardware and all memory. Process code runs in user mode and must use a system call to get kernel services.',
  },
  {
    id: 'file-descriptor',
    term: 'File descriptor (FD)',
    definition:
      'A small integer that a process uses to refer to an open file, socket, or pipe. The kernel keeps the FD table per process. Descriptors 0, 1, and 2 are stdin, stdout, and stderr.',
  },
  {
    id: 'vdso',
    term: 'vDSO',
    definition:
      'A small code page that the Linux kernel maps into every process. It lets calls such as `clock_gettime` read the time in user mode, without a real system call.',
  },
  {
    id: 'page-cache',
    term: 'Page cache',
    definition:
      'Kernel memory that holds recently used file pages. A `read` of a cached page needs no disk access. A `write` changes the cached page, and the kernel writes it to disk later.',
  },
  {
    id: 'fsync',
    term: 'fsync',
    definition:
      'A system call that writes the changed pages of one file to the storage device and waits for the device to confirm. After `fsync` returns, the data survives a power loss.',
  },
  {
    id: 'block-storage',
    term: 'Block storage',
    definition:
      'A disk that the host sees as a raw device. In the cloud, it is usually a network volume, so each I/O crosses the network and takes about 0.5–2 ms.',
    aws: 'Amazon EBS (gp3, io2)',
    gcp: 'Persistent Disk, Hyperdisk',
    azure: 'Azure Managed Disks',
  },
  {
    id: 'strace',
    term: 'strace',
    definition:
      'A Linux tool that shows the system calls of a process, with arguments, results, and time per call. It uses `ptrace`, which can slow the traced process by 10 times or more.',
  },
];

export const lesson: Lesson = {
  id: '01.2',
  title: 'System calls and the kernel boundary',
  minutes: 20,
  objectives: [
    'Identify which operations in a request handler cause system calls, and which operations stay in user mode.',
    'Explain why a system call costs time: the mode switch, the kernel work, and the wait for a device.',
    'Estimate the CPU cost of the system calls in a handler, and the throughput limit of one call that waits.',
  ],
  pretest: [
    {
      id: '01.2.p1',
      type: 'choice',
      exercise: 'recall',
      prompt: 'Which of these handler operations runs without a system call?',
      options: [
        { id: 'a', text: 'Send the HTTP response on the client socket', correct: false, why: 'A socket belongs to the kernel. The process must call `write` or `sendmsg` to put bytes into it.' },
        { id: 'b', text: 'Read a template file from disk', correct: false, why: 'Files belong to the kernel. A read needs `open`, `read`, and `close`, even when the page is cached.' },
        { id: 'c', text: 'Parse the JSON body that is already in memory', correct: true, why: 'Parsing is pure CPU work on process memory. It needs no kernel service.' },
        { id: 'd', text: 'Open a new TCP connection to the database', correct: false, why: 'A connection needs `socket` and `connect`. The kernel sends the TCP packets.' },
      ],
      explanation: 'Work on memory that the process owns stays in user mode. Any access to files, sockets, devices, or other processes goes through the kernel.',
    },
    {
      id: '01.2.p2',
      type: 'choice',
      exercise: 'predict',
      prompt: 'A handler calls `write()` with 1 KiB on a TCP socket, and the call returns 1024. What has happened?',
      options: [
        { id: 'a', text: 'The client received the 1 KiB.', correct: false, why: 'The return value says nothing about the peer. Engineers who assume delivery skip application-level acknowledgments.' },
        { id: 'b', text: 'The kernel copied the bytes into the socket send buffer.', correct: true, why: 'A socket `write` returns when the bytes are in the kernel buffer. The kernel sends them later.' },
        { id: 'c', text: 'The network card sent the packets.', correct: false, why: 'The return value does not show that the packets left the host. The packets can wait in the buffer, for example when the peer window is full.' },
        { id: 'd', text: 'The bytes are on disk.', correct: false, why: 'A socket has no disk. This mistake mixes socket writes with file writes.' },
      ],
      explanation: 'Most `write` calls only copy data into a kernel buffer. The slow part, if any, happens later and in the kernel.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'An agent added an audit trail to `orders-api`. After the deploy, p99 latency rose from 40 ms to 180 ms, and throughput per pod stopped at about 450 requests per second. CPU use per pod went down, not up.',
    },
    {
      kind: 'artifact',
      artifact: {
        title: 'strace -tt -T -e trace=openat,write,fsync,close -p 2231 (excerpt)',
        language: 'log',
        lines: [
          '14:20:11.118204 openat(AT_FDCWD, "/var/log/orders/audit.log", O_WRONLY|O_CREAT|O_APPEND|O_CLOEXEC, 0666) = 41 <0.000019>',
          '14:20:11.118251 write(41, "{\\"id\\":\\"9b1f...\\",\\"createdAt\\":17944...", 72) = 72 <0.000011>',
          '14:20:11.118280 close(41)                = 0 <0.000006>',
          '14:20:11.118301 openat(AT_FDCWD, "/var/log/orders/audit.log", O_RDONLY|O_CLOEXEC) = 41 <0.000012>',
          '14:20:11.118322 fsync(41)                = 0 <0.002183>',
          '14:20:11.120540 write(22, "HTTP/1.1 201 Created\\r\\nContent-Type"..., 412) = 412 <0.000014>',
        ],
      },
    },
    {
      kind: 'p',
      text: 'Five of these calls take 6–19 µs. One call, `fsync`, takes 2,183 µs. You must find which operations enter the kernel and which of them wait.',
    },
  ],
  segments: [
    {
      id: '01.2.s1',
      heading: 'User mode and kernel mode',
      blocks: [
        {
          kind: 'p',
          text: 'The CPU runs process code in user mode. In user mode, code can use only its own memory. It cannot touch the disk, the network card, or the memory of other processes.',
        },
        {
          kind: 'p',
          text: 'To use a file or a socket, the process makes a {{term:system-call}}. The CPU switches to {{term:kernel-mode}}, the kernel checks the request and does the work, and then control returns to the process.',
        },
        { kind: 'diagram', diagramId: 'd01-syscall-path', caption: 'Step through one `write()` to a socket and one uncached file `read()`.' },
        {
          kind: 'ask',
          question: 'Why can a process not write to the network card directly?',
          answer: 'Many processes share one network card and one disk. The kernel controls access, checks permissions, and keeps each process inside its own memory. A direct access would break this isolation.',
        },
      ],
    },
    {
      id: '01.2.s2',
      heading: 'What a system call costs',
      blocks: [
        {
          kind: 'p',
          text: 'A system call has three parts of cost. The mode switch costs about 0.1–1 µs on current CPUs with security mitigations. The kernel work costs a few µs. The wait for a device can cost milliseconds.',
        },
        {
          kind: 'table',
          head: ['Operation in a handler', 'System call?', 'Typical time'],
          rows: [
            ['`JSON.parse` of 10 KiB', 'No', '20–100 µs of CPU'],
            ['`Date.now()` on Linux x86-64 or arm64', 'No, it uses the {{term:vdso}}', '20–50 ns'],
            ['`map.get(key)`', 'No', 'below 1 µs'],
            ['Empty system call, such as `getppid()`', 'Yes', '0.1–1 µs'],
            ['`read()` of 4 KiB from the page cache', 'Yes', '1–3 µs'],
            ['`write()` of 1 KiB to a TCP socket', 'Yes', '2–10 µs'],
            ['`read()` of 4 KiB, not cached, local NVMe', 'Yes, waits', '80–150 µs'],
            ['`read()` of 16 KiB, not cached, EBS gp3', 'Yes, waits', '0.5–2 ms'],
            ['`fsync()` on EBS gp3', 'Yes, waits', '1–5 ms'],
          ],
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'Do not count only the system calls. Find the calls that wait for a device. One `fsync` costs more than a thousand fast calls.',
        },
      ],
    },
    {
      id: '01.2.s3',
      heading: 'Which handler operations enter the kernel',
      blocks: [
        {
          kind: 'p',
          text: 'Each open file, socket, and pipe has a {{term:file-descriptor}}: a small integer in the FD table of the process. Each `read`, `write`, or `close` on a descriptor is a system call.',
        },
        {
          kind: 'list',
          items: [
            'Read the request and send the response: `read`, `write`, or `writev` on the client socket.',
            'Wait for many sockets at once: `epoll_wait`. One call can return many ready events.',
            'Query PostgreSQL or Redis on an open connection: one `write` for the query and one or more `read` calls for the reply.',
            'Write a log line to stdout: one `write` on descriptor 1.',
            'Read or write a file: `openat`, `read` or `write`, `close`. Each call enters the kernel, even when the page is cached.',
            'Resolve a host name with `getaddrinfo`: it reads `/etc/hosts` and `/etc/resolv.conf`, and sends UDP packets to the resolver.',
            'Allocate a large buffer: the allocator calls `mmap`. Small allocations reuse heap memory and make no call.',
          ],
        },
        {
          kind: 'p',
          text: 'Pure computation stays in user mode: parsing, validation, string work, and lookups in process memory. `Date.now()` also stays in user mode, because the kernel maps the clock into the process.',
        },
      ],
    },
    {
      id: '01.2.s4',
      heading: 'Page cache and fsync',
      blocks: [
        {
          kind: 'p',
          text: 'A file `write` does not wait for the disk. It changes a page in the {{term:page-cache}} and returns. The kernel writes dirty pages to disk later, by default after about 30 seconds.',
        },
        {
          kind: 'p',
          text: 'The {{term:fsync}} call forces the changed pages of one file to the device and waits for confirmation. Databases call it at commit time, so a committed row survives a power loss.',
        },
        {
          kind: 'p',
          text: 'On cloud {{term:block-storage}}, each device I/O crosses the network. An `fsync` on an EBS gp3 volume takes about 1–5 ms. On a local NVMe disk with power-loss protection, it takes about 20–200 µs.',
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'A successful `write` to a file is not durable. If the host loses power before writeback, the data is lost. Durable data needs `fsync`, or a database that calls it for you.',
        },
      ],
    },
    {
      id: '01.2.s5',
      heading: 'See system calls in production',
      blocks: [
        {
          kind: 'p',
          text: 'The {{term:strace}} tool shows each system call. Use `-T` to see the time in each call. Use `-c -w` for a summary of wall time per call, because `-c` alone counts only kernel CPU time. A high `%sy` value in `top` shows that the CPU spends time in the kernel.',
        },
        {
          kind: 'artifact',
          artifact: {
            title: 'strace -c -w -f -p 2231 (10 seconds)',
            language: 'text',
            lines: [
              '% time     seconds  usecs/call     calls    errors syscall',
              '------ ----------- ----------- --------- --------- ----------------',
              ' 91.75    9.712044        2183      4449           fsync',
              '  3.11    0.329426          11     29948           write',
              '  2.06    0.217834          16     13347           openat',
              '  1.63    0.172140          13     13241           epoll_wait',
              '  0.76    0.080082           9      8898           close',
              '  0.70    0.074381           5     14012           read',
              '------ ----------- ----------- --------- --------- ----------------',
              '100.00   10.585907                 83895           total',
            ],
          },
        },
        {
          kind: 'notice',
          level: 'caution',
          text: '`strace` stops the process at every system call. It can slow a busy service by 10 times or more. In production, trace for a few seconds only, or use `perf trace` or eBPF tools such as `syscount`.',
        },
      ],
    },
  ],
  worked: {
    title: 'Count the system calls of one handler',
    problem: [
      {
        kind: 'p',
        text: 'A Node.js handler reads a request on a keep-alive connection and parses JSON. It reads one Redis key and inserts one PostgreSQL row on pooled connections. It writes one log line to stdout and sends the response.',
      },
      {
        kind: 'p',
        text: 'One process serves 2,000 requests per second. An agent wants to add an audit line with `fs.appendFileSync` and `fsync` on an EBS gp3 volume. Estimate the cost before and after.',
      },
    ],
    steps: [
      { text: 'List the system calls: 1 `read` for the request, 2 for Redis, and 2 for PostgreSQL. Add 1 `write` for the log and 1 `write` for the response. The total is about 7.', fade: 0 },
      { text: 'Estimate the kernel CPU: 7 calls × about 5 µs = 35 µs per request. At 2,000 requests per second, this is 70 ms per second, or 7% of one core.', fade: 1 },
      { text: 'Check the operations without a call: `JSON.parse` and `Date.now()` add CPU time, but no system call.', fade: 1 },
      { text: 'Add the audit line: `appendFileSync` makes `openat`, `write`, and `close`. A second `openat` and the `fsync` follow. Only `fsync` waits for the device, about 2 ms.', fade: 0 },
      { text: 'Find the new limit: the event loop waits 2 ms for each request. One process can complete at most 1 / 0.002 = 500 requests per second, which is below the 2,000 that it serves now.', fade: 2 },
      { text: 'Propose the fix: write the audit row in the same database transaction. PostgreSQL already makes the commit durable, so the extra `fsync` is not necessary.', fade: 2 },
    ],
    result: 'The 7 fast calls cost about 7% of a core. The one `fsync` decreases the limit to at most 500 requests per second per process, below the current load of 2,000. Reject the change and keep the audit row in the transaction.',
  },
  failureModes: [
    {
      title: 'fsync on the request path',
      symptom: 'Latency rises and throughput stops at a fixed value after a deploy. CPU use goes down, because the process waits for the disk.',
      signals:
        '`strace -T` shows `fsync(41) = 0 <0.002183>` for each request. The throughput limit is close to 1 / fsync time. The volume metrics show write operations at or above the request rate.',
      fix: 'Remove the per-request `fsync`. Write the record in the database transaction, or batch many records into one `fsync` every few milliseconds.',
    },
    {
      title: 'Log write blocks on a full pipe',
      symptom: 'The service stops answering, and CPU use falls to near 0. The reader of stdout stopped reading, for example a stalled log shipper or a container runtime on a full disk.',
      signals:
        '`cat /proc/2231/wchan` shows `pipe_write`. `strace -p 2231` shows `write(1, "{\\"level\\":30,...", 245` with no return. Node.js writes to pipes synchronously on Linux, so the event loop stops too.',
      fix: 'Monitor the log path like a dependency. Use a logger with a bounded buffer that drops lines and counts the drops. Decrease the log volume per request.',
    },
    {
      title: 'One system call per row',
      symptom: 'An export endpoint uses a lot of CPU and streams slowly. The `%sy` (kernel) share of CPU is 30–50%.',
      signals: '`strace -c` shows a `write` count close to the row count, for example 400,000 writes of 80 bytes each for one export.',
      fix: 'Buffer the output and write chunks of 16–64 KiB. Use a stream with a high-water mark, not one `write` per row.',
    },
  ],
  drill: {
    id: '01.2.d',
    proofs: ['b'],
    type: 'defect',
    exercise: 'defect',
    prompt: 'An agent wrote this Express 5 handler for `orders-api`. It runs on Node.js 22 with logs on an EBS gp3 volume. Find the defects that cost time or break under load.',
    artifact: {
      title: 'src/orders/create.ts',
      language: 'ts',
      lines: [
        "import fs from 'node:fs';",
        "import path from 'node:path';",
        "import { randomUUID } from 'node:crypto';",
        "import type { Request, Response } from 'express';",
        "import { db } from '../db';",
        "import { render, validateOrder } from './receipt';",
        '',
        "const AUDIT_LOG = '/var/log/orders/audit.log';",
        '',
        'export async function createOrder(req: Request, res: Response) {',
        '  const order = validateOrder(req.body);',
        '  const id = randomUUID();',
        '  const createdAt = Date.now();',
        '',
        "  const template = fs.readFileSync(path.join(__dirname, 'templates/receipt.hbs'), 'utf8');",
        '  await db.query(',
        "    'INSERT INTO orders (id, body, created_at) VALUES ($1, $2, to_timestamp($3 / 1000.0))',",
        '    [id, order, createdAt],',
        '  );',
        '',
        '  // Audit trail must survive a crash.',
        "  fs.appendFileSync(AUDIT_LOG, JSON.stringify({ id, createdAt }) + '\\n');",
        "  const fd = fs.openSync(AUDIT_LOG, 'r');",
        '  fs.fsyncSync(fd);',
        '',
        '  res.status(201).json({ id, receipt: render(template, order) });',
        '}',
      ],
    },
    defects: [
      {
        lines: [22, 24],
        title: 'Synchronous durable write on every request',
        why: '`appendFileSync` and `fsyncSync` run on the event loop thread. The `fsync` waits 1–5 ms for EBS, and no other request runs during the wait. One process stops at 1 / fsync time: about 200–1,000 requests per second.',
        fix: 'Insert the audit row in the same database transaction as the order. PostgreSQL makes the commit durable with one WAL flush.',
      },
      {
        lines: [23],
        title: 'File descriptor leak',
        why: 'The handler opens a descriptor on every request and never closes it. The process reaches its descriptor limit and then fails all new sockets and files with `EMFILE`.',
        fix: 'Remove the extra open. If a file must stay open, open it once at start and close it on shutdown.',
      },
      {
        lines: [15],
        title: 'Template read from disk on every request',
        why: 'Each request makes `openat`, `fstat`, `read`, and `close` for a file that never changes. The read is synchronous, so it also blocks the event loop.',
        fix: 'Read and compile the template once at start, and keep it in memory.',
      },
    ],
    decoys: [
      { lines: [12], why: '`randomUUID()` takes bytes from a cache that Node.js fills in batches. Most calls make no system call.' },
      { lines: [13], why: '`Date.now()` reads the clock through the vDSO. It makes no system call on Linux x86-64 or arm64.' },
      { lines: [16], why: 'The query uses a pooled connection and is asynchronous. It makes one `write` and one `read`, and the event loop serves other requests while it waits.' },
    ],
    explanation: 'Look for calls that enter the kernel on every request and for calls that wait for a device. A synchronous wait on the event loop thread stops every request in the process.',
  },
  retrieval: [
    {
      id: '01.2.r1',
      proofs: ['a'],
      type: 'choice',
      exercise: 'recall',
      multiple: true,
      prompt: 'A Node.js handler on Linux x86-64 does these operations. Which of them cause a system call? Select all that apply.',
      options: [
        { id: 'a', text: '`socket.write()` of the response', correct: true, why: 'The bytes must go into a kernel socket buffer, so the runtime calls `write` or `writev`.' },
        { id: 'b', text: '`JSON.parse()` of the request body', correct: false, why: 'Parsing works on process memory only. It costs CPU time but needs no kernel service.' },
        { id: 'c', text: '`Date.now()`', correct: false, why: 'The clock read uses the vDSO in user mode. Engineers often count it as a system call and optimize the wrong code.' },
        { id: 'd', text: '`console.log()` to stdout', correct: true, why: 'Stdout is descriptor 1. Each log line is a `write` call, and on a pipe it can block.' },
        { id: 'e', text: '`fs.promises.readFile()`', correct: true, why: 'The read still needs `openat`, `read`, and `close`. The promise version runs them on a pool thread, but the calls still happen.' },
        { id: 'f', text: '`cache.get(key)` on an in-process `Map`', correct: false, why: 'The lookup reads process memory only.' },
      ],
      explanation: 'Files, sockets, and pipes need the kernel. Work on process memory does not. An asynchronous API does not remove the system call; it moves the wait off the main thread.',
    },
    {
      id: '01.2.r2',
      proofs: ['a'],
      type: 'order',
      exercise: 'order',
      prompt: 'Put the steps of one `write()` of a response to a TCP socket in order.',
      items: [
        { id: 'a', text: 'The runtime calls `write` with the socket descriptor and a buffer.' },
        { id: 'b', text: 'The CPU switches from user mode to kernel mode.' },
        { id: 'c', text: 'The kernel checks the descriptor and copies the bytes into the socket send buffer.' },
        { id: 'd', text: 'The kernel returns the byte count, and the CPU switches back to user mode.' },
        { id: 'e', text: 'The handler continues with its next line. It does not know if the peer received the bytes.' },
      ],
      explanation: 'The call returns when the bytes are in the kernel send buffer. The return does not show that the peer received them. TCP sends the packets when the peer window allows.',
    },
    {
      id: '01.2.r3',
      proofs: ['d'],
      type: 'numeric',
      exercise: 'estimate',
      prompt: 'A service makes 12 fast system calls per request, at about 4 µs each. It serves 5,000 requests per second. About how many CPU cores does it spend on these system calls?',
      unit: 'cores',
      answer: 0.24,
      tolerance: { kind: 'ratio', factor: 2 },
      steps: [
        'Time per request: 12 × 4 µs = 48 µs.',
        'Time per second: 48 µs × 5,000 = 240,000 µs = 0.24 s.',
        'CPU: 0.24 s of CPU per second of wall time is 0.24 cores.',
      ],
      explanation: 'Fast system calls cost a fraction of a core, even at high rates. A single call that waits for a device has a much larger effect on latency.',
    },
    {
      id: '01.2.r4',
      proofs: ['a'],
      type: 'choice',
      exercise: 'predict',
      prompt: 'A service calls `write()` on a file, and the call returns success. The host loses power 5 seconds later. The service never called `fsync`. What happened to the data?',
      options: [
        { id: 'a', text: 'It is safe, because `write` returned success.', correct: false, why: 'Success means only that the page cache has the data. This mistake causes silent data loss after a crash.' },
        { id: 'b', text: 'It is probably lost, because dirty pages usually stay in memory for up to about 30 seconds.', correct: true, why: 'The kernel writes dirty pages to disk later. Without `fsync`, a power loss removes the change.' },
        { id: 'c', text: 'It is safe, because the cloud disk replicates every write.', correct: false, why: 'The volume replicates only the data that reaches it. Data that is still in the page cache of the host never reached the volume.' },
        { id: 'd', text: 'It is half written, because the kernel writes 4 KiB per second.', correct: false, why: 'Writeback has no such fixed rate. The data is either still in memory or written by a writeback pass.' },
      ],
      explanation: 'Only `fsync`, or a database commit that calls it, makes a file write durable.',
    },
    {
      id: '01.2.r5',
      proofs: ['b', 'c'],
      type: 'choice',
      exercise: 'review',
      prompt: 'During an incident, an engineer wants to run `strace -f -p <pid>` on every production pod for 10 minutes to find slow system calls. What is the best response?',
      options: [
        { id: 'a', text: 'Approve it. `strace` only reads data, so it has no cost.', correct: false, why: '`strace` stops the process at every system call. On a busy service, it can make latency 10 times worse and extend the incident.' },
        { id: 'b', text: 'Trace one pod for a few seconds with `strace -c`, or use `perf trace` or an eBPF tool such as `syscount`.', correct: true, why: 'A short sample on one pod shows the call mix with limited damage. eBPF tools have a much lower cost per call.' },
        { id: 'c', text: 'Reject it. System calls are not visible in production.', correct: false, why: 'They are visible with the right tools. This answer removes a key source of evidence.' },
        { id: 'd', text: 'Approve it, but run it with `nice` so that it uses less CPU.', correct: false, why: 'The slowdown comes from stopping the traced process, not from the CPU use of `strace`. A lower priority does not help.' },
      ],
      explanation: 'Measurement tools have a cost. Choose a short sample or a low-overhead tool, and keep the blast radius to one instance.',
    },
  ],
  checklist: [
    'Files that never change (templates, keys, config) load once at start, not in the request handler.',
    'Every `fsync` or synchronous durable write on the request path has a stated reason and a measured cost.',
    'Every opened descriptor has a `close` on all paths, including error paths.',
    'Log volume per request is bounded, and the design says what happens when the log reader is slow.',
    'Streams and exports write in chunks of KiB, not one system call per row.',
    'Production tracing uses short samples or low-overhead tools, not long `strace` sessions.',
  ],
  glossary: ['system-call', 'kernel-mode', 'file-descriptor', 'vdso', 'page-cache', 'fsync', 'block-storage', 'strace'],
};
