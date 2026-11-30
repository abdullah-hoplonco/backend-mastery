import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'probe-period',
    term: 'Probe period',
    definition: 'The `periodSeconds` field of a probe: the time between two checks. The default is 10 seconds.',
  },
  {
    id: 'probe-timeout',
    term: 'Probe timeout',
    definition:
      'The `timeoutSeconds` field of a probe: how long the kubelet waits for an answer. The default is 1 second. A slower answer counts as a failure.',
  },
  {
    id: 'probe-failure-threshold',
    term: 'Probe failure threshold',
    definition:
      'The `failureThreshold` field of a probe: the number of failures in a row before the kubelet acts. The default is 3. For a startup probe, threshold × period is the maximum start time.',
  },
  {
    id: 'restart-storm',
    term: 'Restart storm',
    definition:
      'Many containers restart at the same time from one shared cause, such as a liveness probe that checks a slow dependency. The restarts drop in-flight requests and add connection load.',
  },
  {
    id: 'crashloopbackoff',
    term: 'CrashLoopBackOff',
    definition:
      'A container state: the container exited again and again, and the kubelet now waits before the next start. The name says that the container restarts. `Last State` and the previous logs say why.',
  },
  {
    id: 'restart-backoff',
    term: 'Restart backoff',
    definition:
      'The wait of the kubelet between container restarts: 10 s, 20 s, 40 s, and so on, up to 5 minutes by default. The wait resets after the container runs for 10 minutes.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd22-3-probe-actions',
    title: 'Three probes, three actions',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'kl', kind: 'process', label: 'kubelet', sub: 'on the node', col: 0, row: 1 },
      { id: 'st', kind: 'service', label: '/started', col: 1, row: 0 },
      { id: 'rd', kind: 'service', label: '/ready', col: 1, row: 1 },
      { id: 'lv', kind: 'service', label: '/live', col: 1, row: 2 },
      { id: 'o1', kind: 'note', label: 'others wait', sub: 'until it passes', col: 2, row: 0 },
      { id: 'o2', kind: 'note', label: 'leave endpoints', sub: 'no restart', col: 2, row: 1 },
      { id: 'o3', kind: 'note', label: 'restart', sub: 'container killed', col: 2, row: 2 },
    ],
    edges: [
      { id: 'e1', from: 'kl', to: 'st', kind: 'sync', label: 'startup' },
      { id: 'e2', from: 'kl', to: 'rd', kind: 'sync', label: 'readiness' },
      { id: 'e3', from: 'kl', to: 'lv', kind: 'sync', label: 'liveness' },
      { id: 'f1', from: 'st', to: 'o1', kind: 'link', label: 'on fail' },
      { id: 'f2', from: 'rd', to: 'o2', kind: 'link', label: 'on fail' },
      { id: 'f3', from: 'lv', to: 'o3', kind: 'link', label: 'on fail' },
    ],
    groups: [{ id: 'g-c', label: 'container ledger-api', col: 1, row: 0, w: 1, h: 3 }],
  },
  {
    id: 'd22-3-probe-timeline',
    title: 'Probe order for a slow start',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'c0', kind: 'process', label: 'container', sub: 't = 0 s', col: 0, row: 0 },
      { id: 'sp', kind: 'note', label: 'startup probe', sub: 'fails 12 times', col: 1, row: 0 },
      { id: 'rp', kind: 'note', label: 'readiness', sub: 'passes at 125 s', col: 2, row: 0 },
      { id: 'lp', kind: 'note', label: 'liveness', sub: 'every 10 s', col: 3, row: 0 },
      { id: 'svc', kind: 'balancer', label: 'Service', sub: 'endpoints', col: 2, row: 1 },
    ],
    edges: [
      { id: 'e1', from: 'c0', to: 'sp', kind: 'link' },
      { id: 'e2', from: 'sp', to: 'rp', kind: 'link', label: 'pass' },
      { id: 'e3', from: 'rp', to: 'svc', kind: 'async', label: 'add endpoint' },
      { id: 'e4', from: 'rp', to: 'lp', kind: 'link' },
    ],
    steps: [
      {
        caption: 'The container starts and loads its cache. Only the startup probe runs. Liveness and readiness wait.',
        active: ['c0', 'sp', 'e1'],
      },
      {
        caption: 'The startup probe fails 12 times in 120 s, which is inside its budget of 15 × 10 s. At 120 s it passes.',
        active: ['sp', 'e2'],
        packet: 'e2',
      },
      {
        caption: 'Readiness starts and passes at 125 s. The Pod becomes Ready and enters the Service endpoints.',
        active: ['rp', 'svc', 'e3'],
        packet: 'e3',
      },
      {
        caption: 'Liveness runs every 10 s for the rest of the Pod life. Readiness also keeps running and can remove the Pod later.',
        active: ['lp', 'rp', 'e4'],
      },
    ],
  },
  {
    id: 'd22-3-liveness-cascade',
    title: 'A liveness probe that checks the database',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'db', kind: 'datastore', label: 'PostgreSQL', sub: 'queries 1.5 s', col: 1, row: 0 },
      { id: 'kl', kind: 'process', label: 'kubelet', sub: 'timeout 1 s', col: 0, row: 1 },
      { id: 'pods', kind: 'process', label: 'ledger-api x12', sub: '/health: SELECT 1', col: 1, row: 1 },
      { id: 'new', kind: 'process', label: 'restarted x12', sub: '20 conns each', col: 2, row: 2 },
    ],
    edges: [
      { id: 'e1', from: 'kl', to: 'pods', kind: 'sync', label: 'GET /health' },
      { id: 'e2', from: 'pods', to: 'db', kind: 'sync', label: 'SELECT 1' },
      { id: 'e3', from: 'kl', to: 'new', kind: 'sync', label: 'restart' },
      { id: 'e4', from: 'new', to: 'db', kind: 'sync', label: 'connect x240' },
    ],
    steps: [
      {
        caption: 'At 09:40 the database slows down, and each query takes about 1.5 s. Nothing is broken in the API process itself.',
        active: ['db'],
        failed: ['db'],
      },
      {
        caption: 'Every `/health` call waits for `SELECT 1`. All 12 liveness probes time out after 1 s, at about the same time.',
        active: ['kl', 'pods', 'e1', 'e2'],
        failed: ['e1'],
        packet: 'e1',
      },
      {
        caption: 'After 3 failures, the kubelet kills and restarts all 12 containers. In-flight requests fail.',
        active: ['kl', 'new', 'e3'],
        packet: 'e3',
      },
      {
        caption: 'Each new container opens 20 connections: 240 new connections reach the slow database. The extra load keeps it slow, and the loop repeats.',
        active: ['new', 'db', 'e4'],
        failed: ['db'],
        packet: 'e4',
      },
    ],
  },
  {
    id: 'd22-3-probe-under-load',
    title: 'A short liveness timeout under load',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'kl', kind: 'process', label: 'kubelet', sub: 'timeout 1 s', col: 0, row: 0 },
      { id: 'pa', kind: 'process', label: 'Pod A', sub: 'loop blocked 1.4 s', col: 1, row: 0 },
      { id: 'pb', kind: 'process', label: 'Pod B', sub: 'gets the load', col: 1, row: 1 },
      { id: 'svc', kind: 'balancer', label: 'Service', col: 2, row: 0 },
    ],
    edges: [
      { id: 'e1', from: 'kl', to: 'pa', kind: 'sync', label: 'liveness' },
      { id: 'e2', from: 'svc', to: 'pa', kind: 'sync', label: 'requests' },
      { id: 'e3', from: 'svc', to: 'pb', kind: 'async', label: 'load moves' },
    ],
    steps: [
      {
        caption: 'Pod A is the busiest Pod. A GC pause and a large JSON parse block its event loop for 1.4 s, so it cannot answer the probe in 1 s.',
        active: ['kl', 'pa', 'e1'],
        failed: ['e1'],
        packet: 'e1',
      },
      {
        caption: 'After 3 failures the kubelet restarts Pod A. Its requests fail, and its share of the load moves to Pod B.',
        active: ['svc', 'pa', 'pb', 'e3'],
        failed: ['pa'],
        packet: 'e3',
      },
      {
        caption: 'Pod B is now the busiest Pod, and it blocks too. Under load, a tight liveness timeout restarts the Pods one after another.',
        active: ['pb', 'svc'],
        failed: ['pb'],
      },
    ],
  },
  {
    id: 'd22-3-backoff',
    title: 'Restart backoff in CrashLoopBackOff',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'r1', kind: 'process', label: 'start 1', sub: 'exit 1', col: 0, row: 0 },
      { id: 'r2', kind: 'process', label: 'start 2', sub: 'exit 1', col: 1, row: 0 },
      { id: 'r3', kind: 'process', label: 'start 3', sub: 'exit 1', col: 2, row: 0 },
      { id: 'r4', kind: 'process', label: 'start 4', sub: 'exit 1', col: 2, row: 1 },
      { id: 'r5', kind: 'process', label: 'start 7', sub: 'then every 5m', col: 1, row: 1 },
    ],
    edges: [
      { id: 'e1', from: 'r1', to: 'r2', kind: 'link', label: 'wait 10s' },
      { id: 'e2', from: 'r2', to: 'r3', kind: 'link', label: 'wait 20s' },
      { id: 'e3', from: 'r3', to: 'r4', kind: 'link', label: 'wait 40s' },
      { id: 'e4', from: 'r4', to: 'r5', kind: 'link', label: '80s, 160s, 5m' },
    ],
  },
];

export const lesson: Lesson = {
  id: '22.3',
  title: 'Probes: liveness, readiness, startup',
  minutes: 22,
  objectives: [
    'Find a probe defect that causes a restart loop or traffic to an unready Pod.',
    'Predict what happens to all replicas when a liveness probe checks a shared dependency and that dependency slows down.',
    'Write a probe spec for a service with a slow start.',
  ],
  pretest: [
    {
      id: '22.3.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'The liveness probe of 12 Pods calls `/health`, which runs `SELECT 1` on PostgreSQL. The probe timeout is 1 s. The database slows down, and each query, `SELECT 1` included, takes about 1.5 s. What happens?',
      options: [
        {
          id: 'a',
          text: 'All 12 containers restart within about 30 s, and the restarts add new connections to the slow database.',
          correct: true,
          why: 'The probes fail on every Pod at the same time, because they share the cause. Each restart reconnects, so the database gets more load.',
        },
        {
          id: 'b',
          text: 'The Pods leave the Service endpoints, but keep running.',
          correct: false,
          why: 'That is what a readiness failure does. A liveness failure kills the container.',
        },
        {
          id: 'c',
          text: 'Nothing happens, because the API process is healthy.',
          correct: false,
          why: 'The kubelet sees only the probe result. It cannot tell a slow database from a hung process.',
        },
        {
          id: 'd',
          text: 'Only the Pods with the slowest queries restart, so the load spreads.',
          correct: false,
          why: 'All Pods query the same slow database, so they all fail. A shared dependency makes the failures correlated.',
        },
      ],
      explanation: 'A liveness probe that checks a shared dependency turns one slow dependency into a restart of every replica.',
    },
    {
      id: '22.3.p2',
      type: 'choice',
      exercise: 'recall',
      prompt: 'The readiness probe of one Pod fails 3 times in a row. What does Kubernetes do?',
      options: [
        {
          id: 'a',
          text: 'It marks the endpoint of the Pod as not ready, so the Pod gets no new traffic. The container keeps running.',
          correct: true,
          why: 'Readiness controls traffic only. When the probe passes again, the endpoint becomes ready again.',
        },
        {
          id: 'b',
          text: 'It restarts the container.',
          correct: false,
          why: 'Only a liveness failure, or a startup failure, restarts the container.',
        },
        {
          id: 'c',
          text: 'It deletes the Pod and the ReplicaSet makes a new one.',
          correct: false,
          why: 'No probe deletes a Pod. Probes act on the container or on the endpoint.',
        },
      ],
      explanation: 'Readiness removes traffic, liveness restarts, startup holds the other two until the start ends.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: '`ledger-api` has 12 Pods. Its liveness probe calls `/health`, and `/health` runs `SELECT 1` on PostgreSQL. The probe timeout is 1 second.',
    },
    {
      kind: 'p',
      text: 'At 09:40 a vacuum slows the database, and each query takes about 1.5 s. Within 40 seconds, the kubelet restarts all 12 containers. Each restart opens 20 new database connections. The API is down for 11 minutes, although the database never stopped.',
    },
  ],
  segments: [
    {
      id: '22.3.s1',
      heading: 'Three probes, three actions',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:liveness-probe|liveness probe}} failure makes the kubelet kill and restart the container. A {{term:readiness-probe|readiness probe}} failure removes the Pod from the Service endpoints, but the container keeps running. A {{term:startup-probe|startup probe}} holds the other two probes until it passes.',
        },
        { kind: 'diagram', diagramId: 'd22-3-probe-actions', caption: 'Each probe has one action on failure.' },
        {
          kind: 'p',
          text: 'Readiness and liveness run for the full life of the Pod, not only at start. Probe types are `httpGet`, `tcpSocket`, `exec`, and `grpc`. A `tcpSocket` probe proves only that the port accepts connections.',
        },
      ],
    },
    {
      id: '22.3.s2',
      heading: 'Timing defaults and the time to act',
      blocks: [
        {
          kind: 'table',
          head: ['Field', 'Default', 'Effect'],
          rows: [
            ['`periodSeconds`', '10', 'Time between checks'],
            ['`timeoutSeconds`', '1', 'A slower answer is a failure'],
            ['`failureThreshold`', '3', 'Failures in a row before the action'],
            ['`initialDelaySeconds`', '0', 'Wait before the first check'],
          ],
        },
        {
          kind: 'p',
          text: 'With the defaults, a liveness restart comes about 20–30 seconds after the first failure. A startup probe allows {{term:probe-failure-threshold|failureThreshold}} × {{term:probe-period|periodSeconds}} for the start, for example 30 × 10 = 300 s. A slow start with only a liveness probe and a short delay gives a restart before the app is ready.',
        },
        { kind: 'diagram', diagramId: 'd22-3-probe-timeline', caption: 'Step through a start that takes 120 seconds.' },
        {
          kind: 'ask',
          question: 'Why not set `initialDelaySeconds: 120` on liveness instead of a startup probe?',
          answer:
            'A fixed delay is wrong in both directions. A fast start waits 120 s with no liveness check, and a start that takes 130 s still gets killed. A startup probe ends as soon as the app is up, and its budget covers the worst case.',
        },
      ],
    },
    {
      id: '22.3.s3',
      heading: 'Liveness must check only the process',
      blocks: [
        {
          kind: 'p',
          text: 'A liveness probe can call a database, a cache, or another service. Then one slow dependency restarts every replica at the same time: a {{term:restart-storm|restart storm}}. The restarts drop in-flight requests and open new connections, so the load on the slow dependency grows.',
        },
        { kind: 'diagram', diagramId: 'd22-3-liveness-cascade', caption: 'Step through the 09:40 incident.' },
        {
          kind: 'p',
          text: 'This loop is a short version of a metastable failure (26.7): the reaction to the problem keeps the problem alive. Readiness can include a dependency check only when one Pod can fail it alone. If all Pods fail readiness, the Service has zero endpoints (05.3).',
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'Do not stop a restart storm by more restarts. Change the liveness probe first, so that it no longer depends on the slow system.',
        },
      ],
    },
    {
      id: '22.3.s4',
      heading: 'Event loop and probe timeouts',
      blocks: [
        {
          kind: 'p',
          text: 'A Node.js Pod with a blocked event loop (01.5) cannot answer the probe within a {{term:probe-timeout|probe timeout}} of 1 second. Under high load, liveness then restarts the busiest Pods, and their load moves to the other Pods.',
        },
        { kind: 'diagram', diagramId: 'd22-3-probe-under-load', caption: 'Step through one restart under load.' },
        {
          kind: 'p',
          text: 'Set the liveness timeout and threshold longer than the worst normal pause of the runtime, such as a GC pause. Readiness can be faster and tighter, because a readiness failure does not restart anything.',
        },
      ],
    },
    {
      id: '22.3.s5',
      heading: 'CrashLoopBackOff',
      blocks: [
        {
          kind: 'p',
          text: 'After each restart, the kubelet waits longer before the next start. This {{term:restart-backoff|restart backoff}} grows from 10 s to 20 s, 40 s, and up to 5 minutes. The wait resets after the container runs for 10 minutes.',
        },
        { kind: 'diagram', diagramId: 'd22-3-backoff', caption: 'The wait between starts doubles up to 5 minutes.' },
        {
          kind: 'p',
          text: 'The state name {{term:crashloopbackoff|CrashLoopBackOff}} says that the container restarts. It does not say why. Read `Last State`, the exit code, the events, and `kubectl logs --previous`.',
        },
        {
          kind: 'ask',
          question: 'A container shows `CrashLoopBackOff` with `Last State: Terminated, Exit Code: 143` about 30 s after each start. The app log ends at "loading cache". What is the cause?',
          answer:
            'Exit code 143 is SIGTERM, so the kubelet stopped the container, not a crash. The liveness probe killed it during a slow start. Add a startup probe sized for the worst start time.',
        },
      ],
    },
  ],
  worked: {
    title: 'Write the probe set for ledger-api',
    problem: [
      {
        kind: 'p',
        text: '`ledger-api` needs 40–90 s to load its account cache at start. It depends on PostgreSQL. Under peak load it has GC pauses of up to 1 s. Write the three probes and the acceptance checks.',
      },
    ],
    steps: [
      {
        text: 'List what each probe must prove. Startup: the start is done. Readiness: the Pod can serve now. Liveness: the process is not stuck.',
        fade: 0,
      },
      {
        text: 'Startup probe on `/started`, `periodSeconds: 10`, `failureThreshold: 15`. The budget is 150 s, above the 90 s worst case.',
        fade: 0,
      },
      {
        text: 'Readiness on `/ready`: it checks local state only, such as "cache loaded" and "not shutting down". `periodSeconds: 5`, `timeoutSeconds: 2`.',
        fade: 1,
      },
      {
        text: 'Liveness on `/live`: it checks only that the process can answer, with no network call. `timeoutSeconds: 5`, `failureThreshold: 3`, so a 1 s GC pause never fails it.',
        fade: 1,
      },
      {
        text: 'Predict a 2-minute database slowdown: no restarts. Requests that need the database fail fast with a 503 from the app, and the Pods stay in the endpoints.',
        fade: 2,
      },
      {
        text: 'Write two acceptance checks: "a 2-minute database stop gives zero container restarts" and "a cold Pod gets no traffic before the cache loads".',
        fade: 2,
      },
    ],
    result:
      'Three endpoints with three meanings. Only the startup budget depends on the start time, and no probe depends on the database. The acceptance checks prove both properties in a test.',
  },
  failureModes: [
    {
      title: 'Restart storm from a dependency',
      symptom: 'All Pods of a service restart within one minute. The API is down although its dependency is only slow.',
      signals:
        '`kube_pod_container_status_restarts_total` rises on all Pods in the same minute. Events show `Liveness probe failed: Get "http://10.0.3.14:8080/health": context deadline exceeded (Client.Timeout exceeded while awaiting headers)`. The database connection count spikes after each wave.',
      fix: 'Remove dependencies from liveness and raise its timeout. Stop the cascade by a probe change, not by more restarts.',
    },
    {
      title: 'Restart loop at start',
      symptom: 'New Pods never become Ready after a deploy, and the rollout stalls.',
      signals:
        'Pod state `CrashLoopBackOff`. Event `Container ledger-api failed liveness probe, will be restarted`. `Last State: Terminated, Exit Code: 143` (137 if the app ignores SIGTERM) about 30 s after each start. The app log ends at "loading cache".',
      fix: 'Add a startup probe whose `failureThreshold × periodSeconds` covers the worst start time.',
    },
    {
      title: 'Errors at each deploy',
      symptom: 'Clients get 502 errors for 20–40 seconds after each new Pod starts.',
      signals:
        'The spec has no readiness probe, so the Pod is Ready when the process starts. ALB `HTTPCode_ELB_502_Count` rises at each rollout step. App logs show requests before "cache loaded".',
      fix: 'Add a readiness probe that passes only when the app can serve.',
    },
  ],
  drill: {
    id: '22.3.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt:
      'An agent added health checks to `ledger-api`. The service needs 40–90 s to start and has GC pauses of up to 1 s under peak load. Mark the lines with defects.',
    artifact: {
      title: 'ledger-api/src/health.ts and k8s/ledger-api.yaml (agent output)',
      language: 'text',
      lines: [
        '// ledger-api/src/health.ts',
        "app.get('/health', async (_req, res) => {",
        '  try {',
        "    await pg.query('SELECT 1');",
        '    await redis.ping();',
        "    res.status(200).send('ok');",
        '  } catch (err) {',
        "    res.status(503).send('dependency down');",
        '  }',
        '});',
        '',
        '# k8s/ledger-api.yaml (excerpt)',
        'containers:',
        '  - name: api',
        '    image: 123456789012.dkr.ecr.us-east-1.amazonaws.com/ledger-api@sha256:7c2d9e41',
        '    ports: [{ name: http, containerPort: 8080 }]',
        '    readinessProbe:',
        '      httpGet: { path: /health, port: http }',
        '      periodSeconds: 5',
        '      failureThreshold: 2',
        '    livenessProbe:',
        '      httpGet: { path: /health, port: http }',
        '      initialDelaySeconds: 10',
        '      periodSeconds: 10',
        '      timeoutSeconds: 1',
        '      failureThreshold: 3',
      ],
    },
    defects: [
      {
        lines: [4, 5, 18, 22],
        title: 'Both probes depend on PostgreSQL and Redis',
        why: 'When the database or Redis slows down, liveness fails on all 12 Pods at once and restarts them, which adds connection load. Readiness fails on all Pods too, so the Service has zero endpoints and every request gets a 503.',
        fix: 'Give liveness its own `/live` endpoint with no dependency. Make `/ready` check local state, and let the request handlers report dependency errors.',
      },
      {
        lines: [23],
        title: 'No startup probe for a 40–90 s start',
        why: 'Liveness starts at 10 s and kills the container after 3 failures, at about 30 s. The cache load never ends, and the Pod stays in a restart loop.',
        fix: 'Add a startup probe with `periodSeconds: 10` and `failureThreshold: 15` (150 s budget), and remove `initialDelaySeconds`.',
      },
      {
        lines: [25],
        title: 'Liveness timeout of 1 s with 1 s GC pauses',
        why: 'Under peak load, GC pauses of up to 1 s come often, and the probe also waits behind queued requests. Three checks in a row then miss the 1 s timeout, and the busiest Pods restart. Their load moves to the other Pods, which then fail too.',
        fix: 'Set the liveness `timeoutSeconds` to 5, longer than the worst normal pause.',
      },
    ],
    decoys: [
      {
        lines: [19, 20],
        why: 'A readiness probe with `periodSeconds: 5` and `failureThreshold: 2` reacts in about 10 s. This is correct, because readiness only removes traffic and restarts nothing.',
      },
    ],
    explanation:
      'The defects add up. A slow database makes every Pod fail both probes. Each restart then starts a cache load that liveness kills again, and GC pauses make the restarts more likely under load.',
  },
  retrieval: [
    {
      id: '22.3.r1',
      type: 'drill',
      exercise: 'drill',
      proofs: ['e', 'a'],
      prompt: 'Failure drill. `invoice-api` returns errors to all clients at 14:05. Use the evidence to find the cause and the first action.',
      steps: [
        {
          id: 's1',
          situation: [
            {
              kind: 'metric',
              chart: {
                title: 'invoice-api: container restarts per minute (sum of 10 Pods) and database connections',
                unit: 'count',
                x: ['14:00', '14:02', '14:04', '14:06', '14:08', '14:10'],
                series: [
                  { label: 'restarts per minute', points: [0, 0, 10, 0, 10, 10] },
                  { label: 'open DB connections', points: [210, 205, 420, 180, 410, 430] },
                ],
              },
            },
            {
              kind: 'metric',
              chart: {
                title: 'PostgreSQL query latency, median',
                unit: 'ms',
                x: ['14:00', '14:02', '14:04', '14:06', '14:08', '14:10'],
                series: [{ label: 'median', points: [40, 1300, 1600, 900, 1700, 1800] }],
              },
            },
          ],
          prompt: 'What does the evidence show?',
          options: [
            {
              id: 'a',
              text: 'All 10 Pods restart in the same minutes, right after the database slows down. Each wave doubles the connection count.',
              correct: true,
              why: 'Restarts on every Pod at once point to a shared cause. They follow the database latency, and each wave adds connections to it.',
            },
            {
              id: 'b',
              text: 'A memory leak: the Pods restart one by one as they reach their limit.',
              correct: false,
              why: 'A leak gives restarts spread over time, one Pod after another. Here all 10 restart in the same minute.',
            },
            {
              id: 'c',
              text: 'A bad release that crashes at start.',
              correct: false,
              why: 'A crash at start gives a restart loop with backoff on new Pods. These Pods ran normally until the database slowed.',
            },
            {
              id: 'd',
              text: 'The database is down.',
              correct: false,
              why: 'Queries still return, with a median of 1.3–1.8 s. The database is slow, not down.',
            },
          ],
        },
        {
          id: 's2',
          situation: [
            {
              kind: 'artifact',
              artifact: {
                title: 'kubectl get events -n billing --field-selector involvedObject.name=invoice-api-5b7c9d6f8-x2kqp',
                language: 'log',
                lines: [
                  'LAST SEEN   TYPE      REASON      OBJECT                              MESSAGE',
                  '2m10s       Warning   Unhealthy   pod/invoice-api-5b7c9d6f8-x2kqp     Liveness probe failed: Get "http://10.0.4.17:8080/healthz": context deadline exceeded (Client.Timeout exceeded while awaiting headers)',
                  '1m50s       Normal    Killing     pod/invoice-api-5b7c9d6f8-x2kqp     Container api failed liveness probe, will be restarted',
                  '1m49s       Normal    Pulled      pod/invoice-api-5b7c9d6f8-x2kqp     Container image "123456789012.dkr.ecr.us-east-1.amazonaws.com/invoice-api@sha256:3a9f0c2e" already present on machine',
                ],
              },
            },
            {
              kind: 'artifact',
              artifact: {
                title: 'invoice-api/src/healthz.ts',
                language: 'ts',
                lines: [
                  "app.get('/healthz', async (_req, res) => {",
                  "  await db.query('SELECT 1'); // probe: timeoutSeconds 1, failureThreshold 3",
                  "  res.send('ok');",
                  '});',
                ],
              },
            },
          ],
          prompt: 'What do you do first?',
          options: [
            {
              id: 'a',
              text: 'Patch the liveness probe to a path with no database call, and raise its timeout. Then work on the database latency.',
              correct: true,
              why: 'The probe change stops the restart loop in one rollout, and the connection waves stop. The API then serves at the speed of the slow database instead of not at all.',
            },
            {
              id: 'b',
              text: 'Delete all `invoice-api` Pods so that they start clean.',
              correct: false,
              why: 'This is one more restart wave: 10 new Pods open new connections to the slow database, and the same probe kills them again.',
            },
            {
              id: 'c',
              text: 'Scale `invoice-api` from 10 to 30 Pods.',
              correct: false,
              why: 'Each new Pod opens more connections and runs the same probe. The database gets more load, and the new Pods restart too.',
            },
            {
              id: 'd',
              text: 'Restart the database to clear the slow queries.',
              correct: false,
              why: 'A database restart turns a slow dependency into a down dependency, and every client reconnects when it returns. It also does not fix the probe.',
            },
          ],
        },
        {
          id: 's3',
          situation: [
            {
              kind: 'metric',
              chart: {
                title: 'After the probe patch at 14:12',
                unit: 'count',
                x: ['14:10', '14:12', '14:14', '14:16', '14:18', '14:20'],
                series: [
                  { label: 'restarts per minute', points: [10, 10, 0, 0, 0, 0] },
                  { label: 'open DB connections', points: [430, 400, 220, 205, 200, 200] },
                  { label: 'DB query median (ms)', points: [1800, 1700, 600, 120, 45, 42] },
                ],
              },
            },
          ],
          prompt: 'Which statement is correct?',
          options: [
            {
              id: 'a',
              text: 'The restarts were part of the cause. Without the connection waves, the database recovered by itself.',
              correct: true,
              why: 'The latency fell to normal after the waves stopped. The extra load from the restarts kept the database slow: a metastable loop.',
            },
            {
              id: 'b',
              text: 'The database recovered by chance at the same time, so the probe change had no effect.',
              correct: false,
              why: 'The connection count and the latency fall in the same minutes as the restarts stop. While the waves continued, the latency did not recover.',
            },
            {
              id: 'c',
              text: 'The incident is over and needs no follow-up.',
              correct: false,
              why: 'The original slowdown still needs a cause, and the other services may have the same probe pattern. Record both as action items.',
            },
          ],
        },
      ],
      debrief: [
        'Restarts on every Pod in the same minute point to a shared cause, not to a bug in one Pod.',
        'The liveness probe turned a slow database into an outage and fed the slowdown with connection waves.',
        'The first action changed the probe. Deleting or adding Pods would have added one more wave.',
        'After the impact stops, find the cause of the first slowdown, and check all services for liveness probes with dependencies.',
      ],
      explanation:
        'A liveness probe must not depend on a shared system. When it does, fix the probe first, because every restart makes the dependency slower.',
    },
    {
      id: '22.3.r2',
      type: 'written',
      exercise: 'spec',
      proofs: ['c'],
      prompt:
        'Write the probe spec for `invoice-api`. It needs 60–150 s to start (it warms a template cache), depends on PostgreSQL and S3, and has GC pauses of up to 800 ms. State each probe, its endpoint, its timing, and two acceptance checks.',
      modelAnswer: [
        'Startup: `GET /started`, `periodSeconds: 10`, `failureThreshold: 20` (200 s budget, above the 150 s worst case).',
        'Readiness: `GET /ready`, true when the cache is loaded and the app is not shutting down. No PostgreSQL or S3 call. `periodSeconds: 5`, `timeoutSeconds: 2`, `failureThreshold: 2`.',
        'Liveness: `GET /live`, answers from the process with no I/O. `timeoutSeconds: 5`, `periodSeconds: 10`, `failureThreshold: 3`.',
        'Dependency errors go to the request handlers: they return 503 fast, with a timeout on each call.',
        'Check 1: a 3-minute PostgreSQL stop in staging gives zero container restarts.',
        'Check 2: a new Pod gets no request before its log line "cache loaded".',
      ],
      rubric: [
        { id: 'r1', text: 'A startup probe whose threshold × period is longer than 150 s.' },
        { id: 'r2', text: 'Liveness has no dependency call, and its timeout is longer than 800 ms.' },
        { id: 'r3', text: 'Readiness checks local state, not PostgreSQL or S3 on every Pod.' },
        { id: 'r4', text: 'One acceptance check proves zero restarts during a dependency outage.' },
        { id: 'r5', text: 'One acceptance check proves no traffic before the start completes.' },
      ],
      passCount: 4,
      explanation:
        'A probe spec states what each probe proves and checks it with a test. The numbers come from the measured start time and the worst normal pause.',
    },
    {
      id: '22.3.r3',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'All 8 Pods of `catalog-api` have a readiness probe that runs `redis.ping()`. Liveness checks only the process. Redis is down for 2 minutes. What do clients of the ALB see?',
      options: [
        {
          id: 'a',
          text: '503 for every request for about 2 minutes, also for requests that do not need Redis.',
          correct: true,
          why: 'All 8 Pods fail readiness at once, so the Service has zero ready endpoints, and the target group has no healthy target.',
        },
        {
          id: 'b',
          text: 'Errors only for requests that need Redis. The others succeed.',
          correct: false,
          why: 'That would be the result with readiness on local state only. Here the Pods leave the endpoints, so no request reaches them.',
        },
        {
          id: 'c',
          text: 'A restart storm, because the probes fail.',
          correct: false,
          why: 'Readiness failures never restart a container. Only liveness and startup failures do.',
        },
        {
          id: 'd',
          text: 'No effect, because Kubernetes keeps at least one endpoint ready.',
          correct: false,
          why: 'Kubernetes has no such rule. When every Pod fails readiness, the endpoint list has no ready entry.',
        },
      ],
      explanation:
        'A shared dependency in readiness fails all Pods together. Keep readiness local, and let the handlers degrade when the dependency fails.',
    },
    {
      id: '22.3.r4',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'A container hangs at 10:00:00. Its liveness probe uses the defaults: `periodSeconds: 10`, `timeoutSeconds: 1`, `failureThreshold: 3`. When does the kubelet kill it?',
      options: [
        {
          id: 'a',
          text: 'About 20–30 s after the hang, after the third failed check.',
          correct: true,
          why: 'The first failed check comes within 10 s. Two more checks, 10 s apart, reach the threshold.',
        },
        {
          id: 'b',
          text: 'After 1 s, at the first timeout.',
          correct: false,
          why: 'One failure is not enough. The threshold is 3 failures in a row.',
        },
        {
          id: 'c',
          text: 'After 3 s: three timeouts of 1 s.',
          correct: false,
          why: 'The checks are 10 s apart, not back to back.',
        },
        {
          id: 'd',
          text: 'After 5 minutes, at the maximum backoff.',
          correct: false,
          why: 'The backoff is the wait between restarts, not the time to detect a hang.',
        },
      ],
      explanation: 'Time to act ≈ period × (threshold − 1) plus the time to the first check. Compare it with the worst normal pause before you tighten it.',
    },
    {
      id: '22.3.r5',
      type: 'choice',
      exercise: 'recall',
      proofs: ['e'],
      prompt: 'A Pod shows `CrashLoopBackOff`. Which evidence gives the reason for the restarts?',
      options: [
        {
          id: 'a',
          text: '`Last State` with its reason and exit code, the Pod events, and `kubectl logs --previous`.',
          correct: true,
          why: 'These show how the last container ended and what it logged before it ended. The current container has not run long enough to show it.',
        },
        {
          id: 'b',
          text: 'The state name itself: CrashLoopBackOff means the app crashed.',
          correct: false,
          why: 'The name says only that the container restarts with a backoff. The cause can be a crash, an OOM kill, or a liveness kill.',
        },
        {
          id: 'c',
          text: '`kubectl logs` of the current container.',
          correct: false,
          why: 'During the backoff the current container is not running, or it started a few seconds ago. The logs of the crashed one need `--previous`.',
        },
        {
          id: 'd',
          text: 'The node CPU graph.',
          correct: false,
          why: 'Node CPU rarely explains a restart loop of one container. Start with the container evidence.',
        },
      ],
      explanation: 'Read the evidence of the previous container. The state name is only the symptom.',
    },
  ],
  checklist: [
    'Liveness checks only the process, with no network dependency.',
    'A startup probe exists, and `failureThreshold × periodSeconds` is longer than the worst start time.',
    'Readiness fails during start and during shutdown.',
    'The design says what happens to readiness on all Pods when one shared dependency fails.',
    'The liveness timeout is longer than the worst normal pause of the runtime.',
  ],
  glossary: ['probe-period', 'probe-timeout', 'probe-failure-threshold', 'restart-storm', 'crashloopbackoff', 'restart-backoff'],
};
