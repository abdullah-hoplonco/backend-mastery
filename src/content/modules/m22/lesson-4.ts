import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'rolling-update',
    term: 'Rolling update',
    definition:
      'The default Deployment strategy. It makes a new ReplicaSet and moves Pods from the old one to the new one in steps, inside the limits of maxSurge and maxUnavailable.',
    aws: 'ECS rolling deployment (minimumHealthyPercent, maximumPercent)',
  },
  {
    id: 'max-surge',
    term: 'maxSurge',
    definition:
      'The number of extra Pods above the desired count that a rolling update can make. A percentage rounds up. The default is 25%.',
  },
  {
    id: 'max-unavailable',
    term: 'maxUnavailable',
    definition:
      'The number of Pods under the desired count that can be not available during a rolling update. A percentage rounds down. The default is 25%.',
  },
  {
    id: 'min-ready-seconds',
    term: 'minReadySeconds',
    definition:
      'The time that a new Pod must stay Ready before the Deployment counts it as available and goes to the next step. The default is 0.',
  },
  {
    id: 'progress-deadline',
    term: 'Progress deadline',
    definition:
      'The `progressDeadlineSeconds` of a Deployment, 600 s by default. With no progress in that time, the Deployment reports `ProgressDeadlineExceeded`. It does not roll back by itself.',
  },
  {
    id: 'pod-terminating',
    term: 'Terminating (Pod)',
    definition:
      'The state of a Pod after a delete request and before its containers stop. The endpoint becomes not ready, the preStop hook runs, and then the container gets SIGTERM.',
  },
  {
    id: 'prestop-hook',
    term: 'preStop hook',
    definition:
      'A container lifecycle hook that the kubelet runs before it sends SIGTERM. A short `sleep` action lets the endpoint removal reach every load balancer first. Its time counts inside the grace period.',
  },
  {
    id: 'pod-readiness-gate',
    term: 'Pod readiness gate',
    definition:
      'An extra condition that a Pod needs before it is Ready. The AWS Load Balancer Controller adds one that passes only when the ALB reports the new target healthy. A rollout then waits for the load balancer.',
  },
  {
    id: 'voluntary-disruption',
    term: 'Voluntary disruption',
    definition:
      'A Pod removal that an operator or a controller starts through the Eviction API: a node drain, a cluster upgrade, or a node autoscaler consolidation. A node crash is involuntary.',
  },
  {
    id: 'pod-disruption-budget',
    term: 'PodDisruptionBudget (PDB)',
    definition:
      'An object that limits how many Pods of a set can be down at the same time from voluntary disruptions, with `minAvailable` or `maxUnavailable`. It does not limit rollouts or crashes.',
  },
  {
    id: 'eviction-api',
    term: 'Eviction API',
    definition:
      'The API that a drain uses to remove a Pod. It checks the PodDisruptionBudgets first, and answers `429 Too Many Requests` when an eviction would break a budget.',
  },
  {
    id: 'node-drain',
    term: 'Node drain',
    definition:
      'Marks a node unschedulable and evicts its Pods through the Eviction API, so that the node can be upgraded or removed. `kubectl drain`, managed node group upgrades, and Karpenter use it.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd22-4-rolling',
    title: 'One rolling update with maxSurge 2 and maxUnavailable 0',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'dep', kind: 'note', label: 'Deployment', sub: 'replicas: 8', col: 0, row: 0 },
      { id: 'rs1', kind: 'note', label: 'ReplicaSet v1', sub: '8 → 6 → … → 0', col: 1, row: 0 },
      { id: 'rs2', kind: 'note', label: 'ReplicaSet v2', sub: '0 → 2 → … → 8', col: 1, row: 1 },
      { id: 'o1', kind: 'process', label: 'v1 Pod', col: 2, row: 0 },
      { id: 'o2', kind: 'process', label: 'v1 Pod', col: 3, row: 0 },
      { id: 'n1', kind: 'process', label: 'v2 Pod', col: 2, row: 1 },
      { id: 'n2', kind: 'process', label: 'v2 Pod', col: 3, row: 1 },
    ],
    edges: [
      { id: 'a1', from: 'dep', to: 'rs1', kind: 'link', label: 'owns' },
      { id: 'a2', from: 'dep', to: 'rs2', kind: 'link', label: 'owns' },
      { id: 'a3', from: 'rs1', to: 'o1', kind: 'link' },
      { id: 'a4', from: 'rs1', to: 'o2', kind: 'link' },
      { id: 'a5', from: 'rs2', to: 'n1', kind: 'link' },
      { id: 'a6', from: 'rs2', to: 'n2', kind: 'link' },
    ],
    steps: [
      { caption: 'ReplicaSet v1 has 8 Ready Pods. A new image in the Pod template makes ReplicaSet v2 with 0 Pods.', active: ['dep', 'rs1', 'o1', 'o2'] },
      {
        caption: 'v2 surges 2 Pods. The total is 10, the maximum with `maxSurge: 2`. No v1 Pod stops yet, because `maxUnavailable` is 0.',
        active: ['rs2', 'n1', 'n2', 'a5', 'a6'],
      },
      {
        caption: 'When the 2 new Pods are available, v1 scales down by 2. Those Pods start their termination sequence.',
        active: ['rs1', 'o1', 'o2'],
        failed: ['o1', 'o2'],
      },
      {
        caption: 'The steps repeat until v2 has 8 Pods. v1 stays with 0 Pods, so `kubectl rollout undo` can scale it up again.',
        active: ['rs2', 'n1', 'n2', 'rs1'],
      },
    ],
  },
  {
    id: 'd22-4-termination',
    title: 'Two paths start at the same time when a Pod is deleted',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'api', kind: 'service', label: 'API server', sub: 'Pod Terminating', col: 0, row: 1 },
      { id: 'eps', kind: 'note', label: 'EndpointSlice', sub: 'ready: false', col: 1, row: 0 },
      { id: 'lb', kind: 'balancer', label: 'ALB, kube-proxy', sub: 'update in seconds', col: 2, row: 0 },
      { id: 'kl', kind: 'process', label: 'kubelet', col: 1, row: 2 },
      { id: 'pod', kind: 'process', label: 'Pod', sub: 'orders-api', col: 3, row: 1 },
    ],
    edges: [
      { id: 'e1', from: 'api', to: 'eps', kind: 'async', label: 'endpoint' },
      { id: 'e2', from: 'eps', to: 'lb', kind: 'async', label: 'deregister' },
      { id: 'e3', from: 'api', to: 'kl', kind: 'async', label: 'stop Pod' },
      { id: 'e4', from: 'kl', to: 'pod', kind: 'sync', label: 'SIGTERM' },
      { id: 'e5', from: 'lb', to: 'pod', kind: 'sync', label: 'new request' },
    ],
    steps: [
      { caption: 'A rollout deletes the Pod. The API server marks it Terminating.', active: ['api'] },
      {
        caption: 'Two paths start at the same time. The endpoint becomes not ready, and the kubelet starts to stop the Pod.',
        active: ['api', 'eps', 'kl', 'e1', 'e3'],
        packet: 'e1',
      },
      {
        caption: 'With no preStop hook, the kubelet sends SIGTERM at once. The app closes its listener within milliseconds.',
        active: ['kl', 'pod', 'e4'],
        packet: 'e4',
      },
      {
        caption: 'The ALB and kube-proxy on other nodes learn about the change some seconds later. Until then they send new requests to the closed listener: 502.',
        active: ['lb', 'pod', 'e5'],
        failed: ['e5'],
        packet: 'e5',
      },
      {
        caption: 'With a `preStop` sleep of 10 s, the deregistration reaches the load balancers first. SIGTERM comes after no new request arrives.',
        active: ['eps', 'lb', 'e2', 'kl', 'pod', 'e4'],
        packet: 'e2',
      },
      {
        caption: 'When `terminationGracePeriodSeconds` ends, the kubelet sends SIGKILL. Work that is still running is lost.',
        active: ['kl', 'pod'],
        failed: ['pod'],
      },
    ],
  },
  {
    id: 'd22-4-drain-budget',
    title: 'The grace period must hold the whole shutdown',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 't1', kind: 'note', label: 'preStop sleep', sub: '10 s', col: 0, row: 0 },
      { id: 't2', kind: 'note', label: 'drain requests', sub: 'up to 20 s', col: 1, row: 0 },
      { id: 't3', kind: 'note', label: 'margin', sub: '15 s', col: 2, row: 0 },
      { id: 't4', kind: 'note', label: 'SIGKILL', sub: 't = 45 s', col: 3, row: 0 },
      { id: 'alb', kind: 'balancer', label: 'ALB target group', sub: 'dereg delay 30 s', col: 0, row: 1 },
    ],
    edges: [
      { id: 'b1', from: 't1', to: 't2', kind: 'link', label: 'SIGTERM' },
      { id: 'b2', from: 't2', to: 't3', kind: 'link' },
      { id: 'b3', from: 't3', to: 't4', kind: 'link', label: 'grace ends' },
      { id: 'b4', from: 'alb', to: 't1', kind: 'async', label: 'deregister' },
    ],
    groups: [{ id: 'g-grace', label: 'grace period 45 s', col: 0, row: 0, w: 3, h: 1 }],
  },
  {
    id: 'd22-4-pdb',
    title: 'A drain asks the Eviction API, and the PDB answers',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'dr', kind: 'client', label: 'kubectl drain', sub: 'or Karpenter', col: 0, row: 0 },
      { id: 'ev', kind: 'service', label: 'Eviction API', col: 1, row: 0 },
      { id: 'pdb', kind: 'note', label: 'PDB', sub: 'allowed: 1 or 0', col: 2, row: 1 },
      { id: 'pod', kind: 'process', label: 'Pod', sub: 'chat-gateway', col: 3, row: 0 },
    ],
    edges: [
      { id: 'p1', from: 'dr', to: 'ev', kind: 'sync', label: 'evict Pod' },
      { id: 'p2', from: 'ev', to: 'pdb', kind: 'sync', label: 'check' },
      { id: 'p3', from: 'ev', to: 'pod', kind: 'sync', label: 'delete' },
      { id: 'p4', from: 'ev', to: 'dr', kind: 'reply', label: '429 blocked', labelSide: 'b' },
    ],
    steps: [
      { caption: 'The drain asks the Eviction API to evict one Pod.', active: ['dr', 'ev', 'p1'], packet: 'p1' },
      {
        caption: 'The API checks every PDB that selects the Pod. With 1 allowed disruption, it deletes the Pod, and the normal termination sequence runs.',
        active: ['ev', 'pdb', 'pod', 'p2', 'p3'],
        packet: 'p3',
      },
      {
        caption: 'With 0 allowed disruptions, it answers 429. The drain retries every 5 seconds, and the node upgrade waits until a person acts.',
        active: ['ev', 'pdb', 'dr', 'p4'],
        failed: ['p4'],
        packet: 'p4',
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '22.4',
  title: 'Rolling updates, disruption budgets, termination',
  minutes: 25,
  objectives: [
    'Order the Pod termination sequence, and predict the reconnect load when a rolling deploy closes long-lived connections.',
    'Find a PodDisruptionBudget that blocks node drains, or a Deployment with no protection from voluntary disruption.',
    'Select `maxSurge`, `maxUnavailable`, and a grace period for a service from its connection type and its drain time.',
  ],
  pretest: [
    {
      id: '22.4.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'An HTTP service behind an ALB has no `preStop` hook. On SIGTERM it closes its listener and exits at once. What do clients see during a rolling deploy?',
      options: [
        {
          id: 'a',
          text: 'A few 502 errors at each step, for requests that reach a Pod after its listener closed.',
          correct: true,
          why: 'SIGTERM and the endpoint removal start at the same time. The load balancer still sends requests for some seconds, and the closed port refuses them.',
        },
        {
          id: 'b',
          text: 'No errors, because Kubernetes removes the Pod from the Service before it sends SIGTERM.',
          correct: false,
          why: 'This is the common belief. The two actions run in parallel, and the load balancers learn about the change later.',
        },
        {
          id: 'c',
          text: 'Errors only if the grace period is shorter than 30 s.',
          correct: false,
          why: 'The app exits at once, so the grace period is never used. The errors come from requests after the exit.',
        },
      ],
      explanation: 'Endpoint removal and SIGTERM race. A short `preStop` sleep makes the removal win.',
    },
    {
      id: '22.4.p2',
      type: 'choice',
      exercise: 'predict',
      prompt: 'A Deployment has 6 replicas. Its PDB has `minAvailable: 6`. An operator drains one node that runs one of the Pods. What happens?',
      options: [
        {
          id: 'a',
          text: 'The drain blocks. Each eviction gets a 429, because 0 disruptions are allowed.',
          correct: true,
          why: 'Any eviction would leave 5 Pods, under the minimum of 6. The budget never allows a voluntary eviction.',
        },
        {
          id: 'b',
          text: 'The Deployment first makes a new Pod on another node, then the drain evicts the old one.',
          correct: false,
          why: 'A Deployment does not surge for an eviction. Only a rollout surges.',
        },
        {
          id: 'c',
          text: 'The drain ignores the PDB after the grace period.',
          correct: false,
          why: '`kubectl drain` retries until its own timeout. It does not skip the budget unless someone deletes the Pod directly.',
        },
      ],
      explanation: 'A PDB that allows zero disruptions blocks every node upgrade. Each budget must allow at least one.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: '`chat-gateway` has 40 Pods. Each Pod holds about 5,000 WebSocket connections. A rolling deploy uses the defaults, 25% surge and 25% unavailable, so each step ends 10 Pods at the same time.',
    },
    {
      kind: 'p',
      text: '50,000 clients reconnect within 3 seconds. TLS handshakes push CPU to 100% on the remaining Pods, and the p99 connect time goes from 80 ms to 9 s. Separately, 0.5% of HTTP requests to `orders-api` fail with 502 during every deploy.',
    },
  ],
  segments: [
    {
      id: '22.4.s1',
      heading: 'Rolling update mechanics',
      blocks: [
        {
          kind: 'p',
          text: 'A change to the Pod template starts a {{term:rolling-update|rolling update}}. The {{term:max-surge|maxSurge}} field is the number of extra Pods above the desired count, rounded up. The {{term:max-unavailable|maxUnavailable}} field is the number of Pods that can be not available, rounded down. Both default to 25%.',
        },
        { kind: 'diagram', diagramId: 'd22-4-rolling', caption: 'Step through a rollout of 8 Pods.' },
        {
          kind: 'p',
          text: '{{term:min-ready-seconds|minReadySeconds}} keeps a new Pod "not yet available" for a time after it becomes Ready. With no progress for the {{term:progress-deadline|progress deadline}} (600 s), the Deployment reports failure. It does not roll back by itself: the pipeline must do it.',
        },
      ],
    },
    {
      id: '22.4.s2',
      heading: 'The termination sequence',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'The API server marks the Pod {{term:pod-terminating|Terminating}}.',
            'At the same time, the EndpointSlice marks the endpoint not ready, and the kubelet runs the {{term:prestop-hook|preStop hook}}.',
            'After the hook, the kubelet sends SIGTERM to PID 1 of each container (02.3).',
            'When the {{term:grace-period|grace period}} ends (default 30 s, the hook included), the kubelet sends SIGKILL.',
          ],
        },
        { kind: 'diagram', diagramId: 'd22-4-termination', caption: 'Step through the race between the two paths.' },
        {
          kind: 'p',
          text: 'The endpoint removal reaches kube-proxy and the ALB later than SIGTERM reaches the app. A short `preStop` sleep closes the gap. Kubernetes 1.30 and later turn on the native `sleep` action by default, so the image needs no `sleep` binary.',
        },
        {
          kind: 'ask',
          question: 'After SIGTERM, should the app stop accepting connections at once?',
          answer:
            'No. After the preStop sleep, few new requests arrive, but some can still come. The app should finish in-flight requests, answer new ones with `Connection: close`, close idle keep-alive connections, and exit when the work ends.',
        },
      ],
    },
    {
      id: '22.4.s3',
      heading: 'The load balancer must agree',
      blocks: [
        {
          kind: 'p',
          text: 'With ALB target type `ip`, a removed target stays in the draining state for the {{term:connection-draining|deregistration delay}}, 300 s by default. New requests do not go to a draining target. The grace period must cover the `preStop` sleep plus the drain time. The drain time must be longer than the slowest normal request.',
        },
        { kind: 'diagram', diagramId: 'd22-4-drain-budget', caption: 'A budget for an HTTP service whose slowest normal request is 20 s.' },
        {
          kind: 'p',
          text: 'Set the deregistration delay near the real drain time, for example with `alb.ingress.kubernetes.io/target-group-attributes: deregistration_delay.timeout_seconds=30`. A {{term:pod-readiness-gate|Pod readiness gate}} makes the rollout wait until the ALB reports the new target healthy, so the old Pods do not stop first.',
        },
      ],
    },
    {
      id: '22.4.s4',
      heading: 'Long-lived connections',
      blocks: [
        {
          kind: 'p',
          text: 'HTTP requests drain in seconds. WebSocket and gRPC streams do not end by themselves. So each rollout step closes all connections of its Pods at once. Those clients reconnect at the same time: a {{term:reconnect-storm|reconnect storm}} (08.5).',
        },
        {
          kind: 'metric',
          chart: {
            title: 'chat-gateway reconnects per second during one rollout',
            unit: 'reconnects/s',
            x: ['0:00', '0:30', '1:00', '1:30', '2:00', '2:30', '3:00', '3:30'],
            series: [
              { label: 'defaults: 10 Pods per step', points: [16700, 300, 16500, 200, 16800, 250, 16600, 100] },
              { label: 'maxSurge 2, close over 60 s', points: [170, 165, 170, 172, 168, 170, 166, 171] },
            ],
          },
        },
        {
          kind: 'p',
          text: 'A smaller `maxSurge` and `maxUnavailable: 0` make smaller reconnect waves but a longer rollout. Spread the close of the connections over time inside the grace period. Require jitter in the client reconnect, so that the clients of one Pod do not arrive together.',
        },
        {
          kind: 'ask',
          question: 'Why does a reconnect wave hurt the Pods that stay up, not only the new ones?',
          answer:
            'The clients of the stopped Pods reconnect to every ready Pod. Each reconnect costs a TCP and TLS handshake and an authentication call. CPU on the remaining Pods jumps while they also serve their own clients.',
        },
      ],
    },
    {
      id: '22.4.s5',
      heading: 'Voluntary disruption and PodDisruptionBudgets',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:pod-disruption-budget|PodDisruptionBudget}} limits {{term:voluntary-disruption|voluntary disruptions}} through the {{term:eviction-api|Eviction API}}: a {{term:node-drain|node drain}}, a cluster upgrade, or a Karpenter or Cluster Autoscaler consolidation. It does not limit a rollout, which uses `maxUnavailable`. It does not limit a node crash.',
        },
        { kind: 'diagram', diagramId: 'd22-4-pdb', caption: 'Step through one eviction with and without allowed disruptions.' },
        {
          kind: 'notice',
          level: 'caution',
          text: 'A PDB with `maxUnavailable: 0`, or with `minAvailable` equal to the replica count, blocks every drain. Cluster upgrades then stall until a person deletes Pods by hand, which skips the budget completely.',
        },
      ],
    },
  ],
  worked: {
    title: 'Make the chat-gateway rollout safe',
    problem: [
      {
        kind: 'p',
        text: '`chat-gateway` has 40 Pods with about 5,000 WebSocket connections each: 200,000 in total. The normal reconnect rate is about 50 per second. Each Pod can take about 500 new TLS connections per second next to its normal load.',
      },
    ],
    steps: [
      {
        text: 'Find the wave at the defaults: 25% of 40 is 10 Pods per step. 10 × 5,000 = 50,000 reconnects in about 3 s, about 17,000 per second.',
        fade: 2,
      },
      {
        text: 'Compare: the normal rate is 50 per second, and the 30 remaining Pods can take about 15,000 per second. The wave is larger than the capacity.',
        fade: 0,
      },
      {
        text: 'Set `maxSurge: 2` and `maxUnavailable: 0`. One step now closes 2 Pods: 10,000 connections.',
        fade: 1,
      },
      {
        text: 'Spread the close over 60 s in the shutdown handler: about 170 reconnects per second. Set the grace period to 90 s and `minReadySeconds: 60`, so that the next step starts after the spread ends.',
        fade: 2,
      },
      {
        text: 'Require client reconnect with full jitter and a backoff, so that a client failure does not make a second wave.',
        fade: 0,
      },
      {
        text: 'Add a PDB with `maxUnavailable: 10%` for node drains. It allows 4 Pods down at once and never blocks an upgrade.',
        fade: 1,
      },
      {
        text: 'State the cost: 20 steps of about 90 s each. The rollout takes about 30 minutes instead of about 2 minutes.',
        fade: 0,
      },
    ],
    result:
      'The peak reconnect rate falls from about 17,000 to about 170 per second. The price is a 30-minute rollout. Write that price into the design, so that nobody "speeds up" the deploy later.',
  },
  failureModes: [
    {
      title: '502 errors at every deploy',
      symptom: 'About 0.5% of requests fail with 502 during each rollout, and never between rollouts.',
      signals:
        'ALB `HTTPCode_ELB_502_Count` rises only at rollout steps. App logs show `SIGTERM received`, then `server closed`, and the ALB access log still shows requests to that Pod IP for 5–10 s, with `target_status_code` `-`.',
      fix: 'Add a `preStop` sleep of 5–15 s. Keep serving after SIGTERM until in-flight requests end. Make the grace period longer than the sleep plus the drain.',
    },
    {
      title: 'Node drain stuck',
      symptom: 'A cluster upgrade stalls for hours on one node.',
      signals:
        '`kubectl drain` repeats `error when evicting pods/"chat-gateway-7d9f8c6b5-k2x4p" -n chat (will retry after 5s): Cannot evict pod as it would violate the pod\'s disruption budget.` `kubectl get pdb` shows `ALLOWED DISRUPTIONS: 0`.',
      fix: 'Allow at least one disruption, and run enough replicas. Set `unhealthyPodEvictionPolicy: AlwaysAllow` so that Pods that are not Ready do not block drains.',
    },
    {
      title: 'Reconnect storm',
      symptom: 'Users of a WebSocket service lose their session at each deploy, and many cannot reconnect for minutes.',
      signals:
        'The connection rate spikes at each rollout step. CPU reaches 100% on the remaining Pods, and the p99 connect time rises from 80 ms to 9 s. Client logs show reconnects at the same second.',
      fix: 'Use smaller rollout steps, spread the close over time, and require client jitter.',
    },
  ],
  drill: {
    id: '22.4.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt:
      'An agent changed the rollout and shutdown settings of two services. `orders-api` is an HTTP API behind an ALB (slowest normal request 8 s). `chat-gateway` holds 5,000 WebSocket connections per Pod. Mark the lines with defects.',
    artifact: {
      title: 'k8s/rollout.yaml and orders-api/src/main.ts (agent output)',
      language: 'text',
      lines: [
        '# k8s/rollout.yaml (excerpt: selectors and Pod labels not shown)',
        'apiVersion: apps/v1',
        'kind: Deployment',
        'metadata: { name: orders-api, namespace: shop }',
        'spec:',
        '  replicas: 12',
        '  strategy:',
        '    type: RollingUpdate',
        '    rollingUpdate: { maxSurge: 25%, maxUnavailable: 0 }',
        '  template:',
        '    spec:',
        '      terminationGracePeriodSeconds: 30',
        '      containers:',
        '        - name: api',
        '          image: 123456789012.dkr.ecr.us-east-1.amazonaws.com/orders-api@sha256:1f8e2a90',
        '---',
        'apiVersion: apps/v1',
        'kind: Deployment',
        'metadata: { name: chat-gateway, namespace: chat }',
        'spec:',
        '  replicas: 40',
        '  strategy:',
        '    type: RollingUpdate',
        '    rollingUpdate: { maxSurge: 25%, maxUnavailable: 25% }   # Kubernetes defaults',
        '  template:',
        '    spec:',
        '      terminationGracePeriodSeconds: 30',
        '      containers:',
        '        - name: gateway',
        '          image: 123456789012.dkr.ecr.us-east-1.amazonaws.com/chat-gateway@sha256:6b0d4c17',
        '          env:',
        '            - { name: DRAIN_TIMEOUT_MS, value: "120000" }   # wait up to 120 s for clients to leave',
        '          lifecycle:',
        '            preStop: { sleep: { seconds: 10 } }',
        '---',
        'apiVersion: policy/v1',
        'kind: PodDisruptionBudget',
        'metadata: { name: chat-gateway, namespace: chat }',
        'spec:',
        '  minAvailable: 40',
        '  selector: { matchLabels: { app: chat-gateway } }',
        '',
        '// orders-api/src/main.ts',
        "process.on('SIGTERM', () => {",
        "  logger.info('SIGTERM received, shutting down');",
        '  server.close();',
        '  process.exit(0);',
        '});',
      ],
    },
    defects: [
      {
        lines: [14, 15, 44, 46, 47],
        title: 'orders-api exits at SIGTERM with no preStop sleep',
        why: 'The spec has no `preStop` hook, so SIGTERM arrives while the ALB still sends new requests. `process.exit(0)` runs at once, before `server.close()` can finish the in-flight requests. Both give 502 errors at each step.',
        fix: 'Add `preStop: { sleep: { seconds: 10 } }`. In the handler, call `server.close()` and exit in its callback after in-flight requests end, with a timer of 15 s. Keep the grace period above 10 + 15 s.',
      },
      {
        lines: [24, 27, 32],
        title: 'chat-gateway closes 50,000 connections at once',
        why: 'Each step stops 10 Pods, so 50,000 clients reconnect in seconds. The drain also cannot work. A 10 s `preStop` plus a 120 s drain does not fit in 30 s, so SIGKILL cuts all streams at 30 s.',
        fix: 'Set `maxSurge: 2` and `maxUnavailable: 0`. Spread the close over 60 s, and set `terminationGracePeriodSeconds: 90` with `minReadySeconds: 60`.',
      },
      {
        lines: [40],
        title: 'The PDB allows zero disruptions',
        why: '`minAvailable: 40` with 40 replicas allows no eviction. Every node drain and every cluster upgrade blocks on the nodes that run `chat-gateway`.',
        fix: 'Use `maxUnavailable: 10%`, so that drains can proceed in small steps.',
      },
    ],
    decoys: [
      {
        lines: [9],
        why: '`maxUnavailable: 0` with `maxSurge: 25%` is correct for `orders-api`: capacity never falls under 12 Pods during the rollout.',
      },
    ],
    explanation:
      'Shutdown has three timers that must agree: the preStop sleep, the drain inside the app, and the grace period. Rollout steps set the size of each wave, and the PDB sets the size of each drain step. Review them together.',
  },
  retrieval: [
    {
      id: '22.4.r1',
      type: 'order',
      exercise: 'order',
      proofs: ['a'],
      prompt: 'A Pod with a `preStop` sleep is deleted during a rollout. Put the events in order.',
      items: [
        { id: 'a', text: 'The API server marks the Pod Terminating.' },
        { id: 'b', text: 'The endpoint becomes not ready, and the kubelet starts the preStop sleep.' },
        { id: 'c', text: 'The ALB and kube-proxy stop sending new requests to the Pod.' },
        { id: 'd', text: 'The preStop sleep ends, and the kubelet sends SIGTERM.' },
        { id: 'e', text: 'The app finishes in-flight requests and exits.' },
        { id: 'f', text: 'If the app is still running when the grace period ends, the kubelet sends SIGKILL.' },
      ],
      explanation:
        'The sleep gives the endpoint removal time to reach every load balancer. The grace period, which includes the sleep, sets the hard end.',
    },
    {
      id: '22.4.r2',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d', 'a'],
      prompt:
        'A gRPC streaming service has 24 Pods with 8,000 streams each. The rollout uses `maxSurge: 3` and `maxUnavailable: 0`. The shutdown handler spreads the close of the streams over 30 s. What is the peak reconnect rate in one step, in reconnects per second?',
      unit: 'reconnects/s',
      answer: 800,
      tolerance: { kind: 'ratio', factor: 1.5 },
      steps: [
        'One step stops 3 Pods, the value of `maxSurge` when `maxUnavailable` is 0.',
        'Streams closed in one step: 3 × 8,000 = 24,000.',
        'Spread over 30 s: 24,000 ÷ 30 = 800 reconnects per second.',
      ],
      explanation:
        'Reconnect rate = Pods per step × connections per Pod ÷ close spread. Compare it with the TLS connection capacity of the remaining Pods.',
    },
    {
      id: '22.4.r3',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c'],
      prompt:
        '`payments-api` is an HTTP service with 10 Pods behind an ALB. Its slowest normal request is 25 s, and it must never drop under 10 Pods during a deploy. Which rollout and shutdown settings do you approve?',
      options: [
        {
          id: 'a',
          text: '`maxSurge: 2`, `maxUnavailable: 0`, `preStop` sleep 10 s, grace period 45 s, deregistration delay 30 s.',
          correct: true,
          why: 'Capacity stays at 10 or more. The grace period covers the 10 s sleep, the 25 s drain, and a margin.',
        },
        {
          id: 'b',
          text: '`maxSurge: 0`, `maxUnavailable: 2`, `preStop` sleep 10 s, grace period 45 s.',
          correct: false,
          why: 'This drops to 8 Pods during each step, which breaks the capacity rule.',
        },
        {
          id: 'c',
          text: '`maxSurge: 2`, `maxUnavailable: 0`, `preStop` sleep 10 s, grace period 30 s.',
          correct: false,
          why: '10 s of sleep plus a 25 s request needs 35 s. SIGKILL at 30 s cuts the slowest requests.',
        },
        {
          id: 'd',
          text: '`maxSurge: 100%`, `maxUnavailable: 0`, no `preStop`, grace period 300 s.',
          correct: false,
          why: 'The long grace period does not help, because the race with the endpoint removal still gives 502s. A 100% surge also needs room for 10 extra Pods at once.',
        },
      ],
      explanation:
        'Choose the step size from the capacity rule, then build the grace period from the sleep, the slowest normal request, and a margin.',
    },
    {
      id: '22.4.r4',
      type: 'choice',
      exercise: 'recall',
      multiple: true,
      proofs: ['a'],
      prompt: 'A Deployment has a PDB with `maxUnavailable: 1`. Which events does the PDB limit? Select all that apply.',
      options: [
        {
          id: 'a',
          text: 'A `kubectl drain` during a node group upgrade.',
          correct: true,
          why: 'A drain uses the Eviction API, which checks the budget.',
        },
        {
          id: 'b',
          text: 'Karpenter consolidation that removes an underused node.',
          correct: true,
          why: 'Karpenter evicts through the Eviction API and respects the budget.',
        },
        {
          id: 'c',
          text: 'A rolling update of the Deployment.',
          correct: false,
          why: 'A rollout deletes Pods through the ReplicaSet. `maxUnavailable` of the Deployment limits it, not the PDB.',
        },
        {
          id: 'd',
          text: 'An EC2 instance failure or a spot interruption that ends the node at once.',
          correct: false,
          why: 'An involuntary disruption ignores budgets. Spare replicas protect you from it.',
        },
      ],
      explanation: 'A PDB guards only voluntary evictions. Rollouts need their own limits, and crashes need spare capacity.',
    },
    {
      id: '22.4.r5',
      type: 'choice',
      exercise: 'predict',
      proofs: ['e', 'a'],
      prompt:
        'During each deploy of `orders-api`, the ALB counts about 300 `HTTPCode_ELB_502_Count` per step. App logs show `SIGTERM received` and `server closed` in the same second. The spec has no lifecycle hook. What is the cause?',
      options: [
        {
          id: 'a',
          text: 'The app stops its listener before the ALB stops sending new requests to the Pod.',
          correct: true,
          why: 'With no preStop sleep, SIGTERM and the deregistration start together. The ALB keeps sending requests for some seconds, and the closed port refuses them.',
        },
        {
          id: 'b',
          text: 'The new Pods are not Ready when they get traffic.',
          correct: false,
          why: 'That gives errors from the new Pods. The log shows the old Pods closing their listener at SIGTERM.',
        },
        {
          id: 'c',
          text: 'The deregistration delay of 300 s is too long.',
          correct: false,
          why: 'A long delay only keeps in-flight requests on a draining target. It does not send new requests there.',
        },
        {
          id: 'd',
          text: 'The grace period is too short.',
          correct: false,
          why: 'The app exits in the first second, so the grace period never ends. Its length does not matter here.',
        },
      ],
      explanation: 'Errors at each step that stop between deploys point to the shutdown path. Check the preStop hook first.',
    },
  ],
  checklist: [
    'The grace period is longer than the `preStop` sleep plus the slowest normal drain.',
    'The app keeps serving after SIGTERM until its in-flight work ends.',
    'For long-lived connections, the rollout steps are small and the close is spread over time.',
    'Every PDB allows at least one disruption.',
    'Each service that must keep a minimum count during node drains has a PDB.',
  ],
  glossary: [
    'rolling-update',
    'max-surge',
    'max-unavailable',
    'min-ready-seconds',
    'progress-deadline',
    'pod-terminating',
    'prestop-hook',
    'pod-readiness-gate',
    'voluntary-disruption',
    'pod-disruption-budget',
    'eviction-api',
    'node-drain',
  ],
};
