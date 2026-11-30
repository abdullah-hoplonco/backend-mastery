import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'l4-load-balancing',
    term: 'L4 load balancing',
    definition:
      'Balancing at the transport layer. The balancer picks a target when a TCP connection or UDP flow starts, and sends all its bytes to that target. It cannot read HTTP.',
    aws: 'Network Load Balancer (NLB)',
    gcp: 'Passthrough Network Load Balancer',
    azure: 'Azure Load Balancer',
  },
  {
    id: 'l7-load-balancing',
    term: 'L7 load balancing',
    definition:
      'Balancing at the HTTP layer. The balancer ends the connection, reads each request, and can pick a different target for each request by host, path, or header.',
    aws: 'Application Load Balancer (ALB)',
    gcp: 'Application Load Balancer',
    azure: 'Azure Application Gateway',
  },
  {
    id: 'health-check',
    term: 'Health check',
    definition:
      'A probe that a load balancer or orchestrator sends to a target on a timer. After a set number of failures in a row, the target is marked unhealthy and gets no traffic.',
    aws: 'Target group health checks',
    gcp: 'Health checks',
    azure: 'Health probes',
  },
  {
    id: 'outlier-detection',
    term: 'Outlier detection',
    definition:
      'Passive health checking in a proxy. The proxy watches real responses and ejects a target for a time after errors, such as 5 consecutive 5xx responses.',
  },
  {
    id: 'startup-probe',
    term: 'Startup probe',
    definition:
      'A Kubernetes probe that runs first. Readiness and liveness probes start only after it succeeds, so a slow start does not cause a restart.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd05-l4-vs-l7',
    title: 'L4 and L7 balancing of one gRPC connection',
    cols: 3,
    rows: 4,
    nodes: [
      { id: 'c1', kind: 'client', label: 'gRPC caller', sub: '1 connection', col: 0, row: 0 },
      { id: 'nlb', kind: 'balancer', label: 'L4 balancer', sub: 'NLB', col: 1, row: 0 },
      { id: 'p1', kind: 'service', label: 'Pod 1', sub: 'CPU 90%', col: 2, row: 0 },
      { id: 'p2', kind: 'service', label: 'Pod 2', sub: 'CPU 5%', col: 2, row: 1 },
      { id: 'c2', kind: 'client', label: 'gRPC caller', sub: '1 connection', col: 0, row: 2 },
      { id: 'l7', kind: 'balancer', label: 'L7 proxy', sub: 'Envoy', col: 1, row: 2 },
      { id: 'p3', kind: 'service', label: 'Pod 3', sub: 'CPU 45%', col: 2, row: 2 },
      { id: 'p4', kind: 'service', label: 'Pod 4', sub: 'CPU 45%', col: 2, row: 3 },
    ],
    edges: [
      { id: 'e1', from: 'c1', to: 'nlb', kind: 'sync', label: 'all calls' },
      { id: 'e2', from: 'nlb', to: 'p1', kind: 'sync', label: 'all calls' },
      { id: 'e3', from: 'c2', to: 'l7', kind: 'sync', label: 'all calls' },
      { id: 'e4', from: 'l7', to: 'p3', kind: 'sync', label: 'calls 1, 3' },
      { id: 'e5', from: 'l7', to: 'p4', kind: 'sync', label: 'calls 2, 4' },
    ],
    groups: [
      { id: 'g4', label: 'L4: per connection', col: 0, row: 0, w: 3, h: 2 },
      { id: 'g7', label: 'L7: per request', col: 0, row: 2, w: 3, h: 2 },
    ],
    steps: [
      {
        caption: 'The caller opens one HTTP/2 connection. The L4 balancer picks Pod 1 when the connection opens.',
        active: ['g4', 'c1', 'nlb', 'e1'],
        packet: 'e1',
      },
      {
        caption: 'Every call on that connection goes to Pod 1. Pod 2 gets nothing until a new connection opens.',
        active: ['nlb', 'p1', 'p2', 'e2'],
        failed: ['p1'],
        packet: 'e2',
      },
      {
        caption: 'The L7 proxy ends the connection. It reads each call as a separate request.',
        active: ['g7', 'c2', 'l7', 'e3'],
        packet: 'e3',
      },
      {
        caption: 'The proxy picks a target for each call. The load is even across Pod 3 and Pod 4.',
        active: ['l7', 'p3', 'p4', 'e4', 'e5'],
        packet: 'e4',
      },
    ],
  },
  {
    id: 'd05-deep-health',
    title: 'A deep readiness check during a database slowdown',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'cl', kind: 'client', label: 'Clients', col: 0, row: 1 },
      { id: 'px', kind: 'balancer', label: 'Ingress proxy', col: 1, row: 1 },
      { id: 'pa', kind: 'service', label: 'Pod A', sub: 'checkout', col: 2, row: 0 },
      { id: 'pb', kind: 'service', label: 'Pod B', sub: 'checkout', col: 2, row: 1 },
      { id: 'pc', kind: 'service', label: 'Pod C', sub: 'checkout', col: 2, row: 2 },
      { id: 'db', kind: 'datastore', label: 'PostgreSQL', sub: 'p99 1.5 s', col: 3, row: 1 },
    ],
    edges: [
      { id: 'e-in', from: 'cl', to: 'px', kind: 'sync', label: 'requests' },
      { id: 'e-a', from: 'px', to: 'pa', kind: 'sync' },
      { id: 'e-b', from: 'px', to: 'pb', kind: 'sync' },
      { id: 'e-c', from: 'px', to: 'pc', kind: 'sync' },
      { id: 'd-a', from: 'pa', to: 'db', kind: 'sync', label: 'SELECT 1' },
      { id: 'd-b', from: 'pb', to: 'db', kind: 'sync' },
      { id: 'd-c', from: 'pc', to: 'db', kind: 'sync' },
    ],
    steps: [
      {
        caption: 'Normal state. The proxy spreads requests over three ready pods.',
        active: ['cl', 'px', 'pa', 'pb', 'pc', 'e-in', 'e-a', 'e-b', 'e-c'],
        packet: 'e-in',
      },
      { caption: 'A batch job saturates the database I/O. Queries take 1.5 s instead of 2 ms, but none fail.', active: ['db'], failed: ['db'] },
      {
        caption: 'Each readiness probe runs `SELECT 1` through the pool of its pod. The pool is full of slow queries, so all three probes wait longer than the 1 s probe timeout and fail together.',
        active: ['pa', 'pb', 'pc', 'db'],
        failed: ['d-a', 'd-b', 'd-c'],
      },
      {
        caption:
          'Kubernetes removes all pods from the endpoints. The proxy has no target and returns 503 for every request, including cart reads that use only Redis.',
        active: ['cl', 'px', 'e-in'],
        failed: ['e-a', 'e-b', 'e-c', 'px'],
      },
      {
        caption: 'With a shallow probe, the pods stay ready. Database routes are slow or fail at their own timeout, and all other routes keep working.',
        active: ['cl', 'px', 'pa', 'pb', 'pc', 'e-in', 'e-a', 'e-b', 'e-c'],
        failed: ['db'],
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '05.3',
  title: 'Load balancers: L4 and L7, algorithms, health checks',
  minutes: 24,
  objectives: [
    'Select L4 or L7 balancing for a workload, and find a deep health check that removes all nodes when one dependency slows.',
    'Calculate how long a load balancer sends traffic to a failed target, and how many requests fail.',
  ],
  pretest: [
    {
      id: '05.3.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'Forty client pods call a gRPC service with 10 pods through an L4 network load balancer. Each client opens one long-lived HTTP/2 connection at startup. How is the load spread?',
      options: [
        {
          id: 'a',
          text: 'Unevenly. Each connection, with all its calls, stays on one server pod for its whole life.',
          correct: true,
          why: 'The L4 balancer picks a target once per connection. Forty connections over 10 pods give a random spread, and new pods get no calls until clients reconnect.',
        },
        {
          id: 'b',
          text: 'Evenly, because the balancer uses round robin for each call.',
          correct: false,
          why: 'An L4 balancer does not see calls. It sees only the connection, so round robin applies to connections.',
        },
        {
          id: 'c',
          text: 'Evenly, because HTTP/2 opens a new stream for each call.',
          correct: false,
          why: 'Streams live inside one TCP connection. The L4 balancer cannot route single streams.',
        },
        {
          id: 'd',
          text: 'All calls go to one pod, because NLB uses source-IP affinity.',
          correct: false,
          why: 'The NLB hashes the connection tuple, which includes the source port. Different client pods usually land on different targets, but the spread is uneven.',
        },
      ],
      explanation:
        'Long-lived multiplexed connections defeat per-connection balancing. Balance per call with an L7 proxy or with client-side balancing.',
    },
    {
      id: '05.3.p2',
      type: 'numeric',
      exercise: 'recall',
      prompt:
        'An ALB target group uses the default health check: interval 30 s, unhealthy threshold 2. A target crashes right after a successful check. About how many seconds pass before the ALB marks it unhealthy?',
      unit: 's',
      answer: 60,
      tolerance: { kind: 'abs', value: 5 },
      steps: [
        'The next check comes 30 s after the crash and fails.',
        'The second failed check comes 30 s later.',
        'After 2 failures in a row the target is unhealthy: 2 × 30 s = 60 s.',
      ],
      explanation: 'Detection time is about interval × unhealthy threshold. With defaults, a dead target gets traffic for up to a minute.',
    },
    {
      id: '05.3.p3',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'The liveness probe of a service runs a query on the shared PostgreSQL database. The database is not reachable for 2 minutes. What happens to the pods?',
      options: [
        {
          id: 'a',
          text: 'The kubelet restarts every pod, again and again, until the database is back.',
          correct: true,
          why: 'All pods fail the same check at the same time. Restarts do not fix the database, and they add cold starts when it returns.',
        },
        {
          id: 'b',
          text: 'Only the pods with broken connections restart.',
          correct: false,
          why: 'The database is down for all pods, so every probe fails.',
        },
        {
          id: 'c',
          text: 'Nothing, because liveness probes only check the HTTP port.',
          correct: false,
          why: 'The probe runs whatever code the endpoint runs. Here that code queries the database.',
        },
        {
          id: 'd',
          text: 'The pods stop getting traffic, but they keep running.',
          correct: false,
          why: 'That is the effect of a failed readiness probe. A failed liveness probe restarts the container.',
        },
      ],
      explanation: 'A liveness probe must test only the process itself. A shared dependency in the probe turns one outage into a restart storm.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'The `checkout` service runs 12 pods behind an ingress proxy. At 03:10 a batch job saturates the I/O of the PostgreSQL primary. For 2 minutes, query latency rises from 2 ms to 1.5 s. No query fails.',
    },
    {
      kind: 'p',
      text: 'The readiness probe runs `SELECT 1` through the same pool as the requests, with a 1 s probe timeout. The pool is full of slow queries, so every probe waits and times out. Kubernetes removes all 12 pods from the Service endpoints. The proxy returns 503 for all requests, including cart reads that use only Redis.',
    },
    {
      kind: 'p',
      text: 'The liveness probe uses the same check, so the kubelet also restarts all 12 pods. Each pod needs about 90 seconds to start and warm its caches. A 2-minute slowdown becomes a full outage of about 4 minutes. The review asks you: what must a health check test?',
    },
  ],
  segments: [
    {
      id: '05.3.s1',
      heading: 'L4 and L7: what the balancer can see',
      blocks: [
        {
          kind: 'p',
          text: 'An {{term:l4-load-balancing|L4 load balancer}} works on TCP connections or UDP flows. It picks a target when a connection opens, and sends all bytes of that connection to the same target. It cannot read paths, headers, or status codes.',
        },
        {
          kind: 'p',
          text: 'An {{term:l7-load-balancing|L7 load balancer}} ends the HTTP connection and reads each request. It can pick a target for each request, route by host or path, retry, and add headers. It must end TLS to read the request, and it uses more CPU per request.',
        },
        { kind: 'diagram', diagramId: 'd05-l4-vs-l7', caption: 'One long-lived connection through each kind of balancer.' },
        {
          kind: 'table',
          head: ['Property', 'L4 (AWS NLB)', 'L7 (AWS ALB, Envoy, nginx)'],
          rows: [
            ['Unit of balancing', 'Connection', 'Request'],
            ['Can see', 'IP addresses, ports, protocol', 'Host, path, headers, status'],
            ['TLS', 'Pass-through, or ends TLS', 'Ends TLS'],
            ['Client IP at the target', 'Kept, for some target types', 'In `X-Forwarded-For`'],
            ['Added latency', 'Tens of microseconds', 'About 1 ms'],
            ['Good for', 'Non-HTTP protocols, millions of long connections, static IPs', 'HTTP APIs, path routing, per-call gRPC balancing'],
          ],
        },
        {
          kind: 'ask',
          question: 'Why does gRPC through an L4 balancer give uneven load?',
          answer:
            'gRPC sends all calls over one long-lived HTTP/2 connection. The L4 balancer picks a target once, when the connection opens. All calls then go to that target, and new targets get no calls until clients reconnect.',
        },
      ],
    },
    {
      id: '05.3.s2',
      heading: 'Balancing algorithms',
      blocks: [
        {
          kind: 'p',
          text: 'The algorithm picks the target for each new connection or request. Round robin is the default in many balancers, and it works when requests cost about the same. When costs differ, round robin keeps sending new requests to a busy target.',
        },
        {
          kind: 'table',
          head: ['Algorithm', 'How it picks', 'Use when'],
          rows: [
            ['Round robin', 'The next target in order', 'Requests have similar cost'],
            ['Least outstanding requests', 'The target with the fewest requests in progress', 'Request cost varies; ALB setting `least_outstanding_requests`'],
            ['Power of two choices', 'Two random targets, then the less busy one', 'Many balancer instances must not all pick the same idle target; Envoy `LEAST_REQUEST` works this way'],
            ['Consistent hash', 'A hash of a key, such as the user ID', 'Targets keep a per-key cache; a new target moves only a part of the keys'],
          ],
        },
        {
          kind: 'p',
          text: 'A new target starts with cold caches. With least-requests balancing, it looks idle and gets a burst of traffic. Slow start fixes this: it increases the share of the new target over a time window. On an ALB, slow start works with round robin, and the window is 30 to 900 seconds. Check that your balancer supports slow start with your algorithm.',
        },
      ],
    },
    {
      id: '05.3.s3',
      heading: 'Active and passive health checks',
      blocks: [
        {
          kind: 'p',
          text: 'An active {{term:health-check|health check}} sends a probe to each target on a timer. A target becomes unhealthy after a number of failed probes in a row. Passive checks, such as {{term:outlier-detection|outlier detection}} in Envoy, watch real responses and eject a target that returns errors.',
        },
        {
          kind: 'table',
          head: ['Setting', 'ALB default', 'Kubernetes probe default'],
          rows: [
            ['Interval', '30 s', '`periodSeconds: 10`'],
            ['Timeout', '5 s', '`timeoutSeconds: 1`'],
            ['Failures to mark unhealthy', '2', '`failureThreshold: 3`'],
            ['Successes to mark healthy', '5', '`successThreshold: 1`'],
          ],
        },
        {
          kind: 'p',
          text: 'Detection time is about interval × failure threshold. With ALB defaults, a dead target gets traffic for up to 60 seconds, and each of those requests fails. Passive detection reacts after a few failed requests, so use both kinds.',
        },
        {
          kind: 'ask',
          question: 'Why not set the interval to 1 s and the threshold to 1?',
          answer:
            'One slow response, such as a garbage collection pause, then removes a healthy target. Under load, many targets pause at once, and the balancer removes most of them. Fast detection must not depend on a single failure.',
        },
      ],
    },
    {
      id: '05.3.s4',
      heading: 'What a health check must test',
      blocks: [
        {
          kind: 'p',
          text: 'Kubernetes has three probes. A failed {{term:readiness-probe|readiness probe}} removes the pod from the Service endpoints. A failed {{term:liveness-probe|liveness probe}} restarts the container. A {{term:startup-probe|startup probe}} holds the other two until the application has started.',
        },
        {
          kind: 'p',
          text: 'A health check answers one question: can this instance serve requests? If the check tests a shared dependency, every instance fails at the same time. The balancer then removes all instances, and a partial outage becomes a full outage.',
        },
        { kind: 'diagram', diagramId: 'd05-deep-health', caption: 'Step through a 2-minute database slowdown with a deep readiness probe.' },
        {
          kind: 'ask',
          question: 'The dependency returns no errors. It only becomes slow. Why does the deep check still remove every pod?',
          answer:
            'A probe fails on a timeout as well as on an error. When the dependency latency becomes longer than the probe timeout, every pod fails in the same probe period. Slow dependencies are more frequent than dead ones, so a deep check fails more often than you expect.',
        },
        {
          kind: 'table',
          head: ['Probe', 'Tests', 'Must not test'],
          rows: [
            ['Liveness', 'The process responds; the event loop or threads are not stuck', 'Database, cache, other services'],
            ['Readiness', 'Startup is done, no shutdown in progress, local resources ready', 'A dependency that all pods share'],
            ['Startup', 'The initial load has finished', 'Anything that can stay down for a long time'],
          ],
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'An ALB fails open: when all targets are unhealthy, it sends traffic to all of them. Kubernetes does not fail open. When all pods fail readiness, the Service has no endpoints, and the proxy returns 503.',
        },
      ],
    },
    {
      id: '05.3.s5',
      heading: 'Remove a target without errors',
      blocks: [
        {
          kind: 'p',
          text: 'When a target leaves, the balancer must stop new requests before the process exits. Lesson 02.3 teaches the full {{term:graceful-shutdown|graceful shutdown}} sequence and the {{term:connection-draining|deregistration delay}}.',
        },
        {
          kind: 'p',
          text: 'In a balancer review, check one thing: the balancer removes the target before the process stops accepting connections. In Kubernetes, a `preStop` sleep of 5 to 10 seconds gives the proxies this time.',
        },
        {
          kind: 'ask',
          question: 'What happens if the process exits at once on SIGTERM?',
          answer:
            'Proxies that have not yet seen the endpoint removal still send requests to the pod. Those requests get connection errors, and the proxy returns 502 or 503. Every deploy then causes a small error spike.',
        },
      ],
    },
  ],
  worked: {
    title: 'How many requests fail before the balancer reacts',
    problem: [
      {
        kind: 'p',
        text: 'An ALB spreads 600 requests per second over 6 targets with round robin. At 12:00:00 one target process crashes. The port refuses connections, and the ALB returns 502 for each request that it sends there.',
      },
      {
        kind: 'p',
        text: 'The health check has interval 10 s, timeout 5 s, and unhealthy threshold 3. Calculate the worst-case number of failed requests. Then compare two changes.',
      },
    ],
    steps: [
      { text: 'Traffic to the failed target: 600 / 6 = 100 requests per second.', fade: 0 },
      {
        text: 'Detection time: a refused connection fails the check at once, so the timeout does not matter. Worst case, the crash comes right after a good check: 3 × 10 s = 30 s.',
        fade: 1,
      },
      { text: 'Failed requests: 100 rps × 30 s = 3,000 requests get 502.', fade: 1 },
      {
        text: 'Change A: interval 5 s and threshold 2 gives 10 s and about 1,000 failed requests. The cost is more probe traffic and more false removals during short pauses.',
        fade: 2,
      },
      {
        text: 'Change B: add passive detection, such as Envoy outlier detection with 5 consecutive errors. At 100 rps, the target is ejected after about 5 failed requests.',
        fade: 2,
      },
      { text: 'Decision: keep active checks to bring targets back, and add passive detection to remove them fast.', fade: 0 },
    ],
    result: 'With the given settings, about 3,000 requests fail. Passive detection decreases this to a few requests.',
  },
  failureModes: [
    {
      title: 'Deep health checks remove all targets',
      symptom: 'A short database slowdown or failover becomes a full outage. Routes that do not use the database fail, too.',
      signals:
        'The ingress controller logs `Service "shop/checkout" does not have any active Endpoint.` All pods report `Readiness probe failed: ... context deadline exceeded` in the same probe period. The 503 rate goes to 100%, then drops in steps as pods return.',
      fix: 'Test only local state in readiness and liveness. Handle dependency failures in the request path with timeouts and fast errors. Alert on dependency health separately.',
    },
    {
      title: 'Liveness probes restart pods under load',
      symptom: 'At peak traffic, pods restart one after another. Each restart moves load to the other pods, and they restart too.',
      signals:
        'Kubelet events show `Liveness probe failed: Get "http://10.42.3.17:8080/healthz": context deadline exceeded (Client.Timeout exceeded while awaiting headers)`. Restart counts rise on many pods. Event-loop lag rises before each restart.',
      fix: 'Give liveness a timeout of a few seconds and a failure threshold of 3 or more. Serve the probe without a queue behind normal requests. Never test dependencies in liveness.',
    },
    {
      title: 'Uneven load with long-lived connections',
      symptom: 'One gRPC server pod is at 90% CPU and the others are at 10%. New pods from a scale-out get no traffic.',
      signals:
        'The request rate per pod shows a few pods with most of the traffic. The number of open connections per pod is small and stable. The balancer in front is L4.',
      fix: 'Use an L7 proxy that balances each call, or client-side balancing over the pod list. As a partial fix, set a maximum connection age on the server, so clients reconnect and spread again.',
    },
  ],
  drill: {
    id: '05.3.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt: 'An agent wrote this Kubernetes config for the `checkout` service. Mark the lines with defects.',
    artifact: {
      title: 'checkout/deploy.yaml',
      language: 'yaml',
      lines: [
        '# checkout/deploy.yaml (agent output)',
        'apiVersion: apps/v1',
        'kind: Deployment',
        'metadata:',
        '  name: checkout',
        'spec:',
        '  replicas: 8',
        '  selector:',
        '    matchLabels: { app: checkout }',
        '  template:',
        '    metadata:',
        '      labels: { app: checkout }',
        '    spec:',
        '      containers:',
        '        - name: checkout',
        '          image: registry.shop.example/checkout:1.42.0',
        '          ports:',
        '            - containerPort: 8080',
        '            - containerPort: 50051',
        '          startupProbe:',
        '            httpGet: { path: /health/startup, port: 8080 }',
        '            periodSeconds: 5',
        '            failureThreshold: 24',
        '          readinessProbe:',
        '            httpGet: { path: /health/ready, port: 8080 }   # SELECT 1 on Postgres, GET payments /ping',
        '            periodSeconds: 5',
        '            timeoutSeconds: 1',
        '            failureThreshold: 2',
        '          livenessProbe:',
        '            httpGet: { path: /health/live, port: 8080 }    # process only',
        '            periodSeconds: 10',
        '            timeoutSeconds: 1',
        '            failureThreshold: 1',
        '---',
        '# 40 cart pods call this API. Each cart pod opens one gRPC channel at startup.',
        'apiVersion: v1',
        'kind: Service',
        'metadata:',
        '  name: checkout-grpc',
        '  annotations:',
        '    service.beta.kubernetes.io/aws-load-balancer-type: "nlb"',
        '    service.beta.kubernetes.io/aws-load-balancer-internal: "true"',
        'spec:',
        '  type: LoadBalancer',
        '  selector: { app: checkout }',
        '  ports:',
        '    - port: 50051',
        '      targetPort: 50051',
      ],
    },
    defects: [
      {
        lines: [25, 27],
        title: 'The readiness probe tests shared dependencies with a 1 s timeout',
        why: 'When Postgres or the payments API slows past 1 s, all 8 pods fail readiness in the same 10 s. Kubernetes removes every endpoint, and routes that need neither dependency also get 503.',
        fix: 'Test only local state in readiness: startup done, no shutdown in progress. Handle a slow dependency in the request path with its own timeout and a fast error.',
      },
      {
        lines: [32, 33],
        title: 'One slow probe response restarts the pod',
        why: 'A timeout of 1 s with a failure threshold of 1 kills a pod after a single GC pause or a short CPU spike. Under peak load this starts a restart cascade.',
        fix: 'Use `timeoutSeconds: 3` or more and `failureThreshold: 3` or more for liveness.',
      },
      {
        lines: [41],
        title: 'An L4 balancer for long-lived gRPC channels',
        why: 'Each of the 40 cart pods keeps one connection, and the NLB balances connections only. A few checkout pods get most calls, and new pods from a scale-out get none.',
        fix: 'Use an L7 proxy that balances each call, such as Envoy or an ALB with a gRPC target group. Or use a headless Service with client-side balancing.',
      },
    ],
    decoys: [
      {
        lines: [22, 23],
        why: 'The startup probe allows 5 s × 24 = 120 s for a slow start. Liveness and readiness wait until it passes, so this is correct.',
      },
      {
        lines: [30],
        why: 'A liveness endpoint that proves only that the process responds is correct. It cannot fail because of a dependency.',
      },
    ],
    explanation:
      'The probe defects are invisible in a quiet test cluster. They fail only when a dependency slows or the load peaks. The NLB defect shows only as uneven CPU, which teams often misread as a code problem.',
  },
  retrieval: [
    {
      id: '05.3.r1',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c'],
      justify: true,
      prompt:
        'Forty internal callers send gRPC calls to a service with 12 pods. Call cost varies from 2 ms to 400 ms. The team autoscales the service at peak. Which balancing design do you choose?',
      options: [
        {
          id: 'a',
          text: 'An L7 proxy, such as Envoy, that balances each call with least requests.',
          correct: true,
          why: 'Per-call balancing spreads load across all pods, including new ones. Least requests handles the large variation in call cost.',
        },
        {
          id: 'b',
          text: 'An internal NLB with round robin.',
          correct: false,
          why: 'The NLB balances connections. With long-lived channels the load stays uneven, and autoscaled pods get almost no calls.',
        },
        {
          id: 'c',
          text: 'An internal NLB, plus a maximum connection age of 30 s on the server.',
          correct: false,
          why: 'This decreases the imbalance but does not remove it. Each reconnect adds a TLS handshake, and the spread is still per connection, not per call.',
        },
        {
          id: 'd',
          text: 'DNS round robin over all pod IP addresses.',
          correct: false,
          why: 'Callers resolve once and keep the connection. DNS caching and long-lived channels give the same imbalance as L4.',
        },
      ],
      explanation:
        'Choose L7 or client-side balancing for multiplexed, long-lived protocols. Keep L4 for non-HTTP traffic, static IPs, or very high connection counts.',
    },
    {
      id: '05.3.r2',
      type: 'choice',
      exercise: 'recall',
      proofs: ['a'],
      prompt: 'All targets in an ALB target group fail their health checks at the same time. What does the ALB do?',
      options: [
        {
          id: 'a',
          text: 'It sends traffic to all targets, as if they were healthy.',
          correct: true,
          why: 'The ALB fails open. It assumes that the health check is wrong when every target fails it.',
        },
        {
          id: 'b',
          text: 'It returns 503 for every request.',
          correct: false,
          why: 'The ALB returns 503 when the group has no registered targets. With registered but unhealthy targets, it fails open.',
        },
        {
          id: 'c',
          text: 'It sends traffic only to the target that failed last.',
          correct: false,
          why: 'No balancer works this way. The ALB treats all targets the same when all fail.',
        },
        {
          id: 'd',
          text: 'It drains connections and closes the listener.',
          correct: false,
          why: 'A listener stays open whatever the target health is.',
        },
      ],
      explanation:
        'Fail-open protects against a bad health check. Kubernetes Services do not fail open, so a shared-dependency readiness check removes every pod.',
    },
    {
      id: '05.3.r3',
      type: 'match',
      exercise: 'recall',
      proofs: ['a'],
      prompt: 'Match each workload to the balancing algorithm that fits it best.',
      pairs: [
        { id: 'a', left: 'Stateless requests of similar cost', right: 'Round robin' },
        { id: 'b', left: 'Request cost varies from 5 ms to 2 s', right: 'Least outstanding requests' },
        { id: 'c', left: 'Each target keeps a large per-user cache', right: 'Consistent hash on the user ID' },
        { id: 'd', left: 'Many proxy instances pick targets at the same time and must not all pick the same idle target', right: 'Power of two random choices' },
      ],
      explanation:
        'Pick the algorithm from the cost profile and the state on the targets. Least requests and power of two choices react to load. Two random choices also stop many proxies from sending a burst to the same idle target. Consistent hash keeps affinity.',
    },
    {
      id: '05.3.r4',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d', 'a'],
      prompt:
        'A balancer spreads 1,200 requests per second over 8 targets. The health check interval is 15 s, and the unhealthy threshold is 2. One target crashes, and connections to it are refused. Estimate the worst-case number of failed requests.',
      unit: 'requests',
      answer: 4500,
      tolerance: { kind: 'ratio', factor: 1.5 },
      steps: [
        'Rate per target: 1,200 / 8 = 150 rps.',
        'Worst-case detection: 2 × 15 s = 30 s.',
        'Failed requests: 150 × 30 = 4,500.',
      ],
      explanation:
        'Rate per target × detection time gives the error budget that a health check setting costs. Passive detection decreases it by orders of magnitude.',
    },
    {
      id: '05.3.r5',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'A pod gets SIGTERM during a deploy. Kubernetes removes the pod from the Service endpoints at the same time. What must the process do?',
      options: [
        {
          id: 'a',
          text: 'Keep accepting requests for a few seconds. Then stop accepting new connections, finish the in-flight requests, and exit.',
          correct: true,
          why: 'Proxies see the endpoint removal a few seconds late. The short wait catches their last requests, and the drain finishes the open work inside the grace period.',
        },
        {
          id: 'b',
          text: 'Exit at once.',
          correct: false,
          why: 'Proxies that have not seen the removal still send requests to the pod. Those requests and all in-flight requests fail with 502 or 503.',
        },
        {
          id: 'c',
          text: 'Close the listening socket at once, then finish the in-flight requests.',
          correct: false,
          why: 'The in-flight requests finish, but late requests from slow proxies get connection refused. Every deploy then causes a small 502 spike.',
        },
        {
          id: 'd',
          text: 'Nothing. Kubernetes waits for in-flight requests before it sends SIGTERM.',
          correct: false,
          why: 'Kubernetes sends SIGTERM and removes the endpoint at the same time. It does not know about in-flight requests.',
        },
      ],
      explanation:
        'Graceful shutdown is: wait for the proxies, stop accepting, drain, then exit. The order prevents 502 spikes on every deploy.',
    },
  ],
  checklist: [
    'Long-lived connections, such as gRPC, HTTP/2, and WebSocket, go through an L7 balancer or client-side balancing.',
    'Liveness tests only the process itself. It never calls the database, a cache, or another service.',
    'Readiness does not fail on a dependency that all pods share.',
    'Liveness allows normal pauses: a timeout of a few seconds and a failure threshold of 3 or more.',
    'Detection time × rate per target gives an error count that the team accepts.',
    'Shutdown waits a few seconds for the proxies to see the endpoint removal, then drains inside the deregistration delay and the grace period.',
  ],
  glossary: [
    'l4-load-balancing',
    'l7-load-balancing',
    'health-check',
    'outlier-detection',
    'startup-probe',
  ],
};
