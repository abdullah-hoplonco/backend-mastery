import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'alerting-rule',
    term: 'Alerting rule',
    definition:
      'A Prometheus rule with `expr`, `for`, `labels`, and `annotations`. Prometheus evaluates it at each evaluation interval, and every series in the result is one alert.',
    aws: 'CloudWatch alarm',
    gcp: 'Cloud Monitoring alerting policy',
    azure: 'Azure Monitor alert rule',
  },
  {
    id: 'alert-for-duration',
    term: '`for` duration',
    definition:
      'The time that the expression of a rule must stay true before the alert fires. It stops one short spike from paging, and it adds to the detection time.',
  },
  {
    id: 'alert-pending',
    term: 'Pending (alert state)',
    definition: 'The state of an alert whose expression is true but has not yet been true for the whole `for` duration. A pending alert sends nothing.',
  },
  {
    id: 'alert-firing',
    term: 'Firing (alert state)',
    definition: 'The state of an alert whose expression stayed true for the whole `for` duration. Prometheus sends it to Alertmanager.',
  },
  {
    id: 'keep-firing-for',
    term: '`keep_firing_for`',
    definition:
      'A rule setting that keeps an alert firing for a time after its expression becomes false. It stops an alert from resolving and firing again many times.',
  },
  {
    id: 'alertmanager',
    term: 'Alertmanager',
    definition:
      'The Prometheus component that receives firing alerts. It groups, deduplicates, and silences them, and routes them to receivers such as a pager or a ticket queue.',
    aws: 'Amazon SNS with CloudWatch alarms; Alertmanager in Amazon Managed Service for Prometheus',
    gcp: 'Cloud Monitoring notification channels',
    azure: 'Azure Monitor action groups',
  },
  {
    id: 'alert-grouping',
    term: 'Alert grouping',
    definition:
      'Alertmanager joins alerts with the same `group_by` label values into one notification. Forty instance alerts for one failure become one page.',
  },
  {
    id: 'group-wait',
    term: '`group_wait`',
    definition:
      'The time that Alertmanager waits after the first alert of a new group before it sends the notification, so that related alerts join it. The default is 30 s.',
  },
  {
    id: 'alert-route',
    term: 'Alert route',
    definition:
      'An Alertmanager rule that selects a receiver by label matchers, for example `severity="page"` to the pager and `severity="ticket"` to a queue.',
  },
  {
    id: 'page-alert',
    term: 'Page alert',
    definition: 'An alert that wakes a person now. Use it only for user impact that needs a human action within minutes.',
  },
  {
    id: 'ticket-alert',
    term: 'Ticket alert',
    definition: 'An alert that creates a work item for business hours. Use it for causes and slow trends that do not hurt users yet.',
  },
  {
    id: 'symptom-based-alert',
    term: 'Symptom-based alert',
    definition:
      'An alert on what users feel: error ratio, latency at the edge, or freshness of a pipeline. It fires for every cause, also for causes you did not predict.',
  },
  {
    id: 'cause-based-alert',
    term: 'Cause-based alert',
    definition:
      'An alert on a possible cause, such as CPU at 80% or one restart. It often fires with no user impact, and it misses causes nobody listed.',
  },
  {
    id: 'absent-data-alert',
    term: 'Absent-data alert',
    definition:
      'An alert that fires when a metric stops arriving, such as `up == 0` or `absent_over_time(...)`. Without it, a stopped service makes most rules silent.',
  },
  {
    id: 'promql-absent',
    term: '`absent()` and `absent_over_time()`',
    definition:
      'PromQL functions that return 1 when the selector has no series, now or over a time range. They turn missing data into an alert condition.',
  },
  {
    id: 'treat-missing-data',
    term: '`treat_missing_data`',
    definition:
      'The CloudWatch alarm setting for periods with no data: `missing` (default, goes to `INSUFFICIENT_DATA`), `notBreaching`, `breaching`, or `ignore`.',
    aws: 'CloudWatch alarm TreatMissingData',
  },
  {
    id: 'alert-fatigue',
    term: 'Alert fatigue',
    definition:
      'The state where on-call gets so many pages with no user impact that people stop reacting fast. Acknowledgment time rises, and real incidents wait.',
  },
  {
    id: 'alert-flapping',
    term: 'Flapping',
    definition: 'An alert that fires and resolves many times in a short period, because the value moves around the threshold.',
  },
  {
    id: 'detection-time',
    term: 'Detection time',
    definition:
      'The time from the start of the user impact to the notification. It adds the scrape interval, part of the rule window, the evaluation interval, `for`, and `group_wait`.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd25-alert-path',
    title: 'From a rule to a person',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'pr', kind: 'service', label: 'Prometheus', sub: 'eval every 1m', col: 0, row: 0 },
      { id: 'ru', kind: 'note', label: 'rule', sub: 'pending → firing', col: 1, row: 0 },
      { id: 'am', kind: 'service', label: 'Alertmanager', sub: 'group, route', col: 2, row: 0 },
      { id: 'pg', kind: 'external', label: 'pager', sub: 'severity=page', col: 3, row: 0 },
      { id: 'tq', kind: 'queue', label: 'ticket queue', sub: 'severity=ticket', col: 3, row: 1 },
    ],
    edges: [
      { id: 'a1', from: 'pr', to: 'ru', kind: 'sync', label: 'evaluate' },
      { id: 'a2', from: 'ru', to: 'am', kind: 'async', label: 'firing' },
      { id: 'a3', from: 'am', to: 'pg', kind: 'async', label: 'page' },
      { id: 'a4', from: 'am', to: 'tq', kind: 'async', label: 'ticket' },
    ],
    steps: [
      { caption: 'Prometheus evaluates the rule every minute. A true expression makes the alert `pending`.', active: ['pr', 'ru', 'a1'], packet: 'a1' },
      {
        caption: 'After the expression stays true for the whole `for` duration, the alert is `firing`, and Prometheus sends it.',
        active: ['ru', 'am', 'a2'],
        packet: 'a2',
      },
      {
        caption: 'Alertmanager waits `group_wait`, groups the alerts by service, and routes by `severity`.',
        active: ['am', 'pg', 'a3'],
        packet: 'a3',
      },
      { caption: 'Ticket alerts go to a queue for business hours. Nobody wakes up.', active: ['am', 'tq', 'a4'], packet: 'a4' },
    ],
  },
  {
    id: 'd25-symptom-cause',
    title: 'Page on symptoms, ticket on causes',
    cols: 2,
    rows: 4,
    nodes: [
      { id: 's0', kind: 'note', label: 'SYMPTOM: page', col: 0, row: 0 },
      { id: 's1', kind: 'note', label: 'error ratio', sub: '> 2% for 10m', col: 0, row: 1 },
      { id: 's2', kind: 'note', label: 'p99 at the edge', sub: '> target', col: 0, row: 2 },
      { id: 's3', kind: 'note', label: 'data freshness', sub: 'pipeline lag', col: 0, row: 3 },
      { id: 'c0', kind: 'note', label: 'CAUSE: ticket', col: 1, row: 0 },
      { id: 'c1', kind: 'note', label: 'CPU 80%', col: 1, row: 1 },
      { id: 'c2', kind: 'note', label: 'one restart', col: 1, row: 2 },
      { id: 'c3', kind: 'note', label: 'disk at 70%', col: 1, row: 3 },
    ],
    edges: [],
  },
  {
    id: 'd25-missing-data',
    title: 'A stopped service makes a ratio rule silent',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'sv', kind: 'service', label: 'checkout-api', col: 0, row: 0 },
      { id: 'pr', kind: 'service', label: 'Prometheus', sub: 'scrape 30 s', col: 1, row: 0 },
      { id: 'rr', kind: 'note', label: 'ratio rule', sub: 'no result', col: 2, row: 0 },
      { id: 'ur', kind: 'note', label: 'up == 0 rule', sub: 'for 5m', col: 2, row: 1 },
      { id: 'pg', kind: 'external', label: 'pager', col: 3, row: 1 },
    ],
    edges: [
      { id: 'm1', from: 'sv', to: 'pr', kind: 'reply', label: '/metrics' },
      { id: 'm2', from: 'pr', to: 'rr', kind: 'sync', label: 'evaluate' },
      { id: 'm3', from: 'pr', to: 'ur', kind: 'sync', label: 'evaluate' },
      { id: 'm4', from: 'ur', to: 'pg', kind: 'async', label: 'page' },
    ],
    steps: [
      { caption: 'Normal state: Prometheus scrapes `checkout-api`, and the ratio rule has a value.', active: ['sv', 'pr', 'm1'], packet: 'm1' },
      { caption: 'A bad config stops the service. Scrapes fail, and `up` becomes 0.', active: ['sv', 'pr'], failed: ['sv', 'm1'] },
      {
        caption: 'The ratio rule divides two empty results. It returns nothing, so the alert stays `inactive`. Silence looks healthy.',
        active: ['pr', 'rr', 'm2'],
        failed: ['rr'],
      },
      { caption: 'The `up == 0` rule has a result. After 5 minutes it fires and pages.', active: ['ur', 'pg', 'm3', 'm4'], packet: 'm4' },
    ],
  },
  {
    id: 'd25-detection-time',
    title: 'Detection time adds up',
    cols: 4,
    rows: 1,
    nodes: [
      { id: 't1', kind: 'note', label: 'window fills', sub: '≈ 1 min', col: 0, row: 0 },
      { id: 't2', kind: 'note', label: 'next evaluation', sub: '≤ 1 min', col: 1, row: 0 },
      { id: 't3', kind: 'note', label: 'for', sub: '10 min', col: 2, row: 0 },
      { id: 't4', kind: 'note', label: 'group_wait', sub: '30 s', col: 3, row: 0 },
    ],
    edges: [
      { id: 'd1', from: 't1', to: 't2', kind: 'sync' },
      { id: 'd2', from: 't2', to: 't3', kind: 'sync' },
      { id: 'd3', from: 't3', to: 't4', kind: 'sync' },
    ],
  },
];

export const lesson: Lesson = {
  id: '25.6',
  title: 'Alert design',
  minutes: 25,
  objectives: [
    'Find defects in agent alert rules (no duration, no absent-data alert, wrong aggregation, no runbook link), and rewrite one cause-based alert as a symptom-based alert.',
    'Predict the alert state when the metric stops, for a Prometheus rule and for a CloudWatch alarm with each `treat_missing_data` value.',
    'Estimate the worst-case detection time from scrape interval, rule window, `for` duration, and `group_wait`.',
  ],
  pretest: [
    {
      id: '25.6.p1',
      type: 'choice',
      exercise: 'predict',
      prompt: 'A rule has `for: 10m`. Its expression is true for 7 minutes, then false. What does on-call receive?',
      options: [
        {
          id: 'a',
          text: 'Nothing. The alert was `pending` for 7 minutes, then went back to `inactive`.',
          correct: true,
          why: 'An alert fires only when the expression stays true for the whole `for` duration. 7 minutes is not enough.',
        },
        {
          id: 'b',
          text: 'One page after 7 minutes.',
          correct: false,
          why: 'Pending alerts send nothing. Only firing alerts go to Alertmanager.',
        },
        {
          id: 'c',
          text: 'One page after 10 minutes, even though the condition ended.',
          correct: false,
          why: 'The timer resets when the expression becomes false. The rule does not remember the earlier 7 minutes.',
        },
        {
          id: 'd',
          text: 'A ticket instead of a page.',
          correct: false,
          why: 'The severity label selects the route of a firing alert. This alert never fired.',
        },
      ],
      explanation: '`for` filters short spikes. It also delays every real detection by the same time.',
    },
    {
      id: '25.6.p2',
      type: 'choice',
      exercise: 'recall',
      prompt: 'Why do teams page on the error ratio and not on CPU above 80%?',
      options: [
        {
          id: 'a',
          text: 'The error ratio measures user impact from every cause. High CPU often has no user impact, and many outages have normal CPU.',
          correct: true,
          why: 'A symptom alert fires for causes nobody listed, such as a slow dependency. A CPU alert pages at night for batch work that hurts nobody.',
        },
        {
          id: 'b',
          text: 'CPU metrics are not reliable.',
          correct: false,
          why: 'CPU metrics are accurate. The problem is that CPU does not tell you if users are affected.',
        },
        {
          id: 'c',
          text: 'Prometheus cannot alert on CPU.',
          correct: false,
          why: 'It can, from node or process metrics. The choice is about what deserves a page.',
        },
        {
          id: 'd',
          text: 'The error ratio is cheaper to compute.',
          correct: false,
          why: 'Both are cheap queries. Cost is not the reason.',
        },
      ],
      explanation: 'Page on symptoms. Show causes on the dashboard, or send them as tickets.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'In one week, `checkout-api` on-call gets 62 pages. 48 of them are `HighCPU` and `InstanceRestart` pages with no user impact. The on-call engineer starts to ignore pages.',
    },
    {
      kind: 'p',
      text: 'On Friday, the service stops sending metrics after a bad config. The error-ratio alert gets no data and stays silent for 40 minutes while checkout is down.',
    },
  ],
  segments: [
    {
      id: '25.6.s1',
      heading: 'Anatomy of a rule',
      blocks: [
        {
          kind: 'p',
          text: 'An {{term:alerting-rule|alerting rule}} has `expr`, `for`, `labels`, and `annotations`. The alert is {{term:alert-pending|pending}} while `expr` is true. It is {{term:alert-firing|firing}} after `expr` stays true for the whole {{term:alert-for-duration|`for` duration}}. {{term:keep-firing-for|`keep_firing_for`}} keeps it firing for a short time after recovery.',
        },
        {
          kind: 'p',
          text: '`labels.severity` selects the {{term:alert-route|route}}: a {{term:page-alert|page}} wakes a person, and a {{term:ticket-alert|ticket}} goes to a queue. `annotations` hold the summary, the dashboard link, and `runbook_url`. {{term:alertmanager|Alertmanager}} does {{term:alert-grouping|grouping}} by `group_by`, waits {{term:group-wait|`group_wait`}}, deduplicates, and routes.',
        },
        { kind: 'diagram', diagramId: 'd25-alert-path', caption: 'Step through the path of one alert.' },
        {
          kind: 'artifact',
          artifact: {
            title: 'A complete page rule (Prometheus 3.x)',
            language: 'yaml',
            lines: [
              '- alert: CheckoutHighErrorRatio',
              '  expr: |',
              '    (sum(rate(http_requests_total{job="checkout-api", status=~"5.."}[5m]))',
              '      / sum(rate(http_requests_total{job="checkout-api"}[5m])) > 0.02)',
              '    and sum(rate(http_requests_total{job="checkout-api"}[5m])) > 1',
              '  for: 10m',
              '  keep_firing_for: 5m',
              '  labels: { severity: page, service: checkout-api }',
              '  annotations:',
              '    summary: "More than 2% of checkout requests fail"',
              '    dashboard: "https://grafana.example.internal/d/checkout-api"',
              '    runbook_url: "https://runbooks.example.internal/checkout/high-error-ratio"',
            ],
          },
        },
      ],
    },
    {
      id: '25.6.s2',
      heading: 'Symptoms, not causes',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:symptom-based-alert|symptom-based alert}} pages on what users feel: the error ratio, the latency at the edge, or the data freshness of a pipeline. A {{term:cause-based-alert|cause-based alert}}, such as CPU at 80% or one restart, does not always mean user impact. Show causes on the dashboard, or send them as tickets.',
        },
        { kind: 'diagram', diagramId: 'd25-symptom-cause', caption: 'The left column pages. The right column waits for business hours.' },
        {
          kind: 'p',
          text: 'Rewrite "CPU > 80% for 5m" as "5xx ratio > 2% for 10m, and more than 1 request/s". A common target is at most two incidents per 12-hour on-call shift. More pages cause {{term:alert-fatigue|alert fatigue}}. Burn-rate alerts against an SLO are the next step (26.2).',
        },
      ],
    },
    {
      id: '25.6.s3',
      heading: 'Missing data is not "OK"',
      blocks: [
        {
          kind: 'p',
          text: 'When the service stops sending metrics, a ratio query returns no result, and a rule with no result never fires. Add an {{term:absent-data-alert|absent-data alert}}: `up{job="checkout-api"} == 0`, or {{term:promql-absent|`absent_over_time()`}} for a metric that must exist.',
        },
        { kind: 'diagram', diagramId: 'd25-missing-data', caption: 'Step 3 is the silent outage. Step 4 is the rule that catches it.' },
        {
          kind: 'table',
          head: ['CloudWatch `treat_missing_data`', 'State with no data', 'Effect'],
          rows: [
            ['`missing` (default)', '`INSUFFICIENT_DATA`', 'No notification unless you add an action for that state'],
            ['`notBreaching`', '`OK`', 'Silence looks healthy: a stopped service never alarms'],
            ['`breaching`', '`ALARM`', 'Silence alarms: right for heartbeats, wrong for sparse counts'],
            ['`ignore`', 'Keeps the current state', 'A stopped service keeps its last state'],
          ],
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'The {{term:treat-missing-data|`treat_missing_data`}} choice depends on the metric. ALB `HTTPCode_Target_5XX_Count` has no data point when the count is zero. `breaching` on that metric alarms on every quiet minute.',
        },
        {
          kind: 'ask',
          question: 'The error-ratio alert is firing. Then the service crashes and Prometheus can no longer scrape it. What happens to the alert?',
          answer:
            'The `[5m]` windows still hold old samples for up to 5 minutes. After that, the expression returns no result, and the alert resolves after `keep_firing_for`. On-call sees "resolved" while the outage gets worse. Only an absent-data alert shows the real state.',
        },
      ],
    },
    {
      id: '25.6.s4',
      heading: 'Aggregation and duration',
      blocks: [
        {
          kind: 'list',
          items: [
            '`avg` across instances hides one bad instance. An `avg` of a p99 summary quantile is wrong (25.2).',
            'A rule with no `by` merges all services into one value.',
            'A rule per instance makes 40 pages for one failure. Aggregate by service, and group in Alertmanager.',
            '`for: 0s` pages on one short spike and causes {{term:alert-flapping|flapping}}. A very long `for` delays detection.',
          ],
        },
        {
          kind: 'p',
          text: 'The {{term:detection-time|detection time}} adds up. It is part of the rule window, plus up to one scrape interval, plus up to one evaluation interval, plus `for`, plus `group_wait`.',
        },
        { kind: 'diagram', diagramId: 'd25-detection-time', caption: 'With `for: 10m`, most of the detection time is the `for` duration.' },
      ],
    },
  ],
  worked: {
    title: 'Rewrite HighCPU as a symptom page and estimate its detection time',
    problem: [
      {
        kind: 'artifact',
        artifact: {
          title: 'Current rule',
          language: 'yaml',
          lines: [
            '- alert: HighCPU',
            '  expr: avg by (instance) (rate(process_cpu_seconds_total{job="checkout-api"}[5m])) > 0.8',
            '  for: 5m',
            '  labels: { severity: page }',
          ],
        },
      },
    ],
    steps: [
      { text: 'State the user symptom: checkout requests fail or are slow.', fade: 0 },
      {
        text: 'Write `expr` as the 5xx ratio over 5 minutes, `> 0.02`, `and` a total rate `> 1` request/s so that low traffic does not page.',
        fade: 1,
      },
      { text: 'Set `for: 10m`, `severity: page`, `runbook_url`, and the dashboard link.', fade: 0 },
      { text: 'Add the absent-data rule `up{job="checkout-api"} == 0` with `for: 5m` and `severity: page`.', fade: 1 },
      { text: 'Move `HighCPU` to `severity: ticket`, and keep CPU on the saturation row of the dashboard.', fade: 0 },
      {
        text: 'Estimate: errors jump from 0.2% to 10%. The 5-minute ratio passes 2% after about 1 minute. Add up to 30 s for the scrape and up to 1 minute for the evaluation. Add 10 minutes of `for` and 30 s of `group_wait`. The total is about 13 minutes.',
        fade: 2,
      },
    ],
    result:
      'One symptom page with a traffic floor, one absent-data page, and CPU as a ticket. Worst-case detection is about 13 minutes, set mostly by `for`.',
  },
  failureModes: [
    {
      title: 'Silent outage',
      symptom: 'Checkout is down for 40 minutes, and nobody is paged.',
      signals:
        'No data points for `http_requests_total` for 40 minutes. The error-ratio alert state is `inactive`. The CloudWatch alarm on the same service has `treat_missing_data = "notBreaching"`.',
      fix: 'Add an absent-data alert. For heartbeat metrics, set `breaching` or add an action on `INSUFFICIENT_DATA`.',
    },
    {
      title: 'Alert fatigue',
      symptom: 'On-call reacts slowly to real incidents.',
      signals: '62 pages per week, 77% with no user impact. Acknowledgment time goes from 2 to 14 minutes.',
      fix: 'Move cause alerts to tickets, and group by service. Delete alerts that nobody acted on in 30 days.',
    },
    {
      title: 'Flapping',
      symptom: 'The same alert pages and resolves many times, and people stop reading it.',
      signals: 'The alert fires and resolves 9 times in an hour. The rule has `for: 0s`, and the value moves around the threshold.',
      fix: 'Add `for` and `keep_firing_for`. Alert on a ratio over a longer window.',
    },
  ],
  drill: {
    id: '25.6.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt:
      'An agent wrote the alerting rules and the Alertmanager route for `checkout-api`, which runs on 40 instances. The team policy says every page needs a runbook. Mark every line that blocks approval.',
    artifact: {
      title: 'rules/checkout.yaml and alertmanager.yml',
      language: 'yaml',
      lines: [
        '# rules/checkout.yaml (agent output)',
        'groups:',
        '  - name: checkout-api',
        '    interval: 1m',
        '    rules:',
        '      - alert: CheckoutHighErrorRatio',
        '        expr: |',
        '          sum(rate(http_requests_total{job="checkout-api", status=~"5.."}[5m]))',
        '            / sum(rate(http_requests_total{job="checkout-api"}[5m])) > 0.02',
        '        labels:',
        '          severity: page',
        '        annotations:',
        '          summary: "Checkout 5xx ratio above 2%"',
        '          dashboard: "https://grafana.example.internal/d/checkout-api"',
        '      - alert: CheckoutHighLatency',
        '        expr: avg(http_request_duration_seconds{job="checkout-api", quantile="0.99"}) > 1.5',
        '        for: 10m',
        '        labels:',
        '          severity: page',
        '        annotations:',
        '          summary: "Checkout p99 above 1.5 s"',
        '      - alert: DiskUsageHigh',
        '        expr: max by (instance) (1 - node_filesystem_avail_bytes{mountpoint="/"} / node_filesystem_size_bytes{mountpoint="/"}) > 0.70',
        '        for: 30m',
        '        labels:',
        '          severity: ticket',
        '        annotations:',
        '          summary: "Root disk above 70% on {{ $labels.instance }}"',
        '',
        '# alertmanager.yml (route excerpt)',
        'route:',
        '  receiver: checkout-tickets',
        '  group_by: [alertname, service]',
        '  group_wait: 30s',
        '  routes:',
        '    - matchers: [severity="page"]',
        '      receiver: checkout-pager',
      ],
    },
    defects: [
      {
        lines: [6, 9],
        title: 'The error-ratio page has no `for`',
        why: 'With no `for`, the alert fires on the first evaluation where the ratio is above 2%. One minute of a deploy or a short spike pages a person, and the alert flaps around the threshold.',
        fix: 'Add `for: 10m` and `keep_firing_for: 5m`. Add a traffic floor: `and sum(rate(http_requests_total{job="checkout-api"}[5m])) > 1`.',
      },
      {
        lines: [3, 5],
        title: 'No absent-data rule',
        why: 'If the service stops or is not scraped, both page rules return no result and stay silent. A full outage looks like a quiet night.',
        fix: 'Add `CheckoutDown`: `up{job="checkout-api"} == 0` or `absent_over_time(http_requests_total{job="checkout-api"}[5m])`, with `for: 5m` and `severity: page`.',
      },
      {
        lines: [16],
        title: 'Averaged summary quantile',
        why: 'The rule averages the p99 of 40 instances. One instance at 5 s and 39 at 200 ms average to 320 ms, so the alert never fires for one bad instance or zone.',
        fix: 'Use the histogram: `histogram_quantile(0.99, sum by (le) (rate(http_request_duration_seconds_bucket{job="checkout-api"}[5m]))) > 1.5`.',
      },
      {
        lines: [12, 20],
        title: 'Page alerts have no `runbook_url`',
        why: 'The policy requires a runbook for each page. At 03:00, on-call gets a page with a summary and no first step, so the time to the first action grows.',
        fix: 'Add `runbook_url` to each page rule, and link each runbook back to the dashboard.',
      },
    ],
    decoys: [
      {
        lines: [26, 27, 28],
        why: '`DiskUsageHigh` at 70% is a ticket with a clear summary and no runbook. A ticket does not wake anyone, and the runbook policy covers pages only. Per-instance grouping is right for a per-host disk.',
      },
      {
        lines: [33, 34],
        why: 'Grouping by alert name and service, with the default `group_wait` of 30 s, joins the alerts of one failure into one notification. This is correct.',
      },
    ],
    explanation:
      'The defects interact. The error-ratio page fires on short spikes during normal deploys, which teaches on-call to ignore it. The latency page almost never fires, and nothing fires when the service stops. The result is noise and silence at the same time.',
  },
  retrieval: [
    {
      id: '25.6.r1',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'A CloudWatch alarm watches `HTTPCode_Target_5XX_Count` (Sum, 1-minute periods, 3 of 3 above 50) with `treat_missing_data = "notBreaching"`. The targets crash, and the ALB returns 502 itself. What does the alarm do?',
      options: [
        {
          id: 'a',
          text: 'It stays `OK`. The targets send no responses, so the target 5xx metric has no data, and missing data counts as not breaching.',
          correct: true,
          why: 'ALB-generated 502s go to `HTTPCode_ELB_5XX_Count`, not the target metric. The target metric goes silent, and `notBreaching` reads silence as healthy.',
        },
        {
          id: 'b',
          text: 'It goes to `ALARM` after 3 minutes.',
          correct: false,
          why: 'That needs data points above 50. The target metric has no data points at all.',
        },
        {
          id: 'c',
          text: 'It goes to `INSUFFICIENT_DATA` and pages.',
          correct: false,
          why: 'With `notBreaching`, missing data is treated as good, so the state stays `OK`. And `INSUFFICIENT_DATA` pages only with an action for that state.',
        },
        {
          id: 'd',
          text: 'It goes to `ALARM`, because missing data always alarms.',
          correct: false,
          why: 'Only `breaching` makes missing data alarm. The default is `missing`.',
        },
      ],
      explanation:
        'Alert on the edge metric (`HTTPCode_ELB_5XX_Count`, or a ratio of all 5xx), and add a heartbeat alarm that treats missing data as breaching.',
    },
    {
      id: '25.6.r2',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a', 'e'],
      prompt:
        'The Prometheus error-ratio alert for `checkout-api` is firing. Then all instances crash, and the scrapes fail. There is no absent-data rule. What does on-call see?',
      options: [
        {
          id: 'a',
          text: 'The alert resolves, because the ratio expression returns no result.',
          correct: true,
          why: 'When the rate windows hold no new samples, both rates are empty, and the division returns nothing. An empty result means not firing, so the alert resolves as the outage gets worse.',
        },
        {
          id: 'b',
          text: 'The alert keeps firing, because the last value was above 2%.',
          correct: false,
          why: 'Prometheus does not keep the last value forever. After `keep_firing_for`, if set, the alert resolves.',
        },
        {
          id: 'c',
          text: 'A new page for 100% errors.',
          correct: false,
          why: 'No samples means no errors are counted either. The service is not measured at all.',
        },
        {
          id: 'd',
          text: 'Nothing changes on the alert.',
          correct: false,
          why: 'The alert state does change: it resolves. That false "all clear" is the danger.',
        },
      ],
      explanation: 'Silence is not health. Pair every ratio page with an `up == 0` or `absent_over_time()` rule.',
    },
    {
      id: '25.6.r3',
      type: 'choice',
      exercise: 'tradeoff',
      justify: true,
      proofs: ['c'],
      prompt:
        '`HighCPU` (CPU above 85% for 10 minutes on any `checkout-api` instance) paged 21 times last month. Checkout had no user impact during any of them. What do you do with it? Write one sentence for your reason.',
      options: [
        {
          id: 'a',
          text: 'Change it to `severity: ticket`, and keep CPU on the saturation row. Make sure a symptom page covers checkout.',
          correct: true,
          why: 'It is a cause with no proven user impact. A ticket keeps the capacity signal for business hours, and the symptom page catches real impact.',
        },
        {
          id: 'b',
          text: 'Keep it as a page, and raise the threshold to 95%.',
          correct: false,
          why: 'It still pages on a cause. CPU at 95% from batch work hurts nobody, and an outage from a slow dependency has normal CPU.',
        },
        {
          id: 'c',
          text: 'Delete it with no replacement.',
          correct: false,
          why: 'CPU is still a useful capacity signal for planning. Move it, and keep a symptom page.',
        },
        {
          id: 'd',
          text: 'Keep it as a page, and add `for: 30m`.',
          correct: false,
          why: 'A longer `for` makes fewer pages, but every page is still not actionable.',
        },
      ],
      explanation:
        'Page only for user impact that needs a human now. Each page that needs no action teaches on-call to ignore the next one.',
    },
    {
      id: '25.6.r4',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'Scrape interval 30 s, evaluation interval 1 minute, rule window `[5m]`, `for: 5m`, `group_wait: 30s`. The 5xx ratio goes from 0.1% to 20% at once, and the threshold is 5%. Estimate the worst-case time in minutes from the start of the errors to the page.',
      unit: 'min',
      answer: 8,
      tolerance: { kind: 'ratio', factor: 2 },
      steps: [
        'Window: the 5-minute ratio passes 5% when about 25% of the window is at 20%: about 1.25 minutes.',
        'Scrape: up to 0.5 minutes before the new samples arrive.',
        'Evaluation: up to 1 minute until the next evaluation.',
        '`for`: 5 minutes. `group_wait`: 0.5 minutes.',
        'Total: 1.25 + 0.5 + 1 + 5 + 0.5 ≈ 8 minutes.',
      ],
      explanation: 'The `for` duration is usually the largest part. Set it from the detection target, not by habit.',
    },
    {
      id: '25.6.r5',
      type: 'choice',
      exercise: 'recall',
      proofs: ['b', 'c'],
      prompt: 'Which rule is the symptom-based page for a checkout API?',
      options: [
        {
          id: 'a',
          text: 'The 5xx ratio of checkout requests above 2% for 10 minutes, with more than 1 request/s.',
          correct: true,
          why: 'It measures what users feel, for any cause, with a traffic floor so that a few failures at night do not page.',
        },
        {
          id: 'b',
          text: 'More than 3 instance restarts in 10 minutes.',
          correct: false,
          why: 'Restarts are a cause. With enough instances, users may not notice them.',
        },
        {
          id: 'c',
          text: 'PostgreSQL CPU above 80% for 5 minutes.',
          correct: false,
          why: 'Database CPU is a cause. It belongs on the database dashboard or in a ticket.',
        },
        {
          id: 'd',
          text: 'Connection pool use above 90% on any instance.',
          correct: false,
          why: 'A full pool is a cause. It hurts users only when requests wait or fail, which the symptom alert shows.',
        },
      ],
      explanation: 'A symptom page fires for every cause, including causes nobody predicted. Cause signals help diagnosis after the page.',
    },
  ],
  checklist: [
    'Each page alert describes a user symptom, and cause alerts go to tickets.',
    'Each rule has a `for` duration that fits the detection target.',
    'There is an absent-data alert, and no CloudWatch alarm reads silence as healthy for a metric that must exist.',
    'Rules aggregate by service, with no averaged percentiles.',
    'Each page alert has a `runbook_url` and a dashboard link.',
  ],
  glossary: [
    'alerting-rule',
    'alert-for-duration',
    'alert-pending',
    'alert-firing',
    'keep-firing-for',
    'alertmanager',
    'alert-grouping',
    'group-wait',
    'alert-route',
    'page-alert',
    'ticket-alert',
    'symptom-based-alert',
    'cause-based-alert',
    'absent-data-alert',
    'promql-absent',
    'treat-missing-data',
    'alert-fatigue',
    'alert-flapping',
    'detection-time',
  ],
};
