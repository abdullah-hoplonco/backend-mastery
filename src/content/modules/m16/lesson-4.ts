import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'iam-role',
    term: 'IAM role',
    definition:
      'An identity with no password and no long-lived keys. A trusted principal assumes it and gets temporary credentials. A role has a trust policy and permissions policies.',
    aws: 'IAM role',
    gcp: 'Service account (with impersonation)',
    azure: 'Managed identity, service principal',
  },
  {
    id: 'trust-policy',
    term: 'Trust policy',
    definition:
      'The resource-based policy on a role that says who can assume it: an account, a role, a cloud service, or an identity provider, plus conditions.',
    aws: 'Role trust policy (`AssumeRolePolicyDocument`)',
    gcp: 'IAM policy on the service account (Service Account Token Creator)',
    azure: 'Federated identity credential, app role assignment',
  },
  {
    id: 'aws-sts',
    term: 'AWS STS',
    definition:
      'The AWS Security Token Service. It checks the trust policy of a role and returns temporary credentials for it.',
    aws: 'AWS Security Token Service',
    gcp: 'IAM Service Account Credentials API, Security Token Service',
    azure: 'Microsoft Entra ID token endpoint',
  },
  {
    id: 'temporary-credentials',
    term: 'Temporary credentials',
    definition:
      'An access key ID, a secret key, and a session token that expire, by default after 1 hour for a role. Nobody needs to rotate them, because they end by themselves.',
  },
  {
    id: 'role-chaining',
    term: 'Role chaining',
    definition:
      'Using the credentials of one assumed role to assume a second role. AWS limits a chained session to 1 hour, whatever the maximum session duration of the role.',
  },
  {
    id: 'confused-deputy',
    term: 'Confused deputy',
    definition:
      'An attack where a trusted service with access to many customers is tricked into using its access for the wrong customer.',
  },
  {
    id: 'external-id',
    term: 'External ID',
    definition:
      'A unique value per customer that a third-party vendor must send when it assumes a customer role. The trust policy checks it with the `sts:ExternalId` condition. It prevents the confused deputy attack.',
  },
  {
    id: 'iam-passrole',
    term: 'iam:PassRole',
    definition:
      'The permission to give a role to a service, for example to a Lambda function or an EC2 instance profile. The service then acts with the permissions of that role.',
    gcp: '`iam.serviceAccounts.actAs`',
    azure: 'Managed identity assignment permission',
  },
  {
    id: 'privilege-escalation',
    term: 'Privilege escalation',
    definition:
      'A path that lets a principal get more permissions than its policies grant. Examples: pass an admin role to a function, or change its own policy.',
  },
  {
    id: 'source-identity',
    term: 'Source identity',
    definition:
      'A value set at the first role assumption, for example a user name, that stays with the session through role chaining. CloudTrail records it on every action.',
    aws: '`sts:SetSourceIdentity`, `sourceIdentity` in CloudTrail',
  },
  {
    id: 'iam-eventual-consistency',
    term: 'IAM eventual consistency',
    definition:
      'IAM changes, such as a new role or a policy edit, take seconds to reach every endpoint. A call right after the change can fail as if the change did not exist.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd16-4-role-anatomy',
    title: 'A role has two policies, and STS checks one of them',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'caller', kind: 'client', label: 'Caller', sub: 'job or person', col: 0, row: 0 },
      { id: 'sts', kind: 'service', label: 'AWS STS', sub: 'AssumeRole', col: 1, row: 0 },
      { id: 'role', kind: 'service', label: 'IAM role', sub: 'report-job', col: 2, row: 0 },
      { id: 'creds', kind: 'note', label: 'Temp creds', sub: '1 h default', col: 0, row: 1 },
      { id: 'trust', kind: 'note', label: 'Trust policy', sub: 'who can assume', col: 1, row: 1 },
      { id: 'perms', kind: 'note', label: 'Permissions', sub: 'what it can do', col: 2, row: 1 },
    ],
    edges: [
      { id: 'a1', from: 'caller', to: 'sts', kind: 'sync', label: 'AssumeRole' },
      { id: 'a2', from: 'sts', to: 'trust', kind: 'sync', label: 'check' },
      { id: 'a3', from: 'sts', to: 'creds', kind: 'reply', label: 'session' },
      { id: 'k1', from: 'trust', to: 'role', kind: 'link' },
      { id: 'k2', from: 'perms', to: 'role', kind: 'link' },
    ],
    steps: [
      {
        caption: 'The caller asks STS to assume the role. For a caller in another account, its own identity policy must also allow `sts:AssumeRole` on the role ARN.',
        active: ['caller', 'sts', 'a1'],
        packet: 'a1',
      },
      {
        caption: 'STS reads the trust policy of the role. The caller must match its principal and every condition.',
        active: ['sts', 'trust', 'role', 'a2', 'k1'],
        packet: 'a2',
      },
      {
        caption: 'STS returns temporary credentials. They expire after 1 hour by default, and after at most 12 hours.',
        active: ['sts', 'creds', 'a3'],
        packet: 'a3',
      },
      {
        caption: 'Calls with the session credentials use the permissions policies of the role, not the policies of the caller.',
        active: ['perms', 'role', 'k2'],
      },
    ],
  },
  {
    id: 'd16-4-confused-deputy',
    title: 'The confused deputy and the external ID',
    cols: 3,
    rows: 2,
    groups: [{ id: 'yours', label: 'Your account', col: 2, row: 0, w: 1, h: 2 }],
    nodes: [
      { id: 'you', kind: 'client', label: 'You', sub: 'vendor customer', col: 0, row: 0 },
      { id: 'x', kind: 'client', label: 'Customer X', sub: 'attacker', col: 0, row: 1 },
      { id: 'vendor', kind: 'external', label: 'Vendor platform', sub: 'one AWS account', col: 1, row: 0 },
      { id: 'role', kind: 'service', label: 'vendor-readonly', sub: 'IAM role', col: 2, row: 0 },
      { id: 'data', kind: 'datastore', label: 'Billing data', col: 2, row: 1 },
    ],
    edges: [
      { id: 'r1', from: 'you', to: 'vendor', kind: 'sync', label: 'role ARN' },
      { id: 'r2', from: 'x', to: 'vendor', kind: 'sync', label: 'your role ARN', labelSide: 'b' },
      { id: 'r3', from: 'vendor', to: 'role', kind: 'sync', label: 'AssumeRole' },
      { id: 'r4', from: 'role', to: 'data', kind: 'sync', label: 'read' },
    ],
    steps: [
      {
        caption: 'You register your role ARN with the vendor. The vendor gives you an external ID that is unique to your vendor tenant.',
        active: ['you', 'vendor', 'r1'],
        packet: 'r1',
      },
      {
        caption: 'Customer X registers your role ARN in its own vendor tenant. Role ARNs are not secret: they appear in logs, tickets, and screenshots.',
        active: ['x', 'vendor', 'r2'],
        packet: 'r2',
      },
      {
        caption: 'With no condition, the trust policy allows the vendor account, so the vendor reads your data for customer X.',
        active: ['vendor', 'role', 'data', 'r3', 'r4'],
        packet: 'r4',
      },
      {
        caption: 'With `sts:ExternalId` in the trust policy, the vendor sends the external ID of customer X. It does not match, so STS denies the call.',
        active: ['vendor', 'role', 'r3'],
        failed: ['r3'],
      },
    ],
  },
  {
    id: 'd16-4-passrole-path',
    title: 'PassRole on * turns a deploy role into an admin',
    cols: 4,
    rows: 1,
    nodes: [
      { id: 'ci', kind: 'client', label: 'ci-builder', sub: 'deploy role', col: 0, row: 0 },
      { id: 'fn', kind: 'service', label: 'New function', sub: 'Lambda', col: 1, row: 0 },
      { id: 'admin', kind: 'service', label: 'ops-admin', sub: 'admin policy', col: 2, row: 0 },
      { id: 'tgt', kind: 'datastore', label: 'All resources', sub: 'any account data', col: 3, row: 0 },
    ],
    edges: [
      { id: 'p1', from: 'ci', to: 'fn', kind: 'sync', label: 'CreateFunction' },
      { id: 'p2', from: 'fn', to: 'admin', kind: 'sync', label: 'runs as' },
      { id: 'p3', from: 'admin', to: 'tgt', kind: 'sync', label: 'any action' },
    ],
    steps: [
      {
        caption: '`ci-builder` creates a function and passes `ops-admin` as its execution role. `iam:PassRole` on `*` allows any role.',
        active: ['ci', 'fn', 'p1'],
        packet: 'p1',
      },
      {
        caption: '`ops-admin` trusts `lambda.amazonaws.com`, so Lambda assumes it for the new function.',
        active: ['fn', 'admin', 'p2'],
        packet: 'p2',
      },
      {
        caption: '`ci-builder` invokes the function. The code runs with admin permissions and can do anything in the account.',
        active: ['admin', 'tgt', 'p3'],
        failed: ['tgt'],
        packet: 'p3',
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '16.4',
  title: 'Roles, trust, and privilege escalation',
  minutes: 25,
  objectives: [
    'Find a wide trust policy, a missing external ID, and a PassRole escalation path in an agent-written IAM config.',
    'State who can assume a role from its trust policy principal and conditions.',
    'Order the steps of an escalation path from a low-privilege principal to an admin role.',
  ],
  pretest: [
    {
      id: '16.4.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A trust policy has `"Principal": { "AWS": "arn:aws:iam::111122223333:root" }` and no condition. Who can assume the role?',
      options: [
        {
          id: 'a',
          text: 'Any user or role in account 111122223333 whose own identity policy allows `sts:AssumeRole` on this role.',
          correct: true,
          why: '`:root` in a principal means the whole account. The account then decides, with its own policies, which principals may call.',
        },
        {
          id: 'b',
          text: 'Only the root user of account 111122223333.',
          correct: false,
          why: 'This is a common reading of the ARN, and it is wrong. The `:root` principal trusts the account, not only its root user.',
        },
        {
          id: 'c',
          text: 'Nobody, because the policy has no condition.',
          correct: false,
          why: 'Conditions are optional. Without one, every principal that matches the principal element can assume the role.',
        },
      ],
      explanation:
        'Read a trust principal as "this account decides". Trust one role ARN when only one caller needs access.',
    },
    {
      id: '16.4.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A CI role has `lambda:CreateFunction`, `lambda:InvokeFunction`, and `iam:PassRole` on `*`. The account has a role `ops-admin` with `AdministratorAccess` that trusts `lambda.amazonaws.com`. What can the CI role do?',
      options: [
        {
          id: 'a',
          text: 'Run any code as `ops-admin`, so it is an admin.',
          correct: true,
          why: 'It can create a function with `ops-admin` as the execution role, invoke it, and act as admin from inside the function.',
        },
        {
          id: 'b',
          text: 'Only manage Lambda functions.',
          correct: false,
          why: 'This reads the actions one by one. Together, the actions let the role borrow the permissions of any role that trusts Lambda.',
        },
        {
          id: 'c',
          text: 'Nothing more, because `ops-admin` does not trust the CI role.',
          correct: false,
          why: 'The CI role does not assume `ops-admin`. Lambda assumes it, and `ops-admin` trusts Lambda.',
        },
      ],
      explanation: 'PassRole on `*` with a create action on a service is an escalation path to every role that trusts that service.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'A cost-monitoring vendor needs read access to billing data. An agent creates the role `vendor-readonly`. Its trust policy names the vendor AWS account as the principal and has no condition.',
    },
    {
      kind: 'p',
      text: 'Any customer of the vendor who knows the role ARN can ask the vendor to read your account. Three weeks later, CloudTrail shows `AssumeRole` calls on the role from the vendor account at 3 times the expected rate. Some session names are not from your tenant.',
    },
  ],
  segments: [
    {
      id: '16.4.s1',
      heading: 'A role has two policies',
      blocks: [
        {
          kind: 'p',
          text: 'An {{term:iam-role|IAM role}} has permissions policies that say what the role can do. It also has a {{term:trust-policy|trust policy}}, a resource-based policy on the role. The trust policy says who can call `sts:AssumeRole`.',
        },
        {
          kind: 'p',
          text: '{{term:aws-sts|AWS STS}} checks the trust policy and returns {{term:temporary-credentials|temporary credentials}}. The default session is 1 hour. The maximum session duration of a role is a setting from 1 to 12 hours. {{term:role-chaining|Role chaining}} is limited to 1 hour.',
        },
        { kind: 'diagram', diagramId: 'd16-4-role-anatomy', caption: 'Step through one role assumption.' },
      ],
    },
    {
      id: '16.4.s2',
      heading: 'Trust principals and their reach',
      blocks: [
        {
          kind: 'table',
          head: ['Principal form', 'Who can assume', 'Condition to require'],
          rows: [
            ['`"AWS": "arn:aws:iam::111122223333:root"`', 'Any principal in that account that its own policies allow', '`sts:ExternalId` for a vendor; `aws:PrincipalArn` to narrow'],
            ['`"AWS": "arn:aws:iam::111122223333:role/deployer"`', 'That one role', 'None required'],
            ['`"Service": "lambda.amazonaws.com"`', 'Lambda, for a principal in your account that can pass the role', '`aws:SourceArn` or `aws:SourceAccount` where the service supports them'],
            ['`"Federated": "<OIDC or SAML provider ARN>"`', 'Users or workloads with a token from that identity provider ({{term:oidc|OIDC}} or SAML, 14.2)', 'Audience and subject claims'],
            ['`"AWS": "*"`', 'Every principal in every AWS account', 'A strong condition, such as `aws:PrincipalOrgID`; otherwise never'],
          ],
        },
        {
          kind: 'ask',
          question: 'A trust policy uses `"AWS": "*"` with the condition `aws:PrincipalArn` like `arn:aws:iam::*:role/ci-*`. Who can assume the role?',
          answer:
            'Anybody. The `*` in the account part matches every AWS account. An attacker creates a role named `ci-anything` in its own account and assumes your role. Use `aws:PrincipalOrgID` or exact account IDs.',
        },
      ],
    },
    {
      id: '16.4.s3',
      heading: 'The confused deputy',
      blocks: [
        {
          kind: 'p',
          text: 'A vendor uses one AWS account to access many customers. Without a check, customer X can give the vendor your role ARN. The vendor then acts for customer X with your permissions. This is the {{term:confused-deputy|confused deputy}} problem.',
        },
        { kind: 'diagram', diagramId: 'd16-4-confused-deputy', caption: 'Step through the attack and the fix.' },
        {
          kind: 'p',
          text: 'The fix is the `sts:ExternalId` condition. The vendor makes one unique {{term:external-id|external ID}} per customer tenant and always sends it. For a cloud service principal, the fix is the `aws:SourceArn` or `aws:SourceAccount` condition.',
        },
      ],
    },
    {
      id: '16.4.s4',
      heading: 'PassRole and other escalation paths',
      blocks: [
        {
          kind: 'p',
          text: '{{term:iam-passrole|`iam:PassRole`}} lets a principal give a role to a service, such as a Lambda function or an EC2 instance profile. With `lambda:CreateFunction` and `iam:PassRole` on `*`, a developer can run code as any role that trusts Lambda. This is {{term:privilege-escalation|privilege escalation}}.',
        },
        { kind: 'diagram', diagramId: 'd16-4-passrole-path', caption: 'Step through the escalation path.' },
        {
          kind: 'table',
          head: ['Action', 'Why it escalates'],
          rows: [
            ['`iam:CreatePolicyVersion`, `iam:SetDefaultPolicyVersion`', 'Rewrites a policy that is already attached to the caller'],
            ['`iam:AttachRolePolicy`, `iam:PutRolePolicy`', 'Attaches admin permissions to a role the caller can use'],
            ['`iam:UpdateAssumeRolePolicy`', 'Adds the caller to the trust policy of a stronger role'],
            ['`iam:CreateAccessKey` on another user', 'Creates keys for a user with more permissions'],
          ],
        },
        {
          kind: 'p',
          text: 'Limit PassRole to named role ARNs, and add `iam:PassedToService` so the role can go to one service only. Require a permissions boundary on new roles with the `iam:PermissionsBoundary` condition on `iam:CreateRole`.',
        },
      ],
    },
    {
      id: '16.4.s5',
      heading: 'Evidence in the audit trail',
      blocks: [
        {
          kind: 'table',
          head: ['CloudTrail field in an AssumeRole event', 'Review question it answers'],
          rows: [
            ['`userIdentity` (type, `accountId`, `arn`)', 'Who called? For a cross-account call, the type is `AWSAccount` with the caller account ID.'],
            ['`requestParameters.roleArn`', 'Which role was assumed?'],
            ['`requestParameters.roleSessionName`', 'Which job or person started the session?'],
            ['`requestParameters.externalId`', 'Did the vendor send the external ID?'],
            ['`sourceIdentity`', 'Which person is behind a chain of roles?'],
            ['`sourceIPAddress`, `eventTime`', 'From where, and when?'],
          ],
        },
        {
          kind: 'p',
          text: 'A session name links actions to a job. A {{term:source-identity|source identity}}, set with `sts:SetSourceIdentity`, stays with the session through role chaining. Require it in trust policies for human access, so every action links back to a person.',
        },
        {
          kind: 'ask',
          question: 'Why is the session name alone not enough to link an action to a person?',
          answer:
            'The caller chooses the session name, and it changes at each step of a role chain. A source identity is set once, cannot change in later sessions, and CloudTrail records it on every action.',
        },
      ],
    },
  ],
  worked: {
    title: 'Find the escalation path of a CI role',
    problem: [
      {
        kind: 'p',
        text: 'The CI role `ci-builder` in account 123456789012 has `lambda:CreateFunction`, `lambda:InvokeFunction`, and `iam:PassRole` on `*`. Find the escalation path, and write the fix.',
      },
    ],
    steps: [
      { text: 'List the IAM-changing and PassRole actions of the role: `iam:PassRole` on `*`. It has no other IAM action.', fade: 0 },
      { text: 'List the roles that trust `lambda.amazonaws.com`: `app-fn-orders`, `app-fn-mail`, and `ops-admin`.', fade: 1 },
      { text: 'Find the most privileged of them: `ops-admin`, with `AdministratorAccess`.', fade: 0 },
      { text: 'Order the path: create a function, pass `ops-admin` as its role, invoke it, and act as admin from the function code.', fade: 1 },
      {
        text: 'Write the fix: allow `iam:PassRole` only on `arn:aws:iam::123456789012:role/app-fn-*`, with `iam:PassedToService` equal to `lambda.amazonaws.com`.',
        fade: 2,
      },
      { text: 'Check the fix: `ops-admin` does not match `app-fn-*`, so the role can no longer pass it. The deploys of `app-fn-*` still work.', fade: 0 },
    ],
    result:
      'One wildcard on PassRole made the CI role an admin. A named role pattern and a service condition close the path and keep the deploys working.',
  },
  failureModes: [
    {
      title: 'IAM change not visible yet',
      symptom: 'A deploy creates a role and a function in one run. The function create fails, and a rerun passes.',
      signals:
        '`InvalidParameterValueException: The role defined for the function cannot be assumed by Lambda.` It appears a few seconds after the `CreateRole` event in CloudTrail.',
      fix: 'This is {{term:iam-eventual-consistency|IAM eventual consistency}}. Retry with backoff (05.7), or create the role in an earlier deploy step.',
    },
    {
      title: 'Session expires in a long job',
      symptom: 'A 3-hour export job fails after about 60 minutes.',
      signals:
        '`ExpiredToken: The security token included in the request is expired`. When the job asks for 4 hours, STS returns `The requested DurationSeconds exceeds the 1 hour session limit for roles assumed by role chaining.`',
      fix: 'Assume the target role directly from the base identity, with a maximum session duration that fits. Or refresh the credentials during the job.',
    },
    {
      title: 'Unexpected assumers',
      symptom: 'A role is used by callers that nobody approved.',
      signals:
        'CloudTrail `AssumeRole` events for the role from an account that is not on the allow list, or with no `externalId` in `requestParameters`.',
      fix: 'Narrow the trust principal. Add `sts:ExternalId` or `aws:PrincipalOrgID`. Review all sessions of the role in the time window, and what each one did.',
    },
  ],
  drill: {
    id: '16.4.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt:
      'An agent opened a pull request with four IAM roles. The vendor is a third-party SaaS. CI runners are roles named `ci-*` in your organization. Mark each defect.',
    artifact: {
      title: 'iam/roles.json (agent PR #57)',
      language: 'json',
      lines: [
        '// Agent PR #57: "IAM roles for vendor access, CI, and the orders function"',
        '// 1a. Role vendor-readonly: trust policy',
        '{',
        '  "Version": "2012-10-17",',
        '  "Statement": [{',
        '    "Effect": "Allow",',
        '    "Principal": { "AWS": "arn:aws:iam::999988887777:root" },',
        '    "Action": "sts:AssumeRole"',
        '  }]',
        '}',
        '// 1b. Role vendor-readonly: permissions policy',
        '{',
        '  "Version": "2012-10-17",',
        '  "Statement": [{',
        '    "Effect": "Allow",',
        '    "Action": ["ce:Get*", "ce:Describe*", "cur:DescribeReportDefinitions"],',
        '    "Resource": "*"',
        '  }]',
        '}',
        '// 2. Role ci-builder: permissions policy (CI deploys the app-* functions)',
        '{',
        '  "Version": "2012-10-17",',
        '  "Statement": [',
        '    {',
        '      "Effect": "Allow",',
        '      "Action": ["lambda:CreateFunction", "lambda:UpdateFunctionCode", "lambda:InvokeFunction"],',
        '      "Resource": "arn:aws:lambda:eu-west-1:123456789012:function:app-*"',
        '    },',
        '    {',
        '      "Effect": "Allow",',
        '      "Action": "iam:PassRole",',
        '      "Resource": "*"',
        '    }',
        '  ]',
        '}',
        '// 3. Role deploy-target: trust policy (CI runners assume it)',
        '{',
        '  "Version": "2012-10-17",',
        '  "Statement": [{',
        '    "Effect": "Allow",',
        '    "Principal": { "AWS": "*" },',
        '    "Action": "sts:AssumeRole",',
        '    "Condition": { "StringLike": { "aws:PrincipalArn": "arn:aws:iam::*:role/ci-*" } }',
        '  }]',
        '}',
        '// 4. Role orders-fn: trust policy (Lambda execution role)',
        '{',
        '  "Version": "2012-10-17",',
        '  "Statement": [{',
        '    "Effect": "Allow",',
        '    "Principal": { "Service": "lambda.amazonaws.com" },',
        '    "Action": "sts:AssumeRole"',
        '  }]',
        '}',
      ],
    },
    defects: [
      {
        lines: [6, 7, 8],
        title: 'Security: vendor trust with no external ID',
        why: 'The trust allows the whole vendor account with no condition. Any other vendor customer who learns the role ARN can make the vendor read your billing data. This is the confused deputy attack.',
        fix: 'Add `"Condition": { "StringEquals": { "sts:ExternalId": "<ID the vendor gave your tenant>" } }`. Use the exact role ARN that the vendor documents as principal, if it has one.',
      },
      {
        lines: [31, 32],
        title: 'Security: iam:PassRole on every role',
        why: 'With `lambda:CreateFunction`, the CI role can pass any role that trusts Lambda, including admin roles. Code in the new function then runs as that role.',
        fix: 'Set `Resource` to `arn:aws:iam::123456789012:role/app-fn-*` and add `"Condition": { "StringEquals": { "iam:PassedToService": "lambda.amazonaws.com" } }`.',
      },
      {
        lines: [41, 43],
        title: 'Security: trust open to every AWS account',
        why: 'The `*` in the account part of `aws:PrincipalArn` matches any account. An attacker creates a role named `ci-x` in its own account and assumes `deploy-target`.',
        fix: 'Add `"aws:PrincipalOrgID": "o-…"` to the condition, or list the exact CI account IDs in the principal.',
      },
    ],
    decoys: [
      {
        lines: [51],
        why: 'A Lambda execution role must trust `lambda.amazonaws.com`. Only a principal in this account with `iam:PassRole` on this role can attach it to a function, so the trust is not open to other accounts.',
      },
      {
        lines: [16, 17],
        why: 'Most Cost Explorer actions do not support resource-level permissions, so `"Resource": "*"` is the correct form. The actions are read-only.',
      },
    ],
    explanation:
      'Every defect is about who can become the role, not about what the role can do. Read each trust policy as a question: which principals, in which accounts, match this? Then check each PassRole for the roles that it can hand out.',
  },
  retrieval: [
    {
      id: '16.4.r1',
      type: 'order',
      exercise: 'order',
      proofs: ['a', 'b'],
      prompt:
        'A developer role has `iam:PassRole` on `*`, `ec2:RunInstances`, and `ssm:StartSession`. A role `data-admin` trusts `ec2.amazonaws.com` and has an instance profile. Put the escalation steps in order.',
      items: [
        { id: 'a', text: 'List the roles that trust `ec2.amazonaws.com` and find `data-admin`.' },
        { id: 'b', text: 'Launch an instance with the `data-admin` instance profile.' },
        { id: 'c', text: 'Open a shell on the instance with Session Manager.' },
        { id: 'd', text: 'Read the role credentials that the instance gets from its metadata service.' },
        { id: 'e', text: 'Call AWS APIs with the `data-admin` permissions.' },
      ],
      explanation:
        'The pattern is the same for every service: find a stronger role that trusts the service, pass it, then run code inside the service. The fix is the same too: scope PassRole.',
    },
    {
      id: '16.4.r2',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c'],
      justify: true,
      prompt: 'A SaaS security scanner needs read access to 12 of your accounts. Which access model do you approve?',
      options: [
        {
          id: 'a',
          text: 'A role in each account that trusts the vendor account, requires your tenant external ID, and has a read-only policy.',
          correct: true,
          why: 'The vendor gets temporary credentials, the external ID blocks the confused deputy, and you can remove access by deleting the role.',
        },
        {
          id: 'b',
          text: 'An IAM user with access keys in each account, sent to the vendor.',
          correct: false,
          why: 'Long-lived keys leave your control. Rotation needs the vendor, and a leak at the vendor gives access until somebody notices.',
        },
        {
          id: 'c',
          text: 'A role that trusts the vendor account with `aws:PrincipalOrgID` equal to your organization ID.',
          correct: false,
          why: 'The vendor is not in your organization, so the condition never matches and the scanner cannot assume the role.',
        },
        {
          id: 'd',
          text: 'A role that trusts the vendor account with no condition, because the vendor is trusted.',
          correct: false,
          why: 'Trust in the vendor company is not the issue. Other vendor customers can use the vendor account against you.',
        },
      ],
      explanation:
        'Third-party access uses a role, an external ID, and {{term:least-privilege|least privilege}}. Record the decision with the rejected options, because vendors often ask for keys.',
    },
    {
      id: '16.4.r3',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a', 'e'],
      prompt:
        'A job runs as role A. It assumes role B with `DurationSeconds=14400` (4 hours). Role B has a maximum session duration of 12 hours. What happens?',
      options: [
        {
          id: 'a',
          text: 'STS rejects the call, because a chained session is limited to 1 hour.',
          correct: true,
          why: 'The session of role A assumes role B, which is role chaining. STS returns "The requested DurationSeconds exceeds the 1 hour session limit for roles assumed by role chaining".',
        },
        {
          id: 'b',
          text: 'The session lasts 4 hours, because the role allows 12 hours.',
          correct: false,
          why: 'The 12-hour setting applies only when the base identity assumes the role directly, not through a chain.',
        },
        {
          id: 'c',
          text: 'The session silently lasts 1 hour, and the job fails later with `ExpiredToken`.',
          correct: false,
          why: 'With an explicit `DurationSeconds` above 1 hour, STS rejects the call at once. Without the parameter, the session gets 1 hour and expires later.',
        },
      ],
      explanation:
        'For jobs longer than 1 hour, assume the target role directly from the base identity, or refresh credentials during the job.',
    },
    {
      id: '16.4.r4',
      type: 'choice',
      exercise: 'recall',
      proofs: ['b'],
      prompt: 'Which trust policy lets exactly one role in another account of your organization assume your role?',
      options: [
        {
          id: 'a',
          text: '`"Principal": { "AWS": "arn:aws:iam::444455556666:role/deployer" }` with no condition.',
          correct: true,
          why: 'A role ARN principal trusts that one role. The other account cannot widen it.',
        },
        {
          id: 'b',
          text: '`"Principal": { "AWS": "arn:aws:iam::444455556666:root" }`.',
          correct: false,
          why: 'This trusts the whole account. Any principal there with `sts:AssumeRole` permission can assume the role.',
        },
        {
          id: 'c',
          text: '`"Principal": { "AWS": "*" }` with `aws:PrincipalOrgID` equal to your organization.',
          correct: false,
          why: 'This trusts every principal in every account of your organization, not one role.',
        },
        {
          id: 'd',
          text: '`"Principal": { "Service": "sts.amazonaws.com" }`.',
          correct: false,
          why: 'STS is not a caller. This principal does not describe the deploy role at all.',
        },
      ],
      explanation: 'Use the narrowest principal that works: one role ARN, then one account, then the organization.',
    },
    {
      id: '16.4.r5',
      type: 'choice',
      exercise: 'recall',
      proofs: ['e', 'b'],
      prompt:
        'The role `vendor-readonly` gives a third-party vendor read access to your billing data. You review this CloudTrail event on the role. Which finding is correct?',
      artifact: {
        title: 'CloudTrail event (account 123456789012)',
        language: 'json',
        lines: [
          '{',
          '  "eventVersion": "1.09",',
          '  "userIdentity": { "type": "AWSAccount", "principalId": "AROAZ7EXAMPLEVENDOR:scan-4411", "accountId": "999988887777" },',
          '  "eventTime": "2026-11-30T03:41:09Z",',
          '  "eventSource": "sts.amazonaws.com",',
          '  "eventName": "AssumeRole",',
          '  "sourceIPAddress": "203.0.113.80",',
          '  "requestParameters": {',
          '    "roleArn": "arn:aws:iam::123456789012:role/vendor-readonly",',
          '    "roleSessionName": "scan-4411",',
          '    "durationSeconds": 3600',
          '  },',
          '  "recipientAccountId": "123456789012"',
          '}',
        ],
      },
      options: [
        {
          id: 'a',
          text: 'The vendor account assumed the role with no external ID. The trust policy does not require one, so another vendor tenant may have started this session.',
          correct: true,
          why: 'The request has no `externalId` parameter, and STS allowed it. Only a trust condition on `sts:ExternalId` would block it.',
        },
        {
          id: 'b',
          text: 'The event is normal: the vendor account is trusted, and the session lasts only 1 hour.',
          correct: false,
          why: 'A short session does not prove that the call was for your tenant. One hour is enough to read all billing data.',
        },
        {
          id: 'c',
          text: 'The event shows a leaked access key of an IAM user in your account.',
          correct: false,
          why: 'The `userIdentity` type is `AWSAccount` with the vendor account ID. The caller is in the vendor account, not in yours.',
        },
      ],
      explanation:
        'Read `userIdentity` for the caller account and `requestParameters` for the external ID. Then list what the session did with its `principalId`.',
    },
  ],
  checklist: [
    'Each trust policy names the narrowest principal: one role, one account in the organization, or a service with a source condition.',
    'Every third-party role requires `sts:ExternalId`.',
    '`iam:PassRole` names role ARNs and one service with `iam:PassedToService`, never `*`.',
    'No principal can change IAM policies, trust policies, or access keys outside its own scope.',
    'The session duration fits the job, and long jobs do not use role chaining.',
  ],
  glossary: [
    'iam-role',
    'trust-policy',
    'aws-sts',
    'temporary-credentials',
    'role-chaining',
    'confused-deputy',
    'external-id',
    'iam-passrole',
    'privilege-escalation',
    'source-identity',
    'iam-eventual-consistency',
  ],
};
