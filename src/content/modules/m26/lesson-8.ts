import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'static-stability',
    term: 'Static stability',
    definition:
      'A design that keeps working when a zone fails, with no control-plane action. The capacity and every zonal resource exist before the event, and recovery uses the data plane only.',
  },
  {
    id: 'shallow-health-check',
    term: 'Shallow health check',
    definition:
      'A health check that answers from the process only: it can take requests, its config loaded, and its local disk is not full. It calls no shared dependency.',
  },
  {
    id: 'deep-health-check',
    term: 'Deep health check',
    definition:
      'A health check that also calls shared dependencies, such as the database and the cache. When a shared dependency slows, it fails on every target at once.',
  },
  {
    id: 'lb-fail-open',
    term: 'Fail open (load balancer)',
    definition:
      'Load balancer behavior when all targets are unhealthy: it sends traffic to all of them. ALB and NLB do this. When only most targets fail, the few healthy ones get all the traffic.',
  },
  {
    id: 'health-check-cascade',
    term: 'Health-check cascade',
    definition:
      'A failure in which one slow shared dependency makes a deep check fail on most targets. The load balancer moves all traffic to a few targets, and the group replaces the rest.',
  },
  {
    id: 'zone-evacuation',
    term: 'Zone evacuation',
    definition:
      'Moving traffic away from one zone that is clearly worse than the others, when the other zones have the headroom to carry it.',
  },
  {
    id: 'zonal-shift',
    term: 'Zonal shift',
    definition:
      'A data-plane action that moves load balancer traffic away from one zone for a set time. It has an expiry, up to 3 days in AWS, and you can cancel it.',
    aws: 'Amazon Application Recovery Controller (ARC) zonal shift',
    gcp: 'Drain a zone: set the capacity scaler of its instance group to 0',
    azure: 'Remove or disable the zonal backends in the load balancer pool',
  },
  {
    id: 'zonal-autoshift',
    term: 'Zonal autoshift',
    definition:
      'An AWS option in which AWS starts a zonal shift for a resource when it detects a zone impairment. The team must keep enough capacity in the other zones.',
  },
  {
    id: 'application-recovery-controller',
    term: 'Amazon Application Recovery Controller (ARC)',
    definition:
      'The AWS service for zonal shift, zonal autoshift, and routing controls. Its recovery actions use data-plane endpoints, so they work during a zone or Region event.',
  },
  {
    id: 'insufficient-instance-capacity',
    term: 'InsufficientInstanceCapacity',
    definition:
      'The EC2 error when a zone has no free capacity for the requested instance type. During a zone event, many customers launch in the healthy zones at once, so this error is common.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd26-8-control-data-plane',
    title: 'Data plane and control plane in a zone event',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'inst', kind: 'service', label: 'Instances', sub: 'serve requests', col: 0, row: 0 },
      { id: 'lb', kind: 'balancer', label: 'Load balancer', sub: 'routes', col: 1, row: 0 },
      { id: 'hc', kind: 'process', label: 'Health checks', sub: 'run each 10 s', col: 2, row: 0 },
      { id: 'dns', kind: 'process', label: 'DNS answers', sub: 'existing records', col: 3, row: 0 },
      { id: 'launch', kind: 'process', label: 'Launch instance', sub: 'RunInstances', col: 0, row: 1 },
      { id: 'nat', kind: 'process', label: 'Create NAT', sub: 'CreateNatGateway', col: 1, row: 1 },
      { id: 'rec', kind: 'process', label: 'Edit DNS record', sub: 'Route 53 change', col: 2, row: 1 },
      { id: 'ev', kind: 'note', label: 'zone event', col: 3, row: 1 },
    ],
    edges: [],
    groups: [
      { id: 'dp', label: 'data plane', col: 0, row: 0, w: 4, h: 1 },
      { id: 'cp', label: 'control plane', col: 0, row: 1, w: 3, h: 1 },
    ],
    steps: [
      {
        caption: 'The data plane does the work: running instances serve, the load balancer routes, health checks run, and DNS answers from existing records.',
        active: ['dp', 'inst', 'lb', 'hc', 'dns'],
      },
      {
        caption: 'The control plane changes things: launch an instance, create a NAT gateway, edit a record. These calls go to regional or global APIs.',
        active: ['cp', 'launch', 'nat', 'rec'],
      },
      {
        caption: 'In a zone event, control-plane calls can fail, slow down, or be throttled. Many customers also launch in the healthy zones, so capacity runs short.',
        active: ['cp', 'ev'],
        failed: ['launch', 'nat', 'rec'],
      },
      {
        caption: 'A statically stable design recovers with the data plane only: health checks and a zonal shift move traffic to capacity that already exists.',
        active: ['dp', 'lb', 'hc', 'inst'],
      },
    ],
  },
  {
    id: 'd26-8-static-stability',
    title: 'Static stability across three zones',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'lb', kind: 'balancer', label: 'ALB', col: 1, row: 0 },
      { id: 'ia', kind: 'service', label: 'orders-api ×3', sub: '50% of peak', col: 0, row: 1 },
      { id: 'ib', kind: 'service', label: 'orders-api ×3', sub: '50% of peak', col: 1, row: 1 },
      { id: 'ic', kind: 'service', label: 'orders-api ×3', sub: '50% of peak', col: 2, row: 1 },
      { id: 'na', kind: 'process', label: 'NAT gateway', sub: 'pre-created', col: 0, row: 2 },
      { id: 'nb', kind: 'process', label: 'NAT gateway', sub: 'pre-created', col: 1, row: 2 },
      { id: 'nc', kind: 'process', label: 'NAT gateway', sub: 'pre-created', col: 2, row: 2 },
    ],
    edges: [
      { id: 'z1', from: 'lb', to: 'ia', kind: 'sync', label: '33% → 50%' },
      { id: 'z2', from: 'lb', to: 'ib', kind: 'sync' },
      { id: 'z3', from: 'lb', to: 'ic', kind: 'sync', label: '33% → 50%' },
      { id: 'z4', from: 'ia', to: 'na', kind: 'link' },
      { id: 'z5', from: 'ib', to: 'nb', kind: 'link' },
      { id: 'z6', from: 'ic', to: 'nc', kind: 'link' },
    ],
    groups: [
      { id: 'ga', label: 'zone a', col: 0, row: 1, w: 1, h: 2 },
      { id: 'gb', label: 'zone b', col: 1, row: 1, w: 1, h: 2 },
      { id: 'gc', label: 'zone c', col: 2, row: 1, w: 1, h: 2 },
    ],
    steps: [
      {
        caption: 'Normal: each zone carries one third of peak. Each zone has capacity for half of peak, so the total is 150% of peak.',
        active: ['lb', 'ia', 'ib', 'ic', 'z1', 'z2', 'z3'],
        packet: 'z2',
      },
      {
        caption: 'Zone b fails. Health checks remove its targets, and the load balancer sends 50% of peak to each remaining zone.',
        active: ['lb', 'ia', 'ic', 'z1', 'z3'],
        failed: ['ib', 'z2', 'nb'],
        packet: 'z1',
      },
      {
        caption: 'Each zone has its own NAT gateway, so egress in zones a and c does not depend on zone b. Nothing needs a launch or a create call.',
        active: ['ia', 'ic', 'na', 'nc', 'z4', 'z6'],
        failed: ['ib'],
      },
    ],
  },
  {
    id: 'd26-8-health-depth',
    title: 'A deep health check fails everywhere at once',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'lb', kind: 'balancer', label: 'ALB', sub: 'target group', col: 0, row: 1 },
      { id: 't1', kind: 'service', label: 'target 1', col: 1, row: 0 },
      { id: 't2', kind: 'service', label: 'target 2', col: 1, row: 1 },
      { id: 't3', kind: 'service', label: 'target 3', col: 1, row: 2 },
      { id: 'rd', kind: 'cache', label: 'Redis', sub: 'slow for 20 s', col: 2, row: 1 },
    ],
    edges: [
      { id: 'h1', from: 'lb', to: 't1', kind: 'sync', label: 'check' },
      { id: 'h2', from: 'lb', to: 't2', kind: 'sync' },
      { id: 'h3', from: 'lb', to: 't3', kind: 'sync', label: 'check', labelSide: 'b' },
      { id: 'h4', from: 't1', to: 'rd', kind: 'sync' },
      { id: 'h5', from: 't2', to: 'rd', kind: 'sync', label: 'PING' },
      { id: 'h6', from: 't3', to: 'rd', kind: 'sync' },
    ],
    steps: [
      {
        caption: 'Each target answers the deep check by calling Redis and PostgreSQL. The load balancer checks every 10 s.',
        active: ['lb', 't1', 't2', 't3', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6'],
        packet: 'h2',
      },
      {
        caption: 'Redis slows for 20 s. Every deep check times out at the same moment, on every target.',
        active: ['rd', 'h4', 'h5', 'h6'],
        failed: ['rd'],
      },
      {
        caption: 'Targets 2 and 3 are marked unhealthy. Target 1 passes by luck and gets all the traffic, so it fails too.',
        active: ['lb', 't1', 'h1'],
        failed: ['t2', 't3'],
        packet: 'h1',
      },
      {
        caption: 'With the ELB health check type, the Auto Scaling group replaces the unhealthy instances. A 20 s cache blip becomes a 9-minute outage.',
        failed: ['t1', 't2', 't3'],
      },
      {
        caption: 'With a shallow check, all targets stay healthy. Redis slowness shows on a dependency panel and opens the Redis breaker (26.3).',
        active: ['t1', 't2', 't3', 'lb', 'h1', 'h2', 'h3'],
      },
    ],
  },
  {
    id: 'd26-8-zonal-shift',
    title: 'Gray zone and zonal shift',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'lb', kind: 'balancer', label: 'ALB', col: 1, row: 0 },
      { id: 'a', kind: 'service', label: 'zone a', sub: '0.2% errors', col: 0, row: 1 },
      { id: 'b', kind: 'service', label: 'zone b', sub: '8% errors', col: 1, row: 1 },
      { id: 'c', kind: 'service', label: 'zone c', sub: '0.2% errors', col: 2, row: 1 },
    ],
    edges: [
      { id: 's1', from: 'lb', to: 'a', kind: 'sync' },
      { id: 's2', from: 'lb', to: 'b', kind: 'sync' },
      { id: 's3', from: 'lb', to: 'c', kind: 'sync' },
    ],
    steps: [
      {
        caption: 'Zone b has an 8% error ratio. Zones a and c have 0.2%. All health checks pass, so the load balancer keeps sending traffic to zone b.',
        active: ['lb', 'a', 'b', 'c', 's1', 's2', 's3'],
        failed: ['b'],
        packet: 's2',
      },
      {
        caption: 'The per-zone breakdown shows the gray zone. Zones a and c have headroom, so you start a zonal shift away from zone b.',
        active: ['lb', 'b'],
        failed: ['s2'],
      },
      {
        caption: 'Traffic goes to zones a and c only. The shift has an expiry, so traffic returns to zone b later unless you extend it.',
        active: ['lb', 'a', 'c', 's1', 's3'],
        packet: 's3',
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '26.8',
  title: 'Zone failure: static stability and health checks',
  minutes: 24,
  objectives: [
    'Find recovery steps that call a control plane during a zone outage, and select a shallow or deep health check.',
    'Calculate the per-zone capacity that keeps a service statically stable when one zone fails.',
    'Predict load balancer and Auto Scaling behavior when a deep health check fails on most or all targets.',
  ],
  pretest: [
    {
      id: '26.8.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'One zone of three is impaired. Your runbook has four steps. Which step is the most likely to fail during the event?',
      options: [
        {
          id: 'a',
          text: 'Raise the Auto Scaling group desired capacity, so that it launches instances in the healthy zones.',
          correct: true,
          why: 'A launch is a control-plane call. Many customers launch in the healthy zones at the same time, so capacity runs short and launches fail.',
        },
        {
          id: 'b',
          text: 'Let the load balancer health checks remove the targets in the impaired zone.',
          correct: false,
          why: 'Health checks are data-plane work that runs all the time. They do not need any new resource.',
        },
        {
          id: 'c',
          text: 'Read the per-zone error ratio on the dashboard.',
          correct: false,
          why: 'Reading existing metrics is not a change. It is the step that tells you which zone to avoid.',
        },
        {
          id: 'd',
          text: 'Start a zonal shift away from the impaired zone.',
          correct: false,
          why: 'A zonal shift is a recovery action designed to work in a zone event. It moves traffic with the data plane.',
        },
      ],
      explanation: 'Plan recovery with actions that change nothing in the cloud. Launch, create, and edit calls are the ones that fail when you need them.',
    },
    {
      id: '26.8.p2',
      type: 'numeric',
      exercise: 'estimate',
      prompt:
        'A service needs 6 instances at peak. It runs in 3 zones. How many instances in total must it run so that it still carries peak load after one zone is lost, with no launch?',
      unit: 'instances',
      answer: 9,
      tolerance: { kind: 'abs', value: 0 },
      steps: ['After one zone fails, 2 zones must carry the peak of 6.', 'Per zone: 6 ÷ 2 = 3 instances.', 'Total: 3 × 3 = 9 instances.'],
      explanation: 'Per zone, you need peak ÷ (zones − 1). With 3 zones, that is 150% of peak in total.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: '`orders-api` runs in an Auto Scaling group with 6 instances in 3 zones. Peak traffic needs 6 instances. At 13:10, one zone is impaired. 2 instances are lost, and the other 4 run at 100% CPU. p99 is 4 s for 70 minutes.',
    },
    {
      kind: 'p',
      text: 'The runbook has three steps. Raise the desired capacity to 9. Edit the Route 53 record to remove the zone. Create a NAT gateway in a healthy zone. Launches fail with `InsufficientInstanceCapacity` for 50 minutes.',
    },
    {
      kind: 'p',
      text: 'One week before, Redis was slow for 20 s. The `/health/deep` check failed on 5 of 6 targets, and the group replaced 5 instances. The outage lasted 9 minutes.',
    },
  ],
  segments: [
    {
      id: '26.8.s1',
      heading: 'Control plane and data plane',
      blocks: [
        {
          kind: 'p',
          text: 'The {{term:data-plane}} does the work: running instances serve, the load balancer routes, health checks run, and DNS answers. The {{term:control-plane}} changes things: launch, create, modify, and edit a record (16.1).',
        },
        { kind: 'diagram', diagramId: 'd26-8-control-data-plane', caption: 'Step through which actions work in a zone event.' },
        {
          kind: 'p',
          text: 'An {{term:auto-scaling-group}} keeps a count of instances across zones, and replaces instances that fail a health check (20.1 has the full lesson). Its scale-out is a control-plane action. During a zone event, it often meets {{term:insufficient-instance-capacity}}.',
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'A Route 53 record change uses the control plane in us-east-1. A runbook step that edits records depends on it. Health-check routing and ARC routing controls do not.',
        },
      ],
    },
    {
      id: '26.8.s2',
      heading: 'Static stability',
      blocks: [
        {
          kind: 'p',
          text: 'A statically stable design keeps working when a zone fails, with no control-plane action. This is {{term:static-stability}}. Each zone needs peak ÷ (N − 1) of capacity, where N is the number of zones.',
        },
        { kind: 'diagram', diagramId: 'd26-8-static-stability', caption: 'Step through the loss of zone b.' },
        {
          kind: 'p',
          text: 'With 3 zones, each zone holds 50% of peak, so the total is 150% of peak. Pre-create every {{term:zonal-resource}}: one {{term:nat-gateway}} per zone (17.3), replicas, and capacity. Recovery is a data-plane action.',
        },
        {
          kind: 'ask',
          question: 'Static stability costs 50% more instances with 3 zones. When is that cost worth it?',
          answer:
            'When the service is critical and a zone event is a real risk to its SLO. The extra cost is known and fixed. The other option is to depend on launches that fail exactly when you need them. With 4 zones, the extra is only 33%.',
        },
      ],
    },
    {
      id: '26.8.s3',
      heading: 'Health-check depth',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:shallow-health-check}} answers from the process: it can take requests, its config loaded, and its local disk is not full. A {{term:deep-health-check}} calls shared dependencies. When a shared dependency slows, a deep check fails on every target at once.',
        },
        { kind: 'diagram', diagramId: 'd26-8-health-depth', caption: 'Step through a 20 s Redis slowdown with a deep check, then a shallow one.' },
        {
          kind: 'p',
          text: 'ALB and NLB {{term:lb-fail-open|fail open}} when all targets are unhealthy. When most fail, the few healthy targets get all the traffic and fall. This is a {{term:health-check-cascade}}. An Auto Scaling group with the ELB {{term:health-check-type}} can still replace the "unhealthy" instances, because it reads target health, not the routing decision.',
        },
        {
          kind: 'list',
          items: [
            'Use a shallow check for routing and for replacement.',
            'Send dependency health to metrics and to breakers (26.3).',
            'Keep the health path private and its body small: no host names, no versions.',
          ],
        },
      ],
    },
    {
      id: '26.8.s4',
      heading: 'Gray failure in one zone, and zonal shift',
      blocks: [
        {
          kind: 'p',
          text: 'A zone can be slow or lossy while all health checks pass. This is a {{term:gray-failure}} at zone level (18.1). Find it with a breakdown by zone (25.5): one zone at 8% errors, the others at 0.2%.',
        },
        { kind: 'diagram', diagramId: 'd26-8-zonal-shift', caption: 'Step through a gray zone and the shift away from it.' },
        {
          kind: 'p',
          text: '{{term:outlier-detection|Outlier ejection}} removes targets with much higher error rates than their peers. A {{term:zonal-shift}} with {{term:application-recovery-controller|ARC}} moves load balancer traffic away from one zone, with an expiry. {{term:zonal-autoshift|Zonal autoshift}} lets AWS start the shift.',
        },
        {
          kind: 'ask',
          question: 'When do you start a {{term:zone-evacuation}}?',
          answer:
            'When one zone is clearly worse than the others, and the other zones have the headroom to carry its traffic. Static stability makes the second condition true. Without headroom, the shift moves the overload to the healthy zones.',
        },
      ],
    },
  ],
  worked: {
    title: 'Make orders-api statically stable and fix the runbook',
    problem: [
      {
        kind: 'p',
        text: 'Peak needs 6 instances in 3 zones. Fix the capacity, the three runbook steps, and the health check from the scenario.',
      },
    ],
    steps: [
      { text: 'Peak needs 6 instances.', fade: 0 },
      { text: 'Per zone: 6 ÷ (3 − 1) = 3, so 9 instances in total. This is 50% more instance cost.', fade: 1 },
      { text: 'Runbook step 1 raises desired capacity, a control-plane action. Remove it: the capacity is already in place.', fade: 1 },
      {
        text: 'Runbook step 2 edits a Route 53 record, a control-plane action. Replace it with health-check routing and a zonal shift.',
        fade: 0,
      },
      { text: 'Runbook step 3 creates a NAT gateway. Pre-create one NAT gateway per zone instead.', fade: 0 },
      {
        text: 'Health check: change the target group to a shallow `/healthz`. Keep the ELB health check type with a grace period, and send dependency checks to metrics.',
        fade: 2,
      },
    ],
    result:
      'With 9 instances and pre-created zonal resources, a zone loss needs no launch, no create, and no record edit. The shallow check stops a slow cache from removing the fleet. The runbook keeps only data-plane actions.',
  },
  failureModes: [
    {
      title: 'A scale-out during the outage fails',
      symptom: 'p99 stays at 4 s for 70 minutes. The runbook step "raise desired capacity" does not help.',
      signals:
        'The group activity log shows "We currently do not have sufficient m6i.large capacity in the Availability Zone you requested" (`InsufficientInstanceCapacity`). In-service instances stay at 4 of 6. CPU is 100% in the healthy zones.',
      fix: 'Static stability: put the capacity in place before the event, at peak ÷ (zones − 1) per zone.',
    },
    {
      title: 'Deep-check cascade',
      symptom: 'A 20 s Redis slowdown causes a 9-minute outage of the whole service.',
      signals:
        '`UnHealthyHostCount` goes from 0 to 5 in one interval when Redis p99 rises. The one healthy target gets 6 times its normal traffic. The activity log shows "an instance was taken out of service in response to an ELB system health check failure".',
      fix: 'Use a shallow check for routing and replacement. Put dependency health in metrics and breakers.',
    },
    {
      title: 'Gray zone',
      symptom: 'About 3% of all requests fail, and the cause is not visible on the fleet dashboard.',
      signals:
        'The breakdown by zone shows zone b at an 8% error ratio, and zones a and c at 0.2%. All health checks pass.',
      fix: 'Start a zonal shift away from zone b. Add per-zone error alerts, so that the next gray zone pages.',
    },
  ],
  drill: {
    id: '26.8.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'e'],
    prompt:
      'An agent wrote the Terraform and the zone-outage runbook for `orders-api`. Peak load needs 6 instances. The ALB is public. Review both. Mark each line that breaks static stability, causes a cascade, or exposes internal data.',
    artifact: {
      title: 'infra/orders-api.tf and runbook/zone-outage.md',
      language: 'hcl',
      lines: [
        '# infra/orders-api.tf (agent output). Terraform 1.9, AWS provider 6.x.',
        'resource "aws_lb_target_group" "orders" {',
        '  name     = "orders-api"',
        '  port     = 8080',
        '  protocol = "HTTP"',
        '  vpc_id   = var.vpc_id',
        '  health_check {',
        '    path                = "/health/deep" # runs SELECT 1 on PostgreSQL and PING on Redis',
        '    interval            = 10',
        '    timeout             = 5',
        '    healthy_threshold   = 3',
        '    unhealthy_threshold = 2',
        '    matcher             = "200"',
        '  }',
        '}',
        '',
        'resource "aws_autoscaling_group" "orders" {',
        '  name                      = "orders-api"',
        '  min_size                  = 6',
        '  max_size                  = 12',
        '  desired_capacity          = 6',
        '  vpc_zone_identifier       = var.private_subnet_ids # one subnet in each of 3 zones',
        '  target_group_arns         = [aws_lb_target_group.orders.arn]',
        '  health_check_type         = "ELB"',
        '  health_check_grace_period = 300',
        '  launch_template {',
        '    id      = aws_launch_template.orders.id',
        '    version = aws_launch_template.orders.latest_version',
        '  }',
        '}',
        '',
        'resource "aws_lb_listener_rule" "health" {',
        '  listener_arn = aws_lb_listener.public_https.arn',
        '  priority     = 5',
        '  action {',
        '    type             = "forward"',
        '    target_group_arn = aws_lb_target_group.orders.arn',
        '  }',
        '  condition {',
        '    path_pattern {',
        '      values = ["/health/*"]',
        '    }',
        '  }',
        '}',
        '# Example /health/deep body: {"db":"orders-db.cluster-c9xk2.us-east-1.rds.amazonaws.com","redis":"orders-cache.x1y2.use1.cache.amazonaws.com","node":"22.11.0"}',
        '',
        '# runbook/zone-outage.md (agent output)',
        '# 1. Raise the group desired capacity to 9: aws autoscaling set-desired-capacity --auto-scaling-group-name orders-api --desired-capacity 9',
        '# 2. Remove the impaired zone: edit the Route 53 record orders.internal.example.com',
        '# 3. If private subnets lose egress, create a NAT gateway in a healthy zone.',
      ],
    },
    defects: [
      {
        lines: [8, 24],
        title: 'A deep check drives routing and replacement',
        why: 'When PostgreSQL or Redis slows, the check fails on every target at once. Most targets leave the load balancer, the rest take all the traffic, and the ELB health check type makes the group replace healthy instances.',
        fix: 'Point the target group at a shallow `/healthz` that checks only the process. Send dependency health to metrics and breakers.',
      },
      {
        lines: [21, 48, 49, 50],
        title: 'No static stability: recovery depends on the control plane',
        why: 'With 6 instances for a peak of 6, losing a zone leaves 4. The runbook then launches, edits a Route 53 record, and creates a NAT gateway. These are control-plane calls that fail or throttle in a zone event.',
        fix: 'Run 9 instances (3 per zone), and pre-create a NAT gateway per zone. Replace the runbook steps with a zonal shift and health-check routing.',
      },
      {
        lines: [41, 45],
        title: 'The deep health endpoint is public and shows internal hosts',
        why: 'The public listener forwards `/health/*`, so anyone can read the database and Redis host names and the runtime version. Each call also runs two queries, so a flood of health requests loads the shared stores.',
        fix: 'Remove the public listener rule. The ALB checks targets directly, so the health path needs no listener route. Return only a status code and a small body.',
      },
    ],
    decoys: [
      {
        lines: [25],
        why: '`health_check_grace_period = 300` is correct. New instances get time to start before health checks can mark them for replacement.',
      },
      {
        lines: [22],
        why: 'One private subnet in each of 3 zones is the correct spread for the group. The defect is the count of instances, not the placement.',
      },
    ],
    explanation:
      'The defects interact. The missing capacity makes a zone loss an overload, and the runbook tries to fix it with calls that fail during the event. The deep check turns any shared slowness into a fleet-wide replacement. The public health route adds an information leak and a way to load the database.',
  },
  retrieval: [
    {
      id: '26.8.r1',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'A service needs 8 instances at peak. It runs in 4 zones. How many instances in total keep it statically stable when one zone fails? Round up to whole instances per zone.',
      unit: 'instances',
      answer: 12,
      tolerance: { kind: 'abs', value: 0 },
      steps: [
        'After one zone fails, 3 zones carry the peak of 8.',
        'Per zone: 8 ÷ 3 = 2.67, rounded up to 3 instances.',
        'Total: 3 × 4 = 12 instances, which is 150% of peak because of the rounding.',
      ],
      explanation:
        'The formula is peak ÷ (zones − 1) per zone. Rounding up per zone can add more than the formula shows, so check the real count.',
    },
    {
      id: '26.8.r2',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'A target group uses `/health/deep`, which calls Redis. The Auto Scaling group uses the ELB health check type. Redis is slow for 20 s, and the check fails on 5 of 6 targets. What happens?',
      options: [
        {
          id: 'a',
          text: 'The one healthy target gets all the traffic and is overloaded, and the group replaces the 5 unhealthy instances.',
          correct: true,
          why: 'The ALB routes only to healthy targets while at least one exists. The group reads target health and starts replacements, which take minutes.',
        },
        {
          id: 'b',
          text: 'The ALB fails open and sends traffic to all 6 targets, so nothing changes.',
          correct: false,
          why: 'Fail open happens only when all targets are unhealthy. With one healthy target, all traffic goes to it.',
        },
        {
          id: 'c',
          text: 'Nothing happens, because Redis recovers in 20 s.',
          correct: false,
          why: 'Two failed checks at a 10 s interval are enough to mark the targets unhealthy. Replacement then continues after Redis recovers.',
        },
        {
          id: 'd',
          text: 'The group adds 5 new instances and keeps the old ones.',
          correct: false,
          why: 'The group terminates instances that fail the health check and launches replacements. It does not add capacity.',
        },
      ],
      explanation: 'A deep check makes a shared dependency a single point that removes the whole fleet. Use a shallow check for routing and replacement.',
    },
    {
      id: '26.8.r3',
      type: 'choice',
      exercise: 'tradeoff',
      justify: true,
      proofs: ['c'],
      prompt:
        'You specify the health check for a stateless API behind an ALB and an Auto Scaling group. The API uses a shared PostgreSQL cluster and a shared Redis. Which check do you select for routing and replacement?',
      options: [
        {
          id: 'a',
          text: 'A shallow check: the process is up, config is loaded, the local disk is not full. Dependency health goes to metrics and breakers.',
          correct: true,
          why: 'A shallow check fails only for a fault in the instance, which a replacement can fix. A shared fault is handled by breakers and alerts.',
        },
        {
          id: 'b',
          text: 'A deep check that calls PostgreSQL and Redis, so that broken instances leave the pool.',
          correct: false,
          why: 'A shared dependency fault fails the check on every instance at once. Replacing instances does not fix a shared store.',
        },
        {
          id: 'c',
          text: 'A TCP check on port 8080.',
          correct: false,
          why: 'A TCP check passes when the process accepts connections but cannot serve, for example after a bad config load. It is too shallow.',
        },
        {
          id: 'd',
          text: 'No health check, to avoid cascades.',
          correct: false,
          why: 'The load balancer then keeps sending traffic to crashed or hung instances, and the group never replaces them.',
        },
      ],
      explanation:
        'Match the check to the action it drives. Routing and replacement act on one instance, so the check must test only that instance.',
    },
    {
      id: '26.8.r4',
      type: 'match',
      exercise: 'label',
      proofs: ['a', 'e'],
      diagramId: 'd26-8-control-data-plane',
      prompt: 'Match each action with its behavior during a zone event.',
      pairs: [
        { id: 'a', left: 'Target health checks', right: 'Data plane: keeps running during the event' },
        { id: 'b', left: 'RunInstances (launch)', right: 'Control plane: can fail on capacity or throttling' },
        { id: 'c', left: 'Route 53 record change', right: 'Control plane in us-east-1' },
        { id: 'd', left: 'ARC zonal shift', right: 'Recovery action with an expiry' },
      ],
      explanation:
        'A zone runbook uses data-plane actions: health checks and a zonal shift move traffic. Launches and record edits change the cloud, and they can fail during the event.',
    },
    {
      id: '26.8.r5',
      type: 'defect',
      exercise: 'review',
      proofs: ['b', 'e'],
      prompt: 'Review this zone-outage runbook for a statically stable service (3 instances per zone, NAT gateway per zone). Mark each step that depends on a control plane during the event.',
      artifact: {
        title: 'runbook/zone-outage.md (agent draft)',
        language: 'markdown',
        lines: [
          '# Zone outage: orders-api',
          '1. Open the dashboard breakdown by zone. Confirm one zone has a much higher error ratio.',
          '2. Check that the other two zones are below 60% CPU.',
          '3. Start an ARC zonal shift away from the bad zone for 4 hours.',
          '4. Create a new launch template version with a larger instance type, and start an instance refresh.',
          '5. Update the private DNS record of the internal API to remove the bad zone IP.',
          '6. Post a status update every 30 minutes until the zone recovers.',
          '7. Before the shift expires, decide to extend or cancel it from the zone metrics.',
        ],
      },
      defects: [
        {
          lines: [4],
          title: 'An instance refresh during the event',
          why: 'A new launch template and an instance refresh are control-plane changes. They need launches in the healthy zones, which can fail, and they replace instances that work.',
          fix: 'Remove the step. The capacity is already in place. Change instance types later as a normal change.',
        },
        {
          lines: [5],
          title: 'A DNS record edit during the event',
          why: 'A record change is a control-plane call. The internal API is behind the load balancer, so the zonal shift already moves its traffic.',
          fix: 'Remove the step, or use health-check routing that moves traffic with no record change.',
        },
      ],
      decoys: [
        {
          lines: [3],
          why: 'A zonal shift is the correct data-plane action. A 4-hour expiry is a normal start, and step 7 handles the end.',
        },
        {
          lines: [2],
          why: 'Checking headroom in the other zones before the shift is correct. Without headroom, the shift moves the overload.',
        },
      ],
      explanation:
        'A statically stable service needs only data-plane steps in its zone runbook: confirm, shift, communicate, and decide on the expiry. Any launch, create, or edit step is a risk that the design already removed.',
    },
    {
      id: '26.8.r6',
      type: 'choice',
      exercise: 'predict',
      proofs: ['e', 'a'],
      prompt:
        'Zone b shows an 8% error ratio, and zones a and c show 0.2%. All health checks pass. Zones a and c run at 45% CPU, and the service is statically stable. What do you do first?',
      options: [
        {
          id: 'a',
          text: 'Start a zonal shift away from zone b, then investigate zone b.',
          correct: true,
          why: 'One zone is clearly worse, and the others have headroom. The shift stops most of the impact in minutes, and it expires if you forget it.',
        },
        {
          id: 'b',
          text: 'Wait for the health checks to remove the bad targets.',
          correct: false,
          why: 'The checks pass, which is the definition of this gray failure. They will not remove anything.',
        },
        {
          id: 'c',
          text: 'Terminate the instances in zone b so that the group replaces them.',
          correct: false,
          why: 'The replacements launch into the same impaired zone, or fail to launch. This is a control-plane action on a zone problem.',
        },
        {
          id: 'd',
          text: 'Restart the application on all instances in all zones.',
          correct: false,
          why: 'The fault is in zone b, not in the process. A restart drops in-flight requests in the healthy zones too.',
        },
      ],
      explanation: 'Evacuate a clearly worse zone when the others have headroom. Static stability is what makes this safe.',
    },
  ],
  checklist: [
    'The service carries peak load with one zone lost, with no launch, create, or record edit.',
    'No runbook step calls a control plane during a zone event.',
    'The routing and replacement health check is shallow, private, and cheap.',
    'A per-zone breakdown and alert can find a gray zone.',
    'The runbook has a zonal shift (or an equivalent), with the rule for when to evacuate.',
  ],
  glossary: [
    'static-stability',
    'shallow-health-check',
    'deep-health-check',
    'lb-fail-open',
    'health-check-cascade',
    'zone-evacuation',
    'zonal-shift',
    'zonal-autoshift',
    'application-recovery-controller',
    'insufficient-instance-capacity',
  ],
};
