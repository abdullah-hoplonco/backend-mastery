import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'auto-scaling-group',
    term: 'Auto Scaling group',
    definition:
      'A managed set of identical VMs made from one launch template, spread across subnets in several zones. It keeps the desired number of instances and replaces instances that fail a health check.',
    aws: 'EC2 Auto Scaling group (ASG)',
    gcp: 'Managed instance group (MIG) with autoscaler',
    azure: 'Virtual Machine Scale Sets (VMSS)',
  },
  {
    id: 'launch-template',
    term: 'Launch template',
    definition:
      'The recipe for each new instance of a group: machine image, instance type, network, instance profile, metadata options, and user data.',
    aws: 'EC2 launch template',
    gcp: 'Instance template',
    azure: 'VMSS model (virtualMachineProfile)',
  },
  {
    id: 'desired-capacity',
    term: 'Desired capacity',
    definition:
      'The number of instances that a group tries to keep in service. Scaling policies change it between the minimum size and the maximum size.',
    aws: 'ASG DesiredCapacity',
    gcp: 'MIG target size',
    azure: 'VMSS capacity',
  },
  {
    id: 'health-check-type',
    term: 'Health check type',
    definition:
      'The signal that a group uses to replace an instance. Type EC2 uses only the hypervisor status checks. Type ELB also uses the load balancer health check, so a dead application causes a replacement.',
    aws: 'ASG health_check_type (EC2 or ELB)',
    gcp: 'MIG autohealing health check',
    azure: 'VMSS application health extension',
  },
  {
    id: 'health-check-grace-period',
    term: 'Health check grace period',
    definition:
      'The time after launch during which a group ignores failed health checks of a new instance. It must be longer than the boot time, or the group replaces instances before they can serve.',
    aws: 'ASG health_check_grace_period (300 s in the console and Terraform; 0 in the API)',
    gcp: 'MIG autohealing initial delay',
    azure: 'VMSS automatic repairs grace period',
  },
  {
    id: 'scale-out-delay-chain',
    term: 'Scale-out delay chain',
    definition:
      'The stages between a traffic rise and new capacity that serves requests: metric, alarm decision, launch, boot, and load balancer health check. The total is often 6 to 10 minutes for VMs.',
  },
  {
    id: 'detailed-monitoring',
    term: 'Detailed monitoring',
    definition:
      'An EC2 setting that sends instance metrics every 1 minute instead of every 5 minutes. Without it, a scaling alarm sees a traffic rise up to 5 minutes later.',
    aws: 'EC2 detailed monitoring (launch template monitoring block)',
  },
  {
    id: 'target-tracking-scaling',
    term: 'Target tracking scaling',
    definition:
      'A scaling policy that keeps one metric near a target value, for example average CPU at 50%. The provider creates and manages the alarms.',
    aws: 'TargetTrackingScaling policy',
    gcp: 'Autoscaler target utilization',
    azure: 'Autoscale metric rule',
  },
  {
    id: 'step-scaling',
    term: 'Step scaling',
    definition:
      'A scaling policy that adds capacity in steps by the size of the alarm breach. For example, it adds 4 instances above 70% CPU and 10 instances above 85%.',
    aws: 'StepScaling policy',
  },
  {
    id: 'scheduled-scaling-action',
    term: 'Scheduled action',
    definition:
      'A scaling action that changes the minimum, maximum, or desired capacity at a set time. Use it for a known event, such as a sale that starts at 10:00.',
    aws: 'ASG scheduled action',
    gcp: 'MIG scaling schedule',
    azure: 'Autoscale schedule profile',
  },
  {
    id: 'predictive-scaling',
    term: 'Predictive scaling',
    definition:
      'A scaling policy that forecasts load from at least 24 hours of history and launches capacity before a repeated peak. It cannot see a first-time spike.',
    aws: 'ASG predictive scaling',
    gcp: 'Predictive autoscaling',
    azure: 'Predictive autoscale',
  },
  {
    id: 'backlog-per-instance',
    term: 'Backlog per instance',
    definition:
      'The visible messages in a queue divided by the in-service worker instances. It is the scaling metric for queue workers, because CPU does not show how much work waits.',
  },
  {
    id: 'warm-pool',
    term: 'Warm pool',
    definition:
      'A set of pre-initialized instances next to a group, kept stopped, hibernated, or running. A warm instance enters service faster because it skips most of the launch and first boot.',
    aws: 'ASG warm pool',
    gcp: 'MIG standby pool',
    azure: 'VMSS standby pools',
  },
  {
    id: 'baked-image',
    term: 'Baked image',
    definition:
      'A machine image that already contains the runtime, the agents, and the application, so that boot does no package installs or downloads. Also called a golden image.',
    aws: 'Custom AMI (golden AMI), EC2 Image Builder',
    gcp: 'Custom image',
    azure: 'Azure Compute Gallery image',
  },
  {
    id: 'vcpu-quota',
    term: 'vCPU quota',
    definition:
      'The account limit on the total vCPUs of running instances of a class in a region. A scale-out above it fails even when the group maximum allows it.',
    aws: 'Running On-Demand Standard instances (vCPU) quota',
    gcp: 'CPUs quota per region',
    azure: 'Regional vCPU quota',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd20-asg-anatomy',
    title: 'An Auto Scaling group behind a load balancer',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'lt', kind: 'note', label: 'Launch template', sub: 'AMI, type, script', col: 0, row: 0 },
      { id: 'asg', kind: 'service', label: 'Auto Scaling grp', sub: 'min 10, max 50', col: 1, row: 0 },
      { id: 'alarm', kind: 'note', label: 'CloudWatch alarm', sub: 'CPU above target', col: 2, row: 0 },
      { id: 'alb', kind: 'balancer', label: 'ALB', sub: 'health checks', col: 0, row: 1 },
      { id: 'i1', kind: 'process', label: 'instance 1', sub: 'InService', col: 1, row: 1 },
      { id: 'i2', kind: 'process', label: 'instance 2', sub: 'InService', col: 2, row: 1 },
      { id: 'i3', kind: 'process', label: 'instance 3', sub: 'InService', col: 1, row: 2 },
      { id: 'i4', kind: 'process', label: 'instance 4', sub: 'Pending', col: 2, row: 2 },
    ],
    edges: [
      { id: 'e-lt', from: 'lt', to: 'asg', kind: 'link', label: 'recipe' },
      { id: 'e-alarm', from: 'alarm', to: 'asg', kind: 'async', label: 'set desired' },
      { id: 'e-1', from: 'alb', to: 'i1', kind: 'sync' },
      { id: 'e-2', from: 'alb', to: 'i2', kind: 'sync' },
      { id: 'e-3', from: 'alb', to: 'i3', kind: 'sync' },
      { id: 'e-4', from: 'alb', to: 'i4', kind: 'sync', label: 'not yet' },
    ],
    groups: [
      { id: 'za', label: 'zone a', col: 1, row: 1, w: 1, h: 2 },
      { id: 'zb', label: 'zone b', col: 2, row: 1, w: 1, h: 2 },
    ],
  },
  {
    id: 'd20-delay-chain',
    title: 'The scale-out delay chain',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'cw', kind: 'service', label: 'CloudWatch', sub: '1-min CPU data', col: 0, row: 0 },
      { id: 'al', kind: 'note', label: 'Alarm', sub: '3 data points', col: 1, row: 0 },
      { id: 'asg', kind: 'service', label: 'Auto Scaling grp', sub: 'desired 10 to 18', col: 2, row: 0 },
      { id: 'vm', kind: 'process', label: 'new instance', sub: 'boot + user data', col: 3, row: 0 },
      { id: 'alb', kind: 'balancer', label: 'ALB', sub: '5 x 30 s checks', col: 3, row: 1 },
      { id: 'tot', kind: 'note', label: 'Total', sub: 'about 10.5 min', col: 1, row: 1 },
    ],
    edges: [
      { id: 'c1', from: 'cw', to: 'al', kind: 'async', label: 'datapoint' },
      { id: 'c2', from: 'al', to: 'asg', kind: 'async', label: 'ALARM' },
      { id: 'c3', from: 'asg', to: 'vm', kind: 'sync', label: 'launch' },
      { id: 'c4', from: 'alb', to: 'vm', kind: 'sync', label: 'GET /health' },
    ],
    steps: [
      {
        caption: 'Metric: with detailed monitoring, the instances send CPU data every 60 s. With basic monitoring, the data comes every 5 minutes. Cost: about 1 minute.',
        active: ['cw', 'c1'],
        packet: 'c1',
      },
      {
        caption: 'Decision: the target tracking alarm needs 3 data points of 1 minute above the target. Cost: about 3 minutes.',
        active: ['al', 'c2', 'asg'],
        packet: 'c2',
      },
      {
        caption: 'Launch: the group raises desired capacity and EC2 moves the new instance from pending to running. Cost: 30 to 60 s.',
        active: ['asg', 'c3', 'vm'],
        packet: 'c3',
      },
      {
        caption: 'Boot: the OS starts, user data installs packages and agents, and the application starts. Cost: 1 to 5 minutes.',
        active: ['vm'],
      },
      {
        caption: 'Ready: the ALB marks the target healthy after 5 passed checks at 30 s intervals, the defaults. Cost: about 150 s.',
        active: ['alb', 'c4', 'vm', 'tot'],
        packet: 'c4',
      },
    ],
  },
  {
    id: 'd20-warm-pool',
    title: 'Scale-out from a warm pool',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'al', kind: 'note', label: 'Alarm', sub: 'CPU above 50%', col: 0, row: 0 },
      { id: 'asg', kind: 'service', label: 'Auto Scaling grp', sub: 'desired 12 to 16', col: 1, row: 0 },
      { id: 'w1', kind: 'process', label: 'warm instance', sub: 'stopped', col: 2, row: 1 },
      { id: 'w2', kind: 'process', label: 'warm instance', sub: 'stopped, 2', col: 3, row: 1 },
      { id: 'live', kind: 'process', label: 'new InService', sub: 'app started', col: 2, row: 0 },
      { id: 'alb', kind: 'balancer', label: 'ALB', sub: 'health checks', col: 3, row: 0 },
    ],
    edges: [
      { id: 'w-a', from: 'al', to: 'asg', kind: 'async', label: 'ALARM' },
      { id: 'w-s', from: 'asg', to: 'w1', kind: 'sync', label: 'start' },
      { id: 'w-m', from: 'w1', to: 'live', kind: 'link', label: 'moves' },
      { id: 'w-h', from: 'alb', to: 'live', kind: 'sync', label: 'GET /health' },
    ],
    groups: [{ id: 'pool', label: 'warm pool', col: 2, row: 1, w: 2, h: 1 }],
    steps: [
      {
        caption: 'The warm pool holds instances that ran their first boot and then stopped. A stopped instance costs only its EBS volumes.',
        active: ['pool', 'w1', 'w2'],
      },
      {
        caption: 'The alarm fires and the group raises desired capacity. The metric and alarm stages still cost about 4 minutes.',
        active: ['al', 'w-a', 'asg'],
        packet: 'w-a',
      },
      {
        caption: 'The group starts a warm instance instead of a new launch. It is running in 30 to 60 s, with packages already installed.',
        active: ['asg', 'w-s', 'w1'],
        packet: 'w-s',
      },
      {
        caption: 'The application must start as a system service on this boot, because user data ran only on the first boot.',
        active: ['w1', 'w-m', 'live'],
      },
      {
        caption: 'The ALB health checks pass and the instance is InService. The chain is about 8 minutes instead of 10.5.',
        active: ['alb', 'w-h', 'live'],
        packet: 'w-h',
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '20.1',
  title: 'Virtual machines and autoscaling groups',
  minutes: 25,
  objectives: [
    'Select a scaling policy and a warm pool for a spike profile, and state the scale-out delay of VM autoscaling.',
    'Estimate the time from a traffic step to new instances that serve requests, from the stages of the delay chain.',
    'Find group settings that stop scale-out or keep broken instances in service: maximum size, health check type, and grace period.',
  ],
  pretest: [
    {
      id: '20.1.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'Traffic to a VM group triples in 90 seconds. The group uses target tracking on average CPU. The instances boot in 3 minutes. When do new instances start to serve requests?',
      options: [
        {
          id: 'a',
          text: 'After about 8 to 11 minutes: metric, alarm, launch, boot, and load balancer health checks each add time.',
          correct: true,
          why: 'Each stage of the chain waits for the previous one. The alarm alone needs about 3 minutes of data, and the health checks need about 2.5 minutes.',
        },
        {
          id: 'b',
          text: 'After about 3 minutes, the boot time.',
          correct: false,
          why: 'This counts only the boot. The metric, the alarm decision, the launch, and the health checks come before and after it.',
        },
        {
          id: 'c',
          text: 'Within 1 minute, because target tracking reacts to each data point.',
          correct: false,
          why: 'The scale-out alarm needs 3 data points above the target. One high data point does not change desired capacity.',
        },
        {
          id: 'd',
          text: 'Never: target tracking only reacts to slow changes.',
          correct: false,
          why: 'Target tracking does react to steps. It reacts late, so the running group must survive the delay.',
        },
      ],
      explanation:
        'VM autoscaling is minutes, not seconds. A spike that rises in 90 s ends before the new capacity arrives, unless the capacity is already in place.',
    },
    {
      id: '20.1.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'An instance in an Auto Scaling group runs, but its application process crashed. The group health check type is `EC2`. The ALB health check fails on this instance. What happens?',
      options: [
        {
          id: 'a',
          text: 'The ALB stops sending traffic to the instance, but the group keeps it InService and does not replace it.',
          correct: true,
          why: 'Type EC2 uses only the hypervisor status checks, and they pass. The group counts the instance as capacity that does not serve.',
        },
        {
          id: 'b',
          text: 'The group replaces the instance after the grace period.',
          correct: false,
          why: 'This happens only with health check type ELB. With EC2, the load balancer result does not reach the group.',
        },
        {
          id: 'c',
          text: 'The ALB keeps sending traffic to it, and clients get errors.',
          correct: false,
          why: 'The ALB routes only to healthy targets. Its own health check removes the instance from rotation.',
        },
        {
          id: 'd',
          text: 'EC2 restarts the process automatically.',
          correct: false,
          why: 'EC2 does not watch processes. A process supervisor inside the instance, such as systemd, can restart it.',
        },
      ],
      explanation:
        'Behind a load balancer, set the group health check type to ELB. Then a dead application causes a replacement, not a silent loss of capacity.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: '`tickets-api` runs on an Auto Scaling group of 10 `c7g.xlarge` instances behind an ALB. Target tracking keeps average CPU at 60%. A ticket sale opens at 10:00, and traffic goes from 2,000 to 7,000 requests/s in 90 s.',
    },
    {
      kind: 'p',
      text: 'Desired capacity changes at 10:04. The first new instances pass the ALB health checks at 10:10. From 10:01 to 10:10, p99 latency goes from 120 ms to 8 s, and 4% of requests get ELB 5xx errors. The agent that wrote the group asks you to approve a warm pool as the fix.',
    },
  ],
  segments: [
    {
      id: '20.1.s1',
      heading: 'The group, its template, and its health checks',
      blocks: [
        {
          kind: 'p',
          text: 'An {{term:auto-scaling-group}} keeps a {{term:desired-capacity}} of instances across subnets in several zones. Each instance comes from a {{term:launch-template}}. A scaling policy changes the desired capacity between `min_size` and `max_size`.',
        },
        { kind: 'diagram', diagramId: 'd20-asg-anatomy', caption: 'The template is the recipe. The alarm changes desired capacity. The ALB sends traffic only to healthy targets.' },
        {
          kind: 'p',
          text: 'The {{term:health-check-type}} decides which failures cause a replacement. The default is `EC2`: only the hypervisor status checks. Type `ELB` also uses the load balancer {{term:health-check}}, so an instance with a dead application gets replaced.',
        },
        {
          kind: 'p',
          text: 'The {{term:health-check-grace-period}} delays health checks on a new instance. It must be longer than the measured boot time. Two caps stop scale-out: `max_size` of the group, and the regional {{term:vcpu-quota}} of the account.',
        },
        {
          kind: 'ask',
          question: 'Why is a group with type `EC2` behind a load balancer dangerous during a spike?',
          answer:
            'Instances with a dead application stay InService. The group counts them as capacity, so it launches fewer instances than it needs. The ALB sends their share of traffic to the other instances, which then overload.',
        },
      ],
    },
    {
      id: '20.1.s2',
      heading: 'The scale-out delay chain',
      blocks: [
        {
          kind: 'p',
          text: 'Each stage of the {{term:scale-out-delay-chain}} waits for the stage before it. {{term:detailed-monitoring}} sends 1-minute metrics. Without it, EC2 sends 5-minute data, and the alarm sees the rise up to 5 minutes later.',
        },
        { kind: 'diagram', diagramId: 'd20-delay-chain', caption: 'Step through the five stages and add their times.' },
        {
          kind: 'table',
          head: ['Stage', 'What happens', 'Typical time'],
          rows: [
            ['Metric', '1-minute CPU data with detailed monitoring', '1 min (5 min without)'],
            ['Decision', 'Target tracking alarm needs 3 data points above target', '3 min'],
            ['Launch', 'Pending to running', '30–60 s'],
            ['Boot', 'OS, user data, packages, agents, application start', '1–5 min'],
            ['Ready', 'ALB healthy threshold × interval (defaults 5 × 30 s)', '2.5 min'],
          ],
        },
        {
          kind: 'ask',
          question: 'A spike rises in 90 seconds, and the chain is 10 minutes. What serves the extra traffic during those 10 minutes?',
          answer:
            'Only the instances that already run. Their spare capacity is the headroom. If the headroom is too small, latency rises and requests fail until the new instances are ready.',
        },
      ],
    },
    {
      id: '20.1.s3',
      heading: 'Scaling policies by spike profile',
      blocks: [
        {
          kind: 'p',
          text: '{{term:target-tracking-scaling|Target tracking scaling}} keeps one metric near a target, and it is the default choice. {{term:step-scaling|Step scaling}} adds capacity by the size of the breach. A {{term:scheduled-scaling-action}} changes capacity at a set time. {{term:predictive-scaling|Predictive scaling}} forecasts a repeated peak from at least 24 hours of history, up to 14 days.',
        },
        {
          kind: 'table',
          head: ['Spike profile', 'Policy', 'Stage of the delay it removes', 'Cost'],
          rows: [
            ['Daily cycle', 'Predictive scaling + target tracking', 'All stages: capacity starts before the peak', 'Few extra instance-hours'],
            ['Known event (sale at 10:00)', 'Scheduled action on min capacity', 'All stages', 'Instance-hours before the event'],
            ['Sudden unknown spike', 'Lower target + warm pool + baked image', 'Launch and boot; headroom covers the rest', 'Idle headroom every hour'],
            ['Queue backlog', 'Target tracking on backlog per instance', 'Wrong metric (CPU) is removed', 'Low'],
          ],
        },
        {
          kind: 'p',
          text: 'Select the metric that matches the bottleneck: CPU, `ALBRequestCountPerTarget`, or {{term:backlog-per-instance}} for queue workers. A lower target gives headroom that covers the delay chain. It costs more instance-hours every hour of the day.',
        },
        {
          kind: 'ask',
          question: 'Why can predictive scaling not protect the first ticket sale of a new product?',
          answer:
            'It forecasts from the history of the group. A first-time spike has no pattern in the history, so the forecast does not contain it. Use a scheduled action for a known time.',
        },
      ],
    },
    {
      id: '20.1.s4',
      heading: 'Warm pools and baked images',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:warm-pool}} keeps pre-initialized instances next to the group. Stopped instances cost only their EBS volumes. Hibernated instances also keep their memory on EBS. Running instances cost the full hourly price.',
        },
        { kind: 'diagram', diagramId: 'd20-warm-pool', caption: 'A warm instance skips launch and first boot. It does not skip the metric and alarm stages.' },
        {
          kind: 'notice',
          level: 'warning',
          text: 'User data runs only on the first boot. An instance from a stopped warm pool boots again with no user data. If the application starts only from user data, the instance enters service with no application. Start the application as a `systemd` service that is enabled on every boot.',
        },
        {
          kind: 'p',
          text: 'A {{term:baked-image}} contains the runtime and the application, so boot does no installs. It cuts boot time with no warm pool. A warm pool does not support a mixed instances policy or Spot Instances on AWS.',
        },
      ],
    },
  ],
  worked: {
    title: 'Make tickets-api survive the 10:00 sale and unknown spikes',
    problem: [
      {
        kind: 'p',
        text: 'Serve the 10:00 step to 7,000 requests/s with p99 under 300 ms. Keep a defense for spikes that nobody announces. Today: 10 instances serve 2,000 requests/s at 60% CPU. Boot takes 3 minutes. The ALB uses the default health check settings.',
      },
    ],
    steps: [
      { text: 'Capacity per instance: 2,000 ÷ 10 = 200 requests/s at 60% CPU.', fade: 0 },
      { text: 'Instances at the peak with a 60% target: 7,000 ÷ 200 = 35.', fade: 0 },
      {
        text: 'Delay chain today: metric 1 + alarm 3 + launch 1 + boot 3 + health checks 2.5 ≈ 10.5 minutes. The spike rises in 1.5 minutes, so autoscaling alone is much too slow.',
        fade: 0,
      },
      {
        text: 'The sale time is known. A scheduled action sets `min_size` to 36 at 09:30, so the capacity is InService before 10:00.',
        fade: 1,
      },
      {
        text: 'For unknown spikes: a baked image and a warm pool of 10 stopped instances cut launch and boot from 4 minutes to about 1.5. The chain becomes about 8 minutes.',
        fade: 2,
      },
      {
        text: 'Lower the target to 50%. At 2,000 requests/s the group then runs 12 instances instead of 10. The spare CPU absorbs moderate rises during the 8 minutes, for 20% more instance-hours. At the 7,000 requests/s peak, the 50% target asks for about 42 instances.',
        fade: 1,
      },
      {
        text: 'Set `max_size` to 50, above the 42 that the peak needs. Check the vCPU quota: 50 × 4 vCPU = 200 vCPU. Add an alarm when desired capacity equals the maximum.',
        fade: 0,
      },
    ],
    result:
      'The known event uses a scheduled action. Unknown spikes use headroom plus a warm pool. For an unknown spike, no policy removes the 4 minutes of metric and alarm time.',
  },
  failureModes: [
    {
      title: 'Desired capacity stuck at the maximum',
      symptom: 'Latency rises during a peak, and the group does not add instances.',
      signals:
        '`GroupDesiredCapacity` equals `GroupMaxSize` and stays flat. The activity history shows no new launches. Average CPU is at 95%. In other cases a launch fails with `VcpuLimitExceeded` in the activity history.',
      fix: 'Raise `max_size` after a check of the vCPU quota. Alert when desired capacity equals the maximum for 5 minutes.',
    },
    {
      title: 'Launch loop: new instances are replaced before they serve',
      symptom: 'The group launches instances all through the spike, but in-service capacity does not grow.',
      signals:
        'The activity history repeats "an instance was taken out of service in response to an ELB system health check failure". `GroupInServiceInstances` stays flat while launches continue. The grace period is 60 s and the boot takes 4 minutes.',
      fix: 'Set the grace period above the measured p99 boot time. Cut the boot time with a baked image.',
    },
    {
      title: 'Broken instances stay in service',
      symptom: 'Two instances serve no traffic for hours, and the group reports full capacity.',
      signals:
        'ALB `UnHealthyHostCount` is 2 for hours. The group health check type is `EC2`, so the status checks pass while the application is down. Group CPU is lower than expected because the idle instances pull the average down.',
      fix: 'Set `health_check_type = "ELB"`. Alert on `UnHealthyHostCount` above zero for 10 minutes.',
    },
  ],
  drill: {
    id: '20.1.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt:
      'An agent wrote the Terraform for the `tickets-api` group with a warm pool. The measured p99 boot time is 3 minutes. Mark each line that breaks the group under a spike or exposes it. Some suspicious lines are correct.',
    artifact: {
      title: 'infra/tickets-api/asg.tf (agent output)',
      language: 'hcl',
      lines: [
        '# tickets-api: launch template, Auto Scaling group with warm pool, target tracking',
        'resource "aws_launch_template" "tickets" {',
        '  name_prefix   = "tickets-api-"',
        '  image_id      = data.aws_ami.al2023_arm64.id',
        '  instance_type = "c7g.xlarge"',
        '',
        '  iam_instance_profile {',
        '    name = aws_iam_instance_profile.tickets.name',
        '  }',
        '',
        '  metadata_options {',
        '    http_endpoint               = "enabled"',
        '    http_tokens                 = "optional"',
        '    http_put_response_hop_limit = 1',
        '  }',
        '',
        '  monitoring {',
        '    enabled = true # detailed monitoring: 1-minute metrics',
        '  }',
        '',
        '  user_data = base64encode(<<-EOT',
        '    #!/bin/bash',
        '    dnf install -y nodejs22',
        '    aws s3 cp s3://tickets-artifacts/tickets-api-1.42.tgz /opt/app.tgz',
        '    mkdir -p /opt/tickets && tar -xzf /opt/app.tgz -C /opt/tickets',
        '    cd /opt/tickets && nohup node server.js >> /var/log/tickets.log 2>&1 &',
        '  EOT',
        '  )',
        '}',
        '',
        'resource "aws_autoscaling_group" "tickets" {',
        '  name                      = "tickets-api"',
        '  min_size                  = 10',
        '  max_size                  = 50',
        '  vpc_zone_identifier       = [aws_subnet.app_a.id, aws_subnet.app_b.id, aws_subnet.app_c.id]',
        '  target_group_arns         = [aws_lb_target_group.tickets.arn]',
        '  health_check_type         = "EC2"',
        '  health_check_grace_period = 300',
        '',
        '  launch_template {',
        '    id      = aws_launch_template.tickets.id',
        '    version = aws_launch_template.tickets.latest_version',
        '  }',
        '',
        '  warm_pool {',
        '    pool_state                  = "Stopped"',
        '    min_size                    = 10',
        '    max_group_prepared_capacity = 20',
        '  }',
        '}',
        '',
        'resource "aws_autoscaling_policy" "cpu" {',
        '  name                   = "tickets-cpu-50"',
        '  autoscaling_group_name = aws_autoscaling_group.tickets.name',
        '  policy_type            = "TargetTrackingScaling"',
        '',
        '  target_tracking_configuration {',
        '    predefined_metric_specification {',
        '      predefined_metric_type = "ASGAverageCPUUtilization"',
        '    }',
        '    target_value = 50',
        '  }',
        '}',
      ],
    },
    defects: [
      {
        lines: [13],
        title: 'The launch template allows IMDSv1 (security)',
        why: 'With `http_tokens = "optional"`, a plain GET to the metadata service returns the instance role credentials. One SSRF bug in `tickets-api` then leaks AWS credentials (08.4).',
        fix: 'Set `http_tokens = "required"` so that only IMDSv2 session requests work.',
      },
      {
        lines: [26, 46],
        title: 'Warm instances start with no application',
        why: 'User data runs only on the first boot. The warm pool stops each instance after that boot. When the group starts it for a spike, the `nohup` process is gone, so the instance runs with no application.',
        fix: 'Install the application as an enabled `systemd` unit, so it starts on every boot. Better: bake it into the AMI and keep user data for configuration only.',
      },
      {
        lines: [37],
        title: 'Health check type EC2 keeps the app-less instances InService',
        why: 'The status checks pass on an instance with no application, so the group never replaces it. The ALB marks it unhealthy and sends it no traffic. Its 0% CPU also pulls the group average down, so target tracking adds less capacity than the spike needs.',
        fix: 'Set `health_check_type = "ELB"`. Then a failed ALB check after the grace period causes a replacement.',
      },
    ],
    decoys: [
      {
        lines: [61],
        why: 'A 50% CPU target is lower than the usual 60–70%. This is correct: the spare CPU is headroom that covers the 8 to 10 minutes of the delay chain.',
      },
      {
        lines: [38],
        why: 'A grace period of 300 s is longer than the measured 3-minute boot, so new instances are not replaced before they can serve.',
      },
    ],
    explanation:
      'The three defects interact. The warm pool produces instances with no application, and the EC2 health check keeps them. Their idle CPU hides the missing capacity from the scaling policy. The IMDSv1 setting is a separate exposure on every instance.',
  },
  retrieval: [
    {
      id: '20.1.r1',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d', 'a'],
      prompt:
        'A VM group has detailed monitoring and target tracking on CPU. Launch takes 45 s. Boot and application start take 4 minutes. The ALB health check uses the defaults: interval 30 s, healthy threshold 5. How many minutes pass from a traffic step to the first new instance in service?',
      unit: 'minutes',
      answer: 11.25,
      tolerance: { kind: 'abs', value: 1 },
      steps: [
        'Metric: 1-minute data, about 1 minute.',
        'Decision: 3 data points above the target, about 3 minutes.',
        'Launch: 0.75 minutes. Boot: 4 minutes.',
        'Ready: 5 × 30 s = 150 s = 2.5 minutes.',
        'Total: 1 + 3 + 0.75 + 4 + 2.5 = 11.25 minutes.',
      ],
      explanation:
        'The boot is only a third of the chain. A design that claims "scale-out in 4 minutes" counts the boot and forgets the metric, the alarm, and the health checks.',
    },
    {
      id: '20.1.r2',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c', 'a'],
      justify: true,
      prompt:
        'A reporting API on a VM group has a daily peak at 09:00, five times the night load, with the same shape every weekday. The rise takes 10 minutes and the delay chain is 9 minutes. Which scaling setup do you select?',
      options: [
        {
          id: 'a',
          text: 'Predictive scaling for the daily curve, with target tracking as the second policy.',
          correct: true,
          why: 'The peak repeats, so the forecast launches capacity before 09:00. Target tracking still corrects a day that differs from the forecast.',
        },
        {
          id: 'b',
          text: 'Target tracking only, with a 70% target.',
          correct: false,
          why: 'The rise of 10 minutes is about as long as the chain. With little headroom at 70%, latency rises every morning before the new instances are ready.',
        },
        {
          id: 'c',
          text: 'A warm pool of running instances equal to the peak.',
          correct: false,
          why: 'Running warm instances cost the full hourly price all day. That costs as much as a fixed peak-size group, and the alarm delay stays.',
        },
        {
          id: 'd',
          text: 'Step scaling with large steps at 80% CPU.',
          correct: false,
          why: 'Step scaling reacts to the breach, so it still waits for the metric and the alarm. It does not use the known daily pattern.',
        },
      ],
      explanation:
        'Match the policy to the spike profile. A repeated pattern is a forecast problem. A known one-time event is a schedule problem. Only unknown spikes need headroom and a warm pool.',
    },
    {
      id: '20.1.r3',
      type: 'match',
      exercise: 'label',
      proofs: ['a'],
      diagramId: 'd20-asg-anatomy',
      prompt: 'Match each element of the diagram to what it does in the group.',
      pairs: [
        { id: 'a', left: 'Launch template', right: 'Defines the AMI, instance type, metadata options, and user data of each new instance' },
        { id: 'b', left: 'CloudWatch alarm', right: 'Changes desired capacity when the metric stays above the target' },
        { id: 'c', left: 'ALB', right: 'Sends traffic only to targets that pass its health check' },
        { id: 'd', left: 'Instance 4 (Pending)', right: 'Counts toward desired capacity but serves no traffic yet' },
        { id: 'e', left: 'Zone groups a and b', right: 'Keep the instances spread so that one zone loss leaves capacity' },
      ],
      explanation:
        'The template is the recipe, the alarm is the decision, and the ALB is the gate to traffic. A pending instance is capacity on paper only.',
    },
    {
      id: '20.1.r4',
      type: 'order',
      exercise: 'order',
      proofs: ['a'],
      prompt: 'Put the stages of VM scale-out in order, from the traffic rise to the first request on the new instance.',
      items: [
        { id: 'a', text: 'Instances send a 1-minute CPU data point to CloudWatch.' },
        { id: 'b', text: 'The scale-out alarm sees 3 data points above the target and goes to ALARM.' },
        { id: 'c', text: 'The group raises desired capacity and launches instances.' },
        { id: 'd', text: 'The OS boots, user data runs, and the application starts.' },
        { id: 'e', text: 'The ALB health check passes 5 times and marks the target healthy.' },
        { id: 'f', text: 'The ALB sends the first request to the new instance.' },
      ],
      explanation:
        'Each stage waits for the one before it. A warm pool shortens the launch and boot stages only. A scheduled action or a predictive policy removes the chain from the spike.',
    },
    {
      id: '20.1.r5',
      type: 'written',
      exercise: 'spec',
      proofs: ['c', 'd'],
      prompt:
        'An agent will change the `tickets-api` group for the 10:00 sale. Traffic goes from 2,000 to 7,000 requests/s in 90 s. One instance serves 200 requests/s at 60% CPU. Fill in the spec. Write one NFR line each for maximum scale-out time, peak capacity, and headroom target. Then write two acceptance checks.',
      modelAnswer: [
        'NFR maximum scale-out time: for an unannounced step, new instances are InService within 8 minutes of the first high data point. Headroom covers this time.',
        'NFR peak capacity: 36 instances InService by 09:45 on sale days (7,000 ÷ 200 = 35, plus 1); `max_size` 50; vCPU quota at least 200.',
        'NFR headroom target: target tracking at 50% CPU, so the running group absorbs a 40% rise for 8 minutes with p99 under 300 ms.',
        'Acceptance check 1: a load test steps from 2,000 to 7,000 requests/s in 90 s, with the schedule active. Pass: p99 under 300 ms and ELB 5xx under 0.1%.',
        'Acceptance check 2: an instance from the warm pool serves `GET /health` within 90 s of start. A stopped app process causes a replacement within 3 minutes.',
      ],
      rubric: [
        { id: 'r1', text: 'The scale-out time is a number of minutes and names where the clock starts.' },
        { id: 'r2', text: 'The peak capacity comes from a calculation (7,000 ÷ 200) and includes `max_size` or the vCPU quota.' },
        { id: 'r3', text: 'The headroom target is a metric value, such as a CPU target, with the rise that it must absorb.' },
        { id: 'r4', text: 'One acceptance check is a load test with the real step shape and a p99 limit.' },
        { id: 'r5', text: 'One acceptance check tests the warm pool or the health check path, not only the steady state.' },
      ],
      passCount: 4,
      explanation:
        'An NFR without a number cannot fail a test. The agent can only meet a scale-out requirement that states minutes, instances, and a CPU target. A reviewer can only verify a check with a pass condition.',
    },
    {
      id: '20.1.r6',
      type: 'choice',
      exercise: 'predict',
      proofs: ['e', 'a'],
      prompt:
        'During a peak, `GroupDesiredCapacity` is 40 and flat for 20 minutes. `GroupMaxSize` is 40. Average CPU is 94%. The activity history shows no failed launches. What is the cause, and what is the first fix?',
      options: [
        {
          id: 'a',
          text: 'The group is at its maximum size. Check the vCPU quota, then raise `max_size`.',
          correct: true,
          why: 'Desired capacity cannot pass `max_size`, so the policy cannot add instances. The quota check comes first, or the next launches fail.',
        },
        {
          id: 'b',
          text: 'The account hit the vCPU quota. Request a quota increase.',
          correct: false,
          why: 'A quota failure shows failed launches in the activity history. Here desired capacity itself stopped at the maximum.',
        },
        {
          id: 'c',
          text: 'The alarm is stuck. Delete and create the scaling policy again.',
          correct: false,
          why: 'The alarm works: desired capacity rose to the maximum. A new policy hits the same cap.',
        },
        {
          id: 'd',
          text: 'Restart the instances to clear the high CPU.',
          correct: false,
          why: 'The load is real traffic, not a stuck state. Restarts remove capacity for minutes and make the overload worse.',
        },
      ],
      explanation:
        'Desired equal to maximum is a cap, not a scaling failure. Alert on this condition, so that the cap is visible before a peak.',
    },
  ],
  checklist: [
    'The design states the scale-out delay per stage and compares it with the rise time of the spike.',
    'A known event has a scheduled action. A repeated daily cycle has predictive scaling.',
    'Behind a load balancer, the health check type is ELB, and the grace period is longer than the measured boot time.',
    '`max_size` is above the planned peak, and the vCPU quota allows it.',
    'The launch template requires IMDSv2. With a warm pool, the application starts on every boot, not only from user data.',
  ],
  glossary: [
    'auto-scaling-group',
    'launch-template',
    'desired-capacity',
    'health-check-type',
    'health-check-grace-period',
    'scale-out-delay-chain',
    'detailed-monitoring',
    'target-tracking-scaling',
    'step-scaling',
    'scheduled-scaling-action',
    'predictive-scaling',
    'backlog-per-instance',
    'warm-pool',
    'baked-image',
    'vcpu-quota',
  ],
};
