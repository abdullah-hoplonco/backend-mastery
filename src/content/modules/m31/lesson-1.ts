import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'inter-region-data-transfer',
    term: 'Inter-region data transfer',
    definition:
      'Bytes that move from one cloud region to another, for example database replication from us-east-1 to us-west-2. The sending region pays a price per GB, often $0.02 between US regions.',
    aws: 'Data transfer between AWS Regions (usage type `USE1-USW2-AWS-Out-Bytes`)',
    gcp: 'Inter-region network egress',
    azure: 'Inter-region data transfer',
  },
  {
    id: 'origin-fetch',
    term: 'Origin fetch',
    definition:
      'A request that a CDN sends to the origin server when the object is not in its cache. On AWS, transfer from an AWS origin to CloudFront has no charge.',
    aws: 'CloudFront origin fetch',
    gcp: 'Cloud CDN cache fill',
    azure: 'Azure Front Door origin request',
  },
  {
    id: 'egress-path-map',
    term: 'Egress path map',
    definition:
      'A table with one row for each priced network edge of a design. Each row has the bytes per request, the share of bytes that cross a boundary, the price, and the monthly cost.',
  },
  {
    id: 'transfer-multiplier',
    term: 'Transfer multiplier',
    definition:
      'The number of times one byte crosses a priced boundary. For example, a Kafka message with replication factor 3 on EC2 crosses zones about 2.67 times before any consumer reads it.',
  },
  {
    id: 'zone-affinity',
    term: 'Zone affinity',
    definition:
      'A routing rule that sends a call to a server in the same availability zone as the caller when one is ready. It removes cross-zone transfer, but each zone must then carry its own load.',
  },
  {
    id: 'topology-aware-routing',
    term: 'Topology-aware routing',
    definition:
      'A Kubernetes feature, turned on with the annotation `service.kubernetes.io/topology-mode: Auto`, that puts zone hints on EndpointSlices. The control plane gives each zone a share of endpoints by its CPU capacity and turns the hints off when the shares are too uneven.',
  },
  {
    id: 'traffic-distribution',
    term: 'trafficDistribution',
    definition:
      'A field of a Kubernetes Service. The value `PreferClose` (GA in 1.33) sends traffic to endpoints in the same zone. It uses other zones only when the zone has no ready endpoint. From 1.34 the value `PreferSameZone` has the same behavior, and `PreferClose` is its deprecated alias.',
  },
  {
    id: 'fetch-from-follower',
    term: 'Fetch from follower',
    definition:
      'A Kafka feature (KIP-392) that lets a consumer read from a replica in its own rack or zone, not only from the partition leader. The broker sets `broker.rack` and a rack-aware replica selector; the consumer sets `client.rack`.',
    aws: 'Amazon MSK rack awareness (rack = AZ ID)',
  },
  {
    id: 'response-compression',
    term: 'Response compression',
    definition:
      'Encoding of a response body with gzip or Brotli before it leaves the server. JSON often becomes 3 to 5 times smaller, so every per-GB line on its path decreases by the same factor.',
  },
  {
    id: 'cdn-offload',
    term: 'CDN offload',
    definition:
      'The share of bytes that a CDN serves from its cache instead of from the origin. Each offloaded byte leaves the origin transfer line and goes to the CDN price list.',
    aws: 'CloudFront cache hit ratio',
    gcp: 'Cloud CDN cache hit ratio',
    azure: 'Azure Front Door cache hit ratio',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd31-1-price-map',
    title: 'The price map of one region',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'inet', kind: 'external', label: 'Internet users', col: 0, row: 0 },
      { id: 'cf', kind: 'service', label: 'CloudFront', sub: 'edge cache', col: 1, row: 0 },
      { id: 'api', kind: 'service', label: 'search-api', sub: 'zone a', col: 1, row: 1 },
      { id: 'cache', kind: 'cache', label: 'Redis', sub: 'zone a', col: 1, row: 2 },
      { id: 'db', kind: 'datastore', label: 'PostgreSQL', sub: 'zone b', col: 2, row: 1 },
      { id: 'rep', kind: 'datastore', label: 'Replica', sub: 'us-west-2', col: 3, row: 1 },
    ],
    edges: [
      { id: 'out', from: 'cf', to: 'inet', kind: 'reply', label: 'CDN $/GB out' },
      { id: 'orig', from: 'api', to: 'cf', kind: 'reply', label: 'free' },
      { id: 'same', from: 'api', to: 'cache', kind: 'sync', label: 'free' },
      { id: 'xaz', from: 'api', to: 'db', kind: 'sync', label: '$0.02/GB' },
      { id: 'xreg', from: 'db', to: 'rep', kind: 'async', label: '$0.02/GB' },
    ],
    groups: [
      { id: 'za', label: 'zone a', col: 1, row: 1, w: 1, h: 2 },
      { id: 'zb', label: 'zone b', col: 2, row: 1, w: 1, h: 1 },
      { id: 'rb', label: 'us-west-2', col: 3, row: 1, w: 1, h: 1 },
    ],
    steps: [
      {
        caption: 'Traffic between private IPs in the same zone has no charge. The call from `search-api` to Redis in zone a is free.',
        active: ['api', 'cache', 'same', 'za'],
        packet: 'same',
      },
      {
        caption: 'A call to zone b costs $0.01 per GB out of zone a and $0.01 per GB into zone b. Each GB that moves costs $0.02.',
        active: ['api', 'db', 'xaz', 'za', 'zb'],
        packet: 'xaz',
      },
      {
        caption: 'Replication to another region is inter-region transfer. From us-east-1 to us-west-2 it is about $0.02 per GB, paid by the sender.',
        active: ['db', 'rep', 'xreg', 'rb'],
        packet: 'xreg',
      },
      {
        caption: 'The response to CloudFront from an AWS origin is free. CloudFront then bills its own egress to the user.',
        active: ['api', 'cf', 'orig'],
        packet: 'orig',
      },
      {
        caption: 'CloudFront bills its egress by viewer location, about $0.085 per GB in North America for the first 10 TB. Direct egress from the region starts at $0.09 per GB. Bytes from the internet are free.',
        active: ['cf', 'inet', 'out'],
        packet: 'out',
      },
    ],
  },
  {
    id: 'd31-1-zone-affinity',
    title: 'Zone affinity for ranker calls',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'apia', kind: 'service', label: 'search-api', sub: 'zone a', col: 0, row: 0 },
      { id: 'apib', kind: 'service', label: 'search-api', sub: 'zone b', col: 1, row: 0 },
      { id: 'apic', kind: 'service', label: 'search-api', sub: 'zone c', col: 2, row: 0 },
      { id: 'rka', kind: 'service', label: 'ranker', sub: '3 Pods', col: 0, row: 1 },
      { id: 'rkb', kind: 'service', label: 'ranker', sub: '3 Pods', col: 1, row: 1 },
      { id: 'rkc', kind: 'service', label: 'ranker', sub: '3 Pods', col: 2, row: 1 },
    ],
    edges: [
      { id: 'aa', from: 'apia', to: 'rka', kind: 'sync', label: 'local' },
      { id: 'ab', from: 'apia', to: 'rkb', kind: 'sync', label: '30 KB x-zone' },
      { id: 'bb', from: 'apib', to: 'rkb', kind: 'sync', label: 'local' },
      { id: 'bc', from: 'apib', to: 'rkc', kind: 'sync', label: '30 KB x-zone' },
      { id: 'cc', from: 'apic', to: 'rkc', kind: 'sync', label: 'local' },
    ],
    groups: [
      { id: 'gza', label: 'zone a', col: 0, row: 0, w: 1, h: 2 },
      { id: 'gzb', label: 'zone b', col: 1, row: 0, w: 1, h: 2 },
      { id: 'gzc', label: 'zone c', col: 2, row: 0, w: 1, h: 2 },
    ],
    steps: [
      {
        caption: 'With default routing, kube-proxy picks any ready `ranker` endpoint. Two of three calls go to another zone, with 30 KB each.',
        active: ['apia', 'rka', 'rkb', 'aa', 'ab'],
        packet: 'ab',
      },
      {
        caption: 'With `trafficDistribution: PreferClose`, each `search-api` Pod calls a `ranker` Pod in its own zone. The cross-zone line drops to almost zero.',
        active: ['aa', 'bb', 'cc', 'apia', 'apib', 'apic', 'rka', 'rkb', 'rkc'],
        packet: 'bb',
      },
      {
        caption: 'Zone b loses 2 of its 3 `ranker` Pods. The zone still has one ready endpoint, so all zone-b calls go to that one Pod.',
        active: ['apib', 'rkb', 'bb'],
        failed: ['rkb'],
        packet: 'bb',
      },
      {
        caption: 'The fix keeps the affinity and adds capacity per zone: a topology spread constraint and enough `ranker` Pods in each zone for its own peak.',
        active: ['rka', 'rkb', 'rkc', 'gza', 'gzb', 'gzc'],
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '31.1',
  title: 'Data transfer and egress',
  minutes: 24,
  objectives: [
    'Calculate the cross-zone and egress cost of an architecture. Find the expensive path.',
    'Select the change that removes the most transfer cost for a stated path, and state its reliability cost.',
    'Find the bill line that grew after a design change, from Cost Explorer usage types and bytes per request.',
  ],
  pretest: [
    {
      id: '31.1.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A Pod in zone a calls a Pod in zone b of the same VPC, on private IPs. Over a month, 1 TB moves from zone a to zone b. What does AWS charge for this transfer?',
      options: [
        {
          id: 'a',
          text: 'About $20: $0.01 per GB out of zone a and $0.01 per GB into zone b.',
          correct: true,
          why: 'Cross-AZ transfer is charged in each direction. 1,000 GB × $0.02 = $20. The same VPC does not change this.',
        },
        {
          id: 'b',
          text: 'Nothing, because the traffic stays inside one VPC.',
          correct: false,
          why: 'This is the most common mistake in agent cost sheets. The VPC is not the price boundary; the zone is.',
        },
        {
          id: 'c',
          text: 'About $10, because only the sender pays.',
          correct: false,
          why: 'Both sides pay $0.01 per GB. A sheet that counts one side shows half the real line.',
        },
        {
          id: 'd',
          text: 'About $90, the internet egress price.',
          correct: false,
          why: 'Internet egress applies to bytes that leave AWS. Traffic between zones uses the regional transfer price.',
        },
      ],
      explanation:
        'Inside one region, the zone is the price boundary. Each GB that moves between zones costs about $0.02 in total.',
    },
    {
      id: '31.1.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'An Application Load Balancer has targets in three zones. A request arrives at the ALB node in zone a and goes to a target in zone c. Is there a cross-zone transfer charge for this hop?',
      options: [
        {
          id: 'a',
          text: 'No. ALB to target traffic has no cross-zone transfer charge.',
          correct: true,
          why: 'AWS does not charge regional transfer between ALB nodes and their targets. Cross-zone load balancing is on by default for ALB.',
        },
        {
          id: 'b',
          text: 'Yes, $0.02 per GB, as for any cross-zone traffic.',
          correct: false,
          why: 'This rule is true for most traffic, but ALB to target is an exception. A reviewer who adds this line overstates the cost.',
        },
        {
          id: 'c',
          text: 'Yes, but only for responses larger than 1 MB.',
          correct: false,
          why: 'No size rule exists. The rule depends on the load balancer type, not on the size.',
        },
        {
          id: 'd',
          text: 'It depends on the target type: instance targets are free, IP targets are charged.',
          correct: false,
          why: 'Target type does not change the transfer rule for ALB. A Network Load Balancer with cross-zone load balancing on is the case that has the charge.',
        },
      ],
      explanation:
        'Load balancers have different transfer rules. ALB to targets in other zones is free. NLB with cross-zone load balancing on is charged.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: '`search-api` runs on EKS in three zones at 2,000 requests/s. The monthly bill shows `DataTransfer-Regional-Bytes` at $5,700 and `DataTransfer-Out-Bytes` at $8,200. EC2 compute for the whole cluster is $6,100.',
    },
    {
      kind: 'p',
      text: 'The agent design note says "inside the VPC traffic is free". Each request calls `ranker` twice with 30 KB per call, and the `ranker` Pods spread over three zones. Transfer costs more than compute, and nobody can say which path is the expensive one.',
    },
  ],
  segments: [
    {
      id: '31.1.s1',
      heading: 'The price map of one region',
      blocks: [
        {
          kind: 'p',
          text: 'Transfer prices depend on the boundary that a byte crosses, not on the VPC or the account. Traffic between private IPs in one zone is free. {{term:cross-az-data-transfer|Cross-AZ data transfer}} costs $0.01 per GB in each direction, so $0.02 per GB that moves.',
        },
        {
          kind: 'p',
          text: '{{term:inter-region-data-transfer|Inter-region data transfer}} is usually $0.02 per GB between US regions. Some pairs cost less: us-east-1 to us-east-2 is $0.01 per GB. Lesson 29.7 teaches the topologies. {{term:data-transfer-out|Data transfer out}} to the internet starts at $0.09 per GB. Data from the internet into AWS is free.',
        },
        { kind: 'diagram', diagramId: 'd31-1-price-map', caption: 'Step through each boundary and its price per GB.' },
        {
          kind: 'table',
          head: ['Path', 'Price (us-east-1, check the current price page)', 'Usage type in Cost Explorer'],
          rows: [
            ['Same zone, private IP', 'Free', '—'],
            ['Cross-zone', '$0.01/GB out + $0.01/GB in', '`USE1-DataTransfer-Regional-Bytes`'],
            ['Inter-region (US pairs)', 'About $0.02/GB out', '`USE1-USW2-AWS-Out-Bytes`'],
            ['Internet out', '$0.09 first 10 TB, $0.085 next 40 TB, $0.07 next 100 TB, $0.05 above', '`USE1-DataTransfer-Out-Bytes`'],
            ['NAT gateway processing', '$0.045/GB on top of the transfer', '`USE1-NatGateway-Bytes`'],
            ['AWS origin to CloudFront', 'Free; CloudFront bills its own egress', '—'],
          ],
        },
        {
          kind: 'ask',
          question: 'Why do the egress tiers make a large internet line a little sublinear?',
          answer:
            'Each tier has a lower price per GB than the tier before it. At 105 TB per month, most bytes are in the $0.07 tier, so the average is about $0.078 per GB. Do not use $0.09 for all bytes of a large line.',
        },
      ],
    },
    {
      id: '31.1.s2',
      heading: 'Bytes per request times the multiplier',
      blocks: [
        {
          kind: 'p',
          text: 'Calculate each edge with one formula: requests per month × bytes per request on the edge × share of bytes that cross × price. The share that crosses is the {{term:transfer-multiplier|transfer multiplier}}. With callers and servers spread evenly over three zones and no affinity, 2/3 of calls cross a zone.',
        },
        {
          kind: 'p',
          text: 'Replication multiplies bytes. Kafka on EC2 with replication factor 3 and one broker per zone sends each produced byte to two other zones. The producer adds 2/3, and each consumer group adds another 2/3.',
        },
        {
          kind: 'p',
          text: 'Write the result as an {{term:egress-path-map|egress path map}}. A reviewer can then recompute every line and see the largest one.',
        },
        {
          kind: 'table',
          head: ['Edge', 'Bytes per request', 'Cross share', 'Price per GB', 'Monthly cost'],
          rows: [
            ['search-api → internet', '20 KB', '1 (internet)', 'tiered', '$8,160'],
            ['search-api → ranker (2 calls)', '60 KB', '2/3', '$0.02', '$4,200'],
            ['search-api → Redis primary (zone a)', '10 KB', '2/3', '$0.02', '$700'],
            ['Kafka on EC2, RF 3, 2 consumer groups', '2 KB', '2/3 + 2 + 4/3 = 4.0', '$0.02', '$840'],
          ],
        },
        {
          kind: 'ask',
          question: 'A team adds a third consumer group to the Kafka topic. Consumers spread over three zones and read from leaders. What happens to the Kafka transfer multiplier?',
          answer:
            'It grows from 4.0 to about 4.67. Each new group reads every byte from the leader, and 2/3 of those reads cross a zone. Fetch from follower would keep those reads in the zone.',
        },
      ],
    },
    {
      id: '31.1.s3',
      heading: 'Load balancer and managed-service rules',
      blocks: [
        {
          kind: 'p',
          text: 'Some managed paths are free across zones, and some are not. A cost sheet must state which rule applies to each edge. The table below lists the rules that change a review finding.',
        },
        {
          kind: 'table',
          head: ['Path', 'Cross-zone charge?', 'Review question'],
          rows: [
            ['ALB node → target in another zone', 'No', 'Is the sheet adding a line that does not exist?'],
            ['NLB with cross-zone load balancing on', 'Yes, regional transfer', 'Is there a line for the 2/3 of bytes that cross?'],
            ['RDS Multi-AZ replication to the standby', 'No', 'Does the client reach the writer in another zone? That hop is charged.'],
            ['Amazon MSK broker replication', 'No', 'Do clients reach leaders in other zones? Those hops are charged.'],
            ['Kafka or PostgreSQL that you run on EC2', 'Yes, every replica copy', 'Does the sheet multiply by the replica count?'],
          ],
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'Zone names such as `us-east-1a` map to different physical zones in different accounts. Compare zones across accounts by {{term:az-id|AZ ID}}, for example `use1-az4`. Two services in "zone a" of two accounts can be in different zones and pay cross-zone prices.',
        },
        {
          kind: 'table',
          head: ['Concept', 'AWS', 'GCP', 'Azure'],
          rows: [
            ['Cross-zone transfer', 'Cross-AZ, $0.01/GB each direction', 'Inter-zone egress in a region, priced per GB', 'No charge between zones at the time of writing (check)'],
            ['Internet egress', 'Data transfer out, tiered', 'Internet egress by network tier', 'Internet egress by routing preference'],
            ['CDN', 'Amazon CloudFront', 'Cloud CDN', 'Azure Front Door'],
          ],
        },
      ],
    },
    {
      id: '31.1.s4',
      heading: 'Cut the bytes or keep them in the zone',
      blocks: [
        {
          kind: 'p',
          text: 'There are two ways to decrease a transfer line. Send fewer bytes, or stop the bytes from crossing a boundary. Each change has a reliability cost that the design must state.',
        },
        {
          kind: 'list',
          items: [
            '{{term:response-compression|Response compression}}: gzip or Brotli often makes JSON 3 to 5 times smaller. The cost is CPU per response.',
            '{{term:zone-affinity|Zone affinity}}: set `spec.trafficDistribution: PreferClose` on the Service, or use {{term:topology-aware-routing|topology-aware routing}}. The cost is headroom in each zone.',
            '{{term:fetch-from-follower|Fetch from follower}}: Kafka consumers read from a replica in their own zone. The cost is a little more end-to-end delay.',
            '{{term:cdn-offload|CDN offload}}: cacheable bytes come from the {{term:cdn|CDN}}, and each {{term:origin-fetch|origin fetch}} from an AWS origin is free.',
            'S3 and DynamoDB traffic go through a {{term:gateway-endpoint|gateway endpoint}}, not through NAT, so the $0.045 per GB processing charge goes away.',
          ],
        },
        {
          kind: 'p',
          text: 'The {{term:traffic-distribution|trafficDistribution}} field went GA in Kubernetes 1.33. From 1.34 the value `PreferSameZone` has the same behavior, and `PreferClose` stays as a deprecated alias.',
        },
        { kind: 'diagram', diagramId: 'd31-1-zone-affinity', caption: 'Step through spread routing, zone affinity, and the loss of Pods in one zone.' },
        {
          kind: 'notice',
          level: 'warning',
          text: '`PreferClose` sends traffic to another zone only when the local zone has no ready endpoint. If a zone keeps one Pod, that Pod receives the full load of the zone. Size each zone for its own peak, and use a {{term:topology-spread-constraint|topology spread constraint}}.',
        },
        {
          kind: 'ask',
          question: 'Why does topology-aware routing with `topology-mode: Auto` not have the same overload risk?',
          answer:
            'The control plane gives each zone a share of endpoints by its CPU capacity. When a zone has too few endpoints for its share, it removes the hints, and traffic spreads over all zones again. The safeguard protects the Pods but brings the cross-zone cost back.',
        },
      ],
    },
  ],
  worked: {
    title: 'The transfer bill of search-api',
    problem: [
      {
        kind: 'p',
        text: 'Calculate the monthly transfer cost of `search-api`. It serves 2,000 requests/s, which is 5.256 billion requests per month. Find the most expensive path and the most avoidable path. Use 1 GB = 1,000,000 KB.',
      },
      {
        kind: 'list',
        items: [
          'Internet responses: 20 KB each, through the ALB.',
          '`ranker`: 2 calls per request, 30 KB each, Pods spread over three zones, no affinity.',
          'Redis primary in zone a: 10 KB per request.',
          'Kafka on EC2 with replication factor 3: 2 KB per request, two consumer groups.',
        ],
      },
    ],
    steps: [
      {
        text: 'Internet out: 5.256 billion × 20 KB = 105,120 GB. Tiers: 10,000 × $0.09 + 40,000 × $0.085 + 55,120 × $0.07 ≈ $8,160.',
        fade: 0,
      },
      {
        text: '`ranker`: 2 × 30 KB = 60 KB per request = 315,360 GB. Two thirds cross: 210,240 GB × $0.02 ≈ $4,200.',
        fade: 1,
      },
      {
        text: 'Redis: 10 KB per request = 52,560 GB. Two thirds cross to zone a: 35,040 GB × $0.02 ≈ $700.',
        fade: 0,
      },
      {
        text: 'Kafka: 2 KB per request = 10,512 GB produced. Crossings: producer 2/3, replication 2, two consumer groups 4/3, total 4.0. So 4.0 × 10,512 × $0.02 ≈ $840.',
        fade: 1,
      },
      {
        text: 'Total: about $13,900 per month. The regional lines sum to about $5,740, which matches the $5,700 on the bill.',
        fade: 0,
      },
      {
        text: 'Most expensive: internet out. Compression from 20 KB to 5 KB gives 26,280 GB, about $2,300. It saves about $5,900 for CPU on the servers.',
        fade: 2,
      },
      {
        text: 'Most avoidable: `ranker` cross-zone. `PreferClose` removes most of the $4,200. State the cost: each zone needs `ranker` capacity for its own peak.',
        fade: 2,
      },
    ],
    result:
      'Transfer is about $13,900 per month, more than twice the compute line. Compression and zone affinity together save about $10,000 per month. The design note must state the per-zone headroom that affinity needs.',
  },
  failureModes: [
    {
      title: 'Cross-zone growth after a deploy',
      symptom: 'The `DataTransfer-Regional-Bytes` line grows three times in one month while requests stay flat.',
      signals:
        'Cost Explorer grouped by usage type shows `USE1-DataTransfer-Regional-Bytes` rising from 180,000 GB to 540,000 GB after release 4.2. The release added a call to a feature service that runs only in zone a.',
      fix: 'Measure bytes per request for each edge before a release. Use zone affinity or one replica per zone. Add a budget alert on the usage type, not only on the total.',
    },
    {
      title: 'Zone affinity overloads one zone',
      symptom: 'After the team sets `PreferClose`, p99 in zone b rises from 80 ms to 1.4 s when its `ranker` Pods scale down.',
      signals:
        'Request rate per zone stays at one third of traffic, but zone b has 1 ready Pod and zones a and c have 4 each. The zone-b Pod shows CPU at 100% and a growing queue.',
      fix: 'Add a topology spread constraint for the server Pods and enough headroom in each zone. Remember the rule: traffic leaves a zone only when the zone has no ready endpoint.',
    },
    {
      title: 'Egress from an unexpected client',
      symptom: 'The `DataTransfer-Out-Bytes` line doubles in one week, with no change in product traffic.',
      signals:
        'S3 `BytesDownloaded` for the `media-public` bucket rises from 2 TB to 60 TB per day. The access logs show one user agent that downloads the same 400 MB objects in a loop.',
      fix: 'Serve public objects through a CDN with signed URLs, set a short presigned URL expiry, and alert on the usage type for each bucket.',
    },
  ],
  drill: {
    id: '31.1.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'd'],
    prompt:
      'An agent wrote the network plan for Search v2: a design note, a cost sheet, a Service manifest, and Terraform. Mark every line with a cost or security defect. Do not mark correct lines.',
    artifact: {
      title: 'Search v2 network plan (agent output)',
      language: 'markdown',
      lines: [
        '# Search v2 network plan',
        '',
        '## Summary',
        '- search-api (EKS, 3 zones, 2,000 requests/s) calls ranker twice per request, 30 KB per call.',
        '- All service-to-service traffic stays in one VPC on private IPs, so it has no transfer cost.',
        '- Partner batch ingest (30 TB per month) moves to an internal NLB in front of 3 zones of targets.',
        '- Kafka: 3 brokers on EC2, one per zone, replication factor 3, 2 consumer groups.',
        '',
        '## Cost sheet (monthly, us-east-1)',
        '| Line | Formula | Cost |',
        '|---|---|---|',
        '| Internet out | 105,120 GB, tiered | $8,160 |',
        '| search-api -> ranker | same VPC, private IPs | $0 |',
        '| ALB -> search-api Pods | targets in 3 zones | $0 |',
        '| Kafka produce + replication | 10,512 GB x (2/3 + 2) x $0.02 | $560 |',
        '| Kafka consumers | 10,512 GB x 2 groups x 2/3 x $0.02 | $280 |',
        '| Partner ingest NLB | $0.0225/h x 730 + NLCU (41 GB/h) | $196 |',
        '| S3 via gateway endpoint | no NAT, no endpoint charge | $0 |',
        '| Total transfer and network | | $9,196 |',
        '',
        '## k8s/ranker-service.yaml',
        'apiVersion: v1',
        'kind: Service',
        'metadata:',
        '  name: ranker',
        '  namespace: search',
        'spec:',
        '  selector:',
        '    app: ranker',
        '  ports:',
        '    - port: 8080',
        '      targetPort: 8080',
        '',
        '## terraform/network.tf',
        'resource "aws_lb" "partner_ingest" {',
        '  name               = "partner-ingest"',
        '  internal           = true',
        '  load_balancer_type = "network"',
        '  subnets            = module.vpc.private_subnets # 3 zones',
        '  enable_cross_zone_load_balancing = true # even spread over ingest targets',
        '}',
        '',
        'resource "aws_vpc_endpoint" "s3" {',
        '  vpc_id            = module.vpc.vpc_id',
        '  service_name      = "com.amazonaws.us-east-1.s3"',
        '  vpc_endpoint_type = "Gateway"',
        '  route_table_ids   = module.vpc.private_route_table_ids',
        '  # policy removed: endpoint policies add cost and are not needed inside the VPC',
        '}',
      ],
    },
    defects: [
      {
        lines: [5, 13, 27],
        title: 'Cross-zone `ranker` traffic is priced at $0',
        why: 'The VPC is not the price boundary; the zone is. The Service has no `trafficDistribution`, so kube-proxy spreads calls, and 2/3 of 60 KB per request cross a zone. That is 210,240 GB, about $4,200 per month.',
        fix: 'Add `trafficDistribution: PreferClose` (or `PreferSameZone` on 1.34+) with per-zone headroom, or add a $4,200 line to the sheet. State which one the design selects.',
      },
      {
        lines: [17, 40],
        title: 'NLB cross-zone load balancing has no transfer line',
        why: 'With cross-zone load balancing on, an NLB node sends 2/3 of bytes to targets in other zones, and that traffic is charged. For 30 TB per month this is 20,000 GB × $0.02 = $400 that the sheet does not show.',
        fix: 'Turn cross-zone load balancing off when clients and targets spread evenly over the zones, or add the $400 line. Check the target balance per zone if it is off.',
      },
      {
        lines: [48],
        title: 'The S3 gateway endpoint policy is removed (security)',
        why: 'An endpoint policy has no price, so the change saves nothing. With no policy, the default policy allows any S3 action on any bucket. A compromised Pod can then copy data to a bucket in another account.',
        fix: 'Restore an endpoint policy that allows only the buckets of the organization, for example with an `aws:ResourceOrgID` condition.',
      },
    ],
    decoys: [
      {
        lines: [14],
        why: 'ALB to target traffic has no cross-zone transfer charge, so $0 is correct for this line.',
      },
    ],
    explanation:
      'Each cost defect needs two artifacts to see: a sheet line and the config that it does not match. The real transfer total is about $13,800, not $9,196. The security defect hides behind a cost claim that is false, because an endpoint policy is free.',
  },
  retrieval: [
    {
      id: '31.1.r1',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        '`checkout` calls `pricing` at 500 requests/s with a 40 KB response. Both services spread evenly over three zones with no zone affinity. Estimate the monthly cross-zone transfer cost of this edge. Use 2,628,000 s per month and $0.02 per GB that crosses.',
      unit: '$ per month',
      answer: 700,
      tolerance: { kind: 'ratio', factor: 1.3 },
      steps: [
        'Requests per month: 500 × 2,628,000 = 1.314 billion.',
        'Bytes: 1.314 billion × 40 KB = 52,560 GB.',
        'Two thirds cross a zone: 35,040 GB.',
        'Cost: 35,040 × $0.02 ≈ $700 per month.',
      ],
      explanation:
        'Bytes per request × requests × cross share × price gives every edge. The cross share of 2/3 holds for an even spread over three zones with no affinity.',
    },
    {
      id: '31.1.r2',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'A release adds a 15 KB call from `orders` (Pods in three zones) to `fraud-score`, which runs only in zone a. Requests stay flat. Which Cost Explorer usage type grows?',
      options: [
        {
          id: 'a',
          text: '`USE1-DataTransfer-Regional-Bytes`',
          correct: true,
          why: 'Calls from zones b and c cross into zone a. That is cross-zone transfer, which Cost Explorer shows as regional bytes.',
        },
        {
          id: 'b',
          text: '`USE1-DataTransfer-Out-Bytes`',
          correct: false,
          why: 'This usage type is internet egress. The new call stays inside the region.',
        },
        {
          id: 'c',
          text: '`USE1-NatGateway-Bytes`',
          correct: false,
          why: 'Private calls inside the VPC do not go through NAT. NAT bytes grow only for traffic to the internet or to public endpoints.',
        },
        {
          id: 'd',
          text: 'No line grows, because the call stays in the VPC.',
          correct: false,
          why: 'Two thirds of the calls cross a zone. The VPC boundary has no effect on the price.',
        },
      ],
      explanation:
        'A service that runs in one zone makes every caller in other zones pay cross-zone transfer. Find it by grouping Cost Explorer by usage type.',
    },
    {
      id: '31.1.r3',
      type: 'match',
      exercise: 'label',
      proofs: ['a', 'd'],
      diagramId: 'd31-1-price-map',
      prompt: 'Match each path to its transfer price in us-east-1. The first four paths are on the price map. The last path goes through a NAT gateway.',
      pairs: [
        { id: 'a', left: '`search-api` in zone a → Redis in zone a', right: 'No charge' },
        { id: 'b', left: '`search-api` in zone a → PostgreSQL in zone b', right: '$0.01/GB out + $0.01/GB in' },
        { id: 'c', left: 'PostgreSQL → replica in us-west-2', right: 'About $0.02/GB inter-region' },
        { id: 'd', left: 'CloudFront → internet users', right: 'CloudFront egress price per GB' },
        { id: 'e', left: '`search-api` → internet API through NAT', right: '$0.045/GB NAT processing + egress' },
      ],
      explanation:
        'Each boundary has its own price. Same zone is free, zones and regions cost per GB, and NAT adds a processing charge on top of the transfer.',
    },
    {
      id: '31.1.r4',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c'],
      justify: true,
      prompt:
        '`ranker` costs $4,200 per month in cross-zone transfer. It runs 9 Pods, 3 per zone, at 60% CPU at peak. The SLO needs the service to survive the loss of one zone. Which plan do you approve? Give your reason.',
      options: [
        {
          id: 'a',
          text: 'Set `PreferClose`, add a topology spread constraint, and size each zone to carry its own peak below 70% CPU.',
          correct: true,
          why: 'Affinity removes most of the $4,200. Per-zone sizing stops one zone from overloading when it loses Pods. The extra Pods cost much less than the transfer.',
        },
        {
          id: 'b',
          text: 'Set `PreferClose` and keep 9 Pods with no other change.',
          correct: false,
          why: 'This saves the money but a zone that drops to one Pod sends its full load to that Pod. The design trades a cost line for an outage risk.',
        },
        {
          id: 'c',
          text: 'Keep spread routing and accept the cost.',
          correct: false,
          why: 'Spread routing is the most even, but $4,200 per month is a large, avoidable line. Affinity with headroom gives both.',
        },
        {
          id: 'd',
          text: 'Move all `ranker` Pods to one zone so that all calls from that zone are free.',
          correct: false,
          why: 'Calls from the two other zones still cross, and the service fails when that zone fails. It breaks the zone-failure SLO.',
        },
      ],
      explanation:
        'Zone affinity is a cost change with a reliability cost. Approve it only with capacity per zone, so that a zone can carry its own traffic.',
    },
    {
      id: '31.1.r5',
      type: 'choice',
      exercise: 'recall',
      proofs: ['b'],
      multiple: true,
      prompt: 'Which of these paths have a cross-zone transfer charge on AWS? Select all that apply.',
      options: [
        {
          id: 'a',
          text: 'NLB with cross-zone load balancing on, to a target in another zone.',
          correct: true,
          why: 'NLB cross-zone traffic is charged as regional transfer.',
        },
        {
          id: 'b',
          text: 'Replication between two Kafka brokers that you run on EC2 in different zones.',
          correct: true,
          why: 'Self-managed replication is normal EC2 traffic, so each copy pays cross-zone transfer.',
        },
        {
          id: 'c',
          text: 'An application in zone b that writes to the RDS primary in zone a.',
          correct: true,
          why: 'The client hop to the writer in another zone is charged. Only the Multi-AZ replication itself is free.',
        },
        {
          id: 'd',
          text: 'ALB node in zone a to a target in zone c.',
          correct: false,
          why: 'ALB to target traffic has no cross-zone charge.',
        },
        {
          id: 'e',
          text: 'RDS Multi-AZ replication from the primary to the standby.',
          correct: false,
          why: 'AWS does not charge for this replication traffic.',
        },
      ],
      explanation:
        'Managed replication and ALB to target are free across zones. Client hops to leaders or writers, NLB cross-zone, and self-managed replication are charged.',
    },
  ],
  checklist: [
    'Does the cost sheet have a line for each edge that crosses a zone, a region, or the internet, with bytes per request?',
    'Does the design state which managed paths are free (ALB targets, RDS and MSK replication) and which are not (NLB cross-zone, self-managed replication)?',
    'Are large responses compressed, and are cacheable bytes served from a CDN?',
    'If zone affinity is on, does each zone have its own headroom?',
    'Do S3 and DynamoDB traffic use gateway endpoints with an endpoint policy?',
  ],
  glossary: [
    'inter-region-data-transfer',
    'origin-fetch',
    'egress-path-map',
    'transfer-multiplier',
    'zone-affinity',
    'topology-aware-routing',
    'traffic-distribution',
    'fetch-from-follower',
    'response-compression',
    'cdn-offload',
  ],
};
