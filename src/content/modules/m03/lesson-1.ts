import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const diagrams: Diagram[] = [
  {
    id: 'd03-subnet-routing',
    title: 'Same subnet or through the gateway',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'a', kind: 'service', label: 'Host A', sub: '10.0.1.10/24', col: 0, row: 0 },
      { id: 'b', kind: 'service', label: 'Host B', sub: '10.0.1.20/24', col: 0, row: 2 },
      { id: 'r', kind: 'balancer', label: 'VPC router', sub: '.1 of each subnet', col: 1, row: 1 },
      { id: 'c', kind: 'service', label: 'Host C', sub: '10.0.2.30/24', col: 2, row: 1 },
      { id: 'net', kind: 'external', label: 'Internet', sub: '0.0.0.0/0', col: 3, row: 1 },
    ],
    edges: [
      { id: 'ab', from: 'a', to: 'b', kind: 'sync', label: 'direct' },
      { id: 'ar', from: 'a', to: 'r', kind: 'sync', label: 'to gateway' },
      { id: 'rc', from: 'r', to: 'c', kind: 'sync', label: 'local route' },
      { id: 'rn', from: 'r', to: 'net', kind: 'sync', label: 'default route', labelSide: 'b' },
    ],
    groups: [
      { id: 'gA', label: 'subnet 10.0.1.0/24', col: 0, row: 0, w: 1, h: 3 },
      { id: 'gC', label: 'subnet 10.0.2.0/24', col: 2, row: 0, w: 1, h: 3 },
    ],
    steps: [
      {
        caption: 'Host A sends to Host B. A applies its /24 mask to both addresses. The network parts match, so A sends the packet directly.',
        active: ['a', 'b', 'ab'],
        packet: 'ab',
      },
      {
        caption: 'Host A sends to Host C. The network parts differ, so A sends the packet to its default gateway, the router at 10.0.1.1.',
        active: ['a', 'r', 'ar'],
        packet: 'ar',
      },
      {
        caption: 'The router looks up 10.0.2.30 in its route table. The local route for the VPC matches, so the router delivers the packet to C.',
        active: ['r', 'c', 'rc'],
        packet: 'rc',
      },
      {
        caption: 'Host A sends to 151.101.1.69. Only the default route 0.0.0.0/0 matches, so the packet leaves the VPC.',
        active: ['a', 'r', 'net', 'ar', 'rn'],
        packet: 'rn',
      },
    ],
  },
  {
    id: 'd03-route-lookup',
    title: 'Longest prefix match in a route table',
    cols: 3,
    rows: 4,
    nodes: [
      { id: 'app', kind: 'service', label: 'App host', sub: '10.0.7.20', col: 0, row: 1 },
      { id: 'rt', kind: 'balancer', label: 'Route table', sub: 'private subnets', col: 1, row: 1 },
      { id: 'loc', kind: 'service', label: 'VPC local', sub: '10.0.0.0/16', col: 2, row: 0 },
      { id: 'peer', kind: 'external', label: 'Peer VPC', sub: '10.1.0.0/16', col: 2, row: 1 },
      { id: 'vpn', kind: 'external', label: 'On-prem VPN', sub: '10.1.128.0/17', col: 2, row: 2 },
      { id: 'nat', kind: 'balancer', label: 'NAT gateway', sub: '0.0.0.0/0', col: 2, row: 3 },
    ],
    edges: [
      { id: 'e-app', from: 'app', to: 'rt', kind: 'sync', label: 'packet' },
      { id: 'e-loc', from: 'rt', to: 'loc', kind: 'sync', label: 'local' },
      { id: 'e-peer', from: 'rt', to: 'peer', kind: 'sync', label: 'pcx-0a1b' },
      { id: 'e-vpn', from: 'rt', to: 'vpn', kind: 'sync', label: 'tgw-77c2' },
      { id: 'e-nat', from: 'rt', to: 'nat', kind: 'sync', label: 'nat-31f9' },
    ],
    steps: [
      {
        caption: 'Destination 10.0.9.14 matches 10.0.0.0/16 and 0.0.0.0/0. The /16 route is longer, so the packet stays in the VPC.',
        active: ['app', 'rt', 'loc', 'e-app', 'e-loc'],
        packet: 'e-loc',
      },
      {
        caption: 'Destination 10.1.9.4 matches 10.1.0.0/16 and 0.0.0.0/0. The /16 route wins, so the packet goes to the peer VPC.',
        active: ['rt', 'peer', 'e-peer'],
        packet: 'e-peer',
      },
      {
        caption: 'Destination 10.1.200.7 matches 10.1.0.0/16, 10.1.128.0/17 and 0.0.0.0/0. The /17 route is the longest, so the packet goes to the VPN.',
        active: ['rt', 'vpn', 'e-vpn'],
        packet: 'e-vpn',
      },
      {
        caption: 'Destination 151.101.1.69 matches only 0.0.0.0/0. The packet goes to the NAT gateway and then to the internet.',
        active: ['rt', 'nat', 'e-nat'],
        packet: 'e-nat',
      },
    ],
  },
];

export const glossary: GlossaryTerm[] = [
  {
    id: 'ip-address',
    term: 'IP address',
    definition:
      'A number that identifies a network interface. An IPv4 address has 32 bits, written as four decimal bytes, for example `10.0.1.10`. Routers use it to forward packets.',
    aws: 'Private IPv4 address / Elastic IP',
    gcp: 'Internal IP / External IP',
    azure: 'Private IP / Public IP address',
  },
  {
    id: 'ipv6',
    term: 'IPv6',
    definition:
      'The version of IP with 128-bit addresses, written in hexadecimal groups, for example `2001:db8::1`. A standard IPv6 subnet is a /64.',
  },
  {
    id: 'cidr',
    term: 'CIDR notation',
    definition:
      'A way to write an address range as a base address and a prefix length, for example `10.0.0.0/16`. The prefix length is the number of fixed leading bits.',
    aws: 'VPC CIDR block',
    gcp: 'Subnet IP range',
    azure: 'VNet address space',
  },
  {
    id: 'subnet',
    term: 'Subnet',
    definition:
      'A contiguous address range inside a network. Hosts in the same subnet send packets to each other directly. Packets to other subnets go through a router.',
    aws: 'VPC subnet (one Availability Zone)',
    gcp: 'VPC subnet (regional)',
    azure: 'Virtual network subnet',
  },
  {
    id: 'private-address-range',
    term: 'Private address range',
    definition:
      'An IPv4 range that is not routed on the public internet (RFC 1918): `10.0.0.0/8`, `172.16.0.0/12` and `192.168.0.0/16`.',
  },
  {
    id: 'route-table',
    term: 'Route table',
    definition:
      'A list of rules that a router uses to forward a packet. Each rule has a destination range and a target, for example a gateway or a peering link.',
    aws: 'VPC route table',
    gcp: 'VPC routes',
    azure: 'Route table (user-defined routes)',
  },
  {
    id: 'longest-prefix-match',
    term: 'Longest prefix match',
    definition:
      'The rule a router uses when more than one route matches a destination. The route with the longest prefix, the most specific range, wins.',
  },
  {
    id: 'default-gateway',
    term: 'Default gateway',
    definition:
      'The router address that a host sends a packet to when the destination is outside its own subnet. In a cloud VPC it is usually the first usable address of the subnet.',
  },
];

export const lesson: Lesson = {
  id: '03.1',
  title: 'IP addresses, subnets, and routing',
  minutes: 20,
  objectives: [
    'Calculate the address count of a CIDR block. Tell if two addresses are in the same subnet.',
    'Predict which route a router selects for a destination, with the longest prefix match rule.',
    'Find an address plan that runs out of addresses or overlaps another network.',
  ],
  pretest: [
    {
      id: '03.1.p1',
      type: 'numeric',
      exercise: 'recall',
      prompt: 'How many IPv4 addresses are in the block `10.20.0.0/20`?',
      unit: 'addresses',
      answer: 4096,
      tolerance: { kind: 'abs', value: 0 },
      steps: [
        'An IPv4 address has 32 bits. The prefix /20 fixes 20 bits.',
        '32 - 20 = 12 bits are free for hosts.',
        '2^12 = 4096 addresses.',
      ],
      explanation:
        'The address count of a block is 2 to the power of (32 - prefix). Each step of one bit in the prefix halves or doubles the count.',
    },
    {
      id: '03.1.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A route table has two routes: `10.0.0.0/16 → local` and `0.0.0.0/0 → nat-gateway`. A host sends a packet to `10.0.5.5`. Which route does the router use?',
      options: [
        {
          id: 'a',
          text: 'The local route, because /16 is more specific than /0.',
          correct: true,
          why: 'Both routes match. The router selects the route with the longest prefix, and /16 is longer than /0.',
        },
        {
          id: 'b',
          text: 'The NAT route, because the default route has priority.',
          correct: false,
          why: 'The default route is the least specific route. It is used only when no other route matches.',
        },
        {
          id: 'c',
          text: 'The route that is first in the table.',
          correct: false,
          why: 'Route order in the table does not matter in IP routing. Prefix length decides. Firewall rules use order, and engineers often confuse the two.',
        },
      ],
      explanation:
        'Routers use the longest prefix match. The most specific matching route wins, independent of its position in the table.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'A checkout service runs on Kubernetes in AWS. On a sale day, the autoscaler increases the Deployment from 120 to 400 pods. After 10 minutes, 140 new pods are still in `ContainerCreating`.',
    },
    {
      kind: 'artifact',
      artifact: {
        title: 'kubectl describe pod checkout-7d9c6-xk2lp (events)',
        language: 'log',
        lines: [
          'Warning  FailedCreatePodSandBox  3m12s  kubelet  Failed to create pod sandbox: rpc error: code = Unknown',
          '  desc = failed to setup network for sandbox "4f1c09e2": plugin type="aws-cni" name="aws-cni"',
          '  failed (add): add cmd: failed to assign an IP address to container',
        ],
      },
    },
    {
      kind: 'p',
      text: 'With the AWS VPC CNI, every pod gets an address from the node subnet. The three node subnets are /24 blocks. The agent that wrote the network code did not calculate the address count, and the reviewer did not check it.',
    },
  ],
  segments: [
    {
      id: '03.1.s1',
      heading: 'Addresses and private ranges',
      blocks: [
        {
          kind: 'p',
          text: 'An {{term:ip-address}} identifies a network interface. An IPv4 address has 32 bits. We write it as four bytes in decimal, for example `10.0.1.10`. An {{term:ipv6}} address has 128 bits.',
        },
        {
          kind: 'p',
          text: 'Internal networks use a {{term:private-address-range}}. The public internet does not route these ranges. Two companies can use the same private range, but then their networks cannot connect without address translation.',
        },
        {
          kind: 'table',
          head: ['Range', 'Addresses', 'Typical use'],
          rows: [
            ['`10.0.0.0/8`', '16,777,216', 'Cloud VPCs, large company networks'],
            ['`172.16.0.0/12`', '1,048,576', 'Docker default bridges, some VPCs'],
            ['`192.168.0.0/16`', '65,536', 'Office and home networks'],
            ['`100.64.0.0/10`', '4,194,304', 'Shared address space (RFC 6598), extra pod ranges'],
          ],
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'The range `172.16.0.0/12` ends at `172.31.255.255`. The address `172.32.0.1` is a public address. Engineers often think that all of `172.x` is private.',
        },
      ],
    },
    {
      id: '03.1.s2',
      heading: 'CIDR blocks and address count',
      blocks: [
        {
          kind: 'p',
          text: '{{term:cidr}} writes a range as a base address and a prefix length. The prefix length is the number of fixed leading bits. The remaining bits are free. A block with prefix /n has 2^(32 - n) addresses.',
        },
        {
          kind: 'table',
          head: ['Prefix', 'Addresses', 'Usable in an AWS subnet'],
          rows: [
            ['/16', '65,536', '65,531'],
            ['/20', '4,096', '4,091'],
            ['/22', '1,024', '1,019'],
            ['/24', '256', '251'],
            ['/26', '64', '59'],
            ['/28', '16', '11'],
          ],
        },
        {
          kind: 'p',
          text: 'A cloud provider reserves some addresses in each {{term:subnet}}. AWS and Azure reserve 5 addresses per subnet. Google Cloud reserves 4. A classic network reserves 2: the network address and the broadcast address.',
        },
        {
          kind: 'ask',
          question: 'Why is the "usable" count the number that matters in a capacity review?',
          answer:
            'Hosts, pods and load balancer nodes can only use the free addresses. The reserved addresses are never available. In a small subnet, 5 reserved addresses are a large share, for example 5 of 16 in a /28.',
        },
      ],
    },
    {
      id: '03.1.s3',
      heading: 'Same subnet or not',
      blocks: [
        {
          kind: 'p',
          text: 'To test if two addresses are in the same subnet, apply the mask of the subnet to both. Keep the first n bits and set the other bits to zero. If the results are equal, the addresses are in the same subnet.',
        },
        {
          kind: 'p',
          text: 'A fast method works for prefixes from /17 to /24. Find the block size in the third byte: 2^(24 - n). Round the third byte down to a multiple of the block size. For a /22, the block size is 4, so `10.0.3.17` is in `10.0.0.0/22`.',
        },
        {
          kind: 'diagram',
          diagramId: 'd03-subnet-routing',
          caption: 'A host sends directly inside its subnet. For all other destinations, it sends the packet to its {{term:default-gateway}}.',
        },
      ],
    },
    {
      id: '03.1.s4',
      heading: 'Routing and the longest prefix match',
      blocks: [
        {
          kind: 'p',
          text: 'A router forwards each packet with a {{term:route-table}}. Each route has a destination range and a target. When more than one route matches, the router uses the {{term:longest-prefix-match}}. The most specific route wins.',
        },
        {
          kind: 'p',
          text: 'The route `0.0.0.0/0` is the default route. It matches all destinations, but it has the shortest prefix. So it is used only when no other route matches. The order of routes in the table has no effect.',
        },
        {
          kind: 'diagram',
          diagramId: 'd03-route-lookup',
          caption: 'Four destinations, four different targets. The prefix length decides each time.',
        },
        {
          kind: 'ask',
          question: 'What happens if your VPC range overlaps the range of a network that you connect to?',
          answer:
            'The local route of the VPC covers the whole VPC range. AWS does not let you point a part of that range at a VPN or peering target. So packets to the overlapping addresses stay inside the VPC, and the remote hosts in that range become unreachable. AWS also refuses a peering connection between VPCs with overlapping ranges.',
        },
      ],
    },
    {
      id: '03.1.s5',
      heading: 'Plan the address space before you need it',
      blocks: [
        {
          kind: 'p',
          text: 'It is difficult to change the range of a subnet after you create it. In AWS, you must create a new subnet and move all workloads. So an address plan must include growth, failure and every consumer of addresses.',
        },
        {
          kind: 'list',
          items: [
            'Count every consumer: nodes, pods (with the AWS VPC CNI), load balancer nodes, database instances and endpoints.',
            'Add spare addresses that the CNI keeps on each node for fast pod start.',
            'Plan for one zone failure. The remaining zones must hold the moved pods.',
            'Keep the range unique across all VPCs, offices and VPN partners. Record it in one address plan.',
          ],
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'Address exhaustion stops scale-out at the moment of peak load. New pods cannot start, and the outage grows while traffic grows.',
        },
      ],
    },
  ],
  worked: {
    title: 'Size a subnet for an EKS node group',
    problem: [
      {
        kind: 'p',
        text: 'A node group in one zone must hold 600 pods at peak. It has 30 nodes. The CNI keeps about 10 spare addresses per node. The team wants 30% headroom. The VPC is `10.20.0.0/16`, and `10.20.0.0/22` is already in use.',
      },
    ],
    steps: [
      {
        text: 'Count the addresses: 600 pods + 30 nodes + 30 × 10 spare = 930 addresses.',
        fade: 0,
      },
      {
        text: 'Add 30% headroom: 930 × 1.3 ≈ 1,209 addresses.',
        fade: 0,
      },
      {
        text: 'Find the smallest block: a /22 has 1,019 usable addresses, which is too small. A /21 has 2,048 - 5 = 2,043 usable addresses. Select a /21.',
        fade: 1,
      },
      {
        text: 'Align the block: a /21 has a block size of 8 in the third byte. The block must start at a multiple of 8. `10.20.4.0` is not aligned, so the first free aligned block is `10.20.8.0/21`.',
        fade: 2,
      },
      {
        text: 'Find the range: `10.20.8.0/21` covers `10.20.8.0` to `10.20.15.255`. It does not overlap `10.20.0.0/22`, which ends at `10.20.3.255`.',
        fade: 1,
      },
    ],
    result:
      'Use `10.20.8.0/21` with 2,043 usable addresses. Record it in the address plan. The range `10.20.4.0` to `10.20.7.255` stays free for a later /22.',
  },
  failureModes: [
    {
      title: 'Subnet address exhaustion',
      symptom: 'New pods or instances do not start during scale-out. Existing pods continue to work, so health checks stay green.',
      signals:
        'Pod events show `failed to assign an IP address to container`. The CNI log shows the EC2 error `InsufficientFreeAddressesInSubnet`. The subnet attribute `AvailableIpAddressCount` is 0 in `aws ec2 describe-subnets`.',
      fix: 'Short term: decrease spare addresses per node, or move pods to a subnet with free addresses. Long term: use larger subnets, prefix delegation, or a secondary range such as `100.64.0.0/16` for pods. Alert when free addresses fall below 20%.',
    },
    {
      title: 'Overlapping ranges block connectivity',
      symptom: 'A new VPN or peering link is up, but connections to some remote hosts time out. Other remote hosts work.',
      signals:
        'Application logs show `connect ETIMEDOUT 10.0.3.15:5432`. The failing addresses are inside the local VPC range. A peering request between overlapping VPCs goes to the state `failed`.',
      fix: 'Renumber one network. This is expensive, so prevent it: keep one address plan, and check every new range against it before you create the VPC.',
    },
    {
      title: 'Route to a deleted target',
      symptom: 'All outbound connections from private subnets time out after a change. Traffic inside the VPC works.',
      signals:
        'The route `0.0.0.0/0` shows the state `blackhole` because its NAT gateway was deleted. Logs show `connect ETIMEDOUT` to every external address, and outbound bytes fall to 0.',
      fix: 'Point the route at a working target. In review, check that each route target has the same lifecycle as its route. Terraform must not destroy a target that a route still uses.',
    },
  ],
  drill: {
    id: '03.1.d',
    proofs: ['b', 'a'],
    type: 'defect',
    exercise: 'defect',
    prompt:
      'An agent wrote the network for a new payments VPC. The company data center connects through a VPN. Mark the lines with defects that break under load, failure, or connectivity.',
    artifact: {
      title: 'network.tf',
      language: 'hcl',
      lines: [
        '# Agent: VPC for payments platform (EKS + RDS)',
        '# On-prem data center via Site-to-Site VPN: 10.0.0.0/12',
        'resource "aws_vpc" "main" {',
        '  cidr_block           = "10.0.0.0/16"',
        '  enable_dns_hostnames = true',
        '}',
        '',
        '# EKS node subnets, one per AZ. Pods get VPC IPs (VPC CNI).',
        '# Peak: 450 checkout pods + about 150 other pods, 30 nodes.',
        'resource "aws_subnet" "eks" {',
        '  count             = 3',
        '  vpc_id            = aws_vpc.main.id',
        '  cidr_block        = cidrsubnet(aws_vpc.main.cidr_block, 8, count.index + 1)',
        '  availability_zone = local.azs[count.index]',
        '}',
        '',
        '# Database subnets, start at 10.0.64.0 to leave room.',
        'resource "aws_subnet" "db" {',
        '  count             = 3',
        '  vpc_id            = aws_vpc.main.id',
        '  cidr_block        = cidrsubnet(aws_vpc.main.cidr_block, 8, count.index + 64)',
        '  availability_zone = local.azs[count.index]',
        '}',
        '',
        '# One private route table and one NAT gateway per AZ.',
        'resource "aws_route" "to_onprem" {',
        '  count                  = 3',
        '  route_table_id         = aws_route_table.private[count.index].id',
        '  destination_cidr_block = "10.0.0.0/12"',
        '  transit_gateway_id     = aws_ec2_transit_gateway.corp.id',
        '}',
        '',
        'resource "aws_route" "default" {',
        '  count                  = 3',
        '  route_table_id         = aws_route_table.private[count.index].id',
        '  destination_cidr_block = "0.0.0.0/0"',
        '  nat_gateway_id         = aws_nat_gateway.az[count.index].id',
        '}',
      ],
    },
    defects: [
      {
        lines: [4, 29],
        title: 'The VPC range overlaps the data center range',
        why: '`10.0.0.0/12` covers `10.0.0.0` to `10.15.255.255`, so it contains the VPC `10.0.0.0/16`. The local route is more specific than the VPN route. Packets to data center hosts in `10.0.x.x` stay in the VPC and time out.',
        fix: 'Select a VPC range outside every on-prem and partner range, for example `10.64.0.0/16`. Check it against the company address plan.',
      },
      {
        lines: [13],
        title: 'Node subnets are too small for peak and for a zone failure',
        why: '`cidrsubnet` with 8 new bits makes /24 subnets with 251 usable addresses each, 753 in total. Peak needs 600 pods + 30 nodes + spare CNI addresses. If one zone fails, two subnets with 502 addresses must hold everything, and scale-out stops.',
        fix: 'Use /20 subnets (4 new bits, 4,091 usable each), or enable prefix delegation, or add a secondary range for pods.',
      },
    ],
    decoys: [
      {
        lines: [21],
        why: 'Netnum 64 to 66 makes `10.0.64.0/24`, `10.0.65.0/24` and `10.0.66.0/24`. They do not overlap the node subnets. The gap is a deliberate reserve.',
      },
      {
        lines: [36, 37],
        why: 'Each zone has its own route table and its own NAT gateway, so the loss of one zone does not stop egress in the other zones. The longer VPC and VPN routes still win for internal destinations.',
      },
    ],
    explanation:
      'Address plans fail at the worst moment: at peak scale-out, at a zone failure, or when a new network connects. Check each range for size under failure and for overlap with every connected network.',
  },
  retrieval: [
    {
      id: '03.1.r1',
      proofs: ['d'],
      type: 'numeric',
      exercise: 'recall',
      prompt: 'How many addresses can hosts use in an AWS subnet with the range `10.0.8.0/26`?',
      unit: 'addresses',
      answer: 59,
      tolerance: { kind: 'abs', value: 0 },
      steps: [
        'A /26 leaves 32 - 26 = 6 free bits: 2^6 = 64 addresses.',
        'AWS reserves 5 addresses: the network address, the router, DNS, one for future use, and the last address.',
        '64 - 5 = 59 usable addresses.',
      ],
      explanation:
        'Always subtract the reserved addresses of the provider. AWS and Azure reserve 5 per subnet. Google Cloud reserves 4.',
    },
    {
      id: '03.1.r2',
      proofs: ['a'],
      type: 'choice',
      exercise: 'predict',
      prompt: 'Host X has the address `10.0.3.17/22`. Host Y has the address `10.0.2.250`. Are they in the same subnet?',
      options: [
        {
          id: 'a',
          text: 'Yes. Both are in `10.0.0.0/22`, which covers `10.0.0.0` to `10.0.3.255`.',
          correct: true,
          why: 'A /22 has a block size of 4 in the third byte. Both third bytes, 3 and 2, round down to 0.',
        },
        {
          id: 'b',
          text: 'No. The third bytes are different, so the subnets are different.',
          correct: false,
          why: 'This is true only for a /24. A shorter prefix includes more than one value of the third byte.',
        },
        {
          id: 'c',
          text: 'No. X is in `10.0.3.0/22` and Y is in `10.0.2.0/22`.',
          correct: false,
          why: 'A /22 must start at a multiple of 4 in the third byte. `10.0.3.0/22` is not a valid block start.',
        },
      ],
      explanation:
        'Apply the mask to both addresses. For a /22, round the third byte down to a multiple of 4 and set the fourth byte to 0. Equal results mean the same subnet.',
    },
    {
      id: '03.1.r3',
      proofs: ['a'],
      type: 'match',
      exercise: 'label',
      diagramId: 'd03-route-lookup',
      prompt:
        'The route table in the diagram has the routes `10.0.0.0/16 → local`, `10.1.0.0/16 → peering`, `10.1.128.0/17 → VPN` and `0.0.0.0/0 → NAT`. Match each destination to its target.',
      pairs: [
        { id: 'a', left: '`10.0.250.3`', right: 'VPC local' },
        { id: 'b', left: '`10.1.127.9`', right: 'Peer VPC' },
        { id: 'c', left: '`10.1.128.1`', right: 'On-prem VPN' },
        { id: 'd', left: '`10.2.0.1`', right: 'NAT gateway' },
      ],
      explanation:
        '`10.1.127.9` is below `10.1.128.0`, so only the /16 peering route matches. `10.1.128.1` matches the /17 too, and the /17 is longer. `10.2.0.1` matches only the default route.',
    },
    {
      id: '03.1.r4',
      proofs: ['a'],
      type: 'order',
      exercise: 'order',
      prompt: 'A host sends a packet to an address in another subnet. Put the steps in order.',
      items: [
        { id: 'a', text: 'The host applies its subnet mask and finds that the destination is not local.' },
        { id: 'b', text: 'The host selects its default gateway as the next hop.' },
        { id: 'c', text: 'The host finds the hardware address of the gateway with ARP.' },
        { id: 'd', text: 'The host sends the frame to the gateway.' },
        { id: 'e', text: 'The router finds the longest matching route and forwards the packet.' },
      ],
      explanation:
        'The host decides local or remote with the mask. For a remote destination, it sends to the gateway, and the router then uses its route table. Without NAT on the path, the destination IP address stays the same on every hop.',
    },
    {
      id: '03.1.r5',
      proofs: ['b'],
      type: 'choice',
      exercise: 'recall',
      multiple: true,
      prompt: 'An agent proposes ranges for a new VPC. Which ranges are private (RFC 1918)? Select all that apply.',
      options: [
        {
          id: 'a',
          text: '`10.64.0.0/16`',
          correct: true,
          why: 'It is inside `10.0.0.0/8`.',
        },
        {
          id: 'b',
          text: '`172.31.0.0/16`',
          correct: true,
          why: 'It is inside `172.16.0.0/12`, which ends at `172.31.255.255`. It is also the default VPC range in AWS.',
        },
        {
          id: 'c',
          text: '`172.32.0.0/16`',
          correct: false,
          why: 'It is outside `172.16.0.0/12`. These are public addresses that belong to someone else, so traffic to that owner breaks.',
        },
        {
          id: 'd',
          text: '`192.169.0.0/16`',
          correct: false,
          why: 'The private range is `192.168.0.0/16`. A one-digit typo makes the range public.',
        },
      ],
      explanation:
        'Only three ranges are private in RFC 1918. A public range in a VPC hides the real owner of those addresses from your hosts.',
    },
  ],
  checklist: [
    'The VPC range does not overlap any on-prem, partner, or other VPC range in the address plan.',
    'Each subnet has enough usable addresses for peak load plus headroom, after the provider reserves its addresses.',
    'The remaining zones can hold all workloads when one zone fails.',
    'Pod addresses are counted when the CNI assigns VPC addresses to pods.',
    'Every route target exists and has the same lifecycle as its route.',
    'Every CIDR block starts on a valid boundary for its prefix length.',
  ],
  glossary: [
    'ip-address',
    'ipv6',
    'cidr',
    'subnet',
    'private-address-range',
    'route-table',
    'longest-prefix-match',
    'default-gateway',
  ],
};
