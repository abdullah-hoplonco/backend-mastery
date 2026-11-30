import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'single-writer-rule',
    term: 'Single-writer rule',
    definition:
      'During a data migration, one system accepts writes for each record at each moment and decides the response. The other system is a copy.',
  },
  {
    id: 'data-flip',
    term: 'Flip (data migration)',
    definition:
      'The one fenced moment when the source of truth moves from the old store to the new store. Writers move only after the old writer is fenced and the copy has drained.',
  },
  {
    id: 'writer-fence',
    term: 'Fence (database writer)',
    definition:
      'An action that stops every old writer, including open sessions, before the flip. In PostgreSQL: revoke the write rights of each writer role, then terminate its sessions.',
  },
  {
    id: 'marker-row',
    term: 'Marker row',
    definition:
      'A row that an admin writes on the old store after the fence. When it appears in the new store, every earlier change has been applied, so the copy has drained.',
  },
  {
    id: 'reverse-replication',
    term: 'Reverse replication',
    definition:
      'A copy from the new store back to the old store after the flip. It keeps a rollback possible, and its lag is the data-loss bound of that rollback.',
  },
  {
    id: 'replication-loop',
    term: 'Replication loop',
    definition:
      'A fault in which two copy paths in opposite directions send the same change back and forth with no end. WAL volume and row updates rise with no client request.',
  },
  {
    id: 'origin-filter',
    term: 'Origin filter',
    definition:
      'A replication setting that skips changes that another replication path applied, so a change does not return to its source. PostgreSQL 16+ uses `origin = none` on a subscription.',
    aws: 'AWS DMS LoopbackPreventionSettings',
  },
  {
    id: 'data-rollback-window',
    term: 'Rollback window (data)',
    definition:
      'The period after a flip during which reverse replication runs, so the team can move the source of truth back. When it ends, only a forward fix remains.',
  },
  {
    id: 'aws-dms',
    term: 'AWS DMS',
    definition:
      'AWS Database Migration Service. It copies a database with a full load and then applies ongoing changes (CDC). It can validate rows, but it does not copy secondary indexes, sequences, defaults, or triggers.',
    aws: 'AWS Database Migration Service',
    gcp: 'Database Migration Service; Datastream',
    azure: 'Migration service in Azure Database for PostgreSQL (online mode)',
  },
  {
    id: 'pg-subscription',
    term: 'Subscription (PostgreSQL)',
    definition:
      'The subscriber side of PostgreSQL logical replication. It connects to a publication on another server and applies its row changes. It does not copy DDL or sequence values.',
    aws: 'RDS and Aurora PostgreSQL logical replication',
    gcp: 'Cloud SQL and AlloyDB logical replication',
    azure: 'Azure Database for PostgreSQL logical replication',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd34-forward-order',
    title: 'Forward order with CDC and a fenced flip',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'app', kind: 'service', label: 'monolith + jobs', sub: 'old writers', col: 0, row: 1 },
      { id: 'fence', kind: 'process', label: 'fence script', col: 1, row: 0 },
      { id: 'old', kind: 'datastore', label: 'monolith DB', sub: 'SoT until step 7', col: 1, row: 1 },
      { id: 'rq', kind: 'queue', label: 'reverse sub', sub: 'origin = none', col: 2, row: 0 },
      { id: 'cdc', kind: 'queue', label: 'CDC stream', sub: 'slot', col: 2, row: 1 },
      { id: 'bulk', kind: 'process', label: 'bulk copy', sub: 'slot snapshot', col: 2, row: 2 },
      { id: 'osvc', kind: 'service', label: 'orders-service', sub: 'new writer', col: 3, row: 0 },
      { id: 'new', kind: 'datastore', label: 'orders DB', sub: 'SoT from step 7', col: 3, row: 1 },
    ],
    edges: [
      { id: 'w1', from: 'app', to: 'old', kind: 'sync', label: 'writes' },
      { id: 'c1', from: 'old', to: 'cdc', kind: 'async', label: 'changes' },
      { id: 'c2', from: 'cdc', to: 'new', kind: 'async', label: 'apply' },
      { id: 'b1', from: 'old', to: 'bulk', kind: 'sync', label: 'snapshot read' },
      { id: 'b2', from: 'bulk', to: 'new', kind: 'async', label: 'rows' },
      { id: 'f1', from: 'fence', to: 'old', kind: 'sync', label: 'REVOKE' },
      { id: 'w2', from: 'osvc', to: 'new', kind: 'sync', label: 'writes' },
      { id: 'r1', from: 'new', to: 'rq', kind: 'async', label: 'changes' },
      { id: 'r2', from: 'rq', to: 'old', kind: 'async', label: 'apply' },
    ],
    steps: [
      {
        caption: 'Step 1: create the slot on the old store first. The slot keeps every change from this point.',
        active: ['old', 'cdc', 'c1'],
        packet: 'c1',
      },
      {
        caption: 'Step 2: bulk copy at the snapshot of the slot. No change falls between the copy and the stream.',
        active: ['old', 'bulk', 'new', 'b1', 'b2'],
        packet: 'b2',
      },
      {
        caption: 'Steps 3 and 4: apply changes until the lag is small, then verify and run shadow reads. The old store is still the source of truth.',
        active: ['cdc', 'new', 'c2', 'app', 'old', 'w1'],
        packet: 'c2',
      },
      {
        caption: 'Step 5: fence the old writers. Their writes now fail, and the API returns 503 with `Retry-After`.',
        active: ['fence', 'old', 'f1', 'app', 'w1'],
        failed: ['w1'],
        packet: 'f1',
      },
      {
        caption: 'Step 6: write a marker row on the old store and wait until it appears in the new store. The copy has drained.',
        active: ['old', 'cdc', 'new', 'c1', 'c2'],
        packet: 'c2',
      },
      {
        caption: 'Step 7: move the writers. The new store is now the source of truth. Stop the forward copy.',
        active: ['osvc', 'new', 'w2'],
        packet: 'w2',
      },
      {
        caption: 'Step 8: start reverse replication for the rollback window. Its lag is the loss bound of a rollback.',
        active: ['new', 'rq', 'old', 'r1', 'r2'],
        packet: 'r2',
      },
      {
        caption: 'Step 9: after the window, stop the reverse path. The old store retires, and only a forward fix remains.',
        active: ['osvc', 'new', 'w2'],
      },
    ],
  },
  {
    id: 'd34-dual-write',
    title: 'Dual write with one primary store and an outbox',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'svc', kind: 'service', label: 'shop-monolith', col: 0, row: 0 },
      { id: 'old', kind: 'datastore', label: 'monolith DB', sub: 'old, SoT', col: 1, row: 0 },
      { id: 'ob', kind: 'queue', label: 'outbox table', sub: 'same txn', col: 1, row: 1 },
      { id: 'relay', kind: 'process', label: 'outbox relay', col: 2, row: 1 },
      { id: 'recon', kind: 'process', label: 'reconciliation', col: 3, row: 0 },
      { id: 'new', kind: 'datastore', label: 'orders DB', sub: 'new, copy', col: 3, row: 1 },
    ],
    edges: [
      { id: 'd1', from: 'svc', to: 'old', kind: 'sync', label: 'order + outbox' },
      { id: 'd2', from: 'old', to: 'ob', kind: 'link', label: 'one commit' },
      { id: 'd3', from: 'ob', to: 'relay', kind: 'async', label: 'poll' },
      { id: 'd4', from: 'relay', to: 'new', kind: 'async', label: 'upsert by key' },
      { id: 'd5', from: 'recon', to: 'old', kind: 'sync', label: 'read SoT' },
      { id: 'd6', from: 'recon', to: 'new', kind: 'sync', label: 'repair gaps' },
    ],
    steps: [
      {
        caption: 'The service writes the order and an outbox row in one transaction on the old store. This commit decides the response.',
        active: ['svc', 'old', 'ob', 'd1', 'd2'],
        packet: 'd1',
      },
      {
        caption: 'The relay reads the outbox and upserts the row in the new store by key. A failure delays the copy, but loses nothing.',
        active: ['ob', 'relay', 'new', 'd3', 'd4'],
        packet: 'd4',
      },
      {
        caption: 'Reconciliation reads the old store, the source of truth, and repairs gaps in the new store.',
        active: ['recon', 'old', 'new', 'd5', 'd6'],
        packet: 'd6',
      },
    ],
  },
  {
    id: 'd34-fenced-flip',
    title: 'The fenced flip and a stale writer',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'fs', kind: 'process', label: 'fence script', sub: 'migration_admin', col: 0, row: 0 },
      { id: 'app', kind: 'service', label: 'shop-monolith', sub: 'app_orders', col: 0, row: 1 },
      { id: 'batch', kind: 'process', label: 'invoice-batch', sub: 'billing_batch', col: 0, row: 2 },
      { id: 'old', kind: 'datastore', label: 'monolith DB', sub: 'old', col: 1, row: 1 },
      { id: 'cdc', kind: 'queue', label: 'CDC stream', col: 2, row: 1 },
      { id: 'new', kind: 'datastore', label: 'orders DB', sub: 'new', col: 3, row: 1 },
      { id: 'osvc', kind: 'service', label: 'orders-service', col: 3, row: 0 },
    ],
    edges: [
      { id: 'k1', from: 'fs', to: 'old', kind: 'sync', label: 'REVOKE, kill' },
      { id: 'k2', from: 'app', to: 'old', kind: 'sync', label: 'writes' },
      { id: 'k3', from: 'batch', to: 'old', kind: 'sync', label: 'writes' },
      { id: 'k4', from: 'old', to: 'cdc', kind: 'async', label: 'marker' },
      { id: 'k5', from: 'cdc', to: 'new', kind: 'async', label: 'apply' },
      { id: 'k6', from: 'osvc', to: 'new', kind: 'sync', label: 'writes' },
    ],
    steps: [
      {
        caption: 'The fence script revokes write rights from `app_orders` and terminates its sessions. The app writes now fail.',
        active: ['fs', 'old', 'app', 'k1', 'k2'],
        failed: ['k2'],
        packet: 'k1',
      },
      {
        caption: 'The script forgot the `billing_batch` role. `invoice-batch` still writes to the old store.',
        active: ['batch', 'old', 'k3'],
        failed: ['k3'],
        packet: 'k3',
      },
      {
        caption: 'The admin writes the marker row. The flip waits until the marker arrives in the new store.',
        active: ['old', 'cdc', 'new', 'k4', 'k5'],
        packet: 'k5',
      },
      {
        caption: 'Writers move to `orders-service`. Rows that `invoice-batch` writes to the old store after this point exist only there.',
        active: ['osvc', 'new', 'k6', 'batch', 'k3'],
        failed: ['k3'],
        packet: 'k6',
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '34.2',
  title: 'Source of truth during a data migration',
  minutes: 25,
  objectives: [
    'Order the backfill, dual write or CDC, and verification steps so no write is lost, and name the source of truth per phase.',
    'Predict which writes a flip loses when it does not fence the old writer or does not wait for the copy to drain.',
    'Estimate the write-freeze time of a flip and the number of writes that clients must retry.',
  ],
  pretest: [
    {
      id: '34.2.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A migration plan says: "Dual write in the monolith. Write the old store first, then the new store, and ignore errors on the new store." After three weeks, what does reconciliation find?',
      options: [
        {
          id: 'a',
          text: 'Rows that are missing or stale in the new store, with no log of which ones.',
          correct: true,
          why: 'Every failed or timed-out write to the new store is lost on purpose. A crash between the two writes also leaves a gap. Nothing records or repairs these gaps.',
        },
        {
          id: 'b',
          text: 'Both stores match, because the old store write always succeeds first.',
          correct: false,
          why: 'The order of the writes does not help the second write. The plan ignores its errors, so a gap appears each time it fails.',
        },
        {
          id: 'c',
          text: 'Rows that are missing in the old store.',
          correct: false,
          why: 'The old store write comes first and decides the response. A failure there returns an error to the client, so the old store is complete.',
        },
        {
          id: 'd',
          text: 'Duplicate rows in the new store.',
          correct: false,
          why: 'Duplicates come from retries without an idempotency key. This plan does not retry the new store write; it drops it.',
        },
      ],
      explanation:
        'Two writes to two stores with no shared transaction cannot both be guaranteed. One store must decide the response, and the copy to the other store must be durable and repairable.',
    },
    {
      id: '34.2.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'Before a flip, a script runs `ALTER DATABASE shop SET default_transaction_read_only = on`. A connection pool holds 40 open sessions to `shop`. What happens to the writes from these 40 sessions?',
      options: [
        {
          id: 'a',
          text: 'They continue. The setting applies only to new sessions, and a session can also turn it off.',
          correct: true,
          why: '`ALTER DATABASE ... SET` changes the default for sessions that start later. Open pooled sessions keep their current settings and keep writing.',
        },
        {
          id: 'b',
          text: 'They fail at once with a read-only error.',
          correct: false,
          why: 'The new default is read when a session starts. Open sessions do not reload it.',
        },
        {
          id: 'c',
          text: 'They fail after `pg_reload_conf()`.',
          correct: false,
          why: 'A configuration reload does not change the database-level defaults of open sessions.',
        },
        {
          id: 'd',
          text: 'The command waits until the 40 sessions close.',
          correct: false,
          why: 'The command returns at once. It does not wait for, or stop, open sessions.',
        },
      ],
      explanation:
        'A fence must stop open sessions, not only new ones. Revoke the write rights and terminate the sessions of each writer role.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'The `orders` data moves from the monolith database to the new `orders-service` Aurora PostgreSQL cluster. It has 180M rows and 600 writes/s at peak.',
    },
    {
      kind: 'p',
      text: 'The agent plan has four steps. (1) Bulk copy with `pg_dump`. (2) Dual write in the monolith: old first, then new, and ignore errors on new. (3) Move reads to new. (4) Move writes.',
    },
    {
      kind: 'p',
      text: 'In the rehearsal, reconciliation found 0.4% of rows missing in the new store. It also found 1,900 rows with a different `status`. You must give the agent a correct order before the next rehearsal.',
    },
  ],
  segments: [
    {
      id: '34.2.s1',
      heading: 'One writer, one source of truth',
      blocks: [
        {
          kind: 'p',
          text: 'Use the {{term:single-writer-rule|single-writer rule}}. For each record at each moment, one system accepts writes and decides the response. That system is the {{term:source-of-truth|source of truth}}, and the other system is a copy. The source of truth changes only at one fenced moment, the {{term:data-flip|flip}}.',
        },
        {
          kind: 'table',
          head: ['Phase', 'Old store', 'New store', 'Copy', 'Rollback cost'],
          rows: [
            ['0 Before', 'SoT', 'not used', 'none', 'none'],
            ['1 Copy and catch up', 'SoT', 'copy', 'old → new', 'stop the copy'],
            ['2 Verify and shadow', 'SoT', 'copy, some reads', 'old → new', 'stop the copy'],
            ['3 Fence and drain', 'read-only', 'copy', 'old → new', 'lift the fence'],
            ['4 Flip', 'copy', 'SoT', 'none', 'second fenced flip'],
            ['5 Rollback window', 'copy', 'SoT', 'new → old', 'flip back; loss = reverse lag'],
            ['6 Retired', 'retired', 'SoT', 'none', 'forward fix only'],
          ],
        },
        {
          kind: 'ask',
          question: 'The rehearsal found 0.4% of rows missing and 1,900 rows with a different `status`. How can the agent plan cause both?',
          answer:
            'The dump ran before the dual write started. Rows inserted between the dump snapshot and the start of the dual write never reached the new store. Rows updated in that gap stayed stale there. Ignored errors on the new store added more gaps.',
        },
      ],
    },
    {
      id: '34.2.s2',
      heading: 'The forward order with CDC',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'Start {{term:change-data-capture|change capture}} on the old store. The {{term:replication-slot|slot}} must exist before the copy (lesson 23.6).',
            'Run the bulk copy at the snapshot of the slot (lesson 23.5).',
            'Apply the changes until the lag is small.',
            'Verify (lesson 34.4) and run shadow reads (lesson 34.3). The old store is the source of truth.',
            'Fence the old writers.',
            'Wait until the new store has applied the final position of the old store.',
            'Move the writers. The new store is now the source of truth.',
            'Start reverse replication, new to old, for the rollback window.',
            'Stop the reverse path after the window. The old store retires.',
          ],
        },
        { kind: 'diagram', diagramId: 'd34-forward-order', caption: 'Step through the forward order. The source of truth moves only at step 7.' },
        {
          kind: 'p',
          text: '{{term:aws-dms|AWS DMS}} with full load plus CDC runs steps 1 to 3 in one task. It captures changes from the start of the load and applies them after the load of each table.',
        },
      ],
    },
    {
      id: '34.2.s3',
      heading: 'The dual-write variant',
      blocks: [
        {
          kind: 'p',
          text: 'Use a {{term:dual-write|dual write}} when the two data models differ too much for CDC. One store is the primary, and its commit decides the response. The write to the other store goes through a {{term:transactional-outbox|transactional outbox}} (lesson 12.7), and reconciliation repairs the gaps.',
        },
        { kind: 'diagram', diagramId: 'd34-dual-write', caption: 'One commit decides the response. The outbox makes the second write durable.' },
        {
          kind: 'p',
          text: 'Start the dual write before the bulk copy. Otherwise rows that change during the copy stay stale in the new store. Reads can move to the new store before writes only on paths that accept the {{term:replication-lag|copy lag}}, such as order tracking.',
        },
        {
          kind: 'notice',
          level: 'warning',
          text: '"Write both stores and ignore errors on the new one" gives silent data loss in the new store. Nothing records which writes failed, so reconciliation becomes the only repair.',
        },
      ],
    },
    {
      id: '34.2.s4',
      heading: 'The fenced flip',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:writer-fence|fence}} stops every old writer, including open sessions. Revoke the write rights of every writer role, then terminate its sessions. The app also turns on a {{term:write-freeze|write freeze}} and returns 503 with `Retry-After`. The database fence is the guarantee for writers that ignore the app flag.',
        },
        {
          kind: 'artifact',
          artifact: {
            title: 'sql/fence.sql (run as migration_admin on the old store)',
            language: 'sql',
            lines: [
              'REVOKE INSERT, UPDATE, DELETE ON orders, order_lines FROM app_orders, billing_batch;',
              '-- end open sessions, so no open transaction commits after the fence',
              'SELECT pg_terminate_backend(pid) FROM pg_stat_activity',
              " WHERE datname = 'shop' AND usename IN ('app_orders', 'billing_batch');",
              '-- check: 0 rows means no writer right is left (group roles and PUBLIC included)',
              "SELECT r.rolname FROM pg_roles r WHERE r.rolname IN ('app_orders', 'billing_batch')",
              "   AND has_table_privilege(r.rolname, 'orders', 'INSERT');",
              "INSERT INTO migration_marker (note) VALUES ('orders flip 2026-12-05');",
            ],
          },
        },
        { kind: 'diagram', diagramId: 'd34-fenced-flip', caption: 'A fence that misses one writer role leaves a stale writer.' },
        {
          kind: 'p',
          text: 'Then write a {{term:marker-row|marker row}} with the admin role, and wait until it appears in the new store. The copy applies changes in commit order, so every earlier write is now in the new store. Only then move the writers.',
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'A role that owns the tables can grant its rights back. Rights from a group role or from `PUBLIC` stay after a `REVOKE` from the user role. Check the rights with `has_table_privilege` after the fence.',
        },
      ],
    },
    {
      id: '34.2.s5',
      heading: 'The way back without loops',
      blocks: [
        {
          kind: 'p',
          text: 'After the flip, {{term:reverse-replication|reverse replication}} copies new writes back to the old store during the {{term:data-rollback-window|rollback window}}. Two copy paths in opposite directions can make a {{term:replication-loop|replication loop}}. So stop the forward path at the flip, before the reverse path starts.',
        },
        {
          kind: 'p',
          text: 'Add an {{term:origin-filter|origin filter}} to the reverse path. On a PostgreSQL 16+ {{term:pg-subscription|subscription}}, set `origin = none`; the default is `origin = any`. In AWS DMS, a bidirectional task uses `LoopbackPreventionSettings`.',
        },
        {
          kind: 'ask',
          question: 'The forward path is an AWS DMS task, and the reverse path is a PostgreSQL subscription with `origin = none`. Does the filter stop a loop if the DMS task keeps running?',
          answer:
            'No. `origin = none` skips only changes that carry a replication origin, such as changes that a subscription applied. DMS writes through normal sessions, so its changes have no origin. The subscription sends them back to the old store, and DMS reads them again. Stop the forward task first.',
        },
      ],
    },
  ],
  worked: {
    title: 'Order the `orders` move and size the freeze',
    problem: [
      {
        kind: 'p',
        text: 'Order the steps for `orders`, name the source of truth per phase, and estimate the freeze. Rehearsal times: fence and terminate 5 s, marker wait 8 s at peak CDC lag, and final count check 30 s. The write switch is an AWS AppConfig flag. The AppConfig Agent polls every 45 s by default.',
      },
    ],
    steps: [
      {
        text: 'Fill the phase table. The old store is the source of truth until step 7. The new store is the source of truth from step 7.',
        fade: 0,
      },
      {
        text: 'Order the nine steps: slot, bulk copy at the slot snapshot, catch up, verify and shadow, fence, marker wait, move writers, reverse replication, retire.',
        fade: 0,
      },
      {
        text: 'Freeze time: 5 s fence + 8 s marker wait + 30 s count check + 45 s flag poll ≈ 90 s.',
        fade: 1,
      },
      {
        text: 'Rejected writes at peak: 600 writes/s × 90 s = 54,000. Each client must retry with backoff and `Retry-After`.',
        fade: 1,
      },
      {
        text: 'Select a flip window at 15% of peak, about 90 writes/s: 90 × 90 s ≈ 8,000 retried writes.',
        fade: 0,
      },
      {
        text: 'State the rollback cost per phase. Until step 7, stop the copy. During step 8, flip back; the loss bound is the reverse lag. After step 9, only a forward fix remains.',
        fade: 2,
      },
    ],
    result:
      'The plan names one source of truth per phase and a fenced flip with a marker wait. The freeze is about 90 s with 8,000 retried writes, and each phase has a rollback cost.',
  },
  failureModes: [
    {
      title: 'A stale writer after the flip',
      symptom: 'Some orders created after the flip do not appear in `orders-service`.',
      signals:
        'Rows with `created_at` after the flip exist only in the old store. `pg_stat_activity` on the old store shows sessions with `application_name = invoice-batch` and role `billing_batch`. The fence revoked only `app_orders`.',
      fix: 'Revoke the rights of every writer role and terminate its sessions. Then copy the rows forward with an upsert by key, after a check for key collisions.',
    },
    {
      title: 'Flip before the copy drains',
      symptom: 'The new store misses writes from the last seconds before the fence.',
      signals:
        'The missing rows have `updated_at` within a few seconds before the fence. The gap matches the `CDCLatencyTarget` value at flip time. The runbook moved the writers when the lag metric dropped below a threshold.',
      fix: 'Wait for the marker row in the new store, not for a lag metric under a threshold. A lag metric is a sample, and it can lag itself.',
    },
    {
      title: 'Replication loop',
      symptom: 'Rows change with no client request, and both clusters write much more WAL.',
      signals:
        '`n_tup_upd` in `pg_stat_user_tables` rises on both stores with no API traffic. The forward task and the reverse subscription both run. The subscription uses the default `origin = any`.',
      fix: 'Run one direction at a time: stop the forward path at the flip. Add an origin filter on the reverse path.',
    },
  ],
  drill: {
    id: '34.2.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt:
      'An agent wrote the cutover runbook, the fence script, and the reverse replication script for `orders`. Mark the lines with defects that lose writes or break the rollback path.',
    artifact: {
      title: 'runbooks/orders-cutover.md, sql/fence.sql, sql/reverse.sql',
      language: 'text',
      lines: [
        '# FILE 1: runbooks/orders-cutover.md (agent output)',
        '## Preconditions',
        '- DMS task orders-fwd (full load + CDC) is running; validation failures = 0 for 72 h.',
        '- GET /orders/{id}/tracking already reads from orders-service (lag <= 5 s is accepted for tracking, ADR-112).',
        '- Window: Saturday 02:00 UTC, about 90 writes/s.',
        '## Steps',
        '1. 02:00 Set orders.writes = frozen in AppConfig. The API returns 503 with Retry-After: 30.',
        '2. 02:01 Run sql/fence.sql on the old store (FILE 2).',
        '3. 02:02 Watch the CloudWatch metric CDCLatencyTarget for orders-fwd.',
        '4. When CDCLatencyTarget < 5 s: set orders.writer = new in AppConfig. Writers move to orders-service.',
        '5. 02:05 Run sql/reverse.sql on the old store (FILE 3). Keep orders-fwd running for safety until T+7 d.',
        '6. 02:06 Set orders.writes = open. Watch the 5xx ratio for 15 min.',
        '## Rollback (until T+7 d)',
        '- Freeze, fence the orders-service role on the new store, wait for a marker row from new in old, drop orders_reverse, grant writes back to app_orders on old, set orders.writer = old.',
        '',
        '-- FILE 2: sql/fence.sql (run as migration_admin on the old store)',
        '-- Stop all writes to the old orders tables before the flip.',
        'ALTER DATABASE shop SET default_transaction_read_only = on;',
        '-- Record the open sessions for the cutover log.',
        "SELECT pid, usename, application_name, state FROM pg_stat_activity WHERE datname = 'shop';",
        '',
        '-- FILE 3: sql/reverse.sql (run as migration_admin on the old store)',
        '-- Publication orders_rev_pub exists on the new cluster: FOR TABLE orders, order_lines.',
        '-- The runner builds reverse_conninfo from Secrets Manager (orders/repl_reverse).',
        'CREATE SUBSCRIPTION orders_reverse',
        "  CONNECTION :'reverse_conninfo'",
        '  PUBLICATION orders_rev_pub',
        '  WITH (copy_data = false,  -- the old store already has every row',
        '        enabled = true);',
      ],
    },
    defects: [
      {
        lines: [18],
        title: 'The fence does not stop open sessions',
        why: '`ALTER DATABASE ... SET` applies only to new sessions. The pooled sessions of the monolith and of every batch job keep writing to the old store after the flip. A session can also turn the setting off.',
        fix: 'Revoke `INSERT, UPDATE, DELETE` from every writer role, terminate their sessions with `pg_terminate_backend`, and check the rights with `has_table_privilege`. Then write the marker row.',
      },
      {
        lines: [9, 10],
        title: 'The flip waits for a lag threshold, not for the final position',
        why: 'A lag under 5 s still means up to 5 s of committed writes are not in the new store. At 90 writes/s, that is up to about 450 writes. The metric is also a periodic sample, so it can lag.',
        fix: 'Write a marker row on the old store after the fence. Move the writers only when the marker row appears in the new store.',
      },
      {
        lines: [11, 25, 29],
        title: 'Both directions run, and the reverse subscription has no origin filter',
        why: 'The forward task keeps running while the reverse subscription copies new changes back to the old store. DMS reads those changes from the old WAL and applies them to the new store again, so the change loops. The default `origin = any` does not filter them.',
        fix: 'Stop `orders-fwd` after the marker arrives and before the reverse path starts. Also add `origin = none` to the subscription. It does not filter changes that DMS applied, so stopping the forward task is the main fix.',
      },
    ],
    decoys: [
      {
        lines: [4],
        why: 'Tracking reads from the new store before the flip are correct. The note states that a lag of up to 5 s is acceptable for tracking, and the reads do not decide any write.',
      },
      {
        lines: [28],
        why: '`copy_data = false` is correct. The old store already has every row, so an initial copy would only send duplicate rows and fail on the primary key.',
      },
    ],
    explanation:
      'The runbook and the scripts look complete, but each defect loses writes or loops them. The fence ignores open sessions, the flip trusts a lag sample, and the two copy paths run at the same time. The rollback line uses a marker correctly, which shows the forward steps need the same rule.',
  },
  retrieval: [
    {
      id: '34.2.r1',
      type: 'order',
      exercise: 'order',
      proofs: ['c'],
      prompt: 'Put the steps of a data migration with CDC and a fenced flip in order, so that no write is lost.',
      items: [
        { id: 'a', text: 'Create the replication slot on the old store.' },
        { id: 'b', text: 'Run the bulk copy at the snapshot of the slot.' },
        { id: 'c', text: 'Apply changes until the lag is small, then verify and run shadow reads.' },
        { id: 'd', text: 'Fence the old writers: revoke rights and terminate sessions.' },
        { id: 'e', text: 'Write a marker row and wait until it appears in the new store.' },
        { id: 'f', text: 'Move the writers to the new store and stop the forward copy.' },
        { id: 'g', text: 'Start reverse replication for the rollback window.' },
        { id: 'h', text: 'Stop the reverse path after the window and retire the old store.' },
      ],
      explanation:
        'The slot comes before the copy, so no change falls in a gap. The fence and the marker come before the writers move, so the new store has every write. The forward path stops before the reverse path starts, so no loop forms.',
    },
    {
      id: '34.2.r2',
      type: 'match',
      exercise: 'label',
      proofs: ['c', 'a'],
      diagramId: 'd34-forward-order',
      prompt: 'Match each phase of a migration with CDC to the source of truth and the rollback cost of that phase.',
      pairs: [
        { id: 'a', left: 'Bulk copy and catch-up', right: 'Old store is SoT; rollback: stop the copy' },
        { id: 'b', left: 'Fence and drain', right: 'Old store is SoT but read-only; rollback: lift the fence' },
        { id: 'c', left: 'After the flip, during the rollback window', right: 'New store is SoT; rollback loses up to the reverse lag' },
        { id: 'd', left: 'After the reverse path stops', right: 'New store is SoT; only a forward fix remains' },
      ],
      explanation:
        'Name the source of truth and the rollback cost for every phase. The cost rises at each phase, and it becomes a forward fix only when the reverse path stops.',
    },
    {
      id: '34.2.r3',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'A flip moves the writers when the lag metric shows 4 s, with no marker wait. The runbook stops the forward copy at the flip. Writes run at 90 per second. What happens?',
      options: [
        {
          id: 'a',
          text: 'Up to about 360 writes from the last 4 s before the fence exist only in the old store. Those orders are missing in the new store.',
          correct: true,
          why: 'The writes were committed on the old store but were still in the stream. The copy stopped before it applied them: up to 4 s × 90 writes/s ≈ 360.',
        },
        {
          id: 'b',
          text: 'No write is lost, because a 4 s lag is under the 5 s threshold.',
          correct: false,
          why: 'A threshold does not make the lag zero. Every write inside the lag is not yet in the new store.',
        },
        {
          id: 'c',
          text: 'The writes arrive later, because the slot keeps them.',
          correct: false,
          why: 'The slot keeps them only for a consumer. The runbook stopped the forward copy, so nobody applies them.',
        },
        {
          id: 'd',
          text: 'The new store rejects the writes with a duplicate key error.',
          correct: false,
          why: 'The writes never reach the new store, so they cause no error there. The loss is silent until reconciliation runs.',
        },
      ],
      explanation:
        'A flip must wait for the final position of the old store. A marker row written after the fence proves that the copy has applied every earlier write.',
    },
    {
      id: '34.2.r4',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'Measured flip times: fence 5 s, marker wait 8 s, final count check 30 s, and flag poll interval 45 s. The flip runs at 15% of a 600 writes/s peak. About how many writes get 503 and must be retried?',
      unit: 'writes',
      answer: 7900,
      tolerance: { kind: 'ratio', factor: 2 },
      steps: [
        'Freeze time: 5 + 8 + 30 + 45 = 88 s.',
        'Write rate in the window: 15% × 600 = 90 writes/s.',
        'Rejected writes: 90 × 88 ≈ 7,900. Clients retry them with backoff and `Retry-After`.',
      ],
      explanation:
        'The freeze time comes from the rehearsal, not from a guess. A low-traffic window decreases the retried writes by the same ratio as the traffic.',
    },
    {
      id: '34.2.r5',
      type: 'defect',
      exercise: 'defect',
      proofs: ['b'],
      prompt:
        'Review the forward AWS DMS task settings for `orders`. The migration type is full load plus CDC. The agent pre-created all tables, primary keys, and indexes on the new cluster. The runbook adds the foreign keys after the full load. Mark any defect, or approve the artifact.',
      artifact: {
        title: 'dms/orders-fwd-task-settings.json',
        language: 'json',
        lines: [
          '{',
          '  "TargetMetadata": {',
          '    "SupportLobs": true,',
          '    "FullLobMode": true,',
          '    "LobChunkSize": 64,',
          '    "LimitedSizeLobMode": false,',
          '    "BatchApplyEnabled": false',
          '  },',
          '  "FullLoadSettings": {',
          '    "TargetTablePrepMode": "DO_NOTHING",',
          '    "CreatePkAfterFullLoad": false,',
          '    "StopTaskCachedChangesApplied": false,',
          '    "StopTaskCachedChangesNotApplied": false,',
          '    "MaxFullLoadSubTasks": 8,',
          '    "CommitRate": 10000',
          '  },',
          '  "ValidationSettings": {',
          '    "EnableValidation": true,',
          '    "ThreadCount": 5,',
          '    "FailureMaxCount": 10000,',
          '    "TableFailureMaxCount": 1000',
          '  },',
          '  "Logging": {',
          '    "EnableLogging": true',
          '  }',
          '}',
        ],
      },
      defects: [],
      explanation:
        'Approve. `DO_NOTHING` keeps the pre-created tables with their keys and indexes; `DROP_AND_CREATE` would remove them. The foreign keys come after the full load, so the 8 parallel table loads cannot fail on parent order. Full LOB mode copies large values with no truncation. `BatchApplyEnabled: false` applies changes in commit order, which the marker wait needs. Validation is on, and the stop flags keep CDC running after the load.',
    },
    {
      id: '34.2.r6',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c'],
      prompt:
        'The new `orders` model differs too much for CDC, so the team uses a dual write in the monolith. Which design keeps the stores consistent?',
      options: [
        {
          id: 'a',
          text: 'The old store commit decides the response. The same transaction writes an outbox row, a relay upserts it into the new store by key, and reconciliation repairs gaps.',
          correct: true,
          why: 'One store is the primary, the second write is durable in the outbox, and an upsert by key makes relay retries safe.',
        },
        {
          id: 'b',
          text: 'Write both stores in parallel and return success when both succeed.',
          correct: false,
          why: 'There is no shared transaction. A crash after one commit leaves the stores different, and a failure of the new store now fails user requests.',
        },
        {
          id: 'c',
          text: 'Write the old store, then the new store, and log errors on the new store.',
          correct: false,
          why: 'A log line is not a repair. A crash between the writes also leaves no log at all.',
        },
        {
          id: 'd',
          text: 'Write the new store first, because it is the future source of truth.',
          correct: false,
          why: 'Before the flip, the old store is the source of truth. A response that depends on the copy breaks the single-writer rule.',
        },
      ],
      explanation:
        'In a dual write, one commit decides the response and the outbox carries the second write. Reconciliation is the safety net, not the main path.',
    },
  ],
  checklist: [
    'Does the plan name the source of truth and the copy direction for every phase?',
    'Does the slot or the dual write start before the bulk copy?',
    'Does the fence stop open sessions of every writer role, not only new sessions?',
    'Does the flip wait for a marker row or a final position, not for a lag threshold?',
    'Does the forward path stop before the reverse path starts, and does the reverse path have an origin filter?',
    'If the app writes both stores, does one store decide the response, with an outbox for the other?',
  ],
  glossary: [
    'single-writer-rule',
    'data-flip',
    'writer-fence',
    'marker-row',
    'reverse-replication',
    'replication-loop',
    'origin-filter',
    'data-rollback-window',
    'aws-dms',
    'pg-subscription',
  ],
};
