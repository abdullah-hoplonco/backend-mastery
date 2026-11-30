import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'data-corruption',
    term: 'Data corruption',
    definition:
      'Wrong values that a system stored and acknowledged, often written by a bug or a bad job. Replicas, caches, indexes, and events copy them, so the damage spreads after the write.',
  },
  {
    id: 'restore-point',
    term: 'Restore point',
    definition:
      'The exact time to which a point-in-time restore brings a database. For a corruption, it is immediately before the first bad write, taken from the job log or its checkpoint.',
  },
  {
    id: 'selective-repair',
    term: 'Selective repair',
    definition:
      'A repair that copies the correct values of the affected rows only, from a restored copy into production. It loses no acknowledged writes if the list of affected rows is complete.',
  },
  {
    id: 'full-replace',
    term: 'Full replace',
    definition:
      'A repair that switches production to a restored instance. It loses every acknowledged write after the restore point, in all tables, until the switch.',
  },
  {
    id: 'repair-table',
    term: 'Repair table',
    definition:
      'A table with the keys of the rows that the repair may change. A flag marks rows that users changed after the bad write. The repair joins to it, so it changes nothing else.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd32-corruption-spread',
    title: 'Where the bad prices went',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'job', kind: 'process', label: 'normalize-prices', sub: 'backfill job', col: 0, row: 0 },
      { id: 'db', kind: 'datastore', label: 'catalog-db', sub: 'PostgreSQL 16', col: 1, row: 0 },
      { id: 'cdc', kind: 'queue', label: 'CDC stream', sub: 'PriceChanged', col: 2, row: 0 },
      { id: 'search', kind: 'datastore', label: 'Search index', col: 3, row: 0 },
      { id: 'rep', kind: 'datastore', label: 'Read replica', sub: 'lag 0.3 s', col: 1, row: 1 },
      { id: 'cache', kind: 'cache', label: 'Redis prices', sub: 'TTL 3,600 s', col: 2, row: 1 },
      { id: 'chk', kind: 'service', label: 'checkout', sub: 'uses events', col: 3, row: 1 },
    ],
    edges: [
      { id: 'w', from: 'job', to: 'db', kind: 'sync', label: 'UPDATE ÷ 100' },
      { id: 'r', from: 'db', to: 'rep', kind: 'link', label: 'WAL' },
      { id: 'c', from: 'db', to: 'cdc', kind: 'async', label: 'changes' },
      { id: 's', from: 'cdc', to: 'search', kind: 'async' },
      { id: 'k', from: 'db', to: 'cache', kind: 'sync', label: 'read-through' },
      { id: 'o', from: 'cdc', to: 'chk', kind: 'async' },
    ],
    steps: [
      {
        caption: 'The job divides JPY prices by 100 in batches. Each committed batch is an acknowledged write.',
        active: ['job', 'db', 'w'],
        packet: 'w',
        failed: ['db'],
      },
      {
        caption: 'The replica applies the same WAL within 0.3 s. A failover would promote the same bad rows.',
        active: ['db', 'rep', 'r'],
        failed: ['rep'],
      },
      {
        caption: 'CDC turns each change into a `PriceChanged` event. The search index and checkout consume the bad prices.',
        active: ['cdc', 'search', 'chk', 'c', 's', 'o'],
        failed: ['search', 'chk'],
        packet: 'c',
      },
      {
        caption: 'Product reads fill Redis with the bad values, which stay up to 1 hour after the database is correct.',
        active: ['cache', 'k'],
        failed: ['cache'],
      },
      {
        caption: 'The first action stops the writer, the job. Every copy then needs its own repair step.',
        active: ['job'],
      },
    ],
  },
  {
    id: 'd32-restore-options',
    title: 'Restore point and the data loss of each option',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 't0', kind: 'note', label: '13:20:00', sub: 'restore point', col: 0, row: 0 },
      { id: 't1', kind: 'note', label: '13:20:04', sub: 'first bad write', col: 1, row: 0 },
      { id: 't2', kind: 'note', label: '14:07', sub: 'job stopped', col: 2, row: 0 },
      { id: 't3', kind: 'note', label: 'Switch time', sub: 'restore ready', col: 3, row: 0 },
      { id: 'a', kind: 'service', label: 'A: full replace', sub: 'lose ≥ 47 min', col: 1, row: 1 },
      { id: 'b', kind: 'service', label: 'B: repair rows', sub: 'lose 0 writes', col: 2, row: 1 },
    ],
    edges: [
      { id: 'l1', from: 't0', to: 't1', kind: 'link' },
      { id: 'l2', from: 't1', to: 't2', kind: 'link' },
      { id: 'l3', from: 't2', to: 't3', kind: 'link' },
      { id: 'oa', from: 't0', to: 'a', kind: 'sync' },
      { id: 'ob', from: 't0', to: 'b', kind: 'sync' },
    ],
    steps: [
      {
        caption: 'The first bad write is at 13:20:04 in the checkpoint table, so the restore point is 13:20:00.',
        active: ['t0', 't1', 'l1'],
      },
      {
        caption: 'Option A switches production to the restored copy. Every write after 13:20:00, in every table, is lost until the switch.',
        active: ['a', 'oa', 't2', 't3', 'l2', 'l3'],
        failed: ['a'],
      },
      {
        caption: 'Option B copies the correct prices of the 84,000 listed rows into production. All other writes stay.',
        active: ['b', 'ob'],
        packet: 'ob',
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '32.6',
  title: 'Drill: data corruption and restore',
  minutes: 25,
  objectives: [
    'Order the actions that stop bad writes and find affected rows, and select a restore point with its data loss against the RPO.',
    'Compare a full restore and a selective repair from a restored copy, by data loss and by time.',
    'List every copy that the bad writes reached: replicas, caches, search index, and events.',
  ],
  pretest: [
    {
      id: '32.6.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A bad job wrote wrong prices to 84,000 rows on the primary. The read replica has 0.3 s of lag. A teammate proposes to fail over to the replica. What happens?',
      options: [
        {
          id: 'a',
          text: 'The new primary has the same 84,000 bad rows, and the failover adds a write outage.',
          correct: true,
          why: 'The replica applies the same WAL as the primary, so it copied every bad write within 0.3 s. A replica protects against host loss, not against bad writes.',
        },
        {
          id: 'b',
          text: 'The replica has the old prices, because replicas lag.',
          correct: false,
          why: 'The lag is 0.3 s, and the job ran for 45 minutes. Only the last 0.3 s of writes can be missing.',
        },
        {
          id: 'c',
          text: 'The failover rolls back the job transactions.',
          correct: false,
          why: 'Committed transactions are durable on both nodes. A failover does not undo commits.',
        },
        {
          id: 'd',
          text: 'Nothing, because RDS blocks a failover during a corruption.',
          correct: false,
          why: 'RDS does not know that the data is wrong. It performs the failover that you ask for.',
        },
      ],
      explanation: 'A replica is not a backup. For bad writes, the source of correct data is a point-in-time restore.',
    },
    {
      id: '32.6.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'You start an RDS point-in-time restore of the corrupted database with the option "latest restorable time". What does the new instance contain?',
      options: [
        {
          id: 'a',
          text: 'The corrupted values, because the latest restorable time is after the bad writes.',
          correct: true,
          why: 'The latest restorable time is usually within the last 5 minutes. The bad writes happened before it, so the copy has them.',
        },
        {
          id: 'b',
          text: 'The values from the last automated snapshot.',
          correct: false,
          why: 'PITR starts from a snapshot and then replays the logs up to the target time. It does not stop at the snapshot.',
        },
        {
          id: 'c',
          text: 'The values before the first bad write, because RDS detects the anomaly.',
          correct: false,
          why: 'RDS has no idea which writes are wrong. It restores to the time that you give it.',
        },
        {
          id: 'd',
          text: 'An empty database.',
          correct: false,
          why: 'A restore copies all data up to the target time.',
        },
      ],
      explanation: 'Set the restore time to immediately before the first bad write. A restore to the latest time copies the corruption.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'At 13:20 UTC, an agent-written backfill job `normalize-prices` starts on `catalog-db` (RDS for PostgreSQL 16). It treats JPY prices as if they had cents, and divides them by 100.',
    },
    {
      kind: 'p',
      text: 'At 14:05, support reports product prices of ¥12 instead of ¥1,200. The job changed 84,000 rows in 45 minutes. Normal catalog writes run at 40 per second.',
    },
    {
      kind: 'p',
      text: 'The bad prices went to Redis, to the search index through CDC, and to `PriceChanged` events that checkout reads. 312 orders have the wrong price. The RPO is 5 minutes. Backup retention is 7 days.',
    },
  ],
  segments: [
    {
      id: '32.6.s1',
      heading: 'Stop the bad writes first',
      blocks: [
        {
          kind: 'p',
          text: '{{term:data-corruption|Data corruption}} spreads for as long as the writer runs. Stop the writer, not the database. Pause the job: scale it to 0, or use its {{term:kill-switch|kill switch}}. If it does not stop, revoke the `UPDATE` grant of its database role on the table. A revoke does not stop a statement that already runs, so also end the job session with `pg_terminate_backend`.',
        },
        {
          kind: 'p',
          text: 'Then stop the spread. Block orders on the affected products, or pause the consumers that act on `PriceChanged`. Take a manual {{term:db-snapshot|snapshot}} now, so that you can undo the repair itself.',
        },
        { kind: 'diagram', diagramId: 'd32-corruption-spread', caption: 'Step through the copies that the bad writes reached.' },
        {
          kind: 'ask',
          question: 'Why not stop the whole database to stop the damage?',
          answer:
            'Stopping the database turns a partial data problem into a full outage. All correct reads and writes stop too. Stopping the job ends the bad writes and keeps the service up.',
        },
      ],
    },
    {
      id: '32.6.s2',
      heading: 'Find the affected rows',
      blocks: [
        {
          kind: 'p',
          text: 'Build the list of affected keys from more than one source. Each source finds some rows and misses others.',
        },
        {
          kind: 'table',
          head: ['Source', 'Finds', 'Misses'],
          rows: [
            ['Job {{term:job-checkpoint|checkpoint}} table', 'The key ranges of each committed batch', 'Rows inside a range that the job skipped'],
            ['`updated_at` between start and stop, with the job database role', 'Each row that the job changed', 'Rows that a user changed later, which hides the job write'],
            ['{{term:change-data-capture|CDC}} events with before and after values', 'Each change with its old value', 'Nothing, if the stream keeps the window'],
            ['Audit table, if one exists', 'Actor and time of each change', 'Tables with no audit trigger'],
          ],
        },
        {
          kind: 'p',
          text: 'Save the keys to a {{term:repair-table|repair table}}. Mark the rows that users changed after the bad write, because each one needs a decision.',
        },
        {
          kind: 'ask',
          question: 'A user changed the price of 260 affected products after 13:20. Why must the repair skip them by default?',
          answer:
            'The user value is a newer, valid write. A repair that copies the 13:20 value over it loses an acknowledged write. Keep the user value, unless the owner of the product decides otherwise.',
        },
      ],
    },
    {
      id: '32.6.s3',
      heading: 'Select the restore point and its data loss',
      blocks: [
        {
          kind: 'p',
          text: 'RDS {{term:point-in-time-recovery|PITR}} restores to a new instance at any second in the retention window, up to the {{term:latest-restorable-time|latest restorable time}}. The {{term:restore-point|restore point}} is immediately before the first bad write.',
        },
        { kind: 'diagram', diagramId: 'd32-restore-options', caption: 'Step through the restore point and the two options.' },
        {
          kind: 'list',
          items: [
            'A {{term:full-replace|full replace}} switches production to the restored instance. It loses every {{term:acknowledged-write|acknowledged write}} after the restore point, until the switch.',
            'A {{term:selective-repair|selective repair}} copies the correct values for the affected rows only. It loses no acknowledged writes, if the row list is complete.',
            'Measure the restore time in drills (lesson 21.4). A 400 GB instance can take 30–60 minutes.',
          ],
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'The restore instance holds a full copy of production data. Keep it private, in the same subnets and security groups as production. Delete it after the repair.',
        },
      ],
    },
    {
      id: '32.6.s4',
      heading: 'Repair every copy',
      blocks: [
        {
          kind: 'p',
          text: 'After the database, repair each copy in order. Delete or refresh the cache keys of the affected products. Reindex their search documents from the database. Publish corrective `PriceChanged` events for the consumers.',
        },
        {
          kind: 'p',
          text: 'The 312 orders need a business decision: keep the price, or cancel with a notice. Verify with a count: affected rows with a wrong value = 0. Record in the timeline which acknowledged writes each option loses.',
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'Refresh the cache only after the database is correct. If you delete the keys earlier, the next read fills them again with the bad value.',
        },
      ],
    },
  ],
  worked: {
    title: 'Select the restore point and the repair method for catalog-db',
    problem: [
      {
        kind: 'p',
        text: 'The job stopped at 14:07. Select the restore point and the repair method. Use the scenario numbers and the last restore test.',
      },
    ],
    steps: [
      { text: 'Find the first bad write in the job log and the checkpoint table: 13:20:04. The restore time is 13:20:00.', fade: 0 },
      {
        text: 'Calculate the loss of a full replace: 47 minutes × 60 × 40 writes per second ≈ 112,800 writes, far over the 5-minute RPO. It grows while the restore runs.',
        fade: 1,
      },
      { text: 'Select a selective repair from a PITR copy at 13:20:00.', fade: 2 },
      { text: 'Handle conflicts: 260 affected rows got a new price from a user after 13:20, so keep the user value.', fade: 1 },
      { text: 'Estimate the restore time from the last restore test: 30–60 minutes for this 400 GB instance.', fade: 0 },
      { text: 'Verify: a count query finds 0 wrong prices. Then repair the cache, the search index, and the events.', fade: 0 },
    ],
    result:
      'Restore to 13:20:00 and repair 83,740 rows selectively. The plan loses no acknowledged writes, and it keeps the 260 later user edits.',
  },
  failureModes: [
    {
      title: 'Failover to the replica',
      symptom: 'The team promotes the replica, and the bad prices are still there.',
      signals: 'After the replica is promoted, the same 84,000 bad rows are present. Replica lag was 0.3 s. The failover added a write outage of about a minute.',
      fix: 'A replica is not a backup. Restore from PITR to a time before the first bad write.',
    },
    {
      title: 'Restore to the latest time',
      symptom: 'The repair source has the same wrong values as production.',
      signals: 'The restored instance shows ¥12 prices. The restore request used the latest restorable time.',
      fix: 'Restore to a time before the first bad write, from the job log or the checkpoint.',
    },
    {
      title: 'The repair misses a copy',
      symptom: 'The database is correct, but users still see wrong prices.',
      signals: 'Product pages show ¥12 for 1 hour (cache TTL 3,600 s). The search sort by price is wrong. Checkout still uses the event values.',
      fix: 'List every copy first. Refresh the cache, reindex, and publish corrective events after the database repair.',
    },
  ],
  drill: {
    id: '32.6.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'e'],
    prompt:
      'An agent wrote the Terraform for the restore instance and the repair SQL for the `catalog-db` corruption. `restored_prices` holds all products from the restore instance. Read both. Mark the lines that must change before anything runs.',
    artifact: {
      title: 'restore.tf + repair.sql (agent: data-agent), INC-6120',
      language: 'hcl',
      lines: [
        '# restore.tf — temporary repair source for INC-6120',
        'resource "aws_db_instance" "catalog_restore" {',
        '  identifier             = "catalog-restore-inc6120"',
        '  instance_class         = "db.r6g.large" # prod is db.r6g.2xlarge; temporary use only',
        '  db_subnet_group_name   = aws_db_subnet_group.public.name',
        '  vpc_security_group_ids = [aws_security_group.restore_open.id]',
        '  publicly_accessible    = true # so the agent can connect from its sandbox',
        '  skip_final_snapshot    = true',
        '  restore_to_point_in_time {',
        '    source_db_instance_identifier = "catalog-db"',
        '    use_latest_restorable_time    = true',
        '  }',
        '  tags = { incident = "INC-6120", ttl = "48h" }',
        '}',
        '',
        'resource "aws_security_group" "restore_open" {',
        '  name   = "catalog-restore-open"',
        '  vpc_id = module.vpc.vpc_id',
        '  ingress {',
        '    from_port   = 5432',
        '    to_port     = 5432',
        '    protocol    = "tcp"',
        '    cidr_blocks = ["0.0.0.0/0"]',
        '  }',
        '}',
        '',
        '-- repair.sql (run on catalog-db after loading restored_prices)',
        'BEGIN;',
        "SET LOCAL lock_timeout = '2s';",
        "SET LOCAL statement_timeout = '5min';",
        'UPDATE products p',
        'SET    price_minor = r.price_minor,',
        '       updated_at  = now()',
        'FROM   restored_prices r',
        'WHERE  p.id = r.product_id;',
        '-- expected: UPDATE 84000',
        'COMMIT;',
      ],
    },
    defects: [
      {
        lines: [11],
        title: 'The restore copies the corruption',
        why: '`use_latest_restorable_time = true` restores to a few minutes ago, after the bad writes. The repair source then holds the same ¥12 prices.',
        fix: 'Remove it and set `restore_time = "2026-11-30T13:20:00Z"`, the second before the first bad write in the checkpoint table.',
      },
      {
        lines: [5, 7, 23],
        title: 'A full copy of production data is open to the internet',
        why: 'The instance is in public subnets with `publicly_accessible = true`, and its security group allows 5432 from any address. Anyone can try passwords against a full copy of the catalog. The master password is the one from the source snapshot.',
        fix: 'Use the private production subnet group and a security group that allows 5432 only from the repair runner security group. Set `publicly_accessible = false`.',
      },
      {
        lines: [34, 35],
        title: 'The repair overwrites every product, not the affected rows',
        why: '`restored_prices` holds all products at 13:20. With no join to the repair table, the UPDATE resets every product to its 13:20 price. It erases all legitimate price edits since 13:20, including the 260 user edits.',
        fix: 'Join to the repair table and skip rows changed by users: `FROM restored_prices r JOIN repair_keys k ON k.product_id = r.product_id WHERE p.id = r.product_id AND NOT k.user_changed`. Check the row count before `COMMIT`.',
      },
    ],
    decoys: [
      {
        lines: [4],
        why: 'A smaller instance class is acceptable for a temporary read source that serves one repair query. It only makes the copy step slower.',
      },
      {
        lines: [29],
        why: 'A short `lock_timeout` is correct. The repair waits at most 2 seconds for a lock, and it does not queue behind live traffic.',
      },
    ],
    explanation:
      'Each artifact has one defect that looks harmless alone. The restore source is wrong, the copy is public, and the repair has no row filter. Together they replace one corruption with a larger one and add a data exposure.',
  },
  retrieval: [
    {
      id: '32.6.r1',
      type: 'drill',
      exercise: 'drill',
      proofs: ['e', 'a', 'c'],
      prompt:
        'Incident drill, no hints. You are the IC for the `catalog-db` price corruption in the scenario. Support reported it at 14:05. Lead the response until all copies are correct.',
      steps: [
        {
          id: 's1',
          situation: [
            {
              kind: 'artifact',
              artifact: {
                title: 'Evidence at 14:06',
                language: 'log',
                lines: [
                  'SUP-88121 14:05 "Ramen bowl set shows ¥12, was ¥1,200" (JP storefront)',
                  'job normalize-prices: batch 168 committed, rows 500, last_id 1840211, 14:05:52',
                  'pg_stat_activity: backfill_job | active | UPDATE products SET price_minor = price_minor / 100 WHERE currency = $1 AND id > $2 AND id <= $3',
                  'deploy 14:00 catalog-api v9.2 canary 20%: 5xx canary 0.2%, stable 0.2%',
                  'replica lag: spike 13:50 to 4.1 s (autovacuum products), now 0.3 s',
                ],
              },
            },
          ],
          prompt: 'What is the first action?',
          options: [
            {
              id: 'a',
              text: 'Set the kill switch of `normalize-prices`, and confirm in `pg_stat_activity` that its UPDATE stops.',
              correct: true,
              why: 'The job still writes 500 bad rows per batch. Stopping the writer ends the growth of the damage, with no outage.',
            },
            {
              id: 'b',
              text: 'Restart the `catalog-api` Pods to clear the bad prices from memory.',
              correct: false,
              why: 'The bad values are in the database and in Redis, not in Pod memory. New Pods read the same bad rows, and the job keeps writing.',
            },
            {
              id: 'c',
              text: 'Roll back the `catalog-api` v9.2 deploy.',
              correct: false,
              why: 'The canary and stable have the same error ratio, and the deploy came 40 minutes after the first bad write. It is a false lead.',
            },
            {
              id: 'd',
              text: 'Fail over `catalog-db` to the replica.',
              correct: false,
              why: 'The replica has the same bad rows. The 13:50 lag spike is from autovacuum and does not mean the replica is behind the corruption.',
            },
          ],
        },
        {
          id: 's2',
          situation: [
            {
              kind: 'p',
              text: '14:07. The job is stopped. 84,000 rows are wrong. Checkout still accepts orders at the wrong price, about 7 per minute.',
            },
          ],
          prompt: 'What comes next?',
          options: [
            {
              id: 'a',
              text: 'Block orders on the affected products, and take a manual snapshot of `catalog-db` before any repair.',
              correct: true,
              why: 'Blocking orders stops new money damage. The snapshot lets you undo the repair if the repair itself goes wrong.',
            },
            {
              id: 'b',
              text: 'Delete the Redis keys of the affected products now.',
              correct: false,
              why: 'The database still has the bad values. The next read fills the keys again with ¥12.',
            },
            {
              id: 'c',
              text: 'Run a reverse UPDATE that multiplies the JPY prices by 100.',
              correct: false,
              why: 'It also multiplies the 260 prices that users corrected after 13:20, and any JPY row that the job never touched. It is a second untested bulk write.',
            },
            {
              id: 'd',
              text: 'Start a PITR to the latest restorable time.',
              correct: false,
              why: 'The latest restorable time is after the bad writes, so the copy has the corruption.',
            },
          ],
        },
        {
          id: 's3',
          situation: [
            {
              kind: 'artifact',
              artifact: {
                title: 'Restore inputs',
                language: 'log',
                lines: [
                  'checkpoint normalize_prices: first batch committed 13:20:04, last 14:05:52, 168 batches',
                  'catalog writes: 40/s (all tables); RPO 5 min; retention 7 days; last restore test: 400 GB in 41 min',
                  'repair_keys: 84,000 rows; user_changed = true for 260 rows',
                ],
              },
            },
          ],
          prompt: 'Which restore point and method do you select?',
          options: [
            {
              id: 'a',
              text: 'PITR to 13:20:00 on a new private instance, then a selective repair of the rows in `repair_keys`, skipping the 260 user edits.',
              correct: true,
              why: 'It loses no acknowledged writes and keeps the user edits. The restore takes about 41 minutes, while orders on affected products stay blocked.',
            },
            {
              id: 'b',
              text: 'PITR to 13:20:00, then switch production to the restored instance.',
              correct: false,
              why: 'It loses at least 47 minutes of writes in all tables, about 112,800 writes, far over the 5-minute RPO.',
            },
            {
              id: 'c',
              text: 'Restore the automated snapshot from 02:00.',
              correct: false,
              why: 'It loses 11 hours of writes. PITR can reach any second in the retention window.',
            },
            {
              id: 'd',
              text: 'PITR to 14:07, when the job stopped.',
              correct: false,
              why: 'At 14:07 all 84,000 bad rows exist. The copy is useless as a repair source.',
            },
          ],
        },
        {
          id: 's4',
          situation: [
            {
              kind: 'p',
              text: '15:10. The repair committed 83,740 rows. A count query finds 0 wrong prices in `catalog-db`. Support still reports ¥12 on product pages, and the price sort in search is wrong.',
            },
          ],
          prompt: 'What remains before the incident can close?',
          options: [
            {
              id: 'a',
              text: 'Refresh the Redis keys and reindex the search documents of the affected products, publish corrective `PriceChanged` events, and get a decision on the 312 orders.',
              correct: true,
              why: 'Each copy needs its own repair. The orders need a business decision with an owner, recorded in the timeline.',
            },
            {
              id: 'b',
              text: 'Wait 1 hour for the cache TTL, then close.',
              correct: false,
              why: 'The cache clears by itself, but the search index and checkout stay wrong. Users see wrong prices for another hour.',
            },
            {
              id: 'c',
              text: 'Run `FLUSHALL` on Redis.',
              correct: false,
              why: 'It drops every key, not only prices. All reads then go to the database at once, which can overload it.',
            },
            {
              id: 'd',
              text: 'Close the incident: the source of truth is correct.',
              correct: false,
              why: 'Users see the copies, not the source of truth. The incident ends when every copy is correct.',
            },
          ],
        },
      ],
      debrief: [
        'The deploy at 14:00 and the replica lag spike were false leads. The job log and `pg_stat_activity` showed the active writer.',
        'The order was: stop the writer, stop the spread, take a snapshot, restore to a point before the first bad write, then repair.',
        'The selective repair lost no acknowledged writes. A full replace would have lost about 112,800 writes, far over the RPO.',
        'The incident closed only after the cache, the search index, the events, and the 312 orders were handled.',
      ],
      explanation:
        'For a corruption, stop the writer first, then repair from a point in time before the damage. Every copy and every downstream record needs its own step.',
    },
    {
      id: '32.6.r2',
      type: 'order',
      exercise: 'order',
      proofs: ['e'],
      prompt: 'A batch job is writing wrong values. Put the response actions in order.',
      items: [
        { id: 'a', text: 'Stop the job with its kill switch, or revoke its UPDATE grant.' },
        { id: 'b', text: 'Stop the spread: block the affected orders or pause the event consumers.' },
        { id: 'c', text: 'Take a manual snapshot of the database.' },
        { id: 'd', text: 'Build the repair table from the checkpoint, `updated_at`, and CDC events.' },
        { id: 'e', text: 'Restore a copy to immediately before the first bad write, and repair the listed rows.' },
        { id: 'f', text: 'Refresh the cache, reindex search, and publish corrective events.' },
      ],
      explanation: 'Stop the damage, protect the repair, find the rows, repair the source, then repair the copies.',
    },
    {
      id: '32.6.r3',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d', 'c'],
      prompt:
        'A database takes 40 writes per second in all tables. The restore point is 13:20:00, and the team could switch to the restored instance at 14:07 at the earliest. How many acknowledged writes does a full replace lose, at least?',
      unit: 'writes',
      answer: 112800,
      tolerance: { kind: 'ratio', factor: 1.5 },
      steps: [
        'Time between the restore point and the switch: 13:20 to 14:07 = 47 minutes.',
        '47 minutes × 60 seconds = 2,820 seconds.',
        '2,820 s × 40 writes per second = 112,800 writes.',
        'The real switch comes later, after the 30–60 minute restore, so the loss is larger.',
      ],
      explanation:
        'A full replace loses every write after the restore point in every table. Compare that number with the RPO before you choose it.',
    },
    {
      id: '32.6.r4',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c', 'e'],
      justify: true,
      prompt:
        'A faulty migration at 03:02 wrote wrong values into many tables, and nobody can list the affected rows. The service went into maintenance mode at 03:08, so no writes happened after that. The RPO is 15 minutes. Which repair do you select? Give your reason.',
      options: [
        {
          id: 'a',
          text: 'A full replace from PITR to 03:01:59. The loss is the 6 minutes of writes between 03:02 and 03:08, inside the RPO.',
          correct: true,
          why: 'Without a complete row list, a selective repair misses rows silently. Writes stopped at 03:08, so the full replace has a small, known loss.',
        },
        {
          id: 'b',
          text: 'A selective repair of the rows that the team can find.',
          correct: false,
          why: 'An incomplete row list leaves wrong values in production with no signal. The team then trusts data that is still corrupt.',
        },
        {
          id: 'c',
          text: 'A reverse migration script.',
          correct: false,
          why: 'It needs exact knowledge of what the migration did to each row. It is new, untested code under pressure.',
        },
        {
          id: 'd',
          text: 'Fail over to the standby.',
          correct: false,
          why: 'The standby applied the same writes. It has the same wrong values.',
        },
      ],
      explanation:
        'Selective repair wins when the row list is complete. Full replace wins when the row list is unknown and the loss after the restore point is small and inside the RPO.',
    },
    {
      id: '32.6.r5',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      multiple: true,
      prompt:
        'A job wrote bad prices from 13:20 to 14:07. It is now 14:10. Which copies hold bad data? Select all that apply.',
      options: [
        { id: 'a', text: 'The read replica.', correct: true, why: 'It applies the same WAL within a fraction of a second.' },
        { id: 'b', text: 'The Redis price cache with a TTL of 3,600 s.', correct: true, why: 'Reads since 13:20 filled it with bad values, which stay until the TTL ends or a refresh.' },
        { id: 'c', text: 'The search index fed by CDC.', correct: true, why: 'CDC sent every bad change to the indexer.' },
        { id: 'd', text: 'Orders that checkout created from `PriceChanged` events.', correct: true, why: 'Checkout used the bad prices for new orders. These are downstream records, not a cache.' },
        { id: 'e', text: 'The automated snapshot from 02:00.', correct: false, why: 'It was taken before the first bad write, so it holds the old values.' },
        { id: 'f', text: 'A PITR copy restored to 13:20:00.', correct: false, why: 'It stops before the first bad write at 13:20:04.' },
      ],
      explanation:
        'Every system that copied or acted on the bad write holds it. Only copies from before the first bad write are clean.',
    },
  ],
  checklist: [
    'The first action stops the writer, not the database, and a snapshot comes before the repair.',
    'The restore point is before the first bad write, from the job log or the checkpoint.',
    'The plan states the acknowledged writes that each option loses, against the RPO.',
    'The repair changes only the listed rows and keeps later user edits.',
    'Every copy (cache, search, events, downstream records) has a repair step, and the restore instance is private.',
  ],
  glossary: ['data-corruption', 'restore-point', 'selective-repair', 'full-replace', 'repair-table'],
};
