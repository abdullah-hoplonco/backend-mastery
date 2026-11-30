import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'chaos-experiment',
    term: 'Chaos experiment',
    definition:
      'A controlled test that injects one fault into a real system to check one claim about its behavior. It has a hypothesis, a limited scope, and an abort condition.',
    aws: 'AWS Fault Injection Service (FIS)',
    gcp: 'No first-party service; Chaos Mesh or LitmusChaos on GKE',
    azure: 'Azure Chaos Studio',
  },
  {
    id: 'steady-state',
    term: 'Steady state',
    definition:
      'The normal, measurable behavior of a system, stated as an SLI and a value, such as checkout success at 99.9%. A chaos experiment checks if the fault moves it.',
  },
  {
    id: 'chaos-hypothesis',
    term: 'Hypothesis (chaos)',
    definition:
      'The claim that a chaos experiment tests. Its form: when a fault hits a scope for a duration, an SLI stays above a threshold, because of a named mechanism. A result must be able to prove it wrong.',
  },
  {
    id: 'abort-condition',
    term: 'Abort condition',
    definition:
      'The rule that stops an experiment when users are hurt more than planned. It must act within a few minutes, and it must be connected to the experiment, not only written in the plan.',
  },
  {
    id: 'fis-stop-condition',
    term: 'Stop condition (FIS)',
    definition:
      'A CloudWatch alarm attached to an FIS experiment template. When the alarm goes to `ALARM`, FIS stops the experiment. The alarm period and evaluation periods set the stop delay.',
    aws: 'FIS stop condition (CloudWatch alarm)',
    gcp: 'Cloud Monitoring alerting policy, wired by hand',
    azure: 'Azure Monitor alert, wired by hand',
  },
  {
    id: 'fis-experiment-template',
    term: 'Experiment template',
    definition:
      'The FIS definition of an experiment. It holds the actions, the targets and their selection, the stop conditions, and the IAM role that FIS uses.',
  },
  {
    id: 'target-selection-mode',
    term: 'Target selection mode',
    definition:
      'The FIS rule that picks targets from the resolved set: `ALL`, `COUNT(n)`, or `PERCENT(n)`. It limits how many Pods, instances, or tasks get the fault.',
  },
  {
    id: 'game-day',
    term: 'Game day',
    definition:
      'A planned session where a team runs a chaos experiment with on-call engineers present and watches the system, the dashboards, and the alerts. It tests the system and its signals, not the incident process.',
  },
  {
    id: 'aws-fis',
    term: 'AWS FIS',
    definition:
      'AWS Fault Injection Service. It runs experiments from templates against AWS resources and Kubernetes Pods, and it stops them when a stop-condition alarm fires.',
    aws: 'AWS Fault Injection Service',
    gcp: 'Chaos Mesh or LitmusChaos on GKE',
    azure: 'Azure Chaos Studio',
  },
  {
    id: 'fault-revert',
    term: 'Fault revert',
    definition:
      'The removal of an injected fault when an experiment ends or stops. Latency and packet loss revert. A terminated instance or a database failover cannot revert.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd28-hypothesis',
    title: 'Parts of a chaos hypothesis',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'ss', kind: 'note', label: 'Steady state', sub: 'success 99.9%', col: 0, row: 0 },
      { id: 'fault', kind: 'note', label: 'Fault', sub: '+500 ms latency', col: 1, row: 0 },
      { id: 'scope', kind: 'note', label: 'Scope', sub: '25% of zone a', col: 2, row: 0 },
      { id: 'exp', kind: 'note', label: 'Expected SLI', sub: 'success ≥ 99.5%', col: 0, row: 1 },
      { id: 'mech', kind: 'note', label: 'Mechanism', sub: 'timeouts, LB move', col: 1, row: 1 },
      { id: 'res', kind: 'note', label: 'Result', sub: 'holds or fails', col: 2, row: 1 },
    ],
    edges: [
      { id: 'e1', from: 'ss', to: 'fault', kind: 'link' },
      { id: 'e2', from: 'fault', to: 'scope', kind: 'link' },
      { id: 'e3', from: 'exp', to: 'mech', kind: 'link' },
      { id: 'e4', from: 'mech', to: 'res', kind: 'link' },
    ],
    steps: [
      { caption: 'Measure the steady state first. Without a baseline, no result can prove anything.', active: ['ss'] },
      { caption: 'Name one fault and its scope. Small scope first.', active: ['fault', 'scope', 'e2'] },
      {
        caption: 'State the SLI threshold that must hold, and the mechanism that should keep it there.',
        active: ['exp', 'mech', 'e3'],
      },
      {
        caption: 'The result either holds or breaks the threshold. A break is a finding about the mechanism, not a failed test.',
        active: ['res', 'mech', 'e4'],
      },
    ],
  },
  {
    id: 'd28-blast-radius',
    title: 'Limit the blast radius',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'a1', kind: 'service', label: 'checkout Pod', sub: 'target', col: 0, row: 0 },
      { id: 'a2', kind: 'service', label: 'checkout Pod ×3', sub: 'not selected', col: 0, row: 1 },
      { id: 'b1', kind: 'service', label: 'checkout Pod', sub: 'zone b', col: 1, row: 0 },
      { id: 'b2', kind: 'service', label: 'checkout Pod', sub: 'zone b', col: 1, row: 1 },
      { id: 'c1', kind: 'service', label: 'checkout Pod', sub: 'zone c', col: 2, row: 0 },
      { id: 'c2', kind: 'service', label: 'checkout Pod', sub: 'zone c', col: 2, row: 1 },
      { id: 'n', kind: 'note', label: 'PERCENT(25)', sub: 'zone a, 10 min', col: 0, row: 2 },
    ],
    edges: [],
    groups: [
      { id: 'za', label: 'zone a', col: 0, row: 0, w: 1, h: 2 },
      { id: 'zb', label: 'zone b', col: 1, row: 0, w: 1, h: 2 },
      { id: 'zc', label: 'zone c', col: 2, row: 0, w: 1, h: 2 },
    ],
    failures: ['a1'],
  },
  {
    id: 'd28-abort',
    title: 'A connected, fast abort',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'svc', kind: 'service', label: 'checkout-api', sub: 'under fault', col: 0, row: 0 },
      { id: 'sli', kind: 'note', label: 'Success SLI', sub: '1-min metric', col: 1, row: 0 },
      { id: 'alarm', kind: 'process', label: 'CW alarm', sub: '60 s, 2 of 2', col: 2, row: 0 },
      { id: 'fis', kind: 'process', label: 'AWS FIS', sub: 'stop condition', col: 3, row: 0 },
      { id: 'n', kind: 'note', label: 'time limit', sub: 'PT10M + manual', col: 3, row: 1 },
    ],
    edges: [
      { id: 'm', from: 'svc', to: 'sli', kind: 'async', label: 'metrics' },
      { id: 'a', from: 'sli', to: 'alarm', kind: 'sync', label: '< 99%' },
      { id: 's', from: 'alarm', to: 'fis', kind: 'async', label: 'ALARM' },
      { id: 'r', from: 'fis', to: 'svc', kind: 'sync', label: 'stop + revert', labelSide: 'b' },
    ],
    steps: [
      { caption: 'The service sends its success metric every minute.', active: ['svc', 'sli', 'm'], packet: 'm' },
      {
        caption: 'The alarm needs two bad one-minute points. It goes to `ALARM` about 2 minutes after the SLI drops.',
        active: ['sli', 'alarm', 'a'],
        packet: 'a',
      },
      {
        caption: 'FIS watches the alarm as a stop condition. In `ALARM`, it stops the experiment.',
        active: ['alarm', 'fis', 's'],
        packet: 's',
      },
      {
        caption: 'FIS reverts the actions that can revert, such as latency. The time limit and a manual stop are the other two exits.',
        active: ['fis', 'svc', 'r', 'n'],
        packet: 'r',
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '28.5',
  title: 'Fault injection and chaos experiments',
  minutes: 25,
  objectives: [
    'Write a chaos experiment with a hypothesis, a blast radius, and an abort condition.',
    'Calculate the share of the monthly error budget that an experiment can use before its abort condition stops it.',
    'Decide to stop an experiment from game-day metrics, and confirm that the fault is removed.',
  ],
  pretest: [
    {
      id: '28.5.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        '`checkout-api` calls `payments-api` with a 400 ms timeout and 3 retries. A fault adds 500 ms of latency to every `payments-api` Pod. What happens to the request rate at `payments-api`?',
      options: [
        {
          id: 'a',
          text: 'It rises to about 4 times the normal rate: every call times out, and each checkout sends 1 call plus 3 retries.',
          correct: true,
          why: 'Each attempt waits 500 ms, so each one hits the 400 ms timeout. The client sends 4 attempts per checkout, and the slow server gets 4 times the load.',
        },
        {
          id: 'b',
          text: 'It stays the same, because checkout traffic is flat.',
          correct: false,
          why: 'The checkout rate is flat, but the attempts per checkout grow. Retry amplification (18.3) multiplies the load.',
        },
        {
          id: 'c',
          text: 'It falls, because requests take longer.',
          correct: false,
          why: 'Clients do not wait for the slow reply. They time out and send a new attempt, so the rate rises.',
        },
      ],
      explanation: 'Latency plus retries turns a slow dependency into an overloaded one. A chaos experiment is the safe way to find this.',
    },
    {
      id: '28.5.p2',
      type: 'choice',
      exercise: 'recall',
      prompt: 'Which statement is a usable chaos hypothesis?',
      options: [
        {
          id: 'a',
          text: 'When 25% of zone a Pods get 500 ms latency for 10 minutes, checkout success stays ≥ 99.5%, because timeouts and the balancer move traffic.',
          correct: true,
          why: 'It names the fault, the scope, the duration, an SLI with a threshold, and a mechanism. A result can prove it wrong.',
        },
        {
          id: 'b',
          text: 'The service is resilient to network latency.',
          correct: false,
          why: 'It names no SLI and no threshold, so no result can prove it wrong.',
        },
        {
          id: 'c',
          text: 'We inject latency to see what happens.',
          correct: false,
          why: 'This is an observation, not an experiment. With no expected result, the team cannot decide if the system passed.',
        },
      ],
      explanation: 'If no result can prove the claim wrong, it is not an experiment.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'The design note for `checkout-api` says "survives the loss of one zone". The service runs on EKS in 3 zones, with Aurora PostgreSQL. Nobody has tested the claim, and the last real zone event was a year and 40 changes ago.',
    },
    {
      kind: 'p',
      text: 'An agent drafts an AWS FIS experiment that adds 500 ms of network latency to `checkout-api` Pods. Its stop condition is `source = "none"`. The team wants to run it in production next Tuesday.',
    },
  ],
  segments: [
    {
      id: '28.5.s1',
      heading: 'The hypothesis',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:chaos-experiment|chaos experiment}} tests one claim about the {{term:steady-state|steady state}}. Write the {{term:chaos-hypothesis|hypothesis}} as: when a fault hits a scope for a duration, an {{term:sli|SLI}} stays above a threshold, because of a mechanism.',
        },
        { kind: 'diagram', diagramId: 'd28-hypothesis', caption: 'Six parts. Remove one, and the result means nothing.' },
        {
          kind: 'ask',
          question: 'The experiment ends, and checkout success fell to 97%. Did the experiment fail?',
          answer:
            'No. The experiment worked: it proved the hypothesis wrong. The finding is that the named mechanism does not work as the design note says. The team fixes the mechanism and runs the experiment again.',
        },
      ],
    },
    {
      id: '28.5.s2',
      heading: 'Blast radius',
      blocks: [
        {
          kind: 'p',
          text: 'Limit the {{term:blast-radius|blast radius}}: environment, share of targets, one zone or cell, and a time window. Start in staging, then a small share in production. First check that dashboards and alerts work, on-call knows, and the {{term:error-budget|error budget}} allows it.',
        },
        { kind: 'diagram', diagramId: 'd28-blast-radius', caption: 'Zone a has 4 Pods. PERCENT(25) selects one of them for 10 minutes. Zones b and c get no fault.' },
        {
          kind: 'p',
          text: 'In an {{term:fis-experiment-template|experiment template}}, select Pods by cluster, namespace, label, and zone. Use a {{term:target-selection-mode|target selection mode}} of `PERCENT(25)` or `COUNT(1)`, not `ALL`. Start the experiment once with `actionsMode=skip-all` to see the resolved targets with no fault.',
        },
      ],
    },
    {
      id: '28.5.s3',
      heading: 'Abort conditions',
      blocks: [
        {
          kind: 'p',
          text: 'An {{term:abort-condition|abort condition}} stops the experiment when users are hurt more than planned. In {{term:aws-fis|AWS FIS}}, a {{term:fis-stop-condition|stop condition}} is a CloudWatch alarm. Use a 1-minute period on the SLI with 2 of 2 data points.',
        },
        { kind: 'diagram', diagramId: 'd28-abort', caption: 'Three exits: the alarm, the time limit, and a manual stop.' },
        {
          kind: 'notice',
          level: 'warning',
          text: 'An alarm with `period = 300` and `evaluation_periods = 3` needs 15 minutes of bad data to fire. Set `treat_missing_data = "breaching"` on the stop alarm. Then the experiment also stops when the service stops sending metrics.',
        },
        {
          kind: 'p',
          text: 'When FIS stops, it performs a {{term:fault-revert|fault revert}} for actions that support it, such as network latency. A terminated instance or a database failover cannot revert, so the plan must say what happens then.',
        },
      ],
    },
    {
      id: '28.5.s4',
      heading: 'Fault types and what they test',
      blocks: [
        {
          kind: 'table',
          head: ['Fault', 'FIS action', 'Claim it tests', 'Reverts on stop'],
          rows: [
            ['Delete Pods', '`aws:eks:pod-delete`', 'Replacement and readiness (22.3)', 'no: Pods are gone'],
            ['Pod latency or packet loss', '`aws:eks:pod-network-latency`, `aws:eks:pod-network-packet-loss`', 'Timeouts, retries, circuit breakers (18.3)', 'yes'],
            ['Database failover', '`aws:rds:failover-db-cluster`', 'Reconnect behavior (21.3)', 'no: failover is done'],
            ['Zone network loss', '`aws:network:disrupt-connectivity` on subnets', 'Static stability (26.8)', 'yes'],
            ['AWS API throttling', '`aws:fis:inject-api-throttle-error`', 'Retry budgets (18.4)', 'yes'],
          ],
        },
        {
          kind: 'p',
          text: 'The FIS role needs only the permissions for the target resources. An experiment role with wide permissions in a production account is a risk of its own.',
        },
        {
          kind: 'ask',
          question: 'A {{term:game-day|game day}} adds latency, and the `payments-api` request rate triples while checkout traffic is flat. What do you suspect?',
          answer:
            '{{term:retry-amplification|Retry amplification}}. The latency makes client calls time out, and each timeout sends a new attempt. Stop the experiment first, then add a {{term:retry-budget|retry budget}}. A restart of Pods does not help: the fault and the retries continue.',
        },
      ],
    },
  ],
  worked: {
    title: 'Write the zone-latency experiment and its budget cost',
    problem: [
      {
        kind: 'p',
        text: 'Write the experiment for `checkout-api` and calculate its worst-case use of the error budget. The service gets 400 requests per second, with an SLO of 99.9% over 30 days.',
      },
    ],
    steps: [
      {
        text: 'Hypothesis: with 500 ms latency on 25% of zone a Pods for 10 minutes, checkout success stays ≥ 99.5%.',
        fade: 0,
      },
      {
        text: 'Blast radius: production, zone a only, `PERCENT(25)`, business hours with on-call present.',
        fade: 0,
      },
      {
        text: 'Abort: an alarm on checkout success < 99% over 1 minute, 2 of 2 points, connected as the stop condition, plus a 10-minute limit.',
        fade: 1,
      },
      {
        text: 'Budget: 400 × 2,592,000 s × 0.001 ≈ 1,037,000 failed requests per 30 days.',
        fade: 0,
      },
      {
        text: 'Worst case before the abort: zone a carries 1/3 of traffic, with 20% errors for 3 minutes. 400 × 1/3 × 180 × 0.2 ≈ 4,800 requests, about 0.46% of the budget.',
        fade: 1,
      },
      {
        text: 'Compare: with `ALL` targets and a 15-minute alarm, 400 × 900 × 0.2 = 72,000 requests, about 6.9% of the budget.',
        fade: 2,
      },
    ],
    result:
      'A small scope and a fast abort cap the cost at under 0.5% of the monthly budget. The agent draft could use 15 times more.',
  },
  failureModes: [
    {
      title: 'Abort condition too slow',
      symptom: 'Users see errors for many minutes before the experiment stops.',
      signals:
        'The stop alarm uses `period = 300` and `evaluation_periods = 3`. The SLI fell 8 minutes before the experiment stopped.',
      fix: 'Use a 1-minute period on the SLI with 2 of 2 data points, and keep a person ready to stop it by hand.',
    },
    {
      title: 'Retry storm from injected latency',
      symptom: 'A dependency overloads although user traffic is flat.',
      signals:
        '`payments-api` request rate rises to 3 times normal. Client logs show `retry attempt 3/3`. The p99 stays high after the fault ends.',
      fix: 'Stop the experiment, confirm the revert, and add a retry budget (18.4). Do not restart Pods: the fault and the retries stay.',
    },
    {
      title: 'Experiment on the wrong targets',
      symptom: 'The fault hits more Pods than the plan says.',
      signals:
        'FIS target resolution lists 120 Pods in 3 zones and two namespaces. The plan said one zone.',
      fix: 'Select by namespace, label, and zone, with `PERCENT(n)`. Check the resolved targets first with `actionsMode=skip-all`.',
    },
  ],
  drill: {
    id: '28.5.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'c'],
    prompt:
      'An agent wrote the experiment note and the Terraform for the zone-latency experiment. It runs in production next Tuesday. Mark each defect.',
    artifact: {
      title: 'docs/chaos/checkout-zone-latency.md and infra/chaos/checkout.tf',
      language: 'hcl',
      lines: [
        '# Experiment: checkout-api, one-zone latency',
        '# Hypothesis: 500 ms latency on Pods in eu-west-1a for 10 min; checkout success stays >= 99.5%.',
        '# Window: Tuesday 14:00 UTC, production, on-call present. Abort: checkout-success-below-99.',
        '',
        'resource "aws_fis_experiment_template" "checkout_zone_latency" {',
        '  description = "checkout-api: 500 ms latency in one zone"',
        '  role_arn    = aws_iam_role.fis.arn',
        '',
        '  stop_condition {',
        '    source = "none"',
        '  }',
        '',
        '  action {',
        '    name      = "pod-latency"',
        '    action_id = "aws:eks:pod-network-latency"',
        '    target {',
        '      key   = "Pods"',
        '      value = "checkout-pods"',
        '    }',
        '    parameter {',
        '      key   = "duration"',
        '      value = "PT10M"',
        '    }',
        '    parameter {',
        '      key   = "delayMilliseconds"',
        '      value = "500"',
        '    }',
        '    parameter {',
        '      key   = "kubernetesServiceAccount"',
        '      value = "fis-experiment"',
        '    }',
        '  }',
        '',
        '  target {',
        '    name           = "checkout-pods"',
        '    resource_type  = "aws:eks:pod"',
        '    selection_mode = "ALL"',
        '    parameters = {',
        '      clusterIdentifier = "arn:aws:eks:eu-west-1:111122223333:cluster/prod-eu"',
        '      namespace         = "checkout"',
        '      selectorType      = "labelSelector"',
        '      selectorValue     = "app=checkout"',
        '    }',
        '  }',
        '}',
        '',
        'resource "aws_cloudwatch_metric_alarm" "checkout_success_low" {',
        '  alarm_name          = "checkout-success-below-99"',
        '  namespace           = "Checkout"',
        '  metric_name         = "SuccessRate"',
        '  statistic           = "Average"',
        '  period              = 60',
        '  evaluation_periods  = 2',
        '  datapoints_to_alarm = 2',
        '  threshold           = 99',
        '  comparison_operator = "LessThanThreshold"',
        '  treat_missing_data  = "breaching"',
        '}',
        '',
        'resource "aws_iam_role_policy" "fis" {',
        '  role = aws_iam_role.fis.id',
        '  policy = jsonencode({',
        '    Version = "2012-10-17"',
        '    Statement = [{',
        '      Effect   = "Allow"',
        '      Action   = ["ec2:*", "eks:*", "cloudwatch:DescribeAlarms"]',
        '      Resource = "*"',
        '    }]',
        '  })',
        '}',
      ],
    },
    defects: [
      {
        lines: [37, 42],
        title: 'The targets are all checkout Pods in all zones',
        why: 'The note says one zone, but the target selects every Pod with `app=checkout` and `selection_mode = "ALL"`. The fault hits the whole service, so no zone can absorb the traffic.',
        fix: 'Add the zone filter `availabilityZoneIdentifier` for the one zone to the target parameters. Use `selection_mode = "PERCENT(25)"`. Check the resolved targets with `actionsMode=skip-all` first.',
      },
      {
        lines: [10],
        title: 'The abort alarm is not connected',
        why: 'The alarm in the file is correct, but the template has `source = "none"`. Nothing stops the experiment when checkout success falls; only the 10-minute duration ends it.',
        fix: 'Set `stop_condition { source = "aws:cloudwatch:alarm" value = aws_cloudwatch_metric_alarm.checkout_success_low.arn }`.',
      },
      {
        lines: [66, 67],
        title: 'The FIS role can change any EC2 or EKS resource in the production account',
        why: '`ec2:*` and `eks:*` on `*` lets the experiment role, and anybody who can pass it, stop instances or delete clusters. This is a security defect.',
        fix: 'Replace the wildcards with the few actions that the pod action needs, such as `eks:DescribeCluster`, on the one cluster ARN. Limit the Kubernetes RBAC of the FIS identity to the `checkout` namespace.',
      },
    ],
    decoys: [
      {
        lines: [3],
        why: 'A production run in business hours is correct with a small scope, a fast connected abort, and on-call present. Off-hours runs have fewer people to react.',
      },
      {
        lines: [52, 53, 54],
        why: 'A 60 s period with 2 of 2 data points is the fast alarm this experiment needs. The alarm is correct; its connection is the defect.',
      },
    ],
    explanation:
      'The defects interact. With `ALL` targets, every zone is slow, so the error rate is high. With no connected stop condition, nothing ends it early. The wide role adds risk even when the experiment behaves.',
  },
  retrieval: [
    {
      id: '28.5.r1',
      type: 'drill',
      exercise: 'drill',
      proofs: ['e', 'a'],
      prompt:
        'Game day. At 14:00 the team starts a latency experiment on `checkout-api` Pods. You watch the dashboard. Decide each action.',
      steps: [
        {
          id: 's1',
          situation: [
            {
              kind: 'metric',
              chart: {
                title: 'checkout success and payments-api request rate',
                unit: '% / req/s',
                x: ['14:00', '14:02', '14:04', '14:06', '14:08'],
                series: [
                  { label: 'checkout success %', points: [99.9, 98.9, 97.4, 96.8, 96.5] },
                  { label: 'payments-api req/s ÷ 10', points: [40, 95, 118, 121, 124] },
                ],
                threshold: { value: 99, label: 'abort plan' },
              },
            },
            {
              kind: 'artifact',
              artifact: {
                title: 'checkout-api log and FIS state, 14:08',
                language: 'log',
                lines: [
                  '{"level":"warn","time":"2026-11-30T14:08:02.114Z","msg":"payments call failed","attempt":"3/3","error":"TimeoutError: 400ms","trace_id":"9f1c2e0a7b3d4c5e8a6b1d2f3e4c5a6b"}',
                  'fis experiment EXPa1B2c3D4e5F6g7: state=running action pod-latency=running',
                  'alarm checkout-success-below-99: state=OK period=300 evaluation_periods=3',
                ],
              },
            },
          ],
          prompt: 'What is the first action?',
          options: [
            {
              id: 'a',
              text: 'Stop the experiment now with `aws fis stop-experiment --id EXPa1B2c3D4e5F6g7`.',
              correct: true,
              why: 'Success is below the abort plan, and the alarm will not fire for minutes. A manual stop removes the fault at once.',
            },
            {
              id: 'b',
              text: 'Restart all `checkout-api` Pods to clear the fault.',
              correct: false,
              why: 'The FIS action still runs, and new Pods get the latency. The restart also drops in-flight requests and adds cold starts.',
            },
            {
              id: 'c',
              text: 'Wait for the stop condition to fire.',
              correct: false,
              why: 'The alarm needs 3 periods of 5 minutes. Users would see errors for up to 15 minutes.',
            },
            {
              id: 'd',
              text: 'Scale out `payments-api` to absorb the extra requests.',
              correct: false,
              why: 'The extra requests are retries caused by the injected latency. More capacity takes minutes and does not remove the cause.',
            },
          ],
        },
        {
          id: 's2',
          situation: [
            {
              kind: 'metric',
              chart: {
                title: 'After the stop at 14:09',
                unit: '% / req/s',
                x: ['14:09', '14:10', '14:11', '14:12', '14:13'],
                series: [
                  { label: 'checkout success %', points: [97.1, 99.2, 99.7, 99.9, 99.9] },
                  { label: 'payments-api req/s ÷ 10', points: [110, 62, 44, 41, 40] },
                  { label: 'zone a Pod p99 ms ÷ 10', points: [65, 18, 16, 15, 15] },
                ],
              },
            },
            {
              kind: 'artifact',
              artifact: {
                title: 'FIS state, 14:10',
                language: 'log',
                lines: ['fis experiment EXPa1B2c3D4e5F6g7: state=stopped action pod-latency=stopped'],
              },
            },
          ],
          prompt: 'Is the fault removed, and what do you do now?',
          options: [
            {
              id: 'a',
              text: 'Yes. The action is stopped, Pod p99 is back to normal, and the retry rate falls. Keep watching until success holds at 99.9%.',
              correct: true,
              why: 'All three signals agree: FIS state, the latency of the target Pods, and the dependency rate. The system recovers on its own, so it is not stuck.',
            },
            {
              id: 'b',
              text: 'No. Restart the Pods to remove any fault that is left.',
              correct: false,
              why: 'The evidence shows the fault is gone. A restart now only adds risk during the recovery.',
            },
            {
              id: 'c',
              text: 'The system is in a metastable state. Shed load now.',
              correct: false,
              why: 'A metastable failure stays after the trigger ends. Here the rate falls back within 3 minutes, so load shedding is not needed.',
            },
            {
              id: 'd',
              text: 'Start the experiment again at 250 ms to finish the test.',
              correct: false,
              why: 'The hypothesis already failed, and the stop alarm is too slow. Fix the findings before any new run.',
            },
          ],
        },
        {
          id: 's3',
          situation: [
            {
              kind: 'p',
              text: 'The game day is over. You write the record with four timeline entries and the findings.',
            },
          ],
          prompt: 'Which record is correct?',
          options: [
            {
              id: 'a',
              text: '14:00 start; 14:02 success below 99%, alarm still OK; 14:09 manual stop; 14:12 success at 99.9%. Findings: the stop alarm needs 15 minutes, and 3 retries per call with no budget made 3 times the load.',
              correct: true,
              why: 'The timeline shows the gap between impact and stop. The findings name the two mechanisms that failed, each with a fix.',
            },
            {
              id: 'b',
              text: '14:00 start; 14:09 stop. Finding: `payments-api` needs more capacity.',
              correct: false,
              why: 'The extra load came from retries. More capacity hides the amplification, and the timeline misses when impact started.',
            },
            {
              id: 'c',
              text: '14:00 start; 14:12 recovered. Finding: the experiment failed, so do not run chaos experiments in production.',
              correct: false,
              why: 'The experiment did its job: it found two defects before a real zone event did. Stopping experiments removes the evidence.',
            },
          ],
        },
      ],
      debrief: [
        'The abort plan said 99%, but the connected alarm needed 15 minutes. A person stopped the experiment, which is why a game day needs people present.',
        'The stop removed the fault. FIS state, target latency, and the dependency rate all confirmed it.',
        'A restart would have kept the fault and the retries. It is the classic wrong first action.',
        'The findings are mechanisms: a slow alarm and retries without a budget. Each one gets an owner and a retest.',
      ],
      explanation:
        'Stop first, confirm the revert with evidence, then record what failed. The value of a game day is in its findings.',
    },
    {
      id: '28.5.r2',
      type: 'written',
      exercise: 'spec',
      proofs: ['c'],
      prompt:
        'Write a chaos experiment spec for `search-api`: test that it survives the failover of its Aurora writer. Give the hypothesis, the blast radius, the abort condition, and what cannot revert.',
      modelAnswer: [
        'Hypothesis: when the Aurora writer fails over (`aws:rds:failover-db-cluster`), search success is back at ≥ 99.5% within 60 s. Mechanism: the pool drops broken connections and reconnects to the cluster endpoint, which now points to the new writer.',
        'Blast radius: staging first, then one production cluster in business hours, on-call present, error budget above 50%.',
        'Abort: CloudWatch alarm on search success < 99.5% for 3 of 3 one-minute points, connected as the stop condition, plus a manual stop. The alarm means that the reconnect did not work.',
        'Cannot revert: the failover itself. If the app does not reconnect, the rollback is a Pod restart runbook, ready before the start.',
        'Measures: time to the first success after the failover, errors per minute, and the DNS cache time in the app.',
      ],
      rubric: [
        { id: 'r1', text: 'The hypothesis names an SLI, a threshold, a time limit for recovery, and a mechanism.' },
        { id: 'r2', text: 'The blast radius limits environment, scope, and time, and checks on-call and budget.' },
        { id: 'r3', text: 'The abort is a fast alarm on the SLI that is connected to the experiment.' },
        { id: 'r4', text: 'It says that the failover cannot revert, and names the recovery step.' },
        { id: 'r5', text: 'It lists what to measure during the run.' },
      ],
      passCount: 4,
      explanation:
        'A failover experiment has no undo. The spec must plan the recovery before the start, not during the game day.',
    },
    {
      id: '28.5.r3',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'A service gets 1,000 requests per second, with an SLO of 99.9% over 30 days. An experiment can cause 10% errors on half of the traffic for at most 4 minutes before its abort. What percent of the monthly error budget can it use?',
      unit: '%',
      answer: 0.46,
      tolerance: { kind: 'ratio', factor: 2 },
      steps: [
        'Budget: 1,000 × 2,592,000 s × 0.001 = 2,592,000 failed requests.',
        'Worst case: 1,000 × 0.5 × 240 s × 0.1 = 12,000 failed requests.',
        'Share: 12,000 ÷ 2,592,000 ≈ 0.46%.',
      ],
      explanation:
        'Scope and abort speed set the cost. Check the remaining budget before the run (26.2).',
    },
    {
      id: '28.5.r4',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        '`checkout-api` runs 9 Pods, 3 per zone, behind an ALB with round-robin routing. Clients use a 1 s timeout and one retry. An experiment adds 2 s of latency to all 3 Pods in zone a. What happens to checkout success?',
      options: [
        {
          id: 'a',
          text: 'About 1 checkout in 9 fails, so success falls to about 89%. Slow checkouts that recover take about 1 s longer.',
          correct: true,
          why: 'The ALB sends 1/3 of first attempts to zone a, because the slow Pods still pass the health check. These time out after 1 s. The retry lands in zone a again 1 time in 3, so 1/3 × 1/3 = 1/9 of checkouts fail.',
        },
        {
          id: 'b',
          text: 'Nothing changes, because the ALB stops sending traffic to slow Pods at once.',
          correct: false,
          why: 'An ALB health check tests a health path with a timeout of several seconds. It does not measure the latency of real requests, so the slow Pods stay in service.',
        },
        {
          id: 'c',
          text: 'Success falls to about 67% for the whole experiment.',
          correct: false,
          why: 'That ignores the retry. A second attempt goes to a healthy Pod 2 times out of 3.',
        },
        {
          id: 'd',
          text: 'Success stays near 100%, because the retry always goes to another zone.',
          correct: false,
          why: 'The ALB does not know that the first attempt failed. It balances the retry like any new request, so 1 retry in 3 lands in zone a again.',
        },
      ],
      explanation:
        'Predict the result before the run: 1/3 × 1/3 = 1/9 of checkouts fail. One retry is not enough to hide a slow zone. If the result differs from the prediction, the mechanism is not the one in the design note.',
    },
  ],
  checklist: [
    'The hypothesis names an SLI and a threshold that can fail, and a mechanism.',
    'The blast radius is limited by environment, zone, share of targets, and time, and the resolved targets were checked.',
    'The stop condition is a fast alarm on the SLI, and the template connects it.',
    'The FIS role and the Kubernetes RBAC are limited to the target resources.',
    'The plan says what happens if an action cannot revert, and who stops the run by hand.',
  ],
  glossary: [
    'chaos-experiment',
    'steady-state',
    'chaos-hypothesis',
    'abort-condition',
    'fis-stop-condition',
    'fis-experiment-template',
    'target-selection-mode',
    'game-day',
    'aws-fis',
    'fault-revert',
  ],
};
