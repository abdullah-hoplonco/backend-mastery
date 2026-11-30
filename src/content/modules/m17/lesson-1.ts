import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'vpc',
    term: 'Virtual private cloud (VPC)',
    definition:
      'A private network in one cloud region, with its own address range. You divide it into subnets and control its routes and filters.',
    aws: 'Amazon VPC (regional)',
    gcp: 'VPC network (global)',
    azure: 'Virtual network, VNet (regional)',
  },
  {
    id: 'subnet-reserved-addresses',
    term: 'Reserved subnet addresses',
    definition:
      'Addresses in each subnet that the cloud keeps for itself. AWS keeps five: the network address, the VPC router, the DNS server, one for future use, and the last address.',
    aws: '5 per subnet',
    gcp: '4 in the primary range',
    azure: '5 per subnet',
  },
  {
    id: 'main-route-table',
    term: 'Main route table',
    definition:
      'The route table that AWS creates with a VPC. Every subnet with no explicit route table association uses it.',
    aws: 'Main route table ("Main": true)',
  },
  {
    id: 'local-route',
    term: 'Local route',
    definition:
      'The route for the VPC range that every VPC route table has. It sends traffic between all subnets of the VPC. You cannot delete it.',
  },
  {
    id: 'internet-gateway',
    term: 'Internet gateway',
    definition:
      'A VPC component that connects the VPC to the internet. A route to it, plus a public IP on the host, makes the host reachable from the internet.',
    aws: 'Internet gateway (igw-)',
    gcp: 'Default internet gateway (next hop of the default route)',
    azure: 'System route with next hop Internet',
  },
  {
    id: 'public-subnet',
    term: 'Public subnet',
    definition: 'A subnet whose route table sends `0.0.0.0/0` to an internet gateway.',
  },
  {
    id: 'private-subnet',
    term: 'Private subnet',
    definition:
      'A subnet with no route to an internet gateway. Its outbound internet traffic, if any, goes through a NAT gateway. The internet cannot open connections to its hosts.',
  },
  {
    id: 'isolated-subnet',
    term: 'Isolated subnet',
    definition: 'A subnet with no default route. Its hosts reach only the VPC, connected networks, and private endpoints.',
  },
  {
    id: 'default-vpc',
    term: 'Default VPC',
    definition:
      'The VPC that AWS creates in each region of an account, `172.31.0.0/16`, with a public subnet in each zone. A resource launched with no subnet goes there and gets a public IP.',
    aws: 'Default VPC',
    gcp: '`default` network (allows SSH and RDP from anywhere)',
    azure: 'No default VNet',
  },
  {
    id: 'secondary-cidr',
    term: 'Secondary CIDR block',
    definition:
      'An extra address range that you add to an existing VPC. New subnets can use it. Existing subnets keep their size.',
    aws: 'VPC secondary IPv4 CIDR block',
    gcp: 'Secondary subnet range',
    azure: 'Additional VNet address space',
  },
  {
    id: 'ipam',
    term: 'IP address manager (IPAM)',
    definition:
      'A registry for the address plan. It records which ranges exist, who owns each one, and which ranges are free, so that two networks do not get overlapping ranges.',
    aws: 'Amazon VPC IP Address Manager',
    azure: 'Azure Virtual Network Manager IPAM',
  },
  {
    id: 'address-exhaustion',
    term: 'Subnet address exhaustion',
    definition:
      'The state of a subnet with no free addresses. New hosts, tasks, and network interfaces in that subnet fail to start.',
  },
  {
    id: 'deploy-surge',
    term: 'Deploy surge',
    definition:
      'The extra copies that a rolling deploy runs at the same time as the old copies. At a 200% maximum, a service with 150 tasks can run 300 for a short time.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd17-1-vpc-layout',
    title: 'One VPC, three zones, three subnet tiers',
    cols: 3,
    rows: 4,
    nodes: [
      { id: 'inet', kind: 'external', label: 'Internet', sub: 'clients', col: 0, row: 0 },
      { id: 'igw', kind: 'service', label: 'Internet gw', sub: 'AWS managed', col: 1, row: 0 },
      { id: 'albA', kind: 'balancer', label: 'ALB node a', sub: 'public /24', col: 0, row: 1 },
      { id: 'albB', kind: 'balancer', label: 'ALB node b', sub: 'public /24', col: 1, row: 1 },
      { id: 'albC', kind: 'balancer', label: 'ALB node c', sub: 'public /24', col: 2, row: 1 },
      { id: 'tA', kind: 'service', label: 'tasks a', sub: 'private /20', col: 0, row: 2 },
      { id: 'tB', kind: 'service', label: 'tasks b', sub: 'private /20', col: 1, row: 2 },
      { id: 'tC', kind: 'service', label: 'tasks c', sub: 'private /20', col: 2, row: 2 },
      { id: 'pgA', kind: 'datastore', label: 'PostgreSQL', sub: 'data /24 primary', col: 0, row: 3 },
      { id: 'pgB', kind: 'datastore', label: 'PostgreSQL', sub: 'data /24 standby', col: 1, row: 3 },
      { id: 'dC', kind: 'note', label: 'data subnet c', sub: 'empty, reserved', col: 2, row: 3 },
    ],
    edges: [
      { id: 'e1', from: 'inet', to: 'igw', kind: 'sync', label: 'HTTPS 443' },
      { id: 'e2', from: 'igw', to: 'albB', kind: 'sync' },
      { id: 'e3', from: 'albB', to: 'tB', kind: 'sync', label: ':8080' },
      { id: 'e4', from: 'tB', to: 'pgA', kind: 'sync', label: ':5432' },
      { id: 'e5', from: 'pgA', to: 'pgB', kind: 'link', label: 'replication', labelSide: 'b' },
    ],
    groups: [
      { id: 'zA', label: 'zone a (use1-az1)', col: 0, row: 1, w: 1, h: 3 },
      { id: 'zB', label: 'zone b (use1-az2)', col: 1, row: 1, w: 1, h: 3 },
      { id: 'zC', label: 'zone c (use1-az4)', col: 2, row: 1, w: 1, h: 3 },
    ],
    steps: [
      {
        caption: 'The VPC `10.20.0.0/16` covers three zones. Each zone has three subnets: public, private, and data. A subnet never spans two zones on AWS.',
        active: ['zA', 'zB', 'zC'],
      },
      {
        caption: 'Internet traffic enters through the internet gateway and reaches the ALB nodes in the public subnets.',
        active: ['inet', 'igw', 'albB', 'e1', 'e2'],
        packet: 'e1',
      },
      {
        caption: 'The ALB sends the request to a task in a private subnet. The tasks have no public IP and no route from the internet.',
        active: ['albB', 'tB', 'e3'],
        packet: 'e3',
      },
      {
        caption: 'The task calls PostgreSQL in a data subnet. The data subnets have only the local route, so they have no internet path in either direction.',
        active: ['tB', 'pgA', 'pgB', 'e4', 'e5'],
        packet: 'e4',
      },
    ],
  },
  {
    id: 'd17-1-default-vpc',
    title: 'A launch with no subnet becomes public',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'call', kind: 'process', label: 'RunInstances', sub: 'no SubnetId', col: 0, row: 0 },
      { id: 'dsub', kind: 'note', label: 'Default subnet', sub: '172.31.0.0/20', col: 1, row: 0 },
      { id: 'inst', kind: 'service', label: 'EC2 instance', sub: 'public IP: yes', col: 2, row: 0 },
      { id: 'inet', kind: 'external', label: 'Internet', sub: 'scanners', col: 3, row: 0 },
      { id: 'rt', kind: 'note', label: 'Main route table', sub: '0.0.0.0/0 → igw', col: 1, row: 1 },
    ],
    edges: [
      { id: 'e1', from: 'call', to: 'dsub', kind: 'sync', label: 'default VPC' },
      { id: 'e2', from: 'dsub', to: 'inst', kind: 'sync', label: 'map public IP' },
      { id: 'e3', from: 'inet', to: 'inst', kind: 'sync', label: 'SSH scans', labelSide: 'b' },
      { id: 'e4', from: 'dsub', to: 'rt', kind: 'link' },
    ],
    failures: ['e3'],
    steps: [
      {
        caption: 'Agent code calls `RunInstances` with no subnet. AWS places the instance in a default subnet of the default VPC.',
        active: ['call', 'dsub', 'e1'],
        packet: 'e1',
      },
      {
        caption: 'Default subnets have `MapPublicIpOnLaunch: true`, so the instance gets a public IPv4 address.',
        active: ['dsub', 'inst', 'e2'],
        packet: 'e2',
      },
      {
        caption: 'The default route table sends `0.0.0.0/0` to the internet gateway. The subnet is public.',
        active: ['dsub', 'rt', 'e4'],
      },
      {
        caption: 'Internet scanners probe port 22 within minutes. Now only the security group blocks the internet from the host.',
        active: ['inet', 'inst', 'e3'],
        failed: ['e3'],
        packet: 'e3',
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '17.1',
  title: 'VPC, subnets, route tables, and IP planning',
  minutes: 23,
  objectives: [
    'Identify public and private subnets from route tables, and plan non-overlapping CIDR blocks with room for container IP growth.',
    'Calculate the usable addresses of a subnet, and the peak address demand during a rolling deploy.',
    'Find a subnet that is public by accident, through the main route table or the default VPC.',
  ],
  pretest: [
    {
      id: '17.1.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A subnet has a route table with two routes: `10.20.0.0/16 → local` and `0.0.0.0/0 → nat-0a7e`. A task in it has only a private IP. Can a host on the internet open a connection to the task?',
      options: [
        {
          id: 'a',
          text: 'No. The subnet is private: the task can connect out through the NAT gateway, but nothing can connect in.',
          correct: true,
          why: 'A NAT gateway translates outbound connections and their replies only. No route and no address lets an internet host start a connection to the task.',
        },
        {
          id: 'b',
          text: 'Yes, because the subnet has a default route to `0.0.0.0/0`.',
          correct: false,
          why: 'A default route alone does not make a subnet public. The target decides: an internet gateway makes it public, a NAT gateway does not.',
        },
        {
          id: 'c',
          text: 'Yes, through the NAT gateway Elastic IP.',
          correct: false,
          why: 'The NAT gateway does not forward new inbound connections to hosts behind it. It is not a port forwarder.',
        },
      ],
      explanation:
        'The target of `0.0.0.0/0` decides the subnet kind. `igw-` means public, `nat-` means private, and no default route means isolated.',
    },
    {
      id: '17.1.p2',
      type: 'numeric',
      exercise: 'estimate',
      prompt: 'How many addresses can you give to tasks in one AWS subnet with the prefix /26?',
      unit: 'addresses',
      answer: 59,
      tolerance: { kind: 'abs', value: 0 },
      steps: [
        'A /26 has 2^(32 − 26) = 64 addresses.',
        'AWS reserves 5 addresses in each subnet: the first four and the last one.',
        'Usable: 64 − 5 = 59.',
      ],
      explanation:
        'Always subtract the 5 reserved addresses on AWS. The loss is large in small subnets: a /28 gives 11 usable addresses of 16.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'The `payments` service runs 450 container tasks in three private subnets, 150 in each. Each subnet is a /24 with 251 usable addresses. Each task gets its own VPC address.',
    },
    {
      kind: 'p',
      text: 'At 14:10 a rolling deploy starts with a maximum of 200%. Old and new tasks run together, so each subnet needs about 300 task addresses. New tasks stop in `PROVISIONING`, and the interface calls fail with `InsufficientFreeAddressesInSubnet`.',
    },
    {
      kind: 'p',
      text: 'The same week, a partner asks for a private link to their network, `10.0.0.0/16`. The agent created your VPC with `10.0.0.0/16` too. Both problems come from the address plan. You cannot change the range of an existing subnet, or the primary range of a VPC.',
    },
  ],
  segments: [
    {
      id: '17.1.s1',
      heading: 'A VPC and its zonal subnets',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:vpc}} is a private address range in one region. Its {{term:cidr}} block is between /16 and /28. Each {{term:subnet}} takes a part of that range and sits in one {{term:availability-zone|zone}}.',
        },
        { kind: 'diagram', diagramId: 'd17-1-vpc-layout', caption: 'Step through the tiers. Each zone has one subnet per tier.' },
        {
          kind: 'p',
          text: 'AWS keeps five {{term:subnet-reserved-addresses|reserved addresses}} in each subnet. In `10.20.1.0/24` they are `.0` (network), `.1` (VPC router), `.2` (DNS), `.3` (future use), and `.255` (last). So a /24 gives 251 usable addresses, not 256.',
        },
        {
          kind: 'table',
          head: ['Prefix', 'Addresses', 'Usable on AWS'],
          rows: [
            ['/28', '16', '11'],
            ['/26', '64', '59'],
            ['/24', '256', '251'],
            ['/22', '1,024', '1,019'],
            ['/20', '4,096', '4,091'],
          ],
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'You cannot resize a subnet after you create it. You can add a {{term:secondary-cidr|secondary CIDR block}} to the VPC and create new subnets in it. Size the subnets before the first deploy.',
        },
        {
          kind: 'p',
          text: 'Other clouds differ. A GCP subnet is regional, and an Azure subnet spans the zones of its region. A rule such as "one subnet per zone" is specific to AWS.',
        },
      ],
    },
    {
      id: '17.1.s2',
      heading: 'Route tables decide public or private',
      blocks: [
        {
          kind: 'p',
          text: 'Every {{term:route-table}} in a VPC has a {{term:local-route|local route}} for the VPC range, so all subnets can reach each other. The target of the default route `0.0.0.0/0` decides the subnet kind.',
        },
        {
          kind: 'list',
          items: [
            '{{term:public-subnet|Public subnet}}: `0.0.0.0/0` goes to an {{term:internet-gateway|internet gateway}} (`igw-`).',
            '{{term:private-subnet|Private subnet}}: `0.0.0.0/0` goes to a NAT gateway (`nat-`). Hosts can connect out, but the internet cannot connect in.',
            '{{term:isolated-subnet|Isolated subnet}}: no default route. Hosts reach only the VPC, connected networks, and private endpoints.',
          ],
        },
        {
          kind: 'p',
          text: 'A subnet with no explicit association uses the {{term:main-route-table|main route table}}. A host in a public subnet is reachable from the internet only if it also has a public IP. The security group (17.2) is the next filter.',
        },
        {
          kind: 'table',
          head: ['Route table', 'Routes', 'Main', 'Associated subnets', 'Subnet kind'],
          rows: [
            ['`rtb-0a1` public', '`10.20.0.0/16 → local`, `0.0.0.0/0 → igw-0e55`', 'no', 'public-a, public-b, public-c', 'public'],
            ['`rtb-0b2` private-a', '`10.20.0.0/16 → local`, `0.0.0.0/0 → nat-0a7e`', 'no', 'private-a', 'private'],
            ['`rtb-0c3` data', '`10.20.0.0/16 → local`', 'no', 'data-a, data-b, data-c', 'isolated'],
            ['`rtb-0d4` main', '`10.20.0.0/16 → local`', 'yes', 'every subnet with no association', 'isolated (correct)'],
          ],
        },
        {
          kind: 'ask',
          question: 'A new subnet has no explicit association. The main route table has `0.0.0.0/0 → igw-0e55`. What kind of subnet is it?',
          answer:
            'It is public. It uses the main route table, so its default route goes to the internet gateway. Any host in it with a public IP is reachable from the internet. Keep only the local route in the main route table.',
        },
      ],
    },
    {
      id: '17.1.s3',
      heading: 'Public by accident',
      blocks: [
        {
          kind: 'p',
          text: 'Two paths make a resource public with no line that says "public". First, the main route table has a route to the internet gateway. Then every new subnet without an explicit association is public.',
        },
        {
          kind: 'p',
          text: 'Second, a launch call with no subnet goes to the {{term:default-vpc|default VPC}}, `172.31.0.0/16`. Every default subnet is public and gives each instance a public IP at launch.',
        },
        { kind: 'diagram', diagramId: 'd17-1-default-vpc', caption: 'Step through a launch call that has no subnet.' },
        {
          kind: 'notice',
          level: 'warning',
          text: 'Check every launch call and module in agent code for a subnet argument. A missing `subnet_id` or `SubnetId` is not a style issue. It puts the resource in a public network.',
        },
        {
          kind: 'p',
          text: 'GCP creates a `default` network with firewall rules that allow SSH and RDP from `0.0.0.0/0`. Azure has no default VNet. On every cloud, delete or lock the default network in production accounts.',
        },
      ],
    },
    {
      id: '17.1.s4',
      heading: 'An address plan for every network you may connect',
      blocks: [
        {
          kind: 'p',
          text: 'Peering and transit hubs cannot route between overlapping ranges. Give a unique range to every network that may connect later: other environments, regions, accounts, partners, and on-premises sites.',
        },
        {
          kind: 'p',
          text: 'Do not use `10.0.0.0/16`, the default in many templates. Do not use `172.17.0.0/16`, the Docker bridge default. Reserve a supernet for each environment, and allocate a /16 for each VPC from it. {{term:ipam|IPAM}} records each allocation, so a second team cannot take the same range.',
        },
        {
          kind: 'table',
          head: ['Range', 'Use', 'Note'],
          rows: [
            ['`10.0.0.0/8`', 'Organization', 'All cloud VPCs come from here.'],
            ['`10.16.0.0/12`', 'Production', '16 blocks of /16.'],
            ['`10.16.0.0/16`', 'prod us-east-1', 'Allocated in IPAM.'],
            ['`10.17.0.0/16`', 'prod eu-west-1', 'Allocated in IPAM.'],
            ['`10.32.0.0/12`', 'Non-production', 'Staging and development.'],
            ['`10.0.0.0/16`', 'Do not use', 'Template default. Partners often use it too.'],
            ['`172.17.0.0/16`', 'Do not use', 'Docker bridge default. A host with Docker sends this range to its local bridge.'],
          ],
        },
        {
          kind: 'ask',
          question: 'Why is it so expensive to change the range of a VPC after launch?',
          answer:
            'A subnet cannot change its range. You must build new subnets and move every instance, task, database, and load balancer. Then you update every route, allow-list, and firewall rule that names the old range. It is a migration, not a config change.',
        },
      ],
    },
    {
      id: '17.1.s5',
      heading: 'Container address growth',
      blocks: [
        {
          kind: 'p',
          text: 'Some container platforms give each task or pod its own VPC address: ECS in `awsvpc` mode, and EKS with the Amazon VPC CNI. Then the subnet size limits the task count, not the CPU. Lesson 22.1 teaches pod networking in full.',
        },
        {
          kind: 'p',
          text: 'Peak demand is tasks × {{term:deploy-surge|deploy surge}} + hosts + warm address pools + endpoint and load balancer interfaces. Add headroom, then plan for 2–3 years of growth. When demand passes the free count, you get {{term:address-exhaustion|address exhaustion}}.',
        },
        {
          kind: 'table',
          head: ['Demand item', 'Zone a', 'Zone b', 'Zone c', 'Total'],
          rows: [
            ['Running tasks', '150', '150', '150', '450'],
            ['Surge copies at 200%', '150', '150', '150', '450'],
            ['Hosts (Fargate: none)', '0', '0', '0', '0'],
            ['Interface endpoint interfaces', '4', '4', '4', '12'],
            ['Peak demand', '304', '304', '304', '912'],
            ['Usable in a /24', '251', '251', '251', '753'],
          ],
        },
        {
          kind: 'p',
          text: 'An ALB needs subnets of /27 or larger, with at least 8 free addresses in each. When the main plan is full, a secondary range from `100.64.0.0/10` can hold container addresses.',
        },
        {
          kind: 'ask',
          question: 'The service ran without problems at 13:00. Why does the deploy fail at 14:10?',
          answer:
            'At 13:00 each subnet holds 150 tasks and 4 interfaces, inside 251 usable addresses. The deploy starts up to 150 new tasks per subnet before old tasks stop. The peak is 304, so the last 53 new tasks in each subnet get no address.',
        },
      ],
    },
  ],
  worked: {
    title: 'Plan the subnets for growth',
    problem: [
      {
        kind: 'p',
        text: 'Plan the subnets for a service with 900 tasks at peak, a 200% rolling deploy, three zones, and 3x growth in two years. Each task gets a VPC address. The VPC gets one /16.',
      },
    ],
    steps: [
      { text: 'Peak tasks per zone during a deploy: 900 × 2 ÷ 3 = 600 addresses.', fade: 0 },
      { text: 'Add hosts, endpoint interfaces, and 25% headroom: about 800 addresses per zone.', fade: 0 },
      {
        text: 'Apply 3x growth: 2,400 per zone. A /21 gives 2,043 usable, which is too small. A /20 gives 4,091 usable, so use a /20 for each private subnet.',
        fade: 1,
      },
      { text: 'Select a /24 for each public subnet and a /24 for each data subnet. The ALB needs only a /27, but a /24 costs little in a /16.', fade: 0 },
      { text: 'Check the fit: 3 × 4,096 + 6 × 256 = 13,824 of 65,536 addresses. About 79% of the /16 stays free for new subnets.', fade: 1 },
      {
        text: 'Check the /16 against the organization plan, the partner range, and the on-premises range. Record it in IPAM before anybody creates the VPC.',
        fade: 2,
      },
    ],
    result:
      'Three /20 private subnets, three /24 public subnets, and three /24 data subnets fit in one /16 with room to grow. The range is unique across every network that may connect.',
  },
  failureModes: [
    {
      title: 'Subnet address exhaustion during a deploy',
      symptom: 'New tasks stop in `PROVISIONING` at the surge step. The deploy does not finish, and the old tasks keep running.',
      signals:
        'The interface calls fail with `InsufficientFreeAddressesInSubnet`. `AvailableIpAddressCount` in `aws ec2 describe-subnets` is near 0 for the private subnets.',
      fix: 'First, lower the deploy maximum, or add a new, larger subnet from a secondary CIDR and add it to the service. Then plan the subnets again for growth, because a subnet cannot grow.',
    },
    {
      title: 'Overlapping ranges block a link',
      symptom: 'A peering connection to a partner or another environment does not work, or one network never gets a route through the hub.',
      signals:
        'The peering connection goes to the state `failed` because the CIDR blocks overlap. In a transit hub, one attachment range has no route, or a more specific route wins for the wrong network.',
      fix: 'Change the range of one network, which is a migration. Or expose one service through an endpoint service, which allows overlapping ranges (17.4).',
    },
    {
      title: 'A data subnet is public by accident',
      symptom: 'A host or database in a "data" subnet is reachable from the internet.',
      signals:
        'The subnet has no explicit route table association. The main route table has `0.0.0.0/0 → igw-`. Flow logs show connections from internet addresses to a host with a public IP.',
      fix: 'Keep only the local route in the main route table. Associate every subnet explicitly. Turn off `MapPublicIpOnLaunch` on every non-public subnet.',
    },
  ],
  drill: {
    id: '17.1.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt:
      'An agent opened a pull request for the new `payments` VPC. It attached its subnet plan and the AWS CLI export of the result. Review it. Mark each line that causes a defect.',
    artifact: {
      title: 'payments VPC: agent subnet plan and aws ec2 export (excerpt)',
      language: 'json',
      lines: [
        '// Plan: payments VPC 10.20.0.0/16, us-east-1, ECS awsvpc mode',
        '// Load: 300 tasks in steady state, deploy maximumPercent 200, spread over 3 zones',
        '// private-a/b/c: /26 each. data-a/b/c: /24 each, no internet path.',
        '// $ aws ec2 describe-subnets --filters Name=vpc-id,Values=vpc-0f3a9c21',
        '{ "Subnets": [',
        '  { "SubnetId": "subnet-0a11", "CidrBlock": "10.20.0.0/24", "AvailabilityZoneId": "use1-az1", "MapPublicIpOnLaunch": false, "Name": "public-a" },',
        '  { "SubnetId": "subnet-0a12", "CidrBlock": "10.20.1.0/24", "AvailabilityZoneId": "use1-az2", "MapPublicIpOnLaunch": false, "Name": "public-b" },',
        '  { "SubnetId": "subnet-0a13", "CidrBlock": "10.20.2.0/24", "AvailabilityZoneId": "use1-az4", "MapPublicIpOnLaunch": false, "Name": "public-c" },',
        '  { "SubnetId": "subnet-0b21", "CidrBlock": "10.20.16.0/26", "AvailabilityZoneId": "use1-az1", "AvailableIpAddressCount": 59, "Name": "private-a" },',
        '  { "SubnetId": "subnet-0b22", "CidrBlock": "10.20.16.64/26", "AvailabilityZoneId": "use1-az2", "AvailableIpAddressCount": 59, "Name": "private-b" },',
        '  { "SubnetId": "subnet-0b23", "CidrBlock": "10.20.16.128/26", "AvailabilityZoneId": "use1-az4", "AvailableIpAddressCount": 59, "Name": "private-c" },',
        '  { "SubnetId": "subnet-0d31", "CidrBlock": "10.20.32.0/24", "AvailabilityZoneId": "use1-az1", "MapPublicIpOnLaunch": false, "Name": "data-a" },',
        '  { "SubnetId": "subnet-0d32", "CidrBlock": "10.20.33.0/24", "AvailabilityZoneId": "use1-az2", "MapPublicIpOnLaunch": false, "Name": "data-b" },',
        '  { "SubnetId": "subnet-0d33", "CidrBlock": "10.20.34.0/24", "AvailabilityZoneId": "use1-az4", "MapPublicIpOnLaunch": false, "Name": "data-c" }',
        '] }',
        '// $ aws ec2 describe-route-tables --filters Name=vpc-id,Values=vpc-0f3a9c21',
        '{ "RouteTables": [',
        '  { "RouteTableId": "rtb-0p01",',
        '    "Associations": [ { "Main": false, "SubnetId": "subnet-0a11" }, { "Main": false, "SubnetId": "subnet-0a12" }, { "Main": false, "SubnetId": "subnet-0a13" } ],',
        '    "Routes": [ { "DestinationCidrBlock": "10.20.0.0/16", "GatewayId": "local" },',
        '                { "DestinationCidrBlock": "0.0.0.0/0", "GatewayId": "igw-0e55" } ] },',
        '  { "RouteTableId": "rtb-0q01",',
        '    "Associations": [ { "Main": false, "SubnetId": "subnet-0b21" } ],',
        '    "Routes": [ { "DestinationCidrBlock": "10.20.0.0/16", "GatewayId": "local" },',
        '                { "DestinationCidrBlock": "0.0.0.0/0", "NatGatewayId": "nat-0a1" } ] },',
        '  { "RouteTableId": "rtb-0q02",',
        '    "Associations": [ { "Main": false, "SubnetId": "subnet-0b22" } ],',
        '    "Routes": [ { "DestinationCidrBlock": "10.20.0.0/16", "GatewayId": "local" },',
        '                { "DestinationCidrBlock": "0.0.0.0/0", "NatGatewayId": "nat-0b1" } ] },',
        '  { "RouteTableId": "rtb-0q03",',
        '    "Associations": [ { "Main": false, "SubnetId": "subnet-0b23" } ],',
        '    "Routes": [ { "DestinationCidrBlock": "10.20.0.0/16", "GatewayId": "local" },',
        '                { "DestinationCidrBlock": "0.0.0.0/0", "NatGatewayId": "nat-0c1" } ] },',
        '  { "RouteTableId": "rtb-0d01",',
        '    "Associations": [ { "Main": false, "SubnetId": "subnet-0d31" }, { "Main": false, "SubnetId": "subnet-0d32" } ],',
        '    "Routes": [ { "DestinationCidrBlock": "10.20.0.0/16", "GatewayId": "local" } ] },',
        '  { "RouteTableId": "rtb-0m01",',
        '    "Associations": [ { "Main": true, "RouteTableAssociationId": "rtbassoc-0m01" } ],',
        '    "Routes": [ { "DestinationCidrBlock": "10.20.0.0/16", "GatewayId": "local" },',
        '                { "DestinationCidrBlock": "0.0.0.0/0", "GatewayId": "igw-0e55" } ] }',
        '] }',
      ],
    },
    defects: [
      {
        lines: [14, 38, 40],
        title: 'The data subnet in zone c is public through the main route table',
        why: '`subnet-0d33` (data-c) is in no association list, so it uses the main route table. The main table sends `0.0.0.0/0` to `igw-0e55`, so data-c is a public subnet. A database replica or host there with a public address is reachable from the internet, and the plan says "no internet path".',
        fix: 'Remove the internet gateway route from the main route table, so it keeps only the local route. Associate `subnet-0d33` with `rtb-0d01` explicitly.',
      },
      {
        lines: [3, 9, 10, 11],
        title: 'The private subnets are far too small for the task count',
        why: 'The plan needs 300 tasks over 3 zones, so 100 per zone, and 200 per zone during a deploy. A /26 has 59 usable addresses. The service cannot reach its normal size, and every deploy fails with address exhaustion.',
        fix: 'Use at least a /24 per private subnet (251 usable), and a /22 or /20 for growth. Subnets cannot grow, so create new ones and move the service before launch.',
      },
    ],
    decoys: [
      {
        lines: [35, 36],
        why: 'The data route table for zones a and b has only the local route. This is correct: a database needs no internet path, and the VPC route reaches the app subnets.',
      },
      {
        lines: [21],
        why: 'The public route table sends `0.0.0.0/0` to the internet gateway. This is correct for the public subnets that hold the ALB nodes and the NAT gateways.',
      },
    ],
    explanation:
      'Both defects pass a quick read. The main table defect needs you to check that every subnet appears in an association. The size defect needs you to divide the task count by the zones and multiply by the surge.',
  },
  retrieval: [
    {
      id: '17.1.r1',
      type: 'match',
      exercise: 'label',
      proofs: ['a'],
      diagramId: 'd17-1-vpc-layout',
      prompt: 'Match each route table setup to the result for a host in that subnet.',
      pairs: [
        { id: 'a', left: '`0.0.0.0/0 → igw-0e55`, and the host has a public IP', right: 'Reachable from the internet' },
        { id: 'b', left: '`0.0.0.0/0 → nat-0a7e`', right: 'Outbound only, through NAT' },
        { id: 'c', left: 'Only `10.20.0.0/16 → local`', right: 'Isolated: the VPC and connected networks only' },
        { id: 'd', left: 'No explicit association, and the main table has `0.0.0.0/0 → igw-0e55`', right: 'Public by accident' },
      ],
      explanation:
        'The target of the default route decides the subnet kind. A subnet with no association takes the routes of the main route table.',
    },
    {
      id: '17.1.r2',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'An ECS service in `awsvpc` mode runs 240 tasks, spread evenly over 3 private subnets. The deploy maximum is 200%. Each subnet also holds 6 interface endpoint interfaces. How many addresses does each subnet need at the deploy peak?',
      unit: 'addresses',
      answer: 166,
      tolerance: { kind: 'abs', value: 0 },
      steps: [
        'Tasks per subnet: 240 ÷ 3 = 80.',
        'At 200%, old and new tasks run together: 80 × 2 = 160.',
        'Add the endpoint interfaces: 160 + 6 = 166.',
        'A /24 (251 usable) holds this. A /25 (123 usable) does not.',
      ],
      explanation:
        'Size subnets for the deploy peak, not for the steady state. Then add growth. The steady state of 86 addresses would fit in a /25, but the first deploy would fail.',
    },
    {
      id: '17.1.r3',
      type: 'written',
      exercise: 'spec',
      proofs: ['c'],
      prompt:
        'Write the address plan spec for a new production VPC in eu-west-1. Production us-east-1 uses `10.16.0.0/16`. A partner uses `10.0.0.0/16`, and the office VPN uses `192.168.0.0/16`. The service has 400 tasks at peak, three zones, and a 200% deploy.',
      modelAnswer: [
        'VPC range: `10.17.0.0/16`, from the production supernet `10.16.0.0/12`, recorded in IPAM.',
        'Checked against us-east-1 `10.16.0.0/16`, the partner `10.0.0.0/16`, and the VPN `192.168.0.0/16`: no overlap.',
        'Private subnets: one /20 per zone (4,091 usable). Peak per zone is 400 × 2 ÷ 3 ≈ 267, so the plan holds more than 10x growth.',
        'Public subnets: one /24 per zone for the ALB and NAT. Data subnets: one /24 per zone, local route only.',
        'Every subnet has an explicit route table association. The main route table has only the local route.',
      ],
      rubric: [
        { id: 'r1', text: 'Selects a range that overlaps none of the three named ranges, and names where it comes from.' },
        { id: 'r2', text: 'Sizes the private subnets from the deploy peak (tasks × surge per zone), with growth room.' },
        { id: 'r3', text: 'Uses one subnet per zone for each tier.' },
        { id: 'r4', text: 'Keeps the data subnets with no internet route.' },
        { id: 'r5', text: 'Requires explicit associations and a main route table with only the local route.' },
      ],
      passCount: 4,
      explanation:
        'An address plan states the range, why it does not overlap, the size of each tier with the calculation, and the route rules. Each part prevents one failure mode of this lesson.',
    },
    {
      id: '17.1.r4',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a', 'b'],
      prompt:
        'Agent code for a one-time data repair calls `RunInstances` with an AMI, an instance type, and a key pair. It sets no subnet and no security group. The account still has its default VPC. What happens?',
      options: [
        {
          id: 'a',
          text: 'The instance starts in a default subnet with a public IP. It uses the default security group of the default VPC.',
          correct: true,
          why: 'With no subnet, EC2 uses the default VPC. Its subnets map a public IP on launch, and its route table sends `0.0.0.0/0` to an internet gateway.',
        },
        {
          id: 'b',
          text: 'The call fails because no subnet is set.',
          correct: false,
          why: 'The call fails only when the account has no default VPC. Many accounts still have one in every region.',
        },
        {
          id: 'c',
          text: 'The instance starts in the private subnet of the production VPC.',
          correct: false,
          why: 'EC2 does not choose a subnet of a custom VPC. It uses the default VPC and its default subnets.',
        },
        {
          id: 'd',
          text: 'The instance starts with no network interface until a subnet is attached.',
          correct: false,
          why: 'An EC2 instance always starts with a primary network interface in a subnet. There is no state without one.',
        },
      ],
      explanation:
        'A missing subnet in agent code is a security defect. Delete the default VPC in production accounts, or block its use with an organization {{term:guardrail}} (16.5).',
    },
    {
      id: '17.1.r5',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c'],
      prompt:
        'Your VPC and a partner network both use `10.0.0.0/16`. The partner needs to call one of your APIs next month. Which option is the best first choice?',
      options: [
        {
          id: 'a',
          text: 'Expose the API through an endpoint service. The partner creates an interface endpoint in its own network.',
          correct: true,
          why: 'An endpoint service gives the partner a private address in its own range. Overlapping ranges do not matter, and the link reaches only this one API.',
        },
        {
          id: 'b',
          text: 'Create a VPC peering connection and add routes on both sides.',
          correct: false,
          why: 'Peering cannot link overlapping ranges. AWS rejects the connection, so it goes to the state `failed`.',
        },
        {
          id: 'c',
          text: 'Change the range of your VPC to a new /16 next week.',
          correct: false,
          why: 'This needs new subnets and a move of every resource. It is a migration of weeks, and it is not needed for one API.',
        },
        {
          id: 'd',
          text: 'Make the API subnet public and allow the partner IP addresses.',
          correct: false,
          why: 'This sends the traffic over the internet and adds an exposed host. It also moves the API into a public subnet for one consumer.',
        },
      ],
      explanation:
        'Overlap blocks routing between whole networks. A one-way service link avoids routing between the ranges. Fix the address plan for new VPCs, so later links work.',
    },
  ],
  checklist: [
    'Which route table does each subnet use? Does the main route table have only the local route?',
    'Does any subnet that holds data or internal services route `0.0.0.0/0` to an internet gateway?',
    'Does the VPC range avoid every range it may connect to: environments, regions, partners, and on-premises?',
    'Do the subnets hold the peak address demand: tasks × deploy surge + hosts + warm pools + interfaces, with growth room?',
    'Does any agent code launch a resource with no subnet, so that it lands in the default VPC?',
  ],
  glossary: [
    'vpc',
    'subnet-reserved-addresses',
    'main-route-table',
    'local-route',
    'internet-gateway',
    'public-subnet',
    'private-subnet',
    'isolated-subnet',
    'default-vpc',
    'secondary-cidr',
    'ipam',
    'address-exhaustion',
    'deploy-surge',
  ],
};
