import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'execution-environment',
    term: 'Execution environment',
    definition:
      'The isolated sandbox that runs one copy of a function, with its runtime, code, and memory. On Lambda it is a Firecracker microVM that serves one invocation at a time.',
    aws: 'Lambda execution environment',
    gcp: 'Cloud Run functions instance',
    azure: 'Azure Functions instance',
  },
  {
    id: 'function-concurrency',
    term: 'Function concurrency',
    definition:
      'The number of invocations of a function that run at the same moment. On Lambda it equals invocations per second × average duration in seconds, by Little’s law.',
    aws: 'Lambda ConcurrentExecutions metric',
  },
  {
    id: 'account-concurrency-limit',
    term: 'Account concurrency limit',
    definition:
      'The maximum concurrency of all functions in one account and region together. On Lambda the default is 1,000. New accounts can start lower, so check Service Quotas.',
    aws: 'Lambda concurrent executions quota',
    gcp: 'Maximum instances quota per region',
    azure: 'Maximum instance count per plan',
  },
  {
    id: 'unreserved-concurrency',
    term: 'Unreserved concurrency',
    definition:
      'The part of the account concurrency limit that no function has reserved. All functions without a reservation share it. Lambda keeps at least 100 unreserved.',
    aws: 'Lambda UnreservedConcurrentExecutions',
  },
  {
    id: 'reserved-concurrency',
    term: 'Reserved concurrency',
    definition:
      'A per-function setting that is both a maximum and a guarantee. The function cannot pass it, and other functions cannot take that share of the account pool.',
    aws: 'Lambda reserved concurrency (reserved_concurrent_executions)',
    gcp: 'Maximum instances (cap only)',
    azure: 'Maximum scale-out limit (cap only)',
  },
  {
    id: 'function-throttle',
    term: 'Throttle (function)',
    definition:
      'A rejected invocation because the function or the account has no free concurrency. The caller, the async queue, or the poller must hold the event and try again.',
    aws: 'Lambda Throttles metric, TooManyRequestsException (HTTP 429)',
  },
  {
    id: 'function-scaling-rate',
    term: 'Function scaling rate',
    definition:
      'How fast a function can add new execution environments. On Lambda, each function can add up to 1,000 concurrent environments every 10 seconds.',
    aws: 'Lambda scaling rate',
  },
  {
    id: 'synchronous-invocation',
    term: 'Synchronous invocation',
    definition:
      'An invocation where the caller waits for the result, for example an API call. A throttle or an error goes back to the caller, which must decide to retry.',
    aws: 'Lambda RequestResponse invocation',
  },
  {
    id: 'asynchronous-invocation',
    term: 'Asynchronous invocation',
    definition:
      'An invocation where Lambda puts the event in its own internal queue and returns at once. Lambda then runs it, and retries throttles and errors by its own rules.',
    aws: 'Lambda Event invocation (S3, SNS, EventBridge)',
  },
  {
    id: 'maximum-event-age',
    term: 'Maximum event age',
    definition:
      'How long Lambda keeps an asynchronous event and retries it after throttles and system errors. The default is 6 hours. After it, the event goes to a destination or is dropped.',
    aws: 'MaximumEventAgeInSeconds',
  },
  {
    id: 'on-failure-destination',
    term: 'On-failure destination',
    definition:
      'The target, such as an SQS queue or an SNS topic, that receives an asynchronous event after all retries fail. Without it, Lambda drops the event.',
    aws: 'Lambda on-failure destination',
  },
  {
    id: 'event-source-mapping',
    term: 'Event source mapping',
    definition:
      'A Lambda-managed poller that reads batches from a queue or a stream and invokes the function with each batch. It owns the receive, the retry, and the delete of messages.',
    aws: 'Lambda event source mapping (ESM)',
    gcp: 'Pub/Sub push subscription or Eventarc trigger',
    azure: 'Service Bus or Storage Queue trigger',
  },
  {
    id: 'batching-window',
    term: 'Batching window',
    definition:
      'The maximum time the poller waits to fill a batch before it invokes the function. It adds at most that much delay and decreases the number of invocations.',
    aws: 'maximum_batching_window_in_seconds',
  },
  {
    id: 'partial-batch-response',
    term: 'Partial batch response',
    definition:
      'A handler result that lists only the failed messages of a batch. The poller deletes the others, so one bad message does not retry the full batch.',
    aws: 'ReportBatchItemFailures, batchItemFailures',
    azure: 'Per-message settlement in Service Bus triggers',
  },
  {
    id: 'esm-maximum-concurrency',
    term: 'Event source maximum concurrency',
    definition:
      'A cap on the concurrent invocations that one queue poller starts, from 2 to 1,000. Above the cap, messages wait in the queue and are not throttled.',
    aws: 'scaling_config maximum_concurrency (SQS)',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd20-exec-env',
    title: 'One invocation per execution environment',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'caller', kind: 'client', label: 'Caller', sub: '400 req/s', col: 0, row: 1 },
      { id: 'svc', kind: 'service', label: 'Lambda service', sub: 'routes each call', col: 1, row: 1 },
      { id: 'e1', kind: 'process', label: 'environment 1', sub: 'busy', col: 2, row: 0 },
      { id: 'e2', kind: 'process', label: 'environment 2', sub: 'busy', col: 2, row: 1 },
      { id: 'e3', kind: 'process', label: 'environment 3', sub: 'idle', col: 2, row: 2 },
      { id: 'n', kind: 'note', label: '1 call each', sub: 'no shared loop', col: 3, row: 1 },
    ],
    edges: [
      { id: 'x1', from: 'caller', to: 'svc', kind: 'sync', label: 'Invoke' },
      { id: 'x2', from: 'svc', to: 'e1', kind: 'sync' },
      { id: 'x3', from: 'svc', to: 'e2', kind: 'sync' },
      { id: 'x4', from: 'svc', to: 'e3', kind: 'sync', label: 'next call' },
    ],
    groups: [{ id: 'fn', label: 'function checkout-fn', col: 2, row: 0, w: 1, h: 3 }],
  },
  {
    id: 'd20-shared-pool',
    title: 'One slow function takes the account pool',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'pool', kind: 'note', label: 'Account pool', sub: '1,000 per region', col: 0, row: 0 },
      { id: 'rc', kind: 'service', label: 'receipts-fn', sub: 'needs 900', col: 1, row: 0 },
      { id: 'co', kind: 'service', label: 'checkout-fn', sub: 'needs 60', col: 2, row: 0 },
      { id: 'ot', kind: 'service', label: 'other fns', sub: 'need 100', col: 3, row: 0 },
      { id: 'tax', kind: 'external', label: 'Tax API', sub: '200 ms to 6 s', col: 1, row: 1 },
      { id: 'api', kind: 'client', label: 'Checkout clients', sub: 'get 429', col: 2, row: 1 },
    ],
    edges: [
      { id: 'p1', from: 'pool', to: 'rc', kind: 'link', label: '900' },
      { id: 'p2', from: 'rc', to: 'co', kind: 'link', label: '100 left' },
      { id: 'p3', from: 'co', to: 'ot', kind: 'link', label: '40 left' },
      { id: 'p4', from: 'rc', to: 'tax', kind: 'sync', label: 'slow call' },
      { id: 'p5', from: 'api', to: 'co', kind: 'sync', label: 'Invoke' },
    ],
    groups: [{ id: 'acct', label: 'account, us-east-1', col: 0, row: 0, w: 4, h: 1 }],
    failures: ['co', 'p5'],
  },
  {
    id: 'd20-batch-retry',
    title: 'One bad message retries the full batch',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'q', kind: 'queue', label: 'receipts queue', sub: 'SQS standard', col: 0, row: 0 },
      { id: 'esm', kind: 'service', label: 'SQS poller', sub: 'batch of 10', col: 1, row: 0 },
      { id: 'fn', kind: 'process', label: 'receipts-fn', sub: 'one environment', col: 2, row: 0 },
      { id: 'ses', kind: 'external', label: 'Email service', sub: 'SES', col: 3, row: 0 },
      { id: 'dlq', kind: 'queue', label: 'receipts-dlq', sub: 'after N receives', col: 0, row: 1 },
    ],
    edges: [
      { id: 'b1', from: 'q', to: 'esm', kind: 'async', label: '10 messages' },
      { id: 'b2', from: 'esm', to: 'fn', kind: 'sync', label: 'Invoke batch' },
      { id: 'b3', from: 'fn', to: 'ses', kind: 'sync', label: 'send email' },
      { id: 'b4', from: 'q', to: 'dlq', kind: 'async', label: 'redrive' },
    ],
    steps: [
      { caption: 'The poller receives 10 messages. Their visibility timeout starts now, before the invocation.', active: ['q', 'esm', 'b1'], packet: 'b1' },
      { caption: 'The handler sends emails for messages 1 to 6. Message 7 has a bad currency code and throws.', active: ['fn', 'b3', 'ses'], failed: ['fn'], packet: 'b3' },
      { caption: 'The invocation fails, so the poller deletes nothing. After the visibility timeout, all 10 messages are visible again.', active: ['q', 'esm', 'b2'], failed: ['b2'] },
      { caption: 'The next receive runs messages 1 to 6 again. Those customers get a second email. Each receive count goes up by one.', active: ['esm', 'fn', 'ses', 'b3'], packet: 'b3' },
      { caption: 'All 10 messages reach the maximum receive count together, and SQS moves all of them to the DLQ.', active: ['q', 'dlq', 'b4'], packet: 'b4' },
      { caption: 'With a partial batch response, the handler returns only the id of message 7. The poller deletes the other 9.', active: ['fn', 'esm', 'q'] },
    ],
  },
];

export const lesson: Lesson = {
  id: '20.2',
  title: 'Serverless functions: execution and concurrency',
  minutes: 25,
  objectives: [
    'Predict throttling from concurrency limits and duration, and find a queue-triggered function where one bad message retries the full batch.',
    'Calculate the concurrency of a function from its invocation rate and duration, before and after a dependency slows down.',
    'Predict what happens to a throttled event for synchronous, asynchronous, and queue-polled invocations.',
  ],
  pretest: [
    {
      id: '20.2.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A function gets 100 invocations/s with a duration of 200 ms. The database it calls slows down, and the duration goes to 2 s. The invocation rate stays the same. What happens to its concurrency?',
      options: [
        {
          id: 'a',
          text: 'It goes from 20 to 200.',
          correct: true,
          why: 'Concurrency = rate × duration. The rate is the same and the duration is 10 times longer, so 10 times more environments are busy.',
        },
        {
          id: 'b',
          text: 'It stays at 20, because the rate did not change.',
          correct: false,
          why: 'This mixes up rate and concurrency. Each invocation now holds its environment 10 times longer, so more run at the same moment.',
        },
        {
          id: 'c',
          text: 'It goes down, because each environment serves fewer invocations per second.',
          correct: false,
          why: 'Each environment serves fewer invocations per second, so Lambda needs more environments for the same rate.',
        },
        {
          id: 'd',
          text: 'It stays at 20, because one environment serves many invocations while it waits on I/O.',
          correct: false,
          why: 'Lambda in its default mode runs one invocation per environment. Waiting on I/O still holds the environment.',
        },
      ],
      explanation:
        'A slow dependency multiplies function concurrency by the same factor as the duration. This is Little’s law with one invocation per environment.',
    },
    {
      id: '20.2.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A Lambda function reads from SQS in batches of 10. One message in a batch makes the handler throw. Partial batch response is off. What happens to the other 9 messages?',
      options: [
        {
          id: 'a',
          text: 'They return to the queue with the bad message and run again after the visibility timeout.',
          correct: true,
          why: 'A thrown error fails the whole invocation. The poller deletes no message, so the 9 good messages run again.',
        },
        {
          id: 'b',
          text: 'The poller deletes them and keeps only the bad message.',
          correct: false,
          why: 'The poller cannot know which messages succeeded unless the handler reports the failed ones with a partial batch response.',
        },
        {
          id: 'c',
          text: 'They go to the DLQ at once.',
          correct: false,
          why: 'Messages go to the DLQ only after they reach the maximum receive count of the redrive policy.',
        },
        {
          id: 'd',
          text: 'Lambda retries the bad message alone, 2 times.',
          correct: false,
          why: 'Two retries is the rule for asynchronous invocations. Queue-polled invocations follow the queue visibility timeout and redrive policy.',
        },
      ],
      explanation: 'A batch from a queue succeeds or fails as one unit unless the handler reports item failures. So the consumer must be idempotent.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: '`checkout-fn` serves an API at 400 invocations/s with a duration of 150 ms. `receipts-fn` reads from SQS in batches of 10, about 150 messages/s. Both run in one account and one region.',
    },
    {
      kind: 'p',
      text: 'At 11:00 the tax API that `receipts-fn` calls slows from 200 ms to 6 s. `checkout-fn` starts to get `TooManyRequestsException: Rate Exceeded.`, and 3% of checkouts fail. In the same hour, one message with a bad currency code makes `receipts-fn` throw. Six customers get four receipt emails each, and then all ten messages of that batch go to the DLQ.',
    },
  ],
  segments: [
    {
      id: '20.2.s1',
      heading: 'One invocation per environment',
      blocks: [
        {
          kind: 'p',
          text: 'Lambda runs each invocation in an {{term:execution-environment}}, a Firecracker {{term:microvm}}. In the default mode, one environment serves one invocation at a time. A process with an event loop serves many requests at once, but an environment does not.',
        },
        { kind: 'diagram', diagramId: 'd20-exec-env', caption: 'Each busy environment holds exactly one invocation. A new call needs an idle environment or a new one.' },
        {
          kind: 'p',
          text: 'So {{term:function-concurrency}} = invocations per second × average duration, by {{term:littles-law}}. When no idle environment exists, Lambda starts a new one, which is a cold start (lesson 20.3).',
        },
        {
          kind: 'table',
          head: ['Limit', 'Value'],
          rows: [
            ['Maximum duration', '15 minutes'],
            ['Memory', '128 MB to 10,240 MB'],
            ['CPU', 'In proportion to memory: 1,769 MB is about 1 vCPU; maximum 6 vCPU'],
            ['Invocations per environment', '1 at a time (default mode)'],
          ],
        },
        {
          kind: 'ask',
          question: 'A function waits 900 ms of its 1,000 ms duration on a database call. Does the wait cost concurrency?',
          answer:
            'Yes. The environment is busy for the full 1,000 ms, even while the CPU is idle. You also pay GB-seconds for the wait. This is the main cost of the one-invocation model for I/O-heavy work.',
        },
      ],
    },
    {
      id: '20.2.s2',
      heading: 'Concurrency limits and the shared pool',
      blocks: [
        {
          kind: 'p',
          text: 'All functions in an account and region share one pool, the {{term:account-concurrency-limit}}. The default is 1,000. Each function can add up to 1,000 environments every 10 seconds, the {{term:function-scaling-rate}}.',
        },
        {
          kind: 'p',
          text: '{{term:reserved-concurrency|Reserved concurrency}} sets a maximum for one function and keeps that amount for it. The rest is {{term:unreserved-concurrency}}, which must stay at 100 or more. Over a limit, Lambda rejects the invocation with a {{term:function-throttle}}.',
        },
        { kind: 'diagram', diagramId: 'd20-shared-pool', caption: 'A 30× slower dependency makes receipts-fn take 900 of the 1,000 slots. Checkout is throttled.' },
        {
          kind: 'notice',
          level: 'warning',
          text: 'A slow dependency of one function can throttle every other function in the account. Give critical synchronous functions reserved concurrency, and cap queue consumers.',
        },
        {
          kind: 'ask',
          question: 'Why does a higher account quota not fix this incident?',
          answer:
            'The demand of `receipts-fn` grows with the slowness of the tax API, not with traffic. A higher quota lets it take more slots and hit the tax API harder. A cap on the consumer is the fix. The quota request also takes time.',
        },
      ],
    },
    {
      id: '20.2.s3',
      heading: 'What a throttle does, by invocation type',
      blocks: [
        {
          kind: 'p',
          text: 'The caller decides what happens to a throttled event. In a {{term:synchronous-invocation}}, the caller holds the event. In an {{term:asynchronous-invocation}}, Lambda holds it in its own queue. In a queue-polled invocation, the queue holds it.',
        },
        {
          kind: 'table',
          head: ['Invocation type', 'Who holds the event', 'Retry behavior', 'Where the event ends'],
          rows: [
            ['Synchronous (API, SDK Invoke)', 'The caller', 'Invoke returns HTTP 429; the caller must retry with backoff (05.7)', 'An error for the user if nobody retries'],
            ['Asynchronous (S3, SNS, EventBridge)', 'Lambda internal queue', 'Throttles retried up to the {{term:maximum-event-age}} (default 6 h); function errors retried 2 times', '{{term:on-failure-destination}} or DLQ, else dropped'],
            ['Queue-polled (SQS)', 'The SQS queue', 'Batch visible again after the visibility timeout; receive count + 1', 'The DLQ after `maxReceiveCount`'],
          ],
        },
        {
          kind: 'p',
          text: 'An {{term:event-source-mapping}} for SQS adds pollers when the queue has a backlog. In the default mode, it adds up to 300 concurrent invocations per minute, to a maximum of 1,250.',
        },
        {
          kind: 'ask',
          question: 'A queue consumer has reserved concurrency 5 and the poller wants 40. What happens to the extra batches?',
          answer:
            'The poller has already received them. The invocations are throttled, so the messages become visible again after the visibility timeout, and their receive count goes up. With a low `maxReceiveCount`, they go to the DLQ and never run.',
        },
      ],
    },
    {
      id: '20.2.s4',
      heading: 'Batches from a queue and the full-batch retry',
      blocks: [
        {
          kind: 'p',
          text: 'If the handler throws, the full batch returns to the queue. The messages that succeeded run again, so the consumer must be an {{term:idempotent-consumer}}. All messages of the batch reach `maxReceiveCount` together and go to the {{term:dead-letter-queue}}.',
        },
        { kind: 'diagram', diagramId: 'd20-batch-retry', caption: 'Step through a bad message in a batch of 10, without and with a partial batch response.' },
        {
          kind: 'artifact',
          artifact: {
            title: 'Partial batch response (TypeScript)',
            language: 'ts',
            lines: [
              "import type { SQSEvent, SQSBatchResponse } from 'aws-lambda';",
              '',
              'export async function handler(event: SQSEvent): Promise<SQSBatchResponse> {',
              '  const batchItemFailures: { itemIdentifier: string }[] = [];',
              '  for (const record of event.Records) {',
              '    try {',
              '      await processOnce(record); // idempotent: skips a message id it already sent',
              '    } catch (err) {',
              '      batchItemFailures.push({ itemIdentifier: record.messageId });',
              '    }',
              '  }',
              '  return { batchItemFailures };',
              '}',
            ],
          },
        },
        {
          kind: 'list',
          items: [
            'Turn on {{term:partial-batch-response}}: `function_response_types = ["ReportBatchItemFailures"]` on the mapping.',
            'Set the queue visibility timeout to at least 6 × the function timeout, plus the {{term:batching-window}}.',
            'Set `maxReceiveCount` to at least 5, and alarm on DLQ depth.',
            'Cap a queue consumer with {{term:esm-maximum-concurrency}} (2–1,000), not with low reserved concurrency.',
          ],
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'Low reserved concurrency on a queue consumer throttles the poller. Messages then return to the queue with no run, and a low `maxReceiveCount` moves them to the DLQ with no error log.',
        },
      ],
    },
  ],
  worked: {
    title: 'Predict the tax API slowdown and protect checkout',
    problem: [
      {
        kind: 'p',
        text: '`receipts-fn` gets 150 messages/s in batches of 10 and calls the tax API once per message, one after the other. The tax call goes from 0.2 s to 6 s. `checkout-fn` needs 400 invocations/s × 0.15 s. Other functions use 100. The account limit is 1,000.',
      },
    ],
    steps: [
      { text: 'Normal `receipts-fn` concurrency: 15 batches/s × (10 × 0.2 s) = 15 × 2 s = 30.', fade: 0 },
      { text: 'After the slowdown, one batch takes 10 × 6 s = 60 s, so the concurrency is 15 × 60 = 900.', fade: 1 },
      { text: '`checkout-fn` needs 400 × 0.15 = 60, and the others use 100. The demand is 900 + 60 + 100 = 1,060, more than 1,000, so throttles start.', fade: 1 },
      { text: 'Reserve 150 for `checkout-fn`, which is 2.5 × its normal need. No other function can take that share.', fade: 0 },
      { text: 'Set the `receipts-fn` mapping `maximum_concurrency` to 200, so the queue holds the excess as backpressure.', fade: 0 },
      {
        text: 'Predict the backlog: 200 ÷ 60 s × 10 = 33 messages/s processed, against 150 arriving. The queue grows by about 117 messages/s, about 420,000 after one hour. Receipts are late, not lost.',
        fade: 2,
      },
      { text: 'Add a 2 s timeout to the tax call, shorter than the function timeout (05.5). A slow tax API then fails messages fast instead of holding environments.', fade: 0 },
    ],
    result:
      'Checkout has a guaranteed share, and the receipts consumer has a cap. The slow dependency now grows a queue, which you can drain later, instead of failing checkouts.',
  },
  failureModes: [
    {
      title: 'Shared-pool starvation',
      symptom: 'A critical synchronous function fails with throttles, but its own traffic did not change.',
      signals:
        '`Throttles` above zero on `checkout-fn`. Account `ConcurrentExecutions` is flat at 1,000. Caller logs show `TooManyRequestsException: Rate Exceeded.` The `Duration` of one other function rose 30×.',
      fix: 'Reserved concurrency for the critical function, maximum concurrency on queue consumers, and a separate account for load tests (16.5).',
    },
    {
      title: 'A poison message retries the batch',
      symptom: 'Customers get duplicate emails, and good messages end in the DLQ.',
      signals:
        'The same ten message ids appear in the logs once per visibility timeout. `ApproximateReceiveCount` increases on each line. Duplicate side effects appear, such as emails.',
      fix: 'Partial batch response, an idempotent consumer, and an alarm on DLQ depth.',
    },
    {
      title: 'Messages in the DLQ with no error logs',
      symptom: 'The DLQ fills, but the function logs show no error for those messages.',
      signals:
        'DLQ `ApproximateNumberOfMessagesVisible` rises. The function has `Throttles` and no error lines for those ids. `maxReceiveCount` is 2 and reserved concurrency is 5.',
      fix: 'Replace reserved concurrency with event source maximum concurrency. Set `maxReceiveCount` to at least 5.',
    },
  ],
  drill: {
    id: '20.2.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt:
      'An agent wrote `receipts-fn` and its queue. Traffic is about 20 messages/s, with bursts to 100 messages/s after marketing emails. The tax API usually takes 200 ms. Mark each defect that duplicates emails or loses messages. Some suspicious lines are correct.',
    artifact: {
      title: 'receipts-fn/handler.ts and infra/receipts.tf (agent output)',
      language: 'text',
      lines: [
        '// receipts-fn/handler.ts',
        "import type { SQSEvent } from 'aws-lambda';",
        "import { SESv2Client, SendEmailCommand } from '@aws-sdk/client-sesv2';",
        "import { getTax } from './tax-client'; // uses AbortSignal.timeout(2000)",
        "import { renderReceipt } from './render';",
        '',
        'const ses = new SESv2Client({});',
        '',
        'export async function handler(event: SQSEvent): Promise<void> {',
        '  for (const record of event.Records) {',
        '    const order = JSON.parse(record.body);',
        '    const tax = await getTax(order.currency, order.total);',
        '    await ses.send(new SendEmailCommand(renderReceipt(order, tax)));',
        '  }',
        '  // an error fails the invocation; SQS redrive moves bad messages to the DLQ',
        '}',
        '',
        '# infra/receipts.tf',
        'resource "aws_sqs_queue" "receipts_dlq" {',
        '  name                      = "receipts-dlq"',
        '  message_retention_seconds = 1209600',
        '}',
        '',
        'resource "aws_sqs_queue" "receipts" {',
        '  name                       = "receipts"',
        '  visibility_timeout_seconds = 60',
        '  redrive_policy = jsonencode({',
        '    deadLetterTargetArn = aws_sqs_queue.receipts_dlq.arn',
        '    maxReceiveCount     = 2',
        '  })',
        '}',
        '',
        'resource "aws_lambda_function" "receipts" {',
        '  function_name                  = "receipts-fn"',
        '  runtime                        = "nodejs24.x"',
        '  handler                        = "handler.handler"',
        '  memory_size                    = 512',
        '  timeout                        = 60',
        '  reserved_concurrent_executions = 5 # protect the tax API',
        '  role                           = aws_iam_role.receipts.arn',
        '  filename                       = "dist/receipts.zip"',
        '}',
        '',
        'resource "aws_lambda_event_source_mapping" "receipts" {',
        '  event_source_arn                   = aws_sqs_queue.receipts.arn',
        '  function_name                      = aws_lambda_function.receipts.arn',
        '  batch_size                         = 10',
        '  maximum_batching_window_in_seconds = 5',
        '}',
      ],
    },
    defects: [
      {
        lines: [10, 15, 44],
        title: 'One bad message retries the full batch',
        why: 'The loop throws on the first failed message, and the mapping has no `function_response_types`. The poller deletes nothing, so the messages before the bad one send their emails again on each receive.',
        fix: 'Catch errors per message, return `batchItemFailures` with each failed `messageId`, and set `function_response_types = ["ReportBatchItemFailures"]`. Make the email send idempotent by message id.',
      },
      {
        lines: [26, 38],
        title: 'Visibility timeout equal to the function timeout',
        why: 'Lambda accepts 60 = 60, but AWS asks for 6 × the function timeout plus the batching window. The poller holds a received batch while it waits for the window and while it retries throttled invokes. With only 60 s, the batch can become visible again during that time. A second invocation then sends the same emails, and the receive count rises.',
        fix: 'Set the visibility timeout to at least 6 × 60 + 5 = 365 s.',
      },
      {
        lines: [39, 29],
        title: 'Reserved concurrency 5 with maxReceiveCount 2 moves messages to the DLQ unrun',
        why: 'A burst of 100 messages/s needs about 20 concurrent invocations. Above 5, the poller is throttled, the batches return after the timeout, and after 2 receives they go to the DLQ with no error log.',
        fix: 'Remove the reserved concurrency and use `scaling_config { maximum_concurrency = 20 }` on the mapping. Set `maxReceiveCount` to at least 5 and alarm on DLQ depth.',
      },
    ],
    decoys: [
      {
        lines: [47, 48],
        why: 'A batch of 10 with a 5 s window is correct. The window adds at most 5 s of delay and decreases the invocation count.',
      },
      {
        lines: [4],
        why: 'A 2 s timeout on the tax call is correct. Ten calls take at most 20 s, inside the 60 s function timeout. Without it, a slow tax API holds the environment until the function timeout.',
      },
    ],
    explanation:
      'The defects interact. The full-batch retry and the short visibility timeout both duplicate emails. The throttled poller and the low receive count send good messages to the DLQ with no trace in the function logs.',
  },
  retrieval: [
    {
      id: '20.2.r1',
      type: 'drill',
      exercise: 'drill',
      proofs: ['e', 'a'],
      prompt:
        'Failure drill. At 14:20 the payments API reports 5% failed calls to `auth-fn`, a synchronous function. Nobody changed `auth-fn`. Find the cause and select the first mitigation.',
      steps: [
        {
          id: 's1',
          situation: [
            {
              kind: 'metric',
              chart: {
                title: 'ConcurrentExecutions per function (maximum per minute)',
                unit: 'count',
                x: ['14:10', '14:14', '14:18', '14:22', '14:26'],
                series: [
                  { label: 'auth-fn', points: [80, 82, 79, 76, 76] },
                  { label: 'thumbs-fn (S3 events)', points: [40, 45, 520, 820, 826] },
                  { label: 'other functions', points: [110, 105, 112, 100, 98] },
                ],
                threshold: { value: 1000, label: 'account limit' },
              },
            },
            {
              kind: 'metric',
              chart: {
                title: 'Duration p50, thumbs-fn',
                unit: 'ms',
                x: ['14:10', '14:14', '14:18', '14:22', '14:26'],
                series: [{ label: 'thumbs-fn', points: [900, 950, 14200, 29800, 30000] }],
              },
            },
          ],
          prompt: 'What is the cause of the `auth-fn` failures?',
          options: [
            {
              id: 'a',
              text: '`thumbs-fn` takes most of the shared account pool because its duration rose 30×, so `auth-fn` is throttled.',
              correct: true,
              why: 'The three series add up to about 1,000, the account limit. Only `thumbs-fn` grew, and its growth matches its duration.',
            },
            {
              id: 'b',
              text: '`auth-fn` has a code defect, because its concurrency dropped.',
              correct: false,
              why: 'Its concurrency dropped because throttled calls never run. Nobody changed it, and its rate did not change.',
            },
            {
              id: 'c',
              text: 'A traffic spike on `thumbs-fn` from more uploads.',
              correct: false,
              why: 'The duration rose from 0.9 s to 30 s. That alone multiplies concurrency by about 33. More uploads are not needed to explain it.',
            },
            {
              id: 'd',
              text: 'The Lambda service has a regional problem.',
              correct: false,
              why: 'A service problem would affect all functions. `thumbs-fn` scales up fine, and the total sits exactly at the account limit.',
            },
          ],
        },
        {
          id: 's2',
          situation: [
            {
              kind: 'artifact',
              artifact: {
                title: 'payments-api log, 14:23',
                language: 'log',
                lines: [
                  '{"level":"error","time":"2026-11-30T14:23:07.412Z","msg":"auth invoke failed","name":"TooManyRequestsException","message":"Rate Exceeded.","statusCode":429,"reason":"ConcurrentInvocationLimitExceeded"}',
                  '{"level":"error","time":"2026-11-30T14:23:07.977Z","msg":"auth invoke failed","name":"TooManyRequestsException","message":"Rate Exceeded.","statusCode":429,"reason":"ConcurrentInvocationLimitExceeded"}',
                ],
              },
            },
            { kind: 'p', text: '`thumbs-fn` resizes images and calls an image service that now times out after 30 s. `auth-fn` has no reserved concurrency.' },
          ],
          prompt: 'What do you do first?',
          options: [
            {
              id: 'a',
              text: 'Set reserved concurrency on `thumbs-fn` to 100. Its S3 events wait in the Lambda async queue and retry later.',
              correct: true,
              why: 'The cap frees about 700 slots within 30 s, as the running invocations end. Throttled async events stay in the internal queue for up to 6 hours, so thumbnails are late, not lost.',
            },
            {
              id: 'b',
              text: 'Request a higher account concurrency limit.',
              correct: false,
              why: 'A quota increase takes time, and `thumbs-fn` grows with the timeout, so it can take the new slots too.',
            },
            {
              id: 'c',
              text: 'Redeploy `auth-fn` to get fresh environments.',
              correct: false,
              why: 'This is the "restart refills the pool" mistake. New environments need the same shared slots, and a deploy adds cold starts.',
            },
            {
              id: 'd',
              text: 'Delete `thumbs-fn` until the image service recovers.',
              correct: false,
              why: 'Deleting the function loses its configuration, and S3 events that arrive in that time fail delivery. A cap stops the impact and keeps the events.',
            },
          ],
        },
        {
          id: 's3',
          situation: [
            {
              kind: 'p',
              text: 'At 14:31 `auth-fn` throttles are zero. `thumbs-fn` has 100 concurrent invocations and `Throttles` of 300 per minute. The image service is still slow.',
            },
          ],
          prompt: 'Which follow-up action prevents the next incident of this type?',
          options: [
            {
              id: 'a',
              text: 'Reserved concurrency for `auth-fn`, a cap and a 5 s call timeout for `thumbs-fn`, and an alarm on account `ConcurrentExecutions` above 80%.',
              correct: true,
              why: 'The critical function gets a guaranteed share, the non-critical one gets a cap, and the timeout limits how long a slow dependency holds environments.',
            },
            {
              id: 'b',
              text: 'Raise the `thumbs-fn` timeout to 60 s so its calls succeed.',
              correct: false,
              why: 'A longer timeout doubles the duration when the image service is slow, so it doubles the concurrency demand.',
            },
            {
              id: 'c',
              text: 'Move `auth-fn` to a larger memory size.',
              correct: false,
              why: 'Memory changes CPU and duration, not the share of the account pool. Throttles continue.',
            },
          ],
        },
      ],
      debrief: [
        'The account pool is shared. The function that grew was not the one that failed.',
        'Concurrency followed duration: a 30 s timeout on a slow dependency made one function 20 times larger.',
        'The first mitigation capped the cause, and the async queue held its events. Retrying the victim or restarting it did not help.',
        'Prevention: a guaranteed share for critical functions, caps for others, and short timeouts on dependencies.',
      ],
      explanation:
        'Find the function whose concurrency grew, check that its duration explains the growth, and cap it. A cap moves the excess to a queue that can wait.',
    },
    {
      id: '20.2.r2',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d', 'a'],
      prompt:
        'An API function gets 250 invocations/s. Its duration is 80 ms, and 60 ms of it is a database query. During a database incident, the query takes 1.2 s. Estimate the concurrency during the incident.',
      unit: 'concurrent invocations',
      answer: 305,
      tolerance: { kind: 'ratio', factor: 2 },
      steps: [
        'New duration: 80 ms − 60 ms + 1,200 ms = 1,220 ms = 1.22 s.',
        'Concurrency = rate × duration = 250 × 1.22 ≈ 305.',
        'Before the incident: 250 × 0.08 = 20. The incident multiplies it by about 15.',
      ],
      explanation:
        'Concurrency follows the duration of the slowest dependency. A function that needs 20 in normal operation can need 300 during a dependency incident. Size reserved concurrency and the account limit for that case.',
    },
    {
      id: '20.2.r3',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'An S3 upload event invokes a function asynchronously. The function is throttled for 2 hours because its reserved concurrency is full. The maximum event age is the default. What happens to the event?',
      options: [
        {
          id: 'a',
          text: 'Lambda keeps it in its internal queue and retries it with backoff. It runs when concurrency is free, within 6 hours.',
          correct: true,
          why: 'Throttles on asynchronous invocations are retried up to the maximum event age, which is 6 hours by default.',
        },
        {
          id: 'b',
          text: 'Lambda retries it 2 times and then drops it.',
          correct: false,
          why: 'The 2-retry rule applies to function errors. Throttles are retried until the maximum event age.',
        },
        {
          id: 'c',
          text: 'S3 retries the upload event for 24 hours.',
          correct: false,
          why: 'S3 hands the event to Lambda once. Lambda accepts it into its own queue, and then Lambda owns the retries.',
        },
        {
          id: 'd',
          text: 'The event is lost at once, because asynchronous calls do not wait.',
          correct: false,
          why: 'The internal queue exists so that throttles do not lose events. Events are lost only after the maximum event age with no destination.',
        },
      ],
      explanation:
        'Know who holds the event for each invocation type. Asynchronous events survive throttles for hours, and synchronous callers must retry on their own.',
    },
    {
      id: '20.2.r4',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c'],
      justify: true,
      prompt:
        'A queue consumer function must never use more than 50 concurrent invocations, because its downstream API allows only 50 parallel calls. Which control do you select?',
      options: [
        {
          id: 'a',
          text: 'Event source mapping `maximum_concurrency = 50`.',
          correct: true,
          why: 'The poller stops at 50 and leaves the other messages in the queue. Nothing is throttled, so receive counts do not rise.',
        },
        {
          id: 'b',
          text: 'Reserved concurrency of 50 on the function.',
          correct: false,
          why: 'The poller can still scale past 50 and gets throttled. The throttled batches return to the queue with a higher receive count and can reach the DLQ unrun.',
        },
        {
          id: 'c',
          text: 'A batch size of 1 and a long batching window.',
          correct: false,
          why: 'Batch settings change how many messages each invocation gets, not how many invocations run in parallel.',
        },
        {
          id: 'd',
          text: 'A semaphore in the handler code that counts parallel calls.',
          correct: false,
          why: 'Each environment runs one invocation and has its own memory. An in-process semaphore cannot see the other environments.',
        },
      ],
      explanation:
        'Put the cap where the work enters. The event source cap is backpressure: the queue holds the excess. Reserved concurrency throttles batches that the poller has already received.',
    },
    {
      id: '20.2.r5',
      type: 'defect',
      exercise: 'review',
      proofs: ['b'],
      prompt:
        'Review this agent-written SQS consumer. Each order has exactly one invoice. The mapping has `function_response_types = ["ReportBatchItemFailures"]`. The queue visibility timeout is 6 × the function timeout, and `maxReceiveCount` is 5. Mark each defect, or approve it if it is correct.',
      artifact: {
        title: 'invoices-fn/handler.ts (agent output)',
        language: 'ts',
        lines: [
          "import type { SQSEvent, SQSBatchResponse } from 'aws-lambda';",
          "import { db } from './db';",
          '',
          'export async function handler(event: SQSEvent): Promise<SQSBatchResponse> {',
          '  const batchItemFailures: { itemIdentifier: string }[] = [];',
          '  for (const record of event.Records) {',
          '    try {',
          '      const inv = JSON.parse(record.body);',
          '      await db.query(',
          "        'INSERT INTO invoices (order_id, total, source_message_id) VALUES ($1, $2, $3) ON CONFLICT (order_id) DO NOTHING',",
          '        [inv.orderId, inv.total, record.messageId],',
          '      );',
          '    } catch (err) {',
          "      console.error(JSON.stringify({ msg: 'invoice failed', messageId: record.messageId, err: String(err) }));",
          '      batchItemFailures.push({ itemIdentifier: record.messageId });',
          '    }',
          '  }',
          '  return { batchItemFailures };',
          '}',
        ],
      },
      defects: [],
      explanation:
        'Approve. The catch block does not hide errors: it logs each one and reports the message id, so only that message returns. The empty `batchItemFailures` list on line 18 means full success. The `ON CONFLICT (order_id) DO NOTHING` on line 10 makes a redelivery harmless. It also catches a duplicate that the producer sent with a new message id, because the key is the order, not the SQS message.',
    },
    {
      id: '20.2.r6',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d', 'b'],
      prompt:
        'A function on an SQS queue has a timeout of 120 s and a batching window of 10 s. What minimum visibility timeout, in seconds, does the AWS guidance give for the queue?',
      unit: 's',
      answer: 730,
      tolerance: { kind: 'abs', value: 5 },
      steps: ['Rule: at least 6 × the function timeout, plus the batching window.', '6 × 120 = 720 s.', '720 + 10 = 730 s.'],
      explanation:
        'The factor 6 covers retries of throttled invocations while the poller holds the batch. The batching window counts too, because the visibility clock starts at receive, before the invoke.',
    },
  ],
  checklist: [
    'The design gives concurrency as rate × duration, at the normal duration and at the slow-dependency duration.',
    'Critical synchronous functions have reserved concurrency, and queue consumers have event source maximum concurrency.',
    'Partial batch response is on, and the handler returns the `messageId` of each failed message.',
    'The visibility timeout is at least 6 × the function timeout plus the batching window, and `maxReceiveCount` is at least 5 with a DLQ alarm.',
    'Every downstream call has a timeout shorter than the function timeout.',
  ],
  glossary: [
    'execution-environment',
    'function-concurrency',
    'account-concurrency-limit',
    'unreserved-concurrency',
    'reserved-concurrency',
    'function-throttle',
    'function-scaling-rate',
    'synchronous-invocation',
    'asynchronous-invocation',
    'maximum-event-age',
    'on-failure-destination',
    'event-source-mapping',
    'batching-window',
    'partial-batch-response',
    'esm-maximum-concurrency',
  ],
};
