import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const diagrams: Diagram[] = [
  {
    id: 'd02-pid1-signal',
    title: 'Who receives SIGTERM in a container',
    cols: 3,
    rows: 2,
    groups: [
      { id: 'g-shell', label: 'shell form CMD', col: 0, row: 0, w: 3, h: 1 },
      { id: 'g-exec', label: 'exec form + init', col: 0, row: 1, w: 3, h: 1 },
    ],
    nodes: [
      { id: 'rt1', kind: 'service', label: 'runtime', sub: 'containerd', col: 0, row: 0 },
      { id: 'sh', kind: 'process', label: '/bin/sh -c', sub: 'PID 1', col: 1, row: 0 },
      { id: 'node1', kind: 'process', label: 'node server.js', sub: 'PID 7', col: 2, row: 0 },
      { id: 'rt2', kind: 'service', label: 'runtime', sub: 'containerd', col: 0, row: 1 },
      { id: 'tini', kind: 'process', label: 'tini', sub: 'PID 1', col: 1, row: 1 },
      { id: 'node2', kind: 'process', label: 'node server.js', sub: 'PID 7', col: 2, row: 1 },
    ],
    edges: [
      { id: 'e-t1', from: 'rt1', to: 'sh', kind: 'async', label: 'SIGTERM' },
      { id: 'e-f1', from: 'sh', to: 'node1', kind: 'async', label: 'not forwarded' },
      { id: 'e-t2', from: 'rt2', to: 'tini', kind: 'async', label: 'SIGTERM' },
      { id: 'e-f2', from: 'tini', to: 'node2', kind: 'async', label: 'forwards' },
    ],
    steps: [
      {
        caption: 'The runtime sends SIGTERM to PID 1 of the container. In this row, the shell of a shell form `CMD` stays as PID 1.',
        active: ['rt1', 'e-t1', 'sh'],
        packet: 'e-t1',
      },
      {
        caption: 'The shell has no SIGTERM handler and does not forward the signal. The Node.js process never runs its SIGTERM handler.',
        active: ['sh', 'node1'],
        failed: ['e-f1'],
      },
      {
        caption: 'After the grace period, the runtime sends SIGKILL to every process. In-flight requests are cut, and the exit code is 137.',
        active: ['node1'],
        failed: ['node1'],
      },
      {
        caption: 'With an exec form `CMD` and an init process such as tini, PID 1 receives the signal.',
        active: ['rt2', 'e-t2', 'tini'],
        packet: 'e-t2',
      },
      {
        caption: 'tini forwards SIGTERM to the service. The handler drains the work and the process exits with code 0.',
        active: ['tini', 'e-f2', 'node2'],
        packet: 'e-f2',
      },
    ],
  },
  {
    id: 'd02-graceful-drain',
    title: 'Graceful shutdown in Kubernetes',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'ctrl', kind: 'service', label: 'control plane', sub: 'EndpointSlice', col: 1, row: 0 },
      { id: 'kubelet', kind: 'service', label: 'kubelet', sub: 'grace 45 s', col: 2, row: 0 },
      { id: 'client', kind: 'client', label: 'client', col: 0, row: 1 },
      { id: 'lb', kind: 'balancer', label: 'load balancer', col: 1, row: 1 },
      { id: 'app', kind: 'process', label: 'checkout-api', sub: 'pod 10.0.2.45', col: 2, row: 1 },
      { id: 'pg', kind: 'datastore', label: 'PostgreSQL', sub: 'pool of 20', col: 3, row: 1 },
    ],
    edges: [
      { id: 'e-cli', from: 'client', to: 'lb', kind: 'sync' },
      { id: 'e-req', from: 'lb', to: 'app', kind: 'sync', label: 'requests' },
      { id: 'e-ep', from: 'ctrl', to: 'lb', kind: 'async', label: 'remove target' },
      { id: 'e-sig', from: 'kubelet', to: 'app', kind: 'async', label: 'SIGTERM' },
      { id: 'e-db', from: 'app', to: 'pg', kind: 'sync', label: 'queries' },
    ],
    steps: [
      {
        caption: 'The pod is deleted. Two actions start at the same time: the kubelet runs the `preStop` hook, and the control plane starts to remove the pod from the targets.',
        active: ['ctrl', 'kubelet', 'app'],
      },
      {
        caption: 'For some seconds, the load balancer still sends new requests. The pod must keep serving. A `preStop` sleep of 10 s covers this window.',
        active: ['client', 'e-cli', 'lb', 'e-req', 'app'],
        packet: 'e-req',
      },
      {
        caption: 'The target removal reaches the load balancer. No new requests arrive at this pod.',
        active: ['ctrl', 'e-ep', 'lb'],
        packet: 'e-ep',
      },
      {
        caption: 'The `preStop` hook ends, and the kubelet sends SIGTERM. The process stops accepting connections and finishes the requests in flight.',
        active: ['kubelet', 'e-sig', 'app'],
        packet: 'e-sig',
      },
      {
        caption: 'The last requests finish their queries. Then the process closes the database pool and exits with code 0.',
        active: ['app', 'e-db', 'pg'],
        packet: 'e-db',
      },
      {
        caption: 'If the process is still running when the grace period ends, the kubelet sends SIGKILL. Open requests and transactions are cut.',
        active: ['kubelet', 'app'],
        failed: ['app'],
      },
    ],
  },
];

export const glossary: GlossaryTerm[] = [
  {
    id: 'signal',
    term: 'signal',
    definition:
      'A short notice that the kernel delivers to a process, such as SIGTERM or SIGHUP. A process can catch most signals with a handler. It cannot catch SIGKILL or SIGSTOP.',
  },
  {
    id: 'sigterm',
    term: 'SIGTERM',
    definition:
      'Signal 15: a request to stop. Service managers send it first. A process can catch it and shut down in order. Without a handler, the process ends at once.',
  },
  {
    id: 'sigkill',
    term: 'SIGKILL',
    definition:
      'Signal 9: the kernel stops the process at once. The process cannot catch it, so no cleanup runs. The exit code is usually reported as 137.',
  },
  {
    id: 'pid-1',
    term: 'PID 1 (init process)',
    definition:
      'The first process in a PID namespace, for example the first process of a container. The kernel does not apply default signal actions to it, so it ignores SIGTERM unless it has a handler.',
  },
  {
    id: 'graceful-shutdown',
    term: 'graceful shutdown',
    definition:
      'A stop in which the process takes no new work, finishes the work in flight, releases its resources, and then exits.',
  },
  {
    id: 'grace-period',
    term: 'grace period',
    definition:
      'The time between the stop request (SIGTERM or a pre-stop hook) and SIGKILL. Kubernetes `terminationGracePeriodSeconds` defaults to 30 s. systemd `TimeoutStopSec` defaults to 90 s.',
    aws: 'ECS stopTimeout (default 30 s)',
    gcp: 'Cloud Run: 10 s after SIGTERM',
    azure: 'Container Apps terminationGracePeriodSeconds',
  },
  {
    id: 'readiness-probe',
    term: 'readiness probe',
    definition:
      'A check that tells the platform if an instance can take traffic now. A failed readiness check removes the instance from the targets but does not restart it.',
    aws: 'ELB target group health check',
    gcp: 'Load balancer health check',
    azure: 'Load Balancer health probe',
  },
  {
    id: 'connection-draining',
    term: 'connection draining',
    definition:
      'A load balancer stops sending new requests to a target but lets the open requests finish, up to a time limit.',
    aws: 'ELB deregistration delay (default 300 s)',
    gcp: 'Backend service connection draining',
    azure: 'Application Gateway connection draining',
  },
];

export const lesson: Lesson = {
  id: '02.3',
  title: 'Signals and graceful shutdown',
  minutes: 22,
  objectives: [
    'Order the steps of a graceful shutdown after SIGTERM. Find the defect in a shutdown handler.',
    'Calculate a grace period from the drain delay, the longest request, and the cleanup time.',
    'Explain why a process in a container does not receive SIGTERM with a shell form `CMD`.',
  ],
  pretest: [
    {
      id: '02.3.p1',
      type: 'choice',
      exercise: 'recall',
      prompt: 'Kubernetes stops a pod. What does the container process receive first, if the pod has no `preStop` hook?',
      options: [
        {
          id: 'a',
          text: 'SIGTERM, then SIGKILL if the process is still running after the grace period.',
          correct: true,
          why: 'This is the standard two-step stop. The grace period is 30 s by default.',
        },
        {
          id: 'b',
          text: 'SIGKILL at once.',
          correct: false,
          why: 'SIGKILL comes only at the end of the grace period. A process that ends with 137 at every deploy did not finish in time, or did not get SIGTERM.',
        },
        {
          id: 'c',
          text: 'SIGHUP, so that the process can reload.',
          correct: false,
          why: 'SIGHUP is a convention for reload or log reopen. Kubernetes never sends it to stop a pod.',
        },
        {
          id: 'd',
          text: 'An HTTP request to a shutdown endpoint.',
          correct: false,
          why: 'Kubernetes calls an HTTP endpoint only if you define it as a `preStop` hook. The default is a signal.',
        },
      ],
      explanation:
        '{{term:sigterm}} is a request that the process can handle. {{term:sigkill}} is the forced stop that follows when the {{term:grace-period}} ends.',
    },
    {
      id: '02.3.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A Node.js server has a SIGTERM handler that calls `server.close()`. What happens to a client that connects 1 second after `server.close()`?',
      options: [
        {
          id: 'a',
          text: 'The connection is refused, because the process no longer listens.',
          correct: true,
          why: '`server.close()` closes the listening socket at once. If a load balancer still routes to this instance, the client gets an error, often an HTTP 502.',
        },
        {
          id: 'b',
          text: 'The connection waits until the server is ready again.',
          correct: false,
          why: 'Nothing queues the connection. The kernel refuses it because no socket listens on the port.',
        },
        {
          id: 'c',
          text: 'The request succeeds, because `close()` waits for all requests.',
          correct: false,
          why: '`close()` waits for requests that are already in flight. It does not accept new connections.',
        },
        {
          id: 'd',
          text: 'The load balancer sends the request to another instance with no error.',
          correct: false,
          why: 'Only some load balancers retry a refused connection, and only for some methods. Do not depend on it for POST requests.',
        },
      ],
      explanation:
        'A {{term:graceful-shutdown}} must remove the instance from traffic before it stops accepting connections.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'Each deploy of `checkout-api` gives about 40 HTTP 502 errors at the load balancer. Some orders have a captured payment but no database row. The pods end with exit code 137, and the logs show no shutdown message.',
    },
    {
      kind: 'p',
      text: 'The team deploys 12 times per day, so the errors are a daily cost. An agent proposes to add retries in the client. You must find the real cause in the stop sequence and decide what to change.',
    },
  ],
  segments: [
    {
      id: '02.3.s1',
      heading: 'Signals and exit codes',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:signal}} is a notice from the kernel to a process. A process can install a handler for most signals. It cannot catch SIGKILL or SIGSTOP.',
        },
        {
          kind: 'table',
          head: ['Signal', 'Number', 'Can catch', 'Usual meaning'],
          rows: [
            ['SIGHUP', '1', 'yes', 'reload config or reopen log files'],
            ['SIGINT', '2', 'yes', 'Ctrl-C in a terminal'],
            ['SIGKILL', '9', 'no', 'forced stop, no cleanup'],
            ['SIGTERM', '15', 'yes', 'the normal stop request'],
          ],
        },
        {
          kind: 'p',
          text: 'When a signal ends a process, shells and container runtimes report the exit code as 128 plus the signal number. Exit code 143 means SIGTERM with no handler. Exit code 137 means SIGKILL.',
        },
      ],
    },
    {
      id: '02.3.s2',
      heading: 'Who sends the signal, and how long they wait',
      blocks: [
        {
          kind: 'table',
          head: ['Manager', 'First signal', 'Wait before SIGKILL', 'Setting'],
          rows: [
            ['systemd', 'SIGTERM to all processes of the unit', '90 s', '`TimeoutStopSec=`'],
            ['Docker', 'SIGTERM to PID 1', '10 s', '`docker stop -t`'],
            ['Kubernetes', '`preStop` hook, then SIGTERM to PID 1', '30 s, includes `preStop`', '`terminationGracePeriodSeconds`'],
            ['Amazon ECS', 'SIGTERM to PID 1', '30 s', '`stopTimeout`'],
          ],
        },
        {
          kind: 'p',
          text: 'The grace period starts when the stop starts. In Kubernetes, the `preStop` hook uses part of it. A 10 s `preStop` sleep with a 30 s grace period leaves 20 s after SIGTERM.',
        },
      ],
    },
    {
      id: '02.3.s3',
      heading: 'PID 1 in a container',
      blocks: [
        {
          kind: 'p',
          text: 'The first process in a container is {{term:pid-1}} of its PID namespace. The kernel does not apply default actions to PID 1. If PID 1 has no SIGTERM handler, it ignores SIGTERM.',
        },
        {
          kind: 'p',
          text: 'A shell form `CMD node dist/server.js` runs `/bin/sh -c`. Some shells replace themselves with a single command, and some do not. An entrypoint script often keeps the shell as PID 1 too. If the shell stays as PID 1, the service never receives SIGTERM.',
        },
        {
          kind: 'diagram',
          diagramId: 'd02-pid1-signal',
          caption: 'Step through both rows: the shell form loses the signal, the exec form with an init process delivers it.',
        },
        {
          kind: 'list',
          items: [
            'Use the exec form: `CMD ["node", "dist/server.js"]`.',
            'Add a small init with `docker run --init`, or put `tini` in the image.',
            'In an entrypoint script, start the service with `exec node dist/server.js`.',
          ],
        },
        {
          kind: 'ask',
          question: 'Why does the same start command stop cleanly under systemd but not in a container?',
          answer:
            'systemd sends SIGTERM to every process in the cgroup of the unit by default, so the child gets the signal directly. A container runtime sends the signal only to PID 1, so a shell that does not forward it blocks the signal.',
        },
      ],
    },
    {
      id: '02.3.s4',
      heading: 'The shutdown sequence',
      blocks: [
        {
          kind: 'p',
          text: 'In Kubernetes, SIGTERM and the removal of the pod from the targets start at the same time. The removal takes some seconds to reach every load balancer and `kube-proxy`. A process that closes its socket at once gets traffic that it cannot serve.',
        },
        {
          kind: 'diagram',
          diagramId: 'd02-graceful-drain',
          caption: 'Step through the stop of one pod. Traffic must stop before the listening socket closes.',
        },
        {
          kind: 'list',
          ordered: true,
          items: [
            'Fail the {{term:readiness-probe}}, or wait in a `preStop` hook, until the load balancers remove the instance.',
            'Stop accepting new connections, and stop the queue consumers.',
            'Finish the requests and jobs in flight, and close idle keep-alive connections.',
            'Close the database pool and the other shared clients.',
            'Flush logs and metrics, then exit with code 0.',
          ],
        },
        {
          kind: 'p',
          text: 'Set a timer that forces an exit a few seconds before the grace period ends. The process then writes a final log line, and you see that the drain was too slow. Kubernetes 1.30+ also supports a `sleep` action for `preStop`, so the image does not need a `sleep` binary.',
        },
      ],
    },
    {
      id: '02.3.s5',
      heading: 'The drain budget',
      blocks: [
        {
          kind: 'p',
          text: 'The grace period must cover the traffic removal delay, the longest request, and the cleanup. The longest request is bounded by the request timeout, not by the average latency. Add a margin of about 25%.',
        },
        {
          kind: 'p',
          text: 'The load balancer has its own {{term:connection-draining}} timer. On AWS, the target group deregistration delay is 300 s by default. If it is longer than the pod grace period, the pod can die while the balancer still drains its connections. Those requests then fail with 502.',
        },
        {
          kind: 'ask',
          question: 'A report request can take 45 s. The grace period is 30 s. What happens during a deploy?',
          answer:
            'A report that starts less than 15 s before SIGTERM cannot finish in the 30 s window. SIGKILL cuts it, and the client must retry the whole report. Increase the grace period above the request timeout, or move long work to a queue worker.',
        },
      ],
    },
  ],
  worked: {
    title: 'Size the grace period for checkout-api',
    problem: [
      {
        kind: 'p',
        text: 'Measurements show that a deleted pod leaves all load balancer targets within 8 s. The request timeout is 20 s. Closing the database pool takes 1 s, and flushing telemetry takes 2 s.',
      },
    ],
    steps: [
      {
        text: 'Cover the removal delay: set a `preStop` sleep of 10 s. This is 8 s plus a margin.',
        fade: 0,
      },
      {
        text: 'On SIGTERM, set the readiness state to "not ready" and call `server.close()`. No new connections arrive, because the targets are already removed.',
        fade: 1,
      },
      {
        text: 'Wait for the requests in flight. The worst case is the request timeout: 20 s.',
        fade: 1,
      },
      {
        text: 'Close the pool and flush telemetry: 1 s + 2 s = 3 s.',
        fade: 1,
      },
      {
        text: 'Add the parts: 10 + 20 + 3 = 33 s. With a margin, set `terminationGracePeriodSeconds: 45`.',
        fade: 2,
      },
      {
        text: 'Set the force-exit timer to 30 s after SIGTERM. SIGTERM arrives at 10 s, so the forced exit happens at 40 s, before SIGKILL at 45 s.',
        fade: 2,
      },
    ],
    result:
      'The pod stops with no refused connections and no cut requests. If a drain is too slow, the log shows the forced exit before the kubelet sends SIGKILL.',
  },
  failureModes: [
    {
      title: 'SIGKILL at the end of the grace period',
      symptom: 'Every deploy cuts some requests. Transactions stop in the middle, and the process writes no shutdown log line.',
      signals:
        'The pod event `Killing: Stopping container checkout-api` appears, and the pod is gone exactly 30 s later. On the node, `crictl inspect <container>` shows `"exitCode": 137`. The service log has no shutdown line.',
      fix: 'Check that PID 1 receives SIGTERM: use the exec form and an init. Then check that the drain finishes inside the grace period, and increase the period if the request timeout needs it.',
    },
    {
      title: 'Refused connections during a rollout',
      symptom: 'A short burst of 502 errors at the load balancer at each deploy, even though the process exits with code 0.',
      signals:
        'The ALB access log shows `elb_status_code 502` with `target_status_code -` and `target_processing_time -1` for the old pod IP, for example `10.0.2.45:8080`.',
      fix: 'Keep serving until the targets are removed. Add a `preStop` sleep of 5 to 15 s, or fail readiness first and wait. Then close the listening socket.',
    },
    {
      title: 'Job cut in the middle and run twice',
      symptom: 'A queue worker is stopped during a deploy. Some jobs run twice, for example a customer gets two emails or two charges.',
      signals:
        'The log shows `job=8812 attempt=1` with no `done` line, then `job=8812 attempt=2` after the visibility timeout on another worker.',
      fix: 'On SIGTERM, stop polling, finish the current job, then exit. Release jobs that you cannot finish by setting their visibility timeout to 0. Make each job idempotent.',
    },
  ],
  drill: {
    id: '02.3.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt:
      'An agent wrote this shutdown handler. The pod has `terminationGracePeriodSeconds: 30` and no `preStop` hook. The image uses the exec form `CMD`, so the process receives SIGTERM. Find the defects.',
    artifact: {
      title: 'src/server.ts',
      language: 'ts',
      lines: [
        "import { Pool } from 'pg';",
        "import { app } from './app';",
        "import { logger } from './logger';",
        '',
        'const pool = new Pool({ max: 20 });',
        'const server = app.listen(8080);',
        '',
        "process.on('SIGTERM', async () => {",
        '  setTimeout(() => process.exit(1), 25_000).unref();',
        "  logger.info('SIGTERM received, shutting down');",
        '  await pool.end();',
        '  server.close(() => {',
        "    logger.info('http server closed');",
        '    process.exit(0);',
        '  });',
        '});',
      ],
    },
    defects: [
      {
        lines: [11],
        title: 'The database pool closes before the requests in flight finish.',
        why: 'After `pool.end()`, every request that asks the pool for a connection fails with `Cannot use a pool after calling end on the pool`. A request that has charged a payment cannot write its order row.',
        fix: 'Call `pool.end()` inside the `server.close()` callback, after the last request has finished.',
      },
      {
        lines: [12],
        title: 'The listening socket closes at once, while load balancers still route to the pod.',
        why: 'SIGTERM and the target removal start at the same time. For some seconds, new connections arrive and are refused, so clients get 502 errors.',
        fix: 'Set the readiness state to "not ready", wait about 10 s, then call `server.close()`. Or add a `preStop` sleep and keep the grace period larger than the sum.',
      },
    ],
    decoys: [
      {
        lines: [9],
        why: 'The timer starts first, so it fires 25 s after SIGTERM, before SIGKILL at 30 s, even if a later step hangs. `unref()` lets the process exit earlier if the drain finishes first. This is correct.',
      },
      {
        lines: [14],
        why: 'Exit code 0 after a clean drain is correct. The orchestrator treats it as a normal stop.',
      },
    ],
    explanation:
      'The order matters: remove traffic, stop accepting, drain, release resources, exit. Each resource must stay open until the last request that uses it has finished.',
  },
  retrieval: [
    {
      id: '02.3.r1',
      type: 'order',
      exercise: 'order',
      proofs: ['a'],
      prompt: 'A web service in Kubernetes receives SIGTERM. Put the steps of a graceful shutdown in the correct order.',
      items: [
        { id: 'a', text: 'Fail the readiness check, or wait in `preStop`, until load balancers remove the instance.' },
        { id: 'b', text: 'Stop accepting new connections.' },
        { id: 'c', text: 'Finish the requests in flight and close idle keep-alive connections.' },
        { id: 'd', text: 'Close the database pool.' },
        { id: 'e', text: 'Flush logs and metrics, then exit with code 0.' },
      ],
      explanation:
        'Traffic stops first, then the socket closes, then work drains, then shared resources close. If you change the order, requests fail with refused connections or closed-pool errors.',
    },
    {
      id: '02.3.r2',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'A Dockerfile ends with `CMD node dist/server.js`. The service has a SIGTERM handler that drains requests. Assume that the shell stays as PID 1. What happens when Kubernetes deletes the pod?',
      options: [
        {
          id: 'a',
          text: 'The handler never runs. After 30 s, SIGKILL stops the process with exit code 137.',
          correct: true,
          why: 'The shell is PID 1 and does not forward SIGTERM. The service waits for traffic until SIGKILL cuts every open request.',
        },
        {
          id: 'b',
          text: 'The shell forwards SIGTERM, and the handler drains the requests.',
          correct: false,
          why: 'A shell that waits for a child does not forward SIGTERM to it. Engineers often assume this because it works in a terminal, where Ctrl-C reaches the whole process group.',
        },
        {
          id: 'c',
          text: 'The shell exits at once with code 143, and the service keeps running.',
          correct: false,
          why: 'As PID 1, the shell has no SIGTERM handler, so the kernel ignores the signal for it. The container keeps running until SIGKILL.',
        },
        {
          id: 'd',
          text: 'Kubernetes detects the shell and sends the signal to the Node.js process.',
          correct: false,
          why: 'The runtime sends the signal only to PID 1. It does not inspect the process tree.',
        },
      ],
      explanation: 'Use the exec form `CMD ["node", "dist/server.js"]`, and add an init such as tini for correct signal forwarding.',
    },
    {
      id: '02.3.r3',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['a'],
      prompt:
        'A pod has a `preStop` sleep of 5 s. The request timeout is 25 s. Closing pools and flushing telemetry takes 4 s. What is the minimum `terminationGracePeriodSeconds`, before any margin?',
      unit: 's',
      answer: 34,
      tolerance: { kind: 'abs', value: 1 },
      steps: [
        'The grace period starts when `preStop` starts, so the 5 s sleep counts.',
        'After SIGTERM, the longest request can take up to the timeout: 25 s.',
        'Cleanup adds 4 s.',
        'Minimum = 5 + 25 + 4 = 34 s. In production, add a margin, for example 45 s.',
      ],
      explanation:
        'Use the request timeout, not the p99 latency, as the worst case. A grace period that ignores the `preStop` time is the most common sizing mistake.',
    },
    {
      id: '02.3.r4',
      type: 'match',
      exercise: 'recall',
      proofs: ['e'],
      prompt: 'Match each signal to its number and usual meaning.',
      pairs: [
        { id: 'a', left: 'SIGTERM', right: '15: stop request, can be caught' },
        { id: 'b', left: 'SIGKILL', right: '9: forced stop, cannot be caught' },
        { id: 'c', left: 'SIGHUP', right: '1: reload config or reopen logs' },
        { id: 'd', left: 'SIGINT', right: '2: Ctrl-C in a terminal' },
      ],
      explanation:
        'Exit codes after a signal are 128 plus the number: 143 for SIGTERM, 137 for SIGKILL, 130 for SIGINT.',
    },
    {
      id: '02.3.r5',
      type: 'choice',
      exercise: 'recall',
      proofs: ['e'],
      prompt: 'A Node.js container exits with code 143 during a deploy. What does this tell you?',
      options: [
        {
          id: 'a',
          text: 'The default action of SIGTERM ended the process, so no shutdown handler ran.',
          correct: true,
          why: '143 is 128 + 15. Node.js installs no SIGTERM handler by default. The process ended at once, and nothing drained.',
        },
        {
          id: 'b',
          text: 'The process ran out of memory.',
          correct: false,
          why: 'An OOM kill uses SIGKILL, so the code is 137, and Kubernetes shows `OOMKilled` as the reason.',
        },
        {
          id: 'c',
          text: 'The process drained correctly and exited.',
          correct: false,
          why: 'A clean drain ends with `process.exit(0)` or a normal return, so the code is 0. Engineers often accept 143 as normal and miss that no drain happened.',
        },
        {
          id: 'd',
          text: 'The grace period ended, and the kubelet sent SIGKILL.',
          correct: false,
          why: 'SIGKILL gives 137, not 143.',
        },
      ],
      explanation: 'Read the exit code as a fact about the stop. Code 0 is a clean exit, 143 is SIGTERM with no handler, and 137 is SIGKILL.',
    },
  ],
  checklist: [
    'The image uses the exec form `CMD` or `ENTRYPOINT`, and an init forwards signals.',
    'The SIGTERM handler removes the instance from traffic before it closes the listening socket.',
    'Shared resources, such as pools and producers, close only after the last request has finished.',
    'The grace period is larger than `preStop` + request timeout + cleanup, and a force-exit timer fires before it ends.',
    'Queue workers stop polling on SIGTERM, finish or release the current job, and jobs are idempotent.',
    'The load balancer draining timer is not longer than the grace period of the instance.',
  ],
  glossary: ['signal', 'sigterm', 'sigkill', 'pid-1', 'graceful-shutdown', 'grace-period', 'readiness-probe', 'connection-draining'],
};
