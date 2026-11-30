import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'k8s-control-plane',
    term: 'Control plane (Kubernetes)',
    definition:
      'The API server, etcd, the scheduler, and the controllers of a cluster. It stores the desired state and acts to make the actual state match it. On a managed service the provider runs it.',
    aws: 'Amazon EKS control plane',
    gcp: 'GKE control plane',
    azure: 'AKS control plane',
  },
  {
    id: 'k8s-api-server',
    term: 'API server (Kubernetes)',
    definition:
      'The only component that reads and writes etcd. Every client, controller, and kubelet sends its requests to it and watches it for changes. It checks authentication, RBAC, and admission on each request.',
  },
  {
    id: 'etcd',
    term: 'etcd',
    definition:
      'The key-value store that holds all Kubernetes objects. It uses Raft, so a write needs a quorum: 2 of 3 members, or 3 of 5.',
  },
  {
    id: 'kubelet',
    term: 'kubelet',
    definition:
      'The agent on each node. It watches the API server for Pods bound to its node, starts their containers through the container runtime, runs the probes, and reports the status.',
  },
  {
    id: 'desired-state',
    term: 'Desired state',
    definition:
      'The state that you write to the API server, such as "6 replicas of image X". Controllers compare it with the actual state again and again, and act until the two match.',
  },
  {
    id: 'pod',
    term: 'Pod',
    definition:
      'The smallest unit that Kubernetes schedules: one or more containers that share one network namespace, one IP address, and volumes. A Pod never moves. A controller makes a new Pod to replace it.',
    aws: 'EKS Pod; the nearest ECS unit is a task',
    gcp: 'GKE Pod',
    azure: 'AKS Pod',
  },
  {
    id: 'replicaset',
    term: 'ReplicaSet',
    definition:
      'An object that keeps N Pods that match its label selector. It makes a Pod when one is missing and deletes one when there are too many. A Deployment owns it.',
  },
  {
    id: 'k8s-deployment',
    term: 'Deployment (Kubernetes)',
    definition:
      'An object that owns ReplicaSets. A change to its Pod template makes a new ReplicaSet and moves Pods from the old one to the new one in a rolling update.',
  },
  {
    id: 'k8s-label',
    term: 'Label (Kubernetes)',
    definition:
      'A key-value pair on an object, such as `app: orders-api`. Selectors use labels to connect objects. Names do not connect objects.',
  },
  {
    id: 'label-selector',
    term: 'Label selector',
    definition:
      'A query on labels, such as `app=orders-api,tier=backend`. A Service, a ReplicaSet, a NetworkPolicy, and a PodDisruptionBudget each pick their Pods with one. All listed labels must match.',
  },
  {
    id: 'k8s-service',
    term: 'Service (Kubernetes)',
    definition:
      'An object that gives a set of Pods one stable virtual IP and one DNS name. Its selector picks the Pods. Its ports map a Service port to a container port.',
  },
  {
    id: 'clusterip',
    term: 'ClusterIP',
    definition:
      'The default Service type: a virtual IP that is reachable only inside the cluster. The kube-proxy rules on each node send each new connection to one ready endpoint.',
  },
  {
    id: 'endpointslice',
    term: 'EndpointSlice',
    definition:
      'An object that lists the Pod IPs and ports behind a Service, each with a `ready` condition. kube-proxy and load balancer controllers read it. An empty slice means that the Service has no backends.',
  },
  {
    id: 'kube-proxy',
    term: 'kube-proxy',
    definition:
      'The agent on each node that turns Services and EndpointSlices into iptables, IPVS, or nftables rules. The rules pick one endpoint per new connection, not per request.',
  },
  {
    id: 'target-port',
    term: 'targetPort',
    definition:
      'The field of a Service port that names the container port that receives the traffic. It can be a number or the name of a container port.',
  },
  {
    id: 'headless-service',
    term: 'Headless Service',
    definition:
      'A Service with `clusterIP: None`. DNS returns the IP of each ready Pod, with no virtual IP. A client-side load balancer can then spread calls over all Pods.',
  },
  {
    id: 'k8s-ingress',
    term: 'Ingress (Kubernetes)',
    definition:
      'An object with HTTP routing rules: host and path to a Service. It does nothing alone. An Ingress controller reads it and configures a real proxy or load balancer. The API is frozen.',
  },
  {
    id: 'ingress-controller',
    term: 'Ingress controller',
    definition:
      'A program that watches Ingress objects and configures a proxy or a cloud load balancer from them. Examples: AWS Load Balancer Controller, GKE Ingress, Traefik.',
    aws: 'AWS Load Balancer Controller',
    gcp: 'GKE Ingress controller',
    azure: 'Application Gateway for Containers',
  },
  {
    id: 'gateway-api',
    term: 'Gateway API',
    definition:
      'The successor of the Ingress API. It splits the job into objects. `GatewayClass` names the implementation. The platform team owns the `Gateway`, the listener. Service teams own routes such as `HTTPRoute`.',
    aws: 'AWS Load Balancer Controller (Gateway API support), Amazon VPC Lattice',
    gcp: 'GKE Gateway controller',
    azure: 'Application Gateway for Containers',
  },
  {
    id: 'httproute',
    term: 'HTTPRoute',
    definition:
      'A Gateway API object that attaches to a Gateway and maps hosts, paths, and headers to backend Services, with optional weights for a traffic split.',
  },
  {
    id: 'aws-load-balancer-controller',
    term: 'AWS Load Balancer Controller',
    definition:
      'The EKS controller that makes an ALB for each Ingress group and an NLB for each Service of type `LoadBalancer`. Annotations set the scheme, the target type, and the listeners. The default scheme is `internal`.',
    aws: 'AWS Load Balancer Controller v2.x',
  },
  {
    id: 'alb-target-type-ip',
    term: 'Target type ip',
    definition:
      'An AWS Load Balancer Controller mode in which the ALB or NLB target group holds Pod IPs. Traffic goes to the Pod directly. Mode `instance` sends traffic to a NodePort on each node instead.',
  },
  {
    id: 'coredns',
    term: 'CoreDNS',
    definition:
      'The DNS server of the cluster. It answers names under `cluster.local` and forwards other names to the upstream resolver, such as the VPC resolver.',
    aws: 'CoreDNS EKS add-on',
    gcp: 'kube-dns or Cloud DNS for GKE',
    azure: 'CoreDNS on AKS',
  },
  {
    id: 'ndots',
    term: 'ndots',
    definition:
      'A resolver option. A name with fewer dots than `ndots` tries each search suffix before the name itself. Kubernetes sets `ndots:5` in Pods by default.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd22-1-control-plane',
    title: 'Control plane and nodes',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'etcd', kind: 'datastore', label: 'etcd', sub: '3 members', col: 0, row: 0 },
      { id: 'api', kind: 'service', label: 'API server', col: 1, row: 0 },
      { id: 'sched', kind: 'process', label: 'scheduler', col: 2, row: 0 },
      { id: 'ctrl', kind: 'process', label: 'controllers', sub: 'Deployment, RS', col: 3, row: 0 },
      { id: 'ci', kind: 'client', label: 'CI or kubectl', sub: 'apply YAML', col: 0, row: 1 },
      { id: 'kla', kind: 'process', label: 'kubelet', col: 0, row: 2 },
      { id: 'poda', kind: 'process', label: 'Pod', sub: 'orders-api', col: 1, row: 2 },
      { id: 'klb', kind: 'process', label: 'kubelet', col: 2, row: 2 },
      { id: 'podb', kind: 'process', label: 'Pod', sub: 'orders-api', col: 3, row: 2 },
    ],
    edges: [
      { id: 'e-ci', from: 'ci', to: 'api', kind: 'sync', label: 'apply' },
      { id: 'e-etcd', from: 'api', to: 'etcd', kind: 'sync', label: 'quorum write' },
      { id: 'e-sched', from: 'sched', to: 'api', kind: 'sync', label: 'watch' },
      { id: 'e-ctrl', from: 'ctrl', to: 'api', kind: 'sync', label: 'watch' },
      { id: 'e-kla', from: 'kla', to: 'api', kind: 'sync', label: 'watch' },
      { id: 'e-klb', from: 'klb', to: 'api', kind: 'sync', label: 'watch' },
      { id: 'e-runa', from: 'kla', to: 'poda', kind: 'sync', label: 'start' },
      { id: 'e-runb', from: 'klb', to: 'podb', kind: 'sync', label: 'start' },
    ],
    groups: [
      { id: 'g-cp', label: 'control plane (EKS runs it)', col: 0, row: 0, w: 4, h: 1 },
      { id: 'g-na', label: 'node A', col: 0, row: 2, w: 2, h: 1 },
      { id: 'g-nb', label: 'node B', col: 2, row: 2, w: 2, h: 1 },
    ],
    steps: [
      {
        caption: 'CI applies the Deployment. The API server checks the request and writes the object to etcd with a quorum.',
        active: ['ci', 'api', 'etcd', 'e-ci', 'e-etcd'],
        packet: 'e-ci',
      },
      {
        caption: 'The Deployment and ReplicaSet controllers see the new object. They write Pod objects that have no node yet.',
        active: ['ctrl', 'api', 'e-ctrl'],
        packet: 'e-ctrl',
      },
      {
        caption: 'The scheduler sees each unscheduled Pod, picks a node that has room for its requests, and writes the node name.',
        active: ['sched', 'api', 'e-sched'],
        packet: 'e-sched',
      },
      {
        caption: 'The kubelet on node B sees a Pod bound to its node. It pulls the image and starts the containers.',
        active: ['klb', 'podb', 'api', 'e-klb', 'e-runb'],
        packet: 'e-runb',
      },
      {
        caption: 'The kubelet reports the Pod status to the API server. If the control plane stops, running Pods continue, but nothing new is scheduled.',
        active: ['kla', 'klb', 'api', 'e-kla', 'e-klb'],
        packet: 'e-kla',
      },
    ],
  },
  {
    id: 'd22-1-ownership',
    title: 'Deployment, ReplicaSets, and Pods',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'dep', kind: 'note', label: 'Deployment', sub: 'orders-api', col: 1, row: 0 },
      { id: 'rs1', kind: 'note', label: 'ReplicaSet v1', sub: 'replicas: 1', col: 0, row: 1 },
      { id: 'rs2', kind: 'note', label: 'ReplicaSet v2', sub: 'replicas: 2', col: 2, row: 1 },
      { id: 'p1', kind: 'process', label: 'Pod (old)', sub: 'app=orders-api', col: 0, row: 2 },
      { id: 'p2', kind: 'process', label: 'Pod (new)', sub: 'app=orders-api', col: 1, row: 2 },
      { id: 'p3', kind: 'process', label: 'Pod (new)', sub: 'app=orders-api', col: 2, row: 2 },
    ],
    edges: [
      { id: 'o1', from: 'dep', to: 'rs1', kind: 'link', label: 'owns' },
      { id: 'o2', from: 'dep', to: 'rs2', kind: 'link', label: 'owns' },
      { id: 'o3', from: 'rs1', to: 'p1', kind: 'link', label: 'owns' },
      { id: 'o4', from: 'rs2', to: 'p2', kind: 'link', label: 'owns' },
      { id: 'o5', from: 'rs2', to: 'p3', kind: 'link', label: 'owns' },
    ],
  },
  {
    id: 'd22-1-service-path',
    title: 'A ClusterIP Service picks one Pod per connection',
    cols: 4,
    rows: 4,
    nodes: [
      { id: 'cli', kind: 'process', label: 'client Pod', sub: 'gRPC channel', col: 0, row: 1 },
      { id: 'vip', kind: 'balancer', label: 'ClusterIP', sub: 'kube-proxy rules', col: 1, row: 1 },
      { id: 'p1', kind: 'process', label: 'Pod 1', sub: 'Ready', col: 3, row: 0 },
      { id: 'p2', kind: 'process', label: 'Pod 2', sub: 'Ready', col: 3, row: 1 },
      { id: 'p3', kind: 'process', label: 'Pod 3', sub: 'Ready', col: 3, row: 2 },
      { id: 'p4', kind: 'process', label: 'Pod 4', sub: 'not Ready', col: 3, row: 3 },
      { id: 'eps', kind: 'note', label: 'EndpointSlice', sub: '3 ready', col: 2, row: 3 },
    ],
    edges: [
      { id: 'c1', from: 'cli', to: 'vip', kind: 'sync', label: 'connect' },
      { id: 'v1', from: 'vip', to: 'p1', kind: 'sync' },
      { id: 'v2', from: 'vip', to: 'p2', kind: 'sync', label: 'this conn' },
      { id: 'v3', from: 'vip', to: 'p3', kind: 'sync' },
      { id: 'l1', from: 'eps', to: 'p1', kind: 'link' },
      { id: 'l2', from: 'eps', to: 'p2', kind: 'link' },
      { id: 'l3', from: 'eps', to: 'p3', kind: 'link' },
    ],
    steps: [
      {
        caption: 'The client opens a TCP connection to the ClusterIP. The kube-proxy rules on the client node pick one ready endpoint: Pod 2.',
        active: ['cli', 'vip', 'p2', 'c1', 'v2'],
        packet: 'v2',
      },
      {
        caption: 'Every call on this connection goes to Pod 2. A gRPC channel sends thousands of calls per second on one connection.',
        active: ['cli', 'vip', 'p2', 'v2'],
        packet: 'v2',
      },
      {
        caption: 'Only a new connection gets a new random pick. Pod 1 and Pod 3 get load only from other connections.',
        active: ['vip', 'p1', 'p3', 'v1', 'v3'],
        packet: 'v1',
      },
      {
        caption: 'Pod 4 fails its readiness probe. Its endpoint is not ready, so the rules never pick it.',
        active: ['eps', 'p4', 'l1', 'l2', 'l3'],
        failed: ['p4'],
      },
    ],
  },
  {
    id: 'd22-1-request-trace',
    title: 'Internet to Pod through an ALB with target type ip',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'user', kind: 'client', label: 'client', col: 0, row: 0 },
      { id: 'dns', kind: 'external', label: 'DNS', sub: 'api.shop.example', col: 1, row: 0 },
      { id: 'alb', kind: 'balancer', label: 'ALB', sub: 'listener :443', col: 0, row: 1 },
      { id: 'pa', kind: 'process', label: 'Pod 10.0.3.14', sub: 'orders-api', col: 1, row: 1 },
      { id: 'pb', kind: 'process', label: 'Pod 10.0.5.22', sub: 'orders-api', col: 3, row: 1 },
      { id: 'tg', kind: 'note', label: 'target group', sub: 'Pod IPs :8080', col: 0, row: 2 },
      { id: 'lbc', kind: 'service', label: 'LB Controller', sub: 'reads slices', col: 2, row: 2 },
    ],
    edges: [
      { id: 't1', from: 'user', to: 'dns', kind: 'sync', label: 'resolve' },
      { id: 't2', from: 'user', to: 'alb', kind: 'sync', label: 'HTTPS' },
      { id: 't3', from: 'alb', to: 'pa', kind: 'sync', label: 'to Pod IP' },
      { id: 't4', from: 'alb', to: 'pb', kind: 'sync' },
      { id: 't5', from: 'pa', to: 'alb', kind: 'reply', label: '200', labelSide: 'b' },
      { id: 't6', from: 'lbc', to: 'tg', kind: 'async', label: 'register' },
      { id: 't7', from: 'tg', to: 'alb', kind: 'link' },
    ],
    groups: [
      { id: 'g-vpc', label: 'VPC', col: 0, row: 1, w: 4, h: 2 },
      { id: 'g-a', label: 'node A', col: 1, row: 1, w: 1, h: 1 },
      { id: 'g-b', label: 'node B', col: 3, row: 1, w: 1, h: 1 },
    ],
    steps: [
      {
        caption: 'The client resolves `api.shop.example` to the ALB addresses and opens a TLS connection to the listener.',
        active: ['user', 'dns', 'alb', 't1', 't2'],
        packet: 't2',
      },
      {
        caption: 'The controller watches the EndpointSlices of the Service. It registers each ready Pod IP and port in the target group.',
        active: ['lbc', 'tg', 't6'],
        packet: 't6',
      },
      {
        caption: 'The ALB matches the host and the path rule, then sends the request straight to one Pod IP. kube-proxy is not on this path.',
        active: ['alb', 'pa', 't3', 'tg', 't7'],
        packet: 't3',
      },
      {
        caption: 'The Pod replies through the ALB. With an empty target group, the ALB answers 503 itself and no Pod sees the request.',
        active: ['pa', 'alb', 't5'],
        packet: 't5',
      },
    ],
  },
  {
    id: 'd22-1-ndots',
    title: 'One external lookup with ndots 5',
    cols: 3,
    rows: 5,
    nodes: [
      { id: 'pod', kind: 'process', label: 'Pod in shop', sub: 'api.stripe.com', col: 0, row: 2 },
      { id: 'dns', kind: 'service', label: 'CoreDNS', col: 1, row: 2 },
      { id: 'q1', kind: 'note', label: '+ shop.svc…', sub: 'NXDOMAIN', col: 2, row: 0 },
      { id: 'q2', kind: 'note', label: '+ svc.cluster…', sub: 'NXDOMAIN', col: 2, row: 1 },
      { id: 'q3', kind: 'note', label: '+ cluster.local', sub: 'NXDOMAIN', col: 2, row: 2 },
      { id: 'q4', kind: 'note', label: '+ ec2.internal', sub: 'NXDOMAIN', col: 2, row: 3 },
      { id: 'up', kind: 'external', label: 'VPC resolver', sub: 'api.stripe.com.', col: 2, row: 4 },
    ],
    edges: [
      { id: 'n0', from: 'pod', to: 'dns', kind: 'sync', label: 'A + AAAA' },
      { id: 'n1', from: 'dns', to: 'q1', kind: 'sync' },
      { id: 'n2', from: 'dns', to: 'q2', kind: 'sync' },
      { id: 'n3', from: 'dns', to: 'q3', kind: 'sync' },
      { id: 'n4', from: 'dns', to: 'q4', kind: 'sync', label: 'forwarded' },
      { id: 'n5', from: 'dns', to: 'up', kind: 'sync', label: 'answer' },
    ],
    failures: ['n1', 'n2', 'n3', 'n4'],
  },
];

export const lesson: Lesson = {
  id: '22.1',
  title: 'Pod, Deployment, Service, Ingress',
  minutes: 22,
  objectives: [
    'Label the Kubernetes objects on a diagram, and trace one request from the load balancer to a Pod.',
    'Predict the load spread across Pods for short HTTP/1.1 requests and for long-lived gRPC connections through a ClusterIP Service.',
    'Find a selector or port mismatch that gives a Service no endpoints, and an internal path on a public load balancer.',
  ],
  pretest: [
    {
      id: '22.1.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A gRPC client opens 2 HTTP/2 connections to a ClusterIP Service with 6 ready Pods. It sends 3,000 calls per second. How does the load spread?',
      options: [
        {
          id: 'a',
          text: 'At most 2 Pods get all 3,000 calls per second. The other Pods get none from this client.',
          correct: true,
          why: 'The Service rules pick one Pod per connection. All calls on a connection go to the Pod that the connection reached.',
        },
        {
          id: 'b',
          text: 'Each Pod gets about 500 calls per second, because the Service balances each call.',
          correct: false,
          why: 'This is the most common mistake. kube-proxy works at layer 4. It sees connections, not gRPC calls inside them.',
        },
        {
          id: 'c',
          text: 'The Pod with the lowest CPU gets most calls.',
          correct: false,
          why: 'kube-proxy does not read Pod load. In iptables mode the pick is random per new connection.',
        },
        {
          id: 'd',
          text: 'The calls fail, because a ClusterIP Service does not support HTTP/2.',
          correct: false,
          why: 'A ClusterIP Service forwards TCP and does not read the protocol. HTTP/2 works. Only the spread is uneven.',
        },
      ],
      explanation:
        'A ClusterIP Service balances connections, not requests. Long-lived multiplexed connections need a balancer at layer 7 or on the client side.',
    },
    {
      id: '22.1.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'All 6 Pods of `orders-api` are `Running` and `Ready`. The Service `orders-api` has no endpoints. What is the most probable cause?',
      options: [
        {
          id: 'a',
          text: 'The Service selector does not match the labels on the Pods.',
          correct: true,
          why: 'The endpoint list comes only from the selector. Ready Pods with other labels never enter it.',
        },
        {
          id: 'b',
          text: 'The numeric `targetPort` does not match the container port.',
          correct: false,
          why: 'A wrong port number gives endpoints with that wrong port, so connections are refused. The endpoint list is not empty.',
        },
        {
          id: 'c',
          text: 'The readiness probe fails.',
          correct: false,
          why: 'The Pods are Ready, so the probe passes. A failed probe gives endpoints that are not ready, not an empty list.',
        },
        {
          id: 'd',
          text: 'CoreDNS has a stale record for the Service.',
          correct: false,
          why: 'DNS returns the ClusterIP, which does not change. DNS has no role in the endpoint list.',
        },
      ],
      explanation: 'Labels connect the objects. Compare the Service selector with the labels of the Pod template, character by character.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'An agent deploys `orders-api` to Amazon EKS: a Deployment with 6 replicas, a Service, and an Ingress. After the deploy, the ALB returns `503 Service Temporarily Unavailable` for 100% of requests.',
    },
    {
      kind: 'p',
      text: 'All 6 Pods are `Running` and `Ready`. The command `kubectl get endpointslices -l kubernetes.io/service-name=orders-api -n shop` shows a slice with no endpoints. You must find the broken link between the objects, and check what else the agent exposed.',
    },
  ],
  segments: [
    {
      id: '22.1.s1',
      heading: 'Desired state and the control plane',
      blocks: [
        {
          kind: 'p',
          text: 'You do not tell Kubernetes what to do. You write the {{term:desired-state|desired state}} to the {{term:k8s-api-server|API server}}, and {{term:etcd}} stores it with a quorum write (19.6). The {{term:k8s-control-plane|control plane}} then acts until the actual state matches.',
        },
        {
          kind: 'p',
          text: 'Controllers and the scheduler watch the API server and write changes back. The {{term:kubelet}} on each node starts the containers of the Pods bound to that node. On EKS the provider runs the control plane. You run the nodes, the add-ons, and every Pod setting.',
        },
        { kind: 'diagram', diagramId: 'd22-1-control-plane', caption: 'Step through one apply, from CI to a running container.' },
        {
          kind: 'ask',
          question: 'The EKS control plane is unreachable for 10 minutes. What happens to the running Pods?',
          answer:
            'They keep running and serving, because the kubelet and kube-proxy work from their last known state. Nothing new happens: no scheduling, no scaling, no replacement of a crashed Pod on another node, and no deploys.',
        },
      ],
    },
    {
      id: '22.1.s2',
      heading: 'Pod, ReplicaSet, Deployment',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:pod}} is one or more containers that share one network namespace and one IP address (15.3). A Pod is disposable. It never moves to another node: a controller makes a new Pod with a new IP to replace it.',
        },
        {
          kind: 'p',
          text: 'A {{term:replicaset}} keeps N Pods that match its {{term:label-selector|label selector}}. A {{term:k8s-deployment|Deployment}} owns ReplicaSets, one for each version of the Pod template. {{term:k8s-label|Labels}} connect these objects, not names.',
        },
        { kind: 'diagram', diagramId: 'd22-1-ownership', caption: 'During a rollout, one Deployment owns two ReplicaSets.' },
        {
          kind: 'ask',
          question: 'Why does a design that stores a Pod IP in a config file break?',
          answer:
            'Each replacement Pod gets a new IP. Deploys, evictions, and node failures replace Pods all the time. Clients must use a Service name, which stays stable.',
        },
      ],
    },
    {
      id: '22.1.s3',
      heading: 'Service and EndpointSlice',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:k8s-service|Service}} gives a set of Pods a stable virtual IP, the {{term:clusterip|ClusterIP}}, and a DNS name such as `orders-api.shop.svc.cluster.local`. Its selector picks Pods by label. The {{term:endpointslice|EndpointSlice}} lists their IPs, and only ready endpoints get traffic.',
        },
        {
          kind: 'p',
          text: '{{term:kube-proxy}} on each node writes rules that send each new connection to one ready endpoint. The pick is per connection, not per request. So one long-lived gRPC or HTTP/2 connection stays on one Pod (08.1). The {{term:target-port|targetPort}} must match a port that the container listens on.',
        },
        { kind: 'diagram', diagramId: 'd22-1-service-path', caption: 'Step through the pick for one connection and the effect of readiness.' },
        {
          kind: 'table',
          head: ['Client traffic', 'Spread through a ClusterIP'],
          rows: [
            ['HTTP/1.1, many short connections or large keep-alive pools', 'About even, because there are many connections'],
            ['gRPC or HTTP/2, a few long-lived connections', 'Uneven: a few Pods get all calls'],
            ['New Pods after a scale-out', 'No load until clients open new connections'],
          ],
        },
        {
          kind: 'ask',
          question: 'The HPA scales a gRPC server from 6 to 12 Pods. CPU on the old 6 Pods does not drop. Why?',
          answer:
            'The clients keep their existing connections to the old Pods. The new Pods get calls only from new connections. Fix it with per-request balancing: a {{term:headless-service|headless Service}} with a client-side balancer, an L7 proxy, or a maximum connection age on the server.',
        },
      ],
    },
    {
      id: '22.1.s4',
      heading: 'Ingress, Gateway API, and the path from the internet',
      blocks: [
        {
          kind: 'p',
          text: 'An {{term:k8s-ingress|Ingress}} object is only a set of routing rules. An {{term:ingress-controller|Ingress controller}} makes them real. On EKS, the {{term:aws-load-balancer-controller|AWS Load Balancer Controller}} makes one ALB for each Ingress group.',
        },
        {
          kind: 'p',
          text: 'With {{term:alb-target-type-ip|target type ip}}, the ALB sends traffic to Pod IPs directly. With target type `instance`, it sends traffic to a NodePort, and kube-proxy forwards it, maybe to another node. The controller default scheme is `internal`. The value `internet-facing` is a choice that a reviewer must check.',
        },
        { kind: 'diagram', diagramId: 'd22-1-request-trace', caption: 'Step through one request from the internet to a Pod.' },
        {
          kind: 'p',
          text: 'The Ingress API is frozen. {{term:gateway-api|Gateway API}} is its successor: a platform team owns the `Gateway`, and service teams attach an {{term:httproute|HTTPRoute}}. The community ingress-nginx project was retired in March 2026, so it gets no more security fixes.',
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'Every path rule on an `internet-facing` load balancer is a public entry point. A rule such as `/internal` or `/admin` exposes that Service to the internet. Put internal routes on a separate load balancer with the scheme `internal`.',
        },
      ],
    },
    {
      id: '22.1.s5',
      heading: 'Cluster DNS cost',
      blocks: [
        {
          kind: 'p',
          text: '{{term:coredns|CoreDNS}} answers the cluster names. Pods get `ndots:5` by default, so a name with fewer than 5 dots tries each {{term:search-domain|search domain}} first. A Pod in namespace `shop` on EKS has 4 suffixes.',
        },
        {
          kind: 'p',
          text: 'So one lookup of `api.stripe.com` can send 8 failed queries (A and AAAA for 4 suffixes) before the real one. The {{term:ndots}} rule multiplies the query load on CoreDNS and adds latency to each new outbound connection.',
        },
        { kind: 'diagram', diagramId: 'd22-1-ndots', caption: 'Four suffixes give NXDOMAIN before the absolute name gets an answer.' },
        {
          kind: 'list',
          items: [
            'Write external names with a final dot, such as `api.stripe.com.`, so the resolver skips the search list.',
            'Set `dnsConfig.options: [{ name: ndots, value: "2" }]` for a workload that calls many external hosts.',
            'Run NodeLocal DNSCache on each node to answer repeated queries locally.',
          ],
        },
      ],
    },
  ],
  worked: {
    title: 'Trace a request to a Pod and find why the Service has no endpoints',
    problem: [
      {
        kind: 'p',
        text: 'The ALB returns 503 for every request to `api.shop.example/orders`. Use the manifests and the Pod labels to find the break. Then predict what the ALB returns after each possible fix.',
      },
      {
        kind: 'artifact',
        artifact: {
          title: 'kubectl output, namespace shop',
          language: 'shell',
          lines: [
            '$ kubectl get ingress shop-public -n shop -o jsonpath="{.spec.rules[0].http.paths[0].backend}"',
            '{"service":{"name":"orders-api","port":{"number":80}}}',
            '$ kubectl get svc orders-api -n shop -o jsonpath="{.spec.selector} {.spec.ports}"',
            '{"app":"orders"} [{"name":"http","port":80,"protocol":"TCP","targetPort":8080}]',
            '$ kubectl get pods -n shop --show-labels',
            'NAME                          READY   STATUS    RESTARTS   AGE   LABELS',
            'orders-api-6d8f7c9b54-2xkqp   1/1     Running   0          14m   app=orders-api,pod-template-hash=6d8f7c9b54',
            'orders-api-6d8f7c9b54-7tq9z   1/1     Running   0          14m   app=orders-api,pod-template-hash=6d8f7c9b54',
            '$ kubectl get pod orders-api-6d8f7c9b54-2xkqp -n shop -o jsonpath="{.spec.containers[0].ports}"',
            '[{"containerPort":8080,"name":"http","protocol":"TCP"}]',
          ],
        },
      },
    ],
    steps: [
      {
        text: 'From the Ingress, read the backend: Service `orders-api`, port 80. The ALB target group follows the endpoints of this Service.',
        fade: 0,
      },
      {
        text: 'From the Service, read the selector `app=orders` and the `targetPort` 8080.',
        fade: 0,
      },
      {
        text: 'Compare the selector with the Pod labels: `app=orders` against `app=orders-api`. No Pod matches, so the EndpointSlice is empty.',
        fade: 1,
      },
      {
        text: 'Compare the `targetPort` 8080 with the container port 8080. They match, so the port is not a second defect.',
        fade: 1,
      },
      {
        text: 'Predict the ALB responses. With zero registered targets, the ALB answers 503 itself. With a wrong port, the targets fail health checks, the ALB fails open, and connections are refused: 502.',
        fade: 2,
      },
      {
        text: 'Fix the selector to `app: orders-api`. Confirm that the EndpointSlice lists 6 ready endpoints and that the target group shows 6 healthy targets.',
        fade: 0,
      },
    ],
    result:
      'The break is the Service selector. The ALB 503 means "no targets", and the empty EndpointSlice proves it. After the fix, check the target group, not only the Pods.',
  },
  failureModes: [
    {
      title: 'Service with no endpoints',
      symptom: 'Every request through the load balancer fails, although all Pods are Running and Ready.',
      signals:
        'ALB answers `503 Service Temporarily Unavailable` for 100% of requests. `kubectl get endpointslices -l kubernetes.io/service-name=orders-api` shows `<unset>` endpoints. The ALB target group has zero registered targets.',
      fix: 'Make the Service selector match the labels of the Pod template. If the labels match, check readiness: endpoints that are not ready get no traffic.',
    },
    {
      title: 'One Pod gets most of the load',
      symptom: 'One Pod runs at 95% CPU and five Pods run at 10%. The p99 latency grows, but the HPA sees an average of 24% and does not scale.',
      signals:
        'The client uses gRPC with a few long-lived connections through a ClusterIP Service. `ss -tn` on the busy Pod shows the client connections. After a client restart, a different Pod becomes the hot one.',
      fix: 'Balance per request: an L7 proxy, or a client-side balancer on a headless Service. As a quick step, set a maximum connection age on the server so that clients reconnect and spread.',
    },
    {
      title: 'DNS query load from ndots',
      symptom: 'Outbound calls have latency spikes, and CoreDNS CPU is high, although the request rate is normal.',
      signals:
        'CoreDNS query rate is 5–10 times the outbound request rate. Most answers are NXDOMAIN for names such as `api.stripe.com.shop.svc.cluster.local`. Traces show long `getaddrinfo` time before the connect span.',
      fix: 'Use fully qualified names with a final dot, decrease `ndots` for that workload, or add a node-local DNS cache. Reuse connections so that the app resolves less often.',
    },
  ],
  drill: {
    id: '22.1.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt:
      'An agent wrote the manifests for `orders-api`. The public API is `/orders`. The admin endpoints are for the support team only. Mark the lines with defects.',
    artifact: {
      title: 'k8s/orders-api.yaml (agent output, EKS 1.31, AWS Load Balancer Controller v2.9)',
      language: 'yaml',
      lines: [
        'apiVersion: apps/v1',
        'kind: Deployment',
        'metadata:',
        '  name: orders-api',
        '  namespace: shop',
        'spec:',
        '  replicas: 6',
        '  selector:',
        '    matchLabels:',
        '      app: orders-api',
        '  template:',
        '    metadata:',
        '      labels:',
        '        app: orders-api',
        '        tier: backend',
        '    spec:',
        '      containers:',
        '        - name: api',
        '          image: 123456789012.dkr.ecr.us-east-1.amazonaws.com/orders-api@sha256:4f1c9e0b7a2d',
        '          ports:',
        '            - name: http',
        '              containerPort: 8080',
        '          readinessProbe:',
        '            httpGet: { path: /ready, port: http }',
        '---',
        'apiVersion: v1',
        'kind: Service',
        'metadata:',
        '  name: orders-api',
        '  namespace: shop',
        'spec:',
        '  type: ClusterIP',
        '  selector:',
        '    app: orders',
        '    tier: backend',
        '  ports:',
        '    - name: http',
        '      port: 80',
        '      targetPort: http',
        '---',
        'apiVersion: networking.k8s.io/v1',
        'kind: Ingress',
        'metadata:',
        '  name: shop-public',
        '  namespace: shop',
        '  annotations:',
        '    alb.ingress.kubernetes.io/scheme: internet-facing',
        '    alb.ingress.kubernetes.io/target-type: ip',
        '    alb.ingress.kubernetes.io/listen-ports: \'[{"HTTPS":443}]\'',
        '    alb.ingress.kubernetes.io/certificate-arn: arn:aws:acm:us-east-1:123456789012:certificate/9f2c1d7e',
        'spec:',
        '  ingressClassName: alb',
        '  rules:',
        '    - host: api.shop.example',
        '      http:',
        '        paths:',
        '          - path: /orders',
        '            pathType: Prefix',
        '            backend:',
        '              service: { name: orders-api, port: { number: 80 } }',
        '          - path: /internal',
        '            pathType: Prefix',
        '            backend:',
        '              service: { name: orders-admin, port: { number: 80 } }',
      ],
    },
    defects: [
      {
        lines: [34],
        title: 'The Service selector does not match the Pod labels',
        why: 'The selector needs `app: orders`, but the Pods have `app: orders-api`. No Pod matches, so the EndpointSlice is empty, the target group has no targets, and the ALB answers 503 to every request.',
        fix: 'Set the selector to `app: orders-api` and `tier: backend`, the same labels as the Pod template. Add a CI check that each Service selects at least one Pod template.',
      },
      {
        lines: [47, 61, 62, 63, 64],
        title: 'Security: an internal admin route on an internet-facing load balancer',
        why: 'The ALB is public, and every path rule on it is public. `/internal` sends internet traffic to `orders-admin`, which the support team uses with no identity check at this boundary (05.4).',
        fix: 'Remove the `/internal` path from this Ingress. Expose `orders-admin` through a second Ingress group with `scheme: internal`, reachable only from the VPN, and require authentication in the admin service.',
      },
    ],
    decoys: [
      {
        lines: [39],
        why: 'A named `targetPort: http` follows the container port named `http`, which is 8080. This is correct, and it keeps working if the container port changes.',
      },
    ],
    explanation:
      'The selector defect breaks all traffic at once, so tests find it fast. The public admin route is worse. It routes to a different Service, so it works now, and it passes every functional test. Only a review finds it.',
  },
  retrieval: [
    {
      id: '22.1.r1',
      type: 'match',
      exercise: 'label',
      proofs: ['a'],
      diagramId: 'd22-1-control-plane',
      prompt: 'Match each component in the diagram to its job.',
      pairs: [
        { id: 'a', left: 'API server', right: 'Checks each request and is the only reader and writer of the store' },
        { id: 'b', left: 'etcd', right: 'Keeps all objects with a quorum of members' },
        { id: 'c', left: 'scheduler', right: 'Picks a node for each Pod that has no node' },
        { id: 'd', left: 'controllers', right: 'Make or delete Pods until the count matches the spec' },
        { id: 'e', left: 'kubelet', right: 'Starts the containers on its node and runs the probes' },
      ],
      explanation:
        'Every component talks only to the API server. When you know which component owns a job, you know where to look when that job fails.',
    },
    {
      id: '22.1.r2',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        '`checkout` calls `pricing` over gRPC through a ClusterIP Service. 4 `checkout` Pods each keep one channel open. The HPA scales `pricing` from 6 to 12 Pods during a sale. What happens?',
      options: [
        {
          id: 'a',
          text: 'At most 4 `pricing` Pods get calls. The 6 new Pods stay idle until the clients reconnect.',
          correct: true,
          why: 'Each channel has one connection to one Pod. The scale-out adds endpoints, but existing connections do not move.',
        },
        {
          id: 'b',
          text: 'The load spreads evenly over 12 Pods within one kube-proxy sync.',
          correct: false,
          why: 'kube-proxy changes the rules for new connections only. It does not move established connections.',
        },
        {
          id: 'c',
          text: 'The new Pods get all new calls, because they have the lowest load.',
          correct: false,
          why: 'Calls follow the existing connections. kube-proxy does not read Pod load.',
        },
        {
          id: 'd',
          text: 'The `checkout` calls fail until the clients resolve DNS again.',
          correct: false,
          why: 'The ClusterIP does not change during a scale-out, so the existing connections keep working.',
        },
      ],
      explanation:
        'Scaling a gRPC backend behind a ClusterIP gives no relief until the connections spread. Use a client-side balancer on a headless Service, an L7 proxy, or a maximum connection age.',
    },
    {
      id: '22.1.r3',
      type: 'order',
      exercise: 'order',
      proofs: ['a'],
      prompt: 'A request from the internet reaches `orders-api` through an ALB with target type `ip`. Put the steps in order.',
      items: [
        { id: 'a', text: 'The client resolves the host name to the ALB addresses.' },
        { id: 'b', text: 'The ALB ends TLS and matches the host and path rule of the Ingress.' },
        { id: 'c', text: 'The ALB picks one healthy Pod IP from the target group.' },
        { id: 'd', text: 'The container in the Pod handles the request on its port 8080.' },
        { id: 'e', text: 'The response goes back to the client through the ALB.' },
      ],
      explanation:
        'With target type `ip`, kube-proxy is not on the path. The target group gets its Pod IPs from the EndpointSlices through the controller.',
    },
    {
      id: '22.1.r4',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a', 'e'],
      prompt:
        'A Service has `targetPort: 80`. The container listens on 8080, and the readiness probe checks port 8080. The ALB uses target type `ip` and health checks on the traffic port. What do clients get?',
      options: [
        {
          id: 'a',
          text: '502 Bad Gateway: the targets are unhealthy, the ALB fails open, and each connection to port 80 is refused.',
          correct: true,
          why: 'The Pods are Ready, so the targets are registered on port 80. Health checks fail there. With all targets unhealthy, the ALB sends to all of them, and the refused connection gives 502.',
        },
        {
          id: 'b',
          text: '503 Service Temporarily Unavailable, because the EndpointSlice is empty.',
          correct: false,
          why: 'The selector matches and the Pods are Ready, so the slice lists them. Only the port is wrong.',
        },
        {
          id: 'c',
          text: '200, because the readiness probe passes.',
          correct: false,
          why: 'The probe checks port 8080. Traffic goes to `targetPort` 80, where nothing listens.',
        },
        {
          id: 'd',
          text: '504 Gateway Timeout after the idle timeout.',
          correct: false,
          why: 'Nothing listens on port 80, so the kernel answers with a reset at once. A timeout needs a listener that does not answer.',
        },
      ],
      explanation:
        'A 503 from the ALB means "no targets". A 502 means "a target, but a bad connection". The status code tells you which link is broken.',
    },
    {
      id: '22.1.r5',
      type: 'choice',
      exercise: 'recall',
      multiple: true,
      proofs: ['a'],
      prompt:
        'A Pod in namespace `shop` resolves `api.stripe.com` with the default `ndots:5` and 4 search suffixes. Each lookup sends 10 queries: A and AAAA for each suffix, then for the real name. Which changes bring the Pod down to 2 queries per lookup? Select all that apply.',
      options: [
        {
          id: 'a',
          text: 'Write the name with a final dot: `api.stripe.com.`',
          correct: true,
          why: 'A name with a final dot is absolute. The resolver skips the search list and sends only the A and AAAA queries for the real name.',
        },
        {
          id: 'b',
          text: 'Set `ndots` to 2 in the `dnsConfig` of the workload.',
          correct: true,
          why: '`api.stripe.com` has 2 dots, which is not fewer than 2. The resolver tries the real name first, and it gets an answer at once.',
        },
        {
          id: 'c',
          text: 'Run NodeLocal DNSCache on each node.',
          correct: false,
          why: 'The cache answers the queries faster and takes load off CoreDNS. The Pod still sends all 10 queries for each lookup.',
        },
        {
          id: 'd',
          text: 'Add CoreDNS replicas.',
          correct: false,
          why: 'More replicas add capacity for the same 10 queries. The count per lookup does not change.',
        },
      ],
      explanation:
        'The search list multiplies the DNS load by 5 for each external name. Only a change on the client side, a final dot or a lower `ndots`, removes the extra queries.',
    },
    {
      id: '22.1.r6',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['b', 'c'],
      prompt:
        'The support team needs the `orders-admin` endpoints. An agent proposes to add `/internal` to the public Ingress and to check an `X-Internal: true` header in the admin service. What do you approve instead?',
      options: [
        {
          id: 'a',
          text: 'A separate Ingress group with `scheme: internal`, reachable from the VPN, and SSO authentication in the admin service.',
          correct: true,
          why: 'The admin endpoints are not on the internet at all, and an identity check still protects them inside the network.',
        },
        {
          id: 'b',
          text: 'The agent design: the header check blocks requests from the internet.',
          correct: false,
          why: 'Any client can send `X-Internal: true`. A header that the caller controls is not an identity check.',
        },
        {
          id: 'c',
          text: 'The public Ingress, with an ALB rule that allows only the office IP range on `/internal`.',
          correct: false,
          why: 'This is better than the header, but the admin service stays on a public listener. A wrong rule or a change of office range exposes it again.',
        },
        {
          id: 'd',
          text: 'A NodePort Service for `orders-admin`, so that the ALB does not route it.',
          correct: false,
          why: 'A NodePort opens the port on every node. If the node security groups allow it, the exposure is wider, and there is still no authentication.',
        },
      ],
      explanation:
        'Keep internal endpoints off public listeners, and still authenticate them. Network placement and identity are two separate layers.',
    },
  ],
  checklist: [
    'Each Service selector matches the labels of the Pod template, and only those Pods.',
    'Each `targetPort` matches a port that the container listens on, by number or by name.',
    'Each load balancer is `internal` unless the design says why it must be public.',
    'No public route reaches an admin or internal path.',
    'For gRPC or HTTP/2 between services, the design says how the load spreads per request.',
    'Services that call many external hosts use fully qualified names or a lower `ndots`.',
  ],
  glossary: [
    'k8s-control-plane',
    'k8s-api-server',
    'etcd',
    'kubelet',
    'desired-state',
    'pod',
    'replicaset',
    'k8s-deployment',
    'k8s-label',
    'label-selector',
    'k8s-service',
    'clusterip',
    'endpointslice',
    'kube-proxy',
    'target-port',
    'headless-service',
    'k8s-ingress',
    'ingress-controller',
    'gateway-api',
    'httproute',
    'aws-load-balancer-controller',
    'alb-target-type-ip',
    'coredns',
    'ndots',
  ],
};
