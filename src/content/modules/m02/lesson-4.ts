import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const diagrams: Diagram[] = [
  {
    id: 'd02-log-paths',
    title: 'Where the log lines of a service go',
    cols: 4,
    rows: 3,
    groups: [{ id: 'g-host', label: 'host vm-api-3', col: 0, row: 0, w: 3, h: 3 }],
    nodes: [
      { id: 'app', kind: 'process', label: 'api process', sub: 'fd 1, fd 2, fd 7', col: 0, row: 1 },
      { id: 'journald', kind: 'service', label: 'journald', sub: 'stream socket', col: 1, row: 0 },
      { id: 'journal', kind: 'datastore', label: '/var/log/journal', sub: 'capped, binary', col: 2, row: 0 },
      { id: 'file', kind: 'datastore', label: 'app.log', sub: '/var/log/api', col: 1, row: 2 },
      { id: 'rotate', kind: 'process', label: 'logrotate', sub: 'daily timer', col: 2, row: 2 },
      { id: 'shipper', kind: 'process', label: 'log shipper', sub: 'Fluent Bit', col: 2, row: 1 },
      { id: 'central', kind: 'external', label: 'central log store', sub: 'CloudWatch, Loki', col: 3, row: 1 },
    ],
    edges: [
      { id: 'e-out', from: 'app', to: 'journald', kind: 'async', label: 'stdout/stderr' },
      { id: 'e-jw', from: 'journald', to: 'journal', kind: 'async', label: 'append' },
      { id: 'e-fw', from: 'app', to: 'file', kind: 'async', label: 'write() fd 7' },
      { id: 'e-rot', from: 'rotate', to: 'file', kind: 'sync', label: 'rename' },
      { id: 'e-jr', from: 'journal', to: 'shipper', kind: 'async', label: 'read' },
      { id: 'e-fr', from: 'file', to: 'shipper', kind: 'async', label: 'tail' },
      { id: 'e-ship', from: 'shipper', to: 'central', kind: 'async', label: 'ship' },
    ],
    steps: [
      {
        caption: 'systemd connects stdout and stderr of the service to a journald socket. Every line the process prints goes there.',
        active: ['app', 'e-out', 'journald'],
        packet: 'e-out',
      },
      {
        caption: 'journald appends to its journal files. It deletes old entries when the journal reaches its size cap.',
        active: ['journald', 'e-jw', 'journal'],
        packet: 'e-jw',
      },
      {
        caption: 'The process can also open its own file. Nothing caps this file unless you configure rotation.',
        active: ['app', 'e-fw', 'file'],
        packet: 'e-fw',
      },
      {
        caption: 'logrotate renames and compresses old files on a schedule. It runs once per day by default.',
        active: ['rotate', 'e-rot', 'file'],
        packet: 'e-rot',
      },
      {
        caption: 'A shipper reads both sources and sends the lines off the host. The local files are only a buffer.',
        active: ['shipper', 'e-jr', 'e-fr', 'e-ship', 'central'],
        packet: 'e-ship',
      },
    ],
  },
  {
    id: 'd02-rotate-reopen',
    title: 'Rotation with and without reopen',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'app', kind: 'process', label: 'payments', sub: 'fd 7', col: 0, row: 0 },
      { id: 'lr', kind: 'process', label: 'logrotate', col: 0, row: 1 },
      { id: 'old', kind: 'service', label: 'inode 1311', sub: 'app.log, then .1', col: 2, row: 0 },
      { id: 'new', kind: 'service', label: 'inode 1400', sub: 'new app.log', col: 2, row: 1 },
    ],
    edges: [
      { id: 'e-w1', from: 'app', to: 'old', kind: 'sync', label: 'write()' },
      { id: 'e-w2', from: 'app', to: 'new', kind: 'sync', label: 'write()' },
      { id: 'e-mv', from: 'lr', to: 'old', kind: 'sync', label: 'rename' },
      { id: 'e-cr', from: 'lr', to: 'new', kind: 'sync', label: 'create' },
      { id: 'e-hup', from: 'lr', to: 'app', kind: 'async', label: 'SIGHUP' },
    ],
    steps: [
      {
        caption: 'The process writes to fd 7. The descriptor points to inode 1311, which has the name `app.log`.',
        active: ['app', 'e-w1', 'old'],
        packet: 'e-w1',
      },
      {
        caption: 'logrotate renames `app.log` to `app.log.1`. The inode does not change, so fd 7 still points to it.',
        active: ['lr', 'e-mv', 'old'],
        packet: 'e-mv',
      },
      {
        caption: 'logrotate creates a new, empty `app.log` with inode 1400.',
        active: ['lr', 'e-cr', 'new'],
        packet: 'e-cr',
      },
      {
        caption: 'Without a signal, the process keeps writing to `app.log.1`. The new file stays empty, and the old file keeps growing.',
        active: ['app', 'e-w1', 'old'],
        failed: ['new'],
      },
      {
        caption: 'With a `postrotate` SIGHUP, the process closes fd 7 and opens `app.log` again.',
        active: ['lr', 'e-hup', 'app'],
        packet: 'e-hup',
      },
      {
        caption: 'New lines now go to inode 1400. logrotate can compress and later delete `app.log.1`, and the space becomes free.',
        active: ['app', 'e-w2', 'new'],
        packet: 'e-w2',
      },
    ],
  },
];

export const glossary: GlossaryTerm[] = [
  {
    id: 'standard-streams',
    term: 'standard streams (stdout, stderr)',
    definition:
      'File descriptors 1 and 2 of a process. The process writes to them without knowing the destination. The parent, such as systemd or a container runtime, decides where the bytes go.',
  },
  {
    id: 'journald',
    term: 'journald',
    definition:
      'The systemd log service. It collects the stdout and stderr of services and kernel messages, and stores them in binary journal files. You read it with `journalctl`.',
  },
  {
    id: 'log-rotation',
    term: 'log rotation',
    definition:
      'A method that closes the current log file, keeps a fixed number of old files, and deletes the oldest. Without rotation, log files grow until the disk is full.',
  },
  {
    id: 'copytruncate',
    term: 'copytruncate',
    definition:
      'A logrotate mode that copies the log file and then truncates the original to zero. The process does not need to reopen the file, but lines written between the copy and the truncate are lost.',
  },
  {
    id: 'log-driver',
    term: 'log driver',
    definition:
      'The part of a container runtime that takes the stdout and stderr of a container and stores or sends them. Docker uses `json-file` by default.',
    aws: 'awslogs driver to CloudWatch Logs',
    gcp: 'gcplogs driver to Cloud Logging',
    azure: 'Azure Monitor Logs',
  },
];

export const lesson: Lesson = {
  id: '02.4',
  title: 'Logs: stdout, journald, and rotation',
  minutes: 20,
  objectives: [
    'Find where a service writes logs. Identify the risk of logs without rotation.',
    'Calculate the time until a disk is full from the log rate and the free space.',
    'Select a rotation method that does not lose lines or stop the service.',
  ],
  pretest: [
    {
      id: '02.4.p1',
      type: 'choice',
      exercise: 'recall',
      prompt: 'A service runs under systemd and prints its logs with `console.log`. Where do the lines go by default?',
      options: [
        {
          id: 'a',
          text: 'To journald. You read them with `journalctl -u <service>`.',
          correct: true,
          why: 'systemd connects stdout and stderr of a service to journald by default.',
        },
        {
          id: 'b',
          text: 'To `/var/log/syslog` only.',
          correct: false,
          why: 'On some distributions, rsyslog also copies the journal to `/var/log/syslog`. That is a second copy, and the primary destination is still journald.',
        },
        {
          id: 'c',
          text: 'Nowhere, because a service has no terminal.',
          correct: false,
          why: 'A service has no terminal, but systemd gives it stdout and stderr anyway. The lines are not lost.',
        },
        {
          id: 'd',
          text: 'To a file in the working directory of the service.',
          correct: false,
          why: 'No runtime writes `console.log` to a file by itself. Only the code of the service or the unit settings can send output to a file.',
        },
      ],
      explanation:
        'The {{term:standard-streams}} of a process go where the parent connects them. Under systemd, the parent connects them to {{term:journald}}.',
    },
    {
      id: '02.4.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A service writes 18 GB of logs per day to `/var/log/payments/app.log`. No rotation is configured. The PostgreSQL data is on the same filesystem, with 100 GB free. What happens after about 5.5 days?',
      options: [
        {
          id: 'a',
          text: 'The disk is full. PostgreSQL cannot write WAL and stops with a PANIC.',
          correct: true,
          why: '100 GB / 18 GB per day is about 5.5 days. When the disk is full, every process that writes to it fails, and the database is one of them.',
        },
        {
          id: 'b',
          text: 'The kernel deletes the oldest log lines to make space.',
          correct: false,
          why: 'The kernel never deletes file content to free space. Only journald caps its own files. A plain file grows until `ENOSPC`.',
        },
        {
          id: 'c',
          text: 'Only the logging fails. The service and the database continue.',
          correct: false,
          why: 'All writers share the free space. The database needs it for WAL and temporary files, so it fails too.',
        },
        {
          id: 'd',
          text: 'logrotate starts automatically when the disk is 90% full.',
          correct: false,
          why: 'logrotate runs on a timer and only for files in its config. It does not watch disk usage.',
        },
      ],
      explanation:
        'Logs without {{term:log-rotation}} are a slow outage. The time to failure is the free space divided by the log rate.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'At 03:12, the payments host stops accepting writes. PostgreSQL logs `PANIC: could not write to file "pg_wal/xlogtemp.1234": No space left on device`. A developer left debug logging on, and the service wrote 18 GB per day to its own log file.',
    },
    {
      kind: 'p',
      text: 'An agent proposes a logrotate config as the fix. You must check where the service writes, if the rotation frees space, and if the rotation can stop the service.',
    },
  ],
  segments: [
    {
      id: '02.4.s1',
      heading: 'Three places a log line can go',
      blocks: [
        {
          kind: 'p',
          text: 'A service writes logs in one of three ways. It prints to stdout or stderr. It opens its own file. Or it sends lines to a log socket, such as syslog.',
        },
        {
          kind: 'diagram',
          diagramId: 'd02-log-paths',
          caption: 'Step through the paths. The stream path is capped by journald. The file path is capped only by your rotation config.',
        },
        {
          kind: 'table',
          head: ['Run model', 'Where stdout goes', 'Read with', 'Default cap'],
          rows: [
            ['systemd service', 'journald', '`journalctl -u <unit>`', '10% of the filesystem, max 4 GiB'],
            ['Docker', '`/var/lib/docker/containers/<id>/<id>-json.log`', '`docker logs`', 'none with `json-file`'],
            ['Kubernetes', '`/var/log/pods/<ns>_<pod>_<uid>/<container>/0.log`', '`kubectl logs`', '10 MiB × 5 files per container'],
            ['Amazon ECS with `awslogs`', 'CloudWatch Logs', 'console or CLI', 'retention setting of the log group'],
          ],
        },
        {
          kind: 'ask',
          question: 'How do you prove where a running process writes, without reading its code?',
          answer:
            'List its descriptors: `ls -l /proc/<pid>/fd`. Descriptor 1 and 2 show a socket, a pipe, or a file. Any other log file that the process has open also appears in the list.',
        },
      ],
    },
    {
      id: '02.4.s2',
      heading: 'journald limits',
      blocks: [
        {
          kind: 'p',
          text: 'With the default `Storage=auto`, journald keeps the journal on disk when `/var/log/journal` exists. Otherwise it keeps it in memory under `/run/log/journal`, and a reboot deletes it. `journalctl --disk-usage` shows the current size.',
        },
        {
          kind: 'p',
          text: 'journald also limits the rate per service. The default is 10,000 messages per 30 s, and journald scales it up a little when the disk has much free space. Lines above the limit are dropped, and journald writes one line that counts them.',
        },
        {
          kind: 'artifact',
          artifact: {
            title: 'journalctl -u systemd-journald',
            language: 'log',
            lines: ['Nov 30 03:01:44 vm-pay-1 systemd-journald[412]: Suppressed 48211 messages from payments.service'],
          },
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'Rate limits drop lines during the incidents where you need them most. Decrease the volume at the source before you raise `LogRateLimitBurst=` for a unit.',
        },
      ],
    },
    {
      id: '02.4.s3',
      heading: 'Rotation must make the process reopen',
      blocks: [
        {
          kind: 'p',
          text: 'logrotate renames the current file and creates a new one. The process still holds a descriptor to the old inode. It keeps writing to the renamed file until it reopens the path.',
        },
        {
          kind: 'diagram',
          diagramId: 'd02-rotate-reopen',
          caption: 'Step through a rotation. Steps 4 and 5 show the difference between no signal and a reopen signal.',
        },
        {
          kind: 'table',
          head: ['Method', 'Line loss', 'Process change', 'Risk'],
          rows: [
            ['`create` + `postrotate` SIGHUP', 'none', 'must reopen on a signal', 'the wrong signal stops the service'],
            ['{{term:copytruncate}}', 'lines between copy and truncate', 'none', 'a gap in the logs; the copy needs free space'],
            ['stdout only', 'none', 'remove the file logger', 'the supervisor must cap the stream'],
          ],
        },
        {
          kind: 'p',
          text: 'If the old file is deleted later and the process never reopened it, the space does not come back. That is the deleted-open-file fault: `df` shows full, `du` does not.',
        },
      ],
    },
    {
      id: '02.4.s4',
      heading: 'The fill-time budget',
      blocks: [
        {
          kind: 'p',
          text: 'Calculate the log rate: requests per second × lines per request × bytes per line. Then divide the free space by the rate. A daily rotation does not help if one day of logs is larger than the free space.',
        },
        {
          kind: 'artifact',
          artifact: {
            title: 'alert: disk full within 24 h',
            language: 'promql',
            lines: [
              'predict_linear(node_filesystem_avail_bytes{mountpoint="/var"}[6h], 24 * 3600) < 0',
            ],
          },
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'Do not keep application logs on the database filesystem. A log burst then stops the database. Use a separate volume, or ship logs off the host and cap the local buffer.',
        },
        {
          kind: 'ask',
          question: 'Why does a container platform prefer stdout to log files?',
          answer:
            'The runtime and the log agent own the stream. They cap it, rotate it, and ship it in one standard way. A file inside the container needs its own rotation, and it disappears when the container is replaced.',
        },
      ],
    },
  ],
  worked: {
    title: 'Find where inventory-sync writes, and when the disk fills',
    problem: [
      {
        kind: 'p',
        text: 'The disk alert fires on `vm-inv-2`. The `inventory-sync` service runs under systemd. The `/var` filesystem has 22 GiB free.',
      },
    ],
    steps: [
      {
        text: 'Find the process: `systemctl show -p MainPID --value inventory-sync` returns `2290`.',
        fade: 0,
      },
      {
        text: 'Check the streams: `ls -l /proc/2290/fd/1 /proc/2290/fd/2` shows `socket:[48121]`. stdout goes to journald.',
        fade: 0,
      },
      {
        text: 'Check for files: `ls -l /proc/2290/fd | grep -v -e socket -e pipe` shows `/var/log/inventory/sync.log`. The service also writes its own file.',
        fade: 1,
      },
      {
        text: 'Check rotation: `grep -rl /var/log/inventory /etc/logrotate.d/` returns nothing. The file has no rotation.',
        fade: 1,
      },
      {
        text: 'Calculate the rate: the file is 14 GiB after 3 days, so about 4.7 GiB per day. 22 GiB / 4.7 GiB per day is about 4.7 days to a full disk.',
        fade: 2,
      },
      {
        text: 'Decide: remove the file logger and keep stdout, which journald caps. If the file must stay, add rotation with `maxsize 1G` and a reopen signal.',
        fade: 2,
      },
    ],
    result:
      'The service writes to two places. The journal is capped. The file is not, and it fills the disk in under 5 days. The fix removes the uncapped path.',
  },
  failureModes: [
    {
      title: 'Disk full from a log file with no rotation',
      symptom: 'Writes fail on the host. The database or other services stop with `No space left on device`.',
      signals:
        '`node_filesystem_avail_bytes` decreases in a straight line. `du -xh /var --max-depth=2` shows one large log directory. The database log shows `PANIC: could not write to file "pg_wal/..."`.',
      fix: 'Truncate the file to free space at once. Then add size-based rotation, decrease the log level, and alert with `predict_linear` on the free space.',
    },
    {
      title: 'Rotation without reopen',
      symptom: 'After the rotation, the new log file stays empty. The old file keeps growing, and deleted old files do not free space.',
      signals:
        '`ls -l /var/log/payments` shows `app.log` with 0 bytes and `app.log.1` with 9.8 GB and a current timestamp. Later, `lsof +L1` shows `app.log.1 (deleted)`.',
      fix: 'Send the reopen signal of the service in `postrotate`, usually SIGHUP or SIGUSR1. If the service cannot reopen, use `copytruncate` and accept a small gap, or log to stdout.',
    },
    {
      title: 'Lines dropped by the journald rate limit',
      symptom: 'During an incident, the logs have gaps of many seconds. The error that you look for is not in the journal.',
      signals:
        'The journald log shows `Suppressed 48211 messages from payments.service`. The gaps match bursts of errors.',
      fix: 'Decrease the volume at the source. Log one line per error type with a counter. Put debug output behind a flag. Raise `LogRateLimitBurst=` only for a known, bounded rate.',
    },
  ],
  drill: {
    id: '02.4.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt:
      'An agent wrote this logrotate config. With debug on, `payments` writes up to 18 GB per day to `app.log`. The disk has 100 GB free. The service reopens its log on SIGHUP, and its unit has `Restart=on-failure`. logrotate runs once per day. Find the defects.',
    artifact: {
      title: '/etc/logrotate.d/payments',
      language: 'text',
      lines: [
        '# /etc/logrotate.d/payments  (added in PR #482)',
        '/var/log/payments/app.log {',
        '    weekly',
        '    rotate 4',
        '    missingok',
        '    notifempty',
        '    compress',
        '    delaycompress',
        '    create 0640 payments adm',
        '    sharedscripts',
        '    postrotate',
        '        systemctl kill --signal=SIGTERM payments.service',
        '    endscript',
        '}',
      ],
    },
    defects: [
      {
        lines: [3],
        title: 'A weekly rotation cannot keep up with 18 GB per day.',
        why: 'Up to 126 GB accumulate between two rotations, but only 100 GB are free. The disk fills before the first rotation.',
        fix: 'Rotate by size: add `maxsize 2G` and run logrotate every hour, for example with a `logrotate.timer` override.',
      },
      {
        lines: [12],
        title: 'The postrotate script stops the service.',
        why: 'SIGTERM is a stop request, not a reopen request. systemd treats an exit on SIGTERM as clean, so `Restart=on-failure` does not start the service again. Each rotation becomes an outage.',
        fix: 'Send the reopen signal: `systemctl kill --signal=SIGHUP payments.service`.',
      },
    ],
    decoys: [
      {
        lines: [8],
        why: '`delaycompress` leaves `app.log.1` uncompressed for one cycle. This is correct when a process can write to the old file for a short time after the rotation.',
      },
      {
        lines: [9],
        why: 'Mode `0640` with the group `adm` lets operators read the logs, and other users cannot. This is a common, correct pattern.',
      },
    ],
    explanation:
      'Check two things in every rotation config. Compare the interval with the write rate. Compare the signal with the behavior of the service.',
  },
  retrieval: [
    {
      id: '02.4.r1',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['a'],
      prompt:
        'A service handles 1,500 requests per second. Each request writes 2 log lines of about 500 bytes to a local file. The disk has 200 GB free. About how many hours until the disk is full?',
      unit: 'hours',
      answer: 37,
      tolerance: { kind: 'ratio', factor: 2 },
      steps: [
        'Rate = 1,500 × 2 × 500 bytes = 1,500,000 bytes per second, which is 1.5 MB/s.',
        'Time = 200,000 MB / 1.5 MB/s = about 133,000 s.',
        '133,000 s / 3,600 = about 37 hours.',
      ],
      explanation:
        'At this rate, one day of logs is about 130 GB. A daily rotation keeps at least one full day on disk, so it is not enough. Rotate by size, or ship the logs off the host.',
    },
    {
      id: '02.4.r2',
      type: 'choice',
      exercise: 'recall',
      proofs: ['e'],
      prompt: 'A Node.js service runs in a Kubernetes pod and prints JSON lines to stdout. Where are the lines stored on the node, and what caps them?',
      options: [
        {
          id: 'a',
          text: 'Under `/var/log/pods/`, and the kubelet rotates them at 10 MiB with 5 files by default.',
          correct: true,
          why: 'The container runtime writes the stream to a file under `/var/log/pods/`. The kubelet settings `containerLogMaxSize` and `containerLogMaxFiles` cap it.',
        },
        {
          id: 'b',
          text: 'In journald on the node, with the journald size cap.',
          correct: false,
          why: 'Container stdout does not go to journald with containerd on Kubernetes. Only the kubelet and runtime logs go there.',
        },
        {
          id: 'c',
          text: 'Inside the container filesystem, with no cap.',
          correct: false,
          why: 'stdout does not go to a file inside the container. The runtime takes the stream outside the container.',
        },
        {
          id: 'd',
          text: 'Nowhere on the node, because Kubernetes sends them to the cloud at once.',
          correct: false,
          why: 'Kubernetes has no built-in log shipping. A separate agent, often a DaemonSet, reads the files and ships them.',
        },
      ],
      explanation:
        'The node keeps only about 50 MiB per container. `kubectl logs` reads these files, so old lines disappear unless an agent ships them.',
    },
    {
      id: '02.4.r3',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['b'],
      justify: true,
      prompt:
        'A legacy service writes to `/var/log/legacy/app.log`. It cannot reopen its file, and the team cannot change its code this quarter. Which rotation method do you approve?',
      options: [
        {
          id: 'a',
          text: '`copytruncate` with `maxsize 1G`, and accept a small gap during each rotation.',
          correct: true,
          why: 'The service keeps its descriptor, and the size drops to zero after the copy. The cost is the loss of the lines written between the copy and the truncate.',
        },
        {
          id: 'b',
          text: '`create` with no `postrotate` script.',
          correct: false,
          why: 'The service keeps writing to the renamed file, so the new file stays empty. Later deletion of the old file frees no space.',
        },
        {
          id: 'c',
          text: 'Restart the service every night after the rotation.',
          correct: false,
          why: 'A restart drops requests in flight, unless the shutdown is graceful. It moves the risk from the disk to the availability of the service.',
        },
        {
          id: 'd',
          text: 'A cron job that runs `rm /var/log/legacy/app.log` every week.',
          correct: false,
          why: 'The service still holds the file open, so `rm` frees no space. You lose the logs and keep the disk full.',
        },
      ],
      explanation:
        'When a process cannot reopen, `copytruncate` is the only rotation that frees space without a restart. Write the line loss down as a known trade-off.',
    },
    {
      id: '02.4.r4',
      type: 'match',
      exercise: 'recall',
      proofs: ['e'],
      prompt: 'Match each log destination to the command that reads it.',
      pairs: [
        { id: 'a', left: 'stdout of a systemd service', right: '`journalctl -u <unit>`' },
        { id: 'b', left: 'stdout of a Docker container', right: '`docker logs <container>`' },
        { id: 'c', left: 'stdout of a Kubernetes container', right: '`kubectl logs <pod> -c <container>`' },
        { id: 'd', left: 'a file the process opens itself', right: '`tail -F <path>`' },
        { id: 'e', left: 'kernel messages', right: '`journalctl -k`' },
      ],
      explanation:
        '`tail -F` follows the path, not the descriptor, so it continues after a rotation. `tail -f` keeps reading the old file.',
    },
    {
      id: '02.4.r5',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'A VM runs a service with `docker run` and the default Docker log settings. The service prints 2 GB per day to stdout. What happens over a month?',
      options: [
        {
          id: 'a',
          text: 'The JSON log file of the container grows to about 60 GB, because `json-file` has no size cap by default.',
          correct: true,
          why: 'Docker keeps every line in `/var/lib/docker/containers/<id>/<id>-json.log`. You must set `max-size` and `max-file`, or use the `local` driver.',
        },
        {
          id: 'b',
          text: 'Docker keeps only the last 10 MB.',
          correct: false,
          why: 'The 10 MiB cap is a kubelet default, not a Docker default. Engineers often expect the same behavior on a plain VM.',
        },
        {
          id: 'c',
          text: 'The lines go to journald, which caps them at 4 GiB.',
          correct: false,
          why: 'Docker uses the `journald` driver only if you configure it. The default driver is `json-file`.',
        },
        {
          id: 'd',
          text: 'Docker drops lines when the container writes faster than 1 MB/s.',
          correct: false,
          why: 'Docker does not rate-limit container output by default. A slow log driver can block the writes of the process, but it does not drop them.',
        },
      ],
      explanation:
        'Set log limits in `/etc/docker/daemon.json`, for example `"log-opts": {"max-size": "100m", "max-file": "5"}`. The limits apply only to new containers.',
    },
  ],
  checklist: [
    'The service writes to stdout and stderr, or the PR explains why it needs a file.',
    'Every log file has rotation by size, and the interval matches the worst-case write rate.',
    'The `postrotate` signal reopens the file and does not stop the service.',
    'Docker hosts set `max-size` and `max-file`, and Kubernetes nodes keep the kubelet caps.',
    'Logs are not on the database filesystem, and a `predict_linear` alert watches free space.',
    'Debug logging has an owner and an expiry, and its volume is estimated before it goes on in production.',
  ],
  glossary: ['standard-streams', 'journald', 'log-rotation', 'copytruncate', 'log-driver'],
};
