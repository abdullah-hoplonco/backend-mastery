import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'percentile-aggregation',
    term: 'Percentile aggregation',
    definition:
      'The method that gives one percentile for many hosts or many time windows. The correct order is: merge the samples or bucket counts first, then read the rank. An average of percentiles is not a percentile.',
  },
  {
    id: 'mergeable-histogram',
    term: 'Mergeable histogram',
    definition:
      'A histogram with the same bucket bounds on every host. You merge two of them when you add the counts bucket by bucket. The merged histogram gives the fleet percentile.',
    aws: 'CloudWatch metric with values and counts (PutMetricData) or Embedded Metric Format',
    gcp: 'Cloud Monitoring distribution metric',
    azure: 'Azure Monitor managed service for Prometheus (histogram)',
  },
  {
    id: 'bucket-error',
    term: 'Bucket error',
    definition:
      'The error of a percentile that a histogram gives. The rank falls inside one bucket, and the tool interpolates inside it. The true value can be anywhere between the two bucket bounds.',
  },
  {
    id: 'latency-sketch',
    term: 'Latency sketch',
    definition:
      'A compact data structure that records a latency distribution with a stated relative error and that merges across hosts. HdrHistogram and DDSketch are examples.',
  },
  {
    id: 'hdrhistogram',
    term: 'HdrHistogram',
    definition:
      'A latency sketch with buckets that keep a fixed number of significant digits, for example 3 digits (0.1% error). Two HdrHistograms merge with `add()`.',
  },
  {
    id: 'ddsketch',
    term: 'DDSketch',
    definition:
      'A latency sketch with logarithmic buckets. It gives each quantile with a stated relative error, for example 1%, and two sketches merge exactly.',
  },
  {
    id: 'summary-quantile',
    term: 'Summary quantile',
    definition:
      'A quantile that a client library computes on one host and exports as a ready number, for example a Prometheus summary with `quantile="0.99"`. You cannot merge, sum, or average it across hosts.',
  },
  {
    id: 'statistic-set',
    term: 'Statistic set',
    definition:
      'A CloudWatch data point that holds only Sum, Minimum, Maximum, and SampleCount. It loses the distribution, so CloudWatch cannot compute percentiles from it except in trivial cases.',
    aws: 'PutMetricData StatisticValues',
  },
  {
    id: 'percentile-sample-count',
    term: 'Sample count (percentile)',
    definition:
      'The number of requests behind a percentile value. About 1% of samples are above the p99, so a p99 from 60 samples depends on one request.',
  },
  {
    id: 'timer-point',
    term: 'Timer point',
    definition:
      'The place in the request path where a latency timer starts and stops: client, balancer, or handler. A handler timer does not count time in the balancer, the accept queue, or the event-loop queue.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd24-merge-order',
    title: 'Merge first, then compute the percentile',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'ha', kind: 'service', label: 'host A', sub: '9,000 requests', col: 0, row: 0 },
      { id: 'hb', kind: 'service', label: 'host B', sub: '1,000 requests', col: 0, row: 2 },
      { id: 'sum', kind: 'process', label: 'sum buckets', sub: 'count per bucket', col: 1, row: 0 },
      { id: 'rank', kind: 'process', label: 'read rank 9,900', sub: 'interpolate', col: 2, row: 0 },
      { id: 'good', kind: 'note', label: 'fleet p99 445 ms', sub: 'bucket 200-500', col: 3, row: 0 },
      { id: 'avg', kind: 'process', label: 'avg(p99)', sub: 'agent method', col: 1, row: 2 },
      { id: 'bad', kind: 'note', label: 'claims 600 ms', sub: 'not a percentile', col: 3, row: 2 },
    ],
    edges: [
      { id: 'e1', from: 'ha', to: 'sum', kind: 'sync', label: 'buckets' },
      { id: 'e2', from: 'hb', to: 'sum', kind: 'sync', label: 'buckets' },
      { id: 'e3', from: 'sum', to: 'rank', kind: 'sync', label: '10,000 total' },
      { id: 'e4', from: 'rank', to: 'good', kind: 'link' },
      { id: 'e5', from: 'ha', to: 'avg', kind: 'sync', label: 'p99 185' },
      { id: 'e6', from: 'hb', to: 'avg', kind: 'sync', label: 'p99 1,000' },
      { id: 'e7', from: 'avg', to: 'bad', kind: 'link' },
    ],
    steps: [
      {
        caption: 'Each host keeps bucket counts with the same bounds. Host A serves 90% of the requests, and host B serves 10%.',
        active: ['ha', 'hb'],
      },
      {
        caption: 'Correct path: send the bucket counts, not the percentiles. Add the counts bucket by bucket.',
        active: ['ha', 'hb', 'sum', 'e1', 'e2'],
        packet: 'e1',
      },
      {
        caption: 'Read the rank in the merged set. The p99 rank of 10,000 requests is 9,900. It falls in the 200 to 500 ms bucket.',
        active: ['sum', 'rank', 'good', 'e3', 'e4'],
        packet: 'e3',
      },
      {
        caption: 'Wrong path: average the two host p99 values. Host B gets the same weight as host A, although it serves 10% of the traffic.',
        active: ['ha', 'hb', 'avg', 'bad', 'e5', 'e6', 'e7'],
        failed: ['avg', 'bad'],
        packet: 'e6',
      },
    ],
  },
  {
    id: 'd24-timer-points',
    title: 'Where each latency timer runs',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'cl', kind: 'client', label: 'client', sub: 't client', col: 0, row: 0 },
      { id: 'lb', kind: 'balancer', label: 'ALB', sub: 't balancer', col: 1, row: 0 },
      { id: 'q', kind: 'process', label: 'accept + loop', sub: 'queue wait', col: 2, row: 0 },
      { id: 'h', kind: 'service', label: 'handler', sub: 't handler', col: 3, row: 0 },
      { id: 'n1', kind: 'note', label: 'not in handler', sub: 'grows when busy', col: 2, row: 1 },
    ],
    edges: [
      { id: 't1', from: 'cl', to: 'lb', kind: 'sync', label: 'request' },
      { id: 't2', from: 'lb', to: 'q', kind: 'sync', label: 'forward' },
      { id: 't3', from: 'q', to: 'h', kind: 'sync', label: 'dequeue' },
      { id: 't4', from: 'q', to: 'n1', kind: 'link' },
    ],
    steps: [
      {
        caption: 'The client timer covers the full path, including DNS, TLS, and the network. It is what the user feels.',
        active: ['cl', 't1'],
        packet: 't1',
      },
      {
        caption: 'The ALB timer `TargetResponseTime` starts when the ALB sends the request to the target. It includes every queue inside the target.',
        active: ['lb', 't2'],
        packet: 't2',
      },
      {
        caption: 'The request waits in the accept queue and in the event-loop queue. No handler timer runs yet.',
        active: ['q', 'n1', 't4'],
        failed: ['q'],
      },
      {
        caption: 'The handler timer starts only here. Under saturation, the handler p99 stays flat while the ALB p99 grows.',
        active: ['h', 't3'],
        packet: 't3',
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '24.1',
  title: 'Latency percentiles',
  minutes: 21,
  objectives: [
    'Find where an agent averages percentiles across hosts, and state the error.',
    'Calculate a fleet p99 from per-host histogram bucket counts, and state the bucket error of the result.',
    'Predict when a percentile is not reliable, from the sample count in the window and from where the timer runs.',
  ],
  pretest: [
    {
      id: '24.1.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'Host A serves 9,000 requests with p99 = 185 ms. Host B serves 1,000 requests with p99 = 1,000 ms. What is the p99 of all 10,000 requests?',
      options: [
        {
          id: 'a',
          text: 'You cannot tell from these two numbers. You need the bucket counts or the samples of both hosts.',
          correct: true,
          why: 'A percentile is a rank in one sorted set. Two percentiles do not tell how many slow requests each host has above other values.',
        },
        {
          id: 'b',
          text: 'About 593 ms, the mean of the two values.',
          correct: false,
          why: 'The mean gives host B the same weight as host A, although B serves 10% of the traffic. It is not a rank in any real set of requests.',
        },
        {
          id: 'c',
          text: 'About 267 ms, the mean weighted by traffic.',
          correct: false,
          why: 'Weights fix the traffic share but not the shape of the two distributions. A weighted mean of percentiles is still not a percentile.',
        },
        {
          id: 'd',
          text: '1,000 ms, the maximum of the two values.',
          correct: false,
          why: 'The maximum of the host p99 values is always an upper bound of the fleet p99, but it is not the value. Here host B serves only 10% of the requests, so the fleet p99 can be far below 1,000 ms.',
        },
      ],
      explanation:
        'Percentiles do not combine with arithmetic. Merge the distributions first, then read the rank.',
    },
    {
      id: '24.1.p2',
      type: 'choice',
      exercise: 'recall',
      prompt: 'Which latency metric can you merge across 12 hosts to get a correct fleet p99?',
      options: [
        {
          id: 'a',
          text: 'A histogram with the same bucket bounds on each host.',
          correct: true,
          why: 'You add the counts bucket by bucket, and then read the rank in the merged counts.',
        },
        {
          id: 'b',
          text: 'A Prometheus summary with `quantile="0.99"` on each host.',
          correct: false,
          why: 'A summary exports a finished quantile. The data behind it stays on the host, so no aggregation of the 12 values is a percentile.',
        },
        {
          id: 'c',
          text: 'A gauge with the mean latency of each host.',
          correct: false,
          why: 'A mean has no information about the tail. You cannot get any percentile from means.',
        },
      ],
      explanation:
        'Only forms that keep the distribution can merge: bucket counts, sketches, or raw samples.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: '`orders-api` runs on 12 hosts. The team dashboard shows "fleet p99 = 262 ms". The value is the average of 12 host p99 values: 11 hosts at 95 ms and one host at 2,100 ms.',
    },
    {
      kind: 'p',
      text: 'Support reports slow checkouts. For the same 5 minutes, the ALB `TargetResponseTime` p99 is 1.4 s. The agent that built the dashboard says "p99 is inside the 300 ms target". You must decide which number is true and why the other is wrong.',
    },
  ],
  segments: [
    {
      id: '24.1.s1',
      heading: 'Merge first, then compute',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:percentile}} is a rank in one sorted set of samples. The p99 of two hosts is not the mean of their two p99 values. {{term:percentile-aggregation|Percentile aggregation}} has one correct order: merge the distributions, then read the rank.',
        },
        { kind: 'diagram', diagramId: 'd24-merge-order', caption: 'Step through the correct path and the agent path.' },
        {
          kind: 'p',
          text: 'The error of an averaged percentile can go up or down. It depends on the traffic share of each host and on the shape of each distribution. So you cannot correct it with a factor. You must replace the method.',
        },
        {
          kind: 'ask',
          question: 'In the scenario, 11 hosts have p99 = 95 ms and one host has p99 = 2,100 ms. Why can the true fleet p99 be 1.4 s?',
          answer:
            'The slow host serves about 8% of the requests. If more than about 12% of its requests take over 1.4 s, the slowest 1% of the fleet comes only from that host. The average of 12 values hides this, because the bad host counts as one value in twelve.',
        },
      ],
    },
    {
      id: '24.1.s2',
      heading: 'Forms that merge and forms that do not',
      blocks: [
        {
          kind: 'p',
          text: 'A fixed-bucket {{term:latency-histogram}} merges when you add the counts per bucket. This makes it a {{term:mergeable-histogram|mergeable histogram}}. Its {{term:bucket-error|bucket error}} is the bucket width, because the tool interpolates inside the bucket that holds the rank.',
        },
        {
          kind: 'table',
          head: ['Bucket (ms)', 'Count', 'Cumulative'],
          rows: [
            ['0–50', '6,300', '6,300'],
            ['50–100', '2,800', '9,100'],
            ['100–200', '620', '9,720'],
            ['200–500', '220', '9,940'],
            ['500–1,000', '50', '9,990'],
            ['1,000–2,000', '10', '10,000'],
          ],
        },
        {
          kind: 'p',
          text: 'The p99 rank of 10,000 requests is 9,900. The cumulative count passes 9,900 in the 200–500 ms bucket. So the true p99 is somewhere between 200 and 500 ms. With a 300 ms target, this layout cannot tell a pass from a fail.',
        },
        {
          kind: 'table',
          head: ['Form', 'Merges?', 'Error'],
          rows: [
            ['Histogram, same bounds on each host', 'Yes: add counts per bucket', 'Bucket width'],
            ['{{term:latency-sketch|Latency sketch}}: {{term:hdrhistogram}}, {{term:ddsketch}}', 'Yes: `add()` or `merge()`', 'Stated relative error, for example 1%'],
            ['{{term:summary-quantile|Summary quantile}} (`quantile="0.99"`)', 'No', 'Any aggregation is wrong'],
            ['CloudWatch {{term:statistic-set|statistic set}} (Sum, Min, Max, SampleCount)', 'No percentiles', 'Percentiles lost'],
            ['CloudWatch values and counts, or Embedded Metric Format', 'Yes', 'CloudWatch keeps the distribution'],
          ],
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'Put bucket bounds close together near the latency target. Bounds at 200 and 500 ms give no answer for a 300 ms target. Add bounds such as 250, 300, and 350 ms.',
        },
      ],
    },
    {
      id: '24.1.s3',
      heading: 'Aggregation over time',
      blocks: [
        {
          kind: 'p',
          text: 'The p99 of a day is not the mean of 1,440 one-minute p99 values. The mean gives a quiet minute at 3:00 the same weight as a peak minute at 18:00. Keep the bucket counts per minute, and add them for any longer window.',
        },
        {
          kind: 'metric',
          chart: {
            title: 'orders-api p99 per minute, one day',
            unit: 'ms',
            x: ['00:00', '04:00', '08:00', '12:00', '16:00', '18:00', '20:00', '23:59'],
            series: [
              { label: '1-min p99', points: [80, 70, 110, 140, 190, 620, 210, 90] },
              { label: 'mean of minutes', points: [139, 139, 139, 139, 139, 139, 139, 139] },
            ],
            threshold: { value: 410, label: 'true daily p99 (summed buckets)' },
          },
        },
        {
          kind: 'ask',
          question: 'Why is the true daily p99 far above the mean of the minute values?',
          answer:
            'Most requests of the day arrive in the peak hours, and most slow requests arrive there too. Summed buckets count each request once. The mean of minutes counts each minute once, so the quiet night minutes pull the value down.',
        },
      ],
    },
    {
      id: '24.1.s4',
      heading: 'Sample count',
      blocks: [
        {
          kind: 'p',
          text: 'About 1% of samples are above the p99. With 60 requests in a window, the p99 is the largest or second largest sample, so one slow request moves it. Show the {{term:percentile-sample-count|sample count}} next to each percentile.',
        },
        {
          kind: 'table',
          head: ['Requests in window', 'Samples above p99', 'Stable?'],
          rows: [
            ['60', 'Less than 1', 'No: one request sets the value'],
            ['1,000', 'About 10', 'Changes much between windows'],
            ['100,000', 'About 1,000', 'Yes'],
          ],
        },
        {
          kind: 'p',
          text: 'For a low-traffic endpoint, use a longer window or a lower percentile. For example, use a 1-hour window or p90. Do not alert on a p99 from a few dozen samples.',
        },
      ],
    },
    {
      id: '24.1.s5',
      heading: 'Where the timer runs',
      blocks: [
        {
          kind: 'p',
          text: 'Each {{term:timer-point|timer point}} measures a different interval. A handler timer starts when the handler runs. It does not count the time in the balancer, the {{term:accept-queue|accept queue}}, or the event-loop queue.',
        },
        { kind: 'diagram', diagramId: 'd24-timer-points', caption: 'Step through the timers from the client to the handler.' },
        {
          kind: 'p',
          text: 'Under saturation, requests wait before the handler starts. So the handler p99 stays flat while the client p99 grows. Compare the balancer metric with the service metric for the same window.',
        },
        {
          kind: 'table',
          head: ['Concept', 'AWS', 'GCP', 'Azure'],
          rows: [
            ['Balancer latency percentile', 'ALB `TargetResponseTime`, `p99` statistic', 'Load balancer `backend_latencies` (distribution)', 'Application Gateway backend last byte response time: no percentiles in platform metrics'],
            ['Custom latency metric', 'CloudWatch values and counts, or Embedded Metric Format', 'Distribution custom metric', 'Application Insights, or logs with `percentile()`'],
            ['Managed Prometheus', 'Amazon Managed Service for Prometheus', 'Managed Service for Prometheus', 'Azure Monitor managed service for Prometheus'],
          ],
        },
      ],
    },
  ],
  worked: {
    title: 'Fleet p99 from bucket counts of two hosts',
    problem: [
      {
        kind: 'p',
        text: 'Host A served 9,000 requests and host B served 1,000 requests. Both use the same bucket bounds. Calculate the fleet p99, and compare it with the average of the two host p99 values.',
      },
      {
        kind: 'table',
        head: ['Bucket (ms)', 'Host A', 'Host B'],
        rows: [
          ['0–50', '6,000', '300'],
          ['50–100', '2,500', '300'],
          ['100–200', '480', '140'],
          ['200–500', '20', '200'],
          ['500–1,000', '0', '50'],
          ['1,000–2,000', '0', '10'],
        ],
      },
    ],
    steps: [
      {
        text: 'Host ranks: the p99 rank of host A is 8,910. Its cumulative count is 8,500 at 100 ms and 8,980 at 200 ms, so p99 is in 100–200 ms. The rank of host B is 990, in 500–1,000 ms.',
        fade: 0,
      },
      {
        text: 'Agent method: the average of the two bucket tops is (200 + 1,000) ÷ 2 = 600 ms. The interpolated values (185 and 1,000 ms) give about 593 ms.',
        fade: 0,
      },
      {
        text: 'Merge: add the counts per bucket. The fleet counts are 6,300 / 2,800 / 620 / 220 / 50 / 10, for 10,000 requests.',
        fade: 1,
      },
      {
        text: 'Rank: the fleet p99 rank is 9,900. The cumulative count goes from 9,720 to 9,940 in the 200–500 ms bucket, so the rank is in that bucket.',
        fade: 1,
      },
      {
        text: 'Interpolate: 200 + 300 × (9,900 − 9,720) ÷ 220 = 200 + 300 × 0.82 ≈ 445 ms.',
        fade: 2,
      },
      {
        text: 'State the result: the average (600 ms) is about 35% too high. The fleet value of 445 ms has a bucket error of up to 300 ms, so the bucket layout needs more bounds near the target.',
        fade: 0,
      },
    ],
    result:
      'The fleet p99 is about 445 ms, somewhere in 200–500 ms. The averaged value of 600 ms is not a percentile. In the scenario the same method gave a value that was far too low.',
  },
  failureModes: [
    {
      title: 'An averaged p99 hides one bad host',
      symptom: 'The dashboard "fleet p99" is inside the target, but users report slow requests.',
      signals:
        'The dashboard shows 262 ms. The ALB `TargetResponseTime` p99 for the same window is 1.4 s. A per-host panel shows one host at 2,100 ms and the other hosts at about 95 ms.',
      fix: 'Compute the fleet percentile from summed buckets, or use the balancer metric. Add a per-host p99 panel, so that one outlier host is visible.',
    },
    {
      title: 'Summary quantiles cannot merge',
      symptom: 'The fleet p99 changes when the team adds an idle host, although no request changed.',
      signals:
        'The fleet query averages series with `quantile="0.99"`. A new host with almost no traffic reports a low p99, and the average drops.',
      fix: 'Export a histogram or a sketch on every host. Sum the buckets across hosts, then compute the percentile.',
    },
    {
      title: 'Unstable p99 on low traffic',
      symptom: 'The p99 of `/admin/export` jumps from 40 ms to 900 ms and back, and an alert pages the team twice a night.',
      signals:
        'The request count is about 30 per minute. Each one-minute p99 is the slowest request of that minute. The p50 stays flat.',
      fix: 'Show the count next to the percentile. Use a 1-hour window or p90 for this endpoint, and do not page on it.',
    },
  ],
  drill: {
    id: '24.1.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt:
      'An agent wrote a job that builds a daily latency report for `orders-api` and posts it to the team channel. Mark every line that makes the reported numbers wrong or misleading.',
    artifact: {
      title: 'jobs/fleet-latency-report.ts (agent output)',
      language: 'ts',
      lines: [
        '// Runs collectMinute() every minute and dailyReport() at 00:05 UTC.',
        "import * as hdr from 'hdr-histogram-js';",
        "import { Pool } from 'pg';",
        "import { listHosts } from './inventory';",
        "import { postToChannel } from './chat';",
        '',
        'const db = new Pool({ connectionString: process.env.REPORT_DB_URL, max: 4 });',
        '// Traffic: /orders ~900 req/s, /search ~400 req/s, /admin/export ~30 req/min.',
        "const SUMMARY_ROUTES = ['/orders', '/search', '/admin/export'];",
        'const TARGET_MS = 300;',
        '',
        '// prom-client summary on each host: maxAgeSeconds 60, ageBuckets 5.',
        'function summaryP99(text: string, route: string): number | undefined {',
        '  const line = text',
        "    .split('\\n')",
        '    .find((l) => l.startsWith(`http_request_duration_seconds{route="${route}",quantile="0.99"}`));',
        "  return line ? Number(line.split(' ')[1]) * 1000 : undefined;",
        '}',
        '',
        'async function scrape(host: string, path: string): Promise<string | undefined> {',
        '  try {',
        '    const res = await fetch(`http://${host}:9464${path}`, { signal: AbortSignal.timeout(2000) });',
        '    return res.ok ? await res.text() : undefined;',
        '  } catch {',
        '    return undefined; // host down: skip it for this minute',
        '  }',
        '}',
        '',
        'export async function collectMinute(minute: Date): Promise<void> {',
        "  const hosts = await listHosts('orders-api');",
        "  const bodies = await Promise.all(hosts.map((h) => scrape(h, '/metrics')));",
        '',
        '  for (const route of SUMMARY_ROUTES) {',
        '    const values = bodies.flatMap((b) => (b ? [summaryP99(b, route)] : [])).filter((v) => v !== undefined);',
        '    if (values.length === 0) continue;',
        '    const fleetP99 = values.reduce((a, b) => a + b, 0) / values.length;',
        '    await db.query(',
        "      'INSERT INTO latency_minutes (minute, route, p99_ms) VALUES ($1, $2, $3)',",
        '      [minute, route, fleetP99],',
        '    );',
        '  }',
        '',
        '  // /checkout: each host keeps an HdrHistogram of the last minute (3 significant digits).',
        '  const merged = hdr.build();',
        "  const blobs = await Promise.all(hosts.map((h) => scrape(h, '/debug/hdr/checkout')));",
        '  for (const b of blobs) if (b) merged.add(hdr.decodeFromCompressedBase64(b));',
        '  await db.query(',
        "    'INSERT INTO checkout_minutes (minute, hdr_b64) VALUES ($1, $2)',",
        '    [minute, merged.encodeIntoCompressedBase64()],',
        '  );',
        '}',
        '',
        'export async function dailyReport(day: string): Promise<void> {',
        '  const { rows } = await db.query(',
        '    `SELECT route, avg(p99_ms) AS p99',
        '       FROM latency_minutes',
        '      WHERE minute >= $1::date AND minute < $1::date + 1',
        '      GROUP BY route ORDER BY route`,',
        '    [day],',
        '  );',
        '',
        '  const dayHist = hdr.build();',
        '  const { rows: mins } = await db.query(',
        "    'SELECT hdr_b64 FROM checkout_minutes WHERE minute >= $1::date AND minute < $1::date + 1',",
        '    [day],',
        '  );',
        '  for (const m of mins) dayHist.add(hdr.decodeFromCompressedBase64(m.hdr_b64));',
        '',
        '  const lines = [`orders-api latency ${day} (fleet p99, target ${TARGET_MS} ms)`];',
        '  lines.push(`/checkout: p99 ${dayHist.getValueAtPercentile(99)} ms (n=${dayHist.totalCount})`);',
        '  for (const r of rows) {',
        '    const flag = r.p99 > TARGET_MS ? "OVER TARGET" : "ok";',
        '    lines.push(`${r.route}: p99 ${Math.round(r.p99)} ms ${flag}`);',
        '  }',
        "  await postToChannel('#orders-latency', lines.join('\\n'));",
        '}',
      ],
    },
    defects: [
      {
        lines: [36],
        title: 'Fleet p99 is the mean of per-host summary quantiles',
        why: 'Each host exports a finished p99 from a summary. The mean of 12 such values is not a percentile of any request set. One slow host with 8% of traffic moves the true fleet p99 far more than one twelfth.',
        fix: 'Export a histogram with shared bounds, or a sketch, from each host. Add the counts across hosts for the minute, and read the p99 from the merged counts.',
      },
      {
        lines: [55],
        title: 'Daily p99 is the mean of 1,440 one-minute values',
        why: '`avg(p99_ms)` gives each minute the same weight. Quiet night minutes pull the value down, and the peak hour, where most requests and most slow requests are, almost disappears.',
        fix: 'Store bucket counts per minute, sum them for the day, then read the rank. The `/checkout` path in this job already does this with HdrHistogram.',
      },
      {
        lines: [73],
        title: 'p99 with no sample count on a low-traffic route',
        why: '`/admin/export` gets about 30 requests per minute. Each one-minute p99 is the slowest request of that minute, so the value is noise. The report line gives no count, so the reader cannot see this.',
        fix: 'Print `n=` on every line. For routes under about 1,000 requests per window, report p90 or use a longer window, and mark the value as low-confidence.',
      },
    ],
    decoys: [
      {
        lines: [46],
        why: 'Merging HdrHistograms with `add()` is the correct fleet merge. The relative error stays at 3 significant digits.',
      },
      {
        lines: [67],
        why: 'The daily `/checkout` histogram adds all minute histograms, so each request counts once. This is a correct daily percentile.',
      },
    ],
    explanation:
      'The three defects interact. Each minute value is already wrong. The daily mean of those values adds a second error, and the missing count hides that one route is noise. The `/checkout` path shows the correct method in the same file: merge the distributions, then read the rank, and print the count.',
  },
  retrieval: [
    {
      id: '24.1.r1',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'Three hosts use the same bucket bounds. Summed counts for 20,000 requests: 0–100 ms: 17,600; 100–250 ms: 1,900; 250–500 ms: 400; 500–1,000 ms: 100. Calculate the fleet p99 with linear interpolation, in ms.',
      unit: 'ms',
      answer: 437.5,
      tolerance: { kind: 'abs', value: 15 },
      steps: [
        'The p99 rank is 0.99 × 20,000 = 19,800.',
        'Cumulative counts: 17,600 at 100 ms, 19,500 at 250 ms, 19,900 at 500 ms. The rank 19,800 is in the 250–500 ms bucket.',
        'Position inside the bucket: (19,800 − 19,500) ÷ 400 = 0.75.',
        'The bucket is 250 ms wide, so p99 ≈ 250 + 0.75 × 250 ≈ 438 ms.',
      ],
      explanation:
        'Read the rank in the merged counts. The bucket error here is the full 250 ms width of the bucket.',
    },
    {
      id: '24.1.r2',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'A fleet p99 panel averages the per-host `quantile="0.99"` series of 10 busy hosts. The team adds 10 new hosts behind a feature flag. The new hosts get almost no traffic. What happens to the panel?',
      options: [
        {
          id: 'a',
          text: 'The panel value drops, although no user request became faster.',
          correct: true,
          why: 'The idle hosts report low p99 values. They count as half of the average, so the panel falls while the real fleet p99 stays the same.',
        },
        {
          id: 'b',
          text: 'The panel does not change, because idle hosts export no quantiles.',
          correct: false,
          why: 'A summary with a few requests still exports a quantile. With no requests it can export `NaN`, which some queries drop and some keep, so the result also depends on the query.',
        },
        {
          id: 'c',
          text: 'The panel value rises, because new hosts have cold caches.',
          correct: false,
          why: 'Cold caches can raise the latency of a few requests, but the hosts get almost no traffic. The averaging effect dominates.',
        },
        {
          id: 'd',
          text: 'The panel shows the correct fleet p99, because every host has equal weight.',
          correct: false,
          why: 'Equal weight is the error. The fleet p99 must weight each request, not each host.',
        },
      ],
      explanation:
        'An averaged quantile moves when the host count or the traffic share changes, even when no request changes. This is a signal that the method is wrong.',
    },
    {
      id: '24.1.r3',
      type: 'choice',
      exercise: 'recall',
      proofs: ['b'],
      prompt:
        'An agent publishes service latency to CloudWatch with `PutMetricData` and `StatisticValues` (Sum, Minimum, Maximum, SampleCount) once per minute per host. What can the team read from it?',
      options: [
        {
          id: 'a',
          text: 'Mean, minimum, maximum, and count. Not a correct p99.',
          correct: true,
          why: 'A statistic set keeps no distribution. CloudWatch can compute percentiles only from values with counts, or from Embedded Metric Format records.',
        },
        {
          id: 'b',
          text: 'Any percentile, because CloudWatch stores the data at 1-second resolution.',
          correct: false,
          why: 'Resolution does not matter. The statistic set already removed the individual values before CloudWatch received them.',
        },
        {
          id: 'c',
          text: 'A correct p99 per host, but not for the fleet.',
          correct: false,
          why: 'Even one host gives no percentile from Sum, Min, Max, and SampleCount, except in trivial cases such as one sample.',
        },
      ],
      explanation:
        'Choose the publish format by the statistic you need. For percentiles, send the values and counts or use Embedded Metric Format.',
    },
    {
      id: '24.1.r4',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a', 'e'],
      prompt:
        'A Node.js service is at 98% CPU. The handler timer p99 stays at 80 ms. What do you expect the ALB `TargetResponseTime` p99 to show?',
      options: [
        {
          id: 'a',
          text: 'A much higher value, because requests wait in the accept queue and the event-loop queue before the handler timer starts.',
          correct: true,
          why: 'The ALB timer covers every queue inside the target. The handler timer starts after those waits.',
        },
        {
          id: 'b',
          text: 'About 80 ms, because both timers measure the same requests.',
          correct: false,
          why: 'They measure the same requests over different intervals. The waits before the handler are only in the ALB value.',
        },
        {
          id: 'c',
          text: 'A lower value, because the ALB rounds to whole milliseconds.',
          correct: false,
          why: 'Rounding cannot explain a gap of hundreds of milliseconds. The interval is the difference.',
        },
        {
          id: 'd',
          text: 'Nothing useful, because ALB metrics include network time and cannot be compared.',
          correct: false,
          why: 'Network time inside a zone is below 1 ms. The comparison is the fastest way to find queueing before the handler.',
        },
      ],
      explanation:
        'Under saturation the time moves into queues that the handler cannot see. Compare a timer outside the process with the handler timer.',
    },
    {
      id: '24.1.r5',
      type: 'choice',
      exercise: 'recall',
      multiple: true,
      proofs: ['b'],
      prompt: 'Which statements about latency percentiles are correct? Select all that apply.',
      options: [
        {
          id: 'a',
          text: 'Two HdrHistograms from different hosts merge with `add()`, and the merged p99 is correct within the sketch error.',
          correct: true,
          why: 'A sketch keeps the distribution with a stated relative error, so it merges.',
        },
        {
          id: 'b',
          text: 'A p99 from 50 requests depends on one or two requests.',
          correct: true,
          why: 'About 1% of 50 samples is half a request. The p99 is the largest or second largest sample.',
        },
        {
          id: 'c',
          text: 'The max of the per-host p99 values is the fleet p99.',
          correct: false,
          why: 'It is an upper bound, not the value. It usually overstates the fleet p99, and it hides how many requests are slow.',
        },
        {
          id: 'd',
          text: 'The p99 of an hour is the mean of the 60 one-minute p99 values.',
          correct: false,
          why: 'The mean gives quiet minutes the same weight as busy minutes. Sum the bucket counts of the 60 minutes instead.',
        },
      ],
      explanation:
        'Keep distributions, not percentiles, and merge them before you read a rank. Always show the count behind a percentile.',
    },
  ],
  checklist: [
    'No query or code averages, sums, or takes the max of percentile values across hosts or time windows.',
    'Latency is exported as histograms with shared bounds or as sketches, not as summary quantiles or statistic sets.',
    'The bucket layout has bounds close to the latency target.',
    'Each reported percentile shows its sample count, and low-count routes use a longer window or a lower percentile.',
    'The report says where the timer starts: client, balancer, or handler.',
  ],
  glossary: [
    'percentile-aggregation',
    'mergeable-histogram',
    'bucket-error',
    'latency-sketch',
    'hdrhistogram',
    'ddsketch',
    'summary-quantile',
    'statistic-set',
    'percentile-sample-count',
    'timer-point',
  ],
};
