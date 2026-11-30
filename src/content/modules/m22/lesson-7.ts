import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'topology-spread-constraint',
    term: 'Topology spread constraint',
    definition:
      'A Pod spec rule that limits how unevenly matching Pods spread over topology domains, such as zones or nodes. It has a `topologyKey`, a `maxSkew`, and a `whenUnsatisfiable` mode.',
  },
  {
    id: 'topology-key',
    term: 'topologyKey',
    definition:
      'The node label that defines a domain for spread and affinity rules. `topology.kubernetes.io/zone` gives one domain per zone, and `kubernetes.io/hostname` gives one per node.',
  },
  {
    id: 'max-skew',
    term: 'maxSkew',
    definition:
      'The largest allowed difference in matching Pods between the fullest and the emptiest domain. `maxSkew: 1` over 3 zones allows 3/3/2 but not 4/3/2.',
  },
  {
    id: 'do-not-schedule',
    term: 'DoNotSchedule',
    definition:
      'The `whenUnsatisfiable` mode that makes a spread rule hard: the scheduler leaves the Pod Pending when no node keeps the skew within the limit.',
  },
  {
    id: 'schedule-anyway',
    term: 'ScheduleAnyway',
    definition:
      'The `whenUnsatisfiable` mode that makes a spread rule soft: the scheduler prefers nodes that lower the skew, but places the Pod anyway.',
  },
  {
    id: 'pod-anti-affinity',
    term: 'Pod anti-affinity',
    definition:
      'A rule that keeps a Pod away from domains that already run matching Pods. The `required` form is hard and caps the replica count at the number of domains. The `preferred` form is soft.',
  },
  {
    id: 'node-affinity',
    term: 'Node affinity',
    definition:
      'A rule that limits a Pod to nodes with given labels, such as one instance family or one zone. The `required` form is hard, and the `preferred` form is a weight.',
  },
  {
    id: 'k8s-taint',
    term: 'Taint (Kubernetes)',
    definition:
      'A mark on a node that repels Pods that do not tolerate it. `NoSchedule` blocks new Pods. `NoExecute` also evicts running Pods.',
  },
  {
    id: 'k8s-toleration',
    term: 'Toleration (Kubernetes)',
    definition:
      'A Pod spec entry that allows the Pod on nodes with a matching taint. A `tolerationSeconds` value on a `NoExecute` toleration sets how long the Pod stays after the taint appears.',
  },
  {
    id: 'node-notready',
    term: 'NotReady (node)',
    definition:
      'The node condition when the kubelet stops reporting. The node lifecycle controller sets it after the node monitor grace period, about 40–50 s on current versions.',
  },
  {
    id: 'unreachable-taint',
    term: 'Unreachable taint',
    definition:
      'The taint `node.kubernetes.io/unreachable` on a node that stopped reporting. Pods get a default toleration of 300 s for it, so eviction starts 5 minutes after the taint.',
  },
  {
    id: 'k8s-persistent-volume',
    term: 'PersistentVolume (PV)',
    definition:
      'A cluster object for one piece of storage, such as one EBS volume. A zonal volume carries node affinity to its zone, so its Pod can run only there.',
  },
  {
    id: 'k8s-pvc',
    term: 'PersistentVolumeClaim (PVC)',
    definition:
      'A request for storage by a Pod, with a size, an access mode, and a StorageClass. It binds to one PersistentVolume.',
  },
  {
    id: 'k8s-storage-class',
    term: 'StorageClass',
    definition:
      'An object that tells a CSI driver how to make volumes: the provisioner, the volume type, the parameters, and the `volumeBindingMode`.',
    aws: 'StorageClass with the EBS CSI driver (ebs.csi.aws.com)',
    gcp: 'StorageClass with the Persistent Disk CSI driver',
    azure: 'StorageClass with the Azure Disk CSI driver',
  },
  {
    id: 'wait-for-first-consumer',
    term: 'WaitForFirstConsumer',
    definition:
      'A `volumeBindingMode` that delays volume creation until the scheduler places the Pod. The volume is then made in the zone of that node. `Immediate` makes it first, in any zone.',
  },
  {
    id: 'k8s-statefulset',
    term: 'StatefulSet',
    definition:
      'An object for Pods with a stable name and a stable volume each, such as `orders-db-0`. It does not make a second Pod with the same name until the old one is fully gone.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd22-7-soft-spread',
    title: 'Six replicas after a consolidation, with no spread rule',
    cols: 3,
    rows: 1,
    nodes: [
      { id: 'a', kind: 'process', label: 'orders-api x5', sub: 'packed', col: 0, row: 0 },
      { id: 'b', kind: 'process', label: 'orders-api x1', col: 1, row: 0 },
      { id: 'c', kind: 'note', label: 'no Pod', col: 2, row: 0 },
    ],
    edges: [],
    groups: [
      { id: 'za', label: 'us-east-1a', col: 0, row: 0, w: 1, h: 1 },
      { id: 'zb', label: 'us-east-1b', col: 1, row: 0, w: 1, h: 1 },
      { id: 'zc', label: 'us-east-1c', col: 2, row: 0, w: 1, h: 1 },
    ],
    failures: ['a'],
  },
  {
    id: 'd22-7-spread-rules',
    title: 'maxSkew 1 with DoNotSchedule picks the zone',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'na', kind: 'service', label: 'nodes in 1a', sub: '2 Pods', col: 0, row: 0 },
      { id: 'nb', kind: 'service', label: 'nodes in 1b', sub: '2 Pods', col: 1, row: 0 },
      { id: 'nc', kind: 'service', label: 'nodes in 1c', sub: '1 Pod', col: 2, row: 0 },
      { id: 'np', kind: 'process', label: 'new Pod', sub: 'maxSkew 1', col: 1, row: 1 },
    ],
    edges: [
      { id: 's1', from: 'np', to: 'na', kind: 'sync', label: 'skew 2' },
      { id: 's2', from: 'np', to: 'nb', kind: 'sync', label: 'skew 2' },
      { id: 's3', from: 'np', to: 'nc', kind: 'sync', label: 'allowed' },
    ],
    groups: [
      { id: 'za', label: 'zone a', col: 0, row: 0, w: 1, h: 1 },
      { id: 'zb', label: 'zone b', col: 1, row: 0, w: 1, h: 1 },
      { id: 'zc', label: 'zone c', col: 2, row: 0, w: 1, h: 1 },
    ],
    failures: ['s1', 's2'],
  },
  {
    id: 'd22-7-zone-loss',
    title: 'What the cluster does when a zone fails',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'na', kind: 'service', label: 'nodes 1a', sub: 'NotReady', col: 0, row: 0 },
      { id: 'pa', kind: 'process', label: 'Pods in 1a', sub: 'Terminating', col: 0, row: 1 },
      { id: 'nb', kind: 'service', label: 'nodes 1b', col: 1, row: 0 },
      { id: 'pb', kind: 'process', label: 'Pods in 1b', sub: '+ replacements', col: 1, row: 1 },
      { id: 'nc', kind: 'service', label: 'nodes 1c', col: 2, row: 0 },
      { id: 'pc', kind: 'process', label: 'Pods in 1c', sub: '+ replacements', col: 2, row: 1 },
      { id: 'ctl', kind: 'process', label: 'node controller', sub: 'taint, evict', col: 0, row: 2 },
      { id: 'rs', kind: 'note', label: 'ReplicaSet', sub: 'count < desired', col: 1, row: 2 },
    ],
    edges: [
      { id: 'z1', from: 'ctl', to: 'pa', kind: 'sync', label: 'evict' },
      { id: 'z2', from: 'rs', to: 'pb', kind: 'async', label: 'new Pod' },
      { id: 'z3', from: 'rs', to: 'pc', kind: 'async', label: 'new Pod' },
    ],
    groups: [
      { id: 'za', label: 'zone a', col: 0, row: 0, w: 1, h: 2 },
      { id: 'zb', label: 'zone b', col: 1, row: 0, w: 1, h: 2 },
      { id: 'zc', label: 'zone c', col: 2, row: 0, w: 1, h: 2 },
    ],
    steps: [
      {
        caption: '03:20. Zone a fails. Its Pods stop serving at once. The Service still lists them until their readiness changes.',
        active: ['na', 'pa'],
        failed: ['na', 'pa'],
      },
      {
        caption: 'After about 40–50 s, the node controller marks the nodes NotReady and adds the unreachable taint. Their Pods become not ready.',
        active: ['ctl', 'na', 'pa'],
        failed: ['na'],
      },
      {
        caption: 'After the default toleration of 300 s, the controller evicts the Pods. They stay Terminating, because no kubelet can confirm the stop.',
        active: ['ctl', 'pa', 'z1'],
        packet: 'z1',
      },
      {
        caption: 'The ReplicaSet makes replacements in zones b and c, if those zones have room. A hard zone spread rule can keep them Pending, because zone a still counts as an empty domain.',
        active: ['rs', 'pb', 'pc', 'z2', 'z3'],
        packet: 'z2',
      },
    ],
  },
  {
    id: 'd22-7-zonal-volume',
    title: 'A zonal volume pins its Pod to one zone',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'dead', kind: 'service', label: 'node in 1a', sub: 'unreachable', col: 0, row: 0 },
      { id: 'vol', kind: 'datastore', label: 'EBS volume', sub: 'us-east-1a', col: 0, row: 1 },
      { id: 'nb', kind: 'service', label: 'node in 1b', sub: 'free room', col: 1, row: 0 },
      { id: 'pod', kind: 'process', label: 'orders-db-0', sub: 'Pending', col: 2, row: 0 },
      { id: 'sb', kind: 'datastore', label: 'standby in 1b', sub: 'replication', col: 1, row: 1 },
    ],
    edges: [
      { id: 'v1', from: 'pod', to: 'vol', kind: 'link', label: 'claim' },
      { id: 'v2', from: 'pod', to: 'nb', kind: 'sync', label: 'volume zone' },
      { id: 'v3', from: 'vol', to: 'sb', kind: 'async', label: 'WAL stream' },
    ],
    groups: [
      { id: 'za', label: 'zone a (lost)', col: 0, row: 0, w: 1, h: 2 },
      { id: 'zb', label: 'zone b', col: 1, row: 0, w: 2, h: 2 },
    ],
    failures: ['v2', 'dead'],
  },
];

export const lesson: Lesson = {
  id: '22.7',
  title: 'Placement and zone failure',
  minutes: 24,
  objectives: [
    'Find a manifest whose replicas can all land in one zone, and predict Pod scheduling after a zone loss with zonal volumes.',
    'Select `DoNotSchedule` or `ScheduleAnyway` for a zone spread rule, and write the decision with its failure behavior.',
    'Write a placement spec for a service in three zones.',
  ],
  pretest: [
    {
      id: '22.7.p1',
      type: 'choice',
      exercise: 'predict',
      prompt: 'A Deployment has 6 replicas and no spread or affinity rule. The cluster has nodes in 3 zones. Can all 6 Pods end up in one zone?',
      options: [
        {
          id: 'a',
          text: 'Yes. The default spreading is only a preference, and consolidation or a busy zone can pack the Pods into one zone.',
          correct: true,
          why: 'The scheduler default rules use `ScheduleAnyway`. They lose against other scoring, and they do nothing when Pods move later.',
        },
        {
          id: 'b',
          text: 'No. Kubernetes always spreads replicas evenly over zones.',
          correct: false,
          why: 'This is a common belief. Only a spread constraint with `DoNotSchedule` gives a hard guarantee.',
        },
        {
          id: 'c',
          text: 'No. EKS places each node group in one zone, so Pods spread by node group.',
          correct: false,
          why: 'Node groups usually span zones, and Karpenter picks zones per launch. Nothing ties replicas to zones by default.',
        },
      ],
      explanation: 'A service that must survive a zone loss needs its own zone spread rule.',
    },
    {
      id: '22.7.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A single-replica PostgreSQL StatefulSet uses an EBS volume in `us-east-1a`. Zone `us-east-1a` fails. Where does Kubernetes start the database again?',
      options: [
        {
          id: 'a',
          text: 'Nowhere, until the zone returns. The volume exists only in `us-east-1a`, so the Pod cannot run in another zone.',
          correct: true,
          why: 'The PersistentVolume has node affinity to its zone. The scheduler reports a volume node affinity conflict for every node outside it.',
        },
        {
          id: 'b',
          text: 'In another zone within minutes. The EBS CSI driver moves the volume.',
          correct: false,
          why: 'EBS volumes cannot move between zones. Only a snapshot restore makes a copy elsewhere, with data loss since the snapshot.',
        },
        {
          id: 'c',
          text: 'In another zone with an empty volume.',
          correct: false,
          why: 'The claim stays bound to the old volume. The StatefulSet does not make a new empty one.',
        },
      ],
      explanation: 'Recovery from a zone loss for a stateful service comes from replication across zones, not from the volume.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: '`orders-api` has 6 replicas and no spread rule. During a cluster upgrade, Karpenter consolidation packs 5 of the 6 Pods into `us-east-1a`.',
    },
    {
      kind: 'p',
      text: 'At 03:20 zone `us-east-1a` fails. One Pod serves all traffic for 6 minutes. The `orders-db` StatefulSet Pod with an EBS volume in `us-east-1a` stays Pending with `0/8 nodes are available: 8 node(s) had volume node affinity conflict.`',
    },
  ],
  segments: [
    {
      id: '22.7.s1',
      heading: 'Default spreading is soft',
      blocks: [
        {
          kind: 'p',
          text: 'The scheduler has default spread rules: `maxSkew: 3` over nodes and `maxSkew: 5` over zones, both with `ScheduleAnyway`. They are preferences, not rules. Consolidation, node launches, and a busy zone can put most replicas in one zone.',
        },
        { kind: 'diagram', diagramId: 'd22-7-soft-spread', caption: 'The state at 03:19: one zone holds 5 of 6 replicas.' },
        {
          kind: 'p',
          text: 'A Deployment needs its own {{term:topology-spread-constraint|topology spread constraint}} with the {{term:topology-key|topologyKey}} `topology.kubernetes.io/zone`. Karpenter and the scheduler respect it when they place and when they consolidate.',
        },
      ],
    },
    {
      id: '22.7.s2',
      heading: 'Spread constraints and anti-affinity',
      blocks: [
        {
          kind: 'p',
          text: 'The value {{term:max-skew|maxSkew}} `1` allows at most one Pod of difference between zones. {{term:do-not-schedule|DoNotSchedule}} makes the rule hard. {{term:schedule-anyway|ScheduleAnyway}} keeps it a preference.',
        },
        {
          kind: 'artifact',
          artifact: {
            title: 'Zone and node spread for orders-api',
            language: 'yaml',
            lines: [
              'topologySpreadConstraints:',
              '  - maxSkew: 1',
              '    topologyKey: topology.kubernetes.io/zone',
              '    whenUnsatisfiable: ScheduleAnyway',
              '    labelSelector: { matchLabels: { app: orders-api } }',
              '  - maxSkew: 1',
              '    topologyKey: kubernetes.io/hostname',
              '    whenUnsatisfiable: ScheduleAnyway',
              '    labelSelector: { matchLabels: { app: orders-api } }',
            ],
          },
        },
        { kind: 'diagram', diagramId: 'd22-7-spread-rules', caption: 'With a hard rule, only zone c can take the next Pod.' },
        {
          kind: 'table',
          head: ['Tool', 'What it does', 'Risk'],
          rows: [
            ['{{term:pod-anti-affinity|Pod anti-affinity}}, required, on hostname', 'At most one Pod per node', 'Caps replicas at the node count; Pending Pods at scale-out'],
            ['{{term:node-affinity|Node affinity}}', 'Limits the Pod to labeled nodes', 'A narrow rule can leave no node in a zone'],
            ['{{term:k8s-taint|Taint}} and {{term:k8s-toleration|toleration}}', 'Keeps other Pods off special nodes', 'A toleration alone does not attract the Pod'],
          ],
        },
      ],
    },
    {
      id: '22.7.s3',
      heading: 'What happens when a zone fails',
      blocks: [
        {
          kind: 'p',
          text: 'The nodes in the lost zone become {{term:node-notready|NotReady}}. They get the {{term:unreachable-taint|unreachable taint}}, and the default toleration evicts their Pods after 300 s. The Deployment then makes new Pods in the other zones, if they have room.',
        },
        { kind: 'diagram', diagramId: 'd22-7-zone-loss', caption: 'Step through the first 6 minutes of a zone loss.' },
        {
          kind: 'p',
          text: 'A hard zone spread rule can keep the new Pods Pending. The lost zone still has Node objects, so it still counts as a domain. The scheduler does not count Terminating Pods, so that domain looks empty. A new Pod in zone b or c then makes the skew larger than `maxSkew: 1`, and the scheduler rejects it. The surviving zones need room for the full load. This is a short version of static stability (26.8), and it follows the {{term:zone-headroom|zone headroom}} rule of 16.1.',
        },
        {
          kind: 'ask',
          question: 'Replacements need about 6 minutes. What serves the traffic in that time?',
          answer:
            'Only the Pods that already run in the other zones. So the replica count and the spread must be sized for the load after a zone loss, before the zone fails. Autoscaling and rescheduling come too late for the first minutes.',
        },
      ],
    },
    {
      id: '22.7.s4',
      heading: 'Zonal volumes pin Pods',
      blocks: [
        {
          kind: 'p',
          text: 'An EBS volume exists in one zone. Its {{term:k8s-persistent-volume|PersistentVolume}} has node affinity to that zone, so its Pod can run only there. The {{term:k8s-pvc|PersistentVolumeClaim}} stays bound to that volume.',
        },
        {
          kind: 'p',
          text: 'Set the {{term:k8s-storage-class|StorageClass}} to {{term:wait-for-first-consumer|WaitForFirstConsumer}}, so that the volume is made in the zone where the scheduler places the Pod. A {{term:k8s-statefulset|StatefulSet}} does not make a second Pod with the same identity until the old one is gone. After a zone loss its Pod waits.',
        },
        { kind: 'diagram', diagramId: 'd22-7-zonal-volume', caption: 'The Pod cannot follow the free room. The standby can take over.' },
        {
          kind: 'notice',
          level: 'warning',
          text: 'Do not force-delete a stateful Pod on an unreachable node until you confirm that the node is down. If the node still runs, two writers can corrupt the data. After confirmation, use the `node.kubernetes.io/out-of-service` taint so the volume can detach.',
        },
      ],
    },
  ],
  worked: {
    title: 'Make orders-api survive one zone loss and write its placement spec',
    problem: [
      {
        kind: 'p',
        text: '`orders-api` runs 6 Pods at 60% CPU at peak, in 3 zones. The SLO needs CPU at or under 70% per Pod. Make the service survive the loss of one zone with no capacity gap.',
      },
    ],
    steps: [
      {
        text: 'Find the load per Pod at peak: 6 Pods at 60% CPU, so the total load is 360% of one Pod.',
        fade: 0,
      },
      {
        text: 'After a zone loss with an even spread, 4 Pods carry 360%: 90% each. That is above the 70% limit.',
        fade: 1,
      },
      {
        text: 'Raise to 9 replicas, 3 per zone. After a zone loss, 6 Pods carry 360%: 60% each.',
        fade: 1,
      },
      {
        text: 'Add a zone spread rule with `maxSkew: 1` and `ScheduleAnyway`, and a node spread rule.',
        fade: 0,
      },
      {
        text: 'State why the zone rule is soft: in a zone loss, replacements must start in the surviving zones at once. A hard rule can hold them Pending while the lost zone still has Node objects.',
        fade: 2,
      },
      {
        text: 'Write two spec checks. First: "replicas per zone differ by at most one in steady state". Second: "a drill that drains one zone keeps p99 under the SLO".',
        fade: 2,
      },
      {
        text: 'Check that the node limits in each zone allow the extra Pods, and add a PDB so that consolidation does not undo the spread.',
        fade: 0,
      },
    ],
    result:
      'Nine replicas, spread 3/3/3, carry the peak with one zone lost. The soft rule keeps the spread in normal times and does not block recovery. The two checks make the spec testable.',
  },
  failureModes: [
    {
      title: 'All replicas in one zone',
      symptom: 'A zone event drops the capacity of a service to a fraction, although it had 6 replicas.',
      signals:
        '`kubectl get pods -o wide` plus the node zone labels show 5 of 6 Pods in one zone. After the zone fails, one Pod carries all traffic at 100% CPU.',
      fix: 'Add a zone spread constraint and a PDB. Check the spread after each consolidation, for example with a metric of Pods per zone.',
    },
    {
      title: 'Pending replacements after a zone loss',
      symptom: 'The zone is lost, but the replacement Pods do not start in the healthy zones.',
      signals:
        'New Pods stay Pending with `0/8 nodes are available: 3 node(s) had untolerated taint {node.kubernetes.io/unreachable: }, 5 node(s) didn\'t match pod topology spread constraints.` The lost zone still has NotReady nodes.',
      fix: 'Use `ScheduleAnyway` for availability-critical services, or remove the lost nodes. Keep room in the other zones.',
    },
    {
      title: 'Stateful Pod stuck',
      symptom: 'The database Pod does not come back after a zone loss.',
      signals:
        'The new Pod is Pending with `volume node affinity conflict`. The old Pod is Terminating on an unreachable node, and the StatefulSet makes no replacement.',
      fix: 'Fail over to the replica in another zone. Do not force-delete the Pod until the node is confirmed down, because two writers on one volume can corrupt data.',
    },
  ],
  drill: {
    id: '22.7.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt:
      'An agent wrote the placement for `orders-api` and `orders-db` and a short design note. The cluster has 3 zones and uses Karpenter. The service must survive one zone loss. Mark the lines with defects.',
    artifact: {
      title: 'k8s/orders.yaml and docs/orders-placement.md (agent output)',
      language: 'text',
      lines: [
        '# k8s/orders.yaml',
        'apiVersion: apps/v1',
        'kind: Deployment',
        'metadata: { name: orders-api, namespace: shop }',
        'spec:',
        '  replicas: 6',
        '  selector: { matchLabels: { app: orders-api } }',
        '  template:',
        '    metadata: { labels: { app: orders-api } }',
        '    spec:',
        '      affinity:',
        '        podAntiAffinity:',
        '          preferredDuringSchedulingIgnoredDuringExecution:',
        '            - weight: 100',
        '              podAffinityTerm:',
        '                topologyKey: kubernetes.io/hostname',
        '                labelSelector: { matchLabels: { app: orders-api } }',
        '      containers:',
        '        - name: api',
        '          image: 123456789012.dkr.ecr.us-east-1.amazonaws.com/orders-api@sha256:8c4e1f2d',
        '---',
        'apiVersion: storage.k8s.io/v1',
        'kind: StorageClass',
        'metadata: { name: gp3 }',
        'provisioner: ebs.csi.aws.com',
        'volumeBindingMode: Immediate',
        'parameters: { type: gp3, encrypted: "true" }',
        '---',
        'apiVersion: apps/v1',
        'kind: StatefulSet',
        'metadata: { name: orders-db, namespace: shop }',
        'spec:',
        '  replicas: 1',
        '  serviceName: orders-db',
        '  selector: { matchLabels: { app: orders-db } }',
        '  template: { metadata: { labels: { app: orders-db } }, spec: { containers: [{ name: postgres, image: "postgres:16.4" }] } }',
        '  volumeClaimTemplates:',
        '    - metadata: { name: data }',
        '      spec: { storageClassName: gp3, accessModes: [ReadWriteOnce], resources: { requests: { storage: 200Gi } } }',
        '',
        '# docs/orders-placement.md',
        '- orders-api: 6 replicas, spread over nodes by anti-affinity, so a node or a zone failure is covered.',
        '- orders-db: in a zone failure, Kubernetes moves the StatefulSet Pod and its volume to a healthy zone within minutes.',
      ],
    },
    defects: [
      {
        lines: [6, 42],
        title: 'No zone spread rule, and a wrong claim in the note',
        why: 'The anti-affinity spreads over nodes only. Nothing keeps the 6 Pods out of one zone, and consolidation can pack them there. The note claims zone coverage that the manifest does not give.',
        fix: 'Add a `topologySpreadConstraints` entry on `topology.kubernetes.io/zone` with `maxSkew: 1`. Size the replicas so that the Pods in two zones carry the peak, for example 9.',
      },
      {
        lines: [26],
        title: 'The StorageClass binds volumes before scheduling',
        why: 'With `Immediate`, the EBS volume is made in some zone before the scheduler places the Pod. The Pod must then run in that zone. That zone may have no free node, or no node that the other placement rules of the Pod allow, so the Pod stays Pending.',
        fix: 'Set `volumeBindingMode: WaitForFirstConsumer`, so the volume is made in the zone of the chosen node.',
      },
      {
        lines: [33, 43],
        title: 'A single-replica database on a zonal volume',
        why: 'An EBS volume cannot leave its zone, and the StatefulSet waits for the old Pod. In a zone loss, `orders-db` stays down until the zone returns. The note promises a recovery that cannot happen.',
        fix: 'Run a replica in another zone with replication and a failover plan (19.8, 21.3), or use a managed Multi-AZ database. Correct the note.',
      },
    ],
    decoys: [
      {
        lines: [13, 14],
        why: 'Preferred hostname anti-affinity with weight 100 is correct. It spreads Pods over nodes but never blocks scheduling when nodes are few.',
      },
    ],
    explanation:
      'Placement defects are invisible until a zone fails. Check the spread over zones and the binding mode of each zonal volume. Compare every recovery claim in the design note with what the objects can do.',
  },
  retrieval: [
    {
      id: '22.7.r1',
      type: 'choice',
      exercise: 'tradeoff',
      justify: true,
      proofs: ['c'],
      prompt:
        'Decision note. `checkout-api` runs 9 replicas in 3 zones and must keep serving after one zone loss. Select the `whenUnsatisfiable` mode of its zone spread rule, and write the failure behavior that you accept.',
      options: [
        {
          id: 'a',
          text: '`ScheduleAnyway`, plus 9 replicas sized for two zones and a check of Pods per zone after each consolidation.',
          correct: true,
          why: 'Replacements start in the surviving zones at once during a zone loss. The accepted cost: in normal times the spread can drift, so a check must find it.',
        },
        {
          id: 'b',
          text: '`DoNotSchedule`, because a hard rule always keeps the spread even.',
          correct: false,
          why: 'During a zone loss, the lost zone still counts as a domain. Replacements can stay Pending, the opposite of the goal.',
        },
        {
          id: 'c',
          text: 'No spread rule, because the scheduler default spreads over zones.',
          correct: false,
          why: 'The default zone rule allows a skew of 5 and is soft. 9 replicas can still end up mostly in one zone.',
        },
        {
          id: 'd',
          text: 'Required Pod anti-affinity on the zone key.',
          correct: false,
          why: 'This allows only one Pod per zone, so the Deployment cannot run more than 3 replicas.',
        },
      ],
      explanation:
        'A hard rule protects the steady-state spread but can block recovery. A soft rule never blocks, but needs a check. For a stateless service that must recover fast, select the soft rule and the check.',
    },
    {
      id: '22.7.r2',
      type: 'written',
      exercise: 'spec',
      proofs: ['c'],
      prompt:
        'Write the placement spec for `payments-api` in 3 zones. The peak load equals 8 Pods at 65% CPU. The SLO needs CPU at or under 70% per Pod, and upgrades drain nodes. State the NFRs and the checks.',
      modelAnswer: [
        'Capacity: the load is 8 × 65% = 520% of one Pod. Two zones must carry it at 70% or less, so 8 Pods in two zones: 12 replicas, 4 per zone.',
        'Zone spread: `maxSkew: 1` on `topology.kubernetes.io/zone` with `ScheduleAnyway`, because replacements must start in any zone during a loss.',
        'Node spread: `maxSkew: 1` on `kubernetes.io/hostname`, soft.',
        'PDB: `maxUnavailable: 1`, so drains and consolidation keep the spread and never block an upgrade.',
        'Check 1: in steady state, Pods per zone differ by at most one (a metric with an alert).',
        'Check 2: a quarterly drill that drains one zone keeps p99 under the SLO.',
      ],
      rubric: [
        { id: 'r1', text: 'The replica count comes from the load that two zones must carry, with the numbers shown.' },
        { id: 'r2', text: 'A zone spread rule with a stated hard or soft choice and its reason.' },
        { id: 'r3', text: 'A PDB that allows at least one disruption.' },
        { id: 'r4', text: 'A check for the spread in steady state.' },
        { id: 'r5', text: 'A zone-loss drill with a measurable pass condition.' },
      ],
      passCount: 4,
      explanation: 'A placement spec gives the numbers for the zone-loss case, the rules that keep the spread, and the tests that prove both.',
    },
    {
      id: '22.7.r3',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['a', 'd'],
      prompt:
        'A zone fails at 03:20:00. The cluster uses the default node monitor grace period (about 50 s on current versions) and the default unreachable toleration. About how many seconds pass until the ReplicaSet creates the replacement Pods?',
      unit: 's',
      answer: 350,
      tolerance: { kind: 'ratio', factor: 1.3 },
      steps: [
        'The node controller marks the nodes NotReady after about 40–50 s.',
        'The default toleration for the unreachable taint is 300 s.',
        'Eviction, and so the replacements, start at about 50 + 300 = 350 s, almost 6 minutes.',
      ],
      explanation:
        'For about 6 minutes, only the Pods that already run in the surviving zones serve. Size and spread for that window.',
    },
    {
      id: '22.7.r4',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a', 'e'],
      prompt:
        'During a zone outage, `orders-db-0` is Terminating on an unreachable node in `us-east-1a`. An engineer proposes `kubectl delete pod orders-db-0 --force --grace-period=0` to get it running again. What do you answer?',
      options: [
        {
          id: 'a',
          text: 'Not yet. First confirm that the node is down. Even then, the new Pod cannot start outside `us-east-1a`, so fail over to the standby instead.',
          correct: true,
          why: 'If the node still runs, a second Pod can write to the same data. The volume is zonal, so the force-delete gives no recovery in another zone anyway.',
        },
        {
          id: 'b',
          text: 'Yes. The force-delete lets the StatefulSet start the Pod in a healthy zone.',
          correct: false,
          why: 'The Pod needs its volume, which exists only in the lost zone. It goes Pending with a volume node affinity conflict.',
        },
        {
          id: 'c',
          text: 'Yes, but scale the StatefulSet to 2 first.',
          correct: false,
          why: 'A second replica of a single-primary database is not a standby. It gets its own empty volume and no data.',
        },
      ],
      explanation:
        'A force-delete removes the safety check of the StatefulSet. Use it only after the node is confirmed down, and do not expect it to move zonal data.',
    },
    {
      id: '22.7.r5',
      type: 'choice',
      exercise: 'recall',
      proofs: ['e'],
      prompt:
        'After a zone loss, replacement Pods stay Pending with `didn\'t match pod topology spread constraints`. The service uses `DoNotSchedule` on the zone key. Which action restores capacity fastest?',
      options: [
        {
          id: 'a',
          text: 'Change the rule to `ScheduleAnyway`, or remove the Node objects of the lost zone after you confirm they are gone.',
          correct: true,
          why: 'Either change stops the lost zone from blocking placement. The Pods then start in the surviving zones.',
        },
        {
          id: 'b',
          text: 'Delete the Pending Pods so that they are scheduled again.',
          correct: false,
          why: 'The ReplicaSet makes identical Pods with the same rule, and they stay Pending for the same reason.',
        },
        {
          id: 'c',
          text: 'Raise `maxReplicas` on the HPA.',
          correct: false,
          why: 'More Pods with the same rule also stay Pending. Placement is the limit, not the count.',
        },
      ],
      explanation: 'A hard spread rule is a recovery risk. Decide the mode before an incident, and know how to remove the block during one.',
    },
  ],
  checklist: [
    'Each replicated service has a zone spread rule with a stated hard or soft choice.',
    'After one zone loss, the remaining replicas carry the peak load within the SLO.',
    'Each zonal volume uses a StorageClass with `WaitForFirstConsumer`.',
    'The design says how a stateful service recovers from a zone loss, with replication, not volume movement.',
    'A force-delete step in a runbook requires confirmation that the node is down.',
  ],
  glossary: [
    'topology-spread-constraint',
    'topology-key',
    'max-skew',
    'do-not-schedule',
    'schedule-anyway',
    'pod-anti-affinity',
    'node-affinity',
    'k8s-taint',
    'k8s-toleration',
    'node-notready',
    'unreachable-taint',
    'k8s-persistent-volume',
    'k8s-pvc',
    'k8s-storage-class',
    'wait-for-first-consumer',
    'k8s-statefulset',
  ],
};
