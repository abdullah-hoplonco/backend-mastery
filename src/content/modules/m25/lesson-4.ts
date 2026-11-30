import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'otel-api',
    term: 'OpenTelemetry API',
    definition:
      'The interfaces that application code and libraries call to make spans, metrics, and logs. With no SDK installed, the calls do nothing, so a library can depend on it safely.',
  },
  {
    id: 'otel-sdk',
    term: 'OpenTelemetry SDK',
    definition:
      'The implementation of the API in the process: providers, samplers, span processors, metric readers, and exporters. Configuration of the SDK decides what leaves the process.',
  },
  {
    id: 'instrumentation-library',
    term: 'Instrumentation library',
    definition:
      'A package that makes spans and metrics for a common library with no change to your code. Examples: an HTTP server, a PostgreSQL client, or the AWS SDK.',
  },
  {
    id: 'resource-attribute',
    term: 'Resource attribute',
    definition:
      'An attribute that names the source of all telemetry from one process: `service.name`, `service.version`, `deployment.environment.name`, and host or cloud details.',
  },
  {
    id: 'otlp',
    term: 'OTLP',
    definition:
      'The OpenTelemetry Protocol. It carries traces, metrics, and logs on port 4317 (gRPC) or 4318 (HTTP). Most backends and collectors accept it.',
  },
  {
    id: 'otel-collector',
    term: 'OpenTelemetry Collector',
    definition:
      'A separate process that receives telemetry, processes it, and exports it to one or more backends. It runs as an agent per host or as a gateway pool.',
    aws: 'AWS Distro for OpenTelemetry (ADOT) Collector',
    gcp: 'Google-Built OpenTelemetry Collector',
    azure: 'OpenTelemetry Collector (contrib) with the Azure Monitor exporter',
  },
  {
    id: 'collector-receiver',
    term: 'Receiver (Collector)',
    definition: 'The Collector component that accepts data, for example `otlp` on ports 4317 and 4318. From Collector 0.104, it binds to `localhost` by default.',
  },
  {
    id: 'collector-processor',
    term: 'Processor (Collector)',
    definition:
      'A Collector component that changes data in a pipeline, in the listed order: `memory_limiter`, attribute edits, sampling, `batch`.',
  },
  {
    id: 'collector-exporter',
    term: 'Exporter (Collector)',
    definition: 'The Collector component that sends data to a backend or to another Collector, with a sending queue and retries.',
  },
  {
    id: 'collector-connector',
    term: 'Connector (Collector)',
    definition:
      'A Collector component that is the exporter of one pipeline and the receiver of another. `spanmetrics` reads spans and makes request and error metrics.',
  },
  {
    id: 'collector-pipeline',
    term: 'Pipeline (Collector)',
    definition: 'One path for one signal type in the Collector: receivers, then processors in order, then exporters.',
  },
  {
    id: 'collector-agent',
    term: 'Agent (Collector)',
    definition:
      'A Collector on each host, next to the services. It gives low export latency and adds host details. The Kubernetes form is a DaemonSet (22.x).',
  },
  {
    id: 'collector-gateway',
    term: 'Gateway (Collector)',
    definition:
      'A pool of Collectors behind a load balancer that all agents send to. It holds backend credentials and does central work such as tail sampling.',
  },
  {
    id: 'memory-limiter',
    term: '`memory_limiter`',
    definition:
      'The Collector processor that refuses new data when memory passes a limit, so the process does not crash. It must be the first processor in each pipeline.',
  },
  {
    id: 'sending-queue',
    term: 'Sending queue',
    definition:
      'The buffer in a Collector exporter that holds batches while the backend is slow or down. When it is full, new data is dropped.',
  },
  {
    id: 'parent-based-sampler',
    term: '`ParentBased` sampler',
    definition:
      'A sampler that follows the sampled flag of the parent span, and uses a root sampler only for new traces. It keeps traces complete across services.',
  },
  {
    id: 'trace-id-ratio-sampler',
    term: 'Trace ID ratio sampler',
    definition:
      'A sampler that keeps a fixed share of traces, decided from the trace ID. Every service that uses the same ratio makes the same decision for the same trace.',
  },
  {
    id: 'decision-wait',
    term: 'Decision wait',
    definition:
      'The time that the `tail_sampling` processor holds the spans of a trace before it applies the policies. The default is 30 s.',
  },
  {
    id: 'loadbalancing-exporter',
    term: '`loadbalancing` exporter',
    definition:
      'A Collector exporter that routes data by a key, usually the trace ID, to a set of Collectors. All spans of one trace reach the same sampling instance.',
  },
  {
    id: 'spanmetrics-connector',
    term: '`spanmetrics` connector',
    definition:
      'A Collector connector that makes request count, error count, and duration histogram metrics from spans. Place it before sampling, or the metrics undercount.',
  },
  {
    id: 'adot',
    term: 'ADOT',
    definition:
      'AWS Distro for OpenTelemetry: an AWS build of the Collector and SDKs with AWS exporters. Check which components it includes before you design on it.',
    aws: 'AWS Distro for OpenTelemetry',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd25-otel-parts',
    title: 'Parts of OpenTelemetry',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'app', kind: 'process', label: 'app code', col: 0, row: 0 },
      { id: 'api', kind: 'note', label: 'API', sub: 'interfaces', col: 1, row: 0 },
      { id: 'ins', kind: 'process', label: 'instrumentation', sub: 'http, pg, sqs', col: 0, row: 1 },
      { id: 'sdk', kind: 'process', label: 'SDK', sub: 'sampler, exporter', col: 1, row: 1 },
      { id: 'col', kind: 'service', label: 'Collector', col: 2, row: 1 },
      { id: 'ts', kind: 'datastore', label: 'trace store', col: 3, row: 0 },
      { id: 'ms', kind: 'datastore', label: 'metric store', col: 3, row: 1 },
      { id: 'ls', kind: 'datastore', label: 'log store', col: 3, row: 2 },
    ],
    edges: [
      { id: 'e1', from: 'app', to: 'api', kind: 'sync', label: 'calls' },
      { id: 'e2', from: 'ins', to: 'api', kind: 'sync', label: 'calls' },
      { id: 'e3', from: 'api', to: 'sdk', kind: 'link', label: 'implements' },
      { id: 'e4', from: 'sdk', to: 'col', kind: 'async', label: 'OTLP' },
      { id: 'e5', from: 'col', to: 'ts', kind: 'async' },
      { id: 'e6', from: 'col', to: 'ms', kind: 'async' },
      { id: 'e7', from: 'col', to: 'ls', kind: 'async' },
    ],
    groups: [{ id: 'g', label: 'service process', col: 0, row: 0, w: 2, h: 2 }],
  },
  {
    id: 'd25-collector-pipeline',
    title: 'Trace pipeline of a gateway Collector',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'rc', kind: 'process', label: 'receiver', sub: 'otlp', col: 0, row: 0 },
      { id: 'ml', kind: 'process', label: 'memory_limiter', sub: 'first', col: 1, row: 0 },
      { id: 'ts', kind: 'process', label: 'tail_sampling', sub: 'policies', col: 2, row: 0 },
      { id: 'bt', kind: 'process', label: 'batch', sub: 'after sampling', col: 3, row: 0 },
      { id: 'ex', kind: 'process', label: 'exporter', sub: 'queue + retry', col: 3, row: 1 },
      { id: 'be', kind: 'external', label: 'trace backend', col: 3, row: 2 },
    ],
    edges: [
      { id: 'p1', from: 'rc', to: 'ml', kind: 'sync' },
      { id: 'p2', from: 'ml', to: 'ts', kind: 'sync' },
      { id: 'p3', from: 'ts', to: 'bt', kind: 'sync' },
      { id: 'p4', from: 'bt', to: 'ex', kind: 'sync' },
      { id: 'p5', from: 'ex', to: 'be', kind: 'async', label: 'OTLP' },
    ],
    groups: [{ id: 'g', label: 'gateway collector', col: 0, row: 0, w: 4, h: 2 }],
  },
  {
    id: 'd25-head-sampling',
    title: 'Head sampling decides at the root',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'r', kind: 'service', label: 'checkout-api', sub: 'root, ratio 0.05', col: 0, row: 0 },
      { id: 'a', kind: 'service', label: 'pricing', sub: 'ParentBased', col: 1, row: 0 },
      { id: 'b', kind: 'service', label: 'payments', sub: 'ParentBased', col: 2, row: 0 },
      { id: 'n', kind: 'note', label: 'decision first', sub: 'outcome unknown', col: 0, row: 1 },
    ],
    edges: [
      { id: 's1', from: 'r', to: 'a', kind: 'sync', label: 'sampled=1' },
      { id: 's2', from: 'a', to: 'b', kind: 'sync', label: 'sampled=1' },
      { id: 's3', from: 'n', to: 'r', kind: 'link' },
    ],
  },
  {
    id: 'd25-tail-sampling',
    title: 'Two-tier tail sampling',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'a1', kind: 'process', label: 'agent host 1', col: 0, row: 0 },
      { id: 'a2', kind: 'process', label: 'agent host 2', col: 0, row: 2 },
      { id: 'lb', kind: 'balancer', label: 'loadbalancing', sub: 'key: traceID', col: 1, row: 1 },
      { id: 'ca', kind: 'service', label: 'sampler A', col: 2, row: 0 },
      { id: 'cb', kind: 'service', label: 'sampler B', col: 2, row: 1 },
      { id: 'cc', kind: 'service', label: 'sampler C', col: 2, row: 2 },
      { id: 'po', kind: 'note', label: 'policies', sub: 'errors, slow, 5%', col: 3, row: 1 },
    ],
    edges: [
      { id: 'x1', from: 'a1', to: 'lb', kind: 'async', label: 'spans' },
      { id: 'x2', from: 'a2', to: 'lb', kind: 'async', label: 'spans' },
      { id: 'ya', from: 'lb', to: 'ca', kind: 'async' },
      { id: 'yb', from: 'lb', to: 'cb', kind: 'async', label: 'trace 4bf9' },
      { id: 'yc', from: 'lb', to: 'cc', kind: 'async' },
      { id: 'zb', from: 'cb', to: 'po', kind: 'link' },
    ],
    steps: [
      {
        caption: 'The agents on two hosts send spans of the same trace `4bf9` to the `loadbalancing` exporter tier.',
        active: ['a1', 'a2', 'lb', 'x1', 'x2'],
        packet: 'x1',
      },
      {
        caption: 'The exporter hashes the trace ID. Every span of `4bf9` goes to sampler B, from every host.',
        active: ['lb', 'cb', 'yb'],
        packet: 'yb',
      },
      {
        caption: 'Sampler B holds the trace for the decision wait, then applies the policies to the complete trace.',
        active: ['cb', 'po', 'zb'],
      },
      {
        caption: 'Without routing by trace ID, spans of `4bf9` land on A and C. Each sampler sees part of the trace and decides alone.',
        active: ['lb', 'ca', 'cc', 'ya', 'yc'],
        failed: ['ca', 'cc'],
      },
    ],
  },
  {
    id: 'd25-metrics-before-sampling',
    title: 'Count before you sample',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'rc', kind: 'process', label: 'otlp receiver', col: 0, row: 0 },
      { id: 'sm', kind: 'process', label: 'spanmetrics', sub: 'all spans', col: 1, row: 0 },
      { id: 'ms', kind: 'datastore', label: 'metric store', sub: '100% counted', col: 2, row: 0 },
      { id: 'ts', kind: 'process', label: 'tail_sampling', sub: 'keeps ~6%', col: 1, row: 1 },
      { id: 'tr', kind: 'datastore', label: 'trace store', col: 2, row: 1 },
    ],
    edges: [
      { id: 'f1', from: 'rc', to: 'sm', kind: 'sync' },
      { id: 'f2', from: 'sm', to: 'ms', kind: 'async', label: 'RED metrics' },
      { id: 'f3', from: 'rc', to: 'ts', kind: 'sync' },
      { id: 'f4', from: 'ts', to: 'tr', kind: 'async', label: 'kept traces' },
    ],
  },
];

export const lesson: Lesson = {
  id: '25.4',
  title: 'OpenTelemetry: SDK, collector, exporters',
  minutes: 25,
  objectives: [
    'Label the components on a telemetry pipeline diagram, and select a sampling strategy with a written reason.',
    'Predict incomplete tail-sampling decisions when the spans of one trace reach different Collector instances.',
    'Estimate the Collector memory that tail sampling needs from span rate and decision wait.',
  ],
  pretest: [
    {
      id: '25.4.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'Errors are 0.5% of checkout traces. The root service uses head sampling at 5%. Of all error traces, what share does the backend keep?',
      options: [
        {
          id: 'a',
          text: 'About 5%, because the decision is made before anybody knows the trace will fail.',
          correct: true,
          why: 'Head sampling picks traces at random at the start. Error traces are kept at the same 5% rate as all others.',
        },
        {
          id: 'b',
          text: '100%, because the SDK always keeps errors.',
          correct: false,
          why: 'No head sampler can know the outcome at the start. Only tail sampling can select by status.',
        },
        {
          id: 'c',
          text: '0.5%.',
          correct: false,
          why: '0.5% is the error share of all traffic. The sampler keeps 5% of the error traces, as of every other kind.',
        },
        {
          id: 'd',
          text: 'About 50%, because errors make more spans.',
          correct: false,
          why: 'The decision is per trace, from the trace ID, not per span. More spans do not change the odds.',
        },
      ],
      explanation: 'Head sampling is cheap and stateless, but it cannot select by an outcome that happens later.',
    },
    {
      id: '25.4.p2',
      type: 'choice',
      exercise: 'recall',
      prompt: 'Where does `memory_limiter` go in a Collector pipeline?',
      options: [
        {
          id: 'a',
          text: 'First, directly after the receivers.',
          correct: true,
          why: 'It must refuse data before any other component holds it in memory. Then overload makes senders retry, not the Collector crash.',
        },
        {
          id: 'b',
          text: 'Last, after `batch`.',
          correct: false,
          why: 'At the end, the data is already in memory in the earlier processors. The limit comes too late to prevent an OOM kill.',
        },
        {
          id: 'c',
          text: 'In the exporter config.',
          correct: false,
          why: 'It is a processor. Exporters have their own sending queue limit, which is a different control.',
        },
        {
          id: 'd',
          text: 'It is not needed when the host has enough memory.',
          correct: false,
          why: 'A backend outage fills queues and buffers without limit. Without the limiter, the Collector runs out of memory however large the host is.',
        },
      ],
      explanation: 'Order matters in a pipeline: `memory_limiter` first, sampling next, `batch` after sampling.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: '`checkout` runs at 3,000 requests/s with about 12 spans per trace. The tracing bill is $9,000 per month at 100% sampling.',
    },
    {
      kind: 'p',
      text: 'An agent adds tail sampling ("keep errors and slow traces, 5% of the rest") on 3 gateway Collectors behind a load balancer. After the change, 40% of the error traces in the backend miss spans. You must decide the sampling design and review the config.',
    },
  ],
  segments: [
    {
      id: '25.4.s1',
      heading: 'The parts',
      blocks: [
        {
          kind: 'p',
          text: 'The {{term:otel-api|API}} is what code calls. The {{term:otel-sdk|SDK}} implements it with providers, span processors, samplers, and exporters. {{term:instrumentation-library|Instrumentation libraries}} make spans and metrics for HTTP, SQL, and queue clients.',
        },
        {
          kind: 'p',
          text: '{{term:resource-attribute|Resource attributes}} name the source: `service.name`, `service.version`, `deployment.environment.name`. {{term:otlp|OTLP}} carries traces, metrics, and logs on port 4317 (gRPC) or 4318 (HTTP) to an {{term:otel-collector|OpenTelemetry Collector}}.',
        },
        { kind: 'diagram', diagramId: 'd25-otel-parts', caption: 'Code calls the API. The SDK decides what leaves the process.' },
        {
          kind: 'table',
          head: ['Collector distribution', 'Cloud', 'Check in review'],
          rows: [
            ['{{term:adot|ADOT}} Collector; the CloudWatch agent also accepts OTLP', 'AWS', 'Which components are included, for example `tail_sampling`'],
            ['Google-Built OpenTelemetry Collector', 'GCP', 'Same receiver, processor, exporter model'],
            ['Collector (contrib) with the Azure Monitor exporter', 'Azure', 'Exporter support for each signal'],
          ],
        },
      ],
    },
    {
      id: '25.4.s2',
      heading: 'The Collector pipeline',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:collector-pipeline|pipeline}} per signal has {{term:collector-receiver|receivers}}, {{term:collector-processor|processors}}, and {{term:collector-exporter|exporters}}. {{term:memory-limiter|`memory_limiter`}} goes first, so overload makes the Collector refuse data, not crash. `batch` goes after sampling.',
        },
        {
          kind: 'p',
          text: 'Each exporter has a {{term:sending-queue|sending queue}} and retries. When the backend is down, the queue fills and then drops data. A {{term:collector-connector|connector}} joins two pipelines, for example spans to metrics.',
        },
        { kind: 'diagram', diagramId: 'd25-collector-pipeline', caption: 'Processors run in the listed order.' },
        {
          kind: 'p',
          text: 'Two deployment forms exist. An {{term:collector-agent|agent}} per host gives low latency and local enrichment. A {{term:collector-gateway|gateway}} pool behind a load balancer does central sampling and holds the backend credentials in one place.',
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'A receiver on `0.0.0.0` behind a public load balancer accepts telemetry from anyone. Anyone can then send fake spans, or a flood that fills memory and the vendor bill. Keep each receiver private, or require an authenticator such as `bearertokenauth` with TLS. From Collector 0.104, receivers bind to `localhost` by default, but a config can change that.',
        },
        {
          kind: 'ask',
          question: 'The trace backend is down for 20 minutes. What does a gateway Collector do, and what do you watch?',
          answer:
            'The exporter retries and fills its sending queue. When the queue is full, it drops batches. Watch `otelcol_exporter_queue_size` against `otelcol_exporter_queue_capacity`. Also watch the counter `otelcol_exporter_send_failed_spans`, which current versions export with a `_total` suffix.',
        },
      ],
    },
    {
      id: '25.4.s3',
      heading: 'Head sampling',
      blocks: [
        {
          kind: 'p',
          text: 'With {{term:head-sampling|head sampling}}, the root service decides at the start, often with a {{term:trace-id-ratio-sampler|trace ID ratio sampler}}. A {{term:parent-based-sampler|`ParentBased`}} sampler makes children follow the decision of the parent, so traces are complete. It is cheap and stateless.',
        },
        { kind: 'diagram', diagramId: 'd25-head-sampling', caption: 'Children follow the flag. Nobody knows yet if the request will fail.' },
        {
          kind: 'notice',
          level: 'caution',
          text: 'The SDK default is `ParentBased(AlwaysOn)`, which keeps every trace. A service with no sampler config exports 100% of its spans.',
        },
      ],
    },
    {
      id: '25.4.s4',
      heading: 'Tail sampling',
      blocks: [
        {
          kind: 'p',
          text: 'With {{term:tail-sampling|tail sampling}}, the Collector holds all spans of a trace for a {{term:decision-wait|decision wait}}, 30 s by default. Then it applies policies: keep errors, keep latency over a threshold, keep a share of the rest.',
        },
        {
          kind: 'p',
          text: 'All spans of one trace must reach the same Collector instance. A first tier with the {{term:loadbalancing-exporter|`loadbalancing` exporter}} routes by trace ID to the sampling tier. The buffer costs memory: spans in memory = span rate × decision wait (Little\'s Law, 01.3).',
        },
        { kind: 'diagram', diagramId: 'd25-tail-sampling', caption: 'Step 4 shows the failure when the balancer does not route by trace ID.' },
        {
          kind: 'ask',
          question: 'A normal load balancer spreads connections over 3 sampling Collectors. What does each Collector see for one trace with spans from 4 services?',
          answer:
            'Each Collector sees only the spans that arrived on its connections. One may see the error span and keep its part. Another sees only fast spans and drops its part. The backend gets an error trace with missing spans.',
        },
      ],
    },
    {
      id: '25.4.s5',
      heading: 'Do not sample what you count',
      blocks: [
        {
          kind: 'p',
          text: 'Make request-rate and error-rate metrics before sampling. Use SDK metrics, or the {{term:spanmetrics-connector|`spanmetrics` connector}} before the sampler. Metrics made from sampled spans undercount by the sampling ratio, and the undercount changes when the policies change.',
        },
        { kind: 'diagram', diagramId: 'd25-metrics-before-sampling', caption: 'The metric branch sees all spans. The trace branch keeps a share.' },
      ],
    },
  ],
  worked: {
    title: 'Design sampling for checkout and size the tail-sampling tier',
    problem: [
      {
        kind: 'p',
        text: '`checkout`: 3,000 traces/s, 12 spans per trace, 0.5% errors, about 1% slower than 1.5 s. The bill is $9,000 per month at 100%. Select a strategy and size it.',
      },
    ],
    steps: [
      { text: 'Inputs: 3,000 traces/s × 12 spans = 36,000 spans/s.', fade: 0 },
      {
        text: 'Select tail sampling. Errors are 0.5% of traces, and head sampling at 5% would keep only 5% of them.',
        fade: 0,
      },
      {
        text: 'Spans in memory = 36,000 spans/s × 30 s ≈ 1.08 million. At about 1 KB per span in memory, that is about 1.1 GB, plus 50% headroom ≈ 1.65 GB.',
        fade: 1,
      },
      {
        text: 'Split over 3 sampling Collectors with a `loadbalancing` tier that routes by trace ID: about 550 MB of span buffer each.',
        fade: 0,
      },
      {
        text: '`num_traces`: each instance holds 1,000 traces/s × 30 s = 30,000 traces. If one instance fails, the other two hold 45,000 each. Set 100,000 per instance, above the default 50,000.',
        fade: 1,
      },
      {
        text: 'Kept share: 0.5% errors + about 1% slow + 5% of the rest ≈ 6.4%. The bill goes from about $9,000 to about $600 per month.',
        fade: 2,
      },
    ],
    result:
      'Tail sampling on 3 instances, routed by trace ID, with about 550 MB of span buffer each and `num_traces` sized for one failed instance. It keeps every error and slow trace for about 6% of the old cost.',
  },
  failureModes: [
    {
      title: 'Split traces',
      symptom: 'Kept error traces miss spans from some services. Some traces in the backend have no root.',
      signals:
        'The sampling Collectors sit behind a load balancer that does not route by trace ID. Each instance sees only part of each trace. About 40% of kept error traces are incomplete.',
      fix: 'Add a first tier with the `loadbalancing` exporter and `routing_key: traceID` in front of the sampling tier.',
    },
    {
      title: 'Collector overload',
      symptom: 'During a backend outage, the gateway Collectors restart and telemetry has gaps for all services.',
      signals:
        '`otelcol_exporter_queue_size` sits at capacity. `otelcol_exporter_send_failed_spans` rises. The Collector processes are OOM-killed.',
      fix: 'Put `memory_limiter` first, size the sending queue, and alert on refused and failed spans.',
    },
    {
      title: 'Early drop',
      symptom: 'Slow traces are missing even though a latency policy exists.',
      signals:
        'One sampling Collector gets 3,000 traces/s with a 30 s wait, so 90,000 traces are in the window. `num_traces` is the default 50,000, and traces leave the buffer before the decision.',
      fix: 'Set `num_traces` from rate × decision wait with headroom, and give the process the memory for it.',
    },
  ],
  drill: {
    id: '25.4.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt:
      'An agent built the gateway tier for tail sampling. It wrote one Collector config for 3 EC2 instances, and the Terraform for the load balancer and security group. Mark every line that blocks approval.',
    artifact: {
      title: 'gateway-collector.yaml and infra/collector.tf',
      language: 'yaml',
      lines: [
        '# gateway-collector.yaml (agent output). Same file on 3 EC2 instances behind the NLB.',
        'extensions:',
        '  health_check:',
        '    endpoint: 0.0.0.0:13133',
        'receivers:',
        '  otlp:',
        '    protocols:',
        '      grpc:',
        '        endpoint: 0.0.0.0:4317',
        '      http:',
        '        endpoint: 0.0.0.0:4318',
        'processors:',
        '  tail_sampling:',
        '    decision_wait: 30s',
        '    num_traces: 100000',
        '    policies:',
        '      - { name: errors, type: status_code, status_code: { status_codes: [ERROR] } }',
        '      - { name: slow, type: latency, latency: { threshold_ms: 1500 } }',
        '      - { name: rest, type: probabilistic, probabilistic: { sampling_percentage: 5 } }',
        '  batch:',
        '    send_batch_size: 8192',
        '    timeout: 5s',
        'exporters:',
        '  otlphttp/vendor:',
        '    endpoint: https://otlp.tracing-vendor.example',
        '    headers: { x-api-key: "${env:VENDOR_API_KEY}" }',
        '    sending_queue: { enabled: true, queue_size: 5000 }',
        '    retry_on_failure: { enabled: true, max_elapsed_time: 300s }',
        'service:',
        '  extensions: [health_check]',
        '  pipelines:',
        '    traces:',
        '      receivers: [otlp]',
        '      processors: [tail_sampling, batch]',
        '      exporters: [otlphttp/vendor]',
        '',
        '# infra/collector.tf',
        'resource "aws_lb" "otel" {',
        '  name               = "otel-gateway"',
        '  load_balancer_type = "network"',
        '  internal           = false',
        '  subnets            = module.vpc.public_subnets',
        '}',
        'resource "aws_security_group_rule" "otlp_in" {',
        '  type              = "ingress"',
        '  from_port         = 4317',
        '  to_port           = 4318',
        '  protocol          = "tcp"',
        '  cidr_blocks       = ["0.0.0.0/0"]',
        '  security_group_id = aws_security_group.collector.id',
        '}',
      ],
    },
    defects: [
      {
        lines: [1, 13, 40],
        title: 'Tail sampling with no routing by trace ID',
        why: 'The NLB spreads TCP connections, not trace IDs. Spans of one trace come from many hosts and land on different instances. Each instance decides on part of the trace, so kept traces miss spans.',
        fix: 'Add a first tier, the agents or a small gateway, with the `loadbalancing` exporter and `routing_key: traceID`. It resolves the sampling instances by DNS. Only that tier sends to the sampling instances.',
      },
      {
        lines: [34],
        title: 'No `memory_limiter` in the pipeline',
        why: 'Tail sampling holds about a million spans in memory. When the vendor is slow, the sending queue fills too. With no limiter, the process grows until the OOM killer stops it, and all buffered traces are lost.',
        fix: 'Add `memory_limiter` (for example `limit_percentage: 80`, `spike_limit_percentage: 20`) as the first processor: `[memory_limiter, tail_sampling, batch]`.',
      },
      {
        lines: [6, 9, 11, 41, 42, 49],
        title: 'Public OTLP receiver with no authentication',
        why: 'The NLB is internet-facing in public subnets, the security group allows `0.0.0.0/0`, and the receiver has no authenticator. Anyone can send fake telemetry or a flood that fills memory and the vendor bill.',
        fix: 'Set `internal = true` in private subnets, and allow only the VPC CIDR or the service security groups. If senders are outside the VPC, add an authenticator such as `bearertokenauth` on the receiver, with TLS.',
      },
    ],
    decoys: [
      {
        lines: [27, 28],
        why: 'A sending queue of 5,000 batches with retries is correct. It holds data through short backend outages. Size it against the memory limit.',
      },
      {
        lines: [26],
        why: 'The API key comes from an environment variable, not from the file. This is the correct way to give the Collector a backend credential.',
      },
    ],
    explanation:
      'The defects interact. The public receiver lets anyone add load, and the missing limiter turns load into a crash. The missing trace-ID routing makes the sampling wrong even on a quiet day. Each one alone passes a quick read, because the config is valid YAML that starts and exports.',
  },
  retrieval: [
    {
      id: '25.4.r1',
      type: 'match',
      exercise: 'label',
      proofs: ['b'],
      diagramId: 'd25-otel-parts',
      prompt: 'Match each part of an OpenTelemetry setup to its job. The diagram shows the first four parts.',
      pairs: [
        { id: 'a', left: 'API', right: 'Interfaces that code calls; no-op without an SDK' },
        { id: 'b', left: 'SDK', right: 'Samplers, span processors, and exporters in the process' },
        { id: 'c', left: 'Instrumentation library', right: 'Makes spans for HTTP, SQL, and queue clients' },
        { id: 'd', left: 'Collector', right: 'Receives OTLP, processes it, and exports to backends' },
        { id: 'e', left: 'Resource attribute', right: 'Names the source, such as `service.name`' },
      ],
      explanation:
        'In a review, the SDK config decides what leaves the process, and the Collector config decides what reaches the backend.',
    },
    {
      id: '25.4.r2',
      type: 'choice',
      exercise: 'tradeoff',
      justify: true,
      proofs: ['c'],
      prompt:
        'Decision note. `checkout` has 3,000 traces/s, 0.5% errors, and a $9,000 monthly tracing bill at 100%. The target is under $1,000 per month, and on-call needs every error trace. Which option do you select? Write the reason and the main cost of your choice.',
      options: [
        {
          id: 'a',
          text: 'Tail sampling in a gateway tier, routed by trace ID: keep errors, keep traces over 1.5 s, and 5% of the rest.',
          correct: true,
          why: 'It keeps every error and slow trace at about 6% of the volume. The cost is a stateful tier with about 1.65 GB of buffer and routing by trace ID.',
        },
        {
          id: 'b',
          text: 'Head sampling at 5% with `ParentBased`.',
          correct: false,
          why: 'It meets the cost target, but keeps only 5% of the error traces. On-call loses 95% of the evidence it needs.',
        },
        {
          id: 'c',
          text: 'Keep 100% and move to a cheaper vendor.',
          correct: false,
          why: 'A cheaper price does not change 36,000 spans/s. A nine-fold price cut is not realistic, and you still store 94% low-value traces.',
        },
        {
          id: 'd',
          text: 'Head sampling at 0.5%, the same as the error rate.',
          correct: false,
          why: 'This keeps 0.5% of the error traces. Matching the ratio to the error rate does not select the errors.',
        },
      ],
      explanation:
        'Head sampling controls cost with no state, but cannot select by outcome. Tail sampling selects by outcome, and you pay with memory, a routing tier, and up to 30 s of export delay.',
    },
    {
      id: '25.4.r3',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'A service has 2,000 traces/s with 20 spans per trace. The tail-sampling decision wait is 30 s, and each span takes about 1 KB in memory. Estimate the span buffer in GB, with no headroom.',
      unit: 'GB',
      answer: 1.2,
      tolerance: { kind: 'ratio', factor: 2 },
      steps: [
        'Span rate: 2,000 × 20 = 40,000 spans/s.',
        "Spans in memory (Little's Law): 40,000 × 30 s = 1,200,000 spans.",
        'Memory: 1,200,000 × 1 KB ≈ 1.2 GB. Add about 50% headroom when you size the instances.',
      ],
      explanation:
        'The buffer is rate × wait. A longer decision wait or more spans per trace grows memory in direct proportion.',
    },
    {
      id: '25.4.r4',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'Three sampling Collectors sit behind a round-robin load balancer. A trace has 12 spans from 4 services, and one span has status `ERROR`. The policy keeps errors and 5% of the rest. What does the backend most likely store?',
      options: [
        {
          id: 'a',
          text: 'Only the spans that reached the Collector with the error span. The other spans are kept only if their Collector picked them for the 5%.',
          correct: true,
          why: 'Each Collector decides on the spans it holds. Only one has the error span, so only that part is kept for sure.',
        },
        {
          id: 'b',
          text: 'The complete trace, because the error policy applies to the whole trace.',
          correct: false,
          why: 'The policy applies to the trace as each instance sees it. No instance sees the whole trace.',
        },
        {
          id: 'c',
          text: 'Nothing, because no Collector has a complete trace.',
          correct: false,
          why: 'Collectors do not wait for completeness. Each decides after the wait with what it has.',
        },
        {
          id: 'd',
          text: 'Three copies of the trace.',
          correct: false,
          why: 'Each span reaches one instance. No span is copied.',
        },
      ],
      explanation: 'Tail sampling needs every span of a trace on one instance. Route by trace ID before the sampling tier.',
    },
    {
      id: '25.4.r5',
      type: 'defect',
      exercise: 'review',
      proofs: ['b'],
      prompt:
        'An agent wrote the agent-tier Collector config that runs on each host and sends to the sampling tier. Mark every line that blocks approval, or approve it.',
      artifact: {
        title: 'agent-collector.yaml',
        language: 'yaml',
        lines: [
          'receivers:',
          '  otlp:',
          '    protocols:',
          '      grpc: { endpoint: localhost:4317 }',
          '      http: { endpoint: localhost:4318 }',
          'processors:',
          '  memory_limiter: { check_interval: 1s, limit_percentage: 75, spike_limit_percentage: 20 }',
          '  resourcedetection: { detectors: [env, ec2] }',
          '  batch: {}',
          'exporters:',
          '  loadbalancing:',
          '    routing_key: traceID',
          '    protocol:',
          '      otlp: { tls: { insecure: false }, timeout: 5s }',
          '    resolver:',
          '      dns: { hostname: sampling.otel.internal, port: 4317 }',
          'service:',
          '  pipelines:',
          '    traces:',
          '      receivers: [otlp]',
          '      processors: [memory_limiter, resourcedetection, batch]',
          '      exporters: [loadbalancing]',
        ],
      },
      defects: [],
      decoys: [
        {
          lines: [4, 5],
          why: 'The receiver binds to `localhost`. Services on the same host send to it, and nothing outside the host can reach it. This is correct for an agent.',
        },
        {
          lines: [21],
          why: 'There is no `tail_sampling` here. This is correct: the agent forwards every span, and the sampling tier decides on complete traces.',
        },
      ],
      explanation:
        'Approve. `memory_limiter` is first, the receiver is local only, and `loadbalancing` routes by trace ID over TLS to instances found by DNS. The missing sampler and the localhost binding look odd, but both are correct for the agent tier.',
    },
  ],
  checklist: [
    'All spans of one trace reach the same tail-sampling instance.',
    '`memory_limiter` is the first processor in each pipeline.',
    'Request and error metrics are made before sampling.',
    'Each OTLP receiver is private, or it requires authentication.',
    'Resource attributes name the service, the version, and the environment.',
  ],
  glossary: [
    'otel-api',
    'otel-sdk',
    'instrumentation-library',
    'resource-attribute',
    'otlp',
    'otel-collector',
    'collector-receiver',
    'collector-processor',
    'collector-exporter',
    'collector-connector',
    'collector-pipeline',
    'collector-agent',
    'collector-gateway',
    'memory-limiter',
    'sending-queue',
    'parent-based-sampler',
    'trace-id-ratio-sampler',
    'decision-wait',
    'loadbalancing-exporter',
    'spanmetrics-connector',
    'adot',
  ],
};
