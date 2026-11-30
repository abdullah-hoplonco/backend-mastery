import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'event-contract',
    term: 'Event contract',
    definition:
      'The written promise of a producer about one event type: owner, envelope, key, order, delivery guarantee, schema, compatibility mode, retention, and data rules.',
  },
  {
    id: 'event-envelope',
    term: 'Event envelope',
    definition:
      'The standard fields around the payload of every event: event id, type, schema version, time, source, and subject or key. Consumers route and dedupe on them.',
  },
  {
    id: 'cloudevents',
    term: 'CloudEvents',
    definition:
      'A CNCF specification for event envelopes. Version 1.0 requires `id`, `source`, `specversion`, and `type`, and defines optional fields such as `time`, `subject`, and `dataschema`.',
  },
  {
    id: 'schema-registry',
    term: 'Schema registry',
    definition:
      'A service that stores each version of an event schema and checks a new version against the old ones before it accepts it. Producers put the schema id in each message.',
    aws: 'AWS Glue Schema Registry',
    gcp: 'Pub/Sub schemas',
    azure: 'Azure Schema Registry (Event Hubs)',
  },
  {
    id: 'schema-subject',
    term: 'Schema subject',
    definition:
      'The name under which a registry keeps the versions of one schema, for example `payment.captured-value`. The compatibility mode is set per subject.',
  },
  {
    id: 'compatibility-mode',
    term: 'Compatibility mode',
    definition:
      'The rule a registry uses to accept a new schema version: BACKWARD (the Confluent default), FORWARD, FULL, their TRANSITIVE forms, or NONE.',
  },
  {
    id: 'schema-backward-compat',
    term: 'Backward compatibility (schema)',
    definition:
      'New readers can read events written with the old schema. It lets you upgrade consumers first.',
  },
  {
    id: 'schema-forward-compat',
    term: 'Forward compatibility (schema)',
    definition:
      'Old readers can read events written with the new schema. It lets you upgrade producers first.',
  },
  {
    id: 'schema-full-compat',
    term: 'Full compatibility (schema)',
    definition: 'Both backward and forward compatibility. Producers and consumers can upgrade in any order.',
  },
  {
    id: 'schema-transitive-compat',
    term: 'Transitive compatibility',
    definition:
      'A check of the new schema against all earlier versions, not only the last one. Replay over long retention needs it, because old events of every version stay in the log.',
  },
  {
    id: 'semantic-change',
    term: 'Semantic change',
    definition:
      'A change of meaning that keeps the field name and type, such as dollars to cents. The registry cannot see it, and consumers compute wrong results with no error.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd12-9-reader-writer',
    title: 'Add merchantId with no default',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'hr1', kind: 'note', label: 'reader v1', sub: 'old consumer', col: 1, row: 0 },
      { id: 'hr2', kind: 'note', label: 'reader v2', sub: 'new or replay', col: 2, row: 0 },
      { id: 'hw1', kind: 'note', label: 'writer v1', sub: 'old events', col: 0, row: 1 },
      { id: 'hw2', kind: 'note', label: 'writer v2', sub: 'new events', col: 0, row: 2 },
      { id: 'c11', kind: 'process', label: 'reads', col: 1, row: 1 },
      { id: 'c12', kind: 'process', label: 'fails', sub: 'no default', col: 2, row: 1 },
      { id: 'c21', kind: 'process', label: 'reads', sub: 'ignores new field', col: 1, row: 2 },
      { id: 'c22', kind: 'process', label: 'reads', col: 2, row: 2 },
    ],
    edges: [],
    failures: ['c12'],
    steps: [
      { caption: 'Old readers read old events. Nothing changed for them.', active: ['hr1', 'hw1', 'c11'] },
      {
        caption: 'Old readers read new events and skip the field they do not know. The change is forward compatible.',
        active: ['hr1', 'hw2', 'c21'],
      },
      {
        caption: 'New readers fail on old events: `merchantId` is missing and has no default. The change is not backward compatible, so a replay breaks.',
        active: ['hr2', 'hw1', 'c12'],
        failed: ['c12'],
      },
    ],
  },
  {
    id: 'd12-9-major-version',
    title: 'Migrate to a new event version',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'prod', kind: 'service', label: 'payments', sub: 'producer', col: 0, row: 1 },
      { id: 't1', kind: 'queue', label: 'captured v1', sub: 'amount (dollars)', col: 1, row: 0 },
      { id: 't2', kind: 'queue', label: 'captured v2', sub: 'amountMinor', col: 1, row: 2 },
      { id: 'bill', kind: 'service', label: 'billing', col: 2, row: 0 },
      { id: 'ana', kind: 'service', label: 'analytics', col: 2, row: 2 },
    ],
    edges: [
      { id: 'p1', from: 'prod', to: 't1', kind: 'async', label: 'publish' },
      { id: 'p2', from: 'prod', to: 't2', kind: 'async', label: 'publish' },
      { id: 'b1', from: 't1', to: 'bill', kind: 'async' },
      { id: 'a1', from: 't1', to: 'ana', kind: 'async' },
      { id: 'b2', from: 't2', to: 'bill', kind: 'async' },
      { id: 'a2', from: 't2', to: 'ana', kind: 'async' },
    ],
    steps: [
      { caption: 'Today the producer publishes v1 only, and both consumers read it.', active: ['prod', 't1', 'bill', 'ana', 'p1', 'b1', 'a1'], packet: 'p1' },
      { caption: 'The producer publishes v1 and v2 for each payment, with the same event id.', active: ['prod', 't1', 't2', 'p1', 'p2'], packet: 'p2' },
      { caption: 'Consumers move to v2 one at a time. Each one dedupes on the event id.', active: ['t2', 'bill', 'ana', 'b2', 'a2'], packet: 'b2' },
      { caption: 'When no consumer reads v1, the producer stops v1.', active: ['prod', 't2', 'p2'], failed: ['p1'] },
      { caption: 'After the v1 retention ends, no reader can replay v1. The team deletes the v1 topic.', active: ['t1'] },
    ],
  },
];

export const lesson: Lesson = {
  id: '12.9',
  title: 'Event contracts and schema evolution',
  minutes: 25,
  objectives: [
    'Classify eight event schema changes as safe or breaking for old consumers, new consumers, and replay, and select a compatibility mode.',
    'Write an event contract spec from the template: owner, envelope, key, order, delivery guarantee, compatibility mode, retention, and data rule.',
    'Find an event change that passes the schema check but breaks consumers by its meaning.',
  ],
  pretest: [
    {
      id: '12.9.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A producer adds a required field `merchantId` with no default to an Avro event. Old consumers keep the old schema. A new consumer replays 7 days. Who fails?',
      options: [
        {
          id: 'a',
          text: 'The new consumer, on every event written before the change.',
          correct: true,
          why: 'Its schema needs `merchantId`, and old events have no value and no default to fill in.',
        },
        {
          id: 'b',
          text: 'The old consumers, on every new event.',
          correct: false,
          why: 'Avro lets a reader skip a field that its schema does not have. Old consumers ignore `merchantId`.',
        },
        {
          id: 'c',
          text: 'Nobody, because Avro fills a missing string with an empty string.',
          correct: false,
          why: 'Avro fills a missing field only from a declared default. With no default, the read fails.',
        },
      ],
      explanation: 'A new field needs a default. Without one, new readers cannot read old events, and every replay fails.',
    },
    {
      id: '12.9.p2',
      type: 'choice',
      exercise: 'predict',
      prompt: 'A producer changes `amount` from dollars to cents. The field keeps its name and its type `long`. What does the schema registry do?',
      options: [
        {
          id: 'a',
          text: 'It accepts the change. Consumers compute values 100 times too large, with no error.',
          correct: true,
          why: 'The registry checks names and types, not meaning. This is a semantic change.',
        },
        {
          id: 'b',
          text: 'It rejects the change under any mode except NONE.',
          correct: false,
          why: 'Nothing in the schema changed. Every mode accepts it.',
        },
        {
          id: 'c',
          text: 'It asks consumers to confirm the change.',
          correct: false,
          why: 'Registries do not contact consumers. They compare schemas only.',
        },
      ],
      explanation: 'A change of meaning needs a new field or a new event type. A review must check meaning, not only types.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'The payments team renames `amount` to `amountCents` in `payment.captured` and adds a required `merchantId` with no default. The subject compatibility mode is NONE, so the registry accepts the change.',
    },
    {
      kind: 'p',
      text: 'The billing consumer fails on 100% of new events, and its DLQ fills. A new analytics consumer replays 7 days and fails on every old event. Two teams lose a day, and nobody wrote down a contract.',
    },
  ],
  segments: [
    {
      id: '12.9.s1',
      heading: 'The envelope and its owner',
      blocks: [
        {
          kind: 'p',
          text: 'Each event has an {{term:event-envelope|envelope}}: event id, type, schema version, time, source, and subject or key. {{term:cloudevents|CloudEvents}} 1.0 is a common standard. It requires `id`, `source`, `specversion`, and `type`.',
        },
        {
          kind: 'artifact',
          artifact: {
            title: 'payment.captured in a CloudEvents 1.0 envelope (JSON format)',
            language: 'json',
            lines: [
              '{',
              '  "specversion": "1.0",',
              '  "id": "0b7f6c1e-3c2d-4f0a-9e51-6a2d8b4c9f10",',
              '  "source": "/payments/eu-west-1",',
              '  "type": "com.example.payment.captured",',
              '  "subject": "pay_8KQ2M4",',
              '  "time": "2026-11-30T14:07:31Z",',
              '  "dataschema": "registry://payment.captured-value/3",',
              '  "data": { "paymentId": "pay_8KQ2M4", "orderId": "ord_51X9", "amountMinor": 4599, "currency": "EUR" }',
              '}',
            ],
          },
        },
        {
          kind: 'p',
          text: 'One team owns each event type and its {{term:event-contract|event contract}}. An event copies its data to every consumer for the whole retention. So put ids in the payload, not card numbers or full personal data.',
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'A consumer can trust `source` and a tenant field only when the broker authenticates the producer and limits who can publish. Otherwise any client that can publish can claim to be the payments service.',
        },
      ],
    },
    {
      id: '12.9.s2',
      heading: 'Who reads which version',
      blocks: [
        {
          kind: 'p',
          text: 'Producers and consumers deploy at different times, so two schema versions are always live together. Ask three questions for each change.',
        },
        {
          kind: 'list',
          items: [
            '{{term:schema-backward-compat|Backward compatible}}: new readers read old events. Upgrade consumers first.',
            '{{term:schema-forward-compat|Forward compatible}}: old readers read new events. Upgrade producers first.',
            'Replay: new readers read every old version that is still in retention.',
          ],
        },
        { kind: 'diagram', diagramId: 'd12-9-reader-writer', caption: 'One change, four reader-writer pairs. Step through the cells.' },
      ],
    },
    {
      id: '12.9.s3',
      heading: 'Compatibility modes and Avro rules',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:schema-registry|schema registry}} checks each new version of a {{term:schema-subject|subject}} with its {{term:compatibility-mode|compatibility mode}}. Confluent modes are BACKWARD (the default), FORWARD, FULL, their TRANSITIVE forms, and NONE. {{term:schema-full-compat|FULL}} means both directions.',
        },
        {
          kind: 'p',
          text: 'A plain mode checks against the last version only. A {{term:schema-transitive-compat|transitive}} mode checks against all versions. Replay over long retention needs a TRANSITIVE mode.',
        },
        {
          kind: 'table',
          head: ['Avro change', 'Old readers, new events', 'New readers, old events', 'Replay'],
          rows: [
            ['Add a field with a default', 'Safe', 'Safe', 'Safe'],
            ['Add a field with no default', 'Safe', 'Breaks', 'Breaks'],
            ['Remove a field that has a default', 'Safe', 'Safe', 'Safe'],
            ['Remove a field with no default', 'Breaks', 'Safe', 'Safe'],
            ['Rename a field (no alias)', 'Breaks', 'Breaks', 'Breaks'],
            ['`int` to `long`', 'Breaks', 'Safe (promotion)', 'Safe'],
            ['Add an enum symbol, old enum has no default', 'Breaks on the new symbol', 'Safe', 'Safe'],
            ['Same name and type, new unit', 'Wrong values, no error', 'Wrong values, no error', 'Mixed units'],
          ],
        },
        {
          kind: 'p',
          text: 'Protobuf has its own rule: never reuse or renumber a {{term:field-number|field number}} (08.1). A consumer tolerates unknown fields when it follows the {{term:tolerant-reader|tolerant reader}} rule.',
        },
      ],
    },
    {
      id: '12.9.s4',
      heading: 'Breaks that the registry does not see',
      blocks: [
        {
          kind: 'list',
          items: [
            'A unit change with the same type, such as dollars to cents.',
            'A new meaning for a field, such as `status` values with a new rule.',
            'A change to the event key, which changes order (12.5).',
            'One event split into two event types.',
          ],
        },
        {
          kind: 'p',
          text: 'Each of these is a {{term:semantic-change|semantic change}}: the schema check passes, and consumers compute wrong results. Fix it with a new field or a new event type. Publish both during a migration window, and remove the old one later.',
        },
        { kind: 'diagram', diagramId: 'd12-9-major-version', caption: 'Step through a migration that never breaks a reader.' },
        {
          kind: 'ask',
          question: 'When can the team remove the old field or the old event type?',
          answer:
            'After every consumer has moved, and after the retention of the last old event has passed. Before that, a replay can still read an old event and needs the old field.',
        },
      ],
    },
  ],
  worked: {
    title: 'Change payment.captured to minor units with no break',
    problem: [
      {
        kind: 'p',
        text: 'Change `payment.captured` to use minor units and add a currency. Billing is an old consumer that deploys monthly. Analytics replays 30 days. The topic keeps 30 days.',
      },
    ],
    steps: [
      { text: 'List the readers and their deploy order: billing upgrades late, and analytics replays all retained versions.', fade: 0 },
      {
        text: 'Select FULL_TRANSITIVE: old readers read new events, and new readers read every retained version.',
        fade: 0,
      },
      { text: 'Add `currency` as an optional field: type `["null", "string"]` with default null.', fade: 1 },
      {
        text: 'Add `amountMinor` (long) with a default, and keep `amount` filled with the same value in dollars during the migration.',
        fade: 1,
      },
      { text: 'Register the schema, and let the registry check it before the producer deploys.', fade: 0 },
      {
        text: 'State the removal rule for `amount`: remove it only after every consumer reads `amountMinor` and 30 days have passed.',
        fade: 2,
      },
    ],
    result:
      'No reader breaks. Old readers keep `amount`, new readers use `amountMinor`, and replay works because every new field has a default.',
  },
  failureModes: [
    {
      title: 'Breaking change under NONE',
      symptom: 'A consumer stops processing at the moment the producer deploys.',
      signals: 'Consumer deserialization errors go to 100% at the producer deploy time. The consumer DLQ fills with every new event.',
      fix: 'Roll back the producer. Set a compatibility mode for each subject, and block NONE in production.',
    },
    {
      title: 'Replay fails on old versions',
      symptom: 'A new consumer cannot finish its initial replay.',
      signals: 'A consumer that reads from the earliest offset fails at offsets older than one date with `missing field merchantId` and no default.',
      fix: 'Use a TRANSITIVE mode. Give every new field a default.',
    },
    {
      title: 'Meaning change',
      symptom: 'Reports are wrong, and no service logs an error.',
      signals: 'The revenue dashboard shows 100x revenue from the deploy time. The schema version did not change, or changed with the same field types.',
      fix: 'Add a new field or a new event type for the new meaning. Review field meaning in the contract, not only types.',
    },
  ],
  drill: {
    id: '12.9.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt: 'An agent prepared version 2 of `payment.captured`. Review the schema diff, the registry config, and the note. Mark each line with a defect.',
    artifact: {
      title: 'payments/payment.captured v1 -> v2 (agent output)',
      language: 'text',
      lines: [
        '# schemas/payment.captured.avsc (diff v1 -> v2)',
        '{',
        '  "type": "record",',
        '  "name": "PaymentCaptured",',
        '  "namespace": "com.example.payments",',
        '  "fields": [',
        '    { "name": "eventId", "type": "string" },',
        '    { "name": "paymentId", "type": "string" },',
        '-   { "name": "amount", "type": "double", "doc": "dollars" },',
        '+   { "name": "amount", "type": "long", "doc": "cents" },',
        '    { "name": "currency", "type": "string" },',
        '+   { "name": "merchantId", "type": "string" },',
        '+   { "name": "cardNumber", "type": "string" },',
        '+   { "name": "customerEmail", "type": "string" },',
        '+   { "name": "note", "type": ["null", "string"], "default": null },',
        '    { "name": "capturedAt", "type": { "type": "long", "logicalType": "timestamp-millis" } }',
        '  ]',
        '}',
        '',
        '# registry: PUT /config/payment.captured-value',
        '{ "compatibility": "NONE" }',
        '',
        '# design note',
        '- v2 lets consumers show the card and the email in their own tools, with no call to payments.',
        '- 9 consumer groups read payment.captured. Retention: 7 days. Analytics replays 7 days each week.',
        '- The producer deploys v2 on Tuesday. Consumers update when they can.',
      ],
    },
    defects: [
      {
        lines: [12, 21],
        title: 'A field with no default, accepted under NONE',
        why: 'New readers cannot read old events, so the weekly analytics replay fails on every v1 event. NONE lets the registry accept it, although consumers update at different times.',
        fix: 'Give `merchantId` a default, for example `["null", "string"]` with default null. Set the subject to FULL_TRANSITIVE.',
      },
      {
        lines: [9, 10],
        title: 'Same field name, new unit',
        why: 'Old readers with `double` can still read a `long` (Avro promotes it), so they read 4599 cents as 4,599 dollars with no error. New readers cannot read old `double` values on replay.',
        fix: 'Keep `amount` in dollars, and add `amountMinor` (long) with a default. Remove `amount` after all consumers move and retention passes.',
      },
      {
        lines: [13, 14, 24],
        title: 'Card number and email in a fan-out event',
        why: 'Nine consumer groups get a copy of every card number and email, kept for 7 days in the log and in each consumer. This spreads card data far beyond its required scope and makes every consumer part of the PCI DSS audit.',
        fix: 'Remove both fields. Send `paymentMethodId` and `customerId`, and let tools with a need call the owning service with access control.',
      },
    ],
    decoys: [
      {
        lines: [15],
        why: 'An optional field with type `["null", "string"]` and default null is fully compatible. Old readers skip it, and new readers fill null for old events.',
      },
    ],
    explanation:
      'The diff passes the registry only because the mode is NONE. Review each field change against the three reader questions, check the meaning of every kept name, and ask who needs each field.',
  },
  retrieval: [
    {
      id: '12.9.r1',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c'],
      justify: true,
      prompt:
        'Consumers of `order.placed` deploy at random times, both before and after the producer. A new consumer may replay all 30 days of retention. Which compatibility mode do you set on the subject?',
      options: [
        {
          id: 'a',
          text: 'FULL_TRANSITIVE.',
          correct: true,
          why: 'Any deploy order needs both directions, and replay needs the check against all retained versions.',
        },
        {
          id: 'b',
          text: 'BACKWARD, the default.',
          correct: false,
          why: 'BACKWARD lets new readers read old events, but it allows changes that break old readers. It also checks only the last version.',
        },
        {
          id: 'c',
          text: 'FULL.',
          correct: false,
          why: 'FULL checks only against the last version. A change can be compatible with v4 and still break a replay of v2 events.',
        },
        {
          id: 'd',
          text: 'NONE, with a review of each change.',
          correct: false,
          why: 'NONE accepts any change, such as a new field with no default that breaks every replay. A human review misses what the registry checks at no cost.',
        },
      ],
      explanation:
        'Select the mode from the deploy order and the replay range. The cost of FULL_TRANSITIVE is stricter rules: every new field needs a default, and you cannot remove a field with no default.',
    },
    {
      id: '12.9.r2',
      type: 'written',
      exercise: 'spec',
      proofs: ['c'],
      prompt:
        'Fill in the event contract spec for `payment.captured`. Give the owner and envelope, key and order guarantee, delivery guarantee, compatibility mode, retention, data rule, and three acceptance checks.',
      modelAnswer: [
        'Owner: payments team. Envelope: CloudEvents 1.0 with `id` (event id), `source`, `type`, `time`, `subject` = paymentId, and `dataschema` = registry schema id.',
        'Key: `paymentId`. Order: in order per payment; no order across payments.',
        'Delivery: at-least-once through a transactional outbox. Consumers dedupe on `id`.',
        'Compatibility: FULL_TRANSITIVE. Every new field has a default. A change of meaning uses a new field or a new event type.',
        'Retention: 7 days. Data rule: ids only, no card numbers, no emails, no full names.',
        'Acceptance checks: (1) The registry rejects a new field with no default. (2) A contract test reads a v2 event with the v1 consumer. (3) A 7-day replay into a new consumer ends with zero deserialization errors.',
      ],
      rubric: [
        { id: 'r1', text: 'Names one owning team and a complete envelope with an event id.' },
        { id: 'r2', text: 'States the key and that order holds per key only.' },
        { id: 'r3', text: 'States at-least-once delivery and the dedupe key for consumers.' },
        { id: 'r4', text: 'Selects a TRANSITIVE mode and the default rule for new fields.' },
        { id: 'r5', text: 'States retention and a data rule that excludes card data and personal data.' },
        { id: 'r6', text: 'Gives three acceptance checks that a test or the registry can run.' },
      ],
      passCount: 4,
      explanation:
        'A contract answers the questions that each consumer would otherwise guess. The acceptance checks turn it into tests that block a breaking change before deploy.',
    },
    {
      id: '12.9.r3',
      type: 'match',
      exercise: 'label',
      proofs: ['a'],
      prompt: 'Match each Avro change with its effect.',
      pairs: [
        { id: 'a', left: 'Add a field with a default', right: 'Safe for old readers, new readers, and replay' },
        { id: 'b', left: 'Add a field with no default', right: 'New readers and replay fail on old events' },
        { id: 'c', left: 'Remove a field with no default', right: 'Old readers fail on new events' },
        { id: 'd', left: 'Rename a field with no alias', right: 'Breaks in both directions' },
        { id: 'e', left: 'Change cents to dollars, same type', right: 'No error, wrong values' },
      ],
      explanation: 'Defaults make a field change safe in Avro. A rename is a remove plus an add. A unit change needs a human review.',
    },
    {
      id: '12.9.r4',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      multiple: true,
      prompt: 'A subject uses BACKWARD_TRANSITIVE. Which changes does the registry reject? Select all that apply.',
      options: [
        {
          id: 'a',
          text: 'Add `merchantId` of type string with no default.',
          correct: true,
          why: 'New readers cannot fill the field for old events. This breaks backward compatibility.',
        },
        {
          id: 'b',
          text: 'Change `quantity` from `long` to `int`.',
          correct: true,
          why: 'A new `int` reader cannot read old `long` values. Avro promotes only to a wider type.',
        },
        {
          id: 'c',
          text: 'Remove `legacyCode`, which has no default.',
          correct: false,
          why: 'New readers ignore the field in old events, so this is backward compatible. It breaks old readers, which BACKWARD does not check.',
        },
        {
          id: 'd',
          text: 'Change `amount` from dollars to cents, same type.',
          correct: false,
          why: 'The schema does not change, so the registry sees nothing. This is the semantic break.',
        },
      ],
      explanation:
        'BACKWARD protects new readers only. Removing a required field passes it and still breaks consumers that have not upgraded. Use FULL_TRANSITIVE when deploy order is not controlled.',
    },
    {
      id: '12.9.r5',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a', 'e'],
      prompt:
        'After a producer deploy at 10:00, the revenue dashboard shows 100x revenue. No consumer logs an error, and the registry accepted the new schema. What is the most probable cause?',
      options: [
        {
          id: 'a',
          text: 'A field kept its name and type but changed its unit, for example to cents.',
          correct: true,
          why: 'Only a semantic change gives wrong values with no errors and no registry rejection.',
        },
        {
          id: 'b',
          text: 'A new field with no default.',
          correct: false,
          why: 'That gives read errors, not wrong values.',
        },
        {
          id: 'c',
          text: 'Duplicate events from a redelivery.',
          correct: false,
          why: 'Duplicates can double a total, not multiply it by exactly 100 from one deploy time.',
        },
        {
          id: 'd',
          text: 'The consumers use an old schema version.',
          correct: false,
          why: 'Old readers of a compatible schema read the same values. The factor 100 points to a unit.',
        },
      ],
      explanation: 'A clean factor such as 100 or 1,000 after a deploy points to a unit change. Roll back the producer, then add a new field.',
    },
  ],
  checklist: [
    'One team owns the event type, and the envelope has an event id, type, schema version, time, and source.',
    'The subject has a compatibility mode, and replay over retention uses a TRANSITIVE mode.',
    'Every new field has a default.',
    'No field keeps its name while its unit or meaning changes.',
    'The event carries only data that its consumers need: no card numbers, no email addresses.',
  ],
  glossary: [
    'event-contract',
    'event-envelope',
    'cloudevents',
    'schema-registry',
    'schema-subject',
    'compatibility-mode',
    'schema-backward-compat',
    'schema-forward-compat',
    'schema-full-compat',
    'schema-transitive-compat',
    'semantic-change',
  ],
};
