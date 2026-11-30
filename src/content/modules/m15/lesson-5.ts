import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'attack-surface',
    term: 'Attack surface',
    definition:
      'Everything an attacker can reach or use: open ports, inputs, installed programs, libraries, and privileges. A smaller surface leaves fewer paths and fewer findings to triage.',
  },
  {
    id: 'base-image',
    term: 'Base image',
    definition:
      'The image in the `FROM` line of a stage. Its OS files, libraries, and tools become part of every image built on it, with their vulnerabilities.',
  },
  {
    id: 'slim-image',
    term: 'Slim image',
    definition:
      'A variant of an official image without compilers and most extra OS packages, such as `node:24-bookworm-slim`. It keeps a shell and the package manager.',
  },
  {
    id: 'alpine-image',
    term: 'Alpine image',
    definition:
      'An image based on Alpine Linux, which is small and uses musl libc and BusyBox. Native modules built for glibc do not load on it.',
  },
  {
    id: 'musl-libc',
    term: 'musl libc',
    definition:
      'A C standard library used by Alpine Linux. It is not binary compatible with glibc, so a compiled module must be built for the libc that runs it.',
  },
  {
    id: 'distroless-image',
    term: 'Distroless image',
    definition:
      'An image with only the runtime and its libraries: no shell, no package manager, and no OS tools. Google publishes them as `gcr.io/distroless/…`, with `:nonroot` and `:debug` variants.',
  },
  {
    id: 'scratch-image',
    term: 'scratch image',
    definition:
      'The empty base image. It fits only statically linked binaries, such as most Go programs, plus files that you copy in, such as CA certificates.',
  },
  {
    id: 'runtime-end-of-life',
    term: 'Runtime end of life',
    definition:
      'The date after which a runtime version gets no security fixes. For example, Node.js 18 reached end of life on 30 April 2025.',
  },
  {
    id: 'non-root-user',
    term: 'Non-root user',
    definition:
      'A user with a UID other than 0 that runs the service process. Set it with a numeric `USER` in the image, such as `USER 1000` or `USER 65532`.',
  },
  {
    id: 'add-checksum',
    term: 'ADD --checksum',
    definition:
      'A Dockerfile option that checks the SHA-256 of a remote file during the build, such as `ADD --checksum=sha256:… https://…`. The build fails if the file changed.',
  },
  {
    id: 'vulnerability-scan',
    term: 'Vulnerability scan',
    definition:
      'A check that lists the packages in an image and matches them against known vulnerability data. It finds known issues only, at the time of the scan.',
    aws: 'ECR basic and enhanced scanning (Amazon Inspector)',
    gcp: 'Artifact Analysis',
    azure: 'Microsoft Defender for Containers',
  },
  {
    id: 'cve',
    term: 'CVE',
    definition:
      'Common Vulnerabilities and Exposures: a public ID for one known vulnerability, such as CVE-2024-6387. Scanners report findings by CVE ID and severity.',
  },
  {
    id: 'reachability-triage',
    term: 'Reachability triage',
    definition:
      'Ranking scanner findings by whether the vulnerable code can run in the service. A flaw in a loaded library comes before a flaw in an unused OS package.',
  },
  {
    id: 'image-rebuild-cadence',
    term: 'Image rebuild cadence',
    definition:
      'A fixed schedule, such as weekly, on which CI rebuilds and redeploys images. Base-image fixes then reach production even when the code does not change.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd15-5-post-rce',
    title: 'What the image gives an attacker',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'att', kind: 'external', label: 'attacker', sub: 'RCE in a dep', col: 0, row: 1 },
      { id: 'svc', kind: 'process', label: 'invoice-api', sub: 'node process', col: 1, row: 1 },
      { id: 'sh', kind: 'note', label: '/bin/sh', sub: 'run commands', col: 2, row: 0 },
      { id: 'curl', kind: 'note', label: 'curl, apt', sub: 'fetch tools', col: 3, row: 0 },
      { id: 'root', kind: 'note', label: 'uid 0', sub: 'write anywhere', col: 2, row: 2 },
      { id: 'cc', kind: 'note', label: 'gcc, make', sub: 'build exploits', col: 3, row: 2 },
    ],
    edges: [
      { id: 'e-rce', from: 'att', to: 'svc', kind: 'sync', label: 'exploit' },
      { id: 'e-sh', from: 'svc', to: 'sh', kind: 'sync', label: 'spawn' },
      { id: 'e-curl', from: 'sh', to: 'curl', kind: 'sync' },
      { id: 'e-root', from: 'svc', to: 'root', kind: 'link' },
      { id: 'e-cc', from: 'root', to: 'cc', kind: 'link' },
    ],
    groups: [{ id: 'g-ctr', label: 'container, full image', col: 1, row: 0, w: 3, h: 3 }],
    steps: [
      {
        caption: 'A dependency bug gives the attacker code execution in the node process. The image decides what comes next.',
        active: ['att', 'svc', 'e-rce'],
        packet: 'e-rce',
      },
      {
        caption: 'The full image has a shell, `curl`, and `apt`. The attacker runs commands and downloads tools.',
        active: ['svc', 'sh', 'curl', 'e-sh', 'e-curl'],
        packet: 'e-sh',
      },
      {
        caption: 'The process runs as root and the image has compilers. The attacker changes files and builds a kernel exploit on the spot.',
        active: ['svc', 'root', 'cc', 'e-root', 'e-cc'],
      },
      {
        caption: 'In a distroless image with a non-root user, these four aids are missing. The attacker still has the node process, but each next step is harder.',
        failed: ['sh', 'curl', 'root', 'cc'],
      },
    ],
  },
  {
    id: 'd15-5-user-files',
    title: 'Non-root user and file access',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'p', kind: 'process', label: 'node', sub: 'uid 1000', col: 0, row: 1 },
      { id: 'app', kind: 'datastore', label: '/app', sub: 'root-owned, 0644', col: 2, row: 0 },
      { id: 'tmp', kind: 'datastore', label: '/app/tmp', sub: 'owner 1000, 0700', col: 2, row: 1 },
      { id: 'etc', kind: 'datastore', label: '/etc', sub: 'root-owned', col: 2, row: 2 },
    ],
    edges: [
      { id: 'e-app', from: 'p', to: 'app', kind: 'sync', label: 'read only' },
      { id: 'e-tmp', from: 'p', to: 'tmp', kind: 'sync', label: 'read, write' },
      { id: 'e-etc', from: 'p', to: 'etc', kind: 'sync', label: 'write denied' },
    ],
    failures: ['e-etc'],
  },
  {
    id: 'd15-5-build-inputs',
    title: 'Check every input of the build',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'base', kind: 'external', label: 'base image', sub: 'Docker Hub', col: 0, row: 0 },
      { id: 'bin', kind: 'external', label: 'binary download', sub: 'GitHub release', col: 0, row: 1 },
      { id: 'npm', kind: 'external', label: 'npm registry', sub: 'packages', col: 0, row: 2 },
      { id: 'build', kind: 'service', label: 'build stage', sub: 'BuildKit', col: 2, row: 1 },
    ],
    edges: [
      { id: 'e-base', from: 'base', to: 'build', kind: 'sync', label: 'digest' },
      { id: 'e-bin', from: 'bin', to: 'build', kind: 'sync', label: 'checksum' },
      { id: 'e-npm', from: 'npm', to: 'build', kind: 'sync', label: 'lockfile' },
    ],
  },
  {
    id: 'd15-5-scan-gates',
    title: 'Scan at build time and after',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'ci', kind: 'service', label: 'CI build', sub: 'weekly + per merge', col: 0, row: 0 },
      { id: 'gate', kind: 'note', label: 'scan gate', sub: 'fixable critical', col: 1, row: 0 },
      { id: 'reg', kind: 'datastore', label: 'ECR', sub: 'stored images', col: 2, row: 0 },
      { id: 'rescan', kind: 'process', label: 'continuous scan', sub: 'new CVE data', col: 2, row: 1 },
      { id: 'alert', kind: 'external', label: 'owner alert', sub: 'ticket or page', col: 3, row: 1 },
    ],
    edges: [
      { id: 'e1', from: 'ci', to: 'gate', kind: 'sync', label: 'image' },
      { id: 'e2', from: 'gate', to: 'reg', kind: 'sync', label: 'pass: push' },
      { id: 'e3', from: 'reg', to: 'rescan', kind: 'async', label: 'rescan' },
      { id: 'e4', from: 'rescan', to: 'alert', kind: 'async', label: 'new finding' },
    ],
  },
];

export const lesson: Lesson = {
  id: '15.5',
  title: 'Image security and minimal images',
  minutes: 23,
  objectives: [
    'Find five defects, including a root user, in an agent-written Dockerfile.',
    'Select a base image (full, slim, Alpine, distroless) for a service, and write the decision with the trade-off.',
    'Write the image requirements block of an agent spec.',
  ],
  pretest: [
    {
      id: '15.5.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A Dockerfile has no `USER` line. The final stage is `FROM node:24-bookworm-slim`. Which user runs the service?',
      options: [
        {
          id: 'a',
          text: 'root (UID 0).',
          correct: true,
          why: 'The official Node.js image creates a `node` user with UID 1000, but it does not switch to it. Without `USER`, the process runs as root.',
        },
        {
          id: 'b',
          text: 'The `node` user, because the image creates it.',
          correct: false,
          why: 'This is a common belief in agent output. The user exists in `/etc/passwd`, but only `USER` makes the process run as it.',
        },
        {
          id: 'c',
          text: 'A random high UID that the runtime assigns.',
          correct: false,
          why: 'Docker and ECS use the image user unless the run config overrides it. Some platforms, such as OpenShift, assign random UIDs, but plain Docker and ECS do not.',
        },
      ],
      explanation: 'Set a numeric non-root `USER` in the final stage. Never assume that a base image does it.',
    },
    {
      id: '15.5.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A scanner reports 412 CVEs in an image built on `node:18`. 97% of them are in OS packages that the service never loads. What decreases the risk most?',
      options: [
        {
          id: 'a',
          text: 'Move to a supported Node.js version on a minimal base, such as distroless or slim.',
          correct: true,
          why: 'Node.js 18 gets no security fixes after April 2025, so its own flaws stay. A minimal base removes most of the unused packages and their findings.',
        },
        {
          id: 'b',
          text: 'Run `apt-get upgrade` in the Dockerfile.',
          correct: false,
          why: 'This patches some OS packages, but the runtime stays end of life. It also makes the build depend on the package index at build time.',
        },
        {
          id: 'c',
          text: 'Mark all OS package findings as false positives.',
          correct: false,
          why: 'Unused packages are lower risk, not zero risk. An attacker with code execution can use them. Removing them is better than ignoring them.',
        },
      ],
      explanation:
        'A smaller base decreases the findings and the tools for an attacker. A supported runtime is the minimum for security fixes.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'A scanner reports 412 CVEs, 23 of them critical, in the agent-built `invoice-api` image. The image is 1.1 GB and uses `FROM node:18`. 97% of the findings are in OS packages that the service never loads.',
    },
    {
      kind: 'p',
      text: 'Node.js 18 reached end of life in April 2025, so it gets no security fixes. A penetration test shows that a dependency bug gives remote code execution. The process runs as root, and the image has a shell, `curl`, and a compiler.',
    },
  ],
  segments: [
    {
      id: '15.5.s1',
      heading: 'What an attacker gets after code execution',
      blocks: [
        {
          kind: 'p',
          text: 'Assume that one dependency will have a code execution bug. Then the image decides the next steps of the attacker. A shell, a package manager, `curl`, compilers, write access, and root all help. This is the {{term:attack-surface|attack surface}} inside the container.',
        },
        { kind: 'diagram', diagramId: 'd15-5-post-rce', caption: 'Step through the attack in a full image, then see what a minimal non-root image removes.' },
        {
          kind: 'p',
          text: 'A minimal non-root image does not stop the first bug. It makes the next steps harder, and it decreases the scanner findings that the team must triage. Both effects matter in an incident.',
        },
      ],
    },
    {
      id: '15.5.s2',
      heading: 'Base image options',
      blocks: [
        {
          kind: 'table',
          head: ['Base', 'Relative size', 'Shell', 'libc', 'CVE surface', 'Debug method'],
          rows: [
            ['`node:24` (full)', 'Largest', 'Yes', 'glibc', 'Large: compilers, many packages', '`docker exec` with a shell'],
            ['{{term:slim-image|Slim}}: `node:24-bookworm-slim`', 'Medium', 'Yes', 'glibc', 'Medium', '`docker exec` with a shell'],
            ['{{term:alpine-image|Alpine}}: `node:24-alpine`', 'Small', 'BusyBox', '{{term:musl-libc|musl}}', 'Small', '`docker exec` with a shell'],
            ['{{term:distroless-image|Distroless}}: `nodejs24-debian12`', 'Small', 'No', 'glibc', 'Smallest for Node.js', '`:debug` image or a debug container'],
            ['{{term:scratch-image|scratch}}', 'Empty', 'No', 'None', 'Only your binary', 'Logs and metrics only'],
          ],
        },
        {
          kind: 'p',
          text: 'Select the {{term:base-image|base image}} from the run-time needs. Alpine is small, but native modules built for glibc fail on musl. Distroless keeps glibc and removes the shell, so debugging needs a separate image. `scratch` fits only static binaries.',
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'The runtime version must be inside its support window. After {{term:runtime-end-of-life|end of life}}, new vulnerabilities in the runtime get no fixes. Node.js 18 ended in April 2025. Node.js 24 is the current LTS line.',
        },
        {
          kind: 'ask',
          question: 'The service uses a native Argon2 module built for glibc. Why not Alpine?',
          answer:
            'The prebuilt module links against glibc, and Alpine has musl. It fails at the first `require`. You can build it for musl in an Alpine build stage, but then every native dependency needs that care. Distroless or slim avoids the problem.',
        },
      ],
    },
    {
      id: '15.5.s3',
      heading: 'User and file ownership',
      blocks: [
        {
          kind: 'p',
          text: 'Set `USER` to a numeric {{term:non-root-user|non-root user}}, such as `1000` for the `node` user in the official image, or `65532` in distroless. Some platforms can check "non-root" only from a number, not from a name.',
        },
        {
          kind: 'p',
          text: 'Let root own the application files, with read-only modes. Give write access to one data directory or a mounted volume only. Never use `chmod -R 777`: any process in the container can then change the code that runs. Listen on a port above 1024, such as 8080.',
        },
        { kind: 'diagram', diagramId: 'd15-5-user-files', caption: 'The service reads its code, writes one directory, and cannot change system files.' },
      ],
    },
    {
      id: '15.5.s4',
      heading: 'Trusted inputs in the build',
      blocks: [
        {
          kind: 'p',
          text: 'Every input of the build must be fixed and checked. Pin the base image by digest, as lesson 15.2 teaches. Check each downloaded file with {{term:add-checksum|ADD --checksum}} or a `sha256sum -c` step. The lockfile fixes the npm packages, and lesson 15.6 reviews them.',
        },
        { kind: 'diagram', diagramId: 'd15-5-build-inputs', caption: 'Each external input has its own check.' },
        {
          kind: 'list',
          items: [
            'Do not pipe a remote script into a shell: `curl … | sh` runs whatever the server returns that day.',
            'Ship only production dependencies in the final image. Run `npm prune --omit=dev` in the build stage before the copy.',
            'Keep secrets out of `ENV` and `ARG`, as lesson 15.1 teaches. Inject run-time secrets from a secret manager at start (lesson 14.7).',
          ],
        },
      ],
    },
    {
      id: '15.5.s5',
      heading: 'Scanning and patch cadence',
      blocks: [
        {
          kind: 'p',
          text: 'Run a {{term:vulnerability-scan|vulnerability scan}} in CI, and fail the build on fixable critical findings. A scan finds known {{term:cve|CVEs}} only, at scan time. New CVEs appear after the push, so rescan stored images. ECR enhanced scanning with Amazon Inspector rescans continuously, while basic scanning scans on push.',
        },
        { kind: 'diagram', diagramId: 'd15-5-scan-gates', caption: 'A gate before the push, and a rescan after it.' },
        {
          kind: 'p',
          text: 'Use an {{term:image-rebuild-cadence|image rebuild cadence}}, such as weekly, so that base-image fixes reach production when the code does not change. Use {{term:reachability-triage|reachability triage}} to order the work: a CVE in a library that the service loads comes before one in an unused package.',
        },
      ],
    },
  ],
  worked: {
    title: 'Rebuild invoice-api as a minimal non-root image',
    problem: [
      {
        kind: 'p',
        text: 'Rewrite the `invoice-api` image as a two-stage, non-root, minimal image. Record the base-image decision. The service uses one glibc native module (Argon2) and writes uploads to S3, not to disk.',
      },
    ],
    steps: [
      {
        text: 'List the run-time needs: the Node.js runtime, `dist/`, production dependencies, and CA certificates. The service needs no shell, no `curl`, and no compiler at run time.',
        fade: 0,
      },
      {
        text: 'Select the bases: `node:24-bookworm` to build, because the native module needs a compiler. `gcr.io/distroless/nodejs24-debian12:nonroot` to run, because it has glibc and no shell.',
        fade: 0,
      },
      {
        text: 'Pin both bases by digest, and let the dependency bot open a pull request for each new digest.',
        fade: 0,
      },
      {
        text: 'Copy only `dist/`, the pruned `node_modules`, and `package.json` from the build stage, owned by root. Set `USER 65532`.',
        fade: 1,
      },
      {
        text: 'Change the health check so that it needs no shell or `curl`: `["CMD", "/nodejs/bin/node", "dist/healthcheck.js"]`.',
        fade: 1,
      },
      {
        text: 'Add the scan gate on fixable critical findings, turn on enhanced scanning, and add a weekly rebuild job.',
        fade: 0,
      },
      {
        text: 'Decision note: distroless over Alpine, because the Argon2 module needs glibc. The cost is no shell in production, so on-call uses the `:debug` variant or a debug container.',
        fade: 2,
      },
    ],
    result:
      'The image drops from 1.1 GB to under 200 MB. The findings drop to the runtime and the loaded libraries. A code execution bug now gives a non-root process with no shell and no tools.',
  },
  failureModes: [
    {
      title: 'No shell in the image',
      symptom: 'After the move to distroless, tasks fail to start, or the health check marks every task unhealthy.',
      signals:
        'The runtime reports `exec: "/bin/sh": stat /bin/sh: no such file or directory`. The task definition has a `CMD-SHELL` health check, or the Dockerfile has a shell-form `CMD`.',
      fix: 'Use the exec form for `CMD` and the health check. Run the check with the runtime binary, such as a small `healthcheck.js` script.',
    },
    {
      title: 'Native module on musl',
      symptom: 'The service crashes at start after a move to an Alpine base.',
      signals:
        'The log shows `Error loading shared library ld-linux-x86-64.so.2: No such file or directory (needed by /app/node_modules/@node-rs/argon2-linux-x64-gnu/argon2.linux-x64-gnu.node)`.',
      fix: 'Build the module in the same base as the runtime stage, or use a glibc base such as slim or distroless.',
    },
    {
      title: 'The non-root user cannot write',
      symptom: 'Uploads fail after the `USER` change. Reads still work.',
      signals:
        'The log shows `Error: EACCES: permission denied, open \'/app/uploads/inv-20261130-0042.pdf\'`. The directory is owned by root with mode `0755`.',
      fix: 'Give the service user one data directory, or mount a volume for it. Do not run `chmod -R 777 /app`. Better, write uploads to object storage.',
    },
  ],
  drill: {
    id: '15.5.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b'],
    prompt:
      'An agent wrote a new two-stage Dockerfile for `invoice-api` to "fix the scanner findings." Review it. Mark every line with a defect.',
    artifact: {
      title: 'invoice-api/Dockerfile (agent output)',
      language: 'dockerfile',
      lines: [
        '# syntax=docker/dockerfile:1',
        '# ---- build stage ----',
        'FROM node:24-bookworm@sha256:3f1d… AS build',
        'WORKDIR /app',
        'RUN apt-get update \\',
        ' && apt-get install -y --no-install-recommends python3 make g++ \\',
        ' && rm -rf /var/lib/apt/lists/*',
        'COPY package.json package-lock.json ./',
        'RUN --mount=type=secret,id=npmrc,target=/root/.npmrc \\',
        '    npm ci',
        'COPY tsconfig.json ./',
        'COPY src ./src',
        'RUN npm run build',
        '',
        '# ---- runtime stage ----',
        'FROM node:18',
        'ENV NODE_ENV=production',
        'ENV PORT=8080',
        'ENV DATABASE_URL=postgres://invoice_app:Xk7mP2qL9vR4@invoice-db.c8f2.eu-west-1.rds.amazonaws.com:5432/invoices',
        'WORKDIR /app',
        'ADD https://github.com/acme-tools/health-probe/releases/download/v0.4.1/health-probe-linux-amd64 \\',
        '    /usr/local/bin/health-probe',
        'RUN chmod 0755 /usr/local/bin/health-probe',
        'COPY --from=build /app /app',
        'RUN mkdir -p /app/uploads && chmod -R 777 /app',
        '# The base image provides the runtime user for the service.',
        'EXPOSE 8080',
        'HEALTHCHECK --interval=30s --timeout=3s \\',
        '  CMD ["/usr/local/bin/health-probe", "http://127.0.0.1:8080/healthz"]',
        'CMD ["node", "dist/server.js"]',
      ],
    },
    defects: [
      {
        lines: [26],
        title: 'No `USER` line: the service runs as root.',
        why: 'The official image creates the `node` user but does not switch to it. The comment states the opposite. After a code execution bug, the attacker is root in the container, and root on the host if the boundary fails.',
        fix: 'Add `USER 1000` (or `USER 65532` on distroless) after the file setup, before `CMD`.',
      },
      {
        lines: [16],
        title: 'The runtime stage uses `node:18`: an end-of-life runtime and a mutable full image.',
        why: 'Node.js 18 has had no security fixes since April 2025. The full image brings compilers and hundreds of OS packages, which are the scanner findings that this change wanted to remove. The tag can also change. Native modules that the build stage compiled for Node.js 24 can fail to load on Node.js 18.',
        fix: 'Use `gcr.io/distroless/nodejs24-debian12:nonroot` or `node:24-bookworm-slim`, pinned by digest.',
      },
      {
        lines: [19],
        title: 'A database password is in an `ENV` line.',
        why: '`ENV` values go into the image config. Anybody with pull access reads them with `docker inspect`. The password also reaches every log or crash dump that prints the environment.',
        fix: 'Remove the line. Inject the secret at start from a secret manager, such as the ECS `secrets` field. Rotate the exposed password.',
      },
      {
        lines: [21, 22],
        title: 'A remote binary is downloaded with no checksum.',
        why: 'If the release file changes, by a compromise of the account or a replaced asset, the build ships the new binary with no warning. It then runs in every task as the health check.',
        fix: 'Use `ADD --checksum=sha256:<hash> <url> /usr/local/bin/health-probe`, or replace the probe with a small `healthcheck.js` that the runtime runs.',
      },
      {
        lines: [24, 25],
        title: 'The runtime stage copies the whole build directory and makes it writable by everyone.',
        why: '`/app` from the build stage has the source, the TypeScript compiler, and all devDependencies. `chmod -R 777` lets any process in the container change the code that runs.',
        fix: 'Run `npm prune --omit=dev` in the build stage. Copy only `dist/`, `node_modules`, and `package.json`, owned by root. Give the user write access to `/app/uploads` only.',
      },
    ],
    decoys: [
      {
        lines: [27],
        why: '`EXPOSE 8080` documents a port above 1024, so a non-root user can bind it with no capability. This is correct.',
      },
      {
        lines: [30],
        why: 'The exec form starts node directly, so node is PID 1 and receives SIGTERM. This is correct.',
      },
      {
        lines: [9, 10],
        why: 'The npm token comes through a secret mount. It reaches no layer and no history entry. This is correct.',
      },
      {
        lines: [5, 6, 7],
        why: 'The compilers are installed in the build stage only, and the package lists are deleted in the same step. They do not reach the final image if the final stage copies only the output.',
      },
    ],
    explanation:
      'The build stage is careful, and that makes the runtime stage look careful too. Five defects sit there: the user, the base, a secret, an unchecked download, and file access. Review the final stage line by line, because it is the part that ships.',
  },
  retrieval: [
    {
      id: '15.5.r1',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c'],
      justify: true,
      prompt:
        'Decision note. The `ledger` service runs Node.js 24 with one glibc native module. On-call engineers sometimes need to inspect files in a running task. Which runtime base do you select?',
      options: [
        {
          id: 'a',
          text: '`gcr.io/distroless/nodejs24-debian12:nonroot`, pinned by digest, with a separate `:debug` image for investigations.',
          correct: true,
          why: 'It keeps glibc for the native module, removes the shell and package manager, and runs as non-root. The debug need is met on demand, not in every production task.',
        },
        {
          id: 'b',
          text: '`node:24-alpine`, because it is the smallest.',
          correct: false,
          why: 'The glibc native module fails to load on musl. A musl build is possible but adds work for every native dependency.',
        },
        {
          id: 'c',
          text: '`node:24`, because on-call needs a full toolset.',
          correct: false,
          why: 'The tools for on-call are also tools for an attacker, and they add hundreds of findings. Debug access can come from a debug variant instead.',
        },
        {
          id: 'd',
          text: '`scratch` with the node binary copied in.',
          correct: false,
          why: 'Node.js links dynamically against glibc and other libraries. On `scratch` it fails to start unless you copy all of them, which rebuilds distroless by hand.',
        },
      ],
      explanation:
        'Select the smallest base that meets the run-time needs, and state the cost. Here the cost is no shell in production, and the mitigation is a debug image.',
    },
    {
      id: '15.5.r2',
      type: 'written',
      exercise: 'spec',
      proofs: ['c', 'b'],
      prompt:
        'Write the "Image requirements" block of a spec that an agent will follow for a new Node.js service. Write 4–6 testable rules.',
      modelAnswer: [
        'Base: a supported Node.js LTS on distroless or slim, pinned by digest. A bot opens digest bump pull requests.',
        'Stages: build in a separate stage. The final stage holds only `dist/`, production `node_modules`, and `package.json`.',
        'User: the final stage sets a numeric non-root `USER`. Files are root-owned and read-only, except one data directory.',
        'Inputs: no `ARG` or `ENV` secrets; private registry access through a secret mount; every download has a checksum.',
        'Start: exec form `CMD`, health check with no shell, port above 1024.',
        'Gates: CI fails on fixable critical findings; enhanced scanning is on; a weekly rebuild runs.',
      ],
      rubric: [
        { id: 'r1', text: 'Requires a supported runtime version and a base pinned by digest.' },
        { id: 'r2', text: 'Requires a numeric non-root user in the final stage.' },
        { id: 'r3', text: 'Forbids secrets in `ARG`, `ENV`, or layers, and names the secret mount.' },
        { id: 'r4', text: 'Limits the final stage to run-time files, with no dev dependencies or build tools.' },
        { id: 'r5', text: 'Requires a checksum or digest for every remote input.' },
        { id: 'r6', text: 'Names a scan gate and a rebuild cadence that CI can check.' },
      ],
      passCount: 4,
      explanation:
        'Each rule must be checkable by a reviewer or by CI. "Use a secure image" is not a rule. "The final stage sets a numeric non-root USER" is.',
    },
    {
      id: '15.5.r3',
      type: 'defect',
      exercise: 'review',
      proofs: ['b'],
      prompt:
        'An agent wrote this Dockerfile for `notify-api`. The service writes nothing to disk. Review it. Mark each defect, or approve it if it has none.',
      artifact: {
        title: 'notify-api/Dockerfile (agent output)',
        language: 'dockerfile',
        lines: [
          '# syntax=docker/dockerfile:1',
          'FROM node:24-bookworm-slim@sha256:2b6f… AS build',
          'WORKDIR /app',
          'COPY package.json package-lock.json ./',
          'RUN --mount=type=secret,id=npmrc,target=/root/.npmrc npm ci',
          'COPY tsconfig.json ./',
          'COPY src ./src',
          'RUN npm run build && npm prune --omit=dev',
          '',
          'FROM gcr.io/distroless/nodejs24-debian12:nonroot@sha256:9a4e…',
          'WORKDIR /app',
          'COPY --from=build --chown=root:root /app/node_modules ./node_modules',
          'COPY --from=build --chown=root:root /app/dist ./dist',
          'COPY --from=build --chown=root:root /app/package.json ./',
          'USER 65532:65532',
          'EXPOSE 8080',
          'CMD ["dist/server.js"]',
        ],
      },
      defects: [],
      decoys: [
        {
          lines: [17],
          why: 'The distroless Node.js image sets `ENTRYPOINT ["/nodejs/bin/node"]`. `CMD` gives only the script, so the process is node in exec form.',
        },
        {
          lines: [12, 13, 14],
          why: 'Root owns the files, and the default modes let the service user read them. The service writes nothing to disk, so it needs no write access.',
        },
        {
          lines: [10],
          why: 'The reference has a tag and a digest. The digest decides what runs, and `:nonroot` tells readers which variant it is.',
        },
      ],
      explanation:
        'Approve. Both bases are pinned and supported. The secret uses a mount, dev dependencies are pruned, the final stage holds only run-time files, and a numeric non-root user runs the service. The `CMD` without `node` looks wrong, but the distroless entrypoint supplies node.',
    },
    {
      id: '15.5.r4',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a', 'e'],
      prompt:
        'A team moves a service to a distroless base. The ECS task definition keeps its health check: `["CMD-SHELL", "curl -f http://localhost:8080/healthz || exit 1"]`. What happens after the deploy?',
      options: [
        {
          id: 'a',
          text: 'Every health check fails, ECS marks the tasks unhealthy and replaces them in a loop.',
          correct: true,
          why: '`CMD-SHELL` runs `/bin/sh -c`, and the image has no shell and no `curl`. The service itself works, but ECS sees only failed checks.',
        },
        {
          id: 'b',
          text: 'The health check passes, because ECS runs it from the host.',
          correct: false,
          why: 'An ECS container health check runs inside the container, with the tools of the image.',
        },
        {
          id: 'c',
          text: 'ECS ignores the health check when the command is missing.',
          correct: false,
          why: 'A command that cannot start counts as a failed check. After the retries, the task is unhealthy.',
        },
      ],
      explanation:
        'A minimal image changes more than the Dockerfile. Check health checks, debug procedures, and entrypoint scripts for any use of a shell or OS tools.',
    },
    {
      id: '15.5.r5',
      type: 'choice',
      exercise: 'recall',
      proofs: ['b', 'c'],
      prompt:
        'The scanner reports three critical CVEs in an image. Which one do you fix first?',
      options: [
        {
          id: 'a',
          text: 'A flaw in the HTTP parsing library that the service loads for every request.',
          correct: true,
          why: 'The vulnerable code runs on untrusted input on every request. It is reachable, so it comes first.',
        },
        {
          id: 'b',
          text: 'A flaw in `perl`, which is in the base image but never runs.',
          correct: false,
          why: 'It is lower risk because nothing runs it. Remove it with a smaller base, but it does not come first.',
        },
        {
          id: 'c',
          text: 'A flaw in a devDependency test runner that is not in the final image.',
          correct: false,
          why: 'If the scanner finds it, the final image still contains devDependencies, which is a separate defect. The flaw itself does not run in production.',
        },
      ],
      explanation:
        'Severity alone does not order the work. Reachability does: code that handles untrusted input in production comes first.',
    },
  ],
  checklist: [
    'The final stage sets a numeric non-root `USER`.',
    'The base image is a supported runtime version, pinned by digest, and minimal for the run-time needs.',
    'Every remote download is checked by checksum or digest.',
    'The final image holds no secrets, no devDependencies, and no build tools.',
    'The pipeline fails on fixable critical findings, rescans stored images, and rebuilds on a schedule.',
  ],
  glossary: [
    'attack-surface',
    'base-image',
    'slim-image',
    'alpine-image',
    'musl-libc',
    'distroless-image',
    'scratch-image',
    'runtime-end-of-life',
    'non-root-user',
    'add-checksum',
    'vulnerability-scan',
    'cve',
    'reachability-triage',
    'image-rebuild-cadence',
  ],
};
