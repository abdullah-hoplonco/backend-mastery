import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'production-readiness-review',
    term: 'Production readiness review (PRR)',
    definition:
      'A review before a service takes production traffic, or before a new team takes its pager. It checks operations with evidence: ownership, alerts, capacity, quotas, rollback, data recovery, security, and cost. It does not judge design alternatives.',
    aws: 'AWS Well-Architected Tool (custom lenses), AWS Resilience Hub',
    gcp: 'Google Cloud Well-Architected Framework',
    azure: 'Azure Well-Architected Review',
  },
  {
    id: 'readiness-checklist',
    term: 'Readiness checklist',
    definition:
      'The list of PRR items, grouped by area. Each item names the evidence that proves it and the limit that the evidence must meet.',
  },
  {
    id: 'readiness-level',
    term: 'Readiness level (evidence)',
    definition:
      'How far a PRR item got. Level 1: a claim in a report. Level 2: the artifact exists. Level 3: it ran. Level 4: the result meets the limit. An item passes only at level 4.',
  },
  {
    id: 'launch-blocker',
    term: 'Launch blocker',
    definition:
      'A gap that can cause user harm, data loss, or a security exposure that the team cannot detect or undo. Examples: no rollback, no page, an untested restore, a public data path.',
  },
  {
    id: 'launch-condition',
    term: 'Launch condition',
    definition:
      'A gap that the team accepts for a limited time, with a limit on exposure. Example: "launch to 5% with a flag; the dashboard by day 7". Each condition needs a written risk acceptance.',
  },
  {
    id: 'go-with-conditions',
    term: 'Go with conditions',
    definition:
      'A launch decision that allows production traffic inside stated limits, such as a traffic share or a date, until named conditions have level-4 evidence.',
  },
  {
    id: 'launch-headroom',
    term: 'Headroom (launch)',
    definition:
      'Tested capacity at the SLO, with the replica limits that production can reach, divided by the forecast peak. A value of 1.0 means no room for a burst, a zone loss, or a wrong forecast.',
  },
  {
    id: 'quota-inventory',
    term: 'Quota inventory',
    definition:
      'A table of every quota and external limit on the request path, with its value, its scope, and the forecast peak use. Examples: account quotas, `max_connections`, and provider rate limits.',
    aws: 'Service Quotas, with CloudWatch usage alarms',
    gcp: 'Cloud Quotas',
    azure: 'Azure Quotas (usage and quotas)',
  },
  {
    id: 'test-page',
    term: 'Test page',
    definition:
      'A synthetic alert sent through the real rule, route, and pager before launch. It proves that a page reaches the on-call person and that the runbook link opens.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd33-4-prr-areas',
    title: 'PRR areas for refunds-api',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'svc', kind: 'service', label: 'refunds-api', sub: 'agent-built', col: 1, row: 1 },
      { id: 'a1', kind: 'note', label: 'ownership', sub: 'on-call, pager', col: 0, row: 0 },
      { id: 'a2', kind: 'note', label: 'observability', sub: 'SLO, alerts, logs', col: 1, row: 0 },
      { id: 'a3', kind: 'note', label: 'capacity', sub: 'load, headroom', col: 2, row: 0 },
      { id: 'a4', kind: 'note', label: 'dependencies', sub: 'quotas, failures', col: 2, row: 1 },
      { id: 'a5', kind: 'note', label: 'deploy', sub: 'rollback tested', col: 2, row: 2 },
      { id: 'a6', kind: 'note', label: 'data', sub: 'restore, migration', col: 1, row: 2 },
      { id: 'a7', kind: 'note', label: 'security', sub: 'IAM, secrets', col: 0, row: 2 },
      { id: 'a8', kind: 'note', label: 'cost', sub: 'budget, unit cost', col: 0, row: 1 },
    ],
    edges: [
      { id: 'z1', from: 'svc', to: 'a1', kind: 'link' },
      { id: 'z2', from: 'svc', to: 'a2', kind: 'link' },
      { id: 'z3', from: 'svc', to: 'a3', kind: 'link' },
      { id: 'z4', from: 'svc', to: 'a4', kind: 'link' },
      { id: 'z5', from: 'svc', to: 'a5', kind: 'link' },
      { id: 'z6', from: 'svc', to: 'a6', kind: 'link' },
      { id: 'z7', from: 'svc', to: 'a7', kind: 'link' },
      { id: 'z8', from: 'svc', to: 'a8', kind: 'link' },
    ],
  },
  {
    id: 'd33-4-readiness-level',
    title: 'Readiness level of one PRR item',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'l1', kind: 'note', label: '1 claim', sub: 'in a report', col: 0, row: 0 },
      { id: 'l2', kind: 'note', label: '2 exists', sub: 'artifact in repo', col: 1, row: 0 },
      { id: 'l3', kind: 'note', label: '3 ran', sub: 'result recorded', col: 2, row: 0 },
      { id: 'l4', kind: 'note', label: '4 meets limit', sub: 'pass', col: 3, row: 0 },
      { id: 'rp', kind: 'process', label: 'agent report', sub: '"load tested"', col: 0, row: 1 },
    ],
    edges: [
      { id: 'u0', from: 'rp', to: 'l1', kind: 'sync', label: 'claim only' },
      { id: 'u1', from: 'l1', to: 'l2', kind: 'sync' },
      { id: 'u2', from: 'l2', to: 'l3', kind: 'sync' },
      { id: 'u3', from: 'l3', to: 'l4', kind: 'sync' },
    ],
    steps: [
      {
        caption: 'The agent report says "load tested". A claim is level 1. It is not evidence.',
        active: ['rp', 'l1', 'u0'],
        packet: 'u0',
        failed: ['u0'],
      },
      { caption: 'Level 2: the k6 script exists in the repository. Nobody knows if it ran.', active: ['l1', 'l2', 'u1'], packet: 'u1' },
      { caption: 'Level 3: the test ran, and the summary has p99 and error rate at a stated rate and replica count.', active: ['l2', 'l3', 'u2'], packet: 'u2' },
      {
        caption: 'Level 4: the result meets the limit under production conditions, such as the replica count that the HPA can reach.',
        active: ['l3', 'l4', 'u3'],
        packet: 'u3',
      },
    ],
  },
  {
    id: 'd33-4-gate-decision',
    title: 'From checklist to launch decision',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'g1', kind: 'note', label: 'checklist', sub: 'level per item', col: 0, row: 1 },
      { id: 'g2', kind: 'process', label: 'classify gaps', sub: 'harm? undo?', col: 1, row: 1 },
      { id: 'g3', kind: 'note', label: 'blockers?', sub: 'count', col: 2, row: 1 },
      { id: 'o1', kind: 'note', label: 'go', sub: 'no gaps', col: 3, row: 0 },
      { id: 'o2', kind: 'note', label: 'go + conditions', sub: 'limits, dates', col: 3, row: 1 },
      { id: 'o3', kind: 'note', label: 'no-go', sub: 'blocker open', col: 3, row: 2 },
      { id: 'ra', kind: 'note', label: 'risk acceptance', sub: 'owner, expiry', col: 2, row: 2 },
    ],
    edges: [
      { id: 'h1', from: 'g1', to: 'g2', kind: 'sync' },
      { id: 'h2', from: 'g2', to: 'g3', kind: 'sync' },
      { id: 'h3', from: 'g3', to: 'o1', kind: 'sync' },
      { id: 'h4', from: 'g3', to: 'o2', kind: 'sync' },
      { id: 'h5', from: 'g3', to: 'o3', kind: 'sync' },
      { id: 'h6', from: 'o2', to: 'ra', kind: 'link' },
    ],
    steps: [
      { caption: 'Start from the checklist with a readiness level for each item.', active: ['g1'] },
      { caption: 'Classify each gap. Can it cause harm that you cannot detect or undo? Then it is a blocker.', active: ['g1', 'g2', 'h1'], packet: 'h1' },
      { caption: 'Count the open blockers.', active: ['g2', 'g3', 'h2'], packet: 'h2' },
      {
        caption: 'Any open blocker gives no-go. Only conditions give go with conditions. No gaps give go.',
        active: ['g3', 'o1', 'o2', 'o3', 'h3', 'h4', 'h5'],
      },
      { caption: 'Each condition needs a written risk acceptance with an owner, a limit, and an expiry date.', active: ['o2', 'ra', 'h6'] },
    ],
  },
  {
    id: 'd33-4-headroom',
    title: 'Headroom and the provider quota',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'lt', kind: 'note', label: 'load test', sub: '450 req/s, 6 Pods', col: 0, row: 0 },
      { id: 'hp', kind: 'note', label: 'HPA max 4', sub: '300 req/s max', col: 1, row: 0 },
      { id: 'fc', kind: 'note', label: 'forecast peak', sub: '300 req/s', col: 2, row: 0 },
      { id: 'in', kind: 'note', label: 'refunds in', sub: '80/s at peak', col: 0, row: 1 },
      { id: 'qu', kind: 'queue', label: 'refunds queue', sub: '+30/s backlog', col: 1, row: 1 },
      { id: 'pv', kind: 'external', label: 'provider', sub: '50 calls/s max', col: 2, row: 1 },
    ],
    edges: [
      { id: 'j1', from: 'lt', to: 'hp', kind: 'sync', label: '6 > 4' },
      { id: 'j2', from: 'hp', to: 'fc', kind: 'link', label: 'headroom 1.0' },
      { id: 'j3', from: 'in', to: 'qu', kind: 'async', label: '80/s' },
      { id: 'j4', from: 'qu', to: 'pv', kind: 'sync', label: '50/s out' },
    ],
    steps: [
      { caption: 'The load test reached 450 requests/s with 6 Pods. The HPA allows only 4.', active: ['lt', 'hp', 'j1'], failed: ['j1'] },
      { caption: 'With 4 Pods, the tested capacity is about 450 × 4 ÷ 6 = 300 requests/s. Headroom is 1.0.', active: ['hp', 'fc', 'j2'] },
      { caption: 'At peak, 80 refunds/s enter the queue.', active: ['in', 'qu', 'j3'], packet: 'j3' },
      {
        caption: 'The provider accepts 50 calls/s. The backlog grows by 30/s, about 108,000 refunds per peak hour.',
        active: ['qu', 'pv', 'j4'],
        packet: 'j4',
        failed: ['j4'],
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '33.4',
  title: 'Production readiness review',
  minutes: 25,
  objectives: [
    'Apply a readiness checklist to an agent-built service, find the gaps that block launch, and decide go or no-go.',
    'Separate blockers from launch conditions, and write a risk acceptance with an owner, a limit, and an expiry date.',
    'Calculate the capacity headroom and the quota margin from a load-test result and the launch forecast, and reject a capacity claim with no evidence.',
  ],
  pretest: [
    {
      id: '33.4.p1',
      type: 'choice',
      exercise: 'recall',
      prompt:
        'An agent completion report says: "Load tested. Backups configured." No other artifact is attached. How much evidence does the PRR have for these two items?',
      options: [
        {
          id: 'a',
          text: 'None. A claim in a report is the lowest level; the reviewer must ask for the artifacts and their results.',
          correct: true,
          why: 'A claim does not show that a test ran or that a restore works. Each item needs a result that meets its limit.',
        },
        {
          id: 'b',
          text: 'Enough, because the agent ran the tasks itself.',
          correct: false,
          why: 'The report gives no rate, no replica count, and no restore time. Nobody can check a claim with no artifact.',
        },
        {
          id: 'c',
          text: 'Enough for backups, because Aurora takes backups by default.',
          correct: false,
          why: 'Default backups say nothing about the retention period or a working restore. Only a restore test with a measured time proves recovery.',
        },
        {
          id: 'd',
          text: 'Enough if all tests pass.',
          correct: false,
          why: 'Unit and integration tests do not measure capacity or restore time.',
        },
      ],
      explanation: 'A PRR item passes only when a recorded result meets its limit. A claim is the starting point of the review, not its end.',
    },
    {
      id: '33.4.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A load test reached 450 requests/s at the SLO with 6 fixed replicas. In production, the HPA has `maxReplicas: 4`. The forecast peak is 300 requests/s. What happens at the peak?',
      options: [
        {
          id: 'a',
          text: 'The service runs at about its tested limit with no headroom. A burst or a lost Pod breaks the SLO.',
          correct: true,
          why: '450 × 4 ÷ 6 = about 300 requests/s, which equals the peak. Headroom is 1.0.',
        },
        {
          id: 'b',
          text: 'The service has 50% headroom, because 450 is 1.5 × 300.',
          correct: false,
          why: 'The 450 was measured with 6 replicas. Production can reach only 4.',
        },
        {
          id: 'c',
          text: 'The HPA adds replicas above 4 when CPU is high.',
          correct: false,
          why: '`maxReplicas` is a hard upper limit. The HPA never scales above it.',
        },
        {
          id: 'd',
          text: 'No effect, because the test used production-like data.',
          correct: false,
          why: 'Data was realistic, but the replica count was not. Both must match production.',
        },
      ],
      explanation: 'Check that the load test used the replica count that production can reach, then calculate headroom against the forecast peak.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'Agents built `refunds-api` in 3 weeks: a TypeScript service on EKS, Aurora PostgreSQL, an SQS queue, a worker, and calls to a payment provider. Launch is in 5 days for 2 M customers. The forecast peak is 300 requests/s and 80 refunds/s.',
    },
    {
      kind: 'p',
      text: 'The agent completion report says: "Production ready. 100% of tests pass. Load tested. Backups and alerts configured." The provider contract allows 50 refund calls/s.',
    },
    {
      kind: 'p',
      text: 'You run the readiness review. You must decide go, go with conditions, or no-go, and defend the decision with evidence.',
    },
  ],
  segments: [
    {
      id: '33.4.s1',
      heading: 'What a PRR checks',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:production-readiness-review|production readiness review (PRR)}} runs before a service takes production traffic, or before a new team takes the pager. It checks operations, not design alternatives. An architecture review, taught in lesson 36.1, judges the design.',
        },
        {
          kind: 'table',
          head: ['Area', 'Evidence that passes'],
          rows: [
            ['Ownership and on-call', 'A named human team in the on-call schedule; each member can explain each failure mode'],
            ['Observability', '{{term:slo|SLO}} with a {{term:burn-rate|burn-rate}} page; dashboard; structured logs with no secrets; a {{term:test-page|test page}} received'],
            ['Capacity', 'Load test at the forecast peak with production replica limits and production-like data'],
            ['Dependencies', '{{term:quota-inventory|Quota inventory}} against the forecast; timeouts; behavior when each dependency fails'],
            ['Deploy and rollback', 'A rollback that ran in staging, with its time'],
            ['Data', 'Backup retention; a {{term:restore-test|restore test}} with the measured {{term:rto|RTO}}; migration tested on production-size data'],
            ['Security', 'Least-privilege IAM; secrets in a secret store; threat model items closed'],
            ['Cost', 'Budget alert; unit-cost metric such as cost per refund; rate limit on paid external calls'],
          ],
        },
        { kind: 'diagram', diagramId: 'd33-4-prr-areas', caption: 'Eight areas of the {{term:readiness-checklist|readiness checklist}}.' },
        {
          kind: 'p',
          text: 'For an agent-built service, a named human team carries the pager. The team must be able to explain each failure mode without the agent. A policy check, such as an AWS Config rule, is evidence for one item. It does not prove that backups restore or that alerts reach a person.',
        },
      ],
    },
    {
      id: '33.4.s2',
      heading: 'Evidence, not claims',
      blocks: [
        {
          kind: 'p',
          text: 'Give each item a {{term:readiness-level|readiness level}}. The level states how far the item got. A PRR item passes only at level 4.',
        },
        {
          kind: 'list',
          ordered: true,
          items: [
            'Claim: a report says it is done.',
            'Exists: the artifact is in the repository, such as a k6 script or a Terraform backup setting.',
            'Ran: the artifact ran, and the result is recorded.',
            'Meets the limit: the result meets the limit under production conditions.',
          ],
        },
        { kind: 'diagram', diagramId: 'd33-4-readiness-level', caption: 'An agent report starts at level 1.' },
        {
          kind: 'p',
          text: 'Examples of level 4: a restore test with the measured RTO under the target, and a test page that reached the on-call phone. A load-test report with p99 and error rate at the target rate is another. Higher-risk items, such as data recovery, need the strongest evidence.',
        },
        {
          kind: 'ask',
          question: 'The Terraform has `backup_retention_period = 7`. Which level is the backup item, and what moves it to level 4?',
          answer:
            'Level 2: the setting exists. A restore into a new cluster, with the measured time and a data check, moves it to level 3. If the measured time is under the RTO target, it is level 4.',
        },
      ],
    },
    {
      id: '33.4.s3',
      heading: 'Blockers, conditions, and risk acceptance',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:launch-blocker|launch blocker}} can cause user harm, data loss, or a security exposure that you cannot detect or undo. Examples: no rollback, no page, an untested restore, a public data path.',
        },
        {
          kind: 'p',
          text: 'A {{term:launch-condition|launch condition}} is a gap with a limit and a date: "launch to 5% with a flag; the dashboard by day 7". Each condition needs a written {{term:risk-acceptance|risk acceptance}}: the risk, the limit, the owner with authority, and the expiry date.',
        },
        { kind: 'diagram', diagramId: 'd33-4-gate-decision', caption: 'Three outcomes. Go with conditions always has a risk acceptance.' },
        {
          kind: 'p',
          text: 'The decision has three values: go, {{term:go-with-conditions|go with conditions}}, or no-go. Any open blocker gives no-go. A launch date does not change a blocker into a condition.',
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'An untested restore is a blocker, not a condition. You find out that it fails only during a data-loss incident, when the RTO is already running.',
        },
      ],
    },
    {
      id: '33.4.s4',
      heading: 'Capacity, headroom, and quotas',
      blocks: [
        {
          kind: 'p',
          text: '{{term:launch-headroom|Headroom}} = tested capacity at the SLO ÷ forecast peak. First check that the {{term:load-test|load test}} used the replica count that the {{term:horizontal-pod-autoscaler|HPA}} can reach, and production-like data, as lesson 24.5 says.',
        },
        {
          kind: 'p',
          text: 'Then list each quota and external limit against the forecast: {{term:service-quota|service quotas}}, `max_connections`, and provider {{term:rate-limit|rate limits}}. A limit below the arrival rate grows a backlog with no end, as lesson 12.8 shows.',
        },
        { kind: 'diagram', diagramId: 'd33-4-headroom', caption: 'Two numbers that the agent report did not check.' },
        {
          kind: 'ask',
          question: 'The refunds queue receives 80 refunds/s at peak, and the provider accepts 50/s. What happens if the worker has no rate limit?',
          answer:
            'The worker sends more than 50 calls/s, and the provider returns HTTP 429 for the excess. Without a limiter, the worker retries the 429s and wastes calls. The backlog still grows by at least 30/s, and refunds wait hours.',
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'An external paid call with no rate limit is a denial-of-wallet risk, as lesson 31.5 shows. A budget alert only notifies. It does not stop the spend.',
        },
      ],
    },
  ],
  worked: {
    title: 'Apply the checklist to the refunds-api packet and decide',
    problem: [
      {
        kind: 'p',
        text: 'The packet has the agent report, Terraform, Kubernetes YAML, alert rules, the runbook, and a load-test summary. Launch is in 5 days. Forecast: 300 requests/s and 80 refunds/s. Provider limit: 50 calls/s.',
      },
      {
        kind: 'table',
        head: ['Artifact', 'Key fact'],
        rows: [
          ['Load-test summary', '450 requests/s, p99 180 ms, 0.02% errors, 6 fixed replicas'],
          ['HPA', '`minReplicas: 2`, `maxReplicas: 4`'],
          ['Terraform Aurora', 'Backup settings present; no restore record'],
          ['Alert rules', 'Burn-rate page exists; no test page record'],
          ['Worker code', 'No rate limiter on provider calls'],
          ['Cost', 'Budget alert exists; no unit-cost metric'],
        ],
      },
    ],
    steps: [
      {
        text: 'Map each artifact to its PRR areas. The load test and the HPA go to capacity, and Terraform to data and security. The rules go to observability, and the worker to dependencies.',
        fade: 0,
      },
      {
        text: 'Set the readiness level per item. "Load tested" is level 3: it ran, but not with production limits. "Backups configured" is level 2: no restore test. "Alerts configured" is level 2: no test page.',
        fade: 1,
      },
      {
        text: 'Headroom: 450 requests/s was measured at 6 Pods, but `maxReplicas` is 4. Tested capacity is about 450 × 4 ÷ 6 = 300 requests/s, so headroom is 1.0.',
        fade: 1,
      },
      {
        text: 'Quota: 80 refunds/s arrive and 50/s leave. The backlog grows by 30/s, about 108,000 refunds per peak hour.',
        fade: 0,
      },
      {
        text: 'Classify. Blockers: the provider limit with no worker rate limit, the untested restore, and no test page. Conditions: the headroom (raise `maxReplicas` and retest) and the missing unit-cost metric.',
        fade: 0,
      },
      {
        text: 'Decide no-go for day 5. Change to go with conditions when the three blockers have level-4 evidence. Write a risk acceptance for each condition: the headroom and the unit-cost metric.',
        fade: 2,
      },
    ],
    result:
      'No-go today, with a clear path to go with conditions. Three blockers need level-4 evidence: a rate-limited worker load test, a restore with a measured RTO, and a received test page. The limiter stops the 429s, but not the backlog. Until the provider raises the limit, a launch flag must keep the refund peak below the limiter rate.',
  },
  failureModes: [
    {
      title: 'Launch with an untested restore',
      symptom: 'The first restore runs during a data incident and takes far longer than the target.',
      signals:
        'The restore takes 6 hours against an RTO of 1 hour. The first attempt fails on a KMS key permission: the restore role cannot create a grant (`kms:CreateGrant`) on the key of the encrypted snapshot.',
      fix: 'Make a restore test with the measured RTO a PRR blocker item, as lessons 21.4 and 26.9 teach. Repeat it on a schedule.',
    },
    {
      title: 'A page to nobody',
      symptom: 'The alert fires during the first incident, and nobody acts on it.',
      signals:
        'The alert history shows the alert firing, but no acknowledgment exists. The on-call schedule has no entry for the new service.',
      fix: 'Send a test page through the real rule, route, and pager before launch. Check that the runbook link opens.',
    },
    {
      title: 'A hidden external limit',
      symptom: 'Refunds wait hours on launch day, while the service dashboards look healthy.',
      signals:
        'The provider returns HTTP 429 at 50 calls/s. `ApproximateAgeOfOldestMessage` on the refunds queue climbs for 2 hours. Worker logs show `429 Too Many Requests` with `Retry-After: 1`.',
      fix: 'Keep a quota inventory with numbers against the forecast. Add a rate limiter in the worker, and ask the provider for an increase before launch.',
    },
  ],
  drill: {
    id: '33.4.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'c'],
    prompt:
      'Review the PRR packet for `refunds-api`. Forecast: 300 requests/s at peak. RTO target: 1 hour. Mark each line with a gap that the team must fix, or accept in writing, before launch.',
    artifact: {
      title: 'refunds-api PRR packet (agent-built)',
      language: 'text',
      lines: [
        '=== completion report (agent) ===',
        'Status: Production ready. 100% of tests pass (412 tests).',
        'Load tested: 450 req/s at p99 180 ms, 0.02% errors. Headroom 1.5x over the 300 req/s forecast.',
        'Backups configured.',
        'Alerts configured; test page delivered to refunds-oncall 2026-11-27 (pager incident #88231).',
        '',
        '=== load-test summary (k6, 2026-11-27, perf env) ===',
        'scenario: ramping-arrival-rate to 450 req/s, 20 min hold',
        'refunds-api replicas: 6 (fixed, HPA disabled for the test)',
        'result: p99 180 ms, error rate 0.02%, CPU 71% per Pod',
        'dataset: 40 M synthetic refunds rows (production size)',
        '',
        '=== k8s/refunds-api-hpa.yaml ===',
        'apiVersion: autoscaling/v2',
        'kind: HorizontalPodAutoscaler',
        'metadata: { name: refunds-api, namespace: refunds }',
        'spec:',
        '  scaleTargetRef: { apiVersion: apps/v1, kind: Deployment, name: refunds-api }',
        '  minReplicas: 2',
        '  maxReplicas: 4',
        '  metrics:',
        '    - type: Resource',
        '      resource: { name: cpu, target: { type: Utilization, averageUtilization: 70 } }',
        '',
        '=== terraform/aurora.tf ===',
        'resource "aws_rds_cluster" "refunds" {',
        '  cluster_identifier          = "refunds-db"',
        '  engine                      = "aurora-postgresql"',
        '  engine_version              = "16.4"',
        '  master_username             = "refunds_admin"',
        '  manage_master_user_password = true',
        '  storage_encrypted           = true',
        '  backup_retention_period     = 1',
        '  deletion_protection         = false',
        '  skip_final_snapshot         = true',
        '  db_subnet_group_name        = aws_db_subnet_group.private.name',
        '  vpc_security_group_ids      = [aws_security_group.refunds_db.id]',
        '}',
        '',
        '=== terraform/iam.tf ===',
        'data "aws_iam_policy_document" "refunds_worker" {',
        '  statement {',
        '    actions   = ["sqs:*"]',
        '    resources = ["*"]',
        '  }',
        '  statement {',
        '    actions   = ["secretsmanager:GetSecretValue"]',
        '    resources = [aws_secretsmanager_secret.provider_api_key.arn]',
        '  }',
        '}',
        '',
        '=== alerts/refunds.rules.yaml ===',
        '- alert: RefundsApiErrorBudgetBurn',
        '  expr: |',
        '    (sum(rate(http_requests_total{service="refunds-api",code=~"5.."}[1h])) / sum(rate(http_requests_total{service="refunds-api"}[1h])) > 14.4 * 0.001)',
        '    and',
        '    (sum(rate(http_requests_total{service="refunds-api",code=~"5.."}[5m])) / sum(rate(http_requests_total{service="refunds-api"}[5m])) > 14.4 * 0.001)',
        '  for: 2m',
        '  labels: { severity: page, team: refunds }',
        '  annotations: { runbook_url: "https://runbooks.internal/refunds/error-budget-burn" }',
        '',
        '=== pager export (refunds-oncall, 2026-11-27) ===',
        '10:14:05Z incident #88231 "[TEST] RefundsApiErrorBudgetBurn" via Alertmanager, route team=refunds; ack 10:15:12Z',
      ],
    },
    defects: [
      {
        lines: [3, 9, 20],
        title: 'The capacity claim is not reachable in production',
        why: 'The test ran with 6 fixed replicas (line 9), but the HPA stops at 4 (line 20). Tested capacity with 4 Pods is about 450 × 4 ÷ 6 = 300 requests/s, so headroom is 1.0, not 1.5. The report claim on line 3 is contradicted by two artifacts.',
        fix: 'Set `maxReplicas` to at least 6, or 8 to cover a zone loss. Check the database connections for that count. Rerun the load test with the HPA on. State headroom from the new result.',
      },
      {
        lines: [4, 33, 34, 35],
        title: '"Backups configured" has no restore evidence and weak protection',
        why: 'Retention is 1 day, so a corruption found after 24 hours cannot be restored. `deletion_protection = false` and `skip_final_snapshot = true` let one wrong `terraform destroy` remove the cluster with no final snapshot. No restore record exists, so the RTO of 1 hour is a guess.',
        fix: 'Set retention to at least 7 days (Aurora allows 1–35), `deletion_protection = true`, and a final snapshot. Run a restore into a new cluster and record the measured time against the 1-hour RTO.',
      },
      {
        lines: [43, 44],
        title: 'The worker role can do any SQS action on any queue',
        why: '`sqs:*` on `*` lets the worker, or anyone with its credentials, read, purge, or delete every queue in the account. That includes the queues of other teams.',
        fix: 'Allow only `sqs:ReceiveMessage`, `sqs:DeleteMessage`, `sqs:ChangeMessageVisibility`, and `sqs:GetQueueAttributes` on the ARN of the refunds queue.',
      },
    ],
    decoys: [
      {
        lines: [55, 56, 57],
        why: 'This is the correct multi-window burn-rate page from lesson 26.2: error ratio above 14.4 × 0.001 on the 1-hour AND the 5-minute window.',
      },
      {
        lines: [31],
        why: '`manage_master_user_password = true` is correct. RDS keeps the master password in Secrets Manager and rotates it, so no password is in the Terraform state.',
      },
      {
        lines: [5, 63],
        why: 'The report claim on line 5 alone is level 1. The pager export on line 63 proves it: the test page went through the real route and on-call acknowledged it. That is level-4 evidence.',
      },
    ],
    explanation:
      'Two defects cross artifacts: the report claims, and other files contradict. The packet also has real evidence: the pager export proves the test page, and the burn-rate rule and the managed password are correct. Accept what has evidence, and mark only what fails.',
  },
  retrieval: [
    {
      id: '33.4.r1',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c', 'e'],
      justify: true,
      prompt:
        'Two days later, the `refunds-api` team shows new evidence. A worker rate limiter at 45 calls/s passed a load test. A restore took 38 minutes against a 1-hour RTO. A test page reached on-call. Still open: `maxReplicas` is 4 (headroom 1.0), and there is no unit-cost metric. The provider has not yet approved an increase above 50 calls/s, and the full peak is 80 refunds/s. Launch is in 3 days. What do you decide? Write your reason first.',
      options: [
        {
          id: 'a',
          text: 'Go with conditions: launch to 25% of customers with a flag. Before 100%, raise `maxReplicas`, retest, and get the provider increase. Write a risk acceptance for each open gap, with an owner and an expiry date.',
          correct: true,
          why: 'All blockers now have level-4 evidence. At 25%, the peak is about 75 requests/s against a tested 300, and about 20 refunds/s against the 45/s limiter. Each gap has a limit, an owner, and a date.',
        },
        {
          id: 'b',
          text: 'Go to 100% now. The blockers are closed.',
          correct: false,
          why: 'Headroom 1.0 at full traffic means that a burst or the loss of one Pod breaks the SLO. Also, 80 refunds/s against the 45/s limiter grows the backlog by 35/s, about 126,000 refunds per peak hour.',
        },
        {
          id: 'c',
          text: 'No-go until every item is perfect, including the unit-cost metric.',
          correct: false,
          why: 'The remaining gaps can be limited and undone. Holding the launch for them costs value and adds no safety that a traffic limit does not give.',
        },
        {
          id: 'd',
          text: 'Go to 100%, and turn off the HPA so all 4 Pods run all the time.',
          correct: false,
          why: 'Four fixed Pods give the same 300 requests/s ceiling, and the refund backlog still grows at full traffic. It changes the cost, not the headroom.',
        },
      ],
      explanation:
        'Blockers decide no-go. When only conditions remain, limit the exposure, name an owner, and set an expiry date for each one.',
    },
    {
      id: '33.4.r2',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d', 'a'],
      prompt:
        'A notification worker sends SMS through a provider limited to 100 messages/s. The launch forecast is 140 messages/s for a 2-hour evening peak. How many messages are in the backlog at the end of the peak?',
      unit: 'messages',
      answer: 288000,
      tolerance: { kind: 'ratio', factor: 1.5 },
      steps: [
        'Net growth: 140 − 100 = 40 messages/s.',
        'Peak length: 2 h = 7,200 s.',
        'Backlog: 40 × 7,200 = 288,000 messages.',
        'If arrivals then fall to 60/s, the backlog drains at 100 − 60 = 40/s, so it takes another 7,200 s (2 hours).',
      ],
      explanation:
        'A limit below the arrival rate grows the backlog linearly for the whole peak. The PRR must compare each external limit with the forecast peak, not with today\'s load.',
    },
    {
      id: '33.4.r3',
      type: 'written',
      exercise: 'spec',
      proofs: ['c'],
      prompt:
        'Write the risk acceptance for launching `refunds-api` with `maxReplicas: 4`. Tested capacity is 300 requests/s, and the full-traffic forecast peak is 300 requests/s.',
      modelAnswer: [
        'Risk: at 100% traffic the tested capacity of 300 requests/s equals the forecast peak (headroom 1.0). A burst or one lost Pod breaks the p99 SLO.',
        'Limit: the launch flag stays at 25% of customers (forecast peak about 75 requests/s) until the retest passes.',
        'Owner: K. Osei, engineering manager of refunds, with authority over the launch flag.',
        'Expiry: 2026-12-18. Exit check: a load test at 450 requests/s passes at the SLO, with the HPA on and `maxReplicas` 8. Then the flag may go to 100%.',
      ],
      rubric: [
        { id: 'r1', text: 'States the risk with a number (headroom 1.0, or 300 against 300 requests/s).' },
        { id: 'r2', text: 'States a limit on exposure: a traffic share or a time window.' },
        { id: 'r3', text: 'Names one owner with the authority to hold or roll back the launch.' },
        { id: 'r4', text: 'Gives an expiry date and an exit check with evidence that closes it.' },
      ],
      passCount: 3,
      explanation:
        'A risk acceptance turns a gap into a managed condition. Without a limit, an owner, and an expiry, it is a hope.',
    },
    {
      id: '33.4.r4',
      type: 'defect',
      exercise: 'review',
      proofs: ['b'],
      prompt:
        'Review the runbook from the `refunds-api` PRR packet (version 3, after the rate limiter). Mark any line that blocks launch. If there is none, approve.',
      artifact: {
        title: 'runbooks/refunds-api.md',
        language: 'markdown',
        lines: [
          '# Runbook: refunds-api (owner: refunds team, pager: refunds-oncall)',
          'Dashboard: https://grafana.internal/d/refunds-api | Logs: Loki {app="refunds-api"}',
          '## Page: RefundsApiErrorBudgetBurn (burn rate 14.4 on 1h and 5m)',
          'Impact: refund requests fail; at this rate 2% of the 30-day budget burns per hour.',
          'Check 1: deploys and config changes in the last 60 min (deploy log, config audit log).',
          'Check 2: 5xx by route and by Pod. One Pod or all Pods?',
          'Check 3: Aurora connections and CPU (panel "refunds-db"); provider error ratio (panel "provider").',
          'Mitigate (recent deploy): kubectl -n refunds rollout undo deployment/refunds-api; verify 5xx < 0.1% for 10 min.',
          'Mitigate (one bad Pod): kubectl -n refunds delete pod <name>; the Deployment replaces it.',
          'Do not restart all Pods as a first action: it drops in-flight requests and hides the cause.',
          '## Page: RefundsQueueAgeHigh (oldest message > 10 min for 5 min)',
          'Check 1: worker error ratio; provider 429/s (panel "provider").',
          'Check 2: DLQ depth of refunds-requests-dlq.',
          'Mitigate (provider 429): do not add workers. The provider limit is 50 calls/s; the worker limiter is 45/s.',
          'Mitigate (worker crash loop): kubectl -n refunds rollout undo deployment/refunds-worker.',
          'A backlog is delay, not loss: queue retention is 14 days (message_retention_seconds = 1209600).',
          'Redrive the DLQ only after the cause is fixed: aws sqs start-message-move-task --source-arn <dlq-arn>',
          '## Escalation',
          'No improvement in 15 min: page the incident lead (escalation policy refunds-sev).',
          'Provider outage: open a provider ticket (contract PX-2291); status update every 30 min.',
          'Wrong refund amounts: declare SEV1, scale refunds-worker to 0 to stop writes, page the data owner.',
        ],
      },
      defects: [],
      explanation:
        'Approve. Each page has checks, mitigations, and escalation. Line 14 looks risky, but more workers would only add 429s, because the provider caps the rate. Line 21 stops the worker during a data error, which stops bad writes before the repair. Line 17 uses the real SQS redrive API. Line 16 is correct: 1,209,600 s is 14 days, the SQS maximum retention.',
    },
    {
      id: '33.4.r5',
      type: 'order',
      exercise: 'order',
      proofs: ['e', 'c'],
      prompt: 'Put the steps of a production readiness review in order.',
      items: [
        { id: 'a', text: 'Map each artifact in the packet to its PRR areas.' },
        { id: 'b', text: 'Set the readiness level of each item, from claim to "meets the limit".' },
        { id: 'c', text: 'For each capacity and quota item that ran, calculate headroom and the margin against the forecast peak.' },
        { id: 'd', text: 'Classify each gap as a blocker or a condition.' },
        { id: 'e', text: 'Decide go, go with conditions, or no-go. Write a risk acceptance for each condition that you accept.' },
      ],
      explanation:
        'Evidence first, then numbers from the results that ran, then classification. The decision comes last, and it follows from the open blockers. The risk acceptances record the conditions of the decision.',
    },
    {
      id: '33.4.r6',
      type: 'choice',
      exercise: 'recall',
      proofs: ['b'],
      multiple: true,
      prompt: 'Which of these PRR items are at readiness level 4?',
      options: [
        {
          id: 'a',
          text: 'A restore into a new cluster took 38 minutes, and the RTO target is 1 hour.',
          correct: true,
          why: 'It ran, and the result meets the limit.',
        },
        {
          id: 'b',
          text: 'The Terraform sets `backup_retention_period = 14`.',
          correct: false,
          why: 'The setting exists (level 2). Nothing shows that a restore works or how long it takes.',
        },
        {
          id: 'c',
          text: 'A test page reached the on-call phone, and the runbook link opened.',
          correct: true,
          why: 'The full path ran, from the rule through the route to a person.',
        },
        {
          id: 'd',
          text: 'The k6 test ran at 450 requests/s with 6 replicas; the HPA maximum is 4.',
          correct: false,
          why: 'It ran (level 3), but not under production limits, so the result does not prove the claim.',
        },
        {
          id: 'e',
          text: 'The agent report says "alerts configured and tested".',
          correct: false,
          why: 'A claim is level 1, even when it says "tested".',
        },
      ],
      explanation: 'Level 4 needs two things: the artifact ran, and its result meets the limit under production conditions.',
    },
  ],
  checklist: [
    'Does each PRR item have readiness level 4: it ran, and it meets the limit?',
    'Can the tested capacity be reached with the production replica limits, and is headroom stated?',
    'Is each quota and external limit compared with the forecast peak?',
    'Has a restore run with a measured RTO, and has a test page reached the on-call person?',
    'Is each gap a blocker or a condition? Does each condition have a written risk acceptance with an owner and an expiry date?',
  ],
  glossary: [
    'production-readiness-review',
    'readiness-checklist',
    'readiness-level',
    'launch-blocker',
    'launch-condition',
    'go-with-conditions',
    'launch-headroom',
    'quota-inventory',
    'test-page',
  ],
};
