import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'logical-decoding',
    term: 'Logical decoding',
    definition:
      'The PostgreSQL feature that turns WAL records into row changes (insert, update, delete) for a consumer. It needs `wal_level = logical` and an output plugin.',
    aws: 'RDS parameter `rds.logical_replication = 1` (static, needs a reboot)',
    gcp: 'Cloud SQL flag `cloudsql.logical_decoding = on`',
    azure: 'Server parameter `wal_level = logical`',
  },
  {
    id: 'pgoutput',
    term: 'pgoutput',
    definition:
      'The built-in logical decoding output plugin of PostgreSQL. Debezium and native logical replication use it, so no extension is needed.',
  },
  {
    id: 'pg-publication',
    term: 'Publication (PostgreSQL)',
    definition:
      'A named set of tables whose changes logical decoding sends to a subscriber. `CREATE PUBLICATION dbz_orders FOR TABLE orders` limits a CDC stream to one table.',
  },
  {
    id: 'confirmed-flush-lsn',
    term: 'Confirmed flush LSN',
    definition:
      'The WAL position up to which the consumer of a logical slot confirmed that it stored the changes. The primary must keep all WAL after this position.',
  },
  {
    id: 'max-slot-wal-keep-size',
    term: 'max_slot_wal_keep_size',
    definition:
      'A PostgreSQL setting that caps the WAL a replication slot can keep. The default `-1` means no cap. When a slot passes the cap, PostgreSQL invalidates it.',
  },
  {
    id: 'slot-invalidation',
    term: 'Slot invalidation',
    definition:
      'The state of a replication slot whose WAL was removed, shown as `wal_status = lost`. The consumer cannot continue and needs a new slot and a new snapshot.',
  },
  {
    id: 'snapshot-handoff',
    term: 'Snapshot handoff',
    definition:
      'The point where a new CDC consumer switches from the copy of existing rows to the stream of changes. The handoff must have no gap and no overlap that the consumer cannot absorb.',
  },
  {
    id: 'exported-snapshot',
    term: 'Exported snapshot',
    definition:
      'An MVCC snapshot that PostgreSQL creates at the exact WAL position of a new replication slot. A reader that uses it sees the rows as of the slot start.',
  },
  {
    id: 'kafka-connect-offsets',
    term: 'Kafka Connect offsets',
    definition:
      'The stored source position of a connector, kept in an internal Kafka topic. After a restart, the connector continues from the last stored offset.',
    aws: 'Amazon MSK Connect',
  },
  {
    id: 'cdc-heartbeat',
    term: 'CDC heartbeat',
    definition:
      'A periodic event from a CDC connector, such as Debezium `heartbeat.interval.ms`. It lets the connector confirm a newer LSN when the captured tables are idle.',
  },
  {
    id: 'replica-identity',
    term: 'Replica identity',
    definition:
      'The columns that logical decoding sends to identify the old row of an update or delete. The default is the primary key. `REPLICA IDENTITY FULL` sends the whole old row.',
  },
  {
    id: 'unchanged-toast-placeholder',
    term: 'Unchanged TOAST placeholder',
    definition:
      'A marker value that a CDC event carries for a large column that the update did not change. Debezium sends `__debezium_unavailable_value` unless the table has `REPLICA IDENTITY FULL`.',
  },
  {
    id: 'failover-slot',
    term: 'Failover slot',
    definition:
      'A logical replication slot that PostgreSQL 17 and later copy to a physical standby. After a failover, the consumer continues on the new primary.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd23-cdc-path',
    title: 'Log-based CDC from PostgreSQL',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'pg', kind: 'datastore', label: 'orders DB', sub: 'primary', col: 0, row: 0 },
      { id: 'pub', kind: 'note', label: 'publication', sub: 'dbz_orders', col: 0, row: 1 },
      { id: 'slot', kind: 'note', label: 'slot', sub: 'confirmed LSN', col: 1, row: 0 },
      { id: 'dbz', kind: 'service', label: 'Debezium', sub: 'Kafka Connect', col: 2, row: 0 },
      { id: 'off', kind: 'queue', label: 'connect-offsets', col: 1, row: 1 },
      { id: 'top', kind: 'queue', label: 'orders topic', sub: 'key = id', col: 3, row: 0 },
      { id: 'idx', kind: 'service', label: 'search indexer', col: 3, row: 1 },
      { id: 'wh', kind: 'datastore', label: 'warehouse', col: 2, row: 1 },
    ],
    edges: [
      { id: 'p1', from: 'pg', to: 'slot', kind: 'link', label: 'keeps WAL' },
      { id: 'p2', from: 'pub', to: 'pg', kind: 'link', label: 'tables' },
      { id: 'p3', from: 'slot', to: 'dbz', kind: 'async', label: 'changes' },
      { id: 'p4', from: 'dbz', to: 'top', kind: 'async', label: 'events' },
      { id: 'p5', from: 'dbz', to: 'off', kind: 'async', label: 'offset' },
      { id: 'p6', from: 'top', to: 'idx', kind: 'async' },
      { id: 'p7', from: 'top', to: 'wh', kind: 'async' },
    ],
    steps: [
      {
        caption: 'The publication selects the `orders` table. Logical decoding turns its WAL records into row changes.',
        active: ['pg', 'pub', 'p2'],
      },
      {
        caption: 'The slot sends the changes to Debezium. The primary keeps all WAL after the confirmed LSN of the slot.',
        active: ['pg', 'slot', 'dbz', 'p1', 'p3'],
        packet: 'p3',
      },
      {
        caption: 'Debezium writes one event per row change to the topic, keyed by the primary key.',
        active: ['dbz', 'top', 'p4'],
        packet: 'p4',
      },
      {
        caption: 'Kafka Connect stores the offset. Then Debezium confirms that LSN to the slot, and the primary can remove older WAL.',
        active: ['dbz', 'off', 'slot', 'p5'],
        packet: 'p5',
      },
      {
        caption: 'If Debezium stops, the confirmed LSN stops too. WAL on the primary grows until the disk is full.',
        active: ['pg', 'slot', 'p1'],
        failed: ['dbz', 'p1'],
      },
    ],
  },
  {
    id: 'd23-snapshot-handoff',
    title: 'Dump first, slot later: a gap',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'app', kind: 'service', label: 'orders API', sub: 'writes all day', col: 0, row: 0 },
      { id: 'pg', kind: 'datastore', label: 'orders DB', sub: 'primary', col: 1, row: 1 },
      { id: 'dump', kind: 'process', label: 'pg_dump', sub: '10:00–10:40', col: 0, row: 2 },
      { id: 'slot', kind: 'note', label: 'slot created', sub: '10:45', col: 2, row: 0 },
      { id: 'sink', kind: 'datastore', label: 'orders_search', sub: 'sink', col: 2, row: 2 },
    ],
    edges: [
      { id: 'h1', from: 'dump', to: 'pg', kind: 'sync', label: 'read rows' },
      { id: 'h2', from: 'app', to: 'pg', kind: 'sync', label: 'INSERT' },
      { id: 'h3', from: 'pg', to: 'slot', kind: 'link' },
      { id: 'h4', from: 'dump', to: 'sink', kind: 'async', label: 'load' },
      { id: 'h5', from: 'slot', to: 'sink', kind: 'async', label: 'changes' },
    ],
    steps: [
      {
        caption: 'Bad order. At 10:00 `pg_dump` starts. It reads the rows as of 10:00.',
        active: ['dump', 'pg', 'h1'],
        packet: 'h1',
      },
      {
        caption: 'The API keeps writing. Orders created after 10:00 are not in the dump.',
        active: ['app', 'pg', 'h2'],
        packet: 'h2',
      },
      {
        caption: 'The slot starts at 10:45. It sends only changes after 10:45. Changes from 10:00 to 10:45 are in neither source: a gap.',
        active: ['slot', 'sink', 'h3', 'h5'],
        failed: ['h5'],
      },
      {
        caption: 'Correct order. Create the slot first, with an exported snapshot. Read the tables at that snapshot, then stream from the slot start. No gap, no overlap.',
        active: ['pg', 'slot', 'dump', 'sink', 'h4', 'h5'],
        packet: 'h4',
      },
    ],
  },
  {
    id: 'd23-cdc-restart',
    title: 'A connector restart sends events again',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'dbz', kind: 'service', label: 'Debezium', sub: 'task 0', col: 0, row: 0 },
      { id: 'off', kind: 'queue', label: 'connect-offsets', sub: 'last: LSN of 100', col: 0, row: 1 },
      { id: 'top', kind: 'queue', label: 'orders topic', col: 1, row: 0 },
      { id: 'sink', kind: 'datastore', label: 'orders_search', sub: 'upsert by id', col: 2, row: 0 },
    ],
    edges: [
      { id: 'r1', from: 'dbz', to: 'top', kind: 'async', label: 'events' },
      { id: 'r2', from: 'dbz', to: 'off', kind: 'async', label: 'offset' },
      { id: 'r3', from: 'top', to: 'sink', kind: 'async', label: 'apply' },
    ],
    steps: [
      {
        caption: 'Debezium sends events 101–140. Kafka Connect stores offsets every 60 s by default, so the stored offset is still at event 100.',
        active: ['dbz', 'top', 'off', 'r1'],
        packet: 'r1',
      },
      {
        caption: 'The task crashes before the next offset flush.',
        active: ['dbz'],
        failed: ['dbz'],
      },
      {
        caption: 'The task restarts from the stored offset and sends events 101–140 again. Delivery is at least once.',
        active: ['dbz', 'off', 'top', 'r1', 'r2'],
        packet: 'r1',
      },
      {
        caption: 'The sink upserts by primary key and skips an event whose source LSN is not newer than the stored one. The duplicates change nothing.',
        active: ['top', 'sink', 'r3'],
        packet: 'r3',
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '23.6',
  title: 'Change data capture',
  minutes: 25,
  objectives: [
    'Find the step in a CDC design that loses or duplicates rows at snapshot handoff, connector restart, or schema change.',
    'Predict WAL growth on the primary when a replication slot stops, and estimate the time to a full disk.',
    'Declare and mitigate a CDC slot incident, and write the timeline and a five-line postmortem.',
  ],
  pretest: [
    {
      id: '23.6.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A CDC connector reads `orders` through a logical replication slot. The connector stops on Friday evening and nobody restarts it. `max_slot_wal_keep_size` has its default value. What happens on the primary by Saturday?',
      options: [
        {
          id: 'a',
          text: 'The primary keeps all WAL after the last confirmed position, and the WAL grows until the disk is full.',
          correct: true,
          why: 'The slot holds WAL for its consumer. The default `-1` sets no cap, so the WAL grows with every write on the whole server.',
        },
        {
          id: 'b',
          text: 'The primary drops the slot after a timeout and continues normally.',
          correct: false,
          why: 'PostgreSQL never drops a slot by itself. With a cap set, it invalidates the slot, but the default has no cap.',
        },
        {
          id: 'c',
          text: 'Nothing, because the slot keeps only changes to `orders`.',
          correct: false,
          why: 'WAL is shared by all tables of the server. The slot keeps every WAL segment after its position, including the changes of other tables.',
        },
      ],
      explanation:
        'A stopped CDC consumer is a disk-full risk on the primary. Alert on slot lag and connector state, not only on the topic.',
    },
    {
      id: '23.6.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A team bootstraps a search index with `pg_dump` from 10:00 to 10:40. At 10:45 they create the replication slot and start streaming. What does the index miss?',
      options: [
        {
          id: 'a',
          text: 'Every change made between the start of the dump and the creation of the slot.',
          correct: true,
          why: 'The dump shows the data as of 10:00. The slot sends changes from 10:45. Changes in between are in neither.',
        },
        {
          id: 'b',
          text: 'Nothing, because the slot sends all old changes from the WAL.',
          correct: false,
          why: 'A new slot starts at the current WAL position. It cannot read back to earlier changes.',
        },
        {
          id: 'c',
          text: 'Only the rows that the dump could not lock.',
          correct: false,
          why: '`pg_dump` reads with an MVCC snapshot and does not miss rows inside its own snapshot. The gap is the time between the snapshot and the slot.',
        },
      ],
      explanation:
        'Create the slot first and read the tables at its exported snapshot. Then the copy and the stream meet at one exact position.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'A Debezium connector streams `orders` from RDS for PostgreSQL to Kafka. A search indexer and the warehouse read the topic. On Friday at 17:40 a migration changes `orders.status` from `text` to `smallint`. The connector fails on the next event, and nobody gets an alert.',
    },
    {
      kind: 'p',
      text: 'On Saturday at 03:10 `FreeStorageSpace` on the primary is 90 GB. A nightly batch job started at 03:00, so free space now falls by 1.2 GB per minute. `OldestReplicationSlotLag` is 310 GB. A full disk stops every write on the primary.',
    },
  ],
  segments: [
    {
      id: '23.6.s1',
      heading: 'Log-based CDC and the slot',
      blocks: [
        {
          kind: 'p',
          text: '{{term:change-data-capture|Change data capture}} reads committed changes from the WAL through {{term:logical-decoding|logical decoding}}, with the {{term:pgoutput}} plugin. A {{term:pg-publication|publication}} selects the tables. A {{term:replication-slot|replication slot}} records the {{term:confirmed-flush-lsn|confirmed flush LSN}} of the consumer.',
        },
        { kind: 'diagram', diagramId: 'd23-cdc-path', caption: 'The slot ties WAL retention on the primary to the progress of the consumer.' },
        {
          kind: 'p',
          text: 'The primary keeps all WAL after the confirmed position. If the consumer stops, the WAL grows until the disk is full. {{term:max-slot-wal-keep-size|max_slot_wal_keep_size}} caps it, but a slot past the cap gets {{term:slot-invalidation|invalidated}}. The consumer then needs a new slot and a new snapshot.',
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'On RDS, `rds.logical_replication = 1` is a static parameter. It needs a planned reboot before CDC can start. AWS DMS, MSK Connect with Debezium, and Datastream all read through a slot, so all of them can fill the disk when they stop.',
        },
      ],
    },
    {
      id: '23.6.s2',
      heading: 'Snapshot handoff',
      blocks: [
        {
          kind: 'p',
          text: 'A new consumer needs the existing rows and then the changes. The {{term:snapshot-handoff|snapshot handoff}} must have no gap. Create the slot first, and read the tables at its {{term:exported-snapshot|exported snapshot}}. Then stream from the slot. Debezium `snapshot.mode = initial` does this.',
        },
        { kind: 'diagram', diagramId: 'd23-snapshot-handoff', caption: 'A dump before the slot misses every change in between.' },
        {
          kind: 'p',
          text: 'Two wrong designs are common. A dump before the slot loses every change in between. A table read that does not use the exported snapshot overlaps the stream, so the consumer gets duplicates, which only an idempotent consumer can absorb.',
        },
      ],
    },
    {
      id: '23.6.s3',
      heading: 'Restarts and schema changes',
      blocks: [
        {
          kind: 'p',
          text: 'The connector stores its position in {{term:kafka-connect-offsets|Kafka Connect offsets}}, then confirms it to the slot. After a crash, it starts from the last stored offset, so it sends some events again. The consumer must be an {{term:idempotent-consumer|idempotent consumer}}: upsert by primary key, and skip an event with an older source LSN.',
        },
        { kind: 'diagram', diagramId: 'd23-cdc-restart', caption: 'Duplicates after a restart are normal. The sink must absorb them.' },
        {
          kind: 'p',
          text: 'An idle captured table on a busy server can hold the slot back, because no event moves the confirmed LSN. Set a {{term:cdc-heartbeat|heartbeat}}. Logical decoding also sends no DDL, so the connector sees a new column shape only on the next change.',
        },
        {
          kind: 'table',
          head: ['Change on a captured table', 'What the topic shows', 'Consumer effect', 'Safe form'],
          rows: [
            ['Add a nullable column', 'New optional field', 'Old consumers ignore it', 'Allowed in BACKWARD {{term:compatibility-mode|compatibility mode}}'],
            ['Rename a column', 'One field dropped, one field added', 'Old field is empty from now on', 'Expand and contract (23.4)'],
            ['Change a column type, such as `text` to `smallint`', 'New schema version', 'With Avro and BACKWARD mode, the registry rejects it, and the connector task fails', 'New column, then switch consumers'],
            ['Table with no primary key', 'Nothing for updates', '`UPDATE` fails on the primary: no {{term:replica-identity|replica identity}}', 'Add a primary key first'],
            ['Update that does not change a large column', 'Placeholder value', 'Sink overwrites good data with a {{term:unchanged-toast-placeholder|placeholder}}', 'Ignore the placeholder, or `REPLICA IDENTITY FULL`'],
          ],
        },
      ],
    },
    {
      id: '23.6.s4',
      heading: 'The slot incident',
      blocks: [
        {
          kind: 'metric',
          chart: {
            title: 'orders-prod: storage and slot lag, Friday 17:00 to Saturday 03:30',
            unit: 'GB',
            x: ['Fri 17:00', '17:40', '20:00', '23:00', 'Sat 01:00', '03:10', '03:30'],
            series: [
              { label: 'FreeStorageSpace', points: [400, 399, 344, 250, 170, 90, 66] },
              { label: 'OldestReplicationSlotLag', points: [0.1, 0.4, 56, 150, 230, 310, 334] },
            ],
            threshold: { value: 50, label: 'disk-full risk' },
          },
        },
        {
          kind: 'p',
          text: 'Declare the incident: name one incident lead, set the severity from user impact, and keep a timeline in UTC. A full disk stops every write, so this one is high severity. Lesson 25.8 teaches the full process.',
        },
        {
          kind: 'list',
          ordered: true,
          items: [
            'Protect the primary: increase the allocated storage. It is online on RDS, but the next change must wait 6 hours. Or turn on storage autoscaling.',
            'Fix the connector, restart it, and watch the slot lag fall.',
            'Drop the slot only as the last action. It frees WAL at once, but it loses the changes, so every consumer needs a new snapshot.',
          ],
        },
        {
          kind: 'ask',
          question: 'Why does "restart the connector" not help here?',
          answer:
            'The connector failed on a specific event: the schema registry rejects the new schema. After a restart, it reads the same event and fails again. The slot lag keeps growing until someone fixes the schema problem.',
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'Before PostgreSQL 17, a failover to a streaming-replication standby loses logical slots. The consumer then needs a new snapshot. PostgreSQL 17 adds {{term:failover-slot|failover slots}} that sync to a standby. Managed services differ, so check how your service keeps slots after a failover.',
        },
      ],
    },
  ],
  worked: {
    title: 'Run the Saturday 03:10 slot incident',
    problem: [
      {
        kind: 'p',
        text: 'Use the scenario. It is 03:10. Free storage is 90 GB and falls 1.2 GB per minute. The connector status is `FAILED`. Run the incident and record it.',
      },
    ],
    steps: [
      {
        text: 'Time to a full disk: 90 GB ÷ 1.2 GB/min = 75 minutes. Declare a high-severity incident, because a full disk stops all writes. Name the incident lead.',
        fade: 1,
      },
      {
        text: 'Mitigate: add 500 GB of allocated storage now. At 1.2 GB/min, that gives about 7 more hours, and the 6-hour wait for the next change fits inside it.',
        fade: 0,
      },
      {
        text: 'Find the cause: the task trace shows `Schema being registered is incompatible with an earlier schema` for `prod.public.orders-value` at 17:41, after the 17:40 DDL.',
        fade: 1,
      },
      {
        text: 'Fix: the registry rejects the new `status` type under BACKWARD mode. With the consumer owners, allow this one change: set the subject compatibility to NONE, or write to a new topic version. Restart the failed task, and watch `OldestReplicationSlotLag` fall.',
        fade: 0,
      },
      {
        text: 'Decide on a re-sync: none is needed. The slot was kept, so no change was lost. The consumers only see a delay.',
        fade: 0,
      },
      {
        text: 'Timeline: 17:40 DDL, 17:41 connector fails, 03:10 page, 03:14 storage added, 03:52 task running, 06:20 slot lag normal. Postmortem: impact, trigger, cause, what stopped it, and an action item with an owner.',
        fade: 2,
      },
    ],
    result:
      'Storage first, connector second, and the slot kept. Postmortem action items: alert on connector state and on slot lag with a disk-full time, owned by data-platform, and a DDL review for CDC tables.',
  },
  failureModes: [
    {
      title: 'Slot WAL growth',
      symptom: 'Free storage on the primary falls all night with no traffic change.',
      signals:
        '`OldestReplicationSlotLag` and `TransactionLogsDiskUsage` rise in a straight line. `SELECT slot_name, active, wal_status FROM pg_replication_slots` shows `active = f`. `FreeStorageSpace` falls at the WAL rate.',
      fix: 'Storage first, connector second, slot drop last. Alert on connector state and on slot lag.',
    },
    {
      title: 'Gap at snapshot handoff',
      symptom: 'Some orders never appear in search.',
      signals:
        'A reconciliation count shows fewer rows in the sink than in the source. The missing rows have `created_at` inside the export window.',
      fix: 'Create the slot first, then read the snapshot at its exported position. Re-sync the affected time range.',
    },
    {
      title: 'Duplicate rows after a restart',
      symptom: 'Search shows two results for one order after a connector restart.',
      signals:
        'The sink has two rows for one source primary key. The consumer uses a plain `INSERT`. The duplicates match the time of a task restart in the Connect logs.',
      fix: 'Upsert by key with a source LSN check. Remove the duplicates with a one-time cleanup.',
    },
  ],
  drill: {
    id: '23.6.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt:
      'An agent designed the CDC pipeline from `orders` to the search index. Mark every line that can lose rows, duplicate rows, or give too much access. Some lines look risky but are correct.',
    artifact: {
      title: 'cdc/DESIGN.md, connector.json, indexer.sql (agent output)',
      language: 'text',
      lines: [
        '# CDC design: orders -> Kafka -> search index',
        'Source: RDS for PostgreSQL 16, rds.logical_replication = 1 (reboot done).',
        'Bootstrap: run `pg_dump --data-only -t orders` and load it into the index.',
        'After the dump finishes, start the connector. It creates the slot and streams from there.',
        'Topic key: the primary key `id`, so all changes to one order stay in one partition, in order.',
        'Sink: the indexer inserts each event into `orders_search`.',
        '',
        '// connector.json (MSK Connect)',
        '{',
        '  "connector.class": "io.debezium.connector.postgresql.PostgresConnector",',
        '  "database.hostname": "orders-prod.c8x1.us-east-1.rds.amazonaws.com",',
        '  "database.port": "5432",',
        '  "database.user": "postgres",',
        '  "database.password": "${secretsmanager:prod/cdc-orders:password}",',
        '  "database.dbname": "orders",',
        '  "topic.prefix": "prod",',
        '  "plugin.name": "pgoutput",',
        '  "slot.name": "debezium_orders",',
        '  "publication.name": "dbz_orders",',
        '  "table.include.list": "public.orders",',
        '  "snapshot.mode": "no_data",',
        '  "heartbeat.interval.ms": "10000"',
        '}',
        '',
        '-- indexer.sql: run for each event',
        'INSERT INTO orders_search (id, status, total, updated_at, source_lsn)',
        'VALUES ($1, $2, $3, $4, $5);',
      ],
    },
    defects: [
      {
        lines: [3, 4, 21],
        title: 'The dump runs before the slot exists: changes in between are lost',
        why: 'The dump shows `orders` as of its start. The connector creates the slot only after the dump, and `no_data` skips its own snapshot. Every change between the dump start and the slot creation is in neither source.',
        fix: 'Remove the dump. Use `snapshot.mode = initial`, so Debezium creates the slot, reads the table at the exported snapshot, and then streams.',
      },
      {
        lines: [6, 26, 27],
        title: 'The sink inserts every event: duplicates after a restart',
        why: 'Delivery is at least once. After a task restart, events since the last stored offset arrive again. A plain `INSERT` then adds a second row, or fails on a key and stops the indexer. Updates and deletes also need the existing row.',
        fix: 'Use `INSERT ... ON CONFLICT (id) DO UPDATE SET ... WHERE orders_search.source_lsn < EXCLUDED.source_lsn`, and handle delete events.',
      },
      {
        lines: [13],
        title: 'The connector uses the RDS master user',
        why: 'The master user can read and change every table and role. If the connector config or its secret leaks, the whole database is exposed. CDC needs much less.',
        fix: 'Create a role with `rds_replication` and `SELECT` on `orders` only. Create the publication once with an admin role, so the connector does not need table ownership.',
      },
    ],
    decoys: [
      {
        lines: [5],
        why: 'Keying by the primary key keeps all changes to one order in one partition, so consumers see them in commit order. This is correct.',
      },
      {
        lines: [14],
        why: 'The password comes from Secrets Manager through the MSK Connect config provider. It is not in the file. This is correct.',
      },
    ],
    explanation:
      'The defects interact. The bootstrap gap loses rows at the start, and the plain INSERT corrupts the index after every restart. Reconciliation then shows both missing and extra rows. The master user makes a config leak a database-wide exposure.',
  },
  retrieval: [
    {
      id: '23.6.r1',
      type: 'drill',
      exercise: 'drill',
      proofs: ['e', 'a'],
      prompt:
        'Failure drill. You are on call. At 02:40 UTC a page says "orders-prod FreeStorageSpace < 150 GB". Diagnose, mitigate, and record the incident.',
      steps: [
        {
          id: 's1',
          situation: [
            {
              kind: 'metric',
              chart: {
                title: 'orders-prod, last 12 hours',
                unit: 'GB',
                x: ['14:40', '16:40', '18:40', '20:40', '22:40', '00:40', '02:40'],
                series: [
                  { label: 'FreeStorageSpace', points: [610, 608, 540, 430, 320, 230, 140] },
                  { label: 'TransactionLogsDiskUsage', points: [2, 2, 70, 180, 290, 380, 470] },
                  { label: 'Write IOPS ÷ 100', points: [31, 33, 34, 30, 22, 15, 14] },
                ],
              },
            },
          ],
          prompt: 'What is the most probable cause?',
          options: [
            {
              id: 'a',
              text: 'A replication slot keeps WAL because its consumer stopped at about 17:00.',
              correct: true,
              why: 'WAL on disk rises in a straight line while write IOPS fall at night. The WAL is not consumed and not removed, which is the slot pattern.',
            },
            {
              id: 'b',
              text: 'A large write job fills the tables.',
              correct: false,
              why: 'Write IOPS fall at night, but the disk use keeps rising at the same rate. The growth is WAL that is kept, not new table data.',
            },
            {
              id: 'c',
              text: 'Table bloat from a stopped autovacuum.',
              correct: false,
              why: 'Bloat would show in table size, not in `TransactionLogsDiskUsage`. The growth here is all WAL.',
            },
          ],
        },
        {
          id: 's2',
          situation: [
            {
              kind: 'artifact',
              artifact: {
                title: 'psql on orders-prod, 02:44',
                language: 'text',
                lines: [
                  'SELECT slot_name, active, wal_status, pg_size_pretty(pg_wal_lsn_diff(pg_current_wal_lsn(), restart_lsn)) AS kept FROM pg_replication_slots;',
                  '    slot_name    | active | wal_status |  kept',
                  '-----------------+--------+------------+--------',
                  ' debezium_orders | f      | extended   | 468 GB',
                ],
              },
            },
            { kind: 'p', text: 'Free storage falls 0.75 GB per minute. 140 GB are left.' },
          ],
          prompt: 'What do you do first?',
          options: [
            {
              id: 'a',
              text: 'Declare a high-severity incident, and increase the allocated storage of the primary now.',
              correct: true,
              why: 'About 3 hours remain before writes stop. More storage removes the deadline with no data loss, and it keeps the slot for the consumers.',
            },
            {
              id: 'b',
              text: 'Restart the connector.',
              correct: false,
              why: 'You do not know yet why it stopped. If it fails on the same event, the restart changes nothing, and the deadline stays.',
            },
            {
              id: 'c',
              text: 'Drop the slot to free 468 GB at once.',
              correct: false,
              why: 'It frees the disk, but every change since about 17:00 is lost for the consumers. Search and the warehouse then need a full new snapshot. It is the last resort, not the first action.',
            },
            {
              id: 'd',
              text: 'Wait for the data team in the morning, because no user sees an error yet.',
              correct: false,
              why: 'At 0.75 GB per minute, the disk is full in about 3 hours, before the morning. Then every write fails.',
            },
          ],
        },
        {
          id: 's3',
          situation: [
            {
              kind: 'artifact',
              artifact: {
                title: 'MSK Connect log, connector orders-cdc, task 0',
                language: 'log',
                lines: [
                  '[2026-11-27 17:02:11,418] ERROR [orders-cdc|task-0] WorkerSourceTask{id=orders-cdc-0} Task threw an uncaught and unrecoverable exception (org.apache.kafka.connect.runtime.WorkerTask:234)',
                  'org.apache.kafka.connect.errors.DataException: Failed to serialize Avro data from topic prod.public.orders',
                  'Caused by: io.confluent.kafka.schemaregistry.client.rest.exceptions.RestClientException: Schema being registered is incompatible with an earlier schema for subject "prod.public.orders-value"; error code: 409',
                  '[2026-11-27 17:02:11,420] ERROR [orders-cdc|task-0] WorkerSourceTask{id=orders-cdc-0} Task is being killed and will not recover until manually restarted',
                ],
              },
            },
            { kind: 'p', text: 'Storage is now 1 TB larger. A migration at 17:00 changed `orders.status` from `text` to `smallint`.' },
          ],
          prompt: 'What is the correct fix?',
          options: [
            {
              id: 'a',
              text: 'With the consumer owners, allow this one schema change (subject compatibility NONE for the change, or a new topic version). Then restart the task and watch the slot lag fall.',
              correct: true,
              why: 'The task fails on the first event with the new `status` type. It can move only when the registry accepts the new schema, and BACKWARD mode rejects a string-to-int change. The consumers must be ready for the new type. The kept slot means no change is lost.',
            },
            {
              id: 'b',
              text: 'Restart the task now.',
              correct: false,
              why: 'The task reads the same event and gets the same 409 error. Nothing changes.',
            },
            {
              id: 'c',
              text: 'Delete the connector and create a new one with a new slot.',
              correct: false,
              why: 'The new slot starts now, so the changes since 17:00 are lost for the consumers. The schema error also returns on the first event.',
            },
          ],
        },
        {
          id: 's4',
          situation: [
            {
              kind: 'p',
              text: 'The slot lag is normal at 04:30. You write the five-line postmortem: impact, trigger, cause, what stopped it, and one action item with an owner.',
            },
          ],
          prompt: 'Which action item do you write?',
          options: [
            {
              id: 'a',
              text: 'Data-platform: page on connector state not RUNNING for 5 minutes, and on slot lag with a disk-full time under 6 hours.',
              correct: true,
              why: 'The detection gap was 9 hours. This item has an owner and a testable rule, and it would have paged at about 17:10.',
            },
            {
              id: 'b',
              text: 'Engineers must be more careful with migrations on CDC tables.',
              correct: false,
              why: 'It has no owner and no check, so nobody can verify it. It also does not fix the detection gap.',
            },
            {
              id: 'c',
              text: 'Double the disk of every database.',
              correct: false,
              why: 'It only delays the next full disk, and it adds cost to every database. Nobody is told when the connector stops.',
            },
            {
              id: 'd',
              text: 'Set `max_slot_wal_keep_size` and remove the alert work.',
              correct: false,
              why: 'A cap protects the disk, but a slot past the cap is invalidated, which forces a full new snapshot. It needs an alert too.',
            },
          ],
        },
      ],
      debrief: [
        'Rising WAL with falling writes pointed to a slot that kept WAL.',
        'Storage came first, because it removed the deadline and kept every change.',
        'The connector failed on a schema error, so a restart alone could not help. The schema fix did.',
        'The action item closes the detection gap with an owner and a testable alert.',
      ],
      explanation:
        'In a slot incident, the order is fixed: protect the primary, fix the consumer, and drop the slot only as the last resort.',
    },
    {
      id: '23.6.r2',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d', 'a'],
      prompt:
        'A CDC slot stops. The primary writes 40 MB of WAL per second, and 240 GB of disk are free. About how many minutes are left before the disk is full?',
      unit: 'minutes',
      answer: 100,
      tolerance: { kind: 'ratio', factor: 1.5 },
      steps: [
        'WAL rate: 40 MB/s × 60 = 2,400 MB per minute, about 2.4 GB per minute.',
        'Time: 240 GB ÷ 2.4 GB per minute = 100 minutes.',
        'Use the peak WAL rate for the alert, because the rate rises with traffic.',
      ],
      explanation:
        'Time to a full disk is free space ÷ WAL rate. Page when it is less than the time you need to act, for example 6 hours.',
    },
    {
      id: '23.6.r3',
      type: 'order',
      exercise: 'order',
      proofs: ['c'],
      prompt: 'Put the steps to bootstrap a new CDC consumer with no gap in order.',
      items: [
        { id: 'a', text: 'Create the publication for the captured tables.' },
        { id: 'b', text: 'Create the replication slot and export its snapshot.' },
        { id: 'c', text: 'Read the tables at the exported snapshot and load the rows into the sink.' },
        { id: 'd', text: 'Stream changes from the slot, starting at its creation position.' },
        { id: 'e', text: 'Apply each change as an upsert by key with a source LSN check.' },
      ],
      explanation:
        'The publication comes first, because `pgoutput` does not send a change made before the publication existed. The slot comes before the read, and the read uses the slot snapshot. Then the copy ends exactly where the stream starts.',
    },
    {
      id: '23.6.r4',
      type: 'match',
      exercise: 'label',
      proofs: ['a'],
      diagramId: 'd23-cdc-path',
      prompt: 'Match each part of the CDC path to its job.',
      pairs: [
        { id: 'a', left: 'slot', right: 'Keeps WAL on the primary after the confirmed position' },
        { id: 'b', left: 'publication', right: 'Selects the tables whose changes are sent' },
        { id: 'c', left: 'connect-offsets', right: 'Stores the position the connector continues from after a restart' },
        { id: 'd', left: 'topic key = id', right: 'Keeps all changes to one row in one partition, in order' },
      ],
      explanation:
        'The slot is on the database and costs disk. The offsets are in Kafka and decide what is sent again after a restart.',
    },
    {
      id: '23.6.r5',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'A connector captures only `audit_settings`, which changes once a week. The same server writes 20 MB/s to other tables. The connector is healthy and no heartbeat is set. What do you predict?',
      options: [
        {
          id: 'a',
          text: 'The slot lag grows all week, because no captured event moves the confirmed LSN.',
          correct: true,
          why: 'The slot confirms a position only when the connector commits an offset, which needs an event. The other tables write WAL that the slot must keep.',
        },
        {
          id: 'b',
          text: 'Nothing, because the slot keeps only WAL for `audit_settings`.',
          correct: false,
          why: 'WAL is shared by the whole server. A slot keeps every segment after its confirmed position.',
        },
        {
          id: 'c',
          text: 'The connector fails with a timeout.',
          correct: false,
          why: 'An idle connector stays healthy. That is why the problem is hard to see without a slot-lag alert.',
        },
      ],
      explanation:
        'Set `heartbeat.interval.ms`, and on a server with other busy tables a heartbeat action query, so the confirmed LSN moves.',
    },
  ],
  checklist: [
    'Is the slot created before the snapshot, and does the snapshot use its exported position?',
    'Is every consumer an upsert by key with a source LSN check?',
    'Is there an alert on connector state and on slot lag, with a disk-full time?',
    'Does each DDL change on a captured table follow expand and contract and the compatibility mode of the topic?',
    'Does the connector use a role with only replication and `SELECT` rights?',
    'Does the runbook put storage first and the slot drop last?',
  ],
  glossary: [
    'logical-decoding',
    'pgoutput',
    'pg-publication',
    'confirmed-flush-lsn',
    'max-slot-wal-keep-size',
    'slot-invalidation',
    'snapshot-handoff',
    'exported-snapshot',
    'kafka-connect-offsets',
    'cdc-heartbeat',
    'replica-identity',
    'unchanged-toast-placeholder',
    'failover-slot',
  ],
};
