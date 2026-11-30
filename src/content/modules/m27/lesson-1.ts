import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'resource-address',
    term: 'Resource address',
    definition:
      'The name of a resource in Terraform config and state, such as `module.db.aws_db_instance.this`. Terraform matches config to state by this address, not by the real object.',
  },
  {
    id: 'remote-id',
    term: 'Remote ID',
    definition:
      'The ID of the real object in the cloud API, such as the RDS instance identifier `orders-prod` or a security group ID. The state links each resource address to one remote ID.',
  },
  {
    id: 'lifecycle-block',
    term: 'lifecycle block',
    definition:
      'A nested block in a Terraform resource that changes how Terraform plans that resource: `prevent_destroy`, `create_before_destroy`, `ignore_changes`, and `replace_triggered_by`.',
  },
  {
    id: 'prevent-destroy',
    term: 'prevent_destroy',
    definition:
      'A lifecycle rule that makes any plan fail when the plan destroys or replaces the resource. It protects only while the resource block stays in the config.',
  },
  {
    id: 'name-prefix',
    term: 'name_prefix',
    definition:
      'An argument that lets the provider add a unique suffix to a resource name. It lets a replacement exist next to the old resource, so `create_before_destroy` does not collide on a fixed name.',
  },
  {
    id: 'ignore-changes',
    term: 'ignore_changes',
    definition:
      'A lifecycle rule that tells Terraform not to correct the listed attributes when the real object differs from the config. `ignore_changes = all` hides all drift on the resource.',
  },
  {
    id: 'replace-triggered-by',
    term: 'replace_triggered_by',
    definition:
      'A lifecycle rule that forces a replacement of the resource when another listed resource or attribute changes.',
  },
  {
    id: 'moved-block',
    term: 'moved block',
    definition:
      'A Terraform block, from version 1.1, that changes the address of a resource in state from an old address to a new one. The plan shows `has moved to` and no destroy.',
  },
  {
    id: 'import-block',
    term: 'import block',
    definition:
      'A Terraform block, from version 1.5, that adopts an existing real object into state at a given address. The plan shows `will be imported`, so the import is reviewed like any other change.',
  },
  {
    id: 'removed-block',
    term: 'removed block',
    definition:
      'A Terraform block, from version 1.7, that removes a resource from state. With `lifecycle { destroy = false }`, Terraform forgets the object and does not delete it.',
  },
  {
    id: 'generated-config',
    term: 'Generated config',
    definition:
      'Draft HCL that `terraform plan -generate-config-out=FILE` writes for each `import` block with no resource block. It copies every attribute, including defaults, and needs a review before a commit.',
  },
  {
    id: 'principal-unique-id',
    term: 'Principal unique ID',
    definition:
      'The internal ID that AWS gives each IAM role or user, such as `AROA...` for a role. A role that is deleted and created again with the same name gets a new unique ID.',
    aws: 'IAM RoleId (AROA prefix)',
  },
  {
    id: 'deletion-protection',
    term: 'Deletion protection',
    definition:
      'A setting on the cloud resource itself that makes the API refuse a delete call. It works even when a tool or a person sends the delete by mistake.',
    aws: 'RDS `deletion_protection`, DynamoDB deletion protection, EC2 termination protection',
    gcp: 'Cloud SQL deletion protection',
    azure: 'Resource locks (CanNotDelete)',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd27-1-identities',
    title: 'Address, state, and remote ID',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'old', kind: 'note', label: 'old address', sub: 'aws_db_instance', col: 0, row: 0 },
      { id: 'st', kind: 'datastore', label: 'state', sub: 'address ↔ ID', col: 1, row: 0 },
      { id: 'obj', kind: 'external', label: 'orders-prod', sub: 'RDS, 1.2 TB', col: 2, row: 0 },
      { id: 'new', kind: 'note', label: 'new address', sub: 'module.db…this', col: 0, row: 1 },
      { id: 'empty', kind: 'external', label: 'new instance', sub: 'empty', col: 2, row: 1 },
    ],
    edges: [
      { id: 'e1', from: 'old', to: 'st', kind: 'link', label: 'in state' },
      { id: 'e2', from: 'st', to: 'obj', kind: 'link', label: 'remote ID' },
      { id: 'e3', from: 'new', to: 'empty', kind: 'sync', label: 'create new' },
    ],
    steps: [
      {
        caption: 'Before the change, the config address `aws_db_instance.orders` is in state. The state links it to the remote ID `orders-prod`.',
        active: ['old', 'st', 'obj', 'e1', 'e2'],
      },
      {
        caption: 'The agent moves the block into a module. The new address has no entry in state, so Terraform plans a create.',
        active: ['new', 'empty', 'e3'],
        packet: 'e3',
      },
      {
        caption: 'The old address is in state but not in config. Terraform plans a destroy of `orders-prod` and its 1.2 TB of data.',
        active: ['st', 'obj', 'e2'],
        failed: ['obj'],
      },
    ],
  },
  {
    id: 'd27-1-moved',
    title: 'A moved block renames the address in state',
    cols: 4,
    rows: 1,
    nodes: [
      { id: 'cfg', kind: 'note', label: 'config', sub: 'module.db…this', col: 0, row: 0 },
      { id: 'mv', kind: 'process', label: 'moved block', sub: 'from → to', col: 1, row: 0 },
      { id: 'st', kind: 'datastore', label: 'state', sub: 'address renamed', col: 2, row: 0 },
      { id: 'obj', kind: 'external', label: 'orders-prod', sub: 'kept', col: 3, row: 0 },
    ],
    edges: [
      { id: 'e1', from: 'cfg', to: 'mv', kind: 'link' },
      { id: 'e2', from: 'mv', to: 'st', kind: 'sync', label: 'rename' },
      { id: 'e3', from: 'st', to: 'obj', kind: 'link', label: 'same ID' },
    ],
    steps: [
      {
        caption: 'The state has `aws_db_instance.orders`. The config has only `module.db.aws_db_instance.this`. The plan shows a destroy and a create.',
        active: ['cfg', 'st', 'obj'],
        failed: ['obj'],
      },
      {
        caption: 'Add `moved { from = aws_db_instance.orders  to = module.db.aws_db_instance.this }` to the config.',
        active: ['cfg', 'mv', 'e1'],
      },
      {
        caption: 'During the plan, Terraform renames the address in state before it compares config and state.',
        active: ['mv', 'st', 'e2'],
        packet: 'e2',
      },
      {
        caption: 'The plan prints `has moved to` and `0 to destroy`. The remote ID `orders-prod` and its data stay.',
        active: ['st', 'obj', 'e3'],
      },
    ],
  },
  {
    id: 'd27-1-adopt',
    title: 'Adopt with import, release with removed',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'a', kind: 'datastore', label: 'old state', sub: 'monolith', col: 0, row: 0 },
      { id: 'b', kind: 'datastore', label: 'new state', sub: 'logging', col: 2, row: 0 },
      { id: 'obj', kind: 'external', label: 'S3 bucket', sub: 'acme-prod-logs', col: 1, row: 1 },
      { id: 'warn', kind: 'note', label: 'both own it', sub: 'undo each other', col: 1, row: 0 },
    ],
    edges: [
      { id: 'e1', from: 'a', to: 'obj', kind: 'async', label: 'removed' },
      { id: 'e2', from: 'b', to: 'obj', kind: 'sync', label: 'import' },
    ],
    failures: ['warn'],
    steps: [
      {
        caption: 'The old state releases the bucket with a `removed` block and `destroy = false`. The bucket stays in AWS.',
        active: ['a', 'obj', 'e1'],
        packet: 'e1',
      },
      {
        caption: 'The new state adopts the bucket with an `import` block. The plan shows `will be imported` and no create.',
        active: ['b', 'obj', 'e2'],
        packet: 'e2',
      },
      {
        caption: 'If only the import happens, two states own one bucket. Each apply undoes the changes of the other.',
        active: ['a', 'b', 'warn'],
        failed: ['warn'],
      },
    ],
  },
  {
    id: 'd27-1-tool',
    title: 'Select the tool for a replacement',
    cols: 2,
    rows: 3,
    nodes: [
      { id: 'q1', kind: 'note', label: 'address only?', sub: 'rename, module', col: 0, row: 0 },
      { id: 'q2', kind: 'note', label: 'not in state?', sub: 'object exists', col: 0, row: 1 },
      { id: 'q3', kind: 'note', label: 'no API update?', sub: 'forces replacement', col: 0, row: 2 },
      { id: 't1', kind: 'process', label: 'moved block', col: 1, row: 0 },
      { id: 't2', kind: 'process', label: 'import block', col: 1, row: 1 },
      { id: 't3', kind: 'service', label: 'migration plan', sub: 'snapshot, restore', col: 1, row: 2 },
    ],
    edges: [
      { id: 'y1', from: 'q1', to: 't1', kind: 'sync', label: 'yes' },
      { id: 'n1', from: 'q1', to: 'q2', kind: 'sync', label: 'no' },
      { id: 'y2', from: 'q2', to: 't2', kind: 'sync', label: 'yes' },
      { id: 'n2', from: 'q2', to: 'q3', kind: 'sync', label: 'no' },
      { id: 'y3', from: 'q3', to: 't3', kind: 'sync', label: 'yes' },
    ],
    steps: [
      {
        caption: 'Only the address changed: write a `moved` block. The object and its data stay.',
        active: ['q1', 't1', 'y1'],
        packet: 'y1',
      },
      {
        caption: 'The object exists but no state has it: write an `import` block.',
        active: ['q2', 't2', 'y2', 'n1'],
        packet: 'y2',
      },
      {
        caption: 'The API cannot change the attribute in place. No Terraform block helps, so the change becomes a data migration with its own plan.',
        active: ['q3', 't3', 'y3', 'n2'],
        packet: 'y3',
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '27.1',
  title: 'Replacement and identity in Terraform',
  minutes: 25,
  objectives: [
    'Find three plan changes that replace a stateful resource, and select a lifecycle rule, a moved block, or an import.',
    'Predict the effect of a replaced IAM role on the trust and resource policies that name it.',
    'Decide when no Terraform tool can prevent a replacement, so the change needs a planned data migration.',
  ],
  pretest: [
    {
      id: '27.1.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'An agent renames `resource "aws_db_instance" "orders"` to `resource "aws_db_instance" "orders_primary"`. The `identifier` stays `orders-prod`. No other line changes. What does `terraform plan` show?',
      options: [
        {
          id: 'a',
          text: 'One destroy of `aws_db_instance.orders` and one create of `aws_db_instance.orders_primary`.',
          correct: true,
          why: 'Terraform matches config to state by address. The new address has no state entry, and the old address has no config, so it plans a create and a destroy.',
        },
        {
          id: 'b',
          text: 'No changes, because the identifier `orders-prod` is the same.',
          correct: false,
          why: 'Terraform does not match resources by their attributes. A same identifier does not link the new address to the old object.',
        },
        {
          id: 'c',
          text: 'An update in place that renames the resource.',
          correct: false,
          why: 'A resource name in config is not an attribute of the real object. Terraform has no update for it and does not detect renames.',
        },
        {
          id: 'd',
          text: 'A plan error, because two resources use the same identifier.',
          correct: false,
          why: 'Only one resource block exists in the config. The plan succeeds. The apply can fail later, but the database destroy is already in the plan.',
        },
      ],
      explanation:
        'A rename in config is a new resource to Terraform. Only a `moved` block tells Terraform that the old and new addresses are the same object.',
    },
    {
      id: '27.1.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A resource block has `lifecycle { prevent_destroy = true }`. An agent deletes the whole resource block in a cleanup pull request. What does the plan do?',
      options: [
        {
          id: 'a',
          text: 'It plans the destroy. The rule went out of the config together with the block.',
          correct: true,
          why: 'Terraform reads `prevent_destroy` from the config. With no block, no rule exists, and the object in state is planned for destroy.',
        },
        {
          id: 'b',
          text: 'It fails with `Instance cannot be destroyed`.',
          correct: false,
          why: 'That error needs the rule in the config. Terraform does not store lifecycle rules in state.',
        },
        {
          id: 'c',
          text: 'It removes the resource from state and keeps the object.',
          correct: false,
          why: 'Only a `removed` block with `destroy = false` does this. A deleted block means destroy.',
        },
      ],
      explanation:
        '`prevent_destroy` guards only against plans that keep the block. API-side deletion protection is the guard that also works when the block is gone.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'An agent opens a pull request: "Move orders database into the shared `db` module". The plan summary is `Plan: 4 to add, 2 to change, 4 to destroy.` The diff looks like a clean refactor.',
    },
    {
      kind: 'p',
      text: 'On line 212 of the plan, `aws_db_instance.orders` will be destroyed. The database is 1.2 TB and takes 9,000 writes/s at peak. The same pull request sets `storage_encrypted = true` on this instance.',
    },
    {
      kind: 'p',
      text: 'The pull request also renames `aws_iam_role.orders_reader`. A partner account trusts that role. After a similar change last quarter, the partner integration failed with `AccessDenied` for 3 hours, although the new role had the same name.',
    },
  ],
  segments: [
    {
      id: '27.1.s1',
      heading: 'A resource has two identities',
      blocks: [
        {
          kind: 'p',
          text: 'Each resource has a {{term:resource-address|resource address}}, such as `module.db.aws_db_instance.this`. It also has a {{term:remote-id|remote ID}}, such as the instance identifier `orders-prod`. The {{term:terraform-state|state}} links the two.',
        },
        { kind: 'diagram', diagramId: 'd27-1-identities', caption: 'Step through what a move into a module does with no link in state.' },
        {
          kind: 'p',
          text: 'A new address with no link is a new object to Terraform. So a rename or a move into a module gives a create and a destroy. The second cause of replacement is an attribute that the API cannot update. The plan marks it with {{term:forces-replacement|forces replacement}} (17.5).',
        },
        {
          kind: 'ask',
          question: 'The plan has one `aws_db_instance` destroyed and one `aws_db_instance` created, with the same identifier. What is the most probable cause?',
          answer:
            'An address change with no `moved` block. A matched pair of destroy and create with the same type and the same identifier is the signature of a refactor. Search the diff for the old address.',
        },
      ],
    },
    {
      id: '27.1.s2',
      heading: 'Lifecycle rules and their limits',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:lifecycle-block|lifecycle block}} changes how Terraform plans one resource. Each rule has a limit that agents often miss. Read the table before you approve a lifecycle change.',
        },
        {
          kind: 'table',
          head: ['Rule', 'Effect on the plan', 'When it fails', 'Review risk'],
          rows: [
            [
              '{{term:prevent-destroy|prevent_destroy}}',
              'Plan fails with `Instance cannot be destroyed`',
              'When the block or the rule is deleted',
              'A cleanup PR deletes the block and the rule with it',
            ],
            [
              '{{term:create-before-destroy|create_before_destroy}}',
              'Replacement order `+/-`: new first, old after',
              'A fixed unique name collides, such as `InvalidGroup.Duplicate`',
              'Use {{term:name-prefix|name_prefix}} or a generated name',
            ],
            [
              '{{term:ignore-changes|ignore_changes}}',
              'Listed attributes are never corrected',
              'Does not fail: it hides drift',
              '`ignore_changes = all` or a security attribute hides exposure',
            ],
            [
              '{{term:replace-triggered-by|replace_triggered_by}}',
              'Forces a replacement when another resource changes',
              'Replaces more than you expect',
              'Never on a data store',
            ],
          ],
        },
        {
          kind: 'notice',
          level: 'warning',
          text: '`ignore_changes` on `ingress`, `policy`, or encryption attributes stops Terraform from removing a manual change. A console rule that opens port 5432 to `0.0.0.0/0` then stays open for good.',
        },
      ],
    },
    {
      id: '27.1.s3',
      heading: 'Refactor without a destroy: moved',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:moved-block|moved block}} renames the address in state during the plan. The plan prints `has moved to` and no destroy. Use it for a rename, a move into a module, and a change from `count` to `for_each`.',
        },
        {
          kind: 'artifact',
          artifact: {
            title: 'moves.tf',
            language: 'hcl',
            lines: [
              'moved {',
              '  from = aws_db_instance.orders',
              '  to   = module.db.aws_db_instance.this',
              '}',
              '',
              'moved {',
              '  from = aws_subnet.private[0]',
              '  to   = aws_subnet.private["use1-az1"]',
              '}',
            ],
          },
        },
        { kind: 'diagram', diagramId: 'd27-1-moved', caption: 'Step through the plan with and without the moved block.' },
        {
          kind: 'p',
          text: 'A move works only inside one state. A move to another state needs a `removed` block in the old state and an `import` block in the new one (27.2). Keep `moved` blocks in shared modules for some releases, because other callers still need them.',
        },
        {
          kind: 'ask',
          question: 'Why is a `moved` block better than running `terraform state mv` on a laptop?',
          answer:
            'The block is in the pull request, so the reviewer sees it and the plan shows the move. The command changes the state with no review and no record in Git. A wrong command can leave the state and the config out of step for the next apply.',
        },
      ],
    },
    {
      id: '27.1.s4',
      heading: 'Adopt and release: import and removed',
      blocks: [
        {
          kind: 'p',
          text: 'An {{term:import-block|import block}} adopts a real object: `import { to = aws_s3_bucket.logs  id = "acme-prod-logs" }`. The plan shows `will be imported`. The flag `-generate-config-out` writes {{term:generated-config|generated config}}, which you must review before you commit it.',
        },
        {
          kind: 'p',
          text: 'A {{term:removed-block|removed block}} with `lifecycle { destroy = false }` forgets an object and does not delete it. Prefer these blocks to the `state mv`, `state rm`, and `import` commands, because the blocks show in the reviewed plan.',
        },
        { kind: 'diagram', diagramId: 'd27-1-adopt', caption: 'Step through a move of a bucket from one state to another.' },
        {
          kind: 'notice',
          level: 'caution',
          text: 'One object in two states has two owners. Each apply corrects the changes of the other, and a destroy in one state deletes the object for both.',
        },
      ],
    },
    {
      id: '27.1.s5',
      heading: 'When no tool helps',
      blocks: [
        {
          kind: 'p',
          text: 'Some changes always replace the object. Examples are `storage_encrypted` from false to true on RDS, the `hash_key` of a DynamoDB table, and a bucket name. No lifecycle rule changes this, so the change is a data migration.',
        },
        {
          kind: 'list',
          ordered: true,
          items: [
            'Take a snapshot of the instance.',
            'Copy the snapshot with encryption and a KMS key.',
            'Restore a new instance from the encrypted copy.',
            'Sync the writes since the snapshot, for example with logical replication.',
            'Cut over the clients, then delete the old instance later. M34 gives the full plan.',
          ],
        },
        { kind: 'diagram', diagramId: 'd27-1-tool', caption: 'Step through the three questions for each destroy in a plan.' },
        {
          kind: 'p',
          text: 'An IAM role that is replaced with the same name gets a new {{term:principal-unique-id|principal unique ID}}. AWS stores trust and resource policies with the unique ID. A policy that named the old role does not match the new role, and the trust policy shows `AROA...` instead of an ARN.',
        },
        {
          kind: 'p',
          text: 'Use defense in depth on stateful resources. {{term:deletion-protection|Deletion protection}} makes the API refuse the delete, even when the block is gone. `prevent_destroy` makes the plan fail before the apply starts.',
        },
        {
          kind: 'ask',
          question: 'The old instance has `deletion_protection = true`, and the plan destroys it. What happens at apply?',
          answer:
            'The destroy call fails with an error from the API, so the data stays. But the create of the new instance can already have run, so the apply ends half done. Block the plan in review instead.',
        },
      ],
    },
  ],
  worked: {
    title: 'Make the database-module refactor apply with zero destroys',
    problem: [
      {
        kind: 'p',
        text: 'The plan for the agent pull request has 4 destroys. Remove every destroy that a Terraform tool can prevent. Split out each change that no tool can make safe.',
      },
      {
        kind: 'artifact',
        artifact: {
          title: 'terraform plan (excerpt: the stateful destroys)',
          language: 'text',
          lines: [
            '# aws_db_instance.orders will be destroyed',
            '  (because aws_db_instance.orders is not in configuration)',
            '# module.db.aws_db_instance.this will be created',
            '    + identifier        = "orders-prod"',
            '    + storage_encrypted = true',
            '# aws_iam_role.orders_reader will be destroyed',
            '# aws_iam_role.orders_read will be created',
            '    + name = "orders-reader"',
            'Plan: 4 to add, 2 to change, 4 to destroy.',
          ],
        },
      },
    ],
    steps: [
      {
        text: 'List each destroy and its cause. The instance and the role are address changes. The instance also sets `storage_encrypted = true`, which RDS cannot change in place.',
        fade: 0,
      },
      {
        text: 'Write `moved { from = aws_db_instance.orders  to = module.db.aws_db_instance.this }` for the instance address change.',
        fade: 1,
      },
      {
        text: 'Plan again. The instance now shows `has moved to`. The encryption line now shows `forces replacement`, so one destroy of `orders-prod` remains.',
        fade: 1,
      },
      {
        text: 'Remove `storage_encrypted = true` from this pull request. Open a migration task: snapshot, encrypted copy, restore, sync, cut over.',
        fade: 2,
      },
      {
        text: 'Write a second `moved` block from `aws_iam_role.orders_reader` to `aws_iam_role.orders_read`. The role keeps its unique ID, so the partner trust still works.',
        fade: 0,
      },
      {
        text: 'Add `prevent_destroy = true` in the module, and confirm `deletion_protection = true` on the instance.',
        fade: 0,
      },
    ],
    result:
      'The refactor applies with 0 destroys for stateful types. The encryption becomes a separate migration with a cutover plan, and the role keeps its unique ID, so the partner trust still works.',
  },
  failureModes: [
    {
      title: 'Refactor without a moved block',
      symptom: 'A refactor pull request destroys a database and creates an empty one with the same identifier.',
      signals:
        'The plan has the same count of adds and destroys with matching types, such as one `aws_db_instance` destroyed and one created. The apply log shows `aws_db_instance.orders: Destroying... [id=orders-prod]`.',
      fix: 'Block the apply. Add `moved` blocks. Add a CI check that fails on any `delete` action for a stateful type in the {{term:plan-json|plan JSON}}.',
    },
    {
      title: 'Collision with create_before_destroy',
      symptom: 'The apply fails in the middle of a replacement. The old resource still exists, and the new one is never created.',
      signals:
        'Apply error: `InvalidGroup.Duplicate: The security group \'orders-db\' already exists for VPC \'vpc-0a1b2c3d\'`. The resource has `create_before_destroy = true` and a fixed `name`.',
      fix: 'Use `name_prefix`, or remove `create_before_destroy` for resources with fixed unique names.',
    },
    {
      title: 'Replaced role breaks a trust',
      symptom: 'A partner integration fails right after an apply that renamed or replaced an IAM role. The new role has the same name.',
      signals:
        'CloudTrail in the partner account shows `AccessDenied` on `sts:AssumeRole`. The partner policy shows a principal like `AROAEXAMPLEID4XQ2` instead of the role ARN.',
      fix: 'Ask the partner to name the role again in its policy. Do not rename or replace roles that external policies name, unless the change is coordinated.',
    },
  ],
  drill: {
    id: '27.1.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt:
      'An agent opened the pull request "Refactor database into module and enable encryption". Review the diff and the plan. Mark each line that causes data loss or a security exposure.',
    artifact: {
      title: 'PR #482: main.tf, security.tf, and plan output',
      language: 'hcl',
      lines: [
        '# PR #482 (agent): moves the orders DB into module.db, enables',
        '# storage encryption (audit finding SEC-114), silences plan noise.',
        '# Plan noise on main before this PR (every run):',
        '#   ~ resource "aws_security_group" "db" {',
        '#       - ingress { cidr_blocks = ["0.0.0.0/0"], from_port = 5432 }',
        '',
        '# main.tf',
        'module "db" {',
        '  source              = "../modules/rds-postgres"',
        '  identifier          = "orders-prod"',
        '  instance_class      = "db.r6g.2xlarge"',
        '  allocated_storage   = 1200',
        '  storage_encrypted   = true # SEC-114',
        '  kms_key_id          = aws_kms_key.rds.arn',
        '  deletion_protection = true',
        '}',
        '# removed: resource "aws_db_instance" "orders" { ... }',
        '',
        '# security.tf',
        'resource "aws_security_group" "db" {',
        '  name   = "orders-db"',
        '  vpc_id = var.vpc_id',
        '  ingress {',
        '    from_port       = 5432',
        '    to_port         = 5432',
        '    protocol        = "tcp"',
        '    security_groups = [aws_security_group.app.id]',
        '  }',
        '  lifecycle {',
        '    ignore_changes = [ingress] # stop plan noise',
        '  }',
        '}',
        '',
        'resource "aws_security_group" "app" {',
        '  name_prefix = "orders-app-"',
        '  vpc_id      = var.vpc_id',
        '  lifecycle {',
        '    create_before_destroy = true',
        '  }',
        '}',
        '',
        '# terraform plan (excerpt)',
        '  # aws_db_instance.orders will be destroyed',
        '  # (because aws_db_instance.orders is not in configuration)',
        '  - resource "aws_db_instance" "orders" {',
        '      - deletion_protection = false -> null',
        '      - identifier          = "orders-prod" -> null',
        '    }',
        '  # module.db.aws_db_instance.this will be created',
        '  + resource "aws_db_instance" "this" {',
        '      + identifier        = "orders-prod"',
        '      + storage_encrypted = true',
        '    }',
        'Plan: 1 to add, 0 to change, 1 to destroy.',
      ],
    },
    defects: [
      {
        lines: [17, 43, 44, 46],
        title: 'The move into the module has no moved block, so the plan destroys orders-prod',
        why: 'The old address leaves the config and the new address has no state entry. Terraform destroys the 1.2 TB instance, and the old instance has no deletion protection to stop the API call.',
        fix: 'Add `moved { from = aws_db_instance.orders  to = module.db.aws_db_instance.this }`. Plan again and require 0 destroys for `aws_db_instance`.',
      },
      {
        lines: [13],
        title: 'storage_encrypted = true on an existing instance forces replacement',
        why: 'RDS cannot encrypt an existing instance in place. After the `moved` block is added, the plan still shows `-/+` with `forces replacement`, and no lifecycle rule changes that.',
        fix: 'Remove the encryption change from this pull request. Make it a migration: encrypted snapshot copy, restore, sync, cutover, with its own review.',
      },
      {
        lines: [30],
        title: 'ignore_changes on ingress hides an open database port',
        why: 'The "plan noise" is Terraform trying to remove a console rule that opens 5432 to `0.0.0.0/0`. The rule hides that exposure and stops Terraform from ever closing it.',
        fix: 'Delete the `ignore_changes`. Apply the config to remove the open rule, and find who added it through CloudTrail `AuthorizeSecurityGroupIngress`.',
      },
    ],
    decoys: [
      {
        lines: [35, 38],
        why: '`name_prefix` with `create_before_destroy` is correct. The replacement gets a unique name, so it does not collide with the old group.',
      },
    ],
    explanation:
      'Three changes interact. The missing `moved` block causes the destroy now. Even with the block, the encryption change still forces a replacement. The `ignore_changes` turns a temporary exposure into a permanent one. Read each destroy and each lifecycle rule for its cause.',
  },
  retrieval: [
    {
      id: '27.1.r1',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'A Terraform apply replaces `aws_iam_role.partner_reader` with a new role of the same name. The partner account has a bucket policy that names the role ARN. What happens to the partner access?',
      options: [
        {
          id: 'a',
          text: 'It fails with `AccessDenied`. The partner policy is bound to the unique ID of the old role.',
          correct: true,
          why: 'AWS stores the principal as the unique ID. The policy now shows an `AROA...` ID that matches no role, so the new role gets no access.',
        },
        {
          id: 'b',
          text: 'It works, because the ARN of the new role is the same.',
          correct: false,
          why: 'A same ARN is not enough. The stored policy uses the unique ID, and the new role has a new one.',
        },
        {
          id: 'c',
          text: 'It works after IAM eventual consistency, about 10 seconds.',
          correct: false,
          why: 'Propagation delay is real, but it is not the cause. The policy never matches the new role until someone saves it again.',
        },
        {
          id: 'd',
          text: 'The apply fails, because a policy in another account names the role.',
          correct: false,
          why: 'IAM does not check policies in other accounts before a delete. The apply succeeds, and the failure shows up later in the partner account.',
        },
      ],
      explanation:
        'Treat IAM roles named by external policies as stateful. A replacement breaks every policy outside this state that names the role.',
    },
    {
      id: '27.1.r2',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c', 'b'],
      prompt:
        'The team moves the bucket `acme-prod-logs` from the monolith state to a new `logging` state. Which approach do you approve?',
      options: [
        {
          id: 'a',
          text: 'A `removed` block with `destroy = false` in the monolith, and an `import` block in the `logging` config. Review both plans.',
          correct: true,
          why: 'Both steps show in reviewed plans. The monolith forgets the bucket with no delete, and the new state adopts it with no create.',
        },
        {
          id: 'b',
          text: 'Copy the resource block into the `logging` config, and keep it in the monolith until the next quarter.',
          correct: false,
          why: 'Two states then own one bucket. Each apply undoes the other, and a destroy in either state deletes the bucket for both.',
        },
        {
          id: 'c',
          text: 'Run `terraform state rm` and `terraform import` from a laptop with admin credentials.',
          correct: false,
          why: 'The result can be the same, but nobody reviews the commands, and Git has no record. A typo in an address leaves a resource in neither state or in both.',
        },
        {
          id: 'd',
          text: 'Delete the resource from the monolith config, then create the bucket again in `logging`.',
          correct: false,
          why: 'The delete destroys the bucket and its objects, or fails on a non-empty bucket. Bucket names are global, so another account can take the name in between.',
        },
      ],
      justify: true,
      explanation:
        'Moving between states is release plus adopt. The blocks make both steps reviewable and repeatable.',
    },
    {
      id: '27.1.r3',
      type: 'order',
      exercise: 'order',
      proofs: ['b', 'c'],
      prompt: 'Put the review steps for a refactor plan that shows destroys in the correct order.',
      items: [
        { id: 'a', text: 'List each destroy in the plan with its type and identifier.' },
        { id: 'b', text: 'Classify each destroy: address change or `forces replacement`.' },
        { id: 'c', text: 'Add a `moved` block for each address change.' },
        { id: 'd', text: 'Plan again and check 0 destroys for stateful types.' },
        { id: 'e', text: 'Move each forced replacement of a data store into a migration plan.' },
        { id: 'f', text: 'Approve the pull request with the plan output as evidence.' },
      ],
      explanation:
        'Fix the address changes first, because the second plan shows which replacements remain. Only those need a migration.',
    },
    {
      id: '27.1.r4',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'An `aws_db_instance` has `lifecycle { prevent_destroy = true }`. A pull request changes `storage_encrypted` from `false` to `true`. What happens?',
      options: [
        {
          id: 'a',
          text: 'The plan fails with `Instance cannot be destroyed`, and nothing is applied.',
          correct: true,
          why: 'The encryption change forces a replacement, and a replacement destroys the old object. The rule stops the plan before any apply.',
        },
        {
          id: 'b',
          text: 'Terraform encrypts the instance in place, because the rule forbids a replacement.',
          correct: false,
          why: 'The rule cannot add an API feature. RDS has no in-place encryption, so the only path is a replacement, which the rule blocks.',
        },
        {
          id: 'c',
          text: 'The apply runs as `create_before_destroy` and keeps the data.',
          correct: false,
          why: 'Create first gives a new empty instance. The data stays only in the old instance, which the rule protects.',
        },
        {
          id: 'd',
          text: 'Terraform ignores the attribute change and prints a warning.',
          correct: false,
          why: 'That is the behavior of `ignore_changes`, not of `prevent_destroy`.',
        },
      ],
      explanation:
        '`prevent_destroy` turns a silent data loss into a failed plan. The fix is a migration plan, not removing the rule.',
    },
    {
      id: '27.1.r5',
      type: 'choice',
      exercise: 'recall',
      proofs: ['b'],
      prompt:
        'An agent adds `create_before_destroy = true` to `aws_security_group.db`, which has `name = "orders-db"`. A later change forces a replacement. What happens at apply?',
      options: [
        {
          id: 'a',
          text: 'The create fails with `InvalidGroup.Duplicate`. The old group stays, and the replacement never exists.',
          correct: true,
          why: 'Security group names are unique in a VPC. The new group must exist before the old one goes, so the fixed name collides.',
        },
        {
          id: 'b',
          text: 'The replacement works, because AWS renames the old group first.',
          correct: false,
          why: 'Security group names cannot be changed. AWS does not rename anything for Terraform.',
        },
        {
          id: 'c',
          text: 'Terraform switches to destroy-first when it detects the name conflict.',
          correct: false,
          why: 'Terraform does not change the order at apply time. It fails, and the operator must fix the config.',
        },
      ],
      explanation:
        'Create-before-destroy needs two objects to exist at the same time. Use `name_prefix` or a generated name for every resource that uses it.',
    },
  ],
  checklist: [
    'Every address change in the diff has a `moved` block, and the plan shows 0 destroys for stateful types.',
    'No change forces a replacement of a database, volume, bucket, key, or role. If one does, it is split into a migration plan.',
    'Stateful resources have both API-side deletion protection and `prevent_destroy`.',
    'No `ignore_changes` hides a security attribute, such as ingress, a policy, or encryption.',
    'No renamed or replaced IAM role appears by ARN in a policy that this state does not manage.',
  ],
  glossary: [
    'resource-address',
    'remote-id',
    'lifecycle-block',
    'prevent-destroy',
    'name-prefix',
    'ignore-changes',
    'replace-triggered-by',
    'moved-block',
    'import-block',
    'removed-block',
    'generated-config',
    'principal-unique-id',
    'deletion-protection',
  ],
};
