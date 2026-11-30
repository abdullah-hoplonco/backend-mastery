import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'trace',
    term: 'Trace',
    definition:
      'The record of one request through all hops, as a tree of spans with one shared trace ID. It shows where the time of that request went.',
    aws: 'AWS X-Ray',
    gcp: 'Cloud Trace',
    azure: 'Azure Monitor Application Insights',
  },
  {
    id: 'span',
    term: 'Span',
    definition:
      'One timed operation inside a trace, such as a server handler, a database query, or an outbound call. It has a start time, a duration, a parent, and attributes.',
  },
  {
    id: 'red-method',
    term: 'RED method',
    definition: 'A set of three metrics for each service or hop: the rate of requests, the rate of errors, and the duration as a histogram.',
  },
  {
    id: 'self-time',
    term: 'Self time',
    definition:
      'The duration of a span minus the time covered by its child spans. A large self time means work or waiting that no child span explains.',
  },
  {
    id: 'head-sampling',
    term: 'Head sampling',
    definition:
      'A sampling decision made when the trace starts, before anybody knows if the request will be slow or fail. The decision travels in the trace flags.',
  },
  {
    id: 'tail-sampling',
    term: 'Tail sampling',
    definition:
      'A sampling decision made after all spans of a trace have arrived. It can keep every slow or failed trace and only a small share of the rest.',
  },
  {
    id: 'mitigation',
    term: 'Mitigation',
    definition:
      'An action that stops or decreases the user impact of an incident fast, before anybody fixes the cause. Examples: roll back a release, fail over, turn off a feature flag, or shed load.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd05-signal-sources',
    title: 'Where each hop records its time',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'alb', kind: 'balancer', label: 'ALB', sub: 'access log', col: 0, row: 0 },
      { id: 'gw', kind: 'balancer', label: 'Envoy gateway', sub: 'access log', col: 1, row: 0 },
      { id: 'co', kind: 'service', label: 'checkout', sub: 'span + log', col: 2, row: 0 },
      { id: 'idp', kind: 'external', label: 'IdP JWKS', sub: 'signing keys', col: 3, row: 0 },
      { id: 'col', kind: 'process', label: 'OTel Collector', sub: 'tail sampling', col: 1, row: 1 },
      { id: 'pg', kind: 'datastore', label: 'PostgreSQL', sub: 'via service span', col: 2, row: 1 },
    ],
    edges: [
      { id: 'a1', from: 'alb', to: 'gw', kind: 'sync', label: 'target time' },
      { id: 'a2', from: 'gw', to: 'co', kind: 'sync', label: 'upstream time' },
      { id: 'a3', from: 'co', to: 'idp', kind: 'sync', label: 'GET jwks' },
      { id: 'a4', from: 'co', to: 'pg', kind: 'sync', label: 'SQL' },
      { id: 'x1', from: 'co', to: 'col', kind: 'async', label: 'spans' },
      { id: 'x2', from: 'gw', to: 'col', kind: 'async', label: 'spans' },
    ],
    steps: [
      {
        caption: 'The ALB log has `target_processing_time`. It is the time from sending to the gateway until response headers come back.',
        active: ['alb', 'gw', 'a1'],
        packet: 'a1',
      },
      {
        caption: 'The Envoy log has the total duration and the upstream service time. The difference is the time inside the gateway.',
        active: ['gw', 'co', 'a2'],
        packet: 'a2',
      },
      {
        caption: 'The service log has `duration_ms` from its own timer. The timer starts where the code starts it, which can be after some middleware.',
        active: ['co'],
      },
      {
        caption: 'Client spans show the calls out of the service, such as the key fetch from the identity provider and the SQL query.',
        active: ['co', 'idp', 'pg', 'a3', 'a4'],
        packet: 'a3',
      },
      {
        caption: 'Each service sends its spans to the collector. The collector joins them by trace ID and keeps the slow and failed traces.',
        active: ['col', 'co', 'gw', 'x1', 'x2'],
        packet: 'x1',
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '05.6',
  title: 'Read a request through logs, metrics, and a trace',
  minutes: 25,
  objectives: [
    'Find the slow hop from a trace and a p99 histogram, then select a mitigation before a root-cause action in a worked drill.',
    'Calculate the time between two hops from their log fields.',
    'Find instrumentation that makes a trace show wrong timings.',
  ],
  pretest: [
    {
      id: '05.6.p1',
      type: 'choice',
      exercise: 'predict',
      prompt: 'A trace has a root span of 2,300 ms. Its only child span lasts 300 ms. What does the other 2,000 ms mean?',
      options: [
        {
          id: 'a',
          text: 'Time inside the root span that no instrumented child explains: own work, waits, or calls without spans.',
          correct: true,
          why: 'This is the self time of the root span. You must find what ran in that time, for example with a profile or a manual span.',
        },
        {
          id: 'b',
          text: 'Network time between the services.',
          correct: false,
          why: 'Network time to a child call is inside the child client span. A gap of 2 s is not normal network time inside a region.',
        },
        {
          id: 'c',
          text: 'The trace is broken and the numbers are not reliable.',
          correct: false,
          why: 'A broken trace usually misses spans, but the durations of the existing spans are still measured correctly. Do not discard the evidence.',
        },
        {
          id: 'd',
          text: 'Time that the tracing library itself used.',
          correct: false,
          why: 'Span overhead is microseconds per span. It cannot explain 2 s.',
        },
      ],
      explanation: 'A gap or a large self time is a signal, not noise. It tells you where to add instrumentation.',
    },
    {
      id: '05.6.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'An Envoy access log shows an upstream service time of 2,290 ms for a request. The service log for the same trace ID says `duration_ms=318`. Where is the other 1,972 ms?',
      options: [
        {
          id: 'a',
          text: 'Between Envoy sending the request and the start of the service timer, or after the timer stopped.',
          correct: true,
          why: 'Envoy measures from its side. The service measures only the part that its timer covers. The difference is network, queueing, or code outside the timer.',
        },
        {
          id: 'b',
          text: 'Inside the Envoy filters.',
          correct: false,
          why: 'The upstream service time starts when Envoy sends the request upstream. Filter time is in the total duration, not in the upstream time.',
        },
        {
          id: 'c',
          text: 'In the database.',
          correct: false,
          why: 'Database calls from the handler are inside the service timer, which shows only 318 ms.',
        },
        {
          id: 'd',
          text: 'Nowhere: the two clocks differ, so the numbers cannot be compared.',
          correct: false,
          why: 'Both values are durations measured on one host each. Clock offset between hosts does not change a duration.',
        },
      ],
      explanation:
        'Two log lines from adjacent hops bracket the time between them. Compare what the caller waited with what the callee measured.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'At 14:00 the p99 latency of `POST /api/checkout` rises from 450 ms to 2.3 s. The error rate does not change. CPU on the checkout pods is 35%, the same as yesterday. A checkout release finished its rollout at 13:59.',
    },
    {
      kind: 'p',
      text: 'Three teams say that the cause is not in their part. You have the metrics, the access logs of the ALB and the gateway, and the traces. You must find the hop with evidence, and stop the user impact before anybody fixes the cause.',
    },
  ],
  segments: [
    {
      id: '05.6.s1',
      heading: 'Three signals, three questions',
      blocks: [
        {
          kind: 'p',
          text: 'Metrics show that something changed, when, and at which hop. Logs show what one hop saw for one request. A {{term:trace}} shows the path of one request through all hops, as a tree of {{term:span|spans}}.',
        },
        {
          kind: 'table',
          head: ['Signal', 'Answers', 'Limits'],
          rows: [
            ['Metrics per hop: rate, errors, duration', 'Which hop changed, when, and how much', 'Low cost, but no detail for one request'],
            ['Access logs per hop', 'What one hop saw for one request', 'Volume grows with traffic; needs a shared ID to join hops'],
            ['Traces', 'Where the time of one request goes', 'Usually sampled; needs propagation at every hop'],
          ],
        },
        {
          kind: 'p',
          text: 'Use them in this order. First, the {{term:red-method|RED}} metrics of each hop find the time window and the hop. Then a trace finds the step inside the hop. Last, the access logs confirm the details for single requests.',
        },
      ],
    },
    {
      id: '05.6.s2',
      heading: 'Where each hop records its time',
      blocks: [
        {
          kind: 'p',
          text: 'Each hop measures a different interval. The {{term:trace-context|trace context}} header gives all of them one trace ID, so you can join them. A hop must also follow the sampling flag of its caller, or the trace keeps some spans and loses others.',
        },
        { kind: 'diagram', diagramId: 'd05-signal-sources', caption: 'Step through the hops and the time that each one records.' },
        {
          kind: 'notice',
          level: 'caution',
          text: 'A service timer measures only the code between its start and its end. Middleware that runs before the timer, such as authentication or body parsing, is not in `duration_ms`. Start the request timer in the first middleware.',
        },
      ],
    },
    {
      id: '05.6.s3',
      heading: 'Read a trace: gaps and self time',
      blocks: [
        {
          kind: 'p',
          text: 'A span has a start time and a duration. The {{term:self-time|self time}} of a span is its duration minus the time that its children cover. A large self time, or a gap between children, is time that no instrumented call explains.',
        },
        {
          kind: 'trace',
          title: 'GET /api/orders/42 with a gap',
          spans: [
            { name: 'GET /api/orders/42', service: 'orders', start: 0, duration: 1200, depth: 0 },
            { name: 'pg.query SELECT orders', service: 'orders', start: 5, duration: 40, depth: 1 },
            { name: 'POST /v1/recommendations', service: 'orders', start: 900, duration: 280, depth: 1 },
          ],
        },
        {
          kind: 'ask',
          question: 'Between 45 ms and 900 ms no child span runs. Where can 855 ms go?',
          answer:
            'There are three usual candidates. CPU work in the handler can block the event loop. The code can wait for a lock or a semaphore, or call a client with no instrumentation. Check the event-loop lag metric for the same minute. Then add a manual span around the suspect code.',
        },
      ],
    },
    {
      id: '05.6.s4',
      heading: 'Two log lines give the time between hops',
      blocks: [
        {
          kind: 'p',
          text: 'A proxy log has a total duration and the time it waited for the next hop. The difference is the time that the proxy itself added. Compare the wait of the proxy with the duration that the next hop measured to find time lost between them.',
        },
        {
          kind: 'table',
          head: ['Log', 'Field', 'Meaning'],
          rows: [
            ['ALB', '`request_processing_time`', 'Request received → request sent to the target (seconds)'],
            ['ALB', '`target_processing_time`', 'Request sent to the target → target starts the response headers (seconds)'],
            ['ALB', '`response_processing_time`', 'Response headers received → response starts to the client (seconds)'],
            ['Envoy', '`%DURATION%`', 'Total time of the request at Envoy (ms)'],
            ['Envoy', '`%RESP(X-ENVOY-UPSTREAM-SERVICE-TIME)%`', 'Time the upstream took, network included (ms)'],
            ['Service', '`duration_ms`', 'Time between the start and the end of the service timer'],
          ],
        },
        {
          kind: 'ask',
          question: 'The Envoy upstream time is 2,290 ms and the service log says 318 ms. Name three places where the other 1,972 ms can be.',
          answer:
            'The network between Envoy and the pod, which is under 1 ms in one zone. A queue in the service before the handler, such as a blocked event loop. Code that runs before the service starts its timer, such as middleware.',
        },
      ],
    },
    {
      id: '05.6.s5',
      heading: 'Percentiles and histograms per hop',
      blocks: [
        {
          kind: 'p',
          text: 'Averages hide the slow requests, so compare the p99 of each hop for the same time window. The hop whose p99 rises by about the same amount as the total p99 is the hop to examine.',
        },
        {
          kind: 'metric',
          chart: {
            title: 'p99 latency per hop, POST /api/checkout',
            unit: 'ms',
            x: ['13:50', '13:55', '14:00', '14:05', '14:10'],
            series: [
              { label: 'ALB target time', points: [450, 455, 2280, 2300, 2310] },
              { label: 'Envoy upstream time', points: [440, 445, 2270, 2290, 2300] },
              { label: 'checkout duration_ms', points: [300, 305, 310, 315, 318] },
              { label: 'payments call', points: [250, 255, 260, 255, 258] },
            ],
          },
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'Do not add or subtract percentiles of different hops. The p99 requests at one hop are not the same requests as the p99 at another hop. Use the comparison to find the hop, then use traces of slow requests for exact numbers.',
        },
        {
          kind: 'p',
          text: 'A p99 line shows that the {{term:tail-latency|tail}} moved. A {{term:latency-histogram|latency histogram}} shows the shape of the change: it counts requests per latency bucket, as lesson 01.7 teaches. Compare the histogram before and after the change.',
        },
        {
          kind: 'list',
          items: [
            'The whole distribution moves right by the same amount: every request pays a new fixed cost. An example is a call in a middleware.',
            'A second peak appears and the first peak stays: only a subset is slow, such as one pod, one tenant, or a cache miss.',
          ],
        },
        {
          kind: 'metric',
          chart: {
            title: 'Latency histogram, checkout service span, 10-minute windows',
            unit: 'requests',
            x: ['0–250 ms', '250–500 ms', '0.5–1 s', '1–2 s', '2–2.5 s', '2.5–4 s'],
            series: [
              { label: '13:50–14:00', points: [5300, 4610, 80, 10, 0, 0] },
              { label: '14:00–14:10', points: [0, 0, 10, 2600, 7330, 60] },
            ],
          },
        },
        {
          kind: 'ask',
          question: 'The whole histogram moved right by about 2 s. Which causes does this rule out?',
          answer:
            'It rules out a subset cause, such as one bad pod, one slow tenant, or a cache miss on some keys. Every request pays the cost. Look for a step that every request runs, such as the auth middleware or a gateway filter.',
        },
      ],
    },
  ],
  worked: {
    title: 'Find the hop that adds 2 seconds to checkout',
    problem: [
      {
        kind: 'p',
        text: 'You have one slow checkout request from the scenario window. Use the two log lines and the trace to find the hop and the cause. Then select the first action. Release 1.43 of `checkout` changed the auth middleware to a new JWT library.',
      },
      {
        kind: 'artifact',
        artifact: {
          title: 'Envoy access log (default format + %TRACE_ID%) and checkout log',
          language: 'log',
          lines: [
            '[2026-11-30T14:07:31.402Z] "POST /api/checkout HTTP/2" 201 - 812 1430 2295 2290 "198.51.100.24" "okhttp/4.12.0" "7c1e0b2a-5d94-4f3e-8a61-2b9d0c4e7f15" "api.shop.example" "10.42.7.31:8080" 4bf92f3577b34da6a3ce929d0e0e4736',
            '{"level":"info","time":"2026-11-30T14:07:33.697Z","msg":"request done","route":"POST /api/checkout","status":201,"duration_ms":318,"trace_id":"4bf92f3577b34da6a3ce929d0e0e4736"}',
          ],
        },
      },
      {
        kind: 'trace',
        title: 'POST /api/checkout, trace 4bf92f35…',
        spans: [
          { name: 'POST /api/checkout', service: 'gateway', start: 0, duration: 2295, depth: 0 },
          { name: 'POST /api/checkout', service: 'checkout', start: 3, duration: 2288, depth: 1 },
          { name: 'GET /.well-known/jwks.json', service: 'checkout', start: 4, duration: 1955, depth: 2 },
          { name: 'pg.query SELECT carts', service: 'checkout', start: 1962, duration: 7, depth: 2 },
          { name: 'POST /v1/charges', service: 'checkout', start: 1972, duration: 280, depth: 2 },
          { name: 'POST /v1/charges', service: 'payments', start: 1975, duration: 272, depth: 3 },
        ],
      },
    ],
    steps: [
      {
        text: 'Envoy line: the duration is 2,295 ms and the upstream time is 2,290 ms. The gateway adds 5 ms, so the time is below the gateway.',
        fade: 0,
      },
      {
        text: 'Service line: `duration_ms=318`. The handler timer saw 318 ms, so 2,290 − 318 = 1,972 ms is outside the timer: the network, a queue, or code before the timer.',
        fade: 1,
      },
      {
        text: 'Trace: the checkout server span lasts 2,288 ms. Its first child, `GET /.well-known/jwks.json`, lasts 1,955 ms and starts at once.',
        fade: 2,
      },
      {
        text: 'Conclusion: release 1.43 makes a new key client inside the middleware, so each request fetches the signing keys. The identity provider throttles this load. The log timer starts after the middleware, so the log hides the time.',
        fade: 2,
      },
      {
        text: '{{term:mitigation|Mitigation}} first: roll back `checkout` to 1.42, which cached the keys. A rollback takes minutes and needs no code change. Confirm that the p99 returns to about 450 ms.',
        fade: 1,
      },
      {
        text: 'Root-cause action after the impact stops: create the key client once at startup, and add a test that counts key fetches. Start the request timer in the first middleware.',
        fade: 0,
      },
    ],
    result:
      'The hop is the checkout service, in its auth middleware. The proof is the Envoy upstream time, the shorter service timer, and the key-fetch span. The rollback stops the impact; the code fix follows.',
  },
  failureModes: [
    {
      title: 'Broken traces',
      symptom: 'Traces show the gateway span with no children. The checkout spans appear in separate traces with their own root.',
      signals:
        'The number of spans per trace drops after a deploy. Service root spans have no parent span ID. A proxy or an HTTP client between the hops does not forward `traceparent`, or a service ignores the sampling flag.',
      fix: 'Forward `traceparent` and `tracestate` at every hop. Use a parent-based sampler in every service. Add a test that sends a request through each proxy and checks the trace.',
    },
    {
      title: 'Sampling hides the slow requests',
      symptom: 'The p99 graph shows 2 s, but the team finds almost no stored trace slower than 600 ms.',
      signals:
        '{{term:head-sampling|Head sampling}} keeps 1% of traces, chosen at the start of each trace. Slow requests are 0.5% of traffic, so only a few slow traces are stored.',
      fix: 'Use {{term:tail-sampling|tail sampling}} in the OpenTelemetry Collector. Keep all traces with errors or with a duration above a threshold, and a small share of the rest.',
    },
    {
      title: 'The team fixes the cause while the impact continues',
      symptom: 'The p99 stays at 2.3 s for 70 minutes. Three engineers read the new auth code, and nobody rolls back.',
      signals:
        'The incident timeline shows the alert at 14:02 and the code fix at 15:12. The deploy marker at 13:59 is on the latency dashboard. No entry in the timeline says "mitigation".',
      fix: 'Ask first: which fast, reversible action stops the impact? Roll back, fail over, turn off a flag, or shed load. Start the root-cause work after the impact stops.',
    },
  ],
  drill: {
    id: '05.6.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'e'],
    prompt: 'An agent added tracing to the `checkout` service. Mark the lines that make the traces wrong or incomplete.',
    artifact: {
      title: 'checkout/telemetry.ts and checkout/handler.ts',
      language: 'ts',
      lines: [
        '// checkout/telemetry.ts (agent output). The gateway samples 10% of traces and sends traceparent.',
        "import { NodeSDK } from '@opentelemetry/sdk-node';",
        "import { TraceIdRatioBasedSampler } from '@opentelemetry/sdk-trace-base';",
        "import { getNodeAutoInstrumentations } from '@opentelemetry/auto-instrumentations-node';",
        "import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-http';",
        '',
        'export const sdk = new NodeSDK({',
        "  serviceName: 'checkout',",
        "  traceExporter: new OTLPTraceExporter({ url: 'http://otel-collector:4318/v1/traces' }),",
        '  sampler: new TraceIdRatioBasedSampler(0.05), // keep 5% to control cost',
        '  instrumentations: [getNodeAutoInstrumentations()],',
        '});',
        'sdk.start();',
        '',
        '// checkout/handler.ts',
        "import type { Request, Response } from 'express';",
        "import { trace } from '@opentelemetry/api';",
        "import { inventory, payments } from './clients';",
        "import { logger } from './logger'; // pino; the pino instrumentation adds trace IDs",
        '',
        "const tracer = trace.getTracer('checkout');",
        '',
        'export async function checkout(req: Request, res: Response) {',
        "  const span = tracer.startSpan('reserve-stock');",
        '  const reservation = inventory.reserve(req.body.items);',
        '  span.end();',
        '  await reservation;',
        '  const payment = await payments.charge(req.body.payment);',
        "  logger.info({ msg: 'checkout done', order_id: payment.orderId });",
        '  res.status(201).json({ orderId: payment.orderId });',
        '}',
      ],
    },
    defects: [
      {
        lines: [10],
        title: 'The sampler ignores the decision of the caller',
        why: 'A plain ratio sampler makes its own decision and ignores the sampled flag in `traceparent`. The gateway keeps 10% and checkout keeps 5%, so many stored traces miss the checkout spans or their root.',
        fix: 'Use `new ParentBasedSampler({ root: new TraceIdRatioBasedSampler(0.05) })`. Then checkout follows the caller, and the ratio applies only to traces that start here.',
      },
      {
        lines: [24, 25, 26],
        title: 'The span ends before the work ends',
        why: 'The span ends right after the call starts, so it shows about 0 ms. The stock reservation then appears as unexplained self time. The span is also not active, so the inventory client span is not its child.',
        fix: "Use `tracer.startActiveSpan('reserve-stock', async (span) => { try { await inventory.reserve(...) } finally { span.end() } })`.",
      },
    ],
    decoys: [
      {
        lines: [9],
        why: 'Port 4318 with the path `/v1/traces` is the correct OTLP over HTTP endpoint of the collector.',
      },
      {
        lines: [29],
        why: 'The pino instrumentation in the auto-instrumentations adds `trace_id` and `span_id` to each log record inside an active span. The log line joins the trace.',
      },
    ],
    explanation:
      'Both defects produce traces that look normal but show wrong data. One loses spans across hops. The other moves time from a named span into an unexplained gap. Review instrumentation as carefully as business code, because incidents depend on it.',
  },
  retrieval: [
    {
      id: '05.6.r1',
      type: 'drill',
      exercise: 'drill',
      proofs: ['e', 'a'],
      prompt:
        'Incident drill. The p99 latency of `POST /api/orders` rises from 310 ms to 2.1 s at 10:10. The error rate is flat. Find the hop and decide the first action.',
      steps: [
        {
          id: 's1',
          situation: [
            {
              kind: 'metric',
              chart: {
                title: 'p99 latency per hop, POST /api/orders',
                unit: 'ms',
                x: ['10:00', '10:05', '10:10', '10:15', '10:20'],
                series: [
                  { label: 'ALB target time', points: [310, 320, 2100, 2110, 2105] },
                  { label: 'Envoy upstream time', points: [300, 305, 298, 302, 299] },
                  { label: 'orders duration_ms', points: [280, 284, 279, 281, 280] },
                ],
              },
            },
            { kind: 'p', text: 'Hint: find the pair of adjacent hops where the gap between the two lines grew.' },
          ],
          prompt: 'Which hop added the latency?',
          options: [
            {
              id: 'a',
              text: 'The gateway itself: the ALB waits 2.1 s, but the time upstream of the gateway is unchanged.',
              correct: true,
              why: 'The ALB target time includes everything from the gateway inward. Only the part above the Envoy upstream time grew, and that part is inside the gateway.',
            },
            {
              id: 'b',
              text: 'The orders service.',
              correct: false,
              why: 'Both the Envoy upstream time and the service timer are flat. The service is as fast as before.',
            },
            {
              id: 'c',
              text: 'The ALB.',
              correct: false,
              why: 'The ALB target time is the wait for its target, the gateway. The ALB own processing time is not in this graph and is normally under 1 ms.',
            },
            {
              id: 'd',
              text: 'The network between the ALB and the gateway.',
              correct: false,
              why: 'Network time in one region is about a millisecond. A step of 1.8 s with no packet loss signals is not a network effect.',
            },
          ],
        },
        {
          id: 's2',
          situation: [
            {
              kind: 'artifact',
              artifact: {
                title: 'Envoy access log, 10:12',
                language: 'log',
                lines: [
                  '[2026-11-30T10:12:44.018Z] "POST /api/orders HTTP/2" 201 - 640 512 2104 298 "198.51.100.77" "okhttp/4.12.0" "c2a9e1f4-6b3d-4a7e-9f10-3d5b8c7e2a61" "api.shop.example" "10.42.5.18:8080"',
                ],
              },
            },
            {
              kind: 'trace',
              title: 'Gateway spans, same request',
              spans: [
                { name: 'ingress POST /api/orders', service: 'gateway', start: 0, duration: 2104, depth: 0 },
                { name: 'RateLimitService.ShouldRateLimit', service: 'gateway', start: 1, duration: 1792, depth: 1 },
                { name: 'router orders egress', service: 'gateway', start: 1796, duration: 298, depth: 1 },
              ],
            },
            {
              kind: 'artifact',
              artifact: {
                title: 'gateway/envoy.yaml (excerpt)',
                language: 'yaml',
                lines: [
                  'http_filters:',
                  '  - name: envoy.filters.http.ratelimit',
                  '    typed_config:',
                  '      "@type": type.googleapis.com/envoy.extensions.filters.http.ratelimit.v3.RateLimit',
                  '      domain: public-api',
                  '      timeout: 5s',
                  '      failure_mode_deny: false',
                  '      rate_limit_service:',
                  '        transport_api_version: V3',
                  '        grpc_service:',
                  '          envoy_grpc: { cluster_name: ratelimit }',
                ],
              },
            },
            { kind: 'p', text: 'Hint: compare the child spans of the gateway with the 298 ms that the upstream took.' },
          ],
          prompt: 'Which part of the gateway adds the time?',
          options: [
            {
              id: 'a',
              text: 'The call to the rate-limit service. It takes 1.8 s, and the 5 s filter timeout lets it hold every request.',
              correct: true,
              why: 'The span covers 1,792 ms of the 2,104 ms total. The upstream part is the normal 298 ms.',
            },
            {
              id: 'b',
              text: 'The router and the upstream call.',
              correct: false,
              why: 'The router span is 298 ms, the same as the upstream time before the incident.',
            },
            {
              id: 'c',
              text: 'The TLS handshake with the client.',
              correct: false,
              why: 'The handshake happens before the request starts, and the trace shows the time in a named span.',
            },
            {
              id: 'd',
              text: 'Writing the access log.',
              correct: false,
              why: 'Envoy writes access logs after the request completes and off the request path. It does not add seconds.',
            },
          ],
        },
        {
          id: 's3',
          situation: [
            {
              kind: 'metric',
              chart: {
                title: 'Redis CPU, rate-limit store',
                unit: '%',
                x: ['10:00', '10:05', '10:10', '10:15', '10:20'],
                series: [{ label: 'CPU', points: [41, 44, 100, 100, 100] }],
                threshold: { value: 90, label: 'alert' },
              },
            },
            { kind: 'p', text: 'Hint: select the fast action that stops the user impact. The Redis fix can come after it.' },
          ],
          prompt: 'What do you do first?',
          options: [
            {
              id: 'a',
              text: 'Lower the filter timeout to tens of milliseconds with `failure_mode_deny: false`. Then fix the Redis capacity.',
              correct: true,
              why: 'Requests then fail open after a short wait instead of waiting 1.8 s. The Envoy default for this timeout is 20 ms for this reason.',
            },
            {
              id: 'b',
              text: 'Scale out the orders service.',
              correct: false,
              why: 'The orders service is not slow. More pods do not change the wait at the gateway.',
            },
            {
              id: 'c',
              text: 'Delete the rate-limit filter permanently.',
              correct: false,
              why: 'This removes the latency, but also the abuse protection. A short timeout with fail-open gives the same relief and keeps the limit when Redis recovers.',
            },
            {
              id: 'd',
              text: 'Raise the gateway route timeout.',
              correct: false,
              why: 'No request times out. A longer timeout changes nothing about the 1.8 s wait.',
            },
            {
              id: 'e',
              text: 'Restart all gateway pods to clear the slow state.',
              correct: false,
              why: 'The new pods use the same config and the same saturated Redis, so the wait returns at once. The restart also drops in-flight requests and adds cold starts.',
            },
          ],
        },
      ],
      debrief: [
        'Per-hop p99 metrics found the hop in one step: the gap between the ALB target time and the Envoy upstream time.',
        'The gateway trace found the filter, and the config showed why one slow dependency could hold every request.',
        'The first action was a mitigation: a short timeout with fail-open stops the impact. The Redis capacity fix is the root-cause action.',
        'Every dependency on the request path needs a timeout that fits the budget, including dependencies inside the gateway.',
      ],
      explanation:
        'Bracket the latency between adjacent hops, then examine the hop in between. Here the hop was the gateway, and the cause was a timeout that was much too long.',
    },
    {
      id: '05.6.r2',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d', 'e'],
      prompt:
        'For one request, the Envoy access log shows a total duration of 1,246 ms and an upstream service time of 230 ms. How many milliseconds did the gateway itself add?',
      unit: 'ms',
      answer: 1016,
      tolerance: { kind: 'abs', value: 10 },
      steps: [
        'The total duration covers the whole request at Envoy: 1,246 ms.',
        'The upstream service time covers the upstream and the network to it: 230 ms.',
        'Gateway time: 1,246 − 230 = 1,016 ms.',
      ],
      explanation:
        'Total minus upstream gives the time inside the proxy: filters, external auth or rate-limit calls, and queueing. Check those spans first.',
    },
    {
      id: '05.6.r3',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'A trace of a 1,200 ms request has child spans that cover 300 ms. A gap of 850 ms sits between two children. In the same minute, the event-loop lag metric of the service shows spikes of 800 ms. What is the most probable cause?',
      options: [
        {
          id: 'a',
          text: 'Synchronous CPU work in the handler blocks the event loop.',
          correct: true,
          why: 'Event-loop lag of the same size as the gap shows that the loop could not run other work. No span covers CPU work unless you add one.',
        },
        {
          id: 'b',
          text: 'A slow database query.',
          correct: false,
          why: 'An instrumented query has a client span. A slow query would show as a long child span, not as a gap.',
        },
        {
          id: 'c',
          text: 'Network latency to the next service.',
          correct: false,
          why: 'Network time to a called service is inside its client span. It does not cause event-loop lag.',
        },
        {
          id: 'd',
          text: 'The tracing exporter is slow.',
          correct: false,
          why: 'The exporter sends spans in batches in the background, after the spans end. It does not create gaps inside a request.',
        },
      ],
      explanation:
        'A gap tells you where to look. A metric from the same host, such as event-loop lag, tells you what filled the gap.',
    },
    {
      id: '05.6.r4',
      type: 'order',
      exercise: 'order',
      proofs: ['e'],
      prompt: 'Put the steps to find the hop that adds latency in order.',
      items: [
        { id: 'a', text: 'Compare the p99 of each hop for the time window of the change.' },
        { id: 'b', text: 'Pick the hop whose p99 rose by about the same amount as the total.' },
        { id: 'c', text: 'Open a slow trace from that window, and find the span with the largest self time.' },
        { id: 'd', text: 'Confirm with the access logs of that hop and of its caller for the same trace ID.' },
        { id: 'e', text: 'Report the hop and the cause, with the metric, the trace, and the log lines as evidence.' },
      ],
      explanation: 'Go from aggregate to single request: metrics find the hop, a trace finds the step, logs confirm it.',
    },
    {
      id: '05.6.r5',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c'],
      prompt:
        'Slow requests are 0.3% of traffic. The services use head sampling at 1%, and the team rarely finds a slow trace. Which change keeps the slow traces at a similar storage cost?',
      options: [
        {
          id: 'a',
          text: 'Tail sampling in the collector: keep all traces above 1 s or with errors, and 1% of the rest.',
          correct: true,
          why: 'The decision happens after the trace is complete, so the policy can select by duration and status. Storage grows only by the slow and failed traces.',
        },
        {
          id: 'b',
          text: 'Raise head sampling to 100%.',
          correct: false,
          why: 'This keeps the slow traces but multiplies the storage and export cost by 100.',
        },
        {
          id: 'c',
          text: 'Raise head sampling to 5%.',
          correct: false,
          why: 'The cost rises five times, and 95% of slow traces are still dropped, because the decision is made before the latency is known.',
        },
        {
          id: 'd',
          text: 'Sample at 1% in each service with its own random decision.',
          correct: false,
          why: 'Independent decisions break traces into pieces. They do not select slow requests either.',
        },
      ],
      explanation:
        'Head sampling cannot select by an outcome that happens later. Tail sampling needs all spans of a trace in one collector tier, which costs memory there.',
    },
  ],
  checklist: [
    'Every hop forwards `traceparent`, and every access log line has the trace ID.',
    'Services use a parent-based sampler, and tail sampling keeps the slow and failed traces.',
    'Spans cover the whole operation: they end after the awaited work, not when it starts.',
    'The service request timer starts in the first middleware, so logs include auth and parsing time.',
    'Dashboards show the p99 and a latency histogram of each hop for the same window, so you can find the hop that changed.',
    'An incident claim names the hop with evidence: a metric, a trace, and two log lines. A reversible mitigation comes before the root-cause work.',
  ],
  glossary: ['trace', 'span', 'red-method', 'self-time', 'head-sampling', 'tail-sampling', 'mitigation'],
};
