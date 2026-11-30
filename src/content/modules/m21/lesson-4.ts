import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'db-snapshot',
    term: 'Snapshot (storage)',
    definition:
      'A point-in-time copy of a volume or a database instance. The service keeps it in S3. After the first full copy, each snapshot stores only the changed blocks.',
    aws: 'EBS snapshot, RDS DB snapshot',
    gcp: 'Persistent Disk snapshot, Cloud SQL backup',
    azure: 'Managed disk snapshot',
  },
  {
    id: 'automated-backup',
    term: 'Automated backup (RDS)',
    definition:
      'RDS takes a daily snapshot in the backup window and uploads the transaction logs about every 5 minutes. It keeps them for the retention period, 1 to 35 days.',
    aws: 'RDS automated backups',
    gcp: 'Cloud SQL automated backups',
    azure: 'Flexible server automated backups',
  },
  {
    id: 'point-in-time-recovery',
    term: 'Point-in-time recovery (PITR)',
    definition:
      'A restore to any second inside the retention period. The service restores the last snapshot before the target time, then replays the WAL up to that second.',
  },
  {
    id: 'latest-restorable-time',
    term: '`LatestRestorableTime`',
    definition:
      'The latest moment that an RDS point-in-time restore can reach. It is usually less than 5 minutes ago, because RDS uploads the logs about every 5 minutes.',
  },
  {
    id: 'rpo',
    term: 'RPO (recovery point objective)',
    definition:
      'The most data loss that you accept, stated as time. An RPO of 5 minutes means that a restore may lose the last 5 minutes of writes. Lesson 26.9 teaches it in full.',
  },
  {
    id: 'rto',
    term: 'RTO (recovery time objective)',
    definition:
      'The most time that you accept from the failure until the service works again. It includes the restore, the warm-up, and the config change. Lesson 26.9 teaches it in full.',
  },
  {
    id: 'logical-damage',
    term: 'Logical damage',
    definition:
      'Wrong data that the database stored correctly, such as a `DELETE` with no `WHERE` clause or a bad deploy. Replication copies it at once, so only a restore to an earlier time repairs it.',
  },
  {
    id: 'final-snapshot',
    term: 'Final snapshot',
    definition:
      'A manual snapshot that RDS takes when you delete an instance. It stays after the instance is gone. `skip_final_snapshot = true` turns it off.',
  },
  {
    id: 'aws-backup',
    term: 'AWS Backup',
    definition:
      'A managed service that runs backup plans for many AWS services, copies recovery points to other accounts and Regions, and runs scheduled restore tests.',
    aws: 'AWS Backup',
    gcp: 'Backup and DR Service',
    azure: 'Azure Backup',
  },
  {
    id: 'backup-vault',
    term: 'Backup vault',
    definition:
      'The AWS Backup container that holds recovery points. It has its own access policy and KMS key. A vault in a separate account survives the loss of the production account.',
  },
  {
    id: 'vault-lock',
    term: 'Vault Lock (compliance mode)',
    definition:
      'An AWS Backup setting that makes the retention of a vault immutable after a grace period. Nobody, also the root user, can delete the recovery points early.',
    gcp: 'Backup vault with enforced retention',
    azure: 'Immutable vault (locked)',
  },
  {
    id: 'restore-test',
    term: 'Restore test',
    definition:
      'A scheduled restore to a separate instance, with checks on the data, the time taken, and the app connection. It proves that a backup works and measures the real RTO.',
  },
  {
    id: 'restore-lazy-loading',
    term: 'Lazy loading (restore)',
    definition:
      'A restored EBS or RDS volume is usable at once, but each block loads from S3 on its first read. The first full reads of a table are much slower than normal.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd21-4-pitr',
    title: 'Point-in-time recovery for a bad DELETE',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'snap', kind: 'datastore', label: 'snapshot', sub: '00:00 daily', col: 0, row: 0 },
      { id: 'wal', kind: 'queue', label: 'WAL uploads', sub: 'every 5 min', col: 1, row: 0 },
      { id: 'bad', kind: 'note', label: 'bad DELETE', sub: '14:02:10', col: 2, row: 0 },
      { id: 'tgt', kind: 'note', label: 'restore target', sub: '14:02:09', col: 3, row: 0 },
      { id: 'prod', kind: 'datastore', label: 'orders-prod', sub: 'damaged data', col: 0, row: 1 },
      { id: 'new', kind: 'datastore', label: 'new instance', sub: 'new endpoint', col: 2, row: 1 },
    ],
    edges: [
      { id: 'b1', from: 'prod', to: 'snap', kind: 'async', label: 'daily' },
      { id: 'b2', from: 'prod', to: 'wal', kind: 'async', label: 'logs' },
      { id: 'r1', from: 'snap', to: 'new', kind: 'async', label: 'restore' },
      { id: 'r2', from: 'wal', to: 'new', kind: 'async', label: 'replay WAL' },
      { id: 'r3', from: 'tgt', to: 'new', kind: 'link', label: 'stop here' },
    ],
    steps: [
      {
        caption: 'RDS takes a daily snapshot in the backup window. The service keeps it in S3.',
        active: ['prod', 'snap', 'b1'],
        packet: 'b1',
      },
      {
        caption: 'RDS uploads the transaction logs about every 5 minutes. `LatestRestorableTime` follows the last upload.',
        active: ['prod', 'wal', 'b2'],
        packet: 'b2',
      },
      {
        caption: 'At 14:02:10 a `DELETE` with no `WHERE` clause commits. Multi-AZ replicates it to the standby at once.',
        active: ['bad', 'prod'],
        failed: ['prod'],
      },
      {
        caption: 'The restore makes a new instance from the 00:00 snapshot. Then it replays the WAL up to 14:02:09, one second before the damage.',
        active: ['snap', 'wal', 'new', 'tgt', 'r1', 'r2', 'r3'],
        packet: 'r2',
      },
    ],
  },
  {
    id: 'd21-4-restore-steps',
    title: 'Restore path and the key check',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'snap', kind: 'datastore', label: 'recovery point', sub: 'encrypted, CMK', col: 0, row: 0 },
      { id: 'new', kind: 'datastore', label: 'new instance', sub: 'new endpoint', col: 1, row: 0 },
      { id: 'app', kind: 'service', label: 'orders API', col: 2, row: 0 },
      { id: 'kms', kind: 'external', label: 'KMS key', sub: 'key policy', col: 1, row: 1 },
      { id: 'cfg', kind: 'note', label: 'endpoint config', sub: 'secret or DNS', col: 2, row: 1 },
    ],
    edges: [
      { id: 'e1', from: 'snap', to: 'new', kind: 'async', label: 'restore' },
      { id: 'e2', from: 'new', to: 'kms', kind: 'sync', label: 'CreateGrant' },
      { id: 'e3', from: 'app', to: 'new', kind: 'sync', label: 'SQL' },
      { id: 'e4', from: 'cfg', to: 'app', kind: 'link', label: 'new host' },
    ],
    steps: [
      {
        caption: 'The restore role starts a restore from the recovery point. RDS always makes a new instance with a new endpoint.',
        active: ['snap', 'new', 'e1'],
        packet: 'e1',
      },
      {
        caption: 'RDS needs a grant on the KMS key for the new volume. If the key policy does not allow the restore role, the restore fails with `KMSKeyNotAccessibleFault`.',
        active: ['new', 'kms', 'e2'],
        failed: ['e2'],
      },
      {
        caption: 'The instance is `available`, but its blocks load from S3 on first read. The first full reads are slow.',
        active: ['new'],
      },
      {
        caption: 'The team changes the endpoint in the secret or the DNS record. Only then does the API send traffic to the restored data.',
        active: ['cfg', 'app', 'new', 'e3', 'e4'],
        packet: 'e3',
      },
    ],
  },
  {
    id: 'd21-4-backup-accounts',
    title: 'Copies that survive an account or Region loss',
    cols: 3,
    rows: 2,
    groups: [
      { id: 'gp', label: 'prod acct, us-east-1', col: 0, row: 0, w: 1, h: 2 },
      { id: 'gb1', label: 'backup acct, us-east-1', col: 1, row: 0, w: 1, h: 2 },
      { id: 'gb2', label: 'backup acct, us-west-2', col: 2, row: 0, w: 1, h: 2 },
    ],
    nodes: [
      { id: 'db', kind: 'datastore', label: 'orders-prod', sub: 'PITR 7 days', col: 0, row: 0 },
      { id: 'pv', kind: 'datastore', label: 'prod vault', sub: 'recovery points', col: 0, row: 1 },
      { id: 'n1', kind: 'note', label: 'other admins', sub: 'no prod role', col: 1, row: 0 },
      { id: 'bv1', kind: 'datastore', label: 'backup vault', sub: 'Vault Lock', col: 1, row: 1 },
      { id: 'n2', kind: 'note', label: 'Region copy', sub: 'survives Region', col: 2, row: 0 },
      { id: 'bv2', kind: 'datastore', label: 'backup vault', sub: 'Vault Lock', col: 2, row: 1 },
    ],
    edges: [
      { id: 'c0', from: 'db', to: 'pv', kind: 'async', label: 'backup' },
      { id: 'c1', from: 'pv', to: 'bv1', kind: 'async', label: 'copy 6-hourly' },
      { id: 'c2', from: 'bv1', to: 'bv2', kind: 'async', label: 'copy daily' },
    ],
    steps: [
      {
        caption: 'The production account keeps PITR and recovery points for fast restores of logical damage.',
        active: ['db', 'pv', 'c0', 'gp'],
        packet: 'c0',
      },
      {
        caption: 'One identity in the production account deletes the database and its vault. Every copy in this account is gone.',
        active: ['db', 'pv'],
        failed: ['db', 'pv'],
      },
      {
        caption: 'The copy in the backup account survives. Other admins own it, and Vault Lock stops early deletion, also by the root user.',
        active: ['bv1', 'n1', 'c1', 'gb1'],
        packet: 'c1',
      },
      {
        caption: 'A second Region keeps a copy for a Region loss. The loss bound is the copy interval plus the copy time.',
        active: ['bv2', 'n2', 'c2', 'gb2'],
        packet: 'c2',
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '21.4',
  title: 'Backups, snapshots, and point-in-time recovery',
  minutes: 25,
  objectives: [
    'Calculate data loss for a backup schedule with WAL archiving, and identify an untested restore.',
    'Estimate the restore time of a 2 TB database from a snapshot and from point-in-time recovery.',
    'Write a backup spec with retention, copies in a separate account and Region, a restore test, and acceptance checks.',
  ],
  pretest: [
    {
      id: '21.4.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'An RDS for PostgreSQL database runs Multi-AZ. An engineer runs `DELETE FROM subscriptions;` with no `WHERE` clause. What does Multi-AZ do for this failure?',
      options: [
        {
          id: 'a',
          text: 'Nothing: the standby receives the `DELETE` too.',
          correct: true,
          why: 'Multi-AZ replicates every committed change synchronously. A wrong change is a valid change for the replication, so the standby has the same damage.',
        },
        {
          id: 'b',
          text: 'The team fails over to the standby, which still has the rows.',
          correct: false,
          why: 'The standby has the same storage state as the primary. There is no older copy on it.',
        },
        {
          id: 'c',
          text: 'RDS blocks the statement, because it has no `WHERE` clause.',
          correct: false,
          why: 'PostgreSQL runs any valid statement that the role has permission for. RDS adds no such check.',
        },
      ],
      explanation:
        'Replication protects against the loss of a copy. Only a backup protects against wrong data. Name the failure type before you name the protection.',
    },
    {
      id: '21.4.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'An RDS instance has automated backups with 7-day retention. Its storage fails at 10:47, and no standby exists. About how much data can a restore lose?',
      options: [
        {
          id: 'a',
          text: 'Up to about 5 minutes of writes.',
          correct: true,
          why: 'RDS uploads the transaction logs about every 5 minutes. The restore can reach `LatestRestorableTime`, and the writes after it are lost.',
        },
        {
          id: 'b',
          text: 'Up to 24 hours, back to the last daily snapshot.',
          correct: false,
          why: 'This is true for snapshots alone. The log uploads let the restore replay the WAL to within about 5 minutes.',
        },
        {
          id: 'c',
          text: 'Nothing, because the backup is continuous.',
          correct: false,
          why: 'The log upload is periodic, not per commit. The writes since the last upload exist only on the failed storage.',
        },
      ],
      explanation:
        'State the loss bound for each failure type. Storage loss with RDS automated backups: up to about 5 minutes.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'At 14:02 an engineer runs a `DELETE` with no `WHERE` clause on `subscriptions` in the 1.6 TB RDS for PostgreSQL database. The database has automated backups with 7-day retention. Nobody has ever done a restore.',
    },
    {
      kind: 'p',
      text: 'The first restore attempt fails with `KMSKeyNotAccessibleFault`. The runbook names a manual snapshot that no longer exists. The restore to 14:01 finally takes 3 h 40 min. You must find what made recovery slow, and write the backup spec that prevents it.',
    },
  ],
  segments: [
    {
      id: '21.4.s1',
      heading: 'Snapshot, automated backup, and PITR',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:db-snapshot|snapshot}} is a point-in-time copy of storage that the service keeps in S3. RDS {{term:automated-backup|automated backups}} take a daily snapshot in the backup window. They also upload the transaction logs (WAL) about every 5 minutes.',
        },
        {
          kind: 'p',
          text: '{{term:point-in-time-recovery|Point-in-time recovery}} restores the last snapshot before the target time. Then it replays the WAL to that second. It can reach up to {{term:latest-restorable-time|`LatestRestorableTime`}}, usually less than 5 minutes ago.',
        },
        { kind: 'diagram', diagramId: 'd21-4-pitr', caption: 'Step through a restore to one second before the bad DELETE.' },
        {
          kind: 'p',
          text: 'Two short terms come from lesson 26.9. {{term:rpo|RPO}} is the most data loss you accept, as time. {{term:rto|RTO}} is the most time you accept until the service works again.',
        },
      ],
    },
    {
      id: '21.4.s2',
      heading: 'Loss per failure type',
      blocks: [
        {
          kind: 'p',
          text: 'Each failure type needs a different protection. {{term:logical-damage|Logical damage}}, such as a bad `DELETE`, replicates at once, so Multi-AZ does not help. A Region or account loss takes every copy in that Region or account.',
        },
        {
          kind: 'table',
          head: ['Failure type', 'What protects', 'Loss bound'],
          rows: [
            ['Storage or instance loss', 'Multi-AZ; else PITR', 'None with Multi-AZ; up to about 5 min with PITR; up to 24 h with daily snapshots only'],
            ['Logical damage (bad `DELETE`, bad deploy)', 'PITR to just before the event', 'The valid writes after the target time, unless you replay them'],
            ['Instance deleted with its backups', 'Final snapshot, retained backups, copies in another account', 'Back to the last copy that still exists'],
            ['Region loss', 'Copy in a second Region', 'Copy interval plus copy time'],
            ['Account compromise', 'Copy in a separate account with Vault Lock', 'Copy interval plus copy time'],
          ],
        },
        {
          kind: 'ask',
          question: 'You restore to 14:01:59 after a bad `DELETE` at 14:02:10. The restored copy goes live at 17:45. What happens to the orders written between 14:02 and 17:45?',
          answer:
            'They are only on the damaged database. If you switch to the restored copy, they are lost. The safer path is often to copy the deleted rows from the restored copy back into production. Then the valid writes stay.',
        },
      ],
    },
    {
      id: '21.4.s3',
      heading: 'Restore time is the real RTO',
      blocks: [
        {
          kind: 'p',
          text: 'An RDS restore always makes a new instance with a new endpoint. The service config or a DNS record must change before traffic reaches it. A restored volume uses {{term:restore-lazy-loading|lazy loading}}: each block loads from S3 on its first read.',
        },
        {
          kind: 'p',
          text: 'PITR adds WAL replay time, which grows with the write volume since the snapshot. Copying selected rows back to production adds more time. Measure each part in a test, because the sum is your real RTO.',
        },
        { kind: 'diagram', diagramId: 'd21-4-restore-steps', caption: 'Step through the restore path and the KMS key check.' },
        {
          kind: 'ask',
          question: 'Why did the first restore attempt in the scenario fail with `KMSKeyNotAccessibleFault`?',
          answer:
            'The database is encrypted with a customer managed key. The on-call engineer used a role that the key policy did not allow, so RDS could not create a grant for the new volume. Nobody saw it before, because nobody had run a restore with that role.',
        },
      ],
    },
    {
      id: '21.4.s4',
      heading: 'Copies that survive the bad day',
      blocks: [
        {
          kind: 'p',
          text: 'When you delete an instance, RDS deletes its automated backups too, unless you keep them. Manual snapshots and {{term:aws-backup|AWS Backup}} recovery points stay until someone deletes them. Set `deletion_protection`, a {{term:final-snapshot|final snapshot}}, and retained automated backups.',
        },
        {
          kind: 'p',
          text: 'Copy the backups to a {{term:backup-vault|backup vault}} in a separate account and a second Region. {{term:vault-lock|Vault Lock}} in compliance mode makes the retention immutable. You cannot share a snapshot that uses the AWS managed key `aws/rds` with another account, so use a customer managed key (lesson 21.5).',
        },
        { kind: 'diagram', diagramId: 'd21-4-backup-accounts', caption: 'Step through an account loss and a Region loss.' },
        {
          kind: 'notice',
          level: 'warning',
          text: 'If one identity can delete the database and every backup of it, one leaked credential or one bad script deletes all your data. Keep the backup copies in an account that production roles cannot change.',
        },
      ],
    },
    {
      id: '21.4.s5',
      heading: 'A backup with no restore test is not proven',
      blocks: [
        {
          kind: 'p',
          text: 'Run a {{term:restore-test|restore test}} on a schedule. AWS Backup restore testing can start the restore and delete the copy after the checks. Use the same role and key path that an incident would use.',
        },
        {
          kind: 'list',
          ordered: true,
          items: [
            'Restore the latest recovery point to an isolated instance, with the incident restore role.',
            'Check the data: row counts or checksums of key tables, and the newest row time against the RPO.',
            'Connect with the app user and run a read query and a test write.',
            'Record the time of each part: restore, WAL replay, warm-up, and config change.',
            'Delete the copy, and alert if any check fails.',
          ],
        },
        {
          kind: 'ask',
          question: 'A restore test checks only that the instance status is `available`. Which failures can it miss?',
          answer:
            'It misses an empty or old data set, a wrong recovery point, a missing table, and broken app credentials. It also does not measure the warm-up time, so the recorded RTO is too short.',
        },
      ],
    },
  ],
  worked: {
    title: 'Compare three backup schedules for a 2 TB database',
    problem: [
      {
        kind: 'p',
        text: 'A 2 TB orders database writes 50 GB of WAL per day. Compare three schedules. (A) A nightly `pg_dump` to S3. (B) RDS automated backups with 7-day retention. (C) Schedule B, plus a snapshot copy to a backup account in a second Region every 6 hours.',
      },
      {
        kind: 'p',
        text: 'The requirement: storage loss at most 15 minutes of data, and Region loss at most 24 hours.',
      },
    ],
    steps: [
      {
        text: 'List the failure types: storage loss, logical damage, and Region or account loss.',
        fade: 0,
      },
      {
        text: 'A: storage loss loses up to 24 hours. Logical damage restores only to the last dump, and a 2 TB `pg_restore` takes many hours.',
        fade: 0,
      },
      {
        text: 'B: storage loss loses up to about 5 minutes. Logical damage restores to any second in the last 7 days. A Region or account loss loses everything.',
        fade: 1,
      },
      {
        text: 'C: same as B inside the Region. A Region or account loss loses up to 6 hours plus the copy time.',
        fade: 0,
      },
      {
        text: 'Restore time for B: the snapshot restore, plus the replay of up to 50 GB of WAL, plus a warm-up read of the hot tables. Use the numbers measured in the last test.',
        fade: 1,
      },
      {
        text: 'Only C meets both limits: about 5 minutes for storage loss, and about 6–7 hours for a Region loss.',
        fade: 2,
      },
      {
        text: 'Acceptance checks for the restore test: the newest row is within 5 minutes of the target time, and the row counts match. The total restore time is under the RTO.',
        fade: 2,
      },
    ],
    result:
      'Schedule C meets the requirement. The spec states the loss bound per failure type, and the restore test proves the restore time with numbers.',
  },
  failureModes: [
    {
      title: 'A restore blocked by key access',
      symptom: 'During an incident, the restore or the cross-account copy fails before it starts.',
      signals:
        'The API returns `KMSKeyNotAccessibleFault`. CloudTrail shows `kms:CreateGrant` denied for the restore role, or for the backup account.',
      fix: 'Allow the restore role and the backup account in the key policy. Run the restore test with that role, so the gap shows before an incident.',
    },
    {
      title: 'Backups deleted with the database',
      symptom: 'After an instance delete, no snapshot or PITR window is left.',
      signals:
        'CloudTrail `DeleteDBInstance` with `skipFinalSnapshot: true` and `deleteAutomatedBackups: true`. `describe-db-snapshots` returns nothing for the instance.',
      fix: 'Turn on deletion protection, final snapshots, and retained automated backups. Copy to a backup account with Vault Lock.',
    },
    {
      title: 'Slow first queries after a restore',
      symptom: 'The restored database is `available`, but the API times out for an hour after the switch.',
      signals: 'Read latency is about 10 times normal, with high `ReadIOPS` and `ReadLatency`, while blocks load from S3.',
      fix: 'Read the hot tables, for example with `pg_prewarm`, before you move traffic. Count this time in the RTO.',
    },
  ],
  drill: {
    id: '21.4.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'c'],
    prompt:
      'An agent wrote the backup set-up for `orders-prod` in account 111122223333. The requirement: survive a deleted instance, a Region loss, and a compromised production account. Review it. Mark each line that breaks the requirement.',
    artifact: {
      title: 'orders-db/backup.tf and docs/recovery.md (agent output)',
      language: 'hcl',
      lines: [
        'resource "aws_db_instance" "orders" {',
        '  identifier              = "orders-prod"',
        '  engine                  = "postgres"',
        '  engine_version          = "16.4"',
        '  instance_class          = "db.r7g.2xlarge"',
        '  allocated_storage       = 1600',
        '  multi_az                = true',
        '  storage_encrypted       = true # default key aws/rds',
        '  backup_retention_period = 7',
        '  backup_window           = "03:00-03:30"',
        '  copy_tags_to_snapshot   = true',
        '  deletion_protection     = false # so CI can recreate it',
        '  skip_final_snapshot     = true',
        '}',
        '',
        'resource "aws_backup_plan" "orders" {',
        '  name = "orders-daily"',
        '  rule {',
        '    rule_name         = "daily"',
        '    target_vault_name = aws_backup_vault.prod.name',
        '    schedule          = "cron(0 4 * * ? *)"',
        '    lifecycle { delete_after = 35 }',
        '    copy_action {',
        '      destination_vault_arn = "arn:aws:backup:us-west-2:111122223333:backup-vault:orders-dr"',
        '      lifecycle { delete_after = 35 }',
        '    }',
        '  }',
        '}',
        '',
        '# ---- docs/recovery.md ----',
        '- RPO: 5 minutes for every failure, through PITR and the us-west-2 copy.',
        '- RTO: 30 minutes.',
        '- Restore testing: not needed; AWS manages and tests RDS backups.',
        '- Access: the CI role `ci-deployer` (rds:*, backup:*) manages the database and both vaults.',
      ],
    },
    defects: [
      {
        lines: [12, 13, 34],
        title: 'One identity can delete the database and all its backups',
        why: 'Deletion protection is off and the final snapshot is skipped. `delete_automated_backups` defaults to true, so a delete also removes PITR. The same CI role has `backup:*` on both vaults, so one leaked credential or bad pipeline run deletes every copy.',
        fix: 'Set `deletion_protection = true`, `skip_final_snapshot = false`, and `delete_automated_backups = false`. Remove backup delete rights from the CI role. Keep copies in a separate account with Vault Lock.',
      },
      {
        lines: [8, 24, 31],
        title: 'The second copy is in the same account, daily, with an AWS managed key',
        why: 'The copy goes to us-west-2 in the same account, once a day. A Region loss can lose up to about 24 hours, not 5 minutes, and an account compromise loses everything. A copy to another account cannot work, because the `aws/rds` key cannot be shared.',
        fix: 'Encrypt with a customer managed key that the backup account can use. Copy to a vault in a separate backup account, every 6 hours, and then to a second Region. State the loss bound per failure type.',
      },
      {
        lines: [32, 33],
        title: 'No restore test, so the RTO is a guess',
        why: 'AWS runs the backup, but it does not test that your restore works with your roles and keys. For 1.6 TB, a PITR restore with replay and warm-up takes hours, not 30 minutes.',
        fix: 'Add an AWS Backup restore testing plan with the incident restore role, data checks, and a recorded time. Set the RTO from the measured time.',
      },
    ],
    decoys: [
      {
        lines: [10],
        why: 'A 30-minute backup window at 03:00 UTC in a low-traffic hour is correct. On Multi-AZ, RDS takes the backup from the standby.',
      },
      {
        lines: [11],
        why: '`copy_tags_to_snapshot = true` is correct. It keeps cost and owner tags on the snapshots.',
      },
    ],
    explanation:
      'The defects interact. Weak deletion settings plus one powerful role mean one action deletes everything. The same-account copy looks like a second line of defense, but it fails for the exact failures in the requirement. With no restore test, nobody finds these gaps before an incident.',
  },
  retrieval: [
    {
      id: '21.4.r1',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d', 'a'],
      prompt:
        'An RDS instance with no standby loses its storage at 10:47:00. Its `LatestRestorableTime` was 10:43:00. The service acknowledged 30 orders per second, all the time. How many acknowledged orders does a point-in-time restore lose?',
      unit: 'orders',
      answer: 7200,
      tolerance: { kind: 'abs', value: 600 },
      steps: [
        'The restore can reach 10:43:00. The orders after it exist only on the lost storage.',
        'Lost time: 10:47:00 − 10:43:00 = 4 minutes = 240 seconds.',
        'Lost orders: 240 s × 30 orders per second = 7,200 orders.',
      ],
      explanation:
        'Loss = time since the last log upload × write rate. With RDS log uploads about every 5 minutes, plan for up to about 9,000 orders at this rate. Multi-AZ would lose none for a storage failure.',
    },
    {
      id: '21.4.r2',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'Estimate the RTO in minutes for a point-in-time restore of a 2 TB database to 14:00. The last restore test measured 25 min until the new instance is `available`, and WAL replay at 25 MB/s. Warm-up of the hot tables took 35 min. The endpoint change and checks took 10 min. The snapshot was at 00:00, and the database writes 50 GB of WAL per day, evenly.',
      unit: 'minutes',
      answer: 89,
      tolerance: { kind: 'ratio', factor: 2 },
      steps: [
        'WAL to replay: 14 h of 24 h × 50 GB ≈ 29 GB ≈ 29,000 MB.',
        'Replay time: 29,000 MB ÷ 25 MB/s ≈ 1,160 s ≈ 19 min.',
        'Total: 25 + 19 + 35 + 10 ≈ 89 minutes.',
      ],
      explanation:
        'The restore time is the sum of measured parts, and WAL replay grows with the time since the snapshot. Without a test, these numbers are guesses. Check them against your 03.8 reference card values for disk and network rates.',
    },
    {
      id: '21.4.r3',
      type: 'written',
      exercise: 'spec',
      proofs: ['c'],
      prompt:
        'Write the backup and restore-test spec for the `orders` database (RDS for PostgreSQL, 1.6 TB, 30 writes per second). Include retention, RPO per failure type, copy targets, the key, who can delete, the restore-test schedule, and three acceptance checks.',
      modelAnswer: [
        'Retention: PITR 14 days in production. Daily recovery points kept 35 days, monthly kept 1 year, in a backup account vault with Vault Lock in compliance mode.',
        'RPO: 0 for storage or instance loss (Multi-AZ). Logical damage: restore to the second before the event. Region or account loss: at most 6 h 30 min.',
        'Copies: every 6 hours to a backup account vault in us-east-1 and to a backup account vault in us-west-2. Encryption: a customer managed key whose policy allows the restore role and the backup account.',
        'Delete rights: no production role can delete recovery points in the backup account. `deletion_protection`, final snapshot, and retained automated backups are on.',
        'Restore test: weekly, with AWS Backup restore testing and the incident restore role, into an isolated subnet.',
        'Acceptance: the newest `orders.created_at` is within 5 min of the target. Row counts of 5 key tables match the source within 0.1%. The app user connects and writes. The total time is under the 2-hour RTO.',
      ],
      rubric: [
        { id: 'a', text: 'States the loss bound separately for storage loss, logical damage, and Region or account loss.' },
        { id: 'b', text: 'Puts copies in a separate account and a second Region, with an interval that matches the RPO.' },
        { id: 'c', text: 'Uses a customer managed key that the restore role and the backup account can use.' },
        { id: 'd', text: 'Removes delete rights on the backups from production identities, with immutable retention.' },
        { id: 'e', text: 'Schedules a restore test with the incident restore role.' },
        { id: 'f', text: 'Gives at least three measurable acceptance checks: data freshness, data counts, app connection, or time.' },
      ],
      passCount: 4,
      explanation:
        'A backup spec is testable only when each failure type has a number, and each number has a check. The restore test turns the RTO from a hope into a measurement.',
    },
    {
      id: '21.4.r4',
      type: 'order',
      exercise: 'order',
      proofs: ['e'],
      prompt: 'Put the steps of a scheduled restore test in order.',
      items: [
        { id: 'a', text: 'Start the clock, and start a restore of the latest recovery point with the incident restore role.' },
        { id: 'b', text: 'Wait until the restored instance in the isolated subnet is `available`.' },
        { id: 'c', text: 'Connect with the app user. Check the newest row time and the row counts of the key tables.' },
        { id: 'd', text: 'Stop the clock as soon as the last check passes, and compare the total time with the RTO.' },
        { id: 'e', text: 'Delete the restored copy.' },
      ],
      explanation:
        'The test follows the incident path: restore, prove that the app can use the data, measure, and clean up. Each step needs the result of the step before it. Alert on any failed check.',
    },
    {
      id: '21.4.r5',
      type: 'choice',
      exercise: 'recall',
      multiple: true,
      proofs: ['a'],
      prompt:
        'A script runs `aws rds delete-db-instance --skip-final-snapshot --delete-automated-backups` on `orders-prod`. Which copies still exist afterwards? Select all that apply.',
      options: [
        {
          id: 'a',
          text: 'Manual snapshots that the team made before.',
          correct: true,
          why: 'Manual snapshots stay until someone deletes them on purpose. They do not depend on the instance.',
        },
        {
          id: 'b',
          text: 'AWS Backup recovery points in a vault.',
          correct: true,
          why: 'AWS Backup manages its recovery points in the vault. They stay until their lifecycle ends or someone with vault rights deletes them.',
        },
        {
          id: 'c',
          text: 'The automated backups and the PITR window.',
          correct: false,
          why: '`--delete-automated-backups` removes them with the instance. Without that flag, RDS keeps them for the retention period.',
        },
        {
          id: 'd',
          text: 'A final snapshot.',
          correct: false,
          why: '`--skip-final-snapshot` tells RDS not to make one.',
        },
      ],
      explanation:
        'The flags of one delete call decide what survives. Deletion protection blocks the call, and a separate backup account protects against a caller that can turn deletion protection off.',
    },
    {
      id: '21.4.r6',
      type: 'defect',
      exercise: 'review',
      proofs: ['b', 'e'],
      prompt:
        'An agent wrote the weekly restore-test runbook. Review it. Mark each line that lets the test pass while a real restore would fail or be slower.',
      artifact: {
        title: 'runbooks/orders-restore-test.md (agent output)',
        language: 'markdown',
        lines: [
          '# Weekly restore test: orders-prod',
          'Schedule: Sundays 02:00 UTC (AWS Backup restore testing plan)',
          'Source: latest recovery point in vault orders-dr (backup account, us-west-2)',
          'Restore role: arn:aws:iam::444455556666:role/OrganizationAccountAccessRole',
          'Target: db.r7g.2xlarge in an isolated subnet, no app traffic',
          'Checks:',
          '  - the restore job status is COMPLETED',
          '  - the DB instance status is available',
          'Record: the time from job start to COMPLETED',
          'Cleanup: delete the restored instance after the checks',
        ],
      },
      defects: [
        {
          lines: [4],
          title: 'The test uses an admin role, not the incident restore role',
          why: 'The organization admin role has wide rights, so key-policy and permission gaps of the real restore role stay hidden. The scenario `KMSKeyNotAccessibleFault` would not show in this test.',
          fix: 'Run the test with the exact role and key path that the on-call engineer uses in an incident.',
        },
        {
          lines: [7, 8, 9],
          title: 'The checks prove that an instance exists, not that the data and the RTO are right',
          why: 'An old or empty data set passes these checks. The recorded time stops when the job completes. It leaves out the data checks, the warm-up, and the endpoint change, so the RTO looks shorter than it is.',
          fix: 'Add data checks (newest row time, row counts), an app connection check, and a time record for each part up to the first app query.',
        },
      ],
      decoys: [
        {
          lines: [3],
          why: 'Testing the copy in the backup account and the second Region is correct. It proves the path for the worst failure type.',
        },
        {
          lines: [5, 10],
          why: 'An isolated subnet with no app traffic, and cleanup after the checks, are correct. They keep the test from touching production and limit its cost.',
        },
      ],
      explanation:
        'A restore test is only as good as its role and its checks. Use the incident path, check the data, and measure the time to the first app query.',
    },
  ],
  checklist: [
    'The design states the data loss for storage loss, logical damage, and Region or account loss.',
    'No single identity can delete both the database and all its backups.',
    'Copies are in a separate account, with immutable retention.',
    'The backup uses a key that the restore role and the backup account can use.',
    'A scheduled restore test exists, with a measured time and data checks.',
  ],
  glossary: [
    'db-snapshot',
    'automated-backup',
    'point-in-time-recovery',
    'latest-restorable-time',
    'rpo',
    'rto',
    'logical-damage',
    'final-snapshot',
    'aws-backup',
    'backup-vault',
    'vault-lock',
    'restore-test',
    'restore-lazy-loading',
  ],
};
