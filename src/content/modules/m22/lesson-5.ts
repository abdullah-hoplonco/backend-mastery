import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'horizontal-pod-autoscaler',
    term: 'HorizontalPodAutoscaler (HPA)',
    definition:
      'An object that changes the replica count of a Deployment or StatefulSet from a metric. It computes `desired = ceil(current × currentValue ÷ target)` about every 15 seconds.',
    aws: 'HPA on EKS; ECS Service Auto Scaling is the nearest ECS feature',
    gcp: 'HPA on GKE',
    azure: 'HPA on AKS',
  },
  {
    id: 'metrics-server',
    term: 'metrics-server',
    definition:
      'A cluster add-on that collects CPU and memory use from each kubelet, by default every 15 seconds. It serves the values to the HPA through the resource metrics API.',
  },
  {
    id: 'target-utilization',
    term: 'Target utilization',
    definition:
      'The HPA target for CPU or memory, as a percentage of the request of the container. 60% means that the HPA adds Pods until the average use is about 60% of the request.',
  },
  {
    id: 'hpa-tolerance',
    term: 'HPA tolerance',
    definition:
      'The band around the target in which the HPA makes no change: 10% by default. A ratio of current to target between 0.9 and 1.1 gives no scaling.',
  },
  {
    id: 'hpa-stabilization-window',
    term: 'Stabilization window (HPA)',
    definition:
      'A period in which the HPA uses the highest recent recommendation before it scales down: 300 s by default. It stops fast up-and-down changes after a spike.',
  },
  {
    id: 'scale-out-chain',
    term: 'Scale-out chain',
    definition:
      'The sum of the delays between a load rise and a new Pod that serves traffic. The links are metric collection, the HPA loop, scheduling, a new node, the image pull, the app start, and readiness.',
  },
  {
    id: 'cluster-autoscaler',
    term: 'Cluster Autoscaler',
    definition:
      'A node autoscaler that changes the desired size of node groups, such as Auto Scaling groups, when Pods are Pending for lack of room. Each group has one instance shape.',
    aws: 'Cluster Autoscaler with EC2 Auto Scaling groups',
    gcp: 'GKE cluster autoscaler',
    azure: 'AKS cluster autoscaler',
  },
  {
    id: 'karpenter',
    term: 'Karpenter',
    definition:
      'A node autoscaler that launches EC2 instances directly from NodePool rules. It picks an instance type that fits the Pending Pods, can use spot, and consolidates underused nodes.',
    aws: 'Karpenter; EKS Auto Mode runs it as a managed feature',
    gcp: 'GKE node auto-provisioning is the nearest feature',
    azure: 'AKS Node Auto Provisioning (based on Karpenter)',
  },
  {
    id: 'karpenter-nodepool',
    term: 'NodePool (Karpenter)',
    definition:
      'A Karpenter object with the rules for new nodes. It sets the instance families, the capacity type (spot or on-demand), zones, taints, a total CPU limit, and the consolidation policy.',
  },
  {
    id: 'node-consolidation',
    term: 'Consolidation (nodes)',
    definition:
      'A node autoscaler moves Pods off empty or underused nodes and removes those nodes to save cost. It evicts the Pods, so it is a voluntary disruption that PDBs limit.',
  },
  {
    id: 'placeholder-pod',
    term: 'Placeholder Pod',
    definition:
      'A Pod with a negative priority that only reserves room on nodes. A real Pod preempts it and starts at once. The placeholder goes Pending, and the node autoscaler adds a node in the background.',
  },
  {
    id: 'pod-priority',
    term: 'Pod priority',
    definition:
      'A number from a PriorityClass. The scheduler places higher-priority Pods first, and the kubelet evicts lower-priority Pods first under node pressure.',
  },
  {
    id: 'pod-preemption',
    term: 'Preemption',
    definition:
      'The scheduler removes lower-priority Pods from a node to make room for a Pending Pod with a higher priority.',
  },
  {
    id: 'hpa-external-metric',
    term: 'External metric (HPA)',
    definition:
      'An HPA metric that comes from outside the Pods, such as queue depth or consumer lag. An adapter, such as KEDA or a Prometheus adapter, serves it.',
  },
  {
    id: 'keda',
    term: 'KEDA',
    definition:
      'Kubernetes Event-driven Autoscaling: an add-on that feeds event source metrics, such as SQS queue depth or Kafka lag, to an HPA. It can scale a workload to zero.',
    aws: 'KEDA on EKS with the SQS, Kafka, or CloudWatch scalers',
  },
  {
    id: 'prefix-delegation',
    term: 'Prefix delegation (VPC CNI)',
    definition:
      'An Amazon VPC CNI mode that gives each ENI slot a /28 prefix of 16 IPs instead of one IP. It raises the max Pods per node, but it needs free contiguous /28 blocks in the subnet.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd22-5-hpa-loop',
    title: 'The HPA control loop',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'f', kind: 'note', label: 'ceil(n×cur/tgt)', sub: '±10% no change', col: 0, row: 0 },
      { id: 'hpa', kind: 'process', label: 'HPA', sub: 'every 15 s', col: 1, row: 0 },
      { id: 'dep', kind: 'note', label: 'Deployment', sub: 'spec.replicas', col: 2, row: 0 },
      { id: 'rs', kind: 'note', label: 'ReplicaSet', col: 3, row: 0 },
      { id: 'ms', kind: 'service', label: 'metrics-server', sub: 'scrape 15 s', col: 0, row: 1 },
      { id: 'pods', kind: 'process', label: 'Pods', sub: 'CPU vs request', col: 3, row: 1 },
    ],
    edges: [
      { id: 'h1', from: 'pods', to: 'ms', kind: 'async', label: 'CPU use' },
      { id: 'h2', from: 'hpa', to: 'ms', kind: 'sync', label: 'read' },
      { id: 'h3', from: 'hpa', to: 'dep', kind: 'sync', label: 'scale' },
      { id: 'h4', from: 'dep', to: 'rs', kind: 'link' },
      { id: 'h5', from: 'rs', to: 'pods', kind: 'link' },
    ],
    steps: [
      { caption: 'The kubelet reports CPU use. metrics-server keeps the latest sample of each Pod.', active: ['pods', 'ms', 'h1'], packet: 'h1' },
      {
        caption: 'The HPA reads the average use as a percentage of the CPU request. A container with no CPU request makes the value unknown.',
        active: ['hpa', 'ms', 'h2'],
        packet: 'h2',
      },
      {
        caption: 'It computes the desired count. A ratio inside 10% of the target gives no change.',
        active: ['hpa', 'f'],
      },
      {
        caption: 'It writes `spec.replicas` on the Deployment. Scale-up is fast by default. Scale-down waits for the 300 s stabilization window.',
        active: ['hpa', 'dep', 'rs', 'pods', 'h3', 'h4', 'h5'],
        packet: 'h3',
      },
    ],
  },
  {
    id: 'd22-5-scaleout-chain',
    title: 'Scale-out is a chain of delays',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'load', kind: 'client', label: 'traffic', sub: '2k → 9k req/s', col: 0, row: 0 },
      { id: 'hpa', kind: 'process', label: 'HPA', sub: 'replicas 40', col: 1, row: 0 },
      { id: 'pend', kind: 'process', label: 'Pending Pods', sub: '22 Pods', col: 2, row: 0 },
      { id: 'kar', kind: 'service', label: 'Karpenter', col: 3, row: 0 },
      { id: 'ec2', kind: 'external', label: 'EC2', sub: 'launch + join', col: 3, row: 1 },
      { id: 'node', kind: 'service', label: 'new node', sub: 'image pull', col: 2, row: 1 },
      { id: 'ready', kind: 'process', label: 'Ready Pods', sub: 'in endpoints', col: 1, row: 1 },
    ],
    edges: [
      { id: 'c1', from: 'load', to: 'hpa', kind: 'async', label: 'CPU rises' },
      { id: 'c2', from: 'hpa', to: 'pend', kind: 'sync', label: 'scale' },
      { id: 'c3', from: 'pend', to: 'kar', kind: 'async', label: 'unschedulable' },
      { id: 'c4', from: 'kar', to: 'ec2', kind: 'sync', label: 'CreateFleet' },
      { id: 'c5', from: 'ec2', to: 'node', kind: 'async', label: 'node Ready' },
      { id: 'c6', from: 'node', to: 'ready', kind: 'sync', label: 'start app' },
      { id: 'c7', from: 'ready', to: 'load', kind: 'reply', label: 'first request' },
    ],
    steps: [
      { caption: '12:00:00. Traffic rises from 2,000 to 9,000 requests per second in 30 s. p99 starts to climb.', active: ['load'] },
      {
        caption: 'The CPU samples show the rise 15–30 s later. The HPA loop runs within 15 s and raises the replicas toward 40.',
        active: ['load', 'hpa', 'c1', 'c2'],
        packet: 'c1',
      },
      {
        caption: '18 Pods fit on the current nodes. 22 Pods stay Pending, because no node has room for their requests.',
        active: ['hpa', 'pend', 'c2'],
        packet: 'c2',
      },
      {
        caption: 'Karpenter sees the Pending Pods within seconds and launches instances. Launch and node join take about 60–120 s.',
        active: ['pend', 'kar', 'ec2', 'c3', 'c4'],
        packet: 'c4',
      },
      {
        caption: 'The new node pulls the image (15.1). A large image without a cache adds 10–60 s.',
        active: ['ec2', 'node', 'c5'],
        packet: 'c5',
      },
      {
        caption: 'The app starts and passes readiness. The first request reaches a new Pod about 3 minutes after the load rose.',
        active: ['node', 'ready', 'load', 'c6', 'c7'],
        packet: 'c7',
      },
    ],
  },
  {
    id: 'd22-5-node-autoscale',
    title: 'Two node autoscalers, one trigger',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'pend', kind: 'process', label: 'Pending Pods', sub: 'unschedulable', col: 0, row: 0 },
      { id: 'ca', kind: 'service', label: 'CA', sub: 'Cluster Autoscaler', col: 1, row: 0 },
      { id: 'kar', kind: 'service', label: 'Karpenter', sub: 'NodePool rules', col: 1, row: 1 },
      { id: 'asg', kind: 'external', label: 'Auto Scaling grp', sub: 'one shape', col: 2, row: 0 },
      { id: 'fleet', kind: 'external', label: 'EC2 Fleet API', sub: 'many types, spot', col: 2, row: 1 },
      { id: 'n1', kind: 'service', label: 'm5.xlarge x3', col: 3, row: 0 },
      { id: 'n2', kind: 'service', label: 'c7i.4xlarge x1', col: 3, row: 1 },
    ],
    edges: [
      { id: 'a1', from: 'pend', to: 'ca', kind: 'async', label: 'watch' },
      { id: 'a2', from: 'pend', to: 'kar', kind: 'async', label: 'watch' },
      { id: 'a3', from: 'ca', to: 'asg', kind: 'sync', label: 'desired +3' },
      { id: 'a4', from: 'kar', to: 'fleet', kind: 'sync', label: 'best fit' },
      { id: 'a5', from: 'asg', to: 'n1', kind: 'async', label: 'launch' },
      { id: 'a6', from: 'fleet', to: 'n2', kind: 'async', label: 'launch' },
    ],
  },
  {
    id: 'd22-5-headroom',
    title: 'Placeholder Pods hold room for a spike',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'r1', kind: 'process', label: 'catalog-api', sub: 'priority 0', col: 0, row: 0 },
      { id: 'r2', kind: 'process', label: 'catalog-api', sub: 'priority 0', col: 1, row: 0 },
      { id: 'ph', kind: 'process', label: 'placeholder', sub: 'priority -10', col: 2, row: 0 },
      { id: 'np', kind: 'process', label: 'new catalog Pod', sub: 'from the HPA', col: 2, row: 1 },
      { id: 'kar', kind: 'service', label: 'Karpenter', sub: 'adds a node', col: 0, row: 1 },
    ],
    edges: [
      { id: 'e1', from: 'np', to: 'ph', kind: 'sync', label: 'preempts' },
      { id: 'e2', from: 'ph', to: 'kar', kind: 'async', label: 'now Pending' },
    ],
    groups: [{ id: 'g-node', label: 'node with room held', col: 0, row: 0, w: 3, h: 1 }],
    steps: [
      { caption: 'A placeholder Pod requests room on the node, but runs only a pause container.', active: ['r1', 'r2', 'ph'] },
      {
        caption: 'The HPA adds a real Pod. No node has free room, so the scheduler preempts the placeholder. The real Pod starts in seconds.',
        active: ['np', 'ph', 'e1'],
        failed: ['ph'],
        packet: 'e1',
      },
      {
        caption: 'The placeholder is now Pending. Karpenter adds a node for it in the background, so the headroom comes back.',
        active: ['ph', 'kar', 'e2'],
        packet: 'e2',
      },
    ],
  },
  {
    id: 'd22-5-replica-fight',
    title: 'CI and the HPA write the same field',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'ci', kind: 'service', label: 'CI pipeline', sub: 'kubectl apply', col: 0, row: 0 },
      { id: 'hpa', kind: 'process', label: 'HPA', col: 2, row: 0 },
      { id: 'dep', kind: 'note', label: 'Deployment', sub: 'spec.replicas', col: 1, row: 1 },
    ],
    edges: [
      { id: 'f1', from: 'hpa', to: 'dep', kind: 'sync', label: 'replicas: 40' },
      { id: 'f2', from: 'ci', to: 'dep', kind: 'sync', label: 'replicas: 3' },
    ],
    steps: [
      { caption: 'At peak, the HPA has set 40 replicas.', active: ['hpa', 'dep', 'f1'], packet: 'f1' },
      {
        caption: 'CI applies the manifest, which still says `replicas: 3`. The ReplicaSet deletes 37 Pods at once.',
        active: ['ci', 'dep', 'f2'],
        failed: ['f2'],
        packet: 'f2',
      },
      {
        caption: 'The HPA sees the high CPU and climbs back. The default policy can double the count every 15 s, but new Pods still need minutes.',
        active: ['hpa', 'dep', 'f1'],
        packet: 'f1',
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '22.5',
  title: 'Autoscaling: HPA and cluster autoscaler',
  minutes: 23,
  objectives: [
    'Predict the scale-out time of a service, and find an HPA defect.',
    'Calculate the replica count that the HPA asks for from the current metric and the target.',
    'Select the Cluster Autoscaler or Karpenter for a cluster, and state the trade-off.',
  ],
  pretest: [
    {
      id: '22.5.p1',
      type: 'numeric',
      exercise: 'estimate',
      prompt:
        'A Deployment has 10 Pods. Their average CPU use is 90% of the CPU request. The HPA target is 60%. How many replicas does the HPA ask for?',
      unit: 'replicas',
      answer: 15,
      tolerance: { kind: 'abs', value: 0 },
      steps: ['Ratio: 90 ÷ 60 = 1.5, outside the 10% tolerance.', 'Desired: ceil(10 × 1.5) = 15 replicas.'],
      explanation: 'The HPA scales in proportion to the ratio of the current value to the target, then rounds up.',
    },
    {
      id: '22.5.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'An HPA scales on CPU utilization. A sidecar container in the Pod has no CPU request. What does the HPA do when the load doubles?',
      options: [
        {
          id: 'a',
          text: 'Nothing. It cannot compute the utilization, so it shows `<unknown>` and takes no action.',
          correct: true,
          why: 'Utilization is use divided by request, and a missing request makes the Pod value undefined.',
        },
        {
          id: 'b',
          text: 'It scales on the main container only.',
          correct: false,
          why: 'A `Resource` metric uses the whole Pod. Only a `ContainerResource` metric selects one container.',
        },
        {
          id: 'c',
          text: 'It scales to `maxReplicas` to be safe.',
          correct: false,
          why: 'The HPA does not guess. With no metric it keeps the current count.',
        },
      ],
      explanation: 'Every container in the Pod needs a CPU request for a CPU utilization HPA. Sidecars count.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'A sale starts at 12:00. Traffic to `catalog-api` goes from 2,000 to 9,000 requests per second in 30 seconds. At 12:00:45 the HPA asks for 40 Pods. 22 of them wait in Pending.',
    },
    {
      kind: 'p',
      text: 'New nodes are Ready at 12:02:30. The p99 latency stays above 2 s from 12:00:20 to 12:03:40. The product team asks why "autoscaling" did not prevent it.',
    },
  ],
  segments: [
    {
      id: '22.5.s1',
      heading: 'The HPA formula and loop',
      blocks: [
        {
          kind: 'p',
          text: 'The {{term:horizontal-pod-autoscaler|HPA}} reads a metric from {{term:metrics-server}} about every 15 s. It computes `desired = ceil(current × currentValue ÷ target)`. It ignores a change inside the {{term:hpa-tolerance|tolerance}} of 10%.',
        },
        {
          kind: 'p',
          text: 'For CPU, the value is use as a percentage of the CPU request: the {{term:target-utilization|target utilization}}. So a container with no CPU request blocks a CPU HPA, with the event `missing request for cpu`. Scale-up is fast: by default it can double the count, or add 4 Pods, every 15 s. Scale-down waits for a {{term:hpa-stabilization-window|stabilization window}} of 300 s.',
        },
        { kind: 'diagram', diagramId: 'd22-5-hpa-loop', caption: 'Step through one HPA loop.' },
      ],
    },
    {
      id: '22.5.s2',
      heading: 'Scale-out is a chain of delays',
      blocks: [
        {
          kind: 'p',
          text: 'Add each delay of the {{term:scale-out-chain|scale-out chain}}. A spike that rises faster than this chain gets slow responses until the chain ends.',
        },
        {
          kind: 'table',
          head: ['Link', 'Typical delay'],
          rows: [
            ['Metric collection and the HPA loop', '15–45 s'],
            ['Scheduling on free room', 'Seconds'],
            ['New node: launch and join', '60–120 s'],
            ['Image pull on a new node', '10–60 s'],
            ['App start and readiness', '10–60 s'],
          ],
        },
        { kind: 'diagram', diagramId: 'd22-5-scaleout-chain', caption: 'Step through the 12:00 sale.' },
        {
          kind: 'ask',
          question: 'Which link of the chain can you remove before the spike, and how?',
          answer:
            'The node launch, which is the longest link. Keep room on the nodes before the spike with placeholder Pods or a higher replica minimum. Then new Pods start in seconds, and nodes arrive in the background.',
        },
      ],
    },
    {
      id: '22.5.s3',
      heading: 'Node autoscalers react to Pending Pods',
      blocks: [
        {
          kind: 'p',
          text: 'The {{term:cluster-autoscaler|Cluster Autoscaler}} and {{term:karpenter|Karpenter}} add nodes when Pods are Pending for lack of room. They use requests, not node CPU use. A node at 95% CPU with no Pending Pod gets no new neighbor.',
        },
        { kind: 'diagram', diagramId: 'd22-5-node-autoscale', caption: 'Both start from the Pending Pods.' },
        {
          kind: 'table',
          head: ['', 'Cluster Autoscaler', 'Karpenter'],
          rows: [
            ['Unit it changes', 'Size of a node group (Auto Scaling group)', 'Single EC2 instances from a {{term:karpenter-nodepool|NodePool}}'],
            ['Instance types', 'One shape per group; many groups for many shapes', 'Picks from many types and spot for each batch of Pods'],
            ['Speed', 'Scan every 10 s, then the group launches', 'Reacts in seconds, launches directly'],
            ['Removal', 'Scale-down of empty or underused nodes', '{{term:node-consolidation|Consolidation}}, also by replacing nodes with cheaper ones'],
            ['Other clouds', 'GKE and AKS autoscalers work this way', 'AKS Node Auto Provisioning; EKS Auto Mode'],
          ],
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'Node removal evicts Pods. It is a voluntary disruption (22.4). Each service needs a PDB that allows at least one disruption. Without it, consolidation moves Pods with no limit.',
        },
      ],
    },
    {
      id: '22.5.s4',
      heading: 'Headroom and the right metric',
      blocks: [
        {
          kind: 'p',
          text: 'To skip the node delay, keep spare room: {{term:placeholder-pod|placeholder Pods}} with a negative {{term:pod-priority|priority}}. A real Pod uses {{term:pod-preemption|preemption}} to take their room at once.',
        },
        { kind: 'diagram', diagramId: 'd22-5-headroom', caption: 'Step through one preemption.' },
        {
          kind: 'p',
          text: 'CPU is a late signal for an I/O-bound service. A queue worker scales better on queue depth or lag, through an {{term:hpa-external-metric|external metric}}, for example with {{term:keda|KEDA}}. Memory is a bad HPA metric for a garbage-collected runtime, because use does not drop after the load drops.',
        },
      ],
    },
    {
      id: '22.5.s5',
      heading: 'The HPA and the manifest',
      blocks: [
        {
          kind: 'p',
          text: 'When an HPA owns the replica count, the applied manifest must not set `spec.replicas`. Otherwise each `kubectl apply` from CI resets the count to the manifest value. A deploy at peak then removes most Pods.',
        },
        { kind: 'diagram', diagramId: 'd22-5-replica-fight', caption: 'Step through a deploy at peak.' },
        {
          kind: 'ask',
          question: 'The Pod count falls from 38 to 3 at 14:02 and climbs back by 14:06. What do you check first?',
          answer:
            'The deploy log at 14:02. A drop to exactly the manifest value at deploy time points to `spec.replicas` in the applied manifest. Remove the field, and let the HPA own the count.',
        },
      ],
    },
  ],
  worked: {
    title: 'Predict the scale-out time for catalog-api and size the headroom',
    problem: [
      {
        kind: 'p',
        text: '`catalog-api` runs 10 Pods at 60% CPU for 2,000 requests per second. The HPA target is 60%, `maxReplicas: 40`. The free room on the nodes fits 8 more Pods. Traffic rises to 9,000 requests per second in 30 s.',
      },
    ],
    steps: [
      {
        text: 'Compute the desired replicas. Load grows 4.5 times, so CPU reaches 270%. ceil(10 × 270 ÷ 60) = 45, capped at 40 by `maxReplicas`.',
        fade: 1,
      },
      {
        text: 'Count the room: 10 Pods run, and 8 more fit. 18 Pods run, and 22 Pods stay Pending until new nodes join.',
        fade: 0,
      },
      {
        text: 'Add the chain: metric 30 s, HPA loop 15 s, new node 90 s, image pull 15 s, start and readiness 30 s. The sum is 180 s, about 3 minutes.',
        fade: 1,
      },
      {
        text: 'Compare with the spike: it rises in 30 s, so about 2.5 minutes of overload are left. Autoscaling alone cannot meet the SLO.',
        fade: 0,
      },
      {
        text: 'Size the headroom for the first 3 minutes: placeholder Pods with room for 22 `catalog-api` Pods, or a higher minimum before the planned sale.',
        fade: 2,
      },
      {
        text: 'Raise `maxReplicas` above the peak need: 45 Pods at 60%, so 50 with a margin.',
        fade: 0,
      },
    ],
    result:
      'The HPA works as designed. The gap is the 3-minute chain, mostly the node launch. Headroom removes the node delay, and the larger `maxReplicas` removes the cap.',
  },
  failureModes: [
    {
      title: 'The HPA does nothing',
      symptom: 'Load grows and latency rises, but the replica count stays flat.',
      signals:
        '`kubectl describe hpa` shows `cpu: <unknown> / 60%` and the event `FailedGetResourceMetric ... failed to get cpu utilization: missing request for cpu in container "envoy" of Pod "catalog-api-7c9d8b6f5-q2w8n"`.',
      fix: 'Set a CPU request on every container, sidecars included. Or use a `ContainerResource` metric for the main container.',
    },
    {
      title: 'Capacity drop at each deploy',
      symptom: 'Errors spike for some minutes after each deploy, only during busy hours.',
      signals:
        'The Pod count falls from 38 to 3 at each CI deploy, then the HPA climbs back over 2–3 minutes. The errors match the deploy times exactly.',
      fix: 'Remove `spec.replicas` from the applied manifest, or set it only at the first create.',
    },
    {
      title: 'Pending Pods that never get a node',
      symptom: 'The HPA asks for more Pods, but the count of Ready Pods stays the same.',
      signals:
        'Pods stay Pending, and the autoscaler logs `pod didn\'t trigger scale-up: 1 max node group size reached`, or Karpenter reports a NodePool limit. Or Pods stay in `ContainerCreating` with `failed to assign an IP address to container`, because the subnet has no free IPs (17.1).',
      fix: 'Raise the node group or NodePool limit, or add subnets. Turn on {{term:prefix-delegation|prefix delegation}} for the VPC CNI when the instance IP limit is the cause.',
    },
  ],
  drill: {
    id: '22.5.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt:
      'An agent set up autoscaling for `catalog-api`. The service must absorb a 4× traffic rise in 30 s. Mark the lines with defects.',
    artifact: {
      title: 'k8s/catalog-api.yaml (agent output). CI runs `kubectl apply -f k8s/` on every merge to main.',
      language: 'yaml',
      lines: [
        'apiVersion: apps/v1',
        'kind: Deployment',
        'metadata: { name: catalog-api, namespace: shop }',
        'spec:',
        '  replicas: 3',
        '  selector: { matchLabels: { app: catalog-api } }',
        '  template:',
        '    metadata: { labels: { app: catalog-api } }',
        '    spec:',
        '      containers:',
        '        - name: api',
        '          image: 123456789012.dkr.ecr.us-east-1.amazonaws.com/catalog-api@sha256:2d7f1b6a',
        '          resources:',
        '            requests: { cpu: 500m, memory: 768Mi }',
        '            limits: { memory: 768Mi }',
        '        - name: envoy',
        '          image: envoyproxy/envoy:v1.31.2',
        '          resources:',
        '            limits: { memory: 256Mi }',
        '---',
        'apiVersion: autoscaling/v2',
        'kind: HorizontalPodAutoscaler',
        'metadata: { name: catalog-api, namespace: shop }',
        'spec:',
        '  scaleTargetRef: { apiVersion: apps/v1, kind: Deployment, name: catalog-api }',
        '  minReplicas: 2',
        '  maxReplicas: 40',
        '  metrics:',
        '    - type: Resource',
        '      resource:',
        '        name: cpu',
        '        target: { type: Utilization, averageUtilization: 90 }',
        '  behavior:',
        '    scaleDown:',
        '      stabilizationWindowSeconds: 300',
        '---',
        'apiVersion: karpenter.sh/v1',
        'kind: NodePool',
        'metadata: { name: general }',
        'spec:',
        '  template:',
        '    spec:',
        '      requirements:',
        '        - { key: karpenter.k8s.aws/instance-category, operator: In, values: ["c", "m"] }',
        '        - { key: karpenter.sh/capacity-type, operator: In, values: ["on-demand"] }',
        '      nodeClassRef: { group: karpenter.k8s.aws, kind: EC2NodeClass, name: default }',
        '  limits: { cpu: "200" }',
        '  disruption:',
        '    consolidationPolicy: WhenEmptyOrUnderutilized',
        '    consolidateAfter: 5m',
      ],
    },
    defects: [
      {
        lines: [5],
        title: 'The manifest sets replicas while the HPA owns the count',
        why: 'CI applies `replicas: 3` on every merge. A deploy during a busy hour cuts the Deployment from, for example, 30 Pods to 3, and the HPA needs minutes to climb back.',
        fix: 'Remove `spec.replicas` from the applied manifest. The HPA `minReplicas` sets the floor.',
      },
      {
        lines: [16, 17, 18, 19],
        title: 'The sidecar has no CPU request, so the CPU metric is unknown',
        why: 'CPU utilization is computed for the whole Pod. The `envoy` container has no CPU request, so the HPA shows `<unknown>` and never scales.',
        fix: 'Add `requests: { cpu: 100m, memory: 256Mi }` to `envoy`. Or use a `ContainerResource` metric on the `api` container.',
      },
      {
        lines: [26, 32],
        title: 'A 90% target and 2 Pods leave no room for the scale-out chain',
        why: 'The chain takes about 3 minutes. At 90% target, a 4× rise means about 360% CPU on the existing Pods before new Pods serve. With a floor of 2, two Pods carry the first minutes of every spike.',
        fix: 'Set the target to 50–60%, a higher `minReplicas` from the base load, and headroom with placeholder Pods for planned events.',
      },
    ],
    decoys: [
      {
        lines: [35],
        why: 'A scale-down stabilization window of 300 s is correct. It stops fast flapping after a spike. It is also the default value.',
      },
    ],
    explanation:
      'The three defects stack. The HPA cannot read its metric, its target leaves no margin even when it can, and CI resets the count at each deploy. Review the HPA, the Deployment, and the deploy pipeline together.',
  },
  retrieval: [
    {
      id: '22.5.r1',
      type: 'drill',
      exercise: 'drill',
      proofs: ['e', 'a'],
      prompt:
        'Failure drill. At 11:00 the platform team turned on sidecar injection for namespace `shop` and restarted its Deployments. At 12:10 `catalog-api` p99 latency passes 2 s during the lunch peak. Find the cause and act.',
      steps: [
        {
          id: 's1',
          situation: [
            {
              kind: 'metric',
              chart: {
                title: 'catalog-api',
                unit: 'value',
                x: ['11:50', '12:00', '12:05', '12:10', '12:15', '12:20'],
                series: [
                  { label: 'requests per second (÷10)', points: [210, 260, 340, 420, 480, 500] },
                  { label: 'replicas', points: [12, 12, 12, 12, 12, 12] },
                  { label: 'p99 latency (ms ÷10)', points: [18, 22, 60, 210, 340, 390] },
                ],
              },
            },
          ],
          prompt: 'What do the graphs show?',
          options: [
            {
              id: 'a',
              text: 'The load more than doubles, but the replica count never moves. The autoscaling did not act.',
              correct: true,
              why: 'A flat replica line under a rising load is the key signal. Find out why the HPA did not act.',
            },
            {
              id: 'b',
              text: 'The nodes are full, so new Pods are Pending.',
              correct: false,
              why: 'Pending Pods would still raise the desired count. Here the replica count itself is flat.',
            },
            {
              id: 'c',
              text: 'A slow dependency makes the latency rise, and scaling would not help.',
              correct: false,
              why: 'This is possible in general, but the latency follows the load here. Check first why the replicas did not change.',
            },
          ],
        },
        {
          id: 's2',
          situation: [
            {
              kind: 'artifact',
              artifact: {
                title: 'kubectl describe hpa catalog-api -n shop (excerpt)',
                language: 'log',
                lines: [
                  'Metrics:                                               ( current / target )',
                  '  resource cpu on pods  (as a percentage of request):  <unknown> / 60%',
                  'Min replicas:                                          12',
                  'Max replicas:                                          60',
                  'Conditions:',
                  '  ScalingActive  False  FailedGetResourceMetric  the HPA was unable to compute the replica count: failed to get cpu utilization: missing request for cpu in container "otel-agent" of Pod "catalog-api-7c9d8b6f5-q2w8n"',
                ],
              },
            },
          ],
          prompt: 'What do you do first?',
          options: [
            {
              id: 'a',
              text: 'Scale the Deployment by hand to 30 replicas now. Then fix the request of the injected sidecar.',
              correct: true,
              why: 'The HPA takes no action while its metric is unknown, so a manual scale holds. It stops the overload in minutes, before the root-cause fix.',
            },
            {
              id: 'b',
              text: 'Delete the `catalog-api` Pods so that they restart with fresh settings.',
              correct: false,
              why: 'The new Pods get the same injected sidecar with no CPU request. The restart also removes capacity at the peak.',
            },
            {
              id: 'c',
              text: 'Raise `maxReplicas` from 60 to 100.',
              correct: false,
              why: 'The HPA is far from its maximum. It does not scale at all, because it cannot compute the metric.',
            },
            {
              id: 'd',
              text: 'Roll back the last `catalog-api` release.',
              correct: false,
              why: 'The change came from the namespace sidecar injection at 11:00, not from the app release. A rollback brings the same sidecar back.',
            },
          ],
        },
        {
          id: 's3',
          situation: [
            {
              kind: 'p',
              text: 'At 12:25 the manual scale holds latency under 300 ms. The sidecar injector sets no resources on `otel-agent`. 14 other services in `shop` use a CPU HPA.',
            },
          ],
          prompt: 'Which follow-up removes the cause?',
          options: [
            {
              id: 'a',
              text: 'Set default CPU and memory requests for the injected sidecar in the injector config, and check every HPA in `shop` for `<unknown>`.',
              correct: true,
              why: 'The fix is at the source of the missing request, and it covers all 15 services. The check finds the HPAs that are blind now.',
            },
            {
              id: 'b',
              text: 'Leave `catalog-api` at 30 replicas permanently.',
              correct: false,
              why: 'The manual count is a mitigation. It wastes capacity at night and fails at the next larger peak.',
            },
            {
              id: 'c',
              text: 'Change the HPA metric to memory.',
              correct: false,
              why: 'Memory is a bad signal for this runtime, and the memory request of the sidecar has the same problem.',
            },
          ],
        },
      ],
      debrief: [
        'A flat replica count under a rising load points to the HPA, not to the nodes.',
        'The HPA condition named the cause: a container with no CPU request, added by a platform change, not by the app release.',
        'The first action was a manual scale, because a blind HPA does not fight it. Restarts and rollbacks did not touch the cause.',
        'The follow-up fixed the injector and checked every HPA in the namespace.',
      ],
      explanation:
        'When autoscaling fails, read the HPA conditions first. A platform change that adds a container can blind every CPU HPA in a namespace.',
    },
    {
      id: '22.5.r2',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d', 'a'],
      prompt:
        'A service needs new nodes to scale out. The delays are: metric collection 30 s, HPA loop 15 s, Karpenter 5 s, EC2 launch and node join 75 s. Then the image pull takes 20 s, and app start plus readiness 40 s. How many seconds pass from the load rise to the first request on a new Pod?',
      unit: 's',
      answer: 185,
      tolerance: { kind: 'ratio', factor: 1.3 },
      steps: [
        'Add the links of the chain: 30 + 15 + 5 + 75 + 20 + 40.',
        'The sum is 185 s, about 3 minutes.',
        'With free room on the nodes, the node and pull links drop out: about 85 s.',
      ],
      explanation:
        'The node launch is the largest link. Headroom on the nodes cuts the chain by more than half.',
    },
    {
      id: '22.5.r3',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c'],
      prompt:
        'An EKS cluster runs 30 services with very different Pod sizes, plus batch jobs that can use spot. The team has 4 hand-sized node groups and often has Pods Pending on one group while another is half empty. Which node autoscaler do you select?',
      options: [
        {
          id: 'a',
          text: 'Karpenter with two NodePools (on-demand for services, spot for batch) and consolidation, plus PDBs on every service.',
          correct: true,
          why: 'Karpenter picks an instance type for each batch of Pending Pods, so mixed sizes stop wasting room. Consolidation moves Pods often, so PDBs must limit it.',
        },
        {
          id: 'b',
          text: 'The Cluster Autoscaler with the same 4 node groups.',
          correct: false,
          why: 'It keeps one shape per group, so the mismatch between Pod sizes and groups stays. It is a valid choice for few, uniform workloads.',
        },
        {
          id: 'c',
          text: 'No node autoscaler: size each node group for the peak.',
          correct: false,
          why: 'This removes the launch delay, but the cluster pays for peak capacity all day.',
        },
        {
          id: 'd',
          text: 'Karpenter with one NodePool that allows only spot capacity for all workloads.',
          correct: false,
          why: 'Spot interruptions (20.5) then hit the latency-critical services. Only interruptible work belongs on spot.',
        },
      ],
      explanation:
        'Karpenter fits mixed Pod sizes and spot well, at the cost of more node churn. The Cluster Autoscaler is simpler for few, uniform node shapes.',
    },
    {
      id: '22.5.r4',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'A Node.js service uses an HPA on memory utilization with a target of 70%. A spike raises the heap, and the HPA scales from 6 to 18 Pods. The spike ends. What happens next?',
      options: [
        {
          id: 'a',
          text: 'The count stays near 18 for a long time, because the heap of each Pod does not shrink after the load drops.',
          correct: true,
          why: 'A garbage-collected runtime keeps the heap it grew. Memory use stays above the target, so the HPA does not scale down.',
        },
        {
          id: 'b',
          text: 'The count returns to 6 after the 300 s stabilization window.',
          correct: false,
          why: 'The window only delays scale-down. The memory metric itself stays high, so no scale-down starts.',
        },
        {
          id: 'c',
          text: 'The HPA oscillates between 6 and 18.',
          correct: false,
          why: 'Oscillation needs a metric that falls. Here the metric stays high.',
        },
      ],
      explanation: 'Scale on a signal that follows the load: request rate, CPU, or queue depth. Memory of a GC runtime does not follow it.',
    },
    {
      id: '22.5.r5',
      type: 'choice',
      exercise: 'recall',
      proofs: ['a'],
      prompt: 'All nodes of a cluster run at 90% CPU. No Pod is Pending. What does Karpenter or the Cluster Autoscaler do?',
      options: [
        {
          id: 'a',
          text: 'Nothing. Node autoscalers add nodes only for Pending Pods that do not fit.',
          correct: true,
          why: 'They work from Pod requests and scheduling failures, not from node CPU. More Pods must come from the HPA first.',
        },
        {
          id: 'b',
          text: 'They add a node, because the CPU is above 80%.',
          correct: false,
          why: 'That is how an Auto Scaling group policy on CPU works. Kubernetes node autoscalers do not read node CPU.',
        },
        {
          id: 'c',
          text: 'They move Pods to bigger nodes.',
          correct: false,
          why: 'Consolidation moves Pods to save cost, not to add CPU. It also works from requests.',
        },
      ],
      explanation: 'Pod autoscaling makes Pods. Node autoscaling makes room for Pods. Each one needs the other.',
    },
  ],
  checklist: [
    'Every container in the Pod has a CPU request when the HPA uses CPU, sidecars and injected containers included.',
    'The applied manifest leaves out `spec.replicas` when an HPA owns the count.',
    'The target is low enough to absorb the load rise during the full scale-out chain.',
    'The metric is a leading signal for this workload: requests or queue depth, not memory.',
    'The node limits and the subnet IPs allow `maxReplicas` Pods.',
  ],
  glossary: [
    'horizontal-pod-autoscaler',
    'metrics-server',
    'target-utilization',
    'hpa-tolerance',
    'hpa-stabilization-window',
    'scale-out-chain',
    'cluster-autoscaler',
    'karpenter',
    'karpenter-nodepool',
    'node-consolidation',
    'placeholder-pod',
    'pod-priority',
    'pod-preemption',
    'hpa-external-metric',
    'keda',
    'prefix-delegation',
  ],
};
