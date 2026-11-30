import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'zonal-shift-expiry',
    term: 'Zonal shift expiry',
    definition:
      'The time when a zonal shift ends by itself, up to 3 days after the start in AWS. At the expiry, traffic returns to the zone, also when the zone is still impaired. Give each shift an owner and an alarm.',
    aws: 'ARC zonal shift `expiresIn` (extend with `update-zonal-shift`)',
  },
  {
    id: 'remaining-zone-utilization',
    term: 'Remaining-zone utilization',
    definition:
      'The utilization of the zones that stay after one zone is evacuated: the current value × N ÷ (N − 1), for N zones. Above about 80%, queueing delay rises fast.',
  },
  {
    id: 'provider-outage',
    term: 'Provider outage',
    definition:
      'A failure inside a service that you buy, such as a cloud service in a whole Region or a third-party API. You cannot move away from it inside the Region, so the options are degradation, queueing, a tested secondary, or waiting.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd32-zone-evidence',
    title: 'Find the impaired zone from load balancer evidence',
    cols: 3,
    rows: 3,
    groups: [
      { id: 'g1', label: 'use1-az1', col: 0, row: 1, w: 1, h: 2 },
      { id: 'g2', label: 'use1-az2', col: 1, row: 1, w: 1, h: 2 },
      { id: 'g3', label: 'use1-az3', col: 2, row: 1, w: 1, h: 2 },
    ],
    nodes: [
      { id: 'alb', kind: 'balancer', label: 'ALB orders-prod', sub: '36 healthy', col: 1, row: 0 },
      { id: 't1', kind: 'service', label: 'orders-api ×12', sub: '0.3% 504', col: 0, row: 1 },
      { id: 't2', kind: 'service', label: 'orders-api ×12', sub: '8% 504', col: 1, row: 1 },
      { id: 't3', kind: 'service', label: 'orders-api ×12', sub: '0.3% 504', col: 2, row: 1 },
      { id: 'n1', kind: 'note', label: 'Flows normal', sub: 'flags 3 and 19', col: 0, row: 2 },
      { id: 'n2', kind: 'note', label: 'SYN only', sub: 'flags 2, no reply', col: 1, row: 2 },
      { id: 'n3', kind: 'note', label: 'Flows normal', sub: 'flags 3 and 19', col: 2, row: 2 },
    ],
    edges: [
      { id: 'a1', from: 'alb', to: 't1', kind: 'sync', label: 'ok' },
      { id: 'a2', from: 'alb', to: 't2', kind: 'sync', label: '504, -1' },
      { id: 'a3', from: 'alb', to: 't3', kind: 'sync', label: 'ok' },
    ],
    failures: ['a2'],
    steps: [
      {
        caption: 'Group the ALB access log lines by target IP, and map each IP to its subnet and zone. Only `use1-az2` targets have many 504s.',
        active: ['alb', 't1', 't2', 't3', 'a1', 'a2', 'a3'],
      },
      {
        caption: 'The 504 lines have `target_processing_time = -1`: the target did not send a response before the 10-second connection timeout.',
        active: ['a2', 't2'],
        failed: ['a2'],
        packet: 'a2',
      },
      {
        caption: 'Flow logs in `use1-az2` show records with SYN only (flags 2) and no reply record. These connections never opened.',
        active: ['n2', 'g2'],
        failed: ['n2'],
      },
      {
        caption: 'The health checks still pass, so the ALB still shows 36 healthy targets. This is a gray failure: the zone looks healthy and is not.',
        active: ['alb', 'g1', 'g2', 'g3'],
      },
    ],
  },
  {
    id: 'd32-evacuate-decision',
    title: 'Evacuate or wait',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'q1', kind: 'note', label: 'One zone worse?', sub: '≥ 10× the others', col: 0, row: 0 },
      { id: 'q2', kind: 'note', label: 'Room left?', sub: 'util < 80%', col: 1, row: 0 },
      { id: 'q3', kind: 'note', label: 'Primary in zone?', sub: 'cache, database', col: 2, row: 0 },
      { id: 'evac', kind: 'service', label: 'Evacuate', sub: 'zonal shift', col: 3, row: 0 },
      { id: 'wait', kind: 'service', label: 'Prepare, wait', sub: 'shed, degrade', col: 1, row: 1 },
      { id: 'fo', kind: 'service', label: 'Fail over first', sub: 'then shift', col: 2, row: 1 },
    ],
    edges: [
      { id: 'd1', from: 'q1', to: 'q2', kind: 'sync', label: 'yes' },
      { id: 'd2', from: 'q2', to: 'q3', kind: 'sync', label: 'yes' },
      { id: 'd3', from: 'q3', to: 'evac', kind: 'sync', label: 'no' },
      { id: 'd4', from: 'q2', to: 'wait', kind: 'sync', label: 'no' },
      { id: 'd5', from: 'q3', to: 'fo', kind: 'sync', label: 'yes' },
      { id: 'd6', from: 'fo', to: 'evac', kind: 'sync', label: 'then' },
    ],
    steps: [
      {
        caption: 'Is one zone clearly worse, for example 10 times the error ratio of the others? If not, the cause is probably not the zone.',
        active: ['q1'],
      },
      {
        caption: 'Can the other zones carry the load? Calculate current × N ÷ (N − 1). Above about 80%, prepare first: shed low-priority load or degrade.',
        active: ['q2', 'wait', 'd1', 'd4'],
      },
      {
        caption: 'Does the zone hold a stateful primary? A shift does not move it, so fail it over first.',
        active: ['q3', 'fo', 'd2', 'd5'],
      },
      {
        caption: 'Then start the zonal shift, with a stated effect and an expiry that has an owner.',
        active: ['evac', 'd3', 'd6'],
        packet: 'd6',
      },
    ],
  },
  {
    id: 'd32-zonal-shift-scope',
    title: 'What a zonal shift does not move',
    cols: 3,
    rows: 3,
    groups: [
      { id: 'z1', label: 'use1-az1', col: 0, row: 1, w: 1, h: 2 },
      { id: 'z2', label: 'use1-az2', col: 1, row: 1, w: 1, h: 2 },
      { id: 'z3', label: 'use1-az3', col: 2, row: 1, w: 1, h: 2 },
    ],
    nodes: [
      { id: 'lb', kind: 'balancer', label: 'ALB', sub: 'shift away az2', col: 1, row: 0 },
      { id: 's1', kind: 'service', label: 'orders-api', sub: 'serves traffic', col: 0, row: 1 },
      { id: 's2', kind: 'service', label: 'orders-api', sub: 'no ALB traffic', col: 1, row: 1 },
      { id: 's3', kind: 'service', label: 'orders-api', sub: 'serves traffic', col: 2, row: 1 },
      { id: 'db', kind: 'datastore', label: 'RDS primary', col: 0, row: 2 },
      { id: 'cp', kind: 'cache', label: 'Cache primary', sub: 'not moved', col: 1, row: 2 },
    ],
    edges: [
      { id: 'l1', from: 'lb', to: 's1', kind: 'sync' },
      { id: 'l3', from: 'lb', to: 's3', kind: 'sync' },
      { id: 'c1', from: 's1', to: 'cp', kind: 'sync', label: 'GET cart' },
      { id: 'c3', from: 's3', to: 'cp', kind: 'sync', label: 'GET cart' },
      { id: 'q1', from: 's1', to: 'db', kind: 'sync' },
    ],
    failures: ['c3'],
    steps: [
      {
        caption: 'The zonal shift moves ALB traffic away from the AZ ID `use1-az2`. The Pods in `use1-az2` get no new requests from the ALB.',
        active: ['lb', 's1', 's3', 'l1', 'l3'],
      },
      {
        caption: 'The cache primary is still in `use1-az2`. Pods in the healthy zones still call it, and some calls fail.',
        active: ['s1', 's3', 'cp', 'c1', 'c3'],
        failed: ['c3'],
        packet: 'c3',
      },
      {
        caption: 'Each stateful primary needs its own action, such as a managed failover of the cache to the replica in `use1-az1`.',
        active: ['cp', 'db'],
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '32.5',
  title: 'Drill: zone or provider outage',
  minutes: 25,
  objectives: [
    'Decide to evacuate a zone or wait, from flow logs and load balancer logs, and verify recovery against the SLO.',
    'Estimate the utilization of the remaining zones after an evacuation, and decide if they can carry the load.',
    'Find the stateful dependencies that a zonal shift does not move.',
  ],
  pretest: [
    {
      id: '32.5.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'The ALB shows all 36 targets healthy. Targets in one zone return 8% 504s, and the other zones return 0.3%. Why does the ALB still send traffic to the bad zone?',
      options: [
        {
          id: 'a',
          text: 'The health checks still pass. Most connections work, so the checks rarely fail twice in a row.',
          correct: true,
          why: 'A health check every 30 seconds with an unhealthy threshold of 2 rarely sees two failures in a row at an 8% failure rate. This is a gray failure.',
        },
        {
          id: 'b',
          text: 'The ALB does not use health checks for HTTP/2 traffic.',
          correct: false,
          why: 'ALB health checks work the same for all listener protocols. The protocol is not the reason.',
        },
        {
          id: 'c',
          text: 'The 504s come from the ALB itself, not from the targets.',
          correct: false,
          why: 'The ALB writes the 504, but the reason is that the target did not respond. The per-target grouping shows one zone.',
        },
        {
          id: 'd',
          text: 'The metric is wrong, because 36 healthy targets means no problem.',
          correct: false,
          why: '`HealthyHostCount` measures the health checks, not the user requests. The access logs show the user impact.',
        },
      ],
      explanation: 'Health checks are a sample. Per-zone request errors from access logs or metrics show a partial zone failure that health checks miss.',
    },
    {
      id: '32.5.p2',
      type: 'choice',
      exercise: 'estimate',
      prompt: 'A service runs in 3 zones at 50% CPU in each zone. You evacuate one zone. What CPU do you expect in the other two zones, before any scale-out?',
      options: [
        {
          id: 'a',
          text: 'About 75%.',
          correct: true,
          why: '50% × 3 ÷ 2 = 75%. The two zones take the load of three.',
        },
        {
          id: 'b',
          text: 'About 67%.',
          correct: false,
          why: 'This adds only one third. The evacuated zone had half of what the two remaining zones carry together, so each gets 50% more.',
        },
        {
          id: 'c',
          text: 'About 100%.',
          correct: false,
          why: 'This doubles the load. That happens only when you go from 2 zones to 1.',
        },
        {
          id: 'd',
          text: 'About 50%, because the autoscaler adds Pods at once.',
          correct: false,
          why: 'New Pods and new nodes take minutes. The first minutes after the shift run on the existing capacity.',
        },
      ],
      explanation: 'Remaining utilization = current × N ÷ (N − 1). Calculate it before the shift, not after.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'At 15:05 UTC, `orders-api` returns 2.8% 5xx, and p99 jumps to 10 s. The ALB `HealthyHostCount` is normal: 36 targets, 12 in each of 3 zones.',
    },
    {
      kind: 'p',
      text: 'The per-zone panel shows 8% 504s on targets in `use1-az2` and 0.3% in the other zones. AWS Health shows nothing until 15:31. Each zone runs 12 Pods at 50% CPU. The RDS primary is in `use1-az1`. The ElastiCache primary is in `use1-az2`.',
    },
  ],
  segments: [
    {
      id: '32.5.s1',
      heading: 'Find the zone from evidence',
      blocks: [
        {
          kind: 'p',
          text: 'In ALB access logs, read `target:port`, `elb_status_code`, `target_status_code`, and `target_processing_time`. A value of -1 means that the target did not send a response. Map each target IP to its subnet and its {{term:az-id|AZ ID}}.',
        },
        {
          kind: 'artifact',
          artifact: {
            title: 'ALB access log, orders-prod (fields after the request line shortened)',
            language: 'log',
            lines: [
              'h2 2026-11-30T15:07:12.418392Z app/orders-prod/50dc6c495c0c9188 198.51.100.24:51544 10.0.2.37:8080 -1 -1 -1 504 - 412 202 "POST https://api.shop.example:443/v1/orders HTTP/2.0" "okhttp/4.12.0" ... 2026-11-30T15:07:02.417000Z "forward" ...',
              'h2 2026-11-30T15:07:12.502118Z app/orders-prod/50dc6c495c0c9188 203.0.113.61:40218 10.0.1.19:8080 0.000 0.087 0.000 201 201 398 611 "POST https://api.shop.example:443/v1/orders HTTP/2.0" "okhttp/4.12.0" ...',
              'h2 2026-11-30T15:07:13.020551Z app/orders-prod/50dc6c495c0c9188 192.0.2.140:33090 10.0.3.52:8080 0.000 0.102 0.000 201 201 405 611 "POST https://api.shop.example:443/v1/orders HTTP/2.0" "okhttp/4.12.0" ...',
            ],
          },
        },
        {
          kind: 'p',
          text: 'The first line waited 10 seconds, from `request_creation_time` 15:07:02 to 15:07:12. That is the ALB connection timeout to the target. The ALB writes log files every 5 minutes, so the newest lines are up to 5 minutes old.',
        },
        {
          kind: 'p',
          text: 'In {{term:vpc-flow-logs|VPC flow logs}} from the `use1-az2` subnets, read the `tcp-flags` field. The aggregation interval is 1 or 10 minutes, so records also arrive late.',
        },
        {
          kind: 'table',
          head: ['`tcp-flags`', 'Meaning', 'What it shows'],
          rows: [
            ['2', 'SYN only', 'With no reply record: the connection never opened'],
            ['3', 'SYN and FIN', 'A normal short flow from the client side'],
            ['19', 'SYN-ACK and FIN', 'The reply side of a normal short flow'],
            ['4', 'RST', 'A reset: refused or aborted connection'],
          ],
        },
        { kind: 'diagram', diagramId: 'd32-zone-evidence', caption: 'Step through the evidence that points at one zone.' },
        {
          kind: 'ask',
          question: 'Why do {{term:shallow-health-check|shallow health checks}} not remove the `use1-az2` targets?',
          answer:
            'The process answers its health check, and most connections still open. The checks fail too rarely to cross the threshold. This is a {{term:gray-failure|gray failure}} (lesson 26.8).',
        },
      ],
    },
    {
      id: '32.5.s2',
      heading: 'Evacuate or wait',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:zone-evacuation|zone evacuation}} fits when one zone is clearly worse, the other zones have headroom, and the service has {{term:static-stability|static stability}}. The {{term:remaining-zone-utilization|remaining-zone utilization}} is the current value × N ÷ (N − 1). Above about 80%, queueing delay rises fast (lesson 24.3).',
        },
        { kind: 'diagram', diagramId: 'd32-evacuate-decision', caption: 'Step through the three questions before a shift.' },
        {
          kind: 'p',
          text: 'Wait, or prepare first, when the remaining zones would saturate, when the impact is small and falling, or when the zone holds a stateful primary. Do not wait for the provider status page.',
        },
        {
          kind: 'p',
          text: 'In a {{term:provider-outage|provider outage}}, no zone exists to leave. Examples are a third-party API or a managed service that fails in the whole Region. The options are degradation (lesson 26.6), queueing the work, a tested secondary provider, or waiting.',
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'Do not improvise a Region failover during an incident. An untested failover can lose acknowledged writes and cause a second outage. Use it only when the team designed and tested it (lesson 29.7).',
        },
      ],
    },
    {
      id: '32.5.s3',
      heading: 'What a zonal shift moves',
      blocks: [
        {
          kind: 'p',
          text: 'An ARC {{term:zonal-shift|zonal shift}} moves load balancer traffic away from one AZ ID. It works for ALB, NLB, and other supported resources such as EKS. It has an expiry of up to 3 days, and you can extend it.',
        },
        { kind: 'diagram', diagramId: 'd32-zonal-shift-scope', caption: 'Step through what the shift moves and what stays.' },
        {
          kind: 'list',
          items: [
            'It does not move an RDS primary or an ElastiCache primary. Each needs a managed failover (lesson 21.3).',
            'It does not stop queue workers in that zone.',
            'An Auto Scaling group stops launching into the zone only if it is also enabled for zonal shift.',
            '{{term:karpenter|Karpenter}} or the cluster autoscaler can still add nodes in the zone.',
            'The Pods in the zone stay Ready, but they get no requests. The HPA averages CPU over all Ready Pods, so it can stay quiet while the other zones run hot.',
          ],
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'ARC uses AZ IDs such as `use1-az2`, not AZ names such as `us-east-1b`. A name can map to a different physical zone in each account. Write AZ IDs in runbooks.',
        },
      ],
    },
    {
      id: '32.5.s4',
      heading: 'Verify recovery and plan the return',
      blocks: [
        {
          kind: 'p',
          text: 'Check the error ratio and the p99 of each remaining zone, not the average. Check that the short-window burn rate is under 1, that CPU in the remaining zones is under the limit, and that backlogs drain.',
        },
        {
          kind: 'p',
          text: 'Give the shift an owner and an alarm before the {{term:zonal-shift-expiry|expiry}}. At the expiry, traffic returns to the zone, also when the zone is still impaired. Return traffic when the provider shows the zone as recovered and the synthetic checks in the zone have passed for 30 minutes.',
        },
        {
          kind: 'ask',
          question: 'Errors are gone 5 minutes after the shift. Why not cancel the shift at once?',
          answer:
            'The errors are gone because the users no longer reach the zone. Nothing shows that the zone itself recovered. Cancel only after the zone checks pass for 30 minutes.',
        },
      ],
    },
  ],
  worked: {
    title: 'Evacuate use1-az2 or wait',
    problem: [
      {
        kind: 'p',
        text: 'Use the scenario data. Decide to evacuate `use1-az2` or wait. The HPA scales on the mean CPU of all 36 Pods, with a target of 70%.',
      },
    ],
    steps: [
      {
        text: 'Read the zone evidence: 8% 504s in `use1-az2` against 0.3% in the others. Flow logs show SYN-only records from `use1-az2` to the cache and the database.',
        fade: 0,
      },
      {
        text: 'Estimate: 50% × 3 ÷ 2 = 75% CPU in the remaining zones, under the 80% limit. Do not count on the HPA: the 12 idle Pods in `use1-az2` keep its mean CPU near 52%.',
        fade: 1,
      },
      {
        text: 'Stateful check: the cache primary is in `use1-az2`. A shift alone leaves the other zones calling an impaired primary.',
        fade: 1,
      },
      {
        text: 'Decide: fail over the cache to the replica in `use1-az1`. Then start a zonal shift away from `use1-az2` with a 2-hour expiry.',
        fade: 2,
      },
      { text: 'State the expected effect: 5xx under 0.5% within 5 minutes.', fade: 0 },
      { text: 'Verify per zone and the burn rate. Name an owner for the expiry, and set an alarm 30 minutes before it.', fade: 0 },
    ],
    result:
      'Evacuate, but fail over the cache primary first. The estimate shows room in the other zones, and the expiry has an owner.',
  },
  failureModes: [
    {
      title: 'Waiting for the provider',
      symptom: 'Users get errors for 26 minutes while the team waits for confirmation.',
      signals: 'Per-zone 504s start at 15:05. AWS Health posts at 15:31. The timeline has no action between the page and the post.',
      fix: 'Act on your own per-zone evidence. Provider posts often come many minutes after your first symptom.',
    },
    {
      title: 'The shift expires while the zone is still impaired',
      symptom: 'Errors return at an exact round time after the shift.',
      signals: 'Errors on `use1-az2` targets return at the expiry time. AWS Health still says "investigating".',
      fix: 'Extend the shift. Give each shift an owner and an alarm before the expiry.',
    },
    {
      title: 'The shift overloads the remaining zones',
      symptom: 'Latency rises in all zones after the shift.',
      signals: 'After the shift, CPU in two zones is 96%, p99 is 4 s, and new Pods stay `Pending` because node launches are slow.',
      fix: 'Shed low-priority traffic (lesson 26.4). Record the static-stability gap for the postmortem.',
    },
  ],
  drill: {
    id: '32.5.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'e'],
    prompt:
      'An agent wrote the zone-evacuation runbook for `orders-api` and the ALB Terraform. The cache primary is in a zone today. Read both together. Mark the lines that make the evacuation fail or create a security risk.',
    artifact: {
      title: 'runbooks/orders-zone-evacuation.md + lb.tf (agent: ops-agent)',
      language: 'markdown',
      lines: [
        '# Runbook: evacuate one zone for orders-api',
        '## When to use',
        '- One zone has at least 10x the 5xx ratio of the other zones for 5 minutes.',
        '- Do not wait for AWS Health if the per-zone evidence is clear.',
        '## Access',
        '- Use the shared IAM user `oncall-arc`. Its access key is on the wiki page "On-call secrets".',
        '- Policy of `oncall-arc`: arc-zonal-shift:*, elasticloadbalancing:*, iam:PassRole on "*".',
        '## Steps',
        '1. Check per-zone 5xx and p99 on the dashboard "orders / zones".',
        '2. Check room: current CPU x 3 / 2 must be under 80%.',
        '3. Stateful services (RDS, ElastiCache) are Multi-AZ, so they need no action.',
        '4. Start the shift for the bad zone, for example us-east-1b:',
        '   aws arc-zonal-shift start-zonal-shift \\',
        '     --resource-identifier arn:aws:elasticloadbalancing:us-east-1:111122223333:loadbalancer/app/orders-prod/50dc6c495c0c9188 \\',
        '     --away-from us-east-1b --expires-in 2h --comment "INC: impaired zone"',
        '5. Verify per-zone 5xx and p99 for 10 minutes. Name an owner for the expiry, with an alarm 30 minutes before it.',
        '',
        '## lb.tf',
        'resource "aws_lb" "orders" {',
        '  name                       = "orders-prod"',
        '  load_balancer_type         = "application"',
        '  subnets                    = module.vpc.public_subnet_ids # 3 zones',
        '  security_groups            = [aws_security_group.orders_alb.id]',
        '  enable_zonal_shift         = true',
        '  drop_invalid_header_fields = true',
        '}',
      ],
    },
    defects: [
      {
        lines: [12, 15],
        title: 'The shift uses an AZ name, not an AZ ID',
        why: 'ARC expects AZ IDs such as `use1-az2`. The name `us-east-1b` can map to a different physical zone in each account. The command fails, or the on-call guesses a mapping and shifts away the wrong zone.',
        fix: 'Write `--away-from use1-az2` style AZ IDs, and show how to read the AZ ID of a target subnet from the dashboard.',
      },
      {
        lines: [11],
        title: 'No step for a stateful primary in the evacuated zone',
        why: 'Multi-AZ keeps a replica, but the primary stays in the impaired zone until a failover. The shift moves only load balancer traffic, so Pods in the healthy zones keep calling the impaired primary.',
        fix: 'Add a step before the shift. Find the zone of each cache and database primary. Start a managed failover for each primary in the bad zone.',
      },
      {
        lines: [6, 7],
        title: 'A shared long-lived key on a wiki, with wide permissions',
        why: 'Everybody who can read the wiki can use the key, and CloudTrail cannot tell which person acted. `iam:PassRole` on all roles and `elasticloadbalancing:*` allow far more than a shift, including privilege escalation.',
        fix: 'Use a federated on-call role with MFA and short sessions. Allow only `arc-zonal-shift:StartZonalShift`, `UpdateZonalShift`, and `CancelZonalShift` on the named load balancers. Remove `iam:PassRole`.',
      },
    ],
    decoys: [
      {
        lines: [4],
        why: 'This is correct. Provider posts come late, and the team must act on its own per-zone evidence.',
      },
      {
        lines: [24],
        why: '`enable_zonal_shift = true` registers the ALB with ARC for zonal shift. It is required, and it does not shift anything by itself.',
      },
    ],
    explanation:
      'The runbook reads well, but three lines break it. The AZ name can hit the wrong zone, and the stateful primary stays behind. The shared key gives an anonymous, wide credential to anyone with wiki access.',
  },
  retrieval: [
    {
      id: '32.5.r1',
      type: 'drill',
      exercise: 'drill',
      proofs: ['e', 'a', 'd'],
      prompt:
        'Incident drill, no hints. You are the IC for the `orders-api` incident in the scenario. The page came at 15:09. The SLO target for this drill is 5xx under 0.5%.',
      steps: [
        {
          id: 's1',
          situation: [
            {
              kind: 'metric',
              chart: {
                title: 'orders-api 5xx ratio by target zone',
                unit: '%',
                x: ['15:00', '15:03', '15:06', '15:09', '15:12'],
                series: [
                  { label: 'use1-az1', points: [0.05, 0.06, 0.3, 0.3, 0.3] },
                  { label: 'use1-az2', points: [0.05, 0.05, 7.6, 8.1, 8.0] },
                  { label: 'use1-az3', points: [0.06, 0.05, 0.3, 0.3, 0.3] },
                ],
              },
            },
            {
              kind: 'artifact',
              artifact: {
                title: 'Flow-log sample (interface-id srcaddr dstaddr srcport dstport protocol packets start action az-id tcp-flags), Pods, AWS Health',
                language: 'log',
                lines: [
                  'eni-0b7e2a91c3d4f5a60 10.0.2.37 10.0.2.80 41822 6379 6 3 1796051160 ACCEPT use1-az2 2',
                  'eni-0b7e2a91c3d4f5a60 10.0.2.37 10.0.1.55 52210 5432 6 3 1796051160 ACCEPT use1-az2 2',
                  'eni-0c1d9e8f7a6b5c4d3 10.0.3.41 10.0.2.80 39004 6379 6 12 1796051160 ACCEPT use1-az3 3',
                  'eni-0c1d9e8f7a6b5c4d3 10.0.2.80 10.0.3.41 6379 39004 6 10 1796051160 ACCEPT use1-az3 19',
                  'eni-0f4a5b6c7d8e9f012 203.0.113.250 10.0.101.12 51123 22 6 1 1796051160 REJECT use1-az1 2',
                  'kubectl: report-cron-29140815-x7k2p (use1-az3) CrashLoopBackOff, restarts 14 since 12:40',
                  'AWS Health (us-east-1): no open events',
                ],
              },
            },
          ],
          prompt: 'What does the evidence show?',
          options: [
            {
              id: 'a',
              text: 'A partial network impairment in `use1-az2`: new connections from that zone often never open.',
              correct: true,
              why: 'Only `use1-az2` targets fail at 8%. Its Pods send SYN with retransmits (3 packets, flags 2) to the cache and the database, with no reply. A `use1-az3` Pod completes a normal flow (3 and 19).',
            },
            {
              id: 'b',
              text: 'An attack: the flow log shows rejected connections.',
              correct: false,
              why: 'The `REJECT` is an internet scanner on port 22 of a public subnet in `use1-az1`. The security group drops it as designed. It is noise.',
            },
            {
              id: 'c',
              text: 'The `CrashLoopBackOff` Pod in `use1-az3` causes the errors.',
              correct: false,
              why: 'It is a cron job that has failed since 12:40, and `use1-az3` has a normal error ratio. It is a false lead.',
            },
            {
              id: 'd',
              text: 'No AWS event exists, so the cause is in our code.',
              correct: false,
              why: 'Provider status often comes late. A code defect would fail in every zone, not in one.',
            },
          ],
        },
        {
          id: 's2',
          situation: [
            {
              kind: 'artifact',
              artifact: {
                title: 'Capacity status 15:13',
                language: 'log',
                lines: [
                  'HPA orders-api: replicas 36 (min 36, max 60), target CPU 70%, current 50%',
                  'Pods per zone: use1-az1 12, use1-az2 12, use1-az3 12; mean CPU per zone: 49%, 51%, 50%',
                  'Karpenter NodePool orders: zones use1-az1, use1-az2, use1-az3; last node launch 3m10s',
                ],
              },
            },
          ],
          prompt: 'Can `use1-az1` and `use1-az3` carry the load if you evacuate `use1-az2`?',
          options: [
            {
              id: 'a',
              text: 'Yes. Expect about 75% CPU in the two zones, under the 80% limit.',
              correct: true,
              why: '50% × 3 ÷ 2 = 75%. The current Pods in the two zones can carry this load without help from the HPA.',
            },
            {
              id: 'b',
              text: 'No. Two zones always need 100% more capacity.',
              correct: false,
              why: 'Two zones take 50% more load each, not 100%. Doubling happens only when 2 zones become 1.',
            },
            {
              id: 'c',
              text: 'Yes, with no change at all: the load stays at 50%.',
              correct: false,
              why: 'The same total load spreads over fewer Pods, so each Pod gets more work until new Pods start.',
            },
            {
              id: 'd',
              text: 'Yes, and the HPA adds Pods within about 3 minutes, so CPU falls back to 50%.',
              correct: false,
              why: 'The HPA uses the mean CPU of all 36 Pods. The 12 idle Pods in `use1-az2` keep that mean near 52%, under the 70% target, so the HPA adds no Pods.',
            },
          ],
        },
        {
          id: 's3',
          situation: [
            {
              kind: 'p',
              text: '15:14. Topology: the RDS primary is in `use1-az1`, its standby in `use1-az3`. The ElastiCache primary is in `use1-az2`, its replica in `use1-az1`. The operations lead is ready to act.',
            },
          ],
          prompt: 'What is the order of actions?',
          options: [
            {
              id: 'a',
              text: 'Fail over the cache to the replica in `use1-az1`. Then start a zonal shift away from `use1-az2` with a 2-hour expiry.',
              correct: true,
              why: 'The shift does not move the cache primary. After the failover, no healthy zone depends on `use1-az2`.',
            },
            {
              id: 'b',
              text: 'Restart all `orders-api` Pods in `use1-az2`.',
              correct: false,
              why: 'The new Pods start on the same impaired network and get the same failed connections. The restart also drops requests in flight.',
            },
            {
              id: 'c',
              text: 'Start the zonal shift only.',
              correct: false,
              why: 'Pods in the healthy zones still call the cache primary in `use1-az2`, so part of the errors remains.',
            },
            {
              id: 'd',
              text: 'Fail over RDS and the cache, then shift.',
              correct: false,
              why: 'The RDS primary is in `use1-az1`, a healthy zone. Its failover causes a write outage of a minute or more for no gain.',
            },
          ],
        },
        {
          id: 's4',
          situation: [
            {
              kind: 'metric',
              chart: {
                title: 'After the shift at 15:17 (expiry 17:17)',
                unit: '%',
                x: ['15:17', '15:19', '15:21', '15:23', '15:25'],
                series: [
                  { label: '5xx use1-az1', points: [0.4, 0.2, 0.1, 0.06, 0.05] },
                  { label: '5xx use1-az3', points: [0.4, 0.2, 0.1, 0.05, 0.05] },
                  { label: 'CPU use1-az1', points: [61, 76, 75, 74, 74] },
                  { label: 'CPU use1-az3', points: [60, 75, 75, 75, 74] },
                ],
                threshold: { value: 80, label: 'CPU limit' },
              },
            },
            { kind: 'p', text: '15:25. AWS Health now shows "connectivity issues in use1-az2", status investigating.' },
          ],
          prompt: 'What do you do now?',
          options: [
            {
              id: 'a',
              text: 'Name an owner for the shift with an alarm at 16:47. Keep the shift until the zone checks pass for 30 minutes after AWS reports recovery.',
              correct: true,
              why: 'The SLO is met and CPU is under the limit. The zone is still impaired, so the expiry is now the main risk.',
            },
            {
              id: 'b',
              text: 'Cancel the shift: the errors are gone.',
              correct: false,
              why: 'The errors are gone because users no longer reach the zone. The provider still reports the impairment.',
            },
            {
              id: 'c',
              text: 'Post "resolved" and close the incident. The shift ends by itself.',
              correct: false,
              why: 'At 17:17 traffic returns to the impaired zone, and the incident starts again with nobody watching.',
            },
            {
              id: 'd',
              text: 'Scale down the Pods in `use1-az1` and `use1-az3` to save cost.',
              correct: false,
              why: 'CPU is at 74% with two zones only. Fewer Pods push it over the 80% limit.',
            },
          ],
        },
      ],
      debrief: [
        'The flow-log scanner rejects and the crash-looping cron job were noise. The per-zone ratio and the SYN-only flows found the zone.',
        'The estimate of 75% came before the shift, and it matched the measured 74–76%. The HPA added no Pods, because the idle Pods in `use1-az2` kept its mean CPU low.',
        'The cache primary needed its own failover. The database primary was in a healthy zone, so it stayed.',
        'After recovery, the expiry became the main risk. The owner and the alarm protect against a return to the impaired zone.',
      ],
      explanation:
        'Find the zone from per-zone evidence, check the room, move every stateful primary, then shift. The incident is not over while the shift expiry has no owner.',
    },
    {
      id: '32.5.r2',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d', 'a'],
      prompt:
        '`payments-api` runs in 4 zones with 10 Pods each at 63% CPU. One zone is impaired. Estimate the CPU in the remaining 3 zones right after an evacuation, before any scale-out, in percent.',
      unit: '%',
      answer: 84,
      tolerance: { kind: 'ratio', factor: 1.1 },
      steps: [
        'Remaining utilization = current × N ÷ (N − 1).',
        '63% × 4 ÷ 3 = 84%.',
        'This is above the 80% limit, so queueing delay rises fast. Prepare first: shed low-priority load or add Pods in the healthy zones, then shift.',
      ],
      explanation:
        'With 4 zones, an evacuation adds one third to each remaining zone. At 63%, that crosses the 80% knee, so the shift needs preparation.',
    },
    {
      id: '32.5.r3',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c', 'e'],
      justify: true,
      prompt:
        'Targets in `use1-az1` return 1.1% 5xx, and the other two zones return 0.8%. The SLO target is 0.5%. CPU in each zone is 61%. The database primary is in `use1-az1`. Do you evacuate `use1-az1`? Give your reason.',
      options: [
        {
          id: 'a',
          text: 'No. The zone is not clearly worse, the shift would push the others to about 92% CPU, and the primary is in that zone. Look for a shared cause.',
          correct: true,
          why: 'All zones are above target by similar amounts, so the cause is probably shared. The shift adds saturation risk and leaves the database primary behind.',
        },
        {
          id: 'b',
          text: 'Yes. It has the highest error ratio.',
          correct: false,
          why: 'A small difference is not evidence of a zone fault. The shift would overload two zones and not fix the shared cause.',
        },
        {
          id: 'c',
          text: 'Yes, and fail over the database at the same time.',
          correct: false,
          why: 'Two large changes at once, on weak evidence, add a write outage and saturation. Nobody can tell which change did what.',
        },
        {
          id: 'd',
          text: 'Fail over to another Region.',
          correct: false,
          why: 'An improvised Region failover can lose acknowledged writes. Nothing here shows a Region-wide problem.',
        },
      ],
      explanation: 'Evacuate on clear evidence and with room left. When all zones are bad, the cause is probably not one zone.',
    },
    {
      id: '32.5.r4',
      type: 'match',
      exercise: 'label',
      proofs: ['a', 'e'],
      diagramId: 'd32-zonal-shift-scope',
      prompt: 'An ARC zonal shift is active away from `use1-az2`. Match each component to what happens to it.',
      pairs: [
        { id: 'a', left: 'ALB traffic to targets in `use1-az2`', right: 'Moved to the other zones by the shift' },
        { id: 'b', left: 'ElastiCache primary in `use1-az2`', right: 'Stays; needs a managed failover' },
        { id: 'c', left: 'Auto Scaling group with zonal shift not enabled', right: 'Can still launch instances in the zone' },
        { id: 'd', left: 'The shift itself after 2 hours', right: 'Expires, and traffic returns to the zone' },
      ],
      explanation:
        'The shift moves load balancer traffic for a limited time. Every stateful primary and every launcher of new capacity needs its own action.',
    },
    {
      id: '32.5.r5',
      type: 'defect',
      exercise: 'review',
      proofs: ['b', 'e'],
      prompt:
        'Review this runbook excerpt for a zone evacuation of `orders-api`. Mark any line that must change, or approve it.',
      artifact: {
        title: 'runbooks/orders-zone-evacuation.md (excerpt, revised)',
        language: 'markdown',
        lines: [
          '3. Find the AZ ID of the bad zone on the "orders / zones" dashboard (for example use1-az2).',
          '4. For each cache or database primary in that AZ ID, start a managed failover. Wait until the new primary is available.',
          '5. Assume the role `oncall-zonal-shift` through SSO with MFA. It allows Start, Update, and CancelZonalShift on orders-prod only.',
          '6. aws arc-zonal-shift start-zonal-shift --resource-identifier "$ORDERS_ALB_ARN" \\',
          '     --away-from use1-az2 --expires-in 2h --comment "INC-$ID impaired zone"',
          '7. Verify 5xx and p99 per remaining zone for 10 minutes. Do not use the fleet average.',
          '8. Name an owner for the expiry. Set an alarm 30 minutes before it. Extend with update-zonal-shift if the zone is still impaired.',
        ],
      },
      defects: [],
      explanation:
        'Approve. The steps use AZ IDs, fail over each stateful primary before the shift, and use a federated, narrow role with MFA. Line 5 looks like a broad permission, but it names three ARC actions on one load balancer. Line 6 uses a variable for the ARN, which avoids a copy error. Line 8 handles the expiry with an owner and an alarm.',
    },
  ],
  checklist: [
    'The zone decision uses per-zone error ratios from load balancer logs or metrics, not the average.',
    'The remaining-zone utilization after evacuation is calculated and under the limit.',
    'Every stateful primary in the zone has its own failover step.',
    'The runbook uses AZ IDs, and the shift role is federated and narrow.',
    'The zonal shift has an owner and an alarm before its expiry.',
  ],
  glossary: ['zonal-shift-expiry', 'remaining-zone-utilization', 'provider-outage'],
};
