import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'usage-assumption',
    term: 'Usage assumption',
    definition:
      'A stated value for one input of a cost estimate, such as 120 requests/s or 15 KB per response. It has a source and a low, an expected, and a high value.',
  },
  {
    id: 'cost-driver',
    term: 'Cost driver',
    definition:
      'A usage number that makes one or more cost lines grow, for example requests per second, bytes per response, or objects stored per month.',
  },
  {
    id: 'cost-model',
    term: 'Cost model',
    definition:
      'A table that a reviewer can recompute. It has the drivers with their sources, one line per pricing unit, and a formula for each line.',
  },
  {
    id: 'standing-cost',
    term: 'Standing cost',
    definition:
      'Cost that exists at zero traffic. Examples: minimum tasks per zone, database instances and standbys, NAT and load balancer hours, public IPv4 addresses, and non-production environments.',
  },
  {
    id: 'variable-cost',
    term: 'Variable cost',
    definition: 'Cost that grows with a driver, such as requests, transferred bytes, or log bytes.',
  },
  {
    id: 'environment-multiplier',
    term: 'Environment multiplier',
    definition:
      'The factor that adds non-production environments to an estimate. Staging and development often add 20–50% of the production standing cost, or 100% when they copy production sizes.',
  },
  {
    id: 'sensitivity-analysis',
    term: 'Sensitivity analysis',
    definition:
      'A method that changes one driver at a time to its low or high value and records the change in the total. The driver with the largest change needs the best evidence.',
  },
  {
    id: 'estimate-range',
    term: 'Estimate range',
    definition:
      'A total given as a low, an expected, and a high value, for example "$2,300–$3,400, expected $2,700". It shows the reader how much the drivers can move the total.',
  },
  {
    id: 'month-12-cost',
    term: 'Month-12 cost',
    definition:
      'The monthly cost after 12 months of growth and accumulation. Cumulative lines such as stored objects and backups make it larger than the month-1 cost, also at flat traffic.',
  },
  {
    id: 'aws-pricing-calculator',
    term: 'AWS Pricing Calculator',
    definition:
      'An AWS tool that prices a list of resources and usage values. It shows the price of the inputs you give it; it does not find missing lines or check the drivers.',
    gcp: 'Google Cloud Pricing Calculator',
    azure: 'Azure Pricing Calculator',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd31-3-cost-model',
    title: 'Drivers, lines, and the total',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'd1', kind: 'note', label: 'Requests/s', sub: 'product forecast', col: 0, row: 0 },
      { id: 'd2', kind: 'note', label: 'Bytes/response', sub: 'log sample', col: 0, row: 1 },
      { id: 'd3', kind: 'note', label: 'PDFs per month', sub: 'product plan', col: 0, row: 2 },
      { id: 'l1', kind: 'note', label: 'Compute line', sub: 'tasks x $/month', col: 1, row: 0 },
      { id: 'l2', kind: 'note', label: 'Transfer line', sub: 'GB x $/GB', col: 1, row: 1 },
      { id: 'l3', kind: 'note', label: 'S3 line', sub: 'GB-month x $', col: 1, row: 2 },
      { id: 'tot', kind: 'note', label: 'Total range', sub: 'low/expected/high', col: 2, row: 1 },
    ],
    edges: [
      { id: 'e1', from: 'd1', to: 'l1', kind: 'link', label: '÷ per task' },
      { id: 'e2', from: 'd2', to: 'l2', kind: 'link', label: 'x requests' },
      { id: 'e3', from: 'd3', to: 'l3', kind: 'link', label: 'x months kept' },
      { id: 'e4', from: 'l1', to: 'tot', kind: 'link', label: 'x price' },
      { id: 'e5', from: 'l2', to: 'tot', kind: 'link', label: 'x price' },
      { id: 'e6', from: 'l3', to: 'tot', kind: 'link', label: 'x price' },
    ],
    steps: [
      {
        caption: 'Each driver has a value and a source. A product forecast, a log sample, or a load test is a source. A guess is not.',
        active: ['d1', 'd2', 'd3'],
      },
      {
        caption: 'Each line has one pricing unit and one formula that uses the drivers. Requests/s ÷ requests per task gives the task count.',
        active: ['d1', 'l1', 'e1', 'd2', 'l2', 'e2'],
        packet: 'e2',
      },
      {
        caption: 'A cumulative line multiplies by the months that data is kept. The S3 line at month 12 is 12 times the line at month 1.',
        active: ['d3', 'l3', 'e3'],
        packet: 'e3',
      },
      {
        caption: 'The total is a range. Run each driver at its low and high value, and report the range with the expected value.',
        active: ['l1', 'l2', 'l3', 'tot', 'e4', 'e5', 'e6'],
        packet: 'e5',
      },
    ],
  },
  {
    id: 'd31-3-invoice-lines',
    title: 'Every resource is a cost line',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'cl', kind: 'external', label: 'Clients', sub: 'internet', col: 0, row: 0 },
      { id: 'alb', kind: 'balancer', label: 'ALB', sub: '3 public IPv4', col: 1, row: 0 },
      { id: 'task', kind: 'service', label: 'invoice-api', sub: 'Fargate, 3 zones', col: 1, row: 1 },
      { id: 'db', kind: 'datastore', label: 'RDS primary', sub: 'Multi-AZ', col: 2, row: 1 },
      { id: 'sb', kind: 'datastore', label: 'RDS standby', sub: 'billed as well', col: 3, row: 1 },
      { id: 'nat', kind: 'balancer', label: 'NAT gateway', sub: 'one per zone', col: 0, row: 2 },
      { id: 'logs', kind: 'datastore', label: 'CloudWatch Logs', sub: '1.5 KB/request', col: 1, row: 2 },
      { id: 's3', kind: 'datastore', label: 'S3 invoices', sub: 'kept 7 years', col: 2, row: 2 },
    ],
    edges: [
      { id: 'out', from: 'alb', to: 'cl', kind: 'reply', label: '15 KB out' },
      { id: 'in', from: 'alb', to: 'task', kind: 'sync' },
      { id: 'sql', from: 'task', to: 'db', kind: 'sync', label: 'SQL' },
      { id: 'rep', from: 'db', to: 'sb', kind: 'link', label: 'sync repl' },
      { id: 'eg', from: 'task', to: 'nat', kind: 'sync', label: 'egress' },
      { id: 'lg', from: 'task', to: 'logs', kind: 'async', label: 'log lines' },
      { id: 'pdf', from: 'task', to: 's3', kind: 'async', label: '200 KB PDF' },
    ],
    steps: [
      {
        caption: 'The agent sheet lists three lines: Fargate, the RDS instance, and S3 at month 1.',
        active: ['task', 'db', 's3'],
      },
      {
        caption: 'Multi-AZ doubles the instance price, because the standby is a second instance. Storage is also priced at the Multi-AZ rate.',
        active: ['db', 'sb', 'rep'],
        failed: ['sb'],
      },
      {
        caption: 'Standing lines exist at zero traffic: three NAT gateways, the ALB hours, and six public IPv4 addresses.',
        active: ['nat', 'alb', 'eg'],
        failed: ['nat'],
      },
      {
        caption: 'Variable lines follow the drivers: 15 KB per response to the internet and 1.5 KB of logs per request.',
        active: ['alb', 'cl', 'out', 'logs', 'lg'],
        packet: 'out',
      },
      {
        caption: 'The S3 line is cumulative. Each month adds 400 GB, and the bucket keeps every invoice for 7 years.',
        active: ['s3', 'pdf'],
        packet: 'pdf',
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '31.3',
  title: 'Cost estimation for a design',
  minutes: 25,
  objectives: [
    'Estimate the monthly cost of a proposed system from usage assumptions.',
    'Write a usage assumption sheet with a low, an expected, and a high value per driver. Find the driver that changes the total most.',
    'Find the missing lines in an agent cost sheet: non-production environments, cumulative storage, observability, standby capacity, and transfer.',
  ],
  pretest: [
    {
      id: '31.3.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'An agent estimate lists only Fargate, the RDS instance, and S3 storage. The design also has a Multi-AZ database, a NAT gateway per zone, CloudWatch Logs, and a staging copy. What do you expect from the first full bill?',
      options: [
        {
          id: 'a',
          text: 'About two times the estimate or more, because standby, NAT, logs, transfer, and staging are missing.',
          correct: true,
          why: 'Each missing line is real. A Multi-AZ standby alone doubles the instance line, and a staging copy can add half of production or more.',
        },
        {
          id: 'b',
          text: 'Close to the estimate, because the three main lines are the largest.',
          correct: false,
          why: 'The listed lines are often not the largest. Transfer and logs grow with every request, and staging copies the standing cost.',
        },
        {
          id: 'c',
          text: 'Lower than the estimate, because the free tier covers the small lines.',
          correct: false,
          why: 'The free tier is small and often ends after 12 months. It never covers a Multi-AZ database or NAT gateways.',
        },
        {
          id: 'd',
          text: 'Only about 5% higher, from taxes and rounding.',
          correct: false,
          why: 'Missing resources are not rounding. Each one has its own price per hour or per GB.',
        },
      ],
      explanation: 'An estimate is only as good as its list of lines. Check it against every resource in the plan, in every environment.',
    },
    {
      id: '31.3.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A service stores 400 GB of new PDFs each month in S3 Standard and keeps them for 7 years. Traffic is flat. How does the S3 storage line at month 12 compare with month 1?',
      options: [
        {
          id: 'a',
          text: 'About 12 times larger, and it keeps growing until year 7.',
          correct: true,
          why: 'Each month adds 400 GB, and nothing is deleted. Month 12 stores 4.8 TB, month 84 stores 33.6 TB.',
        },
        {
          id: 'b',
          text: 'The same, because traffic is flat.',
          correct: false,
          why: 'Storage is cumulative. The line grows with the months kept, not with traffic.',
        },
        {
          id: 'c',
          text: 'About twice as large.',
          correct: false,
          why: 'This guess has no base. Count the stored months: 12 months of 400 GB.',
        },
        {
          id: 'd',
          text: 'Smaller, because S3 moves old objects to a cheaper class by default.',
          correct: false,
          why: 'S3 has no default lifecycle rule. Objects stay in Standard until a rule or a person moves them.',
        },
      ],
      explanation: 'A cumulative line needs the month-12 value in the estimate, and a lifecycle rule that matches the retention need.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'An agent sends a design for `invoice-api` with a cost sheet that says "$670 per month". The sheet lists Fargate, RDS, and S3.',
    },
    {
      kind: 'p',
      text: 'The design runs in three zones with a Multi-AZ database, a NAT gateway per zone, CloudWatch Logs, and a staging copy. It stores 2 million PDF invoices per month for 7 years. You must give the team a number that the first bill will not contradict.',
    },
  ],
  segments: [
    {
      id: '31.3.s1',
      heading: 'The cost model',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:cost-model|cost model}} has three parts. The {{term:usage-assumption|usage assumptions}} give the drivers. The lines give one row per {{term:pricing-unit|pricing unit}}. A formula per line connects them.',
        },
        {
          kind: 'p',
          text: 'Each {{term:cost-driver|cost driver}} has a source: a product forecast, a log sample, or a load test. Write the model as a table that a reviewer can recompute. The {{term:aws-pricing-calculator|AWS Pricing Calculator}} prices the lines you give it, but it does not find the missing ones.',
        },
        { kind: 'diagram', diagramId: 'd31-3-cost-model', caption: 'Step from the drivers through the lines to the total range.' },
        {
          kind: 'table',
          head: ['Driver', 'Expected', 'Source'],
          rows: [
            ['Requests/s (average)', '120', 'Product forecast, Q3'],
            ['Response size to the internet', '15 KB', 'Access log sample, 10,000 requests'],
            ['Log bytes per request', '1.5 KB', 'Log sample from staging load test'],
            ['Invoices per month', '2 million', 'Billing team plan'],
            ['PDF size', '200 KB', 'Sample of 500 generated PDFs'],
          ],
        },
      ],
    },
    {
      id: '31.3.s2',
      heading: 'Standing cost and variable cost',
      blocks: [
        {
          kind: 'p',
          text: '{{term:standing-cost|Standing cost}} exists at zero traffic. It includes minimum tasks in each zone, the database and its standby, NAT hours, load balancer hours, and public IPv4 addresses. Non-production environments are mostly standing cost.',
        },
        {
          kind: 'p',
          text: '{{term:variable-cost|Variable cost}} follows the drivers: requests, transfer, and logs. Cumulative cost grows each month, also at flat traffic (16.6). State the {{term:month-12-cost|month-12 cost}}, not only month 1.',
        },
        {
          kind: 'metric',
          chart: {
            title: 'invoice-api production cost by layer, flat traffic',
            unit: '$ per month',
            x: ['M1', 'M3', 'M6', 'M9', 'M12'],
            series: [
              { label: 'standing', points: [1017, 1017, 1017, 1017, 1017] },
              { label: 'variable', points: [821, 821, 821, 821, 821] },
              { label: 'cumulative (S3)', points: [19, 38, 65, 93, 120] },
            ],
          },
        },
        {
          kind: 'ask',
          question: 'Traffic stays flat for a year, but the bill grows by the same amount each month. Which kind of line causes this?',
          answer:
            'A cumulative line: stored objects, snapshots, or logs with no retention. Each month adds data that stays. Find it in Cost Explorer as a GB-month line that grows in a straight ramp.',
        },
      ],
    },
    {
      id: '31.3.s3',
      heading: 'Environments and hidden lines',
      blocks: [
        {
          kind: 'p',
          text: 'Production is not the full bill. Staging and development often add 20–50% of the production standing cost. When they copy production sizes, the {{term:environment-multiplier|environment multiplier}} is 2 or more.',
        },
        { kind: 'diagram', diagramId: 'd31-3-invoice-lines', caption: 'Step through the lines that the agent sheet listed and the lines it missed.' },
        {
          kind: 'table',
          head: ['Line', 'Often missed because', 'How to price'],
          rows: [
            ['Multi-AZ standby', 'The sheet uses the Single-AZ rate', 'Multi-AZ instance rate, about 2× Single-AZ'],
            ['NAT gateways', 'One counted, one per zone deployed', '$0.045/h each + $0.045/GB processed'],
            ['Public IPv4', 'Looks free', '$0.005/h each (about $3.65/month), idle or not'],
            ['CloudWatch Logs', 'Not a "resource"', '$0.50/GB ingested + $0.03/GB-month stored'],
            ['Backups past the free amount', 'Free up to the database size', 'Snapshot GB-month above the free amount'],
            ['KMS, Secrets Manager, alarms', 'Small each', '$1/key-month, $0.40/secret-month, $0.10/alarm-month'],
            ['Staging and development', 'Not production', 'Environment multiplier on standing cost'],
          ],
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'Check each line against the Terraform plan, not against the design text. The plan shows the real counts and flags, such as `multi_az = true` or one NAT gateway per zone.',
        },
      ],
    },
    {
      id: '31.3.s4',
      heading: 'Ranges and sensitivity',
      blocks: [
        {
          kind: 'p',
          text: 'Give each driver a low, an expected, and a high value. In a {{term:sensitivity-analysis|sensitivity analysis}}, change one driver at a time and record the change in the total. The driver with the largest change needs the best evidence.',
        },
        {
          kind: 'table',
          head: ['Driver', 'Low', 'Expected', 'High', 'Total at high', 'Change'],
          rows: [
            ['Requests/s', '80', '120', '200', '$3,260', '+$610'],
            ['Response size', '8 KB', '15 KB', '40 KB', '$3,420', '+$770'],
            ['Log bytes per request', '0.5 KB', '1.5 KB', '5 KB', '$3,200', '+$550'],
            ['PDF size (month 12)', '120 KB', '200 KB', '400 KB', '$2,760', '+$110'],
          ],
        },
        {
          kind: 'p',
          text: 'Give the total as an {{term:estimate-range|estimate range}}, for example "$2,300–$3,400, expected $2,650". The capstones accept an estimate within 2× of the model answer.',
        },
        {
          kind: 'ask',
          question: 'Response size moves the total more than requests/s. Why can a code change be riskier for the bill than a traffic forecast?',
          answer:
            'Response size and log bytes multiply every request, and one release can change them by 10×. Traffic forecasts usually miss by less. Measure bytes per request in a load test before you approve the estimate.',
        },
      ],
    },
  ],
  worked: {
    title: 'The monthly cost of invoice-api',
    problem: [
      {
        kind: 'p',
        text: 'Estimate the monthly production cost of `invoice-api` at 120 requests/s average, which is 315 million requests per month. Then add the non-production environments. Check the current prices before you use them.',
      },
      {
        kind: 'list',
        items: [
          'Fargate task (1 vCPU, 2 GB): $36.04 per month. Six tasks on average.',
          'RDS `db.r6g.xlarge` Multi-AZ: about $0.90 per hour. gp3 Multi-AZ storage: $0.23 per GB-month, 500 GB.',
          'Internet out: $0.09 per GB. Logs: $0.50 per GB ingested. S3 Standard: $0.023 per GB-month.',
          'NAT gateway: $0.045 per hour and $0.045 per GB, three gateways, 300 GB processed. ALB: $16.43 per month plus $0.008 per LCU-hour. Public IPv4: $3.65 per month each.',
          'Staging and development: smaller sizes, about $690 per month of standing cost (from the staging sheet).',
        ],
      },
    ],
    steps: [
      { text: 'Compute: 6 tasks × $36.04 ≈ $216.', fade: 0 },
      { text: 'Database: $0.90 × 730 = $657, plus 500 GB × $0.23 = $115. Total $772.', fade: 0 },
      { text: 'Internet out: 315 million × 15 KB = 4,725 GB × $0.09 ≈ $425.', fade: 1 },
      { text: 'Logs: 315 million × 1.5 KB = 473 GB × $0.50 ≈ $236.', fade: 1 },
      {
        text: 'Standing network: NAT 3 × $32.85 + 300 GB × $0.045 ≈ $112. ALB $16.43 + 6.5 LCU from 6.5 GB/h of bytes ≈ $54. IPv4: 6 × $3.65 ≈ $22.',
        fade: 0,
      },
      {
        text: 'S3 at month 12: 2 million × 200 KB × 12 = 4.8 TB × $0.023 ≈ $110, plus about $10 of PUT requests. The line grows for 7 years.',
        fade: 1,
      },
      {
        text: 'Production ≈ $1,960, about $2,000. Add staging and development, about $690. Total ≈ $2,650. Response size and log bytes move it most. The database is the largest fixed line.',
        fade: 2,
      },
    ],
    result:
      'The estimate is about $2,650 per month, with a range of about $2,300 to $3,400. The agent sheet said $670, because it had no standby, network, logs, transfer, month-12 storage, or staging lines.',
  },
  failureModes: [
    {
      title: 'Estimate without non-production environments',
      symptom: 'The first full bill is 30–40% above the estimate, and nobody can name the missing line.',
      signals:
        'Cost Explorer grouped by linked account shows `invoice-staging` at 35% of `invoice-prod`. The staging database runs the same instance class, all day.',
      fix: 'Add an environment line to each estimate. Scale down non-production, or stop it at night and at weekends with a schedule.',
    },
    {
      title: 'Cumulative line missed',
      symptom: 'The bill grows by about $9 each month while traffic is flat, and the growth never stops.',
      signals:
        'Cost Explorer shows `USE1-TimedStorage-ByteHrs` for the invoice bucket rising in a straight ramp, 400 GB per month.',
      fix: 'Put the month-12 line in the estimate. Add {{term:lifecycle-rule|lifecycle rules}} to cheaper {{term:storage-class|storage classes}} (21.2), and set a retention period that matches the legal need.',
    },
    {
      title: 'Driver with no evidence',
      symptom: 'Transfer and log lines are 20 times the sheet after launch.',
      signals:
        'The estimate uses 2 KB per response. An access log sample shows `bytes_sent` with a median of 40 KB, because the API returns the full invoice history.',
      fix: 'Give a source for each driver. Recompute with a measured sample, from a load test or a log sample, before approval.',
    },
  ],
  drill: {
    id: '31.3.d',
    type: 'defect',
    exercise: 'review',
    proofs: ['b', 'd'],
    prompt:
      'An agent sent the `invoice-api` design note, its cost sheet, and the Terraform. Review the sheet against the note and the Terraform. Mark every line with a cost defect.',
    artifact: {
      title: 'invoice-api: design note, cost sheet, terraform/main.tf (agent output)',
      language: 'markdown',
      lines: [
        '# invoice-api design',
        '- 120 requests/s average; 15 KB responses; 1.5 KB of logs per request.',
        '- Stores 2 million PDF invoices per month, about 200 KB each.',
        '- Legal retention: keep every invoice for 7 years, in S3 Standard for fast download.',
        '- Runs in 3 zones; the database is Multi-AZ.',
        '',
        '## Cost sheet (monthly, us-east-1)',
        '| Line | Formula | Cost |',
        '|---|---|---|',
        '| Fargate | 6 tasks x $36.04 | $216 |',
        '| RDS db.r6g.xlarge | $0.45/h x 730 | $329 |',
        '| RDS storage, gp3 Multi-AZ | 500 GB x $0.23 | $115 |',
        '| NAT gateway | 1 x $0.045/h x 730 | $33 |',
        '| ALB | $16.43 + 6.5 LCU (processed bytes) x $0.008 x 730 | $54 |',
        '| Public IPv4 | 4 x $3.65 | $15 |',
        '| Internet out | 4,725 GB x $0.09 | $425 |',
        '| CloudWatch Logs | 473 GB x $0.50 | $236 |',
        '| S3 invoices | 2 M x 200 KB = 400 GB x $0.023 | $9 |',
        '| S3 PUT requests | 2 M x $0.005 per 1,000 | $10 |',
        '| KMS key + 3 secrets | $1.00 + 3 x $0.40 | $2 |',
        '| Total | | $1,444 |',
        '',
        '## terraform/main.tf (excerpt)',
        'terraform {',
        '  backend "s3" {',
        '    bucket               = "acme-tfstate"',
        '    key                  = "invoice-api/terraform.tfstate"',
        '    workspace_key_prefix = "env" # workspaces: prod, staging',
        '  }',
        '}',
        '',
        'locals {',
        '  env = terraform.workspace',
        '  azs = ["us-east-1a", "us-east-1b", "us-east-1c"]',
        '}',
        '',
        'resource "aws_nat_gateway" "this" {',
        '  for_each      = toset(local.azs) # one per zone for zone independence',
        '  allocation_id = aws_eip.nat[each.key].id',
        '  subnet_id     = aws_subnet.public[each.key].id',
        '}',
        '',
        'resource "aws_db_instance" "invoices" {',
        '  identifier        = "invoices-${local.env}"',
        '  engine            = "postgres"',
        '  engine_version    = "16.4"',
        '  instance_class    = "db.r6g.xlarge"',
        '  allocated_storage = 500',
        '  storage_type      = "gp3"',
        '  multi_az          = true',
        '}',
        '',
        'resource "aws_ecs_service" "api" {',
        '  name          = "invoice-api-${local.env}"',
        '  desired_count = 6',
        '  launch_type   = "FARGATE"',
        '}',
        '',
        'resource "aws_s3_bucket" "invoices" {',
        '  bucket = "acme-invoices-${local.env}"',
        '}',
        '',
        'resource "aws_cloudwatch_log_group" "api" {',
        '  name              = "/ecs/invoice-api-${local.env}"',
        '  retention_in_days = 30',
        '}',
      ],
    },
    defects: [
      {
        lines: [11, 50],
        title: 'RDS is priced at the Single-AZ rate',
        why: 'Terraform sets `multi_az = true`, so AWS bills a standby instance as well. The instance line is about $0.90/h × 730 = $657, not $329.',
        fix: 'Price the instance at the Multi-AZ rate, or state why a Single-AZ database meets the availability target.',
      },
      {
        lines: [13, 15, 38, 39],
        title: 'One NAT gateway is priced, but Terraform creates one per zone',
        why: 'The `for_each` over three zones creates three NAT gateways and three Elastic IPs. The sheet misses about $66 of NAT hours, two IPv4 addresses, and every GB of NAT data processing.',
        fix: 'Price 3 × $32.85, a NAT data line at $0.045/GB with a byte estimate, and 6 public IPv4 addresses.',
      },
      {
        lines: [4, 18, 59],
        title: 'S3 is priced at month 1 for a 7-year retention',
        why: 'Each month adds 400 GB and nothing expires. The line is $110 at month 12 and about $770 at year 7. The bucket has no lifecycle rule.',
        fix: 'Give the month-12 and the year-7 cost. Add a lifecycle rule that moves invoices older than 90 days to a cheaper storage class, and expires them after 7 years.',
      },
      {
        lines: [28, 33],
        title: 'The staging environment has no line',
        why: 'The backend uses workspaces for prod and staging, and no size depends on `local.env`. Staging gets the same Multi-AZ database, 6 tasks, and 3 NAT gateways, about $1,100 per month more.',
        fix: 'Add a staging line. Better: make the sizes depend on the environment, for example a Single-AZ `db.t4g.medium` and 2 tasks in staging.',
      },
    ],
    decoys: [
      {
        lines: [14],
        why: 'Pricing ALB LCUs from processed bytes is correct here. An LCU is billed on the largest of four dimensions, and 6.5 GB per hour of bytes is the largest for this API.',
      },
    ],
    explanation:
      'All four defects are visible only when you read two parts together: a sheet line and the Terraform or the note. The corrected production total is about $2,000 at month 12, and staging adds about $1,100 at the copied sizes.',
  },
  retrieval: [
    {
      id: '31.3.r1',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'Estimate the monthly production cost of `receipt-api`. It runs 4 Fargate tasks at $36.04 each and 2 NAT gateways at $32.85 each. The database is RDS `db.r6g.large` Multi-AZ at $0.45/h, with 200 GB of gp3 Multi-AZ storage at $0.23 per GB-month. It serves 50 requests/s with 20 KB responses to the internet at $0.09/GB, and logs 1 KB per request at $0.50/GB. Use 2,628,000 s per month.',
      unit: '$ per month',
      answer: 887,
      tolerance: { kind: 'ratio', factor: 1.5 },
      steps: [
        'Compute: 4 × $36.04 ≈ $144.',
        'Database: $0.45 × 730 ≈ $329, plus 200 × $0.23 = $46.',
        'NAT hours: 2 × $32.85 ≈ $66.',
        'Requests: 50 × 2,628,000 = 131.4 million. Internet out: 131.4 M × 20 KB = 2,628 GB × $0.09 ≈ $237.',
        'Logs: 131.4 M × 1 KB = 131 GB × $0.50 ≈ $66.',
        'Total: about $887 per month, before ALB, IPv4, and staging.',
      ],
      explanation:
        'Compute the standing lines first, then the variable lines from requests × bytes. Here the variable lines are a third of the total.',
    },
    {
      id: '31.3.r2',
      type: 'written',
      exercise: 'spec',
      proofs: ['c', 'd'],
      prompt:
        'Request: "Add a service that stores user-uploaded receipt photos and runs OCR on them." Write the usage assumption sheet for its cost estimate. Give each driver a low, an expected, and a high value, a source, and the lines that it drives.',
      modelAnswer: [
        'Uploads per day: low 20,000, expected 50,000, high 150,000. Source: product forecast for the first year. Drives: S3 PUT, OCR calls, compute.',
        'Photo size: low 1 MB, expected 2.5 MB, high 6 MB. Source: sample of 1,000 uploads from the beta app. Drives: S3 GB-month, transfer to OCR.',
        'Retention: 13 months (expected), 7 years (high, if finance needs it). Source: legal team. Drives: cumulative S3 line, lifecycle rule.',
        'OCR price per page and pages per receipt: 1 page expected, 3 high. Source: vendor price page and beta sample. Drives: the OCR line, often the largest.',
        'Log bytes per request: 1 KB expected, 4 KB high. Source: staging load test. Drives: log ingestion.',
        'Environments: staging at 30% of production standing cost. Sensitivity: OCR pages and photo size move the total most; measure them first.',
      ],
      rubric: [
        { id: 'a', text: 'Each driver has a low, an expected, and a high value.' },
        { id: 'b', text: 'Each driver names a source: forecast, sample, load test, legal need, or vendor price.' },
        { id: 'c', text: 'It includes a retention driver, so the cumulative storage line has a month-12 value.' },
        { id: 'd', text: 'It includes the per-unit price driver of the paid work (OCR per page).' },
        { id: 'e', text: 'It includes non-production environments.' },
        { id: 'f', text: 'It names the driver that moves the total most, and says how to get better evidence.' },
      ],
      passCount: 4,
      explanation:
        'A usage assumption sheet makes the estimate reviewable. Each driver with a source and a range lets the reviewer see which number to challenge first.',
    },
    {
      id: '31.3.r3',
      type: 'order',
      exercise: 'order',
      proofs: ['d'],
      prompt:
        'Production `invoice-api` serves 120 requests/s with 15 KB responses and 1.5 KB of logs per request. It runs 6 Fargate tasks, a `db.r6g.xlarge` Multi-AZ database, and three NAT gateways. It adds 400 GB of PDFs each month. Sort these monthly lines from largest to smallest.',
      items: [
        { id: 'a', text: 'RDS instance, Multi-AZ (about $657)' },
        { id: 'b', text: 'Internet out, 15 KB per response (about $425)' },
        { id: 'c', text: 'CloudWatch Logs ingestion (about $236)' },
        { id: 'd', text: 'Fargate compute, 6 tasks (about $216)' },
        { id: 'e', text: 'S3 storage at month 12 (about $110)' },
        { id: 'f', text: 'NAT gateway hours, three gateways (about $99)' },
      ],
      explanation:
        'The database is the largest fixed line. Transfer and logs, two variable lines, are both larger than compute. Agents often list compute first and miss the lines that are larger.',
    },
    {
      id: '31.3.r4',
      type: 'defect',
      exercise: 'review',
      proofs: ['b'],
      prompt:
        'An agent sent a cost sheet and the Terraform for the `audit-export` staging environment. Review them together. Mark any line with a defect, or approve the work if it is correct.',
      artifact: {
        title: 'audit-export staging: cost sheet and terraform/staging.tfvars (agent output)',
        language: 'markdown',
        lines: [
          '## Cost sheet, staging (monthly, us-east-1)',
          '| Line | Formula | Cost |',
          '|---|---|---|',
          '| Fargate | 2 tasks x $36.04 | $72 |',
          '| RDS db.t4g.medium Single-AZ | $0.065/h x 730 | $47 |',
          '| RDS storage gp3 | 50 GB x $0.115 | $6 |',
          '| NAT gateway | 1 x $0.045/h x 730 + 20 GB x $0.045 | $34 |',
          '| ALB | $16.43 + 0.2 LCU x $0.008 x 730 | $18 |',
          '| Public IPv4 | (3 ALB + 1 NAT) x $3.65 | $15 |',
          '| Logs | 5 GB x $0.50 | $3 |',
          '| Total | | $195 |',
          '',
          '## terraform/staging.tfvars',
          'env              = "staging"',
          'desired_count    = 2',
          'db_instance      = "db.t4g.medium"',
          'db_multi_az      = false',
          'db_storage_gb    = 50',
          'nat_per_zone     = false # staging: one shared NAT gateway',
          'log_retention    = 7',
        ],
      },
      defects: [],
      decoys: [
        {
          lines: [7, 19],
          why: 'One NAT gateway is a valid staging choice: staging does not need zone independence. The sheet and the tfvars agree on the count.',
        },
        {
          lines: [8],
          why: 'The ALB is still in three zones, so it has three public IPv4 addresses. A low LCU value fits staging traffic.',
        },
      ],
      explanation:
        'Approve. Every sheet line matches a tfvars value: 2 tasks, a Single-AZ `db.t4g.medium` with Single-AZ storage, one NAT gateway, and four public IPv4 addresses. The single NAT and the low LCU look suspicious, but they are correct for staging.',
    },
    {
      id: '31.3.r5',
      type: 'choice',
      exercise: 'recall',
      proofs: ['d', 'c'],
      prompt:
        'In a sensitivity analysis, changing response size from 15 KB to 40 KB adds $770 to the total. Changing requests/s from 120 to 200 adds $610. Changing PDF size adds $110. What do you ask the agent for before approval?',
      options: [
        {
          id: 'a',
          text: 'A measured response size from a log sample or a load test.',
          correct: true,
          why: 'The driver that moves the total most needs the best evidence. A measured sample replaces a guess.',
        },
        {
          id: 'b',
          text: 'A better traffic forecast from the product team.',
          correct: false,
          why: 'Traffic matters, but it moves the total less than response size here. Spend the review effort on the largest change.',
        },
        {
          id: 'c',
          text: 'A more exact PDF size.',
          correct: false,
          why: 'PDF size moves the total least. More precision there does not change the decision.',
        },
        {
          id: 'd',
          text: 'Nothing: a range already covers the uncertainty.',
          correct: false,
          why: 'A range shows the uncertainty but does not decrease it. The driver with the largest effect needs evidence before approval.',
        },
      ],
      explanation: 'Sensitivity analysis tells the reviewer where evidence matters. Ask for a measurement of the driver that moves the total most.',
    },
  ],
  checklist: [
    'Does each driver have a source and a low, an expected, and a high value?',
    'Does the sheet have a line for every resource in the Terraform plan, in every environment?',
    'Are standing, variable, and cumulative lines separate, with the month-12 cost?',
    'Does the sheet match the plan settings: Multi-AZ, NAT count, instance class, and retention?',
    'Is the total a range, and does it name the driver that moves it most?',
  ],
  glossary: [
    'usage-assumption',
    'cost-driver',
    'cost-model',
    'standing-cost',
    'variable-cost',
    'environment-multiplier',
    'sensitivity-analysis',
    'estimate-range',
    'month-12-cost',
    'aws-pricing-calculator',
  ],
};
