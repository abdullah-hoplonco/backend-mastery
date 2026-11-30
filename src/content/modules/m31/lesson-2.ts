import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'on-demand-pricing',
    term: 'On-demand pricing',
    definition:
      'The list price for compute with no commitment. You pay per second or per hour of use, and you can stop at any time. It is the highest price per hour and the base for every discount.',
    aws: 'EC2 On-Demand Instances',
    gcp: 'On-demand VMs',
    azure: 'Pay-as-you-go',
  },
  {
    id: 'commitment-discount',
    term: 'Commitment discount',
    definition:
      'A lower rate that you get when you promise a spend or a usage level for 1 or 3 years. You pay the commitment every hour, also when you do not use it.',
    aws: 'Savings Plans, Reserved Instances',
    gcp: 'Committed use discounts',
    azure: 'Reservations, Azure savings plan for compute',
  },
  {
    id: 'reserved-instance',
    term: 'Reserved Instance (RI)',
    definition:
      'A commitment to one instance type configuration for 1 or 3 years. A Standard RI gives up to 72% off and cannot change family. A Convertible RI gives a smaller discount and can be exchanged for another family.',
    aws: 'EC2, RDS, ElastiCache, OpenSearch, and Redshift Reserved Instances',
    gcp: 'Resource-based committed use discounts',
    azure: 'Azure Reservations',
  },
  {
    id: 'regional-ri',
    term: 'Regional RI',
    definition:
      'A Reserved Instance that applies its discount in any zone of a region, with size flexibility inside the family for Linux. It gives a price only and holds no capacity.',
  },
  {
    id: 'zonal-ri',
    term: 'Zonal RI',
    definition:
      'A Reserved Instance bound to one availability zone. It gives the discount and also holds launch capacity for that instance type in that zone.',
  },
  {
    id: 'savings-plan',
    term: 'Savings Plan',
    definition:
      'An AWS commitment in dollars per hour of discounted usage for 1 or 3 years. Each hour, AWS applies it to eligible usage at the discounted rate. It gives a price, not capacity.',
    gcp: 'Spend-based committed use discounts',
    azure: 'Azure savings plan for compute',
  },
  {
    id: 'compute-savings-plan',
    term: 'Compute Savings Plan',
    definition:
      'A Savings Plan that covers EC2 in any family, size, region, and operating system, plus Fargate and Lambda. It gives up to 66% off and survives changes of family and compute model.',
  },
  {
    id: 'ec2-instance-savings-plan',
    term: 'EC2 Instance Savings Plan',
    definition:
      'A Savings Plan bound to one instance family in one region, for example `m6i` in us-east-1. It gives up to 72% off, but usage on another family or on Fargate gets no discount.',
  },
  {
    id: 'database-savings-plan',
    term: 'Database Savings Plan',
    definition:
      'A Savings Plan, available since December 2025, that covers usage of many AWS managed database services with a 1-year term. The discount differs by service and deployment type; check the current rates.',
  },
  {
    id: 'hourly-commitment',
    term: 'Hourly commitment',
    definition:
      'The amount in dollars per hour that a Savings Plan bills each hour of its term. Usage above it is billed on-demand. An unused part of it is lost in that hour and does not roll over.',
  },
  {
    id: 'commitment-coverage',
    term: 'Commitment coverage',
    definition:
      'The share of eligible usage that a commitment covers. Low coverage means that more usage pays the on-demand rate.',
  },
  {
    id: 'commitment-utilization',
    term: 'Commitment utilization',
    definition:
      'The share of the commitment that usage consumed. With a discount d, a commitment costs less than on-demand only when its utilization is above 1 − d.',
  },
  {
    id: 'payment-option',
    term: 'Payment option',
    definition:
      'How you pay a commitment: no upfront, partial upfront, or all upfront. More upfront gives a slightly larger discount and moves cash out earlier.',
  },
  {
    id: 'on-demand-capacity-reservation',
    term: 'On-Demand Capacity Reservation (ODCR)',
    definition:
      'A reservation of launch capacity for one instance type in one zone. You pay the on-demand rate for it while it exists, used or not. A Savings Plan or a regional RI can lower its price.',
    gcp: 'Compute Engine reservations',
    azure: 'On-demand capacity reservations',
  },
  {
    id: 'purchase-ladder',
    term: 'Purchase ladder',
    definition:
      'A method that buys commitments in small steps, for example each quarter, so that the terms end at different times. The team can then follow usage down as well as up.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd31-2-commit-hour',
    title: 'How a Savings Plan applies in one hour',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'use', kind: 'process', label: 'Usage this hour', sub: 'eligible EC2', col: 0, row: 1 },
      { id: 'sp', kind: 'service', label: 'Savings Plan', sub: '$5.81/h commit', col: 1, row: 1 },
      { id: 'cov', kind: 'note', label: 'Discount rate', sub: 'covered usage', col: 2, row: 0 },
      { id: 'od', kind: 'note', label: 'On-demand rate', sub: 'usage above it', col: 2, row: 1 },
      { id: 'lost', kind: 'note', label: 'Unused commit', sub: 'lost this hour', col: 2, row: 2 },
    ],
    edges: [
      { id: 'in', from: 'use', to: 'sp', kind: 'sync', label: 'each hour' },
      { id: 'c1', from: 'sp', to: 'cov', kind: 'link', label: 'covered' },
      { id: 'c2', from: 'sp', to: 'od', kind: 'link', label: 'overflow' },
      { id: 'c3', from: 'sp', to: 'lost', kind: 'link', label: 'not used' },
    ],
    steps: [
      {
        caption: 'The commitment is $5.81 per hour, sized to the floor of 40 instances. At 03:00, 40 instances run, and the commitment covers all of them.',
        active: ['use', 'sp', 'cov', 'in', 'c1'],
        packet: 'in',
      },
      {
        caption: 'At 14:00 on a weekday, 100 instances run. The commitment covers 40 of them. The other 60 pay the on-demand rate.',
        active: ['sp', 'cov', 'od', 'c1', 'c2'],
        packet: 'c2',
      },
      {
        caption: 'On a holiday night, only 28 instances run. The commitment for 12 instances has no usage, and that part is lost for the hour.',
        active: ['sp', 'lost', 'c3'],
        failed: ['lost'],
        packet: 'c3',
      },
      {
        caption: 'AWS applies Reserved Instances first. Then each Savings Plan covers the usage with the highest discount first.',
        active: ['use', 'sp', 'in'],
      },
    ],
  },
  {
    id: 'd31-2-discount-capacity',
    title: 'Discounts are not capacity',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'launch', kind: 'service', label: 'ASG scale-out', sub: 'zone a lost', col: 1, row: 0 },
      { id: 'csp', kind: 'note', label: 'Compute SP', sub: 'price only', col: 0, row: 1 },
      { id: 'rri', kind: 'note', label: 'Regional RI', sub: 'price only', col: 0, row: 2 },
      { id: 'zri', kind: 'note', label: 'Zonal RI', sub: 'capacity held', col: 2, row: 1 },
      { id: 'odcr', kind: 'note', label: 'ODCR', sub: 'capacity held', col: 2, row: 2 },
    ],
    edges: [
      { id: 'f1', from: 'launch', to: 'csp', kind: 'sync', label: 'no slot' },
      { id: 'ok', from: 'launch', to: 'odcr', kind: 'sync', label: 'held slot' },
    ],
    groups: [
      { id: 'gp', label: 'price only', col: 0, row: 1, w: 1, h: 2 },
      { id: 'gc', label: 'capacity held', col: 2, row: 1, w: 1, h: 2 },
    ],
    failures: ['f1'],
    steps: [
      {
        caption: 'Zone a fails. The Auto Scaling group must launch 20 more instances in zones b and c, and many other customers try the same.',
        active: ['launch'],
      },
      {
        caption: 'A Compute Savings Plan or a regional RI only lowers the price. If the zone has no free capacity, the launch fails with `InsufficientInstanceCapacity`.',
        active: ['launch', 'csp', 'rri', 'f1', 'gp'],
        failed: ['f1'],
        packet: 'f1',
      },
      {
        caption: 'A zonal RI or an On-Demand Capacity Reservation holds the slot in that zone. You pay for it every hour, also when it is idle.',
        active: ['launch', 'zri', 'odcr', 'ok', 'gc'],
        packet: 'ok',
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '31.2',
  title: 'Pricing models: on-demand, reserved, savings plans, spot',
  minutes: 24,
  objectives: [
    'Select a pricing model per workload. Calculate the savings.',
    'Size a commitment from the hourly usage floor, and calculate the utilization below which the commitment costs more than on-demand.',
    'Find a commitment that blocks a planned change, or a design that treats a discount as a capacity reservation.',
  ],
  pretest: [
    {
      id: '31.2.p1',
      type: 'choice',
      exercise: 'estimate',
      prompt:
        'A 1-year Savings Plan gives 28% off on-demand. In some hours, the workload uses only part of the commitment. Below which utilization does the plan cost more than on-demand?',
      options: [
        {
          id: 'a',
          text: '72%',
          correct: true,
          why: 'You pay 0.72 of the on-demand price for the full commitment. If you use less than 72% of it, on-demand for the used part would cost less.',
        },
        {
          id: 'b',
          text: '28%',
          correct: false,
          why: 'This mixes up the discount and the threshold. The threshold is 1 − d, not d.',
        },
        {
          id: 'c',
          text: '50%',
          correct: false,
          why: 'There is no fixed 50% rule. The threshold depends on the discount.',
        },
        {
          id: 'd',
          text: '100%: any unused hour makes the plan a loss.',
          correct: false,
          why: 'An unused hour loses money in that hour, but the discount in the other hours can pay for it. Compare the total, not single hours.',
        },
      ],
      explanation:
        'With discount d, a commitment pays off only when utilization stays above 1 − d. Deeper discounts allow lower utilization.',
    },
    {
      id: '31.2.p2',
      type: 'choice',
      exercise: 'recall',
      prompt: 'A design must be able to launch 20 more `m7i.xlarge` instances in zone b during a zone a failure. Which purchase holds that capacity?',
      options: [
        {
          id: 'a',
          text: 'An On-Demand Capacity Reservation for 20 `m7i.xlarge` in zone b.',
          correct: true,
          why: 'A capacity reservation holds launch slots in one zone. You pay for them also when they are idle.',
        },
        {
          id: 'b',
          text: 'A Compute Savings Plan sized for 20 more instances.',
          correct: false,
          why: 'A Savings Plan is a price discount. It holds no capacity in any zone.',
        },
        {
          id: 'c',
          text: 'A regional Reserved Instance for 20 `m7i.xlarge`.',
          correct: false,
          why: 'A regional RI gives size and zone flexibility for the discount, but it does not reserve capacity.',
        },
        {
          id: 'd',
          text: 'An EC2 Instance Savings Plan for `m7i` in us-east-1.',
          correct: false,
          why: 'This plan fixes the family for the discount. It is still a price, not capacity.',
        },
      ],
      explanation: 'Only zonal RIs and capacity reservations hold capacity. All other commitments change the price only.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'The compute bill is $48,000 per month, all at on-demand rates. An agent proposes a 3-year EC2 Instance Savings Plan for `m6i` in us-east-1, sized to the p95 of hourly spend.',
    },
    {
      kind: 'p',
      text: 'The platform team plans to move `orders-api` to Graviton (`m7g`) and two batch jobs to Fargate next quarter. You must decide what to buy, and how much.',
    },
  ],
  segments: [
    {
      id: '31.2.s1',
      heading: 'The four models',
      blocks: [
        {
          kind: 'p',
          text: '{{term:on-demand-pricing|On-demand pricing}} is the base: no commitment, billed per second for most Linux instances. A {{term:commitment-discount|commitment discount}} lowers the rate when you promise spend or usage for 1 or 3 years.',
        },
        {
          kind: 'p',
          text: '{{term:spot-instance|Spot}} sells spare capacity at up to 90% off, with a 2-minute {{term:spot-interruption-notice|interruption notice}} (20.5). The {{term:payment-option|payment option}} of a commitment is no upfront, partial upfront, or all upfront. More upfront gives a slightly larger discount.',
        },
        {
          kind: 'table',
          head: ['Model', 'Discount (up to)', 'Term', 'Flexibility', 'Capacity held', 'Interruption'],
          rows: [
            ['On-demand', '0%', 'None', 'Full', 'No', 'No'],
            ['Compute Savings Plan', '66%', '1 or 3 years', 'Any family, region, Fargate, Lambda', 'No', 'No'],
            ['EC2 Instance Savings Plan', '72%', '1 or 3 years', 'One family in one region', 'No', 'No'],
            ['Standard RI (regional)', '72%', '1 or 3 years', 'Sizes in one family', 'No', 'No'],
            ['Zonal RI or ODCR', 'RI discount / none', 'RI term / open', 'One type in one zone', 'Yes', 'No'],
            ['Spot', '90%', 'None', 'Any type with capacity', 'No', '2-minute notice'],
          ],
        },
      ],
    },
    {
      id: '31.2.s2',
      heading: 'Savings Plans and Reserved Instances',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:savings-plan|Savings Plan}} is a promise of dollars per hour. A {{term:compute-savings-plan|Compute Savings Plan}} follows the workload across families, regions, Fargate, and Lambda. An {{term:ec2-instance-savings-plan|EC2 Instance Savings Plan}} gives a deeper discount but fixes the family and the region.',
        },
        {
          kind: 'p',
          text: 'A {{term:reserved-instance|Reserved Instance}} fixes more attributes. RIs also exist for RDS, ElastiCache, OpenSearch, and Redshift. A {{term:database-savings-plan|Database Savings Plan}} covers many managed databases with a 1-year term; check the current discount for each service.',
        },
        {
          kind: 'table',
          head: ['Commitment', 'Family change', 'Region change', 'Compute model change', 'Maximum discount'],
          rows: [
            ['Compute SP', 'Yes', 'Yes', 'Yes (Fargate, Lambda)', '66%'],
            ['EC2 Instance SP', 'No', 'No', 'No', '72%'],
            ['Standard RI', 'No (size only)', 'No', 'No', '72%'],
            ['Convertible RI', 'By exchange', 'No', 'No', '66%'],
            ['Database SP', 'Engine and class flexibility (check)', 'Yes (check)', 'Managed databases only', 'Check current rates'],
          ],
        },
        {
          kind: 'table',
          head: ['Concept', 'AWS', 'GCP', 'Azure', 'Review note'],
          rows: [
            ['Commitment discount', 'Savings Plans, RIs', 'Committed use discounts (resource-based, spend-based)', 'Reservations, savings plan for compute', 'GCP sustained use discounts apply automatically. Do not count them twice.'],
            ['Capacity reservation', 'ODCR, zonal RI', 'Compute Engine reservations', 'On-demand capacity reservations', 'You pay for an idle reservation.'],
            ['Spare capacity', 'Spot, 2-minute notice', 'Spot VMs, about 30 s notice', 'Spot VMs, about 30 s notice', 'A checkpoint that takes 2 minutes loses work on GCP and Azure.'],
          ],
        },
      ],
    },
    {
      id: '31.2.s3',
      heading: 'How a commitment applies each hour',
      blocks: [
        {
          kind: 'p',
          text: 'Each hour, the {{term:hourly-commitment|hourly commitment}} covers eligible usage at the discounted rate. Usage above it pays on-demand. An unused part is lost in that hour and does not roll over.',
        },
        { kind: 'diagram', diagramId: 'd31-2-commit-hour', caption: 'Step through a floor hour, a peak hour, and a holiday hour.' },
        {
          kind: 'metric',
          chart: {
            title: 'orders-api instances per hour, one week',
            unit: 'instances',
            x: ['Mon 03', 'Mon 14', 'Tue 03', 'Tue 14', 'Wed 03', 'Wed 14', 'Sat 03', 'Sat 14', 'Sun 03'],
            series: [{ label: 'running instances', points: [40, 100, 41, 98, 40, 101, 40, 52, 28] }],
            threshold: { value: 40, label: 'commitment (floor)' },
          },
        },
        {
          kind: 'p',
          text: '{{term:commitment-coverage|Coverage}} is the share of eligible usage that the commitment covers. {{term:commitment-utilization|Utilization}} is the share of the commitment that you used. With discount d, the commitment costs less than on-demand only when utilization is above 1 − d.',
        },
        {
          kind: 'p',
          text: 'Apply the same rule to each extra dollar of commitment. That dollar pays off only if usage is above it in more than 1 − d of all hours. So size to the floor of hourly usage over 30 to 90 days, not to the peak or the average.',
        },
        {
          kind: 'ask',
          question: 'An agent sizes a commitment with a 50% discount to the p95 of hourly usage. In which share of hours is the top slice of that commitment used?',
          answer:
            'Usage is above p95 in only 5% of hours. The top slice is lost in the other 95% of hours. The rule needs that slice to be used in more than 50% of hours, so the commitment is far too large.',
        },
      ],
    },
    {
      id: '31.2.s4',
      heading: 'Discounts are not capacity',
      blocks: [
        {
          kind: 'p',
          text: 'Savings Plans and {{term:regional-ri|regional RIs}} give a price, not capacity. A {{term:zonal-ri|zonal RI}} or an {{term:on-demand-capacity-reservation|On-Demand Capacity Reservation}} holds capacity in one zone. You pay for it while it is idle.',
        },
        { kind: 'diagram', diagramId: 'd31-2-discount-capacity', caption: 'Step through a zone failure that needs new launches.' },
        {
          kind: 'notice',
          level: 'warning',
          text: 'A design that must launch capacity during a zone failure (26.8) needs a capacity reservation, or enough running capacity before the failure. A Savings Plan does not help. During a large zone event, launches can fail with {{term:insufficient-capacity-error|`InsufficientInstanceCapacity`}}.',
        },
        {
          kind: 'p',
          text: 'Spot fits work that is stateless, interruptible, and saves checkpoints. Use many {{term:capacity-pool|capacity pools}}: several instance types in several zones, with the `price-capacity-optimized` strategy. Never keep the only copy of state on Spot.',
        },
        {
          kind: 'ask',
          question: 'Why is a 3-year EC2 Instance Savings Plan a risk when the roadmap moves a service to Graviton next quarter?',
          answer:
            'The plan covers only the `m6i` family. After the move, the `m7g` usage gets no discount, and the `m6i` commitment has little usage left. You pay the commitment for almost three more years, or delay the move to "use up" the plan.',
        },
      ],
    },
  ],
  worked: {
    title: 'Select a pricing model for three workloads',
    problem: [
      {
        kind: 'p',
        text: 'Select a pricing model for each workload and calculate the monthly savings. Assume `m7i.xlarge` at $0.2016 per hour on-demand. A 1-year Compute Savings Plan is 28% lower, and Spot is 65% lower. Check the current rates before a purchase.',
      },
      {
        kind: 'list',
        items: [
          '`orders-api`: a floor of 40 instances all day, plus 60 instances for 10 hours on 22 weekdays.',
          '`report-batch`: 30 instances for 6 hours each night, with checkpoints.',
          '`ledger-db`: one RDS primary.',
          'Roadmap: `orders-api` moves to Graviton, and two batch jobs move to Fargate next quarter.',
        ],
      },
    ],
    steps: [
      {
        text: 'The floor is 40 instances, so commit 40 × $0.2016 × 0.72 = $5.81 per hour.',
        fade: 0,
      },
      {
        text: 'Floor savings: 40 × 730 h × $0.2016 × 0.28 ≈ $1,650 per month.',
        fade: 1,
      },
      {
        text: 'Peak: 60 × 10 × 22 = 13,200 instance-hours. A commitment for them is used 13,200 ÷ (60 × 730) ≈ 30% of hours. That is below 1 − 0.28 = 72%, so keep the peak on-demand.',
        fade: 2,
      },
      {
        text: '`report-batch` on Spot: 30 × 6 × 30 = 5,400 hours × $0.2016 × 0.65 ≈ $710 saved per month.',
        fade: 1,
      },
      {
        text: '`ledger-db`: an RDS Reserved Instance or a Database Savings Plan. Never Spot, because it holds the only copy of the ledger.',
        fade: 0,
      },
      {
        text: 'Select a Compute Savings Plan, not an EC2 Instance Savings Plan. The Graviton move and the Fargate move both stay covered.',
        fade: 2,
      },
      {
        text: 'State the risk: if the floor falls below 40 instances, the unused part of $5.81 is lost each hour. Buy in small steps each quarter.',
        fade: 0,
      },
    ],
    result:
      'Compute Savings Plan for the 40-instance floor saves about $1,650 per month. Spot for the batch saves about $710. The peak stays on-demand, and the database gets a database commitment.',
  },
  failureModes: [
    {
      title: 'Commitment sized to the peak',
      symptom: 'On-demand spend does not fall as the forecast said, and the finance team asks why the plan saves less than promised.',
      signals:
        'The Savings Plans utilization report shows 61% each night and on weekends, and 100% only on weekday afternoons. The commitment equals the p95 of hourly spend.',
      fix: 'Size the next purchase to the floor. Use a {{term:purchase-ladder|purchase ladder}}: buy in small steps each quarter, so that terms end at different times.',
    },
    {
      title: 'Commitment blocks a migration',
      symptom: 'The team delays the Graviton move by a year "to use up the plan".',
      signals:
        'After the first services move to `m7g`, the EC2 Instance Savings Plan utilization for `m6i` falls to 20%. The new `m7g` usage shows as on-demand in Cost Explorer.',
      fix: 'Use Compute Savings Plans for workloads that can change family or compute model. Record the planned changes before each purchase.',
    },
    {
      title: 'Spot used for state',
      symptom: 'Checkout latency rises to 4 s and the database is close to saturation, with no deploy.',
      signals:
        'An `EC2 Spot Instance Interruption Warning` event for the self-managed Redis primary, then the cache miss rate at 100% and database CPU at 95%.',
      fix: 'Run single stateful nodes on On-Demand. Use Spot for workers with checkpoints and many capacity pools.',
    },
  ],
  drill: {
    id: '31.2.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'c', 'd'],
    prompt:
      'An agent wrote a commitment purchase plan for two accounts and the Terraform for two Auto Scaling groups. Mark every line with a cost or capacity defect. Approve the parts that are correct.',
    artifact: {
      title: 'Compute commitment purchase plan and terraform/asg.tf (agent output)',
      language: 'markdown',
      lines: [
        '# Compute commitment purchase plan',
        '',
        '## Inputs',
        '- Source: Cost Explorer, hourly granularity, last 90 days, on-demand-equivalent EC2 spend.',
        '- Roadmap Q3: orders-api moves to Graviton (m7g); report-batch and invoice-render move to Fargate.',
        '',
        '## Hourly usage, on-demand equivalent ($/h)',
        '| Account | min | p5 | p50 | p95 | max |',
        '|---|---|---|---|---|---|',
        '| A (prod-core) | 31.20 | 33.00 | 44.80 | 60.00 | 64.10 |',
        '| B (prod-data) | 12.10 | 12.40 | 15.90 | 21.30 | 22.80 |',
        '',
        '## Purchase',
        '- Account A: EC2 Instance Savings Plan, family m6i, us-east-1, 3-year term, no upfront.',
        '- Account A size: p95 of hourly usage ($60.00/h), so a $30.00/h commitment at 50% off.',
        '- Account B: Compute Savings Plan, 1-year term, no upfront.',
        '- Account B size: 90-day floor (p5, $12.40/h), so an $8.93/h commitment at 28% off.',
        '',
        '## Expected result',
        '- Account A: the commitment is fully used in 95% of hours, so almost no commitment is lost.',
        '- Account B: the commitment is fully used in almost every hour; usage above it pays on-demand.',
        '- The account A plan also guarantees m6i capacity for orders-api if a zone fails.',
        '- Owner: platform-finops reviews coverage and utilization on the first Monday of each month.',
        '',
        '## terraform/asg.tf',
        'resource "aws_autoscaling_group" "orders_api" {',
        '  name                = "orders-api"',
        '  min_size            = 40',
        '  max_size            = 120',
        '  vpc_zone_identifier = module.vpc.private_subnets # 3 zones',
        '  launch_template {',
        '    id      = aws_launch_template.orders_m6i.id',
        '    version = "$Latest"',
        '  }',
        '  # zone-failover capacity: covered by the account A Savings Plan',
        '}',
        '',
        'resource "aws_autoscaling_group" "report_batch" {',
        '  name                = "report-batch"',
        '  min_size            = 0',
        '  max_size            = 40',
        '  vpc_zone_identifier = module.vpc.private_subnets # 3 zones',
        '  mixed_instances_policy {',
        '    instances_distribution {',
        '      on_demand_base_capacity                  = 0',
        '      on_demand_percentage_above_base_capacity = 0',
        '      spot_allocation_strategy                 = "price-capacity-optimized"',
        '    }',
        '    launch_template {',
        '      launch_template_specification {',
        '        launch_template_id = aws_launch_template.batch.id',
        '        version            = "$Latest"',
        '      }',
        '      override { instance_type = "m7i.xlarge" }',
        '      override { instance_type = "m6i.xlarge" }',
        '      override { instance_type = "m7a.xlarge" }',
        '      override { instance_type = "m6a.xlarge" }',
        '      override { instance_type = "m5.xlarge" }',
        '      override { instance_type = "m5a.xlarge" }',
        '      override { instance_type = "r7i.xlarge" }',
        '      override { instance_type = "r6i.xlarge" }',
        '    }',
        '  }',
        '}',
      ],
    },
    defects: [
      {
        lines: [15, 20],
        title: 'Account A commitment is sized to the p95, not to the floor',
        why: 'The floor (p5) is $33.00/h, 55% of the p95. Usage is above $60 in only 5% of hours, so the top slice of the commitment is lost in about 95% of hours. The claim on line 20 is the reverse of the truth.',
        fix: 'Size the commitment to about $33/h of on-demand-equivalent usage, which is $16.50/h at 50% off. Add more in later steps only if usage stays above it.',
      },
      {
        lines: [5, 14],
        title: 'The plan type blocks the roadmap',
        why: 'A 3-year EC2 Instance Savings Plan covers only `m6i` in us-east-1. Next quarter, orders-api moves to `m7g` and two jobs move to Fargate. Their usage gets no discount, and the `m6i` commitment stays for almost three years.',
        fix: 'Buy a Compute Savings Plan for account A, or wait until the migration is done. Prefer a 1-year term while the roadmap changes the compute mix.',
      },
      {
        lines: [22, 35],
        title: 'A Savings Plan is treated as a capacity reservation',
        why: 'A Savings Plan is a price discount and holds no capacity. During a zone failure, the orders-api group can fail to launch with `InsufficientInstanceCapacity`, and the zone-failure plan has no capacity behind it.',
        fix: 'Add On-Demand Capacity Reservations in each zone for the zone-loss share, or run that capacity all the time. Reference the reservation in the launch template.',
      },
    ],
    decoys: [
      {
        lines: [16, 17, 21],
        why: 'Account B is correct: a 1-year Compute Savings Plan sized to the 90-day floor, $12.40 × 0.72 = $8.93/h. It is used in almost every hour, and it survives the roadmap changes.',
      },
      {
        lines: [45, 47],
        why: 'All Spot with `price-capacity-optimized` over 8 instance types in 3 zones is correct for checkpointed batch work. The many pools decrease interruptions.',
      },
    ],
    explanation:
      'Two defects need two parts of the note: the size against the usage table, and the plan type against the roadmap. The third needs the note and the Terraform. Account B and the batch group are correct and must be approved.',
  },
  retrieval: [
    {
      id: '31.2.r1',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'A service runs a floor of 20 `m7i.xlarge` instances all month at $0.2016 per hour on-demand. A 1-year Compute Savings Plan is 28% lower. Estimate the monthly savings of a commitment sized to the floor. Use 730 hours per month.',
      unit: '$ per month',
      answer: 824,
      tolerance: { kind: 'ratio', factor: 1.5 },
      steps: [
        'On-demand cost of the floor: 20 × 730 × $0.2016 ≈ $2,943.',
        'Savings at 28%: $2,943 × 0.28 ≈ $824 per month.',
        'Commitment: 20 × $0.2016 × 0.72 ≈ $2.90 per hour.',
      ],
      explanation:
        'Savings on the floor are instance-hours × on-demand rate × discount. The floor is used in every hour, so none of the commitment is lost.',
    },
    {
      id: '31.2.r2',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d', 'c'],
      prompt:
        'A 3-year plan gives 35% off on-demand. What is the lowest commitment utilization, in percent, at which the plan still costs less than on-demand?',
      unit: '%',
      answer: 65,
      tolerance: { kind: 'abs', value: 1 },
      steps: [
        'You pay 0.65 of the on-demand price for the full commitment.',
        'On-demand for the used part costs u × 1.0.',
        'The plan is cheaper when 0.65 < u, so above 65% utilization.',
      ],
      explanation: 'The threshold is 1 − d. A deeper discount accepts lower utilization, but a longer term increases the risk that usage falls.',
    },
    {
      id: '31.2.r3',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c'],
      justify: true,
      prompt:
        '`search-indexer` runs 50 instances for 4 hours each night. It saves a checkpoint every 10 minutes, and any 4 vCPU, 16 GB instance type works. Which pricing model do you select? Give your reason.',
      options: [
        {
          id: 'a',
          text: 'Spot over many instance types and three zones, with `price-capacity-optimized`.',
          correct: true,
          why: 'The work is interruptible and saves checkpoints, so an interruption loses at most 10 minutes. Many pools decrease interruptions. Savings are often 60–70%.',
        },
        {
          id: 'b',
          text: 'A 3-year EC2 Instance Savings Plan for the 50 instances.',
          correct: false,
          why: 'The fleet runs 4 of 24 hours, so the commitment is used about 17% of hours. That is far below 1 − d, and the plan costs more than on-demand.',
        },
        {
          id: 'c',
          text: 'On-Demand Capacity Reservations for 50 instances.',
          correct: false,
          why: 'You pay for the reservation all 24 hours at on-demand rates. The job does not need held capacity, because it can wait or move to other types.',
        },
        {
          id: 'd',
          text: 'On-demand, because Spot is not reliable.',
          correct: false,
          why: 'Checkpoints make interruptions cheap for this job. On-demand pays about three times more for a reliability that the job does not need.',
        },
      ],
      explanation:
        'Short daily runs never fit a commitment. Spot fits work that is interruptible, saves checkpoints, and can use many instance types.',
    },
    {
      id: '31.2.r4',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a', 'c'],
      prompt:
        'A team plans to launch 30 more instances in zones b and c when zone a fails. Its only preparation is a Compute Savings Plan that covers 30 more instances. A large zone event happens. What is the most likely result?',
      options: [
        {
          id: 'a',
          text: 'Some launches fail with `InsufficientInstanceCapacity`, and the service runs with less capacity than planned.',
          correct: true,
          why: 'Many customers launch in the surviving zones at the same time. A Savings Plan gives a price and no launch slots.',
        },
        {
          id: 'b',
          text: 'AWS gives the launches priority because the account has a Savings Plan.',
          correct: false,
          why: 'Savings Plans have no effect on capacity or priority. Only capacity reservations and zonal RIs hold slots.',
        },
        {
          id: 'c',
          text: 'The launches succeed, and the Savings Plan covers them at the discounted rate.',
          correct: false,
          why: 'The discount applies only if the launch succeeds. Capacity is not certain during a zone event.',
        },
        {
          id: 'd',
          text: 'The Savings Plan moves the instances from zone a to zone b.',
          correct: false,
          why: 'A Savings Plan is billing only. It never moves or starts instances.',
        },
      ],
      explanation:
        'Static stability means the capacity runs before the failure, or a reservation holds it. A discount is not a plan for capacity.',
    },
    {
      id: '31.2.r5',
      type: 'choice',
      exercise: 'recall',
      proofs: ['b', 'c'],
      prompt:
        'Next year a team moves `orders-api` from `m6i` to `m7g`, and two jobs from EC2 to Fargate, all in us-east-1. Which commitment still covers all of this usage after the moves?',
      options: [
        {
          id: 'a',
          text: 'A Compute Savings Plan.',
          correct: true,
          why: 'It covers EC2 in any family and region, plus Fargate and Lambda.',
        },
        {
          id: 'b',
          text: 'An EC2 Instance Savings Plan for `m6i`.',
          correct: false,
          why: 'It covers only the `m6i` family. The `m7g` and Fargate usage gets no discount.',
        },
        {
          id: 'c',
          text: 'A Standard Reserved Instance for `m6i.xlarge`.',
          correct: false,
          why: 'A Standard RI cannot change family and never covers Fargate.',
        },
        {
          id: 'd',
          text: 'A Convertible Reserved Instance.',
          correct: false,
          why: 'You can exchange it for `m7g`, but it never covers Fargate. The exchange is also manual work.',
        },
      ],
      explanation: 'Record the planned changes of family, compute model, and region before a purchase. Select the commitment type that survives them.',
    },
  ],
  checklist: [
    'Is the commitment sized to the hourly floor over 30–90 days, not to the peak or the average?',
    'Does the commitment type allow every planned change of family, compute model, and region in its term?',
    'Does any design count on a Savings Plan or a regional RI for capacity?',
    'Is Spot used only for interruptible work with checkpoints and many capacity pools?',
    'Does the plan report coverage and utilization, with an owner who reviews them each month?',
  ],
  glossary: [
    'on-demand-pricing',
    'commitment-discount',
    'reserved-instance',
    'regional-ri',
    'zonal-ri',
    'savings-plan',
    'compute-savings-plan',
    'ec2-instance-savings-plan',
    'database-savings-plan',
    'hourly-commitment',
    'commitment-coverage',
    'commitment-utilization',
    'payment-option',
    'on-demand-capacity-reservation',
    'purchase-ladder',
  ],
};
