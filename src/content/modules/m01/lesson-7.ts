import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const diagrams: Diagram[] = [
  {
    id: 'd01-7-fanout',
    title: 'Fan-out: the slowest call sets the time',
    cols: 3,
    rows: 4,
    nodes: [
      { id: 'fo-client', kind: 'client', label: 'Caller', sub: 'one request', col: 0, row: 1 },
      { id: 'fo-agg', kind: 'service', label: 'search-api', sub: 'waits for all 4', col: 1, row: 1 },
      { id: 'fo-s1', kind: 'service', label: 'Shard 1', sub: '11 ms', col: 2, row: 0 },
      { id: 'fo-s2', kind: 'service', label: 'Shard 2', sub: '14 ms', col: 2, row: 1 },
      { id: 'fo-s3', kind: 'service', label: 'Shard 3', sub: '12 ms', col: 2, row: 2 },
      { id: 'fo-s4', kind: 'service', label: 'Shard 4', sub: '400 ms (its p99)', col: 2, row: 3 },
    ],
    edges: [
      { id: 'fo-e-in', from: 'fo-client', to: 'fo-agg', kind: 'sync', label: 'GET /search' },
      { id: 'fo-e-1', from: 'fo-agg', to: 'fo-s1', kind: 'sync', label: 'query' },
      { id: 'fo-e-2', from: 'fo-agg', to: 'fo-s2', kind: 'sync' },
      { id: 'fo-e-3', from: 'fo-agg', to: 'fo-s3', kind: 'sync' },
      { id: 'fo-e-4', from: 'fo-agg', to: 'fo-s4', kind: 'sync' },
    ],
    steps: [
      {
        caption: 'The caller sends one search request to `search-api`.',
        active: ['fo-client', 'fo-agg'],
        packet: 'fo-e-in',
      },
      {
        caption: '`search-api` sends one query to each of the 4 shards in parallel.',
        active: ['fo-agg', 'fo-s1', 'fo-s2', 'fo-s3', 'fo-s4', 'fo-e-1', 'fo-e-2', 'fo-e-3', 'fo-e-4'],
        packet: 'fo-e-1',
      },
      {
        caption: 'Shards 1, 2, and 3 reply in 11–14 ms. `search-api` cannot answer yet, because it needs all 4 results.',
        active: ['fo-s1', 'fo-s2', 'fo-s3'],
      },
      {
        caption: 'Shard 4 hits its p99 on this call and takes 400 ms. So the whole request takes about 400 ms.',
        active: ['fo-agg'],
        failed: ['fo-s4'],
        packet: 'fo-e-4',
      },
      {
        caption: 'With 4 shards, 1 − 0.99⁴ = 3.9% of requests wait for at least one shard p99. With 100 shards, 63% of requests do.',
        active: ['fo-client', 'fo-agg'],
      },
    ],
  },
  {
    id: 'd01-7-buckets',
    title: 'From bucket counters to one p99',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'hb-a', kind: 'service', label: 'Pod A', sub: 'bucket counters', col: 0, row: 0 },
      { id: 'hb-b', kind: 'service', label: 'Pod B', sub: 'bucket counters', col: 0, row: 2 },
      { id: 'hb-prom', kind: 'datastore', label: 'Prometheus', sub: 'scrape every 15 s', col: 1, row: 1 },
      { id: 'hb-sum', kind: 'note', label: 'sum by (le)', sub: 'add pod counts', col: 2, row: 1 },
      { id: 'hb-q', kind: 'note', label: 'p99 estimate', sub: 'histogram_quantile', col: 3, row: 1 },
      { id: 'hb-avg', kind: 'note', label: 'avg of p99s', sub: 'wrong number', col: 2, row: 2 },
    ],
    edges: [
      { id: 'hb-e-a', from: 'hb-prom', to: 'hb-a', kind: 'sync', label: 'scrape' },
      { id: 'hb-e-b', from: 'hb-prom', to: 'hb-b', kind: 'sync', label: 'scrape', labelSide: 'b' },
      { id: 'hb-e-s', from: 'hb-prom', to: 'hb-sum', kind: 'link', label: 'rate()' },
      { id: 'hb-e-q', from: 'hb-sum', to: 'hb-q', kind: 'link', label: 'interpolate' },
      { id: 'hb-e-x', from: 'hb-prom', to: 'hb-avg', kind: 'link', label: 'p99 per pod', labelSide: 'b' },
    ],
    steps: [
      {
        caption: 'Each request adds 1 to every bucket whose bound `le` is at or above its duration. Pod A and pod B keep their own counters.',
        active: ['hb-a', 'hb-b'],
      },
      {
        caption: 'Prometheus scrapes `/metrics` from each pod every 15 s. It stores each bucket of each pod as one time series.',
        active: ['hb-prom', 'hb-a', 'hb-b'],
        packet: 'hb-e-a',
      },
      {
        caption: 'The query takes `rate()` of each bucket. Then `sum by (le)` adds the pods together, because counts can be added.',
        active: ['hb-prom', 'hb-sum', 'hb-e-s'],
        packet: 'hb-e-s',
      },
      {
        caption: '`histogram_quantile(0.99, ...)` finds the bucket that holds rank 0.99 × count. Then it interpolates inside that bucket.',
        active: ['hb-sum', 'hb-q'],
        packet: 'hb-e-q',
      },
      {
        caption: 'A p99 per pod followed by `avg` gives a number that matches no real distribution. Do not average percentiles.',
        active: ['hb-prom'],
        failed: ['hb-avg', 'hb-e-x'],
      },
    ],
  },
];

export const glossary: GlossaryTerm[] = [
  {
    id: 'percentile',
    term: 'Percentile (p50, p95, p99)',
    definition:
      'The value that a given share of the measurements does not exceed. The p99 latency is the time that 99% of requests stay at or below. With the nearest-rank method, sort the n values and take the value at rank p / 100 × n, rounded up.',
  },
  {
    id: 'tail-latency',
    term: 'Tail latency',
    definition:
      'The duration of the slowest requests, usually p99 and above. It comes from rare events such as GC pauses, cache misses, retries, and waits in a queue. The average does not show it.',
  },
  {
    id: 'latency-histogram',
    term: 'Latency histogram',
    definition:
      'A metric that counts requests in buckets of duration. In Prometheus, each bucket counts the requests at or below its bound `le`, and `_sum` and `_count` give the mean. Bucket counts from many instances can be added.',
    aws: 'CloudWatch percentile statistics (p50, p99); Amazon Managed Service for Prometheus',
    gcp: 'Cloud Monitoring distribution metric',
    azure: 'Azure Monitor managed service for Prometheus',
  },
  {
    id: 'fan-out',
    term: 'Fan-out',
    definition:
      'A pattern in which one request calls many backends in parallel and waits for all replies. The request is as slow as its slowest call, so the tail of each backend reaches many requests.',
  },
];

export const lesson: Lesson = {
  id: '01.7',
  title: 'Latency distributions: percentiles and histograms',
  minutes: 24,
  objectives: [
    'Calculate p50, p95, and p99 from a latency sample, and state what the average hides.',
    'Estimate a percentile from histogram buckets, and choose bucket bounds that include the latency target and the timeout.',
    'Explain why percentiles from different pods or time windows cannot be averaged, and add the bucket counts instead.',
  ],
  pretest: [
    {
      id: '01.7.p1',
      type: 'choice',
      exercise: 'predict',
      prompt: 'Ten requests take these times: nine take 20 ms, and one takes 2,000 ms. Which statement is correct?',
      options: [
        {
          id: 'a',
          text: 'The mean is 218 ms, and it describes a typical request.',
          correct: false,
          why: 'No request took about 218 ms. Nine took 20 ms, and one took 2,000 ms. The mean of a skewed set describes no real request.',
        },
        {
          id: 'b',
          text: 'The mean is 218 ms. Nine requests were about 11 times faster than the mean, and one was about 9 times slower.',
          correct: true,
          why: '9 × 20 + 2,000 = 2,180 ms, and 2,180 / 10 = 218 ms. The mean sits in a gap where no request is.',
        },
        {
          id: 'c',
          text: 'The median is 218 ms.',
          correct: false,
          why: 'The median is the middle value of the sorted set, here 20 ms. Engineers often read the mean as the median, and then they think that a typical request is slow.',
        },
        {
          id: 'd',
          text: 'The p90 is 2,000 ms.',
          correct: false,
          why: 'The p90 rank is 0.9 × 10 = 9, and the 9th sorted value is 20 ms. Only the maximum, the 10th value, is 2,000 ms.',
        },
      ],
      explanation: 'One slow value moves the mean far from all real values. Percentiles show the typical request and the slow requests separately.',
    },
    {
      id: '01.7.p2',
      type: 'choice',
      exercise: 'predict',
      prompt: 'Two pods serve one API. Pod A has a p99 of 100 ms, and pod B has a p99 of 900 ms. What is the p99 of the API?',
      options: [
        {
          id: 'a',
          text: 'Exactly 500 ms, the mean of the two values.',
          correct: false,
          why: 'Percentiles do not average. The mean ignores how much traffic each pod serves and the shape of each distribution.',
        },
        {
          id: 'b',
          text: 'Exactly 900 ms, the larger value.',
          correct: false,
          why: 'The larger value is only an upper bound. Most requests on pod A are fast, so the combined p99 is usually lower.',
        },
        {
          id: 'c',
          text: 'It cannot be calculated from these two numbers. It is between 100 ms and 900 ms, and the bucket counts of both pods give it.',
          correct: true,
          why: 'The combined p99 is always between the smallest and the largest per-pod p99. Its exact value needs the counts, which a histogram keeps.',
        },
        {
          id: 'd',
          text: 'Exactly 1,000 ms, the sum of the two values.',
          correct: false,
          why: 'Each request goes to one pod, not to both. The durations of different requests do not add.',
        },
      ],
      explanation: 'Add counts, not percentiles. A histogram keeps a count per bucket, so a query can add the pods and then estimate one percentile.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: '`search-api` has an alert on average latency above 150 ms. The alert has not fired in a month. Support tickets say that some searches take more than one second.',
    },
    {
      kind: 'metric',
      chart: {
        title: 'search-api: average and p99 latency, all pods',
        unit: 'ms',
        x: ['10:00', '10:05', '10:10', '10:15', '10:20', '10:25', '10:30', '10:35', '10:40', '10:45'],
        series: [
          { label: 'Average', points: [31, 32, 30, 36, 58, 66, 37, 33, 32, 31] },
          { label: 'p99', points: [180, 190, 175, 420, 1900, 2300, 410, 200, 185, 190] },
        ],
        threshold: { value: 150, label: 'Average alert: 150 ms' },
      },
    },
    {
      kind: 'p',
      text: 'At 10:20 the p99 rose to 2.3 s for 10 minutes. The average rose only to 66 ms, so the alert stayed quiet. An agent built this dashboard and this alert. You must say what the average hides, calculate the real percentiles, and decide what to alert on.',
    },
  ],
  segments: [
    {
      id: '01.7.s1',
      heading: 'What the average hides',
      blocks: [
        {
          kind: 'p',
          text: 'Request durations are not symmetric. Most requests are fast, and a few are very slow because of cache misses, {{term:garbage-collection|GC}} pauses, retries, or a wait for a {{term:connection-pool|pool}}. These slow requests are the {{term:tail-latency|tail}}.',
        },
        {
          kind: 'p',
          text: 'Take ten request durations in ms: 8, 9, 9, 10, 11, 12, 13, 15, 40, and 900. The mean is 1,027 / 10 = 103 ms. Nine of the ten requests are faster than the mean, and one request is about nine times slower. The mean is a sum divided by a count, so it cannot show how many requests were slow.',
        },
        {
          kind: 'ask',
          question: 'Why is the average a bad number for a latency alert?',
          answer:
            'The average mixes the fast majority with the slow few. If 2% of requests take 2 s, the mean rises by only about 40 ms. The users of those 2% wait 2 s, and an alert on the mean stays quiet.',
        },
      ],
    },
    {
      id: '01.7.s2',
      heading: 'Calculate a percentile from a sample',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:percentile}} is the value that a given share of requests does not exceed. The p99 is the time that 99% of requests stay at or below. The p50 is the median. Use the nearest-rank method:',
        },
        {
          kind: 'list',
          ordered: true,
          items: [
            'Sort the n values from fastest to slowest.',
            'Calculate the rank: p / 100 × n. Round it up to the next whole number.',
            'Take the value at that rank. That value is the percentile.',
          ],
        },
        {
          kind: 'table',
          head: ['Statistic', 'Rank in the 10 values', 'Value', 'What it tells you'],
          rows: [
            ['p50', '0.5 × 10 = 5', '11 ms', 'What a typical request sees'],
            ['p90', '0.9 × 10 = 9', '40 ms', 'Only 1 request in 10 is slower than this'],
            ['p99', '0.99 × 10 = 9.9, so 10', '900 ms', 'Here it is the maximum: the sample is too small'],
            ['Mean', 'No rank', '103 ms', 'Total time / count; it hides the tail'],
          ],
        },
        {
          kind: 'p',
          text: 'A p99 needs enough values. With 10 or 20 values, the p99 is the maximum, and one value changes it. Use at least a few hundred requests in each window for a stable p99.',
        },
        {
          kind: 'notice',
          level: 'note',
          text: 'Tools use different methods. PostgreSQL `percentile_disc(0.99)` returns a real value from the sample, the same as the nearest-rank method. `percentile_cont(0.99)` interpolates between two values. On small samples, the results differ a little.',
        },
      ],
    },
    {
      id: '01.7.s3',
      heading: 'Why the tail matters: fan-out',
      blocks: [
        {
          kind: 'p',
          text: 'In a {{term:fan-out}}, one request calls many backends in parallel and waits for all of them. The request is as slow as its slowest call. So a backend p99 becomes a common event for the caller.',
        },
        { kind: 'diagram', diagramId: 'd01-7-fanout', caption: 'Step through one search that waits for 4 shards.' },
        {
          kind: 'table',
          head: ['Parallel calls per request', 'Requests that wait for at least one backend p99'],
          rows: [
            ['1', '1%'],
            ['4', '1 − 0.99⁴ = 3.9%'],
            ['20', '1 − 0.99²⁰ = 18%'],
            ['100', '1 − 0.99¹⁰⁰ = 63%'],
          ],
        },
        {
          kind: 'ask',
          question: 'A backend has a p50 of 10 ms and a p99 of 400 ms. One request fans out to 100 of these backends. What does the median request take?',
          answer:
            'The request is fast only when all 100 calls are fast. For the median request, each call must be at or below the backend p99.3, because 0.993¹⁰⁰ ≈ 0.5. The p99.3 is at least the p99, so the median request takes 400 ms or more, not 10 ms.',
        },
      ],
    },
    {
      id: '01.7.s4',
      heading: 'Histograms: count requests in buckets',
      blocks: [
        {
          kind: 'p',
          text: 'A busy service cannot keep every duration. A {{term:latency-histogram}} keeps one counter per bucket instead. In Prometheus, the bucket `le="0.25"` counts every request that took 0.25 s or less, so the counts are cumulative. The series `_sum` and `_count` give the mean: 322.4 s / 10,000 = 32 ms.',
        },
        {
          kind: 'artifact',
          artifact: {
            title: 'GET /metrics on one search-api pod, 60 s after start (excerpt)',
            language: 'text',
            lines: [
              '# HELP http_server_request_duration_seconds Duration of HTTP server requests in seconds',
              '# TYPE http_server_request_duration_seconds histogram',
              'http_server_request_duration_seconds_bucket{route="/search",le="0.025"} 9000',
              'http_server_request_duration_seconds_bucket{route="/search",le="0.05"} 9500',
              'http_server_request_duration_seconds_bucket{route="/search",le="0.1"} 9700',
              'http_server_request_duration_seconds_bucket{route="/search",le="0.25"} 9850',
              'http_server_request_duration_seconds_bucket{route="/search",le="0.5"} 9920',
              'http_server_request_duration_seconds_bucket{route="/search",le="1"} 9960',
              'http_server_request_duration_seconds_bucket{route="/search",le="2.5"} 10000',
              'http_server_request_duration_seconds_bucket{route="/search",le="+Inf"} 10000',
              'http_server_request_duration_seconds_sum{route="/search"} 322.4',
              'http_server_request_duration_seconds_count{route="/search"} 10000',
            ],
          },
        },
        {
          kind: 'p',
          text: 'To estimate a percentile, find the bucket that holds the rank, and interpolate inside it. For the p99 of 10,000 requests, the rank is 9,900. The bucket `le="0.5"` holds ranks 9,851 to 9,920, so p99 ≈ 0.25 + 0.25 × (9,900 − 9,850) / 70 = 0.43 s.',
        },
        { kind: 'diagram', diagramId: 'd01-7-buckets', caption: 'Step through the path from the counters in each pod to one p99 for the service.' },
        {
          kind: 'list',
          items: [
            'Put a bound exactly at the latency target, for example `0.3` for 300 ms. Then the share of requests over the target is an exact count.',
            'Put bounds above the longest timeout, for example `5` and `10` for a 5 s gateway timeout.',
            'Keep about 10–15 bounds. Each bound adds one time series for each label set. Prometheus native histograms and OpenTelemetry exponential histograms set the bounds automatically.',
          ],
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'The estimate is only as good as the buckets. Inside a bucket, `histogram_quantile` assumes an even spread. If the rank falls in the `+Inf` bucket, the result is the highest finite bound, for example 2.5 s, even when requests took 30 s.',
        },
      ],
    },
    {
      id: '01.7.s5',
      heading: 'Percentiles cannot be averaged',
      blocks: [
        {
          kind: 'p',
          text: 'A percentile belongs to one distribution. The p99 of pod A and the p99 of pod B do not combine into the p99 of the service. The same is true over time: the mean of 60 one-minute p99 values is not the p99 of the hour.',
        },
        {
          kind: 'table',
          head: ['Method (pod A 900 req/s, pod B 100 req/s)', 'p99', 'Correct?'],
          rows: [
            ['p99 of pod A alone', '0.20 s', 'For pod A only'],
            ['p99 of pod B alone', '2.4 s', 'For pod B only'],
            ['Mean of the two p99 values', '1.3 s', 'No: it ignores traffic and shape'],
            ['Add the bucket counts, then estimate the p99', '1.75 s', 'Yes'],
          ],
        },
        {
          kind: 'p',
          text: 'Counts can be added, and percentiles cannot. So add the bucket counts of all pods first, and then estimate the percentile once. In PromQL: `histogram_quantile(0.99, sum by (le) (rate(http_server_request_duration_seconds_bucket[5m])))`.',
        },
        {
          kind: 'ask',
          question: 'Why can a Prometheus summary with `quantile="0.99"` not give the p99 of 12 pods?',
          answer:
            'A summary calculates the quantile inside each pod and exports only the result. The counts are gone, so no query can combine the pods correctly. Use a histogram when you need a percentile for the whole service.',
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'A daily panel that shows the mean of the 5-minute p99 values hides the worst 5 minutes. Calculate the p99 of the day from the bucket counts of the day.',
        },
      ],
    },
  ],
  worked: {
    title: 'Find what the average hides in 20 requests',
    problem: [
      {
        kind: 'p',
        text: 'An agent exported 20 durations of `GET /search` from the access log. It reports "mean 108 ms, under the 150 ms target". Calculate p50, p95, and p99, and state what the mean hides.',
      },
      {
        kind: 'artifact',
        artifact: {
          title: 'durations_ms.txt (20 requests, 10:20–10:21)',
          language: 'text',
          lines: ['21 410 15 18 95 12 27 1250 16 22', '35 19 14 58 25 18 31 15 42 24'],
        },
      },
    ],
    steps: [
      { text: 'The sorted values are 12, 14, 15, 15, 16, 18, 18, 19, 21, 22. Then come 24, 25, 27, 31, 35, 42, 58, 95, 410, 1,250.', fade: 0 },
      { text: 'Check the mean: the sum is 2,167 ms, so the mean is 2,167 / 20 = 108 ms. The number of the agent is correct.', fade: 1 },
      { text: 'For p50, the rank is 0.5 × 20 = 10. The 10th value is 22 ms. A typical request is about five times faster than the mean.', fade: 1 },
      { text: 'For p95, the rank is 0.95 × 20 = 19, and the 19th value is 410 ms. For p99, the rank is 19.8, rounded up to 20, so the p99 is 1,250 ms.', fade: 2 },
      { text: 'State what the mean hides: 2 of 20 requests (10%) took 410 ms and 1,250 ms. Both are far above the target, but the mean is below it.', fade: 2 },
      { text: 'Note the limit: with 20 values, the p99 is the maximum. Ask for the p99 from the histogram of the full minute before you decide.', fade: 0 },
    ],
    result:
      'p50 = 22 ms, p95 = 410 ms, and p99 = 1,250 ms, against a mean of 108 ms. The mean is below the target, but 10% of the requests miss it. Report the percentiles, and reject the claim.',
  },
  failureModes: [
    {
      title: 'An alert on the average misses a tail incident',
      symptom: 'Users report timeouts, but no alert fires. The average latency moves from 31 ms to 66 ms and stays below its 150 ms threshold.',
      signals:
        'The p99 from `histogram_quantile(0.99, ...)` rises from 180 ms to 2.3 s. The count between the `le="1"` and `le="2.5"` buckets jumps. Access logs show many lines with `duration_ms=2001` to `2004`, close to a 2 s downstream timeout.',
      fix: 'Alert on the share of requests slower than the target, from a bucket at the target bound. Show p50, p95, and p99 next to the average on the dashboard.',
    },
    {
      title: 'The p99 stops at a bucket bound',
      symptom: 'During an incident, the p99 graph is flat at exactly 1 s, but traces show requests of 5 s. In normal hours, the p99 jumps between a few fixed values.',
      signals:
        'The `le="+Inf"` count grows faster than the highest finite bucket. `histogram_quantile` returns the highest finite bound when the rank falls in `+Inf`. The bounds near the target are far apart, for example `0.1` and `0.5` around a 300 ms target.',
      fix: 'Add a bound at the target and bounds above the longest timeout. Or use native or exponential histograms, which have many small buckets.',
    },
    {
      title: 'Averaged percentiles hide one bad pod',
      symptom: 'The dashboard p99 is about 430 ms, but traces show many requests of 2 s or more. One of 12 pods runs on a node with a noisy neighbor.',
      signals:
        'The panel query is `avg(histogram_quantile(0.99, rate(http_server_request_duration_seconds_bucket[5m])))`. It calculates one p99 per pod and route, and then it averages them. The p99 of the bad pod alone is 2.4 s.',
      fix: 'Add the bucket counts first: `histogram_quantile(0.99, sum by (le) (rate(..._bucket[5m])))`. Keep a separate panel with the p99 per pod to find a bad pod.',
    },
  ],
  drill: {
    id: '01.7.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b'],
    prompt:
      'An agent added latency metrics and an alert to `search-api`. The target is 99% of requests in 300 ms, and the gateway timeout is 5 s. The service runs 12 pods. Find the defects that make the p99 or the alert wrong.',
    artifact: {
      title: 'PR #482: latency histogram and alert for search-api (agent output)',
      language: 'text',
      lines: [
        '// src/metrics/http.ts',
        "import client from 'prom-client';",
        "import type { NextFunction, Request, Response } from 'express';",
        '',
        '// Target: 99% of requests in 300 ms. Gateway timeout: 5 s.',
        'export const httpDuration = new client.Histogram({',
        "  name: 'http_server_request_duration_seconds',",
        "  help: 'Duration of HTTP server requests in seconds',",
        "  labelNames: ['method', 'route', 'status'],",
        '  buckets: [0.05, 0.1, 0.5, 1],',
        '});',
        '',
        'export function timing(req: Request, res: Response, next: NextFunction) {',
        '  const start = process.hrtime.bigint();',
        "  res.on('finish', () => {",
        '    if (res.statusCode >= 500) return; // errors are counted in http_errors_total',
        '    const seconds = Number(process.hrtime.bigint() - start) / 1e9;',
        "    const route = req.route?.path ?? 'unmatched';",
        '    httpDuration.observe({ method: req.method, route, status: String(res.statusCode) }, seconds);',
        '  });',
        '  next();',
        '}',
        '',
        '# alerts/search-api.rules.yaml',
        'groups:',
        '  - name: search-api-latency',
        '    rules:',
        '      - alert: SearchApiP99High',
        '        expr: |',
        '          avg by (service) (',
        '            histogram_quantile(0.99, rate(http_server_request_duration_seconds_bucket{service="search-api"}[5m]))',
        '          ) > 0.3',
        '        for: 10m',
        '        labels:',
        '          severity: page',
      ],
    },
    defects: [
      {
        lines: [10],
        title: 'Buckets miss the target and stop below the timeout',
        why: 'No bound sits at 0.3 s, so the p99 near the target is a guess from linear interpolation between 0.1 and 0.5. The highest finite bound is 1 s. During an incident, the p99 shows at most 1 s, though requests wait up to the 5 s timeout.',
        fix: 'Use bounds such as `[0.025, 0.05, 0.1, 0.2, 0.3, 0.4, 0.5, 0.75, 1, 2.5, 5, 10]`. They include the target and go above the timeout.',
      },
      {
        lines: [15, 16],
        title: 'Failed and abandoned requests are not recorded',
        why: 'Line 16 drops every 5xx response. In an incident, the slowest requests often end as HTTP 503 after a downstream timeout. Also, `finish` does not fire when the gateway closes the connection at its 5 s timeout. The p99 then shows only the fast successful requests, and it looks healthy.',
        fix: 'Observe every request in a `close` handler, which runs for finished and abandoned responses. Keep `status` as a label, with a value such as `aborted` when `res.writableFinished` is false.',
      },
      {
        lines: [30, 31],
        title: 'The alert averages percentiles',
        why: 'Without `sum by (le)`, `histogram_quantile` returns one p99 for each pod, route, method, and status. Then `avg` gives each series the same weight, whatever its traffic. One slow pod or one rare route moves the result, and the number matches no real distribution.',
        fix: 'Use `histogram_quantile(0.99, sum by (le) (rate(http_server_request_duration_seconds_bucket{service="search-api"}[5m]))) > 0.3`.',
      },
    ],
    decoys: [
      {
        lines: [14],
        why: '`process.hrtime.bigint()` reads a monotonic clock. It is the correct timer for durations, because a wall-clock change cannot make it jump.',
      },
      {
        lines: [18],
        why: 'The label uses the route template, such as `/search/:id`, not the raw URL. The label values stay bounded, so the number of series stays small.',
      },
      {
        lines: [33],
        why: 'A `for` of 10 minutes keeps a short spike from paging somebody. For a paging alert on a 300 ms target, 5–10 minutes is a normal choice.',
      },
    ],
    explanation:
      'Each defect makes the p99 look different from the real distribution. Check three things: what the histogram records, where the bucket bounds are, and whether the query adds counts before it estimates a percentile.',
  },
  retrieval: [
    {
      id: '01.7.r1',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'A log query returns 200 request durations, sorted from fastest to slowest. Positions 196 to 200 hold 480 ms, 520 ms, 610 ms, 880 ms, and 1,900 ms. What is the p99 with the nearest-rank method?',
      unit: 'ms',
      answer: 610,
      tolerance: { kind: 'abs', value: 0 },
      steps: [
        'Rank = 0.99 × 200 = 198. The rank is a whole number, so no rounding is necessary.',
        'Positions 196, 197, and 198 hold 480 ms, 520 ms, and 610 ms.',
        'The value at rank 198 is 610 ms, so the p99 is 610 ms.',
      ],
      explanation:
        'Sort, calculate the rank as p / 100 × n, round up, and read the value. Two requests in 200 (1%) are slower than the p99.',
    },
    {
      id: '01.7.r2',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['a', 'd'],
      prompt:
        'A search request calls 30 index shards in parallel and waits for all replies. Each call, independently, has a 1% chance to take more than 200 ms. What percentage of search requests wait more than 200 ms?',
      unit: '%',
      answer: 26,
      tolerance: { kind: 'abs', value: 2 },
      steps: [
        'The chance that one call is fast is 0.99.',
        'The chance that all 30 calls are fast is 0.99³⁰ = 0.74.',
        'The chance that at least one call is slow is 1 − 0.74 = 0.26, so 26% of requests.',
      ],
      explanation:
        'Fan-out turns a backend p99 into a common event for the caller. Decrease the number of parallel calls, or decrease the tail of the backend.',
    },
    {
      id: '01.7.r3',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'A histogram shows these cumulative counts per second: `le="0.1"` 950, `le="0.25"` 985, `le="0.5"` 998, `le="1"` 1,000, `le="+Inf"` 1,000. Estimate the p99 in ms with linear interpolation, as `histogram_quantile` does.',
      unit: 'ms',
      answer: 346,
      tolerance: { kind: 'abs', value: 15 },
      steps: [
        'Rank = 0.99 × 1,000 = 990.',
        'The first bucket with a count of 990 or more is `le="0.5"`. It holds the ranks from 986 to 998, which is 13 requests.',
        'Position in the bucket: (990 − 985) / 13 = 0.38.',
        'Estimate: 0.25 + 0.38 × (0.5 − 0.25) = 0.346 s, so about 346 ms.',
      ],
      explanation:
        'The estimate assumes an even spread inside the bucket. The real p99 can be anywhere from 250 ms to 500 ms. A bound at the target makes the answer near the target exact.',
    },
    {
      id: '01.7.r4',
      type: 'choice',
      exercise: 'review',
      proofs: ['b'],
      prompt:
        '`search-api` runs on 12 pods. An agent adds this dashboard query for its p99: `avg(histogram_quantile(0.99, rate(http_server_request_duration_seconds_bucket[5m])))`. What do you report?',
      options: [
        {
          id: 'a',
          text: 'Approve. The query calculates the p99 of each pod and averages them across the 12 pods.',
          correct: false,
          why: 'An average of percentiles is not a percentile. The mean gives a low-traffic route or a bad pod the same weight as a busy series.',
        },
        {
          id: 'b',
          text: 'Request a change: add the buckets first with `histogram_quantile(0.99, sum by (le) (rate(http_server_request_duration_seconds_bucket[5m])))`.',
          correct: true,
          why: 'Bucket counts add correctly across pods and routes. The query then estimates the quantile once, from the combined distribution.',
        },
        {
          id: 'c',
          text: 'Request a change: use `irate` instead of `rate`.',
          correct: false,
          why: '`irate` uses only the last two samples, so the result is noisier. It does not fix the average of percentiles.',
        },
        {
          id: 'd',
          text: 'Request a change: use `max` instead of `avg`.',
          correct: false,
          why: 'The maximum of the per-pod p99 values is only an upper bound. It is still not the p99 of the service, and one rare route can set it.',
        },
      ],
      explanation: 'Add counts, then estimate the percentile once. Use per-pod percentiles only to find a bad pod.',
    },
    {
      id: '01.7.r5',
      type: 'choice',
      exercise: 'tradeoff',
      justify: true,
      proofs: ['c'],
      prompt: 'The target for `search-api` is "99% of requests in 300 ms". Which alert do you approve? Write your reason.',
      options: [
        {
          id: 'a',
          text: 'Average latency above 300 ms for 10 minutes.',
          correct: false,
          why: 'The mean stays low while a few percent of requests are very slow. The target can fail for hours with no alert.',
        },
        {
          id: 'b',
          text: 'Maximum latency above 300 ms.',
          correct: false,
          why: 'One slow request out of millions fires it. The alert pages all day, and the team stops reading it.',
        },
        {
          id: 'c',
          text: 'Share of requests slower than 300 ms above 1% for 10 minutes, from the `le="0.3"` bucket and `_count`.',
          correct: true,
          why: 'It measures the target directly. A bucket bound at exactly 0.3 s gives an exact count, with no interpolation.',
        },
        {
          id: 'd',
          text: 'The mean of the `quantile="0.99"` values of a summary metric over all pods, above 300 ms.',
          correct: false,
          why: 'Summary quantiles cannot be combined across pods. Their mean is not the p99 of the service.',
        },
      ],
      explanation:
        'An alert on the share of slow requests matches the target exactly, but it needs a bucket bound at the target. The query is `1 - sum(rate(..._bucket{le="0.3"}[5m])) / sum(rate(..._count[5m])) > 0.01`.',
    },
    {
      id: '01.7.r6',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'The average latency of an API goes from 40 ms to 70 ms. The p50 stays at 25 ms. The p99 goes from 300 ms to 2.1 s. What is the most probable change?',
      options: [
        {
          id: 'a',
          text: 'A small share of requests became very slow. For example, about 1.5% of requests now wait for a 2 s timeout.',
          correct: true,
          why: '1.5% × 2,000 ms = 30 ms, which matches the rise of the mean. The p50 does not move, so the typical request is unchanged.',
        },
        {
          id: 'b',
          text: 'All requests became about 75% slower.',
          correct: false,
          why: 'Then the p50 would rise too. This mistake comes from reading the mean as the behavior of every request.',
        },
        {
          id: 'c',
          text: 'Traffic doubled.',
          correct: false,
          why: 'The numbers say nothing about the rate. More traffic that causes queueing usually moves the p50 as well.',
        },
        {
          id: 'd',
          text: 'The metrics are broken, because the mean and the p99 disagree.',
          correct: false,
          why: 'They do not disagree. A small, very slow tail moves the p99 a lot and the mean a little.',
        },
      ],
      explanation:
        'Read the p50, the p99, and the mean together. A stable p50 with a rising p99 points to a tail cause, such as a timeout, a retry, or one bad instance.',
    },
  ],
  checklist: [
    'Latency dashboards show p50, p95, and p99 next to the mean. Alerts use a percentile or the share of requests over the target.',
    'Histogram bucket bounds include the latency target and go above the longest timeout.',
    'Queries add bucket counts with `sum by (le)` before `histogram_quantile`. No query averages percentiles over pods or over time.',
    'The histogram records every request, including errors and timeouts, with bounded labels such as route templates.',
    'A percentile claim names its time window and its sample size. A p99 from fewer than a few hundred requests is not evidence.',
    'A design with fan-out states the effect of the backend tail: 1 − 0.99ⁿ of requests wait for at least one backend p99.',
  ],
  glossary: ['percentile', 'tail-latency', 'latency-histogram', 'fan-out'],
};
