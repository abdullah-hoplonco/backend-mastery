import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'grpc',
    term: 'gRPC',
    definition:
      'A remote procedure call framework. Each call is one HTTP/2 stream with a Protocol Buffers body, and the final status travels in HTTP/2 trailers.',
    aws: 'Application Load Balancer with GRPC target groups',
    gcp: 'Application Load Balancer (HTTP/2 to backends)',
    azure: 'Application Gateway for Containers',
  },
  {
    id: 'protocol-buffers',
    term: 'Protocol Buffers',
    definition:
      'A binary serialization format with a schema in `.proto` files. The bytes on the wire hold field numbers and wire types, not field names.',
  },
  {
    id: 'field-number',
    term: 'Field number',
    definition:
      'The integer that identifies a field in Protocol Buffers bytes. A reader matches fields by number only, so the number is the real contract.',
  },
  {
    id: 'reserved-field',
    term: 'Reserved field',
    definition:
      'A `reserved` statement in a `.proto` file that blocks a deleted field number or name. The compiler then rejects any new field that reuses it.',
  },
  {
    id: 'field-presence',
    term: 'Field presence',
    definition:
      'Whether a reader can tell "not set" from the default value. A plain proto3 scalar has no presence: `0` and "not set" look the same. The `optional` keyword adds presence.',
  },
  {
    id: 'grpc-status-code',
    term: 'gRPC status code',
    definition:
      'The result code of a gRPC call, sent in the `grpc-status` trailer. Examples: `0` OK, `3` INVALID_ARGUMENT, `4` DEADLINE_EXCEEDED, `14` UNAVAILABLE.',
  },
  {
    id: 'rpc-deadline',
    term: 'RPC deadline',
    definition:
      'An absolute time after which the client stops waiting for a call. The client sends the remaining time to the server in the `grpc-timeout` header. When the time passes, the call ends with DEADLINE_EXCEEDED.',
  },
  {
    id: 'client-side-load-balancing',
    term: 'Client-side load balancing',
    definition:
      'The client resolves all backend addresses, keeps a connection to each, and spreads its calls over them, for example with a round-robin policy. No balancer sits in the path.',
  },
  {
    id: 'max-connection-age',
    term: 'Maximum connection age',
    definition:
      'A server setting that closes each connection after a fixed time, with a grace period for calls in flight. Clients then reconnect, and a balancer can pick a new backend.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd08-1-grpc-call',
    title: 'Three gRPC calls on one HTTP/2 connection',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'or', kind: 'client', label: 'orders', sub: 'gRPC client', col: 0, row: 1 },
      { id: 'c1', kind: 'process', label: 'stream 1', sub: 'GetQuote', col: 1, row: 0 },
      { id: 'c2', kind: 'process', label: 'stream 3', sub: 'GetQuote', col: 1, row: 1 },
      { id: 'c3', kind: 'process', label: 'stream 5', sub: 'WatchPrices', col: 1, row: 2 },
      { id: 'pr', kind: 'service', label: 'pricing', sub: 'gRPC server', col: 3, row: 1 },
      { id: 'tr', kind: 'note', label: 'grpc-status', sub: 'in trailers', col: 3, row: 2 },
    ],
    edges: [
      { id: 'e1', from: 'or', to: 'c1', kind: 'sync' },
      { id: 'e2', from: 'or', to: 'c2', kind: 'sync' },
      { id: 'e3', from: 'or', to: 'c3', kind: 'sync' },
      { id: 'f1', from: 'c1', to: 'pr', kind: 'sync', label: 'unary' },
      { id: 'f2', from: 'c2', to: 'pr', kind: 'sync', label: 'unary' },
      { id: 'f3', from: 'c3', to: 'pr', kind: 'sync', label: 'server stream' },
      { id: 'r1', from: 'pr', to: 'tr', kind: 'reply', label: 'trailers' },
    ],
    groups: [{ id: 'g1', label: '1 HTTP/2 conn', col: 1, row: 0, w: 1, h: 3 }],
    steps: [
      {
        caption: 'The orders client opens one TCP and TLS connection to pricing. All calls share it.',
        active: ['or', 'pr', 'g1'],
      },
      {
        caption: 'Each call is a new HTTP/2 stream. The request headers carry the method path and `grpc-timeout`.',
        active: ['c1', 'e1', 'f1'],
        packet: 'f1',
      },
      {
        caption: 'Two more calls start before the first one ends. One is a server stream that stays open and sends many messages.',
        active: ['c2', 'c3', 'e2', 'e3', 'f2', 'f3'],
        packet: 'f3',
      },
      {
        caption: 'The server sends response headers with HTTP status `200`, then DATA frames, then trailers with `grpc-status`.',
        active: ['pr', 'tr', 'r1'],
        packet: 'r1',
      },
      {
        caption: 'A call can fail after the `200`. The trailers then say `grpc-status: 14` (UNAVAILABLE). An HTTP-only dashboard counts it as a success.',
        active: ['tr', 'r1'],
        failed: ['tr'],
      },
    ],
  },
  {
    id: 'd08-1-proto-reuse',
    title: 'A reused field number gives silent wrong values',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'w', kind: 'service', label: 'pricing v2', sub: 'writer', col: 0, row: 0 },
      { id: 'r', kind: 'service', label: 'billing v1', sub: 'reader, old .proto', col: 2, row: 0 },
      { id: 'n', kind: 'note', label: 'field 4', sub: 'varint on wire', col: 1, row: 1 },
    ],
    edges: [{ id: 'm', from: 'w', to: 'r', kind: 'async', label: '4 = 1200' }],
    steps: [
      {
        caption: 'Version 1 has `int64 discount_cents = 4`. Both services compile the same `.proto` file.',
        active: ['w', 'r'],
      },
      {
        caption: 'Version 2 deletes `discount_cents` and adds `int64 loyalty_points = 4`. Only pricing deploys version 2.',
        active: ['w', 'n'],
      },
      {
        caption: 'Pricing writes 1,200 loyalty points as field 4. The bytes hold the number 4 and a varint, not a name.',
        active: ['w', 'm', 'n'],
        packet: 'm',
      },
      {
        caption: 'Billing reads field 4 as a discount of 1,200 cents. The decode succeeds, so no error appears anywhere.',
        active: ['r'],
        failed: ['r'],
      },
    ],
  },
  {
    id: 'd08-1-l4-grpc',
    title: 'gRPC behind an L4 balancer after a scale-out',
    cols: 4,
    rows: 4,
    nodes: [
      { id: 'o1', kind: 'client', label: 'orders task 1', sub: '1 channel', col: 0, row: 1 },
      { id: 'o2', kind: 'client', label: 'orders task 2', sub: '1 channel', col: 0, row: 2 },
      { id: 'lb', kind: 'balancer', label: 'NLB', sub: 'TCP, per conn', col: 1, row: 1 },
      { id: 'p1', kind: 'service', label: 'pricing 1', sub: 'CPU 95%', col: 3, row: 0 },
      { id: 'p2', kind: 'service', label: 'pricing 2', sub: 'CPU 95%', col: 3, row: 1 },
      { id: 'p3', kind: 'service', label: 'pricing 5', sub: 'new, CPU 1%', col: 3, row: 2 },
      { id: 'p4', kind: 'service', label: 'pricing 6', sub: 'new, CPU 1%', col: 3, row: 3 },
      { id: 'nt', kind: 'note', label: '1 conn = 1 task', sub: 'until reconnect', col: 1, row: 3 },
    ],
    edges: [
      { id: 'a1', from: 'o1', to: 'lb', kind: 'sync', label: 'conn A' },
      { id: 'a2', from: 'o2', to: 'lb', kind: 'sync', label: 'conn B' },
      { id: 'b1', from: 'lb', to: 'p1', kind: 'sync', label: 'all of A' },
      { id: 'b2', from: 'lb', to: 'p2', kind: 'sync', label: 'all of B' },
    ],
    failures: ['p1', 'p2'],
    steps: [
      {
        caption: 'Each orders task opens one long-lived connection. The NLB picks a pricing task once, when the connection opens.',
        active: ['o1', 'lb', 'p1', 'a1', 'b1'],
        packet: 'b1',
      },
      {
        caption: 'Every later call on that connection goes to the same task, because the NLB does not read HTTP/2 frames.',
        active: ['o2', 'lb', 'p2', 'a2', 'b2'],
        packet: 'b2',
      },
      {
        caption: 'Autoscaling adds new tasks. No client reconnects, so the new tasks get no connections and no calls.',
        active: ['p3', 'p4', 'nt'],
      },
      {
        caption: 'The old tasks stay at 95% CPU and their queues grow. The p99 latency increases, although total capacity doubled.',
        active: ['p1', 'p2'],
        failed: ['p1', 'p2'],
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '08.1',
  title: 'gRPC and Protocol Buffers on the server',
  minutes: 25,
  objectives: [
    'Select REST or gRPC for an API, and find a field-number reuse or a gRPC service that an L4 balancer cannot spread.',
    'Classify six `.proto` changes as wire-compatible or breaking.',
    'Predict the load on each backend after a scale-out when clients keep long-lived HTTP/2 connections through an L4 balancer.',
  ],
  pretest: [
    {
      id: '08.1.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'Ten orders tasks call pricing over gRPC through a Network Load Balancer. Each orders task keeps one connection. Pricing scales from 4 to 8 tasks. What load do the 4 new tasks get in the next 10 minutes?',
      options: [
        {
          id: 'a',
          text: 'Almost none. The existing connections stay on the old tasks, and no new connections open.',
          correct: true,
          why: 'An L4 balancer picks a target once per TCP connection. The gRPC client sends all calls on the open connection, so the new tasks wait for a reconnect.',
        },
        {
          id: 'b',
          text: 'About half of all calls, because the balancer spreads load evenly.',
          correct: false,
          why: 'This is true for an L7 balancer that balances each call. An NLB balances connections, and the number of connections does not change.',
        },
        {
          id: 'c',
          text: 'About half of all calls after the health checks pass, about 30 seconds later.',
          correct: false,
          why: 'A passed health check makes a target eligible for new connections only. Existing connections do not move.',
        },
        {
          id: 'd',
          text: 'All new calls, because the balancer prefers targets with the fewest connections.',
          correct: false,
          why: 'An NLB uses a flow hash, not least connections. And no new connections arrive for it to place.',
        },
      ],
      explanation:
        'Scale-out helps only if load can move. With long-lived connections and per-connection balancing, load moves only when connections open again.',
    },
    {
      id: '08.1.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A team deletes `int64 discount_cents = 4` from a `.proto` message and adds `int64 loyalty_points = 4`. A service that still uses the old `.proto` reads the new messages. What happens?',
      options: [
        {
          id: 'a',
          text: 'The old reader decodes loyalty points as a discount, with no error.',
          correct: true,
          why: 'The bytes carry field number 4 and a varint. The old schema maps number 4 to `discount_cents`, so the value lands there.',
        },
        {
          id: 'b',
          text: 'The old reader fails to parse the message and returns an error.',
          correct: false,
          why: 'Both fields use the same wire type, so the parse succeeds. A loud failure would be better, but it does not happen.',
        },
        {
          id: 'c',
          text: 'The old reader ignores field 4, because the name does not match.',
          correct: false,
          why: 'Names are not on the wire. A reader matches fields by number only.',
        },
        {
          id: 'd',
          text: 'The old reader sets `discount_cents` to 0.',
          correct: false,
          why: 'That happens only if the number 4 is absent from the bytes. Here the writer sends number 4 with a value.',
        },
      ],
      explanation: 'In Protocol Buffers the field number is the contract. A reused number makes wrong data that passes every parse.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'An orders service calls a pricing service over gRPC through a Network Load Balancer. During a sale, the team scales pricing from 4 to 8 tasks. The 4 new tasks show 1% CPU. The 4 old tasks stay at 95% CPU, and the p99 latency goes from 40 ms to 900 ms.',
    },
    {
      kind: 'p',
      text: 'One week later, an agent removes a field from the pricing `.proto` file and adds a new one. Billing reports average discounts 40 times higher than normal, but no service logs an error. You must review the next agent change to pricing before it ships.',
    },
  ],
  segments: [
    {
      id: '08.1.s1',
      heading: 'The gRPC model on the server',
      blocks: [
        {
          kind: 'p',
          text: '{{term:grpc}} sends each call as one {{term:http2}} stream. One connection carries many calls at the same time, so a client usually keeps one connection per backend address. The body is {{term:protocol-buffers}}: binary, with a schema in a `.proto` file.',
        },
        {
          kind: 'list',
          items: [
            'Unary: one request message, one response message. Most calls are unary.',
            'Server streaming: one request, many response messages, for example price updates.',
            'Client streaming: many request messages, one response, for example a bulk upload.',
            'Bidirectional streaming: both sides send messages on the same stream.',
          ],
        },
        { kind: 'diagram', diagramId: 'd08-1-grpc-call', caption: 'Step through three calls on one connection, and a failure after the HTTP 200.' },
        {
          kind: 'p',
          text: 'The {{term:grpc-status-code}} travels in the trailers at the end of the stream. The HTTP status is usually `200`, even when the call fails. So count `grpc-status` per method in your metrics, not the HTTP status.',
        },
        {
          kind: 'ask',
          question: 'A balancer dashboard shows 0% 5xx for the pricing service, but callers log many failures. How is this possible?',
          answer:
            'The calls fail with a non-zero `grpc-status` in the trailers, after an HTTP `200`. A dashboard that counts only HTTP status codes sees success. Use the gRPC server metrics per method and status code.',
        },
      ],
    },
    {
      id: '08.1.s2',
      heading: 'Field numbers are the contract',
      blocks: [
        {
          kind: 'p',
          text: 'The wire format holds a {{term:field-number}} and a wire type for each field. It does not hold the field name. So the compatibility rules are about numbers and types.',
        },
        {
          kind: 'table',
          head: ['Change', 'Old binary reader', 'Verdict'],
          rows: [
            ['Add a field with a new number', 'Skips the unknown number', 'Compatible'],
            ['Rename a field, same number', 'Reads it as before', 'Wire-compatible; breaks JSON mapping and source code'],
            ['Delete a field and reserve its number and name', 'Sees the default value', 'Compatible'],
            ['Reuse a deleted number for a new field', 'Reads the new value as the old field', 'Breaking, silent'],
            ['Change the number of a field', 'Loses the value', 'Breaking'],
            ['Change the type, for example `int64` to `string`', 'Wrong wire type: value lost or parse error', 'Breaking'],
            ['Change `int32` to `int64`', 'Reads it; large values truncate', 'Compatible while values fit in 32 bits'],
          ],
        },
        { kind: 'diagram', diagramId: 'd08-1-proto-reuse', caption: 'Step through a reused number from the writer to an old reader.' },
        {
          kind: 'p',
          text: 'When you delete a field, add a {{term:reserved-field}} line for its number and its name: `reserved 4; reserved "discount_cents";`. The compiler then blocks reuse. Tools such as `buf breaking` find these changes in CI.',
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'In proto3, a plain scalar has no {{term:field-presence}}. A discount of `0` and "no discount sent" look the same to the reader. Use `optional` when `0` has a meaning. The first enum value must be `0`; name it `*_UNSPECIFIED`.',
        },
      ],
    },
    {
      id: '08.1.s3',
      heading: 'Balancing per connection and per call',
      blocks: [
        {
          kind: 'p',
          text: '{{term:l4-load-balancing|An L4 balancer}} picks a backend once per TCP connection, as lesson 05.3 shows. A gRPC client sends all its calls on one connection. So each client connection pins its load to one backend, and new backends get load only when clients reconnect.',
        },
        { kind: 'diagram', diagramId: 'd08-1-l4-grpc', caption: 'Step through a scale-out behind a Network Load Balancer.' },
        {
          kind: 'table',
          head: ['Fix', 'How it works', 'Cost'],
          rows: [
            ['{{term:l7-load-balancing|L7 balancing}} per call', 'ALB target group with `protocol_version = "GRPC"`, or an Envoy proxy. Each call can go to a different task.', 'ALB needs an HTTPS listener. One more hop.'],
            ['{{term:client-side-load-balancing|Client-side balancing}}', 'The client resolves all task addresses and uses the `round_robin` policy over them.', 'Clients see new tasks only when they resolve the name again.'],
            ['{{term:max-connection-age|Maximum connection age}}', 'The server sends GOAWAY after, for example, 5 minutes plus a grace period. Clients reconnect.', 'Load evens out over minutes, not at once.'],
          ],
        },
        {
          kind: 'notice',
          level: 'note',
          text: 'A Kubernetes ClusterIP Service is also per connection. The same pinning happens inside a cluster with no external balancer.',
        },
      ],
    },
    {
      id: '08.1.s4',
      heading: 'Deadlines, status codes, and the choice',
      blocks: [
        {
          kind: 'p',
          text: 'Many gRPC clients have no default {{term:rpc-deadline|deadline}}, so a call can wait forever. Set a deadline on each call that is shorter than the timeout of the caller, as lesson 05.5 shows. The client sends it as `grpc-timeout`, so the server can stop work that nobody waits for.',
        },
        {
          kind: 'table',
          head: ['Status', 'Meaning for the caller', 'Retry?'],
          rows: [
            ['`DEADLINE_EXCEEDED` (4)', '{{term:unknown-outcome|Unknown outcome}}: the server can still finish the work', 'Only if the method is idempotent'],
            ['`UNAVAILABLE` (14)', 'Connection failed or server is shutting down', 'Usually yes, with backoff'],
            ['`INVALID_ARGUMENT` (3)', 'The request is wrong', 'No'],
            ['`RESOURCE_EXHAUSTED` (8)', 'Quota or message size limit', 'Only after a delay, or never for size'],
          ],
        },
        {
          kind: 'p',
          text: 'The default maximum received message size is 4 MB in the main implementations. A larger response fails with `RESOURCE_EXHAUSTED`. Use a stream or pagination for large results instead of a higher limit.',
        },
        {
          kind: 'table',
          head: ['Need', 'REST + JSON', 'gRPC'],
          rows: [
            ['Public or third-party clients', 'Better: any HTTP tool works', 'Needs generated code and HTTP/2'],
            ['HTTP caching and CDN', 'Works with `Cache-Control`', 'Not cacheable by a CDN'],
            ['Internal calls at high rate', 'Larger bodies, JSON parse cost', 'Better: smaller bodies, one connection'],
            ['Streaming', 'SSE or WebSocket needed', 'Built in'],
            ['Strict schema with generated code', 'Possible with OpenAPI', 'Built in'],
            ['Debug with plain HTTP tools', 'Better: `curl` works', 'Needs `grpcurl` and reflection'],
          ],
        },
      ],
    },
  ],
  worked: {
    title: 'REST or gRPC for an internal pricing API',
    problem: [
      {
        kind: 'p',
        text: 'Three internal services call pricing: orders, cart, and search. Peak load is 20,000 requests per second. No partner or public client calls pricing. Orders has a 300 ms budget for the whole request, and it spends up to 120 ms on its own database calls. Select the protocol, the balancing, and the deadline.',
      },
    ],
    steps: [
      {
        text: 'List the callers and the contract needs. All three callers are internal, owned by the company, and deploy from the same repository. They need a strict schema and generated clients.',
        fade: 0,
      },
      {
        text: 'Compare payload and connection behavior. A Protocol Buffers message has no field names and encodes numbers as binary, so it is smaller and cheaper to parse than JSON. At 20,000 requests per second, one multiplexed connection per caller task avoids many connections.',
        fade: 0,
      },
      {
        text: 'Check for public or cacheable reads. Prices change per customer and per minute, so a CDN does not help. No third party needs plain HTTP.',
        fade: 0,
      },
      {
        text: 'Select gRPC. Decision note: "gRPC, because all callers are internal, the rate is high, and we want generated clients. REST does not fit, because no caching or public access is needed."',
        fade: 0,
      },
      {
        text: 'Select the balancing. Use an ALB target group with `protocol_version = "GRPC"`, which balances each call. If clients use `round_robin` over all task addresses instead, add a 5-minute maximum connection age so they find new tasks.',
        fade: 1,
      },
      {
        text: 'Set the deadline. The budget is 300 ms, and orders uses up to 120 ms itself. Set 150 ms on the pricing call, so 30 ms remain to build the response. Do not retry after `DEADLINE_EXCEEDED` inside the same budget.',
        fade: 2,
      },
    ],
    result:
      'gRPC with per-call balancing and a 150 ms deadline. The decision note states why REST does not fit, so a reviewer can check the reason when the callers change.',
  },
  failureModes: [
    {
      title: 'Old backends stay hot after a scale-out',
      symptom: 'Capacity doubles, but the p99 latency does not improve. The new tasks are almost idle.',
      signals:
        'Per-target CPU shows the new targets near 1% and the old targets near 95%. The gRPC server metric of calls per second per task stays near 0 on the new tasks. The NLB `NewFlowCount` stays flat, because no client reconnects.',
      fix: 'Move to per-call L7 balancing or client-side balancing. Or set a maximum connection age with a grace period, so clients reconnect at intervals.',
    },
    {
      title: 'Silent wrong values after a deploy',
      symptom: 'No error logs. A business metric moves: the average discount per order increases 40 times, only on callers that run the old `.proto`.',
      signals:
        'The change starts at the deploy time of the writer. The callers that recompiled with the new `.proto` show normal values. The diff of the `.proto` shows a deleted field and a new field with the same number.',
      fix: 'Restore the old field. Move the new field to a new number. Add `reserved 4; reserved "discount_cents";`. Add `buf breaking` to CI.',
    },
    {
      title: 'Calls hang with no deadline',
      symptom: 'Upstream callers time out, but the pricing client logs no error.',
      signals:
        'The active-calls gauge on the client increases with no limit. `DEADLINE_EXCEEDED` never appears in the logs. Event-loop lag stays low, because the calls wait and use no CPU.',
      fix: 'Set a deadline on each call, below the timeout of the caller. Alert on the active-calls gauge.',
    },
  ],
  drill: {
    id: '08.1.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['a', 'b'],
    prompt:
      'An agent prepared the pricing v1.8 change: a `.proto` diff, the orders client, and the Terraform for the pricing balancer. Pricing autoscales from 4 to 8 tasks during sales. Orders has a 300 ms budget for each request. Mark the lines that block approval.',
    artifact: {
      title: 'pricing v1.8: pricing.proto, orders/pricing-client.ts, infra/pricing-lb.tf',
      language: 'text',
      lines: [
        '// pricing/v1/pricing.proto (diff applied; removed lines kept as comments)',
        'syntax = "proto3";',
        'package pricing.v1;',
        '',
        'message Quote {',
        '  string sku = 1;',
        '  string buyer_id = 2;           // was customer_id; no JSON or REST gateway clients',
        '  int64 unit_price_cents = 3;',
        '  // int64 discount_cents = 4;   removed: discounts move to promo-service',
        '  int64 loyalty_points = 4;      // new in v1.8',
        '  string currency = 5;',
        '}',
        '',
        '// orders/pricing-client.ts',
        "import * as grpc from '@grpc/grpc-js';",
        "import { PricingClient, type QuoteRequest, type Quote } from './gen/pricing/v1/pricing';",
        '',
        '// One shared channel per process; HTTP/2 multiplexes all calls on it.',
        'export const pricing = new PricingClient(',
        "  'pricing-nlb.internal.example.com:50051',",
        '  grpc.credentials.createSsl(),',
        "  { 'grpc.keepalive_time_ms': 30_000 },",
        ');',
        '',
        'export function getQuote(req: QuoteRequest): Promise<Quote> {',
        '  return new Promise((resolve, reject) => {',
        '    pricing.getQuote(req, { deadline: Date.now() + 150 }, (err, res) =>',
        '      err ? reject(err) : resolve(res!));',
        '  });',
        '}',
        '',
        '# infra/pricing-lb.tf',
        'resource "aws_lb" "pricing" {',
        '  name               = "pricing-internal"',
        '  internal           = true',
        '  load_balancer_type = "network"',
        '  subnets            = var.private_subnet_ids',
        '}',
        '',
        'resource "aws_lb_target_group" "pricing" {',
        '  name        = "pricing-grpc"',
        '  port        = 50051',
        '  protocol    = "TCP"',
        '  target_type = "ip"',
        '  vpc_id      = var.vpc_id',
        '}',
        '',
        'resource "aws_lb_listener" "pricing" {',
        '  load_balancer_arn = aws_lb.pricing.arn',
        '  port              = 50051',
        '  protocol          = "TCP"',
        '  default_action {',
        '    type             = "forward"',
        '    target_group_arn = aws_lb_target_group.pricing.arn',
        '  }',
        '}',
      ],
    },
    defects: [
      {
        lines: [9, 10],
        title: 'A deleted field number is reused, with no `reserved`',
        why: 'Field 4 keeps the same wire type (varint). Billing and other callers with the old `.proto` decode loyalty points as `discount_cents`, with no error. Callers deploy at different times, so old readers always exist for a while.',
        fix: 'Give the new field a new number: `int64 loyalty_points = 6;`. Add `reserved 4; reserved "discount_cents";`. Run `buf breaking` in CI.',
      },
      {
        lines: [20, 22, 36, 43, 51],
        title: 'gRPC behind an L4 balancer, with no per-call spread',
        why: 'The NLB picks a task once per connection. Each orders process keeps one channel to one task. When pricing scales from 4 to 8 tasks, the new tasks get no calls, and the old tasks stay overloaded.',
        fix: 'Use an ALB with an HTTPS listener and a target group with `protocol_version = "GRPC"`. Or use client-side `round_robin` over all task addresses, and set `grpc.max_connection_age_ms` on the server.',
      },
    ],
    decoys: [
      {
        lines: [7],
        why: 'A rename keeps the number 2, so the wire format does not change. It breaks only JSON mapping and source code, and the note says no JSON clients exist. At most a minor finding.',
      },
      {
        lines: [27],
        why: 'A 150 ms deadline on each call is correct. It is shorter than the 300 ms budget of the orders request.',
      },
    ],
    explanation:
      'Both defects pass a quick read and tests in one environment. The reused number gives wrong values only when old and new readers mix during a deploy. The L4 pinning shows only after a scale-out. The rename and the deadline are correct.',
  },
  retrieval: [
    {
      id: '08.1.r1',
      type: 'choice',
      exercise: 'tradeoff',
      justify: true,
      proofs: ['c'],
      prompt:
        'A team builds a product catalog API. Partners call it from their own systems, and 90% of calls are reads that change once per hour. The team also wants a strict schema. Select the protocol and write your reason.',
      options: [
        {
          id: 'a',
          text: 'REST with JSON and an OpenAPI schema, with `Cache-Control` on the reads.',
          correct: true,
          why: 'Partners can call it with any HTTP tool. A CDN can cache the reads for up to one hour. OpenAPI gives the strict schema and generated clients.',
        },
        {
          id: 'b',
          text: 'gRPC, because the schema is strict and the bodies are smaller.',
          correct: false,
          why: 'Smaller bodies matter less than caching here. A CDN cannot cache gRPC calls, and every partner must generate code and use HTTP/2.',
        },
        {
          id: 'c',
          text: 'gRPC for partners and REST for internal callers.',
          correct: false,
          why: 'This puts the harder protocol on the side that you do not control. Internal callers are the ones that can use gRPC well.',
        },
        {
          id: 'd',
          text: 'GraphQL, because partners can select the fields they need.',
          correct: false,
          why: 'GraphQL requests usually go as `POST`, so CDN caching does not work without persisted queries. It also adds query-cost risk, which lesson 08.2 shows.',
        },
      ],
      explanation:
        'Select gRPC for internal, high-rate calls with generated clients. Select REST for public clients and cacheable reads. Write the reason that the other option does not fit.',
    },
    {
      id: '08.1.r2',
      type: 'choice',
      exercise: 'recall',
      multiple: true,
      proofs: ['b'],
      prompt:
        'A message has `string sku = 1; string customer_id = 2; int32 quantity = 3; int64 discount_cents = 4; string currency = 5;`. Old binary readers stay in production. Which changes break the wire contract, so that an old reader decodes a wrong value or loses a value that the writer sent? Select all that apply.',
      options: [
        {
          id: 'a',
          text: 'Add `string promo_code = 6;`.',
          correct: false,
          why: 'A new number is safe. Old readers skip the unknown field and keep it as unknown bytes.',
        },
        {
          id: 'b',
          text: 'Rename `customer_id` to `buyer_id`, number 2 unchanged.',
          correct: false,
          why: 'The wire format has no names. This is wire-compatible, but it breaks JSON mapping and the source code of callers.',
        },
        {
          id: 'c',
          text: 'Delete `discount_cents` and add `reserved 4; reserved "discount_cents";`.',
          correct: false,
          why: 'The writer no longer sends the field, and old readers see the default value `0`. The wire stays valid. Callers must stop using the field before the delete, and the reserved lines stop a later reuse.',
        },
        {
          id: 'd',
          text: 'Delete `discount_cents` and add `int64 loyalty_points = 4;`.',
          correct: true,
          why: 'Old readers decode the new value as a discount, with no error. This is the most dangerous change, because it is silent.',
        },
        {
          id: 'e',
          text: 'Change `string currency = 5;` to `int32 currency = 5;`.',
          correct: true,
          why: 'The wire type changes from length-delimited to varint. Old readers lose the value or fail to parse.',
        },
        {
          id: 'f',
          text: 'Change `int32 quantity = 3;` to `int64 quantity = 3;`. All values stay below 10,000.',
          correct: false,
          why: '`int32` and `int64` share the varint wire type. Old readers truncate only values above 32 bits, and none exist here.',
        },
      ],
      explanation:
        'Check numbers and wire types, not names. A reuse is worse than a type change, because a type change often fails loudly and a reuse never does.',
    },
    {
      id: '08.1.r3',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'Twelve orders tasks call pricing through an NLB, one gRPC connection each. Pricing scales from 6 to 12 tasks. The pricing server sets `grpc.max_connection_age_ms` to 300,000 with jitter. What happens to the load on the 6 new tasks?',
      options: [
        {
          id: 'a',
          text: 'It increases over about 5 minutes, as each client connection reaches its age and reconnects through the NLB.',
          correct: true,
          why: 'The server closes each connection after about 5 minutes. Each reconnect is a new flow, and the NLB can place it on a new task. Load evens out over one age period.',
        },
        {
          id: 'b',
          text: 'It increases at once, because the NLB moves half of the connections.',
          correct: false,
          why: 'An NLB never moves an open connection. Only new connections can land on new tasks.',
        },
        {
          id: 'c',
          text: 'It stays at zero until the old tasks fail their health checks.',
          correct: false,
          why: 'The maximum connection age forces reconnects. Without it, this answer would be close to correct.',
        },
        {
          id: 'd',
          text: 'It becomes exactly equal on all 12 tasks after 5 minutes.',
          correct: false,
          why: 'With 12 connections and 12 tasks, the flow hash can place two connections on one task and none on another. Per-connection balancing with few connections is never exact.',
        },
      ],
      explanation:
        'A maximum connection age makes L4 balancing work slowly and roughly. Per-call balancing at L7, or client-side balancing, spreads load at once.',
    },
    {
      id: '08.1.r4',
      type: 'match',
      exercise: 'label',
      proofs: ['a'],
      diagramId: 'd08-1-grpc-call',
      prompt: 'Match each part of a gRPC call to the place where it travels on the HTTP/2 stream.',
      pairs: [
        { id: 'a', left: '`:path /pricing.v1.Pricing/GetQuote`', right: 'Request HEADERS frame, as the method route' },
        { id: 'b', left: '`grpc-timeout: 150m`', right: 'Request headers, as the remaining deadline' },
        { id: 'c', left: 'The Protocol Buffers message', right: 'DATA frames, with a 5-byte length prefix' },
        { id: 'd', left: '`grpc-status: 14`', right: 'Trailers: the last HEADERS frame of the response' },
        { id: 'e', left: 'HTTP status `200`', right: 'Response HEADERS frame, before any data' },
      ],
      explanation:
        'The status comes last, in the trailers. This is why a call can fail after an HTTP `200`, and why gRPC metrics must read `grpc-status`.',
    },
    {
      id: '08.1.r5',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'Orders calls `CreatePayment` on a payments service over gRPC with a 200 ms deadline. The call ends with `DEADLINE_EXCEEDED`. The method has no idempotency key. What can the orders service know?',
      options: [
        {
          id: 'a',
          text: 'Nothing about the payment: the server can still complete it after the client stopped waiting.',
          correct: true,
          why: 'A deadline ends the wait of the client. The server may have finished the work, or may finish it later. A blind retry can charge twice.',
        },
        {
          id: 'b',
          text: 'The payment failed, because the server cancels all work at the deadline.',
          correct: false,
          why: 'The server sees the cancellation only if its code checks it. A database commit already in flight still completes.',
        },
        {
          id: 'c',
          text: 'The payment succeeded, because a timeout means that the server was busy with it.',
          correct: false,
          why: 'The server can also have failed, or never received the call. The outcome is unknown.',
        },
        {
          id: 'd',
          text: 'It can retry safely, because gRPC retries are idempotent by default.',
          correct: false,
          why: 'gRPC has no built-in idempotency. Safety depends on the method contract, for example an idempotency key.',
        },
      ],
      explanation:
        'DEADLINE_EXCEEDED is an unknown outcome. Retry only idempotent methods, or add an idempotency key to the contract.',
    },
    {
      id: '08.1.r6',
      type: 'defect',
      exercise: 'review',
      proofs: ['b'],
      prompt:
        'In pricing v1.8, the `Quote` message has fields 1 to 5, and field 4 is `int64 discount_cents`. An agent wrote v1.9: it deletes field 4 and adds three new fields. Old readers stay in production during the rollout. Mark the lines that block approval, or approve the change if it is clean.',
      artifact: {
        title: 'pricing/v1/pricing.proto (v1.9)',
        language: 'text',
        lines: [
          'syntax = "proto3";',
          'package pricing.v1;',
          '',
          'enum PriceSource {',
          '  PRICE_SOURCE_UNSPECIFIED = 0;',
          '  PRICE_SOURCE_LIST = 1;',
          '  PRICE_SOURCE_CONTRACT = 2;',
          '}',
          '',
          'message Quote {',
          '  reserved 4;',
          '  reserved "discount_cents";',
          '  string sku = 1;',
          '  string buyer_id = 2;',
          '  int64 unit_price_cents = 3;',
          '  string currency = 5;',
          '  int64 loyalty_points = 6;',
          '  optional int64 tax_cents = 7;   // 0 is a valid tax amount',
          '  PriceSource source = 8;',
          '}',
        ],
      },
      defects: [],
      explanation:
        'Approve. Field 4 and its name are reserved. The new fields use new numbers 6, 7, and 8. `optional` on `tax_cents` lets readers tell a zero tax from a missing value. The enum starts with `PRICE_SOURCE_UNSPECIFIED = 0`. Lines 11 and 18 look unusual, but they are the correct patterns.',
    },
  ],
  checklist: [
    'Every deleted field has `reserved` for its number and its name.',
    'Every new field uses a new number, and a field whose `0` has a meaning uses `optional`.',
    'The balancer balances each call, or the client balances. If the path is L4 only, the server sets a maximum connection age.',
    'Every client call sets a deadline that is shorter than the timeout of the caller.',
    'Metrics and alerts count `grpc-status` per method, not only HTTP status codes.',
    'The decision note states why REST does not fit, or why gRPC does not fit.',
  ],
  glossary: [
    'grpc',
    'protocol-buffers',
    'field-number',
    'reserved-field',
    'field-presence',
    'grpc-status-code',
    'rpc-deadline',
    'client-side-load-balancing',
    'max-connection-age',
  ],
};
