import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'security-group',
    term: 'Security group',
    definition:
      'A stateful firewall attached to a network interface. It has allow rules only. All traffic that no rule allows is denied.',
    aws: 'Security group (sg-)',
    gcp: 'VPC firewall rules and network firewall policies (allow and deny, by tag or service account)',
    azure: 'Network security group, NSG (allow and deny, in priority order)',
  },
  {
    id: 'stateful-filter',
    term: 'Stateful filter',
    definition:
      'A filter that remembers each allowed connection. It allows the reply traffic of that connection with no extra rule.',
  },
  {
    id: 'connection-tracking',
    term: 'Connection tracking',
    definition:
      'The table of open flows that a stateful filter keeps. A tracked flow stays allowed until it closes or times out, even after you remove the rule that allowed it.',
    aws: 'Security group connection tracking (TCP idle timeout 5 days by default)',
  },
  {
    id: 'network-acl',
    term: 'Network ACL',
    definition:
      'A stateless filter at the subnet boundary. It has numbered allow and deny rules for each direction. The rule with the lowest number that matches decides.',
    aws: 'Network ACL (acl-)',
    gcp: 'No direct equivalent',
    azure: 'No direct equivalent (an NSG on a subnet is stateful)',
  },
  {
    id: 'stateless-filter',
    term: 'Stateless filter',
    definition:
      'A filter that checks each packet alone, with no memory of connections. Reply traffic needs its own rule in the other direction.',
  },
  {
    id: 'security-group-reference',
    term: 'Security group reference',
    definition:
      'A rule whose source or destination is another security group, not an address range. It matches only the network interfaces that are members of that group.',
  },
  {
    id: 'vpc-flow-logs',
    term: 'VPC Flow Logs',
    definition:
      'A log of the network flows of a VPC, a subnet, or an interface. It records addresses, ports, and the accept or reject result, not packet content.',
    aws: 'VPC Flow Logs',
    gcp: 'VPC Flow Logs',
    azure: 'VNet flow logs',
  },
  {
    id: 'flow-log-record',
    term: 'Flow-log record',
    definition:
      'One line in a flow log. It covers one flow in one direction for one interval, with source, destination, ports, protocol, packet and byte counts, and `ACCEPT` or `REJECT`.',
  },
  {
    id: 'reachability-analyzer',
    term: 'Reachability Analyzer',
    definition:
      'An AWS tool that checks if the config allows a path between two resources. It reads routes, security groups, and network ACLs. It does not send traffic.',
    aws: 'VPC Reachability Analyzer',
    gcp: 'Connectivity Tests',
    azure: 'Network Watcher IP flow verify',
  },
  {
    id: 'session-manager',
    term: 'Session Manager',
    definition:
      'An AWS service that opens a shell on an instance through an agent that connects out to AWS. It needs no inbound port, and IAM controls and logs each session.',
    aws: 'AWS Systems Manager Session Manager',
    gcp: 'Identity-Aware Proxy TCP forwarding',
    azure: 'Azure Bastion',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd17-2-sg-stateful',
    title: 'A security group allows the reply with no rule',
    cols: 3,
    rows: 1,
    nodes: [
      { id: 'cl', kind: 'client', label: 'Client', sub: '198.51.100.23', col: 0, row: 0 },
      { id: 'alb', kind: 'balancer', label: 'ALB', sub: 'sg-alb', col: 1, row: 0 },
      { id: 'app', kind: 'service', label: 'orders-api', sub: 'sg-app :8080', col: 2, row: 0 },
    ],
    edges: [
      { id: 'q1', from: 'cl', to: 'alb', kind: 'sync', label: 'TCP 443' },
      { id: 'q2', from: 'alb', to: 'app', kind: 'sync', label: 'TCP 8080' },
      { id: 'r2', from: 'app', to: 'alb', kind: 'reply', label: 'tracked', labelSide: 'b' },
      { id: 'r1', from: 'alb', to: 'cl', kind: 'reply', label: 'tracked', labelSide: 'b' },
    ],
    groups: [
      { id: 'gAlb', label: 'sg-alb', col: 1, row: 0, w: 1, h: 1 },
      { id: 'gApp', label: 'sg-app', col: 2, row: 0, w: 1, h: 1 },
    ],
    steps: [
      {
        caption: 'The client opens TCP 443 to the ALB. The `sg-alb` inbound rule `443 from 0.0.0.0/0` allows it, and the group records the flow.',
        active: ['cl', 'alb', 'q1', 'gAlb'],
        packet: 'q1',
      },
      {
        caption: 'The ALB opens TCP 8080 to the task. The `sg-app` inbound rule `8080 from sg-alb` allows it.',
        active: ['alb', 'app', 'q2', 'gApp'],
        packet: 'q2',
      },
      {
        caption: 'The task replies. No outbound rule of `sg-app` names the ALB, but the flow is tracked, so the reply passes.',
        active: ['app', 'alb', 'r2'],
        packet: 'r2',
      },
      {
        caption: 'The ALB replies to the client port, for example 51544. The tracked flow allows it with no rule for that port.',
        active: ['alb', 'cl', 'r1'],
        packet: 'r1',
      },
    ],
  },
  {
    id: 'd17-2-nacl-path',
    title: 'A stateless ACL needs a rule for the reply',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'app', kind: 'service', label: 'orders-api', sub: '10.20.16.7', col: 0, row: 0 },
      { id: 'aOut', kind: 'note', label: 'ACL app out', sub: 'allow 5432', col: 1, row: 0 },
      { id: 'dIn', kind: 'note', label: 'ACL data in', sub: 'allow 5432', col: 2, row: 0 },
      { id: 'db', kind: 'datastore', label: 'PostgreSQL', sub: '10.20.32.10', col: 3, row: 0 },
      { id: 'dOut', kind: 'note', label: 'ACL data out', sub: 'no 1024-65535', col: 2, row: 1 },
      { id: 'aIn', kind: 'note', label: 'ACL app in', sub: 'allow 1024-65535', col: 1, row: 1 },
    ],
    edges: [
      { id: 'e1', from: 'app', to: 'aOut', kind: 'sync', label: 'dst 5432' },
      { id: 'e2', from: 'aOut', to: 'dIn', kind: 'sync' },
      { id: 'e3', from: 'dIn', to: 'db', kind: 'sync' },
      { id: 'e4', from: 'db', to: 'dOut', kind: 'reply', label: 'dst 41822' },
      { id: 'e5', from: 'dOut', to: 'aIn', kind: 'reply', label: 'no 1024-65535' },
      { id: 'e6', from: 'aIn', to: 'app', kind: 'reply' },
    ],
    groups: [
      { id: 'sA', label: 'app subnet', col: 0, row: 0, w: 2, h: 2 },
      { id: 'sD', label: 'data subnet', col: 2, row: 0, w: 2, h: 2 },
    ],
    failures: ['e5'],
    steps: [
      {
        caption: 'The task connects from port 41822 to PostgreSQL on 5432. The app subnet ACL checks the packet on the way out and allows 5432.',
        active: ['app', 'aOut', 'e1'],
        packet: 'e1',
      },
      {
        caption: 'The data subnet ACL checks the same packet on the way in and allows 5432. The database receives the SYN.',
        active: ['aOut', 'dIn', 'db', 'e2', 'e3'],
        packet: 'e3',
      },
      {
        caption: 'The database replies to port 41822. The data subnet ACL has no outbound rule for 1024–65535, so the rule `*` denies the reply.',
        active: ['db', 'dOut', 'e4', 'e5'],
        failed: ['e5'],
        packet: 'e4',
      },
      {
        caption: 'The client sees a timeout, not a reset, because the ACL drops the packet in silence. Flow logs show `ACCEPT` inbound and `REJECT` outbound.',
        active: ['app', 'aIn', 'e6'],
        failed: ['e5'],
      },
    ],
  },
  {
    id: 'd17-2-three-tier-sg',
    title: 'Minimum rules for three tiers',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'inet', kind: 'external', label: 'Internet', sub: 'IPv4 and IPv6', col: 0, row: 0 },
      { id: 'alb', kind: 'balancer', label: 'ALB', sub: 'sg-alb', col: 1, row: 0 },
      { id: 'app', kind: 'service', label: 'orders-api', sub: 'sg-app', col: 2, row: 0 },
      { id: 'pg', kind: 'datastore', label: 'PostgreSQL', sub: 'sg-db', col: 3, row: 0 },
      { id: 'redis', kind: 'cache', label: 'Redis', sub: 'sg-cache', col: 3, row: 1 },
      { id: 'part', kind: 'external', label: 'Partner API', sub: 'via NAT', col: 2, row: 1 },
    ],
    edges: [
      { id: 'e1', from: 'inet', to: 'alb', kind: 'sync', label: '443 any' },
      { id: 'e2', from: 'alb', to: 'app', kind: 'sync', label: '8080 sg-alb' },
      { id: 'e3', from: 'app', to: 'pg', kind: 'sync', label: '5432 sg-app' },
      { id: 'e4', from: 'app', to: 'redis', kind: 'sync', label: '6379 sg-app' },
      { id: 'e5', from: 'app', to: 'part', kind: 'sync', label: '443 pl-partner', labelSide: 'b' },
    ],
  },
];

export const lesson: Lesson = {
  id: '17.2',
  title: 'Security groups and network ACLs',
  minutes: 24,
  objectives: [
    'Find an over-open ingress rule. Write the minimum rule set for a three-tier service.',
    'Predict if a flow is allowed when a stateful security group and a stateless network ACL both apply.',
    'Diagnose a blocked or exposed flow from VPC Flow Log records.',
  ],
  pretest: [
    {
      id: '17.2.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'The database security group allows inbound TCP 5432 from the app security group. The database group has no outbound rules at all. A task opens a connection to the database. What happens to the reply?',
      options: [
        {
          id: 'a',
          text: 'The reply reaches the task. The security group tracks the allowed connection and allows its reply.',
          correct: true,
          why: 'A security group is stateful. Outbound rules control only new connections that start on the database side.',
        },
        {
          id: 'b',
          text: 'The reply is dropped, because no outbound rule allows it.',
          correct: false,
          why: 'This is how a stateless filter works, such as a network ACL. A security group does not need a rule for replies.',
        },
        {
          id: 'c',
          text: 'The reply passes only if the task port is in the range 1024–65535.',
          correct: false,
          why: 'Port ranges for replies matter only for stateless filters. The tracked flow matches by its exact ports.',
        },
      ],
      explanation: 'Security groups track connections. Rules describe who may start a connection, not each packet.',
    },
    {
      id: '17.2.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A custom network ACL on a public subnet allows inbound TCP 443 from `0.0.0.0/0` and outbound TCP 443 to `0.0.0.0/0`. Nothing else. A client on the internet sends an HTTPS request to a server in the subnet. What does the client see?',
      options: [
        {
          id: 'a',
          text: 'A timeout. The reply goes to the client source port, such as 51544, and no outbound rule allows that port.',
          correct: true,
          why: 'The ACL is stateless. The reply has source port 443 and destination port 51544. The outbound rule matches destination 443 only.',
        },
        {
          id: 'b',
          text: 'The page loads, because the outbound rule allows port 443.',
          correct: false,
          why: 'An ACL rule port is the destination port of the packet. The reply goes to the client ephemeral port, not to 443.',
        },
        {
          id: 'c',
          text: 'A TCP reset from the ACL.',
          correct: false,
          why: 'A network ACL drops packets in silence. The client retries the SYN and then times out.',
        },
      ],
      explanation: 'A stateless filter needs a rule for the reply direction: outbound to the client ephemeral ports, 1024–65535.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'An agent adds a "temporary" rule for a data migration: TCP `6379` from `0.0.0.0/0`. The rule is on a self-managed Redis host in a public subnet, with a public IP and no Redis password. The host group allows outbound traffic only to the VPC range.',
    },
    {
      kind: 'p',
      text: 'Nine minutes later, flow logs show `ACCEPT` records from 41 internet addresses to port 6379. The on-call engineer removes the rule. Twenty minutes later, flow logs still show `ACCEPT` records from two of the addresses.',
    },
    {
      kind: 'p',
      text: 'You must decide what to cut now, and what the minimum rules for this service are.',
    },
  ],
  segments: [
    {
      id: '17.2.s1',
      heading: 'Security groups are stateful allow-lists',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:security-group}} attaches to a network interface. It has allow rules only, and it denies all other traffic. It is a {{term:stateful-filter|stateful filter}}: {{term:connection-tracking|connection tracking}} allows the reply to every allowed connection.',
        },
        { kind: 'diagram', diagramId: 'd17-2-sg-stateful', caption: 'Step through a request and its reply.' },
        {
          kind: 'list',
          items: [
            'AWS adds an allow-all egress rule to a new group. The Terraform `aws_security_group` resource deletes that rule, so Terraform groups start with no egress.',
            'The default group of each VPC allows inbound traffic from its own members. Do not put resources in it.',
            'A rule can name another group as the source: a {{term:security-group-reference|security group reference}}. It matches members of that group, not an address range.',
          ],
        },
        {
          kind: 'ask',
          question: 'Why is a group reference safer than the subnet range of the app tier?',
          answer:
            'A range matches every interface in that range: other services, debug hosts, and endpoints. A reference matches only interfaces that are members of the group. A new host in the subnet does not get access by accident.',
        },
      ],
    },
    {
      id: '17.2.s2',
      heading: 'Network ACLs are stateless and ordered',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:network-acl|network ACL}} filters at the subnet boundary, once in each direction. AWS checks its numbered rules from the lowest number, and the first match decides. Rules can allow or deny, and the last rule `*` denies all.',
        },
        {
          kind: 'p',
          text: 'The ACL is a {{term:stateless-filter|stateless filter}}, so a reply needs its own rule. Replies go to the {{term:ephemeral-port|ephemeral port}} of the client. Allow 1024–65535, because Linux, Windows, and NAT gateways use different parts of that range.',
        },
        { kind: 'diagram', diagramId: 'd17-2-nacl-path', caption: 'Step through a request that works and a reply that the ACL drops.' },
        {
          kind: 'table',
          head: ['Rule #', 'Direction', 'Protocol and port', 'Source or destination', 'Action'],
          rows: [
            ['100', 'inbound', 'TCP 5432', '`10.20.16.0/20` (app)', 'ALLOW'],
            ['100', 'outbound', 'TCP 1024–65535', '`10.20.16.0/20` (replies)', 'ALLOW'],
            ['*', 'both', 'all', '`0.0.0.0/0`', 'DENY'],
          ],
        },
        {
          kind: 'p',
          text: 'The default ACL of a VPC allows all traffic, so most VPCs rely on security groups alone. A new custom ACL denies all traffic until you add rules. Most ACL outages come from a custom ACL with no return rule.',
        },
        {
          kind: 'ask',
          question: 'A security group allows a flow, but the subnet ACL denies it. Which one wins?',
          answer:
            'The deny wins. A packet must pass every filter on its path: the source subnet ACL, the source group, the target subnet ACL, and the target group. Any one of them can drop it.',
        },
      ],
    },
    {
      id: '17.2.s3',
      heading: 'The minimum rule set',
      blocks: [
        {
          kind: 'p',
          text: 'List each flow as source, destination, and port. Then write one rule per flow, with a group reference for every internal source. Narrow the egress rules the same way.',
        },
        { kind: 'diagram', diagramId: 'd17-2-three-tier-sg', caption: 'Each edge is one rule. Each label is the port and the source.' },
        {
          kind: 'table',
          head: ['Group', 'Direction', 'Port', 'Peer'],
          rows: [
            ['`sg-alb`', 'inbound', '443', '`0.0.0.0/0` and `::/0`'],
            ['`sg-alb`', 'outbound', '8080', '`sg-app`'],
            ['`sg-app`', 'inbound', '8080', '`sg-alb`'],
            ['`sg-app`', 'outbound', '5432, 6379', '`sg-db`, `sg-cache`'],
            ['`sg-app`', 'outbound', '443', 'partner prefix list'],
            ['`sg-db`', 'inbound', '5432', '`sg-app`'],
            ['`sg-cache`', 'inbound', '6379', '`sg-app`'],
          ],
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'A rule for `0.0.0.0/0` covers IPv4 only. A dual-stack load balancer needs a second rule for `::/0`, or IPv6 clients time out. An internal rule needs the same check: is an IPv6 path open that the IPv4 rules close?',
        },
      ],
    },
    {
      id: '17.2.s4',
      heading: 'Over-open patterns',
      blocks: [
        {
          kind: 'p',
          text: 'Most exposure comes from a few patterns. Each looks safe in the pull request, and each reaches more than the author thinks.',
        },
        {
          kind: 'table',
          head: ['Rule', 'Why it looks safe', 'Who can reach it', 'Fix'],
          rows: [
            ['`0.0.0.0/0` on 22 or 3389', '"Only for admins"', 'Every scanner on the internet', 'Session Manager, no inbound port'],
            ['`0.0.0.0/0` on 5432, 6379, 9200', '"Temporary, for a migration"', 'The internet. Redis with no password gives all data.', 'Group reference from the app tier'],
            ['Protocol `-1`, or ports 0–65535', '"The source is trusted"', 'Every port: debug, admin, metrics', 'One rule per port'],
            ['`10.0.0.0/8`, or the VPC range', '"Internal only"', 'Every tier, and every peered or hub network', 'Group reference'],
            ['One shared group for all tiers', '"Fewer groups"', 'Every member on every allowed port', 'One group per tier'],
            ['Port 9229', '"Debug only"', 'The Node.js inspector: code execution', 'Remove `--inspect` from images'],
          ],
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'Do not open port 22 for admin access. {{term:session-manager|Session Manager}} gives a shell with no inbound port, and IAM controls and logs each session.',
        },
      ],
    },
    {
      id: '17.2.s5',
      heading: 'Rule changes and flow logs',
      blocks: [
        {
          kind: 'p',
          text: 'Removing a rule does not stop a tracked connection. A tracked TCP connection stays allowed while it carries traffic, and for up to 5 days when idle. A network ACL deny stops all matching packets at once, because the ACL tracks nothing.',
        },
        {
          kind: 'notice',
          level: 'note',
          text: 'AWS does not track every flow. If the inbound rule allows `0.0.0.0/0` and the outbound rules allow all ports to `0.0.0.0/0`, the flow is untracked. A rule removal stops an untracked flow at once. In the scenario, the host egress is narrow, so AWS tracks each Redis connection.',
        },
        {
          kind: 'p',
          text: '{{term:vpc-flow-logs|VPC Flow Logs}} show what the filters did. Each {{term:flow-log-record|flow-log record}} covers one direction of one flow for one interval, which is 10 minutes by default or 1 minute. Records reach the log some minutes after the interval ends. Lesson 32.5 uses them in a full drill.',
        },
        {
          kind: 'artifact',
          artifact: {
            title: 'Flow log, default version 2 format',
            language: 'log',
            lines: [
              '# version account-id interface-id srcaddr dstaddr srcport dstport protocol packets bytes start end action log-status',
              '2 123456789012 eni-0a1b2c3d4e5f60718 198.51.100.23 10.20.0.41 51544 6379 6 4 216 1796048400 1796048460 ACCEPT OK',
              '2 123456789012 eni-0c9d8e7f6a5b40321 10.20.16.7 10.20.32.10 41822 5432 6 3 180 1796048400 1796048460 ACCEPT OK',
              '2 123456789012 eni-0c9d8e7f6a5b40321 10.20.32.10 10.20.16.7 5432 41822 6 3 180 1796048400 1796048460 REJECT OK',
            ],
          },
        },
        {
          kind: 'ask',
          question: 'Lines 3 and 4 are one flow. What do they tell you?',
          answer:
            'The request to 5432 passed, and the reply to port 41822 was rejected. A security group never rejects the reply of a tracked flow. So a stateless network ACL drops the return path.',
        },
        {
          kind: 'p',
          text: '{{term:reachability-analyzer|Reachability Analyzer}} checks a path in the config, with no traffic. Use it to prove that an allowed flow works and that a denied flow is blocked.',
        },
      ],
    },
  ],
  worked: {
    title: 'Write the minimum rule set for orders-api',
    problem: [
      {
        kind: 'p',
        text: 'The service has a public ALB and an app tier on port 8080. The app calls PostgreSQL on 5432, Redis on 6379, and a partner API on 443 through NAT. The data subnets have a custom network ACL. Write the rules.',
      },
    ],
    steps: [
      {
        text: 'List each flow: internet → ALB 443; ALB → app 8080; app → PostgreSQL 5432; app → Redis 6379; app → partner 443.',
        fade: 0,
      },
      {
        text: 'Write the inbound rules: `sg-alb` 443 from `0.0.0.0/0`; `sg-app` 8080 from `sg-alb`; `sg-db` 5432 from `sg-app`; `sg-cache` 6379 from `sg-app`.',
        fade: 1,
      },
      {
        text: 'Write the outbound rules: `sg-alb` 8080 to `sg-app`; `sg-app` 5432 to `sg-db`, 6379 to `sg-cache`, and 443 to the partner prefix list.',
        fade: 1,
      },
      { text: 'Check IPv6: add `443 from ::/0` on `sg-alb` because the ALB is dual-stack. No other group needs an IPv6 rule.', fade: 0 },
      {
        text: 'Add the ACL return rules on the data subnets: outbound TCP 1024–65535 to the app range, plus inbound 5432 and 6379 from the app range.',
        fade: 2,
      },
      {
        text: 'Test each allowed flow, and one flow that must fail, such as ALB → PostgreSQL. Use Reachability Analyzer, or check flow logs after a test call.',
        fade: 0,
      },
    ],
    result:
      'Five inbound rules, four outbound rules, and three ACL rules. Every internal rule uses a group reference, and only the ALB accepts traffic from the internet.',
  },
  failureModes: [
    {
      title: 'Exposed data port',
      symptom: 'A database or cache is reachable from the internet. Data is read or changed by unknown clients.',
      signals:
        'Flow-log `ACCEPT` records from many internet addresses to `dstport` 6379 or 5432. A GuardDuty finding `Recon:EC2/PortProbeUnprotectedPort`.',
      fix: 'Remove the rule. Add a network ACL deny to cut the tracked connections. Rotate every credential on the host, and treat the host as compromised.',
    },
    {
      title: 'Stateless return path blocked',
      symptom: 'Clients time out on a flow that the security groups allow. No resets appear.',
      signals:
        'Inbound `ACCEPT` and outbound `REJECT` for the same flow, with the reject `dstport` in 1024–65535. The problem starts when a custom ACL is associated.',
      fix: 'Add the outbound ephemeral-port rule to the custom ACL, and the inbound one for replies to calls that start in the subnet.',
    },
    {
      title: 'Rule removal did not stop the traffic',
      symptom: 'After the rule change, the attacker still reads data.',
      signals: 'Flow-log `ACCEPT` records continue from the same source addresses after the security group change.',
      fix: 'Add a network ACL deny for the sources or the port. Then restart the affected service, so that all old connections close.',
    },
  ],
  drill: {
    id: '17.2.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b'],
    prompt:
      'An agent wrote the security groups for `orders-api` and added its note. Review the export and the task command. Mark each line that causes a defect.',
    artifact: {
      title: 'orders-api: agent note, security group rules, task command',
      language: 'json',
      lines: [
        '// Agent note: minimum rules for orders-api (VPC 10.20.0.0/16)',
        '// ALB public on 443. App on 8080 behind the ALB. PostgreSQL 5432 from the app only.',
        '// Staging VPC 10.40.0.0/16 is peered for the nightly data copy.',
        '// $ aws ec2 describe-security-group-rules --filters Name=group-id,Values=sg-0a1b,sg-0c2d,sg-0e3f',
        '{ "SecurityGroupRules": [',
        '  { "GroupId": "sg-0a1b", "Description": "alb https v4", "IsEgress": false,',
        '    "IpProtocol": "tcp", "FromPort": 443, "ToPort": 443, "CidrIpv4": "0.0.0.0/0" },',
        '  { "GroupId": "sg-0a1b", "Description": "alb https v6", "IsEgress": false,',
        '    "IpProtocol": "tcp", "FromPort": 443, "ToPort": 443, "CidrIpv6": "::/0" },',
        '  { "GroupId": "sg-0a1b", "Description": "alb to app", "IsEgress": true,',
        '    "IpProtocol": "tcp", "FromPort": 8080, "ToPort": 8080, "ReferencedGroupInfo": { "GroupId": "sg-0c2d" } },',
        '  { "GroupId": "sg-0c2d", "Description": "app from alb", "IsEgress": false,',
        '    "IpProtocol": "-1", "FromPort": -1, "ToPort": -1, "ReferencedGroupInfo": { "GroupId": "sg-0a1b" } },',
        '  { "GroupId": "sg-0c2d", "Description": "app to db", "IsEgress": true,',
        '    "IpProtocol": "tcp", "FromPort": 5432, "ToPort": 5432, "ReferencedGroupInfo": { "GroupId": "sg-0e3f" } },',
        '  { "GroupId": "sg-0c2d", "Description": "app to partner", "IsEgress": true,',
        '    "IpProtocol": "tcp", "FromPort": 443, "ToPort": 443, "PrefixListId": "pl-0f9e2d41" },',
        '  { "GroupId": "sg-0e3f", "Description": "db from app subnets", "IsEgress": false,',
        '    "IpProtocol": "tcp", "FromPort": 5432, "ToPort": 5432, "CidrIpv4": "10.0.0.0/8" }',
        '] }',
        '// task definition, container "orders-api"',
        '"command": ["node", "--inspect=0.0.0.0:9229", "dist/server.js"],',
        '"portMappings": [{ "containerPort": 8080, "protocol": "tcp" }]',
      ],
    },
    defects: [
      {
        lines: [18, 19],
        title: 'The database accepts 5432 from all of `10.0.0.0/8`, which includes the peered staging VPC',
        why: '`10.0.0.0/8` covers the prod VPC and the peered staging VPC `10.40.0.0/16`. Any staging host, test job, or staging agent can open connections to the production database. A compromise of staging becomes a path to production data.',
        fix: 'Replace the CIDR with a group reference to `sg-0c2d`. If the nightly copy needs access, give it its own group and a rule for that group only.',
      },
      {
        lines: [12, 13, 22],
        title: 'The app accepts every port from the ALB group, and the inspector listens on all interfaces',
        why: 'Protocol `-1` allows every port from every member of `sg-0a1b`, including 9229. There, `--inspect=0.0.0.0:9229` opens the Node.js inspector, which gives code execution. Today only the ALB is in the group. One more resource with this group and a wider egress group can reach the inspector.',
        fix: 'Allow only TCP 8080 from `sg-0a1b`. Remove `--inspect` from the production image, or bind it to `127.0.0.1` in a debug build only.',
      },
    ],
    decoys: [
      {
        lines: [6, 7, 8, 9],
        why: 'The ALB accepts 443 from `0.0.0.0/0` and `::/0`. This is correct for a public, dual-stack load balancer. Edge protection is a later topic (30.9).',
      },
      {
        lines: [16, 17],
        why: 'The egress to the partner uses a managed prefix list on port 443 only. This is narrow and correct.',
      },
    ],
    explanation:
      'Both defects hide behind a correct intent. "From the app subnets" became a range that also covers a peered network. "From the ALB" became every port. Check the protocol, the port range, and the real reach of each source.',
  },
  retrieval: [
    {
      id: '17.2.r1',
      type: 'written',
      exercise: 'spec',
      proofs: ['c'],
      prompt:
        'Fill in the minimum rule set for `billing-api`. The internet calls an ALB on 443. The ALB calls the tasks on 3000. The tasks call PostgreSQL on 5432 and an SQS interface endpoint on 443. For each group, state the inbound and outbound rules with their port and peer.',
      modelAnswer: [
        '`sg-alb`: inbound 443 from `0.0.0.0/0` and `::/0`; outbound 3000 to `sg-app`.',
        '`sg-app`: inbound 3000 from `sg-alb`; outbound 5432 to `sg-db` and 443 to `sg-endpoint`.',
        '`sg-db`: inbound 5432 from `sg-app`; no outbound rules needed.',
        '`sg-endpoint`: inbound 443 from `sg-app`.',
        'No rule uses protocol `-1`, a full port range, or an internal CIDR range.',
      ],
      rubric: [
        { id: 'r1', text: 'The only internet source is on the ALB group, port 443, for IPv4 and IPv6.' },
        { id: 'r2', text: 'Every internal rule uses a security group reference, not a CIDR range.' },
        { id: 'r3', text: 'Each rule names one port: 3000, 5432, or 443.' },
        { id: 'r4', text: 'The app egress is narrowed to the database and the endpoint groups.' },
        { id: 'r5', text: 'The endpoint group allows 443 from the app group.' },
      ],
      passCount: 4,
      explanation:
        'A minimum rule set has one rule per flow, a group reference for each internal source, and no wide ranges. The endpoint needs its own inbound rule, and agents often forget it (17.4).',
    },
    {
      id: '17.2.r2',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'A task calls PostgreSQL in another subnet. The database group allows 5432 from the app group. The data subnet has a custom ACL. Inbound rule 100 allows TCP 5432 from the app range. Outbound rule 100 allows TCP 5432 to the app range. Nothing else. What happens?',
      options: [
        {
          id: 'a',
          text: 'The connection times out. The reply goes to the task ephemeral port, and the outbound ACL rule matches only destination port 5432.',
          correct: true,
          why: 'The ACL checks each packet alone. The reply has destination port 41822 or similar, so the default rule `*` denies it.',
        },
        {
          id: 'b',
          text: 'It works. The security group tracks the connection, so the ACL allows the reply.',
          correct: false,
          why: 'Tracking belongs to the security group only. The ACL does not know about connections, and both filters must allow each packet.',
        },
        {
          id: 'c',
          text: 'It fails at once with a connection refused error.',
          correct: false,
          why: 'Refused means a TCP reset from the host. The ACL drops the reply in silence, so the client waits and times out.',
        },
        {
          id: 'd',
          text: 'It works, because the outbound rule allows traffic to the app range.',
          correct: false,
          why: 'The rule allows the app range only on port 5432. The reply port is in 1024–65535, not 5432.',
        },
      ],
      explanation: 'With a custom ACL, write the return rules in both directions. Fix: outbound TCP 1024–65535 to the app range.',
    },
    {
      id: '17.2.r3',
      type: 'choice',
      exercise: 'predict',
      proofs: ['e', 'a'],
      prompt:
        'Clients in subnet `10.20.16.0/20` call an internal API in subnet `10.20.40.0/22`. After a network change, the calls time out. Flow logs on the API interface show these two records for one flow. What is the cause?',
      artifact: {
        title: 'Flow log, API interface',
        language: 'log',
        lines: [
          '2 123456789012 eni-0f1e2d3c4b5a69788 10.20.17.44 10.20.40.9 39114 8443 6 5 300 1796052000 1796052060 ACCEPT OK',
          '2 123456789012 eni-0f1e2d3c4b5a69788 10.20.40.9 10.20.17.44 8443 39114 6 5 300 1796052000 1796052060 REJECT OK',
        ],
      },
      options: [
        {
          id: 'a',
          text: 'A network ACL on the API subnet blocks the outbound reply to the ephemeral port 39114.',
          correct: true,
          why: 'The inbound request is accepted and the reply is rejected. Only a stateless filter rejects the reply of an accepted flow.',
        },
        {
          id: 'b',
          text: 'The API security group has no outbound rule for port 39114.',
          correct: false,
          why: 'The security group tracks the accepted inbound flow, so it always allows the reply. Outbound group rules apply to new connections only.',
        },
        {
          id: 'c',
          text: 'The client security group blocks inbound 8443.',
          correct: false,
          why: 'The request is accepted at the API interface. The client group is not on this interface, and it would track its own outbound flow.',
        },
        {
          id: 'd',
          text: 'The API process does not listen on 8443.',
          correct: false,
          why: 'Then the host would send a TCP reset, which the client sees as refused, not as a timeout. The flow log would not show a reject.',
        },
      ],
      explanation:
        'Inbound `ACCEPT` plus outbound `REJECT` for one flow is the signature of a stateless return-path block. Check the subnet ACL for 1024–65535.',
    },
    {
      id: '17.2.r4',
      type: 'match',
      exercise: 'label',
      proofs: ['b'],
      diagramId: 'd17-2-three-tier-sg',
      prompt: 'Match each rule from an agent pull request to the real reach that makes it a defect.',
      pairs: [
        { id: 'a', left: '`sg-db` inbound 5432 from `10.0.0.0/8`', right: 'Every peered and hub-connected network' },
        { id: 'b', left: '`sg-app` inbound protocol `-1` from `sg-alb`', right: 'Every port, including debug and admin ports' },
        { id: 'c', left: '`sg-cache` inbound 6379 from `0.0.0.0/0` on a host with a public IP', right: 'Every host on the internet' },
        { id: 'd', left: '`sg-admin` inbound 22 from `0.0.0.0/0`', right: 'Internet scanners, with no IAM control or session log' },
      ],
      explanation:
        'Read each rule as a question: who exactly can reach this port? The answer is often much wider than the description field says.',
    },
    {
      id: '17.2.r5',
      type: 'choice',
      exercise: 'predict',
      proofs: ['e'],
      prompt:
        'During an incident you remove a security group rule that opened Redis 6379 to the internet. Fifteen minutes later, flow logs still show `ACCEPT` from two internet addresses to 6379. What is the first action?',
      options: [
        {
          id: 'a',
          text: 'Add a network ACL deny for port 6379 from `0.0.0.0/0` on the subnet, or for the two addresses.',
          correct: true,
          why: 'The connections are tracked, so the removed rule does not affect them. A stateless ACL deny drops their packets at once.',
        },
        {
          id: 'b',
          text: 'Wait: the flow logs are delayed, and the records are old.',
          correct: false,
          why: 'Delay is a few minutes, and the record times show the interval. Records 15 minutes after the change show live tracked connections.',
        },
        {
          id: 'c',
          text: 'Remove the rule again, because the first removal did not apply.',
          correct: false,
          why: 'The removal applied. New connections are blocked, but tracked connections continue until they close or time out.',
        },
        {
          id: 'd',
          text: 'Restart all application tasks that use Redis.',
          correct: false,
          why: 'The attacker connections are not from your tasks. A restart of the clients does not close the attacker sessions on Redis.',
        },
      ],
      explanation:
        'Removing a group rule stops new connections only. Use an ACL deny to cut open flows, then rotate credentials and treat the host as compromised.',
    },
    {
      id: '17.2.r6',
      type: 'defect',
      exercise: 'review',
      proofs: ['b'],
      prompt:
        'An agent wrote the security groups for an internal reporting service. Review the rules. Mark each line with a defect, or approve the change if you find none.',
      artifact: {
        title: 'reports: aws ec2 describe-security-group-rules (condensed)',
        language: 'json',
        lines: [
          '{ "GroupId": "sg-r-alb", "Description": "office vpn ranges", "IsEgress": false, "IpProtocol": "tcp", "FromPort": 443, "ToPort": 443, "PrefixListId": "pl-0b7c3e19" },',
          '{ "GroupId": "sg-r-alb", "IsEgress": true, "IpProtocol": "tcp", "FromPort": 8080, "ToPort": 8080, "ReferencedGroupInfo": { "GroupId": "sg-r-app" } },',
          '{ "GroupId": "sg-r-app", "IsEgress": false, "IpProtocol": "tcp", "FromPort": 8080, "ToPort": 8080, "ReferencedGroupInfo": { "GroupId": "sg-r-alb" } },',
          '{ "GroupId": "sg-r-app", "IsEgress": true, "IpProtocol": "tcp", "FromPort": 5432, "ToPort": 5432, "ReferencedGroupInfo": { "GroupId": "sg-r-db" } },',
          '{ "GroupId": "sg-r-app", "IsEgress": true, "IpProtocol": "tcp", "FromPort": 443, "ToPort": 443, "PrefixListId": "pl-63a5400a" },',
          '{ "GroupId": "sg-r-db", "IsEgress": false, "IpProtocol": "tcp", "FromPort": 5432, "ToPort": 5432, "ReferencedGroupInfo": { "GroupId": "sg-r-app" } }',
        ],
      },
      defects: [],
      explanation:
        'Approve. The ALB accepts 443 only from the office VPN prefix list. Each internal rule uses a group reference and one port. Line 5 looks wide, but `pl-63a5400a` is the AWS prefix list for S3 in us-east-1, used for exports through the gateway endpoint.',
    },
  ],
  checklist: [
    'Does any rule allow `0.0.0.0/0` or `::/0` on a port other than the public listener?',
    'Does each internal rule use a security group reference, not a wide CIDR range?',
    'Is any rule protocol `-1` or a full port range?',
    'If a custom network ACL exists, does it allow the ephemeral return ports 1024–65535 in both directions?',
    'During an incident, does the runbook use a network ACL deny to cut connections that are already open?',
  ],
  glossary: [
    'security-group',
    'stateful-filter',
    'connection-tracking',
    'network-acl',
    'stateless-filter',
    'security-group-reference',
    'vpc-flow-logs',
    'flow-log-record',
    'reachability-analyzer',
    'session-manager',
  ],
};
