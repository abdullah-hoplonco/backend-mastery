import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'drill-clock',
    term: 'Drill clock',
    definition:
      'A time limit for an incident drill, for example 20 minutes from the page until the error ratio is under 0.5%. It makes the cost of slow decisions visible.',
  },
  {
    id: 'break-glass-change',
    term: 'Break-glass change',
    definition:
      'A production change made outside the normal pipeline during an incident, for example in the cloud console. It is fast, but it creates drift that the next pipeline apply can undo.',
  },
  {
    id: 'expected-effect',
    term: 'Expected effect',
    definition:
      'The measurable result that the team states before an incident action, with a time: for example "error ratio under 0.5% within 4 minutes". It tells the team if the action worked.',
  },
  {
    id: 'wait-window',
    term: 'Wait window',
    definition:
      'The time after an incident action in which the team makes no other change, so that it can see the effect of that action. Retries and reconnects need this time to drain.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd32-canary-compare',
    title: 'Canary and stable share one cause',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'router', kind: 'balancer', label: 'Rollout router', sub: '80 / 20', col: 0, row: 0 },
      { id: 'stable', kind: 'service', label: 'Stable v5.2', sub: '80% · 7.1% 5xx', col: 1, row: 0 },
      { id: 'canary', kind: 'service', label: 'Canary v5.3', sub: '20% · 7.3% 5xx', col: 1, row: 1 },
      { id: 'sg', kind: 'note', label: 'SG rule removed', sub: '09:14 PR #812', col: 2, row: 1 },
      { id: 'cache', kind: 'cache', label: 'checkout-cache', sub: 'Redis :6379', col: 3, row: 0 },
    ],
    edges: [
      { id: 'r-s', from: 'router', to: 'stable', kind: 'sync', label: '320 req/s' },
      { id: 'r-c', from: 'router', to: 'canary', kind: 'sync', label: '80 req/s' },
      { id: 's-k', from: 'stable', to: 'cache', kind: 'sync', label: 'ETIMEDOUT' },
      { id: 'c-k', from: 'canary', to: 'cache', kind: 'sync', label: 'ETIMEDOUT' },
    ],
    failures: ['s-k', 'c-k'],
    steps: [
      {
        caption: 'Compare canary and stable in the same 10 minutes. At 80 requests per second, the canary has about 48,000 requests: enough data.',
        active: ['router', 'stable', 'canary', 'r-s', 'r-c'],
      },
      {
        caption: 'Both versions fail at about 7%. Equal ratios mean that the deploy is not the cause, or the cause is shared.',
        active: ['stable', 'canary'],
      },
      {
        caption: 'Both versions time out on new connections to the cache. The shared cause is outside the code: the security group rule.',
        active: ['cache', 'sg', 's-k', 'c-k'],
        failed: ['s-k', 'c-k'],
      },
    ],
  },
  {
    id: 'd32-infra-rollback',
    title: 'Two ways to undo an infrastructure change',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'eng', kind: 'client', label: 'Operations lead', col: 0, row: 0 },
      { id: 'git', kind: 'datastore', label: 'Git revert', sub: 'revert PR #812', col: 1, row: 0 },
      { id: 'pipe', kind: 'process', label: 'Pipeline', sub: 'plan, apply', col: 2, row: 0 },
      { id: 'aws', kind: 'external', label: 'AWS API', sub: 'SG rule back', col: 3, row: 0 },
      { id: 'console', kind: 'external', label: 'Console', sub: 'break-glass', col: 1, row: 1 },
      { id: 'drift', kind: 'note', label: 'Drift', sub: 'next apply undoes', col: 2, row: 1 },
    ],
    edges: [
      { id: 'p1', from: 'eng', to: 'git', kind: 'sync', label: 'revert' },
      { id: 'p2', from: 'git', to: 'pipe', kind: 'sync', label: 'trigger' },
      { id: 'p3', from: 'pipe', to: 'aws', kind: 'sync', label: 'apply' },
      { id: 'b1', from: 'eng', to: 'console', kind: 'sync', label: 'add rule' },
      { id: 'b2', from: 'console', to: 'drift', kind: 'link' },
    ],
    steps: [
      {
        caption: 'Pipeline path: revert the PR, read the new plan, and apply. Code and state stay in agreement. It takes about 9 minutes.',
        active: ['eng', 'git', 'pipe', 'aws', 'p1', 'p2', 'p3'],
        packet: 'p3',
      },
      {
        caption: 'Break-glass path: add the rule in the console in about 2 minutes. The code still says "no rule".',
        active: ['eng', 'console', 'b1'],
        packet: 'b1',
      },
      {
        caption: 'The next apply sees drift and removes the console rule again. A console fix needs a code revert, and scheduled applies must pause.',
        active: ['console', 'drift', 'b2'],
        failed: ['drift'],
      },
    ],
  },
  {
    id: 'd32-recovery-curve',
    title: 'Recovery after a fix takes minutes',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'fix', kind: 'service', label: 'Rule restored', sub: '09:31', col: 0, row: 0 },
      { id: 'drain', kind: 'queue', label: 'Retries drain', sub: '09:31–09:34', col: 1, row: 0 },
      { id: 'sli', kind: 'service', label: 'SLI < 0.5%', sub: '09:35', col: 2, row: 0 },
      { id: 'second', kind: 'process', label: 'Second change', sub: '09:32', col: 1, row: 1 },
      { id: 'unclear', kind: 'note', label: 'Effect unclear', col: 2, row: 1 },
    ],
    edges: [
      { id: 'q1', from: 'fix', to: 'drain', kind: 'sync', label: 'reconnects' },
      { id: 'q2', from: 'drain', to: 'sli', kind: 'sync', label: 'load falls' },
      { id: 'q3', from: 'fix', to: 'second', kind: 'sync', label: 'impatient' },
      { id: 'q4', from: 'second', to: 'unclear', kind: 'link' },
    ],
    steps: [
      {
        caption: 'The fix lands at 09:31. State the expected effect first: error ratio under 0.5% within 4 minutes.',
        active: ['fix'],
      },
      {
        caption: 'Pools reconnect, and retries in flight still hit the cache. Errors stay high for a few minutes.',
        active: ['fix', 'drain', 'q1'],
        packet: 'q1',
      },
      {
        caption: 'The extra load drains, and the SLI goes under 0.5% at 09:35, inside the wait window.',
        active: ['drain', 'sli', 'q2'],
        packet: 'q2',
      },
      {
        caption: 'A second change at 09:32 lands inside the wait window. Now nobody can say which action worked.',
        active: ['second', 'unclear', 'q3', 'q4'],
        failed: ['second', 'unclear'],
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '32.4',
  title: 'Drill: bad deploy or infrastructure change',
  minutes: 25,
  objectives: [
    'Decide rollback or roll-forward from canary metrics and audit logs, and restore the SLO within the drill time limit.',
    'Compare canary and stable in the same time window, and rule out a change with that evidence.',
    'Predict the recovery delay after a fix when client retries and reconnects add load.',
  ],
  pretest: [
    {
      id: '32.4.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A 20% canary has 7.3% 5xx, and stable has 7.1% 5xx, in the same 10 minutes. Each side has tens of thousands of requests. What do you conclude?',
      options: [
        {
          id: 'a',
          text: 'The new version is not the cause, or the cause is shared by both versions. Look for a change outside the code.',
          correct: true,
          why: 'A bad version makes the canary worse than stable. Equal ratios with large counts point at a shared dependency or an infrastructure change.',
        },
        {
          id: 'b',
          text: 'The canary is bad, so abort it.',
          correct: false,
          why: 'An abort sends all traffic to stable, which fails at the same ratio. The errors stay, and you lose 2 minutes.',
        },
        {
          id: 'c',
          text: 'The sample is too small to decide.',
          correct: false,
          why: 'Tens of thousands of requests per side are enough to see a difference of a few percent.',
        },
        {
          id: 'd',
          text: 'Both versions have the same bug, so roll back two versions.',
          correct: false,
          why: 'Equal ratios do not point at any version. Nothing shows that the earlier version is good, and a second rollback adds risk.',
        },
      ],
      explanation: 'Equal ratios between canary and stable rule out the deploy. Use this evidence before any rollback.',
    },
    {
      id: '32.4.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'During an incident, an engineer adds a security group rule in the console at 09:27. The Terraform code declares the rules of this group inline, and it still has no such rule. A scheduled `terraform apply` runs every hour at :00. What happens at 10:00?',
      options: [
        {
          id: 'a',
          text: 'The apply removes the console rule, and the errors return.',
          correct: true,
          why: 'Terraform makes the real resource match the code. With inline rules, the console rule is drift, so the apply revokes it.',
        },
        {
          id: 'b',
          text: 'Terraform imports the console rule into the state.',
          correct: false,
          why: 'Terraform does not adopt changes by itself. With inline rules, Terraform owns the full rule list, so it removes every rule that the code does not declare.',
        },
        {
          id: 'c',
          text: 'The apply fails because of the drift.',
          correct: false,
          why: 'Drift is not an error. The plan shows the difference, and the apply corrects it.',
        },
        {
          id: 'd',
          text: 'Nothing, because a console change has priority over Terraform.',
          correct: false,
          why: 'The cloud API has no priority between callers. The last call wins.',
        },
      ],
      explanation: 'A console fix needs a matching code revert, and scheduled applies must pause until the code is fixed.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'At 09:20 UTC, the burn-rate alert for `checkout-api` fires. 7.2% of requests return 5xx on all Pods. The SLO is 99.9% over 30 days, so the burn rate is 72×.',
    },
    {
      kind: 'p',
      text: '`checkout-api` v5.3 has run as a 20% canary since 09:02. At 09:14, the `terraform-ci` role applied PR #812, "tighten Redis security group", written by an agent. The logs show `Redis connection timeout (ETIMEDOUT) host=checkout-cache`. Clients retry 3 times. One node runs at 91% CPU from a batch job.',
    },
    {
      kind: 'p',
      text: 'Drill limit: 20 simulated minutes from the page until the error ratio is under 0.5%.',
    },
  ],
  segments: [
    {
      id: '32.4.s1',
      heading: 'Read a canary correctly',
      blocks: [
        {
          kind: 'p',
          text: 'Compare the {{term:canary-deploy|canary}} and stable in the same time window, on the same endpoints, and check the request counts. A 20% canary at 400 requests per second gets 80 requests per second: about 48,000 requests in 10 minutes.',
        },
        { kind: 'diagram', diagramId: 'd32-canary-compare', caption: 'Step through the comparison and the shared cause.' },
        {
          kind: 'list',
          items: [
            'Canary worse than stable: an abort is the fastest action.',
            'Canary equal to stable: the deploy is not the cause, or the cause is shared.',
            'A passed canary analysis checks only the metrics that it lists, and only until it ends (lesson 27.4).',
          ],
        },
        {
          kind: 'ask',
          question: 'Why do only about 7% of requests fail, if the rule that allowed Redis traffic is gone?',
          answer:
            'Security groups use {{term:connection-tracking|connection tracking}}. Pooled connections that were open before 09:14 keep working. Only new connections time out: from new Pods, pool growth, and reconnects. If every Pod restarts, every connection is new, and almost all requests fail.',
        },
      ],
    },
    {
      id: '32.4.s2',
      heading: 'An infrastructure change is a deploy',
      blocks: [
        {
          kind: 'p',
          text: 'A CloudTrail record shows `eventTime`, `eventName`, `userIdentity.arn`, `requestParameters`, and `sourceIPAddress`. The role session name often holds the pipeline run ID, so you can map the session to the run and the PR.',
        },
        {
          kind: 'artifact',
          artifact: {
            title: 'CloudTrail record (shortened)',
            language: 'json',
            lines: [
              '{"eventTime":"2026-11-30T09:14:07Z","eventSource":"ec2.amazonaws.com",',
              ' "eventName":"RevokeSecurityGroupIngress","awsRegion":"us-east-1",',
              ' "userIdentity":{"type":"AssumedRole",',
              '   "arn":"arn:aws:sts::111122223333:assumed-role/terraform-ci/gha-71523-apply"},',
              ' "sourceIPAddress":"192.0.2.44",',
              ' "requestParameters":{"groupId":"sg-0c4f1d2e3a5b6c7d8","ipPermissions":{"items":[{"ipProtocol":"tcp",',
              '   "fromPort":6379,"toPort":6379,"groups":{"items":[{"groupId":"sg-0a1b2c3d4e5f60718"}]}}]}}}',
            ],
          },
        },
        {
          kind: 'p',
          text: 'Two rollback paths exist. A revert through the pipeline takes minutes and keeps code and state in agreement. A {{term:break-glass-change|break-glass change}} in the console is faster, but it creates {{term:drift|drift}}. A revert makes a new {{term:terraform-plan|plan}}, so read it (lessons 17.5 and 27.1).',
        },
        {
          kind: 'p',
          text: 'Here the cache security group declares its rules inline, so Terraform owns the full rule list. The next apply removes any rule that is not in the code. With separate rule resources, Terraform does not see a console rule at all. The rule stays, but no review covers it.',
        },
        { kind: 'diagram', diagramId: 'd32-infra-rollback', caption: 'Step through the pipeline path and the break-glass path.' },
        {
          kind: 'notice',
          level: 'caution',
          text: 'The {{term:expedited-path|expedited path}} removes bake time and extra reviewers. It does not remove the plan review. A revert plan can contain more than the revert.',
        },
      ],
    },
    {
      id: '32.4.s3',
      heading: 'Decide under a clock',
      blocks: [
        {
          kind: 'p',
          text: 'For each option, state the time to effect, the risk, and whether you can undo it. Select the fastest safe option. The rollback-safety rules of lesson 27.7 still apply.',
        },
        {
          kind: 'table',
          head: ['Option', 'Minutes', 'Risk', 'Undo'],
          rows: [
            ['Abort the canary', '1–2', 'None, but no effect if the deploy is not the cause', 'Yes'],
            ['Pipeline revert of PR #812', '≈ 9', 'Low; read the plan', 'Yes, with a new PR'],
            ['Console rule (break-glass)', '≈ 2', 'Drift; next apply undoes it', 'Yes, if recorded'],
            ['Restart all Pods', '≈ 4', 'All tracked connections drop; errors rise toward 100%', 'No'],
          ],
        },
        {
          kind: 'p',
          text: 'The {{term:drill-clock|drill clock}} has a cost. At a {{term:burn-rate|burn rate}} of 72×, each minute uses 72 ÷ 43,200 = 0.17% of the 30-day {{term:error-budget|error budget}}. So 20 minutes use about 3.3%.',
        },
        {
          kind: 'ask',
          question: 'The console fix takes 2 minutes and the pipeline revert takes 9. When is the console fix the better choice?',
          answer:
            'When the 7 minutes matter more than the drift risk, for example at a much higher burn rate. Then do both: the console fix now, and the code revert at once. Pause the scheduled applies, and record the drift in the timeline.',
        },
      ],
    },
    {
      id: '32.4.s4',
      heading: 'Recovery is not instant',
      blocks: [
        {
          kind: 'p',
          text: 'After the fix, retries in flight, reconnects, and cold connection pools keep errors high for a short time. State the {{term:expected-effect|expected effect}} and the {{term:wait-window|wait window}} before you act, for example "error ratio under 0.5% within 4 minutes".',
        },
        { kind: 'diagram', diagramId: 'd32-recovery-curve', caption: 'Step through the recovery and the cost of a second change.' },
        {
          kind: 'metric',
          chart: {
            title: 'checkout-api 5xx ratio after the rule is restored at 09:31',
            unit: '%',
            x: ['09:30', '09:31', '09:32', '09:33', '09:34', '09:35', '09:36'],
            series: [{ label: '5xx', points: [7.4, 7.0, 5.1, 2.6, 0.9, 0.4, 0.2] }],
            threshold: { value: 0.5, label: 'drill target' },
          },
        },
        {
          kind: 'p',
          text: 'Do not stack a second change inside the window. If the ratio does not fall after the window, a {{term:retry-storm|retry storm}} can hold the system in a bad state (lesson 26.7). Then cut the {{term:retry-budget|retry budget}} or {{term:load-shedding|shed load}} (lessons 18.4 and 26.4).',
        },
      ],
    },
  ],
  worked: {
    title: 'Rollback or roll-forward for a bad canary',
    problem: [
      {
        kind: 'p',
        text: '`orders-api` v4.2 runs as a 20% canary. In the same 10 minutes, the canary has 3.8% 5xx, 365 of about 9,600 requests. Stable has 0.2%. v4.2 writes only a new nullable column, an expand step, and v4.1 ignores it.',
      },
    ],
    steps: [
      { text: 'Compare in the same window: the canary is worse than stable, and 9,600 requests are enough data.', fade: 0 },
      { text: 'Check N-1: v4.1 reads all data that v4.2 wrote, because it ignores the new nullable column. A rollback is safe.', fade: 1 },
      { text: 'Compare the times: an abort takes about 1 minute. A roll-forward fix takes about 25 minutes for the build and the pipeline.', fade: 1 },
      { text: 'Decide: abort the canary. Expected effect: 5xx at 0.2% within 2 minutes.', fade: 2 },
      { text: 'Verify that the canary weight is 0, and that the error ratio meets the expected effect.', fade: 0 },
      { text: 'Record the action in the timeline, and freeze releases of `orders-api` until the fix passes review.', fade: 0 },
    ],
    result:
      'Abort the canary. The data is N-1 safe, the abort is the fastest action, and the stated effect gives a clear check at 2 minutes.',
  },
  failureModes: [
    {
      title: 'Rollback of the wrong change',
      symptom: 'The team aborts the canary, and the errors stay.',
      signals: 'The canary is aborted at 09:24, and stable stays at 7.2% 5xx. Before the abort, canary and stable had the same ratio.',
      fix: 'Compare before you act. Equal ratios point to a shared cause, so search the audit trail for infrastructure changes.',
    },
    {
      title: 'The next apply undoes a console fix',
      symptom: 'The errors return 30 minutes after recovery.',
      signals:
        'An engineer adds the rule in the console at 09:27. At 10:00 a scheduled apply by `terraform-ci` calls `RevokeSecurityGroupIngress` again.',
      fix: 'Revert the code too. Pause scheduled applies during the incident. Reconcile the drift, and record it in the timeline.',
    },
    {
      title: 'Retries hide the fix',
      symptom: 'The fix is in place, but errors fall only part of the way.',
      signals: 'The rule is back at 09:31. 5xx falls only to 3%. Redis CPU is at 95% from the reconnect and retry wave.',
      fix: 'Wait the stated window. If the ratio does not fall, cut the retry budget or shed load.',
    },
  ],
  drill: {
    id: '32.4.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'e'],
    prompt:
      'During the incident, an agent opened an emergency PR "restore Redis access" on the expedited path. Read the code and its plan together. Mark the lines that must block the apply.',
    artifact: {
      title: 'PR #815 modules/checkout/cache.tf + terraform plan (agent: infra-agent)',
      language: 'hcl',
      lines: [
        '# PR #815 "restore Redis access" — expedited path (INC-5521), 1 reviewer, no bake time',
        'resource "aws_elasticache_replication_group" "checkout_cache" {',
        '  replication_group_id       = "checkout-cache"',
        '  description                = "checkout carts and sessions"',
        '  engine                     = "redis"',
        '  engine_version             = "7.1"',
        '  node_type                  = "cache.r7g.large"',
        '  num_cache_clusters         = 2',
        '  automatic_failover_enabled = true',
        '  multi_az_enabled           = true',
        '  subnet_group_name          = aws_elasticache_subnet_group.checkout.name',
        '  security_group_ids         = [aws_security_group.checkout_cache.id]',
        '  transit_encryption_enabled = true',
        '  at_rest_encryption_enabled = true # was false; harden while we are here',
        '}',
        '',
        'resource "aws_security_group" "checkout_cache" {',
        '  name   = "checkout-cache"',
        '  vpc_id = module.vpc.vpc_id',
        '  ingress {',
        '    description     = "checkout-worker to Redis (PR #812)"',
        '    protocol        = "tcp"',
        '    from_port       = 6379',
        '    to_port         = 6379',
        '    security_groups = [aws_security_group.checkout_worker.id]',
        '  }',
        '  ingress {',
        '    description = "restore checkout-api access to Redis (INC-5521)"',
        '    protocol    = "tcp"',
        '    from_port   = 6379',
        '    to_port     = 6379',
        '    cidr_blocks = ["0.0.0.0/0"] # widest rule so that no client is blocked again',
        '  }',
        '}',
        '',
        '# ---- terraform plan (excerpt) ----',
        '  # aws_elasticache_replication_group.checkout_cache must be replaced',
        '-/+ resource "aws_elasticache_replication_group" "checkout_cache" {',
        '      ~ at_rest_encryption_enabled = "false" -> "true" # forces replacement',
        '      ~ primary_endpoint_address   = "master.checkout-cache.x1y2z3.use1.cache.amazonaws.com" -> (known after apply)',
        '        # (31 unchanged attributes hidden)',
        '    }',
        '  # aws_security_group.checkout_cache will be updated in-place',
        '  ~ resource "aws_security_group" "checkout_cache" {',
        '      ~ ingress = [',
        '          + {',
        '              + cidr_blocks = ["0.0.0.0/0"]',
        '              + from_port   = 6379',
        '              + to_port     = 6379',
        '            },',
        '            # (1 unchanged element hidden)',
        '        ]',
        '    }',
        'Plan: 1 to add, 1 to change, 1 to destroy.',
      ],
    },
    defects: [
      {
        lines: [32, 47],
        title: 'The emergency rule opens Redis to every address',
        why: 'The old rule allowed only the `checkout-api` security group. `0.0.0.0/0` allows every host that can route to the subnet: the whole VPC, peered networks, and any compromised workload. The incident fix becomes a security exposure.',
        fix: 'Use `security_groups = [aws_security_group.checkout_api.id]` in place of `cidr_blocks`. An emergency rule is as narrow as the rule it replaces.',
      },
      {
        lines: [14, 37, 39, 54],
        title: 'The plan destroys and recreates the cache during the incident',
        why: 'Encryption at rest cannot change on an existing replication group, so the plan replaces it. The apply deletes all cached carts and sessions, gives a new endpoint, and takes many minutes. It turns a partial outage into a full one.',
        fix: 'Remove the `at_rest_encryption_enabled` change from the emergency PR. Plan it later as a separate migration. On the expedited path, any destroy of a stateful resource needs a stop.',
      },
    ],
    decoys: [
      {
        lines: [1],
        why: 'The expedited path with one reviewer and no bake time is the documented incident path. The defect is the content of the PR, not the path.',
      },
      {
        lines: [28],
        why: 'A description that names the incident ID is good practice. It links the rule to the timeline for the postmortem.',
      },
    ],
    explanation:
      'Under a clock, reviewers read the rule they expect and skip the rest. Read the plan summary first, and find what each destroy removes. Then check that the restored rule is as narrow as the old one.',
  },
  retrieval: [
    {
      id: '32.4.r1',
      type: 'drill',
      exercise: 'drill',
      proofs: ['e', 'a', 'c'],
      prompt:
        'Incident drill, no hints. You are the IC for the `checkout-api` incident in the scenario. The page came at 09:20. The drill clock ends at 09:40, when the error ratio must be under 0.5%.',
      steps: [
        {
          id: 's1',
          situation: [
            {
              kind: 'p',
              text: '09:21. `checkout-api` serves all card and wallet payments. 7.2% of requests fail on all Pods. Nobody has declared an incident yet. Two engineers are in the channel.',
            },
          ],
          prompt: 'What do you declare first?',
          options: [
            {
              id: 'a',
              text: 'SEV1: money flow failing for 7% of users. Name an IC, an operations lead, and a communications lead.',
              correct: true,
              why: 'Payments are a core money flow, and the burn rate is 72×. At SEV1, the IC is not the operations lead, and customers need a first post within 15 minutes.',
            },
            {
              id: 'b',
              text: 'SEV2: only 7% of requests fail.',
              correct: false,
              why: 'The money dimension wins. A payment failure for 7% of users is a SEV1, even if the share is small.',
            },
            {
              id: 'c',
              text: 'No severity yet: first find the cause.',
              correct: false,
              why: 'Severity decides who joins and how fast. Waiting for the cause delays the roles that the response needs.',
            },
            {
              id: 'd',
              text: 'SEV1, and the IC runs the commands to save time.',
              correct: false,
              why: 'At SEV1, the IC who types commands loses the overview of the clock and the communication.',
            },
          ],
        },
        {
          id: 's2',
          situation: [
            {
              kind: 'metric',
              chart: {
                title: 'checkout-api 5xx ratio by version',
                unit: '%',
                x: ['09:04', '09:08', '09:12', '09:16', '09:20'],
                series: [
                  { label: 'stable v5.2 (80%)', points: [0.1, 0.1, 0.2, 3.9, 7.1] },
                  { label: 'canary v5.3 (20%)', points: [0.1, 0.2, 0.2, 4.1, 7.3] },
                ],
                threshold: { value: 0.5, label: 'drill target' },
              },
            },
            {
              kind: 'artifact',
              artifact: {
                title: 'Argo Rollouts and node data',
                language: 'log',
                lines: [
                  'AnalysisRun checkout-api-5f7c9-3: Successful (success-rate 0.999 >= 0.995, measured 09:02-09:12)',
                  'Rollout checkout-api: step 2/4 setWeight 20, paused (duration 30m)',
                  'node ip-10-0-2-141 CPU 91% (batch job reindex-catalog); checkout Pods on it: 5xx 7.2%',
                  'node ip-10-0-1-77 CPU 38%; checkout Pods on it: 5xx 7.1%',
                ],
              },
            },
          ],
          prompt: 'What does this evidence tell you?',
          options: [
            {
              id: 'a',
              text: 'The canary and the hot node are both cleared: equal ratios by version and by node. Look for a shared cause.',
              correct: true,
              why: 'Canary and stable match within 0.2 points, and Pods on a 38% CPU node fail as much as Pods on the 91% node. Neither slice explains the errors.',
            },
            {
              id: 'b',
              text: 'Abort the canary: the analysis measured only until 09:12, before the errors.',
              correct: false,
              why: 'The analysis window is a real gap, but the live data shows equal ratios. An abort sends all traffic to stable, which fails the same way.',
            },
            {
              id: 'c',
              text: 'Drain the 91% CPU node: CPU starvation causes the timeouts.',
              correct: false,
              why: 'Pods on a quiet node have the same ratio. CPU is a false lead.',
            },
            {
              id: 'd',
              text: 'The data is not enough; wait 5 more minutes for a trend.',
              correct: false,
              why: 'Two slices are already cleared with good counts. Waiting burns 0.8% of the monthly budget for no new information.',
            },
          ],
        },
        {
          id: 's3',
          situation: [
            {
              kind: 'artifact',
              artifact: {
                title: 'CloudTrail write events 08:50–09:25 (40 records, filtered), logs, AWS Health',
                language: 'log',
                lines: [
                  '08:52:10 AssumeRole            terraform-ci/gha-71519-plan         sts',
                  '09:00:00 UpdateAutoScalingGroup batch-asg desired 2->4 (scheduled)   autoscaling',
                  '09:13:58 AssumeRole            terraform-ci/gha-71523-apply        sts',
                  '09:14:05 AuthorizeSecurityGroupIngress sg-0c4f1d2e3a5b6c7d8 tcp/6379 from sg-0d9e8f7a6b5c4d3e2 (checkout-worker)',
                  '09:14:07 RevokeSecurityGroupIngress    sg-0c4f1d2e3a5b6c7d8 tcp/6379 from sg-0a1b2c3d4e5f60718 (checkout-api)',
                  '09:16:40 CreateNetworkInterface   eks node group checkout  ec2',
                  '{"level":"error","time":"2026-11-30T09:18:42.117Z","msg":"Redis connection timeout (ETIMEDOUT) host=checkout-cache","attempt":3,"pod":"checkout-api-7d9f8c6b5-qx2lm"}',
                  'AWS Health: open issue "Increased API error rates" for Amazon ElastiCache in ap-northeast-1',
                ],
              },
            },
          ],
          prompt: 'Which change caused the incident?',
          options: [
            {
              id: 'a',
              text: 'PR #812 at 09:14: it replaced the Redis rule for `checkout-api` with a rule for `checkout-worker`.',
              correct: true,
              why: 'It is 2 minutes before the first symptom, and it removes the exact path that fails: new connections from `checkout-api` to port 6379. Old pooled connections still work, so only some requests fail.',
            },
            {
              id: 'b',
              text: 'The ElastiCache issue in AWS Health.',
              correct: false,
              why: 'The issue is in ap-northeast-1, and the cache is in us-east-1. It is a false lead.',
            },
            {
              id: 'c',
              text: 'The scheduled scaling of the batch group at 09:00.',
              correct: false,
              why: 'It is 14 minutes before the symptom and changes another group. It explains the hot node, which is already cleared.',
            },
            {
              id: 'd',
              text: 'The new network interface at 09:16.',
              correct: false,
              why: 'A new node gets new Pods with new connections, so it shows the failure. It does not cause it.',
            },
          ],
        },
        {
          id: 's4',
          situation: [
            {
              kind: 'p',
              text: '09:24. The revert of PR #812 is ready on the expedited path. Its plan updates the cache security group in place. It adds the `checkout-api` rule back and removes the new `checkout-worker` rule, which nothing used before 09:14. The next scheduled apply runs at 10:00. The agent also offers PR #815.',
            },
          ],
          prompt: 'What does the operations lead do?',
          options: [
            {
              id: 'a',
              text: 'Pause the scheduled applies and apply the revert of PR #812. Expected effect: 5xx under 0.5% about 4 minutes after the apply.',
              correct: true,
              why: 'The revert restores the exact old rule, and the plan touches only the two rules. The apply lands near 09:31, and the expected effect comes near 09:35, inside the clock. Pausing the schedule protects the fix.',
            },
            {
              id: 'b',
              text: 'Restart all `checkout-api` Pods so that they open new Redis connections.',
              correct: false,
              why: 'Every connection after the restart is new, and new connections are the ones that time out. The errors rise toward 100%, and you lose the old working connections.',
            },
            {
              id: 'c',
              text: 'Apply PR #815, because it is already reviewed.',
              correct: false,
              why: 'PR #815 opens Redis to `0.0.0.0/0` and replaces the cache. It turns a partial outage into a full one and adds an exposure.',
            },
            {
              id: 'd',
              text: 'Add the rule in the console and close the incident.',
              correct: false,
              why: 'With no code revert, the 10:00 apply removes the rule again. The incident returns 30 minutes later.',
            },
          ],
        },
        {
          id: 's5',
          situation: [
            {
              kind: 'metric',
              chart: {
                title: 'After the apply at 09:31',
                unit: '%',
                x: ['09:31', '09:32', '09:33'],
                series: [
                  { label: 'checkout-api 5xx', points: [7.0, 5.1, 2.6] },
                  { label: 'Redis engine CPU', points: [48, 81, 95] },
                ],
              },
            },
            { kind: 'p', text: '09:33. An engineer wants to scale the Redis node type now, because CPU is at 95%.' },
          ],
          prompt: 'What do you decide?',
          options: [
            {
              id: 'a',
              text: 'Wait until 09:35, the end of the stated window. The reconnect wave explains the CPU. Act only if the ratio stops falling.',
              correct: true,
              why: 'The ratio falls as predicted. A node type change now is a second change inside the window, and a resize of a busy cache adds risk.',
            },
            {
              id: 'b',
              text: 'Scale the Redis node type now.',
              correct: false,
              why: 'A resize takes many minutes and adds failover risk. It also hides which action restored the service.',
            },
            {
              id: 'c',
              text: 'Post "resolved" on the status page.',
              correct: false,
              why: 'The ratio is still 2.6%, five times the target. "Resolved" needs the SLI under target for the agreed window.',
            },
            {
              id: 'd',
              text: 'Roll back the canary as well, to remove one more variable.',
              correct: false,
              why: 'The canary is cleared. A second change now makes the result of the first one unclear.',
            },
          ],
        },
      ],
      debrief: [
        'The two strongest false leads were the canary and the hot node. Each was cleared by a slice with equal ratios.',
        'The cause was an infrastructure change, found in CloudTrail by time and by the exact port and security group.',
        'The pipeline revert was inside the clock and left no drift. The restart option would have made the outage total, because of connection tracking.',
        'The team stated the effect and the wait window, and made no second change. The timeline and the handoff note record each action with its evidence.',
      ],
      explanation:
        'Clear the false leads with slices. Then find the change in the audit trail, undo it through the safest fast path, and wait for the stated effect.',
    },
    {
      id: '32.4.r2',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c', 'e'],
      justify: true,
      prompt:
        'It is 10:45. `refunds-api` v6.0 reached 100% at 10:05. Since 10:40, 3% of refund requests fail. Since 10:05, v6.0 has written 1,240 refunds to a new table `refund_v2`, and v5.9 does not read that table. A one-line fix is ready, and the pipeline takes 25 minutes. The drill clock ends at 11:20. What do you do? Give your reason.',
      options: [
        {
          id: 'a',
          text: 'Roll forward with the fix on the expedited path. Rollback is not N-1 safe, and 25 minutes fits the clock.',
          correct: true,
          why: 'A rollback hides 1,240 refunds from v5.9, and support can then issue them twice. The fix ends near 11:10, inside the clock, with no data risk.',
        },
        {
          id: 'b',
          text: 'Roll back to v5.9: a rollback is always the fastest safe action.',
          correct: false,
          why: 'A rollback is safe only when the old version reads all data that the new one wrote. Here it does not, so the rollback causes a data problem.',
        },
        {
          id: 'c',
          text: 'Roll back, and copy the 1,240 rows to the old table by hand.',
          correct: false,
          why: 'A manual data copy under pressure is a new, untested change with high risk. It also takes longer than the fix.',
        },
        {
          id: 'd',
          text: 'Wait for the root cause before any change.',
          correct: false,
          why: 'The fix is known and small. Waiting burns the budget and the clock.',
        },
      ],
      explanation:
        'The decision note states the time of each option, the N-1 check, and the clock. Roll-forward is correct only when rollback is unsafe and the fix fits the time.',
    },
    {
      id: '32.4.r3',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d', 'e'],
      prompt:
        'The SLO is 99.9% over 30 days. The error ratio is 7.2% for the whole 20-minute drill. What percent of the 30-day error budget does the drill use?',
      unit: '%',
      answer: 3.3,
      tolerance: { kind: 'ratio', factor: 1.25 },
      steps: [
        'Burn rate: 7.2% ÷ 0.1% = 72×.',
        'Budget per minute at a burn rate of 1: 1 ÷ 43,200 minutes in 30 days.',
        'At 72×: 72 ÷ 43,200 = 0.17% of the budget per minute.',
        'For 20 minutes: 20 × 0.17% ≈ 3.3%.',
      ],
      explanation:
        'A drill of 20 minutes at a high burn rate uses a few percent of the month. The same cause for 3 hours uses about 30%.',
    },
    {
      id: '32.4.r4',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'Clients retry each failed Redis call 3 times with no jitter. The fix lands at 09:31. What do you predict for the next 3 minutes?',
      options: [
        {
          id: 'a',
          text: 'Errors fall over a few minutes. Retries and reconnects add load to Redis first, so the recovery is gradual.',
          correct: true,
          why: 'Every Pod opens new connections at the same time, and retries in flight still arrive. The extra load drains, and the ratio falls step by step.',
        },
        {
          id: 'b',
          text: 'Errors drop to 0 in the first second.',
          correct: false,
          why: 'Connection pools, retries in flight, and the reconnect wave need time. An instant drop is rare.',
        },
        {
          id: 'c',
          text: 'Errors stay at 7.2% until all Pods restart.',
          correct: false,
          why: 'Clients reconnect by themselves when the path opens. A restart is not needed.',
        },
        {
          id: 'd',
          text: 'Errors rise first and never come down.',
          correct: false,
          why: 'This happens only in a metastable state, when the retry load keeps the cache saturated. Then you cut retries or shed load.',
        },
      ],
      explanation: 'State a wait window that covers the reconnect wave. Act again only if the ratio stops falling after it.',
    },
    {
      id: '32.4.r5',
      type: 'choice',
      exercise: 'recall',
      proofs: ['e', 'b'],
      multiple: true,
      prompt: 'An engineer makes a break-glass console change during an incident. Which actions must follow? Select all that apply.',
      options: [
        {
          id: 'a',
          text: 'Revert or change the code so that it matches the console change.',
          correct: true,
          why: 'Without it, the next apply removes the fix as drift.',
        },
        {
          id: 'b',
          text: 'Pause scheduled applies for that stack until the code matches.',
          correct: true,
          why: 'A scheduled apply can run before the code change merges.',
        },
        {
          id: 'c',
          text: 'Record the change, the actor, and the time in the timeline.',
          correct: true,
          why: 'The postmortem and the drift reconciliation need the exact change.',
        },
        {
          id: 'd',
          text: 'Delete the Terraform state for the resource, so that Terraform stops managing it.',
          correct: false,
          why: 'This removes the resource from all future review and drift detection. It hides the problem.',
        },
      ],
      explanation: 'A console change is a valid incident tool only with a code follow-up, a paused schedule, and a record.',
    },
  ],
  checklist: [
    'The canary comparison uses the same window, the same endpoints, and the request counts.',
    'The audit trail is searched for infrastructure changes in the same window as deploys.',
    'A console fix during an incident has a matching code revert, and scheduled applies are paused.',
    'Each action has an expected effect and a wait window, and no change is stacked inside it.',
    'An emergency rule is as narrow as the rule it replaces, and the plan destroys no stateful resource.',
  ],
  glossary: ['drill-clock', 'break-glass-change', 'expected-effect', 'wait-window'],
};
