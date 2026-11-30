import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'audit-log',
    term: 'Audit log',
    definition:
      'A separate, append-only record of security-relevant actions, kept for accountability, investigation, and compliance evidence. It is kept longer than application logs and read by a different group.',
  },
  {
    id: 'audit-event',
    term: 'Audit event',
    definition:
      'One record in the audit log. It says who did what, to which resource and tenant, when, from where, with what result, and why.',
  },
  {
    id: 'audit-actor',
    term: 'Actor (audit)',
    definition:
      'The identity that performed an action: a user, a service, an agent, or a support engineer. The record states its type and its ID.',
  },
  {
    id: 'on-behalf-of',
    term: 'On-behalf-of',
    definition:
      'The audit field for a delegated action, where the real actor acts as another user. Examples: support acting as a customer, or an agent acting for the human who approved it.',
  },
  {
    id: 'tamper-evidence',
    term: 'Tamper evidence',
    definition:
      'A property of a log: a later check detects any change or deletion of a record. Hash chains and signed digest files give it.',
  },
  {
    id: 'tamper-resistance',
    term: 'Tamper resistance',
    definition:
      'A property of a log: the actors whose actions it records cannot change or delete it. Separate accounts, write-only access, and WORM storage give it.',
  },
  {
    id: 'worm-storage',
    term: 'WORM storage',
    definition:
      'Write once, read many. Storage where nobody can change or delete an object until its retention date passes.',
    aws: 'S3 Object Lock',
    gcp: 'Cloud Storage Bucket Lock',
    azure: 'Immutable blob storage',
  },
  {
    id: 's3-object-lock',
    term: 'S3 Object Lock',
    definition:
      'An S3 feature that blocks delete and overwrite of object versions until a retain-until date. In compliance mode, no user, also the root user, can remove the lock or shorten it. Governance mode allows users with a special permission to bypass it.',
    aws: 'S3 Object Lock (governance and compliance mode)',
    gcp: 'Bucket Lock and object retention lock',
    azure: 'Immutable blob storage (time-based retention, legal hold)',
  },
  {
    id: 'hash-chain',
    term: 'Hash chain',
    definition:
      'Each record stores a hash of its content plus the hash of the previous record. A change or deletion of one row breaks every later hash, so a daily check detects it.',
  },
  {
    id: 'cloudtrail-management-events',
    term: 'CloudTrail management events',
    definition:
      'Records of control-plane API calls, such as `CreateUser`, `AuthorizeSecurityGroupIngress`, or `StopLogging`. The first copy in a trail has no CloudTrail charge.',
    aws: 'CloudTrail management events',
    gcp: 'Cloud Audit Logs: Admin Activity',
    azure: 'Azure Activity Log',
  },
  {
    id: 'cloudtrail-data-events',
    term: 'CloudTrail data events',
    definition:
      'Records of data-plane calls, such as S3 `GetObject`, DynamoDB item reads, or Lambda invocations. They are off by default and cost $0.10 per 100,000 events.',
    aws: 'CloudTrail data events',
    gcp: 'Cloud Audit Logs: Data Access (off by default, except BigQuery)',
    azure: 'Resource logs through diagnostic settings',
  },
  {
    id: 'cloudtrail-event-history',
    term: 'CloudTrail Event history',
    definition:
      'The free, read-only view of the last 90 days of management events in each Region of an account. It works with no trail, and `StopLogging` on a trail does not stop it.',
  },
  {
    id: 'log-file-integrity-validation',
    term: 'Log file integrity validation',
    definition:
      'A CloudTrail feature that writes an hourly digest file with the SHA-256 hash of each log file, signed with RSA. A check then shows any changed or deleted log file.',
  },
  {
    id: 'advanced-event-selectors',
    term: 'Advanced event selectors',
    definition:
      'CloudTrail rules that choose which events a trail records, by fields such as `eventCategory`, `readOnly`, `eventName`, or a resource ARN prefix. They keep the evidence and cut the data event cost.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd30-audit-vs-app',
    title: 'Application log and audit log are two pipelines',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'api', kind: 'service', label: 'billing-api', col: 0, row: 0 },
      { id: 'app', kind: 'datastore', label: 'App logs', sub: '14 days, mutable', col: 1, row: 0 },
      { id: 'oncall', kind: 'note', label: 'On-call', sub: 'debugging', col: 2, row: 0 },
      { id: 'ob', kind: 'queue', label: 'Audit outbox', sub: 'same transaction', col: 1, row: 1 },
      { id: 'aud', kind: 'datastore', label: 'Audit store', sub: 'WORM, 1 yr+', col: 2, row: 1 },
    ],
    edges: [
      { id: 'a1', from: 'api', to: 'app', kind: 'async', label: 'debug lines' },
      { id: 'a2', from: 'app', to: 'oncall', kind: 'link' },
      { id: 'a3', from: 'api', to: 'ob', kind: 'sync', label: 'with change' },
      { id: 'a4', from: 'ob', to: 'aud', kind: 'async', label: 'relay' },
    ],
    groups: [{ id: 'g-arch', label: 'log archive account', col: 2, row: 1, w: 1, h: 1 }],
  },
  {
    id: 'd30-audit-event',
    title: 'The fields of one audit event',
    cols: 2,
    rows: 6,
    nodes: [
      { id: 'f1', kind: 'note', label: 'actor', sub: 'id, on behalf of', col: 0, row: 0 },
      { id: 'f2', kind: 'note', label: 'action, target', sub: 'plan.changed sub9', col: 0, row: 1 },
      { id: 'f3', kind: 'note', label: 'time, source', sub: 'UTC, IP, trace ID', col: 0, row: 2 },
      { id: 'f4', kind: 'note', label: 'outcome', sub: 'success, denied', col: 0, row: 3 },
      { id: 'f5', kind: 'note', label: 'reason', sub: 'ticket SUP-4411', col: 0, row: 4 },
      { id: 'f6', kind: 'note', label: 'changes', sub: 'plan: pro -> team', col: 0, row: 5 },
      { id: 'al', kind: 'note', label: 'Alert', sub: 'denied privilege', col: 1, row: 3 },
    ],
    edges: [{ id: 'l1', from: 'f4', to: 'al', kind: 'link', label: 'denied' }],
  },
  {
    id: 'd30-audit-tamper',
    title: 'The actor must not be able to change the record',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'app', kind: 'service', label: 'Workloads', col: 0, row: 0 },
      { id: 'trail', kind: 'service', label: 'CloudTrail', sub: 'org trail events', col: 1, row: 0 },
      { id: 'ops', kind: 'client', label: 'ops-admin', col: 0, row: 1 },
      { id: 'stop', kind: 'note', label: 'StopLogging', sub: 'SCP: deny', col: 1, row: 1 },
      { id: 'bkt', kind: 'datastore', label: 'Trail bucket', sub: 'Object Lock', col: 2, row: 0 },
      { id: 'dig', kind: 'note', label: 'Digest files', sub: 'SHA-256 + RSA', col: 3, row: 0 },
      { id: 'gap', kind: 'note', label: 'Gap alarm', sub: 'no objects 15 min', col: 2, row: 1 },
    ],
    edges: [
      { id: 't1', from: 'app', to: 'trail', kind: 'link', label: 'API calls' },
      { id: 't2', from: 'trail', to: 'bkt', kind: 'async', label: 'deliver' },
      { id: 't3', from: 'bkt', to: 'dig', kind: 'link' },
      { id: 't4', from: 'ops', to: 'stop', kind: 'sync', label: 'denied' },
      { id: 't5', from: 'bkt', to: 'gap', kind: 'link' },
    ],
    groups: [
      { id: 'g-prod', label: 'prod account', col: 0, row: 0, w: 2, h: 2 },
      { id: 'g-arch', label: 'log archive account', col: 2, row: 0, w: 2, h: 2 },
    ],
    steps: [
      {
        caption: 'The organization trail records API calls in the prod account and delivers them to a bucket in another account.',
        active: ['app', 'trail', 'bkt', 't1', 't2'],
        packet: 't2',
      },
      {
        caption: 'Object Lock in compliance mode blocks deletion until the retain-until date. Digest files prove that no log file changed.',
        active: ['bkt', 'dig', 't3'],
      },
      {
        caption: 'An SCP denies `StopLogging`, `DeleteTrail`, `UpdateTrail`, and `PutEventSelectors` in member accounts. The call from `ops-admin` fails.',
        active: ['ops', 'stop', 't4'],
        failed: ['t4'],
        packet: 't4',
      },
      {
        caption: 'An absent-data alarm fires when no new objects arrive for 15 minutes, in case a path that the SCP does not cover stops delivery.',
        active: ['bkt', 'gap', 't5'],
      },
    ],
  },
  {
    id: 'd30-cloudtrail',
    title: 'An organization trail for all accounts',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'a1', kind: 'service', label: 'prod', col: 0, row: 0 },
      { id: 'a2', kind: 'service', label: 'staging', col: 0, row: 1 },
      { id: 'a3', kind: 'service', label: 'shared-services', col: 0, row: 2 },
      { id: 'ot', kind: 'service', label: 'Org trail', sub: 'all Regions', col: 1, row: 1 },
      { id: 'bkt', kind: 'datastore', label: 'Archive bucket', sub: 'Object Lock 400 d', col: 2, row: 0 },
      { id: 'cwl', kind: 'datastore', label: 'CloudWatch Logs', sub: '30 days', col: 2, row: 2 },
      { id: 'rules', kind: 'note', label: 'Alert rules', sub: 'StopLogging, root', col: 3, row: 2 },
    ],
    edges: [
      { id: 'c1', from: 'a1', to: 'ot', kind: 'async' },
      { id: 'c2', from: 'a2', to: 'ot', kind: 'async' },
      { id: 'c3', from: 'a3', to: 'ot', kind: 'async' },
      { id: 'c4', from: 'ot', to: 'bkt', kind: 'async', label: 'every 5 min' },
      { id: 'c5', from: 'ot', to: 'cwl', kind: 'async' },
      { id: 'c6', from: 'cwl', to: 'rules', kind: 'link', label: 'metric filter' },
    ],
    groups: [{ id: 'g-org', label: 'organization', col: 0, row: 0, w: 1, h: 3 }],
  },
];

export const lesson: Lesson = {
  id: '30.8',
  title: 'Audit logging and the cloud audit trail',
  minutes: 24,
  objectives: [
    'Specify which events go to an audit log. Find a tamper risk.',
    'Specify the fields of one audit event so that it answers who, what, which resource, when, from where, and with what result.',
    'Estimate the monthly cost of CloudTrail data events for a bucket, and select event selectors that keep the needed evidence.',
  ],
  pretest: [
    {
      id: '30.8.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'The `audit_events` table is writable by the app role `billing_app` with `SELECT, INSERT, UPDATE, DELETE`. An operator with the app credentials runs `DELETE FROM audit_events WHERE actor = \'ops-bot\'`. What evidence remains?',
      options: [
        {
          id: 'a',
          text: 'No reliable evidence. The rows are gone, and nothing shows what they held. Only another control, such as a hash chain or a WORM copy, keeps that proof.',
          correct: true,
          why: 'The role that writes the records can also delete them. A delete counter in the database statistics can hint that rows went away, but it does not show which rows or who removed them.',
        },
        {
          id: 'b',
          text: 'PostgreSQL keeps deleted rows, so they can be read back.',
          correct: false,
          why: 'Old row versions stay only until vacuum removes them, and normal queries cannot read them. This is not an audit control.',
        },
        {
          id: 'c',
          text: 'The application logs prove the deletion.',
          correct: false,
          why: 'A direct SQL statement does not go through the application. Application logs are also short-lived and mutable.',
        },
        {
          id: 'd',
          text: 'CloudTrail records the SQL statement.',
          correct: false,
          why: 'CloudTrail records AWS API calls. SQL statements inside the database are not AWS API calls.',
        },
      ],
      explanation:
        'An audit log is useful only if the actors it records cannot change it. The writer role needs `INSERT` only, and a copy must go where that role cannot reach.',
    },
    {
      id: '30.8.p2',
      type: 'choice',
      exercise: 'recall',
      prompt: 'An account has no CloudTrail trail. Which audit records exist for the last 90 days?',
      options: [
        {
          id: 'a',
          text: 'Management events in CloudTrail Event history, per Region, at no cost. No data events.',
          correct: true,
          why: 'Event history is always on for management events. Data events, such as S3 `GetObject`, need a trail with selectors.',
        },
        {
          id: 'b',
          text: 'Nothing, because CloudTrail needs a trail.',
          correct: false,
          why: 'Event history works with no trail. A trail adds longer retention, data events, and delivery to S3.',
        },
        {
          id: 'c',
          text: 'All management and data events.',
          correct: false,
          why: 'Data events are off by default and cost per event. Event history never shows them.',
        },
        {
          id: 'd',
          text: 'VPC flow logs show who called each API.',
          correct: false,
          why: 'Flow logs show IP traffic. They do not show the identity or the API action.',
        },
      ],
      explanation: 'Event history is the free baseline. A trail is needed for retention beyond 90 days, for data events, and for an archive that you control.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'A customer disputes a plan change and a refund on 3 March. The `billing-api` team must show who made them. The application logs have 14-day retention, and it is now 2 April.',
    },
    {
      kind: 'p',
      text: 'The `audit_events` table is writable by the app role. Someone ran `DELETE FROM audit_events WHERE actor = \'ops-bot\'`.',
    },
    {
      kind: 'p',
      text: 'In the cloud, the CloudTrail trail writes to a bucket in the same production account. The `ops-admin` role has `cloudtrail:*`. The trail has a 40-minute gap on the night of a security group change.',
    },
  ],
  segments: [
    {
      id: '30.8.s1',
      heading: 'Audit log, not application log',
      blocks: [
        {
          kind: 'p',
          text: 'An {{term:audit-log}} is for accountability, investigation, and compliance evidence. It is append-only, tamper-evident, kept longer (often a year or more), and read by a different group than the application logs.',
        },
        { kind: 'diagram', diagramId: 'd30-audit-vs-app', caption: 'Two records with different owners, retention, and write paths.' },
        {
          kind: 'list',
          items: [
            'Authentication: success, failure, and MFA changes.',
            'Privilege and role changes; admin actions; "act as user".',
            'Reads of restricted data and data exports.',
            'Security config changes; key and secret use.',
            'Deletions and erasures.',
            'Agent actions, with the human who approved them.',
          ],
        },
      ],
    },
    {
      id: '30.8.s2',
      heading: 'The audit event',
      blocks: [
        {
          kind: 'p',
          text: 'An {{term:audit-event}} has these fields: the {{term:audit-actor|actor}} (type, ID, {{term:on-behalf-of}}), the action as a verb, and the target (type, ID, tenant). It also has the time in UTC, the source (IP, user agent, request ID, trace ID), and the outcome.',
        },
        {
          kind: 'p',
          text: 'Add the reason or the ticket, and the changed fields before and after. Do not put secrets or full personal data in the event.',
        },
        { kind: 'diagram', diagramId: 'd30-audit-event', caption: 'A denied privilege action also feeds an alert.' },
        {
          kind: 'p',
          text: 'Write the event in the same transaction as the change, or through the outbox (lesson 12.7). A write after commit with no retry loses events on a crash.',
        },
        {
          kind: 'ask',
          question: 'Why record failed and denied attempts, not only successes?',
          answer:
            'Attacks show first as denials: password guessing, tries at admin endpoints, and cross-tenant IDs. A record with only successes hides the probing before the breach.',
        },
      ],
    },
    {
      id: '30.8.s3',
      heading: 'Tamper resistance',
      blocks: [
        {
          kind: 'p',
          text: '{{term:tamper-resistance|Tamper resistance}}: the actor must not be able to change the record of the action. {{term:tamper-evidence|Tamper evidence}}: any change can be detected later. You need both.',
        },
        { kind: 'diagram', diagramId: 'd30-audit-tamper', caption: 'Step through the controls between the actor and the record.' },
        {
          kind: 'list',
          items: [
            'A separate {{term:log-archive-account}} (lesson 16.5) with {{term:s3-object-lock|S3 Object Lock}} in compliance mode: {{term:worm-storage}}.',
            'A write-only path for producers.',
            '{{term:log-file-integrity-validation}}: hourly digest files with SHA-256 hashes and an RSA signature.',
            'An SCP that denies `cloudtrail:StopLogging`, `DeleteTrail`, `UpdateTrail`, and `PutEventSelectors`, plus alerts on those calls and on delivery gaps.',
            'In the database: the app role gets `INSERT` only on the audit table, and a {{term:hash-chain}} links the rows.',
          ],
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'An SCP does not apply to the management account. Keep workloads and humans out of the management account, and alert on its use.',
        },
      ],
    },
    {
      id: '30.8.s4',
      heading: 'The cloud audit trail',
      blocks: [
        {
          kind: 'p',
          text: '{{term:cloudtrail-event-history|CloudTrail Event history}} keeps 90 days of {{term:cloudtrail-management-events|management events}} at no cost. A trail is needed for longer retention and for data events. An {{term:organization-trail}} covers all accounts, and member accounts cannot change it.',
        },
        { kind: 'diagram', diagramId: 'd30-cloudtrail', caption: 'One trail for the organization, an archive, and alert rules.' },
        {
          kind: 'p',
          text: '{{term:cloudtrail-data-events|Data events}} (S3 objects, DynamoDB items, Lambda invocations) are off by default and cost $0.10 per 100,000 events. {{term:advanced-event-selectors|Advanced event selectors}} choose them by field, such as `readOnly` or a resource ARN prefix.',
        },
        {
          kind: 'p',
          text: 'VPC flow logs show network traffic, not who called an API. GCP Data Access logs are off by default, except for BigQuery. The Azure Activity Log keeps 90 days unless you export it.',
        },
      ],
    },
  ],
  worked: {
    title: 'Estimate the cost of S3 data events for invoices-prod',
    problem: [
      {
        kind: 'p',
        text: 'The compliance team asks for "CloudTrail data events on `invoices-prod`". Estimate the cost of logging every object call, then select narrower selectors that keep the needed evidence. Check the current CloudTrail price page before you use these numbers.',
      },
    ],
    steps: [
      { text: 'Inputs: 1,500 `GetObject`/s and 50 `PutObject` or `DeleteObject`/s.', fade: 0 },
      { text: 'Per month: 1,550 × 2.59 M s ≈ 4.0 billion events.', fade: 1 },
      { text: 'Cost at $0.10 per 100,000 events: 4.0 billion ÷ 100,000 × $0.10 ≈ $4,000 per month.', fade: 1 },
      {
        text: 'State the need: all writes and deletes, and reads only under the `restricted/` prefix, which gets about 100 `GetObject`/s.',
        fade: 0,
      },
      {
        text: 'Write two advanced selectors: `readOnly = false` for the bucket, and reads where `resources.ARN` starts with `arn:aws:s3:::invoices-prod/restricted/`.',
        fade: 2,
      },
      { text: 'New volume: 150/s × 2.59 M s ≈ 389 million events ≈ $390 per month.', fade: 0 },
    ],
    result:
      'About $4,000 per month for everything, or about $390 per month for the evidence that the audit needs. The selector choice is a cost decision with a stated reason.',
  },
  failureModes: [
    {
      title: 'The trail stopped',
      symptom: 'The trail has no records for the night of a security change.',
      signals:
        'Event history shows `StopLogging` at 01:58 and `StartLogging` at 02:38, both from `assumed-role/ops-admin/jlee`. No new objects arrive in the trail bucket for 40 minutes, and the absent-data alarm (lesson 25.6) fires.',
      fix: 'Add an SCP deny and alerts on the calls. Use an organization trail. Rebuild the gap from Event history, AWS Config, flow logs, and service logs.',
    },
    {
      title: 'Edited audit rows',
      symptom: 'Audit rows for one actor are gone.',
      signals:
        'The `audit_events` row count goes down. `n_tup_del` in `pg_stat_user_tables` is above 0 for the audit table. The hash-chain check fails at row 88,412.',
      fix: 'Revoke `UPDATE` and `DELETE` from every app role. Ship rows to WORM storage. Check the chain every day.',
    },
    {
      title: 'Missing events',
      symptom: 'The investigation cannot answer a basic question.',
      signals:
        'Nobody can say who exported the data of tenant 41, because exports are not audit events. A daily reconciliation finds 312 `plan_changed` rows with no audit row after a crash at 14:02.',
      fix: 'Put the event list in the spec. Write the event in the same transaction as the change.',
    },
  ],
  drill: {
    id: '30.8.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'c'],
    prompt:
      'An agent set up the audit trail for `billing-api`. You get the Terraform for the trail, its bucket, and the `ops-admin` role, the SQL grants, and the `changePlan` handler. Review them together. Mark the lines with defects.',
    artifact: {
      title: 'infra/audit.tf, db/grants.sql, src/plans.ts',
      language: 'text',
      lines: [
        '# infra/audit.tf (prod account 111122223333)',
        'resource "aws_s3_bucket" "trail" {',
        '  bucket = "billing-prod-cloudtrail"',
        '}',
        'resource "aws_cloudtrail" "main" {',
        '  name                          = "billing-prod"',
        '  s3_bucket_name                = aws_s3_bucket.trail.id',
        '  is_multi_region_trail         = true',
        '  include_global_service_events = true',
        '  enable_log_file_validation    = false # fewer S3 objects',
        '  advanced_event_selector {',
        '    name = "management"',
        '    field_selector {',
        '      field  = "eventCategory"',
        '      equals = ["Management"]',
        '    }',
        '  }',
        '  advanced_event_selector {',
        '    name = "invoice-object-writes"',
        '    field_selector {',
        '      field  = "eventCategory"',
        '      equals = ["Data"]',
        '    }',
        '    field_selector {',
        '      field  = "resources.type"',
        '      equals = ["AWS::S3::Object"]',
        '    }',
        '    field_selector {',
        '      field  = "readOnly"',
        '      equals = ["false"]',
        '    }',
        '    field_selector {',
        '      field       = "resources.ARN"',
        '      starts_with = ["arn:aws:s3:::billing-invoices-prod/"]',
        '    }',
        '  }',
        '}',
        'data "aws_iam_policy_document" "ops_admin" {',
        '  statement {',
        '    actions   = ["cloudtrail:*", "ec2:*", "rds:*"]',
        '    resources = ["*"]',
        '  }',
        '  statement {',
        '    actions   = ["s3:GetObject", "s3:ListBucket", "s3:DeleteObject"]',
        '    resources = [aws_s3_bucket.trail.arn, "${aws_s3_bucket.trail.arn}/*"]',
        '  }',
        '}',
        '',
        '-- db/grants.sql',
        'REVOKE ALL ON audit_events FROM PUBLIC;',
        'GRANT SELECT, INSERT, UPDATE, DELETE ON audit_events TO billing_app;',
        'GRANT SELECT ON audit_events TO security_readonly;',
        '',
        '// src/plans.ts (route middleware already checked that actor may manage subId)',
        'export async function changePlan(actor: Actor, subId: string, newPlan: Plan, ticket?: string) {',
        '  const before = await db.tx(async (tx) => {',
        "    const row = await tx.one('SELECT plan FROM subscriptions WHERE id = $1 FOR UPDATE', [subId]);",
        "    await tx.none('UPDATE subscriptions SET plan = $1 WHERE id = $2', [newPlan, subId]);",
        '    return row;',
        '  });',
        "  auditClient.write({ actor, action: 'plan.changed', target: { type: 'subscription', id: subId },",
        '    changes: { plan: [before.plan, newPlan] }, ticket }).catch(() => {});',
        '}',
      ],
    },
    defects: [
      {
        lines: [2, 10, 40, 44],
        title: 'ops-admin can stop the trail and delete its logs, and nothing would show it',
        why: 'The trail bucket is in the production account with no Object Lock. `ops-admin` has `cloudtrail:*` (so `StopLogging` and `DeleteTrail`) and `s3:DeleteObject` on the bucket. Log file validation is off, so deleted or changed log files leave no trace.',
        fix: 'Use an organization trail to a bucket in the log archive account with Object Lock in compliance mode. Set `enable_log_file_validation = true`. Remove `cloudtrail:*` and the delete permission from `ops-admin`, and add an SCP deny on trail changes.',
      },
      {
        lines: [51],
        title: 'The app role can change and delete audit rows',
        why: '`billing_app` writes the audit rows and can also `UPDATE` and `DELETE` them. Anyone with the app credentials, or an injection in the app, can remove the record of an action.',
        fix: 'Grant `INSERT` only to the writer role (and `SELECT` to readers). Add a hash chain and ship rows to WORM storage.',
      },
      {
        lines: [61, 62],
        title: 'The audit event is written after commit, fire-and-forget, with an empty catch',
        why: 'The plan change commits first. If the process crashes or the audit service fails, the change stays and the audit event is lost, with no error and no retry.',
        fix: 'Insert the audit event in the same transaction as the update. Or write it to an outbox table in that transaction, and let a relay deliver it.',
      },
    ],
    decoys: [
      {
        lines: [8, 29, 30],
        why: 'The trail covers management events in all Regions, plus data events only for object writes in one bucket, through advanced event selectors. This is correct and keeps the data event cost down.',
      },
    ],
    explanation:
      'Every record exists, but each one can be removed by the actor it records. The trail, the table, and the handler each fail the same test: can the actor change or lose the record of the action?',
  },
  retrieval: [
    {
      id: '30.8.r1',
      type: 'written',
      exercise: 'spec',
      proofs: ['c'],
      prompt:
        'Write the audit section of the spec for `billing-api`. It handles plan changes, refunds, admin "act as customer" sessions, invoice exports, and API key creation. Give the event list, the fields of each event, and the write path.',
      modelAnswer: [
        'Events: login success and failure, MFA change, role change, admin act-as start and end, plan change, refund, invoice export, and API key create and revoke. Record every denied attempt of these too.',
        'Fields: actor (type, ID, on-behalf-of), action, target (type, ID, tenant), time (UTC), and source (IP, user agent, request ID, trace ID). Also outcome, reason or ticket, and changed fields before and after.',
        'No secrets and no full card or bank data in events. Refund amount and plan names are allowed.',
        'Write path: insert into an outbox in the same transaction as the change. A relay ships to the audit store in the log archive account with Object Lock, 400 days.',
        'Access: the app role has `INSERT` only. Security reads. Alerts fire on denied privilege actions and on relay lag above 5 minutes.',
      ],
      rubric: [
        { id: 'r1', text: 'Lists authentication, privilege, admin act-as, money actions, exports, and key events, including denied attempts.' },
        { id: 'r2', text: 'Each event has actor with on-behalf-of, action, target with tenant, UTC time, source, and outcome.' },
        { id: 'r3', text: 'Excludes secrets and full personal or payment data from events.' },
        { id: 'r4', text: 'Writes the event in the same transaction as the change, or through an outbox.' },
        { id: 'r5', text: 'Stores events where the actors cannot change them, with a stated retention.' },
        { id: 'r6', text: 'Defines alerts on denied privilege actions or on delivery gaps.' },
      ],
      passCount: 4,
      explanation:
        'An audit spec answers three questions: which events, which fields, and how the record survives a crash and a malicious operator. The 3 March dispute needs all three.',
    },
    {
      id: '30.8.r2',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'A bucket receives 600 `GetObject`/s and 40 `PutObject`/s all month. A trail logs every S3 data event for it. CloudTrail charges $0.10 per 100,000 data events. Estimate the monthly cost in dollars.',
      unit: '$/month',
      answer: 1660,
      tolerance: { kind: 'ratio', factor: 2 },
      steps: [
        'Events per second: 600 + 40 = 640.',
        'Per month: 640 × 2.59 M s ≈ 1.66 billion events.',
        'Cost: 1.66 billion ÷ 100,000 × $0.10 ≈ $1,660 per month.',
        'Writes only: 40 × 2.59 M ≈ 104 million ≈ $104 per month. A selector with `readOnly = false` keeps the change evidence for about 6% of the cost.',
      ],
      explanation:
        'Data event cost follows the request rate. Reads usually dominate, so log reads only where the evidence needs them.',
    },
    {
      id: '30.8.r3',
      type: 'drill',
      exercise: 'drill',
      proofs: ['e', 'a'],
      prompt:
        'Security finds that the `billing-db` security group allows port 5432 from `0.0.0.0/0` since last night. The trail bucket shows a gap. Find the change, the session, and the first actions.',
      steps: [
        {
          id: 's1',
          situation: [
            {
              kind: 'metric',
              chart: {
                title: 'New objects in the trail bucket, per 5 minutes (prod account)',
                unit: 'objects',
                x: ['01:40', '01:45', '01:50', '01:55', '02:00', '02:05', '02:10', '02:15', '02:20', '02:25', '02:30', '02:35', '02:40', '02:45'],
                series: [{ label: 'PutObject from cloudtrail.amazonaws.com', points: [11, 12, 10, 11, 0, 0, 0, 0, 0, 0, 0, 0, 13, 11] }],
              },
            },
            {
              kind: 'p',
              text: 'API traffic in the account never drops to zero: batch jobs call AWS APIs every minute. The on-call note says "S3 had an issue last night?".',
            },
          ],
          prompt: 'What does the gap from 01:58 to 02:38 most likely mean, and where do you look next?',
          options: [
            {
              id: 'a',
              text: 'Someone stopped or changed the trail. Look in CloudTrail Event history, which keeps management events even when a trail stops.',
              correct: true,
              why: 'A trail delivers about every 5 minutes while API traffic exists. A full stop with traffic present points to `StopLogging` or a selector change. Event history is independent of the trail.',
            },
            {
              id: 'b',
              text: 'An S3 outage. Check the AWS Health Dashboard and wait for the next delivery.',
              correct: false,
              why: 'This is the false lead. CloudTrail buffers and retries delivery during S3 problems, so a short outage delays objects but does not leave 40 minutes empty. The Health Dashboard shows no event.',
            },
            {
              id: 'c',
              text: 'No API activity at night, so there was nothing to deliver.',
              correct: false,
              why: 'The batch jobs call APIs every minute. Silence with known traffic is a signal, not quiet.',
            },
            {
              id: 'd',
              text: 'The records are lost, so the investigation cannot continue.',
              correct: false,
              why: 'Event history, AWS Config, and flow logs still hold evidence for the window.',
            },
          ],
        },
        {
          id: 's2',
          situation: [
            {
              kind: 'artifact',
              artifact: {
                title: 'aws cloudtrail lookup-events, 01:50-02:45 UTC, condensed',
                language: 'log',
                lines: [
                  '01:52:07 AssumeRole            role=ops-admin  sessionName=jlee        sourceIdentity=jlee@acme.example  mfa=true  ip=198.51.100.23',
                  '01:58:41 StopLogging           arn=assumed-role/ops-admin/jlee         trail=billing-prod                ip=198.51.100.23',
                  '02:03:12 AuthorizeSecurityGroupIngress  arn=assumed-role/ci-deploy/gh-run-88123  group=sg-0a1 (web-alb) tcp/443 from 0.0.0.0/0  ip=4.175.12.9',
                  '02:09:55 AuthorizeSecurityGroupIngress  arn=assumed-role/ops-admin/jlee  group=sg-0db (billing-db) tcp/5432 from 0.0.0.0/0  ip=198.51.100.23',
                  '02:11:30 DescribeDBInstances   arn=assumed-role/ops-admin/jlee         ip=198.51.100.23',
                  '02:31:04 AssumeRole            role=ops-admin  sessionName=mrao        sourceIdentity=mrao@acme.example  mfa=true  ip=203.0.113.40',
                  '02:38:19 StartLogging          arn=assumed-role/ops-admin/jlee         trail=billing-prod                ip=198.51.100.23',
                ],
              },
            },
          ],
          prompt: 'Which session opened port 5432, and what is the evidence?',
          options: [
            {
              id: 'a',
              text: 'The `ops-admin` session `jlee`, with source identity `jlee@acme.example`, from 198.51.100.23. The same session stopped and restarted the trail around the change.',
              correct: true,
              why: 'The 02:09:55 record names the role session and the group. The 01:52 `AssumeRole` ties the session to a person through the source identity and MFA.',
            },
            {
              id: 'b',
              text: 'The `ci-deploy` role, run 88123.',
              correct: false,
              why: 'This is the second false lead. That record opens 443 on the web ALB group, which is a normal deploy change. It does not touch `sg-0db` or port 5432.',
            },
            {
              id: 'c',
              text: 'The `mrao` session, because it assumed `ops-admin` during the gap.',
              correct: false,
              why: 'The session started at 02:31, after the change. No record shows it calling any write API.',
            },
            {
              id: 'd',
              text: 'It cannot be known, because all sessions use the same `ops-admin` role.',
              correct: false,
              why: 'The role session name and the source identity separate the people who use one role. This is why both must be set.',
            },
          ],
        },
        {
          id: 's3',
          situation: [
            {
              kind: 'p',
              text: 'The rule is still open. VPC flow logs show 1,900 connection attempts to port 5432 from internet IPs since 02:10. The database requires TLS and passwords.',
            },
          ],
          prompt: 'What do you do first?',
          options: [
            {
              id: 'a',
              text: 'Revoke the 5432 rule now, then revoke the active sessions of `ops-admin`, keep the evidence, and escalate as a security incident.',
              correct: true,
              why: 'Closing the exposure is the mitigation. The trail stop around the change suggests intent or a stolen session, so cut the sessions and preserve evidence before you ask questions.',
            },
            {
              id: 'b',
              text: 'Delete and recreate the trail to remove the gap.',
              correct: false,
              why: 'This is the "restart refills the pool" kind of action. It fixes nothing, the exposure stays open, and it destroys trail configuration evidence.',
            },
            {
              id: 'c',
              text: 'Message jlee and ask why they made the change, then decide.',
              correct: false,
              why: 'The port stays open while you wait, and the session may be stolen. Mitigate first, then investigate.',
            },
            {
              id: 'd',
              text: 'Rotate the database password and leave the rule for the owner to review in the morning.',
              correct: false,
              why: 'The database stays exposed to the internet for hours. Remove the exposure first.',
            },
          ],
        },
      ],
      debrief: [
        'The gap in delivery was a signal: traffic existed, so a full stop meant a trail change, not an S3 issue.',
        'Event history kept the management events even while the trail was stopped. The role session name and the source identity tied the change to a person.',
        'The ci-deploy change on port 443 was normal deploy noise, and the later session joined after the change.',
        'The first action closed the exposure. An SCP that denies `StopLogging` and an organization trail prevent the gap next time. The full leaked-credential response is lesson 32.7.',
      ],
      explanation:
        'Find the change in the audit trail by resource and time, tie the session to a person, and close the exposure before the root-cause work.',
    },
    {
      id: '30.8.r4',
      type: 'choice',
      exercise: 'recall',
      proofs: ['b'],
      prompt: 'Which design stops the `ops-admin` role in a workload account from deleting CloudTrail log files?',
      options: [
        {
          id: 'a',
          text: 'An organization trail that delivers to a bucket in the log archive account, with S3 Object Lock in compliance mode.',
          correct: true,
          why: 'The workload role has no access to the other account, and compliance mode blocks deletion for everyone until the retain-until date.',
        },
        {
          id: 'b',
          text: 'A bucket policy in the same account that denies `s3:DeleteObject` to `ops-admin`.',
          correct: false,
          why: 'Admins in the same account can often change the bucket policy, then delete. The record must sit outside the actor reach.',
        },
        {
          id: 'c',
          text: 'S3 versioning on the trail bucket.',
          correct: false,
          why: 'Versioning keeps old versions, but a user with `s3:DeleteObjectVersion` deletes them too.',
        },
        {
          id: 'd',
          text: 'Object Lock in governance mode in the same account.',
          correct: false,
          why: 'Governance mode lets users with `s3:BypassGovernanceRetention` delete objects. An admin role often has it.',
        },
      ],
      explanation:
        'Tamper resistance comes from separation: another account, and a lock that nobody can bypass. Tamper evidence (digest files) then proves the logs are complete.',
    },
    {
      id: '30.8.r5',
      type: 'choice',
      exercise: 'recall',
      proofs: ['b'],
      prompt:
        'A handler commits a refund, then calls `audit.write(event).catch(() => {})`. The process restarts 20 times a day during deploys. What happens?',
      options: [
        {
          id: 'a',
          text: 'Some refunds commit with no audit event, and nothing reports the loss.',
          correct: true,
          why: 'A crash or a failed call between the commit and the audit write loses the event. The empty catch hides the failures that do not crash.',
        },
        {
          id: 'b',
          text: 'Nothing, because the audit service retries.',
          correct: false,
          why: 'A call that never reaches the service cannot be retried by it. The caller swallows the error.',
        },
        {
          id: 'c',
          text: 'The refund rolls back if the audit write fails.',
          correct: false,
          why: 'The refund already committed. The audit write runs after the transaction.',
        },
        {
          id: 'd',
          text: 'The audit event is written twice.',
          correct: false,
          why: 'There is no retry, so duplicates do not occur. Loss is the risk.',
        },
      ],
      explanation:
        'Write the audit event in the same transaction as the change, or through an outbox. Then the change and its record commit together.',
    },
  ],
  checklist: [
    'Does the spec list the audit events: authentication, privilege, admin, restricted reads, exports, config, deletions, and agent actions?',
    'Does each event have actor, action, target, tenant, time, source, and outcome?',
    'Can the actor of an action change or delete its own record (app DB role, ops role, same account)?',
    'Do alerts fire on `StopLogging`, selector changes, and delivery gaps?',
    'Is the audit write in the same transaction as the change?',
  ],
  glossary: [
    'audit-log',
    'audit-event',
    'audit-actor',
    'on-behalf-of',
    'tamper-evidence',
    'tamper-resistance',
    'worm-storage',
    's3-object-lock',
    'hash-chain',
    'cloudtrail-management-events',
    'cloudtrail-data-events',
    'cloudtrail-event-history',
    'log-file-integrity-validation',
    'advanced-event-selectors',
  ],
};
