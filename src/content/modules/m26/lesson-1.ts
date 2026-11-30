import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'sli',
    term: 'SLI (service level indicator)',
    definition:
      'A measured ratio of good events to valid events over a time window. Example: the share of valid `POST /orders` requests that did not fail, measured at the load balancer.',
    aws: 'CloudWatch Application Signals service level indicator',
    gcp: 'Cloud Monitoring SLI',
    azure: 'Azure Monitor metric or log query used as an SLI',
  },
  {
    id: 'slo',
    term: 'SLO (service level objective)',
    definition:
      'A target for an SLI over a stated window, for example "99.9% of valid requests succeed in a rolling 30-day window". It sets the error budget.',
    aws: 'CloudWatch Application Signals SLO',
    gcp: 'Cloud Monitoring SLO',
    azure: 'Azure Monitor SLO (from Prometheus recording rules or log queries)',
  },
  {
    id: 'sla',
    term: 'SLA (service level agreement)',
    definition:
      'A contract with a customer that promises a service level and states a penalty, such as service credits. It is looser than the internal SLO, so the team gets a warning before a penalty.',
  },
  {
    id: 'good-event',
    term: 'Good event',
    definition:
      'A valid event that met the SLI condition, for example a request that did not get a server error and finished under the latency threshold.',
  },
  {
    id: 'valid-event',
    term: 'Valid event',
    definition:
      'An event that counts in the SLI denominator. Client mistakes such as 400 and 404 are not valid. A 429 or 503 that the service sends under overload stays valid and bad.',
  },
  {
    id: 'availability-sli',
    term: 'Availability SLI',
    definition:
      'The share of valid requests that did not fail. Failures include all 5xx at the load balancer, timeouts, and the 429 and 503 that the service sends under overload.',
  },
  {
    id: 'latency-sli',
    term: 'Latency SLI (threshold ratio)',
    definition:
      'The share of valid requests that finish faster than a threshold, for example 400 ms. It is a ratio of counts, not an average and not a percentile value.',
  },
  {
    id: 'freshness-sli',
    term: 'Freshness SLI',
    definition:
      'The share of time in which the output of a pipeline is less than a stated delay behind its input. A stopped pipeline counts as bad, not as missing data.',
  },
  {
    id: 'end-to-end-delay',
    term: 'End-to-end delay',
    definition:
      'The time from an event at the source, such as a committed order, until its result is visible at the output, such as search.',
  },
  {
    id: 'measurement-point',
    term: 'Measurement point',
    definition:
      'The place where an SLI counts events: a synthetic client, the edge, the load balancer, or the service. Each point misses the failures that happen before it.',
  },
  {
    id: 'synthetic-client',
    term: 'Synthetic client',
    definition:
      'A scheduled probe that sends test requests from outside, like a user. It sees DNS, TLS, and edge failures, but it sends few requests.',
    aws: 'CloudWatch Synthetics canary',
    gcp: 'Cloud Monitoring uptime check or synthetic monitor',
    azure: 'Application Insights availability test',
  },
  {
    id: 'slo-window',
    term: 'SLO window',
    definition:
      'The period over which an SLO is measured. A rolling window (the last 30 days) has no reset day. A calendar window resets on a fixed date, such as the first day of the month.',
  },
  {
    id: 'error-budget',
    term: 'Error budget',
    definition:
      'The number of bad events that the SLO allows in its window: (1 − SLO) × valid events. The team spends it on releases, experiments, and incidents.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd26-1-sli-ratio',
    title: 'An SLI counts two kinds of events',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'req', kind: 'client', label: 'Requests', sub: 'all, at the LB', col: 0, row: 0 },
      { id: 'filter', kind: 'process', label: 'Valid filter', sub: 'drop 4xx, keep 429', col: 1, row: 0 },
      { id: 'classify', kind: 'process', label: 'Good classifier', sub: 'not 5xx, < 400 ms', col: 2, row: 0 },
      { id: 'valid', kind: 'note', label: 'valid count', col: 1, row: 1 },
      { id: 'good', kind: 'note', label: 'good count', col: 2, row: 1 },
      { id: 'ratio', kind: 'note', label: 'SLI = good/valid', col: 2, row: 2 },
    ],
    edges: [
      { id: 'e1', from: 'req', to: 'filter', kind: 'sync', label: 'every request' },
      { id: 'e2', from: 'filter', to: 'classify', kind: 'sync', label: 'valid only' },
      { id: 'e3', from: 'filter', to: 'valid', kind: 'link', label: '+1' },
      { id: 'e4', from: 'classify', to: 'good', kind: 'link', label: '+1 if good' },
      { id: 'e5', from: 'valid', to: 'ratio', kind: 'link', label: 'denominator' },
      { id: 'e6', from: 'good', to: 'ratio', kind: 'link', label: 'numerator' },
    ],
    steps: [
      {
        caption: 'Every request that reaches the load balancer is a candidate event. The count starts as close to the user as the data allows.',
        active: ['req', 'e1', 'filter'],
        packet: 'e1',
      },
      {
        caption: 'The filter removes client mistakes, such as 400 and 404. A 429 or 503 that the service sends under overload stays in the valid set.',
        active: ['filter', 'valid', 'e3'],
      },
      {
        caption: 'The classifier marks a valid request as good when it is not a 5xx, not a timeout, and faster than the threshold.',
        active: ['classify', 'good', 'e2', 'e4'],
        packet: 'e2',
      },
      {
        caption: 'The SLI is the good count divided by the valid count over the window. It is a ratio of events, not an uptime flag.',
        active: ['valid', 'good', 'ratio', 'e5', 'e6'],
      },
    ],
  },
  {
    id: 'd26-1-measure-points',
    title: 'Measurement points on the request path',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'syn', kind: 'client', label: 'Synthetic client', sub: 'few requests', col: 0, row: 0 },
      { id: 'edge', kind: 'balancer', label: 'Edge / CDN', sub: 'DNS, TLS', col: 1, row: 0 },
      { id: 'lb', kind: 'balancer', label: 'Load balancer', sub: 'every request', col: 2, row: 0 },
      { id: 'svc', kind: 'service', label: 'orders-api', sub: 'service metrics', col: 3, row: 0 },
      { id: 'db', kind: 'datastore', label: 'PostgreSQL', col: 3, row: 1 },
      { id: 'hc', kind: 'process', label: 'Health checker', sub: 'GET /health', col: 2, row: 1 },
    ],
    edges: [
      { id: 'm1', from: 'syn', to: 'edge', kind: 'sync' },
      { id: 'm2', from: 'edge', to: 'lb', kind: 'sync' },
      { id: 'm3', from: 'lb', to: 'svc', kind: 'sync' },
      { id: 'm4', from: 'svc', to: 'db', kind: 'sync', label: 'SQL' },
      { id: 'm5', from: 'hc', to: 'svc', kind: 'sync', label: 'one path' },
    ],
    steps: [
      {
        caption: 'A synthetic client sees DNS, TLS, and edge failures like a user. It sends a few requests per minute, so it misses rare errors.',
        active: ['syn', 'edge', 'm1'],
        packet: 'm1',
      },
      {
        caption: 'The load balancer sees every real request. It also counts the 502 and 504 responses that it makes itself, which the service never logs.',
        active: ['lb', 'm2', 'm3'],
        packet: 'm3',
      },
      {
        caption: 'Service metrics miss every request that never reaches the process: a crashed process, a full accept queue, or a connection reset.',
        active: ['svc', 'm4', 'db'],
        failed: ['m3'],
      },
      {
        caption: 'A health check measures one cheap path on one server. It can pass while `POST /orders` fails for users.',
        active: ['hc', 'm5', 'svc'],
      },
    ],
  },
  {
    id: 'd26-1-freshness',
    title: 'Freshness is measured at the output',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'prod', kind: 'service', label: 'orders-api', sub: 't0 = commit', col: 0, row: 0 },
      { id: 'q', kind: 'queue', label: 'order-events', sub: 'SQS', col: 1, row: 0 },
      { id: 'idx', kind: 'process', label: 'indexer', col: 2, row: 0 },
      { id: 'search', kind: 'datastore', label: 'search index', sub: 't1 = visible', col: 3, row: 0 },
      { id: 'delay', kind: 'note', label: 'delay = t1 − t0', col: 3, row: 1 },
      { id: 'depth', kind: 'note', label: 'depth: misses it', col: 1, row: 1 },
    ],
    edges: [
      { id: 'f1', from: 'prod', to: 'q', kind: 'async', label: 'event' },
      { id: 'f2', from: 'q', to: 'idx', kind: 'async', label: 'receive' },
      { id: 'f3', from: 'idx', to: 'search', kind: 'sync', label: 'upsert' },
      { id: 'f4', from: 'search', to: 'delay', kind: 'link' },
      { id: 'f5', from: 'q', to: 'depth', kind: 'link' },
    ],
    steps: [
      {
        caption: 'The order commits at t0. The event goes to the queue, and the indexer writes it to search, where it becomes visible at t1.',
        active: ['prod', 'q', 'idx', 'search', 'f1', 'f2', 'f3'],
        packet: 'f1',
      },
      {
        caption: 'The indexer deletes messages that fail to write. The queue depth stays low, but the orders never reach search.',
        active: ['idx', 'q', 'depth', 'f5'],
        failed: ['f3'],
      },
      {
        caption: 'The SLI compares the newest committed order with the newest indexed order. The delay grows, so the SLI shows the problem that depth hides.',
        active: ['search', 'delay', 'f4', 'prod'],
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '26.1',
  title: 'SLIs, SLOs, and error budgets',
  minutes: 24,
  objectives: [
    'Write an SLI and SLO for an API and a freshness SLI for a queue pipeline, and calculate the error budget.',
    'Select the measurement point of an SLI (synthetic client, load balancer, or service), and state what each point misses.',
    'Find an SLI that excludes failures that users feel.',
  ],
  pretest: [
    {
      id: '26.1.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'An agent sets the target of `orders-api` as "99.99% uptime, measured by the load balancer health check". In one month, 4% of `POST /orders` requests failed for 50 minutes in total. The instances never stopped. What does this measure report for the month?',
      options: [
        {
          id: 'a',
          text: '100%. The health check calls one cheap path, and that path never failed.',
          correct: true,
          why: 'The health check tests if each instance can answer `GET /health`. It does not count user requests, so a failure in the order path is invisible to it.',
        },
        {
          id: 'b',
          text: 'About 99.88%, because the health check fails for the 50 minutes of the incidents.',
          correct: false,
          why: 'This assumes that the check fails when users fail. The check uses a different code path, and the instances stayed up, so it passed all month.',
        },
        {
          id: 'c',
          text: '96%, because 4% of requests failed.',
          correct: false,
          why: 'The 4% applies only to 50 minutes, not to the month. Also, the health check does not count requests at all.',
        },
        {
          id: 'd',
          text: 'Nothing: the load balancer cannot measure uptime.',
          correct: false,
          why: 'The load balancer records health-check results, so the measure exists. The problem is that it measures the wrong thing.',
        },
      ],
      explanation:
        'Users felt three incidents, and the report shows 100%. A reliability target must count the events that users feel, at a point that sees them.',
    },
    {
      id: '26.1.p2',
      type: 'numeric',
      exercise: 'estimate',
      prompt:
        'A team sets a target of 99.9% of requests succeeding over a rolling 30-day window. How many minutes of full outage does this target allow in the window?',
      unit: 'minutes',
      answer: 43.2,
      tolerance: { kind: 'abs', value: 0.5 },
      steps: [
        '30 days = 30 × 24 × 60 = 43,200 minutes.',
        'Allowed bad share: 1 − 0.999 = 0.001.',
        '43,200 × 0.001 = 43.2 minutes of full outage.',
      ],
      explanation:
        'Each extra nine divides the allowed time by 10. At 99.99%, the same window allows only 4.32 minutes.',
    },
    {
      id: '26.1.p3',
      type: 'choice',
      multiple: true,
      exercise: 'recall',
      prompt: 'An availability measure counts bad responses for `POST /orders`. Which responses must count as bad? Select all that apply.',
      options: [
        {
          id: 'a',
          text: 'A 504 that the load balancer sends after its idle timeout.',
          correct: true,
          why: 'The user got no order. The service never logs this response, so only a load balancer count finds it.',
        },
        {
          id: 'b',
          text: 'A 503 that the service sends when it sheds load.',
          correct: true,
          why: 'The user did nothing wrong. Overload protection is your own failure to serve, so it spends the budget.',
        },
        {
          id: 'c',
          text: 'A 400 for a request body with no `items` field.',
          correct: false,
          why: 'This is a client mistake. Counting it would let a broken client spend your budget, and the team cannot fix it.',
        },
        {
          id: 'd',
          text: 'A 500 from an unhandled exception.',
          correct: true,
          why: 'A server error is the plain case of a failure that users feel.',
        },
        {
          id: 'e',
          text: 'A 404 for an order ID that does not exist.',
          correct: false,
          why: 'The service answered correctly. A correct "not found" is not a reliability failure.',
        },
      ],
      explanation:
        'Bad means "the service failed a user who did nothing wrong". That includes load balancer errors and your own overload responses, and it excludes client mistakes.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'An agent writes the reliability target for `orders-api` (1,200 requests/s): "99.99% uptime, measured by the health check". Last month the report showed 100%. In the same month, users had three incidents. In each one, about 4% of `POST /orders` requests failed. The incidents lasted 50 minutes in total.',
    },
    {
      kind: 'p',
      text: 'The `order-events` pipeline (SQS → indexer → search) shows new orders in search 20 minutes late. Only the queue depth is monitored, and the depth alarm stays green. You must write the targets that would have shown both problems, and review the agent version.',
    },
  ],
  segments: [
    {
      id: '26.1.s1',
      heading: 'An SLI is a ratio of events',
      blocks: [
        {
          kind: 'p',
          text: 'An {{term:sli}} is a ratio: {{term:good-event|good events}} divided by {{term:valid-event|valid events}}, over a window. It is not a flag that says "up". It counts what happened to real requests.',
        },
        { kind: 'diagram', diagramId: 'd26-1-sli-ratio', caption: 'Step through how each request becomes a count.' },
        {
          kind: 'p',
          text: 'An {{term:availability-sli}} counts responses that did not fail. A {{term:latency-sli}} counts requests faster than a threshold, for example 400 ms. A latency SLI is a ratio of counts, not an average and not a {{term:percentile}} value.',
        },
        {
          kind: 'table',
          head: ['Response', 'Valid?', 'Good?', 'Reason'],
          rows: [
            ['201 in 120 ms', 'Yes', 'Yes', 'The user got the result in time.'],
            ['201 in 900 ms', 'Yes', 'Bad for latency', 'Success, but slower than the 400 ms threshold.'],
            ['400, 404', 'No', 'n/a', 'Client mistake. The service answered correctly.'],
            ['429 or 503 from your overload control', 'Yes', 'No', 'The user did nothing wrong.'],
            ['500, 502, 503, 504, client timeout', 'Yes', 'No', 'Server-side failure, at any hop.'],
          ],
        },
        {
          kind: 'ask',
          question: 'Why is a 429 that your own limiter sends counted as bad, while a 404 is not counted?',
          answer:
            'A 404 for a missing order is a correct answer to a wrong request. A 429 under overload means the service could not serve a correct request. The user feels it as a failure, so it spends the budget.',
        },
      ],
    },
    {
      id: '26.1.s2',
      heading: 'Where you measure',
      blocks: [
        {
          kind: 'p',
          text: 'The {{term:measurement-point}} decides which failures the SLI can see. Each point misses the failures that happen before it. Measure as close to the user as the data volume allows.',
        },
        { kind: 'diagram', diagramId: 'd26-1-measure-points', caption: 'Step through what each point sees and misses.' },
        {
          kind: 'table',
          head: ['Point', 'Sees', 'Misses'],
          rows: [
            ['{{term:synthetic-client|Synthetic client}}', 'DNS, TLS, edge, and full-path failures', 'Rare errors: it sends a few requests per minute'],
            ['Load balancer', 'Every real request, and its own 502 and 504', 'DNS and edge failures before it'],
            ['Service metrics', 'Every request the process handled', 'Requests that never reached the process'],
            ['{{term:health-check|Health check}}', 'One cheap path on one server', 'User requests and the order path'],
          ],
        },
        {
          kind: 'ask',
          question: 'The service error ratio is 0.01%, but users report many failures. The ALB metric `HTTPCode_ELB_5XX_Count` is high. What does this tell you?',
          answer:
            'The load balancer makes the errors itself. Examples: a 502 when a target closes a connection, or a 504 when the target does not answer in time. The service never sees or logs these requests. An SLI from the service misses all of them.',
        },
      ],
    },
    {
      id: '26.1.s3',
      heading: 'An SLO is a target and a window',
      blocks: [
        {
          kind: 'p',
          text: 'An {{term:slo}} puts a target on an SLI over an {{term:slo-window}}. Example: "99.9% of valid `POST /orders` requests succeed, in a rolling 30-day window". A rolling window has no reset day. A calendar window resets on the first day of the month, so a bad 30th day is forgotten on the 1st.',
        },
        {
          kind: 'p',
          text: 'An {{term:sla}} is a contract with penalties, so it is looser than the SLO. Each extra nine costs more work and more money. Select the target from user need and past performance, not from a wish.',
        },
        {
          kind: 'table',
          head: ['SLO', 'Bad share allowed', 'Full outage per 30 days'],
          rows: [
            ['99%', '1%', '432 minutes (7.2 hours)'],
            ['99.9%', '0.1%', '43.2 minutes'],
            ['99.95%', '0.05%', '21.6 minutes'],
            ['99.99%', '0.01%', '4.32 minutes'],
          ],
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'An SLO cannot be higher than a hard dependency that has no fallback. If the database gives 99.95%, the API cannot promise 99.99% on the same path. Lesson 29.6 shows the calculation for a chain.',
        },
      ],
    },
    {
      id: '26.1.s4',
      heading: 'The error budget',
      blocks: [
        {
          kind: 'p',
          text: 'The {{term:error-budget}} is (1 − SLO) × valid events in the window. At 99.9% over 30 days, the budget is 0.1% of requests, or 43.2 minutes of full outage. The team spends it on releases, experiments, and incidents.',
        },
        {
          kind: 'metric',
          chart: {
            title: 'Error budget remaining, orders-api, rolling 30 days',
            unit: '% of budget',
            x: ['day 1', 'day 5', 'day 9', 'day 13', 'day 17', 'day 21', 'day 25', 'day 29'],
            series: [{ label: 'budget remaining', points: [100, 100, 81, 79, 79, 58, 57, 40] }],
            threshold: { value: 0, label: 'budget spent' },
          },
        },
        {
          kind: 'p',
          text: 'Each step down is one event: an incident on day 9, a bad deploy on day 13, and a second incident on day 21. State the budget in requests for the expected traffic, and also in minutes of full outage. People decide faster with both numbers.',
        },
        {
          kind: 'ask',
          question: 'Traffic doubles in a sale week. Does the error budget in requests change?',
          answer:
            'Yes, but only a little. The budget is a share of all valid events in the 30 days. One week at double traffic adds about 23% to that total, so the budget grows by about 23%. A 10-minute full outage in that week loses twice the normal requests. So it uses about 1.6 times the budget share of the same outage in a normal week. An outage at peak costs more budget.',
        },
      ],
    },
    {
      id: '26.1.s5',
      heading: 'Freshness for a pipeline',
      blocks: [
        {
          kind: 'p',
          text: 'Queue depth is not freshness. A stopped producer, or a consumer that deletes failed messages, keeps the depth low. Measure at the output: the {{term:end-to-end-delay}} is the time the record is visible minus the event time.',
        },
        { kind: 'diagram', diagramId: 'd26-1-freshness', caption: 'Step through why depth stays green while search falls behind.' },
        {
          kind: 'p',
          text: 'Example {{term:freshness-sli}}: "the share of minutes in which the newest indexed order is less than 60 s behind the newest committed order". Compute it from two timestamps that both systems already store.',
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'A stopped pipeline must count as bad, not as "no data". If the indexer stops sending its metric, the rule must still mark those minutes as bad. Add an {{term:absent-data-alert|absent-data rule}} for the indexer (25.6).',
        },
      ],
    },
  ],
  worked: {
    title: 'Write the SLO for POST /orders and measure last month',
    problem: [
      {
        kind: 'p',
        text: 'Write the availability SLO for `POST /orders`, compute the error budget, and state how much of it last month used. Then write a freshness SLO for `order-events`. Traffic: about 1,200 valid requests/s. Last month: three incidents, 50 minutes in total, about 4% failed requests during them.',
      },
    ],
    steps: [
      {
        text: 'Valid events: requests at the load balancer for `POST /orders`, minus 4xx responses other than 429.',
        fade: 0,
      },
      {
        text: 'Good events: status below 500, not a 429 from overload, and no load balancer timeout.',
        fade: 0,
      },
      {
        text: 'SLO: 99.9% of valid requests are good, in a rolling 30-day window.',
        fade: 0,
      },
      {
        text: 'Budget: 1,200 × 2,592,000 s ≈ 3.11 billion valid requests. Multiply by 0.001: about 3.11 million bad requests.',
        fade: 1,
      },
      {
        text: 'Used last month: 0.04 × 1,200 × 3,000 s = 144,000 bad requests. That is 144,000 ÷ 3.11 million ≈ 4.6% of the budget.',
        fade: 1,
      },
      {
        text: 'Freshness SLO for `order-events`: 99% of minutes have an end-to-end delay under 60 s. Budget: 1% of 43,200 minutes = 432 minutes.',
        fade: 2,
      },
    ],
    result:
      'The new SLO shows the three incidents as 4.6% of the budget, where the health check showed nothing. The freshness SLO shows the 20-minute search delay, where the depth alarm stayed green.',
  },
  failureModes: [
    {
      title: 'SLI from the health check',
      symptom: 'The SLO report shows 100% for the month. Support tickets about failed orders go up.',
      signals:
        'The health-check success is 100%. In the same minutes, the ALB metrics `HTTPCode_ELB_5XX_Count` and `HTTPCode_Target_5XX_Count` are not zero, and access logs show 504 responses for `POST /orders`.',
      fix: 'Compute the SLI from load balancer metrics or access logs of real requests. Keep the health check for routing only.',
    },
    {
      title: 'Exclusions that hide failures',
      symptom: 'The SLI shows 99.99% during a week when users report errors.',
      signals:
        'The bad-event rule counts only `status="500"`. The load balancer shows 1.5% of 502, 503, and 504 in the same period.',
      fix: 'Define the bad set as all 5xx at the load balancer, timeouts, and the 429 and 503 that the service sends under overload.',
    },
    {
      title: 'Freshness read from queue depth',
      symptom: 'Search shows new orders 20 minutes late. All pipeline alarms are green.',
      signals:
        '`ApproximateNumberOfMessagesVisible` and `ApproximateAgeOfOldestMessage` are normal. The indexer logs show `upsert failed, deleting message` lines. The newest order in search is 20 minutes older than the newest committed order.',
      fix: 'Measure the end-to-end delay at the output. Add an absent-data rule for the indexer, so a stop counts as bad.',
    },
  ],
  drill: {
    id: '26.1.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'c'],
    prompt:
      'An agent wrote the SLO spec and the recording rules for `orders-api` and `order-events`. Review them. Mark each line that lets a failure that users feel count as good.',
    artifact: {
      title: 'slo/orders.yaml and rules/orders-slo.rules.yaml',
      language: 'yaml',
      lines: [
        '# slo/orders.yaml (agent output). Source: ALB access logs, exported as Prometheus series.',
        'service: orders-api',
        'owner: team-orders',
        'slos:',
        '  - name: orders-availability',
        '    target: 0.999',
        '    window: { type: rolling, length: 30d }',
        '    valid: alb_requests_total{route="POST /orders", status!~"4.."} + status="429"',
        '    bad: alb_requests_total{route="POST /orders", status="500"}',
        '  - name: orders-latency',
        '    target: 0.99',
        '    window: { type: rolling, length: 30d }',
        '    objective: average request duration below 400 ms',
        '  - name: order-events-freshness',
        '    target: 0.99',
        '    window: { type: rolling, length: 30d }',
        '    objective: queue depth of order-events below 10,000 messages',
        '---',
        '# rules/orders-slo.rules.yaml',
        'groups:',
        '  - name: orders-slo',
        '    interval: 30s',
        '    rules:',
        '      - record: orders:valid:rate5m',
        '        expr: |',
        '          sum(rate(alb_requests_total{route="POST /orders", status!~"4.."}[5m]))',
        '          + sum(rate(alb_requests_total{route="POST /orders", status="429"}[5m]))',
        '      - record: orders:bad:rate5m',
        '        expr: sum(rate(alb_requests_total{route="POST /orders", status="500"}[5m]))',
        '      - record: orders:latency_avg:5m',
        '        expr: |',
        '          sum(rate(alb_request_duration_seconds_sum{route="POST /orders"}[5m]))',
        '          / sum(rate(alb_request_duration_seconds_count{route="POST /orders"}[5m]))',
        '      - record: order_events:depth',
        '        expr: max(aws_sqs_approximate_number_of_messages_visible_maximum{queue_name="order-events"})',
      ],
    },
    defects: [
      {
        lines: [9, 29],
        title: 'The bad set counts only status 500',
        why: 'A 502, 503, or 504 from the load balancer, and a 429 that the service sends under overload, all count as good. An incident with only 504 responses leaves the SLI at 100%.',
        fix: 'Count `status=~"5.."` plus `status="429"` as bad. A target timeout at the ALB is a 504, so the 5xx rule includes it.',
      },
      {
        lines: [13, 30, 31, 32, 33],
        title: 'The latency SLI is an average',
        why: 'An average of 300 ms can hide 5% of requests at 3 s. An average also cannot give an error budget, because it is not a count of good events.',
        fix: 'Use a threshold ratio: `sum(rate(alb_request_duration_seconds_bucket{le="0.4"}[5m])) / sum(rate(alb_request_duration_seconds_count[5m]))`, with the target "99% of valid requests under 400 ms".',
      },
      {
        lines: [17, 34, 35],
        title: 'Freshness is measured as queue depth',
        why: 'A consumer that deletes failed messages, or a stopped producer, keeps the depth low while search falls behind. The incident in the scenario passes this check.',
        fix: 'Measure the end-to-end delay at the output: newest committed order time minus newest indexed order time. Count a missing indexer metric as bad.',
      },
    ],
    decoys: [
      {
        lines: [8, 26, 27],
        why: 'Valid events exclude 4xx except 429. This is correct: a client mistake is not a service failure, and a 429 from overload stays valid.',
      },
      {
        lines: [7],
        why: 'A rolling 30-day window is a normal choice. It has no reset day, so a bad week stays visible for 30 days.',
      },
    ],
    explanation:
      'All three defects make the SLO look better than what users feel. Each one would have passed the incidents in the scenario. A reviewer asks one question for each SLI: which failure that a user feels does this rule count as good?',
  },
  retrieval: [
    {
      id: '26.1.r1',
      type: 'written',
      exercise: 'spec',
      proofs: ['c'],
      prompt:
        'Write the SLI and SLO spec for `POST /payments` (about 300 valid requests/s, behind an ALB). Add a freshness SLI for the `invoice-events` pipeline (SQS → worker → billing table). Give the valid set, the bad set, the measurement point, the target, the window, and the error budget.',
      modelAnswer: [
        'Availability SLI: good ÷ valid requests for `POST /payments`, measured from ALB access logs.',
        'Valid: all requests except 4xx; a 429 stays valid. Bad: all 5xx at the ALB, client timeouts, and 429 or 503 that the service sends under overload.',
        'Latency SLI: the share of valid requests faster than 500 ms, from the ALB duration histogram.',
        'SLO: 99.9% availability and 99% under 500 ms, each in a rolling 30-day window.',
        'Budget: 300 × 2,592,000 × 0.001 ≈ 778,000 bad requests, or 43.2 minutes of full outage.',
        'Freshness: 99% of minutes with newest billed invoice less than 120 s behind newest event; a missing worker metric counts as bad.',
      ],
      rubric: [
        { id: 'a', text: 'Each SLI is a ratio of good events to valid events.' },
        { id: 'b', text: 'The measurement point is the load balancer or closer to the user, not the health check.' },
        { id: 'c', text: 'The bad set includes all 5xx, timeouts, and overload 429 or 503; client 4xx are not valid.' },
        { id: 'd', text: 'The SLO states the target, the window length, and the window type.' },
        { id: 'e', text: 'The error budget is stated in requests or minutes.' },
        { id: 'f', text: 'The freshness SLI is measured at the output, and a stop counts as bad.' },
      ],
      passCount: 4,
      explanation:
        'A complete spec lets another engineer compute the SLI from raw data with no question. The checks are the counted events, the point, the target with its window, and the budget.',
    },
    {
      id: '26.1.r2',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'An API serves about 300 valid requests/s. Its SLO is 99.95% of valid requests succeed over a rolling 30-day window. How many bad requests does the error budget allow in the window?',
      unit: 'requests',
      answer: 388800,
      tolerance: { kind: 'ratio', factor: 1.5 },
      steps: [
        'Seconds in 30 days: 30 × 86,400 = 2,592,000.',
        'Valid requests: 300 × 2,592,000 = 777.6 million.',
        'Allowed bad share: 1 − 0.9995 = 0.0005.',
        'Budget: 777.6 million × 0.0005 ≈ 389,000 bad requests.',
      ],
      explanation:
        'State the budget in requests for the expected traffic. A number that the team can compare with an incident count makes the budget usable in a review.',
    },
    {
      id: '26.1.r3',
      type: 'match',
      exercise: 'label',
      proofs: ['c'],
      diagramId: 'd26-1-measure-points',
      prompt: 'Match each measurement point on the request path with what it misses or its limit.',
      pairs: [
        { id: 'a', left: 'Synthetic client', right: 'Sends few requests, so it misses rare errors' },
        { id: 'b', left: 'Load balancer', right: 'Misses DNS and edge failures before it' },
        { id: 'c', left: 'Service metrics', right: 'Misses requests that never reach the process' },
        { id: 'd', left: 'Health checker', right: 'Tests one cheap path, not user requests' },
      ],
      explanation:
        'Each point misses the failures before it. The load balancer is the usual main point, because it sees every real request. A synthetic client adds the path before it.',
    },
    {
      id: '26.1.r4',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a', 'e'],
      prompt:
        'A pipeline indexer catches write errors and deletes the failed message. For two hours, half of the writes fail. Which signal shows the problem?',
      options: [
        {
          id: 'a',
          text: 'The end-to-end delay between the newest committed record and the newest indexed record.',
          correct: true,
          why: 'Records stop reaching the output, so the newest indexed record falls behind. This signal is measured where the user reads.',
        },
        {
          id: 'b',
          text: 'Queue depth.',
          correct: false,
          why: 'The indexer deletes failed messages, so the queue drains at the normal rate. The depth stays low and the alarm stays green.',
        },
        {
          id: 'c',
          text: 'The age of the oldest message in the queue.',
          correct: false,
          why: 'Messages leave the queue on time, because the indexer deletes them. The age stays normal.',
        },
        {
          id: 'd',
          text: 'The indexer CPU.',
          correct: false,
          why: 'A failed write uses about the same CPU as a good one. CPU does not show lost records.',
        },
      ],
      explanation:
        'Queue metrics measure the input side. Only a measure at the output shows lost or late records, and it must count a stopped pipeline as bad.',
    },
    {
      id: '26.1.r5',
      type: 'defect',
      exercise: 'review',
      proofs: ['b'],
      prompt: 'Review this SLO spec for `search-api`. Mark each line that hides failures from users, or approve it if it is correct.',
      artifact: {
        title: 'slo/search.yaml',
        language: 'yaml',
        lines: [
          'service: search-api',
          'slos:',
          '  - name: search-availability',
          '    target: 0.995',
          '    window: { type: rolling, length: 28d }',
          '    source: alb_access_logs',
          '    valid: all requests except status 4xx, but status 429 stays valid',
          '    bad: status 5xx (502 and 504 from the ALB included) or status 429',
          '  - name: search-latency',
          '    target: 0.99',
          '    window: { type: rolling, length: 28d }',
          '    good: request_duration_seconds_bucket{le="0.3"} / request_duration_seconds_count',
          '    valid: same valid set as search-availability',
        ],
      },
      defects: [],
      explanation:
        'Approve. The SLIs are ratios from the load balancer logs. The bad set includes all 5xx, the ALB 504 for a target timeout, and 429. The latency SLI is a threshold ratio from histogram buckets. Line 4 (99.5%) can look low, but the team selects the target from user need. Line 5 (28 days) can look odd, but a rolling 28-day window holds four full weeks.',
    },
  ],
  checklist: [
    'Each SLI is a ratio of good events to valid events, measured at the load balancer or closer to the user.',
    'The bad set includes all 5xx, timeouts, and the 429 and 503 that the service sends under overload.',
    'Each SLO states the target, the window length, and the window type (rolling or calendar).',
    'The error budget is stated in requests and in minutes for the expected traffic.',
    'Each pipeline has a freshness SLI measured at the output, where a stop counts as bad.',
  ],
  glossary: [
    'sli',
    'slo',
    'sla',
    'good-event',
    'valid-event',
    'availability-sli',
    'latency-sli',
    'freshness-sli',
    'end-to-end-delay',
    'measurement-point',
    'synthetic-client',
    'slo-window',
    'error-budget',
  ],
};
