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
    'Find permission defects in a service unit file and a Dockerfile.',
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
      text: 'An agent opens a PR that adds `billing-api` to a new VM and to a container image. The service must bind port 443, write invoices to `/var/lib/billing`, and read a TLS key. The PR runs the service as root because "port 443 needs root".',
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
          text: 'uid 0 is root. Root skips most permission checks. In a container without a user namespace, uid 0 in the container is uid 0 on the host kernel.',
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
            ['`ProtectSystem=strict`', 'the whole filesystem is read-only'],
            ['`ReadWritePaths=`, `StateDirectory=`', 'the only writable paths'],
            ['`ProtectHome=yes`, `PrivateTmp=yes`', 'no access to `/home`; a private `/tmp`'],
            ['`DynamicUser=yes`', 'systemd allocates a temporary uid at each start'],
          ],
        },
      ],
    },
    {
      id: '02.2.s5',
      heading: 'Least privilege in a container image',
      blocks: [
        {
          kind: 'p',
          text: 'A Dockerfile without a `USER` line runs the process as root. `COPY` writes files as `root:root` unless you add `--chown`. Create the user in the image and switch to it before `CMD`.',
        },
        {
          kind: 'p',
          text: 'With `runAsNonRoot: true`, the kubelet checks the uid before it starts the container. If the pod sets no `runAsUser`, the kubelet reads the image user. It can check only a numeric uid, so `USER app` gives the error below.',
        },
        {
          kind: 'artifact',
          artifact: {
            title: 'kubectl describe pod billing-api-7d9f8c6b5-x2kqp',
            language: 'log',
            lines: [
              '  Warning  Failed  12s (x3 over 31s)  kubelet  Error: container has runAsNonRoot and image has non-numeric user (app), cannot verify user is non-root',
            ],
          },
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'Kubernetes mounts Secret volumes with mode `0644` by default. Set `defaultMode: 0400` or `0440` for keys and tokens.',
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
      title: 'Pod blocked by runAsNonRoot',
      symptom: 'A new image deploys to Kubernetes, but no pod starts. The rollout stops.',
      signals:
        'Pod status is `CreateContainerConfigError`. Events show `image has non-numeric user (app), cannot verify user is non-root`.',
      fix: 'Use a numeric uid in the image, for example `USER 10001`, or set `runAsUser: 10001` in the pod `securityContext`.',
    },
    {
      title: 'Secret readable by every user',
      symptom: 'A security scan or an audit finds that any local user can read a private key or a token.',
      signals:
        '`ls -l` shows `-rw-r--r-- 1 root root 1704 /etc/billing/tls.key`. In Kubernetes, the Secret volume has no `defaultMode`, so files are `0644`.',
      fix: 'Set mode `0600` or `0640` with a dedicated group. In Kubernetes, set `defaultMode: 0440` and `fsGroup`. Rotate the secret if an untrusted user had access.',
    },
  ],
  drill: {
    id: '02.2.d',
    type: 'defect',
    exercise: 'defect',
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
      prompt:
        'An agent wrote this Dockerfile. The cluster enforces `runAsNonRoot: true`, and the pod spec sets no `runAsUser`. The service stores user uploads in `/app/uploads`. Find the defects.',
      artifact: {
        title: 'Dockerfile',
        language: 'dockerfile',
        lines: [
          'FROM node:22-bookworm-slim',
          'WORKDIR /app',
          'COPY package.json package-lock.json ./',
          'RUN npm ci --omit=dev',
          'COPY dist/ ./dist/',
          'RUN mkdir -p /app/uploads && chmod -R 777 /app/uploads',
          'RUN useradd --uid 10001 --no-create-home --shell /usr/sbin/nologin app',
          'USER app',
          'EXPOSE 8080',
          'CMD ["node", "dist/server.js"]',
        ],
      },
      defects: [
        {
          lines: [6],
          title: 'The upload directory is world-writable.',
          why: 'Mode `777` lets any uid in the container, or on a shared volume, write, delete, or replace uploaded files. The service needs write access only for its own user.',
          fix: 'Use `install -d -o 10001 -g 10001 -m 0750 /app/uploads` after the user exists.',
        },
        {
          lines: [8],
          title: 'The user is a name, so Kubernetes cannot verify that it is non-root.',
          why: 'With `runAsNonRoot: true` and no `runAsUser` in the pod, the kubelet needs a numeric image user. The pod fails with `CreateContainerConfigError`, and the rollout stops.',
          fix: 'Use `USER 10001:10001`.',
        },
      ],
      decoys: [
        {
          lines: [9],
          why: 'Port 8080 needs no capability. The load balancer or the Service maps 443 to it.',
        },
        {
          lines: [7],
          why: 'A dedicated user with a fixed uid and no login shell is the correct pattern. The fixed uid lets the `USER` line and volume owners use the number.',
        },
      ],
      explanation:
        'Check the user, the uid format, and the mode of every writable path. A writable path must belong to the service user, not to everyone.',
    },
    {
      id: '02.2.r2',
      type: 'choice',
      exercise: 'predict',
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
      justify: true,
      prompt:
        'A service runs on VMs behind a cloud load balancer that terminates TLS on port 443. The team wants the service to accept traffic on 443. Which design do you approve?',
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
    'The service runs as a dedicated non-root user with a numeric uid in images.',
    'Each capability has a reason, and `CAP_SYS_ADMIN`, `CAP_DAC_OVERRIDE`, and `CAP_NET_RAW` are rejected by default.',
    'Writable paths are listed and owned by the service user; nothing is `0777`.',
    'Keys and tokens are `0600` or `0640`, and Kubernetes Secret volumes set `defaultMode`.',
    'The unit file sets `NoNewPrivileges`, `ProtectSystem`, `ProtectHome`, and `PrivateTmp`, or the PR explains why not.',
    'The service uses a high port behind a load balancer when it can, and no capability.',
  ],
  glossary: ['uid', 'file-mode', 'umask', 'linux-capability', 'least-privilege', 'unit-file'],
};
