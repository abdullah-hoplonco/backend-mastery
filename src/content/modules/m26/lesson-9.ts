import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'disaster-recovery',
    term: 'Disaster recovery (DR)',
    definition:
      'The plan and the resources that bring a service back in another location after a Region-wide failure or data destruction. It states an RPO, an RTO, a strategy, and a test.',
    aws: 'AWS Elastic Disaster Recovery, AWS Backup, Aurora Global Database',
    gcp: 'Backup and DR Service, cross-Region replicas',
    azure: 'Azure Site Recovery, Azure Backup, failover groups',
  },
  {
    id: 'backup-and-restore',
    term: 'Backup and restore (DR strategy)',
    definition:
      'A DR strategy that keeps only backups in the DR Region and builds everything after the disaster. RPO is minutes to hours, RTO is hours, and the cost is the lowest.',
  },
  {
    id: 'pilot-light',
    term: 'Pilot light',
    definition:
      'A DR strategy that replicates the data to the DR Region and keeps compute off or very small. RTO is tens of minutes. Planning cost: about 10–20% of the primary.',
  },
  {
    id: 'warm-standby',
    term: 'Warm standby',
    definition:
      'A DR strategy that runs a smaller full copy of the stack in the DR Region. It scales up at failover. RTO is minutes. Planning cost: about 40–60% of the primary.',
  },
  {
    id: 'multi-site-active-active',
    term: 'Multi-site active/active',
    definition:
      'A DR strategy in which two or more Regions serve traffic at the same time. RTO is near zero, the cost is about 100% of the primary or more, and the design must handle write conflicts.',
  },
  {
    id: 'dr-region',
    term: 'DR Region',
    definition:
      'The Region that holds the copies and takes over the service after a disaster in the primary Region. It must not depend on the primary Region to start.',
  },
  {
    id: 'aurora-global-database',
    term: 'Aurora Global Database',
    definition:
      'An Aurora feature that copies the cluster storage to secondary Regions asynchronously, with a typical lag under 1 s. A secondary can be promoted in about a minute or two.',
    aws: 'Aurora Global Database',
    gcp: 'Cloud SQL cross-Region replica (asynchronous)',
    azure: 'Azure SQL active geo-replication or failover group',
  },
  {
    id: 'switchover',
    term: 'Switchover (global database)',
    definition:
      'A planned change of the primary Region. The service waits until the secondary has every write, so no data is lost. Use it for tests and planned moves.',
  },
  {
    id: 'unplanned-failover',
    term: 'Unplanned failover (`--allow-data-loss`)',
    definition:
      'Promotion of a secondary when the primary Region is down. In Aurora Global Database, the command needs `--allow-data-loss`, because writes inside the lag window are lost.',
  },
  {
    id: 'managed-rpo',
    term: 'Managed RPO (`rds.global_db_rpo`)',
    definition:
      'An Aurora PostgreSQL global database parameter, 20 s minimum. When every secondary lags more than the value, the primary blocks commits, which bounds the data loss.',
  },
  {
    id: 'multi-region-strong-consistency',
    term: 'Multi-Region strong consistency',
    definition:
      'A database mode that commits each write in more than one Region before it acknowledges it, so RPO is zero. Each write pays the cross-Region round trip.',
    aws: 'DynamoDB global tables with multi-Region strong consistency (three Regions)',
    gcp: 'Spanner multi-Region configurations',
    azure: 'Cosmos DB with strong consistency',
  },
  {
    id: 'cross-account-backup-copy',
    term: 'Cross-account backup copy',
    definition:
      'A copy of each recovery point in a separate backup account, so that a leaked credential of the production account cannot delete it.',
  },
  {
    id: 'logically-air-gapped-vault',
    term: 'Logically air-gapped vault',
    definition:
      'An AWS Backup vault type with locked retention that stores recovery points in a service-owned account. You can share it with a recovery account for a restore.',
  },
  {
    id: 'dr-test',
    term: 'DR test',
    definition:
      'A scheduled failover or restore in the DR Region. It measures the real RTO and the real data loss, and finds missing resources before a real disaster.',
  },
  {
    id: 'arc-routing-control',
    term: 'ARC routing control',
    definition:
      'An on/off switch in Amazon Application Recovery Controller that sets Route 53 health-check answers. Its API runs on five Regional endpoints, so it works when one Region fails.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd26-9-rpo-rto',
    title: 'RPO and RTO on one time line',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'copy', kind: 'note', label: 'last good copy', col: 0, row: 0 },
      { id: 'fail', kind: 'note', label: 'failure', col: 1, row: 0 },
      { id: 'decide', kind: 'note', label: 'detect + decide', col: 2, row: 0 },
      { id: 'back', kind: 'note', label: 'service back', col: 3, row: 0 },
      { id: 'rpo', kind: 'note', label: 'RPO: data lost', col: 0, row: 1 },
      { id: 'rto', kind: 'note', label: 'RTO: time down', col: 2, row: 1 },
    ],
    edges: [
      { id: 't1', from: 'copy', to: 'fail', kind: 'link', label: 'RPO' },
      { id: 't2', from: 'fail', to: 'decide', kind: 'link', label: 'RTO starts' },
      { id: 't3', from: 'decide', to: 'back', kind: 'link', label: 'promote, move' },
      { id: 't4', from: 'copy', to: 'rpo', kind: 'link' },
      { id: 't5', from: 'decide', to: 'rto', kind: 'link' },
    ],
    steps: [
      {
        caption: 'The RPO is the time between the last good copy and the failure. The copy method sets it: a daily snapshot, log upload every 5 minutes, or replication lag.',
        active: ['copy', 'fail', 't1', 'rpo', 't4'],
      },
      {
        caption: 'The RTO starts at the failure. Detection and the human decision to fail over a Region are often the largest parts.',
        active: ['fail', 'decide', 't2'],
      },
      {
        caption: 'Then promote or restore the data, start and scale compute, change the config and traffic, warm up, and verify.',
        active: ['decide', 'back', 't3', 'rto', 't5'],
      },
    ],
  },
  {
    id: 'd26-9-async-rpo',
    title: 'Asynchronous replication loses the lag window',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'app', kind: 'service', label: 'ledger-api', sub: 'us-east-1', col: 0, row: 0 },
      { id: 'pri', kind: 'datastore', label: 'Aurora primary', sub: 'us-east-1', col: 1, row: 0 },
      { id: 'sec', kind: 'datastore', label: 'Aurora secondary', sub: 'us-west-2', col: 2, row: 0 },
      { id: 'lost', kind: 'note', label: 'lag window lost', col: 2, row: 1 },
    ],
    edges: [
      { id: 'a1', from: 'app', to: 'pri', kind: 'sync', label: 'COMMIT' },
      { id: 'a2', from: 'pri', to: 'app', kind: 'reply', label: 'ack', labelSide: 'b' },
      { id: 'a3', from: 'pri', to: 'sec', kind: 'async', label: 'lag ≤ 1 s' },
      { id: 'a4', from: 'sec', to: 'lost', kind: 'link' },
    ],
    steps: [
      {
        caption: 'The app commits a ledger entry in us-east-1.',
        active: ['app', 'pri', 'a1'],
        packet: 'a1',
      },
      {
        caption: 'The primary acknowledges the commit before the secondary has it. The client now believes that the write is safe.',
        active: ['pri', 'app', 'a2'],
        packet: 'a2',
      },
      {
        caption: 'The storage copy reaches us-west-2 later, typically within 1 s.',
        active: ['pri', 'sec', 'a3'],
        packet: 'a3',
      },
      {
        caption: 'us-east-1 fails. Every acknowledged write that had not crossed yet is lost at the unplanned failover. RPO is the lag, not zero.',
        active: ['sec', 'lost', 'a4'],
        failed: ['pri', 'a3'],
      },
    ],
  },
  {
    id: 'd26-9-dr-isolation',
    title: 'Backup copies out of reach of production credentials',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'role', kind: 'client', label: 'CI deploy role', sub: 'prod account', col: 0, row: 0 },
      { id: 'db', kind: 'datastore', label: 'Aurora', sub: 'us-east-1', col: 1, row: 0 },
      { id: 'vp', kind: 'datastore', label: 'Backup vault', sub: 'prod account', col: 1, row: 1 },
      { id: 'vb', kind: 'datastore', label: 'Locked vault', sub: 'backup account', col: 3, row: 1 },
    ],
    edges: [
      { id: 'i1', from: 'role', to: 'db', kind: 'sync', label: 'deploy' },
      { id: 'i2', from: 'db', to: 'vp', kind: 'async', label: 'backup' },
      { id: 'i3', from: 'vp', to: 'vb', kind: 'async', label: 'copy' },
      { id: 'i4', from: 'role', to: 'vb', kind: 'sync', label: 'delete?' },
    ],
    groups: [
      { id: 'gp', label: 'prod account, us-east-1', col: 0, row: 0, w: 2, h: 2 },
      { id: 'gb', label: 'backup account, us-west-2', col: 3, row: 0, w: 1, h: 2 },
    ],
    steps: [
      {
        caption: 'AWS Backup copies each recovery point from the production vault to a vault in a separate backup account and Region.',
        active: ['db', 'vp', 'vb', 'i2', 'i3'],
        packet: 'i3',
      },
      {
        caption: 'The backup vault has Vault Lock in compliance mode. Nobody can shorten the retention or delete a recovery point early.',
        active: ['vb', 'gb'],
      },
      {
        caption: 'A leaked deploy credential tries to delete the copies. It has no permission in the backup account, and the lock blocks deletes anyway.',
        active: ['role', 'i4', 'vb'],
        failed: ['i4'],
        packet: 'i4',
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '26.9',
  title: 'Disaster recovery: RPO, RTO, strategies',
  minutes: 25,
  objectives: [
    'Select a DR strategy for an RPO, RTO, and budget, and reject an RPO-zero claim that uses asynchronous replication.',
    'Estimate the RTO of a DR plan from its steps: detect, decide, promote or restore, reconfigure, and verify.',
    'Find a DR copy that the same failure or the same credential can destroy.',
  ],
  pretest: [
    {
      id: '26.9.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A design note claims RPO 0. The reason given: the database replicates every committed write to a second Region, with a typical lag under 1 s. The replication is asynchronous. Is the RPO claim correct?',
      options: [
        {
          id: 'a',
          text: 'No. The primary acknowledges writes before the copy has them, so a Region failure loses the writes in the lag window.',
          correct: true,
          why: 'Asynchronous means that the acknowledgment does not wait for the remote copy. The RPO is the lag at the moment of failure, which can be more than 1 s under load.',
        },
        {
          id: 'b',
          text: 'Yes. A lag under 1 s is the same as zero for a business.',
          correct: false,
          why: 'For a ledger, 1 s at 750 writes/s is 750 acknowledged entries. "Typical" also means that the lag can be higher.',
        },
        {
          id: 'c',
          text: 'Yes, if the failover is planned.',
          correct: false,
          why: 'A planned switchover waits for the copy and loses nothing. A disaster is not planned, so the claim must hold for an unplanned failover.',
        },
        {
          id: 'd',
          text: 'No, because replication never copies committed writes.',
          correct: false,
          why: 'Replication copies every committed write. The problem is when, not if.',
        },
      ],
      explanation: 'RPO zero needs a synchronous commit in a second location. Every asynchronous copy has an RPO equal to its lag at failure.',
    },
    {
      id: '26.9.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'At 14:00, a faulty migration deletes half of the `ledger_entries` rows in the primary Region. The table replicates to a DR Region with a lag of 1 s. What do you have in the DR Region at 14:01?',
      options: [
        {
          id: 'a',
          text: 'The same damage. Replication copied the delete within about a second.',
          correct: true,
          why: 'Replication copies every change, good or bad. It protects against a Region failure, not against logical damage.',
        },
        {
          id: 'b',
          text: 'A good copy of the table from before 14:00.',
          correct: false,
          why: 'This is what a backup gives. A replica follows the primary, including its mistakes.',
        },
        {
          id: 'c',
          text: 'A copy that rejected the delete because it was too large.',
          correct: false,
          why: 'Replication does not judge changes. It applies what the primary committed.',
        },
        {
          id: 'd',
          text: 'Nothing, because replication stops on a large delete.',
          correct: false,
          why: 'Replication continues. A large delete only adds some lag.',
        },
      ],
      explanation: 'Replication is not a backup. Logical damage needs point-in-time recovery or a backup from before the damage.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: '`ledger-api` runs on Aurora PostgreSQL (2 TB) in us-east-1. The primary stack costs $20,000 per month. An agent design note says: "Warm standby in us-west-2 with Aurora Global Database. RPO 0, RTO 5 minutes. DR cost $3,000 per month."',
    },
    {
      kind: 'p',
      text: 'The business needs RPO ≤ 1 minute, RTO ≤ 1 hour, and a DR budget ≤ $5,000 per month. Backups are copied to a vault in us-west-2 in the same account. The CI deploy role has `backup:*`. You must select the strategy and decide which claims to reject.',
    },
  ],
  segments: [
    {
      id: '26.9.s1',
      heading: 'RPO and RTO as numbers',
      blocks: [
        {
          kind: 'p',
          text: 'The {{term:rpo}} is the most data that you accept to lose, as time. The {{term:rto}} is the most time that you accept until the service is back. Lesson 21.4 used both terms in a short version.',
        },
        { kind: 'diagram', diagramId: 'd26-9-rpo-rto', caption: 'Step through the parts of RPO and RTO.' },
        {
          kind: 'list',
          items: [
            'A daily snapshot can lose up to 24 hours.',
            '{{term:point-in-time-recovery|Point-in-time recovery}} restores a snapshot, then replays the log to a target second. With log upload about every 5 minutes, it can lose about 5 minutes.',
            'Asynchronous replication loses the lag at the moment of failure.',
          ],
        },
        {
          kind: 'p',
          text: 'The RTO is the sum of detect, decide, promote or restore, reconfigure, warm up, and verify. The human decision to fail over a Region is often the largest step, because a failback is expensive.',
        },
      ],
    },
    {
      id: '26.9.s2',
      heading: 'Four strategies',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:disaster-recovery}} strategy decides what already runs in the {{term:dr-region}} before the disaster. More running parts give a lower RTO and a higher cost.',
        },
        {
          kind: 'table',
          head: ['Strategy', 'RPO', 'RTO', 'Planning cost (share of primary)', 'Runs in the DR Region'],
          rows: [
            ['{{term:backup-and-restore|Backup and restore}}', 'Minutes to hours', 'Hours', 'Lowest: storage only', 'Backups only'],
            ['{{term:pilot-light|Pilot light}}', 'Seconds (replication)', 'Tens of minutes', 'About 10–20%', 'Replicated data, compute off or tiny'],
            ['{{term:warm-standby|Warm standby}}', 'Seconds (replication)', 'Minutes', 'About 40–60%', 'A smaller full stack'],
            ['{{term:multi-site-active-active|Multi-site active/active}}', 'Seconds, or zero with sync', 'Near zero', 'About 100% or more', 'A full stack that serves traffic'],
          ],
        },
        {
          kind: 'notice',
          level: 'note',
          text: 'The cost shares are planning assumptions for a first estimate, not prices. Check the current AWS price pages for the real numbers before you commit a budget.',
        },
        {
          kind: 'ask',
          question: 'Why does active/active need extra design work that the other strategies do not need?',
          answer:
            'Both Regions accept writes at the same time. Two writes to the same record in two Regions can conflict, so the design needs a home Region per record or a conflict rule (19.1). The other strategies have one writer at a time.',
        },
      ],
    },
    {
      id: '26.9.s3',
      heading: 'Asynchronous replication cannot give RPO zero',
      blocks: [
        {
          kind: 'p',
          text: 'The primary acknowledges the write before the remote copy has it (19.8). {{term:aurora-global-database|Aurora Global Database}} has a typical lag under 1 s. A {{term:switchover}} is planned and loses no data. An {{term:unplanned-failover}} needs `--allow-data-loss`, which states the risk.',
        },
        { kind: 'diagram', diagramId: 'd26-9-async-rpo', caption: 'Step through a commit and a Region failure.' },
        {
          kind: 'p',
          text: 'Aurora PostgreSQL {{term:managed-rpo}} (`rds.global_db_rpo`, 20 s minimum) bounds the loss by blocking commits when the lag is too high. RPO zero needs a synchronous commit in a second location, which is {{term:multi-region-strong-consistency}}.',
        },
        {
          kind: 'p',
          text: 'A synchronous commit adds the cross-Region round trip to each write: about 60–70 ms between us-east-1 and us-west-2. Examples are DynamoDB global tables with multi-Region strong consistency (three Regions) and Spanner multi-Region configurations.',
        },
      ],
    },
    {
      id: '26.9.s4',
      heading: 'Replication is not a backup. Isolate and test the copies.',
      blocks: [
        {
          kind: 'p',
          text: 'Replication copies a bad `DELETE` or a corrupt write in about a second. Logical damage needs backups or point-in-time recovery (21.4 has the full lesson). {{term:aws-backup|AWS Backup}} runs the backup plans and copies recovery points across accounts and Regions.',
        },
        { kind: 'diagram', diagramId: 'd26-9-dr-isolation', caption: 'Step through a delete attempt with a leaked deploy credential.' },
        {
          kind: 'list',
          items: [
            'Keep a {{term:cross-account-backup-copy}} in another Region, with {{term:vault-lock}} in compliance mode, or use a {{term:logically-air-gapped-vault}}.',
            'Run a {{term:dr-test}} on a schedule, and record the measured RTO and data loss.',
            'Make the failover steps independent of the failed Region. A Route 53 record edit uses the control plane in us-east-1, so use health-check failover or {{term:arc-routing-control|ARC routing controls}}.',
          ],
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'A backup that the production admin or the deploy role can delete does not protect against a leaked credential or ransomware. The attacker deletes the copies first, then the data.',
        },
      ],
    },
  ],
  worked: {
    title: 'Select the DR strategy for ledger-api and check the agent claims',
    problem: [
      {
        kind: 'p',
        text: 'Requirements: RPO ≤ 1 minute, RTO ≤ 1 hour, DR budget ≤ $5,000 per month. Primary cost: $20,000 per month. Database: Aurora PostgreSQL, 2 TB. Check the agent claims: warm standby, RPO 0, RTO 5 minutes, $3,000 per month.',
      },
    ],
    steps: [
      { text: 'Requirements: RPO ≤ 1 minute, RTO ≤ 1 hour, budget ≤ $5,000 per month.', fade: 0 },
      {
        text: 'Backup and restore: RPO about 5 minutes with point-in-time recovery, which fails the RPO. A measured restore of 2 TB took 2–4 hours, which fails the RTO.',
        fade: 1,
      },
      {
        text: 'Pilot light with Aurora Global Database and managed RPO at 30 s: the RPO is at most 30 s, which meets the target.',
        fade: 1,
      },
      {
        text: 'RTO: detect 5 + decide 15 + promote 2 + start and scale compute 15 + DNS and config 3 + verify 5 ≈ 45 minutes, which meets 1 hour. Cost: about 10–20% of $20,000 = $2,000–4,000, inside the budget.',
        fade: 0,
      },
      {
        text: 'Reject the agent claims. RPO 0 is false with asynchronous replication. A warm standby at about 40–60% costs $8,000–12,000, not $3,000.',
        fade: 2,
      },
      { text: 'Add a quarterly failover test that records the real RTO and the real data loss.', fade: 0 },
    ],
    result:
      'Pilot light meets all three targets with margin on cost. The design note must state RPO ≤ 30 s and RTO about 45 minutes, and the team must prove the RTO in a test.',
  },
  failureModes: [
    {
      title: 'The RPO claim breaks',
      symptom: 'After an unplanned failover, customers see payments with no ledger entry.',
      signals:
        '`AuroraGlobalDBReplicationLag` was 2,400 ms at the failure. Reconciliation finds 1,800 missing ledger entries. The failover command used `--allow-data-loss`.',
      fix: 'State the real RPO, set managed RPO, and reconcile from the payment provider. Use a synchronous option if the business needs zero.',
    },
    {
      title: 'Backups deleted with the same credential',
      symptom: 'After a credential leak, both the database and its DR copies are gone.',
      signals:
        'CloudTrail shows `DeleteRecoveryPoint` calls from the CI deploy role, then `DeleteDBCluster`. The DR vault is empty.',
      fix: 'Use a separate backup account, Vault Lock in compliance mode, and an organization policy that denies backup deletes from workload roles.',
    },
    {
      title: 'Untested failover',
      symptom: 'The first real failover takes 6 hours against a target of 1 hour.',
      signals:
        'The app in us-west-2 reads a secret ARN in us-east-1, and one IAM role is missing in us-west-2. The runbook step to edit a Route 53 record times out.',
      fix: 'Define the DR Region in the same Terraform, and run scheduled failover tests with a measured RTO.',
    },
  ],
  drill: {
    id: '26.9.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'c'],
    prompt:
      'An agent wrote the DR design for `ledger-api` with its Terraform. Requirements: RPO ≤ 1 minute, RTO ≤ 1 hour. Review it. Mark each claim or resource that is false, or that one failure or one credential can defeat.',
    artifact: {
      title: 'docs/ledger-dr.md (agent output)',
      language: 'markdown',
      lines: [
        '# DR design: ledger-api',
        '',
        'Strategy: warm standby in us-west-2 with Aurora Global Database.',
        'RPO: 0. Aurora Global Database replicates every committed write to us-west-2.',
        'RTO: 5 minutes. Failover: aws rds failover-global-cluster, then traffic moves.',
        'DR compute: Auto Scaling group in us-west-2 with desired 0; it scales up after the failover.',
        'Cost: about $3,000 per month (secondary storage, replicated writes, idle network).',
        'idempotency-keys: DynamoDB global table, multi-Region strong consistency in us-east-1, us-east-2, us-west-2. RPO 0 for this table.',
        'Backups: AWS Backup daily, with a copy to a vault in us-west-2.',
        '',
        '```hcl',
        'resource "aws_rds_global_cluster" "ledger" {',
        '  global_cluster_identifier = "ledger-global"',
        '  engine                    = "aurora-postgresql"',
        '  engine_version            = "16.4"',
        '  storage_encrypted         = true',
        '}',
        '',
        'resource "aws_backup_vault" "dr" {',
        '  provider    = aws.us_west_2 # same AWS account as production',
        '  name        = "ledger-dr"',
        '  kms_key_arn = aws_kms_key.backup_west.arn',
        '}',
        '',
        'resource "aws_backup_plan" "ledger" {',
        '  name = "ledger-daily"',
        '  rule {',
        '    rule_name         = "daily"',
        '    target_vault_name = aws_backup_vault.primary.name',
        '    schedule          = "cron(0 3 * * ? *)"',
        '    copy_action {',
        '      destination_vault_arn = aws_backup_vault.dr.arn',
        '    }',
        '  }',
        '}',
        '',
        'data "aws_iam_policy_document" "ci_deploy" {',
        '  statement {',
        '    actions   = ["rds:*", "backup:*", "autoscaling:*"]',
        '    resources = ["*"]',
        '  }',
        '}',
        '```',
      ],
    },
    defects: [
      {
        lines: [4],
        title: 'RPO 0 on asynchronous replication',
        why: 'Aurora Global Database acknowledges commits before the secondary has them. An unplanned failover needs `--allow-data-loss` and loses the lag window. For a ledger, that is real money.',
        fix: 'State the real RPO. Set `rds.global_db_rpo` (for example 30 s) to bound it, and reconcile from the payment provider after a failover.',
      },
      {
        lines: [3, 5, 6],
        title: 'RTO 5 minutes for a stack that starts from zero',
        why: 'With desired 0 in us-west-2, this is a pilot light, not a warm standby. The 5 minutes has no time for detection, the human decision, the compute launch and warm-up, or the config change.',
        fix: 'Call it a pilot light and estimate each step: about 45 minutes. Measure the RTO in a scheduled failover test.',
      },
      {
        lines: [19, 20, 39],
        title: 'The DR backups are in reach of the deploy role',
        why: 'The copy goes to a vault in the same account with no Vault Lock, and the CI deploy role has `backup:*` on all resources. One leaked CI credential deletes the database, the recovery points, and the DR copies.',
        fix: 'Copy to a vault in a separate backup account with Vault Lock in compliance mode. Remove `backup:*` from the deploy role, and deny backup deletes with an organization policy.',
      },
    ],
    decoys: [
      {
        lines: [8],
        why: 'DynamoDB global tables with multi-Region strong consistency commit each write in more than one Region before the acknowledgment. RPO 0 is correct for this table.',
      },
      {
        lines: [16],
        why: 'Encrypted storage is correct practice for a ledger. It does not weaken the DR design.',
      },
    ],
    explanation:
      'Two claims are false and one copy is not isolated. The RPO and RTO claims would pass a quick read because Aurora Global Database is the right product. The backup defect matters most: it lets one credential destroy every copy at once.',
  },
  retrieval: [
    {
      id: '26.9.r1',
      type: 'choice',
      exercise: 'tradeoff',
      justify: true,
      proofs: ['c', 'd'],
      prompt:
        '`claims-api` runs on Aurora PostgreSQL (500 GB). The primary stack costs $15,000 per month. Requirements: RPO ≤ 4 hours, RTO ≤ 8 hours, DR budget ≤ $1,500 per month. A restore test of a 500 GB snapshot in the DR Region took 70 minutes. Which DR strategy do you select?',
      options: [
        {
          id: 'a',
          text: 'Backup and restore: hourly snapshot copies to a locked vault in the DR Region, compute defined in Terraform, and a quarterly restore test.',
          correct: true,
          why: 'RPO is about 1 hour plus the copy time, under 4 hours. RTO is about 70 minutes of restore plus compute and config, well under 8 hours. The cost is mostly storage, inside the budget.',
        },
        {
          id: 'b',
          text: 'Pilot light with Aurora Global Database.',
          correct: false,
          why: 'It meets the targets, but at about 10–20% of $15,000 it costs $1,500–3,000. That is at or above the budget, for an RTO that the business does not need.',
        },
        {
          id: 'c',
          text: 'Warm standby.',
          correct: false,
          why: 'At about 40–60% of $15,000, it costs $6,000–9,000 per month, four to six times the budget.',
        },
        {
          id: 'd',
          text: 'Multi-site active/active.',
          correct: false,
          why: 'It costs about 100% of the primary or more, and it needs a write-conflict design. Nothing in the requirements justifies it.',
        },
      ],
      explanation:
        'Select the cheapest strategy that meets the RPO, the RTO, and the budget with margin. A decision note states each number and the test that proves the RTO.',
    },
    {
      id: '26.9.r2',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'A backup-and-restore DR plan has six steps. In minutes: detect 10, decide 20, restore 180, start compute 20, change DNS and config 5, verify 10. What is the estimated RTO?',
      unit: 'minutes',
      answer: 245,
      tolerance: { kind: 'abs', value: 5 },
      steps: ['Add the steps: 10 + 20 + 180 + 20 + 5 + 10.', 'Total: 245 minutes, about 4 hours.'],
      explanation:
        'The restore is the largest step here, but detection and the decision still add 30 minutes. An RTO estimate that lists only the restore is too optimistic.',
    },
    {
      id: '26.9.r3',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['a', 'd'],
      prompt:
        '`ledger-api` commits about 750 ledger entries per second. At the moment us-east-1 fails, the Aurora Global Database lag is 2.4 s. About how many acknowledged entries does the unplanned failover lose?',
      unit: 'entries',
      answer: 1800,
      tolerance: { kind: 'ratio', factor: 1.5 },
      steps: ['Writes in the lag window: 750 × 2.4 = 1,800.', 'Each of them was acknowledged in us-east-1 but not yet copied to us-west-2.'],
      explanation:
        'The loss is the write rate × the lag at failure. Plan the reconciliation for this number, and use managed RPO to put a ceiling on the lag.',
    },
    {
      id: '26.9.r4',
      type: 'order',
      exercise: 'order',
      proofs: ['e'],
      prompt: 'Put the steps of an unplanned Region failover for `ledger-api` (pilot light) in order.',
      items: [
        { id: 'a', text: 'Detect the Region failure from health checks and alerts.' },
        { id: 'b', text: 'The named decision owner declares the failover and accepts the data loss.' },
        { id: 'c', text: 'Promote the Aurora secondary with `failover-global-cluster --allow-data-loss`.' },
        { id: 'd', text: 'Scale the DR compute up from its minimum and wait for healthy targets.' },
        { id: 'e', text: 'Move traffic with an ARC routing control or health-check failover.' },
        { id: 'f', text: 'Verify writes, and start the reconciliation of the lost window.' },
      ],
      explanation:
        'Data comes before compute, and compute before traffic. Every step uses resources in the DR Region or a data-plane API, so no step depends on the failed Region.',
    },
    {
      id: '26.9.r5',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a', 'e'],
      prompt:
        'At 14:00, a faulty job deletes 30% of the rows in `ledger_entries`. The team notices at 14:20. The table has an Aurora Global Database secondary and point-in-time recovery with 7 days of retention. What do you do?',
      options: [
        {
          id: 'a',
          text: 'Restore a new cluster to 13:59 with point-in-time recovery, and copy the deleted rows back into the live table.',
          correct: true,
          why: 'Point-in-time recovery gives the state from before the damage. Copying back only the lost rows keeps the writes made after 14:00.',
        },
        {
          id: 'b',
          text: 'Fail over to the secondary in us-west-2.',
          correct: false,
          why: 'The secondary got the delete within a second. The failover loses data and keeps the damage.',
        },
        {
          id: 'c',
          text: 'Restore the whole primary cluster to 13:59 in place.',
          correct: false,
          why: 'Aurora point-in-time recovery creates a new cluster. A full rollback would also lose every good write made after 14:00.',
        },
        {
          id: 'd',
          text: 'Wait for replication to repair the rows.',
          correct: false,
          why: 'Replication copies changes. It has no memory of the deleted rows.',
        },
      ],
      explanation: 'Use replication for Region failure and backups for logical damage. A DR plan needs both, and states which one handles which failure.',
    },
    {
      id: '26.9.r6',
      type: 'choice',
      exercise: 'review',
      proofs: ['b'],
      prompt: 'Four design notes claim RPO 0 for a Region failure. Which claim is correct?',
      options: [
        {
          id: 'a',
          text: 'DynamoDB global table with multi-Region strong consistency in three Regions.',
          correct: true,
          why: 'Each write commits in more than one Region before the acknowledgment, so a Region failure loses no acknowledged write.',
        },
        {
          id: 'b',
          text: 'Aurora Global Database with managed RPO set to 20 s.',
          correct: false,
          why: 'Managed RPO bounds the loss at about 20 s. It does not make it zero.',
        },
        {
          id: 'c',
          text: 'S3 Cross-Region Replication with Replication Time Control.',
          correct: false,
          why: 'It replicates 99.99% of objects within 15 minutes. It is asynchronous, so new objects can be lost at a Region failure.',
        },
        {
          id: 'd',
          text: 'Aurora Global Database with a typical lag of 200 ms.',
          correct: false,
          why: 'A small lag is still a lag. The writes inside it are lost at an unplanned failover.',
        },
      ],
      explanation: 'Ask one question: does the acknowledgment wait for the second Region? Only a yes gives RPO zero, and it costs a cross-Region round trip per write.',
    },
  ],
  checklist: [
    'Each RPO claim matches the replication mode, with no RPO zero on asynchronous replication.',
    'The RTO estimate includes detection, the decision, and the config change, and a test measures it.',
    'The DR cost matches the strategy, as a share of the primary cost.',
    'Backup copies are in a separate account with locked retention, out of reach of the deploy role.',
    'The failover runs with no control-plane call in the failed Region.',
  ],
  glossary: [
    'disaster-recovery',
    'backup-and-restore',
    'pilot-light',
    'warm-standby',
    'multi-site-active-active',
    'dr-region',
    'aurora-global-database',
    'switchover',
    'unplanned-failover',
    'managed-rpo',
    'multi-region-strong-consistency',
    'cross-account-backup-copy',
    'logically-air-gapped-vault',
    'dr-test',
    'arc-routing-control',
  ],
};
