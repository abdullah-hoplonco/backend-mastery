import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'burn-rate',
    term: 'Burn rate',
    definition:
      'How fast a service spends its error budget: observed error ratio ÷ (1 − SLO). At burn rate 1, the budget lasts exactly one SLO window. At burn rate 10, it lasts one tenth of the window.',
    aws: 'CloudWatch Application Signals burn-rate metric',
    gcp: 'Cloud Monitoring `select_slo_burn_rate`',
    azure: 'Prometheus recording rule in Azure Monitor managed service for Prometheus',
  },
  {
    id: 'budget-consumption',
    term: 'Budget consumption',
    definition:
      'The share of the error budget spent in a period: burn rate × period ÷ SLO window. Burn rate 4 for 9 days of a 30-day window spends 120%.',
  },
  {
    id: 'multi-window-burn-rate-alert',
    term: 'Multi-window, multi-burn-rate alert',
    definition:
      'A set of SLO alerts. Each alert fires only when the burn rate is above its threshold on a long window and on a short window. Fast burns page, and slow burns open a ticket.',
  },
  {
    id: 'short-window',
    term: 'Short window (burn-rate alert)',
    definition:
      'The second window of a burn-rate alert, about 1/12 of the long window, for example 5 minutes for a 1-hour window. It makes the alert stop a few minutes after recovery.',
  },
  {
    id: 'alert-reset-time',
    term: 'Alert reset time',
    definition:
      'The time from recovery until the alert stops firing. A long reset time hides from responders whether their mitigation worked.',
  },
  {
    id: 'minimum-event-count',
    term: 'Minimum event count',
    definition:
      'A condition in an SLO alert that needs a minimum number of requests in the window before it can fire. It stops pages for a few failures at low traffic.',
  },
  {
    id: 'error-budget-policy',
    term: 'Error-budget policy',
    definition:
      'A written agreement between the team and the product owner. It states what happens to releases when the budget is spent, when a postmortem is needed, and who can grant an exception.',
  },
  {
    id: 'feature-freeze',
    term: 'Feature freeze (error budget)',
    definition:
      'The policy action when the budget is spent: stop feature releases, and ship only reliability and security fixes until the budget recovers.',
  },
  {
    id: 'budget-exception',
    term: 'Budget exception',
    definition:
      'A recorded decision by a named person to release a feature while the error budget is spent. The policy names who can grant it.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd26-2-multiwindow',
    title: 'A page needs the long and the short window',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'prom', kind: 'datastore', label: 'Prometheus', sub: 'error counters', col: 0, row: 1 },
      { id: 'long', kind: 'process', label: 'ratio over 1 h', sub: '> 14.4 × 0.001', col: 1, row: 0 },
      { id: 'short', kind: 'process', label: 'ratio over 5 m', sub: '> 14.4 × 0.001', col: 1, row: 2 },
      { id: 'and', kind: 'process', label: 'AND', sub: 'both true', col: 2, row: 1 },
      { id: 'page', kind: 'external', label: 'On-call pager', sub: 'via Alertmanager', col: 3, row: 1 },
    ],
    edges: [
      { id: 'w1', from: 'prom', to: 'long', kind: 'sync', label: 'rate 1h' },
      { id: 'w2', from: 'prom', to: 'short', kind: 'sync', label: 'rate 5m', labelSide: 'b' },
      { id: 'w3', from: 'long', to: 'and', kind: 'sync' },
      { id: 'w4', from: 'short', to: 'and', kind: 'sync' },
      { id: 'w5', from: 'and', to: 'page', kind: 'async', label: 'page' },
    ],
    steps: [
      {
        caption: 'A full outage starts. The 5-minute ratio passes 1.44% in about 4 s. The 1-hour ratio passes it in about 52 s.',
        active: ['prom', 'long', 'short', 'w1', 'w2'],
        packet: 'w2',
      },
      {
        caption: 'Both conditions are true, so the AND is true. The alert pages after its `for` duration and the Alertmanager `group_wait`.',
        active: ['long', 'short', 'and', 'page', 'w3', 'w4', 'w5'],
        packet: 'w5',
      },
      {
        caption: 'The team mitigates. The 5-minute ratio falls below the threshold within about 5 minutes. The 1-hour ratio stays high for up to an hour.',
        active: ['short', 'long'],
        failed: ['w4'],
      },
      {
        caption: 'The AND is now false, so the alert resets. Responders see that the mitigation worked, long before the 1-hour window forgets the outage.',
        active: ['and', 'page'],
      },
    ],
  },
  {
    id: 'd26-2-budget-policy',
    title: 'Error-budget policy as decisions',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'req', kind: 'client', label: 'Release request', col: 0, row: 0 },
      { id: 'left', kind: 'process', label: 'Budget left?', sub: 'rolling 30 d', col: 1, row: 0 },
      { id: 'ship', kind: 'service', label: 'Release', sub: 'normal process', col: 2, row: 0 },
      { id: 'kind', kind: 'process', label: 'Fix or feature?', col: 1, row: 1 },
      { id: 'fix', kind: 'service', label: 'Ship the fix', sub: 'reliability fix', col: 2, row: 1 },
      { id: 'freeze', kind: 'service', label: 'Hold the feature', sub: 'or named exception', col: 1, row: 2 },
    ],
    edges: [
      { id: 'b1', from: 'req', to: 'left', kind: 'sync' },
      { id: 'b2', from: 'left', to: 'ship', kind: 'sync', label: 'yes' },
      { id: 'b3', from: 'left', to: 'kind', kind: 'sync', label: 'no, spent' },
      { id: 'b4', from: 'kind', to: 'fix', kind: 'sync', label: 'fix' },
      { id: 'b5', from: 'kind', to: 'freeze', kind: 'sync', label: 'feature' },
    ],
    steps: [
      {
        caption: 'Each release request starts with one question: is budget left in the rolling window?',
        active: ['req', 'left', 'b1'],
        packet: 'b1',
      },
      {
        caption: 'Budget is left, so the team releases with the normal process.',
        active: ['left', 'ship', 'b2'],
        packet: 'b2',
      },
      {
        caption: 'The budget is spent. A reliability or security fix still ships, because it is the way to stop the burn.',
        active: ['left', 'kind', 'fix', 'b3', 'b4'],
        packet: 'b4',
      },
      {
        caption: 'A feature waits until the budget recovers, unless the named owner records an exception.',
        active: ['kind', 'freeze', 'b5'],
        failed: ['b5'],
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '26.2',
  title: 'Burn-rate alerts and error-budget policy',
  minutes: 24,
  objectives: [
    'Calculate a burn rate, select multi-window thresholds, and state the release action when the error budget is spent.',
    'Predict when a burn-rate alert fires and when it resets, for a full outage and for a slow leak.',
    'Find defects in agent-written burn-rate rules.',
  ],
  pretest: [
    {
      id: '26.2.p1',
      type: 'numeric',
      exercise: 'estimate',
      prompt:
        'A service has an SLO of 99.9% over 30 days. For several days, 0.4% of its requests fail. How many times faster than the allowed rate does it spend its error budget?',
      unit: 'x',
      answer: 4,
      tolerance: { kind: 'abs', value: 0.2 },
      steps: ['Allowed error ratio: 1 − 0.999 = 0.001 (0.1%).', 'Observed error ratio: 0.004 (0.4%).', '0.004 ÷ 0.001 = 4.'],
      explanation: 'This number is the burn rate. At 4, the 30-day budget lasts 30 ÷ 4 = 7.5 days.',
    },
    {
      id: '26.2.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'The only page of `payments-api` is "error ratio > 5% for 5 minutes". A bad retry config makes 0.4% of requests fail for 9 days. The SLO is 99.9% over 30 days. What happens?',
      options: [
        {
          id: 'a',
          text: 'No page fires. The team learns at the month review that it spent about 120% of the budget.',
          correct: true,
          why: '0.4% never passes 5%. The leak is burn rate 4, so 9 days spend 4 × 9 ÷ 30 = 120% of the budget.',
        },
        {
          id: 'b',
          text: 'The page fires within 5 minutes of the bad config.',
          correct: false,
          why: 'The rule needs an error ratio above 5%. The leak is 0.4%, which is more than 12 times lower.',
        },
        {
          id: 'c',
          text: 'No page fires, and that is correct: 0.4% is inside the SLO.',
          correct: false,
          why: 'The SLO allows 0.1% on average. A constant 0.4% is four times the allowed rate.',
        },
        {
          id: 'd',
          text: 'The page fires after the budget is spent.',
          correct: false,
          why: 'The rule does not know about the budget. It compares the ratio with 5% only.',
        },
      ],
      explanation:
        'A fixed high threshold misses slow leaks, and a slow leak can spend more budget than a short outage. Alerts must follow the budget, not a fixed ratio.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: '`payments-api` has an SLO of 99.9% of valid requests in a rolling 30-day window. Its only page is "error ratio > 5% for 5 minutes". A bad retry config makes 0.4% of requests fail for 9 days. No page fires.',
    },
    {
      kind: 'p',
      text: 'The month review shows that the team spent 120% of the error budget. The release manager asks if the Friday feature release can go out. You must fix the alerts and answer the release question with a rule that the team agreed before the incident.',
    },
  ],
  segments: [
    {
      id: '26.2.s1',
      heading: 'Burn rate',
      blocks: [
        {
          kind: 'p',
          text: 'The {{term:burn-rate}} is the observed error ratio ÷ (1 − {{term:slo}}). At burn rate 1, the {{term:error-budget}} lasts exactly one window. The time to spend the full budget is the window ÷ the burn rate.',
        },
        {
          kind: 'p',
          text: '{{term:budget-consumption|Budget consumption}} in a period t is burn rate × t ÷ window. At 99.9%, an error ratio of 0.4% is burn rate 4, so the 30-day budget lasts 7.5 days.',
        },
        {
          kind: 'metric',
          chart: {
            title: 'Error budget remaining at a constant burn rate, 30-day window',
            unit: '% of budget',
            x: ['day 0', 'day 2.5', 'day 5', 'day 7.5', 'day 10', 'day 15', 'day 20', 'day 25', 'day 30'],
            series: [
              { label: 'burn rate 1', points: [100, 92, 83, 75, 67, 50, 33, 17, 0] },
              { label: 'burn rate 4', points: [100, 67, 33, 0, 0, 0, 0, 0, 0] },
              { label: 'burn rate 6', points: [100, 50, 0, 0, 0, 0, 0, 0, 0] },
              { label: 'burn rate 14.4', points: [100, 0, 0, 0, 0, 0, 0, 0, 0] },
            ],
          },
        },
        {
          kind: 'ask',
          question: 'A full outage makes every request fail. What is the burn rate at an SLO of 99.9%?',
          answer:
            'The error ratio is 1, so the burn rate is 1 ÷ 0.001 = 1,000. The full 30-day budget is gone in 30 days ÷ 1,000 ≈ 43 minutes.',
        },
      ],
    },
    {
      id: '26.2.s2',
      heading: 'One threshold fails',
      blocks: [
        {
          kind: 'p',
          text: 'A low threshold on a short window pages on short spikes that use little budget. A high threshold misses a slow leak. A long window has a long {{term:detection-time|detection time}} and keeps firing after recovery, so the {{term:alert-reset-time}} is long.',
        },
        {
          kind: 'p',
          text: 'For a constant burn rate B and a threshold T on a long window L, the alert fires after T × L ÷ B. If B is lower than T, the alert never fires.',
        },
        {
          kind: 'table',
          head: ['Rule', 'False pages', 'Finds a slow leak', 'Detection time', 'Reset after recovery'],
          rows: [
            ['Ratio > 0.1% over 5 m', 'Many', 'Yes', 'Fast', 'Fast'],
            ['Ratio > 5% over 5 m', 'Few', 'No', 'Fast for outages only', 'Fast'],
            ['Burn > 1 over 3 d only', 'Few', 'Yes', 'Hours', 'Days'],
            ['Long AND short window, several burn rates', 'Few', 'Yes, as a ticket', 'About 1 minute for outages', 'Minutes'],
          ],
        },
        {
          kind: 'ask',
          question: 'A burn rate of 4 meets a rule with threshold 14.4 on a 1-hour window. When does the rule fire?',
          answer:
            'Never. The ratio in the window cannot pass 14.4 × 0.001 while the real burn is 4 × 0.001. A slower rule must catch this leak.',
        },
      ],
    },
    {
      id: '26.2.s3',
      heading: 'Multi-window, multi-burn-rate',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:multi-window-burn-rate-alert}} uses several rules. Each rule fires only when the burn rate is above its threshold on a long window AND on a {{term:short-window}}. The short window is 1/12 of the long one.',
        },
        {
          kind: 'table',
          head: ['Budget spent', 'Long window', 'Short window', 'Burn rate', 'Action'],
          rows: [
            ['2% in 1 hour', '1 h', '5 m', '14.4', '{{term:page-alert|Page}}'],
            ['5% in 6 hours', '6 h', '30 m', '6', 'Page'],
            ['10% in 3 days', '3 d', '6 h', '1', '{{term:ticket-alert|Ticket}}'],
          ],
        },
        { kind: 'diagram', diagramId: 'd26-2-multiwindow', caption: 'Step through a full outage and its recovery.' },
        {
          kind: 'artifact',
          artifact: {
            title: 'Fast-burn page rule, correct form',
            language: 'yaml',
            lines: [
              '- record: svc:error_ratio:rate1h',
              '  expr: sum by (service) (rate(http_errors_total[1h])) / sum by (service) (rate(http_requests_total[1h]))',
              '- alert: BudgetBurnFast',
              '  expr: svc:error_ratio:rate1h > (14.4 * 0.001) and svc:error_ratio:rate5m > (14.4 * 0.001)',
              '  for: 2m',
              '  labels: { severity: page }',
            ],
          },
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'Compute the ratio as a sum of errors over a sum of requests, in a recording rule. An average of per-instance ratios gives an idle instance the same weight as a busy one. Multiply the burn rate by (1 − SLO), never by the SLO.',
        },
      ],
    },
    {
      id: '26.2.s4',
      heading: 'Low traffic',
      blocks: [
        {
          kind: 'p',
          text: 'At low traffic, a few failures make a large ratio. At 2 requests per minute, the 1-hour window holds 120 requests. 3 failures in that hour are a 2.5% ratio, which is burn rate 25. The same 3 failures at 1,000 requests per minute are burn rate 0.05.',
        },
        {
          kind: 'list',
          items: [
            'Add a {{term:minimum-event-count}} to the expression, for example `and sum by (service) (increase(http_requests_total[1h])) > 600`. Keep the same labels on both sides of `and`, or the rule matches nothing.',
            'Add synthetic traffic, so that the window always has enough events.',
            'Send a ticket instead of a page for a service with very low traffic.',
          ],
        },
        {
          kind: 'ask',
          question: 'Why not raise the burn-rate threshold for the night only?',
          answer:
            'A higher threshold also hides a real full outage at night, which still harms the few users. A minimum event count removes the noise and keeps the outage page.',
        },
      ],
    },
    {
      id: '26.2.s5',
      heading: 'Error-budget policy',
      blocks: [
        {
          kind: 'p',
          text: 'An {{term:error-budget-policy}} turns the budget into release decisions. The team and the product owner agree on it before an incident. Then nobody argues about the rule during the incident.',
        },
        {
          kind: 'list',
          items: [
            'Budget left: release as normal.',
            'Budget spent in the rolling window: a {{term:feature-freeze}}. Ship only reliability and security fixes until the budget recovers.',
            'One incident uses more than 20% of the budget: write a postmortem with at least one action item.',
            'The policy names who can grant a {{term:budget-exception}}, and the exception is recorded.',
          ],
        },
        { kind: 'diagram', diagramId: 'd26-2-budget-policy', caption: 'Step through the release decision.' },
        {
          kind: 'ask',
          question: 'Why must the freeze allow reliability fixes?',
          answer:
            'The fix is the way to stop the burn. A freeze of all deploys keeps the bug in production, so the budget stays spent and the service stays worse for users.',
        },
      ],
    },
  ],
  worked: {
    title: 'Burn rate, detection, and the release decision for payments-api',
    problem: [
      {
        kind: 'p',
        text: 'Compute the `payments-api` burn rate during the leak. Find which multi-window rule catches it, and when. Predict the page for a full outage. Then give the release decision. SLO: 99.9%, rolling 30 days. Leak: 0.4% of requests for 9 days.',
      },
    ],
    steps: [
      { text: 'Allowed error ratio: 1 − 0.999 = 0.001.', fade: 0 },
      { text: 'Burn rate of the leak: 0.004 ÷ 0.001 = 4.', fade: 1 },
      { text: 'Budget used in 9 days: 4 × 9 ÷ 30 = 1.2, which is 120% of the budget.', fade: 1 },
      {
        text: 'Which rule fires: burn rate 4 is below 14.4 and below 6, so the pages never fire. The 1x ticket on 3 days fires after 1 × 72 h ÷ 4 = 18 hours.',
        fade: 0,
      },
      {
        text: 'Full outage: burn rate 1,000. The 1-hour ratio passes 14.4 × 0.001 after 14.4 ÷ 1,000 × 60 min ≈ 52 s, and the 5-minute ratio after about 4 s. The page fires in about 1 minute, plus `for`, evaluation, and `group_wait`.',
        fade: 2,
      },
      {
        text: 'Release decision: the budget is spent. Freeze the Friday feature release, and ship only the retry-config fix.',
        fade: 0,
      },
    ],
    result:
      'With the three rules, the leak opens a ticket after 18 hours instead of being found 9 days later. A full outage pages in about a minute. The policy holds the feature and lets the fix go out.',
  },
  failureModes: [
    {
      title: 'No short window',
      symptom: 'The page keeps firing after the mitigation. Responders cannot tell if the rollback worked.',
      signals:
        'The alert still fires 55 minutes after the error ratio returned to 0.05%. The rule expression has only `rate(...[1h])`, and the alert history shows one long firing period.',
      fix: 'AND the long window with a short window of 1/12 of its length, for example 1 hour with 5 minutes.',
    },
    {
      title: 'Wrong threshold math',
      symptom: 'A full outage of 20 minutes sends no page.',
      signals:
        'The rule is `payments:error_ratio:rate1h > 14.4 * 0.999`. The threshold is 14.39, so the rule needs an error ratio above 1,438%, which cannot happen.',
      fix: 'Multiply the burn rate by (1 − SLO): `> 14.4 * 0.001`. Add a rule test with `promtool test rules` that feeds a full outage and expects the alert.',
    },
    {
      title: 'Low-traffic pages',
      symptom: 'On-call gets pages at 03:00 that nobody can act on.',
      signals:
        'Each page has fewer than 10 failed requests. Traffic is 2 requests per minute, so 3 failures in an hour show burn rate 25 on the 1-hour window.',
      fix: 'Add a minimum request count to the rule, or send a ticket for low-traffic services. Add synthetic traffic if the service needs a page at night.',
    },
  ],
  drill: {
    id: '26.2.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'c'],
    prompt:
      'An agent wrote burn-rate alerts and an error-budget policy for `payments-api` (SLO 99.9%, rolling 30 days, 12 instances). Review both. Mark each line that makes an alert or a release decision wrong.',
    artifact: {
      title: 'rules/payments-slo.rules.yaml and the policy note',
      language: 'yaml',
      lines: [
        '# rules/payments-slo.rules.yaml (agent output)',
        'groups:',
        '  - name: payments-slo-recording',
        '    interval: 30s',
        '    rules:',
        '      - record: payments:error_ratio:rate5m',
        '        expr: avg by (service) (rate(http_errors_total{service="payments-api"}[5m]) / rate(http_requests_total{service="payments-api"}[5m]))',
        '      - record: payments:error_ratio:rate30m',
        '        expr: avg by (service) (rate(http_errors_total{service="payments-api"}[30m]) / rate(http_requests_total{service="payments-api"}[30m]))',
        '      - record: payments:error_ratio:rate1h',
        '        expr: avg by (service) (rate(http_errors_total{service="payments-api"}[1h]) / rate(http_requests_total{service="payments-api"}[1h]))',
        '      - record: payments:error_ratio:rate6h',
        '        expr: avg by (service) (rate(http_errors_total{service="payments-api"}[6h]) / rate(http_requests_total{service="payments-api"}[6h]))',
        '  - name: payments-slo-alerts',
        '    rules:',
        '      - alert: PaymentsBudgetBurnFast',
        '        expr: payments:error_ratio:rate1h > (14.4 * 0.001)',
        '        for: 2m',
        '        labels: { severity: page }',
        '        annotations:',
        '          runbook_url: https://runbooks.internal/payments/budget-burn',
        '      - alert: PaymentsBudgetBurnSlow',
        '        expr: payments:error_ratio:rate6h > (6 * 0.001) and payments:error_ratio:rate30m > (6 * 0.001)',
        '        for: 2m',
        '        labels: { severity: page }',
        '        annotations:',
        '          runbook_url: https://runbooks.internal/payments/budget-burn',
        '',
        '# docs/payments-error-budget-policy.md (agent output)',
        '# 1. Budget left in the rolling 30-day window: release as normal.',
        '# 2. Budget spent: freeze all deploys to payments-api until the budget recovers.',
        '# 3. One incident uses more than 20% of the budget: postmortem with an action item.',
        '# 4. Exceptions: the payments product owner, recorded in the release ticket.',
      ],
    },
    defects: [
      {
        lines: [17],
        title: 'The fast-burn page has no short window',
        why: 'The page keeps firing for up to an hour after recovery, so responders cannot see if the mitigation worked. A short spike late in the hour also keeps it on.',
        fix: 'Add `and payments:error_ratio:rate5m > (14.4 * 0.001)` to the expression.',
      },
      {
        lines: [7, 9, 11, 13],
        title: 'The ratio is an average of per-instance ratios',
        why: 'An instance with 2 requests and 1 error counts as 50%, with the same weight as a busy instance at 0.1%. One idle instance can page, and one bad busy instance can be hidden by eleven good ones.',
        fix: 'Use `sum by (service) (rate(http_errors_total[1h])) / sum by (service) (rate(http_requests_total[1h]))` for each window.',
      },
      {
        lines: [31],
        title: 'The freeze blocks the fix',
        why: 'A freeze of all deploys keeps the retry bug in production. The budget stays spent, and users keep getting errors.',
        fix: 'Freeze feature releases only. Allow reliability and security fixes, and roll back changes.',
      },
    ],
    decoys: [
      {
        lines: [18, 24],
        why: 'A short `for` on a two-window rule adds about 2 minutes and stops a page from one noisy evaluation. This is acceptable.',
      },
      {
        lines: [23],
        why: 'Burn rate 6 on 6 hours with 30 minutes is the standard second page rule: 5% of the budget in 6 hours.',
      },
    ],
    explanation:
      'The three defects interact. The averaged ratio makes the fast page noisy. The missing short window makes it slow to reset. The policy then blocks the fix that would stop the burn. Also check that a 1x ticket rule on 3 days exists, because nothing here catches a slow leak.',
  },
  retrieval: [
    {
      id: '26.2.r1',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d', 'a'],
      prompt:
        'A service has an SLO of 99.9% over 30 days. A constant 0.25% of requests start to fail. The ticket rule is "burn rate > 1 on 3 days AND on 6 hours". The windows held no errors before. After how many hours does the ticket rule fire?',
      unit: 'hours',
      answer: 28.8,
      tolerance: { kind: 'abs', value: 1.5 },
      steps: [
        'Burn rate: 0.0025 ÷ 0.001 = 2.5.',
        'Long window: fires after T × L ÷ B = 1 × 72 h ÷ 2.5 = 28.8 h.',
        'Short window: 1 × 6 h ÷ 2.5 = 2.4 h, which is earlier.',
        'Both must be true, so the rule fires after about 28.8 hours.',
      ],
      explanation:
        'The long window decides the detection time for a slow leak. In 28.8 hours, burn rate 2.5 spends 2.5 × 28.8 ÷ 720 = 10% of the budget, which is the design point of this rule.',
    },
    {
      id: '26.2.r2',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a', 'e'],
      prompt:
        'A full outage runs from 10:00 to 10:10. Rule A is "burn rate > 14.4 on 1 hour". Rule B is "burn rate > 14.4 on 1 hour AND on 5 minutes". When does each rule stop firing?',
      options: [
        {
          id: 'a',
          text: 'Rule A at about 11:00, rule B at about 10:15.',
          correct: true,
          why: 'Rule A stays true while the outage minutes are inside the 1-hour window. Rule B stops when the 5-minute ratio drops below 1.44%, a few minutes after recovery.',
        },
        {
          id: 'b',
          text: 'Both at about 10:10, when the errors stop.',
          correct: false,
          why: 'A rate over a window keeps the past errors until they leave the window. No window rule resets at the moment of recovery.',
        },
        {
          id: 'c',
          text: 'Both at about 11:00.',
          correct: false,
          why: 'Rule B needs both windows. The 5-minute window forgets the outage at about 10:15, so the AND is false.',
        },
        {
          id: 'd',
          text: 'Rule A at about 10:15, rule B at about 11:00.',
          correct: false,
          why: 'This reverses the effect. Adding a condition with AND can only make a rule stop earlier.',
        },
      ],
      explanation:
        'The short window exists for the reset time. Responders need the page to stop soon after the mitigation, so that they know it worked.',
    },
    {
      id: '26.2.r3',
      type: 'choice',
      exercise: 'tradeoff',
      justify: true,
      proofs: ['c', 'e'],
      prompt:
        'The `payments-api` error budget is spent, with 9 days left before the incident leaves the rolling window. The Friday release has a new refund feature and the fix for the retry bug that caused the burn. The policy is the standard one. What do you decide?',
      options: [
        {
          id: 'a',
          text: 'Split the release. Ship the retry fix now, and hold the refund feature until the budget recovers or the owner records an exception.',
          correct: true,
          why: 'The fix stops the burn, so it must ship. The feature adds new risk while the service has no budget left.',
        },
        {
          id: 'b',
          text: 'Ship the whole release, because it contains the fix.',
          correct: false,
          why: 'The feature rides on the fix and adds risk with no budget. This makes the policy meaningless.',
        },
        {
          id: 'c',
          text: 'Hold the whole release until the budget recovers.',
          correct: false,
          why: 'The bug keeps failing requests for 9 more days. The freeze then causes more harm than the risk it avoids.',
        },
        {
          id: 'd',
          text: 'Raise the SLO window to 90 days, so that budget is left again.',
          correct: false,
          why: 'Changing the target to pass the check hides the problem from the business. Change an SLO only for a user-need reason, with the owner.',
        },
      ],
      explanation:
        'The policy freezes features, not fixes. A good decision note states the rule, the split, and who can grant an exception for the feature.',
    },
    {
      id: '26.2.r4',
      type: 'choice',
      exercise: 'defect',
      proofs: ['b', 'a'],
      prompt:
        'An agent writes the page rule `payments:error_ratio:rate1h > 14.4 * 0.999 and payments:error_ratio:rate5m > 14.4 * 0.999` for an SLO of 99.9%. What happens during a full outage?',
      options: [
        {
          id: 'a',
          text: 'The rule never fires. The threshold is 14.39, so it needs an error ratio above 1,438%.',
          correct: true,
          why: 'An error ratio cannot be above 1. The burn rate must be multiplied by the allowed error ratio, 0.001.',
        },
        {
          id: 'b',
          text: 'The rule fires at once, on every evaluation.',
          correct: false,
          why: 'The threshold is very high, not very low. The rule cannot be true.',
        },
        {
          id: 'c',
          text: 'The rule works, because 0.999 and 0.001 give the same result for a ratio.',
          correct: false,
          why: 'They differ by a factor of 999. The threshold must be 0.0144 (1.44%).',
        },
        {
          id: 'd',
          text: 'The rule fires only after 14.4 hours.',
          correct: false,
          why: 'The 14.4 is a burn-rate multiplier, not a time. With this threshold, the rule never fires.',
        },
      ],
      explanation:
        'Test SLO rules with a synthetic outage in `promtool test rules`. A rule that cannot fire looks fine on a dashboard until the real outage.',
    },
    {
      id: '26.2.r5',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c'],
      prompt:
        'An internal admin API gets about 2 requests per minute at night. Its fast-burn page (1 hour AND 5 minutes) fires at 03:00 with 3 failed requests in the hour. During the day, it gets 2,000 requests per minute. What do you change?',
      options: [
        {
          id: 'a',
          text: 'Add a minimum request count to the page rule, for example more than 600 requests in the hour.',
          correct: true,
          why: 'The night hour holds about 120 requests, so it cannot page. A real outage in the day still pages in about a minute. Add synthetic traffic if the service needs a page for a full outage at night.',
        },
        {
          id: 'b',
          text: 'Remove the fast-burn page and keep only the 3-day ticket.',
          correct: false,
          why: 'A full outage during the day then waits hours for a ticket. The noise is at night only, so fix the noise, not the outage page.',
        },
        {
          id: 'c',
          text: 'Raise the SLO to 99.99%.',
          correct: false,
          why: 'A stricter SLO lowers the threshold and makes the noise worse.',
        },
        {
          id: 'd',
          text: 'Silence the alert from 00:00 to 06:00.',
          correct: false,
          why: 'A silence hides every alert at night, also the slow-burn rules and alerts for other symptoms. It also does not help on a quiet weekend day.',
        },
      ],
      explanation:
        'Low traffic makes each failure a large share of the window. A minimum event count, synthetic traffic, or a ticket solve this without hiding a real outage.',
    },
  ],
  checklist: [
    'The burn-rate threshold is multiplied by (1 − SLO), not by the SLO.',
    'Each page rule uses a long and a short window, with the short window about 1/12 of the long one.',
    'The ratio is a sum of errors over a sum of requests, not an average of per-instance ratios.',
    'A slow leak has a rule: a 1x burn-rate ticket on 3 days, or the same.',
    'A low-traffic service has a minimum event count or a ticket instead of a page.',
    'The error-budget policy freezes features but allows reliability and security fixes, and names who grants an exception.',
  ],
  glossary: [
    'burn-rate',
    'budget-consumption',
    'multi-window-burn-rate-alert',
    'short-window',
    'alert-reset-time',
    'minimum-event-count',
    'error-budget-policy',
    'feature-freeze',
    'budget-exception',
  ],
};
