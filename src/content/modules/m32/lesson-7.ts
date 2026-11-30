import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'leaked-credential',
    term: 'Leaked credential',
    definition:
      'A secret, such as a cloud access key, that people outside the team can read, for example in a public repository. Treat it as used by an attacker from the moment of the leak.',
    aws: 'IAM user access key (AKIA…)',
    gcp: 'Service account key',
    azure: 'Service principal client secret',
  },
  {
    id: 'containment',
    term: 'Containment',
    definition:
      'The response step that stops an attacker from acting further: the leaked key, every credential made from it, and every identity that the attacker created.',
  },
  {
    id: 'derived-credential',
    term: 'Derived credential',
    definition:
      'A credential made with a leaked credential: a session token from `GetSessionToken`, a role session from `AssumeRole`, or a new key. It can keep working after the original key is deactivated.',
  },
  {
    id: 'attacker-persistence',
    term: 'Persistence (attacker)',
    definition:
      'Access that an attacker creates to come back after the first credential is revoked. Examples: a new IAM user, an access key, a role that trusts an outside account, or a function.',
  },
  {
    id: 'evidence-copy',
    term: 'Evidence copy',
    definition:
      'A copy of the audit logs and attacker resources, made before cleanup, in a separate security account. It records who collected what and when, so it can support the scope and any legal duty.',
  },
  {
    id: 'awareness-time',
    term: 'Awareness time',
    definition:
      'The time when the organization became aware of a personal-data breach. Legal deadlines such as the GDPR 72 hours count from it, so the IC records it in the timeline.',
  },
  {
    id: 'quarantine-policy',
    term: 'Quarantine policy',
    definition:
      'A managed policy that AWS attaches to an IAM user whose key it found exposed. It denies a list of high-risk actions only, so it is not full containment.',
    aws: 'AWSCompromisedKeyQuarantineV3 (the version number changes over time)',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd32-credential-paths',
    title: 'What still works after the key is deactivated',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'key', kind: 'external', label: 'Leaked key', sub: 'AKIA… ci-deployer', col: 0, row: 1 },
      { id: 'user', kind: 'process', label: 'IAM user', sub: 'ci-deployer', col: 1, row: 1 },
      { id: 'sess', kind: 'note', label: 'Session token', sub: 'ASIA…, ≤ 36 h', col: 2, row: 0 },
      { id: 'role', kind: 'process', label: 'Role session', sub: 'deploy-prod', col: 2, row: 1 },
      { id: 'newu', kind: 'external', label: 'support-backup', sub: 'own access key', col: 2, row: 2 },
      { id: 'apis', kind: 'service', label: 'AWS APIs', col: 3, row: 1 },
    ],
    edges: [
      { id: 'k', from: 'key', to: 'user', kind: 'sync', label: 'signs' },
      { id: 'u1', from: 'user', to: 'sess', kind: 'sync', label: 'STS session' },
      { id: 'u2', from: 'user', to: 'role', kind: 'sync', label: 'AssumeRole' },
      { id: 'u3', from: 'user', to: 'newu', kind: 'sync', label: 'CreateUser' },
      { id: 'a1', from: 'sess', to: 'apis', kind: 'sync' },
      { id: 'a2', from: 'role', to: 'apis', kind: 'sync' },
      { id: 'a3', from: 'newu', to: 'apis', kind: 'sync' },
    ],
    steps: [
      {
        caption: 'Deactivate the key. Calls signed directly with the AKIA key now fail.',
        active: ['key', 'user', 'k'],
        failed: ['k'],
      },
      {
        caption: 'Session tokens from `GetSessionToken` still work, up to 36 hours. A deny-all policy on the user stops them, because AWS checks the user policies on each call.',
        active: ['sess', 'u1', 'a1'],
        packet: 'a1',
      },
      {
        caption: 'Role sessions from `AssumeRole` use the role policies, not the user policies. Revoke the active sessions on each role that the key assumed.',
        active: ['role', 'u2', 'a2'],
        packet: 'a2',
      },
      {
        caption: 'A user that the attacker created has its own key. It does not depend on `ci-deployer` at all. Contain it separately.',
        active: ['newu', 'u3', 'a3'],
        packet: 'a3',
      },
    ],
  },
  {
    id: 'd32-evidence-order',
    title: 'Keep evidence before cleanup',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'trail', kind: 'service', label: 'Check trail', sub: 'still logging?', col: 0, row: 0 },
      { id: 'copy', kind: 'datastore', label: 'Copy logs', sub: 'security account', col: 1, row: 0 },
      { id: 'rec', kind: 'note', label: 'Record resources', sub: 'IDs, Regions', col: 2, row: 0 },
      { id: 'snap', kind: 'datastore', label: 'EBS snapshots', sub: 'if forensics need', col: 3, row: 0 },
      { id: 'stop', kind: 'service', label: 'Stop instances', col: 3, row: 1 },
      { id: 'term', kind: 'process', label: 'Terminate first', col: 0, row: 1 },
      { id: 'lost', kind: 'note', label: 'Evidence lost', col: 1, row: 1 },
    ],
    edges: [
      { id: 'e1', from: 'trail', to: 'copy', kind: 'sync' },
      { id: 'e2', from: 'copy', to: 'rec', kind: 'sync' },
      { id: 'e3', from: 'rec', to: 'snap', kind: 'sync' },
      { id: 'e4', from: 'snap', to: 'stop', kind: 'sync' },
      { id: 'e5', from: 'term', to: 'lost', kind: 'sync' },
    ],
    steps: [
      {
        caption: 'Check that the trail still logs. Without an organization trail and an SCP, the attacker can call `StopLogging`.',
        active: ['trail'],
      },
      {
        caption: 'Copy the CloudTrail and S3 data event logs for the window to the security account.',
        active: ['trail', 'copy', 'e1'],
        packet: 'e1',
      },
      {
        caption: 'Record every attacker resource: instance IDs, users, keys, roles, and Regions. Snapshot volumes if forensics need them.',
        active: ['rec', 'snap', 'e2', 'e3'],
      },
      {
        caption: 'Then stop or terminate the instances.',
        active: ['stop', 'e4'],
        packet: 'e4',
      },
      {
        caption: 'If you terminate first, the volumes and the instance metadata are gone, and the scope has gaps.',
        active: ['term', 'lost', 'e5'],
        failed: ['term', 'lost'],
      },
    ],
  },
  {
    id: 'd32-scope-tree',
    title: 'Follow every derived identity',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'key', kind: 'external', label: 'Leaked key', sub: 'AKIA…', col: 0, row: 1 },
      { id: 'sess', kind: 'note', label: 'Session token', sub: 'ASIA…, 02:01', col: 1, row: 0 },
      { id: 'cu', kind: 'service', label: 'CreateUser', sub: 'us-east-1', col: 1, row: 2 },
      { id: 'role', kind: 'note', label: 'Role session', sub: 'deploy-prod', col: 2, row: 0 },
      { id: 'get', kind: 'service', label: 'GetObject ×14', sub: 'exports-prod', col: 2, row: 1 },
      { id: 'nk', kind: 'note', label: 'support-backup', sub: 'new access key', col: 2, row: 2 },
      { id: 'ri', kind: 'service', label: 'RunInstances ×64', sub: '3 Regions', col: 3, row: 0 },
    ],
    edges: [
      { id: 't1', from: 'key', to: 'sess', kind: 'sync' },
      { id: 't2', from: 'key', to: 'cu', kind: 'sync' },
      { id: 't3', from: 'sess', to: 'role', kind: 'sync', label: 'AssumeRole' },
      { id: 't4', from: 'sess', to: 'get', kind: 'sync' },
      { id: 't5', from: 'cu', to: 'nk', kind: 'sync' },
      { id: 't6', from: 'role', to: 'ri', kind: 'sync' },
    ],
    steps: [
      {
        caption: 'Search by the leaked key ID in every Region. IAM calls such as `CreateUser` are in `us-east-1`.',
        active: ['key', 'cu', 't2'],
      },
      {
        caption: 'Follow the session token by its own `ASIA…` key ID. It read 14 objects from the export bucket.',
        active: ['sess', 'get', 't1', 't4'],
        packet: 't4',
      },
      {
        caption: 'The session token assumed the role `deploy-prod`. Follow the role session by its session name. It launched GPU instances in 3 Regions.',
        active: ['sess', 'role', 'ri', 't3', 't6'],
        packet: 't6',
      },
      {
        caption: 'Follow the new user and its key. It is persistence: it works after every other credential is gone.',
        active: ['cu', 'nk', 't5'],
        failed: ['nk'],
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '32.7',
  title: 'Security incident drill: leaked cloud credential',
  minutes: 25,
  objectives: [
    'Order the response to a leaked cloud key: revoke, keep evidence, scope its use from the audit trail, rotate, and decide notification.',
    'Predict which credentials still work after the key is deactivated: session tokens, role sessions, and keys that the attacker made.',
  ],
  pretest: [
    {
      id: '32.7.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'An attacker used a leaked IAM user key to call `sts:GetSessionToken` at 02:01. You deactivate the key at 03:15. What happens to the session token?',
      options: [
        {
          id: 'a',
          text: 'It keeps working until it expires, up to 36 hours after 02:01, unless a deny policy on the user blocks it.',
          correct: true,
          why: 'Deactivating the key does not end temporary credentials made from it. AWS checks the user policies on each call, so a deny-all policy on the user stops them.',
        },
        {
          id: 'b',
          text: 'It stops at once, because it came from the key.',
          correct: false,
          why: 'Temporary credentials are separate from the key that created them. This mistake leaves the attacker active after "containment".',
        },
        {
          id: 'c',
          text: 'It stops after the default 1 hour.',
          correct: false,
          why: '1 hour is the default for role sessions. `GetSessionToken` defaults to 12 hours and allows up to 36 hours.',
        },
        {
          id: 'd',
          text: 'It works only for read calls.',
          correct: false,
          why: 'It has the permissions of the user, with limits on IAM and STS calls without MFA. It can still launch instances and read buckets.',
        },
      ],
      explanation: 'Contain the key and every credential made from it. A deny-all policy on the user covers its session tokens.',
    },
    {
      id: '32.7.p2',
      type: 'choice',
      exercise: 'recall',
      prompt: 'A leaked key was pushed to a public repository 80 minutes ago. Is removing the commit from Git history a containment action?',
      options: [
        {
          id: 'a',
          text: 'No. Copies of the commit already exist, and automated scanners find keys within minutes.',
          correct: true,
          why: 'Scanners clone public repositories within minutes of a push. The key is known, so only revoking it stops its use.',
        },
        {
          id: 'b',
          text: 'Yes, if you force-push within 2 hours.',
          correct: false,
          why: 'No safe window exists. Scanners act faster, and forks and caches keep the old commit.',
        },
        {
          id: 'c',
          text: 'Yes, if the repository becomes private.',
          correct: false,
          why: 'Making the repository private does not delete the copies that others already took.',
        },
        {
          id: 'd',
          text: 'Yes, because AWS ignores keys in deleted commits.',
          correct: false,
          why: 'AWS does not know where the caller got the key. A valid signature is accepted.',
        },
      ],
      explanation: 'Clean the history later for hygiene. Containment is the revocation of the key and its derived credentials.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'At 03:12 UTC, AWS Health sends `AWS_RISK_CREDENTIALS_EXPOSED` for an access key of the IAM user `ci-deployer` in the production account. An agent commit pushed the key in a `.env` file to a public repository at 01:47. AWS attached its quarantine policy to the user at 03:10.',
    },
    {
      kind: 'p',
      text: 'GuardDuty is on in all Regions and shows `CryptoCurrency:EC2/BitcoinTool.B!DNS` in 3 Regions. CloudTrail shows `GetCallerIdentity` at 01:53 from an unknown IP, then `GetSessionToken`, `CreateUser support-backup`, `CreateAccessKey`, and 64 `RunInstances` calls for GPU instances.',
    },
    {
      kind: 'p',
      text: '`ci-deployer` can read the `exports-prod` bucket, which holds customer CSV exports. S3 data events are on for that bucket.',
    },
  ],
  segments: [
    {
      id: '32.7.s1',
      heading: 'Contain the key and what it made',
      blocks: [
        {
          kind: 'p',
          text: 'Treat a {{term:leaked-credential|leaked credential}} as used from the moment of the leak. {{term:containment|Containment}} starts with the key: deactivate it, but do not delete it yet. A deactivated key can be turned on again if a critical job breaks, and you can still search for its ID.',
        },
        { kind: 'diagram', diagramId: 'd32-credential-paths', caption: 'Step through each credential path and its stop control.' },
        {
          kind: 'list',
          items: [
            'Attach a deny-all inline policy to the user. It stops the {{term:derived-credential|derived}} session tokens, valid up to 36 hours.',
            'Revoke the active sessions on each role that the key assumed. AWS adds an inline deny with an `aws:TokenIssueTime` condition.',
            'Contain each identity that the attacker created, with the same steps.',
          ],
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'The {{term:quarantine-policy|quarantine policy}} denies a list of high-risk actions only. Reads of your buckets can still work. Do not count it as containment.',
        },
        {
          kind: 'ask',
          question: 'Why does the deny-all policy on `ci-deployer` not stop the role session?',
          answer:
            'A role session uses the policies of the role, not of the user who assumed it. You must revoke the sessions on the role itself.',
        },
      ],
    },
    {
      id: '32.7.s2',
      heading: 'Keep evidence before you clean up',
      blocks: [
        {
          kind: 'p',
          text: 'Check that CloudTrail still logs. An attacker can call `StopLogging` unless an {{term:organization-trail|organization trail}} and an {{term:service-control-policy|SCP}} protect it (lesson 30.8). Then make an {{term:evidence-copy|evidence copy}} of the CloudTrail and S3 data event logs in the security account.',
        },
        { kind: 'diagram', diagramId: 'd32-evidence-order', caption: 'Step through the evidence order and the cost of terminating first.' },
        {
          kind: 'p',
          text: 'Record every attacker resource: instance IDs, users, keys, roles, and Regions. Snapshot the EBS volumes of attacker instances if forensics need them, then stop or terminate the instances. Record who collected what, and when.',
        },
      ],
    },
    {
      id: '32.7.s3',
      heading: 'Scope from the audit trail',
      blocks: [
        {
          kind: 'p',
          text: 'Search by `userIdentity.accessKeyId` in every Region. Event history is per Region, and IAM events are in `us-east-1`. An organization trail with Athena or CloudTrail Lake searches all Regions at once.',
        },
        {
          kind: 'artifact',
          artifact: {
            title: 'CloudTrail data event made with a derived session token (shortened)',
            language: 'json',
            lines: [
              '{"userIdentity":{"type":"IAMUser","arn":"arn:aws:iam::111122223333:user/ci-deployer",',
              '   "accessKeyId":"ASIAZ3EXAMPLESESS01","userName":"ci-deployer",',
              '   "sessionContext":{"attributes":{"creationDate":"2026-11-30T02:01:44Z","mfaAuthenticated":"false"}}},',
              ' "eventTime":"2026-11-30T02:36:10Z","eventSource":"s3.amazonaws.com","eventName":"GetObject",',
              ' "awsRegion":"eu-west-1","sourceIPAddress":"203.0.113.77","eventCategory":"Data",',
              ' "requestParameters":{"bucketName":"exports-prod","key":"exports/2026-11/customers-eu.csv"}}',
            ],
          },
        },
        {
          kind: 'p',
          text: 'Then follow the derived identities: the `ASIA…` key IDs from `GetSessionToken`, the role sessions from `AssumeRole`, and the users and keys that the attacker created.',
        },
        { kind: 'diagram', diagramId: 'd32-scope-tree', caption: 'Step through the tree from the leaked key to each action.' },
        {
          kind: 'list',
          items: [
            'Look for {{term:attacker-persistence|persistence}}: `CreateUser`, `CreateAccessKey`, `CreateLoginProfile`, `AttachUserPolicy`, `CreateRole`, `UpdateAssumeRolePolicy`, new functions, and new key pairs.',
            'For data access, read the S3 data events. If data events were off, you cannot prove that nobody read the data, so treat it as read.',
            'GuardDuty is regional. A Region with GuardDuty off shows no findings, which is not the same as no attack.',
          ],
        },
      ],
    },
    {
      id: '32.7.s4',
      heading: 'Remove persistence, rotate, and decide notification',
      blocks: [
        {
          kind: 'p',
          text: 'Delete the attacker users, keys, roles, and resources after the evidence is safe. Replace the credential: move the CI job to {{term:oidc-federation-ci|OIDC federation}} with a role (lesson 27.3). Do not create a new long-lived key in the same place. Rotate the secrets that the user could read.',
        },
        {
          kind: 'p',
          text: 'If personal data was read, GDPR requires notice to the supervisory authority without undue delay. Where feasible, it is within 72 hours of the {{term:awareness-time|awareness time}}, unless the breach is unlikely to cause risk (lesson 30.7).',
        },
        {
          kind: 'p',
          text: 'Customer contracts can set their own deadlines. Legal and the security lead decide. The IC records the awareness time, 03:12, and the decision with its evidence.',
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'Close the incident only when every derived identity is removed. A rotated key with an attacker user still active is an open incident.',
        },
      ],
    },
  ],
  worked: {
    title: 'The first 30 minutes of the ci-deployer response',
    problem: [
      {
        kind: 'p',
        text: 'You are the IC. The security on-call is the operations lead. Order the first 30 minutes after the 03:12 notice.',
      },
    ],
    steps: [
      { text: '03:15: deactivate the key, and attach a deny-all inline policy to `ci-deployer`.', fade: 0 },
      { text: '03:20: check that the organization trail logs, and copy the logs for 01:40–now to the security account.', fade: 1 },
      {
        text: '03:25: search CloudTrail in all Regions for the key ID, then for each derived ID. The key made `GetSessionToken` at 02:01, and `CreateUser support-backup` and `CreateAccessKey` in `us-east-1`. The session token assumed `deploy-prod`, and that role session ran `RunInstances` in 3 Regions.',
        fade: 2,
      },
      { text: 'Contain the derived credentials: deny-all on `support-backup`, deactivate its key, and revoke the active sessions of `deploy-prod`.', fade: 1 },
      { text: 'Record the attacker instances, snapshot their volumes, then terminate them.', fade: 0 },
      {
        text: 'Read the S3 data events: 14 `GetObject` calls on `exports-prod` from the attacker IP, so personal data was read. Tell legal, with the awareness time 03:12.',
        fade: 0,
      },
    ],
    result:
      'Containment covers the key, its session token, the role sessions, and the attacker user. The evidence is safe before cleanup, and legal has the awareness time and the evidence of data access.',
  },
  failureModes: [
    {
      title: 'The key is off, but the sessions continue',
      symptom: 'Attacker calls continue after "containment".',
      signals:
        'After 03:15, CloudTrail shows `GetObject` calls with an `ASIA…` key, `userIdentity.type` = `IAMUser`, and a session created at 02:01. `RunInstances` continues from an `assumed-role/deploy-prod` session.',
      fix: 'Attach a deny-all policy to the user. Revoke the active sessions of every role that the key assumed.',
    },
    {
      title: 'Scope in one Region only',
      symptom: 'The incident report misses most of the attacker activity.',
      signals: 'A search in `eu-west-1` shows 6 events. The bill shows GPU instance hours in 3 other Regions. `CreateUser` does not appear, because it is in `us-east-1`.',
      fix: 'Search all Regions, or query the organization trail with Athena or CloudTrail Lake.',
    },
    {
      title: 'Rotate and close',
      symptom: 'The attacker comes back hours after the incident closed.',
      signals: 'A new key for `ci-deployer`, and the incident closes at 04:00. At 09:30, the `support-backup` key calls `RunInstances`.',
      fix: 'Find all persistence before closing. Close only when every derived identity is removed.',
    },
  ],
  drill: {
    id: '32.7.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'e'],
    prompt:
      'An agent wrote this containment script for the `ci-deployer` leak. Mark the lines that lose evidence, miss scope, or repeat the leak.',
    artifact: {
      title: 'contain-ci-deployer.sh (agent: sec-agent), INC-7004',
      language: 'shell',
      lines: [
        '#!/usr/bin/env bash',
        'set -euo pipefail',
        'KEY=AKIAZ3EXAMPLELEAK01',
        '# 1. Stop the leaked key (reversible)',
        'aws iam update-access-key --user-name ci-deployer --access-key-id "$KEY" --status Inactive',
        '# 2. Block session tokens made from the key',
        'aws iam put-user-policy --user-name ci-deployer --policy-name deny-all-inc7004 \\',
        '  --policy-document \'{"Version":"2012-10-17","Statement":[{"Effect":"Deny","Action":"*","Resource":"*"}]}\'',
        '# 3. Find what the key did',
        'aws cloudtrail lookup-events --region eu-west-1 \\',
        '  --lookup-attributes AttributeKey=AccessKeyId,AttributeValue="$KEY" \\',
        '  --start-time 2026-11-30T01:40:00Z --output json > key-events.json',
        '# 4. Clean up attacker resources',
        'for r in us-east-1 ap-south-1 sa-east-1; do',
        '  ids=$(aws ec2 describe-instances --region "$r" --filters Name=instance-type,Values=p4d.24xlarge,p5.48xlarge \\',
        "    --query 'Reservations[].Instances[].InstanceId' --output text)",
        '  [ -n "$ids" ] && aws ec2 terminate-instances --region "$r" --instance-ids $ids',
        'done',
        'aws iam detach-user-policy --user-name support-backup --policy-arn arn:aws:iam::aws:policy/AdministratorAccess',
        'aws iam delete-access-key --user-name support-backup --access-key-id "$(aws iam list-access-keys --user-name support-backup --query \'AccessKeyMetadata[0].AccessKeyId\' --output text)"',
        'aws iam delete-user --user-name support-backup',
        '# 5. Restore CI',
        "NEW=$(aws iam create-access-key --user-name ci-deployer --query 'AccessKey.[AccessKeyId,SecretAccessKey]' --output text)",
        "printf 'AWS_ACCESS_KEY_ID=%s\\nAWS_SECRET_ACCESS_KEY=%s\\n' $NEW > .env",
        'git add .env && git commit -m "ci: rotate deploy key" && git push',
      ],
    },
    defects: [
      {
        lines: [10],
        title: 'The scope search covers one Region',
        why: 'Event history is per Region. A search in `eu-west-1` misses the IAM events in `us-east-1`, such as `CreateUser`, and the `RunInstances` calls in other Regions. It also follows only the AKIA key, not the derived `ASIA…` keys.',
        fix: 'Loop over all enabled Regions, or query the organization trail with Athena or CloudTrail Lake. Then search again for each derived key ID and session name.',
      },
      {
        lines: [17, 19, 20, 21],
        title: 'Cleanup runs before any evidence is kept',
        why: 'The script terminates instances and deletes the attacker user and key before it records or snapshots anything. The volumes, the instance metadata, and the user details are gone, and the scope has gaps.',
        fix: 'First copy the logs to the security account and record each resource. Snapshot the volumes, then stop the instances. Attach a deny-all policy to `support-backup` and deactivate its key. Delete the user after the evidence is safe.',
      },
      {
        lines: [23, 24, 25],
        title: 'A new long-lived key goes into the same leak path',
        why: 'The script makes a new access key and commits it in `.env` to the same repository. The leak repeats in minutes. A long-lived key for CI is the root problem.',
        fix: 'Move the CI job to OIDC federation with a role and short sessions. Delete the IAM user key path, and add secret scanning that blocks pushes with keys.',
      },
    ],
    decoys: [
      {
        lines: [5],
        why: '`update-access-key --status Inactive` is correct for the first step. You can undo it if a critical job breaks, and the key ID stays searchable.',
      },
      {
        lines: [7, 8],
        why: 'A deny-all inline policy on the user is correct. It stops the session tokens made from the key, which deactivation alone does not stop.',
      },
    ],
    explanation:
      'The first two steps are correct, so the script looks careful. Then it searches one Region, destroys the evidence, and writes a new key to the path that leaked the first one.',
  },
  retrieval: [
    {
      id: '32.7.r1',
      type: 'drill',
      exercise: 'drill',
      proofs: ['e', 'a', 'b'],
      prompt:
        'Incident drill, no hints. You receive the AWS Health notice for `ci-deployer` at 03:12. Lead the response from the first page to the notification decision.',
      steps: [
        {
          id: 's1',
          situation: [
            {
              kind: 'artifact',
              artifact: {
                title: 'Signals at 03:13',
                language: 'log',
                lines: [
                  'AWS Health 03:12 AWS_RISK_CREDENTIALS_EXPOSED user/ci-deployer key AKIAZ3EXAMPLELEAK01 (github.com, public)',
                  'GuardDuty HIGH CryptoCurrency:EC2/BitcoinTool.B!DNS us-east-1, ap-south-1, sa-east-1',
                  'CloudTrail 02:30 AccessDenied s3:PutObject role/report-exporter 10.0.4.17 (known job, misconfigured since 11-28)',
                  'CloudTrail 02:52 ConsoleLogin user/m.ito MFA=true sourceIPAddress=198.51.100.14 (office VPN)',
                ],
              },
            },
          ],
          prompt: 'What do you declare first?',
          options: [
            {
              id: 'a',
              text: 'SEV1 security incident. Page the security on-call, and name an IC, an operations lead, and a scribe.',
              correct: true,
              why: 'A leaked production key with active attacker resources is a security exposure, and it may include personal data. The highest dimension wins.',
            },
            {
              id: 'b',
              text: 'SEV3: AWS already attached the quarantine policy.',
              correct: false,
              why: 'The quarantine policy denies a list of actions only. The attacker had more than an hour of full access before it.',
            },
            {
              id: 'c',
              text: 'SEV2, and investigate the `AccessDenied` errors first.',
              correct: false,
              why: 'The errors come from a known internal role and a private IP since 11-28. They are a false lead.',
            },
            {
              id: 'd',
              text: 'Lock the account of `m.ito`, who logged in at 02:52.',
              correct: false,
              why: 'The login used MFA from the office VPN. Nothing links it to the leaked key. It is noise.',
            },
          ],
        },
        {
          id: 's2',
          situation: [
            {
              kind: 'p',
              text: '03:15. The key is still active. The team proposes four first actions.',
            },
          ],
          prompt: 'Which first action do you approve?',
          options: [
            {
              id: 'a',
              text: 'Deactivate the key and attach a deny-all policy to `ci-deployer`. Then check the trail and copy the logs.',
              correct: true,
              why: 'This stops the key and its session tokens, and it keeps the evidence before any cleanup.',
            },
            {
              id: 'b',
              text: 'Create a new key for `ci-deployer`, delete the old key, and close the incident.',
              correct: false,
              why: 'The session tokens, the role sessions, and the `support-backup` user keep working. Deleting the key also makes it harder to search.',
            },
            {
              id: 'c',
              text: 'Force-push the repository to remove the `.env` commit.',
              correct: false,
              why: 'Copies of the commit already exist. The key stays valid until you revoke it.',
            },
            {
              id: 'd',
              text: 'Terminate all GPU instances first, to stop the cost.',
              correct: false,
              why: 'The attacker can launch new ones with the working credentials, and the evidence on the volumes is lost.',
            },
          ],
        },
        {
          id: 's3',
          situation: [
            {
              kind: 'artifact',
              artifact: {
                title: 'Organization trail query: all events of AKIAZ3EXAMPLELEAK01 and its derived IDs, 4 Regions (300 records, summary)',
                language: 'log',
                lines: [
                  '01:53 us-east-1  GetCallerIdentity   AKIAZ3EXAMPLELEAK01  203.0.113.77',
                  '02:01 us-east-1  GetSessionToken     AKIAZ3EXAMPLELEAK01  -> ASIAZ3EXAMPLESESS01 (36h)',
                  '02:04 us-east-1  CreateUser          AKIAZ3EXAMPLELEAK01  support-backup',
                  '02:04 us-east-1  CreateAccessKey     AKIAZ3EXAMPLELEAK01  support-backup -> AKIAZ3EXAMPLEPERS01',
                  '02:05 us-east-1  AttachUserPolicy    AKIAZ3EXAMPLELEAK01  support-backup AdministratorAccess',
                  '02:20 us-east-1  AssumeRole          ASIAZ3EXAMPLESESS01  role/deploy-prod session "ci-7781" (12h)',
                  '02:22-02:48 ap-south-1, sa-east-1, us-east-1  RunInstances x64  role/deploy-prod "ci-7781"',
                  '02:31-02:40 eu-west-1  GetObject x14 exports-prod  ASIAZ3EXAMPLESESS01  203.0.113.77',
                  '03:10 us-east-1  AttachUserPolicy (AWS) ci-deployer AWSCompromisedKeyQuarantineV3',
                ],
              },
            },
          ],
          prompt: 'Which identities still need containment after the step 2 actions?',
          options: [
            {
              id: 'a',
              text: 'The `support-backup` user and its key, and the `deploy-prod` role sessions.',
              correct: true,
              why: 'The deny-all on `ci-deployer` covers its session token. The new user has its own key and admin rights, and the role session uses role policies for up to 12 hours.',
            },
            {
              id: 'b',
              text: 'None: the deny-all policy on `ci-deployer` stops everything that came from it.',
              correct: false,
              why: 'It stops calls made as `ci-deployer`. The role session and the new user are other principals with their own policies.',
            },
            {
              id: 'c',
              text: 'Only the session token `ASIAZ3EXAMPLESESS01`.',
              correct: false,
              why: 'The deny-all already covers it. The new user and the role sessions remain active.',
            },
            {
              id: 'd',
              text: 'The `report-exporter` role with the `AccessDenied` errors.',
              correct: false,
              why: 'It does not appear in the key events. It is the misconfigured internal job from the noise.',
            },
          ],
        },
        {
          id: 's4',
          situation: [
            {
              kind: 'p',
              text: '03:40. All derived identities are contained, and the evidence is in the security account. The 14 objects read from `exports-prod` are CSV files with customer names and email addresses of EU customers.',
            },
          ],
          prompt: 'What do you record about notification?',
          options: [
            {
              id: 'a',
              text: 'Personal data was read. Tell legal and the security lead now, with the awareness time 03:12 and the 14 objects. They decide the authority notice within 72 hours.',
              correct: true,
              why: 'The S3 data events prove access to personal data. The 72-hour GDPR window counts from awareness, so legal needs the facts now.',
            },
            {
              id: 'b',
              text: 'Wait for full forensics before telling legal.',
              correct: false,
              why: 'The deadline counts from awareness, not from the end of forensics. Legal can notify in phases.',
            },
            {
              id: 'c',
              text: 'No notification: the attacker wanted GPU instances, not data.',
              correct: false,
              why: 'The data events show 14 reads of customer files. The motive does not change the duty.',
            },
            {
              id: 'd',
              text: 'Post the details on the public status page now.',
              correct: false,
              why: 'Legal and the security lead approve external text for a security incident. Early details can help an attacker or be wrong.',
            },
          ],
        },
      ],
      debrief: [
        'The `AccessDenied` errors and the MFA console login were noise. The key events from the organization trail gave the real scope.',
        'Deactivation stopped the key. The deny-all policy stopped its session token. The role sessions and the attacker user needed their own actions.',
        'The evidence was copied before cleanup, so the scope and the data access are provable.',
        'The awareness time and the evidence of data access went to legal, who own the notification decision.',
      ],
      explanation:
        'Contain every credential path, keep the evidence, scope across all Regions, and give legal the facts and the awareness time.',
    },
    {
      id: '32.7.r2',
      type: 'order',
      exercise: 'order',
      proofs: ['e'],
      prompt: 'Put the response to a leaked cloud key in order.',
      items: [
        { id: 'a', text: 'Deactivate the key and attach a deny-all policy to the user.' },
        { id: 'b', text: 'Check that the trail logs, and copy the logs to the security account.' },
        { id: 'c', text: 'Scope the use of the key and its derived credentials in all Regions.' },
        { id: 'd', text: 'Contain the derived credentials and the attacker identities.' },
        { id: 'e', text: 'Record and snapshot the attacker resources, then remove them.' },
        { id: 'f', text: 'Replace the credential with federation, and decide notification with legal.' },
      ],
      explanation: 'Stop the bleeding, keep the evidence, find everything, remove everything, then fix the cause and the duties.',
    },
    {
      id: '32.7.r3',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      multiple: true,
      prompt:
        'An IAM user key leaked. The attacker made a session token, assumed a role, and created a new user with a key. You deactivate the leaked key only. Which credentials still work? Select all that apply.',
      options: [
        { id: 'a', text: 'The session token from `GetSessionToken`.', correct: true, why: 'It stays valid until it expires, up to 36 hours, unless a deny policy on the user blocks it.' },
        { id: 'b', text: 'The role session from `AssumeRole`.', correct: true, why: 'It uses the role policies and lasts until it expires, unless you revoke the role sessions.' },
        { id: 'c', text: 'The access key of the user that the attacker created.', correct: true, why: 'It belongs to another user and does not depend on the leaked key at all.' },
        { id: 'd', text: 'The leaked key itself.', correct: false, why: 'An inactive key fails authentication on every call.' },
      ],
      explanation: 'Deactivation stops one path of four. Contain the session token, the role session, and the attacker user separately.',
    },
    {
      id: '32.7.r4',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c', 'b'],
      justify: true,
      prompt:
        'The CI job of `ci-deployer` must deploy again after the incident. Which credential do you approve for it? Give your reason.',
      options: [
        {
          id: 'a',
          text: 'OIDC federation: the CI job exchanges its signed token for a role session of 1 hour, limited to the deploy repository and branch.',
          correct: true,
          why: 'No long-lived secret exists to leak. The role trust limits which repository and branch can deploy, and each session expires by itself.',
        },
        {
          id: 'b',
          text: 'A new access key, stored as an encrypted CI secret and rotated every 90 days.',
          correct: false,
          why: 'It is better than a file in Git. But a long-lived key can still leak through logs, forks, or another agent commit, and it stays valid for up to 90 days.',
        },
        {
          id: 'c',
          text: 'A new access key in `.env`, with the repository made private.',
          correct: false,
          why: 'It repeats the leak path. A private repository can become public, and every clone holds the key.',
        },
        {
          id: 'd',
          text: 'The access key of an admin user, used only during deploys.',
          correct: false,
          why: 'It adds far more privilege to the same leak risk. A leak then gives full control of the account.',
        },
      ],
      explanation:
        'Fix the class of problem, not the instance. A federated role with short sessions removes the long-lived key that leaked.',
    },
  ],
  checklist: [
    'Containment covers the key, its session tokens, the role sessions, and the identities that the attacker created.',
    'Evidence is copied and recorded before anything is deleted or terminated.',
    'The scope search covers all Regions and follows every derived identity.',
    'The replacement credential is short-lived (federation), not a new long-lived key.',
    'The notification decision has an owner, the awareness time, and the evidence of data access.',
  ],
  glossary: [
    'leaked-credential',
    'containment',
    'derived-credential',
    'attacker-persistence',
    'evidence-copy',
    'awareness-time',
    'quarantine-policy',
  ],
};
