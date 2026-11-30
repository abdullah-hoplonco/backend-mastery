import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const diagrams: Diagram[] = [
  {
    id: 'd02-fd-layers',
    title: 'From file descriptor to data',
    cols: 4,
    rows: 3,
    groups: [
      { id: 'g-proc', label: 'process 2411', col: 0, row: 0, w: 1, h: 3 },
      { id: 'g-kernel', label: 'kernel', col: 1, row: 0, w: 2, h: 3 },
    ],
    nodes: [
      { id: 'fd3', kind: 'note', label: 'fd 3', sub: 'file', col: 0, row: 0 },
      { id: 'fd4', kind: 'note', label: 'fd 4', sub: 'TCP socket', col: 0, row: 1 },
      { id: 'fd5', kind: 'note', label: 'fd 5', sub: 'pipe', col: 0, row: 2 },
      { id: 'ofd', kind: 'service', label: 'open file', sub: 'offset, flags', col: 1, row: 0 },
      { id: 'sock', kind: 'service', label: 'socket', sub: 'send/recv buffers', col: 1, row: 1 },
      { id: 'pipe', kind: 'service', label: 'pipe buffer', sub: '64 KiB default', col: 1, row: 2 },
      { id: 'inode', kind: 'service', label: 'inode 1311', sub: 'owner, mode, size', col: 2, row: 0 },
      { id: 'blocks', kind: 'datastore', label: 'data blocks', sub: 'ext4 on nvme1n1', col: 3, row: 0 },
      { id: 'pg', kind: 'datastore', label: 'PostgreSQL', sub: '10.0.3.12:5432', col: 3, row: 1 },
      { id: 'reader', kind: 'process', label: 'log reader', sub: 'other process', col: 3, row: 2 },
    ],
    edges: [
      { id: 'e-fd3', from: 'fd3', to: 'ofd', kind: 'link' },
      { id: 'e-ofd', from: 'ofd', to: 'inode', kind: 'link' },
      { id: 'e-inode', from: 'inode', to: 'blocks', kind: 'link', label: 'block map' },
      { id: 'e-fd4', from: 'fd4', to: 'sock', kind: 'link' },
      { id: 'e-sock', from: 'sock', to: 'pg', kind: 'sync', label: 'TCP' },
      { id: 'e-fd5', from: 'fd5', to: 'pipe', kind: 'link' },
      { id: 'e-pipe', from: 'pipe', to: 'reader', kind: 'async', label: 'read end' },
    ],
  },
  {
    id: 'd02-deleted-open',
    title: 'A deleted file that still uses disk',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'app', kind: 'process', label: 'api process', sub: 'PID 2411, fd 5', col: 0, row: 0 },
      { id: 'job', kind: 'process', label: 'cleanup job', sub: 'cron', col: 0, row: 1 },
      { id: 'name', kind: 'note', label: 'name: app.log', sub: 'directory entry', col: 1, row: 1 },
      { id: 'inode', kind: 'service', label: 'inode 1311', sub: 'link count 1 -> 0', col: 1, row: 0 },
      { id: 'blocks', kind: 'datastore', label: '57 GiB blocks', sub: 'still allocated', col: 2, row: 0 },
      { id: 'df', kind: 'note', label: 'df: 100%', sub: 'counts blocks', col: 3, row: 0 },
      { id: 'du', kind: 'note', label: 'du: 38 GiB', sub: 'walks names', col: 3, row: 1 },
    ],
    edges: [
      { id: 'e-write', from: 'app', to: 'inode', kind: 'sync', label: 'write()' },
      { id: 'e-name', from: 'name', to: 'inode', kind: 'link', label: 'points to' },
      { id: 'e-blocks', from: 'inode', to: 'blocks', kind: 'link' },
      { id: 'e-rm', from: 'job', to: 'name', kind: 'sync', label: 'unlink()' },
    ],
    steps: [
      {
        caption: 'The api process opened `app.log` and keeps fd 5. Each `write()` goes to inode 1311.',
        active: ['app', 'e-write', 'inode'],
        packet: 'e-write',
      },
      {
        caption: 'A cleanup job runs `rm app.log`. The kernel removes the directory entry only.',
        active: ['job', 'e-rm', 'name'],
        packet: 'e-rm',
        failed: ['name'],
      },
      {
        caption: 'The link count of inode 1311 is now 0. The kernel keeps the inode and its blocks because fd 5 is still open.',
        active: ['inode', 'blocks', 'e-blocks', 'app'],
      },
      {
        caption: '`du` walks directory entries and does not find the file. `df` reads the filesystem counters and sees the 57 GiB.',
        active: ['df', 'du', 'blocks'],
      },
      {
        caption: 'The blocks become free only when the process closes fd 5 or exits.',
        active: ['app', 'blocks'],
        failed: ['blocks'],
      },
    ],
  },
  {
    id: 'd02-fd-quiz',
    title: 'Label the layers',
    cols: 4,
    rows: 1,
    nodes: [
      { id: 'a', kind: 'note', label: 'A', sub: 'integer 3', col: 0, row: 0 },
      { id: 'b', kind: 'service', label: 'B', col: 1, row: 0 },
      { id: 'c', kind: 'service', label: 'C', col: 2, row: 0 },
      { id: 'd', kind: 'datastore', label: 'D', col: 3, row: 0 },
    ],
    edges: [
      { id: 'e-ab', from: 'a', to: 'b', kind: 'link' },
      { id: 'e-bc', from: 'b', to: 'c', kind: 'link' },
      { id: 'e-cd', from: 'c', to: 'd', kind: 'link' },
    ],
  },
];

export const glossary: GlossaryTerm[] = [
  {
    id: 'open-file-description',
    term: 'open file description',
    definition:
      'The kernel object behind one or more file descriptors. It keeps the file offset and the open flags, such as `O_APPEND`.',
  },
  {
    id: 'inode',
    term: 'inode',
    definition:
      'The filesystem record that keeps the metadata of a file: owner, mode, size, timestamps, and the location of its data blocks. It does not keep the file name.',
  },
  {
    id: 'errno',
    term: 'errno',
    definition:
      'The error code that a failed system call returns, such as `EMFILE`, `ENOSPC`, or `EACCES`. Runtimes show it in their error messages.',
  },
  {
    id: 'rlimit',
    term: 'resource limit (rlimit)',
    definition:
      'A per-process limit that the kernel enforces, such as `RLIMIT_NOFILE` for open file descriptors. It has a soft value and a hard value. The `ulimit` command and the systemd `Limit*=` settings change it.',
  },
  {
    id: 'reserved-blocks',
    term: 'reserved blocks',
    definition:
      'The part of an ext4 filesystem that only root can use. The default is 5%. A non-root process gets `ENOSPC` when only reserved blocks are free.',
  },
  {
    id: 'systemd',
    term: 'systemd',
    definition:
      'The init system and service manager on most current Linux distributions. It starts services, restarts them, applies their limits, and collects their output.',
  },
];

export const lesson: Lesson = {
  id: '02.1',
  title: 'Filesystems, file descriptors, and inodes',
  minutes: 22,
  objectives: [
    'Diagnose "too many open files" and "no space left on device" from messages and metrics.',
    'Explain why `df` and `du` show different values after a file is deleted.',
    'Tell block exhaustion from inode exhaustion with `df -h` and `df -i`.',
  ],
  pretest: [
    {
      id: '02.1.p1',
      type: 'choice',
      exercise: 'recall',
      prompt:
        'A Node.js service logs `Error: connect EMFILE 10.0.3.12:5432 - Local (undefined:undefined)`. Which limit did the service reach?',
      options: [
        {
          id: 'a',
          text: 'The limit of open file descriptors for this process.',
          correct: true,
          why: '`EMFILE` means the process has no free slot in its own descriptor table. A new socket needs a new descriptor, so `connect` fails before any packet leaves.',
        },
        {
          id: 'b',
          text: 'The `max_connections` setting of PostgreSQL.',
          correct: false,
          why: 'PostgreSQL rejects extra clients with the server message `sorry, too many clients already`. That error comes back over an open connection, not as a local `EMFILE`.',
        },
        {
          id: 'c',
          text: 'The system-wide table of open files.',
          correct: false,
          why: 'The system-wide limit gives `ENFILE`, not `EMFILE`. Engineers often mix the two codes and then raise the wrong limit.',
        },
        {
          id: 'd',
          text: 'The range of local ephemeral ports.',
          correct: false,
          why: 'Port exhaustion gives `EADDRNOTAVAIL` on `connect`. It is a different resource and a different fix.',
        },
      ],
      explanation:
        'Every socket, file, and pipe uses one {{term:file-descriptor}}. `EMFILE` is the per-process limit. `ENFILE` is the system-wide limit.',
    },
    {
      id: '02.1.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A worker fails with `ENOSPC: no space left on device` when it creates a new file. `df -h` shows the filesystem at 61% used. What is the most probable cause?',
      options: [
        {
          id: 'a',
          text: 'The filesystem has no free inodes.',
          correct: true,
          why: 'A new file needs a free inode. Millions of small files can use all inodes while most blocks are still free. `df -i` shows it.',
        },
        {
          id: 'b',
          text: 'The `df` output is old, and the disk is full.',
          correct: false,
          why: '`df` reads live filesystem counters. It is not a cache. Engineers who distrust the tool often miss the second counter, which is inodes.',
        },
        {
          id: 'c',
          text: 'The process has too many open files.',
          correct: false,
          why: 'Too many open files gives `EMFILE`, not `ENOSPC`. The kernel returns a different code for each resource.',
        },
        {
          id: 'd',
          text: 'The disk is slow, so the write timed out.',
          correct: false,
          why: 'A slow disk makes the call wait longer. It does not return `ENOSPC`.',
        },
      ],
      explanation:
        'A filesystem can run out of two things: data blocks and {{term:inode|inodes}}. `df -h` shows blocks. `df -i` shows inodes. Always check both.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'The `orders-api` service runs on a Linux 6.6 VM with `LimitNOFILE=4096` in its {{term:systemd}} unit. At 14:05, 31% of requests start to fail with HTTP 500. The log shows `Error: connect EMFILE 10.0.3.12:5432`. A restart fixes it, and six hours later the errors return.',
    },
    {
      kind: 'p',
      text: 'An agent proposes to raise the limit to 1,048,576. You must decide if this is a fix or a delay. To decide, you need to know what a file descriptor is, what consumes them, and how the disk counts space.',
    },
  ],
  segments: [
    {
      id: '02.1.s1',
      heading: 'Everything the process opens is a file descriptor',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:file-descriptor}} is a small integer in a per-process table. Files, TCP sockets, pipes, `epoll` instances, and timers all use one. Descriptors 0, 1, and 2 are standard input, output, and error.',
        },
        {
          kind: 'p',
          text: 'Each descriptor points to an {{term:open-file-description}} in the kernel. That object keeps the offset and the flags. For a regular file, it points to an {{term:inode}}, which points to the data blocks.',
        },
        {
          kind: 'diagram',
          diagramId: 'd02-fd-layers',
          caption: 'One process, three descriptors, three kinds of kernel object. Each open socket costs one descriptor, the same as a file.',
        },
        {
          kind: 'p',
          text: 'For a server, most descriptors are sockets. One client connection is one descriptor. One pooled database connection is one more. A server with 3,000 keep-alive clients and a pool of 20 uses about 3,020 descriptors before it opens a single file.',
        },
        {
          kind: 'artifact',
          artifact: {
            title: 'count descriptors of PID 2411',
            language: 'shell',
            lines: [
              '$ ls /proc/2411/fd | wc -l',
              '3988',
              '$ grep "Max open files" /proc/2411/limits',
              'Max open files            4096                 4096                 files',
              '$ ls -l /proc/2411/fd | awk \'{print $NF}\' | cut -d: -f1 | sort | uniq -c | sort -rn | head -3',
              '   3951 socket',
              '     19 anon_inode',
              '     12 pipe',
            ],
          },
        },
      ],
    },
    {
      id: '02.1.s2',
      heading: 'Two limits and two error codes',
      blocks: [
        {
          kind: 'p',
          text: 'The kernel enforces a per-process {{term:rlimit}} called `RLIMIT_NOFILE`. It has a soft value and a hard value. A process can raise its soft value up to the hard value without root.',
        },
        {
          kind: 'p',
          text: 'Current systemd versions give services a soft limit of 1024 and a hard limit of 524288. Node.js, Go 1.19+, and the HotSpot JVM raise their soft limit to the hard limit at start. A `LimitNOFILE=4096` line sets both values to 4096.',
        },
        {
          kind: 'table',
          head: ['Limit', 'Scope', '{{term:errno}}', 'Where to read it'],
          rows: [
            ['`RLIMIT_NOFILE`', 'one process', '`EMFILE`', '`/proc/<pid>/limits`'],
            ['`fs.file-max`', 'whole host', '`ENFILE`', '`/proc/sys/fs/file-nr`'],
            ['`fs.nr_open`', 'ceiling for the hard limit', 'setrlimit fails', '`/proc/sys/fs/nr_open`, default 1048576'],
          ],
        },
        {
          kind: 'ask',
          question: 'Why does a higher limit not fix the `orders-api` fault?',
          answer:
            'The errors come back six hours after each restart. That pattern is a leak, not a traffic peak. A limit of 1,048,576 only makes the service fail later, and the leaked sockets use more kernel memory. You must find the code path that does not close the descriptor.',
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'Set an alert on `process_open_fds / process_max_fds > 0.8`. Without it, the first signal of a leak is a burst of 500 errors.',
        },
      ],
    },
    {
      id: '02.1.s3',
      heading: 'Blocks and inodes: two ways to fill a disk',
      blocks: [
        {
          kind: 'p',
          text: 'A filesystem keeps file content in data blocks, usually 4 KiB each. It keeps metadata in inodes. A file name is only a directory entry that points to an inode number.',
        },
        {
          kind: 'p',
          text: 'ext4 makes a fixed number of inodes when you create the filesystem. The default is one inode per 16 KiB of space. A 50 GiB volume gets 3,276,800 inodes, and you cannot add more later. XFS allocates inodes on demand, up to a percentage of the space.',
        },
        {
          kind: 'artifact',
          artifact: {
            title: 'same filesystem, two views',
            language: 'shell',
            lines: [
              '$ df -h /var',
              'Filesystem      Size  Used Avail Use% Mounted on',
              '/dev/nvme1n1p1   49G   29G   19G  61% /var',
              '$ df -i /var',
              'Filesystem      Inodes   IUsed IFree IUse% Mounted on',
              '/dev/nvme1n1p1 3276800 3276800     0  100% /var',
            ],
          },
        },
        {
          kind: 'p',
          text: 'Both kinds of exhaustion return `ENOSPC`. A third case also returns it: ext4 keeps 5% of blocks as {{term:reserved-blocks}} for root. A service that does not run as root fails first, while root processes still write.',
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'When a database and its logs share one filesystem, a full disk stops database writes. PostgreSQL stops with a `PANIC` when it cannot write WAL.',
        },
      ],
    },
    {
      id: '02.1.s4',
      heading: 'Deleted files that still use space',
      blocks: [
        {
          kind: 'p',
          text: '`rm` calls `unlink()`, which removes a directory entry. The kernel frees the inode and its blocks only when no name and no open descriptor refers to it. A process that keeps the file open keeps the space.',
        },
        {
          kind: 'diagram',
          diagramId: 'd02-deleted-open',
          caption: 'Step through the deletion. The name goes away at once. The blocks stay until fd 5 closes.',
        },
        {
          kind: 'p',
          text: 'This is the usual cause when `df` shows a full disk and `du` shows much less. `lsof +L1` lists open files with a link count of 0. Free the space with a restart of the process, or truncate the file through its descriptor.',
        },
        {
          kind: 'artifact',
          artifact: {
            title: 'find and free a deleted open file',
            language: 'shell',
            lines: [
              '$ sudo lsof +L1',
              'COMMAND  PID USER FD TYPE DEVICE    SIZE/OFF NLINK  NODE NAME',
              'node    2411 app   5w REG  259,1 61203296256     0  1311 /var/log/app/app.log (deleted)',
              '$ sudo truncate -s 0 /proc/2411/fd/5',
            ],
          },
        },
        {
          kind: 'ask',
          question: 'Why is `rm` the wrong first action on a full disk with a busy log file?',
          answer:
            'The process keeps the file open, so `rm` frees no space. You also lose the log content that you need for the incident. Truncate the file, or rotate it and make the process reopen it.',
        },
      ],
    },
  ],
  worked: {
    title: 'Diagnose ENOSPC with free blocks',
    problem: [
      {
        kind: 'p',
        text: 'The `thumbs-worker` service writes cache files to `/var/cache/thumbs` on a 50 GiB ext4 volume. It fails with the log line below. `df -h /var` shows 61% used.',
      },
      {
        kind: 'artifact',
        artifact: {
          title: 'journalctl -u thumbs-worker',
          language: 'log',
          lines: [
            "2026-11-30T09:41:07.512Z ERROR thumbs-worker: ENOSPC: no space left on device, open '/var/cache/thumbs/9f/3a/9f3a71c2.webp'",
          ],
        },
      },
    ],
    steps: [
      {
        text: 'Read the errno and the call. `ENOSPC` on `open` means the kernel could not create a file. A new file needs a free inode and free blocks.',
        fade: 0,
      },
      {
        text: 'Run `df -i /var` next to `df -h /var`. Blocks show 61%. Inodes show `IUse% 100%`, with 3,276,800 of 3,276,800 used.',
        fade: 0,
      },
      {
        text: 'Find the directory that holds the inodes: `du --inodes -x /var | sort -n | tail -5`. The top entry is `/var/cache/thumbs` with about 3,190,000 files.',
        fade: 1,
      },
      {
        text: 'Find the cause in the code. The worker writes one 2 KiB file per thumbnail and never deletes old files. Each file uses one inode and one full 4 KiB block.',
        fade: 1,
      },
      {
        text: 'Mitigate: run `find /var/cache/thumbs -type f -mtime +7 -delete`. Then confirm that `IUse%` decreases in `df -i`.',
        fade: 2,
      },
      {
        text: 'Prevent a repeat. Add an expiry job and an alert at 80% inode use. Keep small objects in a key-value store or an object store.',
        fade: 0,
      },
    ],
    result:
      'The root cause is inode exhaustion. `df -h` cannot show this fault. A review of any design that writes one file per item must ask how many files exist after one year.',
  },
  failureModes: [
    {
      title: 'File descriptor leak',
      symptom:
        'The service works after a restart. After some hours, new connections fail and requests return 500. The time to failure depends on traffic.',
      signals:
        'The `process_open_fds` metric rises in a straight line and stops flat at `process_max_fds`. Logs show `Error: connect EMFILE 10.0.3.12:5432`. `ls -l /proc/<pid>/fd` shows thousands of `socket:[...]` entries.',
      fix: 'Group the descriptors by type to find the leaking resource. Close files and sockets on every code path, including error paths and early returns. Reuse one HTTP agent per upstream. Alert at 80% of the limit.',
    },
    {
      title: 'Deleted file held open',
      symptom: 'The disk is full, but the sum of all directories is much smaller than the used space. Deleting more files does not help.',
      signals:
        '`df -h` shows 100% while `du -sh` shows 38 GiB of 100 GiB. `lsof +L1` shows a line that ends with `(deleted)` and has a large `SIZE/OFF`.',
      fix: 'Truncate the file through `/proc/<pid>/fd/<n>`, or restart the process. Prevent it with log rotation that makes the process reopen its file, or write logs to stdout.',
    },
    {
      title: 'Inode exhaustion',
      symptom: 'File creation fails with `ENOSPC` while `df -h` shows free space. Writes to existing files still work.',
      signals:
        '`df -i` shows `IUse% 100%`. The inode use graph rises with the number of cache, session, or temporary files, not with bytes.',
      fix: 'Delete old small files, add an expiry policy, and alert on inode use. For new volumes with many small files, choose XFS or set a smaller bytes-per-inode ratio when you create ext4.',
    },
  ],
  drill: {
    id: '02.1.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt:
      'An agent wrote this report export handler. The service runs with `LimitNOFILE=8192`. The audit service keeps idle connections open for 60 seconds. A load test at 200 requests per second ends with `EMFILE` errors. Find the defects.',
    artifact: {
      title: 'reports/export.ts',
      language: 'ts',
      lines: [
        "import { open } from 'node:fs/promises';",
        "import https from 'node:https';",
        "import { pipeline } from 'node:stream/promises';",
        "import { createGzip } from 'node:zlib';",
        '',
        'const MAX_EXPORT_BYTES = 200 * 1024 * 1024;',
        '',
        'export async function exportReport(req: Req, res: Res) {',
        '  const id = parseReportId(req.params.id); // throws on bad input',
        '  const fh = await open(`/var/lib/reports/${id}.csv`, \'r\');',
        '  const { size } = await fh.stat();',
        '  if (size > MAX_EXPORT_BYTES) {',
        "    res.status(413).json({ error: 'report_too_large' });",
        '    return;',
        '  }',
        '  await audit(req.user.id, id);',
        "  res.setHeader('Content-Encoding', 'gzip');",
        '  await pipeline(fh.createReadStream(), createGzip(), res);',
        '}',
        '',
        'async function audit(userId: string, reportId: string) {',
        '  const agent = new https.Agent({ keepAlive: true });',
        "  await postJson('https://audit.internal/v1/events', { userId, reportId }, { agent });",
        '}',
      ],
    },
    defects: [
      {
        lines: [14, 16],
        title: 'The file handle is not closed on the early return or when `audit` throws.',
        why: 'Only the read stream on line 18 closes the handle. The 413 path and an `audit` failure leave the descriptor open. Node.js closes it only at garbage collection, with a warning, so descriptors build up under load.',
        fix: 'Wrap the code after line 10 in `try { ... } finally { await fh.close(); }`. `close()` is safe to call after the stream has closed the handle.',
      },
      {
        lines: [22],
        title: 'A new keep-alive agent for each call leaves one idle socket per request.',
        why: 'Each agent keeps its socket open after the call, and no later call reuses it. At 200 requests per second and a 60 second idle timeout, about 12,000 sockets stay open. That is above the limit of 8192.',
        fix: 'Create one agent at module level, for example `new https.Agent({ keepAlive: true, maxSockets: 50 })`, and pass it to every call.',
      },
    ],
    decoys: [
      {
        lines: [18],
        why: '`pipeline` destroys all streams when one of them fails. On success, the read stream ends, and its default `autoClose` closes the file handle.',
      },
      {
        lines: [6],
        why: 'A size limit for exports is good practice. It protects memory and bandwidth and is not a descriptor problem.',
      },
    ],
    explanation:
      'Descriptor leaks hide in early returns, error paths, and objects that are made per request. Look for every `open`, `connect`, and `new Agent` and check that something closes or reuses it on every path.',
  },
  retrieval: [
    {
      id: '02.1.r1',
      type: 'choice',
      exercise: 'predict',
      proofs: ['e', 'a'],
      prompt:
        'On a 100 GiB volume, `df -h` shows 100% used. `du -sh -x /` shows 38 GiB. No snapshots or other mounts exist. What is the most probable cause?',
      options: [
        {
          id: 'a',
          text: 'A process keeps a deleted file open.',
          correct: true,
          why: '`du` counts only files that have a name. `df` counts allocated blocks. A large deleted file that is still open explains the gap of about 57 GiB. `lsof +L1` confirms it.',
        },
        {
          id: 'b',
          text: 'The filesystem has no free inodes.',
          correct: false,
          why: 'Inode exhaustion shows in `df -i`, not as 100% in `df -h`. It also does not make `du` and `df` disagree.',
        },
        {
          id: 'c',
          text: 'The 5% reserved blocks hide the space.',
          correct: false,
          why: 'The reserve is 5 GiB on this volume, and `df` does not count it as used. It cannot explain a gap of 57 GiB. Engineers often blame the reserve for any difference.',
        },
        {
          id: 'd',
          text: 'The filesystem is damaged and needs `fsck`.',
          correct: false,
          why: 'Corruption is rare and has its own kernel log lines. Running `fsck` needs an unmount and adds downtime without fixing the real cause.',
        },
      ],
      explanation: 'When `df` and `du` disagree by a large amount, look for deleted files that a process still holds open.',
    },
    {
      id: '02.1.r2',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['a'],
      prompt:
        'A service makes a new outbound HTTPS connection for each request and never reuses it. The upstream closes idle connections after 60 seconds. The service handles 150 requests per second. About how many file descriptors do these idle sockets use in steady state?',
      unit: 'descriptors',
      answer: 9000,
      tolerance: { kind: 'ratio', factor: 2 },
      steps: [
        'Each request leaves one idle socket, and each socket is one descriptor.',
        'Each socket stays open for 60 seconds before the upstream closes it.',
        'Open sockets = arrival rate × time open = 150 × 60 = 9,000.',
        'This is above a common limit such as 8192, so the service fails with `EMFILE`.',
      ],
      explanation:
        'Use rate × duration ({{term:littles-law}}) for any resource that a request holds for a fixed time. Connection reuse decreases the count to the size of the pool.',
    },
    {
      id: '02.1.r3',
      type: 'match',
      exercise: 'label',
      proofs: ['a'],
      diagramId: 'd02-fd-quiz',
      prompt: 'The diagram shows the path from a process to the bytes of a regular file. Match each letter to its layer.',
      pairs: [
        { id: 'a', left: 'A', right: 'File descriptor: an index in the per-process table' },
        { id: 'b', left: 'B', right: 'Open file description: offset and flags' },
        { id: 'c', left: 'C', right: 'Inode: owner, mode, size, block map' },
        { id: 'd', left: 'D', right: 'Data blocks on the block device' },
      ],
      explanation:
        'The descriptor belongs to the process. The open file description and the inode belong to the kernel. The name is not in this chain: it is a directory entry that points to the inode.',
    },
    {
      id: '02.1.r4',
      type: 'order',
      exercise: 'order',
      proofs: ['e'],
      prompt: 'A service logs `EMFILE`. Put the diagnosis steps in the correct order.',
      items: [
        { id: 'a', text: 'Confirm the errno in the log: `EMFILE` is the per-process limit.' },
        { id: 'b', text: 'Compare `ls /proc/<pid>/fd | wc -l` with `Max open files` in `/proc/<pid>/limits`.' },
        { id: 'c', text: 'Group the open descriptors by type: sockets, files, pipes.' },
        { id: 'd', text: 'Find the code path that opens this type of resource and does not close it.' },
        { id: 'e', text: 'Deploy the fix and an alert at 80% of the limit.' },
        { id: 'f', text: 'Confirm on the `process_open_fds` graph that the count stays flat under the same traffic.' },
      ],
      explanation:
        'Confirm the limit first. Then find which resource uses it and which code leaks it. After the fix, a flat descriptor graph proves the leak is gone. Raise the limit only when the count is real load and stays flat.',
    },
    {
      id: '02.1.r5',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a', 'e'],
      prompt:
        '`df -h /data` shows `Size 100G, Used 95G, Avail 0, Use% 100%` on ext4. A root backup script can still write to `/data`. The `postgres` user gets `ENOSPC`. Why?',
      options: [
        {
          id: 'a',
          text: 'The last 5 GiB are reserved blocks that only root can use.',
          correct: true,
          why: 'ext4 reserves 5% by default. `Avail` excludes the reserve, so it is 0 for normal users while root can still use it.',
        },
        {
          id: 'b',
          text: 'The `postgres` user has a disk quota of 95 GiB.',
          correct: false,
          why: 'A quota returns `EDQUOT`, not `ENOSPC`. Quotas are also rare on server volumes.',
        },
        {
          id: 'c',
          text: 'PostgreSQL holds 5 GiB of deleted files open.',
          correct: false,
          why: 'Deleted open files would count as used for root as well. They do not explain why root can write and `postgres` cannot.',
        },
        {
          id: 'd',
          text: 'The filesystem is mounted read-only for non-root users.',
          correct: false,
          why: 'A read-only mount gives `EROFS` for every user, including root.',
        },
      ],
      explanation:
        '`Used + Avail` is less than `Size` by the reserve. Alert on `Avail`, and remember that the reserve delays the failure only for root processes.',
    },
  ],
  checklist: [
    'Every `open`, socket, and stream in agent code is closed on all paths: success, error, and early return.',
    'HTTP clients and database pools are created once per process, not once per request.',
    'The unit file or container spec sets an explicit descriptor limit, and a metric tracks open descriptors against it.',
    'Disk alerts cover both blocks (`df -h`) and inodes (`df -i`).',
    'Designs that write one file per item state the expected file count and an expiry policy.',
    'Logs and database data are on separate filesystems, or log volume has a hard cap.',
  ],
  glossary: ['open-file-description', 'inode', 'errno', 'rlimit', 'reserved-blocks', 'systemd'],
};
