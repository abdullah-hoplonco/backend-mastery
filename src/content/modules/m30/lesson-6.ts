import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'retention-target',
    term: 'Retention target',
    definition:
      'The maximum time that data about a subject may stay readable in any copy after an erasure request or after its retention period ends. Every copy must fit it.',
  },
  {
    id: 'copy-inventory',
    term: 'Copy inventory',
    definition:
      'The list of every place that holds a copy of a record: replicas, caches, indexes, topics, warehouses, logs, buckets, backups, queues, vendors, and event stores. Each entry has an owner and a maximum delay.',
  },
  {
    id: 'erasure-request',
    term: 'Erasure request',
    definition:
      'A request from a person to delete their personal data, for example under GDPR Article 17. The system must answer within one month, with an extension in some cases.',
  },
  {
    id: 'deletion-ledger',
    term: 'Deletion ledger',
    definition:
      'A table that records each erasure request with the subject ID, the request time, the deadline, and the acknowledgement of each copy owner.',
  },
  {
    id: 'deletion-tracker',
    term: 'Deletion tracker',
    definition:
      'A job that checks the deletion ledger. It alerts when a copy owner has not acknowledged an erasure before the internal deadline.',
  },
  {
    id: 'suppression-list',
    term: 'Suppression list',
    definition:
      'A list of keyed hashes of erased subject IDs with the erasure date. It proves the deletion, and a restore or a replay uses it to delete the subjects again.',
  },
  {
    id: 'crypto-shredding',
    term: 'Crypto-shredding',
    definition:
      'Encrypting the personal fields of a subject with a key for that subject, then deleting the key to erase. Every copy of the ciphertext, also in backups and logs, becomes unreadable.',
  },
  {
    id: 'per-subject-key',
    term: 'Per-subject key',
    definition:
      'A data key that encrypts the personal fields of one person only. Deleting it erases that person from every copy of the ciphertext, and no other person.',
  },
  {
    id: 'log-compaction',
    term: 'Log compaction',
    definition:
      'A Kafka topic setting (`cleanup.policy=compact`) that keeps only the last value of each key. The cleaner never touches the active segment, so old values can stay for days.',
    aws: 'Amazon MSK (Kafka topic config)',
    gcp: 'Managed Service for Apache Kafka',
    azure: 'Event Hubs log compaction',
  },
  {
    id: 'kafka-tombstone',
    term: 'Tombstone (compacted topic)',
    definition:
      'A record with a key and a null value in a compacted topic. Compaction then removes the older values of that key, and later removes the tombstone after `delete.retention.ms`.',
  },
  {
    id: 'max-compaction-lag',
    term: '`max.compaction.lag.ms`',
    definition:
      'A Kafka topic setting that sets the longest time a record can stay uncompacted. It also rolls the active segment, so a low-write topic still compacts in time.',
  },
  {
    id: 'noncurrent-version-expiration',
    term: 'Noncurrent version expiration',
    definition:
      'An S3 lifecycle action that deletes old versions a set number of days after they stop being current. Without it, a versioned bucket keeps deleted data forever.',
    aws: 'S3 lifecycle `NoncurrentVersionExpiration`',
    gcp: 'Object Lifecycle `daysSinceNoncurrentTime`',
    azure: 'Blob lifecycle management for previous versions',
  },
  {
    id: 'legal-hold',
    term: 'Legal hold',
    definition:
      'A flag that stops deletion of specific data because of a lawsuit, an investigation, or a legal duty. It overrides normal retention until someone removes it.',
    aws: 'S3 Object Lock legal hold; AWS Backup legal hold',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd30-copy-map',
    title: 'Every copy of a rider record, with its delay',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'cache', kind: 'cache', label: 'Redis', sub: 'TTL 1 h', col: 0, row: 0 },
      { id: 'rep', kind: 'datastore', label: 'Read replica', sub: 'seconds', col: 1, row: 0 },
      { id: 'es', kind: 'datastore', label: 'ride_events', sub: 'event store: never', col: 2, row: 0 },
      { id: 'vendor', kind: 'external', label: 'CRM vendor', sub: 'their policy', col: 3, row: 0 },
      { id: 'svc', kind: 'service', label: 'rides-api', col: 0, row: 1 },
      { id: 'pri', kind: 'datastore', label: 'riders primary', sub: 'DELETE: now', col: 1, row: 1 },
      { id: 'cdc', kind: 'queue', label: 'CDC topic', sub: 'compacted: 7 d+', col: 2, row: 1 },
      { id: 'search', kind: 'datastore', label: 'Search index', sub: 'no delete path', col: 3, row: 1 },
      { id: 'logs', kind: 'datastore', label: 'Log group', sub: '30 days', col: 0, row: 2 },
      { id: 'bk', kind: 'datastore', label: 'RDS backups', sub: '35 days', col: 1, row: 2 },
      { id: 'wh', kind: 'datastore', label: 'Warehouse', sub: 'no delete path', col: 2, row: 2 },
    ],
    edges: [
      { id: 'c1', from: 'svc', to: 'cache', kind: 'sync' },
      { id: 'c2', from: 'svc', to: 'pri', kind: 'sync', label: 'DELETE' },
      { id: 'c3', from: 'pri', to: 'rep', kind: 'link' },
      { id: 'c4', from: 'svc', to: 'es', kind: 'async', label: 'append' },
      { id: 'c5', from: 'svc', to: 'vendor', kind: 'sync' },
      { id: 'c6', from: 'pri', to: 'cdc', kind: 'async' },
      { id: 'c7', from: 'cdc', to: 'search', kind: 'async' },
      { id: 'c8', from: 'cdc', to: 'wh', kind: 'async' },
      { id: 'c9', from: 'svc', to: 'logs', kind: 'async' },
      { id: 'c10', from: 'pri', to: 'bk', kind: 'link' },
    ],
    failures: ['es', 'search', 'wh'],
  },
  {
    id: 'd30-deletion-flow',
    title: 'The deletion path: ledger, outbox, handlers, tracker',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'req', kind: 'client', label: 'Erasure request', col: 0, row: 0 },
      { id: 'led', kind: 'datastore', label: 'Deletion ledger', sub: 'deadline day 25', col: 1, row: 0 },
      { id: 'ob', kind: 'queue', label: 'Outbox event', sub: 'erasure_requested', col: 2, row: 0 },
      { id: 'h1', kind: 'process', label: 'search handler', col: 0, row: 1 },
      { id: 'h2', kind: 'process', label: 'warehouse job', col: 1, row: 1 },
      { id: 'h3', kind: 'process', label: 'vendor handler', col: 2, row: 1 },
      { id: 'h4', kind: 'process', label: 'key shredder', col: 3, row: 1 },
      { id: 'ack', kind: 'note', label: 'Acks in ledger', col: 1, row: 2 },
      { id: 'trk', kind: 'process', label: 'Tracker', sub: 'daily', col: 2, row: 2 },
      { id: 'alert', kind: 'note', label: 'Alert: missing', sub: 'owner paged', col: 3, row: 2 },
    ],
    edges: [
      { id: 'f1', from: 'req', to: 'led', kind: 'sync' },
      { id: 'f2', from: 'led', to: 'ob', kind: 'async', label: 'same tx' },
      { id: 'f3', from: 'ob', to: 'h1', kind: 'async' },
      { id: 'f4', from: 'ob', to: 'h2', kind: 'async' },
      { id: 'f5', from: 'ob', to: 'h3', kind: 'async' },
      { id: 'f6', from: 'ob', to: 'h4', kind: 'async' },
      { id: 'f7', from: 'h2', to: 'ack', kind: 'sync', label: 'ack' },
      { id: 'f8', from: 'ack', to: 'trk', kind: 'link' },
      { id: 'f9', from: 'trk', to: 'alert', kind: 'sync' },
    ],
    steps: [
      {
        caption: 'The API writes the request to the ledger with the subject ID and a deadline, in the same transaction as the outbox event.',
        active: ['req', 'led', 'ob', 'f1', 'f2'],
        packet: 'f2',
      },
      {
        caption: 'Each copy owner consumes `subject.erasure_requested` and runs an idempotent handler. A retry of the same event does no harm.',
        active: ['ob', 'h1', 'h2', 'h3', 'h4', 'f3', 'f4', 'f5', 'f6'],
        packet: 'f4',
      },
      { caption: 'Each handler writes its acknowledgement to the ledger.', active: ['h2', 'ack', 'f7'], packet: 'f7' },
      {
        caption: 'The tracker checks the ledger every day. A missing acknowledgement on day 25 pages the owner of that copy.',
        active: ['ack', 'trk', 'alert', 'f8', 'f9'],
        packet: 'f9',
      },
    ],
  },
  {
    id: 'd30-crypto-shred',
    title: 'Crypto-shredding: delete one key, erase every copy',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'proj', kind: 'process', label: 'Projection', sub: 'rebuilds riders', col: 0, row: 0 },
      { id: 'es', kind: 'datastore', label: 'ride_events', sub: 'name: ciphertext', col: 1, row: 0 },
      { id: 'cp', kind: 'datastore', label: 'Backups, topic', sub: 'same ciphertext', col: 2, row: 0 },
      { id: 'ks', kind: 'service', label: 'Key store', sub: 'per-subject keys', col: 1, row: 1 },
      { id: 'gone', kind: 'note', label: 'Unreadable', sub: 'in every copy', col: 2, row: 1 },
    ],
    edges: [
      { id: 'k1', from: 'proj', to: 'es', kind: 'sync', label: 'read event' },
      { id: 'k2', from: 'proj', to: 'ks', kind: 'sync', label: 'get key' },
      { id: 'k3', from: 'es', to: 'cp', kind: 'link', label: 'copies' },
      { id: 'k4', from: 'ks', to: 'gone', kind: 'link', label: 'key deleted' },
    ],
    steps: [
      {
        caption: 'The `RiderRenamed` event stores the name encrypted with the key of rider 8812. The event store stays append-only.',
        active: ['es', 'proj', 'k1'],
        packet: 'k1',
      },
      {
        caption: 'To rebuild the read model, the projection gets the key of the rider and decrypts the name.',
        active: ['proj', 'ks', 'k2'],
        packet: 'k2',
      },
      {
        caption: 'Erasure deletes the key. The events, the topic, and every backup still hold the ciphertext, but nobody can read it.',
        active: ['ks', 'gone', 'cp', 'k3', 'k4'],
        failed: ['k2'],
      },
      {
        caption: 'The projection must handle a missing key: it writes "erased rider" and continues. A crash here stops every rebuild.',
        active: ['proj', 'ks'],
      },
    ],
  },
  {
    id: 'd30-deletion-timeline',
    title: 'How long a deleted record stays readable in each copy',
    cols: 2,
    rows: 6,
    nodes: [
      { id: 'a1', kind: 'note', label: 'Search index', col: 0, row: 0 },
      { id: 'b1', kind: 'note', label: '~1 min', sub: 'if a handler runs', col: 1, row: 0 },
      { id: 'a2', kind: 'note', label: 'Redis cache', col: 0, row: 1 },
      { id: 'b2', kind: 'note', label: '1 h', sub: 'TTL, or delete key', col: 1, row: 1 },
      { id: 'a3', kind: 'note', label: 'Compacted topic', col: 0, row: 2 },
      { id: 'b3', kind: 'note', label: '7+ days', sub: 'segment.ms', col: 1, row: 2 },
      { id: 'a4', kind: 'note', label: 'Log group', col: 0, row: 3 },
      { id: 'b4', kind: 'note', label: '30 days', sub: 'retention only', col: 1, row: 3 },
      { id: 'a5', kind: 'note', label: 'RDS backups', col: 0, row: 4 },
      { id: 'b5', kind: 'note', label: '35 days', sub: 'retention period', col: 1, row: 4 },
      { id: 'a6', kind: 'note', label: 'Manual snapshot', col: 0, row: 5 },
      { id: 'b6', kind: 'note', label: 'Forever', sub: 'until deleted', col: 1, row: 5 },
    ],
    edges: [
      { id: 't1', from: 'a1', to: 'b1', kind: 'link' },
      { id: 't2', from: 'a2', to: 'b2', kind: 'link' },
      { id: 't3', from: 'a3', to: 'b3', kind: 'link' },
      { id: 't4', from: 'a4', to: 'b4', kind: 'link' },
      { id: 't5', from: 'a5', to: 'b5', kind: 'link' },
      { id: 't6', from: 'a6', to: 'b6', kind: 'link' },
    ],
    failures: ['b6'],
  },
];

export const lesson: Lesson = {
  id: '30.6',
  title: 'Data retention and deletion across copies',
  minutes: 25,
  objectives: [
    'List every copy of a record, including an event store, and design a deletion path that reaches each copy within the retention target.',
    'Predict how long a deleted record stays readable in a log-compacted topic, a versioned bucket, a backup, and a log group.',
    'Select crypto-shredding or retention expiry for a copy that you cannot edit, and give the trade-off.',
  ],
  pretest: [
    {
      id: '30.6.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A handler runs `DELETE FROM riders WHERE id = $1` with `ON DELETE CASCADE`. A CDC pipeline feeds a search index and a warehouse. Where is the rider data 30 days later?',
      options: [
        {
          id: 'a',
          text: 'Still in the search index, the warehouse, the backups, and the logs, unless each one has its own deletion path.',
          correct: true,
          why: 'CASCADE reaches only rows in the same database. Each downstream copy needs its own handler or its own expiry.',
        },
        {
          id: 'b',
          text: 'Nowhere, because CDC sends the delete to every consumer.',
          correct: false,
          why: 'CDC publishes a delete event. Each consumer must handle it. A warehouse that appends rows, or an index sink that ignores deletes, keeps the data.',
        },
        {
          id: 'c',
          text: 'Only in the backups.',
          correct: false,
          why: 'Backups are one copy. Indexes, warehouses, logs, caches, and vendors are others, each with its own delay.',
        },
        {
          id: 'd',
          text: 'Nowhere, because CASCADE deletes all related data.',
          correct: false,
          why: 'CASCADE follows foreign keys inside one database. It knows nothing about other systems.',
        },
      ],
      explanation: 'A delete in the primary database is the start of the deletion, not the end. Every copy needs a path or an expiry.',
    },
    {
      id: '30.6.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'An S3 bucket has versioning on. The app calls `DeleteObject` on `exports/rider-8812.csv` with no version ID. What happens to the data?',
      options: [
        {
          id: 'a',
          text: 'S3 adds a delete marker. The old version stays and can be read by version ID until a lifecycle rule or a person deletes it.',
          correct: true,
          why: 'In a versioned bucket, a delete without a version ID hides the object. The data stays as a noncurrent version.',
        },
        {
          id: 'b',
          text: 'S3 deletes the object and all its versions.',
          correct: false,
          why: 'Only a delete with a version ID removes a version. A plain delete adds a marker.',
        },
        {
          id: 'c',
          text: 'S3 rejects the delete, because versioning protects objects.',
          correct: false,
          why: 'Versioning allows deletes. Object Lock is the feature that blocks them.',
        },
        {
          id: 'd',
          text: 'The object is gone after the default 30-day lifecycle.',
          correct: false,
          why: 'S3 has no default lifecycle. Noncurrent versions stay forever without a `NoncurrentVersionExpiration` rule.',
        },
      ],
      explanation: 'Versioned buckets need a noncurrent version expiration rule that fits the retention target.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'A rider asks `rides` to erase the account. The agent-written handler runs `DELETE FROM riders WHERE id = $1`, with `ON DELETE CASCADE`, and returns 204.',
    },
    {
      kind: 'p',
      text: '30 days later, support finds the rider trips in the search index and the rider name in the analytics warehouse. The CDC topic is log-compacted and gets few writes. The event store `ride_events` holds `RiderRenamed` events with the name in clear text.',
    },
    {
      kind: 'p',
      text: 'The privacy team asks you for a deletion design that works for every copy, and the worst-case time for each one. Confirm the legal deadlines and duties with counsel; this lesson gives the engineering levers.',
    },
  ],
  segments: [
    {
      id: '30.6.s1',
      heading: 'The copy inventory',
      blocks: [
        {
          kind: 'p',
          text: 'Build a {{term:copy-inventory}}: follow the data from the primary row. Read replicas follow the primary. Caches, the search index, the CDC topic and its consumers, the warehouse, and logs each hold a copy.',
        },
        {
          kind: 'p',
          text: 'Then add the copies that teams forget: old object versions, backups and PITR, dead-letter queues, vendors such as a CRM, and the event store.',
        },
        {
          kind: 'p',
          text: 'Short version of lesson 29.5: an {{term:event-store}} is an append-only log of domain events. A {{term:projection}} builds a read model from it. You cannot edit an old event in place.',
        },
        { kind: 'diagram', diagramId: 'd30-copy-map', caption: 'Each copy with its delay. Red copies have no deletion path.' },
      ],
    },
    {
      id: '30.6.s2',
      heading: 'The deletion path',
      blocks: [
        {
          kind: 'p',
          text: 'Write the {{term:erasure-request}} to a {{term:deletion-ledger}} with the subject ID and a deadline. Publish `subject.erasure_requested` through the outbox (lesson 12.7). Each copy owner runs an idempotent handler (lesson 12.4) and writes an acknowledgement.',
        },
        { kind: 'diagram', diagramId: 'd30-deletion-flow', caption: 'Step through one erasure from request to alert.' },
        {
          kind: 'p',
          text: 'A {{term:deletion-tracker}} checks all acknowledgements before the deadline and alerts on a missing one. Keep a {{term:suppression-list}}: a keyed hash of the subject ID and the date. It proves the deletion, and a restore uses it to delete the subject again.',
        },
        {
          kind: 'ask',
          question: 'Why a keyed hash in the suppression list, and not the plain rider ID?',
          answer:
            'The list must outlive the deletion. A plain ID keeps a personal identifier after the erasure. A keyed hash lets the system match a restored row, but reveals nothing to a reader without the key.',
        },
      ],
    },
    {
      id: '30.6.s3',
      heading: 'Copies that you cannot edit',
      blocks: [
        {
          kind: 'p',
          text: 'Option 1 is retention expiry. The copy ends on its own schedule, and the schedule fits the {{term:retention-target}}. A restore applies the suppression list before it serves traffic.',
        },
        {
          kind: 'p',
          text: 'Option 2 is {{term:crypto-shredding}}. Encrypt the personal fields with a {{term:per-subject-key}}, then delete the key. Every copy of the ciphertext becomes unreadable: events, topics, and backups.',
        },
        { kind: 'diagram', diagramId: 'd30-crypto-shred', caption: 'Step through encrypt, read, and shred.' },
        {
          kind: 'table',
          head: ['', 'Retention expiry', 'Crypto-shredding'],
          rows: [
            ['Fits', 'Copies with a short, fixed life: backups, logs', 'Copies that never expire: event stores, compacted topics'],
            ['Cost', 'Shorter recovery window', 'A key store, a key lookup per read, projections that handle a missing key'],
            ['Risk', 'A restore brings data back unless it applies the suppression list', 'Losing the key store erases everyone'],
          ],
        },
      ],
    },
    {
      id: '30.6.s4',
      heading: 'Delay per copy',
      blocks: [
        {
          kind: 'p',
          text: 'A topic with {{term:log-compaction}} keeps the last value per key. A {{term:kafka-tombstone|tombstone}} (a null value) removes the key. Compaction never touches the active segment, so a low-write topic keeps old values for `segment.ms` (default 7 days) or longer.',
        },
        {
          kind: 'p',
          text: '{{term:max-compaction-lag|`max.compaction.lag.ms`}} sets an upper bound. A versioned S3 bucket adds a {{term:delete-marker}}, and old versions stay until {{term:noncurrent-version-expiration}}. Object Lock in compliance mode blocks deletion until the retain-until date.',
        },
        {
          kind: 'p',
          text: 'CloudWatch Logs cannot delete one event, so the retention decides. The deletion can come up to 3 days after the retention ends. RDS automated backups last 1 to 35 days. Manual snapshots stay until someone deletes them.',
        },
        { kind: 'diagram', diagramId: 'd30-deletion-timeline', caption: 'The worst copy decides the real deletion time.' },
      ],
    },
    {
      id: '30.6.s5',
      heading: 'What you must keep',
      blocks: [
        {
          kind: 'p',
          text: 'Some records have a legal duty to stay, for example payment and tax records. Keep the minimum fields for that duty, and delete or shred the rest. A {{term:legal-hold}} stops deletion of specific data until someone removes it.',
        },
        {
          kind: 'p',
          text: 'GDPR gives one month to answer an erasure request, with an extension in some cases. Set the internal deadline earlier, for example day 25, so the tracker has time to escalate.',
        },
        {
          kind: 'notice',
          level: 'note',
          text: 'Confirm the legal duties, the exceptions, and the deadlines with counsel or the compliance owner. The lead owns the engineering path that meets them.',
        },
      ],
    },
  ],
  worked: {
    title: 'Design the deletion path for a rides rider',
    problem: [
      {
        kind: 'p',
        text: 'The retention target is 30 days from the request. Use the copy map of `rides`. Design the path, and check the worst case.',
      },
    ],
    steps: [
      {
        text: 'List ten copies, each with an owner and a maximum delay. They are the primary, replica, Redis, search, CDC topic, warehouse, event store, CRM vendor, logs (30 days), and backups (35 days).',
        fade: 0,
      },
      { text: 'Find the worst delay: automated backups at 35 days, over the 30-day target.', fade: 1 },
      {
        text: 'Select: crypto-shred the personal fields in the event store and the CDC topic. Reduce the backup retention to 21 days. Apply the suppression list on each restore.',
        fade: 0,
      },
      {
        text: 'Define the handlers: delete the search document by rider ID, a daily warehouse delete job, the vendor delete API, and a cache delete. Each one is idempotent and writes an acknowledgement.',
        fade: 1,
      },
      { text: 'Set the tracker deadline at day 25, with an alert to the owner of each missing acknowledgement.', fade: 0 },
      {
        text: 'Check the worst case. Logs keep 30 days, which is at the target with no margin, so cut log retention to 14 days and keep names out of logs. Then the backups decide: 1 day for the handlers + 21 days = 22 days, below 30.',
        fade: 2,
      },
    ],
    result:
      'Every copy has a path or an expiry within the target. The ledger and the tracker prove it for each request, and the suppression list protects against a restore.',
  },
  failureModes: [
    {
      title: 'A missed copy',
      symptom: 'An erased rider is still found after the deadline.',
      signals:
        'The tracker shows acknowledgements from 6 of 7 handlers after 30 days: `erasure 41f2 missing_ack=search-indexer age_days=30`. An access request after the deletion finds records in the search index.',
      fix: 'Give each copy an owner. A new data store needs a deletion handler before launch. Run a daily check that searches each copy for erased subject IDs.',
    },
    {
      title: 'A restore brings back deleted data',
      symptom: 'An erased rider can log in after an incident.',
      signals:
        'After a PITR restore during an incident, the `riders` row count jumps by 1,200. Login logs show a user ID that the suppression list contains.',
      fix: 'Add a restore runbook step: "apply the suppression list before traffic". Test it in the restore test (lesson 21.4).',
    },
    {
      title: 'A compacted topic still serves the old value',
      symptom: 'A new consumer rebuilds a profile with an erased name.',
      signals:
        'The consumer reads from offset 0. The topic has `cleanup.policy=compact`, `segment.ms=604800000`, and about 20 writes per hour, so the active segment holds 6 days of old values.',
      fix: 'Set `max.compaction.lag.ms` to fit the target. Crypto-shred the personal fields in the events.',
    },
  ],
  drill: {
    id: '30.6.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'c'],
    prompt:
      'An agent wrote "Account deletion v1" for `rides`: a design note, the deletion handler, and Terraform for the exports bucket and the database. Review them together. Mark the lines with defects.',
    artifact: {
      title: 'docs/account-deletion-v1.md, src/erase.ts, infra/data.tf',
      language: 'text',
      lines: [
        '## docs/account-deletion-v1.md',
        'Scope: when a rider asks for erasure, delete the account row and the session cache.',
        'Related rows (trips, payment methods) go with ON DELETE CASCADE.',
        'Backups: RDS automated backups expire within 30 days, inside the GDPR deadline.',
        'Exports: CSV exports in s3://rides-exports expire after 7 days by lifecycle rule.',
        '',
        '// src/erase.ts',
        'export async function eraseRider(riderId: string, requestedAt: Date): Promise<void> {',
        '  await db.tx(async (tx) => {',
        "    await tx.query('DELETE FROM riders WHERE id = $1', [riderId]);",
        "    await tx.query('INSERT INTO erasures (subject_hash, requested_at) VALUES ($1, $2) ON CONFLICT DO NOTHING',",
        "      [hmacSha256(ERASURE_KEY, riderId), requestedAt]);",
        '  });',
        '  await redis.del(`session:${riderId}`, `rider:${riderId}`);',
        "  metrics.increment('erasure.completed', { store: 'rides-db' });",
        '}',
        '',
        '# infra/data.tf',
        'resource "aws_s3_bucket_versioning" "exports" {',
        '  bucket = aws_s3_bucket.exports.id',
        '  versioning_configuration { status = "Enabled" }',
        '}',
        'resource "aws_s3_bucket_lifecycle_configuration" "exports" {',
        '  bucket = aws_s3_bucket.exports.id',
        '  rule {',
        '    id     = "expire-exports"',
        '    status = "Enabled"',
        '    filter {}',
        '    expiration { days = 7 }',
        '  }',
        '}',
        'resource "aws_db_instance" "rides" {',
        '  identifier              = "rides-prod"',
        '  engine                  = "postgres"',
        '  engine_version          = "16.4"',
        '  backup_retention_period = 35',
        '  deletion_protection     = true',
        '}',
      ],
    },
    defects: [
      {
        lines: [2, 14],
        title: 'The deletion reaches only the database and the cache',
        why: 'The note has no copy inventory. The handler deletes the row and two cache keys, but not the search document, the CRM vendor record, or the `RiderRenamed` events in `ride_events`. Those copies keep the name with no end date.',
        fix: 'Add a copy inventory with an owner and a delay per copy. Publish `subject.erasure_requested` through the outbox, add a handler per copy with an acknowledgement, and crypto-shred the event store fields.',
      },
      {
        lines: [21, 29],
        title: 'Versioned bucket with no noncurrent version expiration',
        why: 'Versioning is on, and the lifecycle rule expires only current versions. After 7 days S3 adds a delete marker, and every export stays readable by version ID forever.',
        fix: 'Add `noncurrent_version_expiration { noncurrent_days = 1 }` and an `expired_object_delete_marker` cleanup rule, or turn versioning off for this bucket.',
      },
      {
        lines: [4, 36],
        title: 'The note says 30 days, the Terraform keeps backups 35 days',
        why: '`backup_retention_period = 35` keeps PITR data for 35 days, over the 30-day claim. A restore in that window also brings erased riders back, and the design has no restore step for them.',
        fix: 'Set `backup_retention_period` to fit the target, for example 21. Add a restore runbook step that applies the erasures list before traffic.',
      },
    ],
    decoys: [
      {
        lines: [11, 12],
        why: 'The erasure record stores a keyed hash of the rider ID and the request date, with no plain ID. This is correct: it proves the deletion, and a restore can apply it again.',
      },
    ],
    explanation:
      'Each part is plausible alone. The note promises 30 days, the Terraform says 35, and the bucket keeps everything. The handler covers two copies out of eight. Check every claim of a deletion design against the infrastructure that holds the copies.',
  },
  retrieval: [
    {
      id: '30.6.r1',
      type: 'written',
      exercise: 'spec',
      proofs: ['c'],
      prompt:
        'Write the deletion-path section of the spec for a new `loyalty` service. It stores points per rider in PostgreSQL, sends events to a Kafka topic, and syncs rider emails to a marketing vendor. The retention target is 30 days.',
      modelAnswer: [
        'Copy inventory: the `loyalty` database (owner loyalty team, delete at once) and its backups (14-day retention). The `loyalty-events` topic (personal fields encrypted per rider). The marketing vendor (delete API, 48 hours).',
        'Trigger: consume `subject.erasure_requested` from the outbox. The handler is idempotent and retried with backoff.',
        'Each handler writes an acknowledgement to the deletion ledger. The tracker alerts the owner if an acknowledgement is missing on day 25.',
        'Events: crypto-shred the per-rider key; projections write "erased" on a missing key.',
        'Restores apply the suppression list before traffic. Test this in the restore test.',
      ],
      rubric: [
        { id: 'r1', text: 'Lists every copy (database, backups, topic, vendor) with an owner and a maximum delay.' },
        { id: 'r2', text: 'Uses the shared erasure event and an idempotent handler with retries.' },
        { id: 'r3', text: 'Writes an acknowledgement, and a tracker alerts before the deadline.' },
        { id: 'r4', text: 'Handles the topic by crypto-shredding or a compaction setting that fits the target.' },
        { id: 'r5', text: 'Makes restores apply the suppression list.' },
        { id: 'r6', text: 'Shows a worst case that fits 30 days.' },
      ],
      passCount: 4,
      explanation:
        'A deletion spec is a list of copies with a path for each one, plus proof. Without the ledger and the tracker, nobody knows if a copy was missed.',
    },
    {
      id: '30.6.r2',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'An erasure request arrives on day 0. Handlers finish on day 2. There are three copies. Logs have 30-day retention, and a log line with the name was written on day 0. Automated backups have 14-day retention. A versioned bucket has `noncurrent_days = 30`, and the handler deletes the object on day 2. What is the worst-case day when the last copy is gone?',
      unit: 'days',
      answer: 32,
      tolerance: { kind: 'abs', value: 2 },
      steps: [
        'Logs: the line from day 0 reaches its retention on day 30. CloudWatch Logs can take up to 3 more days to delete it.',
        'Backups: the last backup with the record is from day 2 at most, so it expires by day 16.',
        'Bucket: the object becomes noncurrent on day 2, and expires 30 days later, on day 32. Lifecycle actions can also run up to a day late.',
        'The worst copies decide: about day 32, and the logs are close behind. Set `noncurrent_days` lower, for example 1, and cut the log retention to fit a 30-day target.',
      ],
      explanation:
        'Compute the delay per copy and take the maximum. The copy that nobody thinks about, here the old object version, usually decides.',
    },
    {
      id: '30.6.r3',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c'],
      justify: true,
      prompt:
        'The `ride_events` event store keeps events forever for audit and projection rebuilds. `RiderRenamed` events hold names. RDS backups last 14 days. Which design do you select for erasure?',
      options: [
        {
          id: 'a',
          text: 'Crypto-shred the personal fields in the events with per-rider keys. Keep retention expiry for the 14-day backups, with the suppression list on restore.',
          correct: true,
          why: 'Events never expire, so only shredding reaches them, also in old backups and topics. Backups already fit the target, so expiry is the cheaper lever there.',
        },
        {
          id: 'b',
          text: 'Rewrite the event store without the erased rider events.',
          correct: false,
          why: 'This breaks the append-only rule, changes the history that audits rely on, and does not reach the copies in topics and backups.',
        },
        {
          id: 'c',
          text: 'Crypto-shred everything, including the main `riders` table.',
          correct: false,
          why: 'The primary table can delete rows directly. A key lookup on every read adds cost and latency with no gain.',
        },
        {
          id: 'd',
          text: 'Set a 30-day retention on the event store.',
          correct: false,
          why: 'Rebuilds and audits need the full history. Expiry removes every rider, not one.',
        },
      ],
      explanation:
        'Use crypto-shredding for copies that never expire or that you cannot edit. Use expiry where the copy already has a short, fixed life.',
    },
    {
      id: '30.6.r4',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'A compacted Kafka topic has `segment.ms=604800000` (7 days) and about 20 writes per hour. The deletion handler writes a tombstone for key `rider-8812` at 09:00. A new consumer reads from offset 0 at 15:00 the same day. What does it see?',
      options: [
        {
          id: 'a',
          text: 'The old values of `rider-8812`, then the tombstone, because the active segment is not compacted yet.',
          correct: true,
          why: 'The segment rolls after 7 days at this write rate. Until then the cleaner does not touch it, so all values stay readable.',
        },
        {
          id: 'b',
          text: 'Only the tombstone.',
          correct: false,
          why: 'Compaction removes old values only in closed segments. The active segment keeps everything.',
        },
        {
          id: 'c',
          text: 'Nothing for that key, because Kafka deletes it at once.',
          correct: false,
          why: 'Kafka does not delete records on write. The log cleaner works later, on closed segments.',
        },
        {
          id: 'd',
          text: 'An error, because the key was deleted.',
          correct: false,
          why: 'Consumers read records. A tombstone is a normal record with a null value.',
        },
      ],
      explanation:
        'A tombstone starts the deletion in a compacted topic. `segment.ms` and `max.compaction.lag.ms` decide when old values are really gone.',
    },
    {
      id: '30.6.r5',
      type: 'choice',
      exercise: 'recall',
      proofs: ['b'],
      prompt: 'After a PITR restore of the `rides` database during an incident, what must happen before the service takes traffic?',
      options: [
        {
          id: 'a',
          text: 'Apply the suppression list: delete or shred every subject erased after the restore point.',
          correct: true,
          why: 'The restored data comes from before some erasures. The suppression list knows which subjects to remove again.',
        },
        {
          id: 'b',
          text: 'Nothing: the next deletion run will catch the erased subjects.',
          correct: false,
          why: 'Erasure handlers run once per request. Nothing triggers them again after a restore.',
        },
        {
          id: 'c',
          text: 'Ask each erased rider to send a new request.',
          correct: false,
          why: 'The duty is on the system, not on the person. The erased riders do not know about the restore.',
        },
        {
          id: 'd',
          text: 'Restore only from backups taken after the last erasure.',
          correct: false,
          why: 'During an incident the restore point is chosen by the data loss, not by the erasure log. Erasures happen every day.',
        },
      ],
      explanation: 'Backups and erasures conflict. The suppression list resolves the conflict, and the restore test must prove it.',
    },
  ],
  checklist: [
    'Does the design list every copy, with an owner and a maximum delay?',
    'Do a ledger and a tracker prove that each copy acknowledged before the deadline?',
    'Is each deletion handler idempotent and retried?',
    'Do backups and immutable stores fit the target by expiry or crypto-shredding, and does a restore apply the deletions again?',
    'Do versioned buckets, compacted topics, and log groups have settings that remove old data within the target?',
  ],
  glossary: [
    'retention-target',
    'copy-inventory',
    'erasure-request',
    'deletion-ledger',
    'deletion-tracker',
    'suppression-list',
    'crypto-shredding',
    'per-subject-key',
    'log-compaction',
    'kafka-tombstone',
    'max-compaction-lag',
    'noncurrent-version-expiration',
    'legal-hold',
  ],
};
