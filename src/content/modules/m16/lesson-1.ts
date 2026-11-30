import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'az-id',
    term: 'AZ ID',
    definition:
      'A fixed identifier for one physical availability zone, for example `use1-az1`. It is the same in every account. The zone name, such as `us-east-1a`, can map to a different physical zone in each account.',
    aws: 'AZ ID (`use1-az1`)',
    gcp: 'Zone name (same in every project)',
    azure: 'Physical zone (logical zone numbers map per subscription)',
  },
  {
    id: 'zonal-resource',
    term: 'Zonal resource',
    definition:
      'A resource that lives in one availability zone and fails with it. Examples: an EC2 instance, an EBS volume, a subnet, a single-node cache, and an RDS Single-AZ instance.',
    aws: 'EC2 instance, EBS volume, subnet, NAT gateway',
    gcp: 'Compute Engine VM, zonal persistent disk',
    azure: 'Zonal VM, zonal managed disk',
  },
  {
    id: 'regional-service',
    term: 'Regional service',
    definition:
      'A service that the provider spreads over several zones of one region for you. It keeps working when one zone fails. Examples: S3 Standard, DynamoDB, SQS, and Lambda.',
    aws: 'S3 Standard, DynamoDB, SQS, Lambda',
    gcp: 'Cloud Storage regional bucket, Firestore, Pub/Sub',
    azure: 'Zone-redundant storage, Cosmos DB with zone redundancy',
  },
  {
    id: 'global-service',
    term: 'Global service',
    definition:
      'A service with one name space for all regions. Its data plane runs in many locations, but its control plane for changes often runs in one region.',
    aws: 'IAM, Route 53, CloudFront (changes go through `us-east-1`)',
    gcp: 'Cloud DNS, Cloud IAM',
    azure: 'Microsoft Entra ID, Azure DNS, Azure Front Door',
  },
  {
    id: 'control-plane',
    term: 'Control plane',
    definition:
      'The part of a service that creates, changes, and deletes resources, such as "launch an instance" or "update a DNS record". It can fail while the data plane continues to serve.',
  },
  {
    id: 'data-plane',
    term: 'Data plane',
    definition:
      'The part of a service that does the daily work of existing resources: it serves requests, answers DNS queries, and moves bytes. It is usually simpler and more available than the control plane.',
  },
  {
    id: 'failure-domain',
    term: 'Failure domain',
    definition:
      'A set of parts that fail together from one cause: a host, a rack, a zone, a region, a control plane, or an account.',
  },
  {
    id: 'zone-headroom',
    term: 'Zone headroom',
    definition:
      'Spare capacity in each zone, so that the other zones can serve peak load after one zone fails, with no scale-out. With N zones, each zone needs peak divided by (N − 1).',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd16-1-region-zones',
    title: 'One region, three isolated zones',
    cols: 3,
    rows: 2,
    groups: [
      { id: 'reg', label: 'Region us-east-1', col: 0, row: 0, w: 3, h: 2 },
      { id: 'za', label: 'AZ use1-az1', col: 0, row: 0, w: 1, h: 2 },
      { id: 'zb', label: 'AZ use1-az2', col: 1, row: 0, w: 1, h: 2 },
      { id: 'zc', label: 'AZ use1-az4', col: 2, row: 0, w: 1, h: 2 },
    ],
    nodes: [
      { id: 'a1', kind: 'datastore', label: 'Data center', sub: 'own power', col: 0, row: 0 },
      { id: 'a2', kind: 'datastore', label: 'Data center', sub: 'own cooling', col: 0, row: 1 },
      { id: 'b1', kind: 'datastore', label: 'Data center', sub: 'own power', col: 1, row: 0 },
      { id: 'b2', kind: 'datastore', label: 'Data center', sub: 'own network', col: 1, row: 1 },
      { id: 'c1', kind: 'datastore', label: 'Data center', sub: 'own power', col: 2, row: 0 },
      { id: 'c2', kind: 'datastore', label: 'Data center', sub: 'own cooling', col: 2, row: 1 },
    ],
    edges: [
      { id: 'ab', from: 'a1', to: 'b1', kind: 'link', label: '~1 ms RTT' },
      { id: 'bc', from: 'b1', to: 'c1', kind: 'link', label: '~1 ms RTT' },
      { id: 'ab2', from: 'a2', to: 'b2', kind: 'link' },
      { id: 'bc2', from: 'b2', to: 'c2', kind: 'link' },
    ],
  },
  {
    id: 'd16-1-az-mapping',
    title: 'AZ names map to physical zones per account',
    cols: 3,
    rows: 3,
    groups: [
      { id: 'acctA', label: 'Account A names', col: 0, row: 0, w: 1, h: 3 },
      { id: 'phys', label: 'Physical AZ IDs', col: 1, row: 0, w: 1, h: 3 },
      { id: 'acctB', label: 'Account B names', col: 2, row: 0, w: 1, h: 3 },
    ],
    nodes: [
      { id: 'a1a', kind: 'note', label: 'us-east-1a', col: 0, row: 0 },
      { id: 'a1b', kind: 'note', label: 'us-east-1b', col: 0, row: 1 },
      { id: 'a1c', kind: 'note', label: 'us-east-1c', col: 0, row: 2 },
      { id: 'z1', kind: 'service', label: 'use1-az1', sub: 'physical zone', col: 1, row: 0 },
      { id: 'z2', kind: 'service', label: 'use1-az2', sub: 'physical zone', col: 1, row: 1 },
      { id: 'z4', kind: 'service', label: 'use1-az4', sub: 'physical zone', col: 1, row: 2 },
      { id: 'b1a', kind: 'note', label: 'us-east-1a', col: 2, row: 0 },
      { id: 'b1b', kind: 'note', label: 'us-east-1b', col: 2, row: 1 },
      { id: 'b1c', kind: 'note', label: 'us-east-1c', col: 2, row: 2 },
    ],
    edges: [
      { id: 'ea', from: 'a1a', to: 'z1', kind: 'link' },
      { id: 'eb', from: 'a1b', to: 'z2', kind: 'link' },
      { id: 'ec', from: 'a1c', to: 'z4', kind: 'link' },
      { id: 'fa', from: 'b1a', to: 'z4', kind: 'link' },
      { id: 'fb', from: 'b1b', to: 'z1', kind: 'link' },
      { id: 'fc', from: 'b1c', to: 'z2', kind: 'link' },
    ],
    steps: [
      {
        caption: 'In account A, the name `us-east-1a` points to the physical zone `use1-az1`.',
        active: ['a1a', 'z1', 'ea'],
      },
      {
        caption: 'In account B, the same name `us-east-1a` points to `use1-az4`, a different building.',
        active: ['b1a', 'z4', 'fa'],
      },
      {
        caption: 'Two teams that both deploy "in `us-east-1a`" are in different zones. Their traffic crosses zones, and they do not share a failure domain.',
        active: ['a1a', 'b1a', 'z1', 'z4', 'ea', 'fa'],
        failed: ['fa'],
      },
      {
        caption: 'Use the AZ ID across accounts. `use1-az1` is the same physical zone for every account.',
        active: ['z1', 'ea', 'fb'],
      },
    ],
  },
  {
    id: 'd16-1-failure-domains',
    title: 'One single-zone dependency makes the service single-zone',
    cols: 3,
    rows: 3,
    groups: [
      { id: 'region', label: 'Region', col: 0, row: 0, w: 3, h: 3 },
      { id: 'az1', label: 'AZ 1', col: 0, row: 1, w: 1, h: 2 },
      { id: 'az2', label: 'AZ 2', col: 1, row: 1, w: 1, h: 2 },
      { id: 'az3', label: 'AZ 3', col: 2, row: 1, w: 1, h: 2 },
    ],
    nodes: [
      { id: 'alb', kind: 'balancer', label: 'ALB', sub: 'three zones', col: 1, row: 0 },
      { id: 'co1', kind: 'service', label: 'checkout', sub: '4 instances', col: 0, row: 1 },
      { id: 'co2', kind: 'service', label: 'checkout', sub: '4 instances', col: 1, row: 1 },
      { id: 'co3', kind: 'service', label: 'checkout', sub: '4 instances', col: 2, row: 1 },
      { id: 'seq', kind: 'datastore', label: 'order-number', sub: 'EC2 + EBS', col: 0, row: 2 },
    ],
    edges: [
      { id: 'l1', from: 'alb', to: 'co1', kind: 'sync' },
      { id: 'l2', from: 'alb', to: 'co2', kind: 'sync' },
      { id: 'l3', from: 'alb', to: 'co3', kind: 'sync' },
      { id: 's1', from: 'co1', to: 'seq', kind: 'sync' },
      { id: 's2', from: 'co2', to: 'seq', kind: 'sync', label: 'next number' },
      { id: 's3', from: 'co3', to: 'seq', kind: 'sync', label: 'next number', labelSide: 'b' },
    ],
    steps: [
      {
        caption: 'Normal state. The ALB spreads requests over three zones. Every checkout instance calls the order-number host for each order.',
        active: ['alb', 'co1', 'co2', 'co3', 'seq', 'l2', 's2'],
        packet: 's2',
      },
      {
        caption: 'AZ 1 loses power. The checkout instances and the order-number host in AZ 1 stop.',
        active: ['az1'],
        failed: ['co1', 'seq'],
      },
      {
        caption: 'The ALB health checks fail in AZ 1, so the ALB sends traffic only to AZ 2 and AZ 3 after about 30 seconds.',
        active: ['alb', 'co2', 'co3', 'l2', 'l3'],
        failed: ['co1', 'l1'],
      },
      {
        caption: 'Every order from AZ 2 and AZ 3 still needs the host in AZ 1. Each call ends in `connect ETIMEDOUT`, so checkout stays down.',
        active: ['co2', 'co3', 's2', 's3'],
        failed: ['seq', 's2', 's3'],
        packet: 's3',
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '16.1',
  title: 'Regions, zones, and failure domains',
  minutes: 22,
  objectives: [
    'Find a single-zone dependency in an architecture diagram or design note.',
    'Classify cloud resources as zonal, regional, or global, and state what each one loses in a zone outage.',
    'Calculate the instances per zone that keep full capacity after one zone fails, for 2 and 3 zones.',
  ],
  pretest: [
    {
      id: '16.1.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A checkout service runs 12 instances in three zones behind a load balancer. Each order calls an order-number service on one EC2 instance in zone A. Zone A loses power. What happens to checkout?',
      options: [
        {
          id: 'a',
          text: 'Checkout fails for every order until the order-number host is back or replaced.',
          correct: true,
          why: 'The 8 instances in zones B and C are healthy, but every order calls the host in zone A. The whole service is as available as that one host.',
        },
        {
          id: 'b',
          text: 'Checkout loses one third of its capacity and continues.',
          correct: false,
          why: 'This is true only when every hard dependency is multi-zone. A dependency on the order path in one zone stops all orders.',
        },
        {
          id: 'c',
          text: 'The load balancer moves the order-number host to zone B.',
          correct: false,
          why: 'A load balancer sends traffic to healthy targets. It cannot move an instance or its disk to another zone.',
        },
        {
          id: 'd',
          text: 'Nothing happens, because the region is still healthy.',
          correct: false,
          why: 'A region stays up in a zone event, but a resource that lives in the lost zone stops with it.',
        },
      ],
      explanation:
        'A service is as available as its least spread hard dependency. Count the zones of every dependency on the request path, not only the zones of the service.',
    },
    {
      id: '16.1.p2',
      type: 'choice',
      exercise: 'recall',
      prompt:
        'Team A and team B have separate AWS accounts. Both place a service "in `us-east-1a`" so that their calls stay in one zone. Is this correct?',
      options: [
        {
          id: 'a',
          text: 'No. The name can point to a different physical zone in each account. They must compare AZ IDs such as `use1-az1`.',
          correct: true,
          why: 'AWS maps zone names to physical zones per account in many regions. The AZ ID is the same physical zone in every account.',
        },
        {
          id: 'b',
          text: 'Yes. A zone name always means the same building.',
          correct: false,
          why: 'This mistake makes teams believe they share a zone. Their traffic then crosses zones, with more latency and a cross-zone transfer charge.',
        },
        {
          id: 'c',
          text: 'Yes, if both accounts are in the same organization.',
          correct: false,
          why: 'The organization does not change the name mapping. Each account still has its own mapping.',
        },
      ],
      explanation: 'Use AZ IDs for any placement that must match across accounts.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'The checkout service runs 12 instances in an Auto Scaling group across three zones in `us-east-1`, behind an Application Load Balancer. One zone has a power event at 09:14. The load balancer stops sending traffic to that zone in about 30 seconds.',
    },
    {
      kind: 'p',
      text: 'Checkout still fails for 47 minutes. The order-number generator is one EC2 instance with an EBS volume in the lost zone. Every order call to it fails:',
    },
    {
      kind: 'artifact',
      artifact: {
        title: 'checkout log, 09:15',
        language: 'log',
        lines: [
          '{"level":"error","time":"2026-11-30T09:15:02.114Z","msg":"order number request failed","route":"POST /api/checkout","err":"connect ETIMEDOUT 10.20.1.37:8443","attempt":3}',
          '{"level":"error","time":"2026-11-30T09:15:02.871Z","msg":"order number request failed","route":"POST /api/checkout","err":"connect ETIMEDOUT 10.20.1.37:8443","attempt":3}',
        ],
      },
    },
    {
      kind: 'p',
      text: 'The architecture diagram showed "multi-AZ" on the checkout box. Nobody counted the zones of its dependencies.',
    },
  ],
  segments: [
    {
      id: '16.1.s1',
      heading: 'Region, zone, data center',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:cloud-region|region}} is a geographic area, such as `us-east-1` in Virginia. AWS builds new regions with at least three {{term:availability-zone|availability zones}} (AZs). Each AZ is one or more data centers with separate power, cooling, and network links.',
        },
        {
          kind: 'p',
          text: 'The AZs of a region are within about 100 km of each other. A round trip between them takes single-digit milliseconds, often about 1 ms. A region is a separate copy of most services, so a fault in one region seldom reaches another.',
        },
        { kind: 'diagram', diagramId: 'd16-1-region-zones', caption: 'Each AZ fails alone. The links between AZs are fast enough for synchronous replication.' },
        {
          kind: 'ask',
          question: 'Why do providers place zones tens of kilometers apart, and not hundreds?',
          answer:
            'The distance must be large enough that one flood, fire, or power fault does not hit two zones. It must be small enough that a synchronous write to a second zone adds only about 1 ms. Hundreds of kilometers would make synchronous replication too slow.',
        },
      ],
    },
    {
      id: '16.1.s2',
      heading: 'Zonal, regional, and global resources',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:zonal-resource|zonal resource}} lives in one AZ and fails with it. A {{term:regional-service|regional service}} spreads over several AZs for you. A {{term:global-service|global service}} has one name space for all regions.',
        },
        {
          kind: 'table',
          head: ['Resource', 'Scope', 'Effect of one AZ loss', 'How to make it multi-AZ'],
          rows: [
            ['EC2 instance, EBS volume', 'Zonal', 'Stops; the volume is not reachable', 'Instances in each AZ; data in a replicated store'],
            ['Subnet (an address range in one AZ)', 'Zonal', 'Resources in it stop', 'One subnet per AZ'],
            ['RDS Single-AZ, single-node cache', 'Zonal', 'Stops until restored elsewhere', 'Multi-AZ deployment with a standby'],
            ['S3 Express One Zone, S3 One Zone-IA', 'Zonal', 'Data not available, can be lost', 'S3 Standard (3 or more AZs)'],
            ['S3 Standard, DynamoDB, SQS, Lambda', 'Regional', 'Continues; the provider shifts load', 'Already multi-AZ'],
            ['ALB, Auto Scaling group', 'Regional if you give several AZs', 'Serves from the other AZs', 'Select subnets in every AZ'],
            ['IAM, Route 53, CloudFront', 'Global', 'Data plane continues', 'Changes depend on `us-east-1`'],
          ],
        },
        {
          kind: 'p',
          text: 'A global service has a {{term:data-plane|data plane}} that answers requests in many places. Its {{term:control-plane|control plane}} accepts changes, and for IAM, Route 53, and CloudFront it runs in `us-east-1`. An outage there can block changes while lookups continue.',
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'A recovery plan that creates IAM roles or changes DNS records during an outage depends on a control plane. Prefer a plan that uses only data-plane actions, such as health-check failover that is already set up.',
        },
      ],
    },
    {
      id: '16.1.s3',
      heading: 'AZ name and AZ ID',
      blocks: [
        {
          kind: 'p',
          text: 'In many regions, AWS maps the name `us-east-1a` to a different physical AZ in each account. This spreads customers over the zones. The {{term:az-id|AZ ID}}, for example `use1-az1`, is the same physical zone in every account.',
        },
        { kind: 'diagram', diagramId: 'd16-1-az-mapping', caption: 'Step through: one name, two physical zones.' },
        {
          kind: 'p',
          text: 'Two accounts that must share a zone, or must spread over different zones, must use AZ IDs. S3 Express One Zone bucket names contain the AZ ID for this reason, for example `--use1-az4--x-s3`.',
        },
      ],
    },
    {
      id: '16.1.s4',
      heading: 'Failure domains and blast radius',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:failure-domain|failure domain}} is a set of parts that fail together: a host, a rack, an AZ, a region, a control plane, or an account. The {{term:blast-radius|blast radius}} of a failure is everything inside its domain.',
        },
        {
          kind: 'p',
          text: 'A design is as available as its least spread hard dependency. One {{term:single-point-of-failure|single point of failure}} in one zone, on the request path, makes the full service single-zone.',
        },
        { kind: 'diagram', diagramId: 'd16-1-failure-domains', caption: 'Step through the zone loss from the scenario.' },
        {
          kind: 'ask',
          question: 'The diagram labels the checkout service "multi-AZ". Why does the label not help?',
          answer:
            'The label describes one box. The request path has a second box, the order-number host, in one AZ. Availability comes from the path, so you must check the scope of every hard dependency on it.',
        },
      ],
    },
    {
      id: '16.1.s5',
      heading: 'Zone headroom',
      blocks: [
        {
          kind: 'p',
          text: 'With N zones and an even spread, one zone loss removes 1/N of the capacity. To keep full capacity with no scale-out, each zone needs peak ÷ (N − 1). This spare capacity is {{term:zone-headroom|zone headroom}}.',
        },
        {
          kind: 'table',
          head: ['Zones', 'Per zone (peak 12)', 'Total', 'Capacity after one loss'],
          rows: [
            ['2', '12', '24 (200% of peak)', '12 = peak'],
            ['3', '6', '18 (150% of peak)', '12 = peak'],
            ['3, no headroom', '4', '12 (100% of peak)', '8 = 67% of peak'],
          ],
        },
        {
          kind: 'p',
          text: 'Scale-out after a zone loss can fail. Many customers launch instances in the remaining zones at the same time, and one instance type can run out. Keep the headroom before the event.',
        },
        {
          kind: 'ask',
          question: 'Why do three zones cost less than two zones for the same guarantee?',
          answer:
            'With two zones, one loss removes half of the capacity, so each zone must carry the full peak. With three zones, one loss removes one third, so each zone carries half of the peak. The total is 150% instead of 200%.',
        },
      ],
    },
  ],
  worked: {
    title: 'Choose the zone count for an API',
    problem: [
      {
        kind: 'p',
        text: 'An API needs 12 instances at peak. Choose 2 or 3 AZs. Calculate the instances that keep full capacity after one zone loss with no scale-out. The API calls an RDS for PostgreSQL database and a Redis cache.',
      },
    ],
    steps: [
      { text: 'State the rule: instances per zone = peak ÷ (N − 1), where N is the zone count.', fade: 0 },
      { text: 'Two zones: 12 ÷ 1 = 12 per zone, 24 instances in total.', fade: 0 },
      { text: 'Three zones: 12 ÷ 2 = 6 per zone, 18 instances in total.', fade: 1 },
      { text: 'Compare: three zones need 6 fewer instances, which is 25% less than two zones for the same guarantee.', fade: 0 },
      {
        text: 'Check the other hard dependencies on the path. The database needs a Multi-AZ deployment. The cache needs a replica in a second AZ with automatic failover.',
        fade: 1,
      },
      {
        text: 'Write the decision: three AZs with 6 instances each. Rejected: two AZs, because it needs 24 instances and leaves no spare zone during maintenance.',
        fade: 2,
      },
    ],
    result:
      'Three AZs with 6 instances each keep 12 instances after one zone loss. The design is multi-AZ only after the database and the cache are multi-AZ too.',
  },
  failureModes: [
    {
      title: 'Hidden single-zone dependency',
      symptom: 'Errors stay high after the load balancer removes the failed zone.',
      signals:
        'The ALB healthy host count for the lost zone drops to 0, but the 5xx rate does not fall. Service logs show `connect ETIMEDOUT` to one private IP address, for example `10.20.1.37:8443`.',
      fix: 'Make the dependency multi-AZ or regional. For example, use a database sequence or a DynamoDB counter instead of one EC2 instance. Add the scope of each dependency to the architecture review.',
    },
    {
      title: 'No capacity in the remaining zones',
      symptom: 'The Auto Scaling group stays below its desired count during a zone event.',
      signals:
        'Auto Scaling activity: `InsufficientInstanceCapacity: We currently do not have sufficient m6i.large capacity in the Availability Zone you requested (us-east-1b).` The in-service count stays flat.',
      fix: 'Keep zone headroom before the event. Allow several instance types in the group, and spread over all AZs that the region offers.',
    },
    {
      title: 'Zone alignment by name across accounts',
      symptom: 'A consumer and its provider in two accounts are "both in `us-east-1a`", but latency is higher than in one account.',
      signals:
        'The cross-zone data transfer line on the bill grows with the traffic between the two services. Each call adds about 1 ms of round trip.',
      fix: 'Map the placement with AZ IDs such as `use1-az4`, not with zone names. Check the mapping in each account with `aws ec2 describe-availability-zones`.',
    },
  ],
  drill: {
    id: '16.1.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt:
      'An agent wrote this design note for the checkout service. The requirement: checkout must keep working, with no data loss, when one AZ fails. Mark each line that breaks the requirement.',
    artifact: {
      title: 'docs/checkout-architecture.md (agent output)',
      language: 'markdown',
      lines: [
        '# Checkout service architecture (rev 3)',
        '',
        '## Request path',
        '- DNS `api.shop.example` -> ALB `checkout-alb` in subnets of us-east-1a, 1b, 1c.',
        '- `checkout-api`: ECS on Fargate, 9 tasks, spread over the 3 AZs.',
        '- `orders-db`: RDS for PostgreSQL 16, db.r6g.xlarge, Multi-AZ deployment (standby in a second AZ).',
        '- `sessions`: ElastiCache for Redis, 1 primary + 1 replica in two AZs, automatic failover on.',
        '- `slot-scheduler`: one EC2 instance (m6i.large) in us-east-1a with a 100 GiB gp3 EBS volume.',
        '  checkout-api calls it synchronously on POST /orders to reserve a delivery slot.',
        '',
        '## Uploads (invoice PDFs from business customers)',
        '- Customers upload to the S3 Express One Zone bucket `uploads-stage--use1-az4--x-s3` (fast writes).',
        '- A worker scans each file and then copies it to the archive bucket (S3 Standard).',
        '- The staging object is the only copy until the scan ends (scan backlog p99: 4 h).',
        '',
        '## Capacity',
        '- Peak load needs 6 tasks. 9 tasks in 3 AZs keep 6 tasks after one AZ loss.',
      ],
    },
    defects: [
      {
        lines: [8, 9],
        title: 'A single-zone dependency on the order path',
        why: 'The slot scheduler is one instance with one EBS volume in one AZ. Every order calls it synchronously, so a loss of us-east-1a stops all orders, even with 6 healthy tasks.',
        fix: 'Move the slot state to the Multi-AZ database or to DynamoDB, and run the scheduler logic in the stateless tasks. If it must stay a separate service, run it in every AZ with shared multi-AZ state.',
      },
      {
        lines: [12, 14],
        title: 'The only copy of customer files is in one zone',
        why: 'S3 Express One Zone keeps data in one AZ. For up to 4 hours the staging object is the only copy, so a zone loss makes customer files unavailable or lost. This breaks the "no data loss" requirement.',
        fix: 'Upload to an S3 Standard bucket, which keeps data in 3 or more AZs. Use Express One Zone only for data that you can recreate from another copy.',
      },
    ],
    decoys: [
      {
        lines: [6],
        why: 'An RDS Multi-AZ deployment keeps a synchronous standby in a second AZ. It fails over in about 1 to 2 minutes. This is correct for the requirement.',
      },
      {
        lines: [17],
        why: '9 tasks in 3 AZs are 3 tasks per AZ. After one AZ loss, 6 tasks remain, which is the peak. The headroom rule peak ÷ (N − 1) gives 3 per AZ.',
      },
    ],
    explanation:
      'Count the zones of every dependency, not only of the service. Two parts of this design live in one zone: a synchronous dependency on the order path and the only copy of customer data. The database, the cache, and the capacity numbers are correct.',
  },
  retrieval: [
    {
      id: '16.1.r1',
      type: 'match',
      exercise: 'label',
      proofs: ['a'],
      diagramId: 'd16-1-failure-domains',
      prompt: 'Zone 1 fails. Match each resource to what happens to it.',
      pairs: [
        { id: 'a', left: 'EBS volume in AZ 1', right: 'Not reachable until AZ 1 recovers or you restore a snapshot in another AZ' },
        { id: 'b', left: 'S3 Standard bucket', right: 'Keeps serving, because the data is in 3 or more AZs' },
        { id: 'c', left: 'RDS Multi-AZ primary in AZ 1', right: 'Fails over to the standby in about 1 to 2 minutes' },
        { id: 'd', left: 'IAM roles', right: 'Keep working, because IAM is global and its data plane is spread' },
        { id: 'e', left: 'ALB with subnets in three AZs', right: 'Stops sending traffic to AZ 1 targets after health checks fail' },
      ],
      explanation:
        'Zonal resources stop with their zone. Regional services continue. A Multi-AZ database has a short failover gap. A global service keeps its data plane, but its changes depend on one region.',
    },
    {
      id: '16.1.r2',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'A service needs 30 instances at peak. It runs in 3 AZs with an even spread. How many instances in total must run so that peak capacity survives one AZ loss with no scale-out?',
      unit: 'instances',
      answer: 45,
      tolerance: { kind: 'abs', value: 0 },
      steps: [
        'Rule: instances per zone = peak ÷ (N − 1) = 30 ÷ 2 = 15.',
        'Total: 15 × 3 = 45 instances.',
        'Check: after one AZ loss, 2 × 15 = 30 instances remain, which is the peak.',
      ],
      explanation:
        'Three zones need 150% of peak. Two zones would need 200%, which is 60 instances.',
    },
    {
      id: '16.1.r3',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c', 'd'],
      justify: true,
      prompt:
        'A team must run a stateless API that needs 20 instances at peak, with full capacity after one zone loss and no scale-out. The region has 3 AZs. The agent proposes 2 AZs "to keep it simple". What do you select?',
      options: [
        {
          id: 'a',
          text: '3 AZs with 10 instances each (30 total).',
          correct: true,
          why: 'After one zone loss, 2 × 10 = 20 instances remain, which is the peak. This meets the guarantee with 10 fewer instances than 2 AZs.',
        },
        {
          id: 'b',
          text: '2 AZs with 20 instances each (40 total).',
          correct: false,
          why: 'It meets the guarantee but needs 10 more instances, and during a zone loss the service has no second spare zone.',
        },
        {
          id: 'c',
          text: '2 AZs with 10 instances each, and scale out after a zone loss.',
          correct: false,
          why: 'After a zone loss, many customers launch in the remaining zones at once. The scale-out can fail with `InsufficientInstanceCapacity`, and the service runs at half capacity.',
        },
        {
          id: 'd',
          text: '3 AZs with 7 instances each (21 total), so that the service has one spare instance.',
          correct: false,
          why: 'This sizes for normal load, not for a zone loss. After one zone loss, 2 × 7 = 14 instances remain, which is 70% of peak.',
        },
      ],
      explanation:
        'Use every zone that the region offers, and size each zone at peak ÷ (N − 1). With 3 zones, the total is 150% of peak. With 2 zones, it is 200% of peak.',
    },
    {
      id: '16.1.r4',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'A service runs 4 instances in each of 3 AZs. Its peak needs 11 instances. One AZ fails, and the scale-out gets no new instances. What happens at peak?',
      options: [
        {
          id: 'a',
          text: '8 instances serve a load that needs 11, so about 27% of the peak load cannot be served.',
          correct: true,
          why: '8 ÷ 11 = 73% of the needed capacity. Queues grow, latency rises, and requests start to time out or get rejected.',
        },
        {
          id: 'b',
          text: 'The service keeps full capacity, because 12 is more than 11.',
          correct: false,
          why: 'The 12 instances count only before the loss. After one AZ loss, 8 remain.',
        },
        {
          id: 'c',
          text: 'The load balancer queues the extra requests until new instances start.',
          correct: false,
          why: 'An ALB does not queue requests for later. Overloaded targets respond slowly or with errors.',
        },
      ],
      explanation:
        'With 3 zones, peak 11 needs ceil(11 ÷ 2) = 6 instances per zone. The design has 4, so it does not survive a zone loss at peak.',
    },
    {
      id: '16.1.r5',
      type: 'defect',
      exercise: 'review',
      proofs: ['b'],
      prompt:
        'Review this agent design note against the requirement "survive one AZ loss with full capacity and no data loss". Mark each defect, or approve.',
      artifact: {
        title: 'docs/payments-ha.md (agent output)',
        language: 'markdown',
        lines: [
          '# payments-api availability',
          '- ALB `payments-alb` with subnets in use1-az1, use1-az2, use1-az4.',
          '- Auto Scaling group: 3 AZs, min 9, max 18. Peak needs 6 instances.',
          '- Database: Aurora PostgreSQL, writer in use1-az1, reader in use1-az2.',
          '- Idempotency keys: DynamoDB table `payments-idem` (on-demand).',
          '- Outbound webhooks: SQS standard queue `payment-events`.',
          '- One NAT gateway in each AZ. Each private subnet routes to the NAT in its own AZ.',
          '- No scale-out is needed during a zone loss: 6 instances remain.',
        ],
      },
      defects: [],
      explanation:
        'Approve. Every dependency is multi-AZ or regional. Line 3: 9 instances in 3 AZs leave 6, which is the peak. Line 4: Aurora stores data in 3 AZs and promotes the reader in another AZ on failover. Lines 5 and 6: DynamoDB and SQS are regional. Line 7 looks like extra cost, but one NAT per AZ is correct: a single NAT gateway would be a zonal dependency for all egress.',
    },
    {
      id: '16.1.r6',
      type: 'choice',
      exercise: 'recall',
      proofs: ['a'],
      prompt: 'During a large outage in `us-east-1`, which action is most likely to fail for a workload that runs in `eu-west-1`?',
      options: [
        {
          id: 'a',
          text: 'Create a new IAM role for the recovery.',
          correct: true,
          why: 'The IAM control plane runs in `us-east-1`. Changes can fail, while existing roles keep working through the data plane.',
        },
        {
          id: 'b',
          text: 'Read objects from an S3 bucket in `eu-west-1`.',
          correct: false,
          why: 'S3 is a regional service. A bucket in `eu-west-1` does not depend on `us-east-1` for reads.',
        },
        {
          id: 'c',
          text: 'Resolve an existing Route 53 record.',
          correct: false,
          why: 'DNS answers come from the Route 53 data plane, which is global. Changes to records use the control plane.',
        },
        {
          id: 'd',
          text: 'Use an existing IAM role in a running service.',
          correct: false,
          why: 'Existing credentials and policy checks use the data plane. They do not need the IAM control plane.',
        },
      ],
      explanation:
        'Plan recovery with data-plane actions. A runbook that creates IAM resources or edits DNS records during an outage depends on a control plane that can be down.',
    },
  ],
  checklist: [
    'Every hard dependency on the request path is multi-AZ or regional, not only the service itself.',
    'No resource keeps the only copy of data, or a critical function, in a "One Zone" class or on one instance.',
    'The design has capacity for peak after one zone loss, with no scale-out: peak ÷ (N − 1) per zone.',
    'Placements that must match across accounts use AZ IDs, not AZ names.',
    'The recovery plan lists the control-plane actions it needs during an outage, and prefers data-plane actions.',
  ],
  glossary: ['az-id', 'zonal-resource', 'regional-service', 'global-service', 'control-plane', 'data-plane', 'failure-domain', 'zone-headroom'],
};
