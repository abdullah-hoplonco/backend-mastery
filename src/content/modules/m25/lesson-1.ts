import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'structured-log',
    term: 'Structured log',
    definition:
      'A log where each line is one JSON object with named fields, written to stdout. A query can filter, count, and aggregate by field with no regular expression.',
  },
  {
    id: 'log-event',
    term: 'Log event',
    definition:
      'One record of one thing that happened, such as `payment.declined`. It has a stable event name and fixed fields: time, level, service, trace ID, request ID, and outcome.',
  },
  {
    id: 'wide-event',
    term: 'Wide event',
    definition:
      'One log event per request that holds all the fields of that request: route, status, duration, IDs, and business keys. It replaces many small lines and costs fewer bytes in total.',
  },
  {
    id: 'log-level',
    term: 'Log level',
    definition:
      'The importance of a log line: `debug`, `info`, `warn`, `error`, `fatal`. The logger drops lines below the configured level. Production uses `info` by default.',
  },
  {
    id: 'request-id',
    term: 'Request ID',
    definition:
      'A unique ID that the edge gives to one inbound request, often in the `X-Request-ID` header. Every log line of that request carries it, also in queue messages and jobs.',
  },
  {
    id: 'request-scoped-context',
    term: 'Request-scoped context',
    definition:
      'Storage that belongs to one request for its whole life, also across `await`. In Node.js it is `AsyncLocalStorage`. A logger reads the request ID and trace ID from it.',
  },
  {
    id: 'log-redaction',
    term: 'Redaction (logs)',
    definition:
      'The removal or masking of a sensitive value before the log line leaves the process. Redaction at the source is the only place where one fix protects every copy.',
  },
  {
    id: 'logging-allow-list',
    term: 'Allow-list (logging)',
    definition:
      'A fixed list of the fields that a logger may write. A new field is not logged until somebody adds it. A deny-list fails open: a new header or field leaks by default.',
  },
  {
    id: 'log-injection',
    term: 'Log injection',
    definition:
      'An attack where user input with a newline or a fake field makes a false log line in a free-text log. JSON encoding escapes the newline, so the input stays inside one field.',
  },
  {
    id: 'log-retention',
    term: 'Log retention',
    definition:
      'The number of days that a log store keeps log data. A CloudWatch log group with no retention setting keeps data forever, so the storage bill and the exposure grow every month.',
    aws: 'CloudWatch Logs retention_in_days',
    gcp: 'Cloud Logging bucket retention (30 days default for _Default)',
    azure: 'Log Analytics workspace retention (30 days default)',
  },
  {
    id: 'cloudwatch-log-group',
    term: 'CloudWatch Logs log group',
    definition:
      'A named container of log streams in Amazon CloudWatch Logs, often one per service. Retention, encryption key, and access policy are set per log group.',
    aws: 'Amazon CloudWatch Logs log group',
    gcp: 'Cloud Logging log bucket',
    azure: 'Log Analytics workspace table',
  },
  {
    id: 'logs-insights',
    term: 'Logs Insights',
    definition:
      'The query engine of CloudWatch Logs. It reads JSON fields of each line and can filter, count, and compute percentiles. It bills per GB scanned.',
    aws: 'CloudWatch Logs Insights',
    gcp: 'Log Analytics in Cloud Logging',
    azure: 'Kusto Query Language (KQL) in Azure Monitor Logs',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd25-log-record',
    title: 'One JSON line answers many questions',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'rec', kind: 'note', label: 'log event', sub: 'one JSON line', col: 0, row: 1 },
      { id: 'q1', kind: 'process', label: 'filter by trace', sub: 'trace_id = 4bf9…', col: 2, row: 0 },
      { id: 'q2', kind: 'process', label: 'count by event', sub: 'payment.declined', col: 2, row: 1 },
      { id: 'q3', kind: 'process', label: 'p99 of duration', sub: 'by route', col: 2, row: 2 },
    ],
    edges: [
      { id: 'e1', from: 'rec', to: 'q1', kind: 'link', label: 'trace_id' },
      { id: 'e2', from: 'rec', to: 'q2', kind: 'link', label: 'event' },
      { id: 'e3', from: 'rec', to: 'q3', kind: 'link', label: 'duration_ms' },
    ],
  },
  {
    id: 'd25-correlation',
    title: 'One request ID through every hop',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'cl', kind: 'client', label: 'mobile client', col: 0, row: 0 },
      { id: 'gw', kind: 'balancer', label: 'gateway', sub: 'sets request_id', col: 1, row: 0 },
      { id: 'or', kind: 'service', label: 'orders-api', sub: 'request_id=7f3a', col: 2, row: 0 },
      { id: 'pa', kind: 'service', label: 'payments-api', sub: 'request_id=7f3a', col: 3, row: 0 },
      { id: 'q', kind: 'queue', label: 'payment queue', sub: 'attr request_id', col: 3, row: 1 },
      { id: 'wk', kind: 'process', label: 'receipt worker', sub: 'request_id=?', col: 2, row: 1 },
    ],
    edges: [
      { id: 'c1', from: 'cl', to: 'gw', kind: 'sync', label: 'POST /orders' },
      { id: 'c2', from: 'gw', to: 'or', kind: 'sync', label: 'X-Request-ID' },
      { id: 'c3', from: 'or', to: 'pa', kind: 'sync', label: 'X-Request-ID' },
      { id: 'c4', from: 'pa', to: 'q', kind: 'async', label: 'send' },
      { id: 'c5', from: 'q', to: 'wk', kind: 'async', label: 'receive' },
    ],
    steps: [
      {
        caption: 'The gateway gives the request the ID `7f3a` and writes it into the `X-Request-ID` header.',
        active: ['cl', 'gw', 'c1'],
        packet: 'c1',
      },
      {
        caption: '`orders-api` reads the header, keeps the ID in request-scoped context, and writes it in every log line.',
        active: ['gw', 'or', 'c2'],
        packet: 'c2',
      },
      {
        caption: 'The HTTP client of `orders-api` sends the same header to `payments-api`, which logs the same ID.',
        active: ['or', 'pa', 'c3'],
        packet: 'c3',
      },
      {
        caption: '`payments-api` puts the ID in a message attribute when it sends the message.',
        active: ['pa', 'q', 'c4'],
        packet: 'c4',
      },
      {
        caption: 'The worker does not read the attribute. Its lines have no ID, so nobody can join them to the request.',
        active: ['q', 'wk', 'c5'],
        failed: ['wk'],
        packet: 'c5',
      },
    ],
  },
  {
    id: 'd25-redaction',
    title: 'A secret in a log line is copied many times',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'h', kind: 'process', label: 'handler', col: 0, row: 0 },
      { id: 'lg', kind: 'process', label: 'logger', sub: 'allow-list', col: 1, row: 0 },
      { id: 'so', kind: 'note', label: 'stdout', col: 2, row: 0 },
      { id: 'co', kind: 'service', label: 'log agent', sub: 'ships lines', col: 3, row: 0 },
      { id: 'ls', kind: 'datastore', label: 'log store', sub: 'CloudWatch Logs', col: 3, row: 1 },
      { id: 'si', kind: 'datastore', label: 'search index', sub: 'export copy', col: 2, row: 1 },
      { id: 'n', kind: 'note', label: 'secret: 3 copies', sub: 'agent, store, index', col: 0, row: 1 },
    ],
    edges: [
      { id: 'r1', from: 'h', to: 'lg', kind: 'sync', label: 'fields' },
      { id: 'r2', from: 'lg', to: 'so', kind: 'async', label: 'JSON line' },
      { id: 'r3', from: 'so', to: 'co', kind: 'async' },
      { id: 'r4', from: 'co', to: 'ls', kind: 'async' },
      { id: 'r5', from: 'ls', to: 'si', kind: 'async', label: 'export' },
    ],
  },
  {
    id: 'd25-log-cost',
    title: 'Inputs of the monthly log bill',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'a', kind: 'note', label: 'requests/s', sub: '1,500', col: 0, row: 0 },
      { id: 'b', kind: 'note', label: 'lines/request', sub: '3', col: 1, row: 0 },
      { id: 'c', kind: 'note', label: 'bytes/line', sub: '600', col: 2, row: 0 },
      { id: 'r', kind: 'note', label: 'GB/month × $/GB', sub: '≈ 7,000 × $0.50', col: 1, row: 1 },
    ],
    edges: [
      { id: 'k1', from: 'a', to: 'r', kind: 'sync' },
      { id: 'k2', from: 'b', to: 'r', kind: 'sync' },
      { id: 'k3', from: 'c', to: 'r', kind: 'sync' },
    ],
  },
  {
    id: 'd25-log-path',
    title: 'Keep the log write off the request path',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'el', kind: 'process', label: 'event loop', sub: 'handler', col: 0, row: 0 },
      { id: 'bf', kind: 'queue', label: 'logger buffer', sub: 'async', col: 1, row: 0 },
      { id: 'so', kind: 'note', label: 'stdout', col: 2, row: 0 },
      { id: 'ag', kind: 'process', label: 'log agent', sub: 'separate process', col: 3, row: 0 },
      { id: 'st', kind: 'datastore', label: 'log store', col: 3, row: 1 },
    ],
    edges: [
      { id: 'p1', from: 'el', to: 'bf', kind: 'async', label: 'write' },
      { id: 'p2', from: 'bf', to: 'so', kind: 'async', label: 'flush' },
      { id: 'p3', from: 'so', to: 'ag', kind: 'async' },
      { id: 'p4', from: 'ag', to: 'st', kind: 'async', label: 'batch' },
      { id: 'bad', from: 'el', to: 'st', kind: 'sync', label: 'sync HTTP write', labelSide: 'b' },
    ],
    failures: ['bad'],
  },
];

export const lesson: Lesson = {
  id: '25.1',
  title: 'Structured logs',
  minutes: 23,
  objectives: [
    'Find logging defects in agent output: no correlation ID, personal data or secrets in logs, unstructured text, and volume cost.',
    'Estimate the monthly ingestion and storage cost of the logs of a service from request rate, lines per request, and line size.',
    'Specify the required fields of one log event for a request handler.',
  ],
  pretest: [
    {
      id: '25.1.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A service runs on 40 instances. Its logs are free text such as `Payment failed for order 8812`. One payment failed and you know the order number. What is the main problem when you try to find every line of that request?',
      options: [
        {
          id: 'a',
          text: 'Lines of the same request on other hops do not contain the order number, so nothing joins them.',
          correct: true,
          why: 'Only some lines mention the order. The gateway, the auth step, and the payment client lines have no shared field. You need one ID that every line of the request carries.',
        },
        {
          id: 'b',
          text: 'The log store cannot search 40 instances at the same time.',
          correct: false,
          why: 'Log stores search across all streams of a group in one query. The limit is the content of the lines, not the number of instances.',
        },
        {
          id: 'c',
          text: 'The timestamps on 40 instances differ too much to put the lines in order.',
          correct: false,
          why: 'Clock skew between hosts is usually milliseconds with NTP. It can change the order of close lines, but it does not stop you from finding them.',
        },
        {
          id: 'd',
          text: 'Free text is larger than JSON, so the store drops lines.',
          correct: false,
          why: 'JSON lines are usually larger than short free text, because they repeat field names. Size is not the problem here.',
        },
      ],
      explanation:
        'A log line is useful in an incident only if a query can join it to the other lines of the same request. That needs a shared ID field, not a phrase in the text.',
    },
    {
      id: '25.1.p2',
      type: 'choice',
      exercise: 'recall',
      prompt: 'An agent adds request logging that writes `req.headers` to every line. Which value is the most serious problem?',
      options: [
        {
          id: 'a',
          text: '`authorization: Bearer eyJ…`, because any reader of the log store can replay the token.',
          correct: true,
          why: 'A bearer token works for anybody who has it, until it expires. The log store has more readers and more copies than the token store.',
        },
        {
          id: 'b',
          text: '`user-agent`, because it makes lines longer.',
          correct: false,
          why: 'It adds bytes, so it adds cost, but it does not give access to anything.',
        },
        {
          id: 'c',
          text: '`accept-encoding`, because it is not useful.',
          correct: false,
          why: 'A useless field wastes bytes. It is a cost problem, not a security problem.',
        },
        {
          id: 'd',
          text: '`x-request-id`, because it is unique per request.',
          correct: false,
          why: 'The request ID is the field you want in every line. A unique value is fine in a log; it is a problem only as a metric label.',
        },
      ],
      explanation:
        'Headers carry credentials: `authorization`, `cookie`, and API key headers. A logger that writes all headers copies those credentials into every log system.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'During an incident, the `payments-api` team needs 11 minutes to connect one failed payment across 40 instances. The logs are free text such as `Payment failed for order 8812`, with no request ID.',
    },
    {
      kind: 'p',
      text: 'The same week, the CloudWatch Logs bill goes from $1,900 to $14,000 per month. An agent change left `debug` level on in production. It also logs the full request headers, which include `Authorization: Bearer ...` tokens. You must review the fix that the agent proposes.',
    },
  ],
  segments: [
    {
      id: '25.1.s1',
      heading: 'One event per line, with fields',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:structured-log|structured log}} line is one JSON object per line, written to stdout. Each line is one {{term:log-event|log event}} with fixed fields. A query can then filter and count by field. Free text needs a new regular expression for each question, and the expression breaks when the wording changes.',
        },
        {
          kind: 'table',
          head: ['Field', 'Example', 'Why'],
          rows: [
            ['`timestamp`', '`2026-11-30T14:07:31.402Z`', 'RFC 3339, UTC, milliseconds. One time zone for all hosts.'],
            ['`level`', '`info`', 'Filter errors fast.'],
            ['`service.name`, `service.version`', '`payments-api`, `1.42.0`', 'Find the version that a deploy changed.'],
            ['`deployment.environment.name`', '`production`', 'Keep staging lines out of production queries.'],
            ['`event`', '`payment.declined`', 'A stable name to count. Do not put variable data in it.'],
            ['`trace_id`, `span_id`, `request_id`', '`4bf92f35…`, `7f3a…`', 'Join all lines of one request, across hops.'],
            ['`duration_ms`, `outcome`', '`318`, `declined`', 'Latency and result without a second query.'],
          ],
        },
        { kind: 'diagram', diagramId: 'd25-log-record', caption: 'Each field lets one kind of query work with no text parsing.' },
        {
          kind: 'ask',
          question: 'Why must `event` be a stable name such as `payment.declined` and not a sentence with the order number in it?',
          answer:
            'A count groups lines by equal values. A sentence with an order number has a new value on every line, so every group has one line. Put the order number in its own field, `order_id`.',
        },
      ],
    },
    {
      id: '25.1.s2',
      heading: 'Correlation IDs through every hop',
      blocks: [
        {
          kind: 'p',
          text: 'The edge sets a {{term:request-id|request ID}}, or reads the W3C `traceparent` header (25.3). The service keeps the ID in {{term:request-scoped-context|request-scoped context}}, so every log line of that request has it. In Node.js, this context is `AsyncLocalStorage`, and it survives each `await`.',
        },
        {
          kind: 'p',
          text: 'A {{term:correlation-id|correlation ID}} must cross every boundary. The service sends it in the headers of downstream calls. It puts it in queue message attributes and in job records. A consumer that does not read it starts a new, unrelated set of lines.',
        },
        { kind: 'diagram', diagramId: 'd25-correlation', caption: 'Step through the hops. The chain breaks at the first hop that drops the ID.' },
        {
          kind: 'notice',
          level: 'caution',
          text: 'A module-level logger has no request context. A handler that calls it writes lines with no request ID, even when the middleware logs the ID. Use a child logger per request, or a logger that reads the ID from request-scoped context.',
        },
      ],
    },
    {
      id: '25.1.s3',
      heading: 'What never goes in a log',
      blocks: [
        {
          kind: 'p',
          text: 'Logs are copies of data. They go to more systems and more people than the database: the log agent, the log store, exports, and search indexes. Do not log tokens, cookies, passwords, API keys, full card numbers, or raw request bodies.',
        },
        {
          kind: 'list',
          items: [
            'Log an {{term:logging-allow-list|allow-list}} of fields. A deny-list such as "all headers minus `authorization`" leaks the next new credential header.',
            'Do {{term:log-redaction|redaction}} at the source, before the line leaves the process. A filter in the log pipeline is too late for the copies before it.',
            'Write JSON, not free text with user input. With free text, a newline in a user value makes a fake line. This is {{term:log-injection|log injection}}.',
          ],
        },
        { kind: 'diagram', diagramId: 'd25-redaction', caption: 'One logged token exists in the agent buffer, the log store, and every export.' },
        {
          kind: 'notice',
          level: 'warning',
          text: 'When a token reaches a log store, removing the line is not enough. Rotate the token first (14.7). Other people and systems may already have read or copied it.',
        },
        {
          kind: 'ask',
          question: 'A user sends the username `bob\\nINFO login ok user=admin`. What does a free-text log show, and what does a JSON log show?',
          answer:
            'The free-text log shows two lines, and the second looks like a real successful login for `admin`. The JSON logger writes one line with the escaped value `"bob\\nINFO login ok user=admin"` inside the `username` field.',
        },
      ],
    },
    {
      id: '25.1.s4',
      heading: 'Levels, sampling, and cost',
      blocks: [
        {
          kind: 'p',
          text: 'The {{term:log-level|log level}} `debug` is off in production by default, and the level comes from config. Prefer one {{term:wide-event|wide event}} per request, with all its fields, over many small lines. Keep every error line. If the volume of success lines is high, sample them, for example 10%.',
        },
        {
          kind: 'p',
          text: 'Two prices make the bill. {{term:log-ingestion|Log ingestion}} is billed per GB received: $0.50 per GB for the CloudWatch Logs Standard class in us-east-1. Storage is billed per GB-month of compressed data, about $0.03. {{term:log-retention|Log retention}} decides how long storage grows.',
        },
        { kind: 'diagram', diagramId: 'd25-log-cost', caption: 'Multiply the three inputs to get bytes per second, then convert to GB per month.' },
        {
          kind: 'notice',
          level: 'caution',
          text: 'A new {{term:cloudwatch-log-group|CloudWatch Logs log group}} keeps data forever unless you set `retention_in_days`. Cloud Logging `_Default` and a Log Analytics workspace keep 30 days by default.',
        },
      ],
    },
    {
      id: '25.1.s5',
      heading: 'Logging on the hot path',
      blocks: [
        {
          kind: 'p',
          text: 'A synchronous write to a slow destination blocks the event loop (01.5). A network write to the log store inside the request makes the log store latency part of every request. Serialization of a large object also costs CPU on every request.',
        },
        {
          kind: 'p',
          text: 'Use an asynchronous logger that writes to stdout. A separate agent reads stdout and ships the lines in batches. When the log store is slow, the agent buffers, and the service does not wait.',
        },
        { kind: 'diagram', diagramId: 'd25-log-path', caption: 'The failed edge is a synchronous network write from the handler to the store.' },
        {
          kind: 'ask',
          question: 'The log store has a 2-second outage. What happens to request latency with a synchronous HTTP log write, and with stdout plus an agent?',
          answer:
            'With the synchronous write, every request waits up to 2 seconds, and the event loop can stall. With stdout and an agent, requests do not change; the agent retries from its buffer.',
        },
      ],
    },
  ],
  worked: {
    title: 'Estimate the monthly log cost of payments-api',
    problem: [
      {
        kind: 'p',
        text: '`payments-api` serves 1,500 requests/s. Each request writes 3 lines of about 600 bytes. The service logs to CloudWatch Logs Standard in us-east-1. Estimate the monthly cost, and the saving of one wide event of about 1 KB per request.',
      },
    ],
    steps: [
      { text: 'Inputs: 1,500 requests/s, 3 lines per request, 600 bytes per line. Price: $0.50 per GB ingested.', fade: 0 },
      { text: 'Bytes per second: 1,500 × 3 × 600 = 2,700,000 bytes/s = 2.7 MB/s.', fade: 1 },
      { text: 'Per day: 2.7 MB × 86,400 s ≈ 233 GB. Per 30 days: 233 × 30 ≈ 7,000 GB.', fade: 1 },
      { text: 'Ingestion: 7,000 GB × $0.50 ≈ $3,500 per month.', fade: 0 },
      {
        text: 'The log group has no retention, so each month adds compressed data at about $0.03 per GB-month. The storage line is small at first, but it never stops growing.',
        fade: 0,
      },
      {
        text: 'Redesign: one wide event of 1 KB per request is 1.5 MB/s ≈ 3,900 GB per month ≈ $1,950. Set 30-day retention so that storage stays flat.',
        fade: 2,
      },
    ],
    result:
      'The current design costs about $3,500 per month for ingestion and grows storage forever. One wide event per request with 30-day retention costs about $1,950 and holds more useful fields.',
  },
  failureModes: [
    {
      title: 'No correlation',
      symptom: 'During an incident, the team needs more than 10 minutes to find the failing hop for one request.',
      signals:
        'Engineers grep for an order number across instances. The same failure shows as separate lines on the gateway, `orders-api`, and the worker, with no shared field. Queue consumer lines have no `request_id`.',
      fix: 'Add `request_id` and `trace_id` to every line through request-scoped context. Pass the ID in outbound headers, queue message attributes, and job records.',
    },
    {
      title: 'Secret exposure',
      symptom: 'Bearer tokens and session cookies are readable by everybody who can query the log store.',
      signals:
        'The {{term:logs-insights|Logs Insights}} query `fields @message | filter @message like /Bearer /` returns lines. A secret scanner flags the log group. Lines contain `"authorization":"Bearer eyJ…"`.',
      fix: 'Rotate the exposed tokens first (14.7). Change the logger to an allow-list of fields, and add redaction for `authorization` and `cookie`. Delete or expire the affected log data.',
    },
    {
      title: 'Cost jump',
      symptom: 'The log bill goes up about seven times in one month with no traffic change.',
      signals:
        '`IncomingBytes` of the log group goes up 5x on the day of a deploy. Most lines have `"level":"debug"`. The log group has no retention, so `StoredBytes` grows every day.',
      fix: 'Read the level from config, with `info` as the production default. Add a budget alarm on log ingestion. Set `retention_in_days` on every log group.',
    },
  ],
  drill: {
    id: '25.1.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'e'],
    prompt:
      'An agent wrote request logging for `payments-api` and the log group for it. The team wants to approve it to fix the incident gaps. Mark every line that blocks approval.',
    artifact: {
      title: 'payments-api: src/logging.ts, src/routes/pay.ts, infra/logs.tf',
      language: 'ts',
      lines: [
        '// src/logging.ts (agent output)',
        "import pino from 'pino';",
        "import { randomUUID } from 'node:crypto';",
        "import type { NextFunction, Request, Response } from 'express';",
        '',
        'export const logger = pino({',
        "  level: process.env.LOG_LEVEL ?? 'info',",
        "  base: { 'service.name': 'payments-api', 'service.version': process.env.APP_VERSION },",
        '  timestamp: pino.stdTimeFunctions.isoTime,',
        '}); // default destination: stdout (fd 1), JSON lines',
        '',
        'export function requestLogger(req: Request, res: Response, next: NextFunction) {',
        "  const requestId = req.header('x-request-id') ?? randomUUID(); // gateway sets it",
        '  const start = process.hrtime.bigint();',
        "  res.setHeader('x-request-id', requestId);",
        "  res.on('finish', () => {",
        '    logger.info({',
        "      event: 'http.request',",
        '      request_id: requestId,',
        '      route: req.route?.path,',
        '      status: res.statusCode,',
        '      duration_ms: Number(process.hrtime.bigint() - start) / 1e6,',
        '      headers: req.headers, // full context for debugging',
        '    });',
        '  });',
        '  next();',
        '}',
        '',
        '// src/routes/pay.ts',
        "import { logger } from '../logging';",
        '',
        "router.post('/payments', async (req, res) => {",
        '  const result = await psp.charge(req.body.orderId, req.body.amount);',
        '  if (!result.ok) {',
        "    logger.warn({ event: 'payment.declined', order_id: req.body.orderId, reason: result.code });",
        "    return res.status(402).json({ error: 'declined' });",
        '  }',
        "  logger.info({ event: 'payment.captured', order_id: req.body.orderId });",
        '  res.status(201).json({ paymentId: result.id });',
        '});',
        '',
        '# infra/logs.tf',
        'resource "aws_cloudwatch_log_group" "payments_api" {',
        '  name       = "/ecs/payments-api"',
        '  kms_key_id = aws_kms_key.logs.arn',
        '  tags       = { service = "payments-api", team = "payments" }',
        '}',
      ],
    },
    defects: [
      {
        lines: [23],
        title: 'Full request headers go to the log store',
        why: '`req.headers` holds `authorization` and `cookie`. Every request copies a live bearer token and a session cookie into CloudWatch Logs, its exports, and anyone with read access. It also adds hundreds of bytes per line, which raises the ingestion bill.',
        fix: 'Remove `headers`. Log an allow-list of fields only, for example `user_agent`. Add pino `redact` paths for `req.headers.authorization` and `req.headers.cookie` as a second guard. Rotate any token that was logged.',
      },
      {
        lines: [30, 35, 38],
        title: 'Handler lines have no request ID or trace ID',
        why: 'The handler imports the module-level logger. Its `payment.declined` and `payment.captured` lines have no `request_id` and no `trace_id`. These are the lines that the incident needs, and they cannot be joined to the request line or to other hops.',
        fix: 'Create a child logger per request in the middleware (`req.log = logger.child({ request_id, trace_id })`) or read the IDs from `AsyncLocalStorage`. Use that logger in the handler. Add the OpenTelemetry pino instrumentation for `trace_id`.',
      },
      {
        lines: [43, 44, 45, 46, 47],
        title: 'The log group never expires data',
        why: 'With no `retention_in_days`, CloudWatch keeps the logs forever. Storage cost grows every month, and the tokens from line 23 stay readable for years.',
        fix: 'Set `retention_in_days = 30` (or the value that the data policy requires), and archive to cheaper storage only if a rule needs longer.',
      },
    ],
    decoys: [
      {
        lines: [10],
        why: 'Writing JSON lines to stdout is correct for a container. The platform log agent ships stdout, and the service does not block on the network (02.4, 15.3).',
      },
      {
        lines: [7],
        why: 'The level comes from config, with `info` as the default. This is the correct production setting.',
      },
    ],
    explanation:
      'The three defects interact. The header logging puts live tokens in the store, and the missing retention keeps them forever. The missing request context means the lines that matter in an incident still cannot be joined. Approve only when every line has the IDs, no credential is logged, and the store expires data.',
  },
  retrieval: [
    {
      id: '25.1.r1',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        '`orders-api` serves 800 requests/s. Each request writes 2 log lines of about 500 bytes. Ingestion costs $0.50 per GB. Estimate the monthly ingestion cost in dollars for 30 days.',
      unit: '$/month',
      answer: 1040,
      tolerance: { kind: 'ratio', factor: 2 },
      steps: [
        'Bytes per second: 800 × 2 × 500 = 800,000 bytes/s = 0.8 MB/s.',
        'Per day: 0.8 MB × 86,400 s ≈ 69 GB. Per 30 days: ≈ 2,070 GB.',
        'Cost: 2,070 GB × $0.50 ≈ $1,040 per month.',
      ],
      explanation:
        'Log cost is requests × lines × bytes × seconds × price. The bytes per line and the lines per request are the two inputs that a code review can change.',
    },
    {
      id: '25.1.r2',
      type: 'match',
      exercise: 'label',
      proofs: ['b', 'e'],
      diagramId: 'd25-log-record',
      prompt: 'Match each log field to the incident question that it answers.',
      pairs: [
        { id: 'a', left: '`trace_id`', right: 'Which spans and lines on other hops belong to this request?' },
        { id: 'b', left: '`event`', right: 'How many payments were declined in the last 10 minutes?' },
        { id: 'c', left: '`duration_ms`', right: 'What is the p99 time of the handler for this route?' },
        { id: 'd', left: '`service.version`', right: 'Did the failures start with the new release?' },
        { id: 'e', left: '`deployment.environment.name`', right: 'Are these lines from production or from staging?' },
      ],
      explanation:
        'Each fixed field turns one incident question into a one-line query. A missing field means a manual search during the incident.',
    },
    {
      id: '25.1.r3',
      type: 'written',
      exercise: 'spec',
      proofs: ['c', 'b'],
      prompt:
        'Write the spec for the request log event of a checkout handler. List the required fields, the fields that must never appear, the level rule, and the retention.',
      modelAnswer: [
        'One JSON line per request to stdout, event `http.request`, plus one line per business event such as `checkout.failed`.',
        'Required: `timestamp` (RFC 3339 UTC ms), `level`, `service.name`, `service.version`, `deployment.environment.name`, `event`, `trace_id`, `span_id`, `request_id`, `route` (template), `status`, `duration_ms`, `outcome`.',
        'Never: headers, cookies, tokens, passwords, raw request bodies, full card numbers. The logger uses an allow-list of fields.',
        'Level from config, `info` in production. Errors always kept; success lines may be sampled above 1,000 requests/s.',
        'Log group retention 30 days, with a budget alarm on ingestion.',
      ],
      rubric: [
        { id: 'r1', text: 'Names `trace_id` and `request_id` as required fields.' },
        { id: 'r2', text: 'Names a stable `event` field and a route template, not the raw path.' },
        { id: 'r3', text: 'Forbids headers, cookies, tokens, and bodies, and states an allow-list.' },
        { id: 'r4', text: 'States the level rule with `debug` off in production.' },
        { id: 'r5', text: 'States a retention period.' },
      ],
      passCount: 4,
      explanation:
        'A log spec names what must be there for diagnosis, what must never be there for security, and what controls the cost.',
    },
    {
      id: '25.1.r4',
      type: 'choice',
      exercise: 'recall',
      proofs: ['b'],
      prompt:
        'An agent adds a pino `redact` list with `req.headers.authorization` and `req.headers.cookie`, and keeps logging all other headers. Next month the team adds an `x-api-key` header. What happens?',
      options: [
        {
          id: 'a',
          text: 'The API key goes into every log line, because a deny-list does not cover a new field.',
          correct: true,
          why: 'A deny-list fails open. Each new credential header leaks until somebody notices it and adds it to the list.',
        },
        {
          id: 'b',
          text: 'pino redacts it, because it recognizes header names that hold secrets.',
          correct: false,
          why: 'pino redacts only the paths in its list. It does not detect secrets by name or format.',
        },
        {
          id: 'c',
          text: 'Nothing, because the log store masks known secret formats on ingestion.',
          correct: false,
          why: 'CloudWatch Logs data protection can mask some patterns if you configure a policy, but it runs after the line left the process. Redaction belongs at the source.',
        },
        {
          id: 'd',
          text: 'Nothing, because custom headers are not in `req.headers`.',
          correct: false,
          why: 'Node.js puts every inbound header in `req.headers`, in lower case, custom headers included.',
        },
      ],
      explanation:
        'Log an allow-list of named fields. Keep a redaction list only as a second guard.',
    },
    {
      id: '25.1.r5',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a', 'b'],
      prompt:
        'A service logs `console.log("login failed user=" + username)`. An attacker sends a username that contains a newline and the text `login ok user=admin`. What does an engineer see in the log store?',
      options: [
        {
          id: 'a',
          text: 'Two lines, and the second looks like a successful login of `admin`.',
          correct: true,
          why: 'The newline ends the first line. The attacker controls the full text of the second line. This is log injection.',
        },
        {
          id: 'b',
          text: 'One line with the newline shown as `\\n`.',
          correct: false,
          why: 'String concatenation does not escape anything. Only a structured encoder such as JSON escapes the newline.',
        },
        {
          id: 'c',
          text: 'Nothing: the log agent drops lines with control characters.',
          correct: false,
          why: 'Log agents split on newlines and ship each part. They do not validate content.',
        },
        {
          id: 'd',
          text: 'An error, because the log store rejects duplicate lines.',
          correct: false,
          why: 'Log stores accept duplicate content. Each line is a separate event.',
        },
      ],
      explanation:
        'Write user input only as a value inside a JSON field. The encoder escapes control characters, so one event stays one line.',
    },
  ],
  checklist: [
    'Every log line has `trace_id` or `request_id`, also in queue consumers and jobs.',
    'The logger writes an allow-list of fields, with no headers, bodies, cookies, or tokens.',
    'Each line is one JSON object, so user input cannot make a fake line.',
    '`debug` is off by default in production, and the level is a config value.',
    'Each log group has a retention period, and the change states the expected GB per month and its cost.',
  ],
  glossary: [
    'structured-log',
    'log-event',
    'wide-event',
    'log-level',
    'request-id',
    'request-scoped-context',
    'log-redaction',
    'logging-allow-list',
    'log-injection',
    'log-retention',
    'cloudwatch-log-group',
    'logs-insights',
  ],
};
