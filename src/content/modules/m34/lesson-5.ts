import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'cutover-plan',
    term: 'Cutover plan',
    definition:
      'The document for one migration flip. It has go/no-go criteria, a timed step list with owners, abort points, the rollback path per phase, communication, and one decision owner.',
  },
  {
    id: 'go-no-go-criteria',
    term: 'Go/no-go criteria',
    definition:
      'Numeric conditions with an evidence source that must all hold before a cutover starts. "If everything looks good" is not a criterion.',
  },
  {
    id: 'decision-owner',
    term: 'Decision owner',
    definition:
      'The one named person who decides go or no-go, and who decides at the point of no return. A team name or a group is not a decision owner.',
  },
  {
    id: 'abort-point',
    term: 'Abort point',
    definition:
      'A step in the cutover timeline where the team checks the criteria and can stop with a known, low cost. After the last abort point, only the rollback path remains.',
  },
  {
    id: 't-minus-timeline',
    term: 'T-minus timeline',
    definition:
      'A cutover step list timed relative to the flip, T-0. Each step has one owner and a measured duration, for example "T-48 h: lower the DNS TTL".',
  },
  {
    id: 'point-of-no-return',
    term: 'Point of no return',
    definition:
      'The moment after which a rollback loses every write since the flip, usually when reverse replication stops. After it, only a forward fix remains.',
  },
  {
    id: 'cutover-rollback-trigger',
    term: 'Rollback trigger (cutover)',
    definition:
      'The numeric conditions that start the rollback path during the rollback window, such as an error ratio and a p99 limit for a set time. The plan writes them before T-0.',
  },
  {
    id: 'rollback-rehearsal',
    term: 'Rollback rehearsal',
    definition:
      'A full run of the rollback path on a production-volume copy before the cutover. Its measured time goes into the plan as the rollback time.',
  },
  {
    id: 'risk-register',
    term: 'Risk register',
    definition:
      'A table of the top risks of a change. Each row has the risk, its trigger signal, the mitigation, the rollback action, and one named owner.',
  },
  {
    id: 'risk-owner',
    term: 'Risk owner',
    definition:
      'The one named person who watches the trigger of a risk and starts its mitigation. A team name is not a risk owner.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd34-rollback-phases',
    title: 'Rollback path per phase and the point of no return',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'old', kind: 'datastore', label: 'monolith DB', sub: 'old', col: 0, row: 0 },
      { id: 'fwd', kind: 'queue', label: 'forward copy', col: 1, row: 0 },
      { id: 'new', kind: 'datastore', label: 'orders DB', sub: 'new', col: 3, row: 0 },
      { id: 'pnr', kind: 'note', label: 'No-return point', sub: 'T+7 d', col: 1, row: 1 },
      { id: 'rq', kind: 'queue', label: 'reverse copy', sub: 'lag ≤ 5 s', col: 2, row: 1 },
      { id: 'app', kind: 'service', label: 'orders-service', sub: 'writer', col: 3, row: 1 },
    ],
    edges: [
      { id: 'p1', from: 'old', to: 'fwd', kind: 'async', label: 'changes' },
      { id: 'p2', from: 'fwd', to: 'new', kind: 'async', label: 'apply' },
      { id: 'p3', from: 'new', to: 'rq', kind: 'async', label: 'changes' },
      { id: 'p4', from: 'rq', to: 'old', kind: 'async', label: 'apply' },
      { id: 'p5', from: 'app', to: 'new', kind: 'sync', label: 'writes' },
    ],
    steps: [
      {
        caption: 'Before the flip, the old store is the source of truth. A rollback stops the copy and loses nothing.',
        active: ['old', 'fwd', 'new', 'p1', 'p2'],
        packet: 'p2',
      },
      {
        caption: 'At the flip, the writers move to the new store and the forward copy stops.',
        active: ['app', 'new', 'p5'],
        packet: 'p5',
      },
      {
        caption: 'In the rollback window, reverse replication keeps the old store current. A rollback is a second fenced flip, and it can lose up to the reverse lag.',
        active: ['new', 'rq', 'old', 'p3', 'p4'],
        packet: 'p4',
      },
      {
        caption: 'At T+7 d the reverse copy stops. After this point, a rollback loses every write since the flip, so only a forward fix remains.',
        active: ['pnr', 'new', 'app', 'p5'],
        failed: ['p3', 'p4'],
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '34.5',
  title: 'Cutover and rollback plans',
  minutes: 25,
  objectives: [
    'Write a cutover plan with go/no-go criteria, a rollback path, and the top three risks with their owners.',
    'Identify the point of no return in a cutover plan, and state the data-loss bound of a rollback in each phase.',
    'Predict the real rollback time from DNS TTLs, pool lifetimes, config poll intervals, and the old fleet size.',
  ],
  pretest: [
    {
      id: '34.5.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A CNAME has a TTL of 3,600 s. The plan lowers the TTL to 60 s at T-15 min and changes the target at T-0. After T-0, how long can some clients still connect to the old target?',
      options: [
        {
          id: 'a',
          text: 'Up to about 45 minutes, because resolvers that cached the record before T-15 min keep the old answer for its full 3,600 s.',
          correct: true,
          why: 'A new TTL reaches a resolver only when its cached copy expires. Answers cached shortly before T-15 min stay valid until T+45 min.',
        },
        {
          id: 'b',
          text: 'Up to 60 seconds, because the TTL is now 60 s.',
          correct: false,
          why: 'The 60 s TTL applies only to answers fetched after the change. Older cached answers keep their 3,600 s TTL.',
        },
        {
          id: 'c',
          text: 'Zero: a DNS change is visible to all clients at once.',
          correct: false,
          why: 'Resolvers and some clients cache answers for the TTL. DNS has no push to clients.',
        },
        {
          id: 'd',
          text: 'Up to 15 minutes, the time between the TTL change and T-0.',
          correct: false,
          why: 'The 15 minutes matter only if the old TTL was 15 minutes or less. With 3,600 s, the cached answers outlive the gap.',
        },
      ],
      explanation:
        'Lower a TTL at least one old TTL before the change. Better, switch writers with a config flag, which moves in one poll interval. Open pool connections also stay on the old target until they close.',
    },
    {
      id: '34.5.p2',
      type: 'choice',
      exercise: 'predict',
      prompt: 'A migration flips writes to a new store, with reverse replication for 7 days. When does a rollback lose every write made since the flip?',
      options: [
        {
          id: 'a',
          text: 'After the reverse replication stops.',
          correct: true,
          why: 'Without the reverse copy, the old store stops receiving new writes. Going back to it discards everything written since the flip.',
        },
        {
          id: 'b',
          text: 'At the flip.',
          correct: false,
          why: 'During the rollback window, the reverse copy keeps the old store current. A rollback then loses at most the reverse lag.',
        },
        {
          id: 'c',
          text: 'Never, because the old store keeps its data.',
          correct: false,
          why: 'The old store keeps only the data from before the flip, plus what the reverse copy sends. New writes exist only in the new store.',
        },
        {
          id: 'd',
          text: 'When the old code is deleted.',
          correct: false,
          why: 'Deleting code makes a rollback slower, but the data loss starts when the reverse copy stops.',
        },
      ],
      explanation: 'The point of no return is a data event, not a code event. Write its date and its decision owner in the plan.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'The `orders` writes move to the new cluster on Saturday at 02:00, at 15% of peak traffic. The agent plan says: "T-0: switch the `orders-db.internal` CNAME to the new cluster. Rollback: switch it back, 5 minutes, no data loss."',
    },
    {
      kind: 'p',
      text: 'The CNAME TTL is 3,600 s. The plan has no reverse replication. After the flip, autoscaling can scale in the old `order-worker` service to very few tasks. You must decide if the plan can go to the go/no-go meeting.',
    },
  ],
  segments: [
    {
      id: '34.5.s1',
      heading: 'The parts of a cutover plan',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:cutover-plan|cutover plan}} has six parts: preconditions with go/no-go criteria, a {{term:t-minus-timeline|T-minus timeline}}, {{term:abort-point|abort points}}, the rollback path per phase, communication, and one {{term:decision-owner|decision owner}}. Each step has one owner and a duration. "No-go" is a normal result, not a failure.',
        },
        {
          kind: 'table',
          head: ['Time', 'Step', 'Owner', 'Duration', 'Abort point'],
          rows: [
            ['T-48 h', 'Lower the DNS TTL to 60 s; freeze other deploys', 'Priya Nair', '5 min', 'no'],
            ['T-24 h', 'Go/no-go meeting with the evidence table', 'Daniel Okafor (decision owner)', '30 min', 'yes'],
            ['T-30 min', 'Hold the old fleet minimum; check the reverse-lag alert', 'Priya Nair', '10 min', 'yes'],
            ['T-0', 'Write freeze, fence, marker wait, move writers', 'Mei Chen', '90 s', 'yes, until writers move'],
            ['T+15 min', 'Check the error ratio and p99 against the rollback trigger', 'Mei Chen', '15 min', 'rollback path'],
            ['T+7 d', 'Stop reverse replication: point of no return', 'Daniel Okafor', '10 min', 'last decision'],
          ],
        },
        {
          kind: 'p',
          text: 'Run a {{term:rollback-rehearsal|rehearsal}} of the full plan, including the rollback, on a production-volume copy (lesson 28.4). Put the measured times in the plan, not estimates.',
        },
      ],
    },
    {
      id: '34.5.s2',
      heading: 'Go/no-go criteria are numbers',
      blocks: [
        {
          kind: 'p',
          text: '{{term:go-no-go-criteria|Go/no-go criteria}} are numbers with an evidence source and a person who checks them. "If everything looks good" is not a criterion, because nobody can fail it.',
        },
        {
          kind: 'table',
          head: ['Criterion', 'Threshold', 'Evidence', 'Checked by'],
          rows: [
            ['Money mismatches in reconciliation', '0 for 72 h', 'reconciliation dashboard', 'data owner'],
            ['Unexplained shadow diff rate', '< 0.1% for 7 days', 'comparator report', 'service owner'],
            ['CDC lag p99 at peak', '< 5 s', '`CDCLatencyTarget` metric', 'platform owner'],
            ['Load test of the new system', 'passes at 2× peak', 'load test report (lesson 24.5)', 'service owner'],
            ['Sequences', 'each above its max key', 'schema check job', 'data owner'],
            ['Rollback rehearsal', 'within its time target', 'rehearsal log on the copy', 'decision owner'],
            ['On-call', 'primary and secondary named', 'on-call schedule', 'decision owner'],
          ],
        },
        {
          kind: 'ask',
          question: 'Why is the rollback rehearsal a go/no-go criterion, and not an optional step?',
          answer:
            'The rollback time and the loss bound in the plan are claims until a rehearsal measures them. If the rehearsal fails or runs too long, the team has no proven way back, so the flip must not start.',
        },
      ],
    },
    {
      id: '34.5.s3',
      heading: 'Rollback path and the point of no return',
      blocks: [
        {
          kind: 'p',
          text: 'Before the flip, a rollback stops the copy and costs nothing. During reverse replication, a rollback is a second fenced flip, and the loss bound is the reverse lag. After the reverse copy stops, a rollback loses every write since the flip, so only a {{term:roll-forward|forward fix}} remains. That moment is the {{term:point-of-no-return|point of no return}}.',
        },
        { kind: 'diagram', diagramId: 'd34-rollback-phases', caption: 'Step through the phases. The loss bound grows at each one.' },
        {
          kind: 'p',
          text: 'Write the point of no return in the plan with its date and its decision owner. Set the {{term:cutover-rollback-trigger|rollback trigger}} as numbers, such as a 5xx ratio and a p99 limit for 10 minutes. Then nobody must argue about a rollback during the incident.',
        },
      ],
    },
    {
      id: '34.5.s4',
      heading: 'Prework that sets the rollback time',
      blocks: [
        {
          kind: 'table',
          head: ['Delay source', 'Value in the agent plan', 'Removed by'],
          rows: [
            ['DNS TTL', '3,600 s, lowered at T-15 min', 'lower to 60 s at least one old TTL before T-0, or switch by config flag'],
            ['Pool connection lifetime', '30 min maximum', '5 min maximum during the window'],
            ['Config poll interval', '45 s (AppConfig Agent default)', 'accept it, or push the change to the agents'],
            ['Old fleet size', 'can scale in to very few tasks', 'hold the autoscaling minimum at the pre-cutover count'],
            ['Reverse lag', 'no reverse replication', 'add it, with an absent-data alert'],
          ],
        },
        {
          kind: 'p',
          text: 'Resolvers keep the old answer until it expires, so lower the {{term:dns-ttl|DNS TTL}} at least one old TTL before T-0. Open pool connections stay on their target until they close, so set a short maximum lifetime. Keep the old fleet at full size until the window ends, and alert on reverse lag and on absent lag data (lesson 25.6).',
        },
        {
          kind: 'ask',
          question: 'The rollback switches the CNAME back with a 60 s TTL. Why can writes still reach the new cluster 25 minutes later?',
          answer:
            'Pool connections opened before the switch still point at the new cluster. A 30-minute maximum lifetime keeps them open up to 30 minutes. Fence the side you leave, and use a short lifetime in the window.',
        },
      ],
    },
    {
      id: '34.5.s5',
      heading: 'Top three risks with owners',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:risk-register|risk register}} has one row per risk: the risk, its trigger signal, the mitigation, the rollback action, and one named {{term:risk-owner|risk owner}}. A team name is not an owner. Rank by impact × likelihood, and bring the top three rows to the go/no-go meeting.',
        },
        {
          kind: 'table',
          head: ['Risk', 'Trigger', 'Mitigation', 'Rollback action', 'Owner'],
          rows: [
            ['Stale writer on the old store', 'rows created after the flip only in old', 'fence every writer role; check sessions', 'fence the role; copy rows forward', 'Mei Chen'],
            ['New cluster slow at Monday peak', 'p99 > 300 ms for 10 min', 'load test at 2× peak', 'flip back in the window', 'Arjun Rao'],
            ['Reverse replication stops', 'lag data absent for 5 min', 'alert with an absent-data rule', 'fix, or extend the window', 'Priya Nair'],
          ],
        },
      ],
    },
  ],
  worked: {
    title: 'Correct the agent plan and calculate the real rollback time',
    problem: [
      {
        kind: 'p',
        text: 'Correct the agent plan from the scenario. Batch jobs connect through `orders-db.internal` with a pool maximum lifetime of 30 minutes. The old `order-worker` runs 12 tasks before the cutover. The writer switch can use an AWS AppConfig flag with a 45 s poll interval.',
      },
    ],
    steps: [
      {
        text: 'DNS: with a 3,600 s TTL, some clients keep the new address up to 1 h after a rollback. Lower the TTL to 60 s at T-48 h, or switch writers by config flag (45 s).',
        fade: 1,
      },
      { text: 'Pools: a 30-minute maximum lifetime keeps old connections up to 30 minutes. Set 5 minutes for the window.', fade: 0 },
      { text: 'Data: add reverse replication, and state the loss bound as the reverse lag, at most 5 s.', fade: 1 },
      { text: 'Fleet: set the old `order-worker` autoscaling minimum to its current 12 tasks until T+7 d.', fade: 0 },
      { text: 'Point of no return: T+7 d, when reverse replication stops. The named data owner decides it.', fade: 0 },
      {
        text: 'Top three risks with owners: a stale writer (Mei Chen), new-cluster latency at peak (Arjun Rao), and a silent stop of reverse replication (Priya Nair).',
        fade: 2,
      },
    ],
    result:
      'The agent plan claimed 5 minutes and no loss. The real worst case was about 90 minutes with total loss after the flip. The corrected plan rolls back in about 6 minutes (flag poll, a 5-minute pool lifetime, and the fence), and loses at most 5 s.',
  },
  failureModes: [
    {
      title: 'Rollback slower than the plan',
      symptom: 'The team flips back, but writes continue on the new cluster for almost an hour.',
      signals:
        '`DatabaseConnections` on the new cluster stays at 40% of its level for 50 minutes after the flip back. Logs show inserts on both clusters. The CNAME TTL was 3,600 s, and the pool maximum lifetime is 30 minutes.',
      fix: 'Switch writers by config flag, set a short pool lifetime for the window, and fence the side you leave.',
    },
    {
      title: 'Rollback onto a scaled-in fleet',
      symptom: 'After the rollback, the old service cannot carry the traffic.',
      signals:
        'The old service runs 2 tasks. CPU is 100%, the 5xx ratio is above 20%, and the target group reports unhealthy hosts. Target tracking scaled in the service after the flip.',
      fix: 'Hold the autoscaling minimum at the pre-cutover count until the window ends. Check the old fleet size at each abort point.',
    },
    {
      title: 'Reverse replication stopped with no alert',
      symptom: 'A rollback at T+20 h finds the old store far behind.',
      signals:
        'The reverse-lag metric has no data since T+3 h. The old store misses 17 hours of writes. The alert rule fired only on a high value, not on absent data.',
      fix: 'Alert on reverse lag with an absent-data rule. Make "reverse lag healthy" a check before any rollback.',
    },
  ],
  drill: {
    id: '34.5.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt:
      'An agent wrote the cutover plan for the `orders` writes and the Terraform it needs. Mark the lines with defects that break the rollback, the data, the capacity, or security.',
    artifact: {
      title: 'docs/orders-cutover-plan.md, infra/dns.tf, infra/order_worker_scaling.tf, infra/cutover_iam.tf',
      language: 'text',
      lines: [
        '# FILE 1: docs/orders-cutover-plan.md (agent output, excerpt)',
        '## Summary',
        '- Move the orders writes to the new cluster orders-prod on Saturday 02:00 UTC, at about 15% of peak traffic.',
        '- Writers: order commands move from order-worker (old) to orders-service by the AppConfig flag orders.writer.',
        '- Batch jobs and reports reach the database through the CNAME orders-db.internal (FILE 2).',
        '- Decision owner: Daniel Okafor. On-call: Mei Chen (primary), Arjun Rao (secondary).',
        '## Timeline',
        '- T-24 h: go/no-go meeting with the evidence table below.',
        '- T-15 min: set the orders-db.internal TTL to 60 s, so the rollback is fast.',
        '- T-0: write freeze; run fence.sql on the old cluster; wait for the marker row in orders-prod.',
        '- T+2 min: set orders.writer = new; switch the orders-db.internal CNAME to orders-prod.',
        '- T+5 min: lift the freeze. Watch the 5xx ratio and p99 for 30 min.',
        '## Rollback (until T+7 d)',
        '- Trigger: 5xx ratio > 2% or p99 > 800 ms for 10 min.',
        '- Action: set orders.writer = old; switch the CNAME back. Time: 5 min. Data loss: none.',
        '## Go/no-go',
        '- 0 money mismatches for 72 h; shadow diffs < 0.1% for 7 days; CDC lag p99 < 5 s; load test at 2x peak; sequences above max key; flag flip rehearsed on the copy.',
        '## Access',
        '- The role orders-cutover runs all steps (FILE 4).',
        '',
        '# FILE 2: infra/dns.tf',
        'resource "aws_route53_record" "orders_db" {',
        '  zone_id = aws_route53_zone.internal.zone_id',
        '  name    = "orders-db.internal"',
        '  type    = "CNAME"',
        '  ttl     = 3600',
        '  records = [var.orders_db_target] # today: shop-prod.cluster-c9x2k1.us-east-1.rds.amazonaws.com',
        '}',
        '',
        '# FILE 3: infra/order_worker_scaling.tf (old order-worker service)',
        'resource "aws_appautoscaling_target" "order_worker" {',
        '  service_namespace  = "ecs"',
        '  resource_id        = "service/shop-prod/order-worker"',
        '  scalable_dimension = "ecs:service:DesiredCount"',
        '  min_capacity       = 0',
        '  max_capacity       = 24',
        '}',
        '',
        'resource "aws_appautoscaling_policy" "order_worker_cpu" {',
        '  name               = "order-worker-cpu60"',
        '  policy_type        = "TargetTrackingScaling"',
        '  service_namespace  = aws_appautoscaling_target.order_worker.service_namespace',
        '  resource_id        = aws_appautoscaling_target.order_worker.resource_id',
        '  scalable_dimension = aws_appautoscaling_target.order_worker.scalable_dimension',
        '  target_tracking_scaling_policy_configuration {',
        '    target_value       = 60',
        '    scale_in_cooldown  = 300',
        '    scale_out_cooldown = 60',
        '    predefined_metric_specification {',
        '      predefined_metric_type = "ECSServiceAverageCPUUtilization"',
        '    }',
        '  }',
        '}',
        '',
        '# FILE 4: infra/cutover_iam.tf',
        'resource "aws_iam_role" "orders_cutover" {',
        '  name                 = "orders-cutover"',
        '  max_session_duration = 3600',
        '  assume_role_policy   = data.aws_iam_policy_document.cutover_trust.json # only the oncall-sre SSO role',
        '}',
        '',
        'resource "aws_iam_role_policy_attachment" "orders_cutover_admin" {',
        '  role       = aws_iam_role.orders_cutover.name',
        '  policy_arn = "arn:aws:iam::aws:policy/AdministratorAccess"',
        '}',
      ],
    },
    defects: [
      {
        lines: [9, 26],
        title: 'The TTL is lowered too late to make the rollback fast',
        why: 'The record TTL is 3,600 s. Answers cached shortly before T-15 min stay valid until T+45 min, so batch jobs reach the old cluster after the switch. After a rollback, some reach the new cluster for up to an hour. The 5-minute rollback time in the plan is not true.',
        fix: 'Lower the TTL to 60 s at T-48 h, at least one old TTL before T-0. Better, give the batch jobs a config flag for the endpoint, and set a short pool lifetime for the window.',
      },
      {
        lines: [15],
        title: '"Data loss: none" with no reverse replication',
        why: 'No step copies new writes back to the old cluster. A rollback at any time after the flip loses every write made on the new cluster since T+2 min.',
        fix: 'Add reverse replication from T+2 min to T+7 d with an origin filter and an absent-data alert. State the loss bound as the reverse lag, and the point of no return as T+7 d.',
      },
      {
        lines: [35],
        title: 'The old fleet can scale in after the flip',
        why: 'With `min_capacity = 0` and CPU target tracking, the idle old `order-worker` scales in after the writers move. A rollback then lands on a few tasks, and the old path fails under load.',
        fix: 'Set `min_capacity` to the pre-cutover count, 12, until T+7 d. Add the fleet size to the checks at each abort point.',
      },
      {
        lines: [19, 64],
        title: 'The cutover role gets permanent AdministratorAccess',
        why: 'The attachment has no removal step and no expiry. After the cutover, anyone who can assume the role keeps full control of the account. The cutover needs only a few actions. This is a security defect.',
        fix: 'Give the role a policy with only the needed actions: the Route 53 record, the AppConfig deployment, and the DMS task. Add a removal step at T+7 d, or use time-bound access.',
      },
    ],
    decoys: [
      {
        lines: [3],
        why: 'A cutover on Saturday at 02:00, at 15% of peak traffic, is correct. A low-traffic window decreases the number of writes that clients must retry during the freeze.',
      },
    ],
    explanation:
      'The plan reads well, but its rollback claims depend on files that contradict them. The TTL, the scaling minimum, and the missing reverse copy each break "5 minutes, no data loss". The IAM attachment turns a one-night need into permanent account access.',
  },
  retrieval: [
    {
      id: '34.5.r1',
      type: 'written',
      exercise: 'spec',
      proofs: ['c'],
      prompt:
        'One-line request: "Move the `payments` writes to the new cluster next Saturday." Traffic: 240 writes/s at peak and 35 at 02:00. CDC lag p99 is 3 s, the rehearsal freeze took 70 s, and the rehearsed rollback took 9 min. The DNS TTL is 300 s and the pool maximum lifetime is 30 min. The old `payment-worker` runs 8 tasks with a minimum of 2. Write the plan under these headings: go/no-go criteria, timeline, rollback per phase, point of no return, top three risks, communication.',
      modelAnswer: [
        'Go/no-go at T-24 h, decided by Daniel Okafor. Criteria: 0 money mismatches for 72 h, shadow diffs < 0.1% for 7 days, and CDC lag p99 < 5 s. Also: load test at 2× peak, sequences above max key, and rollback rehearsed within 10 min.',
        'Timeline. T-48 h: lower the TTL to 60 s and freeze deploys (Priya Nair, 5 min). T-30 min: set the `payment-worker` minimum to 8 and the pool lifetime to 5 min (Priya Nair). T-0: freeze, fence, marker wait, move writers; about 70 s and 2,500 retried writes (Mei Chen). T+2 min: start reverse replication.',
        'Rollback: before T-0, stop the copy, no loss. T-0 to T+7 d: second fenced flip in about 9 min, loss bound = reverse lag (≤ 5 s). Trigger: 5xx > 1% or p99 > 500 ms for 10 min.',
        'Point of no return: T+7 d, when reverse replication stops; Daniel Okafor decides after 7 days with 0 money mismatches.',
        'Risks. Stale writer: trigger rows only in old, owner Mei Chen. New-cluster latency at peak: trigger p99 > 300 ms, owner Arjun Rao. Silent stop of reverse replication: trigger absent lag data for 5 min, owner Priya Nair.',
        'Communication: status updates at T-0, T+15 min, and the end, each with impact, actions, and the next update time.',
      ],
      rubric: [
        { id: 'a', text: 'Go/no-go criteria are numbers, each with an evidence source.' },
        { id: 'b', text: 'The timeline has T-minus steps, each with one owner and a duration.' },
        { id: 'c', text: 'The point of no return has a date and one decision owner.' },
        { id: 'd', text: 'Each phase has a rollback path with a data-loss bound.' },
        { id: 'e', text: 'The top three risks each have a trigger and one named owner.' },
        { id: 'f', text: 'The plan names the go/no-go decision owner and states the communication with the next update time.' },
      ],
      passCount: 5,
      explanation:
        'A cutover plan is a contract for one night. Every claim in it is a number, a person, or a measured time. Then a reviewer can check it, and an on-call engineer can follow it.',
    },
    {
      id: '34.5.r2',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c', 'e'],
      justify: true,
      prompt:
        'At T+2 h, the new cluster p99 is 1.1 s for 15 minutes; the rollback trigger is p99 > 800 ms for 10 minutes. The cause is a missing index on `orders(customer_id)`, because DMS does not copy secondary indexes. The index build took 25 minutes on the copy, under lower load. Reverse lag is 2 s, the old fleet is at full size, and the rollback was rehearsed at 6 minutes. What do you do?',
      options: [
        {
          id: 'a',
          text: 'Roll back now with the rehearsed fenced flip. Build the index on the new cluster during the window, add index parity to the go/no-go list, and flip again later.',
          correct: true,
          why: 'The trigger fired, and the rollback path is healthy and measured. Users return to normal in about 6 minutes, with a loss bound of 2 s that the fence and marker reduce to zero.',
        },
        {
          id: 'b',
          text: 'Forward fix: run `CREATE INDEX CONCURRENTLY` now and keep users on the new cluster.',
          correct: false,
          why: 'The build time under production load is unknown, and users stay degraded for 25 minutes or more. Prefer a forward fix when the rollback path is unsafe or slower, which it is not here.',
        },
        {
          id: 'c',
          text: 'Wait 30 minutes to see if the latency recovers.',
          correct: false,
          why: 'The cause is known and does not go away by itself. Waiting spends error budget and ignores the trigger that the plan set for this case.',
        },
        {
          id: 'd',
          text: 'Restart all `orders-service` tasks to refill their connection pools.',
          correct: false,
          why: 'The slow part is the query plan in the database. New tasks run the same slow queries at once.',
        },
      ],
      explanation:
        'A rollback trigger exists so that nobody argues during the incident. Follow it when the rollback path is healthy, and use the window to fix the cause.',
    },
    {
      id: '34.5.r3',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d', 'a'],
      prompt:
        'A rollback switches a database CNAME back. The TTL is 300 s, and it was lowered long before T-0. Clients use a pool with a 30-minute maximum connection lifetime, and nobody terminates sessions. What is the worst-case time until no client writes to the new cluster?',
      unit: 'minutes',
      answer: 35,
      tolerance: { kind: 'ratio', factor: 2 },
      steps: [
        'A resolver can keep the new address for up to 300 s after the switch: 5 minutes.',
        'A client that opens a connection at the end of those 5 minutes still gets the new address.',
        'That connection can live for the full 30-minute lifetime. Worst case: 5 + 30 = 35 minutes.',
      ],
      explanation:
        'Add the DNS TTL and the pool lifetime for a DNS-based switch. Fence the side you leave, or the two clusters take writes at the same time.',
    },
    {
      id: '34.5.r4',
      type: 'order',
      exercise: 'order',
      proofs: ['c'],
      prompt: 'Put the steps of a cutover for a write path in order.',
      items: [
        { id: 'a', text: 'Lower the DNS TTL to 60 s, and freeze other deploys.' },
        { id: 'b', text: 'Hold the go/no-go meeting. The decision owner checks the criteria and that the prework is done.' },
        { id: 'c', text: 'Start the write freeze, fence the old writers, and wait for the marker row.' },
        { id: 'd', text: 'Move the writers, stop the forward copy, and start reverse replication.' },
        { id: 'e', text: 'Lift the write freeze, and watch the rollback trigger.' },
        { id: 'f', text: 'Stop reverse replication at the point of no return.' },
      ],
      explanation:
        'Prework comes first, because a lower TTL needs one old TTL to take effect, and the go/no-go meeting checks it. The fence and the marker come before the writers move. The reverse path starts before the freeze lifts, so no new write misses the way back. The point of no return comes last.',
    },
    {
      id: '34.5.r5',
      type: 'defect',
      exercise: 'review',
      proofs: ['b'],
      prompt:
        'Review the customer status update that the agent drafted for the cutover night. The fence and the marker wait are in the plan, and clients retry writes on 503. Mark any defect, or approve.',
      artifact: {
        title: 'comms/status-update-2.txt',
        language: 'text',
        lines: [
          'Title: Order placement paused for about 2 minutes, Saturday 5 December, 02:00 UTC',
          'Status: In progress (update 2 of 4)',
          'Impact: Placing or changing an order returns "try again" for up to 2 minutes. Viewing and tracking orders work as normal.',
          'What we are doing: We are moving order storage to a new database. Writes pause while the move completes.',
          'Your data: No order data is lost. Requests made during the pause are rejected, not stored.',
          'What you can do: Nothing is needed. Our apps retry automatically. If you see an error, try again after 30 seconds.',
          'Next update: 02:20 UTC, or sooner if the status changes.',
        ],
      },
      defects: [],
      explanation:
        'Approve. The update states the impact with a duration, the action, and the next update time. "No order data is lost" is true with a fence and a marker wait, because rejected writes are never stored. Line 5 also says the paused requests are rejected, so the claim is precise.',
    },
    {
      id: '34.5.r6',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'At T+20 min the team rolls back by switching the CNAME back. The TTL was 3,600 s until T-15 min, then 60 s. The pool maximum lifetime is 30 minutes, and the new side is not fenced. Where do batch-job writes go in the next minutes?',
      options: [
        {
          id: 'a',
          text: 'Some go to the old cluster and some keep going to the new cluster through open pool connections, for up to 30 minutes.',
          correct: true,
          why: 'New lookups get the old address within 60 s, but open connections stay on the new cluster until their lifetime ends. Both clusters take writes, unless the side you leave is fenced.',
        },
        {
          id: 'b',
          text: 'All writes go to the old cluster within 60 seconds.',
          correct: false,
          why: 'The TTL controls new lookups only. Open connections do not look up the name again.',
        },
        {
          id: 'c',
          text: 'All writes keep going to the new cluster for up to 1 hour.',
          correct: false,
          why: 'Lookups after T-15 min got a 60 s TTL, so new connections move quickly. Only some clients keep the new address.',
        },
        {
          id: 'd',
          text: 'All writes fail until the TTL expires.',
          correct: false,
          why: 'Neither cluster is fenced in this case, so writes succeed on whichever cluster the connection reaches. That is the danger.',
        },
      ],
      explanation:
        'A DNS switch moves connections slowly and unevenly. Fence the side you leave, so that a late connection fails instead of writing to the wrong store.',
    },
  ],
  checklist: [
    'Is each go/no-go criterion a number with an evidence source and a person who checks it?',
    'Does the plan state the point of no return, its date, and its decision owner?',
    'Does each phase have a rollback path with a data-loss bound?',
    'Do the DNS TTL, the pool lifetime, and the old fleet size allow the stated rollback time?',
    'Does each top risk have a trigger, a mitigation, and one named person as owner?',
    'Are cutover permissions limited to the needed actions, with a removal step?',
  ],
  glossary: [
    'cutover-plan',
    'go-no-go-criteria',
    'decision-owner',
    'abort-point',
    't-minus-timeline',
    'point-of-no-return',
    'cutover-rollback-trigger',
    'rollback-rehearsal',
    'risk-register',
    'risk-owner',
  ],
};
