import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const diagrams: Diagram[] = [
  {
    id: 'd02-blast-radius',
    title: 'What a compromised process can reach',
    cols: 4,
    rows: 3,
    groups: [{ id: 'g-host', label: 'host vm-billing-1', col: 1, row: 0, w: 3, h: 3 }],
    nodes: [
      { id: 'attacker', kind: 'external', label: 'attacker', sub: 'crafted request', col: 0, row: 1 },
      { id: 'svc', kind: 'process', label: 'billing-api', sub: 'PID 812', col: 1, row: 1 },
      { id: 'own', kind: 'datastore', label: '/var/lib/billing', sub: 'owner billing', col: 2, row: 0 },
      { id: 'key', kind: 'datastore', label: 'TLS private key', sub: '0600 root', col: 3, row: 1 },
      { id: 'shadow', kind: 'datastore', label: '/etc/shadow', sub: '0640 root:shadow', col: 2, row: 2 },
      { id: 'other', kind: 'datastore', label: 'ledger secrets', sub: '0600 ledger', col: 3, row: 2 },
    ],
    edges: [
      { id: 'e-exploit', from: 'attacker', to: 'svc', kind: 'sync', label: 'RCE exploit' },
      { id: 'e-own', from: 'svc', to: 'own', kind: 'sync', label: 'read/write' },
      { id: 'e-key', from: 'svc', to: 'key', kind: 'sync', label: 'read' },
      { id: 'e-shadow', from: 'svc', to: 'shadow', kind: 'sync', label: 'read' },
      { id: 'e-other', from: 'svc', to: 'other', kind: 'sync', label: 'read' },
    ],
    steps: [
      {
        caption: 'A deserialization bug lets an attacker run code inside `billing-api`. The code runs with the uid and capabilities of the process.',
        active: ['attacker', 'e-exploit', 'svc'],
        packet: 'e-exploit',
      },
      {
        caption: 'If the process runs as root, the kernel skips the permission checks. The attacker reads every file on the host.',
        active: ['svc', 'e-own', 'e-key', 'e-shadow', 'e-other', 'own', 'key', 'shadow', 'other'],
      },
      {
        caption: 'If the process runs as uid `billing`, the kernel checks the mode bits. Only the service data and world-readable files are reachable.',
        active: ['svc', 'e-own', 'own'],
        failed: ['e-key', 'e-shadow', 'e-other'],
      },
    ],
  },
];

export const glossary: GlossaryTerm[] = [
  {
    id: 'uid',
    term: 'user ID (uid) and group ID (gid)',
    definition:
      'The numbers that the kernel uses to decide what a process can access. User and group names are only labels in `/etc/passwd` and `/etc/group`. uid 0 is root.',
  },
  {
    id: 'file-mode',
    term: 'file mode',
    definition:
      'The permission bits of a file or directory: read, write, and execute for the owner, the group, and all others. Written in octal, for example `0640`.',
  },
  {
    id: 'umask',
    term: 'umask',
    definition:
      'A per-process mask that removes permission bits from new files and directories. With umask `0027`, a new file requested as `0666` gets `0640`.',
  },
  {
    id: 'linux-capability',
    term: 'Linux capability',
    definition:
      'One part of the power of root, given to a process on its own. For example, `CAP_NET_BIND_SERVICE` permits binding ports below 1024. Linux 6.x has 41 capabilities.',
  },
  {
    id: 'least-privilege',
    term: 'least privilege',
    definition:
      'The rule that a process gets only the permissions that its task needs. It limits what an attacker can do after a compromise.',
    aws: 'IAM least-privilege policies',
    gcp: 'IAM least privilege',
    azure: 'Azure RBAC least privilege',
  },
  {
    id: 'unit-file',
    term: 'unit file',
    definition:
      'The systemd configuration file of a service, for example `/etc/systemd/system/billing-api.service`. It sets the command, the user, the limits, and the sandbox options.',
  },
];

export const lesson: Lesson = {
  id: '02.2',
  title: 'Users, permissions, and least privilege',
  minutes: 20,
  objectives: [
    'Find permission defects in a service unit file and in file modes.',
    'Predict if a process can read, write, or traverse a path from its uid, gid, and the mode bits.',
    'Select the smallest set of privileges for a service that binds a port below 1024.',
  ],
  pretest: [
    {
      id: '02.2.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A service runs as root on a VM with no sandbox options. An attacker gets code execution inside the service. Which files can the attacker read?',
      options: [
        {
          id: 'a',
          text: 'Every file on the host, including other services\' secrets and `/etc/shadow`.',
          correct: true,
          why: 'Root bypasses the normal permission checks. One bug in one service exposes every secret on the host.',
        },
        {
          id: 'b',
          text: 'Only the files in the working directory of the service.',
          correct: false,
          why: 'The working directory is only a start point for relative paths. It is not a boundary, so an absolute path reaches any file.',
        },
        {
          id: 'c',
          text: 'No files, because systemd isolates each service by default.',
          correct: false,
          why: 'systemd applies no filesystem sandbox by default. You must add options such as `ProtectSystem=` and `ProtectHome=`.',
        },
        {
          id: 'd',
          text: 'Only files that the attacker writes first.',
          correct: false,
          why: 'Code execution as root is full read access at once. The attacker does not need to write anything first.',
        },
      ],
      explanation:
        'The privileges of the process are the privileges of the attacker after a compromise. {{term:least-privilege}} decreases what one bug can expose.',
    },
    {
      id: '02.2.p2',
      type: 'choice',
      exercise: 'recall',
      prompt:
        '`/etc/billing/tls.key` has mode `0640`, owner `root`, group `billing`. Which processes can read it?',
      options: [
        {
          id: 'a',
          text: 'Root, and processes that run with the group `billing`.',
          correct: true,
          why: 'Owner `root` has read and write (6). Group `billing` has read (4). Others have nothing (0).',
        },
        {
          id: 'b',
          text: 'Only root.',
          correct: false,
          why: 'That is mode `0600`. The middle digit 4 gives read access to the group.',
        },
        {
          id: 'c',
          text: 'Every process on the host.',
          correct: false,
          why: 'That needs a 4 in the last digit, as in `0644`. The last digit here is 0.',
        },
        {
          id: 'd',
          text: 'Processes of the group `billing` can read and write it.',
          correct: false,
          why: 'Write needs a 6 or 2 in the group digit. Here the group digit is 4, so the group can only read.',
        },
      ],
      explanation:
        'Read the three octal digits as owner, group, others. Each digit adds read (4), write (2), and execute (1).',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'An agent opens a PR that adds `billing-api` to a new VM as a systemd service. The service must bind port 443, write invoices to `/var/lib/billing`, and read a TLS key. The PR runs the service as root because "port 443 needs root".',
    },
    {
      kind: 'p',
      text: 'The same VM keeps the secrets of the `ledger` service. A bug in any library of `billing-api` would expose those secrets. You must find the permission defects and state the smallest set of privileges that works.',
    },
  ],
  segments: [
    {
      id: '02.2.s1',
      heading: 'The kernel checks numbers, not names',
      blocks: [
        {
          kind: 'p',
          text: 'Each process has a {{term:uid}}, a primary gid, and a list of extra groups. The kernel compares these numbers with the owner and group of a file. Names such as `billing` come from `/etc/passwd` and do not matter to the kernel.',
        },
        {
          kind: 'p',
          text: 'uid 0 is root. Root skips most permission checks. The service manager starts each service with the user and group in its unit file. So the unit file decides what an exploit can reach.',
        },
        {
          kind: 'diagram',
          diagramId: 'd02-blast-radius',
          caption: 'Step through: the same exploit reaches every file as root, and only the service data as a dedicated user.',
        },
        {
          kind: 'ask',
          question: 'Why give each service its own user, and not one shared `app` user?',
          answer:
            'With a shared user, a compromise of one service gives access to the files of all services that use that user. A dedicated uid per service keeps each service inside its own files.',
        },
      ],
    },
    {
      id: '02.2.s2',
      heading: 'Mode bits and the umask',
      blocks: [
        {
          kind: 'p',
          text: 'The {{term:file-mode}} has three octal digits: owner, group, and others. Each digit adds read (4), write (2), and execute (1). On a directory, execute means "traverse": a process needs it on every parent directory to reach a file.',
        },
        {
          kind: 'table',
          head: ['Mode', 'Use', 'Effect'],
          rows: [
            ['`0600`', 'private key, token file', 'only the owner reads and writes'],
            ['`0640`', 'config that a service reads', 'owner writes, group reads'],
            ['`0750`', 'data directory', 'owner full, group traverses and lists'],
            ['`0755`', 'binaries', 'everyone runs, only owner changes'],
            ['`0777`', 'never on a server', 'any user can change or replace content'],
          ],
        },
        {
          kind: 'p',
          text: 'The {{term:umask}} removes bits from new files. The systemd default is `0022`, so new files get `0644`. Set `UMask=0027` for a service that writes private data.',
        },
        {
          kind: 'ask',
          question: 'A file is `0644`, but the service gets `EACCES` when it opens it. What do you check next?',
          answer:
            'Check every parent directory with `namei -l <path>`. A parent directory without execute for the service user blocks the path, whatever the file mode is.',
        },
      ],
    },
    {
      id: '02.2.s3',
      heading: 'Capabilities: a part of root, not all of it',
      blocks: [
        {
          kind: 'p',
          text: 'Linux splits the power of root into units called {{term:linux-capability|capabilities}}. A process can hold one capability without the rest. A port below 1024 needs only `CAP_NET_BIND_SERVICE`.',
        },
        {
          kind: 'table',
          head: ['Capability', 'Permits', 'Review note'],
          rows: [
            ['`CAP_NET_BIND_SERVICE`', 'bind ports below 1024', 'safe and narrow'],
            ['`CAP_NET_RAW`', 'raw sockets, ping', 'lets a process forge packets'],
            ['`CAP_DAC_OVERRIDE`', 'skip file permission checks', 'reads and writes any file'],
            ['`CAP_SYS_ADMIN`', 'mount, namespaces, many admin calls', 'close to full root; reject by default'],
          ],
        },
        {
          kind: 'p',
          text: 'A service behind a load balancer often needs no capability at all. It listens on a high port such as 8080, and the load balancer listens on 443.',
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'Do not run `setcap` on a shared runtime binary such as `/usr/bin/node`. Every process that runs that binary gets the capability.',
        },
      ],
    },
    {
      id: '02.2.s4',
      heading: 'Least privilege in a unit file',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:unit-file}} can set the user and a sandbox for the service. Start from the needs of the service and add only those. `systemd-analyze security <unit>` gives an exposure score from 0 to 10.',
        },
        {
          kind: 'table',
          head: ['Directive', 'Effect'],
          rows: [
            ['`User=`, `Group=`', 'run as a dedicated, non-root user'],
            ['`AmbientCapabilities=`', 'give the listed capabilities to the non-root process'],
            ['`CapabilityBoundingSet=`', 'upper limit: no other capability is possible'],
            ['`NoNewPrivileges=yes`', 'setuid binaries cannot raise privileges'],
            ['`ProtectSystem=strict`', 'the whole filesystem is read-only, except `/dev`, `/proc`, and `/sys`'],
            ['`ReadWritePaths=`, `StateDirectory=`', 'the only writable paths'],
            ['`ProtectHome=yes`, `PrivateTmp=yes`', 'no access to `/home`; a private `/tmp`'],
            ['`DynamicUser=yes`', 'systemd allocates a temporary uid at each start'],
            ['`+` before an `ExecStart*=` path', 'this one command runs as root, outside the sandbox'],
          ],
        },
      ],
    },
    {
      id: '02.2.s5',
      heading: 'Secrets and code paths on the host',
      blocks: [
        {
          kind: 'p',
          text: 'A unit file is world-readable, usually `0644`. systemd also shows the `Environment=` values of a unit to unprivileged users over D-Bus. Any local user can run `systemctl show -p Environment billing-api` and read a password that you put there.',
        },
        {
          kind: 'p',
          text: 'Put secrets in a file with mode `0600` and owner `root`, and load it with `LoadCredential=`. The service manager reads the file as root and gives the service a private copy under `$CREDENTIALS_DIRECTORY`. An `EnvironmentFile=` with mode `0600` and owner `root` also works, because systemd reads it before it drops privileges.',
        },
        {
          kind: 'table',
          head: ['Path', 'Owner and mode', 'Reason'],
          rows: [
            ['`/opt/billing` (code)', '`root:root 0755`', 'the service cannot change its own code'],
            ['`/etc/billing/config.yaml`', '`root:billing 0640`', 'the service reads it and cannot change it'],
            ['`/etc/billing/tls.key`', '`root:billing 0640`, or a credential', 'only root and the service group read it'],
            ['`/var/lib/billing`', '`billing:billing 0750`', 'the only path the service writes'],
            ['unit file', '`root:root 0644`', 'readable by every user, so no secrets inside'],
          ],
        },
        {
          kind: 'ask',
          question: 'The unit has `ExecStartPre=+/opt/billing/bin/migrate.sh`, and `/opt/billing` belongs to `billing`. Why is this a privilege defect?',
          answer:
            'The `+` prefix makes systemd run the script as root at every start. An exploit in the service runs as `billing`, so it can change the script. At the next restart, systemd runs the changed script as root. One bug in the service becomes full root on the host.',
        },
      ],
    },
  ],
  worked: {
    title: 'Write a least-privilege unit for billing-api',
    problem: [
      {
        kind: 'p',
        text: 'The service binds port 443 directly. It writes to `/var/lib/billing` and reads `/etc/billing/config.yaml`, which contains a database password. It must not run as root.',
      },
    ],
    steps: [
      {
        text: 'List the needs: bind 443, write one directory, read one config file. Nothing else is needed.',
        fade: 0,
      },
      {
        text: 'Create a system user without a login shell: `useradd --system --no-create-home --shell /usr/sbin/nologin billing`.',
        fade: 0,
      },
      {
        text: 'Protect the config: `chown root:billing /etc/billing/config.yaml` and `chmod 0640`. The service reads it and cannot change it.',
        fade: 1,
      },
      {
        text: 'Give the port and nothing more: `AmbientCapabilities=CAP_NET_BIND_SERVICE` and `CapabilityBoundingSet=CAP_NET_BIND_SERVICE`.',
        fade: 1,
      },
      {
        text: 'Add the sandbox: `NoNewPrivileges=yes`, `ProtectSystem=strict`, `StateDirectory=billing`, `ProtectHome=yes`, `PrivateTmp=yes`, `UMask=0027`.',
        fade: 2,
      },
      {
        text: 'Verify on the host: `ps -o user,pid,cmd -C node` shows `billing`. `grep CapEff /proc/<pid>/status` shows `0000000000000400`, which is bit 10.',
        fade: 0,
      },
    ],
    result:
      'The service binds 443, writes only its state directory, and reads its config. An exploit cannot read other secrets, cannot write system files, and cannot gain root through a setuid binary.',
  },
  failureModes: [
    {
      title: 'Files left owned by root after a user change',
      symptom: 'A service that ran as root is changed to a dedicated user. It fails at start, or fails on the first write.',
      signals:
        "The log shows `Error: EACCES: permission denied, open '/var/lib/billing/ledger.wal'`. `ls -l` shows the files owned by `root`.",
      fix: 'Change the owner once with `chown -R billing:billing /var/lib/billing`, or use `StateDirectory=billing`, which sets the owner at each start.',
    },
    {
      title: 'The sandbox blocks a path that the service writes',
      symptom: 'After an agent adds `ProtectSystem=strict`, the service starts, but one feature fails, for example the PDF export.',
      signals:
        "The log shows `Error: EROFS: read-only file system, open '/var/cache/billing/pdf-3812.tmp'`. The unit lists only `/var/lib/billing` in `ReadWritePaths=`.",
      fix: 'Add each write path on purpose: `CacheDirectory=billing` or another `ReadWritePaths=` entry. Test every feature that writes files before the hardened unit goes to production.',
    },
    {
      title: 'Secret readable by every user',
      symptom: 'A security scan or an audit finds that any local user can read a private key or a database password.',
      signals:
        '`ls -l` shows `-rw-r--r-- 1 root root 1704 Nov 30 09:12 /etc/billing/tls.key`. As a normal user, `systemctl show -p Environment billing-api` prints `DATABASE_URL=postgres://billing:...@10.0.3.12/billing`.',
      fix: 'Set mode `0640` with owner `root` and group `billing`. Move passwords from `Environment=` to `LoadCredential=`. Rotate every secret that other users could read.',
    },
  ],
  drill: {
    id: '02.2.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b'],
    prompt:
      'An agent wrote this unit file for `billing-api`. The service binds 443 and renders invoice PDFs with Chromium. An export job in the group `billing` reads the invoices. Find the permission defects.',
    artifact: {
      title: 'deploy/billing-api.service',
      language: 'text',
      lines: [
        '# deploy/billing-api.service',
        '[Unit]',
        'Description=Billing API',
        'After=network-online.target',
        'Wants=network-online.target',
        '',
        '[Service]',
        'Type=simple',
        'User=billing',
        'Group=billing',
        'ExecStartPre=+/usr/bin/install -d -o billing -g billing -m 0750 /var/lib/billing',
        'ExecStart=/usr/bin/node /opt/billing/dist/server.js',
        'Environment=PORT=443',
        '# 443 needs NET_BIND_SERVICE; the PDF renderer (Chromium) needs SYS_ADMIN for its sandbox',
        'AmbientCapabilities=CAP_NET_BIND_SERVICE CAP_SYS_ADMIN',
        'NoNewPrivileges=yes',
        'ProtectSystem=strict',
        'ReadWritePaths=/var/lib/billing',
        'EnvironmentFile=/etc/billing/env',
        '# invoices must be readable by the export job',
        'UMask=0000',
        'Restart=on-failure',
        '',
        '[Install]',
        'WantedBy=multi-user.target',
      ],
    },
    defects: [
      {
        lines: [15],
        title: '`CAP_SYS_ADMIN` gives the service almost full root power.',
        why: 'This capability permits mounts, namespace changes, and many admin calls. An exploit in any dependency can use it to escape the sandbox and read other secrets.',
        fix: 'Keep only `CAP_NET_BIND_SERVICE` and add `CapabilityBoundingSet=CAP_NET_BIND_SERVICE`. Run Chromium with its user-namespace sandbox, or render PDFs in a separate, isolated worker.',
      },
      {
        lines: [21],
        title: '`UMask=0000` makes new files writable by the group and by all other users.',
        why: 'Invoices are created as `0666` and new subdirectories as `0777`. Every process in the group `billing` can change an invoice, but the export job needs only read. Today, only the `0750` parent directory blocks other users. One mode change or one copy to another path exposes every invoice.',
        fix: 'Use `UMask=0027`. Files get `0640`, so the group `billing` can read them and others have no access.',
      },
    ],
    decoys: [
      {
        lines: [11],
        why: 'The `+` prefix runs only this setup command with full privileges. It creates the directory with the correct owner and mode before the main process starts.',
      },
      {
        lines: [16],
        why: '`NoNewPrivileges=yes` works together with ambient capabilities. It blocks privilege gain through setuid binaries, which is correct here.',
      },
    ],
    explanation:
      'Each privilege in a unit file needs a reason that you can verify. A comment that justifies a broad capability, such as `CAP_SYS_ADMIN`, is a signal to look for a narrower design.',
  },
  retrieval: [
    {
      id: '02.2.r1',
      type: 'defect',
      exercise: 'review',
      proofs: ['b'],
      prompt:
        'An agent prepared a VM for `billing-api`. The unit has `User=billing` and `ExecStartPre=+/opt/billing/bin/migrate.sh`. Other services and operators also log in to this VM. Review the file modes and find the defects.',
      artifact: {
        title: 'agent PR #517: host check output',
        language: 'shell',
        lines: [
          '$ namei -l /opt/billing/bin/migrate.sh',
          'f: /opt/billing/bin/migrate.sh',
          'drwxr-xr-x root    root    /',
          'drwxr-xr-x root    root    opt',
          'drwxr-xr-x billing billing billing',
          'drwxr-xr-x billing billing bin',
          '-rwxr-xr-x billing billing migrate.sh',
          '$ ls -l /etc/billing',
          'total 12',
          '-rw-r----- 1 root billing  412 Nov 30 09:12 config.yaml',
          '-rw-r--r-- 1 root root    2155 Nov 30 09:12 tls.crt',
          '-rw-r--r-- 1 root root    1704 Nov 30 09:12 tls.key',
          '$ ls -ld /var/lib/billing',
          'drwxr-x--- 2 billing billing 4096 Nov 30 09:15 /var/lib/billing',
        ],
      },
      defects: [
        {
          lines: [5, 6, 7],
          title: 'The service user owns the code and a script that systemd runs as root.',
          why: 'The `+` prefix runs `migrate.sh` as root at every start. An exploit that runs as `billing` can change the script, and the next restart runs the change as root. It can also replace `server.js` and keep control after a deploy.',
          fix: 'Run `chown -R root:root /opt/billing` and keep the mode `0755`. The service only reads and runs its code.',
        },
        {
          lines: [12],
          title: 'The TLS private key is readable by every user.',
          why: 'Mode `0644` gives read access to all local users and all other services. Anyone who reads the key can impersonate the service.',
          fix: 'Run `chown root:billing tls.key` and `chmod 0640 tls.key`, or load the key with `LoadCredential=`. Then replace the key, because other users could read it.',
        },
      ],
      decoys: [
        {
          lines: [10],
          why: '`0640` with owner `root` and group `billing` is the correct pattern for config that the service reads and must not change.',
        },
        {
          lines: [11],
          why: 'A certificate is public data. Every client receives it in the TLS handshake, so mode `0644` is correct.',
        },
        {
          lines: [14],
          why: 'The state directory belongs to the service user with `0750`. This is the one path that the service must write.',
        },
      ],
      explanation:
        'For each path, ask two questions. Who can write it, and does root run or trust it? Who can read it, and is it a secret? Code that root runs must be writable only by root.',
    },
    {
      id: '02.2.r2',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'A process runs as uid 1001. It opens `/srv/app/config.yaml`, which has mode `0644` and owner `root`. The directory `/srv/app` has mode `0700` and owner `root`. What happens?',
      options: [
        {
          id: 'a',
          text: 'The open fails with `EACCES`, because the process cannot traverse `/srv/app`.',
          correct: true,
          why: 'To reach a file, the process needs execute on every parent directory. `0700` gives traverse only to root.',
        },
        {
          id: 'b',
          text: 'The open works, because the file is readable by others.',
          correct: false,
          why: 'This is the most common mistake. The file mode is checked only after the path lookup succeeds, and the lookup fails at `/srv/app`.',
        },
        {
          id: 'c',
          text: 'The open works, but `ls /srv/app` fails.',
          correct: false,
          why: 'Listing needs read on the directory, and opening needs execute. The process has neither, so both fail.',
        },
        {
          id: 'd',
          text: 'The open fails with `ENOENT`, because the file is hidden.',
          correct: false,
          why: 'The kernel returns `EACCES` for a blocked path, not `ENOENT`. The file exists, and the error code says the access was refused.',
        },
      ],
      explanation: 'Use `namei -l <path>` to see the owner and mode of each path component in one view.',
    },
    {
      id: '02.2.r3',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['b'],
      justify: true,
      prompt:
        'A service runs on VMs behind a cloud load balancer that terminates TLS on port 443. Clients must reach the service on port 443. Which design do you approve?',
      options: [
        {
          id: 'a',
          text: 'The service listens on 8080 as a non-root user. The load balancer forwards 443 to 8080.',
          correct: true,
          why: 'No capability and no root are needed. The load balancer already owns port 443, so the service port is internal.',
        },
        {
          id: 'b',
          text: 'The service listens on 443 with `AmbientCapabilities=CAP_NET_BIND_SERVICE`.',
          correct: false,
          why: 'This works and is narrow, but it adds a privilege that the design does not need. Use it only when clients connect to the host directly.',
        },
        {
          id: 'c',
          text: 'The service runs as root so that it can bind 443.',
          correct: false,
          why: 'Root exposes every file on the host after one exploit. A low port is never a reason for root.',
        },
        {
          id: 'd',
          text: 'Run `setcap cap_net_bind_service=+ep /usr/bin/node` on the host.',
          correct: false,
          why: 'Every Node.js process on the host gets the capability, including tools and other services. The scope is too wide.',
        },
      ],
      explanation:
        'Prefer the design that needs no privilege. If a privilege is needed, choose the narrowest capability and give it to one service only.',
    },
    {
      id: '02.2.r4',
      type: 'numeric',
      exercise: 'recall',
      proofs: ['a'],
      prompt:
        'A service runs with `UMask=0027`. It creates a file and requests mode `0666`. What is the mode of the new file? Enter the three octal digits, for example 644.',
      unit: 'octal',
      answer: 640,
      tolerance: { kind: 'abs', value: 0 },
      steps: [
        'The umask removes bits: owner digit 0 removes nothing, group digit 2 removes write, others digit 7 removes everything.',
        'Owner: 6 (read, write) stays 6. Group: 6 without the write bit is 4 (read). Others: 6 without any bit is 0.',
        'Result: `0640`.',
      ],
      explanation: 'The umask is a mask, not a subtraction of numbers. It turns off the bits that are set in the mask.',
    },
    {
      id: '02.2.r5',
      type: 'match',
      exercise: 'recall',
      proofs: ['b'],
      prompt: 'Match each systemd directive to its effect.',
      pairs: [
        { id: 'a', left: '`NoNewPrivileges=yes`', right: 'setuid binaries cannot raise privileges' },
        { id: 'b', left: '`ProtectSystem=strict`', right: 'the whole filesystem is read-only' },
        { id: 'c', left: '`CapabilityBoundingSet=`', right: 'upper limit on capabilities' },
        { id: 'd', left: '`PrivateTmp=yes`', right: 'the service gets its own /tmp' },
        { id: 'e', left: '`DynamicUser=yes`', right: 'systemd allocates a temporary uid at each start' },
      ],
      explanation:
        'These directives cost nothing at run time. A review of a new unit file must ask why each one is missing.',
    },
  ],
  checklist: [
    'The service runs as a dedicated non-root user, and its code and every `+` script belong to root.',
    'Each capability has a reason, and `CAP_SYS_ADMIN`, `CAP_DAC_OVERRIDE`, and `CAP_NET_RAW` are rejected by default.',
    'Writable paths are listed and owned by the service user; nothing is `0777`, and the umask is `0027` or stricter.',
    'Keys and tokens are `0600` or `0640`, and no secret is in `Environment=` of a unit file.',
    'The unit file sets `NoNewPrivileges`, `ProtectSystem`, `ProtectHome`, and `PrivateTmp`, or the PR explains why not.',
    'The service uses a high port behind a load balancer when it can, and no capability.',
  ],
  glossary: ['uid', 'file-mode', 'umask', 'linux-capability', 'least-privilege', 'unit-file'],
};
