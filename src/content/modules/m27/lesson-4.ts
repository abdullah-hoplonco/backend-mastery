import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'healthy-percent',
    term: 'Minimum and maximum healthy percent',
    definition:
      'The two ECS deployment limits. The minimum is the share of tasks that must stay running during a deploy. The maximum is the upper limit of running tasks, so it sets the surge.',
    aws: 'ECS minimumHealthyPercent, maximumPercent',
  },
  {
    id: 'deployment-circuit-breaker',
    term: 'Deployment circuit breaker',
    definition:
      'An ECS feature that stops a deployment when new tasks fail to start or fail health checks. It can roll back to the last completed deployment. It does not see a rise in errors unless you add alarms.',
    aws: 'ECS deployment circuit breaker',
  },
  {
    id: 'blue-green-deploy',
    term: 'Blue/green deploy',
    definition:
      'A deploy that starts a full new fleet (green) next to the current fleet (blue), tests it, and moves all traffic with one switch. Rollback is a switch back while blue still runs.',
    aws: 'ECS blue/green, CodeDeploy blue/green',
    gcp: 'Cloud Run revision traffic split',
    azure: 'App Service deployment slots',
  },
  {
    id: 'preview-environment',
    term: 'Preview environment',
    definition:
      'A private entry point to the new version before it gets user traffic, such as a test listener or a test host name. It must not be open to the internet with no authentication.',
  },
  {
    id: 'canary-deploy',
    term: 'Canary deploy',
    definition:
      'A deploy that sends a small share of real traffic to the new version and compares it with the old version at the same time. The share increases in steps.',
    aws: 'CodeDeploy canary, ECS canary, ALB weighted target groups',
    gcp: 'Cloud Deploy canary',
    azure: 'Container Apps revision traffic split',
  },
  {
    id: 'traffic-router',
    term: 'Traffic router',
    definition:
      'The component that sends an exact share of requests to each version, such as a load balancer with weights or a service mesh. With no router, the share follows the Pod count.',
  },
  {
    id: 'weighted-target-group',
    term: 'Weighted target group',
    definition:
      'An ALB listener rule that forwards to up to 5 target groups with weights from 0 to 999. A weight change takes effect in seconds, with no DNS cache.',
    aws: 'ALB weighted forward action',
    gcp: 'URL map weighted backend services',
    azure: 'Application Gateway or Front Door weighted backends',
  },
  {
    id: 'baseline-comparison',
    term: 'Baseline comparison',
    definition:
      'An analysis that compares the canary with the stable version over the same time window. Both see the same traffic mix, so a difference comes from the release.',
  },
  {
    id: 'abort-criteria',
    term: 'Abort criteria',
    definition:
      'The conditions that stop a rollout. They need a minimum request count. Then they set thresholds on the canary error ratio, latency, budget burn, and one business signal, each compared with stable.',
  },
  {
    id: 'rollback-trigger',
    term: 'Rollback trigger',
    definition:
      'The automatic action when abort criteria are met: set the canary weight to 0, then scale the canary down. It acts with no person in the loop.',
  },
  {
    id: 'minimum-sample',
    term: 'Minimum sample',
    definition:
      'The number of requests a canary step must serve before its result counts. A step that ends on time with too few requests proves nothing.',
  },
  {
    id: 'analysis-run',
    term: 'Analysis run',
    definition:
      'An Argo Rollouts object that runs the queries of an AnalysisTemplate at an interval. It marks the rollout as failed when the failure limit is reached.',
  },
  {
    id: 'business-guardrail',
    term: 'Business guardrail',
    definition:
      'A business signal in the abort criteria, such as checkout success or payment authorizations per minute. It finds defects that return 200 with a wrong result.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd27-4-rolling',
    title: 'Rolling deploy: users reach both versions',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'users', kind: 'client', label: 'users', col: 0, row: 0 },
      { id: 'lb', kind: 'balancer', label: 'Service / ALB', col: 1, row: 0 },
      { id: 'v1', kind: 'service', label: 'v1 tasks', sub: '8 → 6 → 4', col: 2, row: 0 },
      { id: 'v2', kind: 'service', label: 'v2 tasks', sub: '0 → 2 → 4', col: 2, row: 1 },
      { id: 'nt', kind: 'note', label: 'both versions', sub: 'from batch 1', col: 1, row: 1 },
    ],
    edges: [
      { id: 'e0', from: 'users', to: 'lb', kind: 'sync' },
      { id: 'e1', from: 'lb', to: 'v1', kind: 'sync' },
      { id: 'e2', from: 'lb', to: 'v2', kind: 'sync' },
    ],
    steps: [
      {
        caption: 'Before the deploy, all 8 tasks run v1.',
        active: ['users', 'lb', 'v1', 'e0', 'e1'],
      },
      {
        caption: 'Batch 1 replaces 2 tasks. About 25% of requests from any user can now reach v2.',
        active: ['lb', 'v2', 'nt', 'e2'],
        packet: 'e2',
      },
      {
        caption: 'A bad v2 found at batch 2 needs another full rolling deploy back to v1. That can take as long as the deploy itself.',
        active: ['v2', 'v1'],
        failed: ['v2'],
      },
    ],
  },
  {
    id: 'd27-4-blue-green',
    title: 'Blue/green: two fleets, one database',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'lb', kind: 'balancer', label: 'ALB listener', sub: 'weights', col: 1, row: 0 },
      { id: 'test', kind: 'client', label: 'test listener', sub: 'private only', col: 2, row: 0 },
      { id: 'blue', kind: 'service', label: 'blue v1', sub: '40 tasks', col: 0, row: 1 },
      { id: 'green', kind: 'service', label: 'green v2', sub: '40 tasks', col: 2, row: 1 },
      { id: 'db', kind: 'datastore', label: 'orders DB', sub: 'one schema', col: 1, row: 2 },
    ],
    edges: [
      { id: 'e1', from: 'lb', to: 'blue', kind: 'sync', label: 'weight 100' },
      { id: 'e2', from: 'lb', to: 'green', kind: 'sync', label: 'weight 0' },
      { id: 'e3', from: 'test', to: 'green', kind: 'sync', label: 'tests' },
      { id: 'e4', from: 'blue', to: 'db', kind: 'sync' },
      { id: 'e5', from: 'green', to: 'db', kind: 'sync' },
    ],
    steps: [
      {
        caption: 'Green starts next to blue with full capacity. Tests reach green through a private test listener.',
        active: ['test', 'green', 'e3'],
        packet: 'e3',
      },
      {
        caption: 'The switch sets the weights to 0 for blue and 100 for green. All new requests go to green within seconds.',
        active: ['lb', 'green', 'e2'],
        packet: 'e2',
      },
      {
        caption: 'Blue keeps running during the bake. A rollback is one switch back.',
        active: ['lb', 'blue', 'e1'],
      },
      {
        caption: 'Both fleets use one database. The schema must work with v1 and v2 for the whole window (23.4).',
        active: ['blue', 'green', 'db', 'e4', 'e5'],
      },
    ],
  },
  {
    id: 'd27-4-canary',
    title: 'Canary with a traffic router and analysis',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'lb', kind: 'balancer', label: 'traffic router', sub: 'ALB weights', col: 1, row: 0 },
      { id: 'stable', kind: 'service', label: 'stable v1', sub: 'weight 95', col: 0, row: 1 },
      { id: 'canary', kind: 'service', label: 'canary v2', sub: 'weight 5', col: 2, row: 1 },
      { id: 'an', kind: 'process', label: 'analysis', sub: 'canary vs stable', col: 1, row: 2 },
    ],
    edges: [
      { id: 'e1', from: 'lb', to: 'stable', kind: 'sync', label: '95%' },
      { id: 'e2', from: 'lb', to: 'canary', kind: 'sync', label: '5%' },
      { id: 'e3', from: 'stable', to: 'an', kind: 'async', label: 'metrics' },
      { id: 'e4', from: 'canary', to: 'an', kind: 'async', label: 'metrics' },
      { id: 'e5', from: 'an', to: 'lb', kind: 'sync', label: 'abort: 0' },
    ],
    steps: [
      {
        caption: 'The router sends exactly 5% of requests to the canary, whatever the Pod count.',
        active: ['lb', 'stable', 'canary', 'e1', 'e2'],
        packet: 'e2',
      },
      {
        caption: 'The analysis reads the metrics of each version separately, over the same window.',
        active: ['stable', 'canary', 'an', 'e3', 'e4'],
        packet: 'e4',
      },
      {
        caption: 'When the canary is worse than stable by the set margin, the analysis sets the canary weight to 0 with no person.',
        active: ['an', 'lb', 'canary', 'e5'],
        failed: ['canary'],
        packet: 'e5',
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '27.4',
  title: 'Deploy strategies: rolling, blue/green, canary',
  minutes: 25,
  objectives: [
    'Select rolling, blue/green, or canary for two risk profiles, and set canary abort criteria and a rollback trigger.',
    'Estimate the time a canary needs to collect enough requests, and the monthly cost of a blue/green standby fleet.',
    'Predict the traffic share of a canary that has no traffic router.',
  ],
  pretest: [
    {
      id: '27.4.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'An Argo Rollouts canary has 4 replicas, no `trafficRouting`, and a first step `setWeight: 10`. About what share of requests reaches the canary?',
      options: [
        {
          id: 'a',
          text: 'About 20% to 25%: 1 canary Pod next to 3 or 4 stable Pods.',
          correct: true,
          why: 'With no router, Argo Rollouts sets the weight by Pod count. For a weight from 1 to 99, it keeps at least 1 canary Pod. The Service spreads requests across all ready Pods.',
        },
        {
          id: 'b',
          text: 'About 10%, as the step says.',
          correct: false,
          why: 'An exact 10% needs a traffic router, such as an ALB or a service mesh. A Service cannot split requests by weight.',
        },
        {
          id: 'c',
          text: '0% until the canary passes analysis.',
          correct: false,
          why: 'The canary Pod joins the Service as soon as it is ready. It serves real requests during the step.',
        },
      ],
      explanation:
        'Without a router, the smallest canary share is one Pod divided by all Pods. The exact count depends on `maxSurge`. Check the replica count before you trust a weight.',
    },
    {
      id: '27.4.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A canary gets 5% of requests. Its error ratio is 6%. The stable version has 0.3%. The analysis query divides errors by requests over all Pods, with an abort threshold of 1%. What does the analysis report?',
      options: [
        {
          id: 'a',
          text: 'About 0.6%, so the canary passes.',
          correct: true,
          why: '0.05 × 6% + 0.95 × 0.3% ≈ 0.59%. The stable traffic dilutes the canary errors below the threshold.',
        },
        {
          id: 'b',
          text: '6%, so the canary aborts.',
          correct: false,
          why: 'Only a query filtered to the canary version shows 6%. This query mixes both versions.',
        },
        {
          id: 'c',
          text: 'About 3%, the average of the two versions.',
          correct: false,
          why: 'An aggregate ratio weights each version by its traffic, not equally. The canary has only 5% of the requests.',
        },
      ],
      explanation:
        'An aggregate over all Pods hides a small canary. Compare the canary with stable, with a version label in the query.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: '`checkout-api` serves 600 requests/s at peak and 60 requests/s at night. A release with a defect in the payment path starts at 02:00. The plan is a canary at 5% with a 10-minute pause, then 100%.',
    },
    {
      kind: 'p',
      text: 'At night, the canary gets 3 requests/s. In 10 minutes it serves about 1,800 requests with 9 errors, a ratio of 0.5%. The abort check at 1% passes. At 09:00, 2.1% of payment requests fail on all Pods.',
    },
    {
      kind: 'p',
      text: 'After the incident, an agent proposes blue/green for the same service "for instant rollback". The proposal keeps a full green fleet of 40 tasks running at all times.',
    },
  ],
  segments: [
    {
      id: '27.4.s1',
      heading: 'Rolling',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:rolling-update|rolling deploy}} replaces instances in batches (22.4). In ECS, the {{term:healthy-percent|minimum and maximum healthy percent}} set the batch size. Cost is low, because only a small surge of extra capacity runs.',
        },
        { kind: 'diagram', diagramId: 'd27-4-rolling', caption: 'Step through a rolling deploy and its rollback.' },
        {
          kind: 'p',
          text: 'Every user can reach the new version from the first batch. A rollback is another full rolling deploy. The ECS {{term:deployment-circuit-breaker|deployment circuit breaker}} with `rollback = true` stops a deploy when tasks fail to start, but it does not see a rise in errors.',
        },
        {
          kind: 'artifact',
          artifact: {
            title: 'aws_ecs_service (excerpt)',
            language: 'hcl',
            lines: [
              'deployment_circuit_breaker {',
              '  enable   = true',
              '  rollback = true # acts on failed task starts and health checks',
              '}',
              'alarms {',
              '  alarm_names = ["checkout-api-5xx-ratio", "checkout-api-p99"]',
              '  enable      = true',
              '  rollback    = true # acts on error and latency alarms',
              '}',
            ],
          },
        },
      ],
    },
    {
      id: '27.4.s2',
      heading: 'Blue/green',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:blue-green-deploy|blue/green deploy}} starts a full new fleet next to the current one. Tests reach green through a {{term:preview-environment|preview environment}}. Then a load balancer switch moves all traffic.',
        },
        { kind: 'diagram', diagramId: 'd27-4-blue-green', caption: 'Step through test, switch, bake, and the shared database.' },
        {
          kind: 'p',
          text: 'Rollback is one switch back while blue still runs. The cost is two fleets during the window. Use {{term:weighted-target-group|weighted target groups}} for the switch, not DNS, because resolvers cache records (03.5).',
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'A preview listener or Ingress that is open to the internet exposes untested code, and often debug endpoints, to everyone. Keep the preview path internal, or put authentication in front of it.',
        },
      ],
    },
    {
      id: '27.4.s3',
      heading: 'Canary',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:canary-deploy|canary deploy}} sends a small share of real traffic to the new version and compares the two versions. A {{term:traffic-router|traffic router}} gives an exact weight: an ALB weighted target group, a service mesh, or CodeDeploy traffic shifting.',
        },
        { kind: 'diagram', diagramId: 'd27-4-canary', caption: 'Step through the canary split, the analysis, and the abort.' },
        {
          kind: 'p',
          text: 'With no router, Argo Rollouts sets the weight by Pod count, and it keeps at least 1 canary Pod. With 4 replicas, `setWeight: 10` gives 1 canary Pod and 20% to 25% of requests. A canary also needs a {{term:minimum-sample|minimum sample}} of requests. Measure each step in requests, not only in minutes.',
        },
        {
          kind: 'ask',
          question: 'The night canary served 1,800 requests with 9 errors. The defect fails 2.1% of payment requests, and payments are 10% of traffic. Why did the check pass?',
          answer:
            'The normal baseline gives about 1,800 × 0.3% ≈ 5 errors. The defect adds about 1,800 × 0.1 × 0.021 ≈ 4. A ratio of 0.5% from 9 errors is inside normal noise. The step needed many more requests, or a check on the payment path.',
        },
      ],
    },
    {
      id: '27.4.s4',
      heading: 'Abort criteria and the rollback trigger',
      blocks: [
        {
          kind: 'p',
          text: 'Use a {{term:baseline-comparison|baseline comparison}}: the canary and stable over the same window, with the version label in the query. An {{term:analysis-run|analysis run}} evaluates the {{term:abort-criteria|abort criteria}} at an interval.',
        },
        {
          kind: 'table',
          head: ['Signal', 'Query scope', 'Minimum sample', 'Abort when', 'Action'],
          rows: [
            ['5xx ratio', 'canary vs stable, same window', '3,000 canary requests', 'canary > stable + 0.5 points', 'weight 0, scale down'],
            ['p99 latency', 'canary vs stable', '3,000 canary requests', 'canary > 1.3 × stable', 'weight 0, scale down'],
            ['Error-budget burn', 'canary only', '10 minutes', 'burn rate > 14.4 (26.2)', 'weight 0, page on-call'],
            ['{{term:business-guardrail|Business guardrail}}', 'checkout success, canary vs stable', '500 checkouts', 'canary < stable − 1 point', 'weight 0, page on-call'],
          ],
        },
        {
          kind: 'p',
          text: 'The {{term:rollback-trigger|rollback trigger}} must act with no person: weight to 0, then scale down. A page to the on-call engineer comes after the abort, not instead of it.',
        },
      ],
    },
    {
      id: '27.4.s5',
      heading: 'What a strategy cannot see',
      blocks: [
        {
          kind: 'p',
          text: 'All three strategies run two versions at the same time. Data and messages must work with both versions (27.7).',
        },
        {
          kind: 'table',
          head: ['Change type', 'Rolling', 'Blue/green', 'Canary', 'What protects it'],
          rows: [
            ['Stateless code path', 'Late detection', 'Fast switch back', 'Early detection', 'Canary with analysis'],
            ['Queue consumer', 'All consumers change', 'Green may not consume', 'No share of messages', 'A consumer canary on a share of partitions'],
            ['Schema migration', 'Not covered', 'Not covered', 'Not covered', 'Expand and contract (23.4)'],
            ['Rare path, such as monthly billing', 'Not covered', 'Not covered', 'No requests in the step', 'A synthetic test or a flag'],
          ],
        },
      ],
    },
  ],
  worked: {
    title: 'Select a strategy for two services, with the sample and the cost',
    problem: [
      {
        kind: 'p',
        text: 'Profile A: `checkout-api`, 600 requests/s at peak, stateless, high revenue impact. Profile B: `ledger-export`, low traffic, a runtime upgrade that must roll back in seconds. It runs 40 Fargate tasks of 1 vCPU and 2 GB. Select a strategy for each and state the numbers.',
      },
    ],
    steps: [
      {
        text: 'Profile A: high traffic and high impact. Select a canary with a traffic router, so the share is exact and the analysis has enough requests.',
        fade: 0,
      },
      {
        text: 'Canary sample: to tell 1% from a 0.3% baseline, require 3,000 canary requests per step. At 5% of 600 requests/s = 30 requests/s, that is 100 s. At night, 3 requests/s needs 1,000 s ≈ 17 min, so the step waits for the count.',
        fade: 1,
      },
      {
        text: 'Profile B: low traffic, so a canary collects too few requests. The rollback must take seconds. Select blue/green with weighted target groups.',
        fade: 0,
      },
      {
        text: 'Blue/green cost on Fargate (us-east-1): 40 × (1 × $0.04048 + 2 × $0.004445) ≈ $1.97 per hour. A 1-hour window, 10 deploys a day: about $590 per month. A standby fleet all month: about $1,440 per month.',
        fade: 1,
      },
      {
        text: 'Abort rule for profile A: wait for 3,000 canary requests. Abort if the canary 5xx ratio is above stable + 0.5 points, or p99 is above 1.3 × stable. Action: weight 0.',
        fade: 2,
      },
      {
        text: 'Decision note: reject rolling for A (all users exposed, slow rollback). Reject a permanent green fleet for B (about $850 more per month than per-deploy windows, for the same rollback speed during the window).',
        fade: 0,
      },
    ],
    result:
      'Canary with a router and a request-count gate for `checkout-api`. Blue/green with a 1-hour window per deploy for `ledger-export`. The agent proposal of a permanent green fleet is rejected on cost.',
  },
  failureModes: [
    {
      title: 'Canary diluted by the aggregate',
      symptom: 'A bad release passes the canary and reaches 100% of users.',
      signals:
        'The analysis query has no `version` or `rollouts_pod_template_hash` label. A per-Pod panel shows the canary Pods at 6% errors, while the analysis value is 0.6%.',
      fix: 'Query the canary and the stable version separately, and compare them with a margin.',
    },
    {
      title: 'Too few requests to judge',
      symptom: 'A canary passes at night. The error ratio jumps after full rollout at peak traffic.',
      signals:
        'The canary step passed with fewer than 2,000 requests. The analysis log shows `Successful` after the fixed duration, with no request count.',
      fix: 'Set a minimum request count per step, and hold the step until it is reached. Avoid night releases with time-only steps.',
    },
    {
      title: 'Rollback that is not fast',
      symptom: 'A rolling deploy at 40% shows errors. The rollback takes 18 minutes.',
      signals:
        'ECS service events show no `deployment circuit breaker` action, because the tasks started and passed health checks. The rollback runs as a new rolling deployment.',
      fix: 'Add alarm-based rollback to the deployment. Use canary or blue/green for high-risk changes.',
    },
  ],
  drill: {
    id: '27.4.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt:
      'An agent wrote the canary rollout for `checkout-api` and a preview entry point for the QA team. Mark each line that lets a bad release reach users, or that exposes the service.',
    artifact: {
      title: 'k8s/checkout-api/rollout.yaml',
      language: 'yaml',
      lines: [
        'apiVersion: argoproj.io/v1alpha1',
        'kind: Rollout',
        'metadata:',
        '  name: checkout-api',
        'spec:',
        '  replicas: 4',
        '  selector:',
        '    matchLabels: { app: checkout-api }',
        '  template:',
        '    metadata:',
        '      labels: { app: checkout-api }',
        '    spec:',
        '      containers:',
        '        - name: app',
        '          image: 222233334444.dkr.ecr.us-east-1.amazonaws.com/checkout-api@sha256:3b7e0c4f...',
        '          env:',
        '            - { name: DEBUG_ENDPOINTS, value: "true" } # QA uses /debug on the preview host',
        '  strategy:',
        '    canary:',
        '      canaryService: checkout-api-canary',
        '      stableService: checkout-api-stable',
        '      analysis:',
        '        templates: [{ templateName: error-ratio }]',
        '        startingStep: 1',
        '      steps:',
        '        - setWeight: 10 # 10% of checkout requests',
        '        - pause: {}',
        '        - setWeight: 50',
        '        - pause: { duration: 10m }',
        '---',
        'apiVersion: argoproj.io/v1alpha1',
        'kind: AnalysisTemplate',
        'metadata:',
        '  name: error-ratio',
        'spec:',
        '  metrics:',
        '    - name: error-ratio',
        '      interval: 1m',
        '      failureLimit: 2',
        '      successCondition: result[0] < 0.01',
        '      provider:',
        '        prometheus:',
        '          address: http://prometheus.monitoring:9090',
        '          query: |',
        '            sum(rate(http_requests_total{service="checkout-api",code=~"5.."}[5m]))',
        '            /',
        '            sum(rate(http_requests_total{service="checkout-api"}[5m]))',
        '---',
        'apiVersion: networking.k8s.io/v1',
        'kind: Ingress',
        'metadata:',
        '  name: checkout-api-preview',
        '  annotations:',
        '    alb.ingress.kubernetes.io/scheme: internet-facing',
        '    alb.ingress.kubernetes.io/target-type: ip',
        'spec:',
        '  ingressClassName: alb',
        '  rules:',
        '    - host: preview.checkout.acme.example',
        '      http:',
        '        paths:',
        '          - path: /',
        '            pathType: Prefix',
        '            backend: { service: { name: checkout-api-canary, port: { number: 80 } } }',
      ],
    },
    defects: [
      {
        lines: [45, 47],
        title: 'The analysis divides errors by requests for the whole service, with no version label',
        why: 'The stable Pods dilute the canary errors. A canary at 3% errors, 10 times stable, still reads under 1% at a 20% to 25% share.',
        fix: 'Pass the canary hash as an argument with `valueFrom: { podTemplateHashValue: Latest }`. Filter on `rollouts_pod_template_hash`, and compare with a stable query.',
      },
      {
        lines: [6, 26],
        title: 'With no trafficRouting and 4 replicas, setWeight 10 sends 20% to 25% of requests',
        why: 'Without a router, the weight follows the Pod count, and the canary gets at least 1 Pod. The comment promises 10%, but the first step exposes a fifth to a quarter of all users.',
        fix: 'Add `trafficRouting` with the ALB or a mesh, or raise the replica count so that one Pod is close to the planned share.',
      },
      {
        lines: [17, 54],
        title: 'The preview host is internet-facing, with no authentication, and the release turns on debug endpoints',
        why: 'Anyone on the internet can reach the untested canary and its `/debug` routes. The environment variable is in the Pod template, so it stays on after promotion.',
        fix: 'Use `scheme: internal` or put authentication in front of the preview host. Turn on debug endpoints only in non-production environments.',
      },
    ],
    decoys: [
      {
        lines: [27],
        why: 'An empty `pause: {}` waits until a person promotes the rollout. It is a deliberate gate, not a missing duration.',
      },
    ],
    explanation:
      'The share defect and the query defect interact. The canary gets more users than planned, and the analysis cannot see its errors. The preview Ingress is a separate exposure of the same untested build.',
  },
  retrieval: [
    {
      id: '27.4.r1',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c'],
      prompt:
        'Select the strategies for two services. `checkout-api`: 600 requests/s at peak, stateless, high revenue impact. `ledger-export`: 2 requests/s, a runtime upgrade from Node.js 20 to 22, rollback must take seconds. Write your reason before you check.',
      options: [
        {
          id: 'a',
          text: 'Canary with a traffic router for `checkout-api`. Blue/green with weighted target groups for `ledger-export`.',
          correct: true,
          why: 'High traffic gives the canary a fast, exact sample. Low traffic gives a canary almost no requests, and blue/green gives a rollback in seconds while blue runs.',
        },
        {
          id: 'b',
          text: 'Blue/green for both services.',
          correct: false,
          why: 'This works, but `checkout-api` moves 100% of users at once. A canary limits the blast radius to a small share and costs no second fleet.',
        },
        {
          id: 'c',
          text: 'Rolling with the circuit breaker for both services.',
          correct: false,
          why: 'The circuit breaker sees failed starts, not wrong results or errors from running tasks. A rollback is another full rolling deploy, so it is not fast.',
        },
        {
          id: 'd',
          text: 'Canary for both services, with a 10-minute pause per step.',
          correct: false,
          why: 'At 2 requests/s, a 5% canary gets about 60 requests in 10 minutes. The analysis cannot tell a bad release from a good one.',
        },
      ],
      justify: true,
      explanation:
        'Match the strategy to the traffic and the risk. Canary needs traffic. Blue/green buys rollback speed with a second fleet. Rolling is for low-risk changes.',
    },
    {
      id: '27.4.r2',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'A canary step needs 3,000 canary requests. At night the service gets 80 requests/s, and the canary weight is 5%. Estimate the minutes the step must wait.',
      unit: 'min',
      answer: 12.5,
      tolerance: { kind: 'ratio', factor: 2 },
      steps: [
        'Canary rate: 80 × 0.05 = 4 requests/s.',
        'Time: 3,000 / 4 = 750 s.',
        '750 s / 60 ≈ 12.5 minutes.',
      ],
      explanation:
        'The same step at a peak of 600 requests/s needs only 100 s. Gate the step on the request count, so night releases wait longer instead of passing with no evidence.',
    },
    {
      id: '27.4.r3',
      type: 'drill',
      exercise: 'drill',
      proofs: ['e', 'a'],
      prompt:
        'Failure drill. A `checkout-api` canary started at 02:00 at a 5% weight through the ALB. The rollout is in its first pause. Decide what is happening and what to do.',
      steps: [
        {
          id: 's1',
          situation: [
            {
              kind: 'metric',
              chart: {
                title: '5xx ratio, checkout-api',
                unit: '%',
                x: ['01:58', '02:00', '02:02', '02:04', '02:06', '02:08'],
                series: [
                  { label: 'all Pods (analysis query)', points: [0.3, 0.31, 0.58, 0.58, 0.61, 0.59] },
                  { label: 'version=stable', points: [0.3, 0.31, 0.29, 0.3, 0.31, 0.3] },
                  { label: 'version=canary', points: [null, 0.4, 6.1, 5.8, 6.3, 6] },
                ],
                threshold: { value: 1, label: 'analysis threshold' },
              },
            },
            {
              kind: 'artifact',
              artifact: {
                title: 'kubectl argo rollouts get rollout checkout-api (excerpt)',
                language: 'log',
                lines: [
                  'Status:          Paused',
                  'Message:         CanaryPauseStep',
                  'Strategy:        Canary',
                  '  Step:          1/4',
                  '  SetWeight:     5',
                  '  ActualWeight:  5',
                  '  AnalysisRun error-ratio-7c9d4-1  Running  ✔ 6  ✖ 0',
                ],
              },
            },
          ],
          prompt: 'What does the evidence show?',
          options: [
            {
              id: 'a',
              text: 'The canary is bad. Its 5xx ratio is about 20 times stable, and the aggregate query hides it below the threshold.',
              correct: true,
              why: 'The per-version lines separate the release from the baseline. The aggregate rose only by the canary share: 0.05 × 6% ≈ 0.3 points.',
            },
            {
              id: 'b',
              text: 'The canary is healthy, because the analysis run has 6 successes and 0 failures.',
              correct: false,
              why: 'The analysis measures the wrong thing. Its success says only that the diluted ratio is under 1%.',
            },
            {
              id: 'c',
              text: 'A dependency failed at 02:02 for all Pods.',
              correct: false,
              why: 'A dependency failure would raise the stable line too. Stable is flat at 0.3%.',
            },
          ],
        },
        {
          id: 's2',
          situation: [
            {
              kind: 'p',
              text: 'The canary serves about 3 requests/s. Payment errors appear in the canary logs with `PaymentIntentStateError`. The on-call engineer must act now.',
            },
          ],
          prompt: 'What do you do first?',
          options: [
            {
              id: 'a',
              text: 'Abort the rollout: `kubectl argo rollouts abort checkout-api`. The canary weight goes to 0, and stable takes all traffic.',
              correct: true,
              why: 'This stops the user impact in seconds and is fully reversible. The analysis defect is fixed after the impact stops.',
            },
            {
              id: 'b',
              text: 'Restart the canary Pods so that they reconnect to the payment provider.',
              correct: false,
              why: 'The new Pods run the same code and fail the same way. The restart adds cold starts and keeps the canary in traffic.',
            },
            {
              id: 'c',
              text: 'Wait for the 10-minute step to end, to get a larger sample.',
              correct: false,
              why: 'The evidence is already clear, and each minute fails more payments. A sample rule protects against false aborts, not against clear failures.',
            },
            {
              id: 'd',
              text: 'Scale the canary up to 4 Pods to spread the load.',
              correct: false,
              why: 'The errors come from the code, not from load. More canary Pods send more users to the bad version.',
            },
          ],
        },
        {
          id: 's3',
          situation: [
            {
              kind: 'artifact',
              artifact: {
                title: 'AnalysisTemplate error-ratio (query)',
                language: 'promql',
                lines: [
                  'sum(rate(http_requests_total{service="checkout-api",code=~"5.."}[5m]))',
                  '/',
                  'sum(rate(http_requests_total{service="checkout-api"}[5m]))',
                ],
              },
            },
          ],
          prompt: 'Which change to the analysis prevents the next miss?',
          options: [
            {
              id: 'a',
              text: 'Filter the query on the canary `rollouts_pod_template_hash`, compare it with a stable query, and require a minimum request count.',
              correct: true,
              why: 'A per-version comparison removes the dilution. The request count stops a pass with no evidence at night.',
            },
            {
              id: 'b',
              text: 'Lower the threshold to 0.5%.',
              correct: false,
              why: 'The query still mixes versions. A threshold close to the normal ratio causes false aborts on noise, and a smaller canary still hides.',
            },
            {
              id: 'c',
              text: 'Make the pause 30 minutes.',
              correct: false,
              why: 'More time does not fix a query that cannot see the canary. It only delays the same wrong result.',
            },
          ],
        },
      ],
      debrief: [
        'The per-version panel found the bad canary. The aggregate query was the reason the analysis passed.',
        'The first action was the abort, a reversible mitigation that takes seconds.',
        'The fix after the incident is a baseline comparison with a version label and a minimum sample.',
      ],
      explanation:
        'A canary is only as good as its analysis. Compare canary with stable, per version, with enough requests.',
    },
    {
      id: '27.4.r4',
      type: 'written',
      exercise: 'spec',
      proofs: ['c'],
      prompt:
        'Write the abort criteria and the rollback trigger for the `checkout-api` canary. Stable has a 0.3% 5xx ratio and a p99 of 180 ms. Peak is 600 requests/s.',
      modelAnswer: [
        'Scope: every query filters on the canary or the stable Pod template hash, over the same 5-minute window.',
        'Minimum sample: 3,000 canary requests before any pass. The step holds until the count is reached.',
        'Abort if the canary 5xx ratio is above stable + 0.5 points, or the canary p99 is above 1.3 × stable (about 235 ms).',
        'Abort if canary checkout success is more than 1 point below stable.',
        'Trigger: the analysis sets the weight to 0 and scales the canary down with no person, then pages the on-call engineer.',
        'Acceptance check: a test release that returns 500 on 5% of requests aborts at the first step.',
      ],
      rubric: [
        { id: 'r1', text: 'Each signal compares canary with stable, with a version or hash filter.' },
        { id: 'r2', text: 'A minimum request count gates the result.' },
        { id: 'r3', text: 'Thresholds with numbers for errors and latency.' },
        { id: 'r4', text: 'One business guardrail, such as checkout success.' },
        { id: 'r5', text: 'The trigger acts with no person: weight 0, then scale down.' },
      ],
      passCount: 4,
      explanation:
        'Abort criteria are a contract with the rollout tool. Each line must be a query and a number that the tool can evaluate with no person.',
    },
    {
      id: '27.4.r5',
      type: 'choice',
      exercise: 'recall',
      proofs: ['a'],
      prompt:
        'An ECS service uses a rolling deploy with `deployment_circuit_breaker { enable = true, rollback = true }` and no `alarms` block. A release returns 500 on 8% of requests. The tasks start and pass the `/health` check. What happens?',
      options: [
        {
          id: 'a',
          text: 'The deploy completes at 100%. The circuit breaker never acts.',
          correct: true,
          why: 'The circuit breaker counts tasks that fail to start or fail health checks. A task that serves errors but passes `/health` looks healthy to it.',
        },
        {
          id: 'b',
          text: 'The circuit breaker sees the 500s and rolls back.',
          correct: false,
          why: 'It does not read the request metrics. Only CloudWatch alarms in the `alarms` block can roll back on errors.',
        },
        {
          id: 'c',
          text: 'The deploy stops at the first batch and waits for a person.',
          correct: false,
          why: 'An ECS rolling deploy has no pause step. It continues while new tasks are healthy.',
        },
      ],
      explanation:
        'Check what triggers the automatic rollback. Failed starts are only one failure. Add alarms on the error ratio and latency.',
    },
  ],
  checklist: [
    'The strategy matches the risk: canary for high traffic and high impact, blue/green for fast full rollback, rolling for low risk.',
    'The abort check compares canary with stable, with a version label and a minimum request count.',
    'A rollback trigger acts with no person, and it covers errors and latency, not only failed starts.',
    'The canary weight comes from a traffic router, or the Pod count gives the share that the plan states.',
    'Any preview path is internal or authenticated, and both versions can read and write the shared data during the overlap.',
  ],
  glossary: [
    'healthy-percent',
    'deployment-circuit-breaker',
    'blue-green-deploy',
    'preview-environment',
    'canary-deploy',
    'traffic-router',
    'weighted-target-group',
    'baseline-comparison',
    'abort-criteria',
    'rollback-trigger',
    'minimum-sample',
    'analysis-run',
    'business-guardrail',
  ],
};
