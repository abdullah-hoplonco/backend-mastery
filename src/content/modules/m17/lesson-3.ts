import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'nat-gateway',
    term: 'NAT gateway',
    definition:
      'A managed device that lets hosts in private subnets open outbound connections. It replaces their source address with its own public address. It does not accept new inbound connections, and it does not filter traffic.',
    aws: 'NAT gateway (nat-), zonal; a regional mode exists since late 2025',
    gcp: 'Cloud NAT (regional, no proxy instance)',
    azure: 'Azure NAT Gateway',
  },
  {
    id: 'elastic-ip',
    term: 'Elastic IP',
    definition:
      'A static public IPv4 address that belongs to your account until you release it. Partners often allow-list it, so a change of the address breaks their firewall rules.',
    aws: 'Elastic IP address',
    gcp: 'Static external IP address',
    azure: 'Static public IP address',
  },
  {
    id: 'snat',
    term: 'Source address translation (SNAT)',
    definition:
      'A rewrite of the source address and port of outbound packets, and the reverse rewrite of the replies. The device keeps a table entry for each translated connection.',
  },
  {
    id: 'nat-port-allocation',
    term: 'NAT port allocation',
    definition:
      'The choice of a source port on the NAT address for each new connection. An AWS NAT gateway supports 55,000 simultaneous connections to each unique destination (IP, port, protocol) per address.',
  },
  {
    id: 'error-port-allocation',
    term: 'ErrorPortAllocation',
    definition:
      'The NAT gateway metric that counts new connections that failed because no source port was free for that destination. Any value above 0 means connections fail.',
  },
  {
    id: 'nat-idle-timeout',
    term: 'NAT idle timeout',
    definition:
      'The time after which a NAT gateway removes an idle connection from its table: 350 seconds on AWS. A later packet on that connection gets a TCP reset.',
    aws: '350 s, metric IdleTimeoutCount',
    gcp: 'Cloud NAT TCP established idle timeout, 1,200 s by default',
    azure: '4 minutes by default, up to 120 minutes',
  },
  {
    id: 'egress-control',
    term: 'Egress control',
    definition:
      'A control that limits where outbound traffic can go: narrow security group egress, an egress proxy, a domain firewall, or a DNS block list.',
  },
  {
    id: 'egress-only-internet-gateway',
    term: 'Egress-only internet gateway',
    definition:
      'A VPC gateway for IPv6 that allows outbound connections and their replies, and blocks connections from the internet. IPv6 addresses are public, so this gateway does the job that NAT does for IPv4.',
    aws: 'Egress-only internet gateway (eigw-)',
  },
  {
    id: 'aws-network-firewall',
    term: 'AWS Network Firewall',
    definition:
      'A managed firewall that you put in the route path of a VPC. It can allow or deny traffic by address, port, and domain name (TLS SNI or HTTP Host).',
    aws: 'AWS Network Firewall',
    gcp: 'Cloud Next Generation Firewall',
    azure: 'Azure Firewall',
  },
  {
    id: 'dns-firewall',
    term: 'DNS Firewall',
    definition:
      'A filter on the VPC resolver that blocks or allows DNS queries by domain list. It does not stop a connection to an IP address that needs no DNS query.',
    aws: 'Route 53 Resolver DNS Firewall',
    gcp: 'Cloud DNS response policies',
    azure: 'Azure DNS security policy',
  },
  {
    id: 'nat-data-processing-charge',
    term: 'NAT data processing charge',
    definition:
      'The per-GB price for every byte that passes through a NAT gateway, in both directions and to every destination. In us-east-1 it is $0.045 per GB. Transfer prices are added to it.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd17-3-nat-path',
    title: 'The NAT path, one NAT per zone',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'tA', kind: 'service', label: 'task', sub: '10.20.33.7', col: 0, row: 0 },
      { id: 'natA', kind: 'service', label: 'NAT gateway a', sub: 'AWS managed', col: 1, row: 0 },
      { id: 'igw', kind: 'service', label: 'Internet gw', sub: 'AWS managed', col: 2, row: 0 },
      { id: 'api', kind: 'external', label: 'Partner API', sub: '198.51.100.40:443', col: 3, row: 0 },
      { id: 'tB', kind: 'service', label: 'task', sub: '10.20.49.12', col: 0, row: 1 },
      { id: 'natB', kind: 'service', label: 'NAT gateway b', sub: 'AWS managed', col: 1, row: 1 },
    ],
    edges: [
      { id: 'e1', from: 'tA', to: 'natA', kind: 'sync', label: 'src 10.20.33.7' },
      { id: 'e2', from: 'natA', to: 'igw', kind: 'sync', label: 'src EIP' },
      { id: 'e3', from: 'igw', to: 'api', kind: 'sync', label: 'TCP 443' },
      { id: 'e4', from: 'api', to: 'natA', kind: 'reply', label: 'to EIP:1031', labelSide: 'b' },
      { id: 'e5', from: 'tB', to: 'natB', kind: 'sync', label: 'same zone' },
      { id: 'e6', from: 'natB', to: 'igw', kind: 'sync' },
    ],
    groups: [
      { id: 'zA', label: 'zone a: private | public', col: 0, row: 0, w: 2, h: 1 },
      { id: 'zB', label: 'zone b: private | public', col: 0, row: 1, w: 2, h: 1 },
    ],
    steps: [
      {
        caption: 'The task in the private subnet sends a SYN from `10.20.33.7:41822` to the partner. Its route table sends `0.0.0.0/0` to the NAT gateway in the same zone.',
        active: ['tA', 'natA', 'e1'],
        packet: 'e1',
      },
      {
        caption: 'The NAT gateway rewrites the source to its Elastic IP, `203.0.113.10:1031`, and records the mapping.',
        active: ['natA', 'igw', 'e2'],
        packet: 'e2',
      },
      {
        caption: 'The internet gateway sends the packet to the partner. The partner sees only the Elastic IP.',
        active: ['igw', 'api', 'e3'],
        packet: 'e3',
      },
      {
        caption: 'The reply comes back to `203.0.113.10:1031`. The NAT finds the mapping and sends the reply to the task. A new inbound connection has no mapping, so the NAT drops it.',
        active: ['api', 'natA', 'e4'],
        packet: 'e4',
      },
      {
        caption: 'Zone b routes to its own NAT gateway. If zone a fails, zone b still has egress, and no traffic crosses zones.',
        active: ['tB', 'natB', 'igw', 'e5', 'e6'],
        packet: 'e5',
      },
    ],
  },
  {
    id: 'd17-3-nat-ports',
    title: 'Port limit per destination',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 't1', kind: 'service', label: 'tasks 1–20', sub: 'new conn/request', col: 0, row: 0 },
      { id: 't2', kind: 'service', label: 'tasks 21–40', sub: 'new conn/request', col: 0, row: 1 },
      { id: 't3', kind: 'service', label: 'tasks 41–60', sub: 'new conn/request', col: 0, row: 2 },
      { id: 'nat', kind: 'service', label: 'NAT gateway', sub: '1 address', col: 1, row: 1 },
      { id: 'api', kind: 'external', label: 'Partner API', sub: 'one IP:443', col: 2, row: 1 },
      { id: 'lim', kind: 'note', label: '55,000 conns', sub: 'per dest per IP', col: 1, row: 2 },
    ],
    edges: [
      { id: 'e1', from: 't1', to: 'nat', kind: 'sync' },
      { id: 'e2', from: 't2', to: 'nat', kind: 'sync' },
      { id: 'e3', from: 't3', to: 'nat', kind: 'sync' },
      { id: 'e4', from: 'nat', to: 'api', kind: 'sync', label: 'ports full' },
      { id: 'e5', from: 'nat', to: 'lim', kind: 'link' },
    ],
    failures: ['e4'],
  },
  {
    id: 'd17-3-egress-controls',
    title: 'Egress controls and the IPv6 bypass',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'task', kind: 'service', label: 'webhook task', sub: 'fetches URLs', col: 0, row: 0 },
      { id: 'proxy', kind: 'process', label: 'egress proxy', sub: 'own subnet', col: 1, row: 0 },
      { id: 'nat', kind: 'service', label: 'NAT gateway', sub: 'AWS managed', col: 2, row: 0 },
      { id: 'ok', kind: 'external', label: 'Customer URL', sub: 'public address', col: 3, row: 0 },
      { id: 'sg', kind: 'note', label: 'SG egress', sub: '3128 to proxy only', col: 0, row: 1 },
      { id: 'bad', kind: 'datastore', label: '10.20.32.10', sub: 'internal DB', col: 1, row: 1 },
      { id: 'igw', kind: 'service', label: 'Internet gw', sub: '::/0 route', col: 1, row: 2 },
      { id: 'any', kind: 'external', label: 'Any IPv6 host', sub: 'no filter', col: 3, row: 2 },
    ],
    edges: [
      { id: 'e1', from: 'task', to: 'proxy', kind: 'sync', label: 'CONNECT' },
      { id: 'e2', from: 'proxy', to: 'nat', kind: 'sync', label: 'checked' },
      { id: 'e3', from: 'nat', to: 'ok', kind: 'sync', label: 'TCP 443' },
      { id: 'e4', from: 'proxy', to: 'bad', kind: 'sync', label: 'denied' },
      { id: 'e5', from: 'task', to: 'sg', kind: 'link' },
      { id: 'e6', from: 'task', to: 'igw', kind: 'sync', label: 'IPv6 bypass', labelSide: 'b' },
      { id: 'e7', from: 'igw', to: 'any', kind: 'sync' },
    ],
    failures: ['e4', 'e6'],
    steps: [
      {
        caption: 'The task may connect only to the proxy. Its security group egress allows port 3128 to the proxy group and nothing else.',
        active: ['task', 'sg', 'proxy', 'e1', 'e5'],
        packet: 'e1',
      },
      {
        caption: 'The proxy resolves the name, checks the address, and connects through the NAT. Public destinations pass.',
        active: ['proxy', 'nat', 'ok', 'e2', 'e3'],
        packet: 'e2',
      },
      {
        caption: 'A URL that resolves to an internal address is denied. Without the proxy, the local route would deliver it, and no NAT or firewall would see it.',
        active: ['proxy', 'bad', 'e4'],
        failed: ['e4'],
        packet: 'e4',
      },
      {
        caption: 'The subnet is dual-stack with `::/0 → igw-`. IPv6 traffic goes out directly and skips the proxy and the NAT.',
        active: ['task', 'igw', 'any', 'e6', 'e7'],
        failed: ['e6'],
        packet: 'e6',
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '17.3',
  title: 'NAT and egress control',
  minutes: 25,
  objectives: [
    'Find unrestricted egress in a network design, and estimate the NAT data cost for a monthly volume.',
    'Predict NAT port exhaustion and idle-timeout resets from connection counts and idle times.',
    'Diagnose a NAT incident from metrics, and select the first mitigation before a root-cause action.',
  ],
  pretest: [
    {
      id: '17.3.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A private subnet sends all traffic, S3 included, to a NAT gateway. A job copies 10 TB per month to an S3 bucket in the same region. What does the NAT gateway add to the bill?',
      options: [
        {
          id: 'a',
          text: 'About $450 per month: the NAT processing charge applies to every GB, also to S3 in the same region.',
          correct: true,
          why: '10,000 GB × $0.045 = $450. The transfer to S3 in the same region is free, but the NAT charges for each byte it processes.',
        },
        {
          id: 'b',
          text: 'Nothing. Traffic to S3 inside the region is free.',
          correct: false,
          why: 'The S3 transfer line is free. The NAT processing line is separate, and it applies to every destination.',
        },
        {
          id: 'c',
          text: 'About $900 per month at the internet transfer price.',
          correct: false,
          why: 'The traffic does not leave AWS, so the internet transfer-out price does not apply. Only the NAT processing price applies.',
        },
      ],
      explanation: 'A NAT gateway charges per GB for all traffic. A gateway endpoint for S3 is free and removes this line (17.4).',
    },
    {
      id: '17.3.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A service keeps pooled HTTPS connections to a partner API through a NAT gateway. At night, a connection is idle for 7 minutes. Then the service sends a request on it. What happens?',
      options: [
        {
          id: 'a',
          text: 'The request fails with `ECONNRESET`. The NAT removed the idle connection after 350 s and resets later packets.',
          correct: true,
          why: 'After 350 s idle, the NAT has no mapping for the connection. It answers the next packet with a TCP reset.',
        },
        {
          id: 'b',
          text: 'The request works, because TCP connections never expire on their own.',
          correct: false,
          why: 'The two hosts keep the connection, but every NAT on the path has its own idle timeout.',
        },
        {
          id: 'c',
          text: 'The request hangs until the client timeout.',
          correct: false,
          why: 'An AWS NAT gateway sends a reset, so the client fails at once. Some other devices drop the packet in silence, which causes a hang.',
        },
      ],
      explanation: 'Keep pooled connections idle for less than 350 s, or send TCP keepalive probes more often than that (04.6).',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'The monthly bill shows NAT gateway charges of $4,200. Last month they were $320.',
    },
    {
      kind: 'p',
      text: 'A new agent-written backup job sends 85 TB to an S3 bucket in the same region. The private subnets send all traffic, S3 included, to a NAT gateway. 85,000 GB × $0.045 = $3,825 of NAT data processing.',
    },
    {
      kind: 'p',
      text: 'The design note of the job says "S3 traffic is free inside the region". The transfer is free. The NAT is not.',
    },
  ],
  segments: [
    {
      id: '17.3.s1',
      heading: 'The NAT path',
      blocks: [
        {
          kind: 'p',
          text: 'A private subnet sends `0.0.0.0/0` to a {{term:nat-gateway|NAT gateway}} in a public subnet. The NAT does {{term:snat|source address translation}}: it replaces the task address with its {{term:elastic-ip|Elastic IP}}. Then it sends the packet out through the internet gateway.',
        },
        { kind: 'diagram', diagramId: 'd17-3-nat-path', caption: 'Step through one outbound connection and its reply.' },
        {
          kind: 'p',
          text: 'A NAT gateway is zonal. Put one in each zone, and route each zone to the NAT in the same zone. One NAT for three zones is a single-zone dependency (16.1), and the other zones pay {{term:cross-az-data-transfer|cross-AZ transfer}}.',
        },
        {
          kind: 'notice',
          level: 'note',
          text: 'AWS added a regional NAT gateway mode in late 2025. It spans the zones of the region by itself. Check which mode a design uses before you flag "one NAT".',
        },
      ],
    },
    {
      id: '17.3.s2',
      heading: 'NAT limits: ports and idle time',
      blocks: [
        {
          kind: 'p',
          text: 'A NAT gateway supports 55,000 simultaneous connections to each unique destination (IP, port, protocol) for each address. This is the {{term:nat-port-allocation|port allocation}} limit. You can attach secondary addresses, up to 8 addresses in total. The default quota is 2 Elastic IPs per gateway.',
        },
        { kind: 'diagram', diagramId: 'd17-3-nat-ports', caption: 'Many tasks share one NAT address toward one partner IP.' },
        {
          kind: 'p',
          text: 'When ports run out, {{term:error-port-allocation|ErrorPortAllocation}} rises and the NAT drops new SYN packets. Clients see `connect ETIMEDOUT` to that destination only. Other destinations still work, because they have their own 55,000.',
        },
        {
          kind: 'p',
          text: 'The {{term:nat-idle-timeout|NAT idle timeout}} is 350 s. After that, the NAT answers the next packet of the connection with a {{term:tcp-reset|TCP reset}}, and `IdleTimeoutCount` rises. Bandwidth starts at 5 Gbps and scales to 100 Gbps.',
        },
        {
          kind: 'ask',
          question: 'A client opens a new connection per request to one partner IP. It sends 9,000 requests per second, and each takes 6 s. How many connections are open?',
          answer:
            'By Little\'s Law, 9,000 × 6 = 54,000 connections at once, close to the 55,000 limit of one address. With a {{term:connection-pool|pool}} of reused connections, the count falls to the concurrency the client needs.',
        },
      ],
    },
    {
      id: '17.3.s3',
      heading: 'Egress is a security control',
      blocks: [
        {
          kind: 'p',
          text: 'A NAT gateway does not filter. With allow-all security group egress and a NAT route, a compromised task can send data anywhere. A malicious dependency can do the same: a new package can run code at install or at run time (15.6).',
        },
        {
          kind: 'p',
          text: 'An {{term:ssrf|SSRF}} fetcher is a server that fetches a user-supplied URL, such as a webhook sender. It can reach internal addresses through the local route, and no NAT or firewall sees that traffic. Lesson 08.4 teaches SSRF in full.',
        },
        { kind: 'diagram', diagramId: 'd17-3-egress-controls', caption: 'Step through an allowed fetch, a denied fetch, and the IPv6 bypass.' },
        {
          kind: 'table',
          head: ['Egress control', 'What it stops', 'What it misses'],
          rows: [
            ['Narrow security group egress (group references, prefix lists, 443 only)', 'Connections to other ports and other networks', 'Any host on an allowed port and range'],
            ['{{term:egress-proxy|Egress proxy}} with an allow-list or an internal-range deny', 'Unknown domains; internal addresses for URL fetchers', 'Traffic that does not use the proxy, so pair it with SG egress'],
            ['{{term:aws-network-firewall|AWS Network Firewall}} domain rules', 'Unknown domains on the NAT path', 'Traffic on the local route; it costs about $0.395 per endpoint-hour'],
            ['{{term:dns-firewall|DNS Firewall}}', 'Known bad domains at the resolver', 'Connections to IP literals that need no DNS query'],
          ],
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'IPv6 is a second path. A dual-stack subnet with `::/0 → igw-` skips the NAT and the proxy. Use an {{term:egress-only-internet-gateway|egress-only internet gateway}} and the same {{term:egress-control|egress controls}} for IPv6.',
        },
      ],
    },
    {
      id: '17.3.s4',
      heading: 'Egress bill lines',
      blocks: [
        {
          kind: 'p',
          text: 'NAT costs come in two lines. Each NAT gateway costs $0.045 per hour. The {{term:nat-data-processing-charge|NAT data processing charge}} is $0.045 per GB, for every destination, S3 in the same region included.',
        },
        {
          kind: 'table',
          head: ['Bill line (us-east-1)', 'Unit', 'Price', 'Grows with'],
          rows: [
            ['NAT gateway hours', 'per gateway-hour', '$0.045', 'Number of zones and VPCs'],
            ['NAT data processing (`NatGateway-Bytes`)', 'per GB', '$0.045', 'All traffic through the NAT'],
            ['Internet transfer out (16.6)', 'per GB', '$0.09 for the first 10 TB', 'Responses and uploads to the internet'],
            ['Cross-AZ transfer (16.6)', 'per GB, each direction', '$0.01', 'Traffic to a NAT in another zone'],
            ['Public IPv4 address (16.6)', 'per address-hour', '$0.005', 'Elastic IPs and public IPs'],
          ],
        },
        {
          kind: 'p',
          text: 'In {{term:cost-explorer|Cost Explorer}}, the {{term:usage-type|usage type}} `NatGateway-Bytes` shows the processing line. Prices change, so check the current price page before you put a number in a design.',
        },
        {
          kind: 'ask',
          question: 'Why does the NAT line often grow faster than the request count?',
          answer:
            'Requests stay flat, but bytes per request grow: larger exports, backups, image pulls, and log shipping. All of that goes through the NAT unless an endpoint takes it.',
        },
      ],
    },
  ],
  worked: {
    title: 'Estimate the monthly egress cost',
    problem: [
      {
        kind: 'p',
        text: 'A VPC has 3 NAT gateways. Each month, 12 TB go to external APIs and 40 TB go to S3 in the same region, all through NAT. 4 TB from zone b cross to the NAT in zone a. Use 1 TB = 1,000 GB.',
      },
    ],
    steps: [
      { text: 'NAT hours: 3 × 730 × $0.045 = $98.55.', fade: 0 },
      { text: 'NAT processing: (12,000 + 40,000) GB × $0.045 = $2,340.', fade: 1 },
      { text: 'Internet transfer out: 10,000 GB × $0.09 + 2,000 GB × $0.085 = $1,070.', fade: 0 },
      { text: 'Cross-AZ: 4,000 GB × $0.02 ($0.01 in each direction) = $80.', fade: 1 },
      {
        text: 'Total: about $3,590 per month. The largest avoidable line is S3 through NAT: 40,000 × $0.045 = $1,800. A free gateway endpoint removes it (17.4).',
        fade: 2,
      },
      {
        text: 'If the backup volume doubles, NAT processing grows by another $1,800. It is the line that grows fastest, so fix the route first.',
        fade: 0,
      },
    ],
    result:
      'About $3,590 per month, and about half of the total ($1,800) is avoidable. Each estimate names the largest line and the change that removes it.',
  },
  failureModes: [
    {
      title: 'NAT port exhaustion',
      symptom: 'Calls to one partner API time out. Calls to other destinations work.',
      signals:
        '`ErrorPortAllocation` above 0. `ActiveConnectionCount` near 55,000 × the number of NAT addresses. Client logs show `connect ETIMEDOUT 198.51.100.40:443`.',
      fix: 'First mitigation: add a secondary NAT address, or turn on connection reuse with a flag. Root cause: pool and reuse connections (04.4), and limit concurrency per destination. Do not restart all tasks: they open all connections again at the same time.',
    },
    {
      title: 'Idle-timeout resets',
      symptom: 'The first request after a quiet period fails. A retry works.',
      signals:
        '`IdleTimeoutCount` rises at night. `ECONNRESET` on pooled connections that were idle longer than 350 s.',
      fix: 'Set the client pool idle timeout below 350 s, or send TCP keepalive probes every 60–300 s (04.6).',
    },
    {
      title: 'Data cost spike',
      symptom: 'The NAT line on the bill jumps with no change in traffic.',
      signals:
        '`BytesOutToDestination` jumps. `NatGateway-Bytes` in Cost Explorer grows faster than the request count.',
      fix: 'Add gateway endpoints for S3 and DynamoDB, and interface endpoints for high-volume AWS APIs (17.4). Add a budget alert on the usage type.',
    },
  ],
  drill: {
    id: '17.3.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt:
      'An agent designed the egress for a new webhook sender. The sender sends events to URLs that customers enter. Review the note and the config excerpts. Mark each line that causes a defect.',
    artifact: {
      title: 'Design note: egress for webhook-sender (agent output)',
      language: 'json',
      lines: [
        '// Egress for webhook-sender. 3 zones, 18 tasks, VPC 10.20.0.0/16 + 2600:1f18:4a2:9e00::/56.',
        '// Customer URLs are validated at signup (https only).',
        '// NAT: one gateway, nat-0a1, in public-a with Elastic IP 203.0.113.10.',
        '// Partners allow-list 203.0.113.10, so all zones use it.',
        '// $ aws ec2 describe-nat-gateways (excerpt)',
        '{ "NatGatewayId": "nat-0a1", "SubnetId": "subnet-0a11", "ConnectivityType": "public",',
        '  "NatGatewayAddresses": [ { "AllocationId": "eipalloc-0c4e", "PublicIp": "203.0.113.10" } ] }',
        '// $ aws ec2 describe-route-tables (private-a, private-b, private-c share rtb-0s01)',
        '{ "RouteTableId": "rtb-0s01", "Routes": [',
        '  { "DestinationCidrBlock": "10.20.0.0/16", "GatewayId": "local" },',
        '  { "DestinationIpv6CidrBlock": "2600:1f18:4a2:9e00::/56", "GatewayId": "local" },',
        '  { "DestinationCidrBlock": "0.0.0.0/0", "NatGatewayId": "nat-0a1" },',
        '  { "DestinationIpv6CidrBlock": "::/0", "GatewayId": "igw-0e55" } ] }',
        '// $ aws ec2 describe-security-group-rules (sg-webhook)',
        '{ "GroupId": "sg-0w11", "IsEgress": true, "IpProtocol": "-1", "CidrIpv4": "0.0.0.0/0" },',
        '{ "GroupId": "sg-0w11", "IsEgress": true, "IpProtocol": "-1", "CidrIpv6": "::/0" }',
        '// The sender calls fetch(url) with a 10 s timeout and 3 retries with backoff.',
      ],
    },
    defects: [
      {
        lines: [2, 15],
        title: 'A fetcher of customer URLs has unrestricted egress and no egress proxy',
        why: 'Allow-all egress lets a customer URL that resolves to `10.20.32.10` reach internal services on any port. That traffic uses the local route, so the NAT never sees it. Validation at signup does not help, because DNS can change after signup.',
        fix: 'Send all fetches through an egress proxy in its own subnet. The proxy denies internal, link-local, and metadata ranges after DNS resolution. Allow the task egress only to the proxy group. Security groups do not filter link-local addresses such as `169.254.169.254`, so only the proxy check blocks them.',
      },
      {
        lines: [13, 16],
        title: 'IPv6 egress goes straight to the internet gateway',
        why: 'The subnets are dual-stack, and `::/0` goes to `igw-0e55`. Any IPv6 destination bypasses the NAT and every egress control, and the IPv6 rule on line 16 allows all of it.',
        fix: 'Route `::/0` to an egress-only internet gateway, and send IPv6 fetches through the same proxy. Or turn off IPv6 on these subnets.',
      },
      {
        lines: [3, 4, 8, 12],
        title: 'One NAT gateway serves all three zones',
        why: 'All zones route to `nat-0a1` in zone a. A failure of zone a stops egress in every zone, and zones b and c pay cross-AZ transfer on every byte.',
        fix: 'Add one NAT gateway per zone and give each one an Elastic IP. Send all three addresses to the partners for their allow-lists.',
      },
    ],
    decoys: [
      {
        lines: [6, 7],
        why: 'The NAT gateway is in a public subnet with an Elastic IP and `ConnectivityType: public`. This is correct.',
      },
      {
        lines: [17],
        why: 'A 10 s timeout with three retries and backoff is reasonable for webhook delivery to slow customer endpoints.',
      },
    ],
    explanation:
      'A webhook sender is an SSRF fetcher by design. Review its egress as a trust boundary: every destination path (IPv4, IPv6, local route) needs a control, and the NAT is not one.',
  },
  retrieval: [
    {
      id: '17.3.r1',
      type: 'drill',
      exercise: 'drill',
      proofs: ['e', 'a'],
      prompt:
        'Failure drill. At 11:02, calls from `checkout` to the payment partner start to fail. Other outbound calls work. Find the cause and select the first mitigation. Open a hint only if you need it.',
      steps: [
        {
          id: 's1',
          situation: [
            {
              kind: 'metric',
              chart: {
                title: 'NAT gateway nat-0a1, 1-minute values',
                unit: 'count',
                x: ['10:58', '11:00', '11:02', '11:04', '11:06'],
                series: [
                  { label: 'ActiveConnectionCount (thousands)', points: [6, 7, 41, 55, 55] },
                  { label: 'ErrorPortAllocation (thousands)', points: [0, 0, 0, 18, 26] },
                  { label: 'IdleTimeoutCount (thousands)', points: [0.2, 0.2, 0.3, 0.2, 0.2] },
                ],
              },
            },
            {
              kind: 'ask',
              question: 'Hint',
              answer: 'Which limit is close to 55,000, and does it apply to all destinations or to one?',
            },
          ],
          prompt: 'What do the metrics show?',
          options: [
            {
              id: 'a',
              text: 'Port exhaustion toward one destination. The connections reach the per-address limit, and new connections fail.',
              correct: true,
              why: 'Active connections flatten at 55,000, and `ErrorPortAllocation` starts at the same minute. That is the limit of one address toward one destination.',
            },
            {
              id: 'b',
              text: 'Idle-timeout resets.',
              correct: false,
              why: '`IdleTimeoutCount` is flat. Resets from idle connections do not explain a step in active connections.',
            },
            {
              id: 'c',
              text: 'The NAT gateway bandwidth limit.',
              correct: false,
              why: 'A bandwidth limit shows as dropped packets with high bytes, not as port allocation errors.',
            },
            {
              id: 'd',
              text: 'A failure of the NAT gateway itself.',
              correct: false,
              why: 'Other destinations work through the same NAT. A failed NAT would stop all outbound calls.',
            },
          ],
        },
        {
          id: 's2',
          situation: [
            {
              kind: 'artifact',
              artifact: {
                title: 'checkout logs and client config',
                language: 'log',
                lines: [
                  '{"level":"error","time":"2026-11-30T11:04:12.311Z","msg":"payment call failed","err":"connect ETIMEDOUT 198.51.100.40:443","attempt":2}',
                  '{"level":"warn","time":"2026-11-30T11:04:12.902Z","msg":"payment call slow","duration_ms":6120,"status":200}',
                  '// payments/client.ts: const agent = new https.Agent({ keepAlive: false }); // partner closes idle sockets',
                  '// Partner status page, 11:01: "Elevated latency on /v2/charges"',
                ],
              },
            },
            {
              kind: 'ask',
              question: 'Hint',
              answer: 'Use Little\'s Law: connections open at once = new connections per second × the time each one stays open.',
            },
          ],
          prompt: 'Why did the connection count jump at 11:02?',
          options: [
            {
              id: 'a',
              text: 'The partner became slow. With no keep-alive, each request holds its own connection for about 6 s, so the open count grows with the latency.',
              correct: true,
              why: 'At about 9,000 calls per second, 9,000 × 6 s = 54,000 open connections. Before, at 0.7 s, it was about 6,000.',
            },
            {
              id: 'b',
              text: 'A deploy of checkout doubled the task count.',
              correct: false,
              why: 'No log shows a deploy. More tasks do not add connections unless the request rate or the latency grows.',
            },
            {
              id: 'c',
              text: 'The partner blocked the Elastic IP.',
              correct: false,
              why: 'Some calls still return 200 after 6 s. A block would fail all calls, and the NAT would show no port errors.',
            },
            {
              id: 'd',
              text: 'DNS for the partner name fails.',
              correct: false,
              why: 'The error names an IP and a connect timeout. A DNS failure shows `ENOTFOUND` or `EAI_AGAIN`.',
            },
          ],
        },
        {
          id: 's3',
          situation: [
            {
              kind: 'p',
              text: 'Payment failures are at 30%. The partner says its fix will take about an hour. The partner checks API keys and does not allow-list source addresses.',
            },
            {
              kind: 'ask',
              question: 'Hint',
              answer: 'Find the fast action that increases the port limit or decreases the connection count. Code changes can wait.',
            },
          ],
          prompt: 'What do you do first?',
          options: [
            {
              id: 'a',
              text: 'Add a secondary address to the NAT gateway, and turn on keep-alive with the config flag if one exists.',
              correct: true,
              why: 'A second address doubles the limit to 110,000 toward that destination in minutes. Keep-alive cuts the count further. Neither needs new code.',
            },
            {
              id: 'b',
              text: 'Restart all checkout tasks to clear the stuck connections.',
              correct: false,
              why: 'The new tasks open all their connections again at the same time, against the same slow partner. The count returns within seconds, and in-flight payments fail.',
            },
            {
              id: 'c',
              text: 'Raise the client timeout from 10 s to 30 s so slow calls can finish.',
              correct: false,
              why: 'A longer timeout keeps each connection open longer. By Little\'s Law, the open count grows, and the port errors get worse.',
            },
            {
              id: 'd',
              text: 'Scale checkout out by 50%.',
              correct: false,
              why: 'More tasks send the same calls through the same NAT address. The limit is per NAT address and destination, not per task.',
            },
          ],
        },
        {
          id: 's4',
          situation: [{ kind: 'p', text: 'At 11:12 the errors stop. The partner recovers at 12:05.' }],
          prompt: 'Which root-cause action prevents a repeat?',
          options: [
            {
              id: 'a',
              text: 'Reuse pooled connections with an idle timeout below 350 s. Cap concurrent calls to the partner, and fail fast when the cap is full.',
              correct: true,
              why: 'Pooling makes the connection count equal to the concurrency, not to the request rate. A cap keeps a slow partner from taking all ports.',
            },
            {
              id: 'b',
              text: 'Keep the secondary NAT address and add more when needed.',
              correct: false,
              why: 'This moves the limit but keeps the cause. A slower partner, or more traffic, reaches the new limit again.',
            },
            {
              id: 'c',
              text: 'Move checkout to a public subnet so it does not need the NAT.',
              correct: false,
              why: 'This exposes the tasks to the internet to remove a limit that connection reuse removes safely.',
            },
          ],
        },
      ],
      debrief: [
        'Port errors toward one destination, with other destinations working, point to the per-destination limit of the NAT address.',
        'Little\'s Law explained the jump: with no keep-alive, open connections = call rate × latency, so a slow partner fills the ports.',
        'The first mitigation was a fast config action: a secondary address. Restarting tasks or raising the timeout would make it worse.',
        'If a partner allow-lists your addresses, send it the new address before you attach it. Otherwise the partner firewall drops the calls from that address.',
        'The root-cause action is connection reuse and a concurrency cap per destination.',
      ],
      explanation:
        'A NAT limit is per address and per destination. Connection count depends on latency when connections are not reused, so a partner slowdown becomes your outage.',
    },
    {
      id: '17.3.r2',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'A VPC in us-east-1 has 3 NAT gateways running all month. 30 TB per month pass through them. Estimate the monthly NAT cost in dollars: gateway hours plus data processing. Use 730 hours and 1 TB = 1,000 GB.',
      unit: 'USD',
      answer: 1449,
      tolerance: { kind: 'ratio', factor: 1.5 },
      steps: [
        'Gateway hours: 3 × 730 × $0.045 = $98.55.',
        'Data processing: 30,000 GB × $0.045 = $1,350.',
        'Total: about $1,449 per month. Check the current price page before you use the number.',
      ],
      explanation:
        'The processing line is usually much larger than the hours line. Find out how much of the 30 TB goes to S3 or DynamoDB, because a gateway endpoint removes that part for free.',
    },
    {
      id: '17.3.r3',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c'],
      justify: true,
      prompt:
        'A service fetches images from URLs that customers enter. It runs in a private subnet with a NAT gateway. Select the egress control for this fetcher, and write why.',
      options: [
        {
          id: 'a',
          text: 'An egress proxy in its own subnet that denies internal, link-local, and metadata addresses after DNS resolution. The task egress allows only the proxy.',
          correct: true,
          why: 'Customer domains are unknown, so an allow-list cannot work. The danger is internal addresses, and only a proxy on the path of every fetch can check them. It costs a few small instances that you must run.',
        },
        {
          id: 'b',
          text: 'AWS Network Firewall with a domain allow-list on the NAT path.',
          correct: false,
          why: 'An allow-list cannot list unknown customer domains. Fetches to internal addresses use the local route and never pass the firewall. It also costs about $0.395 per endpoint-hour in each zone.',
        },
        {
          id: 'c',
          text: 'Route 53 Resolver DNS Firewall with a block list of bad domains.',
          correct: false,
          why: 'A URL with an IP literal, such as `http://10.20.32.10/`, needs no DNS query. A domain that resolves to an internal address is not on any block list.',
        },
        {
          id: 'd',
          text: 'No extra control: the NAT gateway hides the internal addresses.',
          correct: false,
          why: 'NAT changes the source address of outbound traffic. It does not filter where the traffic goes, and internal traffic does not pass it at all.',
        },
      ],
      explanation:
        'Select the control from the threat. For fixed partner APIs, a domain allow-list on the NAT path works. For customer URLs, the threat is internal reach, so the check must sit on every fetch, before the local route.',
    },
    {
      id: '17.3.r4',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'A worker keeps a pool of 20 connections to an external API through a NAT gateway. The pool idle timeout is 15 minutes. Traffic stops from 01:00 to 06:00. What happens at 06:00?',
      options: [
        {
          id: 'a',
          text: 'The first request on each old pooled connection fails with `ECONNRESET`, and `IdleTimeoutCount` rose during the night.',
          correct: true,
          why: 'Each connection was idle longer than 350 s, so the NAT removed it. The client still thinks it is open, uses it, and gets a reset.',
        },
        {
          id: 'b',
          text: 'Nothing fails, because the pool closes connections after 15 minutes idle.',
          correct: false,
          why: 'The NAT removes the connection at 350 s, more than 9 minutes before the pool would close it. Between those times, the pool gives dead connections to requests.',
        },
        {
          id: 'c',
          text: 'The requests time out after the client timeout.',
          correct: false,
          why: 'An AWS NAT gateway sends a reset for an unknown connection, so the failure is fast, not a timeout.',
        },
      ],
      explanation: 'Every idle timeout on the path must be longer than the pool idle timeout. With a NAT, keep the pool idle timeout below 350 s.',
    },
    {
      id: '17.3.r5',
      type: 'choice',
      exercise: 'recall',
      proofs: ['b'],
      prompt:
        'A design note claims that no host in the private subnets can receive a connection from the internet. The subnets are dual-stack. Every task has an IPv6 address. Which route in the private route table breaks the claim?',
      options: [
        {
          id: 'a',
          text: '`{ "DestinationIpv6CidrBlock": "::/0", "GatewayId": "igw-0e55" }`',
          correct: true,
          why: 'IPv6 addresses are public. With a route to the internet gateway, an internet host can open a connection to a task, and only the security group can stop it.',
        },
        {
          id: 'b',
          text: '`{ "DestinationCidrBlock": "0.0.0.0/0", "NatGatewayId": "nat-0a1" }`',
          correct: false,
          why: 'This is the normal IPv4 default route of a private subnet. A NAT gateway accepts replies only, never new inbound connections.',
        },
        {
          id: 'c',
          text: '`{ "DestinationIpv6CidrBlock": "::/0", "EgressOnlyInternetGatewayId": "eigw-0b7d" }`',
          correct: false,
          why: 'An egress-only internet gateway allows outbound IPv6 connections and their replies. It blocks connections that start on the internet, so the claim stays true.',
        },
      ],
      explanation:
        'Check the IPv6 routes every time a note says "private" or "all traffic". IPv6 addresses are public, so no NAT hides them. Use an egress-only internet gateway, and apply the same egress controls to IPv6 as to IPv4.',
    },
  ],
  checklist: [
    'Is there one NAT gateway per zone, and does each zone route to its own NAT?',
    'Does high-volume traffic to S3 or DynamoDB go through a gateway endpoint, not the NAT?',
    'Is security group egress narrowed, and does traffic to user-supplied URLs go through an egress proxy?',
    'Does IPv6 egress follow the same controls as IPv4?',
    'Do clients reuse connections, and do pooled connections stay idle for less than 350 s?',
  ],
  glossary: [
    'nat-gateway',
    'elastic-ip',
    'snat',
    'nat-port-allocation',
    'error-port-allocation',
    'nat-idle-timeout',
    'egress-control',
    'egress-only-internet-gateway',
    'aws-network-firewall',
    'dns-firewall',
    'nat-data-processing-charge',
  ],
};
