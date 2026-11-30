import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'resource-request',
    term: 'Resource request',
    definition:
      'The CPU and memory that a container asks for. The scheduler places a Pod only on a node where the sum of requests fits. The CPU request also sets the CPU weight of the container.',
    aws: 'ECS task reservation is the nearest equivalent',
  },
  {
    id: 'resource-limit',
    term: 'Resource limit',
    definition:
      'The maximum CPU and memory of a container, written into its cgroup. A CPU limit throttles the container. A memory limit gives an OOM kill when the container goes above it.',
  },
  {
    id: 'allocatable',
    term: 'Allocatable',
    definition:
      'The node capacity that Pods can request: the capacity minus the reserves for the system and the kubelet, and minus the eviction threshold. `kubectl describe node` shows it.',
  },
  {
    id: 'resource-overcommit',
    term: 'Overcommit (Kubernetes)',
    definition:
      'A node state in which the sum of the limits of its Pods is larger than its allocatable capacity. It is legal. It works until many Pods use more than their requests at the same time.',
  },
  {
    id: 'qos-class',
    term: 'QoS class',
    definition:
      'A class that Kubernetes sets on each Pod from its requests and limits: Guaranteed, Burstable, or BestEffort. It sets the OOM score of the containers and affects the eviction order.',
  },
  {
    id: 'qos-guaranteed',
    term: 'Guaranteed (QoS)',
    definition:
      'The QoS class of a Pod in which every container has CPU and memory limits, and each request equals its limit. Its `oom_score_adj` is −997, so the kernel kills it last.',
  },
  {
    id: 'qos-burstable',
    term: 'Burstable (QoS)',
    definition:
      'The QoS class of a Pod that is not Guaranteed and has at least one CPU or memory request or limit. Its OOM score depends on its memory request.',
  },
  {
    id: 'qos-besteffort',
    term: 'BestEffort (QoS)',
    definition:
      'The QoS class of a Pod with no request and no limit in any container. Its `oom_score_adj` is 1000, so the kernel kills it first, and the kubelet evicts it early.',
  },
  {
    id: 'node-pressure-eviction',
    term: 'Node-pressure eviction',
    definition:
      'The kubelet stops Pods on its node when memory, disk, or PIDs fall under an eviction threshold. The Pod gets the status `Evicted`, and its controller makes a new Pod.',
  },
  {
    id: 'eviction-threshold',
    term: 'Eviction threshold',
    definition:
      'A kubelet setting, such as `memory.available<100Mi` (the default hard threshold). When the node crosses it, the kubelet starts to evict Pods.',
  },
  {
    id: 'limitrange',
    term: 'LimitRange',
    definition:
      'A namespace object that sets default requests and limits for containers that have none, and can set a minimum and a maximum. It acts only when a Pod is created.',
  },
  {
    id: 'resourcequota',
    term: 'ResourceQuota',
    definition:
      'A namespace object that caps the total requests, limits, and object counts in the namespace. With a CPU or memory quota, a Pod with no request and no default is rejected.',
  },
  {
    id: 'daemonset',
    term: 'DaemonSet',
    definition:
      'An object that runs one Pod on each node, or on each node that matches a selector. Log agents, the CNI, and the Pod Identity agent run this way. Their requests reduce the room on every node.',
  },
  {
    id: 'max-pods-per-node',
    term: 'Max Pods per node',
    definition:
      'The kubelet limit on the number of Pods on a node. With the Amazon VPC CNI, it comes from the ENI and IP count of the instance type. An `m5.xlarge` allows 58 Pods when prefix delegation is off.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd22-2-requests-limits',
    title: 'The scheduler counts requests, not use',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'p1', kind: 'process', label: 'checkout-api', sub: 'req 1 / lim 2', col: 0, row: 0 },
      { id: 'p2', kind: 'process', label: 'payments-api', sub: 'req 1 / no lim', col: 1, row: 0 },
      { id: 'p3', kind: 'process', label: 'search', sub: 'req 0.5 / lim 2', col: 2, row: 0 },
      { id: 'p4', kind: 'process', label: 'worker', sub: 'req 1 / lim 1', col: 3, row: 0 },
      { id: 'use', kind: 'note', label: 'real use 1 vCPU', sub: 'node CPU 25%', col: 0, row: 1 },
      { id: 'over', kind: 'note', label: 'sum of limits 5+', sub: 'overcommit', col: 1, row: 1 },
      { id: 'free', kind: 'note', label: 'free requests', sub: '0.4 vCPU', col: 3, row: 1 },
      { id: 'np', kind: 'process', label: 'new Pod', sub: 'req 1 vCPU', col: 2, row: 2 },
      { id: 'sch', kind: 'process', label: 'scheduler', col: 3, row: 2 },
    ],
    edges: [
      { id: 'e1', from: 'np', to: 'sch', kind: 'sync', label: 'place me' },
      { id: 'e2', from: 'sch', to: 'free', kind: 'sync', label: 'does not fit' },
    ],
    groups: [{ id: 'g-node', label: 'allocatable 3.9 vCPU, 14 GiB', col: 0, row: 0, w: 4, h: 2 }],
    failures: ['e2'],
    steps: [
      {
        caption: 'Four Pods request 3.5 vCPU of the 3.9 vCPU allocatable. Their real use is 1 vCPU, so the node CPU graph shows 25%.',
        active: ['p1', 'p2', 'p3', 'p4', 'use'],
      },
      {
        caption: 'The sum of their limits is larger than allocatable. This overcommit is legal, because limits do not reserve anything.',
        active: ['p1', 'p3', 'p4', 'over'],
      },
      {
        caption: 'A new Pod requests 1 vCPU. Only 0.4 vCPU of requests is free, so the scheduler does not place it here, whatever the real use is.',
        active: ['np', 'sch', 'free', 'e1', 'e2'],
        failed: ['e2'],
        packet: 'e1',
      },
    ],
  },
  {
    id: 'd22-2-eviction',
    title: 'Node-pressure eviction order',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'kl', kind: 'process', label: 'kubelet', col: 0, row: 0 },
      { id: 'mem', kind: 'note', label: 'memory.available', sub: '90Mi < 100Mi', col: 1, row: 0 },
      { id: 'be', kind: 'process', label: 'search-indexer', sub: 'BestEffort', col: 0, row: 1 },
      { id: 'bu', kind: 'process', label: 'checkout-api', sub: '2.7x request', col: 1, row: 1 },
      { id: 'gu', kind: 'process', label: 'payments-api', sub: 'under request', col: 2, row: 1 },
      { id: 'rs', kind: 'note', label: 'ReplicaSets', sub: 'make new Pods', col: 3, row: 1 },
      { id: 'np', kind: 'process', label: 'replacements', sub: 'Pending', col: 3, row: 2 },
    ],
    edges: [
      { id: 'e1', from: 'kl', to: 'mem', kind: 'sync', label: 'check' },
      { id: 'e2', from: 'kl', to: 'be', kind: 'sync', label: 'evict 1st' },
      { id: 'e3', from: 'kl', to: 'bu', kind: 'sync', label: 'evict 2nd' },
      { id: 'e4', from: 'rs', to: 'np', kind: 'async', label: 'create' },
    ],
    steps: [
      {
        caption: 'Node memory falls to 90 Mi, under the hard threshold of 100 Mi. The kubelet must free memory before the kernel OOM killer acts.',
        active: ['kl', 'mem', 'e1'],
        packet: 'e1',
      },
      {
        caption: 'The kubelet ranks Pods: use above request first, then lower priority, then use relative to request. The BestEffort Pod has a request of zero.',
        active: ['be', 'bu', 'gu'],
      },
      {
        caption: 'It evicts the BestEffort Pods, then the Burstable Pods that use 2.7 times their request. The Pod under its request keeps running.',
        active: ['kl', 'be', 'bu', 'e2', 'e3'],
        failed: ['be', 'bu'],
        packet: 'e2',
      },
      {
        caption: 'The ReplicaSets make replacement Pods. They wait in Pending, or they land on other nodes and push those nodes over the threshold too.',
        active: ['rs', 'np', 'e4'],
        packet: 'e4',
      },
    ],
  },
  {
    id: 'd22-2-namespace-guard',
    title: 'LimitRange and ResourceQuota at Pod create',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'lr', kind: 'note', label: 'LimitRange', sub: 'default 250m/512Mi', col: 0, row: 0 },
      { id: 'rq', kind: 'note', label: 'ResourceQuota', sub: 'requests.mem 64Gi', col: 1, row: 0 },
      { id: 'pod', kind: 'process', label: 'Pod', sub: 'no requests', col: 0, row: 1 },
      { id: 'api', kind: 'service', label: 'API server', sub: 'admission', col: 2, row: 1 },
    ],
    edges: [{ id: 'e1', from: 'pod', to: 'api', kind: 'sync', label: 'create' }],
    groups: [{ id: 'g-ns', label: 'namespace search', col: 0, row: 0, w: 2, h: 2 }],
    steps: [
      {
        caption: 'The namespace has a quota on memory requests and no LimitRange. A Pod with no requests arrives: the API server rejects it.',
        active: ['rq', 'pod', 'api', 'e1'],
        failed: ['e1'],
        packet: 'e1',
      },
      {
        caption: 'With a LimitRange, admission first adds the default requests. The Pod then counts against the quota and is accepted.',
        active: ['lr', 'rq', 'pod', 'api', 'e1'],
        packet: 'e1',
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '22.2',
  title: 'Requests, limits, QoS, and scheduling',
  minutes: 25,
  objectives: [
    'Find a Pod spec with missing requests or bad limits, and predict its QoS class and eviction order.',
    'Estimate the node count for a Deployment from its requests and the node allocatable capacity.',
    'Select CPU limits or no CPU limits for a latency-sensitive service, and state the trade-off.',
  ],
  pretest: [
    {
      id: '22.2.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A Pod has one container: CPU request 500m, CPU limit 1, memory request 1Gi, memory limit 1Gi. What is its QoS class?',
      options: [
        {
          id: 'a',
          text: 'Burstable',
          correct: true,
          why: 'Guaranteed needs each request equal to its limit, for CPU and for memory. The CPU request differs from the CPU limit.',
        },
        {
          id: 'b',
          text: 'Guaranteed',
          correct: false,
          why: 'Memory matches, but CPU does not. One mismatch in one container makes the Pod Burstable.',
        },
        {
          id: 'c',
          text: 'BestEffort',
          correct: false,
          why: 'BestEffort means no request and no limit at all. This Pod has both.',
        },
      ],
      explanation: 'The class comes only from the spec, not from real use. Guaranteed is strict: every container, both resources, request equal to limit.',
    },
    {
      id: '22.2.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A cluster shows 25% average CPU use on its nodes. New Pods stay `Pending` with `0/12 nodes are available: 12 Insufficient cpu.` Why?',
      options: [
        {
          id: 'a',
          text: 'The sum of CPU requests on each node is near its allocatable CPU. The scheduler counts requests, not use.',
          correct: true,
          why: 'Requests reserve room on the node. Inflated requests fill the nodes on paper while the real CPU stays idle.',
        },
        {
          id: 'b',
          text: 'The metrics are wrong. A node at 25% CPU always has room.',
          correct: false,
          why: 'The metrics can be correct. The scheduler never reads real CPU use.',
        },
        {
          id: 'c',
          text: 'The CPU limits of the running Pods are too high.',
          correct: false,
          why: 'Limits do not affect scheduling. Only requests count against allocatable capacity.',
        },
        {
          id: 'd',
          text: 'The nodes have reached their maximum Pod count.',
          correct: false,
          why: 'That gives the message `Too many pods`, not `Insufficient cpu`.',
        },
      ],
      explanation: 'Requests are a reservation. Set them from measured use plus a margin, or the cluster pays for idle nodes.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'A node with 16 GiB of memory runs 14 Pods. At 02:10 its free memory falls under the kubelet eviction threshold. The kubelet evicts the `search-indexer` Pods, which have no requests, and two `checkout-api` Pods.',
    },
    {
      kind: 'p',
      text: 'Each `checkout-api` Pod requests 512 MiB and uses 1.4 GiB. The `payments-api` Pods use less memory than they request, and they keep running. The replacements go to other nodes, and two more nodes cross the threshold within 6 minutes.',
    },
  ],
  segments: [
    {
      id: '22.2.s1',
      heading: 'Requests schedule, limits enforce',
      blocks: [
        {
          kind: 'p',
          text: 'The scheduler places a Pod on a node only when the sum of {{term:resource-request|requests}} fits the node {{term:allocatable}} capacity. Allocatable is the node capacity minus system reserves and the eviction threshold. The scheduler never looks at real use.',
        },
        {
          kind: 'p',
          text: '{{term:resource-limit|Limits}} go into the container cgroup (15.4). A CPU limit throttles the container. A memory limit gives an OOM kill. The sum of limits on a node can be larger than allocatable: this is {{term:resource-overcommit|overcommit}}.',
        },
        { kind: 'diagram', diagramId: 'd22-2-requests-limits', caption: 'Step through one scheduling decision on a node that looks idle.' },
        {
          kind: 'ask',
          question: 'Why does a request that is lower than the real use cause harm, when the Pod still runs?',
          answer:
            'The scheduler packs too many such Pods on one node, because it trusts the requests. When they all use their real memory, the node runs out. The kubelet then evicts the Pods that use most above their requests, so this Pod goes first.',
        },
      ],
    },
    {
      id: '22.2.s2',
      heading: 'QoS classes',
      blocks: [
        {
          kind: 'p',
          text: 'Kubernetes sets the {{term:qos-class|QoS class}} of each Pod from its spec. The class also sets `oom_score_adj` on the containers, so the kernel OOM killer (02.5) picks some Pods before others. Read the {{term:oom-score-adj|OOM score}} column in the table.',
        },
        {
          kind: 'table',
          head: ['Class', 'Rule', '`oom_score_adj`'],
          rows: [
            ['{{term:qos-guaranteed|Guaranteed}}', 'Every container has CPU and memory limits, and each request equals its limit', '−997 (killed last)'],
            ['{{term:qos-burstable|Burstable}}', 'Not Guaranteed, and at least one request or limit exists', '2 to 999: lower for a larger memory request'],
            ['{{term:qos-besteffort|BestEffort}}', 'No request and no limit in any container', '1000 (killed first)'],
          ],
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'Kubernetes copies a missing request from the limit. So a Pod whose containers set only CPU and memory limits is Guaranteed. A Pod with a CPU request and no CPU limit is never Guaranteed.',
        },
      ],
    },
    {
      id: '22.2.s3',
      heading: 'Node-pressure eviction order',
      blocks: [
        {
          kind: 'p',
          text: 'When free memory or disk falls under an {{term:eviction-threshold|eviction threshold}}, such as `memory.available<100Mi`, the kubelet starts {{term:node-pressure-eviction|node-pressure eviction}}. It acts before the kernel OOM killer, and it stops whole Pods.',
        },
        {
          kind: 'list',
          ordered: true,
          items: [
            'First, Pods whose use is above their request.',
            'Then, by Pod priority: lower priority goes first.',
            'Then, by use relative to the request: the largest excess goes first.',
          ],
        },
        { kind: 'diagram', diagramId: 'd22-2-eviction', caption: 'Step through one eviction at 02:10.' },
        {
          kind: 'ask',
          question: 'A Burstable Pod uses 3 times its memory request. A Guaranteed Pod uses 90% of its limit. Which goes first, and why?',
          answer:
            'The Burstable Pod. It is above its request, and the Guaranteed Pod is not, because its request equals its limit. The class name matters less than use against the request.',
        },
      ],
    },
    {
      id: '22.2.s4',
      heading: 'CPU limits: a trade-off',
      blocks: [
        {
          kind: 'p',
          text: 'A CPU limit throttles a container in each 100 ms period, also when the node has idle CPU (15.4). A container with a 1-CPU limit gets 100 ms of CPU time per period. In a burst, 4 threads use that quota in 25 ms, and then all 4 threads wait 75 ms for the next period.',
        },
        {
          kind: 'metric',
          chart: {
            title: 'p99 latency of checkout-api, same load, node CPU at 40%',
            unit: 'ms',
            x: ['10:00', '10:05', '10:10', '10:15', '10:20', '10:25'],
            series: [
              { label: 'CPU limit 1 (throttled 30% of periods)', points: [118, 122, 125, 119, 121, 124] },
              { label: 'no CPU limit, request 1', points: [41, 39, 42, 40, 38, 41] },
            ],
            threshold: { value: 100, label: 'SLO 100 ms' },
          },
        },
        {
          kind: 'p',
          text: 'Many teams set a CPU request and no CPU limit for latency-sensitive services. Idle CPU is then shared by request weight. The cost: one Pod can use idle CPU that other Pods expected, so latency changes with the neighbors. For memory, set the request equal to the limit, because memory cannot be throttled.',
        },
      ],
    },
    {
      id: '22.2.s5',
      heading: 'Guardrails for each namespace',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:limitrange|LimitRange}} adds default requests and limits to containers that have none. A {{term:resourcequota|ResourceQuota}} caps the total requests and limits in a namespace. With a CPU or memory quota and no default, the API server rejects a Pod that has no requests.',
        },
        { kind: 'diagram', diagramId: 'd22-2-namespace-guard', caption: 'The same Pod, without and with a LimitRange.' },
        {
          kind: 'notice',
          level: 'caution',
          text: 'A LimitRange `default` block sets limits too. A default CPU limit adds throttling, with no warning, to every service that chose no CPU limit. Set defaults for memory, and set a default CPU request only.',
        },
      ],
    },
  ],
  worked: {
    title: 'Size the node group for checkout-api',
    problem: [
      {
        kind: 'p',
        text: '`checkout-api` needs 60 replicas. Each Pod requests 500m CPU and 1 GiB of memory. The node group uses `m5.xlarge` (4 vCPU, 16 GiB) with the EKS AMI and the Amazon VPC CNI. Find the node count.',
      },
    ],
    steps: [
      {
        text: 'Find the allocatable capacity: about 3.9 vCPU and about 14 GiB for an `m5.xlarge` on the EKS AMI. `kubectl describe node` shows the exact values.',
        fade: 0,
      },
      {
        text: 'Subtract the {{term:daemonset|DaemonSets}} on each node, such as the CNI, kube-proxy, and the log agent: 300m CPU and 600 MiB. Free: 3.6 vCPU and 13.4 GiB.',
        fade: 0,
      },
      {
        text: 'Pods per node by CPU: 3.6 ÷ 0.5 = 7. Pods per node by memory: 13.4 ÷ 1 = 13.',
        fade: 1,
      },
      {
        text: 'The smaller number decides: 7 Pods per node. CPU is the limiting resource.',
        fade: 1,
      },
      {
        text: 'Check the {{term:max-pods-per-node|max Pods per node}} of the VPC CNI: 58 for `m5.xlarge`. It is not the limit here.',
        fade: 0,
      },
      {
        text: 'Nodes = ceil(60 ÷ 7) = 9. Add one node so that a node failure does not leave Pods Pending: 10 nodes.',
        fade: 2,
      },
    ],
    result:
      'The node group needs 10 `m5.xlarge` nodes. The number comes from requests and allocatable capacity. If the requests are inflated, fix the requests first, because they decide the cost.',
  },
  failureModes: [
    {
      title: 'Pods that are never scheduled',
      symptom: 'New Pods stay Pending during a deploy or a scale-out, while the node CPU graphs show idle capacity.',
      signals:
        'Pod events show `FailedScheduling 0/12 nodes are available: 12 Insufficient cpu.` Node CPU use is 25%, but CPU requests are 98% of allocatable (`kubectl describe node`, section "Allocated resources").',
      fix: 'Lower the inflated requests to the measured p95 use plus a margin, or add nodes. Review requests with use data, for example from the Vertical Pod Autoscaler in recommendation mode.',
    },
    {
      title: 'Eviction cascade',
      symptom: 'Pods restart on many nodes within minutes. Batch jobs and some API Pods lose their work.',
      signals:
        'Events `Evicted` with the message `The node was low on resource: memory. Threshold quantity: 100Mi, available: 91Mi.` Node condition `MemoryPressure=True` moves from node to node as replacements land.',
      fix: 'Give every Pod a memory request near its real use. Add a LimitRange default in each namespace. Move memory-heavy batch work to its own nodes with a taint.',
    },
    {
      title: 'Throttled service on idle nodes',
      symptom: 'p99 latency grows during bursts, but node CPU stays at 40% and the Pod CPU graph never reaches its limit.',
      signals:
        '`rate(container_cpu_cfs_throttled_periods_total[5m]) / rate(container_cpu_cfs_periods_total[5m])` is above 25% for the container. The average CPU graph hides the 100 ms bursts.',
      fix: 'Raise or remove the CPU limit and keep the CPU request. Check that no LimitRange adds a default CPU limit back.',
    },
  ],
  drill: {
    id: '22.2.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt:
      'An agent wrote the resource settings for three workloads that share one node group. Measured use is in the comments. Mark the lines with defects.',
    artifact: {
      title: 'k8s/resources.yaml (agent output)',
      language: 'yaml',
      lines: [
        'apiVersion: v1',
        'kind: LimitRange',
        'metadata: { name: defaults, namespace: shop }',
        'spec:',
        '  limits:',
        '    - type: Container',
        '      defaultRequest: { cpu: 250m, memory: 512Mi }',
        '      default: { memory: 1Gi }',
        '---',
        'apiVersion: apps/v1',
        'kind: Deployment',
        'metadata: { name: checkout-api, namespace: shop }',
        'spec:',
        '  replicas: 12',
        '  selector: { matchLabels: { app: checkout-api } }',
        '  template:',
        '    metadata: { labels: { app: checkout-api } }',
        '    spec:',
        '      containers:',
        '        - name: api',
        '          image: 123456789012.dkr.ecr.us-east-1.amazonaws.com/checkout-api@sha256:9b1e7c3a',
        '          env:',
        '            - name: NODE_OPTIONS',
        '              value: --max-old-space-size=4096',
        '          resources:',
        '            requests: { cpu: 500m, memory: 256Mi }   # measured p95: cpu 400m, memory 1.4Gi',
        '            limits: { cpu: "2", memory: 2Gi }',
        '---',
        'apiVersion: apps/v1',
        'kind: Deployment',
        'metadata: { name: search-indexer, namespace: search }',
        'spec:',
        '  replicas: 4',
        '  selector: { matchLabels: { app: search-indexer } }',
        '  template:',
        '    metadata: { labels: { app: search-indexer } }',
        '    spec:',
        '      containers:',
        '        - name: indexer',
        '          image: 123456789012.dkr.ecr.us-east-1.amazonaws.com/search-indexer@sha256:0d4a8e2f',
        '          args: ["--batch-size=50000"]   # holds one batch in memory, about 3 GiB',
        '---',
        'apiVersion: apps/v1',
        'kind: Deployment',
        'metadata: { name: payments-api, namespace: shop }',
        'spec:',
        '  replicas: 6',
        '  selector: { matchLabels: { app: payments-api } }',
        '  template:',
        '    metadata: { labels: { app: payments-api } }',
        '    spec:',
        '      containers:',
        '        - name: api',
        '          image: 123456789012.dkr.ecr.us-east-1.amazonaws.com/payments-api@sha256:5e2c0b9d',
        '          resources:',
        '            requests: { cpu: "1", memory: 1Gi }   # measured p95: cpu 600m, memory 700Mi',
        '            limits: { memory: 1Gi }',
      ],
    },
    defects: [
      {
        lines: [31, 39, 40, 41],
        title: 'search-indexer is BestEffort and holds 3 GiB',
        why: 'The container has no requests and no limits, and its namespace `search` has no LimitRange, so it is BestEffort. The scheduler counts it as zero memory and packs it next to the APIs. Its 3 GiB batches push nodes under the threshold, and it is evicted first, again and again.',
        fix: 'Set `requests` and `limits` to `memory: 3584Mi`, and a CPU request from measured use. Add a LimitRange to `search`. Run the indexer on its own nodes with a taint and a toleration.',
      },
      {
        lines: [26, 27],
        title: 'checkout-api memory request is far under its use',
        why: 'The request is 256 MiB, but the Pod uses 1.4 GiB. The scheduler fits about 5 times too many Pods on a node. Under pressure, this Pod uses about 5.6 times its request, so the kubelet evicts it before any Pod under its request.',
        fix: 'Set the memory request and limit from measured use with a margin, for example `memory: 1600Mi` for both.',
      },
      {
        lines: [23, 24],
        title: 'The heap limit is larger than the memory limit',
        why: 'Node.js may grow its heap to 4 GiB, but the cgroup limit is 2 GiB (15.4). Under load the heap passes 2 GiB, and the kernel kills the container with exit code 137 instead of a garbage collection.',
        fix: 'Set `--max-old-space-size` to about 75% of the memory limit, for example 1200 for a 1600Mi limit. Better: derive it from the limit at start.',
      },
    ],
    decoys: [
      {
        lines: [56, 57],
        why: 'A CPU request of 1 with no CPU limit is a valid choice for a latency-sensitive service. The LimitRange sets no default CPU limit, so none is added. The QoS class is Burstable, but the memory use stays under the request, so the Pod is last in the eviction order.',
      },
    ],
    explanation:
      'The three defects interact. The low request packs the nodes, the BestEffort batch takes the free memory, and the large heap lets one Pod pass its own limit. Each review of a Pod spec compares requests with measured use, the heap with the limit, and the namespace defaults.',
  },
  retrieval: [
    {
      id: '22.2.r1',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d', 'a'],
      prompt:
        'A Deployment needs 80 replicas. Each Pod requests 750m CPU and 1.5 GiB of memory. Each node has 7.9 vCPU and 29 GiB allocatable. DaemonSets use 400m CPU and 1 GiB on each node. Add one spare node for a node failure. How many nodes do you need?',
      unit: 'nodes',
      answer: 9,
      tolerance: { kind: 'ratio', factor: 1.25 },
      steps: [
        'Free capacity per node: 7.9 − 0.4 = 7.5 vCPU, and 29 − 1 = 28 GiB.',
        'Pods per node by CPU: 7.5 ÷ 0.75 = 10. By memory: 28 ÷ 1.5 = 18.6, so 18.',
        'The smaller number decides: 10 Pods per node.',
        'Nodes: ceil(80 ÷ 10) = 8. Add one spare node: 9 nodes.',
      ],
      explanation:
        'Count from requests and allocatable capacity, take the smaller of the CPU and memory results, then add room for one node failure. Real use does not enter the calculation.',
    },
    {
      id: '22.2.r2',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c'],
      prompt:
        '`quote-api` has a p99 SLO of 80 ms. Its CPU use is 300m on average, with 50 ms bursts of 2 CPUs. The agent proposes CPU request 300m and CPU limit 500m. What do you select?',
      options: [
        {
          id: 'a',
          text: 'CPU request near the measured p95, and no CPU limit. Watch neighbor effects with the throttling and latency metrics.',
          correct: true,
          why: 'The bursts can use idle CPU on the node, so they end in milliseconds. The request still protects the CPU share of the Pod when the node is busy.',
        },
        {
          id: 'b',
          text: 'The agent proposal: the limit protects the other Pods.',
          correct: false,
          why: 'A 500m limit gives 50 ms of CPU per 100 ms period. A 2-CPU burst then spreads over several periods, and the p99 passes the SLO even on an idle node.',
        },
        {
          id: 'c',
          text: 'Request 2 CPU and limit 2 CPU, for Guaranteed QoS.',
          correct: false,
          why: 'This removes throttling, but it reserves 2 CPUs per Pod for a 300m average. The node count and the cost grow about 6 times.',
        },
        {
          id: 'd',
          text: 'No request and no limit, so the Pod can use any idle CPU.',
          correct: false,
          why: 'With no request, the Pod is BestEffort. It gets the lowest CPU weight on a busy node and is evicted first under memory pressure.',
        },
      ],
      explanation:
        'For latency-sensitive services, the common choice is a CPU request with no CPU limit, and memory request equal to the memory limit. The cost is less predictable latency when neighbors burst at the same time.',
    },
    {
      id: '22.2.r3',
      type: 'order',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'All Pods below have the same priority. The node crosses `memory.available<100Mi`. Put the Pods in the order in which the kubelet evicts them, first to last.',
      items: [
        { id: 'a', text: 'BestEffort Pod that uses 2 GiB (request 0)' },
        { id: 'b', text: 'Burstable Pod with a 512 MiB request that uses 1.5 GiB' },
        { id: 'c', text: 'Burstable Pod with a 1 GiB request that uses 1.2 GiB' },
        { id: 'd', text: 'Guaranteed Pod with 2 GiB request and limit that uses 1.8 GiB' },
      ],
      explanation:
        'Pods above their request go first, ranked by the excess: 2 GiB, then about 1 GiB, then 200 MiB. The Guaranteed Pod is under its request, so it goes last.',
    },
    {
      id: '22.2.r4',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a', 'e'],
      prompt:
        'The namespace `reports` has a ResourceQuota on `requests.memory` and no LimitRange. CI applies a Deployment whose container has no resources. What do you see?',
      options: [
        {
          id: 'a',
          text: 'The Deployment is created, but its ReplicaSet makes no Pods. Its events show `FailedCreate ... failed quota ... must specify requests.memory`.',
          correct: true,
          why: 'Quota admission checks Pods, not Deployments. The ReplicaSet controller gets the rejection, so CI reports success and no Pod runs.',
        },
        {
          id: 'b',
          text: 'CI fails at apply with a quota error.',
          correct: false,
          why: 'The Deployment object passes admission. Only the Pods that its ReplicaSet creates are rejected, after the apply has returned.',
        },
        {
          id: 'c',
          text: 'The Pods start as BestEffort and count as zero against the quota.',
          correct: false,
          why: 'A quota on `requests.memory` requires each new Pod to state that request. It does not accept a Pod with none.',
        },
        {
          id: 'd',
          text: 'The Pods stay Pending with `Insufficient memory`.',
          correct: false,
          why: 'No Pod object exists, so the scheduler never sees one. Pending needs a Pod that admission accepted.',
        },
      ],
      explanation:
        'A green deploy with zero new Pods is a classic quota failure. Check `kubectl get events` for the ReplicaSet, and add a LimitRange with defaults to each namespace that has a quota.',
    },
    {
      id: '22.2.r5',
      type: 'choice',
      exercise: 'recall',
      proofs: ['a'],
      prompt: 'Which statement about requests and limits is correct?',
      options: [
        {
          id: 'a',
          text: 'The scheduler uses requests. The kernel enforces limits through the cgroup.',
          correct: true,
          why: 'Requests decide placement and CPU weight. Limits become `cpu.max` and `memory.max` in cgroup v2.',
        },
        {
          id: 'b',
          text: 'The scheduler uses limits, so the sum of limits on a node can never pass allocatable.',
          correct: false,
          why: 'Limits do not count for scheduling. Overcommit of limits is normal and legal.',
        },
        {
          id: 'c',
          text: 'The scheduler uses the real CPU and memory use from metrics-server.',
          correct: false,
          why: 'The default scheduler does not read metrics. A node at 10% use can be full on requests.',
        },
        {
          id: 'd',
          text: 'Requests are only hints for the autoscaler and have no effect at runtime.',
          correct: false,
          why: 'The CPU request sets `cpu.weight`, and the memory request affects the eviction order and the OOM score.',
        },
      ],
      explanation: 'Requests reserve, limits cap. Review both against measured use.',
    },
  ],
  checklist: [
    'Every container has CPU and memory requests near the measured use, sidecars included.',
    'The memory limit equals the memory request, or the gap has a written reason.',
    'The runtime heap size is below the memory limit, with room for non-heap memory.',
    'Each namespace has a LimitRange default and a ResourceQuota, and the default sets no CPU limit by accident.',
    'The node count in the design comes from requests and allocatable capacity, not from node CPU use.',
  ],
  glossary: [
    'resource-request',
    'resource-limit',
    'allocatable',
    'resource-overcommit',
    'qos-class',
    'qos-guaranteed',
    'qos-burstable',
    'qos-besteffort',
    'node-pressure-eviction',
    'eviction-threshold',
    'limitrange',
    'resourcequota',
    'daemonset',
    'max-pods-per-node',
  ],
};
