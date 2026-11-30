import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'break-even-point',
    term: 'Break-even point',
    definition:
      'The usage level, such as requests per second or GB per month, at which two options cost the same. Below it one option is cheaper; above it the other is.',
  },
  {
    id: 'cost-curve',
    term: 'Cost curve',
    definition:
      'The monthly cost of one option as a function of traffic. It is a fixed floor plus a marginal cost per unit, with steps where capacity comes in blocks.',
  },
  {
    id: 'fixed-floor',
    term: 'Fixed floor',
    definition:
      'The cost of an option at zero traffic, for example two tasks for two zones and a load balancer. Request pricing has no floor; capacity pricing has one.',
  },
  {
    id: 'marginal-cost',
    term: 'Marginal cost',
    definition: 'The cost of one more unit of traffic, for example the monthly cost of one more request per second.',
  },
  {
    id: 'step-cost',
    term: 'Step cost',
    definition:
      'A cost that rises in blocks, not smoothly, because capacity comes in units such as one more task, instance, or shard.',
  },
  {
    id: 'like-for-like-comparison',
    term: 'Like-for-like comparison',
    definition:
      'A comparison that includes every line that differs between the options, such as the front door, NAT, logs, and the minimum capacity per zone. It removes only the lines that are truly equal.',
  },
  {
    id: 'one-time-cost',
    term: 'One-time cost',
    definition:
      'The cost of a change that you pay once: engineer time, a parallel run of both systems, data migration, and the risk of the move.',
  },
  {
    id: 'payback-period',
    term: 'Payback period',
    definition: 'The one-time cost of a change divided by its monthly saving. It is the number of months before the change pays for itself.',
  },
  {
    id: 'compound-growth-forecast',
    term: 'Compound growth forecast',
    definition:
      'A forecast in which traffic grows by a fixed percentage each month, so traffic after n months is A × (1 + g)^n. It grows faster than a linear forecast with the same first-month increase.',
  },
  {
    id: 'crossing-month',
    term: 'Crossing month',
    definition:
      'The month in which forecast traffic passes the break-even point. With compound growth g from traffic A to break-even B, it is n = ln(B ÷ A) ÷ ln(1 + g).',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd31-6-like-for-like',
    title: 'Compare like with like',
    cols: 3,
    rows: 4,
    nodes: [
      { id: 'gw', kind: 'note', label: 'API Gateway', sub: '$1.00 per M req', col: 0, row: 0 },
      { id: 'fn', kind: 'note', label: 'Lambda', sub: '$0.53 per M req', col: 0, row: 1 },
      { id: 'll', kind: 'note', label: 'Logs', sub: 'same bytes', col: 0, row: 2 },
      { id: 'alb', kind: 'note', label: 'ALB', sub: '$16.43 + LCU', col: 2, row: 0 },
      { id: 'tk', kind: 'note', label: 'Fargate tasks', sub: 'min 1 per zone', col: 2, row: 1 },
      { id: 'fl', kind: 'note', label: 'Logs', sub: 'same bytes', col: 2, row: 2 },
      { id: 'eg', kind: 'note', label: 'Internet egress', sub: 'equal: remove', col: 1, row: 3 },
    ],
    edges: [
      { id: 'm1', from: 'gw', to: 'alb', kind: 'link', label: 'front door' },
      { id: 'm2', from: 'fn', to: 'tk', kind: 'link', label: 'compute' },
      { id: 'm3', from: 'll', to: 'fl', kind: 'link', label: 'equal' },
    ],
    groups: [
      { id: 'gl', label: 'Lambda path', col: 0, row: 0, w: 1, h: 3 },
      { id: 'gf', label: 'Fargate path', col: 2, row: 0, w: 1, h: 3 },
    ],
    steps: [
      {
        caption: 'Match the front doors. API Gateway bills per request. The ALB bills per hour plus LCUs from processed bytes.',
        active: ['gw', 'alb', 'm1'],
      },
      {
        caption: 'Match the compute. Lambda bills per request. Fargate bills per task-hour, with at least one task in each zone that you serve.',
        active: ['fn', 'tk', 'm2'],
      },
      {
        caption: 'Remove only the lines that are equal for both options, such as internet egress and log bytes.',
        active: ['ll', 'fl', 'eg', 'm3'],
      },
      {
        caption: 'An agent note that keeps API Gateway but drops the ALB favors containers. The break-even then moves by 2× or more.',
        active: ['gw', 'alb'],
        failed: ['alb'],
      },
    ],
  },
  {
    id: 'd31-6-payback',
    title: 'Payback of a migration',
    cols: 3,
    rows: 1,
    nodes: [
      { id: 'm0', kind: 'note', label: 'Month 0', sub: '−$12,000 move', col: 0, row: 0 },
      { id: 'mn', kind: 'note', label: 'Months 1 to n', sub: '+saving per month', col: 1, row: 0 },
      { id: 'pb', kind: 'note', label: 'Payback month', sub: 'cumulative = 0', col: 2, row: 0 },
    ],
    edges: [
      { id: 'p1', from: 'm0', to: 'mn', kind: 'link', label: 'then' },
      { id: 'p2', from: 'mn', to: 'pb', kind: 'link', label: 'sum' },
    ],
    steps: [
      {
        caption: 'Month 0: the move costs 3 engineer-weeks and a parallel run, about $12,000. The cumulative result starts below zero.',
        active: ['m0'],
        failed: ['m0'],
      },
      {
        caption: 'Each month after the move adds the monthly saving. At 60 requests/s the saving is about $140; at 600 requests/s it is about $2,050.',
        active: ['mn', 'p1'],
      },
      {
        caption: 'The payback month is where the cumulative result reaches zero: 86 months at $140 per month, 6 months at $2,050 per month.',
        active: ['pb', 'p2'],
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '31.6',
  title: 'Break-even analysis',
  minutes: 24,
  objectives: [
    'Calculate the traffic level where two compute options cost the same, and select one for a growth forecast.',
    'Include the fixed floor, the step costs, the front-door lines, and the one-time migration cost, and calculate the payback period.',
    'Write a decision note with the break-even number, the forecast month when traffic crosses it, and a revisit trigger.',
  ],
  pretest: [
    {
      id: '31.6.p1',
      type: 'choice',
      exercise: 'estimate',
      prompt:
        'Option A costs $4.00 per month for each request/s, with no floor. Option B costs $100 per month plus $1.50 for each request/s. At about what traffic do they cost the same?',
      options: [
        {
          id: 'a',
          text: 'About 40 requests/s.',
          correct: true,
          why: '4.00 × r = 100 + 1.50 × r gives r = 100 ÷ 2.50 = 40.',
        },
        {
          id: 'b',
          text: 'About 25 requests/s.',
          correct: false,
          why: 'This divides the floor by the full $4.00 and forgets the marginal cost of option B. Below 40 requests/s, A is still cheaper.',
        },
        {
          id: 'c',
          text: 'About 67 requests/s.',
          correct: false,
          why: 'This divides the floor by B’s marginal cost. The break-even uses the difference of the two marginal costs.',
        },
        {
          id: 'd',
          text: 'They never cost the same.',
          correct: false,
          why: 'A has the higher slope and B has the higher floor, so the lines must cross.',
        },
      ],
      explanation: 'Break-even = difference in floors ÷ difference in marginal costs.',
    },
    {
      id: '31.6.p2',
      type: 'choice',
      exercise: 'estimate',
      prompt: 'A migration saves $150 per month and costs $12,000 once in engineer time. What is the payback period?',
      options: [
        {
          id: 'a',
          text: '80 months.',
          correct: true,
          why: '$12,000 ÷ $150 = 80 months, almost 7 years.',
        },
        {
          id: 'b',
          text: 'Immediately, because the saving starts in the first month.',
          correct: false,
          why: 'The saving starts, but the one-time cost comes first. The move is a loss until the cumulative saving passes $12,000.',
        },
        {
          id: 'c',
          text: '8 months.',
          correct: false,
          why: 'This is off by 10×. Check the division: 12,000 ÷ 150 = 80.',
        },
        {
          id: 'd',
          text: '12 months, because migrations always pay back in a year.',
          correct: false,
          why: 'No such rule exists. Payback depends on the saving and the one-time cost.',
        },
      ],
      explanation: 'Payback period = one-time cost ÷ monthly saving. A small saving can make a correct break-even a bad decision.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: '`quote-api` runs on API Gateway HTTP API and Lambda at 15 requests/s. The bill is about $60 per month.',
    },
    {
      kind: 'p',
      text: 'An agent proposes "move to Fargate now, because containers are cheaper at scale" (20.6). The product forecast is 10% traffic growth per month. The move takes 3 engineer-weeks. You must decide, and write the decision note.',
    },
  ],
  segments: [
    {
      id: '31.6.s1',
      heading: 'Cost curves',
      blocks: [
        {
          kind: 'p',
          text: 'Write each option as a {{term:cost-curve|cost curve}}: cost per month = {{term:fixed-floor|fixed floor}} + {{term:marginal-cost|marginal cost}} × traffic. Add a {{term:step-cost|step cost}} where capacity comes in blocks, such as one more task per 100 requests/s.',
        },
        {
          kind: 'p',
          text: '{{term:request-pricing|Request pricing}} has no floor and a high slope. {{term:capacity-pricing|Capacity pricing}} has a floor and a low slope in steps. The {{term:break-even-point|break-even point}} is the traffic where the two curves cross.',
        },
        {
          kind: 'metric',
          chart: {
            title: 'quote-api monthly cost by traffic (requests/s)',
            unit: '$ per month',
            x: ['5', '15', '23', '40', '60', '150', '300', '600'],
            series: [
              { label: 'API Gateway + Lambda', points: [20, 60, 92, 161, 241, 603, 1206, 2412] },
              { label: 'ALB + Fargate (min 2 tasks)', points: [90, 92, 93, 97, 101, 120, 188, 359] },
            ],
          },
        },
        {
          kind: 'ask',
          question: 'The curves cross at about 23 requests/s. Why does the gap grow so fast above 300 requests/s?',
          answer:
            'The Lambda path adds about $4.02 for each request/s. The Fargate path adds about $0.21 for the ALB and $0.36 per request/s in task steps. The slopes differ by about 7×, so the gap grows with every request.',
        },
      ],
    },
    {
      id: '31.6.s2',
      heading: 'Compare like with like',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:like-for-like-comparison|like-for-like comparison}} includes every line that differs between the options. These are the front door, NAT, logs if they differ, and the minimum capacity per zone. Remove only the lines that are equal, such as internet egress.',
        },
        { kind: 'diagram', diagramId: 'd31-6-like-for-like', caption: 'Step through the matched lines of the two paths.' },
        {
          kind: 'notice',
          level: 'caution',
          text: 'A comparison of one function with one task, with no front door and no zone floor, moves the break-even by 2× or more. Check the counts in the Terraform of both options, not in the note.',
        },
      ],
    },
    {
      id: '31.6.s3',
      heading: 'One-time cost and payback',
      blocks: [
        {
          kind: 'p',
          text: 'A move has a {{term:one-time-cost|one-time cost}}: engineer time, a parallel run, and risk. The {{term:payback-period|payback period}} is the one-time cost ÷ the monthly saving. Traffic can cross the break-even next month, and the payback can still take years.',
        },
        { kind: 'diagram', diagramId: 'd31-6-payback', caption: 'Step from the migration cost to the payback month.' },
        {
          kind: 'ask',
          question: 'Why does a container service often have a running cost that the break-even table does not show?',
          answer:
            'The new service adds an on-call surface, image patching, scaling policies, and platform upgrades. These cost engineer hours each month. Add them to the Fargate path, or the saving looks larger than it is.',
        },
      ],
    },
    {
      id: '31.6.s4',
      heading: 'Growth forecast and the revisit trigger',
      blocks: [
        {
          kind: 'p',
          text: 'With a {{term:compound-growth-forecast|compound growth forecast}} of g per month, traffic reaches break-even B from today’s A after n = ln(B ÷ A) ÷ ln(1 + g) months. That n is the {{term:crossing-month|crossing month}}. A linear forecast with the same first-month increase gives a later month.',
        },
        {
          kind: 'table',
          head: ['Month', 'Traffic (req/s)', 'Lambda path', 'Fargate path', 'Cumulative Fargate saving (before the one-time cost)'],
          rows: [
            ['0', '15', '$60', '$92', '−$31'],
            ['5', '24', '$97', '$94', '−$90'],
            ['12', '47', '$189', '$98', '+$250'],
            ['18', '83', '$335', '$106', '+$1,240'],
          ],
        },
        {
          kind: 'p',
          text: 'A forecast is uncertain, so the {{term:decision-note|decision note}} names a trigger as a number. For example: "move when traffic stays above 300 requests/s for 4 weeks", with an owner who checks it.',
        },
        {
          kind: 'list',
          items: [
            'NAT processing against an {{term:interface-endpoint|interface endpoint}} (17.4): hourly endpoint cost ÷ per-GB difference.',
            'Commitment against on-demand (31.2): the 1 − d utilization threshold.',
            'Managed against {{term:self-managed|self-managed}} (21.6): include the engineer hours and the {{term:exit-cost|exit cost}}.',
          ],
        },
        {
          kind: 'ask',
          question: 'Traffic crosses the break-even in month 5. Why is "move in month 5" still the wrong decision?',
          answer:
            'At the break-even the saving is zero, so the payback is infinite. The move pays only when the saving times the remaining months passes the one-time cost. Set the trigger where the payback is short, for example 12 months.',
        },
      ],
    },
  ],
  worked: {
    title: 'Break-even for quote-api',
    problem: [
      {
        kind: 'p',
        text: 'Find the break-even traffic between Lambda with API Gateway and Fargate with an ALB for `quote-api`. Decide for a forecast of 10% growth per month from 15 requests/s. Use 2,628,000 s per month.',
      },
      {
        kind: 'list',
        items: [
          'Lambda (512 MB, 40 ms): $0.00000053 per request. API Gateway HTTP API: $1.00 per million.',
          'Fargate task (1 vCPU, 2 GB): $36.04 per month, 100 requests/s at a 50% CPU target. Two zones, so at least 2 tasks.',
          'ALB: $16.43 per month plus LCUs. 10 KB per request, so about $0.21 per month for each request/s.',
          'One-time cost of the move: 3 engineer-weeks, about $12,000.',
        ],
      },
    ],
    steps: [
      {
        text: 'Lambda path for each request/s: 2,628,000 × ($0.00000053 + $0.000001) ≈ $4.02 per month.',
        fade: 0,
      },
      {
        text: 'Fargate floor: 2 tasks = $72.08, plus the ALB at $16.43, so about $88.50. The LCUs add about $0.21 for each request/s.',
        fade: 0,
      },
      {
        text: 'Break-even: $88.50 ÷ ($4.02 − $0.21) ≈ 23 requests/s. With no front-door lines, it would be $72 ÷ $1.39 ≈ 52 requests/s.',
        fade: 1,
      },
      {
        text: 'Crossing month from 15 requests/s at 10% growth: ln(23 ÷ 15) ÷ ln(1.1) ≈ 4.5 months.',
        fade: 1,
      },
      {
        text: 'At 60 requests/s the saving is about $241 − $101 = $140 per month. Payback: $12,000 ÷ $140 ≈ 86 months.',
        fade: 2,
      },
      {
        text: 'At 600 requests/s: Lambda path about $2,410. Fargate: 6 tasks $216 plus ALB about $142, so about $358. Saving about $2,050 per month, payback about 6 months.',
        fade: 0,
      },
      {
        text: 'Decision: stay on Lambda. Move when traffic stays above about 300 requests/s for 4 weeks, where the payback is near 12 months. Owner: the quote-api tech lead.',
        fade: 2,
      },
    ],
    result:
      'The break-even is about 23 requests/s and traffic crosses it in about 5 months. The saving near the break-even is too small to pay for the move, so the decision is a trigger at about 300 requests/s.',
  },
  failureModes: [
    {
      title: 'Move before payback',
      symptom: 'After the move, the bill falls by $100 per month, and the team has a new service to run.',
      signals:
        'The migration took 3 weeks. The new service adds an on-call rotation and a quarterly platform upgrade task. The decision note has no payback line.',
      fix: 'Add a payback rule to the decision template. Compare the one-time cost with the saving over 12 months.',
    },
    {
      title: 'Break-even from incomplete lines',
      symptom: 'The forecast saving is $1,800 per month; the real saving is $600.',
      signals:
        'The first bill after the move shows ALB hours and LCUs, NAT data, and 3 tasks in 3 zones. None of these lines was in the comparison.',
      fix: 'Use a like-for-like line table, and review it against the Terraform of both options.',
    },
    {
      title: 'Trigger never checked',
      symptom: 'Lambda costs $9,000 per month, and nobody asks why.',
      signals:
        'Traffic passed the break-even a year ago. The decision note named a trigger, but no alarm or report checks it, and the owner left the team.',
      fix: 'Put an alarm or a monthly report on the trigger metric. Name a role, not a person, as the owner in the decision note.',
    },
  ],
  drill: {
    id: '31.6.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'c', 'd'],
    prompt:
      'An agent wrote a break-even note for `quote-api` and the Terraform for the proposed ECS service. Mark every line with a cost or decision defect. Approve the parts that are correct.',
    artifact: {
      title: 'quote-api break-even note and terraform/ecs.tf (agent output)',
      language: 'markdown',
      lines: [
        '# quote-api: Lambda or Fargate',
        '## Inputs',
        '- Today: 15 requests/s average on API Gateway HTTP API + Lambda (512 MB, 40 ms).',
        '- Product forecast: traffic grows 10% per month for the next 18 months.',
        '- Fargate task: 1 vCPU, 2 GB, $36.04/month, serves 100 requests/s at a 50% CPU target.',
        '',
        '## Cost per month',
        '| Line | Lambda path | Fargate path |',
        '|---|---|---|',
        '| Front door | API Gateway, $1.00 per M requests | - |',
        '| Compute | $0.53 per M requests | 1 task x $36.04 |',
        '| Logs, internet egress | equal, removed | equal, removed |',
        '| Per 1 request/s | 2,628,000 x $0.00000153 = $4.02 | $0 until 100 requests/s |',
        '',
        '## Break-even and decision',
        '- Break-even: $36.04 / $4.02 = about 9 requests/s. We are above it already.',
        '- Forecast: traffic grows about +1.5 requests/s per month (15 -> 33 in 12 months).',
        '- Decision: move to Fargate now; the saving starts in the first month.',
        '',
        '## Side check: NAT gateway or a CloudWatch Logs interface endpoint',
        '- Endpoint: 3 zones x $0.01/h x 730 = $21.90/month, plus $0.01/GB.',
        '- Break-even: $21.90 / ($0.045 - $0.01) = about 626 GB/month through NAT.',
        '- Log traffic through NAT today: 1,400 GB/month, so the endpoint saves about $27/month.',
        '',
        '## terraform/ecs.tf',
        'resource "aws_lb" "quote" {',
        '  name               = "quote-api"',
        '  load_balancer_type = "application"',
        '  subnets            = module.vpc.public_subnets',
        '}',
        '',
        'resource "aws_ecs_service" "quote" {',
        '  name          = "quote-api"',
        '  cluster       = aws_ecs_cluster.main.id',
        '  launch_type   = "FARGATE"',
        '  desired_count = 3 # one task per zone',
        '  network_configuration { subnets = module.vpc.private_subnets }',
        '}',
        '',
        'resource "aws_appautoscaling_policy" "quote_cpu" {',
        '  name               = "quote-cpu-50"',
        '  policy_type        = "TargetTrackingScaling"',
        '  resource_id        = "service/main/quote-api"',
        '  scalable_dimension = "ecs:service:DesiredCount"',
        '  service_namespace  = "ecs"',
        '  target_tracking_scaling_policy_configuration {',
        '    predefined_metric_specification { predefined_metric_type = "ECSServiceAverageCPUUtilization" }',
        '    target_value = 50',
        '  }',
        '}',
      ],
    },
    defects: [
      {
        lines: [11, 36],
        title: 'The note prices one task, but Terraform runs three',
        why: 'Terraform sets `desired_count = 3`, one task per zone. The Fargate floor is $108, not $36.',
        fix: 'Price the floor as 3 × $36.04 = $108.12, or state why two zones are enough and change the Terraform.',
      },
      {
        lines: [10, 16, 26],
        title: 'The Lambda path has a front door; the Fargate path does not',
        why: 'The note adds API Gateway to Lambda but no ALB to Fargate, and Terraform creates an ALB. The break-even of 9 requests/s is wrong. With 3 tasks and the ALB it is ($108.12 + $16.43) ÷ ($4.02 − $0.21) ≈ 33 requests/s.',
        fix: 'Add the ALB line: $16.43 per month plus about $0.21 per request/s in LCUs. Recompute the break-even.',
      },
      {
        lines: [17],
        title: 'The forecast uses linear growth, but the input says 10% per month',
        why: 'With compound growth, traffic crosses 33 requests/s after ln(33 ÷ 15) ÷ ln(1.1) ≈ 8.3 months. The linear model says 12 months, so the crossing month is wrong.',
        fix: 'Use the stated compound model, and give the crossing month from it.',
      },
      {
        lines: [18],
        title: 'No one-time cost, no payback, and no revisit trigger',
        why: 'The move costs about 3 engineer-weeks. Near 33 requests/s the saving is close to zero, and at 83 requests/s in month 18 it is about $190, so payback takes years.',
        fix: 'Add the one-time cost and the payback. Decide to stay on Lambda, with a trigger such as "above 300 requests/s for 4 weeks" and an owner.',
      },
    ],
    decoys: [
      {
        lines: [21, 22, 23],
        why: 'The side check is correct. Three endpoint ENIs cost $21.90 per month, and each GB saves $0.035, so the break-even is about 626 GB. At 1,400 GB the saving is about $27 per month.',
      },
      {
        lines: [48],
        why: 'A 50% CPU target is correct. It keeps headroom for a zone loss and for the delay before new tasks start.',
      },
    ],
    explanation:
      'The cost defects need the note and the Terraform together. The decision defects need the note and its own inputs. The side check and the 50% target are correct and must be approved, or the review blocks good work.',
  },
  retrieval: [
    {
      id: '31.6.r1',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c', 'd'],
      justify: true,
      prompt:
        '`quote-api` is at 15 requests/s with 10% growth per month. The like-for-like break-even with Fargate is 23 requests/s. The move costs $12,000 once. At 300 requests/s the saving is about $1,000 per month. Which decision note do you approve? Give your reason.',
      options: [
        {
          id: 'a',
          text: 'Stay on Lambda. Break-even 23 requests/s, crossed in about 5 months. Move when traffic stays above 300 requests/s for 4 weeks (payback near 12 months). Owner: quote-api tech lead, monthly report.',
          correct: true,
          why: 'It states the break-even, the crossing month, the payback logic, a numeric trigger, and an owner with a check rhythm.',
        },
        {
          id: 'b',
          text: 'Move to Fargate in month 5, when traffic crosses the break-even.',
          correct: false,
          why: 'At the break-even the saving is zero, so the payback is infinite. The note ignores the one-time cost.',
        },
        {
          id: 'c',
          text: 'Move to Fargate now, because containers are cheaper at scale.',
          correct: false,
          why: 'This is a general rule, not a number for this service. The current traffic is below the break-even.',
        },
        {
          id: 'd',
          text: 'Stay on Lambda permanently, because serverless has no operations cost.',
          correct: false,
          why: 'At 600 requests/s, Lambda costs about $2,050 per month more. A decision with no trigger lets that cost grow unseen.',
        },
      ],
      explanation:
        'A good decision note gives the break-even, the crossing month, the payback, and a trigger as a number with an owner. The trigger turns a forecast into a check.',
    },
    {
      id: '31.6.r2',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'The request-priced path costs $3.00 per month for each request/s. The capacity-priced path has a floor of $150 per month and costs $0.50 per month for each request/s. Estimate the break-even traffic.',
      unit: 'requests/s',
      answer: 60,
      tolerance: { kind: 'abs', value: 2 },
      steps: [
        'Set the costs equal: 3.00 × r = 150 + 0.50 × r.',
        'Solve: r = 150 ÷ (3.00 − 0.50) = 60 requests/s.',
      ],
      explanation: 'Break-even = floor difference ÷ slope difference. Forgetting the slope of the capacity path gives 50. That error grows when the slopes are close.',
    },
    {
      id: '31.6.r3',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d', 'a'],
      prompt:
        'Traffic is 20 requests/s today and grows 8% per month, compounded. The break-even is 60 requests/s. In about how many months does traffic cross it?',
      unit: 'months',
      answer: 14.3,
      tolerance: { kind: 'ratio', factor: 1.25 },
      steps: [
        'n = ln(B ÷ A) ÷ ln(1 + g) = ln(60 ÷ 20) ÷ ln(1.08).',
        'ln(3) ≈ 1.099, ln(1.08) ≈ 0.077.',
        'n ≈ 1.099 ÷ 0.077 ≈ 14.3 months.',
      ],
      explanation: 'Compound growth triples traffic in about 14 months at 8%. A linear model with +1.6 requests/s per month would say 25 months.',
    },
    {
      id: '31.6.r4',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d', 'c'],
      prompt:
        'A move from a managed queue to a self-managed cluster saves $1,500 per month. It costs $18,000 once in engineer time and a parallel run. What is the payback period in months?',
      unit: 'months',
      answer: 12,
      tolerance: { kind: 'abs', value: 0.5 },
      steps: ['Payback = one-time cost ÷ monthly saving.', '$18,000 ÷ $1,500 = 12 months.'],
      explanation:
        'A 12-month payback is often acceptable. For self-managed systems, subtract the monthly engineer hours of the new system from the saving first (21.6).',
    },
    {
      id: '31.6.r5',
      type: 'defect',
      exercise: 'review',
      proofs: ['b', 'd'],
      prompt:
        'An agent wants to replace NAT traffic to Amazon ECR with interface endpoints. Review the note against the Terraform. Mark any line with a defect, or approve the work.',
      artifact: {
        title: 'ECR endpoints note and terraform/endpoints.tf (agent output)',
        language: 'markdown',
        lines: [
          '## Break-even: NAT or ECR interface endpoints',
          '- Endpoints: ecr.api and ecr.dkr, 1 zone x $0.01/h x 730 = $7.30/month each, $14.60 total.',
          '- Per GB: NAT $0.045, endpoint $0.01, so each GB saves $0.035.',
          '- Break-even: $14.60 / $0.035 = about 417 GB/month. Image pulls: 900 GB/month. Saving about $17/month.',
          '',
          '## terraform/endpoints.tf',
          'resource "aws_vpc_endpoint" "ecr" {',
          '  for_each            = toset(["ecr.api", "ecr.dkr"])',
          '  vpc_id              = module.vpc.vpc_id',
          '  service_name        = "com.amazonaws.us-east-1.${each.key}"',
          '  vpc_endpoint_type   = "Interface"',
          '  private_dns_enabled = true',
          '  subnet_ids          = module.vpc.private_subnets # 3 zones',
          '}',
        ],
      },
      defects: [
        {
          lines: [2, 13],
          title: 'The endpoints are priced for 1 zone, but Terraform places them in 3',
          why: 'An interface endpoint bills $0.01 per hour for each zone where it has a network interface. Two endpoints in 3 zones cost $43.80 per month, so the break-even is about 1,250 GB, above the 900 GB of pulls.',
          fix: 'Price 2 endpoints × 3 zones × $7.30 = $43.80. At 900 GB the endpoints cost about $12 per month more than NAT. Keep NAT for ECR, or wait for more volume.',
        },
      ],
      decoys: [
        {
          lines: [3],
          why: 'The per-GB values are correct: NAT processing is $0.045 per GB, and interface endpoint processing is $0.01 per GB.',
        },
      ],
      explanation:
        'The endpoint hour is per zone. A break-even that counts one zone while the Terraform uses three flips the decision. Image layers come from S3, so a free S3 gateway endpoint also matters here.',
    },
    {
      id: '31.6.r6',
      type: 'choice',
      exercise: 'recall',
      proofs: ['b'],
      prompt: 'You compare API Gateway with Lambda against an ALB with Fargate for one API. Which line can you remove from the comparison?',
      options: [
        {
          id: 'a',
          text: 'Internet egress of the responses.',
          correct: true,
          why: 'Both paths send the same bytes to the same clients at the same price, so the line is equal.',
        },
        {
          id: 'b',
          text: 'The ALB.',
          correct: false,
          why: 'The ALB is the front door of the Fargate path. It matches API Gateway, and removing it moves the break-even.',
        },
        {
          id: 'c',
          text: 'The minimum task count per zone.',
          correct: false,
          why: 'The floor is the main cost of the capacity path at low traffic. Without it, the break-even is far too low.',
        },
        {
          id: 'd',
          text: 'NAT data processing.',
          correct: false,
          why: 'A Fargate task in a private subnet can send image pulls and logs through NAT, while Lambda does not. It differs, so it stays.',
        },
      ],
      explanation: 'Remove only lines that are truly equal. Every line that differs must be in both paths.',
    },
  ],
  checklist: [
    'Does each option include its fixed floor, its steps, and its front-door lines?',
    'Are only the truly equal lines removed from the comparison?',
    'Does the note state the one-time cost and the payback period?',
    'Does the forecast use the stated growth model (compound or linear), and give the crossing month?',
    'Does the decision note name a revisit trigger as a number, with an owner?',
  ],
  glossary: [
    'break-even-point',
    'cost-curve',
    'fixed-floor',
    'marginal-cost',
    'step-cost',
    'like-for-like-comparison',
    'one-time-cost',
    'payback-period',
    'compound-growth-forecast',
    'crossing-month',
  ],
};
