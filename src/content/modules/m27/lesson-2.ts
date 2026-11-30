import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'remote-backend',
    term: 'Remote backend',
    definition:
      'The place where Terraform keeps the state outside the laptop, such as an S3 bucket. It lets a team and a pipeline share one state and lock it.',
    aws: 'S3 backend',
    gcp: 'GCS backend',
    azure: 'azurerm backend (Blob Storage)',
  },
  {
    id: 'state-lock',
    term: 'State lock',
    definition:
      'A lock that Terraform takes on the state before a plan or an apply. A second run fails with `Error acquiring the state lock` and does not write.',
  },
  {
    id: 'use-lockfile',
    term: 'use_lockfile',
    definition:
      'An S3 backend setting, from Terraform 1.10, that locks the state with a `.tflock` object next to the state file. It replaces the DynamoDB lock table, which is deprecated from 1.11.',
    aws: 'S3 conditional writes',
  },
  {
    id: 'forced-lock-release',
    term: 'terraform force-unlock',
    definition:
      'A command that removes a state lock by its lock ID. If the run that holds the lock is still active, two runs can write the state and corrupt it.',
  },
  {
    id: 'secrets-in-state',
    term: 'Secrets in state',
    definition:
      'Terraform stores every resource attribute in the state in plain text, including passwords and private keys. The plan shows `(sensitive value)`, but read access to the state is read access to the secret.',
  },
  {
    id: 'write-only-argument',
    term: 'Write-only argument',
    definition:
      'A resource argument, from Terraform 1.11, that Terraform sends to the API but never stores in the plan or the state, such as `password_wo`. A separate version argument triggers an update.',
  },
  {
    id: 'manage-master-user-password',
    term: 'manage_master_user_password',
    definition:
      'An RDS setting that makes RDS create the master password and keep it in Secrets Manager. Terraform never sees the password, so it is not in the state.',
    aws: 'RDS integration with Secrets Manager',
  },
  {
    id: 'refresh-only-plan',
    term: 'Refresh-only plan',
    definition:
      'A plan made with `terraform plan -refresh-only`. It shows how the real objects differ from the state, and it proposes no change to the objects.',
  },
  {
    id: 'drift-detection',
    term: 'Drift detection',
    definition:
      'A scheduled job that runs a plan on each state and reports differences. It finds a manual change before the next unrelated apply reverts it.',
  },
  {
    id: 'detailed-exitcode',
    term: '-detailed-exitcode',
    definition:
      'A plan flag that sets the exit code: 0 means no changes, 1 means an error, and 2 means the plan has changes. Scheduled drift jobs alert on exit code 2.',
  },
  {
    id: 'version-constraint',
    term: 'Version constraint',
    definition:
      'A rule for the versions Terraform may install, such as `~> 6.10`, which allows 6.10 and later 6.x versions but not 7.0. With no constraint, `terraform init` takes the newest version.',
  },
  {
    id: 'dependency-lock-file',
    term: 'Dependency lock file',
    definition:
      'The file `.terraform.lock.hcl`. It records the exact provider versions and their hashes. Commit it. Only `terraform init -upgrade` changes it. It does not cover modules.',
  },
  {
    id: 'module-pinning',
    term: 'Module pinning',
    definition:
      'Fixing the version of a module source. A registry module gets an exact `version`. A Git module gets `?ref=` with a tag or a commit SHA. `ref=main` changes the module under you.',
  },
  {
    id: 'cli-workspace',
    term: 'CLI workspace',
    definition:
      'A named second state in the same backend, selected with `terraform workspace select`. All workspaces share one backend, one config, and one set of credentials.',
  },
  {
    id: 'state-split',
    term: 'State split',
    definition:
      'Dividing one large state into several states by environment, blast radius, and change rate. Each state gets its own lock, plan time, and role.',
  },
  {
    id: 'terraform-remote-state',
    term: 'terraform_remote_state',
    definition:
      'A data source that reads the outputs of another state. It needs read access to the whole other state file, including its secrets.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd27-2-backend',
    title: 'Remote state, lock, and who can read it',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'ci', kind: 'process', label: 'CI apply role', sub: 'tf-apply-prod', col: 0, row: 0 },
      { id: 'st', kind: 'datastore', label: 'S3 state', sub: 'versioned, KMS', col: 1, row: 0 },
      { id: 'lk', kind: 'note', label: 'lock object', sub: 'state.tflock', col: 2, row: 0 },
      { id: 'ci2', kind: 'process', label: 'second run', sub: 'same state', col: 0, row: 1 },
      { id: 'dev', kind: 'client', label: 'any account role', sub: 'GetObject', col: 2, row: 1 },
    ],
    edges: [
      { id: 'e1', from: 'ci', to: 'st', kind: 'sync', label: 'read, write' },
      { id: 'e2', from: 'st', to: 'lk', kind: 'link', label: 'use_lockfile' },
      { id: 'e3', from: 'ci2', to: 'st', kind: 'sync', label: 'lock?' },
      { id: 'e4', from: 'dev', to: 'st', kind: 'sync', label: 'read secrets' },
    ],
    steps: [
      {
        caption: 'The apply job writes the lock object first, then reads and writes the state. Versioning keeps every old state.',
        active: ['ci', 'st', 'lk', 'e1', 'e2'],
        packet: 'e1',
      },
      {
        caption: 'A second run on the same state finds the lock. It fails with `Error acquiring the state lock` and writes nothing.',
        active: ['ci2', 'st', 'e3'],
        failed: ['e3'],
        packet: 'e3',
      },
      {
        caption: 'A bucket policy that allows the whole account lets any role read the state. The database password is in it in plain text.',
        active: ['dev', 'st', 'e4'],
        failed: ['e4'],
        packet: 'e4',
      },
    ],
  },
  {
    id: 'd27-2-drift',
    title: 'An incident fix that nobody codifies',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'eng', kind: 'client', label: 'on-call', sub: 'console change', col: 0, row: 0 },
      { id: 'db', kind: 'external', label: 'orders DB', sub: 'r6g.2xlarge', col: 1, row: 0 },
      { id: 'cfg', kind: 'note', label: 'config in Git', sub: 'r6g.xlarge', col: 2, row: 0 },
      { id: 'pr', kind: 'process', label: 'unrelated PR', sub: 'log retention', col: 1, row: 1 },
      { id: 'fix', kind: 'process', label: 'codify PR', sub: 'within 24 h', col: 2, row: 1 },
    ],
    edges: [
      { id: 'e1', from: 'eng', to: 'db', kind: 'sync', label: 'resize' },
      { id: 'e2', from: 'pr', to: 'db', kind: 'sync', label: 'shrink' },
      { id: 'e3', from: 'fix', to: 'cfg', kind: 'sync', label: 'set 2xlarge' },
    ],
    steps: [
      {
        caption: 'During an incident, the on-call engineer resizes the database in the console. The config in Git still says `db.r6g.xlarge`.',
        active: ['eng', 'db', 'cfg', 'e1'],
        packet: 'e1',
      },
      {
        caption: 'Two days later, an unrelated pull request applies. Its plan has `~ instance_class` on line 340, and nobody reads it.',
        active: ['pr', 'db', 'e2'],
        packet: 'e2',
      },
      {
        caption: 'The database shrinks at peak. p99 goes from 40 ms to 900 ms.',
        active: ['db'],
        failed: ['db'],
      },
      {
        caption: 'The safe path: a pull request that writes the incident change into the config within 24 hours. Then the plan has no drift.',
        active: ['fix', 'cfg', 'e3'],
        packet: 'e3',
      },
    ],
  },
  {
    id: 'd27-2-split',
    title: 'Split the state by environment and layer',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'net', kind: 'datastore', label: 'network', sub: '150, monthly', col: 0, row: 0 },
      { id: 'data', kind: 'datastore', label: 'data', sub: '90, monthly', col: 1, row: 0 },
      { id: 'cl', kind: 'datastore', label: 'cluster', sub: '160, weekly', col: 0, row: 1 },
      { id: 'svc', kind: 'datastore', label: 'services ×8', sub: '~100 each, daily', col: 1, row: 1 },
      { id: 'stg', kind: 'datastore', label: 'staging states', sub: 'own account', col: 2, row: 0 },
      { id: 'mono', kind: 'datastore', label: 'all-in-one', sub: '2,300 resources', col: 0, row: 2 },
      { id: 'mn', kind: 'note', label: '1 lock, 11 min', sub: '1 role for all', col: 1, row: 2 },
    ],
    edges: [
      { id: 'e1', from: 'net', to: 'svc', kind: 'async', label: 'SSM output' },
      { id: 'e2', from: 'mono', to: 'mn', kind: 'link' },
    ],
    groups: [
      { id: 'gp', label: 'prod account', col: 0, row: 0, w: 2, h: 2 },
      { id: 'gs', label: 'staging account', col: 2, row: 0, w: 1, h: 2 },
    ],
    failures: ['mono'],
    steps: [
      {
        caption: 'Before: one state holds 2,300 resources for both environments. One lock, one 11-minute plan, and one role for everything.',
        active: ['mono', 'mn', 'e2'],
        failed: ['mono'],
      },
      {
        caption: 'Split first by environment. Each environment has its own account, backend, and role.',
        active: ['gp', 'gs', 'stg'],
      },
      {
        caption: 'Then split production by blast radius and change rate: network, data, cluster, and eight service states.',
        active: ['net', 'data', 'cl', 'svc'],
      },
      {
        caption: 'The network state publishes IDs to SSM parameters. Service states read only those values, not the network state.',
        active: ['net', 'svc', 'e1'],
        packet: 'e1',
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '27.2',
  title: 'State management, drift, and pinning',
  minutes: 25,
  objectives: [
    'Find state defects and unpinned providers or modules, and split one state file by environment and blast radius.',
    'Predict what the next apply does to a manual change made during an incident.',
    'Estimate the plan time of a large state, and state the review cost that a split removes.',
  ],
  pretest: [
    {
      id: '27.2.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'During an incident, an engineer changes a database instance class in the console. Nobody changes the Terraform config. Two days later, an unrelated pull request is applied. What happens to the instance class?',
      options: [
        {
          id: 'a',
          text: 'The apply changes it back to the value in the config.',
          correct: true,
          why: 'Terraform makes the real object match the config. The refresh sees the new class, the config has the old one, so the plan includes an update back.',
        },
        {
          id: 'b',
          text: 'Nothing, because the pull request does not touch the database.',
          correct: false,
          why: 'Terraform plans the whole state, not only the files in the diff. Every drifted attribute in the state is in the plan.',
        },
        {
          id: 'c',
          text: 'Terraform copies the new value into the config.',
          correct: false,
          why: 'Terraform never writes to config files. A refresh updates the state, and the plan then reverts the object.',
        },
      ],
      explanation:
        'An incident change that nobody codifies is reverted by the next apply on that state, often at a bad time.',
    },
    {
      id: '27.2.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'The plan shows `password = (sensitive value)` for an RDS instance. The password came from a variable. Where is the password stored after the apply?',
      options: [
        {
          id: 'a',
          text: 'In the state file, in plain text.',
          correct: true,
          why: '`sensitive` only hides the value in the plan output. The state stores every attribute as it is.',
        },
        {
          id: 'b',
          text: 'Nowhere. Terraform sends it to AWS and does not keep it.',
          correct: false,
          why: 'That is true only for write-only arguments such as `password_wo`, from Terraform 1.11. A normal argument is in the state.',
        },
        {
          id: 'c',
          text: 'In the state, encrypted with a key that only Terraform knows.',
          correct: false,
          why: 'Terraform has no client-side encryption of state values. OpenTofu 1.7+ has an optional one. Bucket encryption protects the disk, not a reader with `s3:GetObject`.',
        },
      ],
      explanation:
        'Read access to a state is read access to every secret in it. Keep secrets out of the state, and limit who can read it.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'The repository `acme-infra` has one state with 2,300 resources for staging and production. It holds the network, the databases, the clusters, and 40 services. A plan takes 11 minutes, and each pull request holds the state lock for the full plan and apply.',
    },
    {
      kind: 'p',
      text: 'During an incident, an engineer changes the `orders` database from `db.r6g.xlarge` to `db.r6g.2xlarge` in the console. Two days later, an agent pull request for a log-retention change applies. The plan has `~ instance_class = "db.r6g.2xlarge" -> "db.r6g.xlarge"` on line 340.',
    },
    {
      kind: 'p',
      text: 'The database shrinks at peak, and p99 goes from 40 ms to 900 ms. In the review after the incident, you also find that every role in the account can read the state bucket. The state holds the master password in plain text.',
    },
  ],
  segments: [
    {
      id: '27.2.s1',
      heading: 'Remote state and what is in it',
      blocks: [
        {
          kind: 'p',
          text: 'Keep the state in a {{term:remote-backend|remote backend}}, never on a laptop. For S3, use a dedicated bucket with {{term:object-versioning|versioning}}, block public access, and encryption. Set {{term:use-lockfile|use_lockfile}} for the {{term:state-lock|state lock}} (Terraform 1.10+).',
        },
        {
          kind: 'artifact',
          artifact: {
            title: 'backend.tf (production services state)',
            language: 'hcl',
            lines: [
              'terraform {',
              '  backend "s3" {',
              '    bucket       = "acme-tfstate-prod-444455556666"',
              '    key          = "services/orders/terraform.tfstate"',
              '    region       = "us-east-1"',
              '    encrypt      = true',
              '    use_lockfile = true # Terraform 1.10+; no DynamoDB table',
              '  }',
              '}',
            ],
          },
        },
        { kind: 'diagram', diagramId: 'd27-2-backend', caption: 'Step through the lock and the read access to the state.' },
        {
          kind: 'p',
          text: 'The lock stops two applies from writing at once. A {{term:forced-lock-release|forced lock release}} while the other run is still active can corrupt the state. Versioning lets you restore the last good state after a bad write.',
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'The state holds {{term:secrets-in-state|secrets in plain text}}. Only pipeline roles may read it. Keep secrets out with {{term:manage-master-user-password|manage_master_user_password}} or a {{term:write-only-argument|write-only argument}} such as `password_wo`.',
        },
      ],
    },
    {
      id: '27.2.s2',
      heading: 'Drift and how to handle it',
      blocks: [
        {
          kind: 'p',
          text: '{{term:drift|Drift}} is a difference between the real object and the config. A {{term:refresh-only-plan|refresh-only plan}} shows drift with no proposed change. A scheduled {{term:drift-detection|drift detection}} job runs `plan` with {{term:detailed-exitcode|-detailed-exitcode}} and alerts on exit code 2.',
        },
        { kind: 'diagram', diagramId: 'd27-2-drift', caption: 'Step through an incident change that the next apply reverts.' },
        {
          kind: 'p',
          text: 'For each drift item, make one decision. Codify it: change the config to match the real object. Or revert it: apply the config on purpose, at a safe time. Do not let an unrelated pull request make the decision.',
        },
        {
          kind: 'ask',
          question: 'A plan for a log-retention change has an update to `instance_class`. No file in the diff touches the database. What do you do?',
          answer:
            'Block the apply. The update is drift, not part of the change. Find the cause in CloudTrail, such as `ModifyDBInstance` by a person. Then codify the new class in config, or revert it in its own reviewed change.',
        },
      ],
    },
    {
      id: '27.2.s3',
      heading: 'Pin what you run',
      blocks: [
        {
          kind: 'p',
          text: '`required_version` pins the Terraform CLI. A {{term:version-constraint|version constraint}} in `required_providers` pins the provider range. With no constraint, `init` takes the newest major version and its breaking changes.',
        },
        {
          kind: 'table',
          head: ['Dependency', 'Pin mechanism', 'Unpinned run does this'],
          rows: [
            ['Terraform CLI', '`required_version = "~> 1.11.0"`', 'Runs with any CLI on the runner; state format and behavior can differ'],
            ['Provider', '`version = "~> 6.10"` plus the committed lock file', 'Installs the newest major, such as v7, with renamed or removed arguments'],
            ['Registry module', '`version = "6.0.1"` (exact)', 'Takes the newest module release on the next `init`'],
            ['Git module', '`?ref=` a tag, or better a commit SHA', '`ref=main` changes the module with no change in your repository'],
          ],
        },
        {
          kind: 'p',
          text: 'The {{term:dependency-lock-file|dependency lock file}} records the exact provider versions and hashes. Commit it. It does not cover modules, so {{term:module-pinning|module pinning}} is a separate check.',
        },
        {
          kind: 'ask',
          question: 'Why is a tag on a Git module weaker than a commit SHA?',
          answer:
            'A person with write access to the module repository can move or delete a tag. A commit SHA always names the same content. A moved tag changes your infrastructure with no diff in your repository.',
        },
      ],
    },
    {
      id: '27.2.s4',
      heading: 'Split the state by environment and blast radius',
      blocks: [
        {
          kind: 'p',
          text: 'One state means one lock, one plan time, and one set of credentials for everything. Split first by environment: each one gets its own account (16.5), backend, and role. Then split by blast radius and change rate: network, data stores, cluster, and services.',
        },
        { kind: 'diagram', diagramId: 'd27-2-split', caption: 'Step through the split of the acme-infra state.' },
        {
          kind: 'p',
          text: '{{term:cli-workspace|CLI workspaces}} share one backend and one credential set. They do not isolate production from staging. A {{term:state-split|state split}} into separate backends and roles does.',
        },
        {
          kind: 'p',
          text: 'Pass values across states with published outputs, such as SSM parameters. {{term:terraform-remote-state|terraform_remote_state}} needs read access to the whole other state, secrets included. Move resources with `removed` and `import` blocks (27.1).',
        },
        {
          kind: 'ask',
          question: 'After the split, who should be able to delete the `orders` database?',
          answer:
            'Only the apply role of the production data state. The service states and their roles have no delete rights on databases. A bad service pull request then cannot destroy a data store, even by mistake.',
        },
      ],
    },
  ],
  worked: {
    title: 'Split acme-infra and estimate the new plan time',
    problem: [
      {
        kind: 'p',
        text: 'Split the 2,300-resource state into states by environment and layer. Estimate the plan time of a service state. Order the move so that nothing is destroyed.',
      },
    ],
    steps: [
      {
        text: 'Group by environment: 1,100 resources in staging and 1,200 in production. Each environment moves to its own account and backend.',
        fade: 0,
      },
      {
        text: 'Group production by layer and change rate: network 150 (monthly), data 90 (monthly), cluster 160 (weekly), services 800 (daily) in 8 states of about 100.',
        fade: 0,
      },
      {
        text: 'Estimate the plan time. Refresh is about linear in resource count: 11 min × 100 / 2,300 ≈ 0.48 min ≈ 30 s per service state.',
        fade: 1,
      },
      {
        text: 'Select how services read the VPC and subnet IDs: SSM parameters that the network state writes. No service state reads the network state.',
        fade: 0,
      },
      {
        text: 'Order the move: a `removed` block with `destroy = false` in the old config, `import` blocks in the new config, plan both, and check `0 to destroy`.',
        fade: 1,
      },
      {
        text: 'Give each state its own apply role. Give only the data-state role the rights to delete databases.',
        fade: 2,
      },
    ],
    result:
      'A service pull request now plans in about 30 s and holds only its own lock. A defect in it cannot reach the network or the databases, and the reviewer reads a plan of about 100 resources instead of 2,300.',
  },
  failureModes: [
    {
      title: 'Incident fix reverted by drift',
      symptom: 'A database shrinks back to its old size during an unrelated apply. Latency rises at peak.',
      signals:
        'The plan has an update in place on an attribute that no file in the diff touches. CloudTrail shows `ModifyDBInstance` by a person two days before.',
      fix: 'Block the apply and codify the change in config. Add a scheduled drift check, and a rule that incident changes become a pull request within 24 hours.',
    },
    {
      title: 'Provider major upgrade by accident',
      symptom: 'A small pull request shows changes on many unrelated resources, or fails on arguments that worked yesterday.',
      signals:
        'The CI log shows `- Installing hashicorp/aws v6.14.1...`, and the last good run used v5.98.0. The plan has `Unsupported argument` errors or many unexpected updates.',
      fix: 'Add a version constraint and commit `.terraform.lock.hcl`. Upgrade the provider in a separate pull request with its own plan review.',
    },
    {
      title: 'Lock contention or a broken lock',
      symptom: 'Pull requests wait or fail for a long time. After someone removes the lock, a plan wants to create resources that already exist.',
      signals:
        'CI logs show `Error acquiring the state lock` for 20 minutes. After a forced lock release, the next plan shows `will be created` for existing resources.',
      fix: 'Split the state. Restore the previous state version from the versioned bucket. Never release a lock while a run is still active.',
    },
  ],
  drill: {
    id: '27.2.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b'],
    prompt:
      'An agent set up the Terraform layout for `acme-infra`. Review the files. Mark each line that exposes a secret, makes a run not repeatable, or fails to isolate production.',
    artifact: {
      title: 'backend.tf, versions.tf, main.tf, state-bucket.tf, .gitignore',
      language: 'hcl',
      lines: [
        '# backend.tf',
        'terraform {',
        '  backend "s3" {',
        '    bucket       = "acme-tfstate-111122223333"',
        '    key          = "acme-infra/terraform.tfstate"',
        '    region       = "us-east-1"',
        '    encrypt      = true',
        '    use_lockfile = true',
        '    assume_role  = { role_arn = "arn:aws:iam::111122223333:role/tf-apply" }',
        '  }',
        '}',
        '',
        '# versions.tf',
        'terraform {',
        '  required_version = "~> 1.11.0"',
        '  required_providers {',
        '    aws = {',
        '      source = "hashicorp/aws"',
        '    }',
        '  }',
        '}',
        '',
        '# main.tf: staging and prod use "terraform workspace select <env>"',
        'module "orders_db" {',
        '  source         = "git::https://github.com/acme/tf-modules.git//rds?ref=main"',
        '  identifier     = "orders-${terraform.workspace}"',
        '  instance_class = terraform.workspace == "prod" ? "db.r6g.2xlarge" : "db.t4g.medium"',
        '  username       = "orders_admin"',
        '  password       = var.db_password # TF_VAR_db_password from CI secrets',
        '}',
        '',
        '# state-bucket.tf',
        'resource "aws_s3_bucket_policy" "tfstate" {',
        '  bucket = aws_s3_bucket.tfstate.id',
        '  policy = jsonencode({',
        '    Version = "2012-10-17"',
        '    Statement = [{',
        '      Sid       = "AllowAccountRead"',
        '      Effect    = "Allow"',
        '      Principal = { AWS = "arn:aws:iam::111122223333:root" }',
        '      Action    = ["s3:GetObject", "s3:ListBucket"]',
        '      Resource  = [aws_s3_bucket.tfstate.arn, "${aws_s3_bucket.tfstate.arn}/*"]',
        '    }]',
        '  })',
        '}',
        '',
        '# .gitignore',
        '.terraform/',
        '.terraform.lock.hcl',
        '*.tfplan',
      ],
    },
    defects: [
      {
        lines: [29, 40],
        title: 'The database password is in a state that every role in the account can read',
        why: 'The `password` argument puts the secret in the state in plain text. The `:root` principal delegates access to the whole account, and no statement denies other principals. Any role with a broad S3 read policy, such as `ReadOnlyAccess`, can read the state.',
        fix: 'Use `manage_master_user_password = true` or `password_wo`. Name only the plan and apply role ARNs in the bucket policy, and deny other principals.',
      },
      {
        lines: [18, 25, 49],
        title: 'Provider and module are not pinned, and the lock file is not committed',
        why: 'With no `version`, `init` takes the newest major provider. With `.terraform.lock.hcl` ignored, each runner can pick a different build. `ref=main` changes the module with no diff here.',
        fix: 'Set `version = "~> 6.10"`, commit `.terraform.lock.hcl`, and pin the module to a commit SHA.',
      },
      {
        lines: [9, 23],
        title: 'Staging and production share one backend and one apply role',
        why: 'Workspaces keep two states in one bucket under one role. A staging pull request runs with credentials that can change and destroy production.',
        fix: 'Give each environment its own account, backend, and apply role. Keep one directory or root module per environment.',
      },
    ],
    decoys: [
      {
        lines: [8],
        why: '`use_lockfile = true` with no `dynamodb_table` is correct for Terraform 1.11+. S3 native locking replaces the deprecated DynamoDB lock table.',
      },
    ],
    explanation:
      'The defects combine. Any account role can read a state that holds the password. One apply role for both environments lets a staging run change production. Unpinned code changes what runs with that role. The lock setting is correct.',
  },
  retrieval: [
    {
      id: '27.2.r1',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'A state with 2,300 resources takes 11 minutes to plan, mostly for the refresh. After a split, a service state has 120 resources. Estimate its plan time in seconds.',
      unit: 's',
      answer: 34,
      tolerance: { kind: 'ratio', factor: 2 },
      steps: [
        'Refresh time is about linear in the resource count, because Terraform reads each object from the API.',
        'Time per resource: 11 × 60 s / 2,300 ≈ 0.29 s.',
        'Service state: 120 × 0.29 s ≈ 34 s.',
      ],
      explanation:
        'The split also removes review cost. The reviewer reads a plan of 120 resources, and the lock blocks only that one service.',
    },
    {
      id: '27.2.r2',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c'],
      prompt:
        'You write a decision note for the `acme-infra` state with 2,300 resources for staging and production. Which split do you select?',
      options: [
        {
          id: 'a',
          text: 'One account, backend, and role per environment. In production, separate states for network, data, cluster, and services, linked by SSM outputs.',
          correct: true,
          why: 'Each split limits the blast radius of one apply and its credentials. The change rate of each layer matches its review cadence, and SSM outputs share IDs with no state access.',
        },
        {
          id: 'b',
          text: 'CLI workspaces for staging and production in the current backend.',
          correct: false,
          why: 'Workspaces share one backend and one role. A staging run still has the rights to change production.',
        },
        {
          id: 'c',
          text: 'One state per team, each with `terraform_remote_state` access to the network state.',
          correct: false,
          why: 'Team lines do not match blast radius. `terraform_remote_state` also gives every team read access to the full network state and its secrets.',
        },
        {
          id: 'd',
          text: 'Keep one state, and run the plan with `-target` for the changed resources.',
          correct: false,
          why: '`-target` skips dependencies and hides drift in the rest of the state. Terraform warns that it is for exceptions, not for normal work.',
        },
      ],
      justify: true,
      explanation:
        'Split by environment for credentials and isolation. Then split by blast radius and change rate, so that a daily service change never holds the lock or the rights of the network.',
    },
    {
      id: '27.2.r3',
      type: 'choice',
      exercise: 'recall',
      proofs: ['a'],
      prompt:
        'Two pipeline runs start an apply on the same S3 state with `use_lockfile = true`. The first run takes 6 minutes. What happens to the second run?',
      options: [
        {
          id: 'a',
          text: 'It fails with `Error acquiring the state lock`, unless it waits with `-lock-timeout` and the first run ends in time.',
          correct: true,
          why: 'The lock object exists while the first run is active. Terraform retries until the timeout, which is 0 s by default, then fails with no write.',
        },
        {
          id: 'b',
          text: 'It runs in parallel and merges its changes with the first run.',
          correct: false,
          why: 'Terraform never merges states. This is the reason for the lock.',
        },
        {
          id: 'c',
          text: 'It overwrites the first run, because the last writer wins on S3.',
          correct: false,
          why: 'That happens only with no lock, or after a forced lock release while the first run is active. Then the state can lose resources.',
        },
      ],
      explanation:
        'The lock makes runs on one state serial. Long runs on one large state block every other pull request, which is a reason to split.',
    },
    {
      id: '27.2.r4',
      type: 'choice',
      exercise: 'drill',
      proofs: ['e', 'b'],
      prompt:
        'Incident review. The plan for the pull request "orders: log retention 30 to 90 days" has this update on line 340. CloudTrail shows `ModifyDBInstance` by `oncall-jlee` two days ago. What do you do first?',
      artifact: {
        title: 'terraform plan (line 338 to 343)',
        language: 'text',
        lines: [
          '  # module.data.aws_db_instance.orders will be updated in-place',
          '  ~ resource "aws_db_instance" "orders" {',
          '        id             = "db-7HXQ2EXAMPLE"',
          '      ~ instance_class = "db.r6g.2xlarge" -> "db.r6g.xlarge"',
          '        # (61 unchanged attributes hidden)',
          '    }',
        ],
      },
      options: [
        {
          id: 'a',
          text: 'Block the apply. Codify `db.r6g.2xlarge` in the config, then plan again.',
          correct: true,
          why: 'The update reverts an incident fix. The config must reflect the decision of the incident, so the next plan shows no drift.',
        },
        {
          id: 'b',
          text: 'Approve. The config is the source of truth, so the plan is correct.',
          correct: false,
          why: 'The config is out of date, not correct. The apply shrinks the database at peak and repeats the incident.',
        },
        {
          id: 'c',
          text: 'Add `ignore_changes = [instance_class]` to stop the noise.',
          correct: false,
          why: 'This hides all future size changes. Terraform then never manages the size, and the next drift is invisible.',
        },
        {
          id: 'd',
          text: 'Apply now, and resize the database again in the console after the apply.',
          correct: false,
          why: 'The database shrinks first, and the console change makes the same drift again for the next pull request.',
        },
      ],
      explanation:
        'A plan that changes an attribute outside the diff needs a decision: codify or revert. An unrelated pull request must not make it.',
    },
    {
      id: '27.2.r5',
      type: 'defect',
      exercise: 'review',
      proofs: ['b'],
      prompt:
        'An agent wrote the versions, backend, and main files for the production `orders` data state. Only the data-state apply role can use this backend. Mark the lines that need a change, or approve the files if they are correct.',
      artifact: {
        title: 'versions.tf, backend.tf, main.tf, .gitignore (production data state)',
        language: 'hcl',
        lines: [
          'terraform {',
          '  required_version = "~> 1.11.0"',
          '  required_providers {',
          '    aws = { source = "hashicorp/aws", version = "~> 6.10" }',
          '  }',
          '  backend "s3" {',
          '    bucket       = "acme-tfstate-prod-444455556666"',
          '    key          = "data/orders/terraform.tfstate"',
          '    region       = "us-east-1"',
          '    encrypt      = true',
          '    use_lockfile = true',
          '  }',
          '}',
          '',
          'data "aws_ssm_parameter" "private_subnets" {',
          '  name = "/prod/network/private-subnet-ids"',
          '}',
          '',
          'module "orders_db" {',
          '  source = "git::https://github.com/acme/tf-modules.git//rds?ref=4f2c9e1b7a0d3c5e8f6a1b2c3d4e5f6a7b8c9d0e"',
          '  manage_master_user_password = true',
          '}',
          '',
          '# .gitignore: .terraform/ and *.tfplan (lock file is committed)',
        ],
      },
      defects: [],
      explanation:
        'Approve. Line 4 uses `~>`, which allows 6.x minor updates, but the committed lock file pins the exact build until `init -upgrade`. Line 11 has no DynamoDB table, which is correct for 1.11+. Line 15 reads the subnets from SSM, not from the network state. The module is pinned to a SHA, and RDS keeps the password.',
    },
  ],
  checklist: [
    'The state is remote, versioned, encrypted, and locked, and only pipeline roles can read it.',
    'No argument puts a secret in the state where a managed secret or a write-only argument works.',
    'The CLI, the providers, and the modules are pinned, and `.terraform.lock.hcl` is committed.',
    'Production has its own account, backend, and role, separate from staging.',
    'The plan touches no attribute outside the diff. If it does, someone decided to codify or revert that drift.',
  ],
  glossary: [
    'remote-backend',
    'state-lock',
    'use-lockfile',
    'forced-lock-release',
    'secrets-in-state',
    'write-only-argument',
    'manage-master-user-password',
    'refresh-only-plan',
    'drift-detection',
    'detailed-exitcode',
    'version-constraint',
    'dependency-lock-file',
    'module-pinning',
    'cli-workspace',
    'state-split',
    'terraform-remote-state',
  ],
};
