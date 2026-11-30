import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'telemetry-event',
    term: 'Telemetry event',
    definition:
      'One measurement or log record that an agent on a customer host sends. Example: a metric value with a host name, a timestamp, and a sequence number.',
  },
  {
    id: 'ingest-gateway',
    term: 'Ingest gateway',
    definition:
      'The service that receives telemetry from agents over HTTP, authenticates them, validates events, and produces them to a log such as Kafka. Its reply tells the agent if it can drop its local copy.',
  },
  {
    id: 'per-agent-sequence-number',
    term: 'Per-agent sequence number',
    definition:
      'A counter that each agent puts in every event and increases by one. A gap in the stored sequence proves that the pipeline lost events after the agent sent them.',
  },
  {
    id: 'loss-point',
    term: 'Loss point',
    definition:
      'A place in a pipeline where an event that an earlier hop acknowledged can disappear. Examples: a memory buffer, a leader with `acks=1`, an offset commit before a sink write.',
  },
  {
    id: 'bounded-produce-buffer',
    term: 'Bounded produce buffer',
    definition:
      'A memory buffer in a producer or gateway with a fixed size limit. When it is full, the service blocks or rejects new events with `503` and `Retry-After`, so memory cannot grow without limit.',
  },
  {
    id: 'local-queue-full',
    term: 'Local: Queue full',
    definition:
      'The librdkafka error (`ERR__QUEUE_FULL`) when the local producer queue reaches `queue.buffering.max.messages` or `queue.buffering.max.kbytes`. It is a backpressure signal from the client library.',
  },
  {
    id: 'offset-store',
    term: 'Offset store (librdkafka)',
    definition:
      'The step that marks an offset as ready to commit. By default librdkafka stores the offset when it hands a message to the app. Auto commit then commits it before the app has finished the work.',
  },
  {
    id: 'offset-before-flush',
    term: 'Offset-before-flush',
    definition:
      'A consumer defect in which the committed offset moves past messages that are still in a memory buffer. A crash before the flush loses those messages, because the restart begins after them.',
  },
  {
    id: 'authenticated-tenant',
    term: 'Authenticated tenant',
    definition:
      'The tenant ID that the server derives from a verified credential, such as an API key lookup or a token claim. Only this value may decide where data is written or read.',
  },
  {
    id: 'tenant-spoofing',
    term: 'Tenant spoofing',
    definition:
      'An attack in which a caller puts another tenant ID in the request body or a parameter. The server trusts it over the authenticated tenant, so the caller reads or writes that tenant data.',
  },
  {
    id: 'schema-field-rename',
    term: 'Field rename (schema)',
    definition:
      'A schema change that gives a field a new name. In Avro without an alias, readers that expect the old name fail or lose the value, so the change breaks compatibility.',
  },
  {
    id: 'schema-type-change',
    term: 'Type change (schema)',
    definition:
      'A schema change that gives a field a new type, such as epoch milliseconds (long) to an ISO string. Unless the format defines a promotion, old and new readers cannot decode each other.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd36-ingest-system',
    title: 'ingest v2: proposed system',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'ag', kind: 'client', label: 'Tenant agents', sub: '1,200 tenants', col: 0, row: 0 },
      { id: 'nlb', kind: 'balancer', label: 'NLB', col: 1, row: 0 },
      { id: 'gw', kind: 'service', label: 'ingest-gw', sub: 'ECS Fargate', col: 2, row: 0 },
      { id: 'reg', kind: 'service', label: 'Schema registry', sub: 'AWS Glue', col: 3, row: 0 },
      { id: 'top', kind: 'queue', label: 'events.v1', sub: '48 partitions', col: 2, row: 1 },
      { id: 's3', kind: 'datastore', label: 'S3 Parquet', col: 0, row: 2 },
      { id: 'sink', kind: 'process', label: 'Sink consumer', sub: 'flush 60 s', col: 1, row: 2 },
      { id: 'alr', kind: 'process', label: 'Alert consumer', col: 3, row: 2 },
    ],
    edges: [
      { id: 'i1', from: 'ag', to: 'nlb', kind: 'sync', label: 'POST events' },
      { id: 'i2', from: 'nlb', to: 'gw', kind: 'sync' },
      { id: 'i3', from: 'gw', to: 'reg', kind: 'sync', label: 'schema' },
      { id: 'i4', from: 'gw', to: 'top', kind: 'async', label: 'produce' },
      { id: 'i5', from: 'top', to: 'sink', kind: 'async', label: 'consume' },
      { id: 'i6', from: 'top', to: 'alr', kind: 'async', label: 'consume' },
      { id: 'i7', from: 'sink', to: 's3', kind: 'sync', label: 'PUT file' },
    ],
    groups: [{ id: 'vpc', label: 'VPC, 3 zones', col: 1, row: 0, w: 3, h: 3 }],
    steps: [
      {
        caption: 'Agents send batches of events with their tenant API key. The NLB passes them to ingest-gw.',
        active: ['ag', 'nlb', 'gw', 'i1', 'i2'],
        packet: 'i1',
      },
      {
        caption: 'ingest-gw encodes each event with the registry schema and produces it to `events.v1` on Amazon MSK.',
        active: ['gw', 'reg', 'top', 'i3', 'i4'],
        packet: 'i4',
      },
      {
        caption: 'Two consumer groups read the topic: the sink writes Parquet files to S3, and the alert consumer runs alert rules.',
        active: ['top', 'sink', 'alr', 's3', 'i5', 'i6', 'i7'],
        packet: 'i5',
      },
    ],
  },
  {
    id: 'd36-loss-paths',
    title: 'Three loss points for acknowledged events',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'gw', kind: 'service', label: 'ingest-gw', sub: 'memory array', col: 0, row: 0 },
      { id: 'ld', kind: 'queue', label: 'Leader', sub: 'partition 17', col: 1, row: 0 },
      { id: 'fl', kind: 'queue', label: 'Follower', sub: 'in ISR', col: 2, row: 0 },
      { id: 'sk', kind: 'process', label: 'Sink consumer', sub: 'auto commit', col: 1, row: 1 },
      { id: 's3', kind: 'datastore', label: 'S3 Parquet', col: 2, row: 1 },
    ],
    edges: [
      { id: 'p1', from: 'gw', to: 'ld', kind: 'sync', label: 'acks=1' },
      { id: 'p2', from: 'ld', to: 'fl', kind: 'async', label: 'replicate' },
      { id: 'p3', from: 'ld', to: 'sk', kind: 'async', label: 'fetch' },
      { id: 'p4', from: 'sk', to: 's3', kind: 'sync', label: 'PUT every 60 s', labelSide: 'b' },
    ],
    steps: [
      {
        caption: 'Loss point 1: with `acks=1`, the leader confirms after its own write. The gateway has already told the agent `202`.',
        active: ['gw', 'ld', 'p1'],
        packet: 'p1',
      },
      {
        caption: 'The leader broker fails before the follower copies the messages. The new leader does not have them. `min.insync.replicas` never applied, because it works only with `acks=all`.',
        active: ['ld', 'fl', 'p2'],
        failed: ['p2', 'ld'],
      },
      {
        caption: 'Loss point 2: on `Local: Queue full`, the gateway pushes events into an unbounded array. Memory grows until the task is killed with exit code 137, and the array is gone.',
        active: ['gw'],
        failed: ['gw'],
      },
      {
        caption: 'Loss point 3: auto commit stores and commits offsets on delivery to the app. The sink flushes every 60 s. A crash loses the buffer, and the restart begins after it.',
        active: ['sk', 's3', 'p3', 'p4'],
        failed: ['p4'],
        packet: 'p3',
      },
    ],
  },
  {
    id: 'd36-tenant-key',
    title: 'Tenant spoofing and the hot partition',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'ag', kind: 'client', label: 'Agent', sub: 'API key of A', col: 0, row: 0 },
      { id: 'gw', kind: 'service', label: 'ingest-gw', col: 1, row: 0 },
      { id: 'pt', kind: 'queue', label: 'Partition 17', sub: 'key = tenantId', col: 2, row: 0 },
      { id: 'body', kind: 'note', label: 'Body field', sub: 'tenantId: B', col: 0, row: 1 },
      { id: 'tb', kind: 'datastore', label: 'Tenant B data', col: 2, row: 1 },
    ],
    edges: [
      { id: 't1', from: 'ag', to: 'gw', kind: 'sync', label: 'POST events' },
      { id: 't2', from: 'body', to: 'gw', kind: 'link', label: 'trusted' },
      { id: 't3', from: 'gw', to: 'pt', kind: 'async', label: 'key from body' },
      { id: 't4', from: 'pt', to: 'tb', kind: 'async', label: 'stored as B' },
    ],
    steps: [
      {
        caption: 'The API key of the agent maps to tenant A. The gateway checks the key and gets tenant A.',
        active: ['ag', 'gw', 't1'],
        packet: 't1',
      },
      {
        caption: 'The gateway then reads `tenantId` from the body, which says B. It uses that value and ignores the authenticated tenant.',
        active: ['body', 'gw', 't2'],
        failed: ['t2'],
      },
      {
        caption: 'The event lands in the data of tenant B. Tenant A can fill the dashboards and alerts of tenant B with false values.',
        active: ['gw', 'pt', 'tb', 't3', 't4'],
        failed: ['tb'],
        packet: 't4',
      },
      {
        caption: 'The same key decides the partition. `acme` sends 40% of all events, so one of 48 partitions gets 40% of the traffic.',
        active: ['pt'],
        failed: ['pt'],
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '36.6',
  title: 'Review: telemetry ingestion pipeline',
  format: 'capstone',
  minutes: 25,
  objectives: [
    'Find at least 80% of the planted defects, including an acks=1 producer, an event-schema break, and tenant spoofing, with at most one false blocker.',
    'Name each point where the pipeline loses an event that it acknowledged, and the setting that closes it.',
    'Predict the consumer lag on one partition from the share of the largest tenant.',
  ],
  pretest: [],
  scenario: [
    {
      kind: 'p',
      text: '`ingest` receives 300,000 {{term:telemetry-event|telemetry events}} per second on average from the agents of 1,200 tenants. One tenant, `acme`, sends 40% of all events.',
    },
    {
      kind: 'p',
      text: 'The proposal moves from direct database writes to Amazon MSK with an S3 Parquet archive. The doc claims "no data loss: replication factor 3 and `min.insync.replicas = 2`". You have 18 minutes.',
    },
  ],
  segments: [
    {
      id: '36.6.s1',
      heading: 'Brief: the system',
      blocks: [
        {
          kind: 'p',
          text: 'Agents post batches to an {{term:ingest-gateway}} on ECS Fargate behind an NLB. The gateway encodes events with an Avro schema from AWS Glue Schema Registry and produces them to one Kafka topic. Two consumer groups read it.',
        },
        { kind: 'diagram', diagramId: 'd36-ingest-system', caption: 'Step through the pipeline as the agent describes it.' },
      ],
    },
    {
      id: '36.6.s2',
      heading: 'Brief: the review rules',
      blocks: [
        {
          kind: 'list',
          items: [
            'The bundle has five artifacts: design doc, gateway code, producer and consumer configs, Terraform, and a schema diff.',
            'There is no location hint, and there is one decoy. For a defect across artifacts, one marked line of the chain is enough.',
            'Gate: at least 5 of 6 planted defects, with at most one false blocker.',
          ],
        },
        {
          kind: 'notice',
          level: 'note',
          text: 'Follow one event from the agent to S3. At each hop, ask: when does this hop say "done", and is the event durable at that moment? Then ask who decides the tenant of the event.',
        },
      ],
    },
  ],
  worked: {
    title: 'Debrief: model answer for the ingest review',
    problem: [
      {
        kind: 'p',
        text: 'The model answer has three {{term:loss-point|loss points}}, one trust-boundary defect, one contract break, and one scale defect. Step through the two chains first.',
      },
      { kind: 'diagram', diagramId: 'd36-loss-paths', caption: 'Each loss point drops events that an earlier hop already acknowledged.' },
      { kind: 'diagram', diagramId: 'd36-tenant-key', caption: 'One field from the body decides both the tenant and the partition.' },
      {
        kind: 'table',
        head: ['Schema change', 'Old consumer, new data', 'New consumer, old data (replay)'],
        rows: [
          ['`host` renamed to `hostname`, no alias', 'Fails: required field `host` missing', 'Fails: field `hostname` missing in old records'],
          ['`ts` long (millis) to string', 'Fails: cannot read string as long', 'Fails: cannot read long as string'],
          ['`labels` added with default `{}`', 'Works: field ignored', 'Works: default used'],
        ],
      },
      {
        kind: 'table',
        head: ['Planted defect', 'Severity', 'Source lesson'],
        rows: [
          ['`acks=1` with a "no data loss" claim', 'Blocker', '12.3'],
          ['Tenant ID from the request body', 'Blocker', '14.5'],
          ['Schema break with compatibility `NONE`', 'Blocker', '12.9'],
          ['Auto commit before the 60 s S3 flush', 'Blocker', '12.4'],
          ['Unbounded retry array in the gateway', 'Major', '26.4'],
          ['Partition key `tenantId` with a 40% tenant', 'Major', '12.5, 23.8'],
          ['Decoy: `linger.ms=20`, `compression.type=zstd`', 'No finding', '12.3'],
        ],
      },
    ],
    steps: [
      {
        text: 'Durability (blocker): the producer sets `acks=1`. A leader failure loses messages that followers did not copy. `min.insync.replicas = 2` applies only to `acks=all`, so the doc claim is false. The gateway also replies `202` before the delivery report.',
        fade: 0,
      },
      {
        text: 'Trust boundary (blocker): the gateway authenticates the key, then uses `tenantId` from the body. This is {{term:tenant-spoofing}}. Use only the {{term:authenticated-tenant}}.',
        fade: 1,
      },
      {
        text: 'Contract (blocker): the diff makes a {{term:schema-field-rename}} and a {{term:schema-type-change}}. Compatibility `NONE` lets the registry accept both, so old consumers and replays of old data fail.',
        fade: 1,
      },
      {
        text: 'Delivery (blocker): auto commit with the default {{term:offset-store}} commits offsets before the S3 flush. This is {{term:offset-before-flush}}: a crash loses up to 60 s per partition.',
        fade: 2,
      },
      {
        text: 'Backpressure (major): on {{term:local-queue-full}}, the gateway pushes events into an array with no limit. Use a {{term:bounded-produce-buffer}} and return `503` with `Retry-After`.',
        fade: 0,
      },
      {
        text: 'Scale (major): key `tenantId` puts 40% of 300,000 events/s, about 120,000/s, on one of 48 partitions. One partition has one consumer per group, so its lag grows.',
        fade: 0,
      },
      {
        text: 'Decision: change. The decoy `linger.ms=20` with zstd adds at most 20 ms and decreases bytes on the wire. Re-review needs `acks=all` with idempotence, auth-derived tenant IDs, `FULL_ALL` compatibility, and offsets committed after the S3 write.',
        fade: 2,
      },
    ],
    result:
      'Four blockers (acks, spoofing, schema, offsets) and two major defects (buffer, hot partition). The batching settings are correct. Decision: change.',
  },
  failureModes: [
    {
      title: 'Loss on a leader change with acks=1',
      symptom: 'After broker patching, some customers see holes in their metrics graphs.',
      signals:
        'The {{term:per-agent-sequence-number}} shows gaps for the patch window. The gateway access log shows `202` for the missing events. The MSK event log shows a leader change on the affected partitions.',
      fix: 'Set `acks=all` and `enable.idempotence=true` on the producer, keep `min.insync.replicas=2` on the topic, and reply `202` only after the delivery report.',
    },
    {
      title: 'Gateway out-of-memory kill',
      symptom: 'During a broker slowdown, gateway tasks restart and the events they held are gone.',
      signals:
        'Produce latency rises, and the producer returns `Local: Queue full`. Gateway memory grows 200 MB per minute. ECS shows the task stopped with exit code 137 (`OutOfMemoryError: Container killed due to memory usage`).',
      fix: 'Use a bounded buffer. When it is full, return `503` with `Retry-After`. The agents keep a disk buffer and retry with backoff.',
    },
    {
      title: 'Offset commit before the S3 flush',
      symptom: 'After a sink restart, the archive has a hole of about one minute for each partition.',
      signals:
        'Parquet files show a 60 s gap per partition at the restart time. The committed offset of the group is ahead of the last offset in the newest S3 file.',
      fix: 'Set `enable.auto.offset.store=false`. Store and commit offsets only after the S3 `PUT` succeeds. Name files by partition and offset range, so a rewrite after a crash is idempotent.',
    },
  ],
  drill: {
    id: '36.6.d',
    type: 'defect',
    exercise: 'review',
    proofs: ['b', 'a'],
    prompt:
      'Review the `ingest` v2 bundle: design doc, gateway code, client configs, Terraform, and schema diff. There is no location hint. Mark each line that is part of a defect. For a chain across artifacts, one line of the chain is enough.',
    artifact: {
      title: 'ingest v2: docs/design.md + gateway/server.ts + config/*.properties + infra/msk.tf + schema diff',
      language: 'markdown',
      lines: [
        '# ingest v2: design proposal (agent draft)',
        'Goal: move telemetry from direct PostgreSQL writes to Amazon MSK, with an S3 Parquet archive.',
        'Load: 300,000 events/s average from the agents of 1,200 tenants. Largest tenant: acme, 40%.',
        '',
        '## Flow',
        'Agents POST batches to ingest-gw (ECS Fargate, behind an NLB) with their tenant API key.',
        'ingest-gw encodes each event with the registry schema and produces it to topic events.v1.',
        'Partition key: tenantId, so that the events of each tenant stay in order.',
        'The sink consumer writes one Parquet file to S3 per partition every 60 s or 256 MB.',
        'The alert consumer runs alert rules in near real time.',
        '',
        '## Durability',
        'No data loss: the topic has replication factor 3 and min.insync.replicas = 2.',
        'When the producer queue is full, ingest-gw keeps events in memory and retries them.',
        '',
        '## Schema',
        'Subject events.v1-value in AWS Glue Schema Registry, Avro. v2 (diff below) improves names and time format.',
        'Compatibility mode NONE, so that we can move fast during the migration.',
        '',
        '## Operations',
        'Alarms: consumer lag above 1 million messages, broker disk above 75%, gateway 5xx above 1%.',
        'Rollout: dual write to PostgreSQL and Kafka for 2 weeks; compare counts per tenant per hour.',
        '',
        '```ts',
        '// gateway/server.ts',
        "import Fastify from 'fastify';",
        "import Kafka from '@confluentinc/kafka-javascript';",
        "import { authenticate } from './auth'; // API key -> { tenantId } or null",
        "import { encode } from './registry';",
        "import { loadProps } from './config';",
        '',
        "const producer = new Kafka.Producer(loadProps('config/producer.properties'));",
        'producer.connect();',
        'producer.setPollInterval(100);',
        'const retryBuffer: { key: string; value: Buffer }[] = [];',
        '',
        'type Batch = { tenantId: string; agentId: string; events: Record<string, unknown>[] };',
        '',
        'const app = Fastify({ bodyLimit: 5 * 1024 * 1024 });',
        "app.post('/v1/events', async (req, reply) => {",
        "  const auth = await authenticate(req.headers['x-api-key'] as string);",
        '  if (!auth) return reply.code(401).send();',
        '  const batch = req.body as Batch;',
        '  for (const ev of batch.events) {',
        "    const value = await encode('events.v1-value', { ...ev, tenantId: batch.tenantId });",
        '    try {',
        "      producer.produce('events.v1', null, value, batch.tenantId);",
        '    } catch (err) {',
        "      if (String(err).includes('Queue full')) retryBuffer.push({ key: batch.tenantId, value });",
        '      else throw err;',
        '    }',
        '  }',
        '  return reply.code(202).send({ accepted: batch.events.length });',
        '});',
        '',
        'setInterval(() => {',
        '  while (retryBuffer.length > 0) {',
        '    const m = retryBuffer[0];',
        "    try { producer.produce('events.v1', null, m.value, m.key); retryBuffer.shift(); }",
        '    catch { break; }',
        '  }',
        '}, 1000);',
        '',
        "app.listen({ host: '0.0.0.0', port: 8080 });",
        '```',
        '',
        '```properties',
        '# config/producer.properties (librdkafka)',
        'bootstrap.servers=b-1.ingest.kafka.us-east-1.amazonaws.com:9094,b-2.ingest.kafka.us-east-1.amazonaws.com:9094',
        'security.protocol=ssl',
        'client.id=ingest-gw',
        'acks=1',
        'linger.ms=20',
        'compression.type=zstd',
        'queue.buffering.max.kbytes=1048576',
        '',
        '# config/sink-consumer.properties (librdkafka)',
        'group.id=ingest-sink',
        'enable.auto.commit=true',
        'auto.commit.interval.ms=5000',
        'auto.offset.reset=earliest',
        'partition.assignment.strategy=cooperative-sticky',
        '```',
        '',
        '```hcl',
        '# infra/msk.tf (excerpt)',
        'resource "aws_msk_configuration" "ingest" {',
        '  name           = "ingest-kafka"',
        '  kafka_versions = ["3.7.x"]',
        '  server_properties = <<-EOT',
        '    default.replication.factor=3',
        '    min.insync.replicas=2',
        '    unclean.leader.election.enable=false',
        '    auto.create.topics.enable=false',
        '  EOT',
        '}',
        '',
        'resource "kafka_topic" "events_v1" {',
        '  name               = "events.v1"',
        '  partitions         = 48',
        '  replication_factor = 3',
        '  config = {',
        '    "retention.ms"        = "259200000"',
        '    "min.insync.replicas" = "2"',
        '  }',
        '}',
        '',
        'resource "aws_glue_schema" "events_v1" {',
        '  schema_name       = "events.v1-value"',
        '  registry_arn      = aws_glue_registry.telemetry.arn',
        '  data_format       = "AVRO"',
        '  compatibility     = "NONE"',
        '  schema_definition = file("${path.module}/schemas/telemetry-event-v2.avsc")',
        '}',
        '```',
        '',
        '```diff',
        '--- schemas/telemetry-event-v1.avsc',
        '+++ schemas/telemetry-event-v2.avsc',
        ' { "type": "record", "name": "TelemetryEvent", "namespace": "com.example.telemetry",',
        '   "fields": [',
        '     { "name": "tenantId", "type": "string" },',
        '     { "name": "agentId",  "type": "string" },',
        '     { "name": "seq",      "type": "long" },',
        '-    { "name": "host",     "type": "string" },',
        '+    { "name": "hostname", "type": "string" },',
        '     { "name": "metric",   "type": "string" },',
        '     { "name": "value",    "type": "double" },',
        '-    { "name": "ts",       "type": { "type": "long", "logicalType": "timestamp-millis" } }',
        '+    { "name": "ts",       "type": "string" },',
        '+    { "name": "labels",   "type": { "type": "map", "values": "string" }, "default": {} }',
        '   ]',
        ' }',
        '```',
      ],
    },
    defects: [
      {
        lines: [13, 72, 53],
        title: '`acks=1` with a "no data loss" claim',
        why: 'With `acks=1`, the leader confirms after its own write. If it fails before a follower copies the batch, the batch is gone. `min.insync.replicas` applies only to `acks=all`, so the topic setting does not protect these writes.',
        fix: 'Set `acks=all` and `enable.idempotence=true`. Keep `min.insync.replicas=2`. Reply `202` only after the delivery report confirms the batch.',
      },
      {
        lines: [45],
        title: 'Tenant ID taken from the request body',
        why: 'The gateway authenticates the API key, but then writes `batch.tenantId` from the body into each event and uses it as the key. Tenant A can write events into the data of tenant B.',
        fix: 'Use `auth.tenantId` for the event field and the key. Reject a batch whose body `tenantId` differs from the authenticated tenant, and log it as a security event.',
      },
      {
        lines: [18, 112, 125, 126, 129, 130],
        title: 'Schema break accepted with compatibility `NONE`',
        why: 'The diff renames `host` with no alias and changes `ts` from long to string. With `NONE`, the registry accepts it. Old consumers fail on new events, and new consumers fail when they replay old data from S3.',
        fix: 'Set compatibility to `FULL_ALL`, because old consumers read new events and new consumers replay old data. Keep `host` and `ts` as they are. Add `hostname` and a string time as new optional fields with defaults, or publish a new topic version.',
      },
      {
        lines: [9, 79],
        title: 'Auto commit before the 60 s S3 flush',
        why: 'With auto commit, librdkafka stores each offset when the app receives the message and commits it every 5 s. The sink holds up to 60 s of events in memory. A crash loses them, and the restart begins after them.',
        fix: 'Set `enable.auto.offset.store=false`. Store and commit offsets only after the S3 `PUT` succeeds. Name files by partition and offset range, so a rewrite is idempotent.',
      },
      {
        lines: [14, 35, 49],
        title: 'Unbounded retry array in the gateway',
        why: 'On `Local: Queue full`, events go into an array with no limit, and the gateway still replies `202`. During a broker slowdown, memory grows until ECS kills the task with exit code 137, and all buffered events are lost.',
        fix: 'Remove the array. When the producer queue is full, return `503` with `Retry-After`, so the agents keep the events in their disk buffer.',
      },
      {
        lines: [8, 47],
        title: 'Partition key `tenantId` with one tenant at 40%',
        why: 'All events of `acme`, about 120,000 per second, go to one of 48 partitions. One partition has one consumer per group, so its lag grows while the other partitions are idle.',
        fix: 'Key by `tenantId` plus a hash of the agent or device ID into sub-keys for large tenants, if order per device is enough. Write the order guarantee in the event contract.',
      },
    ],
    decoys: [
      {
        lines: [73, 74],
        why: '`linger.ms=20` lets the producer fill larger batches for at most 20 ms, and zstd decreases the bytes on the wire and on disk. The delay is small and bounded. This is correct.',
      },
    ],
    explanation:
      'Four blockers and two major defects. Three defects cross artifacts: the doc claim against `acks=1`, the doc flush interval against auto commit, and the schema diff against compatibility `NONE`. The batching settings are correct. Decision: change.',
  },
  retrieval: [
    {
      id: '36.6.r1',
      type: 'numeric',
      exercise: 'predict',
      proofs: ['a', 'd'],
      prompt:
        'A topic receives 300,000 events per second, keyed by tenant ID. One tenant sends 40% of all events. The sink consumer drains at most 35,000 events per second from one partition. How fast does the lag grow on the partition of that tenant, in events per second?',
      unit: 'events/s',
      answer: 85000,
      tolerance: { kind: 'abs', value: 5000 },
      steps: [
        'Events of the tenant: 300,000 × 0.40 = 120,000 per second, all on one partition.',
        'Drain: 35,000 per second, because one partition has one consumer in a group.',
        'Lag growth: 120,000 − 35,000 = 85,000 events per second.',
      ],
      explanation:
        'More consumers do not help one partition. Spread the large tenant over sub-keys, or give it more partitions of its own.',
    },
    {
      id: '36.6.r2',
      type: 'order',
      exercise: 'order',
      proofs: ['b', 'c'],
      prompt: 'Rank these review results for a telemetry pipeline from the most severe to the least severe.',
      items: [
        { id: 'a', text: 'The gateway takes the tenant ID from the request body, so one tenant can write into the data of another.' },
        { id: 'b', text: 'The producer uses `acks=1`, so a leader failure silently loses acknowledged events.' },
        { id: 'c', text: 'Failed produce calls go into an unbounded memory array in the gateway.' },
        { id: 'd', text: 'The producer sets `linger.ms=20`, which adds up to 20 ms of delay.' },
      ],
      explanation:
        'Cross-tenant writes break isolation and trust, so they are first. Silent loss of acknowledged data comes next. The unbounded array causes loss only under a slowdown. The linger setting is not a defect.',
    },
    {
      id: '36.6.r3',
      type: 'choice',
      multiple: true,
      exercise: 'review',
      proofs: ['b', 'a'],
      prompt: 'A pipeline loses acknowledged events at three points. Select every change that closes one of these loss points.',
      options: [
        {
          id: 'a',
          text: 'Producer `acks=all` with `enable.idempotence=true`, and `min.insync.replicas=2` on the topic.',
          correct: true,
          why: 'The broker confirms only after the in-sync replicas have the batch, and idempotence stops duplicates from producer retries.',
        },
        {
          id: 'b',
          text: 'A bounded gateway buffer that returns `503` with `Retry-After` when it is full.',
          correct: true,
          why: 'The agent keeps the event until the gateway can take it. Nothing piles up in gateway memory.',
        },
        {
          id: 'c',
          text: '`enable.auto.offset.store=false`, and store and commit offsets after the S3 `PUT` succeeds.',
          correct: true,
          why: 'The committed offset never moves past events that are only in memory.',
        },
        {
          id: 'd',
          text: 'Increase the replication factor from 3 to 5, and keep `acks=1`.',
          correct: false,
          why: 'With `acks=1`, the leader still confirms before any follower has the batch. More replicas do not change that.',
        },
        {
          id: 'e',
          text: 'Decrease `auto.commit.interval.ms` from 5,000 to 1,000.',
          correct: false,
          why: 'Offsets are still committed before the 60 s flush. The window of loss stays the same.',
        },
      ],
      explanation:
        'Each loss point needs its own fix: broker durability, gateway backpressure, and commit order in the consumer.',
    },
    {
      id: '36.6.r4',
      type: 'choice',
      exercise: 'predict',
      proofs: ['b', 'a'],
      prompt:
        'A Glue Schema Registry subject uses compatibility `BACKWARD`. The team registers a new Avro version. Which change does the registry accept?',
      options: [
        {
          id: 'a',
          text: 'Add an optional field `labels` with a default value of `{}`.',
          correct: true,
          why: 'A new reader uses the default when it reads an old record. This is backward compatible.',
        },
        {
          id: 'b',
          text: 'Rename `host` to `hostname` with no alias and no default.',
          correct: false,
          why: 'A new reader looks for `hostname` in old records and does not find it. The registry rejects the version.',
        },
        {
          id: 'c',
          text: 'Change `ts` from long to string.',
          correct: false,
          why: 'Avro has no promotion from long to string. A new reader cannot decode old records, so the registry rejects it.',
        },
        {
          id: 'd',
          text: 'Add a new field `region` with no default.',
          correct: false,
          why: 'Old records do not have `region`, and the new reader has no default to use. It fails on them, so the registry rejects the version.',
        },
      ],
      explanation:
        'With `BACKWARD`, a new reader must read data from the previous version. Replay over many versions needs `BACKWARD_ALL`. `NONE` accepts every change, also a breaking one.',
    },
    {
      id: '36.6.r5',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'A topic has replication factor 3 and `min.insync.replicas=2`. The producer uses `acks=1`. The leader of a partition crashes 5 ms after it confirmed a batch, before any follower fetched it. What happens to the batch?',
      options: [
        {
          id: 'a',
          text: 'It is lost. A follower becomes leader without it, and the producer already got a success.',
          correct: true,
          why: 'With `acks=1`, the success means only "the leader wrote it". The ISR setting is not checked for this write.',
        },
        {
          id: 'b',
          text: 'It is safe, because `min.insync.replicas=2` makes the leader wait for one follower.',
          correct: false,
          why: '`min.insync.replicas` applies only to producers that use `acks=all`. With `acks=1`, the leader does not wait.',
        },
        {
          id: 'c',
          text: 'The producer gets an error and retries.',
          correct: false,
          why: 'The leader confirmed before it crashed. The producer has no reason to retry.',
        },
        {
          id: 'd',
          text: 'The old leader sends the batch to the new leader when it restarts.',
          correct: false,
          why: 'The old leader truncates its log to match the new leader when it rejoins. The batch is removed.',
        },
      ],
      explanation:
        'Durability needs both sides: `acks=all` on the producer and `min.insync.replicas=2` on the topic. One without the other is not enough.',
    },
    {
      id: '36.6.r6',
      type: 'choice',
      exercise: 'recall',
      proofs: ['b'],
      prompt:
        'An ingest gateway authenticates an API key that maps to tenant A. The request body has `"tenantId": "B"`. What must the gateway do?',
      options: [
        {
          id: 'a',
          text: 'Reject the request, or ignore the body field and use tenant A from the key. Log the mismatch as a security event.',
          correct: true,
          why: 'Only the authenticated identity may decide the tenant. A mismatch is either a bug or an attack, and both need a record.',
        },
        {
          id: 'b',
          text: 'Use tenant B, because the body is more specific than the key.',
          correct: false,
          why: 'This is tenant spoofing. Any tenant can then write into the data of any other tenant.',
        },
        {
          id: 'c',
          text: 'Write the events to both tenants.',
          correct: false,
          why: 'This still writes false data into tenant B.',
        },
        {
          id: 'd',
          text: 'Accept it if tenant B is in the same organization as tenant A.',
          correct: false,
          why: 'The gateway has no rule that grants this access. Cross-tenant writes need an explicit, reviewed permission, not a guess.',
        },
      ],
      explanation:
        'The tenant ID comes from the verified credential. Treat every tenant field in a body or a parameter as untrusted input.',
    },
  ],
  checklist: [
    'Is each event durable before the gateway acknowledges it (`acks`, idempotence, ISR)?',
    'Does the tenant ID come only from the authenticated identity?',
    'What does each buffer do when it is full: block, reject, or grow?',
    'Does the consumer commit an offset only after its sink write succeeds?',
    'Is the subject compatibility at least `BACKWARD_ALL` for replay, or `FULL_ALL` when old consumers read new events?',
  ],
  glossary: [
    'telemetry-event',
    'ingest-gateway',
    'per-agent-sequence-number',
    'loss-point',
    'bounded-produce-buffer',
    'local-queue-full',
    'offset-store',
    'offset-before-flush',
    'authenticated-tenant',
    'tenant-spoofing',
    'schema-field-rename',
    'schema-type-change',
  ],
};
