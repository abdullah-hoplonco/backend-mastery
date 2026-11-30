import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'encryption-at-rest',
    term: 'Encryption at rest',
    definition:
      'Encryption of stored data on disks, snapshots, and backups. It protects against someone who has the storage but not the key. It does not stop a caller who has both permissions.',
  },
  {
    id: 'kms-key',
    term: 'KMS key',
    definition:
      'A key that lives inside the key management service and never leaves it. Callers send data keys to it for encryption and decryption. Each use is checked and logged.',
    aws: 'AWS KMS key',
    gcp: 'Cloud KMS key',
    azure: 'Azure Key Vault key',
  },
  {
    id: 'customer-managed-key',
    term: 'Customer managed key',
    definition:
      'A KMS key that your account creates and controls. You write its key policy, its rotation, and its deletion. Cross-account use needs this kind of key.',
    aws: 'Customer managed key',
    gcp: 'Customer-managed encryption key (CMEK)',
    azure: 'Customer-managed key',
  },
  {
    id: 'aws-managed-key',
    term: 'AWS managed key',
    definition:
      'A KMS key that an AWS service creates for your account, such as `aws/s3` or `aws/rds`. Its policy is fixed, and no other account can use it.',
    gcp: 'Google-managed encryption key',
    azure: 'Microsoft-managed key',
  },
  {
    id: 'data-key',
    term: 'Data key',
    definition:
      'A symmetric key that encrypts the actual data, outside KMS. The service stores it only in encrypted form, next to the data, and keeps the plaintext form in memory for a short time.',
  },
  {
    id: 'envelope-encryption',
    term: 'Envelope encryption',
    definition:
      'A data key encrypts the data, and a KMS key encrypts the data key. To read, the service asks KMS to decrypt the data key, then decrypts the data locally.',
  },
  {
    id: 'generate-data-key',
    term: '`GenerateDataKey`',
    definition:
      'The KMS API that returns a new data key twice: in plaintext, and encrypted under the KMS key. The caller uses the plaintext and stores the encrypted copy.',
  },
  {
    id: 'key-policy',
    term: 'Key policy',
    definition:
      'The resource-based policy of one KMS key. Every key has exactly one. An IAM policy can grant use of the key only if the key policy trusts the account.',
    aws: 'KMS key policy',
    gcp: 'Cloud KMS IAM policy on the key',
    azure: 'Key Vault access policy or Azure RBAC',
  },
  {
    id: 'kms-grant',
    term: 'Grant (KMS)',
    definition:
      'A delegation of key permissions to one principal, often an AWS service such as EBS or RDS. The service creates it with `kms:CreateGrant` and uses it while the resource exists.',
  },
  {
    id: 'kms-via-service',
    term: '`kms:ViaService`',
    definition:
      'A key-policy condition that allows key use only when a named AWS service, such as S3 in one Region, makes the call for the principal.',
  },
  {
    id: 'encryption-context',
    term: 'Encryption context',
    definition:
      'Key-value pairs that KMS binds to a ciphertext. Decrypt must send the same pairs. Policies can test them, and CloudTrail records them.',
  },
  {
    id: 's3-bucket-key',
    term: 'S3 Bucket Key',
    definition:
      'An S3 setting that makes a short-lived bucket-level key from the KMS key. S3 then derives object keys from it, which cuts KMS calls by up to 99%.',
  },
  {
    id: 'sse-kms',
    term: 'SSE-KMS',
    definition:
      'S3 server-side encryption with a KMS key. Each object read needs `kms:Decrypt` on the key, so the key policy is a second access control on the data.',
    aws: 'SSE-KMS',
    gcp: 'CMEK on Cloud Storage',
    azure: 'Customer-managed keys for Azure Storage',
  },
  {
    id: 'kms-key-rotation',
    term: 'Key rotation (KMS)',
    definition:
      'KMS adds new key material on a schedule of 90 to 2,560 days (default 365) and keeps the old material. New encryptions use the new material. Old data still decrypts and is not re-encrypted.',
  },
  {
    id: 'key-pending-deletion',
    term: 'Pending deletion (KMS key)',
    definition:
      'The key state after `ScheduleKeyDeletion`. The key is unusable during a waiting period of 7 to 30 days (default 30). After it, the key and all data under it are lost for good.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd21-5-envelope',
    title: 'Envelope encryption with a data key',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'svc', kind: 'service', label: 'report service', sub: 'AES-256-GCM', col: 0, row: 0 },
      { id: 'kms', kind: 'external', label: 'AWS KMS', sub: 'key stays in HSM', col: 2, row: 0 },
      { id: 'ds', kind: 'datastore', label: 'object store', sub: 'data + enc key', col: 1, row: 1 },
    ],
    edges: [
      { id: 'k1', from: 'svc', to: 'kms', kind: 'sync', label: 'data key req' },
      { id: 'k2', from: 'kms', to: 'svc', kind: 'reply', label: 'plain+enc key', labelSide: 'b' },
      { id: 'k3', from: 'svc', to: 'ds', kind: 'sync', label: 'data + enc key' },
      { id: 'k4', from: 'ds', to: 'svc', kind: 'reply', label: 'read', labelSide: 'b' },
    ],
    steps: [
      {
        caption: 'The service calls `GenerateDataKey` for the KMS key. KMS checks the key policy and logs the call in CloudTrail.',
        active: ['svc', 'kms', 'k1'],
        packet: 'k1',
      },
      {
        caption: 'KMS returns the data key twice: in plaintext, and encrypted under the KMS key. The KMS key itself never leaves KMS.',
        active: ['svc', 'kms', 'k2'],
        packet: 'k2',
      },
      {
        caption: 'The service encrypts the data locally, removes the plaintext key from memory, and stores the ciphertext with the encrypted data key.',
        active: ['svc', 'ds', 'k3'],
        packet: 'k3',
      },
      {
        caption: 'To read, the service loads both and sends the encrypted data key to `Decrypt`. KMS checks the permission again and returns the plaintext key.',
        active: ['svc', 'ds', 'kms', 'k4', 'k1'],
        packet: 'k4',
      },
    ],
  },
  {
    id: 'd21-5-key-policy-eval',
    title: 'Who can use a KMS key',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'req', kind: 'client', label: 'caller role', sub: 'kms:Decrypt', col: 0, row: 0 },
      { id: 'kp', kind: 'note', label: 'Key policy', sub: 'names principal?', col: 1, row: 0 },
      { id: 'acct', kind: 'note', label: 'Key policy', sub: 'trusts account?', col: 2, row: 0 },
      { id: 'iam', kind: 'note', label: 'IAM policy', sub: 'allows action?', col: 3, row: 0 },
      { id: 'dn', kind: 'note', label: 'Denied', sub: 'AccessDenied', col: 0, row: 1 },
      { id: 'gr', kind: 'note', label: 'Grant', sub: 'for this caller?', col: 1, row: 1 },
      { id: 'ok', kind: 'note', label: 'Allowed', sub: 'no explicit deny', col: 3, row: 1 },
    ],
    edges: [
      { id: 'a1', from: 'req', to: 'kp', kind: 'sync', label: 'Decrypt' },
      { id: 'a2', from: 'kp', to: 'acct', kind: 'link', label: 'no' },
      { id: 'a3', from: 'acct', to: 'iam', kind: 'link', label: 'yes' },
      { id: 'a4', from: 'iam', to: 'ok', kind: 'link', label: 'yes' },
      { id: 'a5', from: 'acct', to: 'gr', kind: 'link', label: 'no' },
      { id: 'a6', from: 'gr', to: 'dn', kind: 'link', label: 'no' },
    ],
    steps: [
      {
        caption: 'A role calls `kms:Decrypt`. If the key policy names this role directly and nothing denies, the call is allowed.',
        active: ['req', 'kp', 'a1'],
        packet: 'a1',
      },
      {
        caption: 'If the key policy does not name the role, KMS checks if it trusts the account: the root statement of the account.',
        active: ['kp', 'acct', 'a2'],
      },
      {
        caption: 'With that trust, an IAM policy of the role can allow the action. Both must allow it.',
        active: ['acct', 'iam', 'ok', 'a3', 'a4'],
      },
      {
        caption: 'With no trust and no IAM path, only a grant can allow the call. With no grant, KMS denies it.',
        active: ['acct', 'gr', 'dn', 'a5', 'a6'],
        failed: ['dn'],
      },
    ],
  },
  {
    id: 'd21-5-key-states',
    title: 'KMS key states',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'en', kind: 'note', label: 'Enabled', sub: 'all use works', col: 0, row: 0 },
      { id: 'dis', kind: 'note', label: 'Disabled', sub: 'all use fails', col: 1, row: 0 },
      { id: 'pd', kind: 'note', label: 'PendingDeletion', sub: '7–30 day wait', col: 1, row: 1 },
      { id: 'del', kind: 'note', label: 'Deleted', sub: 'data lost', col: 2, row: 1 },
    ],
    edges: [
      { id: 's1', from: 'en', to: 'dis', kind: 'async', label: 'DisableKey' },
      { id: 's2', from: 'en', to: 'pd', kind: 'async', label: 'ScheduleDelete' },
      { id: 's3', from: 'pd', to: 'dis', kind: 'async', label: 'Cancel' },
      { id: 's4', from: 'pd', to: 'del', kind: 'async', label: 'wait ends' },
    ],
    failures: ['del'],
    steps: [
      {
        caption: 'Enabled: every service with permission can encrypt and decrypt.',
        active: ['en'],
      },
      {
        caption: '`DisableKey` stops every use at once. `EnableKey` reverses it. Data is safe, but every read fails while the key is disabled.',
        active: ['en', 'dis', 's1'],
        packet: 's1',
      },
      {
        caption: '`ScheduleKeyDeletion` makes the key unusable for the waiting period. `CancelKeyDeletion` returns it to Disabled, and then `EnableKey` restores use.',
        active: ['en', 'pd', 'dis', 's2', 's3'],
        packet: 's2',
      },
      {
        caption: 'When the waiting period ends, KMS deletes the key material. All data encrypted under it is lost for good.',
        active: ['pd', 'del', 's4'],
        failed: ['del'],
        packet: 's4',
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '21.5',
  title: 'Encryption at rest and key management',
  minutes: 23,
  objectives: [
    'Order the envelope-encryption steps. Find a key-policy defect.',
    'Predict the effect of disabling, deleting, or rotating a KMS key on stored data and on running services.',
    'State which threats encryption at rest stops and which it does not.',
  ],
  pretest: [
    {
      id: '21.5.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A role has `s3:GetObject` on a bucket. The bucket uses SSE-KMS with a customer managed key. The role has no KMS permission. What does `GetObject` return?',
      options: [
        {
          id: 'a',
          text: '`AccessDenied`, because S3 cannot decrypt the object for this role.',
          correct: true,
          why: 'S3 calls `kms:Decrypt` for the caller. Without permission on the key, the read fails, even with full S3 permissions.',
        },
        {
          id: 'b',
          text: 'The object, because S3 decrypts it with its own permission.',
          correct: false,
          why: 'This is how SSE-S3 works. SSE-KMS adds a check on the key for each caller.',
        },
        {
          id: 'c',
          text: 'The encrypted bytes, which the role cannot read.',
          correct: false,
          why: 'S3 does not return ciphertext for server-side encryption. It either decrypts the object or denies the request.',
        },
      ],
      explanation:
        'With SSE-KMS, the key policy is a second, separate permission on the data. That second check is the main value of encryption at rest in the cloud.',
    },
    {
      id: '21.5.p2',
      type: 'choice',
      exercise: 'predict',
      prompt: 'Automatic rotation runs on a KMS key. What happens to an object that S3 encrypted under this key two years ago?',
      options: [
        {
          id: 'a',
          text: 'It still decrypts. KMS keeps the old key material, and nothing re-encrypts the object.',
          correct: true,
          why: 'Rotation adds new material for new encryptions. The ciphertext names the material it used, so KMS finds the old one.',
        },
        {
          id: 'b',
          text: 'S3 re-encrypts it with the new key material in the background.',
          correct: false,
          why: 'Rotation does not touch stored data. To re-encrypt, you must copy each object yourself.',
        },
        {
          id: 'c',
          text: 'It becomes unreadable, so you must restore it from a backup.',
          correct: false,
          why: 'KMS never deletes old material during rotation. Rotation is safe for existing data.',
        },
      ],
      explanation:
        'Rotation limits the amount of data under one key material. It is not a response to a leak, because the old material still works.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'A cleanup script schedules deletion of 14 KMS keys with "no recent use", with a 7-day waiting period. One of them is the key of the reports bucket. Another is the key of a Multi-AZ RDS instance that a nightly job uses.',
    },
    {
      kind: 'p',
      text: 'Within minutes, S3 reads of reports fail with `KMS.KMSInvalidStateException`: the key "is pending deletion". Later, the RDS instance moves to `inaccessible-encryption-credentials-recoverable`. On day 2 the team cancels the deletion. On day 8, the data would have been lost.',
    },
  ],
  segments: [
    {
      id: '21.5.s1',
      heading: 'What encryption at rest stops',
      blocks: [
        {
          kind: 'p',
          text: '{{term:encryption-at-rest|Encryption at rest}} protects data on disks, snapshots, and backup media from someone who has the storage but not the key. It does not stop a caller who has the data permission and `kms:Decrypt`. Its value is a second, separate permission on the key, and a CloudTrail record of each key use.',
        },
        {
          kind: 'table',
          head: ['Threat', 'Stopped by encryption at rest', 'Control that stops it'],
          rows: [
            ['A disk or backup media leaves the data center', 'Yes', 'Encryption at rest'],
            ['A snapshot is shared with a wrong account', 'Yes, with a customer managed key', 'Key policy denies the other account'],
            ['A stolen app role reads the data', 'No', 'Least privilege, short sessions, detection'],
            ['SQL injection in the service', 'No', 'Parameterized queries'],
            ['A public bucket policy', 'Yes for SSE-KMS (anonymous calls cannot use a key); no for SSE-S3', 'Block Public Access'],
          ],
        },
        {
          kind: 'ask',
          question: 'An auditor asks: "Is the database safe because it is encrypted?" What is the precise answer?',
          answer:
            'Encryption at rest protects copies of the storage. The running database decrypts for every connected user. Safety against an attacker with app access depends on access control, not on encryption at rest.',
        },
      ],
    },
    {
      id: '21.5.s2',
      heading: 'Envelope encryption',
      blocks: [
        {
          kind: 'p',
          text: 'KMS `Encrypt` takes at most 4 KB, so services use {{term:envelope-encryption|envelope encryption}}. A {{term:data-key|data key}} encrypts the data, and the {{term:kms-key|KMS key}} encrypts the data key. {{term:generate-data-key|`GenerateDataKey`}} returns the data key in plaintext and in encrypted form.',
        },
        { kind: 'diagram', diagramId: 'd21-5-envelope', caption: 'Step through the write and the read.' },
        {
          kind: 'p',
          text: 'The KMS key never leaves KMS, which runs on FIPS 140-3 Level 3 HSMs. With {{term:sse-kms|SSE-KMS}}, S3 does these steps for you. An {{term:s3-bucket-key|S3 Bucket Key}} reduces the KMS calls of a bucket by up to 99%.',
        },
        {
          kind: 'ask',
          question: 'Why does S3 with SSE-KMS and no Bucket Key call KMS on every `GetObject`?',
          answer:
            'Each object has its own encrypted data key. To read the object, S3 must send that encrypted key to `Decrypt`. At 9,000 reads per second, that is 9,000 KMS calls per second against a shared quota.',
        },
      ],
    },
    {
      id: '21.5.s3',
      heading: 'Key policy and access',
      blocks: [
        {
          kind: 'p',
          text: 'Each KMS key has one {{term:key-policy|key policy}}. An IAM policy works for a key only if the key policy trusts the account. The default statement for the account root does this, and it is not public. Cross-account use needs the key policy and the IAM policy of the caller (lesson 16.3).',
        },
        { kind: 'diagram', diagramId: 'd21-5-key-policy-eval', caption: 'Step through the decision for one call.' },
        {
          kind: 'list',
          items: [
            '{{term:kms-via-service|`kms:ViaService`}} allows use only through a named service, such as `s3.us-east-1.amazonaws.com`.',
            '`kms:CallerAccount` and `aws:PrincipalOrgID` limit the accounts. Never use a wildcard account in an ARN condition.',
            '{{term:encryption-context|Encryption context}} binds a ciphertext to a purpose, for example a tenant ID.',
            'Services such as EBS and RDS use {{term:kms-grant|grants}}. Limit `kms:CreateGrant` with `kms:GrantIsForAWSResource`.',
          ],
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'Keep key admin actions, such as `PutKeyPolicy`, `DisableKey`, and `ScheduleKeyDeletion`, away from app roles. An app role with `kms:*` can make all data under the key unreadable.',
        },
      ],
    },
    {
      id: '21.5.s4',
      heading: 'Key types and key states',
      blocks: [
        {
          kind: 'p',
          text: '{{term:aws-managed-key|AWS managed keys}}, such as `aws/s3` and `aws/rds`, have a fixed policy, and no other account can use them. A {{term:customer-managed-key|customer managed key}} gives you the policy. A cross-account backup copy (lesson 21.4) needs one.',
        },
        {
          kind: 'p',
          text: '{{term:kms-key-rotation|Automatic rotation}} adds new key material every 90 to 2,560 days, default 365. Old data still decrypts and is not re-encrypted. A disabled key stops all use at once. A key {{term:key-pending-deletion|pending deletion}} is unusable for the 7 to 30 day wait, and after it the data is lost for good.',
        },
        { kind: 'diagram', diagramId: 'd21-5-key-states', caption: 'Step through the key states. Only the last step cannot be undone.' },
        {
          kind: 'notice',
          level: 'caution',
          text: 'KMS refuses a key policy that would lock out the caller from changing the policy later. Do not set `bypass_policy_lockout_safety_check = true`. It can make a key that nobody can manage.',
        },
        {
          kind: 'ask',
          question: 'In the scenario, the RDS instance kept running for a while after the key became unusable. Why did it then stop?',
          answer:
            'RDS keeps the data key in memory while the instance runs. When RDS checks the key again and cannot use it, it moves the instance to an inaccessible state. If the key stays unusable, the state becomes terminal, and only a restore helps.',
        },
      ],
    },
  ],
  worked: {
    title: 'Design the key set-up for payments data',
    problem: [
      {
        kind: 'p',
        text: 'A payments service stores files in an S3 bucket and records in RDS for PostgreSQL, both in `us-east-1`. One service role uses them. A security admin role manages keys. Design the key and its policy.',
      },
    ],
    steps: [
      {
        text: 'Create one customer managed key for payments data. Do not share it with other data sets, so the key policy describes one access boundary.',
        fade: 0,
      },
      {
        text: 'Add an admin statement for the security admin role: `kms:Create*`, `kms:Put*`, `kms:Enable*`, and so on. Give it no `kms:Decrypt`.',
        fade: 0,
      },
      {
        text: 'Add a usage statement for the service role: `kms:Decrypt` and `kms:GenerateDataKey`, with `kms:ViaService` for `s3.us-east-1.amazonaws.com` and `rds.us-east-1.amazonaws.com`.',
        fade: 1,
      },
      {
        text: 'Keep the account root statement, so that IAM policies and break-glass access work.',
        fade: 0,
      },
      {
        text: 'Turn on the S3 Bucket Key for the bucket, so S3 calls KMS about once per bucket key period, not once per object.',
        fade: 1,
      },
      {
        text: 'Turn on rotation at 365 days, and set the deletion waiting period to 30 days.',
        fade: 0,
      },
      {
        text: 'Alarm on CloudTrail `DisableKey` and `ScheduleKeyDeletion` for this key. Deny both by SCP except for the security admin role.',
        fade: 2,
      },
    ],
    result:
      'The service can use the key only through S3 and RDS, and it cannot manage the key. The admin can manage the key but cannot read data. Any attempt to disable or delete the key pages a person.',
  },
  failureModes: [
    {
      title: 'A read denied by the key',
      symptom: 'A role with full S3 permissions cannot read objects in one bucket.',
      signals:
        'S3 `GetObject` fails with `AccessDenied` and a message that the role is not authorized to perform `kms:Decrypt`. CloudTrail shows the `Decrypt` call denied.',
      fix: 'Allow `kms:Decrypt` on the key ARN in the identity policy, and check that the key policy trusts the account or names the role.',
    },
    {
      title: 'KMS throttling',
      symptom: 'At peak, reads and writes of SSE-KMS objects fail, and services that make their own data keys get errors.',
      signals:
        'SDK calls to KMS fail with `ThrottlingException: Rate exceeded`. S3 requests on SSE-KMS objects fail with throttling errors in the same minutes. The KMS `AWS/Usage` call count is near the quota.',
      fix: 'Turn on S3 Bucket Keys, cache data keys in the service, or request a quota increase (lesson 21.6).',
    },
    {
      title: 'A key pending deletion',
      symptom: 'Reads of one bucket fail, and an RDS instance becomes inaccessible.',
      signals:
        'CloudTrail shows `ScheduleKeyDeletion`. Calls fail with `KMSInvalidStateException`. The RDS status is `inaccessible-encryption-credentials-recoverable`.',
      fix: 'Run `CancelKeyDeletion` and `EnableKey`, then start the RDS instance. Restrict deletion to the admin role, and alarm on the event.',
    },
  ],
  drill: {
    id: '21.5.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt:
      'An agent wrote the key, the bucket encryption, and the app role policy for payments in account 111122223333. App roles in the dev and staging accounts of the organization must also decrypt. Review it. Mark each line that weakens access control or breaks under peak load.',
    artifact: {
      title: 'payments/kms.tf (agent output)',
      language: 'hcl',
      lines: [
        'resource "aws_kms_key" "payments" {',
        '  description             = "payments data (S3 and RDS)"',
        '  enable_key_rotation     = true',
        '  deletion_window_in_days = 30',
        '  policy = jsonencode({',
        '    Version = "2012-10-17"',
        '    Statement = [',
        '      {',
        '        Sid       = "EnableRootAccountPermissions"',
        '        Effect    = "Allow"',
        '        Principal = { AWS = "arn:aws:iam::111122223333:root" }',
        '        Action    = "kms:*"',
        '        Resource  = "*"',
        '      },',
        '      {',
        '        Sid       = "AllowAppRolesInEnvAccounts"',
        '        Effect    = "Allow"',
        '        Principal = { AWS = "*" }',
        '        Action    = ["kms:Decrypt", "kms:GenerateDataKey"]',
        '        Resource  = "*"',
        '        Condition = { ArnLike = { "aws:PrincipalArn" = "arn:aws:iam::*:role/app-*" } }',
        '      },',
        '    ]',
        '  })',
        '}',
        '',
        'resource "aws_s3_bucket_server_side_encryption_configuration" "payments" {',
        '  bucket = aws_s3_bucket.payments.id',
        '  rule {',
        '    apply_server_side_encryption_by_default {',
        '      sse_algorithm     = "aws:kms"',
        '      kms_master_key_id = aws_kms_key.payments.arn',
        '    }',
        '    bucket_key_enabled = false',
        '  }',
        '}',
        '',
        'data "aws_iam_policy_document" "app_payments" {',
        '  statement {',
        '    actions   = ["s3:GetObject", "s3:PutObject"]',
        '    resources = ["${aws_s3_bucket.payments.arn}/*"]',
        '  }',
        '  statement {',
        '    actions   = ["kms:*"]',
        '    resources = [aws_kms_key.payments.arn]',
        '  }',
        '}',
        '',
        '# Capacity: peak 9,000 GetObject/s on payments; other KMS calls in this',
        '# account and Region at peak: 3,000/s. KMS quota (Service Quotas): 10,000/s.',
      ],
    },
    defects: [
      {
        lines: [18, 21],
        title: 'Any AWS account can use the key',
        why: '`arn:aws:iam::*:role/app-*` matches a role named `app-x` in any account. An attacker creates that role in their own account and allows the key there. The key stops being a second control: if any ciphertext or encrypted data key leaks, the attacker can call `Decrypt` on it.',
        fix: 'Name the dev and staging account IDs in the principal, or add `aws:PrincipalOrgID` with the organization ID. Add `kms:ViaService` for the services that need the key.',
      },
      {
        lines: [44],
        title: 'The app role can manage and delete the key',
        why: '`kms:*` includes `ScheduleKeyDeletion`, `DisableKey`, and `PutKeyPolicy`. A bug or a stolen app credential can lock out all data under the key, or open the key to anyone.',
        fix: 'Allow only `kms:Decrypt` and `kms:GenerateDataKey`, with `kms:ViaService` for S3. Keep admin actions on the security admin role.',
      },
      {
        lines: [34, 49, 50],
        title: 'No Bucket Key on a bucket whose peak exceeds the KMS quota',
        why: 'Without a Bucket Key, each `GetObject` calls `kms:Decrypt`. 9,000 plus 3,000 other calls is 12,000 per second, above the 10,000 shared quota. Reads fail at peak.',
        fix: 'Set `bucket_key_enabled = true`. Recompute the peak KMS rate, and keep it under 50% of the quota.',
      },
    ],
    decoys: [
      {
        lines: [11, 12],
        why: 'The account root statement with `kms:*` is the default key policy statement. It lets IAM policies in this account work for the key. It is not public and is correct.',
      },
      {
        lines: [4],
        why: 'A 30-day deletion window is the maximum and the safest value. It gives the most time to cancel a wrong deletion.',
      },
    ],
    explanation:
      'Two defects are security defects with different paths: one opens the key to other accounts, the other gives key management to the app. The third is a capacity defect that the note proves with its own numbers. Read each key policy statement for principal, action, and condition, then add up the KMS calls at peak.',
  },
  retrieval: [
    {
      id: '21.5.r1',
      type: 'order',
      exercise: 'order',
      proofs: ['a'],
      prompt: 'Put the steps of envelope encryption in order, for one write and one later read.',
      items: [
        { id: 'a', text: 'The service calls `GenerateDataKey` for the KMS key.' },
        { id: 'b', text: 'KMS returns the data key in plaintext and in encrypted form.' },
        { id: 'c', text: 'The service encrypts the data locally with the plaintext data key.' },
        { id: 'd', text: 'The service stores the ciphertext with the encrypted data key, and removes the plaintext key from memory.' },
        { id: 'e', text: 'For a read, the service sends the encrypted data key to `Decrypt`.' },
        { id: 'f', text: 'The service decrypts the data locally with the returned plaintext key.' },
      ],
      explanation:
        'Only the small data key crosses to KMS. The data never does. This keeps KMS calls small and lets KMS check and log each key use.',
    },
    {
      id: '21.5.r2',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a', 'e'],
      prompt:
        'An engineer runs `DisableKey` on the customer managed key of an S3 bucket (SSE-KMS, no Bucket Key) and of a running RDS instance. What happens in the first minutes?',
      options: [
        {
          id: 'a',
          text: 'S3 reads and writes of objects under the key start to fail almost at once. The RDS instance keeps running for a while, then becomes inaccessible.',
          correct: true,
          why: 'Without a Bucket Key, S3 calls KMS on each request, so the requests fail as soon as KMS refuses the key. RDS holds the data key in memory, so it fails only when it checks the key again.',
        },
        {
          id: 'b',
          text: 'Nothing changes until the key is deleted.',
          correct: false,
          why: 'A disabled key refuses every cryptographic operation. Only stored data stays safe, not its availability.',
        },
        {
          id: 'c',
          text: 'S3 and RDS decrypt the data with the old key material from rotation.',
          correct: false,
          why: 'Rotation material belongs to the same key. A disabled key disables all its material.',
        },
        {
          id: 'd',
          text: 'The data is deleted after 7 days.',
          correct: false,
          why: 'Only `ScheduleKeyDeletion` starts a deletion countdown. A disabled key stays disabled until someone enables it.',
        },
      ],
      explanation:
        'A disable is a full outage of all data under the key, but it is reversible. A deletion becomes irreversible when the wait ends.',
    },
    {
      id: '21.5.r3',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c'],
      prompt:
        'A bucket holds payment files. Requirements: copy backups to a separate account, record every decrypt, and allow access only from the payments role. Peak is 5,000 reads per second. Which encryption do you select?',
      options: [
        {
          id: 'a',
          text: 'SSE-KMS with a customer managed key and an S3 Bucket Key.',
          correct: true,
          why: 'The key policy limits use and allows the backup account. CloudTrail logs key use. The Bucket Key keeps the KMS call rate low at peak.',
        },
        {
          id: 'b',
          text: 'SSE-S3.',
          correct: false,
          why: 'SSE-S3 gives no separate key permission and no per-use record in KMS. It protects only against stolen media.',
        },
        {
          id: 'c',
          text: 'SSE-KMS with the AWS managed key `aws/s3`.',
          correct: false,
          why: 'Its policy is fixed, so another account cannot decrypt the backup copies, and you cannot limit it to one role.',
        },
        {
          id: 'd',
          text: 'SSE-KMS with a customer managed key and no Bucket Key.',
          correct: false,
          why: 'It meets the access rules, but 5,000 `Decrypt` calls per second use much of the shared KMS quota of the Region.',
        },
      ],
      explanation:
        'A customer managed key gives the policy control. A Bucket Key keeps the per-request cost and the quota use small.',
    },
    {
      id: '21.5.r4',
      type: 'choice',
      exercise: 'recall',
      multiple: true,
      proofs: ['a'],
      prompt:
        'S3 objects use SSE-KMS, and an RDS instance uses KMS encryption. Both use the same customer managed key. Which threats does this encryption at rest stop? Select all that apply.',
      options: [
        {
          id: 'a',
          text: 'An RDS snapshot is shared by mistake with an account that the key policy does not allow.',
          correct: true,
          why: 'The other account gets the encrypted snapshot but no permission on the key, so it cannot restore or read it.',
        },
        {
          id: 'b',
          text: 'Anonymous reads through a public bucket policy.',
          correct: true,
          why: 'S3 needs a signed caller to use the KMS key. Anonymous requests to SSE-KMS objects fail.',
        },
        {
          id: 'c',
          text: 'An attacker who has the app role credentials reads the objects.',
          correct: false,
          why: 'The app role has the key permission. S3 decrypts for it like for any allowed caller.',
        },
        {
          id: 'd',
          text: 'A path traversal bug in the service returns other files.',
          correct: false,
          why: 'The service reads the files with its own permissions, so S3 decrypts them. This needs input validation and object-level checks.',
        },
      ],
      explanation:
        'Encryption at rest helps when the attacker has the data but not the key permission. When the attacker acts as an allowed caller, only access control helps.',
    },
    {
      id: '21.5.r5',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a', 'b'],
      prompt:
        'A key policy allows the role `reports-app` to call `kms:Decrypt` with the condition `kms:ViaService` = `s3.us-east-1.amazonaws.com`. An engineer uses that role from a laptop to call `kms:Decrypt` on a ciphertext blob directly. What happens?',
      options: [
        {
          id: 'a',
          text: 'KMS denies the call, because S3 did not make it.',
          correct: true,
          why: 'The condition matches only when S3 calls KMS for the principal. A direct call has no `kms:ViaService` value, so the statement does not allow it.',
        },
        {
          id: 'b',
          text: 'KMS allows it, because the role is named in the key policy.',
          correct: false,
          why: 'The statement allows the role only together with its condition. A condition that does not match means no allow.',
        },
        {
          id: 'c',
          text: 'KMS allows it, because the laptop is in the same Region.',
          correct: false,
          why: '`kms:ViaService` tests which service makes the call, not where the caller is.',
        },
      ],
      explanation:
        '`kms:ViaService` keeps a key usable only inside the service path. A leaked role session then cannot decrypt raw ciphertext from other copies.',
    },
  ],
  checklist: [
    "Each key-policy statement with principal '*' has an account or organization condition with no wildcard account.",
    'Key admin actions are separate from data use. No app role has `kms:*`.',
    'A customer managed key is used wherever cross-account copies or restores need it.',
    '`DisableKey` and `ScheduleKeyDeletion` are restricted by SCP and alarmed.',
    'At peak, the KMS request rate stays well under the quota, with Bucket Keys or data-key caching.',
  ],
  glossary: [
    'encryption-at-rest',
    'kms-key',
    'customer-managed-key',
    'aws-managed-key',
    'data-key',
    'envelope-encryption',
    'generate-data-key',
    'key-policy',
    'kms-grant',
    'kms-via-service',
    'encryption-context',
    's3-bucket-key',
    'sse-kms',
    'kms-key-rotation',
    'key-pending-deletion',
  ],
};
