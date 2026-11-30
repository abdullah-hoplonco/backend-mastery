import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'runaway-cost',
    term: 'Runaway cost',
    definition:
      'Spend on a pay-per-use service that grows with no limit, because a defect or an attacker drives the usage. Examples: a recursive trigger, a retry storm, or public access to paid work.',
  },
  {
    id: 'denial-of-wallet',
    term: 'Denial of wallet',
    definition:
      'An attack whose goal is your bill, not your uptime. The attacker sends cheap requests that start expensive pay-per-use work, until the spend is too high or a cap stops real users.',
  },
  {
    id: 'recursive-trigger',
    term: 'Recursive trigger',
    definition:
      'A design in which a function writes to the source that triggers it. The source can be a bucket, a queue, a topic, a table stream, or an event bus. Each write starts another invocation.',
  },
  {
    id: 'recursive-loop-detection',
    term: 'Recursive loop detection',
    definition:
      'A Lambda feature that stops a chain of invocations after about 16 calls through SQS, SNS, S3, or Lambda. It does not detect a loop through EventBridge or DynamoDB Streams.',
    aws: 'Lambda recursive loop detection',
    gcp: 'No general automatic stop; design a guard',
    azure: 'No general automatic stop; design a guard',
  },
  {
    id: 'hop-counter',
    term: 'Hop counter',
    definition:
      'A field in a message that each handler increases by one before it emits a new message. A handler drops the message when the counter passes a limit, so a loop cannot run forever.',
  },
  {
    id: 'spend-quota',
    term: 'Spend quota',
    definition:
      'A provider limit on the money that one service can spend in a month. The Amazon SNS SMS spend quota starts at $1.00 per month. A raised quota is the last cap on SMS loss.',
  },
  {
    id: 'cost-cap',
    term: 'Cost cap',
    definition:
      'A limit in the data path that stops a pay-per-use service from growing past a set size. Examples: concurrency, maximum capacity, maximum throughput, or a spend limit. At the cap, real work also stops.',
  },
  {
    id: 'cache-busting-request',
    term: 'Cache-busting request',
    definition:
      'A request with a new value in a query string or header that is part of the cache key. The CDN always misses and sends it to the origin. It turns cached work into paid work for each request.',
  },
  {
    id: 'billing-data-lag',
    term: 'Billing data lag',
    definition:
      'The delay between usage and its arrival in billing data, often several hours to a day. Budgets, anomaly alerts, and Cost Explorer all see a runaway cost only after this delay.',
  },
  {
    id: 'usage-metric-alarm',
    term: 'Usage metric alarm',
    definition:
      'An alarm on a usage metric that arrives in minutes, such as Lambda `Invocations`, `ConcurrentExecutions`, or SNS `SMSMonthToDateSpentUSD`. It catches runaway cost hours before a billing alert.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd31-5-recursive-loop',
    title: 'A recursive event loop',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'bus', kind: 'queue', label: 'Event bus', sub: 'rule: OrderUpdated', col: 0, row: 0 },
      { id: 'fn', kind: 'service', label: 'order-sync', sub: 'Lambda', col: 1, row: 0 },
      { id: 'tbl', kind: 'datastore', label: 'orders table', sub: 'DynamoDB', col: 2, row: 0 },
      { id: 'pool', kind: 'note', label: 'Account pool', sub: '1,000 concurrent', col: 1, row: 1 },
      { id: 'chk', kind: 'service', label: 'checkout-fn', sub: 'same account', col: 2, row: 1 },
    ],
    edges: [
      { id: 'trig', from: 'bus', to: 'fn', kind: 'async', label: 'OrderUpdated' },
      { id: 'upd', from: 'fn', to: 'tbl', kind: 'sync', label: 'UpdateItem' },
      { id: 'emit', from: 'fn', to: 'bus', kind: 'async', label: 'OrderUpdated', labelSide: 'b' },
      { id: 'hold', from: 'fn', to: 'pool', kind: 'link', label: 'holds slots' },
      { id: 'thr', from: 'chk', to: 'pool', kind: 'link', label: 'throttled' },
    ],
    steps: [
      {
        caption: 'The orders service puts an `OrderUpdated` event on the bus. The rule matches it and invokes `order-sync` asynchronously.',
        active: ['bus', 'fn', 'trig'],
        packet: 'trig',
      },
      {
        caption: '`order-sync` updates the row and puts its own `OrderUpdated` event, to inform other services.',
        active: ['fn', 'tbl', 'upd', 'emit'],
        packet: 'emit',
      },
      {
        caption: 'The rule has no `source` filter, so it matches the event of `order-sync` too. Hop 2 starts, and the chain never ends.',
        active: ['bus', 'fn', 'trig'],
        packet: 'trig',
      },
      {
        caption: 'Every new order starts another endless chain. The chains fill the account concurrency of 1,000, and `checkout-fn` throttles.',
        active: ['fn', 'pool', 'chk', 'hold', 'thr'],
        failed: ['chk', 'thr'],
      },
    ],
  },
  {
    id: 'd31-5-public-trigger',
    title: 'A public trigger of paid work',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'bots', kind: 'client', label: 'Bots', sub: '10,000 IPs', col: 0, row: 0 },
      { id: 'api', kind: 'balancer', label: 'API Gateway', sub: 'no auth', col: 1, row: 0 },
      { id: 'otp', kind: 'service', label: 'otp-fn', sub: '5/min per IP', col: 2, row: 0 },
      { id: 'sms', kind: 'external', label: 'SMS provider', sub: '$ by country', col: 3, row: 0 },
      { id: 'prem', kind: 'note', label: 'Premium numbers', sub: 'attacker revenue', col: 3, row: 1 },
    ],
    edges: [
      { id: 'b1', from: 'bots', to: 'api', kind: 'sync', label: 'POST /otp' },
      { id: 'b2', from: 'api', to: 'otp', kind: 'sync' },
      { id: 'b3', from: 'otp', to: 'sms', kind: 'sync', label: 'send SMS' },
      { id: 'b4', from: 'sms', to: 'prem', kind: 'async', label: 'revenue share' },
    ],
    steps: [
      {
        caption: 'Bots send `POST /otp` with phone numbers in countries that have high SMS prices. Each bot IP stays under 5 per minute.',
        active: ['bots', 'api', 'b1'],
        packet: 'b1',
      },
      {
        caption: 'The limit key is the IP, so 10,000 IPs give 50,000 sends per minute. The limit does not stop the attack.',
        active: ['api', 'otp', 'b2'],
        failed: ['otp'],
        packet: 'b2',
      },
      {
        caption: 'Each send costs you the price of that country. The attacker gets a share of the termination fee from the premium numbers.',
        active: ['otp', 'sms', 'prem', 'b3', 'b4'],
        packet: 'b3',
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '31.5',
  title: 'Runaway cost and denial of wallet',
  minutes: 25,
  objectives: [
    'Find three runaway-cost defects in an agent design, such as a recursive trigger or unthrottled SMS, and estimate each monthly cost.',
    'Select a cost cap for each pay-per-use path, and state what users see when the cap is reached.',
    'Run a runaway-cost incident from a delayed anomaly alert: find the path, stop the spend, and stop the queued retries that restart it.',
  ],
  pretest: [
    {
      id: '31.5.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A Lambda function runs from an EventBridge rule and puts one event per invocation that the same rule matches. What happens after the first event?',
      options: [
        {
          id: 'a',
          text: 'The chain never ends. Lambda recursive loop detection does not cover EventBridge, so it runs until a cap or a person stops it.',
          correct: true,
          why: 'Loop detection covers SQS, SNS, S3, and Lambda only. An EventBridge loop needs your own guard.',
        },
        {
          id: 'b',
          text: 'Lambda stops the chain after about 16 calls.',
          correct: false,
          why: 'That is true for SQS, SNS, S3, and Lambda paths, but not for EventBridge or DynamoDB Streams.',
        },
        {
          id: 'c',
          text: 'EventBridge drops events from the same function.',
          correct: false,
          why: 'EventBridge matches every event against the pattern. It has no rule about the sender unless the pattern filters on `source`.',
        },
        {
          id: 'd',
          text: 'The AWS Budget stops the function when the cost rises.',
          correct: false,
          why: 'Budgets use billing data that is hours late. A budget action can attach a policy or stop EC2 and RDS instances, but it does not stop a Lambda loop.',
        },
      ],
      explanation: 'Check every function that writes to its own trigger source. The guard must be in the design: a filter, a separate target, or a hop counter.',
    },
    {
      id: '31.5.p2',
      type: 'choice',
      exercise: 'recall',
      prompt: 'Which AWS control is a hard cap on the total monthly spend of an account?',
      options: [
        {
          id: 'a',
          text: 'None. AWS has no account-level hard spend cap; you cap each pay-per-use path.',
          correct: true,
          why: 'Budgets alert and can act, but on late data. Caps live in the data path: concurrency, capacity, throughput, spend quotas.',
        },
        {
          id: 'b',
          text: 'An AWS Budget with an actual-cost alert.',
          correct: false,
          why: 'A budget alert informs a person. It does not stop usage, and it fires hours after the spend.',
        },
        {
          id: 'c',
          text: 'Cost Anomaly Detection.',
          correct: false,
          why: 'It detects unusual spend from billing data. It does not stop anything.',
        },
        {
          id: 'd',
          text: 'The account concurrency quota of Lambda.',
          correct: false,
          why: 'It caps one service in one region, not the account bill. It also throttles all functions when it is full.',
        },
      ],
      explanation: 'A cost guardrail needs a cap in the data path and an alarm on a usage metric. Billing alerts come too late to stop a runaway.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'On Saturday at 02:10, invocations of `order-sync` rise from 40 per second to 3,300 per second. Account `ConcurrentExecutions` reaches 1,000, and `checkout-fn` throttles.',
    },
    {
      kind: 'p',
      text: 'The Cost Anomaly Detection email arrives at 11:30: "AWS Lambda, +$310". A marketing campaign started on Friday, and a new `pdf-export` release went out at 01:50. You are the incident lead.',
    },
  ],
  segments: [
    {
      id: '31.5.s1',
      heading: 'Runaway cost and denial of wallet',
      blocks: [
        {
          kind: 'p',
          text: 'Pay-per-use services scale with their input. A defect or an attacker can then make the bill grow with no limit: this is {{term:runaway-cost|runaway cost}}. {{term:denial-of-wallet|Denial of wallet}} is an attack whose goal is your bill, not your uptime.',
        },
        {
          kind: 'p',
          text: 'AWS has no account-level hard spend cap. Budgets and anomaly alerts see the spend only after the {{term:billing-data-lag|billing data lag}} of hours (16.6). A cost guardrail needs a cap in the data path and a {{term:usage-metric-alarm|usage metric alarm}}.',
        },
        {
          kind: 'table',
          head: ['Path', 'Unit that grows', 'Cap', 'Metric to alarm on'],
          rows: [
            ['Recursive trigger', 'Invocations per event', 'Reserved concurrency, hop counter', 'Lambda `Invocations` per function'],
            ['Fan-out', 'Messages per input', 'Batch limits, maximum fan-out', 'SNS `NumberOfMessagesPublished`'],
            ['Public trigger of paid work', 'Paid calls per request', 'Auth, per-user limits, spend quota', '`SMSMonthToDateSpentUSD`, calls per user'],
            ['Unbounded scale', 'Instances or tasks', 'ASG and ECS maximum capacity', '`GroupDesiredCapacity`'],
            ['Retries', 'Attempts per failure', 'Retry budget, maximum event age', '`AsyncEventsReceived`, `Throttles`'],
          ],
        },
      ],
    },
    {
      id: '31.5.s2',
      heading: 'Recursive triggers',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:recursive-trigger|recursive trigger}} is a function that writes to the source that triggers it. The source can be a bucket, a queue, a topic, a table stream, or an event bus. With fan-out 1, the chain never ends. With fan-out 2, it doubles each hop.',
        },
        { kind: 'diagram', diagramId: 'd31-5-recursive-loop', caption: 'Step through the loop until it fills the account pool.' },
        {
          kind: 'p',
          text: '{{term:recursive-loop-detection|Recursive loop detection}} stops a chain after about 16 calls through SQS, SNS, S3, and Lambda. It does not see loops through EventBridge or DynamoDB Streams. Build a guard into the design.',
        },
        {
          kind: 'list',
          items: [
            'Write to a different bucket, prefix, or event type than the trigger.',
            'Filter out your own events in the rule, for example by `source`.',
            'Add a {{term:hop-counter|hop counter}} to the message, and drop the message after N hops.',
          ],
        },
        {
          kind: 'ask',
          question: 'The loop has fan-out 1. Why does the invocation rate still grow over time?',
          answer:
            'Each new order starts its own chain, and no chain ends. At 40 new events per second, the number of live chains grows by 40 each second. The rate grows until the account concurrency stops it.',
        },
      ],
    },
    {
      id: '31.5.s3',
      heading: 'Public triggers of paid work',
      blocks: [
        {
          kind: 'p',
          text: 'An unauthenticated endpoint can start paid work: an SMS, an email, a model call, a transcode, or an image resize. {{term:sms-pumping|SMS pumping}} sends OTP messages to premium numbers, and the attacker gets a share of the fee.',
        },
        { kind: 'diagram', diagramId: 'd31-5-public-trigger', caption: 'Step through an SMS pumping attack that passes an IP limit.' },
        {
          kind: 'p',
          text: 'The {{term:limit-key|limit keys}} per phone number and per account come from 26.4. The cost view adds two rules. The price per message changes by destination country, so block the countries that you do not serve. Keep a {{term:spend-quota|spend quota}} as the last limit.',
        },
        {
          kind: 'p',
          text: 'A {{term:cache-key|cache key}} that includes any query parameter lets an attacker skip the cache (05.2, 11.1). Each {{term:cache-busting-request|cache-busting request}} then runs the paid work. A {{term:waf-rate-based-rule|WAF rate-based rule}} caps abusive sources at the edge; lesson 30.9 teaches it fully.',
        },
        {
          kind: 'ask',
          question: 'Why is a limit of 5 sends per minute per IP not a cost control for an OTP endpoint?',
          answer:
            'Attackers rent many IPs. With 10,000 IPs, the limit allows 50,000 sends per minute. The limit must use the phone number, the account, and the destination country, which the attacker cannot multiply for free.',
        },
      ],
    },
    {
      id: '31.5.s4',
      heading: 'Caps and their user cost',
      blocks: [
        {
          kind: 'p',
          text: 'Each {{term:cost-cap|cost cap}} stops cost and also stops real work. A cost cap is a concurrency cap: the cap throttles real users too. State what users see at the cap.',
        },
        {
          kind: 'table',
          head: ['Cap', 'Where set', 'What users see at the cap', 'Alarm metric'],
          rows: [
            ['Reserved concurrency', 'Lambda function', 'Throttles (429) or queued async events', '`ConcurrentExecutions`, `Throttles`'],
            ['Maximum capacity', 'ASG, ECS service', 'Higher latency, then errors', '`GroupDesiredCapacity`'],
            ['Maximum throughput', 'DynamoDB on-demand table', 'Throttled reads or writes', '`ThrottledRequests`'],
            ['SNS SMS spend quota', 'Account, per region', 'No OTP for anybody until next month', '`SMSMonthToDateSpentUSD`'],
            ['Kill switch', 'Rule, flag, or concurrency 0', 'The feature stops', 'Runbook test date'],
          ],
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'A shared Lambda account pool lets one runaway function throttle every other function in the region. Give critical functions such as `checkout-fn` reserved concurrency, and cap the others.',
        },
        {
          kind: 'p',
          text: 'A {{term:kill-switch|kill switch}} is a tested action: disable the rule, set {{term:reserved-concurrency|reserved concurrency}} to 0, or turn off a feature flag. Write it in the runbook and test it.',
        },
      ],
    },
  ],
  worked: {
    title: 'The cost of the order-sync loop',
    problem: [
      {
        kind: 'p',
        text: 'Estimate the cost of the `order-sync` loop at the {{term:account-concurrency-limit|account concurrency limit}} of 1,000. The function runs 300 ms at 256 MB. Each hop also puts one EventBridge custom event and does one DynamoDB on-demand write.',
      },
      {
        kind: 'list',
        items: [
          'Lambda: $0.0000166667 per GB-second and $0.20 per million requests.',
          'EventBridge custom events: $1.00 per million. DynamoDB on-demand writes: $0.625 per million.',
          'Check the current prices before you use them.',
        ],
      },
    ],
    steps: [
      {
        text: 'Rate at the limit, from {{term:littles-law|Little’s Law}}: 1,000 concurrent ÷ 0.3 s ≈ 3,333 invocations per second.',
        fade: 0,
      },
      {
        text: 'Lambda per call: 0.25 GB × 0.3 s = 0.075 GB-s × $0.0000166667 + $0.0000002 ≈ $0.00000145.',
        fade: 1,
      },
      {
        text: 'Each hop also costs $0.000001 for the event and $0.000000625 for the write.',
        fade: 0,
      },
      {
        text: 'Cost per second: 3,333 × ($0.00000145 + $0.000001 + $0.000000625) ≈ $0.0102.',
        fade: 1,
      },
      {
        text: 'Per hour about $37, per day about $890, per month about $27,000.',
        fade: 0,
      },
      {
        text: 'The larger cost is not on the bill: `checkout-fn` throttles while the loop holds the account pool (20.2).',
        fade: 2,
      },
      {
        text: 'The anomaly email at 11:30 came 9 hours after the start. The alarm must be on `Invocations` for `order-sync`, which fires in minutes.',
        fade: 2,
      },
    ],
    result:
      'The loop costs about $27,000 per month at the limit, but the lost checkouts cost more. A usage metric alarm and reserved concurrency for `checkout-fn` would have found it and contained it in minutes.',
  },
  failureModes: [
    {
      title: 'Recursive event loop',
      symptom: 'Checkout throttles at night with no traffic change, and the Lambda bill rises.',
      signals:
        '`Invocations` for `order-sync` rise in a ramp with flat orders. Account `ConcurrentExecutions` is flat at 1,000. EventBridge `MatchedEvents` for the rule equals the events that `order-sync` puts.',
      fix: 'Disable the rule and set the reserved concurrency of the function to 0. Deploy a `source` filter, then restore. Queued async events retry up to the {{term:maximum-event-age|maximum event age}} of 6 hours, so lower it or drop them first.',
    },
    {
      title: 'SMS pumping',
      symptom: 'The SMS spend reaches the quota in a night, and real users get no OTP until the next month.',
      signals:
        'OTP sends rise 50× at night. The destinations are countries with no customers. The OTP verify rate falls from 80% to 2%. `SMSMonthToDateSpentUSD` rises in a straight line.',
      fix: 'Block the countries that you do not serve, add per-number and per-account limits, and add a challenge before the send. Keep the spend quota as the last cap.',
    },
    {
      title: 'Cache-busting on paid work',
      symptom: 'The image-resize function cost rises 30× in a day, with flat page views.',
      signals:
        'CloudFront cache hit ratio falls from 95% to 3%. Each request has a new query string such as `?v=8f3a1c`. Resize `Duration` × `Invocations` rises 30×.',
      fix: 'Put only the allowed parameters in the cache key (11.1), reject unknown parameters, and cap the reserved concurrency of the function.',
    },
  ],
  drill: {
    id: '31.5.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'd'],
    prompt:
      'An agent wrote "Customer notifications and media v1": a design note, a cost sheet, Terraform, and the `order-sync` handler. Mark every line with a runaway-cost or security defect.',
    artifact: {
      title: 'Customer notifications and media v1 (agent output)',
      language: 'markdown',
      lines: [
        '# Customer notifications and media v1',
        '- order-sync keeps the orders table in step with OrderUpdated events from orders-api.',
        '- After each update, order-sync emits OrderUpdated so that other services refresh.',
        '- POST /otp is public, because users are not logged in yet.',
        '- Abuse control: otp-fn allows 5 sends per minute per source IP (Redis counter).',
        '- Images: /img/* on CloudFront; img-resize renders sizes on a cache miss.',
        '- Uploads: thumbnail writes thumbnails for each upload.',
        '',
        '## Cost sheet (monthly, expected)',
        '| Line | Formula | Cost |',
        '|---|---|---|',
        '| order-sync | 105 M invocations x $0.00000145 | $152 |',
        '| SMS (OTP) | 40,000 x $0.0075 (US) | $300 |',
        '| img-resize | 2 M misses x 3 GB x 2 s x $0.0000166667 | $200 |',
        '| Total | | $652 |',
        '',
        '## terraform/events.tf',
        'resource "aws_cloudwatch_event_rule" "order_sync" {',
        '  name           = "order-sync"',
        '  event_bus_name = "default"',
        '  event_pattern  = jsonencode({ "detail-type" = ["OrderUpdated"] })',
        '}',
        '',
        '## terraform/sms.tf',
        'resource "aws_sns_sms_preferences" "this" {',
        '  default_sms_type    = "Transactional"',
        '  monthly_spend_limit = 20000 # quota raise approved; no country restrictions needed',
        '}',
        '',
        '## terraform/media.tf',
        'resource "aws_cloudfront_cache_policy" "img" {',
        '  name        = "img-resize"',
        '  default_ttl = 86400',
        '  parameters_in_cache_key_and_forwarded_to_origin {',
        '    query_strings_config { query_string_behavior = "all" }',
        '    headers_config { header_behavior = "none" }',
        '    cookies_config { cookie_behavior = "none" }',
        '  }',
        '}',
        '',
        'resource "aws_lambda_function" "img_resize" {',
        '  function_name = "img-resize"',
        '  memory_size   = 3072',
        '  timeout       = 10',
        '  # concurrency: account default, scales with traffic',
        '}',
        '',
        'resource "aws_lambda_function" "thumbnail" {',
        '  function_name = "thumbnail"',
        '  environment {',
        '    variables = { OUTPUT_BUCKET = aws_s3_bucket.thumbs.bucket } # not the uploads bucket',
        '  }',
        '}',
        '',
        '## order-sync/handler.ts',
        "export async function handler(event: EventBridgeEvent<'OrderUpdated', OrderDetail>) {",
        '  const { orderId, status } = event.detail;',
        '  await ddb.send(new UpdateItemCommand({',
        '    TableName: process.env.ORDERS_TABLE,',
        '    Key: { pk: { S: `ORDER#${orderId}` } },',
        "    UpdateExpression: 'SET #s = :s, syncedAt = :now',",
        "    ExpressionAttributeNames: { '#s': 'status' },",
        "    ExpressionAttributeValues: { ':s': { S: status }, ':now': { S: new Date().toISOString() } },",
        '  }));',
        '  // tell downstream services that the order changed',
        '  await eb.send(new PutEventsCommand({ Entries: [{',
        "    Source: 'orders.sync', DetailType: 'OrderUpdated', EventBusName: 'default',",
        '    Detail: JSON.stringify({ orderId, status }),',
        '  }] }));',
        '}',
      ],
    },
    defects: [
      {
        lines: [3, 21, 67],
        title: 'Recursive event loop through EventBridge',
        why: 'The rule matches `OrderUpdated` from any source, and the handler emits `OrderUpdated` after each update. Each event starts an endless chain. Lambda loop detection does not cover EventBridge, so the loop fills the account concurrency: about $27,000 per month, and checkout throttles.',
        fix: 'Filter the rule on `source = ["orders.api"]`, or emit a different type such as `OrderSynced`. Add a hop counter and reserved concurrency on `order-sync`.',
      },
      {
        lines: [4, 5, 27],
        title: 'Public OTP endpoint with an IP-only limit and a $20,000 SMS cap (security)',
        why: 'Bots on many IPs pass a per-IP limit. With no country block, they send to premium numbers. At 5 messages per second and $0.10 each, the spend reaches $20,000 in about 11 hours, then OTP stops for every real user.',
        fix: 'Limit per phone number, per account, and per country; add a challenge before the send. Allow only the countries you serve. Keep the quota close to the real need, with an alarm on `SMSMonthToDateSpentUSD`.',
      },
      {
        lines: [35, 45],
        title: 'Cache key with all query strings, and no concurrency cap on resize',
        why: 'Any new query string is a cache miss, so each request runs a 3 GB, 2 s resize. At 200 requests per second this costs about $0.02 per second, about $52,000 per month, and it can take 400 of the 1,000 account slots.',
        fix: 'Put only the allowed parameters (`w`, `h`, `format`) in the cache key, and reject other values at the edge. Set reserved concurrency on `img-resize`, for example 50.',
      },
    ],
    decoys: [
      {
        lines: [51],
        why: 'Correct. `thumbnail` writes to a separate bucket, so its output does not trigger it again. This breaks the S3 loop.',
      },
    ],
    explanation:
      'Each runaway path needs two artifacts to see: the trigger config and the code or the limit that feeds it. The cost sheet prices the expected case only. A reviewer must also price each path at its cap or at attack volume.',
  },
  retrieval: [
    {
      id: '31.5.r1',
      type: 'drill',
      exercise: 'drill',
      proofs: ['e', 'c', 'd'],
      prompt:
        'Incident drill. It is Saturday 11:35. You read the Cost Anomaly Detection email: "AWS Lambda, +$310". Checkout errors have paged the on-call twice since 02:15. Lead the response.',
      steps: [
        {
          id: 's1',
          situation: [
            {
              kind: 'artifact',
              artifact: {
                title: 'Change events, Friday 18:00 – Saturday 03:00',
                language: 'log',
                lines: [
                  '2026-11-27T18:00:00Z marketing campaign "black-week" start (email + push, expected +20% orders)',
                  '2026-11-28T01:50:12Z deploy pdf-export v3.4.0 (CodeDeploy, all-at-once) by ci-release',
                  '2026-11-28T02:09:41Z CloudTrail events.amazonaws.com PutRule name=order-sync principal=ci-terraform',
                  '2026-11-28T02:14:03Z CloudWatch alarm checkout-fn-throttles ALARM',
                  '2026-11-28T02:31:40Z CloudWatch alarm checkout-fn-throttles OK',
                  '2026-11-28T02:33:15Z CloudWatch alarm checkout-fn-throttles ALARM',
                ],
              },
            },
            {
              kind: 'metric',
              chart: {
                title: 'Lambda invocations per second, by function',
                unit: 'invocations/s',
                x: ['01:40', '01:50', '02:00', '02:10', '02:20', '02:30', '03:00'],
                series: [
                  { label: 'order-sync', points: [41, 39, 42, 980, 3310, 3290, 3305] },
                  { label: 'pdf-export', points: [6, 9, 6, 6, 7, 6, 6] },
                  { label: 'checkout-fn', points: [118, 121, 119, 112, 31, 35, 29] },
                ],
              },
            },
            {
              kind: 'metric',
              chart: {
                title: 'Orders created per minute',
                unit: 'orders/min',
                x: ['01:40', '01:50', '02:00', '02:10', '02:20', '02:30', '03:00'],
                series: [
                  { label: 'orders (this week)', points: [1150, 1180, 1210, 1190, 1205, 1215, 1190] },
                  { label: 'orders (last week)', points: [960, 990, 1000, 985, 1010, 1005, 980] },
                ],
              },
            },
          ],
          prompt: 'Which path drives the spend and the throttles?',
          options: [
            {
              id: 'a',
              text: 'The `order-sync` path: its invocations rose 80× at 02:10, right after a change to its rule, while orders stayed flat.',
              correct: true,
              why: 'The ramp starts after the `PutRule` call at 02:09, and orders do not change at 02:10. A rise of 80× with flat input is a loop or a retry storm, not traffic.',
            },
            {
              id: 'b',
              text: 'The `pdf-export` release at 01:50.',
              correct: false,
              why: 'This is a false lead. `pdf-export` invocations stay at 6–9 per second, and the ramp starts 20 minutes after its deploy, in another function.',
            },
            {
              id: 'c',
              text: 'The marketing campaign.',
              correct: false,
              why: 'Orders are about 20% above last week, as the campaign planned. That cannot make one function grow 80×, and it started 8 hours earlier.',
            },
            {
              id: 'd',
              text: '`checkout-fn`, because its alarm fired.',
              correct: false,
              why: '`checkout-fn` is the victim. Its invocations fell because the account pool is full, so its calls throttle.',
            },
          ],
        },
        {
          id: 's2',
          situation: [
            {
              kind: 'metric',
              chart: {
                title: 'Account ConcurrentExecutions (us-east-1)',
                unit: 'concurrent',
                x: ['02:00', '02:10', '02:20', '02:30', '03:00', '06:00', '11:30'],
                series: [{ label: 'ConcurrentExecutions', points: [130, 420, 1000, 1000, 1000, 1000, 1000] }],
                threshold: { value: 1000, label: 'account limit' },
              },
            },
            {
              kind: 'artifact',
              artifact: {
                title: 'terraform/events.tf (applied at 02:09)',
                language: 'hcl',
                lines: [
                  'resource "aws_cloudwatch_event_rule" "order_sync" {',
                  '  name          = "order-sync"',
                  '  event_pattern = jsonencode({ "detail-type" = ["OrderUpdated"] }) # was: source = ["orders.api"]',
                  '}',
                ],
              },
            },
          ],
          prompt: 'What is your first mitigation?',
          options: [
            {
              id: 'a',
              text: 'Disable the `order-sync` rule and set the reserved concurrency of `order-sync` to 0.',
              correct: true,
              why: 'This stops the loop at both ends. The account pool empties within seconds, so `checkout-fn` runs again. Order sync pauses, which is acceptable for minutes.',
            },
            {
              id: 'b',
              text: 'Raise the account concurrency quota to 5,000 so that checkout stops throttling.',
              correct: false,
              why: 'The loop is limited only by the pool. A larger pool removes the only cap, the loop takes the new limit, and the cost rises 5×. Checkout throttles again.',
            },
            {
              id: 'c',
              text: 'Roll back `pdf-export` to v3.3.',
              correct: false,
              why: 'This is the false lead. Its invocations are flat, so the rollback changes nothing and uses incident time.',
            },
            {
              id: 'd',
              text: 'Delete the DynamoDB stream of the orders table.',
              correct: false,
              why: 'The loop runs through EventBridge, not the stream. Deleting a stream can also lose data for other consumers.',
            },
          ],
        },
        {
          id: 's3',
          situation: [
            {
              kind: 'metric',
              chart: {
                title: 'order-sync after the mitigation',
                unit: 'count/min',
                x: ['11:40', '11:45', '11:50', '11:55', '12:00'],
                series: [
                  { label: 'Invocations', points: [198000, 0, 0, 0, 0] },
                  { label: 'Throttles', points: [0, 41200, 38900, 40100, 39600] },
                  { label: 'AsyncEventsDropped', points: [0, 0, 0, 0, 0] },
                ],
              },
            },
            {
              kind: 'p',
              text: 'The rule fix with the `source` filter is reviewed and ready. `order-sync` uses the default async settings.',
            },
          ],
          prompt: 'When do you restore the concurrency of `order-sync`?',
          options: [
            {
              id: 'a',
              text: 'After the `source` filter is deployed, and after you lower the maximum event age or drop the queued loop events.',
              correct: true,
              why: 'Throttled async events stay queued and retry for up to 6 hours. The filter stops new chains. The backlog would still drain at the full account pool, throttle checkout again, and write old status values. Remove it first.',
            },
            {
              id: 'b',
              text: 'Now, because invocations are at zero.',
              correct: false,
              why: 'The throttles show that queued events still retry. Without the filter, they restart the loop at once.',
            },
            {
              id: 'c',
              text: 'When the Cost Anomaly Detection alert clears.',
              correct: false,
              why: 'Billing data is hours late. The alert tells you nothing about the state now.',
            },
            {
              id: 'd',
              text: 'After the account concurrency quota is raised.',
              correct: false,
              why: 'A larger pool only gives a new loop more room. The fix is the filter, not more capacity.',
            },
          ],
        },
        {
          id: 's4',
          situation: [
            {
              kind: 'p',
              text: 'The template has five lines: summary, impact, cause, detection, and action. Select the draft that fills it correctly.',
            },
          ],
          prompt: 'Which five-line postmortem do you approve?',
          options: [
            {
              id: 'a',
              text: 'Summary: an `order-sync` event loop. Impact: checkout throttled 02:14–11:45, spend about $350. Cause: a rule change removed the `source` filter. Detection: 9 h late, billing alert only. Action: `source` filter test, `Invocations` alarm, reserved concurrency for `checkout-fn`.',
              correct: true,
              why: 'It states impact in user and cost terms, a system cause, the detection gap, and actions that change the system.',
            },
            {
              id: 'b',
              text: 'Summary: an engineer pushed a bad rule. Impact: some errors. Cause: human error. Detection: anomaly email. Action: be more careful with rules.',
              correct: false,
              why: 'It blames a person, gives no numbers, and has an action that changes nothing in the system.',
            },
            {
              id: 'c',
              text: 'Summary: campaign traffic overloaded Lambda. Impact: checkout throttles. Cause: the campaign. Detection: throttle alarm. Action: raise the concurrency quota before campaigns.',
              correct: false,
              why: 'It records the false lead as the cause. Its action raises the cap that limited the loop.',
            },
            {
              id: 'd',
              text: 'Summary: `pdf-export` v3.4.0 caused throttles. Impact: checkout errors. Cause: the release. Detection: alarm. Action: roll back.',
              correct: false,
              why: 'The release is a false lead with flat invocations. The real cause stays unfixed.',
            },
          ],
        },
      ],
      debrief: [
        'Usage metrics found the path in minutes: one function grew 80× with flat orders, after a rule change.',
        'Two false leads had the right timing shape but the wrong data: the campaign and the `pdf-export` release.',
        'The first mitigation stopped the loop at both ends. Raising the quota would have removed the only cap.',
        'Restore needed the filter and an empty retry queue. Without the filter, queued retries restart the loop. Without the drain, the backlog fills the pool again for up to 6 hours.',
        'The detection gap was 9 hours. A usage metric alarm and reserved concurrency for checkout close it.',
      ],
      explanation:
        'A runaway-cost incident is also an availability incident when the path shares a pool. Stop the spend, protect the critical path, and drain the retries before you restore.',
    },
    {
      id: '31.5.r2',
      type: 'choice',
      exercise: 'estimate',
      proofs: ['d', 'b'],
      prompt:
        'An SMS pumping attack sends 5 OTP messages per second at an assumed $0.10 per message. The SNS SMS spend limit is $20,000 per month, and the month started today. About how long until the limit is reached?',
      options: [
        {
          id: 'a',
          text: 'About 11 hours.',
          correct: true,
          why: '5 × $0.10 = $0.50 per second. $20,000 ÷ $0.50 = 40,000 s, about 11 hours. Then OTP stops for every real user until the next month.',
        },
        {
          id: 'b',
          text: 'About 4.6 days.',
          correct: false,
          why: 'This uses 1 message per second. The attack rate is 5 per second.',
        },
        {
          id: 'c',
          text: 'About 1.1 hours.',
          correct: false,
          why: 'This uses $1.00 per message. The assumed price is $0.10.',
        },
        {
          id: 'd',
          text: 'Never, because the limit stops the attack first.',
          correct: false,
          why: 'The limit stops sending only after the spend reaches it. The loss is the full $20,000, plus the OTP outage.',
        },
      ],
      explanation:
        'Divide the cap by the cost per second. A high spend quota sets the maximum loss; a low quota sets a short time to an OTP outage. Neither replaces per-number and per-country limits.',
    },
    {
      id: '31.5.r3',
      type: 'choice',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'Cache-busting requests reach `img-resize` at 200 per second. Each call uses 3 GB for 2 s at $0.0000166667 per GB-second. About how much does this cost per month?',
      options: [
        {
          id: 'a',
          text: 'About $52,000.',
          correct: true,
          why: '200 × 3 GB × 2 s = 1,200 GB-s per second × $0.0000166667 = $0.02 per second. × 2,628,000 s ≈ $52,600. Requests add about $105.',
        },
        {
          id: 'b',
          text: 'About $870.',
          correct: false,
          why: 'This is the cost of about 12 hours. Multiply by the full month of 2,628,000 s.',
        },
        {
          id: 'c',
          text: 'About $17,500.',
          correct: false,
          why: 'This ignores the 3 GB memory. Lambda bills GB-seconds, so memory multiplies the duration.',
        },
        {
          id: 'd',
          text: 'About $105.',
          correct: false,
          why: 'This counts only the request fee of $0.20 per million. The duration cost is 500 times larger.',
        },
      ],
      explanation: 'Lambda cost = rate × memory × duration × price per GB-second, plus requests. At attack rates, the cache key decides the bill.',
    },
    {
      id: '31.5.r4',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c'],
      justify: true,
      prompt:
        '`img-resize` serves 20 cache misses per second at peak (40 concurrent). You want a cost cap. Which setting do you approve? Give your reason, and state what users see at the cap.',
      options: [
        {
          id: 'a',
          text: 'Reserved concurrency of 80, with an alarm on `Throttles`, and a cache key with only `w`, `h`, and `format`.',
          correct: true,
          why: 'The cap leaves 2× headroom for real misses and protects the account pool. An attack then costs at most 80 × 3 GB-s per second, about $10,500 per month. At the cap, some images fail to load until the cache fills.',
        },
        {
          id: 'b',
          text: 'Reserved concurrency of 0.',
          correct: false,
          why: 'This is a kill switch, not a cap. Every image miss fails.',
        },
        {
          id: 'c',
          text: 'No cap; an AWS Budget alert at $1,000.',
          correct: false,
          why: 'The budget alert comes hours late and stops nothing. The function can take the whole account pool.',
        },
        {
          id: 'd',
          text: 'Reserved concurrency of 1,000.',
          correct: false,
          why: 'This equals the account limit, so it caps nothing. It also leaves no concurrency for other functions.',
        },
      ],
      explanation: 'A cap sized to real peak with headroom limits the cost of abuse. State the user effect at the cap and alarm on it.',
    },
    {
      id: '31.5.r5',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'Function A emits 2 events per invocation, and each event triggers A again. One event starts the chain, and no guard exists. How many invocations run in hop 10?',
      options: [
        {
          id: 'a',
          text: '512',
          correct: true,
          why: 'Hop 1 has 1 invocation, and each hop doubles it: 2^9 = 512 in hop 10. The total over 10 hops is 1,023.',
        },
        {
          id: 'b',
          text: '10',
          correct: false,
          why: 'This is the growth with fan-out 1 summed over hops. Fan-out 2 grows as a power of 2.',
        },
        {
          id: 'c',
          text: '20',
          correct: false,
          why: 'This treats doubling as adding 2 per hop. Each invocation emits 2, so the count doubles.',
        },
        {
          id: 'd',
          text: '1,024',
          correct: false,
          why: 'This is 2^10. Hop 1 is 2^0 = 1, so hop 10 is 2^9.',
        },
      ],
      explanation: 'With fan-out 2, a loop reaches the account limit in about 10 hops, which is seconds. With fan-out 1, it grows only with the number of chains.',
    },
    {
      id: '31.5.r6',
      type: 'order',
      exercise: 'order',
      proofs: ['e'],
      prompt: 'Put the actions for a recursive-loop cost incident in order.',
      items: [
        { id: 'a', text: 'Find the path from usage metrics: invocations per function against the business input.' },
        { id: 'b', text: 'Stop the loop: disable the rule and set the reserved concurrency of the function to 0.' },
        { id: 'c', text: 'Confirm that the critical functions stop throttling.' },
        { id: 'd', text: 'Deploy the guard: a `source` filter or a hop counter.' },
        { id: 'e', text: 'Lower the maximum event age, or drop the queued loop events.' },
        { id: 'f', text: 'Restore the concurrency and watch the invocations per order.' },
      ],
      explanation: 'Find the path, stop it, protect users, fix the guard, drain the retries, and only then restore.',
    },
  ],
  checklist: [
    'Can any function write to the source that triggers it, and does a guard (filter, separate target, hop counter) stop it?',
    'Does each public path that starts paid work have authentication or a challenge, limits per user and per destination, and a cap?',
    'Does each pay-per-use path have a cap (concurrency, maximum capacity, maximum throughput, spend limit), with the user effect stated?',
    'Is there an alarm on a usage metric that fires in minutes, not only a billing alert?',
    'Is the kill switch written in a runbook and tested?',
  ],
  glossary: [
    'runaway-cost',
    'denial-of-wallet',
    'recursive-trigger',
    'recursive-loop-detection',
    'hop-counter',
    'spend-quota',
    'cost-cap',
    'cache-busting-request',
    'billing-data-lag',
    'usage-metric-alarm',
  ],
};
