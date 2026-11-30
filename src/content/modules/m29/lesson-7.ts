import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'multi-region',
    term: 'Multi-Region',
    definition:
      'A design that runs a system in two or more cloud Regions. It survives a Region failure, serves distant users with lower latency, or meets data-residency rules.',
  },
  {
    id: 'active-passive',
    term: 'Active-passive',
    definition:
      'A topology where one Region serves all traffic and a second Region waits as a standby. A failover moves traffic and writes to the standby.',
  },
  {
    id: 'write-region',
    term: 'Write Region',
    definition:
      'The one Region that accepts writes when the store has a single primary. Other Regions hold asynchronous replicas and forward writes to it.',
  },
  {
    id: 'failover-time',
    term: 'Failover time',
    definition:
      'The time from the start of a failure to traffic served by the standby: detection + decision + database promotion + DNS or routing change + reconnect and warm-up.',
  },
  {
    id: 'failover-detection-time',
    term: 'Detection time (failover)',
    definition:
      'The time until the system declares a target unhealthy: health-check interval × failure threshold. Route 53 at 30 s and threshold 3 gives 90 s.',
  },
  {
    id: 'route53-health-check',
    term: 'Route 53 health check',
    definition:
      'A check that Route 53 runs from several locations against an endpoint, every 30 s (standard) or 10 s (fast). Its status changes DNS answers with no control-plane call.',
    aws: 'Amazon Route 53 health check',
    gcp: 'Cloud DNS routing policy health checks',
    azure: 'Azure Traffic Manager endpoint monitoring',
  },
  {
    id: 'health-check-failure-threshold',
    term: 'Failure threshold (health check)',
    definition:
      'The number of failed checks in a row before an endpoint is unhealthy. Route 53 allows 1 to 10, with a default of 3. A high value slows detection.',
  },
  {
    id: 'failover-routing',
    term: 'Failover routing',
    definition:
      'A DNS policy with a primary and a secondary record. DNS answers with the primary while its health check passes, and with the secondary when it fails.',
    aws: 'Route 53 failover routing policy',
  },
  {
    id: 'anycast',
    term: 'Anycast',
    definition:
      'One IP address announced from many locations. The network sends each client to a near location, and traffic can move between Regions with no DNS change.',
  },
  {
    id: 'global-accelerator',
    term: 'Global Accelerator',
    definition:
      'An AWS service that gives static anycast IP addresses in front of endpoints in several Regions. It moves traffic on endpoint health with no DNS change, so client DNS caches do not delay a failover.',
    aws: 'AWS Global Accelerator',
    gcp: 'Global external Application Load Balancer',
    azure: 'Azure Front Door',
  },
  {
    id: 'global-writer-endpoint',
    term: 'Global writer endpoint',
    definition:
      'A DNS name of an Aurora Global Database that always points to the current primary cluster. After a switchover or failover, it follows the new primary.',
  },
  {
    id: 'failback',
    term: 'Failback',
    definition:
      'The move back to the original Region after a failover. It needs the old primary fenced and resynchronized, and is usually a planned switchover.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd29-7-topologies',
    title: 'Three Region topologies',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'n0', kind: 'note', label: 'active-passive', col: 0, row: 0 },
      { id: 'a0', kind: 'datastore', label: 'us-east-1', sub: 'all writes', col: 1, row: 0 },
      { id: 'b0', kind: 'datastore', label: 'us-west-2', sub: 'standby replica', col: 3, row: 0 },
      { id: 'n1', kind: 'note', label: 'home Region', col: 0, row: 1 },
      { id: 'a1', kind: 'datastore', label: 'us-east-1', sub: 'writes users A-M', col: 1, row: 1 },
      { id: 'b1', kind: 'datastore', label: 'us-west-2', sub: 'writes users N-Z', col: 3, row: 1 },
      { id: 'n2', kind: 'note', label: 'multi-writer', col: 0, row: 2 },
      { id: 'a2', kind: 'datastore', label: 'us-east-1', sub: 'writes any key', col: 1, row: 2 },
      { id: 'b2', kind: 'datastore', label: 'us-west-2', sub: 'writes any key', col: 3, row: 2 },
    ],
    edges: [
      { id: 'r0', from: 'a0', to: 'b0', kind: 'link', label: 'async repl' },
      { id: 'r1', from: 'a1', to: 'b1', kind: 'link', label: 'async both ways' },
      { id: 'r2', from: 'a2', to: 'b2', kind: 'link', label: 'LWW conflicts' },
    ],
    steps: [
      { caption: 'Active-passive: one Region takes all traffic and writes. The standby replica gets writes asynchronously.', active: ['n0', 'a0', 'b0', 'r0'] },
      { caption: 'Active-active with home Regions: each user writes only in one Region. There are no write conflicts if routing enforces it.', active: ['n1', 'a1', 'b1', 'r1'] },
      { caption: 'Active-active with writes in both Regions for any key: two writes to one key can conflict, and last-writer-wins drops one.', active: ['n2', 'a2', 'b2', 'r2'], failed: ['r2'] },
    ],
  },
  {
    id: 'd29-7-failover-timeline',
    title: 'Failover time adds up',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 't1', kind: 'note', label: 'detect 90 s', sub: '30 s x 3', col: 0, row: 0 },
      { id: 't2', kind: 'note', label: 'promote 60 s', sub: 'Aurora failover', col: 1, row: 0 },
      { id: 't3', kind: 'note', label: 'DNS 60 s', sub: 'alias TTL', col: 2, row: 0 },
      { id: 't4', kind: 'note', label: 'reconnect 30 s', sub: 'pools, warm-up', col: 3, row: 0 },
      { id: 'tt', kind: 'note', label: 'total 4 min', sub: 'RTO 5 min', col: 3, row: 1 },
    ],
    edges: [
      { id: 'e1', from: 't1', to: 't2', kind: 'link' },
      { id: 'e2', from: 't2', to: 't3', kind: 'link' },
      { id: 'e3', from: 't3', to: 't4', kind: 'link' },
      { id: 'e4', from: 't4', to: 'tt', kind: 'link' },
    ],
    steps: [
      { caption: 'Detection: Route 53 checks every 30 s and needs 3 failures in a row. The decision is automated, so it adds 0 s.', active: ['t1'] },
      { caption: 'Promotion: Aurora Global Database failover makes the secondary the primary. The last test measured about 60 s.', active: ['t2', 'e1'] },
      { caption: 'DNS: Route 53 now answers with the secondary. Resolvers keep the old answer for up to the 60 s alias TTL.', active: ['t3', 'e2'] },
      { caption: 'Reconnect: services open new database connections and warm caches. The total is about 4 minutes, inside the RTO.', active: ['t4', 'tt', 'e3', 'e4'] },
    ],
  },
  {
    id: 'd29-7-static-stability',
    title: 'Static stability across Regions',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'alba', kind: 'balancer', label: 'ALB use1', col: 0, row: 0 },
      { id: 'dba', kind: 'datastore', label: 'Aurora use1', sub: 'old primary', col: 0, row: 1 },
      { id: 'r53', kind: 'balancer', label: 'Route 53', sub: 'health checks', col: 1, row: 0 },
      { id: 'op', kind: 'note', label: 'console edit', sub: 'control plane', col: 1, row: 1 },
      { id: 'albb', kind: 'balancer', label: 'ALB usw2', col: 2, row: 0 },
      { id: 'fleet', kind: 'service', label: 'api fleet', sub: '24 of 24 ready', col: 3, row: 0 },
      { id: 'dbb', kind: 'datastore', label: 'Aurora usw2', sub: 'promoted', col: 2, row: 1 },
    ],
    edges: [
      { id: 'to-a', from: 'r53', to: 'alba', kind: 'sync' },
      { id: 'to-b', from: 'r53', to: 'albb', kind: 'sync', label: 'check flips' },
      { id: 'b-f', from: 'albb', to: 'fleet', kind: 'sync' },
      { id: 'f-db', from: 'fleet', to: 'dbb', kind: 'sync' },
      { id: 'edit', from: 'op', to: 'r53', kind: 'sync', label: 'edit record' },
    ],
    groups: [
      { id: 'ga', label: 'us-east-1', col: 0, row: 0, w: 1, h: 2 },
      { id: 'gb', label: 'us-west-2', col: 2, row: 0, w: 2, h: 2 },
    ],
    failures: ['alba', 'dba', 'edit'],
  },
];

export const lesson: Lesson = {
  id: '29.7',
  title: 'Multi-region topologies and failover',
  minutes: 25,
  objectives: [
    'Select active-passive or active-active for a stated RPO, RTO, and write pattern, and calculate failover time from DNS TTL.',
    'Predict which acknowledged writes a regional failover loses with asynchronous cross-Region replication.',
    'Find a failover step that needs a control plane, or capacity that the standby Region does not have.',
  ],
  pretest: [
    {
      id: '29.7.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'us-east-1 fails. You run an unplanned Aurora Global Database failover to us-west-2. Replication lag was 0.8 s. Which writes are lost?',
      options: [
        {
          id: 'a',
          text: 'Writes that the old primary acknowledged in its last 0.8 s or so, because they had not reached us-west-2.',
          correct: true,
          why: 'Cross-Region replication is asynchronous. The client got a commit for writes that only the failed Region holds.',
        },
        {
          id: 'b',
          text: 'None, because Aurora Global Database replicates every write before the commit.',
          correct: false,
          why: 'That would add an inter-Region round trip to every commit. Aurora Global Database commits in the primary Region and replicates after.',
        },
        {
          id: 'c',
          text: 'Only writes that were not yet committed.',
          correct: false,
          why: 'Uncommitted writes are never kept. The problem is the committed writes that had not replicated.',
        },
        {
          id: 'd',
          text: 'All writes since the last snapshot.',
          correct: false,
          why: 'The secondary gets a continuous stream of changes, not snapshots. The loss is bounded by the lag.',
        },
      ],
      explanation:
        'With asynchronous replication, an unplanned failover loses the acknowledged writes in the replication lag. RPO 0 needs synchronous replication.',
    },
    {
      id: '29.7.p2',
      type: 'choice',
      exercise: 'estimate',
      prompt: 'A Route 53 health check runs every 30 s with a failure threshold of 3. How long does detection take after the endpoint dies?',
      options: [
        {
          id: 'a',
          text: 'About 90 s.',
          correct: true,
          why: 'Detection time = interval × failure threshold = 30 × 3 = 90 s.',
        },
        {
          id: 'b',
          text: 'About 30 s.',
          correct: false,
          why: 'One failed check is not enough. The check must fail 3 times in a row.',
        },
        {
          id: 'c',
          text: 'About 3 s.',
          correct: false,
          why: 'The threshold counts checks, not seconds.',
        },
        {
          id: 'd',
          text: 'About 10 s.',
          correct: false,
          why: '10 s is the fast interval, which costs extra. With it and threshold 3, detection is 30 s.',
        },
      ],
      explanation: 'Detection is the first part of failover time. Interval and threshold set it.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: '`bookings` runs in us-east-1 with a standby in us-west-2 and Aurora Global Database. The targets are RTO 5 minutes and RPO 1 minute.',
    },
    {
      kind: 'p',
      text: 'In a Region failover test, the failover took 22 minutes. The health check needed 10 failures at 30 s. The failover records were CNAME records with a 300 s TTL. The standby Auto Scaling group had 2 instances, and the scale-out to 24 took 9 minutes.',
    },
  ],
  segments: [
    {
      id: '29.7.s1',
      heading: 'Why multi-Region, and what it costs',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:multi-region}} design protects against a Region failure, gives lower latency to distant users, and can meet data-residency rules. It costs a second Region of capacity, cross-Region data transfer, and more operations.',
        },
        {
          kind: 'p',
          text: 'Transfer between two US Regions costs about $0.02 per GB. Replicating 500 GB of changes per day costs about $10 per day. The DR strategy (26.9) sets how much runs in the second Region; the topology sets how traffic and writes flow.',
        },
        { kind: 'diagram', diagramId: 'd29-7-topologies', caption: 'Step through: {{term:active-passive}}, {{term:active-active}} with home Regions, and multi-writer.' },
      ],
    },
    {
      id: '29.7.s2',
      heading: 'The write pattern decides',
      blocks: [
        {
          kind: 'table',
          head: ['Write pattern', 'Loss at unplanned failover', 'Write latency', 'Conflicts'],
          rows: [
            ['One {{term:write-region}}', 'Writes in the replication lag', 'Local', 'None'],
            ['{{term:home-region|Home Region}} per key', 'Writes in the lag, for keys of the failed Region', 'Local, if routing sends users home', 'None, if routing enforces it'],
            ['Writes in both Regions, eventual', 'Writes in the lag', 'Local', 'Last-writer-wins drops writes (19.7)'],
            ['Writes in both Regions, strong', 'None', 'At least one inter-Region round trip, such as 60 to 70 ms between us-east-1 and us-west-2', 'None'],
          ],
        },
        {
          kind: 'p',
          text: 'DynamoDB global tables use last-writer-wins in the default mode. Their {{term:multi-region-strong-consistency|strong mode}} needs three Regions: three replicas, or two replicas and a witness. The strong mode adds the round trip to each write.',
        },
        {
          kind: 'ask',
          question: 'A ledger needs RPO 0. Can active-passive with Aurora Global Database give it?',
          answer:
            'No. Replication to the second Region is asynchronous, so an unplanned failover can lose the writes in the lag. RPO 0 needs synchronous replication: across zones in one Region, or a strongly consistent multi-Region store with its write latency.',
        },
      ],
    },
    {
      id: '29.7.s3',
      heading: 'Failover time',
      blocks: [
        {
          kind: 'p',
          text: '{{term:failover-time|Failover time}} = detection + decision + database promotion + DNS + reconnect and warm-up. {{term:failover-detection-time|Detection time}} is the interval × the {{term:health-check-failure-threshold|failure threshold}} of the {{term:route53-health-check}}.',
        },
        { kind: 'diagram', diagramId: 'd29-7-failover-timeline', caption: 'Step through the parts. A manual decision would add about 10 minutes.' },
        {
          kind: 'p',
          text: 'With {{term:failover-routing}}, Route 53 answers with the secondary when the primary check fails. An alias record to a load balancer has a 60 s TTL. An {{term:anycast}} entry, such as {{term:global-accelerator}}, moves traffic with no DNS wait.',
        },
        {
          kind: 'notice',
          level: 'note',
          text: 'Some parts can overlap. Route 53 can answer with the secondary while the database promotion still runs. The sum of all parts is a safe upper bound for the RTO check.',
        },
      ],
    },
    {
      id: '29.7.s4',
      heading: 'Static stability across Regions',
      blocks: [
        {
          kind: 'p',
          text: 'The standby must already have the capacity it needs, or the RTO must include the scale-out time. During a Region failure, every Region may scale out at once, so capacity can be short.',
        },
        {
          kind: 'p',
          text: 'Use data-plane actions only: health checks or {{term:arc-routing-control|ARC routing controls}}. A record edit uses the Route 53 control plane in us-east-1, which can be impaired in the event you fail away from (26.8).',
        },
        { kind: 'diagram', diagramId: 'd29-7-static-stability', caption: 'The health check flips traffic. The console edit depends on the failed control plane.' },
        {
          kind: 'p',
          text: 'In {{term:aurora-global-database}}, a {{term:switchover}} is for planned moves and loses no data. A failover is for an outage and can lose writes in the lag. The {{term:global-writer-endpoint}} follows the new primary. Fence the old primary before {{term:failback}} (19.8).',
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'The parameter `rds.global_db_rpo` ({{term:managed-rpo}}) can bound the lag: the primary pauses commits when no secondary is close enough. The minimum is 20 s, so it limits the loss but never makes it zero.',
        },
      ],
    },
  ],
  worked: {
    title: 'Calculate two failover times and select topologies',
    problem: [
      {
        kind: 'p',
        text: 'Target: RTO 5 minutes, RPO 1 minute. Config A: check 30 s × 3, automated decision, alias records, warm standby at full size. Config B (the agent): check 30 s × 10, CNAME TTL 300 s, standby at 2 of 24 instances.',
      },
    ],
    steps: [
      {
        text: 'Config A detection: 30 s × 3 = 90 s. The decision is automated: 0 s. A manual decision adds about 10 minutes.',
        fade: 1,
      },
      { text: 'Aurora Global Database failover: about 60 s, as measured in the last test.', fade: 0 },
      { text: 'DNS: the alias TTL is 60 s.', fade: 0 },
      {
        text: 'Reconnect and warm-up: 30 s. Total ≈ 90 + 60 + 60 + 30 = 240 s ≈ 4 minutes, inside the 5-minute RTO.',
        fade: 0,
      },
      {
        text: 'Config B: 30 × 10 = 300 s, + 60 s promotion, + 300 s TTL, + 9 minutes of scale-out ≈ 20 minutes. It misses the RTO four times over.',
        fade: 1,
      },
      {
        text: 'RPO: replication lag p99 is 0.8 s, so about 1 s of acknowledged writes can be lost. RPO 1 minute is met.',
        fade: 0,
      },
      {
        text: 'Topologies: `bookings` active-passive warm standby. User profiles active-active with home-Region writes. The payment ledger (RPO 0) stays in one write Region with synchronous replication across zones.',
        fade: 2,
      },
    ],
    result:
      'Config A meets RTO and RPO. Config B fails on detection, TTL, and standby capacity. Each workload gets the topology that its write pattern and RPO allow.',
  },
  failureModes: [
    {
      title: 'Slow traffic drain after the DNS change',
      symptom: 'After the switch, 15% of requests still reach the old Region for more than 10 minutes.',
      signals:
        'ALB `RequestCount` in us-east-1 decays slowly over 10+ minutes. Clients hold long-lived keep-alive connections (04.4), and some resolvers keep old answers past the TTL.',
      fix: 'Lower the TTL in advance, close idle connections on the old side, or use an anycast entry such as Global Accelerator.',
    },
    {
      title: 'The standby is under capacity',
      symptom: 'The standby Region fails requests for 9 minutes after the switch.',
      signals:
        '503 responses and CPU at 100% in us-west-2. Auto Scaling activity history shows the first scale-out at the failover time, with `Launching a new EC2 instance` events for 9 minutes.',
      fix: 'A warm standby sized for the full load, or a scale-out time that is inside the RTO and tested.',
    },
    {
      title: 'Two Regions accept writes after failback',
      symptom: 'Some bookings have duplicate IDs after the old Region returns.',
      signals:
        'Duplicate `booking_id` values with commit times in both Regions. The team used detach and promote, not the managed failover. The old primary came back as a separate writable cluster, and a service wrote to its cluster endpoint directly.',
      fix: 'Fence the old primary, write only through the global writer endpoint, and block writes in the old Region before failback.',
    },
  ],
  drill: {
    id: '29.7.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'd'],
    prompt:
      'Review the agent DR design for `bookings`: the note, the Terraform, and the runbook. Mark the defects that break the RTO or the RPO claim.',
    artifact: {
      title: 'design/bookings-dr.md, infra/dr.tf, runbooks/region-failover.md',
      language: 'hcl',
      lines: [
        '# bookings DR (agent note): RTO 5 minutes, RPO 0',
        '# Aurora Global Database copies every write to us-west-2, so no write is lost.',
        '',
        'resource "aws_route53_health_check" "use1" {',
        '  fqdn              = "api-use1.bookings.example.com"',
        '  type              = "HTTPS"',
        '  resource_path     = "/healthz"',
        '  request_interval  = 30',
        '  failure_threshold = 10',
        '}',
        'resource "aws_route53_record" "api_primary" {',
        '  zone_id         = var.zone_id',
        '  name            = "api.bookings.example.com"',
        '  type            = "CNAME"',
        '  ttl             = 300',
        '  records         = [aws_lb.use1.dns_name]',
        '  set_identifier  = "primary"',
        '  health_check_id = aws_route53_health_check.use1.id',
        '  failover_routing_policy { type = "PRIMARY" }',
        '}',
        '# api_secondary: same shape, records = [aws_lb.usw2.dns_name], type = "SECONDARY"',
        'resource "aws_autoscaling_group" "api_usw2" {',
        '  provider         = aws.usw2',
        '  min_size         = 2',
        '  max_size         = 30',
        '  desired_capacity = 2',
        '}',
        'resource "aws_rds_cluster" "usw2" {',
        '  provider                  = aws.usw2',
        '  cluster_identifier        = "bookings-usw2"',
        '  engine                    = "aurora-postgresql"',
        '  engine_version            = "16.4"',
        '  global_cluster_identifier = aws_rds_global_cluster.bookings.id',
        '}',
        '',
        '# runbooks/region-failover.md',
        '1. A canary in us-west-2 fails 3 checks in a row and starts this runbook as automation.',
        '2. aws rds failover-global-cluster --global-cluster-identifier bookings-global \\',
        '     --target-db-cluster-identifier <usw2 cluster ARN> --allow-data-loss',
        '3. Raise desired capacity of api_usw2 to 24.',
        '4. Watch 5xx in us-west-2 until it is below 0.5%.',
      ],
    },
    defects: [
      {
        lines: [9, 14, 15],
        title: 'Detection and DNS alone take 10 minutes against an RTO of 5',
        why: 'Detection is 30 s × 10 = 300 s. The CNAME has a 300 s TTL, so resolvers keep the old answer for up to 5 more minutes. An alias record to the ALB would use 60 s.',
        fix: 'Set `failure_threshold = 3`, and use alias records to the ALBs instead of CNAME records. That gives 90 s + 60 s for these two parts.',
      },
      {
        lines: [26, 40],
        title: 'The standby has 2 of 24 instances, and the runbook scales it during the failover',
        why: 'The last test needed 9 minutes to scale from 2 to 24. That time is not in the RTO, and in a Region event other customers also scale out in us-west-2.',
        fix: 'Keep the standby at full capacity (warm standby, `desired_capacity = 24`), or prove a scale-out time inside the RTO.',
      },
      {
        lines: [1, 2],
        title: 'The note claims RPO 0, but Aurora Global Database replicates asynchronously',
        why: 'An unplanned failover with `--allow-data-loss` loses the writes in the replication lag, about 1 s at p99. The RPO claim is false and hides a real loss.',
        fix: 'State RPO ≈ 1 s (lag p99) for an unplanned failover. If the business needs RPO 0, select a different design.',
      },
    ],
    decoys: [
      {
        lines: [28, 33],
        why: 'The secondary cluster has `global_cluster_identifier` and no master user. This is correct: a secondary cluster is read-only until a switchover or failover.',
      },
      {
        lines: [38, 39],
        why: 'For an outage, `failover-global-cluster` with `--allow-data-loss` is the correct command. `switchover-global-cluster` is for planned moves.',
      },
    ],
    explanation:
      'The RTO fails in two places: the Terraform values and the runbook step. Neither looks wrong alone. The RPO claim fails against how the database replicates. Add up the failover time from the config, not from the note.',
  },
  retrieval: [
    {
      id: '29.7.r1',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c'],
      prompt:
        'A payment ledger needs RPO 0 for a zone failure. For a full Region loss, the business accepts up to 5 s of lost writes. The write p99 budget is 15 ms. Writes are 800/s, and all users are in North America. Which topology fits?',
      options: [
        {
          id: 'a',
          text: 'One write Region with synchronous replication across zones, plus an asynchronous cross-Region copy with its lag bound stated for a Region loss.',
          correct: true,
          why: 'Zone failures lose no writes. A full Region loss loses at most the lag, which the business accepts up to 5 s. Each write stays in one Region, inside the 15 ms budget.',
        },
        {
          id: 'b',
          text: 'Active-active with writes in both Regions and last-writer-wins.',
          correct: false,
          why: 'Last-writer-wins drops one of two conflicting writes. A ledger cannot lose entries.',
        },
        {
          id: 'c',
          text: 'Active-passive with Aurora Global Database, and RPO 0 in the design note.',
          correct: false,
          why: 'Cross-Region replication is asynchronous. The RPO 0 claim is false for an unplanned failover.',
        },
        {
          id: 'd',
          text: 'Writes in three Regions with a strongly consistent store, with no other change.',
          correct: false,
          why: 'It gives RPO 0 for a Region loss too, but every write pays at least one inter-Region round trip. That breaks the 15 ms write budget, for a guarantee that the business does not need.',
        },
      ],
      explanation:
        'The write pattern, the RPO per failure type, and the write latency budget decide the topology. State which failure loses which writes, and do not claim RPO 0 for asynchronous replication.',
    },
    {
      id: '29.7.r2',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'Route 53 fast health checks run every 10 s with a failure threshold of 3. The decision is automated. Aurora failover takes 60 s, the alias TTL is 60 s, and reconnect takes 30 s. What is the failover time in seconds?',
      unit: 's',
      answer: 180,
      tolerance: { kind: 'abs', value: 20 },
      steps: [
        'Detection: 10 s × 3 = 30 s.',
        'Decision: 0 s.',
        'Promotion 60 s + DNS 60 s + reconnect 30 s = 150 s.',
        'Total: 30 + 150 = 180 s.',
      ],
      explanation: 'Fast checks cut detection from 90 s to 30 s, at extra cost per check. The DNS and promotion parts stay the same.',
    },
    {
      id: '29.7.r3',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d', 'a'],
      prompt:
        'The primary Region takes 1,200 acknowledged writes/s. Cross-Region replication lag is 0.8 s when the Region fails. About how many acknowledged writes does an unplanned failover lose?',
      unit: 'writes',
      answer: 960,
      tolerance: { kind: 'ratio', factor: 2 },
      steps: [
        'Writes in the lag window: rate × lag.',
        '1,200 writes/s × 0.8 s ≈ 960 writes.',
      ],
      explanation:
        'The loss is the write rate times the lag at the moment of failure. Lag rises under load, so use the lag at peak for the worst case.',
    },
    {
      id: '29.7.r4',
      type: 'order',
      exercise: 'order',
      proofs: ['a'],
      prompt: 'Put the database steps of an automated Region failover in time order.',
      items: [
        { id: 'a', text: 'The health check of the primary Region fails 3 times in a row.' },
        { id: 'b', text: 'The automation starts the Aurora Global Database failover with `--allow-data-loss`.' },
        { id: 'c', text: 'The secondary cluster becomes the writer, and the global writer endpoint points to it.' },
        { id: 'd', text: 'Services in us-west-2 reconnect through the global writer endpoint and warm their caches.' },
        { id: 'e', text: 'After the outage, the team fences the old primary and fails back with a planned switchover.' },
      ],
      explanation:
        'Each step needs the one before it. The DNS change is not in this list, because Route 53 can flip while the promotion still runs. Failback is a separate, planned step after the outage ends.',
    },
    {
      id: '29.7.r5',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a', 'b'],
      prompt:
        'A runbook says: "During a us-east-1 outage, open the Route 53 console and change the record to the us-west-2 ALB." What is the risk?',
      options: [
        {
          id: 'a',
          text: 'Record changes use the Route 53 control plane in us-east-1, which can be impaired in that event. The failover step may not work.',
          correct: true,
          why: 'Use data-plane actions: health checks or ARC routing controls. They keep working when the control plane does not.',
        },
        {
          id: 'b',
          text: 'No risk: Route 53 is a global service, so every part of it works in any Region event.',
          correct: false,
          why: 'DNS answers are global and highly available. Record edits go through a control plane that lives in us-east-1.',
        },
        {
          id: 'c',
          text: 'The only risk is a typing error in the console.',
          correct: false,
          why: 'Manual steps are slow and error-prone, but the larger risk is that the API you need is down.',
        },
        {
          id: 'd',
          text: 'The change takes effect only after 24 hours.',
          correct: false,
          why: 'A change propagates in about a minute, plus the record TTL. Time is not the main problem.',
        },
      ],
      explanation: 'A failover plan must not depend on the failed Region. Check every runbook step for a control-plane call.',
    },
  ],
  checklist: [
    'The design states the write pattern and the RPO it gives at an unplanned failover.',
    'The failover time adds up (detection, decision, promotion, DNS, warm-up) under the RTO, from the actual config values.',
    'The standby has the capacity already, or the RTO includes a tested scale-out time.',
    'Failover steps use only data-plane actions: health checks or ARC routing controls.',
    'The design fences the old primary before failback, and services write only through the global writer endpoint.',
  ],
  glossary: [
    'multi-region',
    'active-passive',
    'write-region',
    'failover-time',
    'failover-detection-time',
    'route53-health-check',
    'health-check-failure-threshold',
    'failover-routing',
    'anycast',
    'global-accelerator',
    'global-writer-endpoint',
    'failback',
  ],
};
