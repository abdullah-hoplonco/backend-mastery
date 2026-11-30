import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'gateway-endpoint',
    term: 'Gateway endpoint',
    definition:
      'A free VPC endpoint for S3 and DynamoDB. It adds a route with a prefix list to the selected route tables. Only traffic from inside the VPC, to the same region, can use it.',
    aws: 'Gateway VPC endpoint',
    gcp: 'Private Google Access (subnet setting)',
    azure: 'Service endpoint (subnet setting)',
  },
  {
    id: 'prefix-list',
    term: 'Prefix list',
    definition:
      'A named set of CIDR blocks (`pl-`) that route tables and security group rules can reference. AWS keeps the lists for its services up to date.',
    aws: 'AWS-managed or customer-managed prefix list',
  },
  {
    id: 'interface-endpoint',
    term: 'Interface endpoint',
    definition:
      'A VPC endpoint that puts a network interface with a private address in each selected subnet. Traffic to the service goes to that address over AWS PrivateLink. It has a security group and an hourly and per-GB price.',
    aws: 'Interface VPC endpoint (AWS PrivateLink)',
    gcp: 'Private Service Connect endpoint',
    azure: 'Private Endpoint (Azure Private Link)',
  },
  {
    id: 'endpoint-policy',
    term: 'Endpoint policy',
    definition:
      'A resource policy on a VPC endpoint. It limits which actions and resources callers can reach through the endpoint. The default policy allows all actions on all resources.',
  },
  {
    id: 'endpoint-private-dns',
    term: 'Private DNS (endpoint)',
    definition:
      'An endpoint setting that makes the default service name, such as `sqs.us-east-1.amazonaws.com`, resolve to the endpoint private addresses inside the VPC. If it is off, the name resolves to public addresses.',
    aws: 'private_dns_enabled (Terraform default: false)',
    azure: '`privatelink.*` private DNS zone linked to the VNet',
  },
  {
    id: 'vpc-dns-attributes',
    term: 'VPC DNS attributes',
    definition:
      'Two VPC settings: `enableDnsSupport` turns on the VPC resolver, and `enableDnsHostnames` gives DNS names to instances. Private DNS for endpoints needs both set to true.',
    aws: 'Terraform: enable_dns_support (default true), enable_dns_hostnames (default false)',
  },
  {
    id: 'route-53-resolver',
    term: 'Route 53 Resolver',
    definition:
      'The DNS resolver of each VPC, at the VPC base address + 2 and at `169.254.169.253`. It answers from private hosted zones first, then from public DNS.',
    aws: 'Amazon Route 53 Resolver',
    gcp: 'Cloud DNS (metadata server resolver)',
    azure: 'Azure-provided DNS, Azure DNS Private Resolver',
  },
  {
    id: 'private-hosted-zone',
    term: 'Private hosted zone',
    definition:
      'A DNS zone that answers only for the VPCs associated with it. It can hold internal names, or override a public name inside the VPC.',
    aws: 'Route 53 private hosted zone',
    gcp: 'Cloud DNS private zone',
    azure: 'Azure Private DNS zone',
  },
  {
    id: 'vpc-peering',
    term: 'VPC peering',
    definition:
      'A one-to-one network link between two VPCs. Both sides need routes. It cannot link overlapping ranges, and it is not transitive.',
    aws: 'VPC peering connection (pcx-)',
    gcp: 'VPC Network Peering',
    azure: 'VNet peering',
  },
  {
    id: 'non-transitive-routing',
    term: 'Non-transitive routing',
    definition:
      'A rule of peering: if A peers with B and B peers with C, A still cannot reach C through B. A also cannot use the internet gateway, NAT, or gateway endpoint of B.',
  },
  {
    id: 'transit-gateway',
    term: 'Transit Gateway',
    definition:
      'A regional router that connects VPCs, VPNs, and Direct Connect through attachments. It routes between attachments by its own route tables, so it is transitive.',
    aws: 'AWS Transit Gateway, AWS Cloud WAN',
    gcp: 'Network Connectivity Center',
    azure: 'Virtual WAN, hub-and-spoke VNet',
  },
  {
    id: 'tgw-attachment',
    term: 'Transit Gateway attachment',
    definition:
      'The link between one network (a VPC, a VPN, or a Direct Connect gateway) and a Transit Gateway. Each attachment is associated with one hub route table and can propagate its routes to others.',
  },
  {
    id: 'hub-route-table',
    term: 'Hub route table',
    definition:
      'A route table inside a Transit Gateway. The table associated with an attachment decides where traffic from that attachment can go.',
    aws: 'Transit Gateway route table (tgw-rtb-)',
  },
  {
    id: 'endpoint-service',
    term: 'Endpoint service',
    definition:
      'A service that you expose behind a Network Load Balancer to other VPCs or accounts over PrivateLink. Consumers create an interface endpoint. The link goes one way, and the ranges can overlap.',
    aws: 'VPC endpoint service (PrivateLink)',
    gcp: 'Private Service Connect published service',
    azure: 'Private Link service',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd17-4-endpoint-kinds',
    title: 'Gateway endpoint and interface endpoint',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'task', kind: 'service', label: 'task', sub: 'private subnet', col: 0, row: 0 },
      { id: 'rt', kind: 'note', label: 'route table', sub: 'pl-63a5400a → vpce', col: 1, row: 0 },
      { id: 'gwe', kind: 'service', label: 'S3 gw endpoint', sub: 'AWS managed', col: 2, row: 0 },
      { id: 's3', kind: 'external', label: 'Amazon S3', sub: 'same region', col: 3, row: 0 },
      { id: 'eni', kind: 'service', label: 'SQS endpoint', sub: 'ENI 10.20.16.40', col: 1, row: 1 },
      { id: 'sqs', kind: 'external', label: 'Amazon SQS', sub: 'PrivateLink', col: 3, row: 1 },
    ],
    edges: [
      { id: 'e1', from: 'task', to: 'rt', kind: 'sync', label: 'dst S3 range' },
      { id: 'e2', from: 'rt', to: 'gwe', kind: 'sync' },
      { id: 'e3', from: 'gwe', to: 's3', kind: 'sync', label: 'free' },
      { id: 'e4', from: 'task', to: 'eni', kind: 'sync', label: 'TCP 443' },
      { id: 'e5', from: 'eni', to: 'sqs', kind: 'sync', label: '$0.01/GB' },
    ],
    groups: [{ id: 'vpc', label: 'VPC 10.20.0.0/16', col: 0, row: 0, w: 3, h: 2 }],
    steps: [
      {
        caption: 'A gateway endpoint is a route. The route table sends the S3 prefix list to the endpoint, so S3 traffic never reaches the NAT.',
        active: ['task', 'rt', 'gwe', 's3', 'e1', 'e2', 'e3'],
        packet: 'e1',
      },
      {
        caption: 'An interface endpoint is a network interface with a private address in your subnet. The task connects to it on 443, so its security group must allow that.',
        active: ['task', 'eni', 'e4'],
        packet: 'e4',
      },
      {
        caption: 'The interface carries the traffic to SQS over PrivateLink. Each zone with an interface costs $0.01 per hour, plus $0.01 per GB.',
        active: ['eni', 'sqs', 'e5'],
        packet: 'e5',
      },
    ],
  },
  {
    id: 'd17-4-private-dns',
    title: 'The DNS answer decides the path',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'task', kind: 'service', label: 'task', sub: 'AWS SDK', col: 0, row: 0 },
      { id: 'res', kind: 'service', label: 'R53 Resolver', sub: '10.20.0.2', col: 1, row: 0 },
      { id: 'pz', kind: 'note', label: 'private zone', sub: 'sqs name → 10.x', col: 2, row: 0 },
      { id: 'eni', kind: 'service', label: 'SQS endpoint', sub: 'ENI 10.20.16.40', col: 3, row: 0 },
      { id: 'nat', kind: 'service', label: 'NAT gateway', sub: 'AWS managed', col: 1, row: 1 },
      { id: 'pub', kind: 'external', label: 'Public SQS', sub: 'public addresses', col: 3, row: 1 },
    ],
    edges: [
      { id: 'q', from: 'task', to: 'res', kind: 'sync', label: 'A query' },
      { id: 'z', from: 'res', to: 'pz', kind: 'link' },
      { id: 'a', from: 'res', to: 'task', kind: 'reply', label: 'answer', labelSide: 'b' },
      { id: 'p', from: 'task', to: 'eni', kind: 'sync', label: 'private' },
      { id: 'n1', from: 'task', to: 'nat', kind: 'sync', label: 'public IP' },
      { id: 'n2', from: 'nat', to: 'pub', kind: 'sync', label: '$0.045/GB' },
    ],
    steps: [
      {
        caption: 'The SDK resolves the default name `sqs.us-east-1.amazonaws.com`. The query goes to the Route 53 Resolver of the VPC.',
        active: ['task', 'res', 'q'],
        packet: 'q',
      },
      {
        caption: 'Private DNS is on. The endpoint created a hidden private zone for the name, so the Resolver answers `10.20.16.40`.',
        active: ['res', 'pz', 'a', 'z'],
        packet: 'a',
      },
      {
        caption: 'The task connects to the private address. The traffic stays in the VPC and goes to SQS over PrivateLink.',
        active: ['task', 'eni', 'p'],
        packet: 'p',
      },
      {
        caption: 'Private DNS is off. The Resolver returns public addresses, so the traffic goes through the NAT and pays NAT processing. The "private" claim is false.',
        active: ['task', 'res', 'nat', 'pub', 'n1', 'n2'],
        failed: ['n1'],
        packet: 'n1',
      },
    ],
  },
  {
    id: 'd17-4-peering-mesh',
    title: 'Peering is not transitive',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'a', kind: 'note', label: 'VPC A', sub: '10.16.0.0/16', col: 0, row: 0 },
      { id: 'c', kind: 'note', label: 'VPC C', sub: '10.24.0.0/16', col: 2, row: 0 },
      { id: 'b', kind: 'note', label: 'VPC B', sub: '10.18.0.0/16', col: 1, row: 1 },
      { id: 'd', kind: 'note', label: 'VPC D', sub: '10.32.0.0/16', col: 0, row: 2 },
      { id: 'e', kind: 'note', label: 'VPC E', sub: '10.40.0.0/16', col: 2, row: 2 },
    ],
    edges: [
      { id: 'ab', from: 'a', to: 'b', kind: 'link', label: 'pcx' },
      { id: 'bc', from: 'b', to: 'c', kind: 'link', label: 'pcx' },
      { id: 'bd', from: 'b', to: 'd', kind: 'link', label: 'pcx' },
      { id: 'be', from: 'b', to: 'e', kind: 'link', label: 'pcx' },
      { id: 'ac', from: 'a', to: 'c', kind: 'sync', label: 'not transitive' },
    ],
    failures: ['ac'],
  },
  {
    id: 'd17-4-tgw-segments',
    title: 'Transit hub with segment tables',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'prod', kind: 'note', label: 'prod VPC', sub: '10.16.0.0/16', col: 0, row: 0 },
      { id: 'data', kind: 'note', label: 'data VPC', sub: '10.18.0.0/16', col: 1, row: 0 },
      { id: 'shared', kind: 'note', label: 'shared VPC', sub: '10.24.0.0/16', col: 2, row: 0 },
      { id: 'rtp', kind: 'note', label: 'rt-prod', sub: 'prod, data, VPN', col: 3, row: 0 },
      { id: 'tgw', kind: 'service', label: 'Transit Gateway', sub: 'AWS managed', col: 1, row: 1 },
      { id: 'onp', kind: 'external', label: 'on-premises', sub: '192.168.0.0/16', col: 2, row: 1 },
      { id: 'rtn', kind: 'note', label: 'rt-nonprod', sub: 'staging', col: 3, row: 1 },
      { id: 'stg', kind: 'note', label: 'staging VPC', sub: '10.32.0.0/16', col: 0, row: 2 },
      { id: 'rts', kind: 'note', label: 'rt-shared', sub: 'shared VPC', col: 3, row: 2 },
    ],
    edges: [
      { id: 'l1', from: 'prod', to: 'tgw', kind: 'link' },
      { id: 'l2', from: 'data', to: 'tgw', kind: 'link' },
      { id: 'l3', from: 'shared', to: 'tgw', kind: 'link' },
      { id: 'l4', from: 'onp', to: 'tgw', kind: 'link', label: 'VPN' },
      { id: 'l5', from: 'stg', to: 'tgw', kind: 'link' },
      { id: 'x', from: 'stg', to: 'prod', kind: 'sync', label: 'blocked' },
    ],
    steps: [
      {
        caption: 'Each network connects to the hub through one attachment. The hub routes between attachments, so routing is transitive.',
        active: ['tgw', 'prod', 'data', 'shared', 'onp', 'stg', 'l1', 'l2', 'l3', 'l4', 'l5'],
      },
      {
        caption: 'With the defaults, every attachment is associated with one default table and propagates its range into it. Staging can reach the prod database.',
        active: ['stg', 'tgw', 'prod', 'l5', 'l1'],
        packet: 'x',
      },
      {
        caption: 'Separate tables split the segments. Prod, data, and the VPN use `rt-prod`, with routes to prod, data, shared, and on-premises.',
        active: ['rtp', 'tgw', 'prod', 'data', 'onp'],
      },
      {
        caption: 'Staging uses `rt-nonprod`, with a route to shared only. The shared VPC uses `rt-shared`, with routes to every segment, so its replies reach staging and prod.',
        active: ['rtn', 'rts', 'tgw', 'stg', 'shared'],
      },
      {
        caption: 'Traffic from staging to `10.16.0.0/16` finds no route in `rt-nonprod`, or a blackhole route, so the hub drops it.',
        active: ['stg', 'prod', 'x'],
        failed: ['x'],
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '17.4',
  title: 'Private endpoints, private DNS, and network links',
  minutes: 25,
  objectives: [
    'Find a DNS setting that sends endpoint traffic to the public path, and select peering or a transit hub for five networks.',
    'Select a gateway endpoint, an interface endpoint, or the NAT path for an AWS service call, with its cost.',
    'Find a transit-hub setting that connects networks that the design keeps apart.',
  ],
  pretest: [
    {
      id: '17.4.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'An agent adds an SQS interface endpoint with private DNS turned off. The app uses the SDK default name `sqs.us-east-1.amazonaws.com`. Which path does the queue traffic take?',
      options: [
        {
          id: 'a',
          text: 'The NAT gateway path to public SQS addresses. The endpoint is not used.',
          correct: true,
          why: 'With private DNS off, the default name resolves to public addresses. The route table sends those to the NAT.',
        },
        {
          id: 'b',
          text: 'The endpoint, because it exists in the VPC.',
          correct: false,
          why: 'An interface endpoint is an address, not a route. Traffic goes to it only when DNS returns its address, or when the app uses the endpoint DNS name.',
        },
        {
          id: 'c',
          text: 'Nowhere: the call fails until private DNS is on.',
          correct: false,
          why: 'The call works through the NAT. That is why the mistake is hard to see: nothing fails, the cost and the path are wrong.',
        },
      ],
      explanation: 'The DNS answer decides the path to an interface endpoint. Check it with `dig` from a task.',
    },
    {
      id: '17.4.p2',
      type: 'choice',
      exercise: 'predict',
      prompt: 'VPC A peers with VPC B. VPC B peers with VPC C. All routes for the peerings exist. Can a host in A reach a host in C?',
      options: [
        {
          id: 'a',
          text: 'No. Peering is not transitive, so A needs its own peering with C.',
          correct: true,
          why: 'A peering connection carries only traffic between its two VPCs. B does not forward traffic from A to C.',
        },
        {
          id: 'b',
          text: 'Yes, if A has a route for the C range to the A–B peering.',
          correct: false,
          why: 'AWS drops traffic that arrives over a peering with a destination outside the peer VPC. The route on A does not change that.',
        },
        {
          id: 'c',
          text: 'Yes, through the NAT gateway of B.',
          correct: false,
          why: 'A peered VPC cannot use the NAT, internet gateway, or gateway endpoint of its peer.',
        },
      ],
      explanation: 'For many networks, or for traffic that must pass through, use a transit hub.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'An agent adds an SQS interface endpoint "to keep queue traffic private and cut NAT cost". One week later, `BytesOutToDestination` on the NAT gateway has not changed. Flow logs show the consumers connect to public SQS addresses on 443.',
    },
    {
      kind: 'p',
      text: 'The endpoint export shows `"PrivateDnsEnabled": false`. The Terraform default for `private_dns_enabled` is `false`. The SDK uses the default name `sqs.us-east-1.amazonaws.com`.',
    },
    {
      kind: 'p',
      text: 'The same pull request connects staging to a new transit hub "for the shared services". You must check where the traffic really goes.',
    },
  ],
  segments: [
    {
      id: '17.4.s1',
      heading: 'Gateway endpoints and interface endpoints',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:gateway-endpoint|gateway endpoint}} serves S3 and DynamoDB. It adds a route with a {{term:prefix-list|prefix list}} (`pl-`) to the route tables, and it is free. Only traffic from inside the VPC, to the same region, can use it.',
        },
        {
          kind: 'p',
          text: 'An {{term:interface-endpoint|interface endpoint}} puts a network interface with a private address in each selected subnet. It has a security group, which must allow 443 from the callers. It costs $0.01 per hour per zone and $0.01 per GB.',
        },
        { kind: 'diagram', diagramId: 'd17-4-endpoint-kinds', caption: 'A gateway endpoint is a route. An interface endpoint is an address.' },
        {
          kind: 'table',
          head: ['Path for 5 TB per month', 'Fixed cost', 'Per GB', 'Monthly total'],
          rows: [
            ['SQS through NAT', 'shared NAT hours', '$0.045', 'about $225'],
            ['SQS interface endpoint, 3 zones', '3 × 730 × $0.01 = $21.90', '$0.01', 'about $72'],
            ['S3 gateway endpoint', '$0', '$0', '$0'],
          ],
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'The default {{term:endpoint-policy|endpoint policy}} allows all actions on all resources. It is a {{term:resource-based-policy|resource-based policy}}, evaluated as in 16.3. Code in a compromised task can use the attacker\'s own credentials to copy data to a bucket in another account through your endpoint. Restrict the policy to your own buckets or queues.',
        },
      ],
    },
    {
      id: '17.4.s2',
      heading: 'Private DNS decides the path',
      blocks: [
        {
          kind: 'p',
          text: 'With {{term:endpoint-private-dns|private DNS}} on, the default service name resolves to the endpoint private addresses inside the VPC. The {{term:route-53-resolver|Route 53 Resolver}} answers from a hidden {{term:private-hosted-zone|private hosted zone}} for that name.',
        },
        {
          kind: 'p',
          text: 'Private DNS needs both {{term:vpc-dns-attributes|VPC DNS attributes}}, `enableDnsSupport` and `enableDnsHostnames`, set to true. In Terraform, `enable_dns_hostnames` and `private_dns_enabled` are both `false` by default.',
        },
        { kind: 'diagram', diagramId: 'd17-4-private-dns', caption: 'Step through the private answer, then the public answer.' },
        {
          kind: 'notice',
          level: 'caution',
          text: 'A custom DNS server in the VPC must forward to the Route 53 Resolver. If it sends queries to a public resolver, every endpoint name resolves to a public address again.',
        },
        {
          kind: 'ask',
          question: 'How do you prove which path a call takes, without reading the bill?',
          answer:
            'Run `dig +short sqs.us-east-1.amazonaws.com` from a task. A `10.x` answer inside the VPC range means the endpoint. A public answer means the NAT. Then confirm with flow logs: `dstaddr` should be the endpoint interface address on 443.',
        },
      ],
    },
    {
      id: '17.4.s3',
      heading: 'Peering',
      blocks: [
        {
          kind: 'p',
          text: '{{term:vpc-peering|VPC peering}} links two VPCs one to one, and both sides need routes. It cannot link overlapping ranges. It has {{term:non-transitive-routing|non-transitive routing}}: A–B and B–C do not give A–C.',
        },
        { kind: 'diagram', diagramId: 'd17-4-peering-mesh', caption: 'B peers with everyone, but A cannot reach C through B.' },
        {
          kind: 'p',
          text: 'A full mesh of n networks needs n(n−1)/2 peerings: 10 for 5 networks, 1,225 for 50. Peering has no hourly charge. Traffic inside one zone is free, and cross-AZ traffic costs $0.01 per GB in each direction.',
        },
        {
          kind: 'ask',
          question: 'An on-premises site connects through a VPN to VPC B, which peers with VPC A. Can the site reach A?',
          answer:
            'No. Peering does not carry traffic that enters B from a VPN. The site needs its own VPN to A, or all networks move to a transit hub.',
        },
      ],
    },
    {
      id: '17.4.s4',
      heading: 'Transit hub, and how to decide',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:transit-gateway|Transit Gateway}} connects VPCs, VPNs, and Direct Connect. Each network joins through a {{term:tgw-attachment|attachment}}, and the hub routes by its own {{term:hub-route-table|hub route tables}}. It costs $0.05 per attachment-hour and $0.02 per GB sent into the hub.',
        },
        {
          kind: 'p',
          text: 'The Terraform defaults associate every attachment with the default table and propagate every range into it. All networks can then reach each other. Use separate tables, such as prod, non-prod, and shared. Turn off default association and propagation.',
        },
        { kind: 'diagram', diagramId: 'd17-4-tgw-segments', caption: 'Step through the flat default, then the design with one table per segment.' },
        {
          kind: 'table',
          head: ['Option', 'Transitive', 'Overlap allowed', 'Cost', 'Use when'],
          rows: [
            ['VPC peering', 'No', 'No', 'No hourly; cross-AZ $0.01/GB each way', '2–3 VPCs, or high volume between one pair'],
            ['Transit Gateway', 'Yes, by route table', 'No', '$0.05/attachment-hour + $0.02/GB', 'Many VPCs, VPN or Direct Connect, segments'],
            ['{{term:endpoint-service|Endpoint service}}', 'One service, one way', 'Yes', 'Consumer pays endpoint hours and $0.01/GB', 'One service for other accounts; restrict `allowed_principals`, keep `acceptance_required`'],
          ],
        },
        {
          kind: 'ask',
          question: 'Why is a flat hub route table a security defect, not only a design choice?',
          answer:
            'It turns every network into one trust zone. A compromised staging host, or a staging agent with broad credentials, gets a network path to production data. Security groups are then the only control left.',
        },
      ],
    },
  ],
  worked: {
    title: 'Select the links for five networks',
    problem: [
      {
        kind: 'p',
        text: 'Five networks must connect: prod, staging, shared services, data, and on-premises through a VPN. About 8 TB per month flows between them. Staging must not reach prod or data.',
      },
    ],
    steps: [
      {
        text: 'List the flows: prod ↔ data, prod ↔ shared, staging ↔ shared, on-premises ↔ prod. Blocked: staging → prod, staging → data.',
        fade: 0,
      },
      { text: 'Check the five ranges for overlap. The address plan from 17.1 gives each one a unique range.', fade: 0 },
      {
        text: 'Count a full mesh: 5 × 4 ÷ 2 = 10 links. On-premises needs a VPN to each VPC that it calls, because peering does not carry VPN traffic.',
        fade: 1,
      },
      { text: 'Hub cost: 5 × 730 × $0.05 = $182.50, plus 8,000 GB × $0.02 = $160. Total: about $343 per month.', fade: 1 },
      { text: 'Peering cost: no hourly charge, only cross-AZ traffic. It is cheaper, but it cannot carry the on-premises traffic.', fade: 0 },
      {
        text: 'Decision note: a hub with three route tables: `rt-prod`, `rt-nonprod`, and `rt-shared`. Reason: on-premises needs transitive routes, and staging must stay out of prod. Rejected: peering, because of the VPN limit and 10 links to maintain.',
        fade: 2,
      },
    ],
    result:
      'A Transit Gateway with `rt-prod`, `rt-nonprod`, and `rt-shared`, for about $343 per month. The note states the rejected option, its reason, and the cost of the choice.',
  },
  failureModes: [
    {
      title: 'Endpoint bypass through DNS',
      symptom: 'NAT cost does not fall after an endpoint is added. The "private" traffic uses the internet path.',
      signals:
        '`dig sqs.us-east-1.amazonaws.com` from a task returns public addresses. Flow logs show `dstaddr` outside the VPC on 443. `BytesOutToDestination` on the NAT is flat.',
      fix: 'Turn on private DNS. Set both VPC DNS attributes to true. Make custom DNS servers forward to the Route 53 Resolver.',
    },
    {
      title: 'Endpoint security group blocks 443',
      symptom: 'Calls to the AWS service time out after the endpoint goes live.',
      signals: 'SDK errors `connect ETIMEDOUT 10.20.16.40:443`. Flow-log `REJECT` records with `dstport` 443 to the endpoint interface.',
      fix: 'Allow inbound 443 on the endpoint security group from the app security group.',
    },
    {
      title: 'Flat transit network',
      symptom: 'A staging job reads or writes production data.',
      signals:
        'Flow-log `ACCEPT` from the staging range to the prod database. The default hub route table has propagations from every attachment.',
      fix: 'Create separate hub route tables. Turn off default association and propagation. Add blackhole routes for the blocked ranges.',
    },
  ],
  drill: {
    id: '17.4.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt:
      'An agent wrote "private connectivity for orders" and attached the AWS exports. Review the note against the exports. Mark each line that causes a defect.',
    artifact: {
      title: 'orders: agent note and AWS exports',
      language: 'json',
      lines: [
        '// Note: SQS and S3 traffic is private through VPC endpoints. NAT cost falls by about $1,100.',
        '// Note: staging attaches to the hub only to reach shared services (10.24.0.0/16).',
        '// $ aws ec2 describe-vpc-endpoints --filters Name=vpc-id,Values=vpc-0prod16',
        '{ "VpcEndpointId": "vpce-0s3a", "VpcEndpointType": "Gateway",',
        '  "ServiceName": "com.amazonaws.us-east-1.s3", "RouteTableIds": ["rtb-0q01", "rtb-0q02", "rtb-0q03"],',
        '  "PolicyDocument": "{\\"Statement\\":[{\\"Effect\\":\\"Allow\\",\\"Principal\\":\\"*\\",\\"Action\\":\\"s3:*\\",',
        '    \\"Resource\\":[\\"arn:aws:s3:::orders-prod-*\\",\\"arn:aws:s3:::orders-prod-*/*\\"]}]}" },',
        '{ "VpcEndpointId": "vpce-0sqs", "VpcEndpointType": "Interface",',
        '  "ServiceName": "com.amazonaws.us-east-1.sqs", "SubnetIds": ["subnet-0b21", "subnet-0b22", "subnet-0b23"],',
        '  "Groups": [{ "GroupId": "sg-0ep1" }], "PrivateDnsEnabled": false }',
        '// $ aws ec2 describe-vpc-attribute --vpc-id vpc-0prod16 --attribute enableDnsHostnames',
        '{ "VpcId": "vpc-0prod16", "EnableDnsHostnames": { "Value": false } }',
        '// $ aws ec2 describe-security-group-rules (sg-0ep1)',
        '{ "GroupId": "sg-0ep1", "IsEgress": false, "IpProtocol": "tcp", "FromPort": 443, "ToPort": 443, "ReferencedGroupInfo": { "GroupId": "sg-0c2d" } }',
        '// $ aws ec2 search-transit-gateway-routes --transit-gateway-route-table-id tgw-rtb-0d1 --filters Name=state,Values=active',
        '{ "Routes": [',
        '  { "DestinationCidrBlock": "10.16.0.0/16", "Type": "propagated", "TransitGatewayAttachments": [{ "ResourceId": "vpc-0prod16" }] },',
        '  { "DestinationCidrBlock": "10.24.0.0/16", "Type": "propagated", "TransitGatewayAttachments": [{ "ResourceId": "vpc-0shared24" }] },',
        '  { "DestinationCidrBlock": "10.32.0.0/16", "Type": "propagated", "TransitGatewayAttachments": [{ "ResourceId": "vpc-0stg32" }] } ] }',
        '// $ aws ec2 get-transit-gateway-route-table-associations --transit-gateway-route-table-id tgw-rtb-0d1',
        '{ "Associations": [ { "ResourceId": "vpc-0prod16", "State": "associated" },',
        '  { "ResourceId": "vpc-0shared24", "State": "associated" }, { "ResourceId": "vpc-0stg32", "State": "associated" } ] }',
      ],
    },
    defects: [
      {
        lines: [1, 10, 12],
        title: 'The SQS endpoint is never used: private DNS is off, and the VPC has no DNS hostnames',
        why: 'With `PrivateDnsEnabled: false`, the SDK default name resolves to public SQS addresses. Queue traffic still goes through the NAT, so the note claims a private path and a saving that do not exist. `enableDnsHostnames: false` also blocks private DNS from being turned on.',
        fix: 'Set `enable_dns_hostnames = true` on the VPC and `private_dns_enabled = true` on the endpoint. Prove it with `dig` from a task and with the NAT bytes metric.',
      },
      {
        lines: [2, 17, 19, 22],
        title: 'Staging and prod share one hub route table, so staging can reach prod',
        why: 'Staging is associated with `tgw-rtb-0d1`, and prod propagates `10.16.0.0/16` into the same table. Staging hosts have a route to every prod address, including the database. The note says staging reaches only shared services.',
        fix: 'Create `rt-nonprod` with only the shared route, and associate staging with it. Give the shared VPC its own table with routes to every segment. Turn off default association and propagation. Add a blackhole route for `10.16.0.0/16` in `rt-nonprod`.',
      },
    ],
    decoys: [
      {
        lines: [6, 7],
        why: 'The S3 gateway endpoint policy allows only the `orders-prod-*` buckets. This is correct: it blocks copies to buckets in other accounts.',
      },
      {
        lines: [14],
        why: 'The endpoint security group allows 443 from the app group. This is the rule that an interface endpoint needs.',
      },
    ],
    explanation:
      'Both defects contradict a sentence in the note. Turn each claim into a check: "private" needs a private DNS answer, and "only shared services" needs a route table that holds only that route.',
  },
  retrieval: [
    {
      id: '17.4.r1',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c'],
      justify: true,
      prompt:
        'Three VPCs must connect: prod, data, and analytics. No VPN exists, and none is planned. Prod and data exchange 60 TB per month, mostly in the same zone. Select the link, and write why.',
      options: [
        {
          id: 'a',
          text: 'VPC peering between the pairs that need it.',
          correct: true,
          why: 'Three VPCs need at most 3 peerings, and no traffic must pass through. Peering has no hourly charge and no per-GB hub charge. The hub would add 60,000 GB × $0.02 = $1,200 per month.',
        },
        {
          id: 'b',
          text: 'A Transit Gateway with one route table.',
          correct: false,
          why: 'It works, but it adds $1,200 per month of hub data for the main flow, plus attachment hours. Nothing in the need requires transitive routing.',
        },
        {
          id: 'c',
          text: 'An endpoint service for each VPC.',
          correct: false,
          why: 'An endpoint service exposes one service behind an NLB, one way. It does not give general network access between VPCs.',
        },
        {
          id: 'd',
          text: 'Public load balancers between the VPCs.',
          correct: false,
          why: 'This sends private traffic over public endpoints and adds internet exposure and transfer cost for no benefit.',
        },
      ],
      explanation:
        'A hub is worth its cost when you have many networks, a VPN or Direct Connect, or segments. For a few VPCs with heavy traffic between them, peering is cheaper and has fewer parts. Revisit the decision when a VPN or more networks arrive.',
    },
    {
      id: '17.4.r2',
      type: 'written',
      exercise: 'spec',
      proofs: ['c'],
      prompt:
        'Fill in the decision note for five networks: prod, staging, shared, data, and on-premises (VPN). Staging must not reach prod. 8 TB per month crosses the links. Complete: Decision, Because, Rejected, Cost, Revisit when.',
      modelAnswer: [
        'Decision: one Transit Gateway with three route tables: `rt-prod` (prod, data, VPN), `rt-nonprod` (staging), and `rt-shared` (shared).',
        'Because: on-premises needs to reach several VPCs, which needs transitive routes; staging must stay out of prod.',
        'Rejected: peering, because it cannot carry VPN traffic and needs 10 links for a full mesh.',
        'Cost: 5 × 730 × $0.05 + 8,000 GB × $0.02 ≈ $343 per month. Check the current price page.',
        'Revisit when: one pair carries most of the traffic; then add a direct peering for that pair.',
      ],
      rubric: [
        { id: 'r1', text: 'Selects the hub and names separate route tables that keep staging out of prod, while shared services can reply to both.' },
        { id: 'r2', text: 'Gives the reason: transitive routes for the VPN, and segmentation.' },
        { id: 'r3', text: 'Names the rejected option with a reason.' },
        { id: 'r4', text: 'States the monthly cost with the calculation.' },
        { id: 'r5', text: 'States a trigger to revisit the decision.' },
      ],
      passCount: 4,
      explanation:
        'A decision note has a choice, a reason, the rejected option, the cost, and a trigger to revisit. Without the rejected option, a reviewer cannot see what was weighed.',
    },
    {
      id: '17.4.r3',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'A Transit Gateway in us-east-1 has 8 VPC attachments. 20 TB per month is sent into the hub. Estimate the monthly hub cost in dollars. Use 730 hours and 1 TB = 1,000 GB.',
      unit: 'USD',
      answer: 692,
      tolerance: { kind: 'ratio', factor: 1.5 },
      steps: [
        'Attachment hours: 8 × 730 × $0.05 = $292.',
        'Data processing: 20,000 GB × $0.02 = $400.',
        'Total: about $692 per month. Check the current price page before you use the number.',
      ],
      explanation:
        'Hub cost grows with attachments and with every GB that crosses the hub. A heavy pair of VPCs can be cheaper on a direct peering.',
    },
    {
      id: '17.4.r4',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'The VPC uses a custom DNS server on EC2 that forwards all queries to `8.8.8.8`. An SQS interface endpoint has private DNS on. From a task, which answer does `sqs.us-east-1.amazonaws.com` get?',
      options: [
        {
          id: 'a',
          text: 'Public SQS addresses. The public resolver does not know the private zone, so traffic goes through the NAT.',
          correct: true,
          why: 'Only the Route 53 Resolver of the VPC answers from the private zone of the endpoint. A server that forwards elsewhere returns the public answer.',
        },
        {
          id: 'b',
          text: 'The endpoint private address, because private DNS is on.',
          correct: false,
          why: 'Private DNS works through the VPC resolver. A custom server that does not forward to it never sees the private zone.',
        },
        {
          id: 'c',
          text: 'No answer: the query fails.',
          correct: false,
          why: 'The public name exists, so the public resolver returns public addresses. Nothing fails, which hides the problem.',
        },
      ],
      explanation:
        'Forward AWS service names from custom DNS servers to the Route 53 Resolver, or use Resolver endpoints for hybrid DNS.',
    },
    {
      id: '17.4.r5',
      type: 'match',
      exercise: 'recall',
      proofs: ['c', 'd'],
      prompt: 'Match each call to the best path.',
      pairs: [
        { id: 'a', left: 'Tasks in the VPC write 40 TB per month to S3 in the same region', right: 'S3 gateway endpoint (free)' },
        { id: 'b', left: 'On-premises hosts read S3 over the VPN', right: 'S3 interface endpoint' },
        { id: 'c', left: 'Tasks send 5 TB per month to SQS', right: 'SQS interface endpoint with private DNS' },
        { id: 'd', left: 'Tasks call a partner API on the internet', right: 'NAT gateway with egress controls' },
      ],
      explanation:
        'Gateway endpoints are free but work only from inside the VPC. VPN traffic needs an interface endpoint. In three zones, an interface endpoint costs less than NAT above about 600 GB per month. Internet destinations need the NAT path.',
    },
  ],
  checklist: [
    'For each AWS service call, which path does it take: gateway endpoint, interface endpoint, or NAT? Is it proved with a DNS answer?',
    'Is private DNS on for each interface endpoint, and are both VPC DNS attributes true?',
    'Does each endpoint policy restrict the resources, and does each endpoint security group allow 443 from the callers?',
    'Does any hub route table connect segments that the design keeps apart?',
    'Does every endpoint service restrict `allowed_principals` and keep `acceptance_required` on?',
  ],
  glossary: [
    'gateway-endpoint',
    'prefix-list',
    'interface-endpoint',
    'endpoint-policy',
    'endpoint-private-dns',
    'vpc-dns-attributes',
    'route-53-resolver',
    'private-hosted-zone',
    'vpc-peering',
    'non-transitive-routing',
    'transit-gateway',
    'tgw-attachment',
    'hub-route-table',
    'endpoint-service',
  ],
};
