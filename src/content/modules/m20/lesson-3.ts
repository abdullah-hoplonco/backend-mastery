import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'cold-start',
    term: 'Cold start',
    definition:
      'An invocation that must wait for a new execution environment: code download, runtime start, and init code. It adds 100 ms to several seconds to that one invocation.',
    aws: 'Lambda cold start (Init Duration in REPORT)',
    gcp: 'Cloud Run cold start',
    azure: 'Azure Functions cold start',
  },
  {
    id: 'warm-start',
    term: 'Warm start',
    definition:
      'An invocation that reuses an existing environment. It skips INIT and keeps the module-level state, such as SDK clients and database connections.',
  },
  {
    id: 'init-phase',
    term: 'INIT phase',
    definition:
      'The first phase of a new function environment: download the code, start the runtime, and run the code outside the handler. It has a 10 s limit for on-demand environments, and Lambda bills it since August 2025.',
    aws: 'Lambda Init phase',
  },
  {
    id: 'init-duration',
    term: 'Init Duration',
    definition:
      'The field in a Lambda `REPORT` log line that gives the INIT time of a cold start. Lines without it are warm starts.',
    aws: 'REPORT ... Init Duration: N ms',
  },
  {
    id: 'cold-start-rate',
    term: 'Cold-start rate',
    definition:
      'New environments divided by invocations. Compare it with the percentile you care about: a 1.5% rate puts cold starts in the p99 but not in the p95.',
  },
  {
    id: 'provisioned-concurrency',
    term: 'Provisioned concurrency',
    definition:
      'A number of pre-initialized environments that Lambda keeps ready for one published version or alias. You pay for them per second, even when they are idle.',
    aws: 'Lambda provisioned concurrency',
    gcp: 'Minimum instances',
    azure: 'Always-ready instances',
  },
  {
    id: 'spillover-invocation',
    term: 'Spillover invocation',
    definition:
      'An invocation above the provisioned count. It runs on an on-demand environment and can be a cold start.',
    aws: 'ProvisionedConcurrencySpilloverInvocations metric',
  },
  {
    id: 'published-version',
    term: 'Published version',
    definition:
      'An immutable snapshot of function code and configuration with a number, such as version 42. The unqualified name points to `$LATEST`, which is not a published version.',
    aws: 'Lambda version',
    gcp: 'Cloud Run revision',
  },
  {
    id: 'function-alias',
    term: 'Alias (function)',
    definition:
      'A named pointer to a published version, such as `live`. Callers that use the alias ARN get the version and the provisioned concurrency behind it.',
    aws: 'Lambda alias',
    gcp: 'Cloud Run traffic tag',
    azure: 'Deployment slot',
  },
  {
    id: 'snapstart',
    term: 'SnapStart',
    definition:
      'A Lambda feature that snapshots an initialized environment at publish time and resumes from the snapshot. It supports Java, Python, and .NET, not Node.js.',
    aws: 'Lambda SnapStart',
  },
  {
    id: 'keep-warm-ping',
    term: 'Keep-warm ping',
    definition:
      'A scheduled no-op invocation that stops one environment from going idle. It keeps about one environment warm, not the number that a burst needs.',
  },
  {
    id: 'code-bundling',
    term: 'Bundling and tree shaking',
    definition:
      'A build step that joins the function code and its dependencies into one file and removes the code that nothing calls. It decreases the module load time in INIT.',
    aws: 'esbuild in AWS SAM and CDK NodejsFunction',
  },
  {
    id: 'lazy-import',
    term: 'Lazy import',
    definition:
      'A module that the code loads at its first use in a rare path, not at startup. It moves load time out of INIT and into the first invocation that needs it.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd20-env-lifecycle',
    title: 'Lifecycle of a function environment',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'pkg', kind: 'datastore', label: 'Code package', sub: 'zip or image', col: 0, row: 0 },
      { id: 'env', kind: 'process', label: 'Environment', sub: 'new microVM', col: 1, row: 0 },
      { id: 'init', kind: 'process', label: 'INIT code', sub: 'imports, clients', col: 2, row: 0 },
      { id: 'cfg', kind: 'external', label: 'Config service', sub: 'secret, flags', col: 3, row: 0 },
      { id: 'caller', kind: 'client', label: 'Caller', sub: 'API Gateway', col: 0, row: 1 },
      { id: 'h', kind: 'process', label: 'Handler', sub: 'INVOKE', col: 2, row: 1 },
    ],
    edges: [
      { id: 'l1', from: 'pkg', to: 'env', kind: 'async', label: 'download' },
      { id: 'l2', from: 'env', to: 'init', kind: 'sync', label: 'run module' },
      { id: 'l3', from: 'init', to: 'cfg', kind: 'sync', label: 'fetch' },
      { id: 'l4', from: 'caller', to: 'h', kind: 'sync', label: 'invocation' },
      { id: 'l5', from: 'init', to: 'h', kind: 'link', label: 'state kept' },
    ],
    steps: [
      { caption: 'Lambda downloads the code package or the container image into a new environment.', active: ['pkg', 'env', 'l1'], packet: 'l1' },
      { caption: 'The runtime starts: for Node.js, the `node` process and the runtime client.', active: ['env'] },
      { caption: 'The code outside the handler runs: imports, SDK clients, and config. A network call here adds round trips to INIT.', active: ['init', 'cfg', 'l2', 'l3'], packet: 'l3' },
      { caption: 'The handler runs the first invocation. The caller waited for all the steps before this one.', active: ['caller', 'h', 'l4'], packet: 'l4' },
      { caption: 'After the response, Lambda freezes the environment. Timers and background work stop.', active: ['env', 'h'] },
      { caption: 'A later invocation reuses the environment and its module-level state. This is a warm start with no INIT.', active: ['caller', 'h', 'l4', 'l5', 'init'], packet: 'l4' },
    ],
  },
];

export const lesson: Lesson = {
  id: '20.3',
  title: 'Cold starts',
  minutes: 22,
  objectives: [
    'Identify cold-start causes. Select mitigations and state their cost.',
    'Predict which percentiles show cold starts, from the cold-start rate and the added latency.',
    'Find a provisioned-concurrency configuration that the caller never uses.',
  ],
  pretest: [
    {
      id: '20.3.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A function has 1.5% cold starts. A cold start adds about 1.4 s, and a warm invocation takes 60 ms. Which latency percentiles show the cold starts?',
      options: [
        {
          id: 'a',
          text: 'The p99, but not the p95 or the p50.',
          correct: true,
          why: 'The slowest 1.5% are cold. The p99 sits inside that 1.5%, and the p95 sits in the warm 98.5%.',
        },
        {
          id: 'b',
          text: 'All percentiles, because the average rises.',
          correct: false,
          why: 'The average rises a little, but percentiles below the cold share stay at warm values.',
        },
        {
          id: 'c',
          text: 'Only the p99.9.',
          correct: false,
          why: 'That is true only when the cold share is below 1%. Here 1.5% of the invocations are cold, so the p99 is a cold start.',
        },
        {
          id: 'd',
          text: 'None, because cold starts are not counted in the duration.',
          correct: false,
          why: 'The caller waits for INIT. The latency seen by the caller includes it, even when the `Duration` field does not.',
        },
      ],
      explanation:
        'Compare the cold-start rate with each percentile. A rate above 1% moves the p99. A rate above 5% moves the p95 as well.',
    },
    {
      id: '20.3.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'An agent adds an EventBridge rule that invokes a function every 5 minutes "to keep it warm". The function gets bursts of 30 concurrent invocations. What happens to the cold starts in a burst?',
      options: [
        {
          id: 'a',
          text: 'About 29 of the 30 invocations are still cold starts.',
          correct: true,
          why: 'The ping keeps about one environment warm. A burst of 30 needs 30 environments at the same moment.',
        },
        {
          id: 'b',
          text: 'None of them are cold starts.',
          correct: false,
          why: 'One invocation per environment means one ping warms one environment. The other 29 must start.',
        },
        {
          id: 'c',
          text: 'Half of them, because the ping keeps a share of the pool warm.',
          correct: false,
          why: 'Lambda has no warm pool for a function unless you pay for provisioned concurrency.',
        },
        {
          id: 'd',
          text: 'All 30, because the ping uses a different version.',
          correct: false,
          why: 'If the ping invokes the same version, one environment stays warm. The other 29 are cold.',
        },
      ],
      explanation: 'Warm capacity must match the concurrency of the burst. One ping is one warm environment.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: '`quote-api` is a Node.js function behind an API Gateway HTTP API, at 200 invocations/s. The warm duration is 60 ms. The p50 latency is 70 ms, and the p99 is 1.9 s. `REPORT` lines show `Init Duration: 1450.21 ms` on 1.5% of invocations.',
    },
    {
      kind: 'p',
      text: 'An agent adds a keep-warm ping every 5 minutes and provisioned concurrency of 40 on the alias `live`. The bill rises by about $220 per month. The p99 does not change. You review the change.',
    },
  ],
  segments: [
    {
      id: '20.3.s1',
      heading: 'The environment lifecycle',
      blocks: [
        {
          kind: 'p',
          text: 'A new environment runs the {{term:init-phase}}: it downloads the code, starts the runtime, and runs the code outside the handler. Then the handler runs. Then Lambda freezes the environment until the next invocation, which is a {{term:warm-start}}.',
        },
        { kind: 'diagram', diagramId: 'd20-env-lifecycle', caption: 'A cold start pays for steps 1 to 3 before the handler runs.' },
        {
          kind: 'artifact',
          artifact: {
            title: 'CloudWatch Logs, /aws/lambda/quote-api',
            language: 'log',
            lines: [
              'REPORT RequestId: 9b1e2c47-3f0a-4d8e-a1c2-6e5f7d8b9a01 Duration: 61.42 ms Billed Duration: 1512 ms Memory Size: 256 MB Max Memory Used: 141 MB Init Duration: 1450.21 ms',
              'REPORT RequestId: 4c7d1a90-8e2b-4f6c-9d3e-2a1b0c9f8e77 Duration: 58.03 ms Billed Duration: 59 ms Memory Size: 256 MB Max Memory Used: 142 MB',
            ],
          },
        },
        {
          kind: 'p',
          text: 'A {{term:cold-start}} shows as an {{term:init-duration}} field in the `REPORT` line. Since August 2025 the billed duration includes INIT, as line 1 shows. INIT has a 10 s limit for on-demand environments.',
        },
      ],
    },
    {
      id: '20.3.s2',
      heading: 'When cold starts happen',
      blocks: [
        {
          kind: 'table',
          head: ['Trigger', 'Environments affected', 'Example'],
          rows: [
            ['First invocation', 'One', 'A new function or a new region'],
            ['Scale-out', 'Each new concurrent environment', 'A burst from 12 to 36 concurrent invocations'],
            ['Deploy or configuration change', 'Every environment', 'A new version or a new environment variable'],
            ['Idle time', 'Environments that Lambda removed', 'Low traffic at night; the idle time is not documented'],
            ['Steady replacement', 'A few, at random', 'Lambda replaces old environments from time to time'],
          ],
        },
        {
          kind: 'p',
          text: 'The {{term:cold-start-rate}} is new environments divided by invocations. Bursty traffic gives a high rate. Measure it from the share of `REPORT` lines with `Init Duration`, or from the init span in a trace.',
        },
        {
          kind: 'ask',
          question: 'Traffic is steady at 200 invocations/s all day. Why do cold starts still appear?',
          answer:
            'Lambda replaces environments from time to time, and each deploy replaces all of them. Small bursts also add environments above the average concurrency. The rate is low, but it is not zero.',
        },
      ],
    },
    {
      id: '20.3.s3',
      heading: 'What makes INIT slow',
      blocks: [
        {
          kind: 'table',
          head: ['INIT part', 'Typical time (Node.js)', 'Why'],
          rows: [
            ['Runtime start', '100–200 ms', 'Start of the `node` process and the runtime client'],
            ['Module load, not bundled', '500–1,500 ms', 'Thousands of files to read and compile'],
            ['Module load, bundled', '50–300 ms', 'One file with only the used code'],
            ['Secret or config fetch at top level', '50–500 ms, or the 10 s limit', 'Round trips, TLS setup, and often no timeout'],
            ['SDK client setup', '10–50 ms', 'Object creation only; connections open on first use'],
          ],
        },
        {
          kind: 'p',
          text: 'Low memory gives a small CPU share, so INIT is slower: 128 MB is about 7% of one vCPU. Java and .NET without SnapStart start slower than Node.js and Python.',
        },
        {
          kind: 'notice',
          level: 'note',
          text: 'VPC attachment is not a cold-start cause today. Since 2019, Lambda creates the shared network interfaces when you create or update the function, not on each cold start.',
        },
        {
          kind: 'ask',
          question: 'A function in private subnets fetches a secret at the top level. The subnets have no NAT gateway and no Secrets Manager endpoint. What happens at INIT?',
          answer:
            'The fetch cannot reach the service, and with no timeout it waits. INIT reaches the 10 s limit and fails. Every cold start then fails or retries INIT inside the invocation.',
        },
      ],
    },
    {
      id: '20.3.s4',
      heading: 'Mitigations and their cost',
      blocks: [
        {
          kind: 'table',
          head: ['Mitigation', 'Cold starts removed', 'Monthly cost shape'],
          rows: [
            ['{{term:code-bundling}} with esbuild, {{term:lazy-import|lazy imports}}', 'None removed; INIT often 30–70% shorter', 'No running cost'],
            ['More memory', 'None removed; INIT and handler faster', 'Same GB-second rate; higher price per ms, shorter duration'],
            ['{{term:provisioned-concurrency|Provisioned concurrency}}', 'Up to the provisioned count, on one version or alias', '$0.0000041667 per GB-second (x86), even when idle'],
            ['{{term:snapstart}}', 'Most INIT time (Java, Python, .NET only)', 'Cache and restore charges for Python and .NET'],
            ['{{term:keep-warm-ping}}', 'About one environment', 'Small, and it does not help bursts'],
            ['Always-on container (lesson 20.6)', 'All, from the request path', 'Hourly price of the tasks'],
          ],
        },
        {
          kind: 'p',
          text: 'Provisioned concurrency works only for calls to its {{term:published-version}} or {{term:function-alias}}. Calls above the provisioned count are {{term:spillover-invocation|spillover invocations}}, and they can be cold. A call to the unqualified function name goes to `$LATEST` and never uses it.',
        },
        {
          kind: 'ask',
          question: 'Why fix the code before you buy provisioned concurrency?',
          answer:
            'Bundling has no running cost and shortens every cold start, including spillover and deploy waves. Provisioned concurrency costs money every second and covers only its count. A shorter INIT also needs fewer provisioned environments to meet the target.',
        },
      ],
    },
  ],
  worked: {
    title: 'Bring quote-api p99 under 300 ms at the lowest cost',
    problem: [
      {
        kind: 'p',
        text: '`quote-api`: 200 invocations/s, 60 ms warm, 512 MB after the memory change, 1.5% cold starts with `Init Duration` 1,450 ms. Traffic peaks are 3× the average. INIT does a top-level fetch of the pricing config.',
      },
    ],
    steps: [
      { text: 'Average concurrency: 200 × 0.06 = 12. Peaks are 3×, so 36.', fade: 0 },
      { text: 'A 1.5% cold-start rate is more than 1%, so the p99 is a cold start and the p95 is not.', fade: 1 },
      { text: 'Bundle the code with esbuild and move the config fetch to a cached lazy call with a timeout. INIT goes from 1,450 ms to about 350 ms.', fade: 0 },
      {
        text: 'The p99 is still about 420 ms. Add provisioned concurrency of 40 on alias `live`, and point the API integration and its permission at the alias.',
        fade: 2,
      },
      { text: 'Cost: 40 × 0.5 GB × 2,628,000 s = 52,560,000 GB-s × $0.0000041667 ≈ $219 per month, plus the lower duration rate.', fade: 1 },
      { text: 'Add an alarm on `ProvisionedConcurrencySpilloverInvocations` above zero, so a peak above 40 is visible.', fade: 0 },
      { text: 'Remove the keep-warm ping. It adds invocations and removes no cold starts that the provisioned environments do not already remove.', fade: 0 },
    ],
    result:
      'The code fix makes every cold start short. Provisioned concurrency on the alias removes cold starts up to the peak, for about $219 per month. Check the current price page before you commit.',
  },
  failureModes: [
    {
      title: 'Provisioned concurrency is paid and not used',
      symptom: 'The bill shows provisioned concurrency, and the p99 does not change.',
      signals:
        '`ProvisionedConcurrencyInvocations` is zero on the alias. `Init Duration` still appears in `REPORT` lines. The API integration uses the unqualified function ARN, so calls go to `$LATEST`.',
      fix: 'Point the integration and its `aws_lambda_permission` at the alias ARN. Verify that `ProvisionedConcurrencyUtilization` rises.',
    },
    {
      title: 'INIT times out on a network call',
      symptom: 'Every new environment fails, and the function works only while old environments live.',
      signals:
        '`INIT_REPORT Init Duration: 10000.00 ms Phase: init Status: timeout`. The function is in private subnets with no NAT gateway and no Secrets Manager endpoint (17.3, 17.4).',
      fix: 'Add the VPC endpoint, set a timeout on the call, and cache the value for the life of the environment.',
    },
    {
      title: 'A cold-start wave after each deploy',
      symptom: 'The p99 rises for 2 to 3 minutes after each deploy.',
      signals:
        '`ConcurrentExecutions` is flat, and the share of `REPORT` lines with `Init Duration` jumps at the deploy marker.',
      fix: 'Put provisioned concurrency on the new version before traffic moves to it, and shift traffic in steps (27.4).',
    },
  ],
  drill: {
    id: '20.3.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'c'],
    prompt:
      'An agent wrote a design note and Terraform to fix the `quote-api` p99. Peak concurrency is about 36. Mark each defect in the note or the config. Some suspicious lines are correct.',
    artifact: {
      title: 'Design note "Fix quote-api p99" and infra/quote.tf (agent output)',
      language: 'text',
      lines: [
        '# Design note: Fix quote-api p99',
        'Problem: p99 is 1.9 s. REPORT lines show Init Duration about 1,450 ms on 1.5% of invocations.',
        'Plan:',
        '1. Bundle with esbuild and move the pricing-config fetch out of module scope. Expected INIT: about 350 ms.',
        '2. Raise memory_size from 256 to 512 MB, so INIT and the handler get more CPU.',
        '3. Provisioned concurrency 40 on alias live (peak concurrency is about 36).',
        '4. An EventBridge ping every 5 minutes keeps the function warm and removes cold starts for bursts.',
        '5. If p99 is still high, turn on SnapStart for the function.',
        '',
        '# infra/quote.tf',
        'resource "aws_lambda_function" "quote" {',
        '  function_name = "quote-api"',
        '  runtime       = "nodejs24.x"',
        '  memory_size   = 512',
        '  timeout       = 10',
        '  publish       = true',
        '  filename      = "dist/quote.zip"',
        '  handler       = "index.handler"',
        '  role          = aws_iam_role.quote.arn',
        '}',
        '',
        'resource "aws_lambda_alias" "live" {',
        '  name             = "live"',
        '  function_name    = aws_lambda_function.quote.function_name',
        '  function_version = aws_lambda_function.quote.version',
        '}',
        '',
        'resource "aws_lambda_provisioned_concurrency_config" "live" {',
        '  function_name                     = aws_lambda_function.quote.function_name',
        '  qualifier                         = aws_lambda_alias.live.name',
        '  provisioned_concurrent_executions = 40',
        '}',
        '',
        'resource "aws_apigatewayv2_integration" "quote" {',
        '  api_id                 = aws_apigatewayv2_api.public.id',
        '  integration_type       = "AWS_PROXY"',
        '  integration_uri        = aws_lambda_function.quote.invoke_arn',
        '  payload_format_version = "2.0"',
        '}',
        '',
        'resource "aws_cloudwatch_event_rule" "keep_warm" {',
        '  name                = "quote-keep-warm"',
        '  schedule_expression = "rate(5 minutes)"',
        '}',
      ],
    },
    defects: [
      {
        lines: [37],
        title: 'The API calls $LATEST, so no call uses the provisioned concurrency',
        why: '`aws_lambda_function.quote.invoke_arn` is the unqualified ARN. Calls go to `$LATEST`, which has no provisioned environments. You pay about $219 per month for 40 idle environments, and every cold start stays.',
        fix: 'Use `aws_lambda_alias.live.invoke_arn` in the integration, and give the `aws_lambda_permission` the qualifier `live`.',
      },
      {
        lines: [7, 43],
        title: 'The keep-warm ping does not remove cold starts for bursts',
        why: 'One ping every 5 minutes keeps about one environment warm. A burst of 36 concurrent invocations needs 36 environments, so about 35 are still cold.',
        fix: 'Remove the ping. Provisioned concurrency on the alias covers the burst.',
      },
      {
        lines: [8],
        title: 'SnapStart does not support Node.js',
        why: 'SnapStart supports Java, Python, and .NET. The plan gives a fallback that cannot be applied, so the review would approve a dead end.',
        fix: 'Replace step 5 with: raise provisioned concurrency to the measured peak, or move the path to an always-on container if the cost is lower.',
      },
    ],
    decoys: [
      {
        lines: [5, 14],
        why: 'Memory from 256 to 512 MB is correct. INIT and the handler get 2× more CPU, and the shorter duration offsets most of the higher price per millisecond.',
      },
      {
        lines: [25],
        why: 'With `publish = true`, `aws_lambda_function.quote.version` is the newest published version. The alias points to it, which provisioned concurrency requires.',
      },
    ],
    explanation:
      'The config looks complete, but its main cost line serves no traffic. The note also claims two mitigations that cannot work for this function. Check who calls which qualifier, and check each claim against the runtime.',
  },
  retrieval: [
    {
      id: '20.3.r1',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'A function has a cold-start rate of 0.4%. A cold start adds 1.2 s to a warm duration of 50 ms. Which percentile shows the cold starts?',
      options: [
        {
          id: 'a',
          text: 'The p99.9, not the p99.',
          correct: true,
          why: 'The slowest 0.4% are cold. The p99 sits in the warm 99.6%, and the p99.9 sits in the cold 0.4%.',
        },
        {
          id: 'b',
          text: 'The p99.',
          correct: false,
          why: 'The p99 is in the cold share only when the rate is above 1%.',
        },
        {
          id: 'c',
          text: 'The p50, because the cold starts are long.',
          correct: false,
          why: 'Length does not move the median. Only the share of slow invocations decides which percentile they reach.',
        },
        {
          id: 'd',
          text: 'No percentile, because 0.4% is too small to measure.',
          correct: false,
          why: 'At 100 invocations/s, 0.4% is 1,440 cold starts per hour. The p99.9 shows them clearly.',
        },
      ],
      explanation:
        'Percentile = the share of slower invocations. If your SLO is on the p99, a 0.4% cold-start rate does not break it. If it is on the p99.9, it does.',
    },
    {
      id: '20.3.r2',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d', 'c'],
      prompt:
        'An agent proposes provisioned concurrency of 25 on a function with 1,024 MB (x86). The rate is $0.0000041667 per GB-second, and a month is 2,628,000 s. What is the monthly cost of the provisioned environments, without the duration charge?',
      unit: 'USD per month',
      answer: 274,
      tolerance: { kind: 'abs', value: 15 },
      steps: [
        'GB per environment: 1,024 MB = 1 GB.',
        'GB-seconds per month: 25 × 1 × 2,628,000 = 65,700,000.',
        'Cost: 65,700,000 × $0.0000041667 ≈ $274.',
      ],
      explanation:
        'Provisioned concurrency is a fixed monthly cost, like a running container. Compare it with an always-on task of similar size before you approve it.',
    },
    {
      id: '20.3.r3',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c'],
      justify: true,
      prompt:
        'A Node.js function has `Init Duration` of 1,800 ms. A profile shows 1,200 ms of module load from an unbundled package, and 400 ms for a top-level secret fetch. Which mitigation do you select first?',
      options: [
        {
          id: 'a',
          text: 'Bundle and tree-shake with esbuild, and cache the secret fetch with a timeout.',
          correct: true,
          why: 'It attacks the two largest parts of INIT at no running cost. Every cold start gets shorter, including spillover and deploy waves.',
        },
        {
          id: 'b',
          text: 'Provisioned concurrency equal to the peak.',
          correct: false,
          why: 'It hides the slow INIT behind a fixed monthly cost, and spillover above the count still pays 1.8 s.',
        },
        {
          id: 'c',
          text: 'Turn on SnapStart.',
          correct: false,
          why: 'SnapStart supports Java, Python, and .NET, not Node.js.',
        },
        {
          id: 'd',
          text: 'A keep-warm ping every minute.',
          correct: false,
          why: 'It keeps about one environment warm. Each new concurrent environment still pays 1.8 s.',
        },
      ],
      explanation:
        'Remove the cost of INIT before you pay to hide it. After the code fix, size any provisioned concurrency from the new INIT time and the target percentile.',
    },
    {
      id: '20.3.r4',
      type: 'order',
      exercise: 'order',
      proofs: ['a'],
      prompt: 'Put the steps of a cold start in order, from the invocation request to the warm reuse.',
      items: [
        { id: 'a', text: 'Lambda finds no idle environment and creates a new one.' },
        { id: 'b', text: 'Lambda downloads the code package or image.' },
        { id: 'c', text: 'The runtime starts.' },
        { id: 'd', text: 'The code outside the handler runs: imports, clients, config.' },
        { id: 'e', text: 'The handler runs the invocation.' },
        { id: 'f', text: 'Lambda freezes the environment until the next invocation.' },
        { id: 'g', text: 'A later invocation reuses the environment with no INIT.' },
      ],
      explanation: 'Steps b to d are INIT, and the caller waits for them. Mitigations either shorten them or run them before the caller arrives.',
    },
    {
      id: '20.3.r5',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a', 'e'],
      prompt:
        'An agent moves a function into private subnets. The subnets have no NAT gateway and no Secrets Manager endpoint. The code fetches a secret at the top level with no timeout. What do you see after the deploy?',
      options: [
        {
          id: 'a',
          text: '`INIT_REPORT ... Status: timeout` at about 10 s on each new environment, and failed invocations.',
          correct: true,
          why: 'The fetch has no path to the service, so INIT waits until the 10 s limit. Lambda retries INIT inside the invocation, and that also waits.',
        },
        {
          id: 'b',
          text: 'Slow cold starts because of the VPC network interface creation.',
          correct: false,
          why: 'Lambda creates the shared network interfaces when you update the function, not per cold start.',
        },
        {
          id: 'c',
          text: 'Normal behavior, because AWS service calls always use the AWS network.',
          correct: false,
          why: 'From a private subnet, a call to a public AWS endpoint needs a NAT gateway or a VPC endpoint (17.3, 17.4).',
        },
        {
          id: 'd',
          text: 'Errors only on warm starts.',
          correct: false,
          why: 'Warm starts reuse an environment that already finished INIT. The failures happen on new environments.',
        },
      ],
      explanation:
        'Network calls in INIT need a path and a timeout. Check the subnet routes and endpoints whenever an agent moves a function into a VPC.',
    },
  ],
  checklist: [
    'The design gives the cold-start rate and the INIT duration from `REPORT` lines, and says which percentile they affect.',
    'The code is bundled, and INIT makes no network call without a timeout.',
    'Every caller invokes the version or alias that has the provisioned concurrency.',
    'The provisioned concurrency cost is stated per month and compared with an always-on container.',
    'An alarm watches spillover invocations.',
  ],
  glossary: [
    'cold-start',
    'warm-start',
    'init-phase',
    'init-duration',
    'cold-start-rate',
    'provisioned-concurrency',
    'spillover-invocation',
    'published-version',
    'function-alias',
    'snapstart',
    'keep-warm-ping',
    'code-bundling',
    'lazy-import',
  ],
};
