import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'compute-isolation-option',
    term: 'Compute isolation option',
    definition:
      'One of four ways to separate tenant workloads in compute: shared Pods, a namespace per tenant, dedicated nodes per tier, or a cluster per tenant. Each option shares a different layer: process, kernel, control plane, or nothing.',
  },
  {
    id: 'dedicated-node-pool',
    term: 'Dedicated node pool',
    definition:
      'A group of nodes that only one tenant or tier can use. Taints keep other Pods off, and tolerations with node affinity put the tier Pods on.',
    aws: 'EKS managed node group or Karpenter NodePool with taints',
    gcp: 'GKE node pool with taints',
    azure: 'AKS node pool with taints',
  },
  {
    id: 'sandboxed-runtime',
    term: 'Sandboxed runtime',
    definition:
      'A container runtime that gives each Pod its own kernel boundary, such as a micro-VM or a user-space kernel. A container escape then reaches only the sandbox, not the node.',
    aws: 'EKS on Fargate',
    gcp: 'GKE Sandbox (gVisor)',
    azure: 'AKS Pod Sandboxing (Kata Containers)',
  },
  {
    id: 'fargate-micro-vm',
    term: 'Micro-VM (Fargate)',
    definition:
      'The small virtual machine that EKS on Fargate starts for each Pod. The Pod has its own kernel and its own VPC address. DaemonSets and privileged containers do not run on Fargate.',
    aws: 'AWS Fargate (one isolation boundary per Pod)',
  },
  {
    id: 'cost-per-tenant',
    term: 'Cost per tenant',
    definition:
      'The monthly cost of a tier divided by the number of tenants in it. It has a fixed share (the tier floor divided by tenants) and a variable part (the resources that the tenant uses).',
  },
  {
    id: 'fixed-cost-per-cluster',
    term: 'Fixed cost per cluster',
    definition:
      'The monthly cost that a cluster has before it serves any traffic. It includes the control plane, NAT gateways, minimum nodes per zone, add-ons, and a load balancer. A cluster per tenant multiplies it by the tenant count.',
    aws: 'EKS control plane $0.10 per hour in standard support, $0.60 in extended support',
  },
  {
    id: 'stranded-capacity',
    term: 'Stranded capacity',
    definition:
      'Paid capacity that no other workload can use, because a tenant or tier reserves it. Dedicated node pools at low utilization are the usual example.',
  },
  {
    id: 'tier-rule',
    term: 'Tier rule',
    definition:
      'The written rule that decides which tenants get which isolation tier, for example "dedicated nodes only for tenants with a contract clause". It keeps the expensive tier from becoming the default.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd37-2-isolation-ladder',
    title: 'Four compute isolation options and what each shares',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'a1', kind: 'process', label: 'tenant-api Pod', sub: 'tenants A + B', col: 0, row: 0 },
      { id: 'an', kind: 'note', label: 'process', sub: 'is shared', col: 0, row: 2 },
      { id: 'b1', kind: 'process', label: 'Pod tenant A', sub: 'ns tenant-a', col: 1, row: 0 },
      { id: 'b2', kind: 'process', label: 'Pod tenant B', sub: 'ns tenant-b', col: 1, row: 1 },
      { id: 'bn', kind: 'note', label: 'kernel', sub: 'is shared', col: 1, row: 2 },
      { id: 'c1', kind: 'process', label: 'Pod std tier', sub: 'shared nodes', col: 2, row: 0 },
      { id: 'c2', kind: 'process', label: 'Pod ent tier', sub: 'tainted nodes', col: 2, row: 1 },
      { id: 'cn', kind: 'note', label: 'control plane', sub: 'is shared', col: 2, row: 2 },
      { id: 'd1', kind: 'process', label: 'Pod tenant A', sub: 'cluster A', col: 3, row: 0 },
      { id: 'd2', kind: 'process', label: 'Pod tenant B', sub: 'cluster B', col: 3, row: 1 },
      { id: 'dn', kind: 'note', label: 'no compute', sub: 'is shared', col: 3, row: 2 },
    ],
    edges: [
      { id: 'lb', from: 'b1', to: 'b2', kind: 'link', label: 'same node' },
      { id: 'lc', from: 'c1', to: 'c2', kind: 'link', label: 'same API' },
    ],
    groups: [
      { id: 'g1', label: 'Shared Pods', col: 0, row: 0, w: 1, h: 2 },
      { id: 'g2', label: 'ns per tenant', col: 1, row: 0, w: 1, h: 2 },
      { id: 'g3', label: 'nodes per tier', col: 2, row: 0, w: 1, h: 2 },
      { id: 'g4', label: 'cluster/tenant', col: 3, row: 0, w: 1, h: 2 },
    ],
    steps: [
      {
        caption: 'Shared Pods: one Deployment serves all tenants. Isolation is only in the code and the data layer.',
        active: ['g1', 'a1', 'an'],
      },
      {
        caption: 'Namespace per tenant: RBAC, ResourceQuota, and NetworkPolicy separate tenants. Their Pods still share nodes and one kernel per node.',
        active: ['g2', 'b1', 'b2', 'lb', 'bn'],
      },
      {
        caption: 'Dedicated nodes per tier: taints and tolerations keep a tier on its own nodes. The tiers still share the control plane and the network.',
        active: ['g3', 'c1', 'c2', 'lc', 'cn'],
      },
      {
        caption: 'Cluster per tenant: separate control plane, nodes, and network. The data stores, the account, and the pipeline can still be shared.',
        active: ['g4', 'd1', 'd2', 'dn'],
      },
    ],
  },
  {
    id: 'd37-2-shared-kernel',
    title: 'Untrusted code on a shared kernel and in micro-VMs',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'pa', kind: 'process', label: 'Pod tenant A', sub: 'customer JS', col: 0, row: 0 },
      { id: 'pb', kind: 'process', label: 'Pod tenant B', sub: 'customer JS', col: 1, row: 0 },
      { id: 'k', kind: 'note', label: 'one kernel', sub: 'per node', col: 0, row: 1 },
      { id: 'tok', kind: 'note', label: 'B SA token', sub: 'on node disk', col: 1, row: 1 },
      { id: 'fa', kind: 'process', label: 'Pod tenant A', sub: 'micro-VM 1', col: 2, row: 0 },
      { id: 'fb', kind: 'process', label: 'Pod tenant B', sub: 'micro-VM 2', col: 3, row: 0 },
      { id: 'ka', kind: 'note', label: 'kernel 1', col: 2, row: 1 },
      { id: 'kb', kind: 'note', label: 'kernel 2', col: 3, row: 1 },
    ],
    edges: [
      { id: 'esc', from: 'pa', to: 'pb', kind: 'sync', label: 'escape' },
      { id: 'k1', from: 'pa', to: 'k', kind: 'link' },
      { id: 'k2', from: 'pb', to: 'tok', kind: 'link' },
      { id: 'k3', from: 'fa', to: 'ka', kind: 'link' },
      { id: 'k4', from: 'fb', to: 'kb', kind: 'link' },
    ],
    groups: [
      { id: 'gn', label: 'EC2 node', col: 0, row: 0, w: 2, h: 2 },
      { id: 'gf', label: 'Fargate', col: 2, row: 0, w: 2, h: 2 },
    ],
    steps: [
      {
        caption: 'Two tenants run customer code on one EC2 node. Namespaces and RBAC separate them in the API, but both use the same kernel.',
        active: ['gn', 'pa', 'pb', 'k', 'k1'],
      },
      {
        caption: 'A kernel bug lets the code in Pod A escape to the node. It now runs as root on the node.',
        active: ['pa', 'pb'],
        failed: ['esc'],
        packet: 'esc',
      },
      {
        caption: 'Root on the node reads the files of every Pod on it, including the service account token of tenant B.',
        active: ['pb', 'tok', 'k2'],
        failed: ['tok'],
      },
      {
        caption: 'On Fargate, each Pod runs in its own micro-VM with its own kernel. An escape reaches only that micro-VM.',
        active: ['gf', 'fa', 'fb', 'ka', 'kb', 'k3', 'k4'],
      },
    ],
  },
  {
    id: 'd37-2-sizing-chain',
    title: 'Sizing chain for the shared cluster',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'n1', kind: 'note', label: '6,000 ÷ 300', sub: '= 20 Pods', col: 0, row: 0 },
      { id: 'n2', kind: 'note', label: '× 3 ÷ 2 zones', sub: '= 30 Pods', col: 1, row: 0 },
      { id: 'n3', kind: 'note', label: '+ 4 system', sub: '= 34 vCPU', col: 2, row: 0 },
      { id: 'n4', kind: 'note', label: '÷ 6 vCPU/node', sub: '= 6 nodes', col: 2, row: 1 },
      { id: 'n5', kind: 'note', label: 'check 58 Pods', sub: 'per node', col: 1, row: 1 },
      { id: 'n6', kind: 'note', label: 'check IPs', sub: 'per subnet', col: 0, row: 1 },
    ],
    edges: [
      { id: 's1', from: 'n1', to: 'n2', kind: 'link' },
      { id: 's2', from: 'n2', to: 'n3', kind: 'link' },
      { id: 's3', from: 'n3', to: 'n4', kind: 'link' },
      { id: 's4', from: 'n4', to: 'n5', kind: 'link' },
      { id: 's5', from: 'n5', to: 'n6', kind: 'link' },
    ],
    steps: [
      { caption: 'Start from the load test: one Pod serves 300 requests/s at 60% CPU. Peak 6,000 requests/s needs 20 Pods.', active: ['n1'] },
      {
        caption: 'Survive the loss of one of three zones: 20 Pods must fit in two zones, so 10 per zone and 30 in total.',
        active: ['n1', 'n2', 's1'],
        packet: 's1',
      },
      { caption: 'Sum the requests: 30 × 1 vCPU for the API and 4 vCPU for system Pods gives 34 vCPU.', active: ['n2', 'n3', 's2'], packet: 's2' },
      {
        caption: 'Divide by the usable vCPU per node after reserved CPU, DaemonSets, and an 80% packing target: about 6 on an m7i.2xlarge.',
        active: ['n3', 'n4', 's3'],
        packet: 's3',
      },
      { caption: 'Check the Pod limit per node: 58 on an m7i.2xlarge with the VPC CNI. About 6 Pods per node is far below it.', active: ['n4', 'n5', 's4'] },
      { caption: 'Check the subnet addresses for all Pods, nodes, and warm ENIs at the tenant target, not at launch.', active: ['n5', 'n6', 's5'] },
    ],
  },
  {
    id: 'd37-2-tier-placement',
    title: 'Tier placement per tenant',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 't', kind: 'client', label: 'Tenant request', sub: 'tenant id', col: 0, row: 0 },
      { id: 'map', kind: 'datastore', label: 'placement map', sub: 'tenant → tier', col: 1, row: 0 },
      { id: 'std', kind: 'service', label: 'shared tier', sub: 'pool + Fargate', col: 2, row: 0 },
      { id: 'ent', kind: 'service', label: 'enterprise tier', sub: 'dedicated nodes', col: 2, row: 1 },
      { id: 'mv', kind: 'note', label: 'move = migration', sub: 'data, DNS, IAM', col: 1, row: 1 },
    ],
    edges: [
      { id: 'q1', from: 't', to: 'map', kind: 'sync', label: 'lookup' },
      { id: 'q2', from: 'map', to: 'std', kind: 'sync', label: 'standard' },
      { id: 'q3', from: 'map', to: 'ent', kind: 'sync', label: 'enterprise' },
      { id: 'q4', from: 'mv', to: 'ent', kind: 'link' },
    ],
    steps: [
      { caption: 'Each request carries a tenant id. The placement map returns the tier of that tenant.', active: ['t', 'map', 'q1'], packet: 'q1' },
      { caption: 'Standard tenants go to the shared tier. Their customer code runs in Fargate micro-VMs.', active: ['map', 'std', 'q2'], packet: 'q2' },
      {
        caption: 'Enterprise tenants with a contract clause go to dedicated nodes and a silo database. A move between tiers is a migration for one tenant.',
        active: ['map', 'ent', 'q3', 'mv', 'q4'],
        packet: 'q3',
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '37.2',
  title: 'Decide: multi-tenant SaaS on Kubernetes',
  minutes: 25,
  objectives: [
    'Estimate cluster size and cost per tenant within 2x, and write the decision on the tenant isolation model.',
    'Compare shared Pods, namespace per tenant, dedicated nodes per tier, and cluster per tenant for kernel sharing, noisy-neighbor risk, cost, and operations load.',
    'Predict the first limit that the design reaches as tenants grow from 400 to 1,200.',
  ],
  pretest: [
    {
      id: '37.2.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'Pods of tenant A and tenant B run on one EC2 node, in separate namespaces with RBAC and an enforced default-deny NetworkPolicy. Code in a tenant A Pod escapes its container through a kernel bug. What can it reach?',
      options: [
        {
          id: 'a',
          text: 'Every Pod on that node, including the files and service account tokens of tenant B.',
          correct: true,
          why: 'Namespaces, RBAC, and NetworkPolicy are API and network controls. After an escape, the code runs on the node kernel that both tenants share.',
        },
        {
          id: 'b',
          text: 'Nothing outside tenant A, because the NetworkPolicy blocks it.',
          correct: false,
          why: 'NetworkPolicy filters Pod network traffic. It does not stop a process on the node from reading the disk and memory of other Pods.',
        },
        {
          id: 'c',
          text: 'Only the tenant A namespace, because RBAC limits its service account.',
          correct: false,
          why: 'RBAC limits calls to the Kubernetes API. An escaped process does not need the API to read files on the node.',
        },
        {
          id: 'd',
          text: 'Only other Pods of tenant A on the node.',
          correct: false,
          why: 'The kernel does not know about tenants. Every Pod on the node is in reach.',
        },
      ],
      explanation:
        'Soft isolation separates tenants in the API. Customer code needs a kernel boundary too: a sandbox or nodes that only one tenant or tier uses.',
    },
    {
      id: '37.2.p2',
      type: 'choice',
      exercise: 'recall',
      prompt:
        'A design gives each tenant its own EKS cluster. Which cost grows with the tenant count even when every tenant is idle?',
      options: [
        {
          id: 'a',
          text: 'The fixed cost of each cluster: control plane, NAT gateways, minimum nodes, and a load balancer.',
          correct: true,
          why: 'Each cluster pays these before it serves a request. 400 clusters pay them 400 times.',
        },
        {
          id: 'b',
          text: 'Only the vCPU and memory that the tenant Pods request.',
          correct: false,
          why: 'Requested resources are the variable part. They are near zero for an idle tenant, but the fixed part stays.',
        },
        {
          id: 'c',
          text: 'Data transfer to the internet.',
          correct: false,
          why: 'Data transfer follows traffic. An idle tenant sends almost nothing.',
        },
        {
          id: 'd',
          text: 'Nothing: managed Kubernetes charges only for running Pods.',
          correct: false,
          why: 'EKS charges for each control plane per hour, and nodes and NAT gateways run all month.',
        },
      ],
      explanation:
        'Split every cost into a fixed and a variable part. The isolation model decides how many times you pay the fixed part.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'After the 37.1 review, the agent proposes "one EKS cluster per tenant for full isolation". Product forecasts 1,200 tenants in 18 months. Peak traffic is 6,000 requests/s. Three enterprise tenants have a contract clause for "dedicated infrastructure".',
    },
    {
      kind: 'p',
      text: 'Customer transform jobs run customer-written JavaScript. A load test shows that one `tenant-api` Pod with 1 vCPU and 2 GiB serves 300 requests/s at 60% CPU. You must size the platform, price it per tenant, and write the isolation decision.',
    },
  ],
  segments: [
    {
      id: '37.2.s1',
      heading: 'Four compute isolation options',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:compute-isolation-option|compute isolation option}} decides which layer two tenants share. The data layer has its own options: silo, bridge, and pool. This lesson adds the compute layer.',
        },
        { kind: 'diagram', diagramId: 'd37-2-isolation-ladder', caption: 'Step through the four options from most shared to least shared.' },
        {
          kind: 'table',
          head: ['Option', 'Shares', 'Noisy-neighbor risk', 'Cost per tenant', 'Operations load'],
          rows: [
            ['Shared Pods', 'Process, nodes, kernel', 'High: one hot tenant slows all', 'Lowest', 'One fleet'],
            ['Namespace per tenant', 'Nodes and kernel', 'Medium: `ResourceQuota` caps requests', 'Low', 'Per-tenant objects at scale'],
            ['Dedicated nodes per tier', 'Control plane, network', 'Low between tiers', 'Medium; stranded capacity', 'Node pools per tier'],
            ['Cluster per tenant', 'No compute; data and pipeline may be shared', 'None in compute', 'Highest: fixed cost × tenants', 'Upgrades × clusters'],
          ],
        },
        {
          kind: 'p',
          text: 'A {{term:dedicated-node-pool|dedicated node pool}} uses a {{term:k8s-taint|taint}} to keep other Pods off. The tier Pods carry a {{term:k8s-toleration|toleration}} and {{term:node-affinity|node affinity}}, so they land only there.',
        },
      ],
    },
    {
      id: '37.2.s2',
      heading: 'Untrusted code and the shared kernel',
      blocks: [
        {
          kind: 'p',
          text: 'Namespaces, RBAC, and NetworkPolicy are soft isolation. A {{term:container-escape|container escape}} on a shared node reaches every Pod on that node. Customer-supplied code therefore needs a {{term:sandboxed-runtime|sandboxed runtime}} or nodes that one tenant or tier uses alone.',
        },
        { kind: 'diagram', diagramId: 'd37-2-shared-kernel', caption: 'Step through an escape on a shared node, then the same Pods on Fargate.' },
        {
          kind: 'p',
          text: 'EKS on Fargate starts a {{term:fargate-micro-vm|micro-VM}} for each Pod. Each Pod has its own kernel and its own VPC address. DaemonSets, privileged containers, and `hostNetwork` do not run there. A queue-driven job pool fits these limits.',
        },
        {
          kind: 'ask',
          question: 'Why not put all customer jobs on one dedicated node pool and call it isolated?',
          answer:
            'A node pool for "all customer code" still mixes tenants on each node. It isolates customer code from the platform, not one tenant from another. An escape in one job still reaches the other jobs on that node.',
        },
      ],
    },
    {
      id: '37.2.s3',
      heading: 'The sizing chain',
      blocks: [
        {
          kind: 'p',
          text: 'Size the cluster in a fixed order. Start from measured Pod capacity, add zone {{term:headroom|headroom}}, sum the requests, divide by usable node capacity, and then check the limits that are not CPU.',
        },
        { kind: 'diagram', diagramId: 'd37-2-sizing-chain', caption: 'Each step of the chain, with the numbers for 6,000 requests/s.' },
        {
          kind: 'list',
          ordered: true,
          items: [
            'Pods from the load test at the target utilization.',
            'Zone loss: Pods for the peak must fit in the zones that remain.',
            'Sum of requests: application Pods plus system Pods.',
            '{{term:allocatable|Allocatable}} minus {{term:daemonset|DaemonSet}} requests, times a {{term:bin-packing|bin-packing}} target.',
            'Check {{term:max-pods-per-node|max Pods per node}} and subnet addresses at the tenant target.',
          ],
        },
        {
          kind: 'ask',
          question: 'Why multiply by 3/2 and not add one extra Pod?',
          answer:
            'A zone failure removes a third of the Pods at once. The remaining two zones must carry the whole peak. So each zone needs half of the peak Pods, and three zones need 1.5 times the peak Pods.',
        },
      ],
    },
    {
      id: '37.2.s4',
      heading: 'Fixed and variable cost per tenant',
      blocks: [
        {
          kind: 'p',
          text: 'The {{term:fixed-cost-per-cluster|fixed cost per cluster}} is paid before any traffic. It is a {{term:standing-cost|standing cost}}: control plane at $73 per month, a NAT gateway per zone, minimum nodes per zone, add-ons, and a load balancer. Requested vCPU, memory, storage, and transfer are the {{term:variable-cost|variable cost}}.',
        },
        {
          kind: 'table',
          head: ['Model', 'Fixed per month', 'Variable', '{{term:cost-per-tenant|Cost per tenant}}'],
          rows: [
            ['Shared cluster', '≈ $280 once: control plane, 3 NAT with data, load balancer', 'Nodes, Fargate, data stores for all', '≈ $18 for a standard tenant'],
            ['Cluster per tenant', '≈ $410 per cluster: control plane, 3 small nodes, 3 NAT, load balancer', 'Same work, spread across clusters', '≈ $410 before any data or traffic'],
          ],
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'A cost sheet that counts only nodes per cluster is wrong by about 2x. Check for the control plane, the NAT gateways, and the load balancer in each cluster. Prices here are us-east-1 on-demand examples; check the current price page.',
        },
        {
          kind: 'p',
          text: 'Upgrades multiply too. EKS releases about three minor versions per year, and standard support is 14 months per version. A cluster that falls behind enters {{term:extended-support|extended support}}, and its control plane line goes from $0.10 to $0.60 per hour.',
        },
      ],
    },
    {
      id: '37.2.s5',
      heading: 'The decision as an ADR',
      blocks: [
        {
          kind: 'p',
          text: 'Record the decision as an {{term:adr|ADR}}. State the options, the cost per tenant, and the isolation that each gives. State a {{term:tier-rule|tier rule}}, the reversal cost, and a {{term:revisit-trigger|revisit trigger}}.',
        },
        { kind: 'diagram', diagramId: 'd37-2-tier-placement', caption: 'The placement map makes the tier a per-tenant choice.' },
        {
          kind: 'p',
          text: 'A {{term:tenant-placement-map|tenant placement map}} makes the tier a choice per tenant. Moving one tenant to another tier is a migration: data, DNS, identity, and a cutover. It is still a {{term:reversible-decision|reversible decision}} for one tenant at a time.',
        },
        {
          kind: 'p',
          text: 'Watch for {{term:stranded-capacity|stranded capacity}} in the dedicated tier. A node pool that one tenant reserves cannot serve anybody else. Price the dedicated tier in the contract, so that its cost has an owner.',
        },
      ],
    },
  ],
  worked: {
    title: 'Size the shared cluster and price a standard tenant',
    problem: [
      {
        kind: 'p',
        text: 'Size the shared cluster for 6,000 requests/s with zone loss. Compare per-namespace workers with a shared job pool on Fargate. Calculate the cost per standard tenant, then the cost of the agent proposal. Use m7i.2xlarge at $0.4032 per hour and 730 hours per month.',
      },
    ],
    steps: [
      {
        text: 'API Pods: 6,000 ÷ 300 = 20. To survive the loss of one of three zones, 20 Pods must fit in two zones: 10 per zone, 30 in total.',
        fade: 1,
      },
      {
        text: 'Workers: the 37.1 design has 800 Pods × 0.5 vCPU = 400 vCPU, mostly idle. A shared queue-driven job pool on Fargate needs 24 Pods × 2 vCPU at peak.',
        fade: 0,
      },
      {
        text: 'Nodes for the API and system Pods: 30 + 4 = 34 vCPU. An m7i.2xlarge has about 6 usable vCPU after reserved CPU, 0.4 vCPU of DaemonSets, and an 80% packing target. 34 ÷ 6 ≈ 6 nodes; 58 Pods per node does not limit.',
        fade: 1,
      },
      {
        text: 'Monthly cost: nodes 6 × $0.4032 × 730 ≈ $1,770; Fargate pool at peak all month 24 × (2 × $0.04048 + 4 × $0.004445) × 730 ≈ $1,730. Add control plane $73, NAT ≈ $190, Aurora ≈ $2,000, and edge, ALB, and logs $1,500. Total ≈ $7,300.',
        fade: 0,
      },
      {
        text: 'Per standard tenant: $7,300 ÷ 397 ≈ $18 per month. The 3 enterprise tenants pay for their dedicated tier separately.',
        fade: 0,
      },
      {
        text: 'Cluster per tenant: control plane $73, three m7i.large ≈ $221, three NAT gateways ≈ $99, a load balancer ≈ $20. That is about $410 per tenant before data, or about $165,000 per month for 400 tenants.',
        fade: 2,
      },
      {
        text: 'Decide: a shared cluster with Fargate for customer code for standard tenants. Enterprise tenants get a dedicated node pool and a silo database, priced in their contract.',
        fade: 0,
      },
    ],
    result:
      'The shared cluster costs about $18 per standard tenant. Cluster per tenant costs about $410 per tenant before data, more than 20 times as much, and adds 400 upgrade streams. Fargate gives the kernel boundary that customer code needs, at a fraction of that cost.',
  },
  failureModes: [
    {
      title: 'Noisy neighbor in the shared pool',
      symptom: 'When one tenant starts a large import, p99 latency rises for all tenants on the shared tier.',
      signals:
        'p99 of `tenant-api` goes from 180 ms to 1.4 s for every tenant at once. The per-tenant CPU share panel shows one tenant at 70%. The job queue age grows only for that tenant.',
      fix: 'Add per-tenant rate and concurrency limits, and a `ResourceQuota` per namespace. Move a tenant to the dedicated tier when it outgrows the pool, as the tier rule states.',
    },
    {
      title: 'Cluster per tenant becomes an operations load',
      symptom: 'The platform team spends most of each quarter on upgrades, and clusters fall behind the support window.',
      signals:
        '400 clusters × 3 upgrades per year = 1,200 upgrades. The cost report shows 60 clusters in extended support, with the control plane line at $0.60 per hour instead of $0.10.',
      fix: 'Tier by contract, not by default. Automate upgrades in waves, and cap the size of the dedicated tier.',
    },
    {
      title: 'Stranded capacity in the dedicated tier',
      symptom: 'The dedicated tier costs more than the revenue of its tenants.',
      signals: 'Enterprise node pool CPU utilization is 8% for 30 days. Each pool keeps one node per zone for one tenant.',
      fix: 'Use smaller instance types and consolidation. Move tenants without a contract clause to the shared pool with a sandbox.',
    },
  ],
  drill: {
    id: '37.2.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'd', 'c'],
    prompt:
      'Review the agent ADR for cluster per tenant, with its cost lines and the Terraform for the deploy role. Mark the lines with a defect in cost, claims, or security.',
    artifact: {
      title: 'docs/adr/014-cluster-per-tenant.md (agent draft)',
      language: 'markdown',
      lines: [
        '# ADR-014: One EKS cluster per tenant',
        'Status: proposed',
        '## Context',
        '- 400 tenants now, 1,200 forecast in 18 months. Transform jobs run customer JavaScript.',
        '- The launch review found tenant-crossing paths in the shared cluster.',
        '## Decision',
        '- Each tenant gets its own EKS cluster: 3 x m7i.large, one node per zone, in the tenants account.',
        '- A cluster per tenant gives full isolation. It removes the need for IAM scoping per tenant.',
        '- All tenant clusters keep the role records-saas-worker to read tenant-data-prod and the shared Aurora cluster.',
        '## Operations',
        '- EKS releases about three minor versions per year. Standard support is 14 months per version.',
        '- The fleet pipeline upgrades every cluster three times per year, in waves of 50 clusters.',
        '## Cost (cost-sheet.csv)',
        '| Item | Per tenant per month |',
        '|---|---|',
        '| Nodes: 3 x m7i.large x 730 h x $0.1008 | $221 |',
        '| Total per tenant | $221 |',
        '| Fleet total (400 tenants) | $88,400 |',
        '## Deploy access',
        '```hcl',
        'resource "aws_iam_role" "ci_deploy" {',
        '  name               = "records-saas-ci-deploy"',
        '  assume_role_policy = data.aws_iam_policy_document.github_oidc.json   # repo records-saas, ref main',
        '}',
        '',
        'resource "aws_eks_access_entry" "ci_deploy" {',
        '  for_each      = toset(var.tenant_cluster_names)   # 400 clusters',
        '  cluster_name  = each.value',
        '  principal_arn = aws_iam_role.ci_deploy.arn',
        '}',
        '',
        'resource "aws_eks_access_policy_association" "ci_deploy" {',
        '  for_each      = toset(var.tenant_cluster_names)',
        '  cluster_name  = each.value',
        '  principal_arn = aws_iam_role.ci_deploy.arn',
        '  policy_arn    = "arn:aws:eks::aws:cluster-access-policy/AmazonEKSClusterAdminPolicy"',
        '  access_scope { type = "cluster" }',
        '}',
        '```',
        '## Consequences',
        '- Each tenant is its own blast radius. A failure in one cluster affects one tenant.',
      ],
    },
    defects: [
      {
        lines: [16, 17, 18],
        title: 'The cost sheet counts only nodes per cluster',
        why: 'Each cluster also pays the control plane ($73), three NAT gateways (about $99), and a load balancer (about $20). The real fixed cost is about $410 per tenant, not $221. The fleet total is low by about 2x, about $165,000 instead of $88,400.',
        fix: 'List every fixed item per cluster, then the variable items. Show the cost per tenant for both the shared and the dedicated model.',
      },
      {
        lines: [8, 9],
        title: 'The isolation claim ignores the shared data layer',
        why: 'All 400 clusters use one role that reads the whole bucket and one Aurora cluster. A compromised job in any cluster reads every tenant prefix. Compute isolation does not remove the need for tenant-scoped identity.',
        fix: 'Keep per-tenant scoping in every layer: Pod Identity with a tenant tag or a role per tenant, and tenant-scoped database credentials. Remove the claim from the ADR.',
      },
      {
        lines: [33, 36, 37],
        title: 'One CI role is cluster admin in all 400 clusters',
        why: 'The access entries give `AmazonEKSClusterAdminPolicy` with cluster scope in every tenant cluster to one role. A leaked pipeline credential or a bad workflow change controls all tenants at once. The blast radius moves from the cluster to the pipeline.',
        fix: 'Scope the deploy role per wave or tier, use a namespace-scoped policy such as `AmazonEKSEditPolicy`, and restrict the OIDC trust to protected environments. Or use an in-cluster GitOps agent that pulls, so CI holds no cluster credential.',
      },
    ],
    decoys: [
      {
        lines: [11, 12],
        why: 'EKS releases about three minor versions per year, with 14 months of standard support. Three upgrades per year in waves keep every cluster inside standard support. This part of the ADR is correct.',
      },
    ],
    explanation:
      'The ADR looks complete: options, operations, cost, and access. Its cost leaves out the fixed part that the model multiplies. Its isolation claim stops at compute, and its deploy access turns 400 small blast radii into one large one.',
  },
  retrieval: [
    {
      id: '37.2.r1',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'Estimate the fixed monthly cost of one tenant cluster. The EKS control plane costs $0.10 per hour. Three m7i.large nodes cost $0.1008 per hour each. Three NAT gateways cost $0.045 per hour each. A load balancer costs about $20 per month. Use 730 hours per month.',
      unit: '$ per month',
      answer: 410,
      tolerance: { kind: 'ratio', factor: 2 },
      steps: [
        'Control plane: $0.10 × 730 = $73.',
        'Nodes: 3 × $0.1008 × 730 ≈ $221.',
        'NAT gateways: 3 × $0.045 × 730 ≈ $99, before data processing.',
        'Load balancer: about $20.',
        'Total: 73 + 221 + 99 + 20 ≈ $413, about $410 per tenant before data and traffic.',
      ],
      explanation:
        'The fixed cost per cluster becomes the floor of the cost per tenant in a cluster-per-tenant model. For 400 tenants it is about $165,000 per month.',
    },
    {
      id: '37.2.r2',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c', 'a'],
      justify: true,
      prompt:
        '397 standard tenants run customer-written JavaScript jobs. You need isolation that holds if one job is hostile, at a cost near $20 per tenant per month. Which compute option do you select? Write your reason.',
      options: [
        {
          id: 'a',
          text: 'A shared cluster, with customer jobs in a queue-driven pool on Fargate and the API on shared nodes.',
          correct: true,
          why: 'Each job Pod gets its own micro-VM and kernel, so an escape stays in one Pod. The fixed cost is paid once, so the cost per tenant stays near $18.',
        },
        {
          id: 'b',
          text: 'A namespace per tenant on shared EC2 nodes, with RBAC and enforced NetworkPolicy.',
          correct: false,
          why: 'This is soft isolation. Hostile code that escapes its container reaches the other tenants on the same node through the shared kernel.',
        },
        {
          id: 'c',
          text: 'One EKS cluster per tenant.',
          correct: false,
          why: 'It isolates compute, but the fixed cost is about $410 per tenant, over 20 times the budget, and it adds 400 upgrade streams.',
        },
        {
          id: 'd',
          text: 'One dedicated node pool for all customer jobs.',
          correct: false,
          why: 'The pool separates customer code from the platform, but tenants still share nodes and kernels inside the pool.',
        },
      ],
      explanation:
        'Match the isolation to the threat and the budget. Hostile code needs a kernel boundary. A micro-VM per Pod gives it without a cluster per tenant.',
    },
    {
      id: '37.2.r3',
      type: 'written',
      exercise: 'spec',
      proofs: ['c'],
      prompt:
        'Write the tenant isolation ADR for `records-saas` in 6–10 lines. The agent proposed a cluster per tenant. Use the sizing and the costs from this lesson.',
      modelAnswer: [
        'Options: shared Pods share process and kernel. A namespace per tenant shares nodes and kernel. Dedicated nodes per tier share the control plane. A cluster per tenant shares no compute.',
        'Decision: one shared cluster. Customer jobs run in a queue-driven Fargate pool, one micro-VM per Pod, because customer JavaScript is untrusted and must not share a kernel.',
        'Cost: shared tier ≈ $7,300 per month, about $18 per standard tenant (fixed ≈ $280 once plus variable). Cluster per tenant ≈ $410 fixed per tenant, about $165,000 for 400.',
        'Tier rule: only tenants with a "dedicated infrastructure" contract clause get a dedicated node pool and a silo database, priced in the contract.',
        'Reversal: moving one tenant between tiers is a migration of data, DNS, identity, and a cutover. It takes about 2 weeks per tenant, one tenant at a time.',
        'Revisit when a tenant exceeds 10% of shared capacity, when Fargate limits block a job type, or at 1,000 tenants.',
      ],
      rubric: [
        { id: 'r1', text: 'Lists the four options and what each shares.' },
        { id: 'r2', text: 'States the cost per tenant with fixed and variable parts.' },
        { id: 'r3', text: 'Names the kernel-sharing risk for customer code and the sandbox or dedicated nodes that address it.' },
        { id: 'r4', text: 'States the tier rule: who gets dedicated infrastructure, and why.' },
        { id: 'r5', text: 'States the reversal cost per tenant.' },
        { id: 'r6', text: 'Gives at least one measurable trigger to revisit the decision.' },
      ],
      passCount: 5,
      explanation:
        'An ADR is complete when a new reader can see what was rejected and why, what it costs, and when to look again. The tier rule keeps the expensive tier from becoming the default.',
    },
    {
      id: '37.2.r4',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'The 37.1 design keeps two idle worker Pods per tenant on EC2 nodes with the VPC CNI. Three /22 private subnets hold 3,057 addresses, and each node keeps a warm ENI. Tenants grow from 400 to 1,200. Which limit does the cluster reach first?',
      options: [
        {
          id: 'a',
          text: 'Subnet addresses: new Pods stay in `ContainerCreating` with IP assignment errors.',
          correct: true,
          why: 'Every worker Pod and every warm ENI takes a VPC address. At about 30 addresses per node, the subnets run out near 680 tenants.',
        },
        {
          id: 'b',
          text: 'Max Pods per node (58 on m7i.2xlarge).',
          correct: false,
          why: 'The cluster autoscaler adds nodes when Pods do not fit. The Pod limit per node adds nodes; it does not stop growth.',
        },
        {
          id: 'c',
          text: 'The number of namespaces that Kubernetes supports.',
          correct: false,
          why: 'Kubernetes clusters run thousands of namespaces. 1,200 is far below the tested limits.',
        },
        {
          id: 'd',
          text: 'The CPU of the `tenant-api` Pods.',
          correct: false,
          why: 'The HPA adds API Pods as traffic grows, up to its maximum. API CPU does not grow with idle tenants.',
        },
      ],
      explanation:
        'Find the limit that does not scale out by itself. Nodes and Pods scale; subnet addresses are fixed until somebody changes the network.',
    },
    {
      id: '37.2.r5',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d', 'a'],
      prompt:
        'A shared cluster must serve 8,000 requests/s at peak. One API Pod (1 vCPU) serves 300 requests/s. The cluster spans 3 zones and must survive the loss of one zone. System Pods need 4 vCPU. A node has 6 usable vCPU. How many nodes do you need?',
      unit: 'nodes',
      answer: 8,
      tolerance: { kind: 'abs', value: 1 },
      steps: [
        'Pods for the peak: 8,000 ÷ 300 ≈ 27.',
        'Zone loss: 27 Pods must fit in two zones, so 14 per zone and 42 in total.',
        'vCPU: 42 × 1 + 4 = 46.',
        'Nodes: 46 ÷ 6 ≈ 7.7, so 8 nodes.',
      ],
      explanation:
        'The zone factor of 3/2 is the largest step in the chain. Without it, the answer is 6 nodes, and the cluster fails at peak when one zone fails.',
    },
    {
      id: '37.2.r6',
      type: 'choice',
      exercise: 'recall',
      proofs: ['a', 'b'],
      prompt: 'An agent moves customer transform jobs to EKS on Fargate. Which statement about the result is true?',
      options: [
        {
          id: 'a',
          text: 'Each job Pod runs in its own micro-VM with its own kernel and its own VPC address.',
          correct: true,
          why: 'This is the isolation property you buy. The VPC address per Pod also means that the subnet must hold the peak job count.',
        },
        {
          id: 'b',
          text: 'A logging DaemonSet in the cluster also collects the logs of the Fargate Pods.',
          correct: false,
          why: 'DaemonSets do not run on Fargate. Logs need the Fargate log router or a sidecar.',
        },
        {
          id: 'c',
          text: 'Job Pods can keep `privileged: true` for the transform library.',
          correct: false,
          why: 'Fargate rejects privileged containers. The agent must remove the need for it.',
        },
        {
          id: 'd',
          text: 'The jobs no longer need tenant-scoped IAM, because each Pod is isolated.',
          correct: false,
          why: 'Kernel isolation does not scope data access. A job with a bucket-wide role still reads every tenant prefix.',
        },
      ],
      explanation:
        'A sandbox closes the kernel path. Identity, network, and data scoping must still hold in their own layers.',
    },
  ],
  checklist: [
    'Does the cost per tenant include the fixed cost of each cluster, not only nodes?',
    'Does customer-supplied code run in a sandbox or on dedicated nodes?',
    'Does the sizing survive the loss of one zone and check max Pods and subnet addresses?',
    'Does the isolation claim hold in every layer, not only in compute?',
    'Does one deploy credential reach many tenant clusters with admin rights?',
    'Does the ADR state the tier rule, the reversal cost, and the trigger to revisit?',
  ],
  glossary: [
    'compute-isolation-option',
    'dedicated-node-pool',
    'sandboxed-runtime',
    'fargate-micro-vm',
    'cost-per-tenant',
    'fixed-cost-per-cluster',
    'stranded-capacity',
    'tier-rule',
  ],
};
