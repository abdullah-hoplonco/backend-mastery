import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'planning-rate',
    term: 'Planning rate',
    definition:
      'The request rate per instance that you use to size a fleet. It comes from a production-like load test: the highest rate where p99 and errors still meet the target.',
  },
  {
    id: 'throughput-ceiling',
    term: 'Throughput ceiling',
    definition:
      'The highest rate a component can reach at 100% of one resource. For one process it is 1 ÷ CPU time per request. For a pool it is pool size ÷ hold time. A capacity claim above a ceiling is impossible.',
  },
  {
    id: 'headroom',
    term: 'Headroom',
    definition:
      'Capacity that the fleet holds above the expected peak. It covers growth, bursts, the scale-out delay, and the loss of an instance or a zone.',
  },
  {
    id: 'burst-margin',
    term: 'Burst margin',
    definition:
      'A factor on the planned peak, for example 1.15, that covers short bursts above the hourly or minute peak that the plan uses.',
  },
  {
    id: 'n-plus-one-redundancy',
    term: 'N+1 redundancy',
    definition:
      'One more instance than the N that the peak needs, so the loss of any one instance leaves enough capacity. It does not cover the loss of a zone that holds many instances.',
  },
  {
    id: 'insufficient-capacity-error',
    term: 'Insufficient capacity error',
    definition:
      'An error from the cloud provider when a zone has no free capacity for an instance type at that time. It is separate from a quota, and it often happens during a zone event, when many customers launch at once.',
    aws: 'InsufficientInstanceCapacity',
    gcp: 'ZONE_RESOURCE_POOL_EXHAUSTED',
    azure: 'AllocationFailed / ZonalAllocationFailed',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd24-zone-headroom',
    title: 'Zone headroom: two zones carry the peak',
    cols: 3,
    rows: 3,
    groups: [
      { id: 'za', label: 'zone a', col: 0, row: 1, w: 1, h: 1 },
      { id: 'zb', label: 'zone b', col: 1, row: 1, w: 1, h: 1 },
      { id: 'zc', label: 'zone c', col: 2, row: 1, w: 1, h: 1 },
    ],
    nodes: [
      { id: 'lb', kind: 'balancer', label: 'ALB', sub: 'peak 27,700/s', col: 1, row: 0 },
      { id: 'a', kind: 'service', label: '13 instances', sub: '710/s each', col: 0, row: 1 },
      { id: 'b', kind: 'service', label: '13 instances', sub: '710/s each', col: 1, row: 1 },
      { id: 'c', kind: 'service', label: '13 instances', sub: '710/s each', col: 2, row: 1 },
      { id: 'n', kind: 'note', label: '26 carry peak', sub: '1,065/s each', col: 1, row: 2 },
    ],
    edges: [
      { id: 'ea', from: 'lb', to: 'a', kind: 'sync' },
      { id: 'eb', from: 'lb', to: 'b', kind: 'sync' },
      { id: 'ec', from: 'lb', to: 'c', kind: 'sync' },
    ],
    steps: [
      {
        caption: 'Normal: 39 instances in three zones share the peak. Each one serves about 710 requests per second, far below the planning rate of 1,100.',
        active: ['lb', 'a', 'b', 'c', 'ea', 'eb', 'ec'],
        packet: 'eb',
      },
      {
        caption: 'Zone a fails. The balancer removes its 13 instances. No scale-out has happened yet.',
        active: ['za', 'a', 'ea'],
        failed: ['a', 'ea'],
      },
      {
        caption: 'The other 26 instances carry the full peak: about 1,065 per second each, still under 1,100. The p99 target holds with no new instance.',
        active: ['b', 'c', 'eb', 'ec', 'n'],
        packet: 'ec',
      },
    ],
  },
  {
    id: 'd24-downstream',
    title: 'Scale-out multiplies database connections',
    cols: 3,
    rows: 3,
    groups: [{ id: 'asg', label: 'Auto Scaling group, max 45', col: 0, row: 0, w: 1, h: 3 }],
    nodes: [
      { id: 'i1', kind: 'service', label: 'instance 1', sub: '4 proc × pool 10', col: 0, row: 0 },
      { id: 'i2', kind: 'service', label: 'instance 2', sub: '4 proc × pool 10', col: 0, row: 1 },
      { id: 'i3', kind: 'service', label: 'instance 45', sub: '4 proc × pool 10', col: 0, row: 2 },
      { id: 'db', kind: 'datastore', label: 'PostgreSQL', sub: 'max_conn 1,600', col: 2, row: 1 },
      { id: 'n', kind: 'note', label: '45 × 40 = 1,800', sub: 'over the limit', col: 1, row: 2 },
    ],
    edges: [
      { id: 'c1', from: 'i1', to: 'db', kind: 'sync', label: '40 conns' },
      { id: 'c2', from: 'i2', to: 'db', kind: 'sync', label: '40 conns' },
      { id: 'c3', from: 'i3', to: 'db', kind: 'sync', label: '40 conns' },
    ],
    steps: [
      {
        caption: 'Each instance runs 4 processes, and each process has a pool of up to 10 connections: 40 per instance.',
        active: ['i1', 'c1'],
        packet: 'c1',
      },
      {
        caption: 'At `max_size` 45, the fleet can open 1,800 connections. The database allows 1,600, minus a few reserved slots.',
        active: ['i1', 'i2', 'i3', 'c1', 'c2', 'c3', 'n', 'db'],
        packet: 'c3',
      },
      {
        caption: 'The scale-out that should add capacity makes new connections fail. Errors rise as the instance count rises.',
        active: ['db', 'c3'],
        failed: ['db', 'c3'],
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '24.6',
  title: 'Capacity planning and headroom',
  minutes: 25,
  objectives: [
    'Calculate the instance count with N+1 and headroom, and reject a capacity claim above realistic component throughput.',
    'Calculate the headroom that covers traffic growth during the scale-out delay.',
    'Write a decision note for a target utilization and a redundancy model, with its monthly cost.',
  ],
  pretest: [
    {
      id: '24.6.p1',
      type: 'numeric',
      exercise: 'estimate',
      prompt:
        'A Node.js service uses 2 ms of CPU per request. Each instance runs 8 processes. What is the highest rate one instance can serve at 100% CPU, in requests per second?',
      unit: 'requests/s',
      answer: 4000,
      tolerance: { kind: 'abs', value: 100 },
      steps: ['One process: 1 ÷ 2 ms = 500 requests per second.', 'Eight processes: 8 × 500 = 4,000 requests per second.'],
      explanation:
        'This is a throughput ceiling. The real planning rate is lower, because latency fails long before 100% CPU.',
    },
    {
      id: '24.6.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A fleet has 27 instances in three zones (9 per zone). The peak needs 26. One zone fails. What happens before any scale-out?',
      options: [
        {
          id: 'a',
          text: '18 instances must carry the load of 26. They saturate, and latency and errors rise.',
          correct: true,
          why: 'N+1 covers one instance, not one zone. A zone loss removes 9 instances at once.',
        },
        {
          id: 'b',
          text: 'Nothing, because the fleet has N+1.',
          correct: false,
          why: 'The +1 is one spare instance. The zone took nine instances with it.',
        },
        {
          id: 'c',
          text: 'The balancer moves the load, and each instance runs about 4% more.',
          correct: false,
          why: '26 ÷ 18 ≈ 1.44, so each remaining instance gets 44% more load, far above its planning rate.',
        },
      ],
      explanation: 'Size for the failure you want to survive. For a zone loss, the other zones must carry the peak.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'An agent plan for `orders-api` says: "peak 18,000 requests/s; each c7g.xlarge handles 4,000 requests/s (benchmark)." It asks for 5 instances with `max_size` 6. A CPU profile shows 1.8 ms of CPU per request. Each instance runs 4 Node.js processes.',
    },
    {
      kind: 'p',
      text: 'The plan has no zone-loss case. The database has `max_connections` = 1,600. You must decide if the plan is safe, and write the sizing that you approve.',
    },
  ],
  segments: [
    {
      id: '24.6.s1',
      heading: 'Planning rate and ceilings',
      blocks: [
        {
          kind: 'p',
          text: 'Plan from a production-like load test (24.5). The {{term:planning-rate|planning rate}} is the highest rate per instance where p99 and errors still meet the target. Then check each {{term:throughput-ceiling|throughput ceiling}}, and compare each claim with the reference card (03.8).',
        },
        {
          kind: 'table',
          head: ['Ceiling', 'Formula', 'orders-api value', 'Agent claim'],
          rows: [
            ['CPU', 'processes × 1 ÷ CPU time per request', '4 × 555 ≈ 2,220 requests/s at 100%', '4,000: impossible'],
            ['Pool', 'pool size ÷ hold time (07.7)', '10 ÷ 8 ms = 1,250 queries/s per process', 'Not checked'],
            ['Partition', 'per-partition limit (10.3)', 'DynamoDB: 1,000 WCU per partition', 'Not used'],
            ['Network', 'instance baseline (24.4)', 'About 1.9 Gbps', 'Not checked'],
          ],
        },
        {
          kind: 'ask',
          question: 'The agent benchmark reached 4,000 requests/s. How can a benchmark show a rate above the CPU ceiling?',
          answer:
            'It did not test the same work. The benchmark called a static health endpoint that uses almost no CPU. A real request uses 1.8 ms of CPU, so one process can never serve more than about 555 per second.',
        },
      ],
    },
    {
      id: '24.6.s2',
      heading: 'The count',
      blocks: [
        {
          kind: 'p',
          text: 'Instances N = ceil(peak × growth × {{term:burst-margin|burst margin}} ÷ planning rate). Then add failure {{term:headroom}}. {{term:n-plus-one-redundancy|N+1}} covers the loss of one instance. A zone loss with Z zones needs N × Z ÷ (Z − 1), so the other zones carry the peak.',
        },
        { kind: 'diagram', diagramId: 'd24-zone-headroom', caption: 'Step through a zone loss with zone headroom.' },
        {
          kind: 'p',
          text: 'This is {{term:zone-headroom|zone headroom}} from lesson 16.1. The full static-stability design, with health checks and no control-plane calls during the event, is lesson 26.8.',
        },
      ],
    },
    {
      id: '24.6.s3',
      heading: 'Scale-out delay',
      blocks: [
        {
          kind: 'p',
          text: 'New capacity is ready only after the {{term:scale-out-delay-chain|scale-out delay chain}}: the metric period, the alarm, the launch, the boot, and the warm-up. This is often 5–10 minutes for VMs (full lesson 20.1). Headroom must cover the traffic ramp during that time.',
        },
        {
          kind: 'metric',
          chart: {
            title: 'Demand and ready capacity, morning ramp',
            unit: 'requests/s',
            x: ['08:00', '08:03', '08:06', '08:09', '08:12', '08:15', '08:18'],
            series: [
              { label: 'demand (+2%/min)', points: [20000, 21200, 22500, 23900, 25300, 26900, 28500] },
              { label: 'ready capacity', points: [24000, 24000, 24000, 24000, 27500, 27500, 31000] },
            ],
            threshold: { value: 24000, label: 'capacity before scale-out' },
          },
        },
        {
          kind: 'p',
          text: 'The rule: headroom ≥ ramp rate × delay. A ramp of 2% per minute with a 6-minute delay needs 12% headroom above current demand. In the chart, demand passes the old capacity soon after 08:09. The first new instances serve only at 08:12.',
        },
      ],
    },
    {
      id: '24.6.s4',
      heading: 'Downstream limits and quotas',
      blocks: [
        {
          kind: 'p',
          text: 'More app instances open more database connections: max instances × processes × pool size. Check this against {{term:max-connections|max_connections}} and the database CPU. A scale-out that passes the limit adds errors, not capacity.',
        },
        { kind: 'diagram', diagramId: 'd24-downstream', caption: 'Step through the connection count at max_size.' },
        {
          kind: 'p',
          text: 'Check the account {{term:vcpu-quota|vCPU quota}} for the instance family. A quota increase can take days. Also plan for an {{term:insufficient-capacity-error|insufficient capacity error}}: during a zone event, many customers launch in the same zones at once.',
        },
        {
          kind: 'table',
          head: ['Limit', 'AWS', 'GCP', 'Azure'],
          rows: [
            ['vCPU quota', 'Service Quotas: Running On-Demand Standard instances (vCPU)', 'Regional CPU quota and per-family quotas', 'Total Regional vCPUs and per-family vCPUs'],
            ['No capacity in a zone', '`InsufficientInstanceCapacity`', '`ZONE_RESOURCE_POOL_EXHAUSTED`', '`AllocationFailed`'],
            ['Connection pooler', 'RDS Proxy', 'Cloud SQL Managed Connection Pooling, or self-run PgBouncer', 'Built-in PgBouncer (flexible server)'],
          ],
        },
      ],
    },
    {
      id: '24.6.s5',
      heading: 'The cost of headroom',
      blocks: [
        {
          kind: 'p',
          text: 'A higher target utilization saves money and moves the service toward the queueing knee (24.3). A lower target costs more and gives room for bursts and failures. Write the choice as a decision note with its monthly cost.',
        },
        {
          kind: 'table',
          head: ['Design', 'Instances', 'Monthly cost (c7g.xlarge, $0.145/h)', 'After a zone loss'],
          rows: [
            ['N+1 only', '27', 'About $2,860', '18 instances for a 26-instance load: overload'],
            ['Zone headroom (3 zones)', '39', 'About $4,130', '26 instances: inside the planning rate'],
            ['Zone headroom, 4 zones', '36 (9 per zone)', 'About $3,810', '27 instances: inside the planning rate'],
          ],
        },
        {
          kind: 'notice',
          level: 'note',
          text: 'Prices are us-east-1 on-demand list prices for late 2026. Check the current price page before you approve a cost line. Reserved capacity and Savings Plans change the numbers, not the instance count.',
        },
      ],
    },
  ],
  worked: {
    title: 'Size orders-api',
    problem: [
      {
        kind: 'p',
        text: 'Size `orders-api` for 18,000 requests per second now, 5% monthly growth for 6 months, and the loss of one of three zones. CPU is 1.8 ms per request with 4 processes per instance. The Auto Scaling group can reach `max_size` 45 with a pool of 10 per process.',
      },
    ],
    steps: [
      {
        text: 'Reject the claim: 4 processes × (1 ÷ 1.8 ms ≈ 555) ≈ 2,220 requests/s at 100% CPU. So 4,000 per instance is impossible.',
        fade: 0,
      },
      {
        text: 'Planning rate: a production-like load test meets the p99 target up to 1,100 requests/s per instance, about 50% CPU.',
        fade: 0,
      },
      {
        text: 'Demand: 18,000 × 1.05^6 (1.34) × 1.15 burst margin ≈ 27,700 requests/s. So 27,700 ÷ 1,100 ≈ 25.2, rounded up to 26 instances.',
        fade: 1,
      },
      {
        text: 'Zone loss: 26 × 3 ÷ 2 = 39 instances, 13 per zone. N+1 alone would give only 27.',
        fade: 1,
      },
      {
        text: 'Scale-out check: a ramp of 2% per minute × 6 minutes = 12%. This is inside the 15% burst margin.',
        fade: 0,
      },
      {
        text: 'Connections at `max_size` 45: 45 × 4 × 10 = 1,800, above 1,600. Lower the pool to 8 per process (45 × 4 × 8 = 1,440), or add a pooler.',
        fade: 2,
      },
      {
        text: 'Cost: 39 × $0.145 × 730 h ≈ $4,130 per month, against about $2,860 for 27 instances.',
        fade: 0,
      },
    ],
    result:
      'Approve 39 instances (13 per zone), with pools sized so that `max_size` stays below the database limit. The zone headroom costs about $1,270 per month more than N+1. The decision note states that cost and the zone-loss case it buys.',
  },
  failureModes: [
    {
      title: 'Plan from a benchmark claim',
      symptom: 'At about 30% of the claimed load, the service misses its p99 target.',
      signals:
        'p99 fails above about 1,100 requests/s per instance. CPU reaches 100% at about 2,200 requests/s per instance, not 4,000. The benchmark log shows `wrk ... /healthz`, a static endpoint.',
      fix: 'Plan from a production-like load test. Check the CPU-per-request ceiling before you accept any rate.',
    },
    {
      title: 'Scale-out exhausts the database',
      symptom: 'Errors rise as the Auto Scaling group adds instances.',
      signals:
        '`DatabaseConnections` reaches the limit. PostgreSQL logs `FATAL: sorry, too many clients already`. New instances fail their health checks.',
      fix: 'Cap `max_size` by downstream limits. Use smaller pools, or a connection pooler such as RDS Proxy or PgBouncer.',
    },
    {
      title: 'Zone loss with no headroom',
      symptom: 'One zone fails, and the service goes down in the other two zones as well.',
      signals:
        'The remaining instances reach 100% CPU. Scale-out is slow, and some launches fail with `InsufficientInstanceCapacity`.',
      fix: 'Keep zone headroom in place before the event. Do not depend on a scale-out during a zone failure.',
    },
  ],
  drill: {
    id: '24.6.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'd'],
    prompt:
      'An agent wrote the Terraform and the capacity note for `orders-api`. Peak is 18,000 requests per second in three zones. Mark the lines that make the service fail at peak or during a failure.',
    artifact: {
      title: 'infra/orders-api/asg.tf (agent output)',
      language: 'hcl',
      lines: [
        '# orders-api capacity (agent note)',
        '# - Peak: 18,000 requests/s (last Black Friday x 1.2).',
        '# - Per instance: 4,000 requests/s.',
        '#   Benchmark: wrk -t8 -c400 -d60s http://10.0.12.7:8080/healthz',
        '# - Needed: 18,000 / 4,000 = 4.5, so 5 instances. max_size 40 for safety.',
        '# - Database: RDS PostgreSQL db.r7g.4xlarge, max_connections = 1600.',
        '',
        'resource "aws_launch_template" "orders_api" {',
        '  name_prefix            = "orders-api-"',
        '  image_id               = data.aws_ami.orders_api.id',
        '  instance_type          = "c7g.xlarge"',
        '  vpc_security_group_ids = [aws_security_group.orders_api.id]',
        '  iam_instance_profile { name = aws_iam_instance_profile.orders_api.name }',
        '  user_data = base64encode(templatefile("${path.module}/user_data.sh.tftpl", {',
        '    workers         = 4  # one Node.js process per vCPU',
        '    pg_pool_max     = 25 # per process',
        '    database_secret = aws_secretsmanager_secret.orders_db.arn',
        '  }))',
        '}',
        '',
        'resource "aws_autoscaling_group" "orders_api" {',
        '  name                      = "orders-api"',
        '  min_size                  = 5',
        '  desired_capacity          = 5',
        '  max_size                  = 40',
        '  vpc_zone_identifier       = [aws_subnet.private_a.id, aws_subnet.private_b.id, aws_subnet.private_c.id]',
        '  target_group_arns         = [aws_lb_target_group.orders_api.arn]',
        '  health_check_type         = "ELB"',
        '  health_check_grace_period = 120',
        '  default_instance_warmup   = 180',
        '',
        '  launch_template {',
        '    id      = aws_launch_template.orders_api.id',
        '    version = aws_launch_template.orders_api.latest_version',
        '  }',
        '',
        '  lifecycle {',
        '    ignore_changes = [desired_capacity]',
        '  }',
        '}',
        '',
        'resource "aws_autoscaling_policy" "orders_api_cpu" {',
        '  name                   = "orders-api-cpu"',
        '  autoscaling_group_name = aws_autoscaling_group.orders_api.name',
        '  policy_type            = "TargetTrackingScaling"',
        '  target_tracking_configuration {',
        '    predefined_metric_specification {',
        '      predefined_metric_type = "ASGAverageCPUUtilization"',
        '    }',
        '    target_value = 60',
        '  }',
        '}',
      ],
    },
    defects: [
      {
        lines: [3, 4, 5],
        title: 'Capacity claim above the CPU ceiling, from a health-check benchmark',
        why: 'The benchmark called `/healthz`, which does no real work. At 1.8 ms of CPU per request, 4 processes reach at most about 2,220 requests/s at 100% CPU. So 5 instances serve about 5,500 requests/s within target, less than a third of the peak.',
        fix: 'Take the planning rate from a production-like load test (about 1,100 requests/s per instance). Size from it: about 26 instances before failure headroom.',
      },
      {
        lines: [23, 24],
        title: 'No zone headroom in the floor of the group',
        why: 'With 5 instances in 3 zones (2, 2, 1), a zone loss leaves 3. Scale-out takes minutes and can fail with `InsufficientInstanceCapacity` during a zone event. Even with a correct planning rate, the floor must hold the zone-loss count.',
        fix: 'Set `min_size` to the zone-loss count, for example 39 (13 per zone), so the other zones carry the peak with no scale-out.',
      },
      {
        lines: [16, 25],
        title: 'max_size × processes × pool exceeds max_connections',
        why: '40 instances × 4 processes × 25 connections = 4,000 possible connections against 1,600. A scale-out under load makes new connections fail with `FATAL: sorry, too many clients already`.',
        fix: 'Size the pool from Little’s law, for example 8 per process: 40 × 4 × 8 = 1,280. Keep max_size × 4 × pool below the limit minus reserved slots. Or put RDS Proxy in front.',
      },
    ],
    decoys: [
      {
        lines: [26],
        why: 'Three private subnets in three zones spread the group across zones. This is correct.',
      },
      {
        lines: [28],
        why: '`ELB` health checks replace instances that fail the target group check, not only instances that fail the EC2 status check. This is correct for a service behind an ALB.',
      },
    ],
    explanation:
      'The defects interact. The false per-instance rate makes 5 instances look enough, so the floor has no zone headroom. When load forces a scale-out toward `max_size`, the pools exhaust the database. Check every claim against a ceiling, then the failure case, then the downstream limit at maximum size.',
  },
  retrieval: [
    {
      id: '24.6.r1',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'Peak today is 9,000 requests/s. Plan for 20% growth and a burst margin of 1.15. The load-tested planning rate is 800 requests/s per instance. The service runs in three zones and must survive a zone loss with no scale-out. How many instances do you need?',
      unit: 'instances',
      answer: 24,
      tolerance: { kind: 'ratio', factor: 1.2 },
      steps: [
        'Demand: 9,000 × 1.2 × 1.15 = 12,420 requests/s.',
        'N = ceil(12,420 ÷ 800) = ceil(15.5) = 16 instances.',
        'Zone loss: 16 × 3 ÷ 2 = 24 instances, 8 per zone.',
        'Check: after a zone loss, 16 instances serve 12,420 ÷ 16 ≈ 776 requests/s each, under 800.',
      ],
      explanation:
        'Start from the planning rate, not a benchmark. Apply growth and burst first, then the failure case. N+1 alone would give 17, which fails a zone loss.',
    },
    {
      id: '24.6.r2',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c', 'd'],
      justify: true,
      prompt:
        '`orders-api` needs 26 instances at peak (planning rate 1,100 requests/s). The SLA requires the service to survive a zone loss at peak. c7g.xlarge costs $0.145 per hour. Which design do you approve in the decision note?',
      options: [
        {
          id: 'a',
          text: '39 instances, 13 per zone, at about $4,130 per month. A zone loss leaves 26, inside the planning rate.',
          correct: true,
          why: 'It meets the requirement with no scale-out during the event. The cost of the headroom is stated: about $1,270 per month above N+1.',
        },
        {
          id: 'b',
          text: '27 instances (N+1) at about $2,860 per month, and scale out after a zone loss.',
          correct: false,
          why: 'A zone loss leaves 18 instances for a 26-instance load. Scale-out takes 5–10 minutes and can fail with capacity errors during the zone event.',
        },
        {
          id: 'c',
          text: '27 instances with a CPU scaling target of 85%, to save cost.',
          correct: false,
          why: 'A higher target does not add capacity in a zone loss. It also runs the service near the queueing knee in normal operation.',
        },
        {
          id: 'd',
          text: '52 instances at a 50% CPU target in every zone, at about $5,500 per month.',
          correct: false,
          why: 'It survives the zone loss, but it pays about $1,380 per month more than the design that already meets the requirement.',
        },
      ],
      explanation:
        'A decision note states the failure case, the count that covers it, and the monthly cost of the headroom. Prices are us-east-1 list prices; check the current price page.',
    },
    {
      id: '24.6.r3',
      type: 'defect',
      exercise: 'review',
      proofs: ['b', 'd'],
      prompt:
        'Review this capacity note for `invoice-api`. Mark every line with a defect, or approve the note if it is correct.',
      artifact: {
        title: 'design/invoice-api-capacity.md (agent output)',
        language: 'markdown',
        lines: [
          '## Capacity: invoice-api (c7g.large, 2 vCPU, 2 Node.js processes)',
          '- CPU per request: 3 ms (profile, production mix). Ceiling: 2 × 333 = 666 requests/s per instance.',
          '- Planning rate: 450 requests/s per instance (load test 2026-11-18, open model,',
          '  p99 210 ms against a 250 ms target, CPU 68%, zero dropped iterations).',
          '- Peak: 6,000 requests/s × 1.25 growth × 1.1 burst = 8,250 requests/s.',
          '- N = ceil(8,250 / 450) = 19. Zone loss (3 zones): 19 × 3 / 2 = 28.5, so 30 (10 per zone).',
          '- Scale-out: delay 7 min × ramp 1%/min = 7%, inside the 10% burst margin.',
          '- min_size 30, max_size 40.',
          '- Connections at max_size: 40 × 2 processes × pool 10 = 800. max_connections 1,000,',
          '  of which 50 are reserved for admin and replication. 800 < 950.',
          '- vCPU quota: 40 × 2 = 80 vCPUs at max_size. Other services use 96 of the 256 quota.',
          '- Cost: 30 × $0.0725 × 730 h ≈ $1,590 per month (check the current price page).',
        ],
      },
      defects: [],
      explanation:
        'Approve: every number checks. The planning rate (450) is below the CPU ceiling (666) and comes from an open-model test with zero dropped iterations. Line 6 rounds 28.5 up to 30 so each zone gets the same count. Line 10 counts the reserved slots. Line 11 checks the quota at `max_size`, with the vCPUs that other services already use (80 + 96 = 176 of 256). The 68% CPU at the planning rate on line 4 looks high, but the test shows p99 inside the target.',
    },
    {
      id: '24.6.r4',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'A fleet runs at 60% CPU at the morning peak. Traffic ramps by 3% per minute. Scale-out takes 8 minutes from the alarm to a serving instance. The planning rate is reached at 70% CPU. What happens during the ramp?',
      options: [
        {
          id: 'a',
          text: 'Demand rises about 24% before new capacity serves, so the fleet passes its planning rate and p99 fails for some minutes.',
          correct: true,
          why: '3% × 8 min = 24%. 60% CPU × 1.24 ≈ 74%, above the 70% planning point, so the service is in the knee before the new instances help.',
        },
        {
          id: 'b',
          text: 'Nothing, because the scaling policy reacts as soon as CPU passes the target.',
          correct: false,
          why: 'The policy reacts after a metric period and an alarm. Then the instance must launch, boot, and warm up. Demand keeps rising during all of it.',
        },
        {
          id: 'c',
          text: 'The fleet stays at 60%, because target tracking holds the CPU at its target.',
          correct: false,
          why: 'Target tracking moves toward the target over minutes. It cannot hold CPU flat during a ramp faster than its delay.',
        },
      ],
      explanation:
        'Headroom must be at least the ramp rate × the scale-out delay. Here 24% headroom above the current load is needed, or a scheduled scale-out before the ramp.',
    },
    {
      id: '24.6.r5',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'Traffic can ramp by 2.5% per minute. The scale-out delay chain is 8 minutes. How much headroom, in percent above the current load, must the fleet hold so that the ramp does not outrun the scale-out?',
      unit: '%',
      answer: 20,
      tolerance: { kind: 'abs', value: 2 },
      steps: ['Headroom ≥ ramp rate × delay.', '2.5% per minute × 8 minutes = 20%.'],
      explanation:
        'A faster ramp or a longer delay needs more headroom. A warm pool or a scheduled action shortens the delay; lesson 20.1 covers them.',
    },
  ],
  checklist: [
    'The per-instance rate comes from a production-like load test, and it is below each throughput ceiling.',
    'The count includes growth, a burst margin, and N+1 or zone loss, whichever the requirement names.',
    'The headroom covers the traffic ramp during the scale-out delay.',
    'At `max_size`, no downstream limit or account quota breaks.',
    'The decision note states the target utilization, the failure case, and the monthly cost.',
  ],
  glossary: [
    'planning-rate',
    'throughput-ceiling',
    'headroom',
    'burst-margin',
    'n-plus-one-redundancy',
    'insufficient-capacity-error',
  ],
};
