import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'infrastructure-checklist',
    term: 'Infrastructure checklist',
    definition:
      'A ten-item review list for agent changes to cloud and cluster resources. It covers destroy or replace, identity, exposure, encryption and backups, placement, and workload limits. It also covers state, rollout, alerts, and quotas and cost.',
  },
  {
    id: 'cross-artifact-check',
    term: 'Cross-artifact check',
    definition:
      'A review step that compares facts that two artifacts must agree on. Examples: the plan and the design note, the alert rule and the emitted labels, the PDB selector and the Pod labels.',
  },
  {
    id: 'new-artifact-type',
    term: 'New artifact type',
    definition:
      'A resource or file kind that the team has not reviewed before, such as a Karpenter NodePool. The general checklist has no item for its specific risks.',
  },
  {
    id: 'artifact-default',
    term: 'Artifact default',
    definition:
      'The value that a tool or provider uses when a field is missing. Defaults decide the behavior of fields the agent did not write, so the reviewer reads them in the provider documentation.',
  },
  {
    id: 'nodepool-limits',
    term: 'NodePool limits',
    definition:
      'The `spec.limits` field of a Karpenter NodePool, such as `cpu: 200`. It caps the total resources of the nodes that the pool may create. With no limits, only account quotas stop growth.',
  },
  {
    id: 'nodepool-disruption-budget',
    term: 'Disruption budget (Karpenter)',
    definition:
      'The `spec.disruption.budgets` field of a NodePool. It caps how many nodes Karpenter may disrupt at the same time, with an optional schedule. The default is 10% of nodes.',
  },
  {
    id: 'do-not-disrupt-annotation',
    term: 'do-not-disrupt annotation',
    definition:
      'The Pod annotation `karpenter.sh/do-not-disrupt: "true"`. Karpenter does not voluntarily remove a node that runs such a Pod, for example a long batch job.',
  },
  {
    id: 'eventbridge-scheduler-retry-policy',
    term: 'EventBridge Scheduler retry policy',
    definition:
      'The retry rule of an Amazon EventBridge Scheduler schedule. By default it retries a failed target call for up to 24 hours and 185 attempts. Then it drops the event if no dead-letter queue is set.',
    aws: 'Amazon EventBridge Scheduler',
    gcp: 'Cloud Scheduler',
    azure: 'Azure Functions timer trigger, Logic Apps recurrence',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd35-artifact-links',
    title: 'Facts that two artifacts must agree on',
    cols: 3,
    rows: 4,
    nodes: [
      { id: 'tf', kind: 'note', label: 'main.tf', sub: 'Terraform', col: 0, row: 0 },
      { id: 'pl', kind: 'note', label: 'plan', sub: 'terraform show', col: 1, row: 0 },
      { id: 'ac', kind: 'service', label: 'AWS account', col: 2, row: 0 },
      { id: 'nt', kind: 'note', label: 'agent note', sub: 'no data changes', col: 1, row: 1 },
      { id: 'mf', kind: 'note', label: 'deployment.yaml', sub: 'app=reports-wkr', col: 0, row: 2 },
      { id: 'cl', kind: 'service', label: 'EKS cluster', col: 1, row: 2 },
      { id: 'ar', kind: 'note', label: 'alert rule', sub: 'job selector', col: 0, row: 3 },
      { id: 'pr', kind: 'datastore', label: 'Prometheus', sub: 'series labels', col: 1, row: 3 },
    ],
    edges: [
      { id: 'e1', from: 'tf', to: 'pl', kind: 'sync', label: 'plan' },
      { id: 'e2', from: 'pl', to: 'ac', kind: 'sync', label: 'apply' },
      { id: 'l1', from: 'pl', to: 'nt', kind: 'link', label: 'must agree' },
      { id: 'e3', from: 'mf', to: 'cl', kind: 'sync', label: 'apply' },
      { id: 'e4', from: 'ar', to: 'pr', kind: 'sync', label: 'evaluate' },
      { id: 'l2', from: 'mf', to: 'ar', kind: 'link', label: 'labels agree' },
    ],
    steps: [
      {
        caption: 'The plan is the truth about what changes. The agent note is a claim about the plan. Read every destroy and replace in the plan against the note.',
        active: ['tf', 'pl', 'nt', 'e1', 'l1'],
      },
      {
        caption: 'The manifest decides the Pod labels and the scrape job. The alert rule must select those exact labels, or it returns no series and never fires.',
        active: ['mf', 'ar', 'pr', 'l2', 'e4'],
      },
      {
        caption: 'Other pairs: the PDB selector and the Pod labels, the IAM policy and the bucket the code uses, the Service port and the probe port.',
        active: ['mf', 'cl', 'e3'],
      },
    ],
  },
  {
    id: 'd35-new-artifact-questions',
    title: 'Five questions for a new artifact type',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'c', kind: 'note', label: 'New type', sub: 'read the defaults', col: 1, row: 1 },
      { id: 'q1', kind: 'note', label: 'Destroy?', sub: 'or disrupt', col: 1, row: 0 },
      { id: 'q2', kind: 'note', label: 'Spend?', sub: 'with no cap', col: 0, row: 1 },
      { id: 'q3', kind: 'note', label: 'Expose?', sub: 'to whom', col: 2, row: 1 },
      { id: 'q4', kind: 'note', label: 'Fail how?', sub: 'who notices', col: 0, row: 2 },
      { id: 'q5', kind: 'note', label: 'Field missing?', sub: 'the default', col: 2, row: 2 },
    ],
    edges: [
      { id: 'l1', from: 'c', to: 'q1', kind: 'link' },
      { id: 'l2', from: 'c', to: 'q2', kind: 'link' },
      { id: 'l3', from: 'c', to: 'q3', kind: 'link' },
      { id: 'l4', from: 'c', to: 'q4', kind: 'link' },
      { id: 'l5', from: 'c', to: 'q5', kind: 'link' },
    ],
  },
  {
    id: 'd35-nodepool-checks',
    title: 'What a NodePool can spend and disrupt',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'np', kind: 'note', label: 'NodePool', sub: 'no limits', col: 0, row: 0 },
      { id: 'kp', kind: 'process', label: 'Karpenter', sub: 'controller', col: 1, row: 0 },
      { id: 'nd', kind: 'service', label: 'EC2 nodes', sub: '+140 in 20 min', col: 2, row: 0 },
      { id: 'qt', kind: 'external', label: 'EC2 vCPU quota', sub: 'account-wide', col: 3, row: 0 },
      { id: 'jb', kind: 'process', label: 'report job', sub: 'runs 40 min', col: 2, row: 1 },
      { id: 'cs', kind: 'note', label: 'consolidation', sub: 'evicts the job', col: 1, row: 1 },
    ],
    edges: [
      { id: 'e1', from: 'np', to: 'kp', kind: 'link', label: 'rules' },
      { id: 'e2', from: 'kp', to: 'nd', kind: 'sync', label: 'CreateFleet' },
      { id: 'e3', from: 'nd', to: 'qt', kind: 'link', label: 'stops here' },
      { id: 'e4', from: 'cs', to: 'jb', kind: 'sync', label: 'evict' },
    ],
    steps: [
      {
        caption: 'Pending Pods appear. Karpenter reads the NodePool and calls EC2 `CreateFleet` to add nodes that fit them.',
        active: ['np', 'kp', 'nd', 'e1', 'e2'],
        packet: 'e2',
      },
      {
        caption: 'With no `spec.limits`, a bug that creates thousands of Pods adds nodes until the account vCPU quota stops it. Other node groups then cannot scale.',
        active: ['nd', 'qt', 'e3'],
        failed: ['qt'],
      },
      {
        caption: 'Later the load falls. Consolidation removes underused nodes. A 40-minute job on such a node loses its Pod and starts again.',
        active: ['cs', 'jb', 'e4'],
        failed: ['jb'],
        packet: 'e4',
      },
      {
        caption: 'Checks: limits on CPU and memory, a disruption budget, and the do-not-disrupt annotation on long jobs.',
        active: ['np'],
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '35.4',
  title: 'Checklist: infrastructure and operations changes',
  minutes: 25,
  objectives: [
    'Apply the infrastructure checklist to a bundled agent change, and add two checks that the general list misses for a new artifact type.',
    'Find a defect that shows only when two artifacts are read together: a plan and a design note, or a manifest and an alert rule.',
    'Approve a clean artifact in the bundle with no false blocker.',
  ],
  pretest: [
    {
      id: '35.4.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A plan ends with `Plan: 7 to add, 2 to change, 1 to destroy.` The agent note says "no data changes; the destroy is the old Auto Scaling group". What do you do first?',
      options: [
        {
          id: 'a',
          text: 'Find the destroyed or replaced resource in the plan body, and check whether it holds data.',
          correct: true,
          why: 'The summary counts a replace as one add and one destroy. Only the plan body shows `must be replaced` and the attribute that forces it.',
        },
        {
          id: 'b',
          text: 'Accept the note, because the summary matches it.',
          correct: false,
          why: 'The note is a claim. A database replace also gives "1 to destroy". The numbers cannot tell the two apart.',
        },
        {
          id: 'c',
          text: 'Run `terraform apply` in staging and watch for errors.',
          correct: false,
          why: 'Staging may not have the same state. A replace that succeeds in staging still deletes the production database.',
        },
        {
          id: 'd',
          text: 'Ask the agent to confirm that no data changes.',
          correct: false,
          why: 'The agent wrote the note. Asking again adds no evidence.',
        },
      ],
      explanation:
        'In an infrastructure review, the plan is the evidence and the note is a claim about it. Read the plan body for every destroy and replace.',
    },
    {
      id: '35.4.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A Karpenter NodePool has no `spec.limits`. A bad deploy creates 3,000 pending Pods that each request 2 vCPU. What limits the number of new nodes?',
      options: [
        {
          id: 'a',
          text: 'Only limits outside the NodePool, such as the EC2 vCPU quota of the account or free subnet IP addresses. Karpenter adds nodes until EC2 returns an error.',
          correct: true,
          why: 'With no limits, the NodePool has no cap. The quota is account-wide, so other workloads also lose the room to scale.',
        },
        {
          id: 'b',
          text: 'Karpenter has a default limit of 100 nodes.',
          correct: false,
          why: 'There is no such default. The limit exists only if the NodePool sets it.',
        },
        {
          id: 'c',
          text: 'The cluster autoscaler stops it.',
          correct: false,
          why: 'Karpenter replaces the cluster autoscaler for these nodes. Nothing else caps it.',
        },
        {
          id: 'd',
          text: 'The Pods fail at once because of the missing limit.',
          correct: false,
          why: 'The Pods schedule as long as nodes appear. The missing limit removes the cap; it does not cause an error.',
        },
      ],
      explanation: 'A missing field takes its default. For a NodePool, the default for limits is "no cap", which is a spend risk.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'An agent bundle "move `reports-worker` to EKS with Karpenter" arrives. It holds Terraform and its plan, a Deployment and a PDB, a Karpenter NodePool, a Prometheus alert rule, and a deploy workflow change.',
    },
    {
      kind: 'p',
      text: 'The plan summary says `Plan: 7 to add, 2 to change, 1 to destroy.` The agent note says "no data changes". No one on the team has reviewed a NodePool before, and the general checklist has no item for it.',
    },
  ],
  segments: [
    {
      id: '35.4.s1',
      heading: 'The infrastructure checklist',
      blocks: [
        {
          kind: 'p',
          text: 'The {{term:infrastructure-checklist}} has ten items, each from an earlier lesson. Read them in risk order too: destroy and identity first, because those cannot be undone or give access.',
        },
        {
          kind: 'table',
          head: ['#', 'Item', 'Question', 'Lesson'],
          rows: [
            ['1', 'Destroy or replace', 'Does the plan destroy or replace a stateful resource?', '17.5, 27.1'],
            ['2', 'Identity and trust', 'Do policies and trust conditions limit actions, resources, and callers?', '16.3, 16.4, 22.6'],
            ['3', 'Exposure and egress', 'Is anything new reachable from the internet, or able to send out?', '17.2, 17.3'],
            ['4', 'Encryption, backups, protection', 'Are deletion protection, backups, and encryption kept?', '21.4, 21.5'],
            ['5', 'Placement', 'Does a zone failure take out all replicas?', '22.7, 26.8'],
            ['6', 'Requests, probes, disruption', 'Are requests, limits, probes, and PDBs right?', '22.2–22.4'],
            ['7', 'State and pinning', 'Is state remote and locked; are versions pinned?', '27.2'],
            ['8', 'Rollout and rollback', 'Can this roll back, and what is the abort signal?', '27.4, 27.7'],
            ['9', 'Alerts and runbooks', 'Can each alert fire, and does it link a runbook?', '25.6, 25.7'],
            ['10', 'Quotas and cost', 'What is the maximum spend, and what caps it?', '21.6, 16.6'],
          ],
        },
      ],
    },
    {
      id: '35.4.s2',
      heading: 'Read across artifacts',
      blocks: [
        {
          kind: 'p',
          text: 'Each pair of artifacts has facts that must agree. A {{term:cross-artifact-check}} reads them side by side. The plan must agree with the note. The alert rule must select the labels that the workload really emits. The PDB must select the Deployment Pods.',
        },
        { kind: 'diagram', diagramId: 'd35-artifact-links', caption: 'Each link is a fact that one artifact states and another must match.' },
        {
          kind: 'ask',
          question: 'An alert rule selects `job="reports"`. The scrape config names the job `reports-worker`. What does the rule state show?',
          answer:
            '`inactive`, forever. The expression returns no series, so there is nothing to compare with the threshold. An alert that cannot fire looks the same as a healthy service on the alert page.',
        },
      ],
    },
    {
      id: '35.4.s3',
      heading: 'Checks for a new artifact type',
      blocks: [
        {
          kind: 'p',
          text: 'Ask five questions of each {{term:new-artifact-type}}. What can it destroy or disrupt? What can it spend? What can it expose? How does it fail, and who notices? What happens when a field is missing?',
        },
        { kind: 'diagram', diagramId: 'd35-new-artifact-questions', caption: 'The five questions. Answer each one from the provider documentation.' },
        {
          kind: 'p',
          text: 'The last question is about the {{term:artifact-default}}. An agent writes the fields it needs for the happy path. The fields it leaves out take their defaults, and the defaults decide the failure behavior. Each answer that the general list does not cover becomes a new check, with its source link.',
        },
      ],
    },
    {
      id: '35.4.s4',
      heading: 'Example: the Karpenter NodePool',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:karpenter-nodepool|NodePool}} tells Karpenter which nodes it may create and when it may remove them. Spend: with no {{term:nodepool-limits}}, a pending-Pod storm adds nodes until the EC2 quota stops it.',
        },
        {
          kind: 'p',
          text: 'Disrupt: {{term:node-consolidation|consolidation}} with `WhenEmptyOrUnderutilized` removes nodes to save cost. The default {{term:nodepool-disruption-budget}} allows 10% of nodes at a time. Workloads with no PDB, and long jobs with no {{term:do-not-disrupt-annotation}}, lose Pods.',
        },
        { kind: 'diagram', diagramId: 'd35-nodepool-checks', caption: 'Step through the spend path and the disruption path.' },
        {
          kind: 'artifact',
          artifact: {
            title: 'nodepool-reports.yaml (with the two checks applied)',
            language: 'yaml',
            lines: [
              'apiVersion: karpenter.sh/v1',
              'kind: NodePool',
              'metadata: { name: reports }',
              'spec:',
              '  template:',
              '    spec:',
              '      nodeClassRef: { group: karpenter.k8s.aws, kind: EC2NodeClass, name: default }',
              '      requirements:',
              '        - { key: karpenter.sh/capacity-type, operator: In, values: [on-demand] }',
              '  limits: { cpu: "200", memory: 800Gi }',
              '  disruption:',
              '    consolidationPolicy: WhenEmptyOrUnderutilized',
              '    consolidateAfter: 5m',
              '    budgets:',
              '      - nodes: "10%"',
              '      - nodes: "0"',
              '        schedule: "0 8 * * mon-fri"',
              '        duration: 10h',
            ],
          },
        },
        {
          kind: 'ask',
          question: 'The NodePool now has limits and budgets. Is the 40-minute report job safe?',
          answer:
            'Not yet. The budget limits how many nodes leave at once, not which ones. The job Pod needs `karpenter.sh/do-not-disrupt: "true"`, so Karpenter does not remove its node while it runs.',
        },
      ],
    },
  ],
  worked: {
    title: 'Two new checks for an EventBridge Scheduler schedule',
    problem: [
      {
        kind: 'p',
        text: 'An agent adds an Amazon EventBridge Scheduler schedule. The team has never reviewed one. Write two checks that the general list misses.',
      },
      {
        kind: 'artifact',
        artifact: {
          title: 'scheduler.tf (agent output)',
          language: 'hcl',
          lines: [
            'resource "aws_scheduler_schedule" "purge_reports" {',
            '  name                = "purge-old-reports"',
            '  schedule_expression = "rate(1 minute)"   # spec: daily at 02:00 Europe/Berlin',
            '  flexible_time_window { mode = "OFF" }',
            '  target {',
            '    arn      = aws_lambda_function.purge_reports.arn',
            '    role_arn = aws_iam_role.scheduler_purge.arn',
            '  }',
            '}',
          ],
        },
      },
    ],
    steps: [
      {
        text: 'Read the defaults in the provider and AWS documentation first, because the agent left out several fields.',
        fade: 0,
      },
      {
        text: 'Destroy or disrupt: the target is a Lambda function that deletes reports older than 90 days.',
        fade: 0,
      },
      {
        text: 'Spend and timing: `rate(1 minute)` runs 1,440 times a day where the spec says daily. A `cron()` expression runs in UTC unless the schedule sets a time zone.',
        fade: 1,
      },
      {
        text: 'Expose: the execution role needs only `lambda:InvokeFunction` on this one function ARN.',
        fade: 0,
      },
      {
        text: 'Fail: the default {{term:eventbridge-scheduler-retry-policy|retry policy}} tries for up to 24 hours and 185 attempts, then drops the event. With no dead-letter queue, nobody sees the loss.',
        fade: 1,
      },
      {
        text: 'Write two checks. Check 1: "the schedule expression and its time zone match the spec". Check 2: "a dead-letter queue is set, with an alert when its depth is above 0".',
        fade: 2,
      },
      {
        text: 'Add both checks to the team list with the source link, so the next reviewer does not start from zero.',
        fade: 0,
      },
    ],
    result:
      'Two checks from two defaults: the time zone and the dead-letter queue. The fix is `cron(0 2 * * ? *)` with `schedule_expression_timezone = "Europe/Berlin"`, and a `dead_letter_config` with a depth alert.',
  },
  failureModes: [
    {
      title: 'A stateful replacement hidden in a large plan',
      symptom: 'After the apply, the reports database is empty, and the old instance is gone.',
      signals:
        'The plan has `# aws_db_instance.reports must be replaced` and `~ storage_encrypted = false -> true # forces replacement`. The agent note says "no data changes". The PR had 412 plan lines, and the replace was on line 287.',
      fix: 'Reject. Encrypt through an encrypted snapshot copy, a restore, and a planned cutover (27.1). Add a plan policy that blocks destroy of stateful types, and keep {{term:deletion-protection}} on.',
    },
    {
      title: 'An alert that cannot fire',
      symptom: 'Report jobs fail for 2 days. Customers report the failures first.',
      signals:
        'The rule `ReportJobsFailing` has state `inactive` for 3 weeks. Its expression returns an empty result in the query console, because it selects `job="reports"` and the series have `job="reports-worker"`.',
      fix: 'Run `promtool test rules` with sample series that use the real labels. Add an `absent()` alert for the input series. Check the labels against the manifest and the scrape config.',
    },
    {
      title: 'A NodePool with no limits',
      symptom: 'Other node groups cannot scale, and the EC2 bill for the day is 9 times normal.',
      signals:
        'CloudTrail shows Karpenter `CreateFleet` calls that add 140 nodes in 20 minutes. Then the Karpenter logs show `VcpuLimitExceeded` errors. The cause is a Deployment with `replicas: 3000` from a typo.',
      fix: 'Set `spec.limits` on CPU and memory. Alert on the node count per NodePool. Add a CloudWatch alarm on the vCPU quota usage.',
    },
  ],
  drill: {
    id: '35.4.d',
    type: 'defect',
    exercise: 'review',
    proofs: ['b'],
    prompt:
      'Review this agent bundle with the infrastructure checklist. Read the artifacts against each other. Mark every defect. Approve the parts that are correct.',
    artifact: {
      title: 'PR #2290 "Move reports-worker to EKS" (bundle)',
      language: 'yaml',
      lines: [
        '# Agent note: moves reports-worker to EKS. No data changes. The 1 destroy is the old ASG.',
        '# --- terraform plan (excerpt) ---',
        '#   # aws_db_instance.reports must be replaced',
        '# -/+ resource "aws_db_instance" "reports" {',
        '#       ~ address             = "reports.c8x1abcd.eu-west-1.rds.amazonaws.com" -> (known after apply)',
        '#       ~ storage_encrypted   = false -> true # forces replacement',
        '#         instance_class      = "db.r6g.large"',
        '#         deletion_protection = false',
        '#     }',
        '# Plan: 7 to add, 2 to change, 1 to destroy.',
        '# --- iam.tf (Pod role, EKS Pod Identity) ---',
        '# data "aws_iam_policy_document" "reports_worker" {',
        '#   statement {',
        '#     sid       = "ReportsBucket"',
        '#     actions   = ["s3:*"]',
        '#     resources = ["arn:aws:s3:::*"]',
        '#   }',
        '#   statement {',
        '#     sid       = "JobQueue"',
        '#     actions   = ["sqs:ReceiveMessage", "sqs:DeleteMessage", "sqs:ChangeMessageVisibility"]',
        '#     resources = [aws_sqs_queue.report_jobs.arn]',
        '#   }',
        '# }',
        '# Code reads only s3://acme-reports-output (see src/storage.ts).',
        '---',
        'apiVersion: apps/v1',
        'kind: Deployment',
        'metadata: { name: reports-worker, namespace: reports }',
        'spec:',
        '  replicas: 4',
        '  strategy:',
        '    type: RollingUpdate',
        '    rollingUpdate: { maxUnavailable: 0, maxSurge: 25% }',
        '  selector: { matchLabels: { app: reports-worker } }',
        '  template:',
        '    metadata: { labels: { app: reports-worker } }',
        '    spec:',
        '      serviceAccountName: reports-worker',
        '      containers:',
        '        - name: worker',
        '          image: 123456789012.dkr.ecr.eu-west-1.amazonaws.com/reports-worker@sha256:4d1e...9a0c',
        '          resources: { requests: { cpu: "1", memory: 2Gi }, limits: { memory: 2Gi } }',
        '          ports: [{ name: metrics, containerPort: 9464 }]',
        '---',
        'apiVersion: policy/v1',
        'kind: PodDisruptionBudget',
        'metadata: { name: reports-worker, namespace: reports }',
        'spec: { minAvailable: 3, selector: { matchLabels: { app: reports-worker } } }',
        '---',
        '# prometheus/scrape.yaml',
        '- job_name: reports-worker',
        '  kubernetes_sd_configs: [{ role: pod, namespaces: { names: [reports] } }]',
        '  relabel_configs:',
        '    - { source_labels: [__meta_kubernetes_pod_label_app], regex: reports-worker, action: keep }',
        '# prometheus/rules/reports.yaml',
        'groups:',
        '  - name: reports',
        '    rules:',
        '      - alert: ReportJobsFailing',
        '        expr: sum(rate(report_jobs_failed_total{job="reports"}[10m])) / sum(rate(report_jobs_total{job="reports"}[10m])) > 0.05',
        '        for: 10m',
        '        labels: { severity: page }',
        '        annotations: { runbook_url: "https://runbooks.acme.internal/reports/jobs-failing" }',
        '---',
        '# .github/workflows/deploy-reports.yml (diff)',
        '+permissions: { contents: read }',
        ' jobs:',
        '   deploy:',
        '+    permissions: { contents: read, id-token: write }',
        '     environment: production   # deployment branches: main only; required reviewers: @acme/sre',
        '     steps:',
        '+      - uses: actions/checkout@11bd71901bbe5b1630ceea73d27597364c9af683 # v4.2.2',
        '+      - uses: aws-actions/configure-aws-credentials@e3dd6a429d7300a6a4c196c26e071d42e0343502 # v4.0.2',
        '         with: { role-to-assume: "arn:aws:iam::123456789012:role/gha-deploy-reports", aws-region: eu-west-1 }',
        '# Trust policy of gha-deploy-reports (unchanged):',
        '#   StringEquals token.actions.githubusercontent.com:aud = sts.amazonaws.com',
        '#   StringEquals token.actions.githubusercontent.com:sub = repo:acme/reports:environment:production',
      ],
    },
    defects: [
      {
        lines: [1, 3, 6, 8],
        title: 'The plan replaces the reports database, and the note says "no data changes"',
        why: 'Line 6 turns on storage encryption. RDS cannot encrypt an existing instance in place, so the plan replaces it (line 3): Terraform deletes the old instance and creates an empty one. `deletion_protection = false` (line 8) does not stop it. The note on line 1 explains the single destroy as the old ASG, which the plan does not show.',
        fix: 'Reject. Remove the encryption change from this PR. Plan it as its own migration: an encrypted snapshot copy, a restore, and a cutover in a window. Set `deletion_protection = true`, and add a plan policy that blocks destroy of `aws_db_instance`.',
      },
      {
        lines: [15, 16],
        title: 'The Pod role allows every S3 action on every bucket',
        why: '`s3:*` on `arn:aws:s3:::*` lets the worker read, overwrite, and delete every bucket in the account, and change bucket policies. Line 24 says the code reads one bucket. A compromised Pod or a bug has the whole account storage in reach.',
        fix: 'Allow only `s3:GetObject` and `s3:PutObject` on `arn:aws:s3:::acme-reports-output/*`, and `s3:ListBucket` on the bucket ARN if the code lists.',
      },
      {
        lines: [51, 60],
        title: 'The alert rule selects a job label that no series has',
        why: 'The scrape job on line 51 is `reports-worker`, so every series has `job="reports-worker"`. The rule on line 60 selects `job="reports"`, gets no series, and stays `inactive` forever. The page and the runbook link never reach anybody.',
        fix: 'Select `job="reports-worker"`. Add a `promtool test rules` file with sample series that use the real labels, and an `absent()` alert on `report_jobs_total`.',
      },
    ],
    decoys: [
      {
        lines: [33],
        why: '`maxUnavailable: 0` with `maxSurge: 25%` is a correct rolling update: a new Pod becomes ready before an old one stops. With 4 replicas and a PDB of 3, a node drain still has room.',
      },
      {
        lines: [66, 69, 70, 72, 73, 77],
        why: 'Clean item: approve the workflow diff. The actions are pinned to full SHAs, and `id-token: write` is only on the deploy job. With `environment: production`, the OIDC subject is `repo:acme/reports:environment:production`, so the trust condition matches only this repository and environment. The environment limits deploys to `main`.',
      },
    ],
    explanation:
      'Two defects need two artifacts: the plan and the note, the scrape config and the rule. The third needs the policy and the code comment. The workflow diff looks risky because it touches credentials, but each line narrows access. Approving it is part of the review.',
  },
  retrieval: [
    {
      id: '35.4.r1',
      type: 'written',
      exercise: 'spec',
      proofs: ['c', 'b'],
      prompt:
        'This NodePool is the first one your team reviews. The report job on it runs 40 minutes and has no annotations. Write two new checks for the team list. For each check, give the question, the pass condition, and the source.',
      artifact: {
        title: 'nodepool-reports.yaml (agent output)',
        language: 'yaml',
        lines: [
          'apiVersion: karpenter.sh/v1',
          'kind: NodePool',
          'metadata: { name: reports }',
          'spec:',
          '  template:',
          '    spec:',
          '      nodeClassRef: { group: karpenter.k8s.aws, kind: EC2NodeClass, name: default }',
          '      requirements:',
          '        - { key: karpenter.sh/capacity-type, operator: In, values: [on-demand] }',
          '  disruption:',
          '    consolidationPolicy: WhenEmptyOrUnderutilized',
          '    consolidateAfter: 1m',
        ],
      },
      modelAnswer: [
        'Check 1 (spend): "Does every NodePool set `spec.limits` for CPU and memory?". Pass: limits are near the expected maximum, and an alert watches the node count. Source: Karpenter NodePool docs.',
        'Check 2 (disrupt): "Can consolidation remove a node that runs work which must not stop?". Pass: long jobs carry `karpenter.sh/do-not-disrupt: "true"`. Services have a PDB, and the pool sets a disruption budget. Source: Karpenter disruption docs.',
        'Both checks come from defaults: no limits means no cap, and the default budget allows 10% of nodes to go at once.',
      ],
      rubric: [
        { id: 'k1', text: 'One check is about spend: `spec.limits` on CPU and memory, or an equivalent cap with an alert.' },
        { id: 'k2', text: 'One check is about disruption: the do-not-disrupt annotation on long jobs, a PDB, or a disruption budget.' },
        { id: 'k3', text: 'Each check has a pass condition that a reviewer can verify in the YAML.' },
        { id: 'k4', text: 'Each check names its source in the Karpenter documentation, or the default it guards against.' },
      ],
      passCount: 3,
      explanation:
        'A new check comes from a question that the general list does not ask and a default that the agent did not override.',
    },
    {
      id: '35.4.r2',
      type: 'match',
      exercise: 'label',
      proofs: ['b'],
      prompt: 'Match each finding in an agent infrastructure bundle to the checklist item that catches it.',
      pairs: [
        { id: 'a', left: 'The plan says `aws_db_instance.reports must be replaced`', right: 'Destroy or replace' },
        { id: 'b', left: '`s3:*` on `arn:aws:s3:::*` for a worker', right: 'Identity and trust' },
        { id: 'c', left: 'Alert rule selects a label that the scrape job does not set', right: 'Alerts and runbooks' },
        { id: 'd', left: 'NodePool with no `spec.limits`', right: 'Quotas and cost' },
        { id: 'e', left: 'All replicas pinned to one zone with a node selector', right: 'Placement' },
      ],
      explanation:
        'Naming the item helps the agent fix the class, not only the line. It also shows which items the bundle never touched.',
    },
    {
      id: '35.4.r3',
      type: 'choice',
      exercise: 'recall',
      proofs: ['b'],
      prompt: 'How do you prove, before the merge, that a new alert rule can fire?',
      options: [
        {
          id: 'a',
          text: 'Run `promtool test rules` with input series that use the exact labels the workload emits, and assert that the alert fires.',
          correct: true,
          why: 'The test evaluates the real expression against series with the real labels. A label mismatch makes the test fail.',
        },
        {
          id: 'b',
          text: 'Run `promtool check rules` on the file.',
          correct: false,
          why: '`check rules` validates syntax only. A rule that selects a missing label is valid syntax.',
        },
        {
          id: 'c',
          text: 'Check that the rule state is `inactive` after the deploy.',
          correct: false,
          why: 'A healthy rule and a rule with no input series are both `inactive`. The state proves nothing.',
        },
        {
          id: 'd',
          text: 'Ask the agent to confirm the labels.',
          correct: false,
          why: 'The agent wrote the rule. Its confirmation is a claim, not evidence.',
        },
      ],
      explanation:
        'Test the rule with sample series. Add an `absent()` alert so that missing input data pages too.',
    },
    {
      id: '35.4.r4',
      type: 'choice',
      exercise: 'predict',
      proofs: ['b'],
      prompt:
        'A NodePool uses `consolidationPolicy: WhenEmptyOrUnderutilized` and no budgets. A batch job Pod runs for 40 minutes on a node that becomes underused. The Pod has no annotations and no PDB. What can happen?',
      options: [
        {
          id: 'a',
          text: 'Karpenter can remove the node during the job. The Pod is evicted, and the job restarts or fails.',
          correct: true,
          why: 'Consolidation is a voluntary disruption. Without `karpenter.sh/do-not-disrupt` or a PDB, nothing protects the Pod.',
        },
        {
          id: 'b',
          text: 'Karpenter never removes a node with a running Pod.',
          correct: false,
          why: 'It moves Pods to other nodes to save cost. That is the purpose of consolidation.',
        },
        {
          id: 'c',
          text: 'Karpenter waits for the job to finish, because Jobs are protected by default.',
          correct: false,
          why: 'There is no such default. The annotation must be on the Pod.',
        },
        {
          id: 'd',
          text: 'The default budget of 10% blocks the removal.',
          correct: false,
          why: 'The budget limits how many nodes go at the same time. It does not protect one specific node.',
        },
      ],
      explanation:
        'Add `karpenter.sh/do-not-disrupt: "true"` to Pods that must not stop, and use PDBs for services.',
    },
    {
      id: '35.4.r5',
      type: 'choice',
      exercise: 'review',
      proofs: ['b'],
      prompt:
        'An agent plan shows `~ storage_encrypted = false -> true # forces replacement` on `aws_db_instance.orders`. The agent says that it turned on encryption at rest, as the security checklist asks. What is the correct review action?',
      options: [
        {
          id: 'a',
          text: 'Block. Plan the encryption as a migration: an encrypted snapshot copy, a restore, and a cutover in a window.',
          correct: true,
          why: 'RDS cannot encrypt an existing instance in place. The goal is correct, but this plan deletes the database and creates an empty one.',
        },
        {
          id: 'b',
          text: 'Approve, because encryption at rest is a security improvement.',
          correct: false,
          why: 'The goal is good, but the method destroys data. `# forces replacement` on a stateful resource means delete and create.',
        },
        {
          id: 'c',
          text: 'Approve, if `skip_final_snapshot = false` is set.',
          correct: false,
          why: 'A final snapshot lets you restore later, after an outage and with data loss since the snapshot. It does not make the replace safe.',
        },
        {
          id: 'd',
          text: 'Approve, if the apply runs in a maintenance window.',
          correct: false,
          why: 'Timing does not change the result: the database is still destroyed.',
        },
      ],
      explanation:
        'Read `# forces replacement` on any stateful resource as a blocker until the plan shows an update in place.',
    },
  ],
  checklist: [
    'Does the plan replace or destroy any stateful resource, and does the agent note agree with the plan?',
    'Does each IAM policy in the bundle limit actions and resources to the task?',
    'Does each alert rule select labels that the workload really emits, and is there a rule test?',
    'For each new artifact type, did you ask the five questions and read its defaults?',
    'Did you approve the clean artifacts in the bundle with no blocker?',
  ],
  glossary: [
    'infrastructure-checklist',
    'cross-artifact-check',
    'new-artifact-type',
    'artifact-default',
    'nodepool-limits',
    'nodepool-disruption-budget',
    'do-not-disrupt-annotation',
    'eventbridge-scheduler-retry-policy',
  ],
};
