import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'terraform-state',
    term: 'Terraform state',
    definition:
      'A file that maps each resource address in the config to a real resource ID, with its last known attributes. Teams keep it in a remote backend such as S3. Lesson 27.2 teaches it in full.',
  },
  {
    id: 'terraform-provider',
    term: 'Terraform provider',
    definition:
      'A plugin that turns Terraform resources into calls to one API, such as AWS, Google Cloud, or Azure. It decides which attribute changes need a replacement.',
    aws: 'hashicorp/aws provider (v5+)',
    gcp: 'hashicorp/google provider',
    azure: 'hashicorp/azurerm provider',
  },
  {
    id: 'terraform-plan',
    term: 'Terraform plan',
    definition:
      'The list of actions that Terraform will take to make the real resources match the config. It compares the config, the state, and the real resources. The format is the same for every provider and for OpenTofu.',
  },
  {
    id: 'saved-plan',
    term: 'Saved plan',
    definition:
      'A plan written to a file with `terraform plan -out=tfplan`. `terraform apply tfplan` runs exactly those actions, and it refuses to run if the state changed since the plan.',
  },
  {
    id: 'plan-action',
    term: 'Plan action',
    definition:
      'What Terraform will do to one resource: create (`+`), destroy (`-`), update (`~`), replace (`-/+` or `+/-`), read (`<=`), or move.',
  },
  {
    id: 'forces-replacement',
    term: 'Forces replacement',
    definition:
      'The plan comment on an attribute that the API cannot change on an existing resource. Terraform must destroy the resource and create a new one, with a new ID and, for data stores, no data.',
  },
  {
    id: 'create-before-destroy',
    term: 'Create before destroy',
    definition:
      'A replacement order where Terraform creates the new resource first and destroys the old one after. The plan shows it as `+/-`. The default order is destroy first, shown as `-/+`.',
  },
  {
    id: 'count-index-shift',
    term: 'count index shift',
    definition:
      'The effect of removing an item from a list used with `count`. Every later item moves to a lower index, so Terraform changes or replaces those resources, and destroys the last index.',
  },
  {
    id: 'terraform-for-each',
    term: 'for_each',
    definition:
      'A Terraform argument that creates one resource per key of a map or set. Resources are addressed by key, such as `private["use1-az1"]`, so removing one key does not shift the others.',
  },
  {
    id: 'drift',
    term: 'Drift',
    definition:
      'A difference between the real resource and the Terraform state, caused by a change outside Terraform. The next apply undoes the outside change unless the config is updated to match.',
  },
  {
    id: 'plan-json',
    term: 'Plan JSON',
    definition:
      'The machine-readable plan from `terraform show -json tfplan`. Each entry in `resource_changes` has an address and a list of actions, such as `["delete","create"]`.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd17-5-tf-model',
    title: 'What Terraform compares to make a plan',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'cfg', kind: 'note', label: 'HCL config', sub: '*.tf in the PR', col: 0, row: 0 },
      { id: 'cli', kind: 'process', label: 'terraform plan', sub: 'CI runner', col: 1, row: 0 },
      { id: 'api', kind: 'external', label: 'AWS API', sub: 'real resources', col: 2, row: 0 },
      { id: 'state', kind: 'datastore', label: 'state file', sub: 's3://tf-state', col: 0, row: 1 },
      { id: 'plan', kind: 'note', label: 'tfplan', sub: 'saved plan file', col: 1, row: 1 },
    ],
    edges: [
      { id: 'e1', from: 'cfg', to: 'cli', kind: 'sync', label: 'read' },
      { id: 'e2', from: 'state', to: 'cli', kind: 'sync', label: 'read' },
      { id: 'e3', from: 'cli', to: 'api', kind: 'sync', label: 'refresh' },
      { id: 'e4', from: 'api', to: 'cli', kind: 'reply', label: 'real values', labelSide: 'b' },
      { id: 'e5', from: 'cli', to: 'plan', kind: 'async', label: 'diff' },
    ],
    steps: [
      {
        caption: 'Terraform reads the config in the pull request: the desired resources, each with an address such as `aws_db_instance.orders`.',
        active: ['cfg', 'cli', 'e1'],
        packet: 'e1',
      },
      {
        caption: 'It reads the state: which real resource ID belongs to each address.',
        active: ['state', 'cli', 'e2'],
        packet: 'e2',
      },
      {
        caption: 'It asks the provider API for the current values of each resource. Outside changes show up here as drift.',
        active: ['cli', 'api', 'e3', 'e4'],
        packet: 'e4',
      },
      {
        caption: 'The difference becomes the plan. Saved with `-out=tfplan`, it is the exact list of actions that the apply will run.',
        active: ['cli', 'plan', 'e5'],
        packet: 'e5',
      },
    ],
  },
  {
    id: 'd17-5-count-shift',
    title: 'Removing the first item of a count list',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 's0', kind: 'note', label: 'private[0]', sub: 'state: az1', col: 0, row: 0 },
      { id: 's1', kind: 'note', label: 'private[1]', sub: 'state: az2', col: 1, row: 0 },
      { id: 's2', kind: 'note', label: 'private[2]', sub: 'state: az4', col: 2, row: 0 },
      { id: 'n0', kind: 'note', label: 'private[0]', sub: 'config: az2', col: 0, row: 1 },
      { id: 'n1', kind: 'note', label: 'private[1]', sub: 'config: az4', col: 1, row: 1 },
      { id: 'n2', kind: 'note', label: 'private[2]', sub: 'out of range', col: 2, row: 1 },
    ],
    edges: [
      { id: 'r0', from: 's0', to: 'n0', kind: 'sync', label: 'replace' },
      { id: 'r1', from: 's1', to: 'n1', kind: 'sync', label: 'replace' },
      { id: 'r2', from: 's2', to: 'n2', kind: 'sync', label: 'destroy' },
    ],
    steps: [
      {
        caption: 'The state holds three subnets by index: `[0]` in az1, `[1]` in az2, `[2]` in az4.',
        active: ['s0', 's1', 's2'],
      },
      {
        caption: 'The agent removes az1 from the zone list. The list is now `[az2, az4]`, so index 0 means az2.',
        active: ['n0', 'n1', 'n2'],
      },
      {
        caption: '`[0]` and `[1]` get a new zone and a new CIDR. Both attributes force replacement, so two healthy subnets are destroyed and created again.',
        active: ['s0', 'n0', 's1', 'n1', 'r0', 'r1'],
        packet: 'r0',
      },
      {
        caption: '`[2]` no longer exists in the config, so Terraform destroys the az4 subnet. Every interface in the three subnets must move first, or the destroy fails.',
        active: ['s2', 'n2', 'r2'],
        failed: ['r2', 'n2'],
        packet: 'r2',
      },
    ],
  },
  {
    id: 'd17-5-plan-gate',
    title: 'A plan gate in CI',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'pr', kind: 'process', label: 'agent PR', sub: '*.tf change', col: 0, row: 0 },
      { id: 'plan', kind: 'process', label: 'CI plan', sub: '-out=tfplan', col: 1, row: 0 },
      { id: 'chk', kind: 'process', label: 'delete check', sub: 'plan JSON', col: 2, row: 0 },
      { id: 'rev', kind: 'client', label: 'reviewer', sub: 'reads ~ on SG', col: 3, row: 0 },
      { id: 'blk', kind: 'note', label: 'blocked', sub: 'needs owner OK', col: 2, row: 1 },
      { id: 'apply', kind: 'process', label: 'apply tfplan', sub: 'same file', col: 3, row: 1 },
    ],
    edges: [
      { id: 'e1', from: 'pr', to: 'plan', kind: 'sync' },
      { id: 'e2', from: 'plan', to: 'chk', kind: 'sync', label: 'show -json' },
      { id: 'e3', from: 'chk', to: 'rev', kind: 'sync', label: 'no delete' },
      { id: 'e4', from: 'chk', to: 'blk', kind: 'sync', label: 'stateful del' },
      { id: 'e5', from: 'rev', to: 'apply', kind: 'sync', label: 'approve' },
    ],
    failures: ['e4'],
  },
];

export const lesson: Lesson = {
  id: '17.5',
  title: 'Terraform: read a plan',
  minutes: 22,
  objectives: [
    'Read a plan output. Find an unintended destroy.',
    'Classify each plan action, and reconcile the summary line with the resource list.',
    'Find a security change hidden in an in-place update, such as a rule source that becomes `0.0.0.0/0`.',
  ],
  pretest: [
    {
      id: '17.5.p1',
      type: 'choice',
      exercise: 'predict',
      prompt: 'A plan shows `-/+ resource "aws_db_instance" "orders"`. What will the apply do?',
      options: [
        {
          id: 'a',
          text: 'Destroy the database, then create a new, empty one.',
          correct: true,
          why: '`-/+` means destroy and then create a replacement. The new instance has a new ID and none of the old data, unless it restores from a snapshot.',
        },
        {
          id: 'b',
          text: 'Update the database in place with a short restart.',
          correct: false,
          why: 'An in-place update is `~`. The `-/+` symbol always means a new resource.',
        },
        {
          id: 'c',
          text: 'Create a second database next to the old one.',
          correct: false,
          why: 'That is `+`. A replacement removes the old resource; `-/+` removes it first.',
        },
      ],
      explanation: 'Learn the symbols before you read a plan. A database line with `-` in its symbol is a data-loss question.',
    },
    {
      id: '17.5.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A plan has exactly one action: a security group that must be replaced. What does the summary line say?',
      options: [
        {
          id: 'a',
          text: '`Plan: 1 to add, 0 to change, 1 to destroy.`',
          correct: true,
          why: 'A replacement counts as one add and one destroy. It never counts as a change.',
        },
        {
          id: 'b',
          text: '`Plan: 0 to add, 1 to change, 0 to destroy.`',
          correct: false,
          why: 'Change counts only in-place updates (`~`). A reviewer who expects this line misses replacements.',
        },
        {
          id: 'c',
          text: '`Plan: 1 to add, 1 to change, 1 to destroy.`',
          correct: false,
          why: 'The replacement is not also counted as a change.',
        },
      ],
      explanation: 'When the destroy count is above 0, find every destroy in the list before you approve.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'An agent pull request "Tidy subnets and rename the orders database" has a 412-line plan. The summary line is `Plan: 6 to add, 9 to change, 3 to destroy.` The reviewer reads the first 80 lines and approves.',
    },
    {
      kind: 'p',
      text: 'The apply destroys `aws_db_instance.orders` and creates a new, empty database. The config has `skip_final_snapshot = true`, and automated backups are deleted with the instance by default. The last manual snapshot is 9 days old.',
    },
  ],
  segments: [
    {
      id: '17.5.s1',
      heading: 'What a plan is',
      blocks: [
        {
          kind: 'p',
          text: 'Terraform reads the config (HCL) and the {{term:terraform-state|state}}. It reads the real resources through the {{term:terraform-provider|provider}} API. The {{term:terraform-plan|plan}} is the difference between them.',
        },
        { kind: 'diagram', diagramId: 'd17-5-tf-model', caption: 'Step through the three inputs and the output.' },
        {
          kind: 'p',
          text: 'Make a {{term:saved-plan|saved plan}} with `terraform plan -out=tfplan`, review it, and apply that file. Then the apply does exactly what the reviewer saw. A plain `terraform apply` makes a new plan, which can differ.',
        },
      ],
    },
    {
      id: '17.5.s2',
      heading: 'Action symbols',
      blocks: [
        {
          kind: 'p',
          text: 'Each resource block starts with a comment and a symbol for its {{term:plan-action|plan action}}. A replacement prints `must be replaced`. The attribute that causes it prints `# forces replacement`.',
        },
        {
          kind: 'table',
          head: ['Symbol', 'Plan text', 'Meaning', 'Review risk'],
          rows: [
            ['`+`', '`will be created`', 'Create', 'Low; check exposure and cost'],
            ['`~`', '`will be updated in-place`', 'Change attributes', 'Read every `~` on rules, routes, policies'],
            ['`-`', '`will be destroyed`', 'Delete', 'High for data stores, keys, addresses'],
            ['`-/+`', '`must be replaced`', 'Destroy, then create', 'Highest: data loss and downtime'],
            ['`+/-`', '`must be replaced`', '{{term:create-before-destroy|Create before destroy}}', 'Downtime is lower; data is still new'],
            ['`<=`', '`will be read during apply`', 'Read a data source', 'Low'],
            ['(none)', '`has moved to`', 'New address, same resource', 'None; no destroy'],
          ],
        },
        {
          kind: 'p',
          text: 'The summary counts a replacement as one add and one destroy. `(known after apply)` and `(sensitive value)` hide values, not risk.',
        },
        {
          kind: 'ask',
          question: 'A plan says `Plan: 2 to add, 0 to change, 2 to destroy.` The pull request says "rename only". What do you search for?',
          answer:
            'Search for `must be replaced` and `will be destroyed`. Equal add and destroy counts usually mean replacements. Find the `# forces replacement` line in each one to see which rename caused it.',
        },
      ],
    },
    {
      id: '17.5.s3',
      heading: 'Why a resource is destroyed',
      blocks: [
        {
          kind: 'list',
          items: [
            'An attribute that the API cannot change {{term:forces-replacement|forces replacement}}: a subnet `cidr_block` or `availability_zone`, a security group `name` or `description`, an RDS `db_name` or `storage_encrypted`.',
            'A {{term:count-index-shift|count index shift}}: removing a list item moves every later index. The plan says `(because index [2] is out of range for count)`.',
            'A renamed resource in config is a new address. With no `moved` block, the plan says `(because aws_db_instance.orders is not in configuration)`.',
          ],
        },
        { kind: 'diagram', diagramId: 'd17-5-count-shift', caption: 'Step through the removal of the first zone from a count list.' },
        {
          kind: 'p',
          text: 'With {{term:terraform-for-each|for_each}}, resources have keys, such as `private["use1-az1"]`. Removing one key does not touch the others. A move from count to keys prints `has moved to`, with no destroy.',
        },
      ],
    },
    {
      id: '17.5.s4',
      heading: 'What a destroy deletes',
      blocks: [
        {
          kind: 'p',
          text: 'Rank each destroy by its blast radius. Stateless resources come back the same. Stateful resources come back empty or different, and other systems may depend on the old value.',
        },
        {
          kind: 'table',
          head: ['Resource type', 'What is lost', 'Recoverable', 'Block the apply'],
          rows: [
            ['`aws_db_instance`', 'All data since the last snapshot, if `skip_final_snapshot = true`', 'Only from snapshots (21.4)', 'Yes'],
            ['`aws_eip`', 'The public address that partners allow-list', 'No: a new address', 'Yes'],
            ['`aws_kms_key`', 'All data encrypted with it, after the 7–30 day waiting period', 'Only inside the waiting period', 'Yes'],
            ['`aws_security_group`', 'Nothing, but the delete fails while interfaces use it', 'Yes', 'Usually: it hangs the apply'],
            ['`aws_subnet`', 'Every interface in it must leave first', 'Yes, with downtime', 'Yes during traffic'],
          ],
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'Set `deletion_protection = true` on production databases. The RDS API then refuses the delete, and the apply fails before any data is lost.',
        },
      ],
    },
    {
      id: '17.5.s5',
      heading: 'Read the whole plan, by machine first',
      blocks: [
        {
          kind: 'p',
          text: 'Long plans hide changes in the middle. {{term:plan-json|Plan JSON}} from `terraform show -json tfplan` lists each `resource_changes[].change.actions`, for example `["delete","create"]`. A CI check can fail when a stateful type has `delete`.',
        },
        {
          kind: 'artifact',
          artifact: {
            title: 'CI step: list every delete',
            language: 'shell',
            lines: [
              'terraform plan -out=tfplan -input=false',
              'terraform show -json tfplan \\',
              '  | jq -r \'.resource_changes[] | select(.change.actions | index("delete")) | "\\(.address) \\(.change.actions)"\'',
            ],
          },
        },
        { kind: 'diagram', diagramId: 'd17-5-plan-gate', caption: 'The machine finds the destroys. The human reads every `~` on security resources.' },
        {
          kind: 'p',
          text: 'A section `Objects have changed outside of Terraform` shows {{term:drift}}. The apply will undo that outside change, such as a manual hotfix, unless the config is updated to match.',
        },
        {
          kind: 'ask',
          question: 'Why does the gate check the JSON, and not search the text for `destroy`?',
          answer:
            'The text format can change between versions, and a long plan can be cut in the CI log. The JSON lists every resource with exact action names, so the check is complete and stable.',
        },
      ],
    },
  ],
  worked: {
    title: 'List every destroy with its cause and impact',
    problem: [
      { kind: 'p', text: 'An agent pull request "Drop zone a, rename app group". Read the plan excerpt.' },
      {
        kind: 'artifact',
        artifact: {
          title: 'terraform plan (excerpt)',
          language: 'text',
          lines: [
            '  # aws_security_group.app must be replaced',
            '-/+ resource "aws_security_group" "app" {',
            '      ~ id   = "sg-0c2d" -> (known after apply)',
            '      ~ name = "orders-app" -> "orders-api-app" # forces replacement',
            '        # (6 unchanged attributes hidden)',
            '    }',
            '  # aws_subnet.private[0] must be replaced',
            '-/+ resource "aws_subnet" "private" {',
            '      ~ availability_zone = "us-east-1a" -> "us-east-1b" # forces replacement',
            '      ~ cidr_block        = "10.20.16.0/20" -> "10.20.32.0/20" # forces replacement',
            '    }',
            '  # aws_subnet.private[1] must be replaced',
            '-/+ resource "aws_subnet" "private" {',
            '      ~ availability_zone = "us-east-1b" -> "us-east-1d" # forces replacement',
            '      ~ cidr_block        = "10.20.32.0/20" -> "10.20.48.0/20" # forces replacement',
            '    }',
            '  # aws_subnet.private[2] will be destroyed',
            '  # (because index [2] is out of range for count)',
            '  - resource "aws_subnet" "private" {',
            '      - cidr_block = "10.20.48.0/20" -> null',
            '    }',
            'Plan: 3 to add, 0 to change, 4 to destroy.',
          ],
        },
      },
    ],
    steps: [
      { text: 'Read the summary: 4 destroys and 3 adds. Expect 3 replacements and 1 pure destroy.', fade: 0 },
      { text: 'Search for `must be replaced`, `will be destroyed`, and `has moved to`. You find the group, subnets `[0]` and `[1]`, and subnet `[2]`.', fade: 0 },
      {
        text: 'Causes: the group `name` forces replacement. Subnets `[0]` and `[1]` shift index, so zone and CIDR change. Subnet `[2]` is out of range for count.',
        fade: 1,
      },
      {
        text: 'Impact: all three subnets hold running tasks, so the destroys fail or cut capacity. The group is in use, so its delete hangs on `DependencyViolation`.',
        fade: 0,
      },
      { text: 'Check the counts: adds are group, `[0]`, `[1]` = 3. Destroys are the same 3 plus `[2]` = 4. The list matches the summary.', fade: 1 },
      {
        text: 'Decide: block the apply. Ask the agent to keep the group name, move the subnets to `for_each` with `moved` blocks (27.1), and remove only the az1 key.',
        fade: 2,
      },
    ],
    result:
      'Four destroys from two causes: a forced replacement by name, and a count index shift. None was the intent of the pull request, so the plan is blocked.',
  },
  failureModes: [
    {
      title: 'Stateful replacement applied',
      symptom: 'After an apply, the service fails on every query, and the data is gone.',
      signals:
        'Apply log: `aws_db_instance.orders: Destroying... [id=db-7XKQ2M]`, then `Creation complete after 9m41s`. Service log: `relation "orders" does not exist`.',
      fix: 'Restore from the newest snapshot (21.4). Add a CI gate on stateful deletes and set `deletion_protection = true`.',
    },
    {
      title: 'Security group replacement stuck',
      symptom: 'The apply hangs for many minutes and then fails. Some resources are already changed.',
      signals:
        '`aws_security_group.app: Still destroying... [id=sg-0c2d, 10m0s elapsed]`, then `api error DependencyViolation: resource sg-0c2d has a dependent object`.',
      fix: 'Revert the `name` or `description` change. Lesson 27.1 teaches the replacement order rules.',
    },
    {
      title: 'The apply differs from the reviewed plan',
      symptom: 'The apply changes resources that were not in the pull request plan.',
      signals:
        'The apply output lists actions that the review did not show. The pipeline ran `terraform apply -auto-approve` with no saved plan.',
      fix: 'Save the plan file and apply it. If the state changed after the plan, Terraform refuses with `Saved plan is stale`, and you plan again.',
    },
  ],
  drill: {
    id: '17.5.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt:
      'An agent pull request "Move subnets to for_each and rename the database" has this plan. Review it. Mark each line that causes a defect.',
    artifact: {
      title: 'terraform plan, PR #318 (excerpt)',
      language: 'text',
      lines: [
        'Terraform used the selected providers to generate the following execution plan.',
        'Resource actions are indicated with the following symbols:',
        '  ~ update in-place',
        '-/+ destroy and then create replacement',
        '',
        'Terraform will perform the following actions:',
        '',
        '  # aws_db_instance.orders must be replaced',
        '-/+ resource "aws_db_instance" "orders" {',
        '      ~ address                = "orders-prod.c9akciq32xyz.us-east-1.rds.amazonaws.com" -> (known after apply)',
        '      ~ arn                    = "arn:aws:rds:us-east-1:123456789012:db:orders-prod" -> (known after apply)',
        '      ~ db_name                = "orders" -> "orders_main" # forces replacement',
        '      ~ endpoint               = "orders-prod.c9akciq32xyz.us-east-1.rds.amazonaws.com:5432" -> (known after apply)',
        '      ~ id                     = "db-7XKQ2MZPLN4RT" -> (known after apply)',
        '        identifier             = "orders-prod"',
        '      ~ latest_restorable_time = "2026-11-30T09:55:00Z" -> (known after apply)',
        '      ~ resource_id            = "db-7XKQ2MZPLN4RT" -> (known after apply)',
        '      ~ status                 = "available" -> (known after apply)',
        '        tags                   = { "service" = "orders" }',
        '        # (38 unchanged attributes hidden)',
        '    }',
        '',
        '  # aws_security_group.db will be updated in-place',
        '  ~ resource "aws_security_group" "db" {',
        '        id                     = "sg-0e3f7a21"',
        '      ~ ingress                = [',
        '          - {',
        '              - cidr_blocks      = ["10.20.0.0/16"]',
        '              - description      = "postgres from vpc"',
        '              - from_port        = 5432',
        '              - ipv6_cidr_blocks = []',
        '              - prefix_list_ids  = []',
        '              - protocol         = "tcp"',
        '              - security_groups  = []',
        '              - self             = false',
        '              - to_port          = 5432',
        '            },',
        '          + {',
        '              + cidr_blocks      = ["0.0.0.0/0"]',
        '              + description      = "postgres from vpc"',
        '              + from_port        = 5432',
        '              + ipv6_cidr_blocks = []',
        '              + prefix_list_ids  = []',
        '              + protocol         = "tcp"',
        '              + security_groups  = []',
        '              + self             = false',
        '              + to_port          = 5432',
        '            },',
        '        ]',
        '        name                   = "orders-db"',
        '        # (7 unchanged attributes hidden)',
        '    }',
        '',
        '  # aws_subnet.private[0] has moved to aws_subnet.private["use1-az1"]',
        '    resource "aws_subnet" "private" {',
        '        id                     = "subnet-0b21"',
        '        # (17 unchanged attributes hidden)',
        '    }',
        '',
        '  # aws_subnet.private[1] has moved to aws_subnet.private["use1-az2"]',
        '    resource "aws_subnet" "private" {',
        '        id                     = "subnet-0b22"',
        '        # (17 unchanged attributes hidden)',
        '    }',
        '',
        '  # aws_subnet.private[2] has moved to aws_subnet.private["use1-az4"]',
        '    resource "aws_subnet" "private" {',
        '        id                     = "subnet-0b23"',
        '        # (17 unchanged attributes hidden)',
        '    }',
        '',
        '  # aws_db_parameter_group.orders will be updated in-place',
        '  ~ resource "aws_db_parameter_group" "orders" {',
        '        id                     = "orders-pg16"',
        '      ~ tags                   = {',
        '          + "owner"   = "team-orders"',
        '            # (1 unchanged element hidden)',
        '        }',
        '        # (5 unchanged attributes hidden)',
        '    }',
        '',
        'Plan: 1 to add, 2 to change, 1 to destroy.',
        '',
        '# rds.tf in the same PR (excerpt; these lines did not change)',
        '  skip_final_snapshot = true',
        '  # deletion_protection is not set (default: false)',
      ],
    },
    defects: [
      {
        lines: [8, 9, 12, 85, 86],
        title: 'The production database is destroyed and created empty',
        why: '`db_name` cannot change on an existing instance, so it forces replacement. The config has `skip_final_snapshot = true` and no deletion protection, so no final snapshot runs, and automated backups go with the instance. All orders since the last manual snapshot are lost.',
        fix: 'Block the apply. Keep `db_name = "orders"`; a database rename needs SQL inside PostgreSQL, not a new instance. Keep `skip_final_snapshot = false` and set `deletion_protection = true`.',
      },
      {
        lines: [28, 39],
        title: 'An in-place update opens PostgreSQL to every source address',
        why: 'The ingress source changes from `10.20.0.0/16` to `0.0.0.0/0`, and the description stays "postgres from vpc". The `~` symbol and the unchanged description make it look like a no-op. Now every peered or hub-connected network can connect to 5432. If the database ever gets a public address, the internet can connect too.',
        fix: 'Revert the rule. Use a security group reference to the app group as the source.',
      },
    ],
    decoys: [
      {
        lines: [54, 60, 66],
        why: 'The subnets moved from count indexes to `for_each` keys. `has moved to` with no changes keeps the same subnet IDs. A move is not a destroy.',
      },
      {
        lines: [75, 76],
        why: 'A tag added to the parameter group is a harmless in-place update.',
      },
    ],
    explanation:
      'The summary line shows one destroy, and the pull request title says "rename". A rename that forces replacement on a database is a blocker. The second defect hides inside a `~` with an unchanged description, so read every in-place change to a security resource.',
  },
  retrieval: [
    {
      id: '17.5.r1',
      type: 'match',
      exercise: 'label',
      proofs: ['a'],
      prompt: 'Match each plan symbol to what the apply does.',
      pairs: [
        { id: 'a', left: '`-/+`', right: 'Destroy the resource, then create the replacement' },
        { id: 'b', left: '`+/-`', right: 'Create the replacement, then destroy the old resource' },
        { id: 'c', left: '`~`', right: 'Change attributes of the existing resource' },
        { id: 'd', left: '`<=`', right: 'Read a data source during the apply' },
        { id: 'e', left: '`has moved to`', right: 'Change only the address in state' },
      ],
      explanation:
        'Any symbol with `-` removes a resource. For a data store, a key, or an address, that is a data or access loss.',
    },
    {
      id: '17.5.r2',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a', 'b'],
      multiple: true,
      prompt: 'An agent pull request changes these attributes. Which changes force a replacement in the AWS provider? Select all that apply.',
      options: [
        {
          id: 'a',
          text: '`cidr_block` of an `aws_subnet`',
          correct: true,
          why: 'A subnet cannot change its range. Every interface in it must leave before the destroy.',
        },
        {
          id: 'b',
          text: '`description` of an `aws_security_group`',
          correct: true,
          why: 'The EC2 API cannot change a group description, so a text edit replaces the group. Agents often "improve" descriptions.',
        },
        {
          id: 'c',
          text: '`instance_class` of an `aws_db_instance`',
          correct: false,
          why: 'This is an in-place modify. It can cause a restart or a failover, but the data stays.',
        },
        {
          id: 'd',
          text: '`tags` of any resource',
          correct: false,
          why: 'Tags change in place on all common AWS resources.',
        },
      ],
      explanation:
        'You do not need to remember every rule. The plan prints `# forces replacement` on the attribute. Your job is to search for it and judge the impact.',
    },
    {
      id: '17.5.r3',
      type: 'order',
      exercise: 'order',
      proofs: ['c'],
      prompt: 'Put the steps of a safe Terraform change pipeline in order.',
      items: [
        { id: 'a', text: 'CI runs `terraform plan -out=tfplan` on the pull request.' },
        { id: 'b', text: 'A check reads `terraform show -json tfplan` and fails on any delete of a stateful type.' },
        { id: 'c', text: 'A reviewer reads every `~` on security groups, routes, and policies, and the summary line.' },
        { id: 'd', text: 'The reviewer approves the pull request.' },
        { id: 'e', text: 'The pipeline runs `terraform apply tfplan` with the same saved file.' },
      ],
      explanation:
        'The machine check finds destroys in any plan size. The human review covers what a machine cannot judge. The saved file makes the apply equal to the review.',
    },
    {
      id: '17.5.r4',
      type: 'defect',
      exercise: 'review',
      proofs: ['b'],
      prompt: 'The pull request says "Remove unused IAM statements, no resource changes". Review the plan. Mark each line that causes a defect.',
      artifact: {
        title: 'terraform plan, PR #322 (excerpt)',
        language: 'text',
        lines: [
          '  # aws_iam_role_policy.orders_task will be updated in-place',
          '  ~ resource "aws_iam_role_policy" "orders_task" {',
          '        id     = "orders-task:orders-task-policy"',
          '      ~ policy = jsonencode(',
          '          ~ { Statement = [ # (2 unchanged elements hidden), - { Action = "sqs:*", Resource = "*" } ] }',
          '        )',
          '    }',
          '',
          '  # aws_kms_key.orders will be destroyed',
          '  # (because aws_kms_key.orders is not in configuration)',
          '  - resource "aws_kms_key" "orders" {',
          '      - arn                     = "arn:aws:kms:us-east-1:123456789012:key/6f1c2a9e-0b7d-4e55-9c3a-2d8e4f1b7a60" -> null',
          '      - deletion_window_in_days = 30 -> null',
          '      - description             = "orders data at rest" -> null',
          '    }',
          '',
          'Plan: 0 to add, 1 to change, 1 to destroy.',
        ],
      },
      defects: [
        {
          lines: [9, 10, 11],
          title: 'The KMS key for orders data is scheduled for deletion',
          why: 'The key was removed from the config, so Terraform destroys it. After the 30-day window, every snapshot, volume, and object encrypted with it is unreadable. The pull request says "no resource changes".',
          fix: 'Put the key back in the config. Add a CI gate that fails on any `aws_kms_key` delete. Lesson 27.1 teaches the lifecycle tools that block a destroy.',
        },
      ],
      decoys: [
        {
          lines: [5],
          why: 'Removing an `sqs:*` on `*` statement narrows the role. This matches the pull request and is correct.',
        },
      ],
      explanation:
        'The summary line says 1 to destroy, and the description says no resource changes. That contradiction alone is enough to stop and search for `will be destroyed`.',
    },
    {
      id: '17.5.r5',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'Last night the on-call engineer raised `max_connections` in the RDS parameter group in the console to stop an outage. Today a plan shows `Objects have changed outside of Terraform` for that parameter group, and the config still has the old value. What happens if you apply?',
      options: [
        {
          id: 'a',
          text: 'The apply sets `max_connections` back to the old value, and the outage can return.',
          correct: true,
          why: 'The config is the desired state. The apply undoes the drift unless the config is updated to the new value first.',
        },
        {
          id: 'b',
          text: 'Terraform keeps the console value, because it is newer.',
          correct: false,
          why: 'Terraform has no idea of newer. It makes the real resource match the config.',
        },
        {
          id: 'c',
          text: 'The apply fails until someone resolves the drift by hand.',
          correct: false,
          why: 'Drift does not block an apply. That is why it is dangerous.',
        },
      ],
      explanation: 'After an incident hotfix in the console, update the config in the same day. Read the drift section of every plan.',
    },
    {
      id: '17.5.r6',
      type: 'choice',
      exercise: 'recall',
      proofs: ['c', 'b'],
      prompt: 'A pipeline runs `terraform plan` on the pull request, and later runs `terraform apply -auto-approve` on merge. What is the risk?',
      options: [
        {
          id: 'a',
          text: 'The apply makes a new plan. If the state or the real resources changed after the review, it can run actions nobody reviewed.',
          correct: true,
          why: 'Only a saved plan file binds the apply to the review. Other merges and drift can change the plan in between.',
        },
        {
          id: 'b',
          text: 'None. The config is the same, so the plan is the same.',
          correct: false,
          why: 'The plan also depends on the state and the real resources. Both can change between the review and the merge.',
        },
        {
          id: 'c',
          text: 'The apply is slower because it plans twice.',
          correct: false,
          why: 'Speed is not the issue. The issue is that the reviewed plan and the applied plan can differ.',
        },
      ],
      explanation:
        'Apply the saved plan file. Terraform refuses it with `Saved plan is stale` when the state changed, which forces a new review.',
    },
  ],
  checklist: [
    'Do the add, change, and destroy counts match the resources in the plan?',
    'Does any stateful resource (database, volume, bucket, key, Elastic IP) show `-/+`, `+/-`, or `-`?',
    'Does any in-place `~` on a security group, route table, or policy widen access?',
    'Does the plan show drift that the apply will undo?',
    'Will the pipeline apply the exact saved plan that you reviewed?',
  ],
  glossary: [
    'terraform-state',
    'terraform-provider',
    'terraform-plan',
    'saved-plan',
    'plan-action',
    'forces-replacement',
    'create-before-destroy',
    'count-index-shift',
    'terraform-for-each',
    'drift',
    'plan-json',
  ],
};
