import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'service-quota',
    term: 'Service quota',
    definition:
      'A limit that a cloud provider sets on the use of one service, such as calls per second or the number of resources. Most quotas apply per account and Region.',
    aws: 'Service Quotas',
    gcp: 'Cloud Quotas',
    azure: 'Usage + quotas (subscription)',
  },
  {
    id: 'rate-quota',
    term: 'Rate quota',
    definition:
      'A quota on calls per second to one API, such as 10,000 `GetSecretValue` calls per second. Calls above it fail with a throttling error.',
  },
  {
    id: 'resource-quota',
    term: 'Resource quota',
    definition:
      'A quota on a count of resources, such as 40 RDS DB instances per Region or the On-Demand vCPUs of Standard instance types. A create call above it fails.',
  },
  {
    id: 'adjustable-quota',
    term: 'Adjustable quota',
    definition:
      'A quota that the provider can raise on request. An increase can take hours to days, and some need a support case. A fixed quota never changes, so the design must fit it.',
  },
  {
    id: 'aws-usage-metric',
    term: '`AWS/Usage` metric',
    definition:
      'A CloudWatch namespace with the current use of many quotas, such as `CallCount` for API rates and `ResourceCount` for counts. An alarm on it warns before the limit.',
  },
  {
    id: 'quota-headroom',
    term: 'Quota headroom',
    definition:
      'The gap between the peak use and the quota. A common rule keeps peak use under 50% of the quota, so that retries, a second workload, or growth do not reach the limit.',
  },
  {
    id: 'managed-service',
    term: 'Managed service',
    definition:
      'A service where the provider runs the servers, patching, backups, and failover. You get less control: no OS access, fixed versions, and only the features that the provider allows.',
  },
  {
    id: 'self-managed',
    term: 'Self-managed',
    definition:
      'Software that your team runs on its own instances or containers. You get full control, and you own every operations task: patches, backups, failover, upgrades, and on-call.',
  },
  {
    id: 'exit-cost',
    term: 'Exit cost',
    definition:
      'The work and money to move off a service later: data export, code changes for a proprietary API, a dual-run period, and transfer charges.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd21-6-quota-scope',
    title: 'A rate quota shared by an account in one Region',
    cols: 3,
    rows: 2,
    groups: [
      { id: 'acct', label: 'account 111122223333', col: 0, row: 0, w: 3, h: 2 },
      { id: 'r1', label: 'us-east-1', col: 0, row: 0, w: 2, h: 2 },
      { id: 'r2', label: 'us-west-2', col: 2, row: 0, w: 1, h: 2 },
    ],
    nodes: [
      { id: 'api', kind: 'service', label: 'notify API', sub: '1 call per req', col: 0, row: 0 },
      { id: 'job', kind: 'service', label: 'digest-batch', sub: '01:00–03:00 UTC', col: 0, row: 1 },
      { id: 'sm', kind: 'external', label: 'GetSecretValue', sub: '10,000/s shared', col: 1, row: 0 },
      { id: 'nt', kind: 'note', label: 'one quota', sub: 'API + batch', col: 1, row: 1 },
      { id: 'sm2', kind: 'external', label: 'GetSecretValue', sub: 'own quota', col: 2, row: 0 },
    ],
    edges: [
      { id: 'e1', from: 'api', to: 'sm', kind: 'sync', label: '12,000/s' },
      { id: 'e2', from: 'job', to: 'sm', kind: 'sync', label: '600/s' },
    ],
    steps: [
      {
        caption: 'At the launch peak, the API calls `GetSecretValue` on every request: 12,000 calls per second.',
        active: ['api', 'sm', 'e1'],
        packet: 'e1',
      },
      {
        caption: 'The batch job in the same account and Region adds 600 calls per second. Both count against one quota of 10,000.',
        active: ['job', 'sm', 'nt', 'e2'],
        packet: 'e2',
      },
      {
        caption: 'The sum is 12,600 per second, above the quota. Secrets Manager throttles calls from both workloads.',
        active: ['api', 'job', 'sm'],
        failed: ['sm'],
      },
      {
        caption: 'Another Region, or another account, has its own quota. Quotas do not add up across them.',
        active: ['sm2', 'r2'],
      },
    ],
  },
  {
    id: 'd21-6-quota-check',
    title: 'Check each managed call on the hot path',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'cl', kind: 'client', label: 'clients', sub: '12,000 req/s', col: 0, row: 1 },
      { id: 'api', kind: 'service', label: 'notify API', col: 1, row: 1 },
      { id: 'sm', kind: 'external', label: 'Secrets Manager', sub: '10,000/s', col: 2, row: 0 },
      { id: 'kms', kind: 'external', label: 'KMS', sub: 'Region quota', col: 2, row: 1 },
      { id: 'sqs', kind: 'queue', label: 'SQS FIFO', sub: 'high throughput', col: 2, row: 2 },
      { id: 'nt', kind: 'note', label: 'peak x calls', sub: 'vs 50% of quota', col: 0, row: 2 },
    ],
    edges: [
      { id: 'q0', from: 'cl', to: 'api', kind: 'sync', label: '12,000/s' },
      { id: 'q1', from: 'api', to: 'sm', kind: 'sync', label: '1 call/req' },
      { id: 'q2', from: 'api', to: 'kms', kind: 'sync', label: '1 call/req' },
      { id: 'q3', from: 'api', to: 'sqs', kind: 'async', label: '0.1 call/req' },
    ],
    steps: [
      {
        caption: 'Start from the peak request rate at the edge: 12,000 requests per second.',
        active: ['cl', 'api', 'q0'],
        packet: 'q0',
      },
      {
        caption: 'For each managed API on the hot path, write the calls per request. One call per request means 12,000 calls per second.',
        active: ['api', 'sm', 'kms', 'q1', 'q2'],
        packet: 'q1',
      },
      {
        caption: 'A batch of 10 messages per call gives 0.1 calls per request: 1,200 calls per second to SQS.',
        active: ['api', 'sqs', 'q3'],
        packet: 'q3',
      },
      {
        caption: 'Add the other workloads in the account, then compare each total with 50% of its quota.',
        active: ['nt', 'sm', 'kms', 'sqs'],
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '21.6',
  title: 'Managed-service quotas and the managed-or-self-managed decision',
  minutes: 25,
  objectives: [
    'Compare managed and self-managed options by operations load, limits, cost, and exit cost, and find a quota that a design exceeds.',
    'Classify a quota as a rate or a resource quota, adjustable or fixed, and state its scope.',
    'Estimate the peak call rate on a quota-limited API from a design, and compare it with the quota and a 50% headroom rule.',
  ],
  pretest: [
    {
      id: '21.6.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'Service A and batch job B run in the same AWS account and Region. Both call Secrets Manager `GetSecretValue`. A peaks at 7,000 calls per second, and B at 4,000. The quota is 10,000 per second. What happens when both peak together?',
      options: [
        {
          id: 'a',
          text: 'Both get throttling errors, because they share one quota per account and Region.',
          correct: true,
          why: 'The quota counts all calls in the account and Region together. 11,000 per second is above 10,000, so some calls of both workloads fail.',
        },
        {
          id: 'b',
          text: 'Nothing fails, because each IAM role has its own quota.',
          correct: false,
          why: 'Most AWS rate quotas apply per account and Region, not per role or per service. Separate roles do not separate the quota.',
        },
        {
          id: 'c',
          text: 'Only B fails, because A started first.',
          correct: false,
          why: 'The quota has no priority between callers. Throttling hits whichever calls arrive above the rate.',
        },
      ],
      explanation:
        'A quota check must add up every workload in the account and Region. A separate account is the only clean way to split a quota.',
    },
    {
      id: '21.6.p2',
      type: 'choice',
      exercise: 'recall',
      prompt:
        'An RDS for PostgreSQL instance has 4 TB allocated after a large backfill. Only 1 TB is now in use. How do you reduce the allocated storage?',
      options: [
        {
          id: 'a',
          text: 'You cannot shrink it. You must move the data to a new, smaller instance.',
          correct: true,
          why: 'RDS can grow allocated storage, but never shrink it. A smaller size needs a new instance and a data move, for example with logical replication or a dump and restore.',
        },
        {
          id: 'b',
          text: 'Modify the instance and set the allocated storage to 1 TB.',
          correct: false,
          why: 'RDS rejects a smaller value. This is a fixed limit of the managed service, not a quota you can raise.',
        },
        {
          id: 'c',
          text: 'Run `VACUUM FULL`, and RDS releases the free space.',
          correct: false,
          why: '`VACUUM FULL` returns space to the filesystem inside the volume. The allocated and billed size of the volume stays the same.',
        },
      ],
      explanation:
        'Read the limits of a managed service before you plan an action. Some actions that are routine on your own servers are not possible on it.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'It is launch day for the notifications API. Each request calls Secrets Manager `GetSecretValue` for the provider token, with no cache. At 12,000 requests per second, 18% of requests fail with `ThrottlingException: Rate exceeded`.',
    },
    {
      kind: 'p',
      text: 'The quota for `GetSecretValue` and `DescribeSecret` together is 10,000 per second, per account and Region. A batch job in the same account also reads secrets. The same team must also decide if the new database runs on RDS or on its own EC2 instances.',
    },
  ],
  segments: [
    {
      id: '21.6.s1',
      heading: 'What a quota is',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:service-quota|service quota}} limits the use of one service. A {{term:rate-quota|rate quota}} limits calls per second to one API. A {{term:resource-quota|resource quota}} limits a count, for example 40 RDS DB instances per Region.',
        },
        {
          kind: 'p',
          text: 'Some limits belong to one resource. An RDS PostgreSQL volume is at most 64 TiB, and allocated storage can grow but never shrink. Most quotas apply per account and Region, so all workloads in the account share them (lesson 16.5).',
        },
        { kind: 'diagram', diagramId: 'd21-6-quota-scope', caption: 'Step through two workloads that share one rate quota.' },
        {
          kind: 'p',
          text: 'The Service Quotas console shows if a quota is an {{term:adjustable-quota|adjustable quota}}, and its applied value. An increase can take hours to days. Request it before the launch, not during the incident.',
        },
      ],
    },
    {
      id: '21.6.s2',
      heading: 'Quotas that designs often exceed',
      blocks: [
        {
          kind: 'p',
          text: 'The table lists default values at the time of writing. Values differ by Region and change over time. Check Service Quotas in the target account before you use a number in a design.',
        },
        {
          kind: 'table',
          head: ['Quota', 'Default', 'Kind', 'Error when exceeded'],
          rows: [
            ['Secrets Manager `GetSecretValue` + `DescribeSecret`', '10,000 per second, combined', 'Rate, account and Region', '`ThrottlingException: Rate exceeded`'],
            ['KMS cryptographic operations (symmetric)', 'Shared rate per Region; differs by Region', 'Rate, account and Region', '`ThrottlingException`'],
            ['API Gateway requests', '10,000 per second, burst 5,000', 'Rate, account and Region', '`429 Too Many Requests`'],
            ['SQS FIFO without high-throughput mode', '300 calls per second per action; 3,000 messages per second with batches of 10', 'Rate, per queue', '`ThrottlingException`'],
            ['RDS PostgreSQL `max_connections`', '`LEAST(DBInstanceClassMemory/9531392, 5000)`', 'Per instance, from memory', '`FATAL: sorry, too many clients already`'],
            ['DynamoDB table throughput', '40,000 read and 40,000 write units per table', 'Rate, per table', '`ProvisionedThroughputExceededException`'],
            ['EC2 On-Demand vCPUs', 'One quota per group of instance families, for example Standard (A, C, D, H, I, M, R, T, Z); the value differs by account', 'Resource, account and Region', '`VcpuLimitExceeded`'],
            ['S3 general purpose buckets', '10,000 per account', 'Resource, account', '`TooManyBuckets`'],
          ],
        },
        {
          kind: 'ask',
          question: 'Why is `max_connections` on RDS a quota that a design can exceed without any API throttling?',
          answer:
            'It is a per-instance limit that comes from the memory of the instance class. 50 tasks with a pool of 20 need 1,000 connections. A smaller class can allow fewer, so new connections fail with a `FATAL` error at scale-out.',
        },
      ],
    },
    {
      id: '21.6.s3',
      heading: 'Find a quota breach in a design',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'List each managed API call on the hot path.',
            'Multiply the calls per request by the peak requests per second (lesson 05.8).',
            'Add the other workloads in the same account and Region.',
            'Compare the total with the quota, and keep 50% {{term:quota-headroom|headroom}}.',
          ],
        },
        { kind: 'diagram', diagramId: 'd21-6-quota-check', caption: 'Step through the check for the notifications API.' },
        {
          kind: 'p',
          text: 'Fixes: cache a secret for about 5 minutes, batch the calls, or use S3 Bucket Keys. You can also move a workload to another account, or request an increase before launch. Put an alarm on the {{term:aws-usage-metric|`AWS/Usage` metric}} of each quota on the hot path.',
        },
        {
          kind: 'ask',
          question: 'The API runs as 60 tasks. Each task caches the secret for 5 minutes. How many `GetSecretValue` calls per second does it make?',
          answer:
            'Each task calls once per 300 seconds. 60 tasks make 60 ÷ 300 = 0.2 calls per second, compared with 12,000 per second before. The cache removes the quota from the hot path.',
        },
      ],
    },
    {
      id: '21.6.s4',
      heading: 'Managed or self-managed',
      blocks: [
        {
          kind: 'p',
          text: 'Compare a {{term:managed-service|managed service}} with a {{term:self-managed|self-managed}} option on four criteria. Use RDS for PostgreSQL and PostgreSQL on EC2 as the example.',
        },
        {
          kind: 'table',
          head: ['Criterion', 'RDS for PostgreSQL', 'PostgreSQL on EC2'],
          rows: [
            ['Operations load', 'AWS does patching, backups, PITR, and failover', 'Your team builds and runs tools for each task, with an on-call owner'],
            ['Limits', 'No OS access, no true superuser, only listed extensions, 6 h between storage changes, no shrink', 'Any extension, any setting, any version'],
            ['Major versions', 'Forced upgrade, or paid {{term:extended-support|Extended Support}}', 'Your schedule, and your security risk'],
            ['Cost', 'Higher hourly price', 'Lower hourly price, plus engineer hours'],
            ['Exit cost', 'Low: PostgreSQL logical replication moves data out', 'Low: you own everything'],
          ],
        },
        {
          kind: 'p',
          text: 'The {{term:exit-cost|exit cost}} differs by product. Standard PostgreSQL on RDS is cheap to leave. A proprietary API, such as DynamoDB or Aurora-only features, costs more to leave, because the code must change too.',
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'Do not compare only the hourly prices. A self-managed database with no tested failover and no restore test is cheaper only until its first incident.',
        },
      ],
    },
  ],
  worked: {
    title: 'Decide between RDS and self-managed PostgreSQL',
    problem: [
      {
        kind: 'p',
        text: 'A team of five with one on-call rotation needs PostgreSQL 16 for a 500 GB database with HA in two zones. It uses `pgvector` and `pg_stat_statements`. Fill in the decision table. Prices are approximate `us-east-1` list prices; check the current price pages.',
      },
      {
        kind: 'table',
        head: ['Line', 'RDS Multi-AZ', 'Two EC2 nodes, self-managed'],
        rows: [
          ['Compute', '`db.r6g.xlarge` Multi-AZ, about $0.90/h = $657', '2 × `r6g.xlarge`, about $0.20/h each = $294'],
          ['Storage', '500 GB gp3 Multi-AZ, about $0.23/GB = $115', '2 × 500 GB gp3 at $0.08/GB = $80'],
          ['Backups', 'Included up to the database size', 'WAL archive and snapshots in S3, about $25'],
          ['Engineer time', 'About 2 h per month', 'About 20 h per month'],
        ],
      },
    ],
    steps: [
      {
        text: 'List the operations tasks per month: patching, backup checks, failover tests, upgrades, and on-call. RDS takes most of them. The self-managed option needs about 20 hours.',
        fade: 0,
      },
      {
        text: 'Monthly cost. RDS: $657 + $115 = $772, plus 2 h. EC2: $294 + $80 + $25 = $399, plus 20 h. At $100 per engineer hour, RDS is about $972 and EC2 about $2,399.',
        fade: 1,
      },
      {
        text: 'Check the limits against the needs. `pgvector` and `pg_stat_statements` are on the RDS extension list. The team needs no superuser and no OS access.',
        fade: 0,
      },
      {
        text: 'Exit cost: logical replication can move the data out of RDS to any PostgreSQL. The decision can be reversed at a known cost.',
        fade: 1,
      },
      {
        text: 'Write the decision note: "RDS Multi-AZ. Rejected: self-managed on EC2, because 20 hours of operations per month on a five-person team costs more than the price gap. Revisit if we need an extension that RDS does not support."',
        fade: 2,
      },
    ],
    result:
      'RDS wins on total cost once engineer time is counted, and its limits do not block the needs. The note names the rejected option, the reason, and the trigger to revisit.',
  },
  failureModes: [
    {
      title: 'A shared rate quota',
      symptom: 'The API fails at a time when its own traffic is normal.',
      signals:
        'KMS or Secrets Manager `ThrottlingException` starts at 02:00, when a batch re-encryption job starts in the same account. `AWS/Usage` `CallCount` for the API is near the quota.',
      fix: 'Rate-limit the job or move it to another account. Cache secrets and data keys in the service.',
    },
    {
      title: 'A resource quota at scale-out',
      symptom: 'Auto Scaling cannot add instances during a traffic peak or a zone loss.',
      signals:
        'The Auto Scaling activity fails with `You have requested more vCPU capacity than your current vCPU limit of 64 allows`.',
      fix: 'Request the increase before launch, with headroom for a zone loss. Alarm on the vCPU usage metric.',
    },
    {
      title: 'Storage that cannot change',
      symptom: 'The database runs out of space, and the team cannot add storage at once.',
      signals:
        '`FreeStorageSpace` is near zero. A storage change fails because the last change was less than 6 hours ago, or because storage optimization still runs.',
      fix: 'Turn on storage autoscaling with a maximum. Alarm at 20% free. Never plan a step that needs storage to shrink.',
    },
  ],
  drill: {
    id: '21.6.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'd'],
    prompt:
      'An agent wrote the launch design for the notifications API. Review the design note. Mark each line that a quota or a managed-service limit will break.',
    artifact: {
      title: 'docs/notifications-launch.md (agent design note)',
      language: 'markdown',
      lines: [
        '# Notifications API: launch design',
        '',
        'Account 111122223333, us-east-1. The nightly `digest-batch` job runs in the same account.',
        'Peak: 12,000 requests/s during the launch push, 02:00-03:00 UTC. Normal: 3,000 requests/s.',
        '',
        '| Hot-path call | Calls per request | Peak calls/s | Quota | Status |',
        '|---|---|---|---|---|',
        '| Secrets Manager GetSecretValue (provider token, no cache) | 1 | 12,000 | 10,000/s | OK: AWS raises it automatically at peak |',
        '| SQS FIFO SendMessageBatch, 10 messages, high-throughput mode on | 0.1 | 1,200 | Far above 1,200/s in high-throughput mode | OK |',
        '',
        '## Managed services',
        '- Exports: one S3 bucket per enterprise tenant, 400 buckets (account quota 10,000).',
        '- RDS for PostgreSQL `notify-db`: allocate 4 TB now for the one-time backfill of 3.2 TB.',
        '- After the backfill, shrink the RDS storage to 1 TB to cut cost.',
        '- `digest-batch` reads 600 secrets/s from 01:00 to 03:00 UTC. It is a separate job, so no conflict.',
      ],
    },
    defects: [
      {
        lines: [8, 15],
        title: 'The secret read exceeds a shared rate quota',
        why: '12,000 calls per second is above the 10,000 quota, and the batch job adds 600 per second in the same hour, account, and Region. No quota rises by itself at peak. About 20% of the calls will fail.',
        fix: 'Cache the token in each task for 5 minutes, which cuts the rate to under 1 call per second. Keep the batch job within 50% of the quota, or move it to another account.',
      },
      {
        lines: [14],
        title: 'The plan needs an action that RDS does not allow',
        why: 'RDS storage can grow but never shrink. After the backfill, the team pays for 4 TB for the life of the instance.',
        fix: 'Run the backfill so that the old data does not stay in this instance. Or plan a move to a new 1 TB instance with logical replication. State the cost of each option.',
      },
    ],
    decoys: [
      {
        lines: [9],
        why: 'Batches of 10 give 0.1 calls per request. With high-throughput mode, the FIFO limit is far above 1,200 calls per second. This line is correct.',
      },
      {
        lines: [12],
        why: '400 buckets is well under the default quota of 10,000 general purpose buckets per account. This line is correct.',
      },
    ],
    explanation:
      'The secret quota defect has two parts: the API alone exceeds the quota, and the "separate" job shares it in the same hour. The storage defect is a fixed limit, not a quota, so no request can fix it. Check each number against the quota in the target account.',
  },
  retrieval: [
    {
      id: '21.6.r1',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'A design has a peak of 4,000 requests per second, each with one `GetSecretValue` call. A batch job in the same account and Region adds 2,500 calls per second at the same time. The quota is 10,000 per second. What percentage of the quota does the peak use?',
      unit: '%',
      answer: 65,
      tolerance: { kind: 'abs', value: 3 },
      steps: [
        'API: 4,000 requests per second × 1 call = 4,000 calls per second.',
        'Total with the batch job: 4,000 + 2,500 = 6,500 calls per second.',
        'Share of the quota: 6,500 ÷ 10,000 = 65%. This is above the 50% headroom rule.',
      ],
      explanation:
        'The design does not throttle today, but it breaks the headroom rule. A retry storm or 50% growth reaches the quota. Add a cache before launch.',
    },
    {
      id: '21.6.r2',
      type: 'choice',
      exercise: 'tradeoff',
      justify: true,
      proofs: ['c', 'd'],
      prompt:
        'A five-person team needs PostgreSQL 16 with HA, 800 GB, and standard extensions. RDS Multi-AZ costs about $850 per month. Two self-managed EC2 nodes cost about $450, plus about 20 engineer hours per month. Which option do you select?',
      options: [
        {
          id: 'a',
          text: 'RDS Multi-AZ. Record self-managed EC2 as rejected, with the engineer-hour cost and a trigger to revisit.',
          correct: true,
          why: 'At about $100 per hour, 20 hours cost about $2,000, so EC2 costs about $2,450 in total. The RDS limits do not block standard extensions. Logical replication keeps the exit cost low.',
        },
        {
          id: 'b',
          text: 'Self-managed EC2, because it costs half the price.',
          correct: false,
          why: 'This compares only the AWS bill. Patching, backup checks, failover tests, and on-call are real costs, and a small team pays them in time and in risk.',
        },
        {
          id: 'c',
          text: 'RDS Single-AZ, because it costs half of Multi-AZ.',
          correct: false,
          why: 'It breaks the HA requirement. A zone or host failure means a restore, with minutes of data loss and a long outage.',
        },
        {
          id: 'd',
          text: 'Self-managed on Kubernetes with an operator, to avoid lock-in.',
          correct: false,
          why: 'The lock-in risk of standard PostgreSQL on RDS is low. An operator adds a new system for the team to run, so the operations load grows.',
        },
      ],
      explanation:
        'Write the decision with four criteria: operations load, limits, cost with engineer time, and exit cost. Name the rejected option and the event that would change the decision.',
    },
    {
      id: '21.6.r3',
      type: 'defect',
      exercise: 'review',
      proofs: ['b', 'd'],
      prompt:
        'An agent wrote the quota check for the reports service. The service runs in its own account `444455556666`, in one Region. No other workload runs in this account. Review it. Mark the defects, or approve it.',
      artifact: {
        title: 'docs/reports-quota-check.md (agent output)',
        language: 'markdown',
        lines: [
          '# Quota check: reports service (peak 2,000 requests/s)',
          '',
          '| Call | Calls/req | Peak/s | Quota (Service Quotas, applied) | Use at peak |',
          '|---|---|---|---|---|',
          '| S3 GetObject, SSE-KMS with Bucket Key on | 1 | 2,000 | 5,500/s per prefix; keys over 16 hash prefixes | 2.3% per prefix |',
          '| KMS Decrypt (Bucket Key on; rate measured in the load test at 2,000 reads/s) | 0.015 | 30 | 10,000/s | 0.3% |',
          '| Secrets Manager GetSecretValue, cached 5 min in 40 tasks | 0.0001 | 0.13 | 10,000/s | < 0.1% |',
          '| RDS max_connections (db.r6g.large: ~1,700 at 16 GiB) | n/a | 40 tasks x pool 10 = 400 | 1,700 | 24% |',
          '',
          'Alarms: AWS/Usage CallCount at 50% for KMS and Secrets Manager; DatabaseConnections at 70%.',
        ],
      },
      defects: [],
      explanation:
        'Approve. Each hot-path call has calls per request, a peak, a quota from the target account, and a use below 50%. Line 5 spreads 2,000 reads over 16 prefixes, far below 5,500 per prefix. Line 6 looks too low, but the number comes from a load test, not a guess. A Bucket Key lets S3 reuse a bucket-level key, so KMS calls are far fewer than reads. Line 8 uses the memory formula: 16 GiB gives about 1,700 connections, and 400 is 24%.',
    },
    {
      id: '21.6.r4',
      type: 'match',
      exercise: 'recall',
      proofs: ['c'],
      prompt: 'Match each limit to its kind.',
      pairs: [
        { id: 'a', left: '`GetSecretValue`: 10,000 calls per second in an account and Region', right: 'Rate quota, shared by the account and Region' },
        { id: 'b', left: 'RDS PostgreSQL volume: at most 64 TiB, and it can never shrink', right: 'Fixed limit of one resource' },
        { id: 'c', left: 'EC2 On-Demand vCPUs for Standard instance types', right: 'Resource quota, adjustable on request' },
        { id: 'd', left: 'SQS FIFO: 300 calls per second per action without high-throughput mode', right: 'Rate quota of one queue' },
      ],
      explanation:
        'The kind decides the fix. A shared rate quota needs a cache, a batch, or another account. An adjustable resource quota needs a request before launch. A fixed limit needs a different design.',
    },
    {
      id: '21.6.r5',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a', 'e'],
      prompt:
        'An account uses 56 of its 64-vCPU quota for Standard On-Demand instances. A launch-day scaling policy wants 24 more vCPUs (three more `m7g.2xlarge`). What happens?',
      options: [
        {
          id: 'a',
          text: 'Auto Scaling launches one instance, then fails with a vCPU limit error. The group stays below its desired size.',
          correct: true,
          why: 'One more instance uses 8 vCPUs and reaches 64. The next launch would exceed the quota, so EC2 refuses it, and the group retries and fails again.',
        },
        {
          id: 'b',
          text: 'AWS raises the quota for the launch, because the account is in good standing.',
          correct: false,
          why: 'Quotas do not rise by themselves during a peak. An increase needs a request that can take hours to days.',
        },
        {
          id: 'c',
          text: 'Auto Scaling launches all three, and the bill shows an overage.',
          correct: false,
          why: 'A quota is a hard limit on the launch, not a billing threshold.',
        },
      ],
      explanation:
        'Check resource quotas against the peak plus a zone loss. Request the increase before the launch, and alarm on usage.',
    },
  ],
  checklist: [
    'The design lists each managed API on the hot path, with its calls per request and its quota.',
    'The quota check adds the other workloads in the same account and Region.',
    'Peak use stays under 50% of the quota, or a requested increase has a date.',
    'The decision note compares operations load, limits, cost with engineer time, and exit cost, with numbers.',
    'The plan has no action that the managed service does not allow, such as a storage shrink or superuser access.',
  ],
  glossary: [
    'service-quota',
    'rate-quota',
    'resource-quota',
    'adjustable-quota',
    'aws-usage-metric',
    'quota-headroom',
    'managed-service',
    'self-managed',
    'exit-cost',
  ],
};
