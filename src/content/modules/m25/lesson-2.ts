import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'counter-metric',
    term: 'Counter (metric type)',
    definition:
      'A metric that only goes up, such as `http_requests_total`. It resets to zero when the process restarts. You read it with `rate()` or `increase()`, which handle the reset.',
  },
  {
    id: 'gauge-metric',
    term: 'Gauge (metric type)',
    definition:
      'A metric for a current value that goes up and down, such as queue depth, in-flight requests, or memory in use. You read its value, or `max` and `avg` over time, never `rate()`.',
  },
  {
    id: 'histogram-metric',
    term: 'Histogram (metric type)',
    definition:
      'A metric that counts observations into fixed buckets, plus `_sum` and `_count`. Bucket counts from many instances add up, so you can compute a fleet percentile.',
  },
  {
    id: 'histogram-bucket',
    term: 'Bucket (`le`)',
    definition:
      'One series of a Prometheus histogram. The `le` label is the upper bound. Its value is the count of observations less than or equal to that bound, so buckets are cumulative.',
  },
  {
    id: 'native-histogram',
    term: 'Native histogram',
    definition:
      'A Prometheus histogram with many small exponential buckets and no fixed bucket list, stored as one series. The client, the scrape, and the backend must all support it.',
  },
  {
    id: 'promql-rate',
    term: '`rate()`',
    definition:
      'A PromQL function that returns the per-second increase of a counter over a time window. It detects counter resets and corrects for them.',
  },
  {
    id: 'promql-increase',
    term: '`increase()`',
    definition:
      'A PromQL function that returns the total increase of a counter over a time window, for example requests in the last hour. It is `rate()` multiplied by the window length.',
  },
  {
    id: 'histogram-quantile',
    term: '`histogram_quantile()`',
    definition:
      'A PromQL function that estimates a quantile from bucket rates. It interpolates linearly inside the bucket that holds the quantile, so the bucket width sets the error.',
  },
  {
    id: 'metric-cardinality',
    term: 'Cardinality (metrics)',
    definition:
      'The number of time series that one metric makes. It is the product of the number of values of each label. A label with unbounded values makes it grow with no limit.',
  },
  {
    id: 'active-series',
    term: 'Active series',
    definition:
      'A series that received samples recently and is in the Prometheus in-memory head block. Each one costs a few KiB of memory. `prometheus_tsdb_head_series` reports the count.',
  },
  {
    id: 'route-template',
    term: 'Route template',
    definition:
      'The route pattern of a request, such as `/orders/:id`, not the raw path `/orders/88123`. OpenTelemetry names it `http.route`. It is a bounded label value.',
  },
  {
    id: 'cloudwatch-custom-metric',
    term: 'CloudWatch custom metric',
    definition:
      'A metric that your code publishes to CloudWatch. Each unique combination of namespace, metric name, and dimension values is one billed metric, about $0.30 per month for the first 10,000.',
    aws: 'Amazon CloudWatch custom metrics',
    gcp: 'Cloud Monitoring custom metrics',
    azure: 'Azure Monitor custom metrics',
  },
  {
    id: 'metric-dimension',
    term: 'Metric dimension',
    definition:
      'The CloudWatch name for a metric label: a name and value pair such as `Operation=CreateOrder`. A new dimension value makes a new billed metric.',
    aws: 'CloudWatch dimension',
    gcp: 'Cloud Monitoring metric label',
    azure: 'Azure Monitor metric dimension',
  },
  {
    id: 'embedded-metric-format',
    term: 'Embedded Metric Format (EMF)',
    definition:
      'A JSON log format with an `_aws` block. CloudWatch Logs reads the block and creates custom metrics from the line. You pay for the log bytes and for each metric.',
    aws: 'CloudWatch Embedded Metric Format',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd25-metric-types',
    title: 'Four metric types',
    cols: 4,
    rows: 1,
    nodes: [
      { id: 'c', kind: 'note', label: 'counter', sub: 'only up, resets', col: 0, row: 0 },
      { id: 'g', kind: 'note', label: 'gauge', sub: 'up and down', col: 1, row: 0 },
      { id: 'h', kind: 'note', label: 'histogram', sub: 'bucket counts', col: 2, row: 0 },
      { id: 's', kind: 'note', label: 'summary', sub: 'per-process', col: 3, row: 0 },
    ],
    edges: [],
  },
  {
    id: 'd25-type-choice',
    title: 'Select the type from the question',
    cols: 2,
    rows: 4,
    nodes: [
      { id: 'q1', kind: 'note', label: 'only goes up?', sub: 'events, bytes', col: 0, row: 0 },
      { id: 'q2', kind: 'note', label: 'current level?', sub: 'depth, in use', col: 0, row: 1 },
      { id: 'q3', kind: 'note', label: 'fleet percentile?', sub: 'across instances', col: 0, row: 2 },
      { id: 'q4', kind: 'note', label: 'one process only?', sub: 'fixed quantiles', col: 0, row: 3 },
      { id: 'a1', kind: 'note', label: 'counter', sub: 'read with rate()', col: 1, row: 0 },
      { id: 'a2', kind: 'note', label: 'gauge', sub: 'read the value', col: 1, row: 1 },
      { id: 'a3', kind: 'note', label: 'histogram', sub: 'sum by (le)', col: 1, row: 2 },
      { id: 'a4', kind: 'note', label: 'summary', sub: 'no aggregation', col: 1, row: 3 },
    ],
    edges: [
      { id: 'y1', from: 'q1', to: 'a1', kind: 'sync', label: 'yes' },
      { id: 'y2', from: 'q2', to: 'a2', kind: 'sync', label: 'yes' },
      { id: 'y3', from: 'q3', to: 'a3', kind: 'sync', label: 'yes' },
      { id: 'y4', from: 'q4', to: 'a4', kind: 'sync', label: 'yes' },
      { id: 'n1', from: 'q1', to: 'q2', kind: 'sync', label: 'no' },
      { id: 'n2', from: 'q2', to: 'q3', kind: 'sync', label: 'no' },
      { id: 'n3', from: 'q3', to: 'q4', kind: 'sync', label: 'no' },
    ],
  },
  {
    id: 'd25-cardinality',
    title: 'Series count is a product',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'm', kind: 'note', label: 'duration metric', sub: '14 series per set', col: 1, row: 0 },
      { id: 'r', kind: 'note', label: 'route', sub: '25 values', col: 0, row: 1 },
      { id: 'me', kind: 'note', label: 'method', sub: '3 values', col: 1, row: 1 },
      { id: 's', kind: 'note', label: 'status', sub: '6 values', col: 2, row: 1 },
      { id: 'i', kind: 'note', label: 'instance', sub: '40 values', col: 0, row: 2 },
      { id: 'res', kind: 'note', label: '= 252,000 series', sub: 'upper bound', col: 1, row: 2 },
      { id: 'u', kind: 'note', label: 'user_id', sub: '100,000 values', col: 2, row: 2 },
    ],
    edges: [
      { id: 'l1', from: 'm', to: 'r', kind: 'link' },
      { id: 'l2', from: 'm', to: 'me', kind: 'link' },
      { id: 'l3', from: 'm', to: 's', kind: 'link' },
      { id: 'l4', from: 'r', to: 'i', kind: 'link' },
      { id: 'l5', from: 'me', to: 'res', kind: 'link' },
      { id: 'l6', from: 's', to: 'u', kind: 'link', label: '× 100,000' },
    ],
    failures: ['u'],
  },
  {
    id: 'd25-metric-name',
    title: 'Parts of a metric name',
    cols: 4,
    rows: 1,
    nodes: [
      { id: 'ns', kind: 'note', label: 'http', sub: 'namespace', col: 0, row: 0 },
      { id: 'sb', kind: 'note', label: 'request_duration', sub: 'subject', col: 1, row: 0 },
      { id: 'un', kind: 'note', label: 'seconds', sub: 'base unit', col: 2, row: 0 },
      { id: 'sf', kind: 'note', label: '_bucket / _total', sub: 'type suffix', col: 3, row: 0 },
    ],
    edges: [
      { id: 'k1', from: 'ns', to: 'sb', kind: 'link' },
      { id: 'k2', from: 'sb', to: 'un', kind: 'link' },
      { id: 'k3', from: 'un', to: 'sf', kind: 'link' },
    ],
  },
];

export const lesson: Lesson = {
  id: '25.2',
  title: 'Metrics: counters, gauges, histograms',
  minutes: 24,
  objectives: [
    'Select the metric type for five signals, and find a cardinality defect in agent instrumentation.',
    'Calculate the number of time series that a metric with its labels makes, and the CloudWatch cost of a new dimension.',
    'Select a histogram or a summary for a latency metric that you aggregate across instances, and give the reason.',
  ],
  pretest: [
    {
      id: '25.2.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A histogram has 14 series per label set. It has the labels `route` (20 values), `method` (3 values), and `instance` (10 values). An agent adds `user_id` with 50,000 active users. About how many series can the metric make now?',
      options: [
        {
          id: 'a',
          text: 'Up to about 420 million, because each label multiplies the count.',
          correct: true,
          why: '14 × 20 × 3 × 10 = 8,400 before the change. Multiplied by 50,000 users, the upper bound is 420 million. Prometheus runs out of memory long before that.',
        },
        {
          id: 'b',
          text: 'About 58,400, because the new label adds 50,000 series.',
          correct: false,
          why: 'Labels multiply, they do not add. Each user makes a new copy of every existing combination that the user touches.',
        },
        {
          id: 'c',
          text: 'About 8,400, because the label does not change the metric name.',
          correct: false,
          why: 'A series is the name plus the full set of label values. A new label value always makes new series.',
        },
        {
          id: 'd',
          text: 'About 50,000, one per user.',
          correct: false,
          why: 'Each user has series for each route, method, instance, and bucket that the user hits.',
        },
      ],
      explanation:
        'Cardinality is a product. The label with the most values decides the size. An unbounded label makes the size unbounded.',
    },
    {
      id: '25.2.p2',
      type: 'choice',
      exercise: 'recall',
      prompt: 'Which PromQL query shows the current number of messages that wait in a queue?',
      options: [
        {
          id: 'a',
          text: '`sum(queue_depth)`, the gauge value summed across queues.',
          correct: true,
          why: 'A gauge holds the current level. You read the value itself.',
        },
        {
          id: 'b',
          text: '`rate(queue_depth[5m])`.',
          correct: false,
          why: '`rate()` is for counters. On a gauge it treats every drop as a counter reset and shows nonsense, often zero during a steady backlog.',
        },
        {
          id: 'c',
          text: '`increase(queue_depth[5m])`.',
          correct: false,
          why: '`increase()` is also a counter function. It answers "how many were added", which a gauge cannot tell you.',
        },
        {
          id: 'd',
          text: '`histogram_quantile(0.99, queue_depth)`.',
          correct: false,
          why: 'This function needs histogram bucket series with an `le` label. A gauge has none.',
        },
      ],
      explanation: 'The question decides the type: "how many now" is a gauge, and you read its value.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'An agent adds a `path` label with the raw URL to `http_request_duration_seconds` on `orders-api`, which runs on 40 instances. In 6 hours, the active series in Prometheus go from 180,000 to 3.1 million. Prometheus memory reaches its limit, and Prometheus restarts in a loop.',
    },
    {
      kind: 'p',
      text: 'In a second service, the agent adds a `customerId` dimension to a CloudWatch metric. The next bill shows $10,000 per month for custom metrics. You must find both defects in review next time, before they ship.',
    },
  ],
  segments: [
    {
      id: '25.2.s1',
      heading: 'Four metric types',
      blocks: [
        {
          kind: 'p',
          text: 'Each metric is a set of {{term:time-series|time series}}. A {{term:counter-metric|counter}} only goes up, and it resets to zero when the process restarts. You read it with {{term:promql-rate|`rate()`}} or {{term:promql-increase|`increase()`}}, which detect the reset. A {{term:gauge-metric|gauge}} is a current value that goes up and down.',
        },
        {
          kind: 'p',
          text: 'A {{term:histogram-metric|histogram}} counts observations into {{term:histogram-bucket|buckets}}, such as `_bucket{le="0.25"}`, plus `_sum` and `_count`. A summary computes quantiles inside each process and exports them as a {{term:summary-quantile|summary quantile}}.',
        },
        { kind: 'diagram', diagramId: 'd25-metric-types', caption: 'Each type answers a different question.' },
        {
          kind: 'metric',
          chart: {
            title: 'Raw counter and gauge on one instance',
            unit: 'value',
            x: ['10:00', '10:01', '10:02', '10:03', '10:04', '10:05'],
            series: [
              { label: 'http_requests_total (counter)', points: [9200, 9800, 10400, 300, 900, 1500] },
              { label: 'queue_depth × 10 (gauge)', points: [4000, 6000, 3000, 7000, 5000, 6000] },
            ],
          },
        },
        {
          kind: 'ask',
          question: 'The counter drops from 10,400 to 300 at 10:03. What happened, and what does `rate()` show for that minute?',
          answer:
            'The process restarted, so the counter started again from zero. `rate()` sees the drop as a reset and counts the 300 as new increase, not as a fall of 10,100. The rate for that minute is about 5 per second, never negative. The requests between the last scrape and the restart are lost.',
        },
      ],
    },
    {
      id: '25.2.s2',
      heading: 'Select the type from the question',
      blocks: [
        {
          kind: 'list',
          items: [
            '"How many per second?" is a counter read with `rate()`.',
            '"How many now?" is a gauge.',
            '"What is p99 across the fleet?" is a histogram, because bucket counts add up across instances.',
            '"Fixed quantiles inside one process, never aggregated" is the only good use of a summary.',
          ],
        },
        { kind: 'diagram', diagramId: 'd25-type-choice', caption: 'Ask the questions top to bottom. Most latency questions end at the histogram.' },
        {
          kind: 'p',
          text: 'The fleet p99 query sums bucket rates by `le` first, then calls {{term:histogram-quantile|`histogram_quantile()`}}: `histogram_quantile(0.99, sum by (le) (rate(http_request_duration_seconds_bucket[5m])))`. A summary quantile cannot be added or averaged across instances (24.1).',
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'Never `rate()` a gauge. Never store a timestamp of the last success as a counter. Store it as a gauge, and alert on `time() - last_success_timestamp_seconds`.',
        },
      ],
    },
    {
      id: '25.2.s3',
      heading: 'Buckets set the error',
      blocks: [
        {
          kind: 'p',
          text: '`histogram_quantile()` interpolates linearly inside one bucket. If p99 falls in the bucket from 1 s to 2.5 s, the estimate can be anywhere in that range. The error can be more than 1 second.',
        },
        {
          kind: 'metric',
          chart: {
            title: 'Share of requests per bucket, checkout, 5-minute window',
            unit: '% of requests',
            x: ['≤ 0.1 s', '0.1–0.25 s', '0.25–0.5 s', '0.5–1 s', '1–2.5 s', '> 2.5 s'],
            series: [{ label: 'requests', points: [62, 25, 8, 3.5, 1.4, 0.1] }],
          },
        },
        {
          kind: 'p',
          text: 'Here 98.5% of requests are at or under 1 s, and the true p99 is 1.1 s. The p99 falls in the 1–2.5 s bucket, so the estimate is about 1.5 s. Put bucket edges near the latency target, for example 0.3 s when the target is 300 ms.',
        },
        {
          kind: 'p',
          text: 'A {{term:native-histogram|native histogram}} uses many small buckets with no fixed list, so the error is small everywhere. The client library, the scrape, and the backend must all support it. Check the versions before you specify it.',
        },
      ],
    },
    {
      id: '25.2.s4',
      heading: 'Cardinality',
      blocks: [
        {
          kind: 'p',
          text: 'Each unique combination of metric name and {{term:metric-label|label}} values is one {{term:metric-series|series}}. The {{term:metric-cardinality|cardinality}} is the product of the value counts of all labels. A label with unbounded values makes the count grow with no limit: user ID, raw path, email, or request ID.',
        },
        { kind: 'diagram', diagramId: 'd25-cardinality', caption: 'Four bounded labels give an upper bound of 252,000 series. One unbounded label removes the bound.' },
        {
          kind: 'p',
          text: 'Each {{term:active-series|active series}} costs a few KiB of memory in Prometheus. In CloudWatch, each unique set of dimension values is one billed {{term:cloudwatch-custom-metric|custom metric}}. Use a {{term:route-template|route template}} such as `/orders/:id`, and status classes. Put user and order IDs in logs and spans.',
        },
        {
          kind: 'ask',
          question: 'Why is a request ID a good log field but a bad metric label?',
          answer:
            'A log store keeps each line once, and cost grows with bytes. A metric store keeps one series per label value, with memory and an index entry for each. A new value on every request makes one new series per request.',
        },
      ],
    },
    {
      id: '25.2.s5',
      heading: 'Names, units, and what a label must never hold',
      blocks: [
        {
          kind: 'p',
          text: 'Use base units in the name: `_seconds` and `_bytes`, not milliseconds or megabytes. Counters end in `_total`. Labels are dimensions to aggregate by, not data to store.',
        },
        { kind: 'diagram', diagramId: 'd25-metric-name', caption: 'The name says what, in which unit, and which type.' },
        {
          kind: 'p',
          text: 'In CloudWatch, a label is a {{term:metric-dimension|dimension}}. The {{term:embedded-metric-format|Embedded Metric Format}} makes metrics from JSON log lines, so a dimension in an EMF line is also a billed metric.',
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'A label value goes to the metric store, to every dashboard, and to every person with read access. A secret or personal value in a label is a data leak. A raw URL can hold a reset token in its query string.',
        },
      ],
    },
  ],
  worked: {
    title: 'Count the series before and after the agent change',
    problem: [
      {
        kind: 'p',
        text: '`http_request_duration_seconds` is a prom-client histogram with the default buckets. Labels: `route` (25 values), `method` (3), `status` (6), on 40 instances. The agent replaces `route` with the raw path. In the second service, the agent adds `customerId` to a CloudWatch metric with 20 operations and 4,000 active customers.',
      },
    ],
    steps: [
      {
        text: 'Series per label set: prom-client has 11 default buckets plus `+Inf` = 12 bucket series, plus `_sum` and `_count` = 14.',
        fade: 0,
      },
      { text: 'Before: 14 × 25 × 3 × 6 × 40 = 252,000 series as an upper bound. Not every combination occurs, so 180,000 is plausible.', fade: 1 },
      {
        text: 'After: the raw path has about 50,000 distinct values per day. The series count has no useful bound, and Prometheus memory fails first.',
        fade: 0,
      },
      { text: 'CloudWatch: 20 operations × 4,000 customers = 80,000 custom metrics.', fade: 0 },
      { text: 'Tiered price: 10,000 × $0.30 + 70,000 × $0.10 = $3,000 + $7,000 = $10,000 per month.', fade: 1 },
      {
        text: 'Fix: use the route template and no customer dimension. Put the customer ID in logs and spans, where cost grows with bytes and not with distinct values.',
        fade: 2,
      },
    ],
    result:
      'The raw path makes the Prometheus series count unbounded. The customer dimension costs $10,000 per month. Both fixes move the high-cardinality value out of the metric and into logs and spans.',
  },
  failureModes: [
    {
      title: 'Series explosion',
      symptom: 'Prometheus runs out of memory and restarts in a loop. All dashboards and alerts that read from it go blank.',
      signals:
        '`prometheus_tsdb_head_series` goes up in steps after a deploy. Prometheus memory climbs, and the process ends with an OOM kill. Scrapes time out, and `up` shows gaps for unrelated jobs.',
      fix: 'Drop or rewrite the label at the source. Add a per-job `sample_limit` and `label_value_length_limit` in the scrape config, so one target cannot break the server.',
    },
    {
      title: 'Averaged quantiles',
      symptom: 'Users report timeouts, but the latency panel looks normal.',
      signals:
        'The panel query is `avg(http_request_duration_seconds{quantile="0.99"})` over a summary. It shows 180 ms while one instance has a p99 of 2 s.',
      fix: 'Change the metric to a histogram. Aggregate buckets with `sum by (le)` before `histogram_quantile()`.',
    },
    {
      title: 'Rate of a gauge',
      symptom: 'The backlog panel shows zero while 40,000 messages wait.',
      signals:
        'The panel query is `rate(queue_depth[5m])`. It shows false spikes when the queue drains, because `rate()` reads each drop as a counter reset. It shows zero when the backlog is steady.',
      fix: 'Show the gauge value itself, plus the age of the oldest message (12.8).',
    },
  ],
  drill: {
    id: '25.2.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt:
      'An agent added request metrics to `orders-api` (40 instances) and wrote a note for the fleet latency panel. Mark every line that blocks approval.',
    artifact: {
      title: 'orders-api/src/metrics.ts and agent note',
      language: 'ts',
      lines: [
        '// src/metrics.ts (agent output)',
        "import client from 'prom-client';",
        "import type { NextFunction, Request, Response } from 'express';",
        '',
        'client.collectDefaultMetrics();',
        '',
        'export const httpRequests = new client.Counter({',
        "  name: 'http_requests_total',",
        "  help: 'HTTP requests by method and status code',",
        "  labelNames: ['method', 'status_code'],",
        '});',
        '',
        'export const httpLatency = new client.Summary({',
        "  name: 'http_request_duration_seconds',",
        "  help: 'HTTP request latency',",
        "  labelNames: ['method', 'path'],",
        '  percentiles: [0.5, 0.9, 0.99],',
        '  maxAgeSeconds: 600,',
        '  ageBuckets: 5,',
        '});',
        '',
        'export function metricsMiddleware(req: Request, res: Response, next: NextFunction) {',
        '  const end = httpLatency.startTimer({ method: req.method, path: req.url });',
        "  res.on('finish', () => {",
        '    end();',
        '    httpRequests.inc({ method: req.method, status_code: String(res.statusCode) });',
        '  });',
        '  next();',
        '}',
        '',
        '/* docs/metrics.md (agent note)',
        ' * Fleet p99 panel: avg(http_request_duration_seconds{quantile="0.99"})',
        ' * over the 40 instances. A summary is cheaper than a histogram,',
        ' * and its quantiles are exact.',
        ' */',
      ],
    },
    defects: [
      {
        lines: [16],
        title: 'Unbounded `path` label',
        why: 'The raw path holds IDs such as `/orders/88123`. Each distinct path makes a new set of series on each of 40 instances. The series count grows with traffic until Prometheus runs out of memory.',
        fix: 'Use the route template, for example `route: req.route?.path` after routing, or the OpenTelemetry `http.route` attribute. Map unmatched paths to one value such as `unmatched`.',
      },
      {
        lines: [23],
        title: 'Secret tokens go into label values',
        why: '`req.url` includes the query string. Password-reset links such as `/reset?token=…` put live tokens into label values. They are then visible in Prometheus, in every dashboard, and in long-term storage.',
        fix: 'Never use `req.url` as a label value. Use the route template, which has no query string.',
      },
      {
        lines: [13, 32],
        title: 'A summary quantile averaged across instances',
        why: 'Each instance computes its own p99. The average of 40 p99 values is not the fleet p99. One instance at 2 s and 39 at 150 ms average to about 196 ms. The panel hides the slow instance.',
        fix: 'Use a `Histogram` with bucket edges near the latency target. Query `histogram_quantile(0.99, sum by (le) (rate(http_request_duration_seconds_bucket[5m])))`.',
      },
    ],
    decoys: [
      {
        lines: [10],
        why: '`status_code` has about 6 values in practice, so the label is bounded. The counter name ends in `_total`, which follows the convention.',
      },
      {
        lines: [5],
        why: 'The default process metrics (CPU, memory, event-loop lag, heap) have a fixed, small series count. They are useful on the saturation row of a dashboard.',
      },
    ],
    explanation:
      'The three defects interact. The raw URL makes both the cardinality problem and the token leak, and the summary makes the averaged panel look healthy while one instance fails. A route-template label on a histogram fixes all three.',
  },
  retrieval: [
    {
      id: '25.2.r1',
      type: 'match',
      exercise: 'recall',
      proofs: ['c'],
      prompt: 'Match each signal of a payment service to the correct way to record it.',
      pairs: [
        { id: 'a', left: 'Payments processed per second', right: 'Counter, read with `rate()`' },
        { id: 'b', left: 'Database connections in use now', right: 'Gauge' },
        { id: 'c', left: 'Checkout p99 latency across 40 instances', right: 'Histogram, `sum by (le)`' },
        { id: 'd', left: 'p99 runtime of one long-running batch process, never aggregated', right: 'Summary' },
        { id: 'e', left: 'The decline reason for customer 88123', right: 'Not a metric: a log field or span attribute' },
      ],
      explanation:
        'The question decides the type. Rates come from counters, levels from gauges, and fleet percentiles from histograms. A per-customer fact is a high-cardinality value that belongs in logs or spans.',
    },
    {
      id: '25.2.r2',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'A service publishes one CloudWatch custom metric per `Operation` (15 values). An agent adds a `TenantId` dimension, and 2,000 tenants are active each month. Prices: $0.30 per metric for the first 10,000, $0.10 for the next 240,000. Estimate the monthly cost in dollars.',
      unit: '$/month',
      answer: 5000,
      tolerance: { kind: 'ratio', factor: 2 },
      steps: [
        'Metrics: 15 × 2,000 = 30,000 unique dimension sets.',
        'First tier: 10,000 × $0.30 = $3,000.',
        'Second tier: 20,000 × $0.10 = $2,000.',
        'Total: about $5,000 per month, up from 15 × $0.30 = $4.50.',
      ],
      explanation:
        'In CloudWatch, a dimension value multiplies the number of billed metrics. Ask for the metric count and its monthly cost in any change that adds a dimension.',
    },
    {
      id: '25.2.r3',
      type: 'choice',
      exercise: 'tradeoff',
      justify: true,
      proofs: ['c'],
      prompt:
        'You specify the latency metric of `checkout-api`, which runs on 40 instances. The latency target is 300 ms at p99, and dashboards show the fleet p99 and a per-zone p99. Which option do you select? Write one sentence for your reason.',
      options: [
        {
          id: 'a',
          text: 'A histogram with bucket edges that include 0.3 s, aggregated with `sum by (le)` before `histogram_quantile()`.',
          correct: true,
          why: 'Bucket counts add up across instances and zones, so both panels are correct. An edge at the target makes "above or below 300 ms" exact.',
        },
        {
          id: 'b',
          text: 'A summary with `percentiles: [0.99]`, because its quantiles are exact.',
          correct: false,
          why: 'The quantile is exact only for one instance. You cannot compute a fleet or zone p99 from 40 per-instance p99 values.',
        },
        {
          id: 'c',
          text: 'A histogram with the default buckets, because the defaults fit most services.',
          correct: false,
          why: 'The defaults have edges at 0.25 s and 0.5 s. A p99 near 300 ms is interpolated inside that bucket, so the error near the target is up to 250 ms.',
        },
        {
          id: 'd',
          text: 'A gauge of the last request latency on each instance.',
          correct: false,
          why: 'A gauge keeps only the value at scrape time. It loses every request between scrapes and gives no distribution.',
        },
      ],
      explanation:
        'Select the histogram when you aggregate across instances. Put a bucket edge at each latency target, or use native histograms where the whole pipeline supports them.',
    },
    {
      id: '25.2.r4',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'The checkout histogram has edges at 0.25, 0.5, 1, and 2.5 s. Traces show that the true p99 is 1.1 s. What does `histogram_quantile(0.99, …)` most likely return?',
      options: [
        {
          id: 'a',
          text: 'A value between 1 s and 2.5 s, often well above 1.1 s, because the function interpolates inside the 1–2.5 s bucket.',
          correct: true,
          why: 'The function knows only that the p99 is in that bucket. It assumes an even spread inside it, so the estimate can be far from the true value.',
        },
        {
          id: 'b',
          text: 'Exactly 1.1 s, because the histogram counts every request.',
          correct: false,
          why: 'The histogram counts requests per bucket, not their exact values. The position inside a bucket is lost.',
        },
        {
          id: 'c',
          text: '2.5 s, the upper edge of the bucket.',
          correct: false,
          why: 'It returns the upper edge only when the quantile falls at the top of the bucket. Usually it interpolates between the edges.',
        },
        {
          id: 'd',
          text: 'An error, because 1.1 s is not a bucket edge.',
          correct: false,
          why: 'The function always returns an estimate. It never needs the true value to be an edge.',
        },
      ],
      explanation: 'Bucket width sets the error of a histogram percentile. Put edges where the decisions are.',
    },
    {
      id: '25.2.r5',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a', 'e'],
      prompt:
        'A deploy adds a `user_id` label to a request counter on 40 instances, with 100,000 active users per hour. Prometheus has 4 GiB of memory and 300,000 active series before the deploy. What happens first?',
      options: [
        {
          id: 'a',
          text: 'Active series climb into the millions, Prometheus memory reaches its limit, and the process is OOM-killed and restarts in a loop.',
          correct: true,
          why: 'Each new user and instance pair makes new series in the head block, at a few KiB each. Millions of series need far more than 4 GiB.',
        },
        {
          id: 'b',
          text: 'Prometheus drops the new label and keeps working.',
          correct: false,
          why: 'Prometheus stores every label it receives, unless a relabel rule or a limit in the scrape config drops it.',
        },
        {
          id: 'c',
          text: 'Disk fills first, because each sample is written to disk at once.',
          correct: false,
          why: 'New series live in the in-memory head block. The write-ahead log on disk also grows, but memory per series is the first limit.',
        },
        {
          id: 'd',
          text: 'Queries get slower, but ingestion is not affected.',
          correct: false,
          why: 'Ingestion is the first part to fail, because every scrape adds series. Slow queries come too, but after the memory pressure.',
        },
      ],
      explanation:
        'Watch `prometheus_tsdb_head_series` after each deploy. A per-job `sample_limit` makes the scrape of the bad target fail instead of the whole server.',
    },
  ],
  checklist: [
    'Each label has a bounded, known set of values: route template, status class, zone.',
    'No label value holds a secret, an email, an ID, or a query string.',
    'Latencies are histograms, aggregated by `le` before `histogram_quantile()`.',
    'Bucket edges include the latency target.',
    'The change states the new series count, or the CloudWatch metric count and its monthly cost.',
  ],
  glossary: [
    'counter-metric',
    'gauge-metric',
    'histogram-metric',
    'histogram-bucket',
    'native-histogram',
    'promql-rate',
    'promql-increase',
    'histogram-quantile',
    'metric-cardinality',
    'active-series',
    'route-template',
    'cloudwatch-custom-metric',
    'metric-dimension',
    'embedded-metric-format',
  ],
};
