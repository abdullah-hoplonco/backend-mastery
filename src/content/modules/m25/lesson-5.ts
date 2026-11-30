import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'service-dashboard',
    term: 'Service dashboard',
    definition:
      'The first page that on-call opens for one service. It goes from what users feel, to the resources of the service, to its dependencies and queues.',
    aws: 'CloudWatch dashboard; Amazon Managed Grafana',
    gcp: 'Cloud Monitoring dashboard',
    azure: 'Azure Monitor workbook or dashboard; Azure Managed Grafana',
  },
  {
    id: 'dashboard-panel',
    term: 'Panel',
    definition:
      'One graph or number on a dashboard, made by one query. It shows only what its query aggregates, with a unit and a title.',
  },
  {
    id: 'golden-signals',
    term: 'Golden signals',
    definition:
      'Four signals for a user-facing service: latency, traffic, errors, and saturation. The RED method covers the first three for each request path.',
  },
  {
    id: 'saturation-panel',
    term: 'Saturation panel',
    definition:
      'A panel that shows how full a resource of the service is: CPU, memory, connection pool in use and wait time, or event-loop lag.',
  },
  {
    id: 'dependency-panel',
    term: 'Dependency panel',
    definition:
      'A panel that shows the latency and errors of calls to one dependency, measured on the caller side. It shows a slow dependency even when the service itself looks normal.',
  },
  {
    id: 'metric-breakdown',
    term: 'Breakdown (by zone or instance)',
    definition:
      'A second panel that splits a fleet total by zone, instance, or version. It shows a fault that one total line hides.',
  },
  {
    id: 'change-annotation',
    term: 'Annotation (change event)',
    definition:
      'A vertical marker on every panel at the time of a deploy, a flag change, or a config change. It puts the most likely cause next to the symptom.',
  },
  {
    id: 'rate-window',
    term: 'Rate window',
    definition:
      'The range in `rate(x[5m])`. It must cover several scrapes, about 4 times the scrape interval. A very long window smooths a short outage away.',
  },
  {
    id: 'exemplar',
    term: 'Exemplar',
    definition:
      'A trace ID stored next to a histogram bucket sample. It links a slow bucket on a panel to one real trace of that latency.',
  },
  {
    id: 'dashboard-as-code',
    term: 'Dashboard as code',
    definition:
      'A dashboard kept as JSON or generated code in Git, reviewed and deployed with the service, so that changes are visible and reversible.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd25-dashboard-layout',
    title: 'Service dashboard, from users down',
    cols: 4,
    rows: 4,
    nodes: [
      { id: 'r1a', kind: 'note', label: 'request rate', sub: 'req/s', col: 0, row: 0 },
      { id: 'r1b', kind: 'note', label: 'error ratio', sub: '% incl. LB 5xx', col: 1, row: 0 },
      { id: 'r1c', kind: 'note', label: 'latency', sub: 'p50 p95 p99', col: 2, row: 0 },
      { id: 'r1d', kind: 'note', label: 'by zone', sub: 'breakdown', col: 3, row: 0 },
      { id: 'r2a', kind: 'note', label: 'CPU', col: 0, row: 1 },
      { id: 'r2b', kind: 'note', label: 'memory', col: 1, row: 1 },
      { id: 'r2c', kind: 'note', label: 'pool wait p99', sub: 'in use / max', col: 2, row: 1 },
      { id: 'r2d', kind: 'note', label: 'event-loop lag', col: 3, row: 1 },
      { id: 'r3a', kind: 'note', label: 'pricing calls', sub: 'p99, errors', col: 0, row: 2 },
      { id: 'r3b', kind: 'note', label: 'payments calls', sub: 'p99, errors', col: 1, row: 2 },
      { id: 'r3c', kind: 'note', label: 'PostgreSQL', sub: 'query p99', col: 2, row: 2 },
      { id: 'r4a', kind: 'note', label: 'queue depth', col: 0, row: 3 },
      { id: 'r4b', kind: 'note', label: 'oldest message', sub: 'age in s', col: 1, row: 3 },
      { id: 'r4c', kind: 'note', label: 'consumer lag', col: 2, row: 3 },
    ],
    edges: [],
    groups: [
      { id: 'g1', label: 'row 1: users (RED)', col: 0, row: 0, w: 4, h: 1 },
      { id: 'g2', label: 'row 2: saturation (USE)', col: 0, row: 1, w: 4, h: 1 },
      { id: 'g3', label: 'row 3: dependencies', col: 0, row: 2, w: 4, h: 1 },
      { id: 'g4', label: 'row 4: queues', col: 0, row: 3, w: 4, h: 1 },
    ],
  },
  {
    id: 'd25-aggregation-traps',
    title: 'Three panels that hide the fault',
    cols: 2,
    rows: 3,
    nodes: [
      { id: 'a1', kind: 'note', label: 'avg 85 ms', sub: 'looks normal', col: 0, row: 0 },
      { id: 'a2', kind: 'note', label: 'p99 4.2 s', sub: 'users time out', col: 1, row: 0 },
      { id: 'b1', kind: 'note', label: '40 errors/min', sub: 'same as yesterday', col: 0, row: 1 },
      { id: 'b2', kind: 'note', label: 'ratio 6%', sub: 'incl. LB timeouts', col: 1, row: 1 },
      { id: 'c1', kind: 'note', label: 'fleet 1.5%', sub: 'one line', col: 0, row: 2 },
      { id: 'c2', kind: 'note', label: 'zone c 4.1%', sub: 'a 0.2%, b 0.3%', col: 1, row: 2 },
    ],
    edges: [
      { id: 'e1', from: 'a1', to: 'a2', kind: 'link', label: 'hides' },
      { id: 'e2', from: 'b1', to: 'b2', kind: 'link', label: 'hides' },
      { id: 'e3', from: 'c1', to: 'c2', kind: 'link', label: 'hides' },
    ],
    failures: ['a1', 'b1', 'c1'],
  },
  {
    id: 'd25-dash-links',
    title: 'A dashboard links to the next step',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'd', kind: 'note', label: 'dashboard', sub: 'JSON in Git', col: 0, row: 0 },
      { id: 'rb', kind: 'note', label: 'runbook', sub: 'per alert', col: 2, row: 0 },
      { id: 'tr', kind: 'service', label: 'trace search', sub: 'from exemplar', col: 1, row: 1 },
      { id: 'lg', kind: 'service', label: 'logs query', sub: 'by trace_id', col: 2, row: 1 },
    ],
    edges: [
      { id: 'l1', from: 'd', to: 'rb', kind: 'link', label: 'panel link' },
      { id: 'l2', from: 'd', to: 'tr', kind: 'link', label: 'exemplar' },
      { id: 'l3', from: 'tr', to: 'lg', kind: 'link', label: 'trace_id' },
    ],
  },
];

export const lesson: Lesson = {
  id: '25.5',
  title: 'Service dashboards',
  minutes: 22,
  objectives: [
    'Find the missing panels and misleading aggregations, such as an average that hides p99, in an agent-written dashboard.',
    'Write a dashboard spec for one service: rows, panels, the question each panel answers, and its aggregation.',
    'Find the slow dependency from a dashboard during a drill.',
  ],
  pretest: [
    {
      id: '25.5.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A latency panel shows `rate(http_request_duration_seconds_sum[5m]) / rate(http_request_duration_seconds_count[5m])`. 2% of requests go from 120 ms to 4 s. What does the panel show?',
      options: [
        {
          id: 'a',
          text: 'A small rise, from about 120 ms to about 200 ms, which looks like noise.',
          correct: true,
          why: 'Sum divided by count is the mean. 98% at 120 ms and 2% at 4 s give a mean of about 198 ms. The tail moved by 3.9 s, but the mean moved by 78 ms.',
        },
        {
          id: 'b',
          text: 'A jump to about 4 s.',
          correct: false,
          why: 'Only a percentile near the tail shows the slow requests at their real latency. The mean mixes them with the fast majority.',
        },
        {
          id: 'c',
          text: 'The p99 latency.',
          correct: false,
          why: '`_sum / _count` is always the mean, never a percentile.',
        },
        {
          id: 'd',
          text: 'No change, because the histogram buckets did not change.',
          correct: false,
          why: '`_sum` grows with the slow requests, so the mean rises a little. It does not stay flat.',
        },
      ],
      explanation: 'The mean hides the tail. Users who time out are in the tail, so row 1 shows percentiles.',
    },
    {
      id: '25.5.p2',
      type: 'choice',
      exercise: 'recall',
      prompt: 'Which panel set lets on-call see that a slow downstream service causes the latency of `checkout-api`?',
      options: [
        {
          id: 'a',
          text: 'Client-side latency and errors for each dependency, measured in `checkout-api`.',
          correct: true,
          why: 'The caller measures the full time it waits, network and queueing included. A slow dependency shows up there even when the dependency dashboard looks normal.',
        },
        {
          id: 'b',
          text: 'CPU and memory of `checkout-api`.',
          correct: false,
          why: 'A service that waits for a slow dependency often has low CPU. These panels show the service resources, not the time spent waiting.',
        },
        {
          id: 'c',
          text: 'Request rate of `checkout-api`.',
          correct: false,
          why: 'Rate shows traffic, not where the time goes.',
        },
        {
          id: 'd',
          text: 'Instance count.',
          correct: false,
          why: 'The count says how many instances run. It does not show waits on other services.',
        },
      ],
      explanation: 'Measure each dependency from the caller side. That is where the user-facing wait happens.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'Users report checkout timeouts for 25 minutes. The `checkout-api` dashboard shows "Latency (avg)" flat at 85 ms and "Errors" at 40 per minute, the same as yesterday.',
    },
    {
      kind: 'p',
      text: 'The real p99 is 4.2 s, and 80% of the timeouts are in one of three zones. The error panel counts only 5xx responses from the service. It does not count the client timeouts at the load balancer.',
    },
  ],
  segments: [
    {
      id: '25.5.s1',
      heading: 'Layout from the user down',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:service-dashboard|service dashboard}} answers the questions of on-call in order. Each {{term:dashboard-panel|panel}} answers one question. The rows follow the {{term:golden-signals|golden signals}} and the {{term:red-method|RED}} and {{term:use-method|USE}} methods (24.7).',
        },
        {
          kind: 'list',
          ordered: true,
          items: [
            'Row 1, what users feel: request rate, error ratio, latency p50, p95, and p99.',
            'Row 2, {{term:saturation-panel|saturation}} of the service resources: CPU, memory, connection pool in use and wait time, event-loop lag.',
            'Row 3, one {{term:dependency-panel|dependency panel}} per dependency, measured on the caller side: latency and errors.',
            'Row 4, queues: depth, age of the oldest message, consumer lag.',
          ],
        },
        { kind: 'diagram', diagramId: 'd25-dashboard-layout', caption: 'Read top to bottom: symptom, then the resource, then the dependency.' },
        {
          kind: 'p',
          text: 'Deploys, feature flag changes, and config changes are {{term:change-annotation|annotations}} on all panels. Most incidents start after a change, so the marker often points at the cause.',
        },
      ],
    },
    {
      id: '25.5.s2',
      heading: 'Aggregations that lie',
      blocks: [
        {
          kind: 'list',
          items: [
            'The mean hides the tail. An average of per-instance p99 values is not the fleet p99 (24.1).',
            'An error count without the request count hides a ratio change. When traffic drops, a flat count can mean a higher ratio.',
            'Latency of all responses mixes fast errors with slow successes. During an outage of fast 503s, p99 can fall.',
            'One total line hides one bad zone or one bad instance. Add a {{term:metric-breakdown|breakdown}} by zone.',
          ],
        },
        { kind: 'diagram', diagramId: 'd25-aggregation-traps', caption: 'Each left panel is true, and each hides the fault on the right.' },
        {
          kind: 'ask',
          question: 'The error panel counts 5xx responses from the service. The load balancer returns 504 when the service is too slow. Why does the panel miss them?',
          answer:
            'The service never sent a response for those requests, so its own metric does not count them. The load balancer counts them, for example in `HTTPCode_ELB_5XX_Count` on an ALB. The error ratio needs both sources.',
        },
      ],
    },
    {
      id: '25.5.s3',
      heading: 'Query details that change the picture',
      blocks: [
        {
          kind: 'p',
          text: 'The {{term:rate-window|rate window}} must cover several scrapes: at least 4 times the scrape interval is a common rule. A very long window smooths a 2-minute outage away.',
        },
        {
          kind: 'metric',
          chart: {
            title: 'Error ratio of one 2-minute outage, scrape every 30 s',
            unit: '%',
            x: ['10:00', '10:01', '10:02', '10:03', '10:04', '10:05', '10:06'],
            series: [
              { label: 'rate[1m]: gaps on missed scrapes', points: [0.3, null, 22, 24, null, 0.3, 0.3] },
              { label: 'rate[2m]', points: [0.3, 0.3, 14, 23, 12, 0.4, 0.3] },
              { label: 'rate[30m]', points: [0.3, 0.3, 0.9, 1.6, 1.7, 1.7, 1.7] },
            ],
          },
        },
        {
          kind: 'p',
          text: 'Each panel states its unit and its aggregation. The title states the question, for example "Are checkout requests failing?". {{term:exemplar|Exemplars}} link a histogram bucket to one trace ID, so you can go from a slow bucket to a trace (25.3).',
        },
      ],
    },
    {
      id: '25.5.s4',
      heading: 'Dashboards as reviewed code',
      blocks: [
        {
          kind: 'p',
          text: 'Use {{term:dashboard-as-code|dashboard as code}}: keep the dashboard JSON in Git and deploy it with the service. Link each panel to the runbook and to the trace search. Review it like any agent artifact: does each panel answer a question that on-call has?',
        },
        { kind: 'diagram', diagramId: 'd25-dash-links', caption: 'The dashboard is the start. Each panel links to the next step.' },
        {
          kind: 'notice',
          level: 'note',
          text: 'The vendor does not fix the query. A CloudWatch, Grafana, or Azure panel shows what its query aggregates. An average that hides p99 is wrong in every tool.',
        },
      ],
    },
  ],
  worked: {
    title: 'Use the dashboard to find the hop that causes the timeouts',
    problem: [
      {
        kind: 'p',
        text: 'The checkout timeouts in the scenario continue. You fix the dashboard queries and read it row by row.',
      },
      {
        kind: 'metric',
        chart: {
          title: 'checkout-api: client p99 per dependency, zone c',
          unit: 'ms',
          x: ['09:00', '09:10', '09:20', '09:30', '09:40'],
          series: [
            { label: 'pricing-service', points: [110, 120, 3900, 3850, 3920] },
            { label: 'payments-api', points: [210, 205, 215, 212, 208] },
            { label: 'PostgreSQL', points: [8, 9, 9, 8, 9] },
          ],
        },
      },
    ],
    steps: [
      {
        text: 'Row 1: replace the average with p99 from the histogram, aggregated with `sum by (le)`. The p99 is 4.2 s.',
        fade: 0,
      },
      {
        text: 'Compute the error ratio, with the load balancer timeouts included. It is 6%, against 0.3% normally.',
        fade: 1,
      },
      { text: 'Break the ratio down by zone. Zone c has 80% of the timeouts and a much higher ratio than zones a and b.', fade: 0 },
      { text: 'Row 3: the `pricing-service` client panel shows p99 of 3.9 s in zone c only. The other dependencies are flat.', fade: 1 },
      { text: 'Check the annotations: a `pricing-service` deploy reached zone c at 09:12.', fade: 0 },
      { text: 'First mitigation: roll back the `pricing-service` deploy (05.6), then confirm that p99 in zone c falls.', fade: 2 },
    ],
    result:
      'The fixed panels show a 4.2 s p99 and a 6% error ratio, concentrated in zone c, caused by `pricing-service` after its 09:12 deploy. The rollback is the first action.',
  },
  failureModes: [
    {
      title: 'The tail is hidden',
      symptom: 'Support tickets about timeouts go up, but the latency panel stays flat.',
      signals: 'The latency panel uses `rate(_sum) / rate(_count)`, which is the mean. It stays near 85 ms while p99 is 4.2 s.',
      fix: 'Show p50, p95, and p99 from `histogram_quantile()` over `sum by (le)`.',
    },
    {
      title: 'The fault is in one place',
      symptom: 'The fleet error ratio is only a little high, and the team waits.',
      signals: 'The fleet error ratio is 1.5%, but the zone breakdown shows 0.2%, 0.3%, and 4.1%.',
      fix: 'Add zone and instance breakdowns as a second panel, not as the only view.',
    },
    {
      title: 'Dependency blind spot',
      symptom: 'The service p99 rises, but its own CPU, memory, and pool panels look normal.',
      signals: 'There is no panel for outbound calls. Traces show long `CLIENT` spans to one dependency that no panel shows.',
      fix: 'Add client-side latency and errors per dependency.',
    },
  ],
  drill: {
    id: '25.5.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'e'],
    prompt:
      'An agent wrote the `checkout-api` dashboard for on-call. Prometheus scrapes every 30 s. The service calls `pricing-service`, `payments-api`, and PostgreSQL. Mark every line that blocks approval.',
    artifact: {
      title: 'dashboards/checkout-api.json',
      language: 'json',
      lines: [
        '{',
        '  "title": "checkout-api",',
        '  "refresh": "30s",',
        '  "time": { "from": "now-6h", "to": "now" },',
        '  "panels": [',
        '    {',
        '      "title": "Requests per second",',
        '      "type": "timeseries",',
        '      "targets": [{ "expr": "sum(rate(http_server_request_duration_seconds_count{job=\\"checkout-api\\"}[2m]))" }],',
        '      "fieldConfig": { "defaults": { "unit": "reqps" } }',
        '    },',
        '    {',
        '      "title": "Latency p99",',
        '      "type": "timeseries",',
        '      "targets": [{ "expr": "avg(histogram_quantile(0.99, rate(http_server_request_duration_seconds_bucket{job=\\"checkout-api\\"}[5m])))" }],',
        '      "fieldConfig": { "defaults": { "unit": "s" } }',
        '    },',
        '    {',
        '      "title": "Errors",',
        '      "type": "timeseries",',
        '      "targets": [{ "expr": "sum(rate(http_server_request_duration_seconds_count{job=\\"checkout-api\\", http_response_status_code=~\\"5..\\"}[5m]))" }],',
        '      "fieldConfig": { "defaults": { "unit": "reqps" } }',
        '    },',
        '    {',
        '      "title": "Instances up",',
        '      "type": "stat",',
        '      "targets": [{ "expr": "count(up{job=\\"checkout-api\\"} == 1)" }]',
        '    }',
        '  ],',
        '  "annotations": { "list": [{ "name": "Deploys and flags", "enable": true, "datasource": { "type": "grafana", "uid": "-- Grafana --" }, "target": { "type": "tags", "tags": ["checkout-api"] } }] }',
        '}',
      ],
    },
    defects: [
      {
        lines: [15],
        title: 'p99 is computed per series and then averaged',
        why: 'With no `sum by (le)`, `histogram_quantile()` returns one p99 per instance, route, and status. `avg()` then averages them. One slow instance or route disappears in the average, so the panel stays low while users time out.',
        fix: '`histogram_quantile(0.99, sum by (le) (rate(http_server_request_duration_seconds_bucket{job="checkout-api"}[5m])))`, plus a second panel with `sum by (le, zone)`.',
      },
      {
        lines: [19, 21],
        title: 'Errors are a count, not a ratio',
        why: 'A count of 5xx per second does not say what share of requests fail. When traffic drops, a flat count means a higher ratio. The query also misses timeouts that the load balancer returns.',
        fix: 'Divide by the total rate, and title it as a question: "What share of checkout requests fail?". Add the load balancer 5xx count to the numerator.',
      },
      {
        lines: [5, 29],
        title: 'No saturation row and no dependency row',
        why: 'The dashboard has no pool, event-loop, or CPU panel, and no client-side panel for `pricing-service`, `payments-api`, or PostgreSQL. When a dependency slows down, on-call sees the symptom with no way to find the hop.',
        fix: 'Add row 2 (CPU, memory, pool in use and wait p99, event-loop lag) and row 3 (client p99 and error ratio per dependency).',
      },
    ],
    decoys: [
      {
        lines: [9],
        why: '`rate(...[2m])` with a 30 s scrape covers 4 scrapes. This is the common rule and is correct.',
      },
      {
        lines: [30],
        why: 'Annotations from deploy and flag events, tagged per service, are correct. They put changes next to the symptoms.',
      },
    ],
    explanation:
      'The defects interact. The averaged p99 and the error count both look normal during the incident. The missing dependency row removes the only panel that shows the cause. The dashboard passes a quick read because every panel has a plausible title.',
  },
  retrieval: [
    {
      id: '25.5.r1',
      type: 'drill',
      exercise: 'drill',
      proofs: ['e', 'a'],
      prompt: 'Failure drill. `search-api` p99 rises at 11:05. You have the fixed dashboard. No hints.',
      steps: [
        {
          id: 's1',
          situation: [
            {
              kind: 'metric',
              chart: {
                title: 'search-api row 1 and row 2',
                unit: 'mixed',
                x: ['11:00', '11:05', '11:10', '11:15', '11:20'],
                series: [
                  { label: 'p99 latency (ms)', points: [180, 950, 1400, 1450, 1420] },
                  { label: 'error ratio (% × 100)', points: [10, 15, 20, 22, 21] },
                  { label: 'CPU (%)', points: [38, 36, 31, 30, 31] },
                  { label: 'pool wait p99 (ms)', points: [1, 2, 3, 2, 3] },
                ],
              },
            },
          ],
          prompt: 'What does row 2 tell you?',
          options: [
            {
              id: 'a',
              text: 'The service is not saturated: CPU fell and the pool has no wait. The time is spent waiting outside the service.',
              correct: true,
              why: 'Falling CPU with rising latency means the service does less work per second and waits more. No pool wait rules out the database pool.',
            },
            {
              id: 'b',
              text: 'CPU is the bottleneck.',
              correct: false,
              why: 'CPU went down from 38% to 31%. A CPU bottleneck shows high CPU and rising event-loop lag.',
            },
            {
              id: 'c',
              text: 'The connection pool is exhausted.',
              correct: false,
              why: 'Pool wait p99 is 2–3 ms. An exhausted pool shows waits of hundreds of milliseconds or more.',
            },
            {
              id: 'd',
              text: 'Nothing: row 2 is not related to latency.',
              correct: false,
              why: 'Row 2 rules causes in or out. Here it rules out the resources of the service itself.',
            },
          ],
        },
        {
          id: 's2',
          situation: [
            {
              kind: 'metric',
              chart: {
                title: 'search-api row 3: client p99 per dependency',
                unit: 'ms',
                x: ['11:00', '11:05', '11:10', '11:15', '11:20'],
                series: [
                  { label: 'OpenSearch query', points: [60, 70, 65, 68, 66] },
                  { label: 'Redis cache', points: [1, 1, 1, 1, 1] },
                  { label: 'ranking-service', points: [90, 820, 1250, 1300, 1280] },
                ],
              },
            },
            { kind: 'p', text: 'Annotation: `ranking-service` flag `model-v7` turned on for 100% at 11:04.' },
          ],
          prompt: 'Which hop and which change?',
          options: [
            {
              id: 'a',
              text: '`ranking-service`, after the `model-v7` flag change at 11:04.',
              correct: true,
              why: 'Its client p99 rose from 90 ms to 1.3 s one minute after the flag change. The other dependencies are flat.',
            },
            {
              id: 'b',
              text: 'OpenSearch, because search queries are the main work.',
              correct: false,
              why: 'The OpenSearch client p99 is flat at about 65 ms.',
            },
            {
              id: 'c',
              text: 'The Redis cache, because a miss sends work elsewhere.',
              correct: false,
              why: 'Redis latency is flat at 1 ms. A cache problem would also show in the hit ratio, which nothing here suggests.',
            },
            {
              id: 'd',
              text: 'The network in one zone.',
              correct: false,
              why: 'A network problem would slow every dependency, not one.',
            },
          ],
        },
        {
          id: 's3',
          situation: [{ kind: 'p', text: 'The flag can be turned off in 1 minute. The `ranking-service` team is not online yet.' }],
          prompt: 'What is your first action?',
          options: [
            {
              id: 'a',
              text: 'Turn the `model-v7` flag off, then watch the `ranking-service` client p99 and the `search-api` p99 for 10 minutes.',
              correct: true,
              why: 'It is the most recent change, it is fast, and it is reversible. The panels confirm the effect.',
            },
            {
              id: 'b',
              text: 'Restart all `search-api` instances to clear stuck requests.',
              correct: false,
              why: 'The new instances call the same slow `ranking-service` and fill up again in minutes. The restart also drops in-flight requests.',
            },
            {
              id: 'c',
              text: 'Scale out `search-api` by 50%.',
              correct: false,
              why: 'The service is not saturated. More instances wait on the same slow dependency and add load to it.',
            },
            {
              id: 'd',
              text: 'Wait for the `ranking-service` team to find the root cause.',
              correct: false,
              why: 'Users wait the whole time. Mitigate first with the flag, then let the owner find the cause.',
            },
          ],
        },
      ],
      debrief: [
        'Row 1 showed the symptom. Row 2 ruled out the resources of the service.',
        'Row 3 found the hop, and the annotation named the change.',
        'The first action undid the most recent change. A restart or a scale-out would not change the wait on the dependency.',
      ],
      explanation: 'Read the dashboard top to bottom: symptom, saturation, dependency, change. Each row rules causes in or out.',
    },
    {
      id: '25.5.r2',
      type: 'written',
      exercise: 'spec',
      proofs: ['c'],
      prompt:
        'Write a dashboard spec for `orders-api`. It calls PostgreSQL and `inventory-service`, and it sends messages to an SQS queue. For each row, give the panels, the question each panel answers, and its aggregation.',
      modelAnswer: [
        'Row 1 "Do users get answers?": request rate `sum(rate(..._count[2m]))` and error ratio 5xx (service + load balancer) / total. Latency p50/p95/p99 from `histogram_quantile` over `sum by (le)`, plus a panel by zone.',
        'Row 2 "Is the service full?": CPU and memory per instance (max); pool in use / max and pool wait p99; event-loop lag p99.',
        'Row 3 "Is a dependency slow?": client p99 and error ratio for PostgreSQL and for `inventory-service`, measured in `orders-api`.',
        'Row 4 "Is work waiting?": SQS `ApproximateNumberOfMessagesVisible` and `ApproximateAgeOfOldestMessage`.',
        'All panels: deploy and flag annotations, unit in the panel, title as a question, link to the runbook and to trace search.',
      ],
      rubric: [
        { id: 'r1', text: 'Row 1 has rate, error ratio (not count), and latency percentiles from a histogram with `sum by (le)`.' },
        { id: 'r2', text: 'Has a saturation row with the connection pool or event-loop lag.' },
        { id: 'r3', text: 'Has client-side panels for each dependency.' },
        { id: 'r4', text: 'Has queue depth and the age of the oldest message.' },
        { id: 'r5', text: 'Has a zone or instance breakdown.' },
        { id: 'r6', text: 'Has change annotations and runbook links.' },
      ],
      passCount: 4,
      explanation:
        'A dashboard spec is a list of on-call questions, each with the panel and the aggregation that answers it.',
    },
    {
      id: '25.5.r3',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'A bad config makes `checkout-api` answer 40% of requests with a 503 in 2 ms. Successful requests still take about 300 ms. The p99 panel includes all responses. What does it show?',
      options: [
        {
          id: 'a',
          text: 'p99 stays near 300 ms or falls a little, because the fast errors add many short durations.',
          correct: true,
          why: 'The slowest 1% are still successful requests. The errors add fast samples below them, so the tail does not move up.',
        },
        {
          id: 'b',
          text: 'p99 jumps, because errors are slow.',
          correct: false,
          why: 'These errors take 2 ms. Fast failures pull latency down, not up.',
        },
        {
          id: 'c',
          text: 'The panel goes blank.',
          correct: false,
          why: 'The errors still record durations, so the histogram has data.',
        },
        {
          id: 'd',
          text: 'p99 shows exactly 2 ms.',
          correct: false,
          why: 'Errors are 40%, not more than 99%. The p99 is still set by the slow successes.',
        },
      ],
      explanation:
        'Latency of all responses can look better during an outage. Show the latency of successful requests next to the error ratio.',
    },
    {
      id: '25.5.r4',
      type: 'match',
      exercise: 'recall',
      proofs: ['b'],
      prompt: 'Match each misleading panel to its correct replacement.',
      pairs: [
        { id: 'a', left: '`avg(rate(_sum) / rate(_count))` as "Latency"', right: '`histogram_quantile(0.99, sum by (le) (rate(_bucket[5m])))`' },
        { id: 'b', left: '`sum(rate(..{status=~"5.."}[5m]))` as "Errors"', right: '5xx rate divided by total rate, as a ratio' },
        { id: 'c', left: 'One fleet line for the error ratio', right: 'A second panel `sum by (zone)`' },
        { id: 'd', left: '`rate(queue_depth[5m])` as "Backlog"', right: 'The gauge value and the age of the oldest message' },
        { id: 'e', left: '`rate(..[30m])` for a 2-minute outage', right: 'A window of about 4 scrape intervals' },
      ],
      explanation: 'Each replacement shows the fault that the original hides: the tail, the ratio, the zone, the level, and the short spike.',
    },
  ],
  checklist: [
    'Row 1 shows rate, error ratio, and latency percentiles from a histogram.',
    'No percentile is averaged, and no error is shown only as a count.',
    'There is a panel for each dependency and each queue.',
    'Panels have zone or instance breakdowns, and deploy and flag annotations.',
    'Each panel title states a question, and the dashboard links to the runbook.',
  ],
  glossary: [
    'service-dashboard',
    'dashboard-panel',
    'golden-signals',
    'saturation-panel',
    'dependency-panel',
    'metric-breakdown',
    'change-annotation',
    'rate-window',
    'exemplar',
    'dashboard-as-code',
  ],
};
