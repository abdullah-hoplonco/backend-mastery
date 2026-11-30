import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'span-kind',
    term: 'Span kind',
    definition:
      'The role of a span in a call. `SERVER` handles an inbound request, and `CLIENT` makes an outbound call. `PRODUCER` sends a message, `CONSUMER` handles one, and `INTERNAL` is local work.',
  },
  {
    id: 'span-context',
    term: 'Span context',
    definition:
      'The part of a span that crosses process boundaries: the trace ID, the span ID, the trace flags with the sampled bit, and `tracestate`.',
  },
  {
    id: 'trace-id',
    term: 'Trace ID',
    definition: 'A 16-byte ID, written as 32 hex characters, that all spans of one trace share.',
    aws: 'X-Ray trace ID (Root=1-…)',
  },
  {
    id: 'span-id',
    term: 'Span ID',
    definition: 'An 8-byte ID, written as 16 hex characters, unique to one span. A child span records it as its parent span ID.',
  },
  {
    id: 'sampled-flag',
    term: 'Sampled flag',
    definition:
      'The lowest bit of the trace flags in `traceparent`. `01` means the caller records this trace, `00` means it does not. Parent-based samplers follow it.',
  },
  {
    id: 'context-propagation',
    term: 'Context propagation',
    definition:
      'Passing the span context from one process to the next, so that the next span joins the same trace. Inside a process the SDK does it; between processes a propagator does it.',
  },
  {
    id: 'propagator',
    term: 'Propagator',
    definition:
      'The code that writes the span context into a carrier on send (inject) and reads it on receive (extract). W3C Trace Context and AWS X-Ray use different formats.',
  },
  {
    id: 'propagation-carrier',
    term: 'Carrier',
    definition:
      'The place where the propagator writes the context: HTTP headers, SQS message attributes, Kafka record headers, or a job record field.',
  },
  {
    id: 'baggage',
    term: 'Baggage',
    definition:
      'Key and value pairs that travel with the context to every downstream call, in the W3C `baggage` header. Every receiver can read them, third parties included.',
  },
  {
    id: 'span-link',
    term: 'Span link',
    definition:
      'A reference from one span to the span context of another span, often in another trace, with no parent-child relation. A batch span links to each message it handled.',
  },
  {
    id: 'root-span',
    term: 'Root span',
    definition: 'The first span of a trace. It has no parent. A trace has exactly one root span.',
  },
  {
    id: 'orphan-span',
    term: 'Orphan span',
    definition:
      'A span that should have a parent but became a root, because the context was lost on the way. It starts a new, unrelated trace.',
  },
  {
    id: 'aws-trace-header',
    term: 'AWSTraceHeader',
    definition:
      'The SQS system attribute that carries the X-Ray trace header. A consumer that reads only W3C `traceparent` does not see it, and the other way round.',
    aws: 'SQS AWSTraceHeader system attribute',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd25-trace-tree',
    title: 'One checkout trace across five hops',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'gw', kind: 'balancer', label: 'gateway', sub: 'SERVER', col: 0, row: 0 },
      { id: 'or', kind: 'service', label: 'orders-api', sub: 'SERVER', col: 1, row: 0 },
      { id: 'pg', kind: 'datastore', label: 'PostgreSQL', sub: 'CLIENT span', col: 2, row: 0 },
      { id: 'q', kind: 'queue', label: 'order queue', sub: 'PRODUCER span', col: 1, row: 1 },
      { id: 'wk', kind: 'process', label: 'fulfillment', sub: 'CONSUMER', col: 2, row: 1 },
    ],
    edges: [
      { id: 't1', from: 'gw', to: 'or', kind: 'sync', label: 'traceparent' },
      { id: 't2', from: 'or', to: 'pg', kind: 'sync', label: 'INSERT' },
      { id: 't3', from: 'or', to: 'q', kind: 'async', label: 'send' },
      { id: 't4', from: 'q', to: 'wk', kind: 'async', label: 'receive' },
    ],
    steps: [
      { caption: 'The gateway starts the trace with a `SERVER` span and sends `traceparent` to `orders-api`.', active: ['gw', 'or', 't1'], packet: 't1' },
      { caption: '`orders-api` makes a `SERVER` span as the child, and a `CLIENT` span for the SQL call.', active: ['or', 'pg', 't2'], packet: 't2' },
      { caption: 'A `PRODUCER` span covers the send. The context must go into the message, or the chain ends here.', active: ['or', 'q', 't3'], packet: 't3' },
      {
        caption: 'The worker extracts the context and makes a `CONSUMER` span. The time in the queue shows as a gap between the two spans.',
        active: ['q', 'wk', 't4'],
        packet: 't4',
      },
    ],
  },
  {
    id: 'd25-propagation',
    title: 'Inject on send, extract on receive',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'p', kind: 'service', label: 'producer', sub: 'orders-api', col: 0, row: 0 },
      { id: 'm', kind: 'queue', label: 'message', sub: 'attr traceparent', col: 1, row: 0 },
      { id: 'c', kind: 'process', label: 'consumer', sub: 'same trace', col: 2, row: 0 },
      { id: 'm2', kind: 'queue', label: 'message', sub: 'no attributes', col: 1, row: 1 },
      { id: 'c2', kind: 'process', label: 'consumer', sub: 'new root trace', col: 2, row: 1 },
    ],
    edges: [
      { id: 'i', from: 'p', to: 'm', kind: 'async', label: 'inject' },
      { id: 'x', from: 'm', to: 'c', kind: 'async', label: 'extract' },
      { id: 'i2', from: 'p', to: 'm2', kind: 'async', label: 'send only' },
      { id: 'x2', from: 'm2', to: 'c2', kind: 'async', label: 'nothing' },
    ],
    steps: [
      { caption: 'The producer injects `traceparent` into a message attribute.', active: ['p', 'm', 'i'], packet: 'i' },
      { caption: 'The consumer extracts it and starts its span as a child. The trace is complete.', active: ['m', 'c', 'x'], packet: 'x' },
      { caption: 'Here the producer sends the message with no trace attribute.', active: ['p', 'm2', 'i2'], packet: 'i2' },
      {
        caption: 'The consumer finds no context and starts a new root trace. The producer trace ends at the publish span.',
        active: ['m2', 'c2', 'x2'],
        failed: ['c2'],
        packet: 'x2',
      },
    ],
  },
  {
    id: 'd25-span-links',
    title: 'One batch span, three producer traces',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'a', kind: 'service', label: 'trace A', sub: 'send order 1', col: 0, row: 0 },
      { id: 'b', kind: 'service', label: 'trace B', sub: 'send order 2', col: 0, row: 1 },
      { id: 'c', kind: 'service', label: 'trace C', sub: 'send order 3', col: 0, row: 2 },
      { id: 'q', kind: 'queue', label: 'order queue', col: 1, row: 1 },
      { id: 'bs', kind: 'process', label: 'batch span', sub: 'receive 3', col: 2, row: 1 },
    ],
    edges: [
      { id: 'ea', from: 'a', to: 'q', kind: 'async' },
      { id: 'eb', from: 'b', to: 'q', kind: 'async' },
      { id: 'ec', from: 'c', to: 'q', kind: 'async' },
      { id: 'eq', from: 'q', to: 'bs', kind: 'async', label: 'batch of 3' },
      { id: 'la', from: 'bs', to: 'a', kind: 'link', label: 'span link' },
      { id: 'lc', from: 'bs', to: 'c', kind: 'link', label: 'span link', labelSide: 'b' },
    ],
  },
  {
    id: 'd25-baggage',
    title: 'Baggage goes to every downstream call',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'co', kind: 'service', label: 'checkout-api', sub: 'sets baggage', col: 0, row: 0 },
      { id: 'pa', kind: 'service', label: 'payments-api', col: 1, row: 0 },
      { id: 'ex', kind: 'external', label: 'payment provider', sub: 'third party', col: 2, row: 0 },
      { id: 'n', kind: 'note', label: 'baggage header', sub: 'user.email=…', col: 1, row: 1 },
    ],
    edges: [
      { id: 'b1', from: 'co', to: 'pa', kind: 'sync', label: 'baggage' },
      { id: 'b2', from: 'pa', to: 'ex', kind: 'sync', label: 'baggage' },
      { id: 'b3', from: 'n', to: 'pa', kind: 'link' },
    ],
    failures: ['b2'],
  },
];

export const lesson: Lesson = {
  id: '25.3',
  title: 'Distributed tracing and context propagation',
  minutes: 23,
  objectives: [
    'Find a broken trace caused by missing context propagation across a queue.',
    'Predict the trace shape for a batch consumer, and select parent spans or span links.',
    'Find personal data in baggage that leaves a trust boundary.',
  ],
  pretest: [
    {
      id: '25.3.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'HTTP calls in your system carry `traceparent`. `orders-api` sends an SQS message, and `fulfillment-worker` handles it. Nobody wrote code for trace context in the message. What do the worker spans look like in the trace backend?',
      options: [
        {
          id: 'a',
          text: 'Each worker span is the root of a new trace, with no link to the checkout trace.',
          correct: true,
          why: 'HTTP instrumentation fills the `traceparent` header. An SQS message has no HTTP headers, so the context is lost unless something writes it into a message attribute.',
        },
        {
          id: 'b',
          text: 'They join the checkout trace, because SQS copies the HTTP headers into the message.',
          correct: false,
          why: 'SQS copies nothing from the HTTP request of the producer. The message has only the body and the attributes that the producer sets.',
        },
        {
          id: 'c',
          text: 'They do not appear at all.',
          correct: false,
          why: 'The worker still makes spans. They appear, but as separate root traces.',
        },
        {
          id: 'd',
          text: 'They join the checkout trace, because the worker uses the same trace ID generator.',
          correct: false,
          why: 'Each new root gets a new random trace ID. Nothing connects the two processes unless the context travels.',
        },
      ],
      explanation:
        'Propagation is automatic only where the instrumentation knows the carrier. Every queue, job table, and custom protocol needs an explicit inject and extract.',
    },
    {
      id: '25.3.p2',
      type: 'choice',
      exercise: 'recall',
      prompt: 'A service puts `user.email` into OpenTelemetry baggage. Who can read the value?',
      options: [
        {
          id: 'a',
          text: 'Every downstream service that receives a call in this context, third-party APIs included.',
          correct: true,
          why: 'Baggage travels in the `baggage` header of every outbound call that the instrumentation propagates. It does not stop at your network edge.',
        },
        {
          id: 'b',
          text: 'Only the tracing backend.',
          correct: false,
          why: 'Baggage is not a span attribute. It goes to the next services, not to the backend, unless a processor copies it.',
        },
        {
          id: 'c',
          text: 'Only the service that set it.',
          correct: false,
          why: 'Baggage exists to pass values to other services. A local value would be a variable, not baggage.',
        },
        {
          id: 'd',
          text: 'Only services inside the same VPC.',
          correct: false,
          why: 'Propagators do not know your network. They write the header on every instrumented outbound call.',
        },
      ],
      explanation: 'Treat baggage as a header that every receiver can read. Put no personal data or secrets in it.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'A checkout {{term:trace}} in the backend ends at the `orders-api` span "publish order.created". The `fulfillment-worker` spans show up as separate root traces, about 2,300 per minute, with no parent.',
    },
    {
      kind: 'p',
      text: 'Order fulfillment p99 is 9 minutes, and nobody can see which step takes the time. The team asks you to review the agent fix before it ships.',
    },
  ],
  segments: [
    {
      id: '25.3.s1',
      heading: 'Trace, span, and span context',
      blocks: [
        {
          kind: 'p',
          text: 'A trace is the tree of {{term:span|spans}} for one unit of work. A span has a name, a start and end time, a {{term:span-kind|kind}}, attributes, events, and a status. The kinds are `SERVER`, `CLIENT`, `PRODUCER`, `CONSUMER`, and `INTERNAL`.',
        },
        {
          kind: 'p',
          text: 'The {{term:span-context|span context}} is what crosses process boundaries. It has the {{term:trace-id|trace ID}} (16 bytes), the {{term:span-id|span ID}} (8 bytes), and the {{term:sampled-flag|sampled flag}}. Span times come from each host clock, so a child can seem to start before its parent when clocks skew (18.5).',
        },
        { kind: 'diagram', diagramId: 'd25-trace-tree', caption: 'Step through the hops. Each hop adds a span with its own kind.' },
        {
          kind: 'trace',
          title: 'Checkout trace with a complete queue hop',
          spans: [
            { name: 'POST /checkout', service: 'gateway', start: 0, duration: 240, depth: 0 },
            { name: 'POST /checkout', service: 'orders-api', start: 4, duration: 230, depth: 1 },
            { name: 'INSERT orders', service: 'orders-api', start: 10, duration: 12, depth: 2 },
            { name: 'send order.created', service: 'orders-api', start: 200, duration: 25, depth: 2 },
            { name: 'process order.created', service: 'fulfillment-worker', start: 480000, duration: 3200, depth: 3 },
          ],
        },
        {
          kind: 'ask',
          question: 'The consumer span starts 480 seconds after the send span. What does that gap mean?',
          answer:
            'It is the time that the message waited in the queue: 8 minutes of backlog or delay. The consumer work itself takes only 3.2 s. You can see this only when both spans are in one trace.',
        },
      ],
    },
    {
      id: '25.3.s2',
      heading: 'Propagation in and between processes',
      blocks: [
        {
          kind: 'p',
          text: 'Inside a process, the SDK keeps the active span in context. Between processes, {{term:context-propagation|context propagation}} needs a {{term:propagator|propagator}}. It writes the context into a {{term:propagation-carrier|carrier}} on send and reads it on receive.',
        },
        {
          kind: 'p',
          text: 'For HTTP, the carrier is the {{term:trace-context|W3C Trace Context}} `traceparent` header. HTTP instrumentation does the work for you. A queue client often does not, so the producer must inject the context into SQS message attributes or Kafka record headers. The consumer must extract it.',
        },
        {
          kind: 'artifact',
          artifact: {
            title: 'traceparent format',
            language: 'text',
            lines: [
              'traceparent: 00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01',
              '             |  |                                |                |',
              '          version  trace ID (32 hex)        parent span ID     flags (01 = sampled)',
            ],
          },
        },
        { kind: 'diagram', diagramId: 'd25-propagation', caption: 'The top path keeps one trace. The bottom path makes an orphan.' },
        {
          kind: 'notice',
          level: 'caution',
          text: 'Producer and consumer must use the same propagator format. X-Ray uses the SQS system attribute {{term:aws-trace-header|`AWSTraceHeader`}}. A consumer that reads only W3C `traceparent` finds nothing, and the other way round.',
        },
      ],
    },
    {
      id: '25.3.s3',
      heading: 'Batch consumers and span links',
      blocks: [
        {
          kind: 'p',
          text: 'One SQS receive can return 10 messages from 10 different traces. One span cannot have 10 parents. Select one of two shapes.',
        },
        {
          kind: 'list',
          items: [
            'One process span per message, each with the parent extracted from its own message. Use it when each message is handled on its own.',
            'One batch span with a {{term:span-link|span link}} to the context of each message. Use it when the work is one operation, such as one bulk insert.',
          ],
        },
        { kind: 'diagram', diagramId: 'd25-span-links', caption: 'A link joins traces with no parent-child relation.' },
        {
          kind: 'ask',
          question: 'A consumer extracts the context of the first message and makes all 10 message spans its children. What do the other 9 producer traces show?',
          answer:
            'They end at their publish span, with no consumer spans. The first trace shows 10 consumer spans, 9 of which belong to other orders. Both views are wrong.',
        },
      ],
    },
    {
      id: '25.3.s4',
      heading: 'Baggage and the trust boundary',
      blocks: [
        {
          kind: 'p',
          text: '{{term:baggage|Baggage}} is a set of key and value pairs that goes with the context to every downstream call. That includes calls to third parties. Each receiver can read it. Do not put personal data or secrets in baggage.',
        },
        { kind: 'diagram', diagramId: 'd25-baggage', caption: 'The baggage header crosses the edge to the payment provider.' },
        {
          kind: 'p',
          text: 'The opposite direction is a risk too (05.4). At a public edge, do not trust an inbound `traceparent` or its sampled flag. A client can set the flag on every request and force your system to record 100% of its traces. Start a new {{term:root-span|root span}} at the edge, and keep the inbound context as a link if you need it.',
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'An email or phone number in baggage is sent to every instrumented outbound call. Remove the keys at the source. Remove all baggage from the context before a call that leaves your system.',
        },
      ],
    },
  ],
  worked: {
    title: 'Restore one trace from checkout to shipment',
    problem: [
      {
        kind: 'p',
        text: '`fulfillment-worker` makes about 2,300 root traces per minute. You must find why, fix it, and predict the new trace shape.',
      },
      {
        kind: 'trace',
        title: 'Worker trace, root span only',
        spans: [
          { name: 'process order.created', service: 'fulfillment-worker', start: 0, duration: 3200, depth: 0 },
          { name: 'POST /v2/shipments', service: 'fulfillment-worker', start: 40, duration: 2900, depth: 1 },
        ],
      },
    ],
    steps: [
      {
        text: 'In the backend, open a worker root span. Its attributes say `messaging.system=aws_sqs`, and it has no parent span ID. It is an {{term:orphan-span|orphan span}}.',
        fade: 0,
      },
      { text: 'Read the producer code: `SendMessageCommand` has no `MessageAttributes` with trace context.', fade: 0 },
      {
        text: 'Fix: inject the context with `propagation.inject()` into a string message attribute `traceparent`. It uses one of the 10 SQS attributes per message.',
        fade: 1,
      },
      { text: 'Read the consumer: it receives up to 10 messages per call with `MessageAttributeNames: [\'All\']`.', fade: 0 },
      {
        text: 'Select the shape: one process span per message, with the parent extracted from that message, because each order is handled alone.',
        fade: 1,
      },
      {
        text: 'Predict the new trace: checkout, then publish, then a gap of about 8 minutes, then process. The gap is queue wait, not worker time.',
        fade: 2,
      },
    ],
    result:
      'The producer did not inject context, so every worker span became a root. With inject and per-message extract, one trace shows the whole order, and the 8-minute queue wait becomes visible.',
  },
  failureModes: [
    {
      title: 'Orphan consumer traces',
      symptom: 'Producer traces end at the publish span. Consumer work shows as many short unrelated traces.',
      signals:
        'The count of root spans with kind `CONSUMER` equals the message rate, about 2,300 per minute. No `CONSUMER` span has a parent span ID.',
      fix: 'Inject context into message attributes or record headers on send, and extract it on receive. Check that both sides use the same propagator (W3C, or X-Ray `AWSTraceHeader`).',
    },
    {
      title: 'Wrong parent in a batch',
      symptom: 'One trace shows the work of 10 orders. Nine other traces show no consumer work.',
      signals:
        'All 10 messages of a batch appear under the trace of the first message. The other 9 producer traces have no `CONSUMER` spans, and their order IDs appear in the first trace.',
      fix: 'Make one span per message with its own extracted parent, or one batch span with a span link per message.',
    },
    {
      title: 'Trace cost attack or noise',
      symptom: 'The tracing bill jumps, and the backend fills with traces of one public client.',
      signals:
        'The share of sampled traces at the edge goes from 5% to 100%. Inbound requests from public clients carry `traceparent` with flags `01`.',
      fix: 'At the public edge, start a new trace and apply your own sampler. Record the inbound context as a span link if you need it.',
    },
  ],
  drill: {
    id: '25.3.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt:
      'An agent says this change "connects fulfillment to the checkout trace". Review the SDK setup, the producer in `orders-api`, and the batch consumer in `fulfillment-worker`. Mark every line that blocks approval.',
    artifact: {
      title: 'otel.ts, orders-api/src/checkout.ts, fulfillment-worker/src/consumer.ts',
      language: 'ts',
      lines: [
        '// otel.ts (loaded first by both services)',
        "import { NodeSDK } from '@opentelemetry/sdk-node';",
        "import { HttpInstrumentation } from '@opentelemetry/instrumentation-http';",
        "import { PgInstrumentation } from '@opentelemetry/instrumentation-pg';",
        'export const sdk = new NodeSDK({',
        '  instrumentations: [new HttpInstrumentation(), new PgInstrumentation()],',
        '}); // default propagators: W3C tracecontext + baggage',
        'sdk.start();',
        '',
        '// orders-api/src/checkout.ts',
        "import { context, propagation, trace, SpanKind } from '@opentelemetry/api';",
        "const tracer = trace.getTracer('orders-api');",
        '',
        'export async function placeOrder(user: User, order: Order) {',
        '  const bag = propagation.createBaggage({',
        "    'user.email': { value: user.email },",
        "    'user.phone': { value: user.phone },",
        '  });',
        '  return context.with(propagation.setBaggage(context.active(), bag), async () => {',
        '    await db.insertOrder(order);',
        '    await shipping.quote(order); // POST https://api.shipfast.example/v2/quotes',
        "    await tracer.startActiveSpan('send order.created', { kind: SpanKind.PRODUCER }, async (span) => {",
        '      try {',
        '        await sqs.send(new SendMessageCommand({',
        '          QueueUrl: ORDER_QUEUE_URL,',
        '          MessageBody: JSON.stringify({ orderId: order.id }),',
        '        }));',
        '      } finally { span.end(); }',
        '    });',
        '  });',
        '}',
        '',
        '// fulfillment-worker/src/consumer.ts',
        'const out = await sqs.send(new ReceiveMessageCommand({',
        '  QueueUrl: ORDER_QUEUE_URL, MaxNumberOfMessages: 10, WaitTimeSeconds: 20,',
        "  MessageAttributeNames: ['All'],",
        '}));',
        'const msgs = out.Messages ?? [];',
        'const carrier = Object.fromEntries(',
        '  Object.entries(msgs[0]?.MessageAttributes ?? {}).map(([k, v]) => [k, v.StringValue]),',
        ');',
        'const parent = propagation.extract(context.active(), carrier);',
        'for (const m of msgs) {',
        '  await tracer.startActiveSpan(',
        "    'process order.created',",
        '    { kind: SpanKind.CONSUMER },',
        '    parent,',
        '    async (span) => {',
        '      try { await fulfil(JSON.parse(m.Body!)); } finally { span.end(); }',
        '    },',
        '  );',
        '}',
      ],
    },
    defects: [
      {
        lines: [6, 24, 25, 26, 27],
        title: 'The producer does not inject the context into the message',
        why: 'The SDK has no AWS SDK instrumentation, and `SendMessageCommand` has no `MessageAttributes`. The message carries no `traceparent`, so every consumer span becomes a new root trace. The agent claim in the prompt is false.',
        fix: "Inside the producer span, call `propagation.inject(context.active(), attrs, setter)` and send `MessageAttributes: { traceparent: { DataType: 'String', StringValue } }`. Or add the AWS SDK instrumentation, which injects for SQS.",
      },
      {
        lines: [39, 40, 41, 42, 47],
        title: 'All messages of a batch get the parent of the first message',
        why: 'The consumer extracts the context of `msgs[0]` only, and uses it as the parent of all 10 message spans. After the producer fix, one trace shows 10 orders, and 9 producer traces show no consumer work.',
        fix: 'Move the extract inside the loop, and build the carrier from `m.MessageAttributes` of each message. Or use one batch span with a span link per message.',
      },
      {
        lines: [16, 17, 21],
        title: 'Personal data in baggage leaves the trust boundary',
        why: 'The default propagators include baggage. HTTP instrumentation sends `user.email` and `user.phone` in the `baggage` header to `api.shipfast.example`, a third party. Every internal service can read them too.',
        fix: 'Remove the personal keys from baggage. Pass a non-sensitive ID only where needed, and do not propagate baggage on calls that leave your system.',
      },
    ],
    decoys: [
      {
        lines: [22, 46],
        why: 'The send span has kind `PRODUCER` and the handler span has kind `CONSUMER`. These are the correct kinds for a queue hop.',
      },
      {
        lines: [36],
        why: '`MessageAttributeNames: [\'All\']` is required. Without it, SQS does not return message attributes, and the consumer cannot extract anything.',
      },
    ],
    explanation:
      'The defects interact. The missing inject hides the batch-parent bug, because there is nothing to extract yet. When the inject is fixed, the batch bug makes wrong traces. The baggage leak is independent and crosses a trust boundary on every checkout.',
  },
  retrieval: [
    {
      id: '25.3.r1',
      type: 'drill',
      exercise: 'drill',
      proofs: ['e', 'a'],
      prompt:
        'Failure drill. After a Tuesday deploy, the on-call engineer cannot find fulfillment work in checkout traces. Order delays are a live complaint. No hints.',
      steps: [
        {
          id: 's1',
          situation: [
            {
              kind: 'metric',
              chart: {
                title: 'Root spans per minute by span kind',
                unit: 'spans/min',
                x: ['09:00', '09:30', '10:00', '10:30', '11:00'],
                series: [
                  { label: 'SERVER roots (gateway)', points: [2310, 2290, 2320, 2305, 2298] },
                  { label: 'CONSUMER roots (fulfillment-worker)', points: [0, 0, 2280, 2300, 2295] },
                ],
              },
            },
            {
              kind: 'p',
              text: 'Deploys: `orders-api` 4.18.0 at 09:52. `fulfillment-worker` has had no deploy this week. SQS messages sent per minute: about 2,300.',
            },
          ],
          prompt: 'What do the numbers show?',
          options: [
            {
              id: 'a',
              text: 'Since about 09:52, each message makes a new root trace in the worker, so the context no longer crosses the queue.',
              correct: true,
              why: 'Consumer roots went from 0 to the message rate at the time of the `orders-api` deploy. One root per message means no message carries a parent context.',
            },
            {
              id: 'b',
              text: 'The worker now handles twice as many messages.',
              correct: false,
              why: 'The message rate is about 2,300 per minute, the same as before. Only the shape of the traces changed.',
            },
            {
              id: 'c',
              text: 'The tracing backend drops consumer spans.',
              correct: false,
              why: 'The consumer spans are there: they are counted as roots. The backend stores them but cannot join them.',
            },
            {
              id: 'd',
              text: 'The gateway stopped sending `traceparent`.',
              correct: false,
              why: 'Gateway roots are flat, and the problem starts at the queue hop. The HTTP path is not the change.',
            },
          ],
        },
        {
          id: 's2',
          situation: [
            {
              kind: 'artifact',
              artifact: {
                title: 'orders-api 4.18.0 diff (excerpt)',
                language: 'ts',
                lines: [
                  "-import { SQSClient } from '@aws-sdk/client-sqs';",
                  "+import { SQSClient } from './vendor/fast-sqs'; // agent: smaller HTTP client, 30% less CPU",
                  ' const sqs = new SQSClient({ region: AWS_REGION });',
                ],
              },
            },
            {
              kind: 'artifact',
              artifact: {
                title: 'orders-api otel.ts (unchanged)',
                language: 'ts',
                lines: ['instrumentations: [getNodeAutoInstrumentations()], // includes aws-sdk instrumentation'],
              },
            },
          ],
          prompt: 'What is the most probable cause?',
          options: [
            {
              id: 'a',
              text: 'The new client is not the AWS SDK, so the AWS SDK instrumentation no longer injects `traceparent` into message attributes.',
              correct: true,
              why: 'Before 4.18.0, the auto-instrumentation wrapped `@aws-sdk/client-sqs` and injected the context. The vendored client has no instrumentation, so messages carry no context.',
            },
            {
              id: 'b',
              text: 'The worker does not request message attributes.',
              correct: false,
              why: 'The worker did not change, and its traces were complete before 09:52.',
            },
            {
              id: 'c',
              text: 'Clock skew between the services.',
              correct: false,
              why: 'Skew moves span start times. It does not remove parent span IDs.',
            },
            {
              id: 'd',
              text: 'The sampler in the worker changed to 0%.',
              correct: false,
              why: 'With 0% sampling there would be no consumer spans at all. Here there are 2,300 root spans per minute.',
            },
          ],
        },
        {
          id: 's3',
          situation: [
            {
              kind: 'p',
              text: 'Order delay is the live user problem. The traces are a diagnosis tool, not the user impact. The team has a rollback ready for `orders-api` 4.17.3.',
            },
          ],
          prompt: 'What do you do now?',
          options: [
            {
              id: 'a',
              text: 'Keep 4.18.0 running. Open a fix to inject context manually or restore the AWS SDK client. Use queue age and worker spans by order ID to diagnose the delay meanwhile.',
              correct: true,
              why: 'The lost context hurts diagnosis, not users. A rollback for telemetry alone adds deploy risk with no user gain. Queue age and order IDs still show where the delay is.',
            },
            {
              id: 'b',
              text: 'Roll back `orders-api` at once, because broken traces are an outage.',
              correct: false,
              why: 'Broken traces are a diagnosis gap. A rollback is right when the change hurts users, and this change does not.',
            },
            {
              id: 'c',
              text: 'Restart all `fulfillment-worker` instances to reset their trace context.',
              correct: false,
              why: 'The context is missing in the messages. New worker instances read the same messages and make the same orphan roots.',
            },
            {
              id: 'd',
              text: 'Set the worker sampler to 100% so that the backend can join the traces.',
              correct: false,
              why: 'Sampling does not create a parent link. It only stores more orphan traces and raises the bill.',
            },
          ],
        },
      ],
      debrief: [
        'Root spans by kind showed the break: consumer roots equal to the message rate, from the time of one deploy.',
        'The diff showed why: a client swap removed the instrumentation that injected the context.',
        'Telemetry loss is a diagnosis gap. Fix it forward unless the change also hurts users.',
        'Add a check: a test that sends one message and asserts that the consumer span has the producer as parent.',
      ],
      explanation:
        'A count of root spans by kind is a fast check for broken propagation. Each queue hop needs a test that proves the context crosses it.',
    },
    {
      id: '25.3.r2',
      type: 'match',
      exercise: 'label',
      proofs: ['a'],
      diagramId: 'd25-trace-tree',
      prompt: 'Match each operation in the checkout trace to its span kind.',
      pairs: [
        { id: 'a', left: '`orders-api` handles `POST /checkout`', right: '`SERVER`' },
        { id: 'b', left: '`orders-api` runs `INSERT orders` on PostgreSQL', right: '`CLIENT`' },
        { id: 'c', left: '`orders-api` sends `order.created` to SQS', right: '`PRODUCER`' },
        { id: 'd', left: '`fulfillment-worker` handles one `order.created` message', right: '`CONSUMER`' },
        { id: 'e', left: '`orders-api` computes the tax in process', right: '`INTERNAL`' },
      ],
      explanation:
        'The kind tells the backend how to join spans and compute service maps. A queue hop is `PRODUCER` on one side and `CONSUMER` on the other.',
    },
    {
      id: '25.3.r3',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'A consumer receives 10 messages from 10 checkout traces in one call. It inserts all 10 rows in one SQL statement. It makes one span `process batch` with a span link to each message context. What does the trace of checkout number 7 show?',
      options: [
        {
          id: 'a',
          text: 'The checkout spans and the publish span. The backend shows a link from the batch span, which lives in its own trace.',
          correct: true,
          why: 'A link does not make the batch span a child. Trace 7 stays as it was, and the batch trace points back to all 10 producer contexts.',
        },
        {
          id: 'b',
          text: 'The batch span as a child of the publish span of checkout 7.',
          correct: false,
          why: 'That happens only with a parent relation. A span has at most one parent, so it cannot be the child of all 10 publishes.',
        },
        {
          id: 'c',
          text: 'Nothing after the publish span, and no way to find the batch.',
          correct: false,
          why: 'The batch span holds a link with the context of checkout 7. Backends that support links let you go from one trace to the other.',
        },
        {
          id: 'd',
          text: 'Ten copies of the batch span, one in each trace.',
          correct: false,
          why: 'A span exists once. Links reference other spans, they do not copy them.',
        },
      ],
      explanation:
        'Use span links when one operation handles many messages as one unit. Use one span per message with its own parent when each message is handled alone.',
    },
    {
      id: '25.3.r4',
      type: 'choice',
      exercise: 'recall',
      proofs: ['a'],
      prompt: 'A request has the header `traceparent: 00-0af7651916cd43dd8448eb211c80319c-b7ad6b7169203331-00`. What does it tell the receiver?',
      options: [
        {
          id: 'a',
          text: 'The trace ID is `0af7…319c`, the parent span is `b7ad…3331`, and the caller did not sample this trace.',
          correct: true,
          why: 'Flags `00` mean the sampled bit is off. A parent-based sampler in the receiver also does not record it.',
        },
        {
          id: 'b',
          text: 'The trace ID is `b7ad…3331`, and the trace is sampled.',
          correct: false,
          why: 'The 32-hex field is the trace ID. The 16-hex field is the parent span ID. Flags `00` mean not sampled.',
        },
        {
          id: 'c',
          text: 'The trace is invalid, because the version is `00`.',
          correct: false,
          why: '`00` is the current version of W3C Trace Context.',
        },
        {
          id: 'd',
          text: 'The receiver must start a new trace, because the flags are `00`.',
          correct: false,
          why: 'The receiver joins the trace and keeps the trace ID. The flags only say whether to record spans.',
        },
      ],
      explanation:
        'The format is version, trace ID, parent span ID, and flags. The receiver uses the trace ID and makes its span a child of the parent span ID.',
    },
    {
      id: '25.3.r5',
      type: 'choice',
      exercise: 'review',
      proofs: ['b'],
      prompt:
        'The public API gateway uses a parent-based sampler with a 5% ratio for new roots. Mobile clients send their own `traceparent`. Some clients send flags `01` on every request. What is the risk, and what is the fix?',
      options: [
        {
          id: 'a',
          text: 'Any client can force 100% sampling of its traffic and raise the tracing cost. Start a new trace at the edge with your own sampler, and keep the inbound context as a link.',
          correct: true,
          why: 'The parent-based sampler trusts the flag from outside the trust boundary. A new root at the edge puts the decision back in your control.',
        },
        {
          id: 'b',
          text: 'No risk: the sampled flag has no effect on cost.',
          correct: false,
          why: 'Sampled traces are exported and stored. A forced flag multiplies spans for that traffic.',
        },
        {
          id: 'c',
          text: 'The risk is a data leak, so encrypt `traceparent`.',
          correct: false,
          why: 'The header holds random IDs, not data. The risk is cost and noise from an untrusted decision.',
        },
        {
          id: 'd',
          text: 'Drop requests that carry `traceparent` from the internet.',
          correct: false,
          why: 'This breaks legitimate clients for no gain. Ignoring the inbound decision is enough.',
        },
      ],
      explanation: 'Trace context from outside is untrusted input. Apply your own sampling decision at the edge.',
    },
  ],
  checklist: [
    'Every queue hop injects context on send and extracts it on receive.',
    'Producer and consumer use the same propagator format: W3C or X-Ray.',
    'A batch consumer uses one span per message or span links, not the first message as the parent.',
    'Baggage holds only non-sensitive keys, and it stops at calls that leave the system.',
    'The public edge applies its own sampling decision.',
  ],
  glossary: [
    'span-kind',
    'span-context',
    'trace-id',
    'span-id',
    'sampled-flag',
    'context-propagation',
    'propagator',
    'propagation-carrier',
    'baggage',
    'span-link',
    'root-span',
    'orphan-span',
    'aws-trace-header',
  ],
};
