import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'aws-account',
    term: 'Cloud account',
    definition:
      'The hard isolation unit of a cloud provider. It has its own identities, resource quotas per region, billing data, and blast radius.',
    aws: 'AWS account',
    gcp: 'Project',
    azure: 'Subscription',
  },
  {
    id: 'aws-organizations',
    term: 'AWS Organizations',
    definition:
      'The AWS service that groups accounts in a tree, gives them one bill, and applies organization policies such as SCPs and RCPs.',
    aws: 'AWS Organizations',
    gcp: 'Resource Manager (organization, folders, projects)',
    azure: 'Management groups',
  },
  {
    id: 'management-account',
    term: 'Management account',
    definition:
      'The account that creates the organization and pays the bill. SCPs and RCPs do not apply to it, so it must run no workloads.',
    aws: 'Management account (formerly payer account)',
    gcp: 'Organization node',
    azure: 'Tenant root management group',
  },
  {
    id: 'organizational-unit',
    term: 'Organizational unit (OU)',
    definition:
      'A folder of accounts in an organization. Policies attached to an OU apply to every account below it.',
    aws: 'Organizational unit (OU)',
    gcp: 'Folder',
    azure: 'Management group',
  },
  {
    id: 'member-account',
    term: 'Member account',
    definition: 'Any account in an organization except the management account. Organization policies apply to it.',
    aws: 'Member account',
    gcp: 'Project',
    azure: 'Subscription',
  },
  {
    id: 'log-archive-account',
    term: 'Log Archive account',
    definition:
      'A dedicated account that stores the audit logs of all accounts. Only the security team can read it, and workload admins cannot change it.',
    aws: 'Log Archive account (Control Tower)',
    gcp: 'Central logging project',
    azure: 'Central Log Analytics workspace subscription',
  },
  {
    id: 'organization-trail',
    term: 'Organization trail',
    definition:
      'One audit trail that records the API events of every account in the organization. The management account or a delegated admin account owns it. Member accounts cannot stop or delete it.',
    aws: 'CloudTrail organization trail',
    gcp: 'Aggregated log sink of Cloud Audit Logs',
    azure: 'Activity Log export at management group level',
  },
  {
    id: 'iam-identity-center',
    term: 'IAM Identity Center',
    definition:
      'The AWS service for human single sign-on to many accounts. It connects to the company identity provider and creates roles in each assigned account.',
    aws: 'AWS IAM Identity Center',
    gcp: 'Cloud Identity, Google Workspace',
    azure: 'Microsoft Entra ID',
  },
  {
    id: 'permission-set',
    term: 'Permission set',
    definition:
      'A named set of policies in IAM Identity Center. Assigned to an account, it becomes a role named `AWSReservedSSO_<name>_<suffix>` in that account.',
    aws: 'Permission set',
    gcp: 'IAM role grant at folder or project',
    azure: 'Role assignment through Entra groups',
  },
  {
    id: 'centralized-root-access',
    term: 'Centralized root access',
    definition:
      'An organization feature that lets the management account remove the root user credentials from member accounts and run privileged root tasks centrally.',
    aws: 'IAM centralized root access for member accounts',
  },
  {
    id: 'guardrail',
    term: 'Guardrail',
    definition:
      'An organization-level control that limits what any account can do or how it is set up, whatever the permissions inside the account.',
    aws: 'SCP, RCP, declarative policy',
    gcp: 'Organization Policy constraints',
    azure: 'Azure Policy (deny effect)',
  },
  {
    id: 'declarative-policy',
    term: 'Declarative policy',
    definition:
      'An organization policy that enforces a service setting in every account, for example "block public sharing of AMIs and EBS snapshots". It holds even when an admin tries to change the setting.',
    aws: 'AWS Organizations declarative policy (EC2)',
    gcp: 'Organization Policy boolean constraints',
    azure: 'Azure Policy (deny or modify effect)',
  },
  {
    id: 'service-linked-role',
    term: 'Service-linked role',
    definition:
      'A role that a cloud service creates and owns to act in your account, for example for Auto Scaling. SCPs do not restrict it.',
    aws: 'Service-linked role (`AWSServiceRoleFor*`)',
    gcp: 'Service agent',
    azure: 'First-party service principal',
  },
  {
    id: 'break-glass-access',
    term: 'Break-glass access',
    definition:
      'An emergency path that bypasses normal guardrails, used only in an incident. It must name an exact identity, need approval, and alert when somebody uses it.',
  },
  {
    id: 'policy-staging-ou',
    term: 'Policy-staging OU',
    definition:
      'An OU with test accounts that run real deploys. A new guardrail goes here first, so its breakage shows before it reaches production.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd16-5-org-tree',
    title: 'A common organization tree',
    cols: 4,
    rows: 4,
    groups: [
      { id: 'gsec', label: 'Security OU', col: 0, row: 1, w: 1, h: 2 },
      { id: 'ginf', label: 'Infrastructure OU', col: 1, row: 1, w: 1, h: 2 },
      { id: 'gprod', label: 'Workloads / Prod', col: 2, row: 1, w: 1, h: 2 },
      { id: 'gnp', label: 'Workloads / Non-prod', col: 3, row: 1, w: 1, h: 2 },
      { id: 'gsb', label: 'Sandbox OU', col: 2, row: 3, w: 1, h: 1 },
      { id: 'gsus', label: 'Suspended OU', col: 3, row: 3, w: 1, h: 1 },
    ],
    nodes: [
      { id: 'mgmt', kind: 'service', label: 'Management', sub: 'no workloads', col: 1, row: 0 },
      { id: 'idc', kind: 'external', label: 'Company IdP', sub: 'SSO users', col: 2, row: 0 },
      { id: 'log', kind: 'datastore', label: 'Log Archive', sub: 'org trail bucket', col: 0, row: 1 },
      { id: 'sec', kind: 'service', label: 'Security Tooling', sub: 'audit, findings', col: 0, row: 2 },
      { id: 'net', kind: 'service', label: 'Network', sub: 'shared VPCs', col: 1, row: 1 },
      { id: 'shared', kind: 'service', label: 'Shared services', sub: 'CI, registry', col: 1, row: 2 },
      { id: 'p1', kind: 'service', label: 'orders-prod', col: 2, row: 1 },
      { id: 'p2', kind: 'service', label: 'payments-prod', col: 2, row: 2 },
      { id: 'n1', kind: 'service', label: 'orders-dev', col: 3, row: 1 },
      { id: 'n2', kind: 'service', label: 'orders-staging', col: 3, row: 2 },
      { id: 'sb', kind: 'service', label: 'sandbox-ana', col: 2, row: 3 },
      { id: 'sus', kind: 'service', label: 'old-account', sub: 'deny all', col: 3, row: 3 },
    ],
    edges: [
      { id: 't1', from: 'p1', to: 'log', kind: 'async', label: 'org trail' },
      { id: 't2', from: 'net', to: 'log', kind: 'async' },
      { id: 't3', from: 'mgmt', to: 'log', kind: 'async', label: 'org trail' },
      { id: 'sso', from: 'idc', to: 'mgmt', kind: 'sync', label: 'SSO' },
    ],
    steps: [
      {
        caption: 'The management account owns the organization and the bill. It runs no workloads, because SCPs do not apply to it.',
        active: ['mgmt'],
      },
      {
        caption: 'The Security OU holds the Log Archive and Security Tooling accounts. The organization trail from every account writes to the Log Archive.',
        active: ['gsec', 'log', 'sec', 't1', 't2', 't3'],
        packet: 't1',
      },
      {
        caption: 'Workloads split into Prod and Non-prod OUs, so each environment gets its own guardrails and its own quotas.',
        active: ['gprod', 'gnp', 'p1', 'p2', 'n1', 'n2'],
      },
      {
        caption: 'People sign in through the company identity provider and Identity Center. They get roles in each account, not IAM users.',
        active: ['idc', 'mgmt', 'sso'],
        packet: 'sso',
      },
    ],
  },
  {
    id: 'd16-5-scp-rollout',
    title: 'Roll out a new SCP in stages',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'scp', kind: 'note', label: 'New SCP', sub: 'region deny v2', col: 0, row: 0 },
      { id: 'stg', kind: 'service', label: 'Staging OU', sub: 'test deploys', col: 1, row: 0 },
      { id: 'np', kind: 'service', label: 'Non-prod OU', col: 2, row: 0 },
      { id: 'prod', kind: 'service', label: 'Prod OU', col: 3, row: 0 },
      { id: 'pipe', kind: 'client', label: 'Test pipeline', sub: 'CreateRole, ACM', col: 1, row: 1 },
      { id: 'root', kind: 'service', label: 'Root', sub: 'all accounts', col: 3, row: 1 },
    ],
    edges: [
      { id: 'r1', from: 'scp', to: 'stg', kind: 'sync', label: 'attach' },
      { id: 'r2', from: 'stg', to: 'np', kind: 'sync', label: 'after 1 day' },
      { id: 'r3', from: 'np', to: 'prod', kind: 'sync', label: 'after 1 week' },
      { id: 'r4', from: 'prod', to: 'root', kind: 'sync', label: 'optional' },
      { id: 'run', from: 'pipe', to: 'stg', kind: 'sync', label: 'deploy' },
    ],
    steps: [
      {
        caption: 'Attach the new SCP to the policy-staging OU only. Its accounts run the same deploy pipelines as production.',
        active: ['scp', 'stg', 'r1'],
        packet: 'r1',
      },
      {
        caption: 'The test pipeline fails on `iam:CreateRole` and on an ACM certificate in `us-east-1`. The staging step catches the defect, and no team is blocked.',
        active: ['pipe', 'stg', 'run'],
        failed: ['run'],
        packet: 'run',
      },
      {
        caption: 'After the fix, move the SCP to the Non-prod OU. Watch CloudTrail for denials that name a service control policy.',
        active: ['stg', 'np', 'r2'],
        packet: 'r2',
      },
      {
        caption: 'Then attach it to the Prod OU. Attach at the root only when every OU needs it.',
        active: ['np', 'prod', 'root', 'r3', 'r4'],
        packet: 'r3',
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '16.5',
  title: 'Accounts, organizations, and guardrails',
  minutes: 25,
  objectives: [
    'Design an account structure with separate production, logging, and security accounts, and find a guardrail that blocks a needed action.',
    'Write a short spec for the account structure and four guardrails with the 06.1 template.',
    'Diagnose a guardrail incident from error messages and CloudTrail events, and select the first mitigation.',
  ],
  pretest: [
    {
      id: '16.5.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A load test in the dev environment uses 1,000 concurrent Lambda executions. Dev and production run in the same account and region. What happens to production?',
      options: [
        {
          id: 'a',
          text: 'Production functions are throttled, because both environments share the regional concurrency quota of the account.',
          correct: true,
          why: 'The default Lambda concurrency quota is 1,000 per region per account. The load test uses all of it.',
        },
        {
          id: 'b',
          text: 'Nothing, because the functions have different names.',
          correct: false,
          why: 'Quotas are per account and region, not per function name, unless a function has reserved concurrency.',
        },
        {
          id: 'c',
          text: 'Lambda raises the quota automatically for production.',
          correct: false,
          why: 'Quota increases need a request and take time. They do not happen during a load test.',
        },
      ],
      explanation: 'An account shares quotas, IAM, and the bill. Separate accounts separate all three.',
    },
    {
      id: '16.5.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'An SCP at the organization root denies every action outside `eu-west-1`. A pipeline in a member account calls `iam:CreateRole`. What happens?',
      options: [
        {
          id: 'a',
          text: 'It is denied, because IAM is a global service whose requests count as `us-east-1`.',
          correct: true,
          why: 'Global services such as IAM, Organizations, and CloudFront have `aws:RequestedRegion` = `us-east-1`. A region deny without exemptions blocks them.',
        },
        {
          id: 'b',
          text: 'It is allowed, because IAM has no region.',
          correct: false,
          why: 'IAM has no regional resources, but its API requests carry a region in the request context. The SCP condition tests that value.',
        },
        {
          id: 'c',
          text: 'It is allowed, because SCPs do not apply to IAM actions.',
          correct: false,
          why: 'SCPs apply to all actions of member account principals, including IAM.',
        },
      ],
      explanation: 'Every region deny needs exemptions for the global services.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'At 10:02, the platform team attaches a new SCP at the organization root: "deny all actions outside `eu-west-1`". Within 10 minutes, every deploy pipeline fails.',
    },
    {
      kind: 'artifact',
      artifact: {
        title: 'deploy logs, 10:04 to 10:09',
        language: 'log',
        lines: [
          'AccessDenied: User: arn:aws:sts::444455556666:assumed-role/deploy-pipeline/run-1203 is not authorized to perform: iam:CreateRole on resource: arn:aws:iam::444455556666:role/orders-fn with an explicit deny in a service control policy',
          'AccessDeniedException: User: arn:aws:sts::555566667777:assumed-role/deploy-pipeline/run-877 is not authorized to perform: acm:RequestCertificate on resource: arn:aws:acm:us-east-1:555566667777:certificate/* with an explicit deny in a service control policy',
        ],
      },
    },
    {
      kind: 'p',
      text: 'The CloudFront deploys fail on ACM certificates in `us-east-1`. New roles fail on `iam:CreateRole`. 40 deploys are blocked, and one of them is a security fix.',
    },
  ],
  segments: [
    {
      id: '16.5.s1',
      heading: 'The account is the hard boundary',
      blocks: [
        {
          kind: 'p',
          text: 'An {{term:aws-account|AWS account}} separates four things: IAM, resource quotas per account per region, billing data, and blast radius. Prod and dev in one account share all four.',
        },
        {
          kind: 'table',
          head: ['Boundary', 'Shared in one account', 'Effect of separate accounts'],
          rows: [
            ['IAM', 'A dev admin can change prod roles', 'Prod access needs a separate role assignment'],
            ['Quotas', 'Lambda concurrency (default 1,000 per region) is shared', 'A dev load test cannot throttle prod'],
            ['Billing data', 'Costs mix unless every resource has tags', 'The bill splits by account with no tags'],
            ['Blast radius', 'A leaked dev key can reach prod data', 'The key works only in its own account'],
          ],
        },
        {
          kind: 'ask',
          question: 'Why not keep one account and separate prod and dev with IAM conditions and tags?',
          answer:
            'IAM conditions need every policy to be correct, and one mistake opens prod. Quotas do not follow tags, so a dev load test still uses the prod quota. An account boundary needs no policy to be correct.',
        },
      ],
    },
    {
      id: '16.5.s2',
      heading: 'The organization tree and human access',
      blocks: [
        {
          kind: 'p',
          text: '{{term:aws-organizations|AWS Organizations}} has one {{term:management-account|management account}}, {{term:organizational-unit|organizational units}} (OUs), and {{term:member-account|member accounts}}. The management account runs no workloads, because SCPs do not apply to it.',
        },
        {
          kind: 'p',
          text: 'A common tree has a Security OU with a {{term:log-archive-account|Log Archive account}} and a Security Tooling account. It also has an Infrastructure OU, a Workloads OU with Prod and Non-prod OUs, a Sandbox OU, and a Suspended OU. An {{term:organization-trail|organization trail}} sends the API events of every account to the Log Archive.',
        },
        { kind: 'diagram', diagramId: 'd16-5-org-tree', caption: 'Step through the tree.' },
        {
          kind: 'p',
          text: 'People sign in through {{term:iam-identity-center|IAM Identity Center}}. A {{term:permission-set|permission set}} becomes a role in each assigned account. Nobody gets an IAM user with long-lived access keys (14.7). {{term:centralized-root-access|Centralized root access}} removes the root credentials from member accounts.',
        },
      ],
    },
    {
      id: '16.5.s3',
      heading: 'Guardrails: SCPs, RCPs, and declarative policies',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:guardrail|guardrail}} limits every account below the point where you attach it. An {{term:service-control-policy|SCP}} limits principals, and a {{term:resource-control-policy|RCP}} limits access to resources. A {{term:declarative-policy|declarative policy}} enforces a service setting. None of them grants access.',
        },
        {
          kind: 'table',
          head: ['Type', 'What it limits', 'Applies to', 'Example'],
          rows: [
            ['SCP', 'Maximum permissions of principals', 'Users and roles in member accounts, including the member root user; not service-linked roles', 'Deny `cloudtrail:StopLogging`'],
            ['RCP', 'Maximum access to resources', 'Resources of supported services, such as S3, STS, KMS, SQS, Secrets Manager', 'Deny S3 access from principals outside the organization'],
            ['Declarative policy', 'A service setting in each account', 'EC2 and VPC settings in the accounts below the attach point', 'Block public sharing of AMIs and EBS snapshots'],
          ],
        },
        {
          kind: 'list',
          items: [
            'An SCP does not restrict a {{term:service-linked-role|service-linked role}}, so a service can still act for you.',
            'Limits: 5 SCPs per root, OU, or account, and 5,120 characters per SCP.',
            'A deny at the root applies to every member account at once. A defect there is an outage in every account.',
          ],
        },
      ],
    },
    {
      id: '16.5.s4',
      heading: 'Guardrails that break work',
      blocks: [
        {
          kind: 'p',
          text: 'A region deny must exempt global services with `NotAction`: IAM, Organizations, STS, Route 53, CloudFront, Support, and ACM for CloudFront certificates. Their requests count as `us-east-1`.',
        },
        {
          kind: 'artifact',
          artifact: {
            title: 'scp-region-eu.json (correct form, excerpt)',
            language: 'json',
            lines: [
              '{',
              '  "Version": "2012-10-17",',
              '  "Statement": [{',
              '    "Sid": "DenyOutsideEU",',
              '    "Effect": "Deny",',
              '    "NotAction": ["iam:*", "organizations:*", "sts:*", "route53:*", "cloudfront:*",',
              '                  "acm:*", "support:*", "budgets:*", "ce:*", "health:*", "waf:*", "wafv2:*"],',
              '    "Resource": "*",',
              '    "Condition": {',
              '      "StringNotEquals": { "aws:RequestedRegion": ["eu-west-1"] },',
              '      "ArnNotLike": { "aws:PrincipalArn": "arn:aws:iam::*:role/break-glass/org-break-glass" }',
              '    }',
              '  }]',
              '}',
            ],
          },
        },
        {
          kind: 'p',
          text: 'A {{term:break-glass-access|break-glass}} exemption must name an exact role path. A second SCP must deny `iam:CreateRole` and role changes on that path, so that account admins cannot create a matching role. Roll out every new SCP through a {{term:policy-staging-ou|policy-staging OU}} first.',
        },
        { kind: 'diagram', diagramId: 'd16-5-scp-rollout', caption: 'Step through a staged rollout that catches the scenario defect.' },
      ],
    },
  ],
  worked: {
    title: 'Design the accounts for a 25-engineer company',
    problem: [
      {
        kind: 'p',
        text: 'The company has 25 engineers, three product services, one region (`eu-west-1`), and a CloudFront edge. Today, everything runs in one account. Design the account structure and the first guardrails.',
      },
    ],
    steps: [
      {
        text: 'List the environments and the blast radius of each. Dev and sandbox must not reach prod data, prod quotas, or audit logs.',
        fade: 0,
      },
      {
        text: 'Draw the OU tree: Security (Log Archive, Security Tooling), Infrastructure (Network, Shared services), Workloads (Prod, Non-prod), Sandbox, and a policy-staging OU.',
        fade: 0,
      },
      {
        text: 'Place the organization trail. It writes to a bucket in the Log Archive account, and only the security team can read it.',
        fade: 1,
      },
      { text: 'Set human access: Identity Center with three permission sets, read-only, developer, and break-glass admin. Create no IAM users for people.', fade: 0 },
      {
        text: 'Select four guardrails. Deny leaving the organization. Deny trail changes. Deny other regions, with global exemptions. Block public AMI and snapshot sharing with a declarative policy.',
        fade: 1,
      },
      {
        text: 'Write the rollout and the decision: staging OU, then Non-prod, then Prod. Rejected: one account per environment with no organization, because it has no central trail, guardrails, or sign-on.',
        fade: 2,
      },
    ],
    result:
      'The structure separates prod, logs, and security tooling into their own accounts. Four guardrails go through a staged rollout, and the decision note records the rejected option and its reason.',
  },
  failureModes: [
    {
      title: 'Region guardrail blocks global actions',
      symptom: 'All deploys fail at the same minute in every account.',
      signals:
        '`... with an explicit deny in a service control policy` for `iam:CreateRole`, `acm:RequestCertificate` in `us-east-1`, or `cloudfront:CreateDistribution`. It starts at the minute of the `AttachPolicy` event in CloudTrail.',
      fix: 'First mitigation: detach the new SCP from the root, or revert it to its last version. Then add the `NotAction` exemptions and roll out through staging. Do not detach all SCPs: that removes every guardrail.',
    },
    {
      title: 'Audit logs in a workload account',
      symptom: 'The audit log has a gap during a security investigation.',
      signals: 'CloudTrail `StopLogging` or `DeleteTrail` events from a production admin role, then no events for hours.',
      fix: 'Use an organization trail to a bucket in the Log Archive account. Add an SCP that denies trail changes in member accounts.',
    },
    {
      title: 'Shared quota between environments',
      symptom: 'Production Lambda calls fail during a load test.',
      signals: '`TooManyRequestsException: Rate Exceeded.` in production, while the `ConcurrentExecutions` metric of the account is at 1,000.',
      fix: 'Move the load test to a non-prod account. Set reserved concurrency for the critical production functions.',
    },
  ],
  drill: {
    id: '16.5.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt:
      'An agent opened a pull request "Add baseline guardrails". The company runs in `eu-west-1` and uses CloudFront. Review the attachments and the four SCPs. Mark each defect.',
    artifact: {
      title: 'org/guardrails (agent PR #88)',
      language: 'json',
      lines: [
        '// Org tree: Root r-a1b2 > Security OU, Infrastructure OU, Workloads OU (Prod, Non-prod), Sandbox OU',
        '// Attachments: scp-deny-leave-org -> Root, scp-region-eu -> Root,',
        '//              scp-protect-trail -> Root, scp-deny-root-user -> Workloads OU',
        '// scp-deny-leave-org',
        '{',
        '  "Version": "2012-10-17",',
        '  "Statement": [{',
        '    "Effect": "Deny",',
        '    "Action": "organizations:LeaveOrganization",',
        '    "Resource": "*"',
        '  }]',
        '}',
        '// scp-region-eu',
        '{',
        '  "Version": "2012-10-17",',
        '  "Statement": [{',
        '    "Sid": "DenyOutsideEU",',
        '    "Effect": "Deny",',
        '    "Action": "*",',
        '    "Resource": "*",',
        '    "Condition": {',
        '      "StringNotEquals": { "aws:RequestedRegion": "eu-west-1" },',
        '      "ArnNotLike": { "aws:PrincipalArn": "arn:aws:iam::*:role/*Admin*" }',
        '    }',
        '  }]',
        '}',
        '// scp-protect-trail',
        '{',
        '  "Version": "2012-10-17",',
        '  "Statement": [{',
        '    "Effect": "Deny",',
        '    "Action": ["cloudtrail:StopLogging", "cloudtrail:DeleteTrail", "cloudtrail:UpdateTrail", "cloudtrail:PutEventSelectors"],',
        '    "Resource": "*"',
        '  }]',
        '}',
        '// scp-deny-root-user',
        '{',
        '  "Version": "2012-10-17",',
        '  "Statement": [{',
        '    "Effect": "Deny",',
        '    "Action": "*",',
        '    "Resource": "*",',
        '    "Condition": { "StringLike": { "aws:PrincipalArn": "arn:aws:iam::*:root" } }',
        '  }]',
        '}',
      ],
    },
    defects: [
      {
        lines: [19],
        title: 'The region deny has no exemptions for global services',
        why: 'With `Action: "*"`, the SCP denies IAM, Organizations, Route 53, CloudFront, and ACM in `us-east-1`. Attached at the root, it blocks every deploy that creates a role or a CloudFront certificate in every account.',
        fix: 'Use `NotAction` with the global services (`iam:*`, `organizations:*`, `sts:*`, `route53:*`, `cloudfront:*`, `acm:*`, `support:*`, and the billing services). Roll it out through the policy-staging OU.',
      },
      {
        lines: [23],
        title: 'Security: the break-glass exemption matches any role with "Admin" in its name',
        why: 'An admin in any member account can create a role named `MyAdminTool` and escape the region guardrail. The exemption is a pattern that the people it limits can satisfy.',
        fix: 'Name one exact role path, for example `arn:aws:iam::*:role/break-glass/org-break-glass`. Add an SCP that denies `iam:CreateRole` and role changes on that path, except for the provisioning role.',
      },
    ],
    decoys: [
      {
        lines: [9],
        why: 'Denying `organizations:LeaveOrganization` at the root is correct. An account that leaves the organization escapes every guardrail and the organization trail.',
      },
      {
        lines: [41, 42, 43],
        why: 'This is the standard SCP that denies all actions of the member account root user. It does not affect roles or IAM users, and it applies only to the Workloads OU.',
      },
    ],
    explanation:
      'A guardrail at the root has the largest blast radius in the organization. Check each deny for the actions that it blocks by accident, and check each exemption for who can match it.',
  },
  retrieval: [
    {
      id: '16.5.r1',
      type: 'drill',
      exercise: 'drill',
      proofs: ['e', 'a'],
      prompt:
        'Failure drill. At 10:04, deploys start to fail in all 14 accounts. 40 deploys are blocked, and one is a security fix. Find the cause, then select the first mitigation. Open a hint only if you need it.',
      steps: [
        {
          id: 's1',
          situation: [
            {
              kind: 'metric',
              chart: {
                title: 'Failed deploys per 5 minutes, all accounts',
                unit: 'deploys',
                x: ['09:50', '09:55', '10:00', '10:05', '10:10', '10:15'],
                series: [
                  { label: 'failed', points: [0, 1, 0, 14, 17, 9] },
                  { label: 'succeeded', points: [11, 9, 12, 0, 0, 0] },
                ],
              },
            },
            {
              kind: 'artifact',
              artifact: {
                title: 'deploy errors (sample)',
                language: 'log',
                lines: [
                  '10:04:51 run-1203 AccessDenied: ... not authorized to perform: iam:CreateRole on resource: arn:aws:iam::444455556666:role/orders-fn with an explicit deny in a service control policy',
                  '10:05:13 run-877 AccessDeniedException: ... not authorized to perform: acm:RequestCertificate on resource: arn:aws:acm:us-east-1:555566667777:certificate/* with an explicit deny in a service control policy',
                  '10:06:40 run-1207 AccessDenied: ... not authorized to perform: route53:ChangeResourceRecordSets ... with an explicit deny in a service control policy',
                ],
              },
            },
            {
              kind: 'ask',
              question: 'Hint',
              answer: 'Read the end of each message. It names the policy type. Then ask what changed at about 10:02 that affects all accounts.',
            },
          ],
          prompt: 'What is the most likely cause?',
          options: [
            {
              id: 'a',
              text: 'A new or changed SCP that applies to all accounts, attached shortly before 10:04.',
              correct: true,
              why: 'Every message names "an explicit deny in a service control policy", and every account fails at the same time. Only an organization policy at the root or a top OU reaches all accounts at once.',
            },
            {
              id: 'b',
              text: 'IAM eventual consistency after a pipeline change.',
              correct: false,
              why: 'Eventual consistency gives short, random failures that pass on retry. It does not produce explicit denies in an SCP for 15 minutes.',
            },
            {
              id: 'c',
              text: 'The deploy roles lost permissions in their identity policies.',
              correct: false,
              why: 'A missing grant gives "no identity-based policy allows". These messages name an explicit deny in an SCP.',
            },
            {
              id: 'd',
              text: 'An ACM quota limit in `us-east-1`.',
              correct: false,
              why: 'A quota gives a `LimitExceededException`, not `AccessDenied`. It also would not block `iam:CreateRole`.',
            },
          ],
        },
        {
          id: 's2',
          situation: [
            {
              kind: 'artifact',
              artifact: {
                title: 'CloudTrail, management account, 10:02',
                language: 'json',
                lines: [
                  '{ "eventTime": "2026-11-30T10:02:11Z", "eventSource": "organizations.amazonaws.com", "eventName": "AttachPolicy",',
                  '  "userIdentity": { "arn": "arn:aws:sts::111111111111:assumed-role/AWSReservedSSO_PlatformAdmin_3f2a1b9c7d6e5f40/dana" },',
                  '  "requestParameters": { "policyId": "p-7k2m9xq4", "targetId": "r-a1b2" } }',
                ],
              },
            },
            {
              kind: 'artifact',
              artifact: {
                title: 'Policy p-7k2m9xq4 (scp-region-eu)',
                language: 'json',
                lines: [
                  '{ "Effect": "Deny", "Action": "*", "Resource": "*",',
                  '  "Condition": { "StringNotEquals": { "aws:RequestedRegion": "eu-west-1" } } }',
                ],
              },
            },
            {
              kind: 'ask',
              question: 'Hint',
              answer: 'IAM, Route 53, and CloudFront certificates are global or live in one region. Which region value do their requests carry?',
            },
          ],
          prompt: 'Why does this SCP block `iam:CreateRole` for a workload that runs only in `eu-west-1`?',
          options: [
            {
              id: 'a',
              text: 'IAM and Route 53 requests, and ACM requests for CloudFront, carry `aws:RequestedRegion` = `us-east-1`. The SCP has no `NotAction` exemptions for them.',
              correct: true,
              why: 'Global services are served from `us-east-1`. A region deny must exempt them, or every deploy that touches them fails.',
            },
            {
              id: 'b',
              text: 'The SCP is attached to the root, so it also denies actions in `eu-west-1`.',
              correct: false,
              why: 'The condition limits the deny to other regions. Calls with `eu-west-1` as the requested region pass.',
            },
            {
              id: 'c',
              text: 'The pipeline credentials come from STS in `us-east-1`, so every call is denied.',
              correct: false,
              why: 'The region of the credential source does not decide. Each API call has its own requested region. Calls to EC2 in `eu-west-1` still work.',
            },
          ],
        },
        {
          id: 's3',
          situation: [
            {
              kind: 'p',
              text: 'It is 10:12. The root has four SCPs: `FullAWSAccess`, `scp-deny-leave-org`, `scp-protect-trail`, and the new `scp-region-eu`. The security fix must ship today.',
            },
            {
              kind: 'ask',
              question: 'Hint',
              answer: 'Select the fast, reversible action that removes only the new change.',
            },
          ],
          prompt: 'What do you do first?',
          options: [
            {
              id: 'a',
              text: 'Detach `scp-region-eu` from the root, and confirm that a test deploy passes. Then fix the SCP and roll it out through the staging OU.',
              correct: true,
              why: 'It removes only the change that caused the outage, it takes effect in minutes, and the other guardrails stay in place.',
            },
            {
              id: 'b',
              text: 'Detach every guardrail SCP from the root, and keep only `FullAWSAccess`, to restore deploys at once.',
              correct: false,
              why: 'It removes the trail protection and the leave-organization deny too. Deploys pass, but every account loses its guardrails while the team fixes one policy.',
            },
            {
              id: 'c',
              text: 'Add `AdministratorAccess` to every deploy role.',
              correct: false,
              why: 'An identity grant cannot remove an explicit deny in an SCP. Deploys still fail, and the roles are now admins.',
            },
            {
              id: 'd',
              text: 'Edit the SCP at the root to add the `NotAction` list, and test it there.',
              correct: false,
              why: 'This is a fix, not a mitigation. An untested edit at the root can break all accounts again. Revert first, then fix through staging.',
            },
            {
              id: 'e',
              text: 'Restart the deploy pipelines so that they get new credentials.',
              correct: false,
              why: 'New credentials meet the same SCP. The deny is in the organization policy, not in the pipeline state.',
            },
          ],
        },
      ],
      debrief: [
        'The messages named the policy type in step 1: an explicit deny in a service control policy, in all accounts at once.',
        'The `AttachPolicy` event at 10:02 gave the change, the person, and the target: the root.',
        'The first mitigation removed only the new SCP. Detaching all SCPs looks faster but removes every guardrail.',
        'The root-cause actions are the `NotAction` exemptions and a staged rollout through the policy-staging OU.',
      ],
      explanation:
        'A guardrail incident has a clear signature: denies that name an organization policy, in many accounts, from one minute. Revert the one change, then fix it through staging.',
    },
    {
      id: '16.5.r2',
      type: 'written',
      exercise: 'spec',
      proofs: ['c'],
      prompt:
        'A company has 25 engineers, three product services, one region (`eu-west-1`), and a CloudFront edge. Everything runs in one account today. Fill in the spec for its account structure. Use the 06.1 parts: Scope and non-goals: ___. Structure: ___. Guardrails: ___. Failure behavior: ___. Acceptance checks: ___. Open questions: ___.',
      modelAnswer: [
        'Scope: create the organization tree, the organization trail, Identity Center access, and four guardrails for `eu-west-1`. Non-goals: no move of workloads in this change; no multi-region setup.',
        'Structure: management account with no workloads; Security OU (Log Archive, Security Tooling); Infrastructure OU; Workloads OU with Prod and Non-prod; Sandbox; policy-staging OU.',
        'Guardrails: deny leave organization; deny trail changes; region deny with `NotAction` for global services and one exact break-glass role. Declarative policy: block public AMI and snapshot sharing.',
        'Failure behavior: each SCP goes to the staging OU first; if a deploy fails with an SCP deny, detach only that SCP.',
        'Acceptance checks: `iam:CreateRole` and an ACM request in `us-east-1` pass in a staging account. `ec2:RunInstances` in `us-west-2` fails, also for a role named `TeamAdmin`.',
        'Open questions: does any team need a second region for disaster recovery? Who approves a break-glass session?',
      ],
      rubric: [
        { id: 'a', text: 'Puts production, the Log Archive, and security tooling in separate accounts, with no workloads in the management account.' },
        { id: 'b', text: 'Lists the four guardrails, and the region deny exempts the global services.' },
        { id: 'c', text: 'Names one exact break-glass identity, not a name pattern.' },
        { id: 'd', text: 'States a staged rollout and a revert action for a failing guardrail.' },
        { id: 'e', text: 'Has at least one acceptance check that tests a global action and one that tests a deny.' },
      ],
      passCount: 4,
      explanation:
        'A guardrail spec must say what the guardrail allows, not only what it denies. Acceptance checks that run a global action catch the most common defect before the root.',
    },
    {
      id: '16.5.r3',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c'],
      justify: true,
      prompt:
        'Decision note. A company with 25 engineers and three product services runs prod and dev in one account today. A dev load test throttled prod last month. Which structure do you select?',
      options: [
        {
          id: 'a',
          text: 'An organization with OUs: separate prod, non-prod, Log Archive, and Security Tooling accounts, with Identity Center and guardrails.',
          correct: true,
          why: 'Accounts separate IAM, quotas, and billing with no policy to keep correct. The organization adds a central trail, sign-on, and guardrails.',
        },
        {
          id: 'b',
          text: 'Keep one account, and separate environments with tags and IAM conditions.',
          correct: false,
          why: 'Quotas do not follow tags, so the load test still throttles prod. One wrong policy opens prod data.',
        },
        {
          id: 'c',
          text: 'Two standalone accounts, prod and dev, with no organization.',
          correct: false,
          why: 'It fixes the quota problem, but each account needs its own trail, users, and controls. There is no guardrail that the account admin cannot remove.',
        },
        {
          id: 'd',
          text: 'A separate organization for each of the three product services, each with its own prod and dev accounts.',
          correct: false,
          why: 'It triples the management accounts, trails, sign-on setups, and guardrails. Calls between the services cross organizations, so `aws:PrincipalOrgID` conditions no longer match them.',
        },
      ],
      explanation:
        'Record the rejected options and the trigger to revisit, for example "a second region" or "a regulated product that needs its own OU".',
    },
    {
      id: '16.5.r4',
      type: 'choice',
      exercise: 'recall',
      proofs: ['a'],
      multiple: true,
      prompt: 'An SCP at the root denies all actions outside `eu-west-1`, with no exemptions. Which principals can still act in `us-west-2`? Select all that apply.',
      options: [
        {
          id: 'a',
          text: 'A role in the management account.',
          correct: true,
          why: 'SCPs do not apply to the management account. This is why it must run no workloads and have few users.',
        },
        {
          id: 'b',
          text: 'A service-linked role in a member account, such as the Auto Scaling role.',
          correct: true,
          why: 'SCPs do not restrict service-linked roles, so services can still act for you.',
        },
        {
          id: 'c',
          text: 'The root user of a member account.',
          correct: false,
          why: 'SCPs apply to the root user of member accounts too.',
        },
        {
          id: 'd',
          text: 'A role with `AdministratorAccess` in a member account.',
          correct: false,
          why: 'An identity grant cannot remove an explicit deny in an SCP.',
        },
      ],
      explanation: 'Know the two gaps of SCPs: the management account and service-linked roles.',
    },
    {
      id: '16.5.r5',
      type: 'order',
      exercise: 'order',
      proofs: ['c', 'e'],
      prompt: 'Put the rollout steps of a new SCP in order.',
      items: [
        { id: 'a', text: 'Write the SCP with its exemptions, and test each claimed action with the policy simulator.' },
        { id: 'b', text: 'Attach it to the policy-staging OU, and run the real deploy pipelines there.' },
        { id: 'c', text: 'Attach it to the Non-prod OU, and watch CloudTrail for SCP denials for one day.' },
        { id: 'd', text: 'Attach it to the Prod OU, with the revert step written in the change ticket.' },
        { id: 'e', text: 'Move it to the root only if every OU needs it.' },
      ],
      explanation:
        'Each step increases the blast radius only after the smaller step showed no breakage. The revert step is ready before production.',
    },
    {
      id: '16.5.r6',
      type: 'defect',
      exercise: 'review',
      proofs: ['b', 'c'],
      prompt:
        'An agent wrote this account plan for a company with two product services. The requirement: guardrails apply to every workload, and logs stay safe from workload admins. Mark each defect, or approve.',
      artifact: {
        title: 'docs/account-plan.md (agent output)',
        language: 'markdown',
        lines: [
          '# Account plan (rev 2)',
          '- Management account: AWS Organizations, consolidated billing, and IAM Identity Center.',
          '- Security OU: `log-archive` (organization trail bucket), `security-tooling` (findings admin).',
          '- Workloads OU: `orders-prod` and `payments-prod` in Prod; `orders-dev` and `payments-dev` in Non-prod.',
          '- CI/CD: the deploy pipeline runs in the management account, so it can reach every account.',
          '- People: permission sets ReadOnly, Developer, and BreakGlassAdmin. No IAM users for people.',
          '- Root users: centralized root access on; root credentials removed from member accounts.',
        ],
      },
      defects: [
        {
          lines: [5],
          title: 'A workload runs in the management account',
          why: 'SCPs and RCPs do not apply to the management account. A compromised pipeline there is outside every guardrail and can act in every account of the organization.',
          fix: 'Run the pipeline in a shared services account in the Infrastructure OU. Give it a deploy role in each workload account, with a trust policy that names the pipeline role ARN.',
        },
      ],
      decoys: [
        {
          lines: [2],
          why: 'IAM Identity Center is an organization service, and the management account is a normal place to enable it. It is not a workload.',
        },
        {
          lines: [7],
          why: 'Centralized root access removes the root credentials of member accounts. This removes a long-lived credential and is correct.',
        },
      ],
      explanation:
        'The plan is correct except line 5. A pipeline with access to every account is a workload, and the management account must run none, because no guardrail applies there.',
    },
  ],
  checklist: [
    'Production, logging, and security run in separate accounts, and the management account runs no workloads.',
    'Every region deny exempts the global services and allows the regions that they need.',
    'Every guardrail exemption names an exact role ARN that member account admins cannot create.',
    'A new guardrail went through a policy-staging OU before the root, and the change has a revert step.',
    'People use Identity Center roles, with no IAM users with long-lived keys, and root credentials are removed from member accounts.',
  ],
  glossary: [
    'aws-account',
    'aws-organizations',
    'management-account',
    'organizational-unit',
    'member-account',
    'log-archive-account',
    'organization-trail',
    'iam-identity-center',
    'permission-set',
    'centralized-root-access',
    'guardrail',
    'declarative-policy',
    'service-linked-role',
    'break-glass-access',
    'policy-staging-ou',
  ],
};
