import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'pricing-unit',
    term: 'Pricing unit',
    definition:
      'The quantity that a cloud service charges for, such as an instance-hour, a million requests, a GB-second, a GB-month, or a GB moved.',
  },
  {
    id: 'gb-second',
    term: 'GB-second',
    definition:
      'The compute unit of a function service: the memory size in GB multiplied by the run time in seconds. A 512 MB function that runs 120 ms uses 0.06 GB-seconds.',
    aws: 'Lambda GB-second (billed per 1 ms)',
    gcp: 'Cloud Run functions GB-second and GHz-second',
    azure: 'Azure Functions GB-second',
  },
  {
    id: 'request-unit',
    term: 'Request unit (DynamoDB on-demand)',
    definition:
      'The on-demand billing unit of DynamoDB. One read request unit is one strongly consistent read of up to 4 KB. One write request unit is one write of up to 1 KB.',
    aws: 'Read request unit (RRU), write request unit (WRU)',
    gcp: 'Firestore document read and write',
    azure: 'Cosmos DB request unit (RU)',
  },
  {
    id: 'gb-month',
    term: 'GB-month',
    definition:
      'The storage unit: one GB kept for one month. 100 GB kept for half a month is 50 GB-months.',
  },
  {
    id: 'data-transfer-out',
    term: 'Data transfer out',
    definition:
      'Bytes sent from the cloud to the internet. The provider charges per GB. Bytes sent into the cloud are usually free.',
    aws: 'Data Transfer Out to Internet',
    gcp: 'Internet egress',
    azure: 'Bandwidth (data transfer out)',
  },
  {
    id: 'cross-az-data-transfer',
    term: 'Cross-AZ data transfer',
    definition:
      'Bytes sent between resources in different availability zones of one region. AWS charges $0.01 per GB in each direction for most resources.',
    aws: 'Regional data transfer (`DataTransfer-Regional-Bytes`)',
    gcp: 'Inter-zone egress',
    azure: 'Inter-availability-zone data transfer',
  },
  {
    id: 'log-ingestion',
    term: 'Log ingestion',
    definition:
      'The charge per GB of log data that a log service receives, before any storage charge. It grows with the bytes per log line, not only with the line count.',
    aws: 'CloudWatch Logs ingestion (`DataProcessing-Bytes` for logs that an application sends)',
    gcp: 'Cloud Logging ingestion',
    azure: 'Log Analytics data ingestion',
  },
  {
    id: 'usage-type',
    term: 'Usage type',
    definition:
      'The detailed meter name of a bill line, for example `DataProcessing-Bytes` or `NatGateway-Bytes`. It shows which kind of use caused the cost.',
    aws: 'Usage type in Cost Explorer and the Cost and Usage Report',
    gcp: 'SKU in Cloud Billing reports',
    azure: 'Meter in Cost Management',
  },
  {
    id: 'cost-explorer',
    term: 'Cost Explorer',
    definition:
      'The AWS tool that shows cost and usage by service, account, usage type, and tag. Its data updates about once per day.',
    aws: 'AWS Cost Explorer',
    gcp: 'Cloud Billing reports',
    azure: 'Cost Management cost analysis',
  },
  {
    id: 'aws-budgets',
    term: 'Budget alert',
    definition:
      'An alert that fires when the actual or forecast cost of a scope passes a threshold. It uses billing data, so it fires hours after the spend starts.',
    aws: 'AWS Budgets',
    gcp: 'Cloud Billing budgets',
    azure: 'Cost Management budgets',
  },
  {
    id: 'cost-anomaly-detection',
    term: 'Cost anomaly detection',
    definition:
      'A service that learns the normal spend of each service or account and alerts on an unusual rise. It also works on delayed billing data.',
    aws: 'AWS Cost Anomaly Detection',
    gcp: 'Cloud Billing anomaly detection',
    azure: 'Cost Management anomaly alerts',
  },
  {
    id: 'growth-shape',
    term: 'Growth shape',
    definition:
      'How one bill line changes when traffic grows: fixed, linear, step, superlinear, or cumulative. Tiered prices make some lines grow slower than traffic.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd16-6-hidden-lines',
    title: 'Each hop on the path has its own charge',
    cols: 4,
    rows: 2,
    groups: [{ id: 'reg', label: 'Region us-east-1', col: 1, row: 0, w: 3, h: 2 }],
    nodes: [
      { id: 'user', kind: 'client', label: 'Internet user', col: 0, row: 0 },
      { id: 'alb', kind: 'balancer', label: 'ALB', sub: 'per hour + LCU', col: 1, row: 0 },
      { id: 'svc', kind: 'service', label: 'orders-api', sub: 'AZ a', col: 2, row: 0 },
      { id: 'db', kind: 'datastore', label: 'RDS Multi-AZ', sub: 'primary in AZ b', col: 3, row: 0 },
      { id: 'pay', kind: 'external', label: 'Payment API', sub: 'internet', col: 0, row: 1 },
      { id: 'nat', kind: 'balancer', label: 'NAT gateway', sub: 'per hour + GB', col: 1, row: 1 },
      { id: 'logs', kind: 'datastore', label: 'CloudWatch Logs', sub: 'ingest + store', col: 2, row: 1 },
    ],
    edges: [
      { id: 'in', from: 'user', to: 'alb', kind: 'sync', label: 'in: free' },
      { id: 'out', from: 'alb', to: 'user', kind: 'reply', label: 'out $0.09/GB', labelSide: 'b' },
      { id: 'tgt', from: 'alb', to: 'svc', kind: 'sync' },
      { id: 'xaz', from: 'svc', to: 'db', kind: 'sync', label: '$0.01/GB each' },
      { id: 'log', from: 'svc', to: 'logs', kind: 'async', label: '$0.50/GB' },
      { id: 'egr', from: 'svc', to: 'nat', kind: 'sync', label: '$0.045/GB' },
      { id: 'ext', from: 'nat', to: 'pay', kind: 'sync', label: 'out $0.09/GB' },
    ],
    steps: [
      {
        caption: 'Bytes from the internet into the region are free. The response bytes back to the user are data transfer out, at $0.09 per GB for the first 10 TB.',
        active: ['user', 'alb', 'in', 'out'],
        packet: 'out',
      },
      {
        caption: 'The service in AZ a calls the database primary in AZ b. Each GB costs $0.01 out of one zone and $0.01 into the other.',
        active: ['svc', 'db', 'xaz'],
        packet: 'xaz',
      },
      {
        caption: 'Every log line is ingested at $0.50 per GB, then stored at $0.03 per GB-month until its retention ends.',
        active: ['svc', 'logs', 'log'],
        packet: 'log',
      },
      {
        caption: 'Calls to an internet API go through the NAT gateway: $0.045 per GB processed, plus data transfer out. Lesson 17.3 has the full NAT calculation.',
        active: ['svc', 'nat', 'pay', 'egr', 'ext'],
        packet: 'egr',
      },
    ],
  },
  {
    id: 'd16-6-usage-to-bill',
    title: 'From a usage meter to an alert',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'svc', kind: 'service', label: 'orders-api', sub: '20 KB logs/call', col: 0, row: 0 },
      { id: 'meter', kind: 'process', label: 'Usage meter', sub: 'bytes ingested', col: 1, row: 0 },
      { id: 'ce', kind: 'service', label: 'Cost Explorer', sub: 'by usage type', col: 2, row: 0 },
      { id: 'bud', kind: 'service', label: 'Budget alert', sub: 'forecast > limit', col: 3, row: 0 },
      { id: 'owner', kind: 'client', label: 'Service owner', sub: 'on-call', col: 3, row: 1 },
    ],
    edges: [
      { id: 'm1', from: 'svc', to: 'meter', kind: 'async', label: 'usage' },
      { id: 'm2', from: 'meter', to: 'ce', kind: 'async', label: 'hours later' },
      { id: 'm3', from: 'ce', to: 'bud', kind: 'async', label: 'daily data' },
      { id: 'm4', from: 'bud', to: 'owner', kind: 'async', label: 'email, chat' },
    ],
    steps: [
      {
        caption: 'The service writes 20 KB of logs per call. The log service meters every byte as usage at once.',
        active: ['svc', 'meter', 'm1'],
        packet: 'm1',
      },
      {
        caption: 'The usage reaches Cost Explorer hours later, grouped by usage type such as `DataProcessing-Bytes`.',
        active: ['meter', 'ce', 'm2'],
        packet: 'm2',
      },
      {
        caption: 'A budget or an anomaly monitor compares the cost with a threshold or with the normal spend. It runs a few times per day.',
        active: ['ce', 'bud', 'm3'],
        packet: 'm3',
      },
      {
        caption: 'The owner gets the alert. A runaway line can run for a day before anybody knows, so a budget alert is a backstop, not a guard.',
        active: ['bud', 'owner', 'm4'],
        packet: 'm4',
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '16.6',
  title: 'How cloud services charge',
  minutes: 24,
  objectives: [
    'Calculate the monthly cost of a service from its pricing units, and predict which bill line grows fastest when traffic doubles.',
    'Classify bill lines as fixed, linear, step, superlinear, or cumulative.',
    'Find the bill line that caused a cost spike from Cost Explorer usage types.',
  ],
  pretest: [
    {
      id: '16.6.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'An API serves 50 million requests per month on Lambda. The handler logs the full request and response, about 20 KB per request. Which line is most likely the largest?',
      options: [
        {
          id: 'a',
          text: 'Log ingestion: 1,000 GB at $0.50 per GB, about $500.',
          correct: true,
          why: '50,000,000 × 20 KB = 1,000 GB. At $0.50 per GB, the log line is larger than requests and compute together.',
        },
        {
          id: 'b',
          text: 'Lambda requests: 50 million at $0.20 per million, about $10.',
          correct: false,
          why: 'Request charges are small per unit. Teams often count only this line and the compute line.',
        },
        {
          id: 'c',
          text: 'Lambda compute, because compute is always the main cost.',
          correct: false,
          why: 'For a short handler, compute is tens of dollars. Per-request bytes, such as logs, can be ten times larger.',
        },
      ],
      explanation: 'Every byte that a request makes has a price. Count the bytes per request for logs and transfer, not only the requests.',
    },
    {
      id: '16.6.p2',
      type: 'choice',
      exercise: 'recall',
      prompt: 'How many hours does a cloud price sheet use for one month of an always-on instance?',
      options: [
        {
          id: 'a',
          text: '730 hours.',
          correct: true,
          why: '365 days × 24 hours ÷ 12 months = 730 hours. AWS uses this number in its calculator.',
        },
        {
          id: 'b',
          text: '720 hours.',
          correct: false,
          why: 'This is 30 days. It underestimates months with 31 days and the yearly total.',
        },
        {
          id: 'c',
          text: '744 hours.',
          correct: false,
          why: 'This is a 31-day month. It overestimates the average month.',
        },
      ],
      explanation: 'Use 730 hours per month for always-on capacity.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'An agent estimates "about $60 per month" for a new API with 50 million requests per month. The agent counted only Lambda requests and compute. The first bill is about $680.',
    },
    {
      kind: 'p',
      text: 'In Cost Explorer, the largest new line is CloudWatch Logs ingestion. The handler logs the full request and response body, about 20 KB per request. That is 1,000 GB of logs per month.',
    },
  ],
  segments: [
    {
      id: '16.6.s1',
      heading: 'Pricing units',
      blocks: [
        {
          kind: 'p',
          text: 'Each service charges per {{term:pricing-unit|pricing unit}}. To estimate a line, find its unit, find how many units one request uses, and multiply. A month is 730 hours.',
        },
        {
          kind: 'table',
          head: ['Service', 'Unit', 'us-east-1 list price', 'What multiplies it'],
          rows: [
            ['EC2 (Linux)', 'Instance-hour, billed per second, 60 s minimum', 'Depends on the type', 'Instance count × 730 h'],
            ['API Gateway HTTP API', 'Million requests', '$1.00', 'Requests'],
            ['Lambda (x86)', 'Million requests + {{term:gb-second|GB-second}} (per 1 ms)', '$0.20 + $0.0000166667', 'Requests × duration × memory'],
            ['DynamoDB on-demand', 'Million {{term:request-unit|request units}}', '$0.125 read, $0.625 write', 'Requests × units per request'],
            ['S3 Standard', '{{term:gb-month|GB-month}}', '$0.023', 'Stored bytes × months kept'],
            ['CloudWatch Logs', 'GB ingested, GB-month stored', '$0.50, $0.03', 'Log bytes per request × requests'],
          ],
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'These are AWS `us-east-1` list prices at the time of writing. Prices change, and other regions cost more. Check the current price page before a decision. Estimates in this course ignore the free tier.',
        },
      ],
    },
    {
      id: '16.6.s2',
      heading: 'Lines that are easy to miss',
      blocks: [
        {
          kind: 'p',
          text: 'The lines that agents miss are per byte, per hour of an idle resource, or per hidden copy. They do not appear in the request and compute math.',
        },
        {
          kind: 'list',
          items: [
            '{{term:data-transfer-out|Data transfer out}} to the internet: $0.09 per GB for the first 10 TB, after 100 GB free each month.',
            '{{term:cross-az-data-transfer|Cross-AZ data transfer}}: $0.01 per GB in each direction.',
            '{{term:log-ingestion|Log ingestion}}: $0.50 per GB, and log storage: $0.03 per GB-month.',
            'Public IPv4 addresses: $0.005 per hour each, about $3.65 per month, also when idle.',
            'NAT gateway: per hour and per GB processed (17.3). Multi-AZ databases: the standby instance costs as much as the primary.',
            'Lambda bills the INIT phase of a cold start since August 2025.',
          ],
        },
        { kind: 'diagram', diagramId: 'd16-6-hidden-lines', caption: 'Step through the path. Each edge is a bill line.' },
      ],
    },
    {
      id: '16.6.s3',
      heading: 'Growth shapes',
      blocks: [
        {
          kind: 'p',
          text: 'Lesson 10.8 showed the {{term:cost-shape|cost shape}} of a store. A bill has five {{term:growth-shape|growth shapes}}. The shape tells you which line will lead the bill when traffic grows.',
        },
        {
          kind: 'table',
          head: ['Shape', 'Example line', 'Effect of 2x traffic'],
          rows: [
            ['Fixed', 'A minimum of 3 instances, a NAT gateway hour, a public IPv4 address', 'No change'],
            ['Linear', 'API Gateway, Lambda, DynamoDB on-demand', '2x'],
            ['Step', 'Instances, provisioned capacity, a larger database class', 'No change until a threshold, then a jump'],
            ['Superlinear', 'Fan-out per request, retries under load, log bytes that grow with payload size', 'More than 2x'],
            ['Cumulative', 'Storage with no lifecycle rule, log groups with no retention', 'Grows each month, even at flat traffic'],
          ],
        },
        {
          kind: 'ask',
          question: 'Why do retries make a line superlinear?',
          answer:
            'Near saturation, more requests time out, so each request makes more calls. At 2x traffic, the call count can be 2.5x or 3x. Every per-call line, such as invocations, logs, and transfer, follows the call count, not the request count.',
        },
        {
          kind: 'p',
          text: 'Tiered prices go the other way. Data transfer out and S3 storage get cheaper per GB at higher volume, so those lines grow a bit slower than traffic.',
        },
      ],
    },
    {
      id: '16.6.s4',
      heading: 'From usage to bill',
      blocks: [
        {
          kind: 'p',
          text: 'Monthly cost = units per request × requests per month × unit price, summed over every line. Check the inputs against the 03.8 reference card and the 05.8 method.',
        },
        {
          kind: 'p',
          text: '{{term:cost-explorer|Cost Explorer}} groups the bill by {{term:usage-type|usage type}}. Examples: `DataProcessing-Bytes` (log ingestion), `DataTransfer-Regional-Bytes` (cross-AZ), and `NatGateway-Bytes`. A region code can come first, for example `EU-` for `eu-west-1`.',
        },
        { kind: 'diagram', diagramId: 'd16-6-usage-to-bill', caption: 'Step through the delay between usage and an alert.' },
        {
          kind: 'p',
          text: 'A {{term:aws-budgets|budget alert}} and {{term:cost-anomaly-detection|cost anomaly detection}} send alerts. Both use billing data that arrives hours later. For a fast signal, alert on the usage metric itself, for example `IncomingBytes` of a log group.',
        },
      ],
    },
  ],
  worked: {
    title: 'Estimate the monthly cost of a Lambda API',
    problem: [
      {
        kind: 'p',
        text: 'The API has 50 million requests per month. It uses API Gateway HTTP API and Lambda with 512 MB and 120 ms average duration. Each request makes 2 strongly consistent DynamoDB reads of 4 KB or less, 1 write of 1 KB or less, and 2 KB of logs.',
      },
    ],
    steps: [
      { text: 'API Gateway: 50 million × $1.00 per million = $50.', fade: 0 },
      { text: 'Lambda requests: 50 million × $0.20 per million = $10.', fade: 0 },
      { text: 'Lambda compute: 50,000,000 × 0.12 s × 0.5 GB = 3,000,000 GB-s. At $0.0000166667, this is $50.', fade: 1 },
      { text: 'DynamoDB: 100 million reads × $0.125 per million = $12.50. 50 million writes × $0.625 per million = $31.25.', fade: 0 },
      { text: 'Logs: 50,000,000 × 2 KB = 100 GB. At $0.50 per GB, this is $50.', fade: 1 },
      { text: 'Total: about $204 per month. Logs cost as much as compute.', fade: 2 },
      {
        text: 'At 2x traffic, all these linear lines double, to about $408. If the logs grow to 20 KB per request, the log line alone is $1,000 at 2x traffic.',
        fade: 2,
      },
    ],
    result:
      'The estimate is about $204 per month. The log line is the one to watch, because its size per request is a code decision, not a traffic number.',
  },
  failureModes: [
    {
      title: 'Log volume spike',
      symptom: 'The daily cost of a service rises 10 times after a deploy, with flat traffic.',
      signals:
        'Cost Explorer: `DataProcessing-Bytes` grows 10x from the day of the deploy. CloudWatch: `IncomingBytes` of one log group jumps at the deploy time.',
      fix: 'Set the log level to info. Remove request and response bodies from logs. Set a retention period on the log group, and alert on `IncomingBytes`.',
    },
    {
      title: 'Cross-AZ chatter',
      symptom: 'The transfer line grows faster than requests after a change.',
      signals:
        '`DataTransfer-Regional-Bytes` grows faster than the request count. The new code calls a service in another zone on each request, or reads a large object from a cache in another zone.',
      fix: 'Measure bytes per request across zones. Keep high-volume calls in one zone where the design allows it. Lesson 31.1 has the full calculation.',
    },
    {
      title: 'Storage that only grows',
      symptom: 'The storage line rises each month while traffic is flat.',
      signals: 'S3 `TimedStorage-ByteHrs` or the log storage line grows in a straight line month after month. Log groups show "Never expire".',
      fix: 'Add lifecycle rules and retention periods. Give each bucket and each log group an owner.',
    },
  ],
  drill: {
    id: '16.6.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'd'],
    prompt:
      'An agent wrote the cost sheet for the design note "Orders API on Lambda". Review the inputs, formulas, and lines. Mark each defect.',
    artifact: {
      title: 'docs/orders-api-cost.md (agent output)',
      language: 'markdown',
      lines: [
        '# Cost estimate: Orders API on Lambda (us-east-1, list prices, free tier ignored)',
        'Input: average 40 requests/s, peak 120 requests/s.',
        'Requests per month = 40 x 86,400 = 3,456,000',
        '',
        '| Line | Formula | Monthly |',
        '|---|---|---|',
        '| API Gateway HTTP API | 3.456 M x $1.00 per M | $3.46 |',
        '| Lambda requests | 3.456 M x $0.20 per M | $0.69 |',
        '| Lambda compute (1,024 MB, 200 ms) | 3.456 M x 0.2 s x 1 GB x $0.0000166667 | $11.52 |',
        '| DynamoDB writes (1 WRU per request) | 3.456 M x $0.625 per M | $2.16 |',
        '| DynamoDB reads (2 strongly consistent, 3 KB each) | 6.912 M RRU x $0.125 per M | $0.86 |',
        '| RDS db.r6g.large Multi-AZ (order-sync target) | $0.450 per h x 730 h | $328.50 |',
        '| CloudWatch Logs (3 KB per request) | included in Lambda | $0.00 |',
        '| Cross-AZ: order-sync tasks in 3 AZs <-> RDS writer, 20 KB per request | free inside one region | $0.00 |',
        '| Data transfer out (4 KB responses) | 13.8 GB x $0.09 | $1.24 |',
        '| **Total** | | **$348.43** |',
      ],
    },
    defects: [
      {
        lines: [3],
        title: 'Requests per month uses one day',
        why: '86,400 is the number of seconds in one day. A month has about 2,628,000 seconds (730 h), so the real volume is about 105 million requests, 30 times more. Every linear line is 30 times too small.',
        fix: 'Use 40 × 3,600 × 730 = 105,120,000 requests per month, and recompute each line.',
      },
      {
        lines: [13],
        title: 'Log ingestion is missing',
        why: 'Lambda does not include CloudWatch Logs. At 105 million requests × 3 KB, the function writes about 315 GB per month, which is about $158 of ingestion, plus storage.',
        fix: 'Add a line: requests × log bytes per request × $0.50 per GB. Add a storage line with the retention period.',
      },
      {
        lines: [14],
        title: 'Cross-AZ transfer is not free',
        why: 'Tasks in two of the three zones reach the writer in another zone. That traffic costs $0.01 per GB out and $0.01 per GB in. It grows with every request.',
        fix: 'Price it: about 2,100 GB per month × 2/3 across zones × $0.02 per GB, about $28. State the share of traffic that crosses zones.',
      },
    ],
    decoys: [
      {
        lines: [12],
        why: '730 hours per month is the correct number for an always-on instance. A Multi-AZ price includes the standby, so it is about twice the Single-AZ price.',
      },
      {
        lines: [11],
        why: 'A strongly consistent read of up to 4 KB uses 1 read request unit. Two reads of 3 KB each are 2 units, so 6.912 million units is correct.',
      },
    ],
    explanation:
      'The fixed line looks largest because the linear lines use one day of traffic. With the correct volume and the missing lines, the linear lines are the larger part, and they lead the bill as traffic grows.',
  },
  retrieval: [
    {
      id: '16.6.r1',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'Estimate the monthly cost in USD. The API has 20 million requests per month on API Gateway HTTP API and Lambda (1,024 MB, 200 ms average). Each request makes 1 DynamoDB on-demand write of 1 KB or less and 4 KB of logs. Use `us-east-1` list prices from this lesson.',
      unit: 'USD per month',
      answer: 143,
      tolerance: { kind: 'ratio', factor: 1.2 },
      steps: [
        'API Gateway: 20 × $1.00 = $20.',
        'Lambda requests: 20 × $0.20 = $4.',
        'Lambda compute: 20,000,000 × 0.2 s × 1 GB = 4,000,000 GB-s × $0.0000166667 = about $66.67.',
        'DynamoDB writes: 20 × $0.625 = $12.50.',
        'Logs: 20,000,000 × 4 KB = 80 GB × $0.50 = $40.',
        'Total: about $143 per month.',
      ],
      explanation:
        'An answer near $103 means that the log line is missing. An answer near $5 means that the requests were counted for one day.',
    },
    {
      id: '16.6.r2',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a', 'd'],
      prompt:
        'Each checkout request calls a pricing function. Today 2% of calls time out and retry. Load tests show that at 2x traffic, the pricing function saturates and 30% of calls retry up to 3 times. Which bill line grows fastest when traffic doubles?',
      options: [
        {
          id: 'a',
          text: 'The invocations and log bytes of the pricing function.',
          correct: true,
          why: 'The call count grows with traffic and with the retry rate. At 2x traffic, calls per request rise too, so this line grows more than 2x.',
        },
        {
          id: 'b',
          text: 'API Gateway requests.',
          correct: false,
          why: 'Client requests are linear: 2x traffic gives 2x requests. Retries inside the service do not pass through the gateway again.',
        },
        {
          id: 'c',
          text: 'The RDS instance hours.',
          correct: false,
          why: 'Instance hours are fixed or step: they do not change until somebody resizes the instance.',
        },
        {
          id: 'd',
          text: 'S3 storage of the order exports.',
          correct: false,
          why: 'Storage is cumulative. It grows each month, but its growth does not depend on a retry rate.',
        },
      ],
      explanation:
        'Find the superlinear lines first: fan-out, retries, and per-request bytes that grow. They lead the bill at higher traffic.',
    },
    {
      id: '16.6.r3',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c', 'd'],
      justify: true,
      prompt:
        'A handler logs the full request and response, 20 KB per request, at 100 million requests per month: $1,000 of ingestion. The team uses the bodies about twice a month to debug. What do you select?',
      options: [
        {
          id: 'a',
          text: 'Log IDs, status, and timings at info level, about 0.5 KB. Log full bodies only for errors, behind a flag that expires.',
          correct: true,
          why: 'Ingestion drops to about $25 plus the error bodies. The team keeps the data it needs for failures, and the flag stops a debug setting from staying on.',
        },
        {
          id: 'b',
          text: 'Keep the full bodies, and set the retention to 1 day.',
          correct: false,
          why: 'Retention reduces storage, not ingestion. The $1,000 ingestion line stays the same.',
        },
        {
          id: 'c',
          text: 'Remove all logs from the handler.',
          correct: false,
          why: 'It saves the most money, but incidents then have no evidence. Logs with IDs and timings are cheap and necessary.',
        },
        {
          id: 'd',
          text: 'Sample 1% of requests with full bodies.',
          correct: false,
          why: 'This cuts the cost, but the failed request that you need is usually not in the 1% sample. Bodies of personal data also stay in logs.',
        },
      ],
      explanation:
        'The cost of a log line is a design decision. Record the bytes per request in the design note, and log full bodies only on the path where they help.',
    },
    {
      id: '16.6.r4',
      type: 'drill',
      exercise: 'drill',
      proofs: ['e', 'd'],
      prompt:
        'Bill-spike drill. The service `orders-api` runs on ECS with Fargate tasks behind an ALB. The cost anomaly alert for account `orders-prod` fires on 26 November. Find the line and the cause, then select the first action. Open a hint only if you need it.',
      steps: [
        {
          id: 's1',
          situation: [
            {
              kind: 'metric',
              chart: {
                title: 'Daily cost by usage type, orders-prod (eu-west-1)',
                unit: 'USD',
                x: ['11-21', '11-22', '11-23', '11-24', '11-25', '11-26'],
                series: [
                  { label: 'EU-DataProcessing-Bytes', points: [9, 9, 10, 96, 101, 99] },
                  { label: 'EU-Fargate-vCPU-Hours:perCPU', points: [31, 30, 32, 33, 32, 31] },
                  { label: 'EU-DataTransfer-Regional-Bytes', points: [4, 4, 4, 5, 4, 4] },
                  { label: 'EU-LCUUsage', points: [12, 12, 13, 13, 12, 13] },
                ],
              },
            },
            {
              kind: 'ask',
              question: 'Hint',
              answer: 'The ALB capacity line (`LCUUsage`) follows the traffic. Which line moved while traffic stayed flat?',
            },
          ],
          prompt: 'Which bill line caused the spike?',
          options: [
            {
              id: 'a',
              text: 'Log ingestion (`DataProcessing-Bytes`): it rose about 10x on 11-24 while traffic stayed flat.',
              correct: true,
              why: 'The load balancer and compute lines are flat, so traffic did not change. Only the log bytes per request changed.',
            },
            {
              id: 'b',
              text: 'Fargate compute, because compute is the main cost of the service.',
              correct: false,
              why: 'The vCPU-hour line is flat. The spike is in another usage type.',
            },
            {
              id: 'c',
              text: 'Cross-AZ transfer.',
              correct: false,
              why: 'The regional transfer line moved by $1 for one day, which is noise.',
            },
          ],
        },
        {
          id: 's2',
          situation: [
            {
              kind: 'artifact',
              artifact: {
                title: 'Deploy history and one log line, orders-api',
                language: 'log',
                lines: [
                  '2026-11-24T09:12:40Z deploy orders-api v2.31 "add request tracing for payment bug" (agent PR #902)',
                  '{"level":"debug","time":"2026-11-24T09:15:02.441Z","msg":"request","route":"POST /v1/orders","body":{"customer":{"email":"…","address":"…"},"items":[…48 items…]},"response":{…},"bytes":21384}',
                ],
              },
            },
            {
              kind: 'ask',
              question: 'Hint',
              answer: 'Select the fast action that stops the new bytes. Which change caused them, and can you turn it off without a full code change?',
            },
          ],
          prompt: 'What do you do first?',
          options: [
            {
              id: 'a',
              text: 'Set the log level back to info (or roll back v2.31), and confirm that `IncomingBytes` of the log group drops.',
              correct: true,
              why: 'It stops the new spend in minutes and is reversible. The debug line also writes customer personal data, so it must stop for that reason too.',
            },
            {
              id: 'b',
              text: 'Set the log group retention to 1 day.',
              correct: false,
              why: 'Retention cuts storage cost, but ingestion is charged on arrival. The spike continues.',
            },
            {
              id: 'c',
              text: 'Raise the budget threshold so that the alert stops.',
              correct: false,
              why: 'This hides the signal and keeps the cost. Budgets are for detection, not for approval of spend.',
            },
            {
              id: 'd',
              text: 'Restart the ECS tasks to clear the debug state.',
              correct: false,
              why: 'The debug level is in the deployed task definition. New tasks start with the same config and log the same bytes.',
            },
          ],
        },
      ],
      debrief: [
        'Usage types found the line in one step: log ingestion rose 10x while traffic was flat.',
        'The deploy history gave the cause: a debug log line with full bodies, about 21 KB per request.',
        'The first action stopped the bytes. Retention or a higher budget does not change ingestion cost.',
        'Root-cause actions: a log-size check in review, an alert on `IncomingBytes`, and no personal data in logs.',
      ],
      explanation:
        'Read the bill by usage type, and compare each line with the request count. A line that moves alone points to a change in bytes or calls per request.',
    },
    {
      id: '16.6.r5',
      type: 'choice',
      exercise: 'recall',
      proofs: ['a'],
      prompt:
        'A service writes 50 GB of exports to S3 Standard every day and never deletes them. Traffic is flat. What is the growth shape of the S3 storage line, and what is the bill after 12 months?',
      options: [
        {
          id: 'a',
          text: 'Cumulative. After 12 months, about 18,000 GB are stored, so the month-12 line is about $400.',
          correct: true,
          why: 'During month 12, the stored data grows from about 16,700 GB to 18,250 GB. At $0.023 per GB-month, that month costs about $400, and each month costs more.',
        },
        {
          id: 'b',
          text: 'Linear with traffic, so it stays at about $35 per month.',
          correct: false,
          why: '$35 is one month of new data (1,500 GB). The bill charges for all stored data, which grows each month.',
        },
        {
          id: 'c',
          text: 'Fixed, because traffic is flat.',
          correct: false,
          why: 'Storage with no lifecycle rule grows with time, not with traffic.',
        },
      ],
      explanation: 'A lifecycle rule turns a cumulative line into a fixed one. Every bucket needs one, with an owner.',
    },
  ],
  checklist: [
    'The estimate lists every line: compute, requests, storage, transfer, logs, IP addresses, and standby capacity.',
    'Each line has the correct unit (per million, per GB, per GB-second, per hour) and 730 hours per month.',
    'The design names the line that grows fastest at 2x traffic, and why.',
    'Every bucket and log group has a retention or lifecycle rule.',
    'A budget alert has an owner, the team knows that billing data is hours late, and a usage metric alert covers the fastest lines.',
  ],
  glossary: [
    'pricing-unit',
    'gb-second',
    'request-unit',
    'gb-month',
    'data-transfer-out',
    'cross-az-data-transfer',
    'log-ingestion',
    'usage-type',
    'cost-explorer',
    'aws-budgets',
    'cost-anomaly-detection',
    'growth-shape',
  ],
};
