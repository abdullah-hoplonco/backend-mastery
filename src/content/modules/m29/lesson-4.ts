import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'integration-command',
    term: 'Command (messaging)',
    definition:
      'A message that asks one known receiver to do work, such as `ReserveStock`. The sender expects the work to happen and often needs the result.',
  },
  {
    id: 'integration-event',
    term: 'Event (integration)',
    definition:
      'A message that states a fact that already happened, such as `ProductChanged`. The producer does not know the consumers and does not wait for them.',
    aws: 'Amazon EventBridge event, Amazon SNS message',
    gcp: 'Eventarc event, Pub/Sub message',
    azure: 'Azure Event Grid event',
  },
  {
    id: 'notification-event',
    term: 'Notification event',
    definition:
      'An event that carries only an ID, a type, and a version. A consumer that needs the data calls the producer to fetch the current state.',
  },
  {
    id: 'state-carrying-event',
    term: 'State-carrying event (event-carried state transfer)',
    definition:
      'An event that carries the state of the entity, all of it or the changed fields. The consumer keeps a local copy and does not call the producer.',
  },
  {
    id: 'runtime-coupling',
    term: 'Runtime coupling',
    definition:
      'A dependency where one service must be up and fast for another service to work. A synchronous call or a callback after an event creates it.',
  },
  {
    id: 'schema-coupling',
    term: 'Schema coupling',
    definition:
      'A dependency on the shape of a message or a table. A change of a field name or type by the producer can break every consumer that reads it.',
  },
  {
    id: 'callback-load',
    term: 'Callback load',
    definition:
      'The request rate that notification events cause on the producer: events per second × consumers that fetch. It grows with every new consumer and with every bulk change.',
  },
  {
    id: 'event-version',
    term: 'Event version',
    definition:
      'A number per entity that the producer increases on each change and puts in each event. A consumer applies an event only if its version is newer than the stored one.',
  },
  {
    id: 'bus-resource-policy',
    term: 'Bus resource policy',
    definition:
      'The policy on an event bus that says which accounts can put events and which can create rules and targets. A rule that another account creates gets a copy of every matching event.',
    aws: 'Amazon EventBridge event bus resource-based policy',
    gcp: 'Pub/Sub topic IAM policy',
    azure: 'Azure Event Grid topic access control',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd29-4-event-kinds',
    title: 'Notification event and state-carrying event',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'ea', kind: 'note', label: 'event A', sub: 'id, type, v', col: 1, row: 0 },
      { id: 'p', kind: 'service', label: 'catalog-service', sub: 'producer', col: 0, row: 1 },
      { id: 'bus', kind: 'queue', label: 'event bus', col: 1, row: 1 },
      { id: 'eb', kind: 'note', label: 'event B', sub: 'id, v, name, price', col: 1, row: 2 },
      { id: 'ca', kind: 'service', label: 'consumer A', sub: 'fetches', col: 2, row: 0 },
      { id: 'cb', kind: 'service', label: 'consumer B', sub: 'local copy', col: 2, row: 2 },
    ],
    edges: [
      { id: 'p-bus', from: 'p', to: 'bus', kind: 'async', label: 'publish' },
      { id: 'bus-a', from: 'bus', to: 'ca', kind: 'async', label: 'event A' },
      { id: 'bus-b', from: 'bus', to: 'cb', kind: 'async', label: 'event B' },
      { id: 'a-p', from: 'ca', to: 'p', kind: 'sync', label: 'GET /products' },
    ],
    steps: [
      { caption: 'The producer publishes the fact. It does not know who consumes it.', active: ['p', 'bus', 'p-bus'], packet: 'p-bus' },
      {
        caption: 'Consumer A gets a notification and calls the producer for the current state. The producer must be up and must serve this load.',
        active: ['bus', 'ca', 'p', 'bus-a', 'a-p', 'ea'],
        packet: 'a-p',
      },
      {
        caption: 'Consumer B gets the state in the event and updates its local copy. The producer can be down.',
        active: ['bus', 'cb', 'bus-b', 'eb'],
        packet: 'bus-b',
      },
    ],
  },
  {
    id: 'd29-4-out-of-order',
    title: 'A late older event',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'p', kind: 'service', label: 'catalog-service', col: 0, row: 0 },
      { id: 'bus', kind: 'queue', label: 'EventBridge', sub: 'no order', col: 1, row: 0 },
      { id: 'c', kind: 'service', label: 'search-indexer', col: 2, row: 0 },
      { id: 's', kind: 'datastore', label: 'local copy', sub: 'product 81', col: 2, row: 1 },
    ],
    edges: [
      { id: 'p-b', from: 'p', to: 'bus', kind: 'async', label: 'v5, then v6' },
      { id: 'b-c', from: 'bus', to: 'c', kind: 'async', label: 'v6, then v5' },
      { id: 'c-s', from: 'c', to: 's', kind: 'sync', label: 'write' },
    ],
    steps: [
      { caption: 'The producer publishes version 5, then version 6, of product 81.', active: ['p', 'bus', 'p-b'], packet: 'p-b' },
      { caption: 'The bus delivers version 6 first. The consumer stores version 6.', active: ['bus', 'c', 's', 'b-c', 'c-s'], packet: 'c-s' },
      {
        caption: 'Version 5 arrives late. With no version check, the consumer overwrites version 6 with older data.',
        active: ['c', 's', 'c-s'],
        failed: ['c-s'],
      },
      {
        caption: 'With `WHERE version < 5` in the update, no row matches. The consumer drops version 5 and keeps version 6.',
        active: ['c', 's'],
      },
    ],
  },
  {
    id: 'd29-4-bus-policy',
    title: 'Every matching rule gets a copy',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'p', kind: 'service', label: 'catalog-service', col: 0, row: 1 },
      { id: 'bus', kind: 'queue', label: 'catalog-events', sub: 'shared bus', col: 1, row: 1 },
      { id: 't1', kind: 'service', label: 'search', col: 2, row: 0 },
      { id: 't2', kind: 'service', label: 'shipping', col: 2, row: 1 },
      { id: 't3', kind: 'external', label: 'account 9999', sub: 'unknown', col: 2, row: 2 },
    ],
    edges: [
      { id: 'p-bus', from: 'p', to: 'bus', kind: 'async' },
      { id: 'b1', from: 'bus', to: 't1', kind: 'async' },
      { id: 'b2', from: 'bus', to: 't2', kind: 'async' },
      { id: 'b3', from: 'bus', to: 't3', kind: 'async', label: 'Principal *' },
    ],
    failures: ['b3'],
  },
];

export const lesson: Lesson = {
  id: '29.4',
  title: 'Event-driven integration between services',
  minutes: 24,
  objectives: [
    'Select notification events or state-carrying events for three integrations, and state the coupling cost of each.',
    'Estimate the callback load that notification events add to the producer.',
    'Find the ordering defect when a consumer applies an older state-carrying event over a newer one.',
  ],
  pretest: [
    {
      id: '29.4.p1',
      type: 'choice',
      exercise: 'estimate',
      prompt:
        'A producer publishes 400 notification events/s. Five consumers each call `GET /products/{id}` once per event. How many extra requests/s does the producer serve?',
      options: [
        {
          id: 'a',
          text: '2,000 requests/s.',
          correct: true,
          why: 'Callback load is events per second × fetching consumers: 400 × 5 = 2,000.',
        },
        {
          id: 'b',
          text: '400 requests/s.',
          correct: false,
          why: 'That counts one fetch per event. Each consumer fetches on its own, so the load multiplies by the consumer count.',
        },
        {
          id: 'c',
          text: '80 requests/s.',
          correct: false,
          why: 'Dividing by consumers assumes they share the work. Each consumer gets every event and fetches every time.',
        },
        {
          id: 'd',
          text: 'None, because events are asynchronous.',
          correct: false,
          why: 'The event is asynchronous, but the fetch is a synchronous call to the producer.',
        },
      ],
      explanation: 'Notification events move load back to the producer. Each new consumer adds the full event rate as requests.',
    },
    {
      id: '29.4.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A producer sends version 5 and then version 6 of one product to an Amazon EventBridge bus, 20 ms apart. In which order does a consumer receive them?',
      options: [
        {
          id: 'a',
          text: 'In any order. EventBridge gives no order, and a retry can deliver an event again later.',
          correct: true,
          why: 'EventBridge delivers at least once with no order. The consumer must handle a late older event and a duplicate.',
        },
        {
          id: 'b',
          text: 'Always version 5 first, because it was sent first.',
          correct: false,
          why: 'Send order is not delivery order on EventBridge. Parallel delivery and retries mix the order.',
        },
        {
          id: 'c',
          text: 'In order, if both events have the same `source`.',
          correct: false,
          why: '`source` is only a field for rule matching. It does not create an ordering key.',
        },
        {
          id: 'd',
          text: 'Only version 6, because EventBridge removes older events for one entity.',
          correct: false,
          why: 'EventBridge does not compact events. That is a feature of log compaction in Kafka, and it works only per partition key.',
        },
      ],
      explanation:
        'Order exists only per partition, message group, or session. On EventBridge, standard SQS, and SNS, a consumer must order events by itself with a version.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: '`catalog-service` publishes `ProductChanged {productId}`. Five consumers call `GET /products/{id}` for each event. The nightly import changes 2,000,000 products in 20 minutes.',
    },
    {
      kind: 'p',
      text: 'During the import, `catalog-api` gets about 8,300 extra requests/s. Its p99 rises to 6 s, and product pages fail. The agent proposes full product events on the shared bus, including supplier cost price and supplier contact email.',
    },
  ],
  segments: [
    {
      id: '29.4.s1',
      heading: 'Commands, events, and two event shapes',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:integration-command|command}} asks one receiver to do work. An {{term:integration-event|event}} states a fact that happened, and the producer does not know the consumers. Name events in the past tense: `ProductChanged`, not `UpdateSearchIndex`.',
        },
        {
          kind: 'p',
          text: 'A {{term:notification-event}} carries an ID, a type, and a version. A {{term:state-carrying-event}} carries the state, so the consumer keeps a local copy.',
        },
        { kind: 'diagram', diagramId: 'd29-4-event-kinds', caption: 'Step through: one publish, a fetch for consumer A, a local update for consumer B.' },
      ],
    },
    {
      id: '29.4.s2',
      heading: 'The coupling cost of each shape',
      blocks: [
        {
          kind: 'table',
          head: ['Cost', 'Notification event', 'State-carrying event'],
          rows: [
            ['{{term:runtime-coupling|Runtime coupling}}', 'Yes: the producer must be up and serve the fetches', 'No: the producer can be down'],
            ['{{term:schema-coupling|Schema coupling}}', 'To the API of the producer', 'To the event schema (12.9)'],
            ['Load on the producer', '{{term:callback-load|Callback load}}: events/s × consumers', 'None after the publish'],
            ['Data copies', 'None', 'One per consumer'],
            ['Ordering duty', 'Low: the fetch returns the current state', 'High: drop older versions'],
            ['Size', 'Small', 'EventBridge limit 1 MB, billed per 64 KB chunk'],
          ],
        },
        {
          kind: 'ask',
          question: 'Why is the callback load worst during the nightly import, and not at peak user traffic?',
          answer:
            'Callback load follows the event rate, not the user rate. The import makes 1,670 events/s for 20 minutes. Each of the five consumers fetches each product, so the producer gets 8,300 requests/s.',
        },
      ],
    },
    {
      id: '29.4.s3',
      heading: 'Order and versions',
      blocks: [
        {
          kind: 'p',
          text: 'EventBridge, standard SQS, and SNS give no order. Kafka gives order only per partition (12.5). A consumer of state-carrying events must protect itself from a late older event.',
        },
        {
          kind: 'p',
          text: 'The producer puts an {{term:event-version}} on each change of an entity. The consumer applies the event only if the version is newer than the stored one. It uses a {{term:conditional-write}}, such as `UPDATE ... WHERE version < $new`.',
        },
        { kind: 'diagram', diagramId: 'd29-4-out-of-order', caption: 'Version 5 arrives after version 6. The version check keeps the newer data.' },
        {
          kind: 'notice',
          level: 'caution',
          text: 'A timestamp from the producer is not a safe version. Two producer instances have clock skew, and two changes can share one millisecond. Use a counter that the owner increases in the same transaction as the change.',
        },
      ],
    },
    {
      id: '29.4.s4',
      heading: 'Every subscriber sees the event',
      blocks: [
        {
          kind: 'p',
          text: 'An event on a shared bus goes to every rule and target that matches it. Publish only the fields that consumers need. Put sensitive fields on a separate bus with its own policy, or send a notification and require an authorized fetch.',
        },
        { kind: 'diagram', diagramId: 'd29-4-bus-policy', caption: 'A rule from an unknown account gets a copy of every event.' },
        {
          kind: 'p',
          text: 'The {{term:bus-resource-policy}} decides which accounts can add rules and targets. A policy with `Principal: "*"` and no `aws:PrincipalOrgID` condition lets any AWS account copy your events.',
        },
        {
          kind: 'ask',
          question: 'An event on the shared bus is "only for search". Why is that not a security control?',
          answer:
            'The bus does not know your intent. Any rule that matches the pattern gets the event. Access is set by the bus policy and the event fields, not by the name of the intended consumer.',
        },
      ],
    },
  ],
  worked: {
    title: 'Select the event shape for three integrations',
    problem: [
      {
        kind: 'p',
        text: 'Three consumers need data from other services. Normal load is 400 product events/s, and five consumers fetch on each event. The import changes 2,000,000 products in 20 minutes.',
      },
    ],
    steps: [
      {
        text: 'Search indexing needs the current product text and accepts 1 minute of lag. A notification with fetch works. A state-carrying event with a version check works too, without load on the producer.',
        fade: 0,
      },
      {
        text: 'Shipping needs the address and items at order time, and must work when orders is down. Select a state-carrying `OrderPlaced` snapshot.',
        fade: 0,
      },
      {
        text: 'Fraud needs a 2 MB customer profile with personal data. Select a notification plus an authorized fetch. The data then does not spread on the bus, and 2 MB is above the event size limit.',
        fade: 0,
      },
      {
        text: 'Callback load in normal hours: 400 events/s × 5 consumers = 2,000 requests/s on `catalog-api`.',
        fade: 1,
      },
      {
        text: 'Import window: 2,000,000 ÷ 1,200 s ≈ 1,670 events/s. Times 5 consumers ≈ 8,300 requests/s.',
        fade: 1,
      },
      {
        text: 'Fix: state-carrying product events with a version field and only public fields, for the four consumers that read public data. Supplier fields stay out of the event.',
        fade: 2,
      },
    ],
    result:
      'Each integration gets the shape that fits its freshness, failure, and data-sensitivity need. The import no longer creates 8,300 requests/s on the producer.',
  },
  failureModes: [
    {
      title: 'Callback storm',
      symptom: 'Product pages fail every night during the import.',
      signals:
        '`catalog-api` request rate rises from 2,000 to 10,300 requests/s in step with the import job. p99 reaches 6 s, and consumers get `429 Too Many Requests`. Consumer queue age rises to 25 minutes.',
      fix: 'State-carrying events for consumers of public fields. Or rate-limited consumers with a batch fetch API, such as `GET /products?ids=...`.',
    },
    {
      title: 'Out-of-order overwrite',
      symptom: 'A product page shows an old price for hours after a price change.',
      signals:
        'Consumer log: `applied productId=81 version=6` at 02:14:07.310, then `applied productId=81 version=5` at 02:14:07.355. The local copy holds version 5.',
      fix: 'A version in each event, and a conditional write that keeps only newer versions.',
    },
    {
      title: 'Producer schema break',
      symptom: 'Search stops updating after a catalog release.',
      signals:
        'The consumer DLQ fills one minute after the producer deploy. Consumer logs show `TypeError: Cannot read properties of undefined (reading \'priceCents\')` after a field rename.',
      fix: 'Compatibility checks in the schema registry, or consumer-driven contract tests in the producer pipeline (12.9, 28.3).',
    },
  ],
  drill: {
    id: '29.4.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt:
      'The agent changed `ProductChanged` to a state-carrying event on the shared bus `catalog-events`. Five teams consume it. Review the bus Terraform and the example event. Mark the defects.',
    artifact: {
      title: 'infra/catalog-bus.tf and schemas/ProductChanged.example.json',
      language: 'hcl',
      lines: [
        'resource "aws_cloudwatch_event_bus" "catalog" {',
        '  name = "catalog-events"',
        '}',
        '',
        'data "aws_iam_policy_document" "catalog_bus" {',
        '  statement {',
        '    sid       = "LetConsumerTeamsSubscribe"',
        '    effect    = "Allow"',
        '    actions   = ["events:PutRule", "events:PutTargets", "events:DescribeRule"]',
        '    resources = ["arn:aws:events:us-east-1:111122223333:rule/catalog-events/*"]',
        '    principals {',
        '      type        = "AWS"',
        '      identifiers = ["*"]',
        '    }',
        '  }',
        '}',
        '',
        'resource "aws_cloudwatch_event_bus_policy" "catalog" {',
        '  event_bus_name = aws_cloudwatch_event_bus.catalog.name',
        '  policy         = data.aws_iam_policy_document.catalog_bus.json',
        '}',
        '',
        'resource "aws_cloudwatch_event_rule" "to_search" {',
        '  name           = "product-changed-to-search"',
        '  event_bus_name = aws_cloudwatch_event_bus.catalog.name',
        '  event_pattern = jsonencode({',
        '    source        = ["catalog.products"]',
        '    "detail-type" = ["ProductChanged"]',
        '  })',
        '}',
        '',
        '# schemas/ProductChanged.example.json',
        '{',
        '  "source": "catalog.products",',
        '  "detail-type": "ProductChanged",',
        '  "detail": {',
        '    "productId": "p-81",',
        '    "name": "Trail shoe 42",',
        '    "priceCents": 8999,',
        '    "stock": 37,',
        '    "supplierCostPrice": 4120,',
        '    "supplierContactEmail": "orders@supplier.example",',
        '    "changedAt": "2026-11-30T02:14:07.312Z"',
        '  }',
        '}',
      ],
    },
    defects: [
      {
        lines: [41, 42],
        title: 'Security: supplier cost and contact data on a bus that five consumers read',
        why: 'Every rule that matches gets the full event. Supplier cost price is commercial data, and the email is contact data. Five teams and their logs and DLQs now hold copies.',
        fix: 'Publish only the public fields. Put supplier data on a separate bus with a narrow policy, or send a notification and require an authorized fetch.',
      },
      {
        lines: [13],
        title: 'Security: any AWS account can add rules and targets to the bus',
        why: '`identifiers = ["*"]` with no condition lets any account create a rule on `catalog-events`. Its target then receives a copy of every product event, including the supplier fields.',
        fix: 'Add a condition `aws:PrincipalOrgID` equal to your organization ID, or list the consumer account IDs. Add `events:creatorAccount` so that each account manages only its own rules.',
      },
      {
        lines: [37, 43],
        title: 'The event has no version, so consumers cannot drop an older event',
        why: 'EventBridge delivers with no order. Without a version per product, a consumer cannot tell that a late event is older. `changedAt` comes from the clocks of several producer instances, so it can go backwards or repeat.',
        fix: 'Add `"version"`: a counter per product that the owner increases in the same transaction as the change. Consumers write with `WHERE version < $new`.',
      },
    ],
    decoys: [
      {
        lines: [27, 28],
        why: 'A rule that matches on `source` and `detail-type` is the normal EventBridge pattern. It selects the event type for one target.',
      },
      {
        lines: [10],
        why: 'The resource limits the statement to rules on this bus. That part of the policy is correct; the defect is the principal.',
      },
    ],
    explanation:
      'The two security defects combine. Sensitive fields alone reach five known teams. With the open policy, they also reach any account that adds a rule. The missing version makes the new state-carrying design wrong under normal out-of-order delivery.',
  },
  retrieval: [
    {
      id: '29.4.r1',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c'],
      prompt:
        'A fraud service needs a 2 MB customer profile with personal data each time a customer changes. Which integration fits?',
      options: [
        {
          id: 'a',
          text: 'A notification event, and an authorized fetch of the profile from the owner.',
          correct: true,
          why: 'The personal data stays with the owner, and the owner checks access on each fetch. The event also stays far below the size limit.',
        },
        {
          id: 'b',
          text: 'A state-carrying event with the full profile on the shared bus.',
          correct: false,
          why: '2 MB is above the 1 MB EventBridge limit. It also copies personal data to every subscriber of the bus.',
        },
        {
          id: 'c',
          text: 'A direct read of the customer tables by the fraud service.',
          correct: false,
          why: 'It creates a hidden contract and skips the owner\'s access checks.',
        },
        {
          id: 'd',
          text: 'A state-carrying event with the profile split into 64 KB parts.',
          correct: false,
          why: 'The parts can arrive in any order and some can fail. The personal data still spreads to every subscriber.',
        },
      ],
      explanation:
        'Size and sensitivity push toward a notification with a fetch. Accept the runtime coupling, and check the callback load: here only one consumer fetches.',
    },
    {
      id: '29.4.r2',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'A nightly import changes 2,000,000 products in 20 minutes. Each change publishes one notification event, and 5 consumers fetch the product for each event. How many extra requests/s does the producer API get during the import?',
      unit: 'requests/s',
      answer: 8333,
      tolerance: { kind: 'ratio', factor: 2 },
      steps: [
        '20 minutes = 1,200 s.',
        'Event rate: 2,000,000 ÷ 1,200 ≈ 1,667 events/s.',
        'Callback load: 1,667 × 5 ≈ 8,333 requests/s.',
      ],
      explanation:
        'Bulk jobs set the peak of callback load. Compare this number with the producer capacity before you select notification events.',
    },
    {
      id: '29.4.r3',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'A consumer stores state-carrying product events with `UPDATE products SET price_cents = $2 WHERE id = $1`. The events arrive on a standard SQS queue. What does the consumer show after a burst of price changes?',
      options: [
        {
          id: 'a',
          text: 'Sometimes an older price, when an older event arrives after a newer one.',
          correct: true,
          why: 'Standard SQS gives no order, and the update has no version check. The last event to arrive wins, not the last change.',
        },
        {
          id: 'b',
          text: 'Always the newest price, because SQS keeps the send order.',
          correct: false,
          why: 'Only FIFO queues keep order, and only per message group. A standard queue gives best-effort order.',
        },
        {
          id: 'c',
          text: 'A duplicate key error on the second event.',
          correct: false,
          why: 'An `UPDATE` does not insert a row, so no unique key is violated.',
        },
        {
          id: 'd',
          text: 'Nothing wrong, because the consumer processes one message at a time.',
          correct: false,
          why: 'A single consumer still receives messages in the order the queue delivers them, which can be out of order.',
        },
      ],
      explanation: 'A state-carrying consumer needs a version and a conditional write. Single-threaded processing does not fix delivery order.',
    },
    {
      id: '29.4.r4',
      type: 'defect',
      exercise: 'review',
      proofs: ['b'],
      prompt:
        'Review the shipping consumer of `OrderChanged` events. Each event has `orderId`, `version`, `address`, `items`, and `status`. Mark any defect, or approve the change if it is correct.',
      artifact: {
        title: 'shipping/src/onOrderChanged.ts',
        language: 'ts',
        lines: [
          '// Lambda handler for the SQS queue that the orders bus rule targets.',
          '// The event source mapping has ReportBatchItemFailures turned on.',
          'export async function handler(event: SQSEvent): Promise<SQSBatchResponse> {',
          '  const failures: { itemIdentifier: string }[] = [];',
          '  for (const record of event.Records) {',
          '    try {',
          '      const d = JSON.parse(record.body).detail as OrderChangedDetail;',
          '      const res = await db.query(',
          '        `INSERT INTO shipping.order_copy (order_id, version, address, items, status)',
          '         VALUES ($1, $2, $3, $4, $5)',
          '         ON CONFLICT (order_id) DO UPDATE',
          '           SET version = EXCLUDED.version, address = EXCLUDED.address,',
          '               items = EXCLUDED.items, status = EXCLUDED.status',
          '           WHERE shipping.order_copy.version < EXCLUDED.version`,',
          '        [d.orderId, d.version, d.address, d.items, d.status]);',
          '      if (res.rowCount === 0) {',
          "        logger.info({ orderId: d.orderId, version: d.version }, 'older or same version, skipped');",
          '      }',
          '    } catch (err) {',
          "      logger.error({ err, messageId: record.messageId }, 'order copy failed');",
          '      failures.push({ itemIdentifier: record.messageId });',
          '    }',
          '  }',
          '  return { batchItemFailures: failures };',
          '}',
        ],
      },
      defects: [],
      explanation:
        'Approve. The upsert applies an event only when its version is newer, so late and duplicate events change nothing. Line 16 treats zero rows as a normal skip, which is correct. Lines 19 to 24 return only the failed messages for retry, and the queue moves a message that keeps failing to the DLQ. The log on line 20 holds only IDs, not the address.',
    },
    {
      id: '29.4.r5',
      type: 'choice',
      exercise: 'recall',
      proofs: ['c'],
      prompt: 'An agent names a new message `UpdateSearchIndex` and publishes it on the shared event bus. What is the problem?',
      options: [
        {
          id: 'a',
          text: 'It is a command to one receiver dressed as an event. It couples the producer to the search service.',
          correct: true,
          why: 'The producer now decides what search does. Publish the fact, such as `ProductChanged`, and let search decide.',
        },
        {
          id: 'b',
          text: 'Nothing; the name of a message is only a label.',
          correct: false,
          why: 'The name shows the coupling. A command means the producer knows and depends on one receiver.',
        },
        {
          id: 'c',
          text: 'Commands are not allowed on any message system.',
          correct: false,
          why: 'Commands are fine on a queue that one receiver owns. They do not belong on a shared bus of facts.',
        },
        {
          id: 'd',
          text: 'The bus cannot route messages whose names start with a verb.',
          correct: false,
          why: 'Routing uses fields such as `detail-type`. The bus does not check grammar.',
        },
      ],
      explanation:
        'Events state facts in the past tense, and the producer does not know the consumers. Commands go to one known receiver, often on its own queue.',
    },
  ],
  checklist: [
    'Each message on the shared bus is an event (a fact), not a command for one receiver.',
    'For notification events, the callback load (events/s × consumers) is estimated against the producer capacity, including bulk jobs.',
    'State-carrying events have a version per entity, and consumers drop older versions with a conditional write.',
    'Each event carries only the fields its consumers need, with no sensitive fields on a shared bus.',
    'The bus policy limits which accounts can add rules and targets, with an organization or account condition.',
  ],
  glossary: [
    'integration-command',
    'integration-event',
    'notification-event',
    'state-carrying-event',
    'runtime-coupling',
    'schema-coupling',
    'callback-load',
    'event-version',
    'bus-resource-policy',
  ],
};
