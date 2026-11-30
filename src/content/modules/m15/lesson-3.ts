import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'container',
    term: 'Container',
    definition:
      'A normal host process that the kernel gives its own view with namespaces, limits with cgroups, and restricts with capabilities and seccomp. Its root filesystem is an image on overlayfs.',
    aws: 'Amazon ECS task container',
    gcp: 'Cloud Run container',
    azure: 'Azure Container Apps container',
  },
  {
    id: 'linux-namespace',
    term: 'Linux namespace',
    definition:
      'A kernel feature that gives a group of processes its own copy of one global resource, such as process IDs or the network stack. Linux 6.x has eight kinds.',
  },
  {
    id: 'pid-namespace',
    term: 'PID namespace',
    definition:
      'A namespace with its own process ID numbers. The first process in it is PID 1, and it cannot see processes outside it.',
  },
  {
    id: 'network-namespace',
    term: 'Network namespace',
    definition:
      'A namespace with its own interfaces, IP addresses, routes, firewall rules, and ports. A container port 8080 does not collide with port 8080 of another container.',
  },
  {
    id: 'mount-namespace',
    term: 'Mount namespace',
    definition:
      'A namespace with its own list of mounts, so the container sees the image as its root filesystem. A bind mount puts a host path into this view.',
  },
  {
    id: 'user-namespace',
    term: 'User namespace',
    definition:
      'A namespace that maps user IDs inside the container to other IDs on the host. With it, root in the container can be an unprivileged user on the host.',
  },
  {
    id: 'time-namespace',
    term: 'Time namespace',
    definition:
      'A namespace that offsets only the monotonic and boot-time clocks. The wall clock (`CLOCK_REALTIME`) is the same for every container on a host.',
  },
  {
    id: 'seccomp-profile',
    term: 'seccomp profile',
    definition:
      'A filter that the kernel applies to the system calls of a process. The Docker default profile blocks more than 40 calls, such as `mount`, `reboot`, `add_key`, and `keyctl`.',
  },
  {
    id: 'privileged-container',
    term: 'Privileged container',
    definition:
      'A container started with `--privileged`. It gets all capabilities, all host devices, and no seccomp or AppArmor filter. It is equal to root on the host.',
  },
  {
    id: 'docker-socket',
    term: 'Docker socket',
    definition:
      'The Unix socket `/var/run/docker.sock` of the Docker daemon. Any process that can write to it can start a privileged container with any host mount.',
  },
  {
    id: 'container-escape',
    term: 'Container escape',
    definition:
      'An attack in which code in a container gets control of the host or of other containers. It uses a wide setting, such as a privileged container, or a kernel bug.',
  },
  {
    id: 'microvm',
    term: 'MicroVM',
    definition:
      'A small virtual machine with its own kernel that starts in well under a second, such as Firecracker or Kata Containers. It gives each workload a kernel boundary. A sandbox kernel such as gVisor is a similar option.',
    aws: 'AWS Fargate, AWS Lambda (Firecracker)',
    gcp: 'GKE Sandbox (gVisor), Cloud Run',
    azure: 'AKS Pod Sandboxing (Kata)',
  },
  {
    id: 'published-port',
    term: 'Published port',
    definition:
      'A host port that forwards to a container port, for example `-p 6379:6379`. Docker writes NAT rules for it that run before the host firewall rules.',
  },
  {
    id: 'init-process',
    term: 'Init process',
    definition:
      'A small PID 1 program, such as tini or `docker run --init`, that forwards signals to the service and reaps exited child processes.',
  },
  {
    id: 'zombie-process',
    term: 'Zombie process',
    definition:
      'A process that has exited but that its parent has not reaped with `wait`. It holds a process ID until it is reaped. `ps` shows it as `<defunct>`.',
  },
  {
    id: 'exec-form',
    term: 'Exec form',
    definition:
      'The JSON array form of `CMD` or `ENTRYPOINT`, such as `CMD ["node", "dist/server.js"]`. The runtime starts the program directly, with no shell between.',
  },
  {
    id: 'shell-form',
    term: 'Shell form',
    definition:
      'The plain text form of `CMD` or `ENTRYPOINT`, such as `CMD node dist/server.js`. The runtime starts `/bin/sh -c` with the text, so the shell can be PID 1.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd15-3-container-process',
    title: 'Containers are processes on one kernel',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'pa', kind: 'process', label: 'node api', sub: 'PID 1 in ns A', col: 0, row: 0 },
      { id: 'pb', kind: 'process', label: 'report job', sub: 'PID 1 in ns B', col: 2, row: 0 },
      { id: 'hp', kind: 'process', label: 'host processes', sub: 'sshd, dockerd', col: 3, row: 1 },
      { id: 'cg', kind: 'note', label: 'cgroups', sub: 'CPU, memory, pids', col: 0, row: 2 },
      { id: 'k', kind: 'note', label: 'one Linux kernel', sub: 'shared by all', col: 1, row: 2 },
      { id: 'sc', kind: 'note', label: 'caps + seccomp', sub: 'privilege filter', col: 2, row: 2 },
    ],
    edges: [
      { id: 'e-a', from: 'pa', to: 'k', kind: 'sync', label: 'syscalls' },
      { id: 'e-b', from: 'pb', to: 'k', kind: 'sync', label: 'syscalls' },
      { id: 'e-h', from: 'hp', to: 'k', kind: 'sync', label: 'syscalls' },
    ],
    groups: [
      { id: 'g-a', label: 'container A', col: 0, row: 0, w: 1, h: 1 },
      { id: 'g-b', label: 'container B', col: 2, row: 0, w: 1, h: 1 },
    ],
  },
  {
    id: 'd15-3-escape-path',
    title: 'The Docker socket is root on the host',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'job', kind: 'process', label: 'tenant script', sub: 'in job runner', col: 0, row: 0 },
      { id: 'sock', kind: 'external', label: 'docker.sock', sub: 'bind mount', col: 1, row: 0 },
      { id: 'dd', kind: 'service', label: 'Docker daemon', sub: 'runs as root', col: 2, row: 0 },
      { id: 'priv', kind: 'process', label: 'new container', sub: 'privileged, /:/h', col: 2, row: 1 },
      { id: 'fs', kind: 'datastore', label: 'host filesystem', sub: '/etc, other apps', col: 3, row: 1 },
    ],
    edges: [
      { id: 'e1', from: 'job', to: 'sock', kind: 'sync', label: 'POST create' },
      { id: 'e2', from: 'sock', to: 'dd', kind: 'sync' },
      { id: 'e3', from: 'dd', to: 'priv', kind: 'sync', label: 'start' },
      { id: 'e4', from: 'priv', to: 'fs', kind: 'sync', label: 'read, write' },
    ],
    steps: [
      {
        caption: 'The job runner mounts `/var/run/docker.sock` so that it can start one container per script. A tenant script runs inside the runner.',
        active: ['job', 'sock'],
      },
      {
        caption: 'The script sends one HTTP request over the socket: create a container with `Privileged: true` and a bind mount of `/`.',
        active: ['job', 'sock', 'dd', 'e1', 'e2'],
        packet: 'e1',
      },
      {
        caption: 'The daemon runs as root and does not know who sent the request. It starts the container as asked.',
        active: ['dd', 'priv', 'e3'],
        packet: 'e3',
      },
      {
        caption: 'The new container reads and writes the whole host filesystem: SSH keys, other services, and their secrets. The isolation is gone.',
        active: ['priv', 'fs', 'e4'],
        failed: ['fs', 'e4'],
        packet: 'e4',
      },
    ],
  },
  {
    id: 'd15-3-container-net',
    title: 'A published port bypasses the host firewall',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'cl', kind: 'client', label: 'internet scan', sub: 'any address', col: 0, row: 0 },
      { id: 'eth', kind: 'balancer', label: 'host eth0', sub: 'DNAT :6379', col: 1, row: 0 },
      { id: 'br', kind: 'balancer', label: 'docker0 bridge', sub: 'FORWARD chain', col: 2, row: 0 },
      { id: 'rd', kind: 'process', label: 'redis', sub: '172.17.0.2:6379', col: 3, row: 0 },
      { id: 'fw', kind: 'note', label: 'ufw INPUT rules', sub: 'deny 6379', col: 1, row: 1 },
    ],
    edges: [
      { id: 'e-in', from: 'cl', to: 'eth', kind: 'sync', label: 'TCP 6379' },
      { id: 'e-fw', from: 'eth', to: 'br', kind: 'sync', label: 'forwarded' },
      { id: 'e-rd', from: 'br', to: 'rd', kind: 'sync' },
      { id: 'e-skip', from: 'fw', to: 'eth', kind: 'link', label: 'not checked' },
    ],
    failures: ['fw'],
  },
];

export const lesson: Lesson = {
  id: '15.3',
  title: 'Runtime isolation: namespaces and cgroups',
  minutes: 25,
  objectives: [
    'Identify what a container isolates and what it shares with the host.',
    'Predict what a container process can do on the host with root, a host mount, the Docker socket, or `--privileged`.',
    'Predict the shutdown behavior when the service runs as PID 1 under a shell.',
  ],
  pretest: [
    {
      id: '15.3.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A container runs as root with no user namespace. It has a bind mount of the host `/etc` at `/host-etc`. Can it change the host `/etc/passwd`?',
      options: [
        {
          id: 'a',
          text: 'Yes. Root in the container is UID 0 on the host, and the mount gives it the real files.',
          correct: true,
          why: 'Without a user namespace, the kernel sees UID 0 and checks the file modes as for host root. The mount namespace does not protect a path that you mount in.',
        },
        {
          id: 'b',
          text: 'No. The container has its own filesystem, so changes stay inside it.',
          correct: false,
          why: 'Only the image layers and the writable layer belong to the container. A bind mount is the host directory itself, not a copy.',
        },
        {
          id: 'c',
          text: 'No. Docker removes write access from all bind mounts.',
          correct: false,
          why: 'Bind mounts are writable unless you add `:ro`. Docker does not change this by default.',
        },
      ],
      explanation:
        'A container is a host process with a different view. Root plus a host path is root on that host path.',
    },
    {
      id: '15.3.p2',
      type: 'choice',
      exercise: 'predict',
      prompt: 'Which of these do all containers on one host share?',
      options: [
        {
          id: 'a',
          text: 'The kernel.',
          correct: true,
          why: 'Every container makes its system calls to the same host kernel. A kernel bug can affect all of them.',
        },
        {
          id: 'b',
          text: 'The process ID numbers.',
          correct: false,
          why: 'Each container has its own PID namespace. Each one can have its own PID 1.',
        },
        {
          id: 'c',
          text: 'The network interfaces and ports.',
          correct: false,
          why: 'Each container has its own network namespace, with its own interfaces and ports, unless it uses host network mode.',
        },
        {
          id: 'd',
          text: 'The root filesystem.',
          correct: false,
          why: 'Each container has its own mount namespace and sees its image as `/`. Read-only image layers can be shared on disk, but the view is separate.',
        },
      ],
      explanation:
        'Namespaces separate the view. The kernel itself is one, so the boundary is only as strong as the kernel and the settings around the process.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'An agent design note proposes to run customer-supplied report scripts in containers on the shared API hosts. 500 tenants can upload scripts. The note says: "Containers isolate the host, so no extra sandbox is needed."',
    },
    {
      kind: 'p',
      text: 'The Compose file of the job runner mounts `/var/run/docker.sock`, so the runner can start one container per script. You must decide if this design is safe, and state the minimum changes.',
    },
  ],
  segments: [
    {
      id: '15.3.s1',
      heading: 'A container is a host process',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:container}} is a normal process on the host. {{term:linux-namespace|Namespaces}} give it its own view of the system. Control groups ({{term:cgroup|cgroups}}) limit its resources, as lesson 15.4 teaches. {{term:linux-capability|Capabilities}} and a {{term:seccomp-profile|seccomp profile}} limit its privileges. Its root filesystem is the overlay from lesson 15.1.',
        },
        {
          kind: 'table',
          head: ['Namespace', 'What the container gets'],
          rows: [
            ['{{term:pid-namespace|pid}}', 'Its own process IDs, starting at PID 1'],
            ['{{term:network-namespace|net}}', 'Its own interfaces, addresses, routes, and ports'],
            ['{{term:mount-namespace|mnt}}', 'Its own mount list, with the image as `/`'],
            ['uts, ipc', 'Its own hostname, and its own shared memory and semaphores'],
            ['{{term:user-namespace|user}}', 'A UID map, so root inside can be a normal user outside'],
            ['cgroup, {{term:time-namespace|time}}', 'Its own view of the cgroup tree; offsets for the monotonic and boot clocks only'],
          ],
        },
        { kind: 'diagram', diagramId: 'd15-3-container-process', caption: 'Two containers and the host processes make system calls to one kernel.' },
      ],
    },
    {
      id: '15.3.s2',
      heading: 'What is shared',
      blocks: [
        {
          kind: 'table',
          head: ['Resource', 'Isolated by', 'Shared with the host'],
          rows: [
            ['Process IDs', 'pid namespace', 'No'],
            ['Network stack', 'net namespace', 'No, unless host network mode'],
            ['Filesystem view', 'mnt namespace', 'Only the paths that you mount in'],
            ['Kernel', 'Nothing', 'Yes: one kernel for all containers'],
            ['Wall clock', 'Nothing', 'Yes: the time namespace does not change it'],
            ['CPU and memory', 'cgroups, if you set limits', 'Yes, with no limits'],
            ['`/proc/meminfo`, `/proc/cpuinfo`', 'Nothing', 'Yes: they show host values'],
          ],
        },
        {
          kind: 'p',
          text: 'The shared kernel is the main limit. A kernel bug, such as Dirty Pipe (CVE-2022-0847), can be a {{term:container-escape|container escape}} path. The kernel keyring is not namespaced either, so the default seccomp profile blocks `add_key` and `keyctl`.',
        },
        {
          kind: 'p',
          text: 'For untrusted code, use a stronger boundary: a {{term:microvm|microVM}} such as Firecracker or Kata, or a sandbox kernel such as gVisor. AWS Fargate and AWS Lambda give each task its own kernel boundary. Separate hosts for untrusted work are also a valid boundary.',
        },
        {
          kind: 'ask',
          question: 'A Node.js service in a container with a 2 GiB limit reads `/proc/meminfo` and sees 64 GiB. What can go wrong?',
          answer:
            'Any code that sizes a cache or a pool from total memory sizes it for the host. It then grows past the 2 GiB limit, and the cgroup OOM killer stops it. Lesson 15.4 shows the same problem for CPU counts.',
        },
      ],
    },
    {
      id: '15.3.s3',
      heading: 'Root and privilege',
      blocks: [
        {
          kind: 'p',
          text: 'Without a user namespace, UID 0 in the container is UID 0 on the host. The default Docker profile keeps 14 capabilities, such as `CHOWN`, `NET_RAW`, and `SETUID`. Drop all of them with `cap_drop: [ALL]`, and add back only what the service needs.',
        },
        {
          kind: 'list',
          items: [
            'A {{term:privileged-container|privileged container}} (`--privileged`): all capabilities, all devices, no seccomp.',
            'A {{term:docker-socket|Docker socket}} mount: the daemon starts any container with any mount for the caller.',
            'Host PID or host network mode: the container sees and signals host processes, or reaches services that listen only on the host loopback address.',
            'A host mount of `/`, `/etc`, `/proc`, or `/var/lib/docker`.',
          ],
        },
        {
          kind: 'p',
          text: 'Each of these settings removes a part of the boundary. With root in the container, `--privileged`, the socket, or a writable mount of `/` gives full control of the host.',
        },
        { kind: 'diagram', diagramId: 'd15-3-escape-path', caption: 'Step through an escape that needs no exploit, only the socket.' },
        {
          kind: 'notice',
          level: 'warning',
          text: 'Treat write access to `docker.sock` as root on the host. A read-only bind mount (`:ro`) does not help: it blocks file changes, not requests over the socket.',
        },
      ],
    },
    {
      id: '15.3.s4',
      heading: 'Published ports',
      blocks: [
        {
          kind: 'p',
          text: 'Each container gets a virtual interface on a bridge. A {{term:published-port|published port}} uses NAT rules that Docker writes. Traffic to the port is forwarded, so it does not pass the `INPUT` rules that ufw or firewalld manage.',
        },
        { kind: 'diagram', diagramId: 'd15-3-container-net', caption: '`-p 6379:6379` listens on every host address, and the ufw rule does not apply.' },
        {
          kind: 'p',
          text: 'Bind the port to the address that needs it: `127.0.0.1:6379:6379` for host-only access. Better, publish no port, and put the containers on one internal network. Use the `DOCKER-USER` chain for firewall rules on forwarded traffic.',
        },
      ],
    },
    {
      id: '15.3.s5',
      heading: 'PID 1: signals and children',
      blocks: [
        {
          kind: 'p',
          text: 'Lesson 02.3 teaches {{term:pid-1|PID 1}}: the kernel applies no default signal action to it. With a {{term:shell-form|shell form}} `CMD`, `/bin/sh` can stay as PID 1 and not forward SIGTERM. The runtime waits for its {{term:grace-period|grace period}} and then sends SIGKILL.',
        },
        { kind: 'diagram', diagramId: 'd02-pid1-signal', caption: 'Revisit: the shell form loses SIGTERM, the exec form with an init delivers it.' },
        {
          kind: 'p',
          text: 'PID 1 has a second job. When a process exits, its parent must reap it with `wait`. Orphaned children are given to PID 1. If PID 1 never reaps them, they stay as {{term:zombie-process|zombie processes}}, and each one holds a process ID.',
        },
        {
          kind: 'table',
          head: ['Runtime', 'Stop timeout before SIGKILL'],
          rows: [
            ['`docker stop`', '10 s by default'],
            ['Amazon ECS `stopTimeout`', '30 s by default; Fargate maximum 120 s'],
            ['Kubernetes', '30 s `terminationGracePeriodSeconds` (lesson 22.4)'],
          ],
        },
        {
          kind: 'p',
          text: 'Use the {{term:exec-form|exec form}}, and handle SIGTERM in the service. When the service starts child processes, add an {{term:init-process|init process}}: `--init`, `"initProcessEnabled": true` in ECS, or tini in the image.',
        },
      ],
    },
  ],
  worked: {
    title: 'Decide on the tenant report-script design',
    problem: [
      {
        kind: 'p',
        text: 'The design runs scripts from 500 tenants in containers on the shared API hosts. The job runner has the Docker socket. Decide if the design is safe, and state the minimum changes.',
      },
    ],
    steps: [
      {
        text: 'List the trust boundaries: tenant script, job runner, Docker daemon, host, the API process, and the other tenants. The script is untrusted input that runs as code.',
        fade: 0,
      },
      {
        text: 'Mark what the script shares with the API on the same host: the kernel, the wall clock, the host CPU and memory, and the bridge.',
        fade: 0,
      },
      {
        text: 'Find the escape path: the script runs in a container that the runner starts. The runner has the Docker socket, so a compromise of the runner gives root on the host.',
        fade: 1,
      },
      {
        text: 'Select a boundary for untrusted code: a microVM-based runner, such as Firecracker, or Fargate tasks, on hosts separate from the API. No Docker socket is in reach.',
        fade: 0,
      },
      {
        text: 'Set the runtime limits: non-root user, `cap_drop: [ALL]`, read-only root filesystem, no host mounts, CPU and memory limits, `pids_limit`, no outbound network by default.',
        fade: 1,
      },
      {
        text: 'Write the decision: reject the shared-host design. A Firecracker microVM adds about 150 ms to each start, and a Fargate task adds tens of seconds. Both need separate capacity. A kernel bug can then reach one tenant only.',
        fade: 2,
      },
    ],
    result:
      'The design is not safe. A namespace boundary on a shared kernel is not enough for code from 500 tenants. With the socket mount, no kernel bug is even needed. Run the scripts in microVMs on separate capacity, with no daemon access.',
  },
  failureModes: [
    {
      title: 'Deploys drop requests',
      symptom: 'Each old task takes the full stop timeout to stop. Requests that are in flight at the kill fail with 502 errors at the load balancer.',
      signals:
        'The service log has no "shutting down" line. ECS stops the old task with the reason `Scaling activity initiated by (deployment ecs-svc/…)`, and the container exits with code 137 exactly 30 s after the stop. The image starts `start.sh`, which runs a migration and then `node dist/server.js` without `exec`, so `sh` stays PID 1.',
      fix: 'Start the service with `exec node dist/server.js` in the script, or use the exec form of `CMD`. Add a SIGTERM handler that drains, in the order from lesson 02.3.',
    },
    {
      title: 'A port open to the internet',
      symptom: 'An external scan finds Redis with no password on the public address of an API host.',
      signals:
        '`ss -tlnp` shows `0.0.0.0:6379` owned by `docker-proxy`. `ufw status` shows `6379 DENY`. `iptables -t nat -L DOCKER` shows a DNAT rule for port 6379.',
      fix: 'Bind the port to `127.0.0.1`, or remove the published port and use an internal network. Treat the Redis data as exposed, and check it for changes.',
    },
    {
      title: 'PID exhaustion from zombies',
      symptom: 'After some days, the service fails to start child processes, and later it fails health checks.',
      signals:
        'The log shows `Error: spawn EAGAIN` or `fork: Resource temporarily unavailable`. `ps` shows hundreds of `<defunct>` entries under PID 1. `pids.current` in the cgroup equals `pids.max`.',
      fix: 'Run an init that reaps children (`--init` or `initProcessEnabled`). Make the service wait for its own children.',
    },
  ],
  drill: {
    id: '15.3.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt:
      'Review the agent design note and its Compose file for the tenant report scripts. Mark every line with a defect.',
    artifact: {
      title: 'docs/report-scripts.md (agent draft)',
      language: 'markdown',
      lines: [
        '# Tenant report scripts',
        'Tenants upload Python scripts that build custom reports (about 500 tenants).',
        'The job runner starts one container per script on the shared API hosts.',
        'Containers isolate the host, so no extra sandbox is needed for tenant code.',
        'Each script container gets 1 CPU, 512 MiB, 128 pids, and a 5-minute timeout.',
        '',
        '```yaml',
        'services:',
        '  api:',
        '    image: 123456789012.dkr.ecr.eu-west-1.amazonaws.com/reports-api@sha256:1c9e…',
        '    user: "10001"',
        '    read_only: true',
        '    tmpfs:',
        '      - /tmp',
        '    ports:',
        '      - "127.0.0.1:8080:8080"',
        '  job-runner:',
        '    image: 123456789012.dkr.ecr.eu-west-1.amazonaws.com/job-runner@sha256:77ab…',
        '    privileged: true',
        '    volumes:',
        '      - /var/run/docker.sock:/var/run/docker.sock',
        '      - ./scripts:/scripts:ro',
        '    environment:',
        '      SCRIPT_IMAGE: python:3.13-slim@sha256:5e0f…',
        '```',
      ],
    },
    defects: [
      {
        lines: [21],
        title: 'The job runner mounts the Docker socket.',
        why: 'Any code that controls the runner can ask the daemon for a privileged container with a mount of `/`. That is root on a host that also runs the API. Tenant scripts run one step away from the runner.',
        fix: 'Remove the socket. Start script runs through an API with fixed, safe parameters, such as Fargate `RunTask` or a microVM runner with its own narrow interface.',
      },
      {
        lines: [19],
        title: 'The job runner is a privileged container.',
        why: 'It has all capabilities, all devices, and no seccomp filter. A bug in the runner, or in a library that parses tenant input, gives full host control.',
        fix: 'Remove `privileged`. Add `cap_drop: [ALL]`, a non-root `user`, and `read_only: true`.',
      },
      {
        lines: [3, 4],
        title: 'Untrusted tenant code runs on a shared kernel next to the API.',
        why: 'Namespaces are not a security boundary for hostile code. One kernel bug reaches the API process, its secrets, and the other tenants. The note states isolation as a fact with no threat model.',
        fix: 'Run tenant scripts in microVMs or a sandbox kernel, on capacity separate from the API. Write the threat model in the note.',
      },
    ],
    decoys: [
      {
        lines: [12, 13, 14],
        why: '`read_only: true` with a `tmpfs` at `/tmp` is correct. The root filesystem is not writable, and the service still has a scratch directory in memory.',
      },
      {
        lines: [16],
        why: 'The port is bound to `127.0.0.1`, so only the host can reach it. This avoids the published-port bypass of the host firewall.',
      },
      {
        lines: [22],
        why: 'The script directory is mounted read-only. It is not a system path, and `:ro` is correct for input files.',
      },
    ],
    explanation:
      'The API container is well hardened, which makes the file look careful. The runner removes every boundary with two lines, and the note puts hostile code on the same kernel. Review the most privileged component first, not the first component in the file.',
  },
  retrieval: [
    {
      id: '15.3.r1',
      type: 'match',
      exercise: 'label',
      proofs: ['a'],
      diagramId: 'd15-3-container-process',
      prompt: 'Match each resource of a container with what isolates it, or with the fact that it is shared.',
      pairs: [
        { id: 'a', left: 'Process ID numbers', right: 'pid namespace' },
        { id: 'b', left: 'Interfaces, routes, and ports', right: 'net namespace' },
        { id: 'c', left: 'Root filesystem view', right: 'mnt namespace' },
        { id: 'd', left: 'System call handling', right: 'Shared: one kernel for all containers' },
        { id: 'e', left: '`CLOCK_REALTIME`', right: 'Shared: the time namespace does not offset it' },
      ],
      explanation:
        'Namespaces give each container a separate view. The kernel and the wall clock stay shared, so the boundary depends on the kernel and on the settings of each container.',
    },
    {
      id: '15.3.r2',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a', 'b'],
      prompt:
        'A host has ufw with `deny 6379`. An agent starts Redis with `docker run -d -p 6379:6379 redis:7.4`. Can a client on the internet connect to port 6379 on the public address of the host?',
      options: [
        {
          id: 'a',
          text: 'Yes. Docker DNAT rules forward the traffic before the ufw `INPUT` rules see it.',
          correct: true,
          why: 'The packet is forwarded to the container bridge. It goes through the `FORWARD` chain, not the `INPUT` chain where ufw puts its rules.',
        },
        {
          id: 'b',
          text: 'No. The ufw firewall blocks the port for every process on the host.',
          correct: false,
          why: 'This is the common assumption. The ufw rules apply to traffic for host sockets, not to traffic that Docker forwards to a container.',
        },
        {
          id: 'c',
          text: 'Only if Redis binds to `0.0.0.0` inside the container.',
          correct: false,
          why: 'Redis must listen inside its own network namespace to receive forwarded traffic. The exposure comes from the host-side publish, which binds all host addresses.',
        },
      ],
      explanation:
        'Publish ports only to the addresses that need them, such as `127.0.0.1:6379:6379`. Put firewall rules for containers in the `DOCKER-USER` chain or in a cloud security group.',
    },
    {
      id: '15.3.r3',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c'],
      justify: true,
      prompt:
        'A product runs code that customers upload: about 20,000 runs per day, each 2–30 s. Which isolation do you select?',
      options: [
        {
          id: 'a',
          text: 'A microVM or sandbox-kernel runner, such as Firecracker or gVisor, on capacity separate from the core services.',
          correct: true,
          why: 'Each run gets its own kernel boundary or a filtered kernel interface. The start cost of 100–300 ms is small next to runs of 2–30 s.',
        },
        {
          id: 'b',
          text: 'Containers on the API hosts, with `cap_drop: [ALL]`, a non-root user, and the default seccomp profile.',
          correct: false,
          why: 'These settings are necessary, but the code still shares a kernel with the API. A kernel bug reaches the API and every other tenant.',
        },
        {
          id: 'c',
          text: 'One dedicated VM per customer, always running.',
          correct: false,
          why: 'Isolation is strong, but most VMs stay idle, and the cost grows with the number of customers instead of the number of runs.',
        },
        {
          id: 'd',
          text: 'Containers on the API hosts with a code review of each uploaded script.',
          correct: false,
          why: 'A manual review cannot keep up with 20,000 runs per day, and it misses hidden payloads. It is not a technical boundary.',
        },
      ],
      explanation:
        'Match the boundary to the trust level of the code. Hardened containers are good for your own code. Hostile code needs a kernel boundary, and the start delay is the price.',
    },
    {
      id: '15.3.r4',
      type: 'order',
      exercise: 'order',
      proofs: ['a', 'e'],
      prompt:
        'An ECS task starts `start.sh`, which runs a migration and then `node dist/server.js` without `exec`. The service has a SIGTERM handler. ECS stops the task. Put the events in order.',
      items: [
        { id: 'a', text: 'ECS sends SIGTERM to PID 1 of the container, which is `sh`.' },
        { id: 'b', text: 'The shell does not forward the signal, so node never runs its handler.' },
        { id: 'c', text: 'node keeps running, and its open connections and in-flight requests stay open.' },
        { id: 'd', text: 'After the 30 s `stopTimeout`, ECS sends SIGKILL.' },
        { id: 'e', text: 'The task exits with code 137, and the requests that are still in flight fail.' },
      ],
      explanation:
        'The handler exists but never runs. With `exec` in the script, node replaces the shell as PID 1, so it receives SIGTERM and drains before the timeout.',
    },
    {
      id: '15.3.r5',
      type: 'choice',
      exercise: 'recall',
      multiple: true,
      proofs: ['b'],
      prompt: 'Which container settings give a process in the container control of the host? Select all that apply.',
      options: [
        {
          id: 'a',
          text: '`privileged: true`',
          correct: true,
          why: 'All capabilities, all devices, and no seccomp filter. The process can mount the host disk.',
        },
        {
          id: 'b',
          text: 'A mount of `/var/run/docker.sock`',
          correct: true,
          why: 'The process can ask the daemon for a new privileged container with any host mount.',
        },
        {
          id: 'c',
          text: 'A writable bind mount of the host `/`, with the process running as root',
          correct: true,
          why: 'Without a user namespace, root in the container is root on the host files. The process can change `/etc`, add SSH keys, or replace binaries that the host runs.',
        },
        {
          id: 'd',
          text: '`read_only: true`',
          correct: false,
          why: 'This makes the root filesystem of the container read-only. It decreases the power of an attacker.',
        },
        {
          id: 'e',
          text: '`cap_drop: [ALL]` with `cap_add: [NET_BIND_SERVICE]`',
          correct: false,
          why: 'This keeps only the right to bind ports below 1024. It is least privilege, not an escape path.',
        },
      ],
      explanation:
        'Reject `privileged`, the Docker socket, host mounts of system paths, host PID, and host network unless a written reason exists. Each one removes a part of the container boundary, and the first three give full control of the host.',
    },
  ],
  checklist: [
    'No container gets the Docker socket, `privileged`, host PID, host network, or a host mount of a system path.',
    'Each container runs as a non-root user, with all capabilities dropped except the needed ones.',
    'Untrusted code runs behind a boundary stronger than a shared kernel.',
    'Each published port is bound only to the addresses that need it.',
    'The entrypoint uses the exec form, the service handles SIGTERM as PID 1, and an init reaps child processes.',
  ],
  glossary: [
    'container',
    'linux-namespace',
    'pid-namespace',
    'network-namespace',
    'mount-namespace',
    'user-namespace',
    'time-namespace',
    'seccomp-profile',
    'privileged-container',
    'docker-socket',
    'container-escape',
    'microvm',
    'published-port',
    'init-process',
    'zombie-process',
    'exec-form',
    'shell-form',
  ],
};
