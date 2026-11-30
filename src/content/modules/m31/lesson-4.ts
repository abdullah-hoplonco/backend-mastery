import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'finops',
    term: 'FinOps',
    definition:
      'A practice in which engineering, finance, and product share ownership of cloud cost. The FinOps Foundation framework has three phases: Inform (allocate and show cost), Optimize (rightsize, commit, remove waste), and Operate (budgets, reviews, owners).',
  },
  {
    id: 'showback',
    term: 'Showback',
    definition: 'A report that shows each team the cost of its resources, with no internal bill. It makes cost visible to the people who own the usage.',
  },
  {
    id: 'chargeback',
    term: 'Chargeback',
    definition: 'An internal bill that moves the cost of resources to the budget of the team that uses them.',
  },
  {
    id: 'cost-allocation-tag',
    term: 'Cost allocation tag',
    definition:
      'A resource tag that the billing data uses to group cost. On AWS, a user-defined tag counts only after activation in the management account, and only from the activation date unless you ask for a backfill.',
    aws: 'Cost allocation tags',
    gcp: 'Labels in the billing export',
    azure: 'Tags (with the tag inheritance setting in Cost Management)',
  },
  {
    id: 'tag-policy',
    term: 'Tag policy',
    definition:
      'An AWS Organizations policy that sets the allowed key spelling and values of a tag. It can block a tag change with a wrong value, but it does not block the create of an untagged resource.',
    gcp: 'Organization policies (labels are not enforced by default)',
    azure: 'Azure Policy (deny or modify effect)',
  },
  {
    id: 'default-tags',
    term: 'default_tags',
    definition:
      'A block in the Terraform AWS provider that adds tags to every resource that Terraform creates. It does not tag resources that another service launches, such as instances from an Auto Scaling group.',
  },
  {
    id: 'propagate-at-launch',
    term: 'propagate_at_launch',
    definition:
      'A flag on an Auto Scaling group tag. When it is true, the group copies the tag to each instance it launches. It does not tag the EBS volumes. Launch template `tag_specifications` tag both instances and volumes.',
  },
  {
    id: 'unallocated-cost',
    term: 'Unallocated cost',
    definition: 'The part of the bill that no tag, account, or rule assigns to a team, service, or tenant. Nobody owns it, so nobody decreases it.',
  },
  {
    id: 'shared-cost',
    term: 'Shared cost',
    definition:
      'Cost that serves many teams and has no single owner tag, such as a shared cluster, data transfer, or the support plan. A rule splits it, for example by usage share.',
  },
  {
    id: 'cost-categories',
    term: 'Cost Categories',
    definition:
      'An AWS billing feature that maps cost to your own groups with rules on account, tag, service, or usage type. It can also split shared cost across groups by a fixed share or in proportion to their cost.',
  },
  {
    id: 'split-cost-allocation-data',
    term: 'Split cost allocation data',
    definition:
      'An AWS billing feature for ECS and EKS. It splits the cost of an instance across the tasks or Pods on it, by their CPU and memory reservations and usage.',
    gcp: 'GKE cost allocation',
    azure: 'AKS cost analysis',
  },
  {
    id: 'unit-cost',
    term: 'Unit cost',
    definition:
      'Allocated cost, with a share of shared cost, divided by a business count. Examples: cost per 1,000 orders, or cost per active tenant per month. A rising unit cost signals a defect or a design change.',
  },
  {
    id: 'budget-action',
    term: 'Budget action',
    definition:
      'An action that AWS Budgets runs at a threshold: it can attach an IAM policy or an SCP, or stop chosen EC2 or RDS instances. It runs on billing data, so it acts hours after the spend.',
    gcp: 'Budget notifications to Pub/Sub, with your own automation',
    azure: 'Budget action groups',
  },
  {
    id: 'cost-and-usage-report',
    term: 'Cost and Usage Report (CUR 2.0)',
    definition:
      'The most detailed AWS billing data: one row per resource, usage type, and hour or day, with tags and split cost columns. You get it through Data Exports into S3.',
    gcp: 'Cloud Billing export to BigQuery',
    azure: 'Cost Management exports',
  },
  {
    id: 'rightsizing',
    term: 'Rightsizing',
    definition:
      'A change of instance size or type to match the measured need, with enough headroom for the peak and for a zone loss.',
  },
  {
    id: 'compute-optimizer',
    term: 'AWS Compute Optimizer',
    definition:
      'An AWS service that recommends instance types and sizes from CloudWatch metrics, by default over 14 days. It sees memory use only when the CloudWatch agent sends it.',
    gcp: 'Recommender (VM rightsizing)',
    azure: 'Azure Advisor',
  },
  {
    id: 'idle-resource',
    term: 'Idle resource',
    definition:
      'A resource that you pay for and nothing uses. Examples: an unattached EBS volume, an old snapshot, a load balancer with no targets, or an unused public IPv4 address.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd31-4-allocation',
    title: 'From billing rows to owners',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'cur', kind: 'note', label: 'CUR 2.0 rows', sub: 'resource x hour', col: 0, row: 1 },
      { id: 'rules', kind: 'process', label: 'Tag + category', sub: 'allocation rules', col: 1, row: 1 },
      { id: 'team', kind: 'note', label: 'Team or tenant', sub: 'tagged cost', col: 2, row: 0 },
      { id: 'split', kind: 'note', label: 'Split by Pod', sub: 'shared nodes', col: 2, row: 1 },
      { id: 'un', kind: 'note', label: 'Unallocated', sub: 'no owner', col: 2, row: 2 },
    ],
    edges: [
      { id: 'a1', from: 'cur', to: 'rules', kind: 'async', label: 'each row' },
      { id: 'a2', from: 'rules', to: 'team', kind: 'link', label: 'tag match' },
      { id: 'a3', from: 'rules', to: 'split', kind: 'link', label: 'split data' },
      { id: 'a4', from: 'rules', to: 'un', kind: 'link', label: 'no tag' },
    ],
    steps: [
      {
        caption: 'Each CUR row has a resource, a usage type, a cost, and the activated tags of that resource.',
        active: ['cur', 'rules', 'a1'],
        packet: 'a1',
      },
      {
        caption: 'Rows with an activated `team` or `cost-center` tag go to their owner.',
        active: ['rules', 'team', 'a2'],
        packet: 'a2',
      },
      {
        caption: 'A shared EKS node has one tag for many teams. Split cost allocation data divides it by the requests and usage of each Pod.',
        active: ['rules', 'split', 'a3'],
        packet: 'a3',
      },
      {
        caption: 'Rows with no tag and no rule have no owner. Instances from an Auto Scaling group with no tag propagation land here.',
        active: ['rules', 'un', 'a4'],
        failed: ['un'],
        packet: 'a4',
      },
      {
        caption: 'Cost that never has a tag, such as the support plan, goes through a Cost Categories split rule by the share of each team.',
        active: ['rules', 'team'],
      },
    ],
  },
  {
    id: 'd31-4-tag-path',
    title: 'Which resources get the tags',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'dt', kind: 'note', label: 'default_tags', sub: 'provider block', col: 0, row: 0 },
      { id: 'asg', kind: 'service', label: 'ASG', sub: 'Terraform creates', col: 1, row: 0 },
      { id: 'inst', kind: 'process', label: 'EC2 instances', sub: 'ASG launches', col: 2, row: 0 },
      { id: 'lt', kind: 'note', label: 'Launch template', sub: 'tag_specifications', col: 1, row: 1 },
      { id: 'vol', kind: 'process', label: 'EBS volumes', sub: 'ASG launches', col: 2, row: 1 },
    ],
    edges: [
      { id: 't1', from: 'dt', to: 'asg', kind: 'link', label: 'tags the ASG' },
      { id: 't2', from: 'asg', to: 'inst', kind: 'sync', label: 'no tags' },
      { id: 't3', from: 'lt', to: 'inst', kind: 'link', label: 'instance tags' },
      { id: 't4', from: 'lt', to: 'vol', kind: 'link', label: 'volume tags' },
    ],
    steps: [
      {
        caption: 'The provider `default_tags` block tags every resource that Terraform creates, including the Auto Scaling group itself.',
        active: ['dt', 'asg', 't1'],
        packet: 't1',
      },
      {
        caption: 'The group launches the instances, not Terraform. Without tag propagation, the instances and their volumes have no tags.',
        active: ['asg', 'inst', 't2'],
        failed: ['t2', 'inst'],
        packet: 't2',
      },
      {
        caption: 'Launch template `tag_specifications` for `instance` and `volume` close the gap. Group tags with `propagate_at_launch = true` tag the instances only, not the volumes.',
        active: ['lt', 'inst', 'vol', 't3', 't4'],
        packet: 't3',
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '31.4',
  title: 'FinOps practices: tags, budgets, unit cost, rightsizing',
  minutes: 25,
  objectives: [
    'Define a unit-cost metric, find missing cost tags in IaC, and find over-provisioned resources from utilization data.',
    'Write a cost guardrail spec for an agent-built service. It has required tags, a budget with a forecast alert and an owner, an anomaly monitor, and a unit-cost metric.',
    'Calculate the monthly saving of a rightsizing change, and reject a change that breaks zone-failure headroom or a memory-bound database.',
  ],
  pretest: [
    {
      id: '31.4.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'Terraform sets `default_tags` with `cost-center = "orders"` in the AWS provider. An Auto Scaling group from the same Terraform launches 24 instances. Which resources carry the tag?',
      options: [
        {
          id: 'a',
          text: 'The Auto Scaling group and the launch template, but not the instances or their volumes.',
          correct: true,
          why: 'Provider tags apply to resources that Terraform creates. The group launches the instances, so they need propagation or launch template tags.',
        },
        {
          id: 'b',
          text: 'All of them, because the instances inherit the tags of the group.',
          correct: false,
          why: 'Instances inherit group tags only when each tag has `propagate_at_launch = true`. Provider default tags do not set that flag.',
        },
        {
          id: 'c',
          text: 'Only the instances, because cost lives on instances.',
          correct: false,
          why: 'It is the reverse. Terraform-created resources get the tags; the instances do not.',
        },
        {
          id: 'd',
          text: 'None, because `default_tags` is only for S3 buckets.',
          correct: false,
          why: '`default_tags` applies to all taggable resources that the provider creates.',
        },
      ],
      explanation: 'Check the tag path for every resource that another service launches: Auto Scaling groups, Karpenter, and EKS managed node groups.',
    },
    {
      id: '31.4.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'An RDS instance shows 10% CPU at p99 over 30 days. `FreeableMemory` is low and `ReadIOPS` is low. An agent proposes to halve the instance size. What do you predict?',
      options: [
        {
          id: 'a',
          text: 'Reads move from memory to storage, so `ReadIOPS` and query latency rise, and the volume can hit its IOPS limit.',
          correct: true,
          why: 'Low read IOPS with low free memory means the working set fits in the buffer cache. Half the memory no longer holds it.',
        },
        {
          id: 'b',
          text: 'CPU rises to about 20%, which is safe, so the change is fine.',
          correct: false,
          why: 'CPU is not the limit of this database. Memory is, and the proposal ignores it.',
        },
        {
          id: 'c',
          text: 'Nothing changes, because PostgreSQL does not use memory for reads.',
          correct: false,
          why: 'PostgreSQL uses shared buffers and the OS page cache for reads. Both shrink with a smaller instance.',
        },
        {
          id: 'd',
          text: 'Writes fail, because a smaller instance has less storage.',
          correct: false,
          why: 'RDS storage is separate from the instance class. The risk is read latency and IOPS, not write failures.',
        },
      ],
      explanation: 'A database with low CPU can still need its memory. Check memory, cache hit ratio, and IOPS before a downsize.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'The monthly bill is $180,000. 38% of it has no `team` or `cost-center` tag, and nobody can say the cost per tenant.',
    },
    {
      kind: 'p',
      text: 'The total bill rose 12% in a quarter, and the team says "traffic grew". The cost per 1,000 orders rose from $3.10 to $3.90 in the same quarter.',
    },
    {
      kind: 'p',
      text: 'Compute Optimizer marks 24 `m7i.2xlarge` instances of `orders-api` as over-provisioned. An agent also proposes to halve the RDS instance because "CPU is at 10%".',
    },
  ],
  segments: [
    {
      id: '31.4.s1',
      heading: 'Allocate the cost to an owner',
      blocks: [
        {
          kind: 'p',
          text: 'In {{term:finops|FinOps}}, engineers own the usage, and finance owns the rates and the commitments. {{term:showback|Showback}} shows each team its cost; {{term:chargeback|chargeback}} bills it.',
        },
        {
          kind: 'p',
          text: 'A user-defined tag counts as a {{term:cost-allocation-tag|cost allocation tag}} only after activation in the {{term:management-account|management account}}. Activation applies from that date, and you can ask for a backfill (check the current limit). Keys and values are case-sensitive: `CostCenter` and `cost-center` are two keys.',
        },
        {
          kind: 'p',
          text: 'Some cost never has a tag: data transfer, support, and shared clusters. {{term:shared-cost|Shared cost}} needs a rule in {{term:cost-categories|Cost Categories}}. {{term:split-cost-allocation-data|Split cost allocation data}} divides ECS and EKS node cost by the requests and usage of each task or Pod. The rest is {{term:unallocated-cost|unallocated cost}}.',
        },
        { kind: 'diagram', diagramId: 'd31-4-allocation', caption: 'Step through the rows that reach an owner and the rows that do not.' },
        {
          kind: 'p',
          text: 'The {{term:cost-and-usage-report|Cost and Usage Report (CUR 2.0)}} holds the rows with tags and split columns. Use it for cost per team and per tenant (23.7).',
        },
        {
          kind: 'table',
          head: ['Concept', 'AWS', 'GCP', 'Azure', 'Review note'],
          rows: [
            ['Cost allocation', 'Cost allocation tags, Cost Categories, split cost allocation data', 'Labels in the billing export', 'Tags, tag inheritance setting', 'AWS tags count only after activation. Azure resource-group tags reach resources only with inheritance or a policy.'],
            ['Tag enforcement', 'Tag policies; SCP with `aws:RequestTag`', 'Organization policies', 'Azure Policy (deny or modify)', 'An AWS tag policy fixes the format. Only an SCP blocks an untagged create.'],
            ['Rightsizing', 'Compute Optimizer', 'Recommender', 'Azure Advisor', 'Compute Optimizer sees memory only with the CloudWatch agent.'],
          ],
        },
      ],
    },
    {
      id: '31.4.s2',
      heading: 'Enforce tags in IaC and in the organization',
      blocks: [
        {
          kind: 'p',
          text: 'Terraform {{term:default-tags|`default_tags`}} tags the resources that Terraform creates. It does not tag instances that an Auto Scaling group launches. Use launch template `tag_specifications` for `instance` and `volume`. Group tags with {{term:propagate-at-launch|`propagate_at_launch = true`}} tag the instances, but not their volumes.',
        },
        { kind: 'diagram', diagramId: 'd31-4-tag-path', caption: 'Step through the tag path from the provider to the launched instances.' },
        {
          kind: 'p',
          text: '{{term:karpenter|Karpenter}} nodes take their tags from `spec.tags` of the `EC2NodeClass`. A {{term:tag-policy|tag policy}} fixes the key spelling and the values. An {{term:service-control-policy|SCP}} with a `Null` condition on `aws:RequestTag/cost-center` blocks an untagged create.',
        },
        {
          kind: 'artifact',
          artifact: {
            title: 'scp/require-cost-center.json',
            language: 'json',
            lines: [
              '{',
              '  "Version": "2012-10-17",',
              '  "Statement": [{',
              '    "Sid": "DenyUntaggedInstances",',
              '    "Effect": "Deny",',
              '    "Action": ["ec2:RunInstances", "ec2:CreateVolume"],',
              '    "Resource": ["arn:aws:ec2:*:*:instance/*", "arn:aws:ec2:*:*:volume/*"],',
              '    "Condition": { "Null": { "aws:RequestTag/cost-center": "true" } }',
              '  }]',
              '}',
            ],
          },
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'Turn on this SCP only after every launch path sends the tag. Otherwise Auto Scaling and Karpenter launches fail, and scale-out stops.',
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'If a tag also drives access ({{term:abac|ABAC}}, 14.4), the right to change the tag is a right to change access. Restrict `ec2:CreateTags` on that key to the pipeline role.',
        },
      ],
    },
    {
      id: '31.4.s3',
      heading: 'Unit cost and budgets',
      blocks: [
        {
          kind: 'p',
          text: '{{term:unit-cost|Unit cost}} is the allocated cost, with a share of shared cost, divided by a business count. Examples are cost per 1,000 orders and cost per active tenant per month. A total that grows with traffic is normal. A unit cost that grows is a defect or a design change.',
        },
        {
          kind: 'metric',
          chart: {
            title: 'orders: total cost and cost per 1,000 orders',
            unit: '$ (total in $1,000s)',
            x: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
            series: [
              { label: 'total cost ($1,000s)', points: [36.2, 37.4, 38.9, 40.8, 43.1, 45.6] },
              { label: 'cost per 1,000 orders ($)', points: [3.1, 3.1, 3.12, 3.45, 3.7, 3.9] },
            ],
          },
        },
        {
          kind: 'ask',
          question: 'The unit cost is flat until March, then rises each month. What do you look for first?',
          answer:
            'A change in March: a release, a new feature, or a new resource. Compare Cost Explorer by usage type for February and April. Traffic does not explain a rise per order.',
        },
        {
          kind: 'p',
          text: '{{term:aws-budgets|AWS Budgets}} sends actual and forecast alerts. A {{term:budget-action|budget action}} can attach a policy or stop EC2 or RDS instances. {{term:cost-anomaly-detection|Cost Anomaly Detection}} monitors by service, account, Cost Category, or tag. Both use billing data that arrives hours late (16.6).',
        },
      ],
    },
    {
      id: '31.4.s4',
      heading: 'Rightsizing',
      blocks: [
        {
          kind: 'p',
          text: 'For {{term:rightsizing|rightsizing}}, use at least 14 days of p95 or p99 CPU and memory, with the peak days. {{term:compute-optimizer|Compute Optimizer}} sees memory only with the CloudWatch agent. After the change, p99 must stay under the target with N+1 zone headroom (24.6, 26.8).',
        },
        {
          kind: 'table',
          head: ['Resource', 'p99 CPU', 'p99 memory', 'Proposed', 'p99 after', 'Zone loss (× 1.5)', 'Decision'],
          rows: [
            ['orders-api, 24 × m7i.2xlarge', '22%', '35%', 'm7i.xlarge', 'CPU 44%, memory 70%', 'CPU 66%', 'Approve'],
            ['search-api, 12 × c7i.2xlarge', '48%', '30%', 'c7i.xlarge', 'CPU 96%', 'CPU above 100%', 'Reject'],
            ['orders-db, db.r6g.2xlarge', '10%', 'cache full', 'db.r6g.xlarge', 'reads move to storage', 'n/a', 'Reject'],
          ],
        },
        {
          kind: 'p',
          text: 'A database is a special case. Low CPU with memory full of cache means a smaller instance sends more reads to storage. It can then hit {{term:iops|IOPS}} limits (21.7).',
        },
        {
          kind: 'p',
          text: 'Kubernetes waste has two parts: {{term:allocatable|allocatable}} minus requests, and requests minus usage. {{term:idle-resource|Idle resources}} include unattached EBS volumes, old snapshots, and unused public IPv4 addresses at $0.005 per hour each. A move from {{term:gp2-volume|gp2}} to {{term:gp3-volume|gp3}} saves 20% per GB.',
        },
        {
          kind: 'ask',
          question: 'Why does the zone-loss check multiply the load by 1.5 in a three-zone service?',
          answer:
            'When one of three zones fails, two zones carry all the traffic. Each surviving instance gets 3 ÷ 2 = 1.5 times its normal load, until new capacity starts.',
        },
      ],
    },
  ],
  worked: {
    title: 'Unit cost and a rightsizing saving for orders-api',
    problem: [
      {
        kind: 'p',
        text: 'Define the unit cost of `orders-api` and calculate the saving of a rightsizing change. `m7i.2xlarge` is $0.4032 per hour and `m7i.xlarge` is $0.2016 per hour on-demand. Check the current rates.',
      },
      {
        kind: 'list',
        items: [
          'Tagged cost for `orders`: $38,600 per month. The team uses 8% of a shared cluster that costs $40,000.',
          'Orders: 12.4 million per month.',
          '24 × `m7i.2xlarge` over 30 days: p99 CPU 22%, p99 memory 35%. Target CPU limit: 80%.',
          'The agent also proposes to halve `orders-db`, because its CPU is 10%.',
        ],
      },
    ],
    steps: [
      { text: 'Allocated cost: $38,600 + 8% of $40,000 = $41,800 per month.', fade: 0 },
      { text: 'Unit cost: $41,800 ÷ 12,400 thousand orders ≈ $3.37 per 1,000 orders.', fade: 1 },
      { text: 'Utilization of the 24 instances over 30 days: p99 CPU 22%, p99 memory 35%.', fade: 0 },
      { text: 'On `m7i.xlarge`, each instance has half the vCPU and memory. p99 CPU becomes about 44%, and memory about 70%.', fade: 0 },
      {
        text: 'Zone loss in three zones gives 1.5 times the load on each surviving instance: CPU about 66%, under the 80% limit. Memory in this service does not grow with load share.',
        fade: 2,
      },
      { text: 'Saving: 24 × ($0.4032 − $0.2016) × 730 ≈ $3,530 per month.', fade: 1 },
      {
        text: '`orders-db`: CPU is 10%, but `FreeableMemory` is low and `ReadIOPS` is low, because the working set fits in memory. Half the memory moves reads to storage. Reject.',
        fade: 2,
      },
    ],
    result:
      'The unit cost is $3.37 per 1,000 orders. The `orders-api` downsize passes the zone-loss check and saves about $3,530 per month. The database proposal fails the memory check.',
  },
  failureModes: [
    {
      title: 'Untagged spend grows',
      symptom: 'Unallocated cost in the monthly tag report rises from 10% to 38% in two quarters.',
      signals:
        'Cost Explorer grouped by the `cost-center` tag shows a large "No tag key" group. The resources in it are EC2 instances and EBS volumes from Auto Scaling groups and Karpenter.',
      fix: 'Add launch template tags for instances and volumes, and tags in each `EC2NodeClass`. Then add an SCP that blocks untagged creates, and a weekly report of untagged spend by account.',
    },
    {
      title: 'Rightsizing causes an outage',
      symptom: 'After a downsize, p99 is fine for two weeks. During a zone event, the error rate rises to 9%.',
      signals:
        'CPU reaches 100% on the instances in the surviving zones. The rightsizing note shows p99 CPU before and after, but no zone-loss row.',
      fix: 'Check the zone-loss case before each downsize. Keep the N+1 rule in the rightsizing checklist.',
    },
    {
      title: 'Budget alert with no owner',
      symptom: 'The bill is 40% over budget at the end of the month.',
      signals:
        'The forecast alert went to a shared mailbox 9 days before the month ended. The mailbox has 300 unread alerts, and no ticket exists.',
      fix: 'Give each budget one owner and send the alert to the team channel. Add a budget action for non-production accounts.',
    },
  ],
  drill: {
    id: '31.4.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'd'],
    prompt:
      'An agent prepared the `orders` stack for cost allocation and rightsizing: Terraform, a developer IAM policy, and a rightsizing note. Mark every line with a cost, allocation, or security defect.',
    artifact: {
      title: 'orders stack: terraform, iam/developers.json, rightsizing note (agent output)',
      language: 'markdown',
      lines: [
        '## terraform/providers.tf',
        'provider "aws" {',
        '  region = "us-east-1"',
        '  default_tags {',
        '    tags = { cost-center = "cc-410", team = "orders", service = "orders-api" }',
        '  }',
        '}',
        '',
        '## terraform/compute.tf',
        'resource "aws_launch_template" "orders" {',
        '  name_prefix   = "orders-api-"',
        '  image_id      = data.aws_ami.al2023.id',
        '  instance_type = "m7i.2xlarge"',
        '}',
        '',
        'resource "aws_autoscaling_group" "orders" {',
        '  name                = "orders-api"',
        '  min_size            = 24',
        '  max_size            = 60',
        '  vpc_zone_identifier = module.vpc.private_subnets # 3 zones',
        '  launch_template {',
        '    id      = aws_launch_template.orders.id',
        '    version = aws_launch_template.orders.latest_version',
        '  }',
        '  # instance tags come from provider default_tags',
        '}',
        '',
        '## k8s/karpenter-nodeclass.yaml',
        'apiVersion: karpenter.k8s.aws/v1',
        'kind: EC2NodeClass',
        'metadata:',
        '  name: orders-workers',
        'spec:',
        '  role: KarpenterNodeRole-orders',
        '  amiSelectorTerms:',
        '    - alias: al2023@latest',
        '  tags:',
        '    CostCenter: cc-410',
        '    team: orders',
        '',
        '## iam/developers.json (attached to the Developers role)',
        '{ "Effect": "Allow",',
        '  "Action": ["ec2:CreateTags", "ec2:DeleteTags"],',
        '  "Resource": "*",',
        '  "Condition": { "ForAllValues:StringEquals": { "aws:TagKeys": ["cost-center", "team", "service"] } } },',
        '{ "Effect": "Allow",',
        '  "Action": "ssm:StartSession",',
        '  "Resource": "arn:aws:ec2:*:*:instance/*",',
        '  "Condition": { "StringEquals": { "aws:ResourceTag/team": "${aws:PrincipalTag/team}" } } }',
        '',
        '## Rightsizing note',
        '| Resource | Now | p99 CPU | p99 mem | Proposed | p99 CPU after | Zone loss x1.5 | Saving/month |',
        '|---|---|---|---|---|---|---|---|',
        '| orders-api (24) | m7i.2xlarge | 22% | 35% | m7i.xlarge | 44% | 66% | $3,530 |',
        '| orders-db | db.r6g.2xlarge Multi-AZ | 10% | not used | db.r6g.xlarge Multi-AZ | 20% | n/a | $656 |',
        '- orders-db: CPU is the limit metric for RDS, so memory is not part of this decision.',
      ],
    },
    defects: [
      {
        lines: [10, 25],
        title: 'Instances and volumes from the Auto Scaling group are untagged',
        why: 'Provider `default_tags` tags the group and the launch template, not the instances that the group launches. The launch template has no `tag_specifications`, and the group has no propagated tags, so 24 to 60 instances and their volumes land in unallocated cost.',
        fix: 'Add `tag_specifications` for `instance` and `volume` in the launch template. Group `tag` blocks with `propagate_at_launch = true` tag the instances only, so the volumes stay untagged.',
      },
      {
        lines: [38],
        title: 'Karpenter nodes use the key `CostCenter`',
        why: 'Tag keys are case-sensitive. The rest of the stack uses `cost-center`, so Karpenter node cost appears under a second key, and the `cost-center` report shows it as untagged.',
        fix: 'Use `cost-center: cc-410` in the `EC2NodeClass`, and add a tag policy that fixes the key spelling.',
      },
      {
        lines: [43, 45, 49],
        title: 'Developers can retag instances to get a shell on them (security)',
        why: 'Developers can set the `team` tag on any instance. The SSM statement grants a session when `team` matches their own team. A developer can retag a payments instance and open a session on it.',
        fix: 'Deny `ec2:CreateTags` and `ec2:DeleteTags` on the `team` key for all roles except the pipeline role. Do not let an access tag be editable by the people it controls.',
      },
      {
        lines: [55, 56],
        title: 'The database downsize uses CPU only',
        why: 'Low CPU says nothing about memory. A database whose working set fits in memory reads from cache; half the memory moves reads to storage, raises latency, and can hit IOPS limits.',
        fix: 'Check `FreeableMemory`, the buffer cache hit ratio, and `ReadIOPS` over 14 days. Reject the downsize if the cache is full and read IOPS are low.',
      },
    ],
    decoys: [
      {
        lines: [54],
        why: 'The `orders-api` change is correct. It shows p99 CPU before and after, and the zone-loss value of 66% is under the 80% limit.',
      },
    ],
    explanation:
      'The allocation defects need the provider block and the compute resources read together. The security defect needs both IAM statements. The database defect needs the note and the knowledge that memory, not CPU, limits this database.',
  },
  retrieval: [
    {
      id: '31.4.r1',
      type: 'written',
      exercise: 'spec',
      proofs: ['c'],
      prompt:
        'Request: "An agent built `refund-api`. Add cost guardrails." Write the cost guardrail spec. Fill in these four headings: required tags, budget, anomaly monitor, and unit-cost metric. For each one, state the owner and what happens at the threshold.',
      modelAnswer: [
        'Required tags: `cost-center`, `team`, `service`, `env`, with lowercase keys fixed by a tag policy. Every launch path sends them: launch template `tag_specifications`, `EC2NodeClass` tags. An SCP blocks untagged `RunInstances` after rollout.',
        'Budget: $6,000 per month for the `refund-api` Cost Category. Forecast alert at 100% and actual alert at 80% to #refunds-oncall. Owner: the refunds tech lead. Non-production: a budget action stops staging instances at 120%.',
        'Anomaly monitor: Cost Anomaly Detection on the `service = refund-api` tag, alert at $200 impact. Also an alarm on `Invocations` and NAT bytes, because billing data is hours late.',
        'Unit-cost metric: cost per 1,000 refunds, from CUR 2.0 and the refund count. Reviewed monthly by the owner. A 15% rise in a month opens a ticket.',
      ],
      rubric: [
        { id: 'a', text: 'Required tags name the keys with one spelling, and say how instances and nodes get them.' },
        { id: 'b', text: 'Required tags state enforcement: a tag policy for format and an SCP for untagged creates.' },
        { id: 'c', text: 'The budget has an amount, a forecast alert, a channel, and one named owner.' },
        { id: 'd', text: 'The anomaly monitor has a scope (tag, Cost Category, or service), and a faster usage-metric alarm because billing data is late.' },
        { id: 'e', text: 'The unit-cost metric has a business count, a data source, a review rhythm, and a threshold for action.' },
      ],
      passCount: 4,
      explanation:
        'A guardrail spec turns cost into an owned signal. Each part needs an owner and an action, or the alert goes to a mailbox that nobody reads.',
    },
    {
      id: '31.4.r2',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'A service moves 16 instances from `m7i.2xlarge` ($0.4032 per hour) to `m7i.xlarge` ($0.2016 per hour), after a zone-loss check. Estimate the monthly saving. Use 730 hours per month.',
      unit: '$ per month',
      answer: 2355,
      tolerance: { kind: 'ratio', factor: 1.25 },
      steps: [
        'Difference per instance-hour: $0.4032 − $0.2016 = $0.2016.',
        'Per month: 16 × $0.2016 × 730 ≈ $2,355.',
      ],
      explanation: 'A size step in one family halves the price. The saving is the price difference × instances × hours.',
    },
    {
      id: '31.4.r3',
      type: 'match',
      exercise: 'label',
      proofs: ['b', 'd'],
      diagramId: 'd31-4-allocation',
      prompt: 'Match each cost item to where the allocation rules send it.',
      pairs: [
        { id: 'a', left: 'EC2 instance with an activated `team = orders` tag', right: 'Team orders (tagged cost)' },
        { id: 'b', left: 'EKS node that runs Pods of four teams', right: 'Split by Pod requests and usage' },
        { id: 'c', left: 'Instance from an Auto Scaling group with no tag propagation', right: 'Unallocated cost' },
        { id: 'd', left: 'The monthly support plan fee', right: 'Cost Categories split rule by team share' },
      ],
      explanation:
        'Tags assign owned resources, split data assigns shared nodes, and split rules assign cost that never has a tag. Everything else is unallocated, and nobody owns it.',
    },
    {
      id: '31.4.r4',
      type: 'choice',
      exercise: 'recall',
      proofs: ['b'],
      prompt:
        'The organization has a tag policy that sets the key `cost-center` and its allowed values. A developer launches an instance with no tags. What happens?',
      options: [
        {
          id: 'a',
          text: 'The launch succeeds, and the instance has no tag.',
          correct: true,
          why: 'A tag policy controls the format of tags that you set. It does not require a tag on create. An SCP with a `Null` condition does.',
        },
        {
          id: 'b',
          text: 'The launch fails with an access denied error.',
          correct: false,
          why: 'Only an SCP or an IAM deny with `aws:RequestTag` can block an untagged create.',
        },
        {
          id: 'c',
          text: 'AWS adds the default value of the tag policy to the instance.',
          correct: false,
          why: 'Tag policies do not add tags. Azure Policy with the modify effect can, but AWS tag policies cannot.',
        },
        {
          id: 'd',
          text: 'The instance starts, and AWS stops it after 24 hours.',
          correct: false,
          why: 'No AWS feature stops untagged instances. You would need your own automation.',
        },
      ],
      explanation: 'Use the tag policy for the format and an SCP for the requirement. Roll out the SCP after every launch path sends the tag.',
    },
    {
      id: '31.4.r5',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a', 'd'],
      prompt:
        'Over one quarter, orders grow 12% and the total cost grows 12%. The next quarter, orders grow 3% and the cost per 1,000 orders rises from $3.10 to $3.90. What does this tell you?',
      options: [
        {
          id: 'a',
          text: 'Something in the second quarter made each order more expensive, for example a release, a design change, a defect, or a lost discount. Find it.',
          correct: true,
          why: 'The first quarter is normal growth with a flat unit cost. A 26% rise in unit cost with 3% more orders is not traffic. Compare usage types to find the cause.',
        },
        {
          id: 'b',
          text: 'Traffic growth explains it, because the total cost always grows with traffic.',
          correct: false,
          why: 'Traffic growth raises the total, not the cost per order. The unit metric removes traffic from the comparison.',
        },
        {
          id: 'c',
          text: 'The unit cost is noisy, so wait another quarter.',
          correct: false,
          why: 'A 26% rise is far outside month-to-month noise. Each month of waiting pays the higher unit cost on every order.',
        },
        {
          id: 'd',
          text: 'A Savings Plan expired. No other cause can raise the unit cost, so no other check is needed.',
          correct: false,
          why: 'An expired plan is one possible cause, but releases and defects are more common. Compare usage types first. A rate change shows as the same usage at a higher price.',
        },
      ],
      explanation:
        'Watch the unit cost, not only the total. Compare Cost Explorer by usage type before and after the change to find the line that grew per order.',
    },
  ],
  checklist: [
    'Do all resources, including Auto Scaling instances, volumes, and Karpenter nodes, get the required tags with one key spelling?',
    'Are the tag keys activated as cost allocation tags, and does an SCP block untagged creates?',
    'If a tag drives access, who can change it?',
    'Does each service have a unit-cost metric, a budget with an owner, and an anomaly monitor?',
    'Does each rightsizing change show p99 CPU and memory, the zone-loss case, and the database memory and IOPS check?',
  ],
  glossary: [
    'finops',
    'showback',
    'chargeback',
    'cost-allocation-tag',
    'tag-policy',
    'default-tags',
    'propagate-at-launch',
    'unallocated-cost',
    'shared-cost',
    'cost-categories',
    'split-cost-allocation-data',
    'unit-cost',
    'budget-action',
    'cost-and-usage-report',
    'rightsizing',
    'compute-optimizer',
    'idle-resource',
  ],
};
