import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'iam-principal',
    term: 'Principal (IAM)',
    definition:
      'The identity that sends a cloud API request: a user, a role session, a federated user, or a cloud service. Policies name principals to say who gets access.',
    aws: 'IAM principal (user, role session, service principal)',
    gcp: 'Principal (user, service account, group)',
    azure: 'Security principal (user, service principal, managed identity)',
  },
  {
    id: 'request-context',
    term: 'Request context',
    definition:
      'The facts that the cloud collects about one API request before it decides. They are the principal, the action, the resource, and condition keys such as the source IP address.',
  },
  {
    id: 'condition-key',
    term: 'Condition key',
    definition:
      'A named value in the request context that a policy can test, for example `aws:PrincipalOrgID`, `aws:SourceIp`, `aws:RequestedRegion`, or `aws:SecureTransport`.',
    aws: 'IAM condition context key',
    gcp: 'IAM Conditions attribute',
    azure: 'Azure ABAC condition attribute',
  },
  {
    id: 'implicit-deny',
    term: 'Implicit deny',
    definition:
      'The result when no policy allows a request. Every request starts as denied. Another policy can still grant access, unlike an explicit deny.',
  },
  {
    id: 'explicit-deny',
    term: 'Explicit deny',
    definition:
      'A policy statement with `"Effect": "Deny"` that matches the request. It ends the decision. No allow in any other policy can remove it.',
    aws: 'Explicit Deny statement',
    gcp: 'IAM deny policy',
    azure: 'Deny assignment',
  },
  {
    id: 'identity-based-policy',
    term: 'Identity-based policy',
    definition:
      'A permissions policy attached to a user, a group, or a role. It says which actions that identity can do on which resources.',
    aws: 'IAM identity-based policy',
    gcp: 'IAM allow policy (role binding)',
    azure: 'Azure RBAC role assignment',
  },
  {
    id: 'resource-based-policy',
    term: 'Resource-based policy',
    definition:
      'A policy attached to a resource, such as a bucket, a queue, a key, or a role trust policy. It names the principals that can act on that resource, also from other accounts.',
    aws: 'S3 bucket policy, SQS queue policy, KMS key policy, role trust policy',
    gcp: 'IAM policy on a resource',
    azure: 'Role assignment at resource scope, Key Vault access policy',
  },
  {
    id: 'permissions-boundary',
    term: 'Permissions boundary',
    definition:
      'A managed policy attached to a user or a role that sets the maximum permissions of that identity. It never grants access. An action must be allowed by both the boundary and an identity policy.',
    aws: 'IAM permissions boundary',
    gcp: 'Principal Access Boundary policy',
    azure: 'No direct equivalent (deny assignments, Azure Policy)',
  },
  {
    id: 'session-policy',
    term: 'Session policy',
    definition:
      'A policy that a caller passes when it assumes a role or federates. It limits the permissions of that one session. It never grants more than the role has.',
    aws: 'Session policy (`Policy` or `PolicyArns` in `AssumeRole`)',
  },
  {
    id: 'service-control-policy',
    term: 'Service control policy (SCP)',
    definition:
      'An organization policy that sets the maximum permissions for principals in member accounts. It never grants access. It does not apply to the management account or to service-linked roles.',
    aws: 'AWS Organizations SCP',
    gcp: 'Organization Policy constraints, IAM deny policies',
    azure: 'Azure Policy with deny effect',
  },
  {
    id: 'resource-control-policy',
    term: 'Resource control policy (RCP)',
    definition:
      'An organization policy that sets the maximum access to resources in member accounts, for supported services such as S3, STS, KMS, SQS, and Secrets Manager. It never grants access.',
    aws: 'AWS Organizations RCP',
    gcp: 'Organization Policy constraints',
    azure: 'Azure Policy',
  },
  {
    id: 'effective-permissions',
    term: 'Effective permissions',
    definition:
      'What a principal can really do. It is the grant from identity and resource policies, limited by every boundary, session policy, SCP, and RCP, minus every explicit deny.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd16-3-request-context',
    title: 'Every request becomes a request context',
    cols: 4,
    rows: 1,
    nodes: [
      { id: 'caller', kind: 'client', label: 'report-job', sub: 'role session', col: 0, row: 0 },
      { id: 'ctx', kind: 'note', label: 'Request context', sub: 'who, what, where', col: 1, row: 0 },
      { id: 'dec', kind: 'service', label: 'IAM decision', sub: 'starts as deny', col: 2, row: 0 },
      { id: 's3', kind: 'datastore', label: 'reports-tmp', sub: 'S3 bucket', col: 3, row: 0 },
    ],
    edges: [
      { id: 'e1', from: 'caller', to: 'ctx', kind: 'sync', label: 'signed call' },
      { id: 'e2', from: 'ctx', to: 'dec', kind: 'sync', label: 'evaluate' },
      { id: 'e3', from: 'dec', to: 's3', kind: 'sync', label: 'if allowed' },
    ],
    steps: [
      {
        caption: 'The job signs a request for `s3:DeleteObject` with its temporary role credentials.',
        active: ['caller', 'e1'],
        packet: 'e1',
      },
      {
        caption: 'AWS builds the request context: principal ARN, action, resource ARN, and condition keys such as `aws:SourceIp` and `aws:RequestedRegion`.',
        active: ['ctx'],
      },
      {
        caption: 'The decision starts as deny. Each policy statement matches only if its action, its resource, and all its conditions match.',
        active: ['dec', 'e2'],
        packet: 'e2',
      },
      {
        caption: 'Only an allow with no deny lets the request reach the bucket. In the scenario, the boundary does not allow the action, so the request stops here.',
        active: ['dec', 'e3'],
        failed: ['e3'],
      },
    ],
  },
  {
    id: 'd16-3-eval-flow',
    title: 'The order of the AWS policy checks',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'n1', kind: 'note', label: 'Explicit deny?', sub: 'any policy', col: 0, row: 0 },
      { id: 'n2', kind: 'note', label: 'RCPs', sub: 'resource limit', col: 1, row: 0 },
      { id: 'n3', kind: 'note', label: 'SCPs', sub: 'principal limit', col: 2, row: 0 },
      { id: 'n4', kind: 'note', label: 'Resource policy', sub: 'can grant', col: 3, row: 0 },
      { id: 'n5', kind: 'note', label: 'Identity policy', sub: 'can grant', col: 3, row: 1 },
      { id: 'n6', kind: 'note', label: 'Boundary', sub: 'limit only', col: 2, row: 1 },
      { id: 'n7', kind: 'note', label: 'Session policy', sub: 'limit only', col: 1, row: 1 },
      { id: 'n8', kind: 'service', label: 'Allow', sub: 'final decision', col: 0, row: 1 },
    ],
    edges: [
      { id: 'f1', from: 'n1', to: 'n2', kind: 'sync', label: 'no deny' },
      { id: 'f2', from: 'n2', to: 'n3', kind: 'sync', label: 'within' },
      { id: 'f3', from: 'n3', to: 'n4', kind: 'sync', label: 'within' },
      { id: 'f4', from: 'n4', to: 'n5', kind: 'sync' },
      { id: 'f5', from: 'n5', to: 'n6', kind: 'sync', label: 'granted' },
      { id: 'f6', from: 'n6', to: 'n7', kind: 'sync', label: 'within' },
      { id: 'f7', from: 'n7', to: 'n8', kind: 'sync', label: 'within' },
    ],
    steps: [
      {
        caption: 'First, AWS looks for an explicit deny in every policy type. One matching deny ends the decision as deny.',
        active: ['n1'],
        failed: ['n1'],
      },
      {
        caption: 'RCPs and SCPs on every level from the root to the account must allow the action. They set a maximum and never grant.',
        active: ['n2', 'n3', 'f1', 'f2'],
        packet: 'f2',
      },
      {
        caption: 'A resource policy or an identity policy must grant the action. With no grant, the result is an implicit deny.',
        active: ['n4', 'n5', 'f3', 'f4'],
        packet: 'f4',
      },
      {
        caption: 'The permissions boundary and the session policy limit the grant. An action outside either of them is denied.',
        active: ['n6', 'n7', 'f5', 'f6'],
        packet: 'f6',
      },
      {
        caption: 'Only a request that passes every check is allowed.',
        active: ['n8', 'f7'],
        packet: 'f7',
      },
    ],
  },
  {
    id: 'd16-3-cross-account',
    title: 'Cross-account access needs two allows',
    cols: 3,
    rows: 2,
    groups: [
      { id: 'acA', label: 'Account 111111111111', col: 0, row: 0, w: 1, h: 2 },
      { id: 'acB', label: 'Account 222222222222', col: 2, row: 0, w: 1, h: 2 },
    ],
    nodes: [
      { id: 'role', kind: 'service', label: 'role app', sub: 'caller', col: 0, row: 0 },
      { id: 'idp', kind: 'note', label: 'identity: allow', sub: 'in account A', col: 0, row: 1 },
      { id: 'bucket', kind: 'datastore', label: 'bucket-b', sub: 'S3 bucket', col: 2, row: 0 },
      { id: 'rp', kind: 'note', label: 'resource: allow', sub: 'in account B', col: 2, row: 1 },
    ],
    edges: [
      { id: 'get', from: 'role', to: 'bucket', kind: 'sync', label: 's3:GetObject' },
      { id: 'k1', from: 'idp', to: 'role', kind: 'link' },
      { id: 'k2', from: 'rp', to: 'bucket', kind: 'link' },
    ],
    steps: [
      {
        caption: 'The identity policy of `app` in account A allows `s3:GetObject` on `bucket-b/*`. This is one half.',
        active: ['role', 'idp', 'k1'],
      },
      {
        caption: 'The bucket policy in account B allows the role ARN of `app`. This is the other half, and the request succeeds.',
        active: ['bucket', 'rp', 'k2', 'get'],
        packet: 'get',
      },
      {
        caption: 'Remove the bucket policy statement. The identity policy still allows, but the request fails with "no resource-based policy allows".',
        active: ['role', 'bucket', 'get'],
        failed: ['get', 'rp'],
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '16.3',
  title: 'IAM policy evaluation',
  minutes: 25,
  objectives: [
    'Predict allow or deny for five requests from identity, resource, permissions-boundary, and organization guardrail policies, including explicit deny.',
    'State the rule for a cross-account request: both the identity policy and the resource policy must allow.',
    'Read an `AccessDenied` message and name the policy type that caused it.',
  ],
  pretest: [
    {
      id: '16.3.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A role has an identity policy that allows `s3:*` on `arn:aws:s3:::reports-tmp/*`. Its permissions boundary allows only `s3:GetObject` and `s3:PutObject`. The role calls `s3:DeleteObject` on `reports-tmp/a.csv`. What is the result?',
      options: [
        {
          id: 'a',
          text: 'Denied, because the boundary does not allow `s3:DeleteObject`.',
          correct: true,
          why: 'A boundary sets the maximum. An action must be inside both the identity grant and the boundary.',
        },
        {
          id: 'b',
          text: 'Allowed, because the identity policy allows `s3:*`.',
          correct: false,
          why: 'This mistake treats the boundary as a second grant that can only add. A boundary only removes.',
        },
        {
          id: 'c',
          text: 'Allowed, because a boundary applies only to IAM actions.',
          correct: false,
          why: 'A boundary applies to every action of the identity, in every service.',
        },
      ],
      explanation: 'Effective permissions are an intersection. A grant outside the boundary has no effect.',
    },
    {
      id: '16.3.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'An identity policy has two statements. Statement 1 allows `s3:*` on `*`. Statement 2 denies `s3:DeleteObject` on `arn:aws:s3:::prod-data/*`. The role deletes `prod-data/x`. What is the result?',
      options: [
        {
          id: 'a',
          text: 'Denied. An explicit deny wins over any allow.',
          correct: true,
          why: 'AWS checks for a matching deny first. One match ends the decision.',
        },
        {
          id: 'b',
          text: 'Allowed. The first matching statement wins.',
          correct: false,
          why: 'AWS does not evaluate statements in order. All statements are read, and a deny wins.',
        },
        {
          id: 'c',
          text: 'Allowed. The more general statement wins.',
          correct: false,
          why: 'Scope does not decide. An explicit deny always wins, wide or narrow.',
        },
      ],
      explanation: 'Statement order in a policy has no effect. Explicit deny wins everywhere.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'An agent adds a permissions boundary to every role in the data account. The same night, the report job fails with this error:',
    },
    {
      kind: 'artifact',
      artifact: {
        title: 'report-job log, 02:10',
        language: 'log',
        lines: [
          'AccessDenied: User: arn:aws:sts::111111111111:assumed-role/report-job/run-81 is not authorized to perform: s3:DeleteObject on resource: "arn:aws:s3:::reports-tmp/2026-11-29/part-0007" because no permissions boundary allows the s3:DeleteObject action',
        ],
      },
    },
    {
      kind: 'p',
      text: 'The identity policy of the role allows `s3:*` on the bucket. The agent says that a boundary "cannot remove access", and proposes to add `s3:*` on `*` to the identity policy.',
    },
  ],
  segments: [
    {
      id: '16.3.s1',
      heading: 'Request context and default deny',
      blocks: [
        {
          kind: 'p',
          text: 'For each API call, AWS builds a {{term:request-context|request context}}. It holds the {{term:iam-principal|principal}}, the action, the resource ARN, and {{term:condition-key|condition keys}} such as `aws:SourceIp`, `aws:PrincipalOrgID`, `aws:RequestedRegion`, and `aws:SecureTransport`.',
        },
        {
          kind: 'p',
          text: 'Every request starts as denied. This is the {{term:default-deny|default deny}} rule from 14.4. A statement matches only when its action, its resource, and all its conditions match. With no matching allow, the result is an {{term:implicit-deny|implicit deny}}.',
        },
        { kind: 'diagram', diagramId: 'd16-3-request-context', caption: 'Step through the denied delete from the scenario.' },
      ],
    },
    {
      id: '16.3.s2',
      heading: 'The evaluation order',
      blocks: [
        {
          kind: 'p',
          text: 'AWS checks in this order: an {{term:explicit-deny|explicit deny}} in any policy, then {{term:resource-control-policy|RCPs}}, {{term:service-control-policy|SCPs}}, {{term:resource-based-policy|resource-based policies}}, {{term:identity-based-policy|identity-based policies}}, {{term:permissions-boundary|permissions boundaries}}, and {{term:session-policy|session policies}}.',
        },
        {
          kind: 'p',
          text: 'Only identity and resource policies can grant. SCPs, RCPs, boundaries, and session policies never grant. They only set the maximum. An explicit deny anywhere ends the decision.',
        },
        { kind: 'diagram', diagramId: 'd16-3-eval-flow', caption: 'Step through the checks. A deny at any step ends the decision.' },
        {
          kind: 'notice',
          level: 'note',
          text: 'One exception applies in one account. A resource policy that names a role session ARN or an IAM user ARN directly is not limited by a boundary. A resource policy that names the role ARN is limited. Most designs name the role ARN.',
        },
        {
          kind: 'table',
          head: ['Concept', 'AWS', 'GCP', 'Azure', 'Behavior that changes a review'],
          rows: [
            ['Identity policy', 'IAM identity-based policy', 'IAM allow policy (role binding)', 'Azure RBAC role assignment', 'AWS: default deny, explicit deny wins. GCP and Azure: grants inherit down the resource hierarchy.'],
            ['Deny and boundary', 'Explicit `Deny`, permissions boundary, session policy', 'IAM deny policy, Principal Access Boundary', 'Deny assignments, Azure Policy', 'AWS evaluates all policy types in one decision. A boundary limits, it never grants.'],
            ['Policy analysis', 'IAM Access Analyzer, policy simulator', 'Policy Analyzer, Policy Troubleshooter', 'Azure Policy compliance view', 'Run the analyzer checks before merge, not after the first `AccessDenied`.'],
          ],
        },
      ],
    },
    {
      id: '16.3.s3',
      heading: 'Effective permissions as an intersection',
      blocks: [
        {
          kind: 'p',
          text: 'In one account, the grant is the union of the identity policy and the resource policy. Then every limit cuts it down: the boundary, the session policy, and the SCPs and RCPs on every level from the root to the account. The result is the {{term:effective-permissions|effective permissions}}.',
        },
        {
          kind: 'table',
          head: ['Policy', '`s3:GetObject`', '`s3:PutObject`', '`s3:DeleteObject`', '`ec2:RunInstances` in `ap-south-1`'],
          rows: [
            ['Identity: `s3:*` on the bucket, `ec2:*`', 'Allow', 'Allow', 'Allow', 'Allow'],
            ['Bucket policy (same account)', 'No statement', 'No statement', 'No statement', 'Not applicable'],
            ['Boundary: `s3:GetObject`, `s3:PutObject`, `ec2:*`', 'Within', 'Within', 'Outside', 'Within'],
            ['SCP: deny outside `eu-west-1` and `us-east-1`', 'Within', 'Within', 'Within', 'Explicit deny'],
            ['Session policy', 'None', 'None', 'None', 'None'],
            ['**Result**', '**Allow**', '**Allow**', '**Deny (boundary)**', '**Deny (SCP)**'],
          ],
        },
        {
          kind: 'ask',
          question: 'The scenario agent proposes to add `s3:*` on `*` to the identity policy. Does this fix the job?',
          answer:
            'No. The message says "no permissions boundary allows". The boundary is the limit, so a wider identity grant changes nothing for `s3:DeleteObject`. It only widens access to every other bucket. The correct fix is to add `s3:DeleteObject` on the temp bucket to the boundary, if the team agrees.',
        },
      ],
    },
    {
      id: '16.3.s4',
      heading: 'Cross-account requests',
      blocks: [
        {
          kind: 'p',
          text: 'When the principal and the resource are in different accounts, both sides must allow. The identity policy in the caller account must allow the action. The resource policy in the resource account must allow the caller. A missing side gives an implicit deny.',
        },
        { kind: 'diagram', diagramId: 'd16-3-cross-account', caption: 'Step through: two allows succeed, one allow fails.' },
        {
          kind: 'p',
          text: 'A resource policy for another account should name the exact role ARN. Add `aws:PrincipalOrgID` as a condition, so that only principals in your organization can match.',
        },
      ],
    },
    {
      id: '16.3.s5',
      heading: 'Common resource and action defects',
      blocks: [
        {
          kind: 'table',
          head: ['Action', 'Resource type', 'Correct ARN', 'Common wrong ARN'],
          rows: [
            ['`s3:ListBucket`', 'Bucket', '`arn:aws:s3:::bucket-a`', '`arn:aws:s3:::bucket-a/*`'],
            ['`s3:GetObject`, `s3:PutObject`', 'Object', '`arn:aws:s3:::bucket-a/*`', '`arn:aws:s3:::bucket-a`'],
            ['`sqs:SendMessage`', 'Queue', '`arn:aws:sqs:eu-west-1:111111111111:orders`', '`*`'],
            ['`kms:Decrypt`', 'Key', 'Key ARN, and the key policy must allow too', '`*` with no key policy change'],
          ],
        },
        {
          kind: 'list',
          items: [
            '`"Effect": "Allow"` with `NotAction` grants every other action in every service. It is almost never what the author meant.',
            '`iam:*` on `"Resource": "*"` is full admin, because the principal can grant itself anything.',
            'Some services need the resource policy too. A KMS key policy must allow use of the key, as lesson 21.5 teaches.',
          ],
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'An agent often "fixes" `AccessDenied` with a wildcard grant. Read the message first. If it names a deny or a boundary, a wider grant cannot help, and it opens access everywhere else.',
        },
      ],
    },
  ],
  worked: {
    title: 'Predict five requests by one role',
    problem: [
      {
        kind: 'p',
        text: 'Role `app` in account 111111111111 sends five requests. All buckets are in `eu-west-1`. Predict each result and the error message.',
      },
      {
        kind: 'list',
        ordered: true,
        items: [
          '`s3:GetObject` on `bucket-a/x`. Identity allows `s3:GetObject` on `bucket-a/*`.',
          '`s3:ListBucket` on `bucket-a`. Identity allows `s3:*` on `bucket-a/*` only.',
          '`s3:DeleteObject` on `bucket-a/x`. Identity allows `s3:*`. Boundary allows only `s3:GetObject` and `s3:PutObject`.',
          '`s3:GetObject` on a bucket in account 222222222222. Identity allows it. The bucket policy has no statement for `app`.',
          '`ec2:RunInstances` in `ap-south-1`. Identity allows `ec2:*`. An SCP denies all regions except `eu-west-1` and `us-east-1`.',
        ],
      },
    ],
    steps: [
      { text: 'Find any explicit deny. Only request 5 matches one: the SCP deny for `aws:RequestedRegion` = `ap-south-1`.', fade: 0 },
      { text: 'Check the SCP and RCP path for the others. Requests 1 to 4 are S3 calls in allowed regions, so the guardrails do not block them.', fade: 0 },
      { text: 'Decide same account or cross-account. Request 4 is cross-account, so the bucket policy in account 222222222222 must also allow `app`.', fade: 1 },
      { text: 'Check the grants. Request 1 matches. Request 2 has no grant, because `bucket-a/*` is an object ARN and `ListBucket` needs the bucket ARN.', fade: 0 },
      { text: 'Apply the boundary. Request 3 has a grant, but `s3:DeleteObject` is outside the boundary.', fade: 1 },
      {
        text: 'State the results. 1: allow. 2: "no identity-based policy allows". 3: "no permissions boundary allows". 4: "no resource-based policy allows". 5: explicit deny in an SCP.',
        fade: 2,
      },
    ],
    result:
      'One allow and four denials, each from a different policy type. The message for request 5 comes from EC2 as an encoded authorization message. Decode it with `aws sts decode-authorization-message` to see the SCP deny.',
  },
  failureModes: [
    {
      title: 'Wrong resource ARN',
      symptom: 'A role with "full S3 access to the bucket" cannot list the bucket.',
      signals:
        '`... is not authorized to perform: s3:ListBucket on resource: "arn:aws:s3:::bucket-a" because no identity-based policy allows the s3:ListBucket action`. The policy has only `bucket-a/*`.',
      fix: 'Put the bucket ARN and the object ARN in separate statements, with the bucket actions on the bucket ARN.',
    },
    {
      title: 'Cross-account read fails after a migration',
      symptom: 'A job that moved to a new account cannot read a bucket that it read before.',
      signals:
        '`... because no resource-based policy allows the s3:GetObject action`. The same role reads a bucket in its own account with no error.',
      fix: 'Add a bucket policy statement for the caller role ARN in the resource account, with `aws:PrincipalOrgID` as a condition.',
    },
    {
      title: 'Guardrail denial',
      symptom: 'A deploy fails on one action in every account of an OU at the same time.',
      signals:
        '`... with an explicit deny in a service control policy`. CloudTrail shows `"errorCode": "AccessDenied"` for the call. Some services, such as EC2, return an encoded message with no policy type.',
      fix: 'Check the SCP with the platform team. Do not add identity permissions: an identity grant cannot remove an explicit deny.',
    },
  ],
  drill: {
    id: '16.3.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt:
      'An agent opened a pull request to give the report job access to two buckets. Review the three policies and the claim. Mark each defect.',
    artifact: {
      title: 'iam/report-job policies (agent PR #412)',
      language: 'json',
      lines: [
        '// Agent PR #412: "Give report-job access to both report buckets"',
        '// Claim: report-job can list, read, and delete in reports-tmp (111111111111) and shared-reports (222222222222).',
        '// 1. Identity policy on role report-job, account 111111111111',
        '{',
        '  "Version": "2012-10-17",',
        '  "Statement": [',
        '    {',
        '      "Sid": "ReportsTmpObjects",',
        '      "Effect": "Allow",',
        '      "Action": ["s3:GetObject", "s3:PutObject", "s3:DeleteObject"],',
        '      "Resource": "arn:aws:s3:::reports-tmp/*"',
        '    },',
        '    {',
        '      "Sid": "ReportsTmpList",',
        '      "Effect": "Allow",',
        '      "Action": "s3:ListBucket",',
        '      "Resource": "arn:aws:s3:::reports-tmp"',
        '    },',
        '    {',
        '      "Sid": "FixAccessDenied",',
        '      "Effect": "Allow",',
        '      "Action": "s3:*",',
        '      "Resource": "*"',
        '    }',
        '  ]',
        '}',
        '// 2. Permissions boundary on role report-job',
        '{',
        '  "Version": "2012-10-17",',
        '  "Statement": [{',
        '    "Effect": "Allow",',
        '    "Action": ["s3:GetObject", "s3:PutObject", "s3:ListBucket", "logs:*"],',
        '    "Resource": "*"',
        '  }]',
        '}',
        '// 3. Bucket policy on shared-reports, account 222222222222',
        '{',
        '  "Version": "2012-10-17",',
        '  "Statement": [{',
        '    "Sid": "ReportJobRead",',
        '    "Effect": "Allow",',
        '    "Principal": { "AWS": "arn:aws:iam::111111111111:role/report-job" },',
        '    "Action": ["s3:GetObject", "s3:ListBucket"],',
        '    "Resource": ["arn:aws:s3:::shared-reports", "arn:aws:s3:::shared-reports/*"],',
        '    "Condition": { "StringEquals": { "aws:PrincipalOrgID": "o-a1b2c3d4e5" } }',
        '  }]',
        '}',
      ],
    },
    defects: [
      {
        lines: [20, 21, 22, 23],
        title: 'Security: a wildcard grant to "fix AccessDenied"',
        why: '`s3:*` on `*` lets the role read and write every bucket in the account, and every bucket in other accounts that trusts the role. The boundary hides the risk today. If somebody removes the boundary, the role can also delete buckets and change bucket policies.',
        fix: 'Delete the statement. Add a scoped statement: `s3:GetObject` on `arn:aws:s3:::shared-reports/*` and `s3:ListBucket` on `arn:aws:s3:::shared-reports`.',
      },
      {
        lines: [2],
        title: 'The claim about delete is false',
        why: 'The boundary on line 32 does not allow `s3:DeleteObject`, so delete fails in both buckets. The bucket policy in account 222222222222 also grants no delete. The nightly cleanup will fail with "no permissions boundary allows".',
        fix: 'Decide if the job must delete. If yes, add `s3:DeleteObject` on `arn:aws:s3:::reports-tmp/*` to the boundary. Correct the claim, and test each action with the policy simulator.',
      },
    ],
    decoys: [
      {
        lines: [42, 45],
        why: 'The bucket policy names one exact role ARN and requires the organization ID. This is the correct form for cross-account access.',
      },
      {
        lines: [16, 17],
        why: '`s3:ListBucket` on the bucket ARN, in its own statement, is correct. Bucket actions need the bucket ARN, not `bucket/*`.',
      },
    ],
    explanation:
      'The agent widened a grant when the real limit was the boundary. The wide grant adds risk and fixes nothing. Check every claim of the form "the role can X" against all policy types, not only the identity policy.',
  },
  retrieval: [
    {
      id: '16.3.r1',
      type: 'order',
      exercise: 'order',
      proofs: ['a'],
      prompt: 'Put the AWS policy checks in the order that AWS evaluates them for one request.',
      items: [
        { id: 'a', text: 'Look for an explicit deny in every policy type.' },
        { id: 'b', text: 'Check that resource control policies (RCPs) allow the request.' },
        { id: 'c', text: 'Check that service control policies (SCPs) allow the request.' },
        { id: 'd', text: 'Look for a grant in a resource-based policy.' },
        { id: 'e', text: 'Look for a grant in an identity-based policy.' },
        { id: 'f', text: 'Check that the permissions boundary allows the request.' },
        { id: 'g', text: 'Check that the session policy allows the request.' },
      ],
      explanation:
        'Deny first, then the organization limits, then the grants, then the identity limits. Only resource and identity policies grant.',
    },
    {
      id: '16.3.r2',
      type: 'choice',
      exercise: 'recall',
      proofs: ['e', 'b'],
      prompt:
        'A deploy log shows: `is not authorized to perform: sqs:SendMessage on resource: arn:aws:sqs:eu-west-1:333333333333:orders with an explicit deny in a resource control policy`. What is the correct next step?',
      options: [
        {
          id: 'a',
          text: 'Ask the platform team which RCP denies the call. No change to the role or the queue policy can remove it.',
          correct: true,
          why: 'An explicit deny in an RCP ends the decision. Only a change to the RCP, or to the request so that it no longer matches, can help.',
        },
        {
          id: 'b',
          text: 'Add `sqs:SendMessage` on `*` to the role.',
          correct: false,
          why: 'A grant cannot remove an explicit deny. The wider grant also opens every other queue.',
        },
        {
          id: 'c',
          text: 'Add the role to the queue policy.',
          correct: false,
          why: 'A resource policy grant also cannot remove an explicit deny.',
        },
        {
          id: 'd',
          text: 'Retry with backoff, because IAM is eventually consistent.',
          correct: false,
          why: 'An explicit deny is not a propagation delay. Retries get the same deny.',
        },
      ],
      explanation:
        'Read the end of the message. "Explicit deny in a ..." names the policy type to change. "No ... allows" names the missing grant or the limit.',
    },
    {
      id: '16.3.r3',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'Role `etl` in account A has an identity policy that allows `s3:GetObject` on `arn:aws:s3:::lake-b/*`. The bucket `lake-b` is in account B. Its bucket policy allows `s3:GetObject` to `arn:aws:iam::<account A>:role/loader` only. What happens when `etl` reads an object?',
      options: [
        {
          id: 'a',
          text: 'Implicit deny: no resource-based policy allows `etl`.',
          correct: true,
          why: 'Cross-account access needs both sides. Account B allows only `loader`, so `etl` has one half.',
        },
        {
          id: 'b',
          text: 'Allow: the identity policy allows it.',
          correct: false,
          why: 'This is true only in one account. Across accounts, the resource owner must also allow the caller.',
        },
        {
          id: 'c',
          text: 'Allow: both roles are in account A, and the bucket policy trusts account A.',
          correct: false,
          why: 'The bucket policy names one role ARN, not the account. Other roles in account A do not match.',
        },
      ],
      explanation:
        'For cross-account calls, check two documents: the caller identity policy and the resource policy in the other account.',
    },
    {
      id: '16.3.r4',
      type: 'defect',
      exercise: 'defect',
      proofs: ['b'],
      prompt: 'An agent wrote this policy "to give the reporting role everything except IAM". Mark the defect.',
      artifact: {
        title: 'iam/reporting-policy.json (agent output)',
        language: 'json',
        lines: [
          '{',
          '  "Version": "2012-10-17",',
          '  "Statement": [{',
          '    "Sid": "AllButIam",',
          '    "Effect": "Allow",',
          '    "NotAction": "iam:*",',
          '    "Resource": "*"',
          '  }]',
          '}',
        ],
      },
      defects: [
        {
          lines: [5, 6, 7],
          title: 'Allow with NotAction grants every other action',
          why: 'The statement allows every action in every service except IAM: delete databases, read all buckets, stop the audit trail, and assume other roles. A reporting role needs a few read actions.',
          fix: 'List the exact read actions and resource ARNs that the reports need. Use `NotAction` only with `Deny`, for example in a guardrail.',
        },
      ],
      explanation:
        '`Allow` with `NotAction` is close to admin. Least privilege lists what is needed, not what is excluded.',
    },
    {
      id: '16.3.r5',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'The Workloads OU has one SCP. It allows `s3:*` and `dynamodb:*` only (an allow-list SCP), and `FullAWSAccess` is detached from the OU. A role in a member account below the OU has `AdministratorAccess`. The role calls `sqs:CreateQueue`. What is the result?',
      options: [
        {
          id: 'a',
          text: 'Denied. The SCP does not allow SQS, so the maximum for the account excludes it.',
          correct: true,
          why: 'An SCP sets the maximum for every principal in the account. Actions outside an allow-list SCP are denied, whatever the identity policy says.',
        },
        {
          id: 'b',
          text: 'Allowed. `AdministratorAccess` allows all actions.',
          correct: false,
          why: 'An identity grant works only within the SCP maximum. Admin in a member account is still limited.',
        },
        {
          id: 'c',
          text: 'Allowed. SCPs apply only to IAM users, not to roles.',
          correct: false,
          why: 'SCPs apply to all users and roles in member accounts, including the root user. Only service-linked roles are not affected.',
        },
      ],
      explanation:
        'An SCP never grants, but it can remove everything that it does not allow. An allow-list SCP limits access only when `FullAWSAccess` is not also attached at that level.',
    },
  ],
  checklist: [
    'Each statement scopes actions and resources to the minimum, with no `*` resource for write actions.',
    'For cross-account access, both the identity policy and the resource policy allow it, and the resource policy names an exact role ARN.',
    'An agent fix for `AccessDenied` matches the message: a missing grant gets a scoped grant, a deny or a boundary gets a change there.',
    'Bucket ARNs and object ARNs are in the correct statements.',
    'The policy passed IAM Access Analyzer policy validation, or a policy simulator test for each claimed action, before merge.',
  ],
  glossary: [
    'iam-principal',
    'request-context',
    'condition-key',
    'implicit-deny',
    'explicit-deny',
    'identity-based-policy',
    'resource-based-policy',
    'permissions-boundary',
    'session-policy',
    'service-control-policy',
    'resource-control-policy',
    'effective-permissions',
  ],
};
