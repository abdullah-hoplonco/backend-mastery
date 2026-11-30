import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'k8s-rbac',
    term: 'RBAC (Kubernetes)',
    definition:
      'The Kubernetes authorizer that allows an API request when a binding gives the user, group, or service account a matching rule. Rules only add rights. There is no deny rule.',
    aws: 'EKS access entries map IAM principals to Kubernetes users and groups',
    gcp: 'IAM plus Kubernetes RBAC on GKE',
    azure: 'Microsoft Entra ID with Kubernetes RBAC or Azure RBAC',
  },
  {
    id: 'k8s-role',
    term: 'Role (Kubernetes)',
    definition: 'A list of rules (API groups, resources, verbs) that applies inside one namespace.',
  },
  {
    id: 'clusterrole',
    term: 'ClusterRole',
    definition:
      'A list of rules that a ClusterRoleBinding grants in all namespaces, or that a RoleBinding reuses in one namespace. It also covers cluster objects such as nodes.',
  },
  {
    id: 'rolebinding',
    term: 'RoleBinding',
    definition: 'An object that grants a Role or a ClusterRole to subjects inside one namespace only.',
  },
  {
    id: 'clusterrolebinding',
    term: 'ClusterRoleBinding',
    definition: 'An object that grants a ClusterRole to subjects in every namespace of the cluster.',
  },
  {
    id: 'service-account-token',
    term: 'Service account token',
    definition:
      'A short-lived signed token that the kubelet mounts into a Pod at `/var/run/secrets/kubernetes.io/serviceaccount/token`. Code in the Pod uses it to call the API server as the service account.',
  },
  {
    id: 'automount-sa-token',
    term: 'automountServiceAccountToken',
    definition:
      'A field on the Pod or the service account. With `false`, the kubelet does not mount the token, so code in the Pod cannot call the API server as that account.',
  },
  {
    id: 'pod-security-admission',
    term: 'Pod Security Admission',
    definition:
      'The built-in admission check that applies a Pod Security Standard to each namespace from its labels, in the modes `enforce`, `audit`, and `warn`. It replaced PodSecurityPolicy, removed in 1.25.',
  },
  {
    id: 'pod-security-standards',
    term: 'Pod Security Standards',
    definition:
      'Three levels of Pod settings. `privileged` allows everything. `baseline` blocks known escalations, such as privileged containers and `hostPath`. `restricted` also requires non-root, no privilege escalation, dropped capabilities, and a seccomp profile.',
  },
  {
    id: 'hostpath-volume',
    term: 'hostPath volume',
    definition:
      'A volume that mounts a file or folder of the node into the Pod. A mount of `/` or `/var/lib/kubelet` exposes the node credentials and the data of other Pods.',
  },
  {
    id: 'network-policy',
    term: 'NetworkPolicy',
    definition:
      'A namespace object that allows connections to or from selected Pods, by Pod labels, namespace labels, IP blocks, and ports. The CNI enforces it. A Pod that no policy selects allows all traffic.',
    aws: 'VPC CNI network policy (turned on in the add-on), Cilium, or Calico',
    gcp: 'GKE Dataplane V2',
    azure: 'Azure CNI powered by Cilium',
  },
  {
    id: 'lateral-movement',
    term: 'Lateral movement',
    definition:
      'An attacker who controls one component uses its access to reach other components: other Pods, the node, the API server, databases, or the cloud account.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd22-8-rbac',
    title: 'Two bindings for one service account',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'sa', kind: 'client', label: 'SA renderer', sub: 'ns reports', col: 0, row: 0 },
      { id: 'rb', kind: 'note', label: 'RoleBinding', sub: 'ns reports', col: 1, row: 0 },
      { id: 'role', kind: 'note', label: 'Role', sub: 'get configmaps', col: 2, row: 0 },
      { id: 'crb', kind: 'note', label: 'CR binding', sub: 'all namespaces', col: 1, row: 1 },
      { id: 'cr', kind: 'note', label: 'ClusterRole', sub: 'list secrets', col: 2, row: 1 },
      { id: 'sec', kind: 'datastore', label: 'all Secrets', sub: 'every namespace', col: 3, row: 1 },
    ],
    edges: [
      { id: 'b1', from: 'sa', to: 'rb', kind: 'link' },
      { id: 'b2', from: 'rb', to: 'role', kind: 'link', label: 'grants' },
      { id: 'b3', from: 'sa', to: 'crb', kind: 'link' },
      { id: 'b4', from: 'crb', to: 'cr', kind: 'link', label: 'grants' },
      { id: 'b5', from: 'cr', to: 'sec', kind: 'sync', label: 'list' },
    ],
    failures: ['b5'],
  },
  {
    id: 'd22-8-pod-escape',
    title: 'From a privileged Pod to the node and beyond',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'sh', kind: 'process', label: 'shell in Pod', sub: 'privileged', col: 0, row: 0 },
      { id: 'host', kind: 'service', label: 'node files', sub: 'mounted at /host', col: 1, row: 0 },
      { id: 'creds', kind: 'note', label: 'kubelet creds', sub: '/var/lib/kubelet', col: 2, row: 0 },
      { id: 'other', kind: 'process', label: 'other Pods', sub: 'same node', col: 3, row: 0 },
      { id: 'api', kind: 'service', label: 'API server', col: 2, row: 1 },
    ],
    edges: [
      { id: 'x1', from: 'sh', to: 'host', kind: 'sync', label: 'hostPath /' },
      { id: 'x2', from: 'host', to: 'creds', kind: 'link' },
      { id: 'x3', from: 'creds', to: 'api', kind: 'sync', label: 'node identity' },
      { id: 'x4', from: 'host', to: 'other', kind: 'sync', label: 'read volumes' },
    ],
    groups: [{ id: 'g-node', label: 'node boundary', col: 0, row: 0, w: 4, h: 1 }],
    steps: [
      { caption: 'An attacker gets a shell in `report-renderer` through a code execution bug.', active: ['sh'] },
      {
        caption: 'The `hostPath` mount of `/` shows the node files at `/host`, including `/host/var/lib/kubelet`.',
        active: ['sh', 'host', 'x1'],
        packet: 'x1',
      },
      {
        caption: 'The kubelet credentials give the attacker the node identity at the API server. The container boundary no longer holds.',
        active: ['host', 'creds', 'api', 'x2', 'x3'],
        failed: ['g-node'],
        packet: 'x3',
      },
      {
        caption: 'The volumes, logs, and service account tokens of the other Pods on the node are readable too.',
        active: ['host', 'other', 'x4'],
        packet: 'x4',
      },
    ],
  },
  {
    id: 'd22-8-netpol',
    title: 'Network policies across three namespaces',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'gw', kind: 'process', label: 'gateway Pod', col: 0, row: 0 },
      { id: 'pay', kind: 'process', label: 'payments-api', col: 1, row: 0 },
      { id: 'db', kind: 'datastore', label: 'payments DB', sub: 'port 5432', col: 1, row: 1 },
      { id: 'rep', kind: 'process', label: 'report-renderer', col: 2, row: 0 },
    ],
    edges: [
      { id: 'n1', from: 'gw', to: 'pay', kind: 'sync', label: 'allowed' },
      { id: 'n2', from: 'pay', to: 'db', kind: 'sync', label: 'allowed' },
      { id: 'n3', from: 'rep', to: 'db', kind: 'sync', label: 'denied' },
    ],
    groups: [
      { id: 'g-web', label: 'ns web', col: 0, row: 0, w: 1, h: 2 },
      { id: 'g-pay', label: 'ns payments', col: 1, row: 0, w: 1, h: 2 },
      { id: 'g-rep', label: 'ns reports', col: 2, row: 0, w: 1, h: 2 },
    ],
    failures: ['n3'],
  },
  {
    id: 'd22-8-lateral-paths',
    title: 'Three paths out of one compromised Pod',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'api', kind: 'service', label: 'API server', sub: 'Secrets', col: 1, row: 0 },
      { id: 'pod', kind: 'process', label: 'compromised Pod', sub: 'report-renderer', col: 1, row: 1 },
      { id: 'node', kind: 'service', label: 'node', sub: 'kubelet, Pods', col: 0, row: 2 },
      { id: 'db', kind: 'datastore', label: 'payments DB', col: 2, row: 2 },
      { id: 'imds', kind: 'external', label: 'IMDS', sub: '169.254.169.254', col: 2, row: 0 },
    ],
    edges: [
      { id: 'l1', from: 'pod', to: 'api', kind: 'sync', label: 'token' },
      { id: 'l2', from: 'pod', to: 'node', kind: 'sync', label: 'hostPath' },
      { id: 'l3', from: 'pod', to: 'db', kind: 'sync', label: 'no netpol' },
      { id: 'l4', from: 'pod', to: 'imds', kind: 'sync', label: 'open egress' },
    ],
    failures: ['l1', 'l2', 'l3', 'l4'],
  },
];

export const lesson: Lesson = {
  id: '22.8',
  title: 'RBAC, pod security, and network policy',
  minutes: 25,
  objectives: [
    'Find three workload-security defects in agent-written manifests, and state the lateral-movement path that each one opens.',
    'Predict the effect of a `restricted` Pod Security Admission label on a namespace with a privileged Pod.',
    'Predict which connections a set of NetworkPolicies allows.',
  ],
  pretest: [
    {
      id: '22.8.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A service account has a Role with `create` on `pods` in namespace `billing`, and no rule for Secrets. Can code with its token read the Secrets of `billing`?',
      options: [
        {
          id: 'a',
          text: 'Yes. It can create a Pod that mounts any Secret of the namespace, and read the files.',
          correct: true,
          why: 'Pod creation is not checked against Secret read rights. Any Secret, and any service account, of the namespace can go into the new Pod.',
        },
        {
          id: 'b',
          text: 'No. RBAC denies Secret reads, because no rule allows them.',
          correct: false,
          why: 'The API never gets a Secret read from this token. The kubelet mounts the Secret for the new Pod.',
        },
        {
          id: 'c',
          text: 'Only if the namespace has the `privileged` Pod Security label.',
          correct: false,
          why: 'Mounting a Secret volume is allowed at every Pod Security level, also `restricted`.',
        },
      ],
      explanation: '`create` on Pods is equal to read access on every Secret and every service account of the namespace.',
    },
    {
      id: '22.8.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A NetworkPolicy selects the `report-renderer` Pods and has only ingress rules. Its `policyTypes` lists only `Ingress`. Can the Pods open connections to the payments database?',
      options: [
        {
          id: 'a',
          text: 'Yes. The policy isolates ingress only, so egress stays open to every destination.',
          correct: true,
          why: 'A direction becomes default deny only when a policy lists it in `policyTypes`. Egress is not listed.',
        },
        {
          id: 'b',
          text: 'No. A NetworkPolicy denies all traffic that it does not allow.',
          correct: false,
          why: 'It denies only the directions it lists. This is the most common NetworkPolicy defect.',
        },
        {
          id: 'c',
          text: 'Only if the database is in the same namespace.',
          correct: false,
          why: 'With egress open, namespaces do not matter. Any Pod IP and any external address is reachable.',
        },
      ],
      explanation: 'Check `policyTypes` on every policy. A policy with ingress rules only does not limit egress.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'A remote code execution bug in `report-renderer` gives an attacker a shell in one Pod. The Pod has a service account token with `list` on Secrets in all namespaces. It runs privileged with a `hostPath` mount of `/`, and no network policy limits it.',
    },
    {
      kind: 'p',
      text: 'Within 20 minutes the attacker reads the payments database password from a Secret and connects to the database from the same Pod. Each step used a setting that an agent wrote and a reviewer approved.',
    },
  ],
  segments: [
    {
      id: '22.8.s1',
      heading: 'RBAC',
      blocks: [
        {
          kind: 'p',
          text: '{{term:k8s-rbac|Kubernetes RBAC}} works with four objects. A {{term:k8s-role|Role}} grants verbs on resources in one namespace. A {{term:clusterrole|ClusterRole}} grants them cluster-wide or for reuse. A {{term:rolebinding|RoleBinding}} or a {{term:clusterrolebinding|ClusterRoleBinding}} gives them to a user, a group, or a service account.',
        },
        { kind: 'diagram', diagramId: 'd22-8-rbac', caption: 'The second binding reaches every Secret of the cluster.' },
        {
          kind: 'table',
          head: ['High-risk grant', 'Why'],
          rows: [
            ['`*` verbs or `*` resources', 'Includes every future resource and verb'],
            ['`get` or `list` on `secrets`', 'Reads every credential in scope; `list` returns the values too'],
            ['`create` on `pods`', 'Mounts any Secret and any service account of the namespace'],
            ['`bind`, `escalate`, `impersonate`', 'Grants itself or acts as a stronger identity'],
            ['Any ClusterRoleBinding for a workload', 'Turns one compromised Pod into a cluster-wide problem'],
          ],
        },
        {
          kind: 'p',
          text: 'Each Pod gets a {{term:service-account-token|service account token}} by default. Set {{term:automount-sa-token|automountServiceAccountToken}} to `false` when the app does not call the Kubernetes API.',
        },
      ],
    },
    {
      id: '22.8.s2',
      heading: 'Pod Security Admission',
      blocks: [
        {
          kind: 'p',
          text: '{{term:pod-security-admission|Pod Security Admission}} reads namespace labels. Each label sets one of the {{term:pod-security-standards|Pod Security Standards}}, `privileged`, `baseline`, or `restricted`, in the mode `enforce`, `audit`, or `warn`.',
        },
        {
          kind: 'artifact',
          artifact: {
            title: 'Namespace labels for a restricted namespace',
            language: 'yaml',
            lines: [
              'metadata:',
              '  name: reports',
              '  labels:',
              '    pod-security.kubernetes.io/enforce: restricted',
              '    pod-security.kubernetes.io/enforce-version: latest',
              '    pod-security.kubernetes.io/warn: restricted',
              '    pod-security.kubernetes.io/audit: restricted',
            ],
          },
        },
        {
          kind: 'p',
          text: '`baseline` blocks {{term:privileged-container|privileged containers}}, host namespaces, and {{term:hostpath-volume|hostPath volumes}}. `restricted` also requires non-root, `allowPrivilegeEscalation: false`, all capabilities dropped, and a seccomp profile. `enforce` checks new Pods only: running Pods continue.',
        },
        { kind: 'diagram', diagramId: 'd22-8-pod-escape', caption: 'Step through the escape that `baseline` would block.' },
        {
          kind: 'ask',
          question: 'An operator adds `enforce: restricted` to a namespace where a privileged Deployment runs. What happens now, and at the next deploy?',
          answer:
            'Now: the API server returns warnings that list the violating Pods, and they keep running. At the next rollout, the ReplicaSet cannot create Pods: its events show `FailedCreate ... violates PodSecurity "restricted:latest"`. The Deployment apply itself succeeds, so CI can look green.',
        },
      ],
    },
    {
      id: '22.8.s3',
      heading: 'NetworkPolicy',
      blocks: [
        {
          kind: 'p',
          text: 'With no policy, every Pod can connect to every Pod in the cluster. When any {{term:network-policy|NetworkPolicy}} selects a Pod for ingress or egress, that direction becomes {{term:default-deny|default deny}} for that Pod. The allowed set is then the union of all matching rules.',
        },
        { kind: 'diagram', diagramId: 'd22-8-netpol', caption: 'Only the listed paths stay open.' },
        {
          kind: 'artifact',
          artifact: {
            title: 'Default deny for a namespace, with DNS allowed',
            language: 'yaml',
            lines: [
              'apiVersion: networking.k8s.io/v1',
              'kind: NetworkPolicy',
              'metadata: { name: default-deny, namespace: reports }',
              'spec:',
              '  podSelector: {}',
              '  policyTypes: ["Ingress", "Egress"]',
              '  egress:',
              '    - to:',
              '        - namespaceSelector: { matchLabels: { kubernetes.io/metadata.name: kube-system } }',
              '          podSelector: { matchLabels: { k8s-app: kube-dns } }',
              '      ports: [{ protocol: UDP, port: 53 }, { protocol: TCP, port: 53 }]',
            ],
          },
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'A NetworkPolicy does nothing when the CNI does not enforce it. On EKS, turn on the network policy feature of the VPC CNI, or use Cilium or Calico. Prove it with a test that expects a blocked connection.',
        },
      ],
    },
    {
      id: '22.8.s4',
      heading: 'Lateral movement paths',
      blocks: [
        {
          kind: 'p',
          text: 'Review each defect as a path of {{term:lateral-movement|lateral movement}} from one compromised Pod. The token and RBAC lead to the API and the Secrets. Privilege and host mounts lead to the node and its other Pods. An open network leads to the databases and the metadata service.',
        },
        { kind: 'diagram', diagramId: 'd22-8-lateral-paths', caption: 'One fix for each path breaks it.' },
        {
          kind: 'ask',
          question: 'The team can fix only one path this week. Which path do you close first in the scenario, and why?',
          answer:
            'The ClusterRoleBinding on Secrets. It gives every credential of every namespace with one API call, from any Pod that has the token, and it is a one-line delete. Close the host mount and the network paths next.',
        },
      ],
    },
  ],
  worked: {
    title: 'Harden the reports namespace',
    problem: [
      {
        kind: 'p',
        text: 'Make sure that a shell in `report-renderer` reaches only what the renderer needs. It needs ingress from the gateway and writes to its bucket with its own pod identity.',
      },
    ],
    steps: [
      {
        text: 'List the paths: the token and RBAC, the host, and the network.',
        fade: 0,
      },
      {
        text: 'Set `automountServiceAccountToken: false`, and delete the ClusterRoleBinding. The renderer reads its TLS certificate from a mounted Secret, so it needs no API access.',
        fade: 1,
      },
      {
        text: 'Label the namespace with `warn: restricted` first, fix the reported Pods, then set `enforce: restricted`.',
        fade: 0,
      },
      {
        text: 'Remove `privileged` and the `hostPath` volume, and ship the fonts in the image. Set `runAsNonRoot: true`, drop all capabilities, and set `seccompProfile: RuntimeDefault`.',
        fade: 1,
      },
      {
        text: 'Add a default-deny NetworkPolicy for ingress and egress, with DNS allowed to CoreDNS on port 53 over UDP and TCP.',
        fade: 0,
      },
      {
        text: 'Allow ingress from the gateway namespace on port 8080, and egress only to the S3 endpoint and the Pod Identity agent. The metadata service stays blocked.',
        fade: 2,
      },
      {
        text: 'Predict the reach of the attacker now: the allowed S3 path, with the narrow role of the renderer. Nothing else.',
        fade: 2,
      },
    ],
    result:
      'Each path has one control: no token, a `restricted` namespace, and a default-deny network. A new code execution bug in the renderer now exposes only what the renderer itself must do.',
  },
  failureModes: [
    {
      title: 'The policy has no effect',
      symptom: 'A penetration test reaches the payments database from `reports`, although a deny policy exists.',
      signals:
        'A test Pod in `reports` runs `nc -zv payments-db.payments 5432` and connects. The VPC CNI add-on config has no `enableNetworkPolicy: "true"`, and no network policy agent runs on the nodes.',
      fix: 'Turn on enforcement in the CNI. Add a connectivity test to CI that expects this connection to fail.',
    },
    {
      title: 'The enforce label breaks deploys',
      symptom: 'A rollout makes no new Pods after the security team labels the namespace. The old Pods keep running.',
      signals:
        'ReplicaSet events show `Error creating: pods "report-renderer-7d4f9c8b6-" is forbidden: violates PodSecurity "restricted:latest": allowPrivilegeEscalation != false (container "renderer" must set securityContext.allowPrivilegeEscalation=false)`.',
      fix: 'Start with `warn` and `audit`, fix the workloads, then turn on `enforce`.',
    },
    {
      title: 'DNS breaks after default deny',
      symptom: 'Every outbound call of a namespace fails right after a default-deny egress policy is applied.',
      signals: 'App logs show `getaddrinfo EAI_AGAIN payments-api.payments.svc.cluster.local`. CoreDNS gets no queries from the namespace.',
      fix: 'Allow egress to the CoreDNS Pods on port 53 over UDP and TCP, in the same change as the default deny.',
    },
  ],
  drill: {
    id: '22.8.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt:
      'An agent wrote the manifests for `report-renderer`. The renderer serves the gateway, reads its own TLS certificate, and needs some fonts. Mark the lines with defects.',
    artifact: {
      title: 'k8s/report-renderer.yaml (agent output)',
      language: 'yaml',
      lines: [
        'apiVersion: v1',
        'kind: Namespace',
        'metadata:',
        '  name: reports',
        '  labels:',
        '    pod-security.kubernetes.io/enforce: privileged   # the renderer needs host fonts',
        '---',
        'apiVersion: v1',
        'kind: ServiceAccount',
        'metadata: { name: report-renderer, namespace: reports }',
        '---',
        'apiVersion: rbac.authorization.k8s.io/v1',
        'kind: ClusterRole',
        'metadata: { name: report-renderer-secrets }',
        'rules:',
        '  - apiGroups: [""]',
        '    resources: ["secrets"]',
        '    verbs: ["get", "list"]',
        '---',
        'apiVersion: rbac.authorization.k8s.io/v1',
        'kind: ClusterRoleBinding',
        'metadata: { name: report-renderer-secrets }',
        'roleRef: { apiGroup: rbac.authorization.k8s.io, kind: ClusterRole, name: report-renderer-secrets }',
        'subjects:',
        '  - { kind: ServiceAccount, name: report-renderer, namespace: reports }   # to read its own TLS certificate',
        '---',
        'apiVersion: apps/v1',
        'kind: Deployment',
        'metadata: { name: report-renderer, namespace: reports }',
        'spec:',
        '  replicas: 3',
        '  selector: { matchLabels: { app: report-renderer } }',
        '  template:',
        '    metadata: { labels: { app: report-renderer } }',
        '    spec:',
        '      serviceAccountName: report-renderer',
        '      containers:',
        '        - name: renderer',
        '          image: 123456789012.dkr.ecr.us-east-1.amazonaws.com/report-renderer@sha256:e3a91c07',
        '          securityContext:',
        '            privileged: true',
        '            readOnlyRootFilesystem: true',
        '          volumeMounts:',
        '            - { name: host-root, mountPath: /host, readOnly: true }   # font files from the node',
        '            - { name: tmp, mountPath: /tmp }',
        '      volumes:',
        '        - { name: host-root, hostPath: { path: / } }',
        '        - { name: tmp, emptyDir: {} }',
        '---',
        'apiVersion: networking.k8s.io/v1',
        'kind: NetworkPolicy',
        'metadata: { name: report-renderer, namespace: reports }',
        'spec:',
        '  podSelector: { matchLabels: { app: report-renderer } }',
        '  policyTypes: ["Ingress"]',
        '  ingress:',
        '    - from: [{ namespaceSelector: { matchLabels: { kubernetes.io/metadata.name: gateway } } }]',
        '      ports: [{ port: 8080 }]',
      ],
    },
    defects: [
      {
        lines: [18, 21],
        title: 'Security: cluster-wide read of all Secrets',
        why: 'The ClusterRoleBinding gives `get` and `list` on Secrets in every namespace. `list` returns the values. One shell in the renderer reads every credential of the cluster. Path: token → API server → all Secrets.',
        fix: 'Delete the ClusterRole and the binding. Mount the TLS certificate Secret as a volume, and set `automountServiceAccountToken: false`.',
      },
      {
        lines: [6, 41, 44, 47],
        title: 'Security: privileged container with the node root mounted',
        why: 'A privileged container is root on the node, and `readOnly` on the mount does not stop it. The mount of `/` exposes the kubelet credentials and the data of other Pods. The namespace label allows all of it. Path: Pod → node → other Pods and the API.',
        fix: 'Ship the fonts in the image. Remove `privileged` and the `hostPath` volume, and label the namespace `enforce: restricted`.',
      },
      {
        lines: [55],
        title: 'Security: egress is not limited',
        why: '`policyTypes` lists only `Ingress`, so all egress stays open: to the payments database, to other services, and to the metadata service. Path: Pod → network → databases and IMDS.',
        fix: 'Set `policyTypes: ["Ingress", "Egress"]`, and allow egress only to DNS, the S3 endpoint, and the Pod Identity agent.',
      },
    ],
    decoys: [
      {
        lines: [42, 45],
        why: '`readOnlyRootFilesystem: true` with an `emptyDir` at `/tmp` is correct. The app gets a writable scratch path, and the image stays read-only.',
      },
    ],
    explanation:
      'All three defects came with a plausible comment: certificates, fonts, gateway access. Review each one as a path from a compromised Pod, and ask whether the stated need requires that much access. Here none of them did.',
  },
  retrieval: [
    {
      id: '22.8.r1',
      type: 'match',
      exercise: 'label',
      proofs: ['a', 'b'],
      diagramId: 'd22-8-lateral-paths',
      prompt: 'Match each path out of the compromised Pod in the diagram to the control that breaks it.',
      pairs: [
        { id: 'a', left: 'token → API server → Secrets', right: 'No token mount, and no cluster-wide Secret grant' },
        { id: 'b', left: 'hostPath → node → other Pods', right: 'Namespace labeled `enforce: restricted`, no privileged Pods' },
        { id: 'c', left: 'open network → payments DB', right: 'Default-deny egress with an enforcing CNI' },
        { id: 'd', left: 'open network → IMDS', right: 'Egress block for the metadata IP and IMDS hop limit 1' },
      ],
      explanation: 'One control per path. A review that names the path also names the fix.',
    },
    {
      id: '22.8.r2',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'The namespace `reports` runs a privileged Deployment. An operator applies the label `pod-security.kubernetes.io/enforce: restricted`. What happens?',
      options: [
        {
          id: 'a',
          text: 'The label is applied with warnings. The running Pods continue. At the next rollout, the ReplicaSet cannot create the new Pods.',
          correct: true,
          why: '`enforce` checks Pod creation only. It never stops running Pods, so the break comes at the next deploy, eviction, or node drain.',
        },
        {
          id: 'b',
          text: 'The API server rejects the label, because a Pod violates it.',
          correct: false,
          why: 'The label is accepted. The API server only returns warnings that list the violating Pods.',
        },
        {
          id: 'c',
          text: 'The kubelet stops the privileged Pods at once.',
          correct: false,
          why: 'Pod Security Admission is an admission check. It does not act on running Pods.',
        },
        {
          id: 'd',
          text: 'Nothing, because Deployments are exempt.',
          correct: false,
          why: 'The check applies to the Pods that the ReplicaSet creates, so Deployments are affected at their next Pod creation.',
        },
      ],
      explanation: 'Roll out Pod Security with `warn` and `audit` first, so that the break does not appear later during an unrelated deploy or drain.',
    },
    {
      id: '22.8.r3',
      type: 'choice',
      exercise: 'predict',
      multiple: true,
      proofs: ['a'],
      prompt:
        'Namespace `payments` has two policies on its database Pods. Policy 1: `policyTypes: ["Ingress"]`, ingress from Pods with `app: payments-api` in the same namespace on 5432. Policy 2: `policyTypes: ["Ingress"]`, ingress from namespace `monitoring` on 9187. The CNI enforces policies. Which connections succeed? Select all that apply.',
      options: [
        {
          id: 'a',
          text: '`payments-api` Pod in `payments` → database on 5432.',
          correct: true,
          why: 'Policy 1 allows it.',
        },
        {
          id: 'b',
          text: 'Prometheus in `monitoring` → database exporter on 9187.',
          correct: true,
          why: 'Policy 2 allows it. Allowed sets are the union of all policies that select the Pod.',
        },
        {
          id: 'c',
          text: 'Prometheus in `monitoring` → database on 5432.',
          correct: false,
          why: 'Policy 2 allows only port 9187 from `monitoring`. No policy allows 5432 from there.',
        },
        {
          id: 'd',
          text: '`report-renderer` in `reports` → database on 5432.',
          correct: false,
          why: 'The database Pods are selected for ingress, so ingress is default deny. No rule allows `reports`.',
        },
        {
          id: 'e',
          text: 'Database Pod → S3 endpoint over HTTPS.',
          correct: true,
          why: 'Neither policy lists `Egress`, so egress from the database Pods stays open.',
        },
      ],
      explanation: 'Each direction is open until a policy lists it. Then only the union of the rules is allowed, per port.',
    },
    {
      id: '22.8.r4',
      type: 'defect',
      exercise: 'review',
      proofs: ['b'],
      prompt:
        'Review the network policies for namespace `reports`. The renderer must get traffic from the gateway on 8080 and must call S3 over HTTPS. It gets AWS credentials through EKS Pod Identity. The CNI enforces policies. Mark the defects, or approve the change if it has none.',
      artifact: {
        title: 'k8s/reports-netpol.yaml (agent output)',
        language: 'yaml',
        lines: [
          'apiVersion: networking.k8s.io/v1',
          'kind: NetworkPolicy',
          'metadata: { name: default-deny, namespace: reports }',
          'spec:',
          '  podSelector: {}',
          '  policyTypes: ["Ingress", "Egress"]',
          '---',
          'apiVersion: networking.k8s.io/v1',
          'kind: NetworkPolicy',
          'metadata: { name: allow-dns, namespace: reports }',
          'spec:',
          '  podSelector: {}',
          '  policyTypes: ["Egress"]',
          '  egress:',
          '    - to:',
          '        - namespaceSelector: { matchLabels: { kubernetes.io/metadata.name: kube-system } }',
          '          podSelector: { matchLabels: { k8s-app: kube-dns } }',
          '      ports: [{ protocol: UDP, port: 53 }, { protocol: TCP, port: 53 }]',
          '---',
          'apiVersion: networking.k8s.io/v1',
          'kind: NetworkPolicy',
          'metadata: { name: renderer, namespace: reports }',
          'spec:',
          '  podSelector: { matchLabels: { app: report-renderer } }',
          '  policyTypes: ["Ingress", "Egress"]',
          '  ingress:',
          '    - from: [{ namespaceSelector: { matchLabels: { kubernetes.io/metadata.name: gateway } } }]',
          '      ports: [{ protocol: TCP, port: 8080 }]',
          '  egress:',
          '    - to: [{ ipBlock: { cidr: 0.0.0.0/0, except: [10.0.0.0/8, 169.254.169.254/32] } }]',
          '      ports: [{ protocol: TCP, port: 443 }]',
          '    - to: [{ ipBlock: { cidr: 169.254.170.23/32 } }]   # EKS Pod Identity agent on the node',
          '      ports: [{ protocol: TCP, port: 80 }]',
        ],
      },
      defects: [],
      decoys: [
        {
          lines: [5],
          why: '`podSelector: {}` selects every Pod in the namespace. In a default-deny policy with no rules, that is the intent.',
        },
        {
          lines: [30],
          why: 'Egress to `0.0.0.0/0` on 443 only, with the VPC range and the metadata IP excluded. The S3 endpoint has public IPs, so this allows S3 but no in-cluster Pod and no IMDS.',
        },
        {
          lines: [32],
          why: 'This is not the instance metadata service. `169.254.170.23` is the EKS Pod Identity agent, and the SDK needs it on port 80 to get the role credentials of the renderer.',
        },
      ],
      explanation:
        'Approve. Ingress and egress are default deny, DNS works over UDP and TCP, and the gateway reaches port 8080. Egress is HTTPS to public addresses plus the Pod Identity agent. A tighter design lists the published S3 IP ranges instead of `0.0.0.0/0`, because a NetworkPolicy cannot name a prefix list or a host name. This one has no blocking defect.',
    },
    {
      id: '22.8.r5',
      type: 'choice',
      exercise: 'recall',
      multiple: true,
      proofs: ['b'],
      prompt: 'Which RBAC grants to a workload service account are high-risk? Select all that apply.',
      options: [
        {
          id: 'a',
          text: '`create` on `pods` in its namespace.',
          correct: true,
          why: 'A new Pod can mount any Secret and any service account of the namespace.',
        },
        {
          id: 'b',
          text: '`list` on `secrets` in its namespace.',
          correct: true,
          why: '`list` returns the full Secret objects, values included, not only the names.',
        },
        {
          id: 'c',
          text: '`get` on one named ConfigMap in its namespace (with `resourceNames`).',
          correct: false,
          why: 'This is a narrow, read-only grant of non-secret config. It is the right shape for a workload.',
        },
        {
          id: 'd',
          text: '`impersonate` on `serviceaccounts`.',
          correct: true,
          why: 'The holder can act as any service account in scope, including stronger ones.',
        },
        {
          id: 'e',
          text: '`get` on `leases` for leader election in its namespace.',
          correct: false,
          why: 'Lease access is the normal, narrow pattern for leader election. Writes are needed too, but they reach no credential.',
        },
      ],
      explanation: 'High-risk grants lead to credentials or to stronger identities. Narrow grants name one resource and one namespace.',
    },
  ],
  checklist: [
    'No workload service account has cluster-wide rights, Secret reads, Pod create, or wildcards.',
    'The service account token is mounted only where the app calls the Kubernetes API.',
    'Each application namespace is labeled `restricted` (or `baseline` with a written reason) in `enforce` mode.',
    'Each namespace has default-deny ingress and egress, with DNS allowed.',
    'The cluster CNI enforces NetworkPolicy, and a test proves it.',
  ],
  glossary: [
    'k8s-rbac',
    'k8s-role',
    'clusterrole',
    'rolebinding',
    'clusterrolebinding',
    'service-account-token',
    'automount-sa-token',
    'pod-security-admission',
    'pod-security-standards',
    'hostpath-volume',
    'network-policy',
    'lateral-movement',
  ],
};
