import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'retry-policy',
    term: 'Retry policy',
    definition:
      'The rules for a failed job. They state which errors retry, the attempt limit, the backoff with its cap, the total retry window, and the dead-job action.',
    aws: 'SQS redrive policy; Step Functions Retry field',
    gcp: 'Cloud Tasks RetryConfig',
    azure: 'Service Bus MaxDeliveryCount',
  },
  {
    id: 'attempt-limit',
    term: 'Attempt limit',
    definition:
      'The maximum number of times a job runs before the system stops it and marks it dead. It must be stored with the job or the queue, not in worker memory.',
    aws: 'SQS maxReceiveCount',
    gcp: 'Cloud Tasks maxAttempts',
    azure: 'Service Bus MaxDeliveryCount',
  },
  {
    id: 'retry-window',
    term: 'Retry window',
    definition:
      'The total time from the first attempt to the last attempt of a job. It is the sum of the backoff delays. It tells you how long an outage the job can survive.',
  },
  {
    id: 'permanent-error',
    term: 'Permanent error',
    definition:
      'An error that repeats on every attempt with the same input, such as a 400 validation error or a 404 for a deleted record. The job must fail at once, with no retry.',
  },
  {
    id: 'transient-error',
    term: 'Transient error',
    definition:
      'An error that can pass with time, such as a timeout, a 503, or a 429. The job retries it with backoff.',
  },
  {
    id: 'poison-job',
    term: 'Poison job',
    definition:
      'A job that fails on every attempt, for example because the code cannot parse its payload. With no attempt limit it uses worker time forever.',
  },
  {
    id: 'dead-job',
    term: 'Dead job',
    definition:
      'A job that reached its attempt limit or failed with a permanent error. It stays in a dead state or a dead-letter queue for an alert, a person, and a replay tool.',
  },
  {
    id: 'step-record',
    term: 'Step record',
    definition:
      'A row that a job writes before a side effect, with its idempotency key and a status such as `pending` or `done`. A retry reads it to decide what to do next.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd13-2-retry-timeline',
    title: 'Six attempts with exponential backoff',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'a1', kind: 'note', label: 'attempt 1', sub: 't = 0', col: 0, row: 0 },
      { id: 'a2', kind: 'note', label: 'attempt 2', sub: 't = 30 s', col: 1, row: 0 },
      { id: 'a3', kind: 'note', label: 'attempt 3', sub: 't = 90 s', col: 2, row: 0 },
      { id: 'a4', kind: 'note', label: 'attempt 4', sub: 't = 210 s', col: 3, row: 0 },
      { id: 'a5', kind: 'note', label: 'attempt 5', sub: 't = 450 s', col: 3, row: 1 },
      { id: 'a6', kind: 'note', label: 'attempt 6', sub: 't = 930 s', col: 2, row: 1 },
      { id: 'dead', kind: 'note', label: 'dead', sub: 'alert', col: 1, row: 1 },
    ],
    edges: [
      { id: 'w1', from: 'a1', to: 'a2', kind: 'link', label: 'wait 30 s' },
      { id: 'w2', from: 'a2', to: 'a3', kind: 'link', label: 'wait 60 s' },
      { id: 'w3', from: 'a3', to: 'a4', kind: 'link', label: 'wait 120 s' },
      { id: 'w4', from: 'a4', to: 'a5', kind: 'link', label: 'wait 240 s' },
      { id: 'w5', from: 'a5', to: 'a6', kind: 'link', label: 'wait 480 s' },
      { id: 'w6', from: 'a6', to: 'dead', kind: 'link', label: 'limit 6' },
    ],
    steps: [
      {
        caption: 'Attempt 1 gets a 503 from the provider. The error is transient, so the job waits 30 s.',
        active: ['a1', 'a2', 'w1'],
        failed: ['a1'],
      },
      {
        caption: 'Each wait doubles: 30 s, 60 s, 120 s. The provider gets fewer calls while it recovers.',
        active: ['a2', 'a3', 'a4', 'w2', 'w3'],
      },
      {
        caption: 'Real waits use jitter, such as a random value between 0 and the computed delay. Jitter spreads the retries of many jobs.',
        active: ['a4', 'a5', 'a6', 'w4', 'w5'],
      },
      {
        caption: 'Attempt 6 fails. The limit is 6, so the job goes to the dead state and an alert fires. The window was 930 s, about 15.5 min.',
        active: ['a6', 'dead', 'w6'],
        failed: ['a6'],
      },
    ],
  },
  {
    id: 'd13-2-poison-path',
    title: 'Where a poison job goes',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'q', kind: 'queue', label: 'payouts queue', col: 0, row: 0 },
      { id: 'w', kind: 'process', label: 'worker', col: 1, row: 0 },
      { id: 'chk', kind: 'note', label: 'attempts >= 6?', sub: 'or permanent?', col: 2, row: 0 },
      { id: 'dlq', kind: 'queue', label: 'dead-letter', sub: 'payouts-dlq', col: 2, row: 1 },
      { id: 'al', kind: 'service', label: 'alert', sub: 'runbook + replay', col: 3, row: 1 },
    ],
    edges: [
      { id: 'p1', from: 'q', to: 'w', kind: 'async', label: 'receive' },
      { id: 'p2', from: 'w', to: 'chk', kind: 'link', label: 'error' },
      { id: 'p3', from: 'chk', to: 'q', kind: 'async', label: 'no: backoff', labelSide: 'b' },
      { id: 'p4', from: 'chk', to: 'dlq', kind: 'async', label: 'yes' },
      { id: 'p5', from: 'dlq', to: 'al', kind: 'async', label: 'count > 0' },
    ],
  },
  {
    id: 'd13-2-repeat-effect',
    title: 'A retry repeats the side effect',
    cols: 2,
    rows: 2,
    nodes: [
      { id: 'w', kind: 'process', label: 'payout worker', sub: 'timeout 10 s', col: 0, row: 0 },
      { id: 'bank', kind: 'external', label: 'bank API', sub: 'takes 12 s', col: 1, row: 0 },
      { id: 'db', kind: 'datastore', label: 'PostgreSQL', sub: 'payouts', col: 0, row: 1 },
    ],
    edges: [
      { id: 'call', from: 'w', to: 'bank', kind: 'sync', label: 'POST payout' },
      { id: 'resp', from: 'bank', to: 'w', kind: 'reply', label: '201', labelSide: 'b' },
      { id: 'mark', from: 'w', to: 'db', kind: 'sync', label: 'mark paid' },
    ],
    steps: [
      {
        caption: 'Attempt 1 sends the payout with key `a1f3…`. The bank starts the transfer.',
        active: ['w', 'bank', 'call'],
        packet: 'call',
      },
      {
        caption: 'The worker timeout fires at 10 s. The bank finishes at 12 s, but the worker does not wait for the 201.',
        active: ['bank', 'w', 'resp'],
        failed: ['resp'],
      },
      {
        caption: 'The job sees a timeout and does not mark the payout paid. The outcome is unknown, not failed.',
        active: ['w', 'db', 'mark'],
        failed: ['mark'],
      },
      {
        caption: 'Attempt 2 creates a new random key `7c02…`. The bank sees a new request and pays a second time.',
        active: ['w', 'bank', 'call'],
        failed: ['bank'],
        packet: 'call',
      },
    ],
  },
  {
    id: 'd13-2-step-record',
    title: 'Step record with a stable key',
    cols: 3,
    rows: 1,
    nodes: [
      { id: 'db', kind: 'datastore', label: 'PostgreSQL', sub: 'job_steps', col: 0, row: 0 },
      { id: 'w', kind: 'process', label: 'payout worker', col: 1, row: 0 },
      { id: 'bank', kind: 'external', label: 'bank API', col: 2, row: 0 },
    ],
    edges: [
      { id: 'rec', from: 'w', to: 'db', kind: 'sync', label: 'step status' },
      { id: 'call', from: 'w', to: 'bank', kind: 'sync', label: 'same key' },
    ],
    steps: [
      {
        caption: 'Before the call, the worker inserts a step record: `job 981, step payout, key job:981:payout, status pending`.',
        active: ['w', 'db', 'rec'],
        packet: 'rec',
      },
      {
        caption: 'The worker calls the bank with `Idempotency-Key: job:981:payout`. The call times out.',
        active: ['w', 'bank', 'call'],
        failed: ['call'],
        packet: 'call',
      },
      {
        caption: 'The retry reads the step record: `pending`. It calls again with the same key. The bank returns the first result and does not pay again.',
        active: ['w', 'bank', 'db', 'call', 'rec'],
        packet: 'call',
      },
      {
        caption: 'The worker updates the step record to `done` with the bank reference. A later retry sees `done` and skips the call.',
        active: ['w', 'db', 'rec'],
        packet: 'rec',
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '13.2',
  title: 'Retries, attempt limits, and poison jobs',
  minutes: 23,
  objectives: [
    'Find a job retry policy with no attempt limit, or one that repeats a non-idempotent side effect.',
    'Fill in a retry policy: error classes, attempt limit, backoff with a cap, total retry window, and the dead-job action.',
    'Calculate the total retry window from the attempt limit and the backoff.',
  ],
  pretest: [
    {
      id: '13.2.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'An SQS queue has no redrive policy. One message makes the worker throw on every receive. The retention period is 14 days. What happens to the message?',
      options: [
        {
          id: 'a',
          text: 'It comes back after each visibility timeout for 14 days, then SQS deletes it with no alert.',
          correct: true,
          why: 'With no redrive policy, SQS has no attempt limit. The message returns until the retention period ends, and then it is gone with no record.',
        },
        {
          id: 'b',
          text: 'SQS moves it to a dead-letter queue after 10 receives.',
          correct: false,
          why: 'SQS has no default dead-letter queue. A redrive policy with `maxReceiveCount` must name one. The value 10 is the Azure Service Bus default.',
        },
        {
          id: 'c',
          text: 'SQS deletes it after the first failure.',
          correct: false,
          why: 'SQS does not know that the worker failed. It only sees that the worker did not delete the message before the visibility timeout ended.',
        },
        {
          id: 'd',
          text: 'The worker library stops it after 3 attempts by default.',
          correct: false,
          why: 'Defaults differ by library, and many have no limit. Never assume a limit that the config does not show.',
        },
      ],
      explanation:
        'An attempt limit exists only where the config sets it. Read the queue config and the library config before you approve a job.',
    },
    {
      id: '13.2.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A payout job calls the bank with a 10 s timeout. The bank completes the payout in 12 s. Each attempt sends a new random idempotency key. What happens?',
      options: [
        {
          id: 'a',
          text: 'The customer gets two payouts.',
          correct: true,
          why: 'Attempt 1 times out, but the bank pays. Attempt 2 has a new key, so the bank sees a new request and pays again.',
        },
        {
          id: 'b',
          text: 'The customer gets one payout, because the idempotency key prevents duplicates.',
          correct: false,
          why: 'A key protects only when every attempt sends the same key. A new key per attempt makes each attempt a new request.',
        },
        {
          id: 'c',
          text: 'The customer gets no payout, because the first call timed out.',
          correct: false,
          why: 'A client timeout does not cancel the work on the bank side. The outcome is unknown, and here the bank finished.',
        },
      ],
      explanation:
        'A timeout is an unknown outcome. Every retry repeats the side effect unless the key is the same on every attempt.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'A payout job calls the bank API with a 10 s client timeout. During a bank slowdown, the bank completes payouts in about 12 s. The job sees a timeout and retries, and each attempt uses a new idempotency key.',
    },
    {
      kind: 'p',
      text: 'In one day, 312 customers get two or three payouts. The loss is 48,000 USD, and recovery needs manual work with the bank. You must review the job and its queue config, and write the retry policy that prevents a repeat.',
    },
  ],
  segments: [
    {
      id: '13.2.s1',
      heading: 'The parts of a retry policy',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:retry-policy|retry policy}} states which errors retry, the {{term:attempt-limit|attempt limit}}, the backoff, and the total {{term:retry-window|retry window}}. Use {{term:exponential-backoff|exponential backoff}} with {{term:retry-jitter|jitter}} and a cap on each delay.',
        },
        {
          kind: 'p',
          text: 'A {{term:permanent-error|permanent error}} fails at once: 400, 404, or a validation error. A {{term:transient-error|transient error}} retries: 429, 503, or a timeout. The error contract of the called API tells you which is which.',
        },
        { kind: 'diagram', diagramId: 'd13-2-retry-timeline', caption: 'Step through six attempts with base 30 s and factor 2.' },
        {
          kind: 'table',
          head: ['System', 'Default attempt limit', 'Review note'],
          rows: [
            ['Amazon SQS', 'None until a {{term:redrive-policy|redrive policy}} sets `maxReceiveCount`', 'Without it, a message returns until retention ends (default 4 days, max 14).'],
            ['GCP Cloud Tasks', '`maxAttempts`, where `-1` means unlimited', 'Check the queue config, not only the code.'],
            ['Azure Service Bus', '`MaxDeliveryCount` = 10', 'Then the message goes to the dead-letter subqueue.'],
            ['BullMQ', '`attempts` = 1', 'No retry at all unless the code sets `attempts` and `backoff`.'],
            ['graphile-worker', '25 attempts', 'Exponential delay, capped at about 6 h per wait. Days can pass before the job is dead.'],
            ['Temporal activity', 'Unlimited', 'Set `maximumAttempts` or a schedule-to-close timeout.'],
          ],
        },
      ],
    },
    {
      id: '13.2.s2',
      heading: 'Poison jobs',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:poison-job|poison job}} fails on every attempt, for example a payload that the code cannot parse. With no limit, it uses worker slots forever. In a strict-order queue, such as an SQS FIFO message group, it also blocks every job behind it.',
        },
        {
          kind: 'p',
          text: 'After the limit, the job becomes a {{term:dead-job|dead job}}. Move it to a dead state or a {{term:dead-letter-queue|dead-letter queue}} (lesson 12.6), and alert on the count. Keep a replay tool, so a person can run it again after the fix.',
        },
        { kind: 'diagram', diagramId: 'd13-2-poison-path', caption: 'A job retries with backoff until the limit, then goes to the dead-letter queue.' },
        {
          kind: 'ask',
          question: 'Why must the attempt count live in the queue or the job row, and not in worker memory?',
          answer:
            'A crash or a deploy clears worker memory, so the count starts at 0 again. Another worker can also receive the same job with its own count. The limit then never triggers.',
        },
      ],
    },
    {
      id: '13.2.s3',
      heading: 'A retry repeats side effects',
      blocks: [
        {
          kind: 'p',
          text: 'Jobs run at least once. A job runs again after a crash, a timeout, or a partial success. Every side effect before the failure point runs again.',
        },
        {
          kind: 'p',
          text: 'A timeout is an {{term:unknown-outcome|unknown outcome}}. The remote side can have finished the work. A retry that treats the timeout as "not done" repeats the work.',
        },
        { kind: 'diagram', diagramId: 'd13-2-repeat-effect', caption: 'Step through the double payout.' },
        {
          kind: 'notice',
          level: 'warning',
          text: 'Retries also repeat logs. A catch block can log the full payload or the full record on each attempt. Then it copies personal and financial data into the log store many times.',
        },
      ],
    },
    {
      id: '13.2.s4',
      heading: 'Make the side effect safe',
      blocks: [
        {
          kind: 'p',
          text: 'Derive the {{term:idempotency-key|idempotency key}} from the job id and the step name, such as `job:981:payout`. Then every attempt sends the same key. A new random key per attempt gives no protection.',
        },
        {
          kind: 'p',
          text: 'Write a {{term:step-record|step record}} before the call, with the key and the status `pending`. Then call, then record the result. For a provider with no key support, the retry asks the provider for the status first, as an {{term:intent-record|intent record}} design does.',
        },
        { kind: 'diagram', diagramId: 'd13-2-step-record', caption: 'The step record and the stable key make a retry safe.' },
        {
          kind: 'p',
          text: 'Retry at one layer only. Suppose that the job, the HTTP client, and the SDK each make up to 3 attempts. Then one failing job makes 3 × 3 × 3 = 27 calls. Lesson 18.3 covers retry budgets.',
        },
        {
          kind: 'ask',
          question: 'The provider keeps idempotency keys for 24 hours. The retry window is 3 days. What can go wrong?',
          answer:
            'A retry after 24 hours sends a key that the provider forgot. The provider runs the payout again. Keep the retry window shorter than the key lifetime, or check the status before each late retry.',
        },
      ],
    },
  ],
  worked: {
    title: 'Write the retry policy for send-invoice-email',
    problem: [
      {
        kind: 'p',
        text: 'The `send-invoice-email` job calls an email provider. The provider returns 429, 503, timeouts, and 400 for an invalid address. Fill in the retry policy.',
      },
    ],
    steps: [
      { text: 'Classify the errors. 400 is permanent and fails at once. 429, 503, and timeouts are transient and retry.', fade: 1 },
      { text: 'Set the attempt limit: 8 attempts in the queue config, not in worker memory.', fade: 0 },
      { text: 'Set the backoff: base 30 s, factor 2, cap 1 h, full jitter. For 429, wait at least the `Retry-After` value.', fade: 0 },
      {
        text: 'Calculate the window: 30 + 60 + 120 + 240 + 480 + 960 + 1,920 = 3,810 s, about 64 min. Full jitter gives about half that on average.',
        fade: 1,
      },
      { text: 'Set the idempotency key: `job:{id}:email`. The same key goes with every attempt.', fade: 0 },
      {
        text: 'Set the dead-job action: move to the dead state. Alert when more than 10 jobs die in 15 min, and link the runbook and the replay tool.',
        fade: 2,
      },
    ],
    result:
      'The policy fails bad addresses at once and survives a provider outage of about one hour. It never sends two emails for one job, and it tells a person when jobs die.',
  },
  failureModes: [
    {
      title: 'No attempt limit',
      symptom: 'Healthy jobs wait longer each hour. Worker CPU is high, but the success rate is flat.',
      signals:
        'Logs show one job id with `attempt=4212`. About 40% of worker time goes to jobs that fail. The oldest-job age rises for healthy job types.',
      fix: 'Set an attempt limit in the queue or the job table, add a dead state, and alert on the dead-job count.',
    },
    {
      title: 'A new key per attempt',
      symptom: 'Customers report two payouts or two charges for one job.',
      signals:
        'The provider log shows two payouts for one job id with two different idempotency keys, less than one timeout apart.',
      fix: 'Derive the key from the job id and the step. Check the step record or the provider status before a retry.',
    },
    {
      title: 'Retries at several layers',
      symptom: 'A provider slowdown becomes a provider outage, and the provider throttles the account.',
      signals:
        'One failing job makes 27 provider calls: 3 job attempts × 3 HTTP client attempts × 3 SDK attempts. Call volume is many times the job rate.',
      fix: 'Retry at one layer only, usually the job. Turn off retries in the HTTP client and the SDK for that call.',
    },
  ],
  drill: {
    id: '13.2.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt:
      'An agent wrote the payout worker and its SQS queue settings after the double-payout incident. The bank supports idempotency keys for 7 days. Mark every line with a defect.',
    artifact: {
      title: 'payouts/worker.ts and infra/queues/payouts.json (agent output)',
      language: 'ts',
      lines: [
        '// payouts/worker.ts',
        "import { randomUUID } from 'node:crypto';",
        "import type { Message } from '@aws-sdk/client-sqs';",
        "import { bank } from './bank-client';",
        "import { db } from '../db';",
        "import { logger } from '../logger';",
        "import { deleteMessage, changeVisibility } from './sqs';",
        '',
        'const MAX_ATTEMPTS = 6;',
        'const attempts = new Map<string, number>();',
        '',
        'export async function handlePayout(msg: Message): Promise<void> {',
        '  const job = JSON.parse(msg.Body!) as { id: string; payoutId: string; version: 1 };',
        '  const n = (attempts.get(job.id) ?? 0) + 1;',
        '  attempts.set(job.id, n);',
        '  if (n > MAX_ATTEMPTS) {',
        "    logger.warn({ jobId: job.id }, 'payout: attempt limit reached');",
        '    await deleteMessage(msg);',
        '    return;',
        '  }',
        '  const payout = await db.one(',
        "    'SELECT id, amount_minor, currency, iban, account_holder FROM payouts WHERE id = $1',",
        '    [job.payoutId],',
        '  );',
        '  try {',
        '    const res = await bank.createPayout(',
        '      { amountMinor: payout.amount_minor, currency: payout.currency, iban: payout.iban },',
        '      { idempotencyKey: randomUUID(), timeoutMs: 10_000, maxRetries: 0 },',
        '    );',
        "    await db.query(\"UPDATE payouts SET status = 'paid', bank_ref = $1 WHERE id = $2\", [res.id, payout.id]);",
        '    await deleteMessage(msg);',
        '    attempts.delete(job.id);',
        '  } catch (err) {',
        "    logger.error({ err, jobId: job.id, attempt: n, payout }, 'payout failed');",
        '    const delay = Math.min(600, 30 * 2 ** (n - 1));',
        '    await changeVisibility(msg, Math.floor(Math.random() * delay));',
        '    throw err;',
        '  }',
        '}',
        '',
        '// infra/queues/payouts.json (SQS queue attributes)',
        '{',
        '  "QueueName": "payouts",',
        '  "VisibilityTimeout": "60",',
        '  "MessageRetentionPeriod": "1209600",',
        '  "ReceiveMessageWaitTimeSeconds": "20"',
        '}',
      ],
    },
    defects: [
      {
        lines: [10, 14, 18, 42, 43, 44, 45, 46, 47],
        title: 'The attempt limit lives in worker memory, and the queue has no redrive policy',
        why: 'The `Map` starts empty after each crash or deploy, and each worker has its own count. The queue attributes have no `RedrivePolicy`, so SQS returns the message for 14 days. When one worker does reach its local limit, it deletes the payout job with only a warning.',
        fix: 'Read `ApproximateReceiveCount` from the message. Add a `RedrivePolicy` with a dead-letter queue and `maxReceiveCount: 6`, and alert on the dead-letter queue depth.',
      },
      {
        lines: [28],
        title: 'A new idempotency key on every attempt',
        why: '`randomUUID()` runs on each attempt, so a retry after a timeout is a new payout for the bank. This is the cause of the incident, and the change keeps it.',
        fix: 'Use a key derived from the payout, such as `payout:${payout.id}`, so every attempt sends the same key.',
      },
      {
        lines: [34],
        title: 'Bank details in the error log on every attempt',
        why: 'The log record includes the full `payout` row, with the IBAN and the account holder name. Each failed attempt writes another copy to the log store, which has wider access and longer retention than the payouts table.',
        fix: 'Log the job id, the payout id, the attempt, and the error class only.',
      },
    ],
    decoys: [
      {
        lines: [35, 36],
        why: 'Exponential backoff with full jitter and a 10-minute cap is correct. It sets the visibility timeout of this message to a random delay.',
      },
      {
        lines: [27],
        why: 'The bank client call itself is correct: the payout fields come from the current row, not from a stale payload copy.',
      },
    ],
    explanation:
      'The worker looks careful: a limit constant, backoff with jitter, and a key. But the limit resets on every crash, the queue never stops the job, and the key changes on every attempt. The log line copies bank details each time. Check where each safety value is stored, not only that it exists.',
  },
  retrieval: [
    {
      id: '13.2.r1',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d', 'a'],
      prompt:
        'A job has an attempt limit of 8. The backoff has base 30 s, factor 2, a cap of 10 min per delay, and no jitter. How many minutes pass from attempt 1 to attempt 8?',
      unit: 'min',
      answer: 35.5,
      tolerance: { kind: 'abs', value: 1 },
      steps: [
        'Eight attempts have seven delays between them.',
        'Delays: 30, 60, 120, 240, 480 s. The next values, 960 and 1,920 s, are above the cap, so they are 600 s each.',
        'Sum: 30 + 60 + 120 + 240 + 480 + 600 + 600 = 2,130 s = 35.5 min.',
      ],
      explanation:
        'The cap limits each delay, so the window grows linearly after the cap. Compare the window with the longest outage the job must survive.',
    },
    {
      id: '13.2.r2',
      type: 'written',
      exercise: 'spec',
      proofs: ['c'],
      prompt:
        'Fill in the retry policy for a `sync-contact-to-crm` job. The CRM returns 400 for invalid fields, 404 for deleted contacts, 429 with `Retry-After`, 503, and timeouts. CRM outages last up to 2 hours. Write 4 to 6 lines.',
      modelAnswer: [
        'Permanent: 400 and 404 fail at once and go to the dead state with the error body. No retry.',
        'Transient: 429, 503, and timeouts retry. For 429, wait at least `Retry-After`.',
        'Backoff: base 30 s, factor 2, cap 30 min, full jitter. Attempt limit 16, stored in the queue or the job row.',
        'Window: 1,890 s for the first 6 delays plus 9 × 1,800 s = 18,090 s, about 5 h. Full jitter halves it on average, to about 2.5 h, which still covers a 2-hour outage.',
        'Key: `job:{id}:crm-sync` on every attempt. Only the job retries; the HTTP client and the SDK do not.',
        'Dead job: alert when more than 20 jobs die in 15 min, with the runbook and the replay command.',
      ],
      rubric: [
        { id: 'a', text: 'Separates permanent errors (400, 404) from transient errors (429, 503, timeout).' },
        { id: 'b', text: 'Sets an attempt limit that is stored outside worker memory.' },
        { id: 'c', text: 'Sets exponential backoff with a cap and jitter, and a window that still covers a 2-hour outage after jitter.' },
        { id: 'd', text: 'Uses an idempotency key that is the same on every attempt.' },
        { id: 'e', text: 'States the dead-job action: a dead state, an alert with a threshold, and a replay path.' },
        { id: 'f', text: 'Allows retries at one layer only.' },
      ],
      passCount: 4,
      explanation:
        'A retry policy is complete when a reviewer can answer five questions. What retries, how often, and for how long? Which key does it use? Who learns when it stops?',
    },
    {
      id: '13.2.r3',
      type: 'order',
      exercise: 'order',
      proofs: ['c', 'b'],
      prompt: 'Put the steps of a safe payout attempt in order.',
      items: [
        { id: 'a', text: 'Read the step record for `job:981:payout`. If it is `done`, stop.' },
        { id: 'b', text: 'If no record exists, insert it with the status `pending` and commit.' },
        { id: 'c', text: 'Call the bank with `Idempotency-Key: job:981:payout` and a timeout.' },
        { id: 'd', text: 'On success, update the step record to `done` with the bank reference.' },
        { id: 'e', text: 'Acknowledge the job, for example delete the queue message, only after the step record is `done`.' },
      ],
      explanation:
        'The step record commits before the call, so a crash at any point leaves a record. The job is acknowledged last, so a crash before the end makes the job run again. The step record and the same key make that repeat safe.',
    },
    {
      id: '13.2.r4',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'A job makes up to 3 attempts. In each job attempt, its HTTP client makes up to 3 attempts. In each HTTP client attempt, the vendor SDK makes up to 3 attempts. The provider is down. How many provider calls does one job make?',
      options: [
        {
          id: 'a',
          text: '27',
          correct: true,
          why: 'Each layer multiplies the layer below: 3 × 3 × 3 = 27 calls for one job.',
        },
        {
          id: 'b',
          text: '9',
          correct: false,
          why: 'This counts only two layers. The SDK makes its attempts inside every HTTP client attempt.',
        },
        {
          id: 'c',
          text: '3',
          correct: false,
          why: 'This counts only the job layer. Lower layers retry before the job sees the error.',
        },
        {
          id: 'd',
          text: '7',
          correct: false,
          why: 'Retries at nested layers multiply. They do not add.',
        },
      ],
      explanation:
        'Nested retries multiply the load on a provider that is already failing. Retry at one layer and set the other layers to 0 retries.',
    },
    {
      id: '13.2.r5',
      type: 'match',
      exercise: 'recall',
      proofs: ['c'],
      prompt: 'Match each job error to the correct action.',
      pairs: [
        { id: 'a', left: '400 validation error from the provider', right: 'Fail at once and mark the job dead' },
        { id: 'b', left: '429 with `Retry-After: 120`', right: 'Retry after at least 120 s' },
        { id: 'c', left: '503 from the provider', right: 'Retry with exponential backoff and jitter' },
        { id: 'd', left: 'Timeout on a payout call', right: 'Retry with the same idempotency key, or check the status first' },
      ],
      explanation:
        'Permanent errors never pass with time. Transient errors do. A timeout on a side effect is an unknown outcome, so the retry must be safe to repeat.',
    },
  ],
  checklist: [
    'Does each job type have an attempt limit outside worker memory, and a dead state with an alert?',
    'Do permanent errors fail at once, with no retry?',
    'Is the idempotency key the same for every attempt of one job and step, and does it live longer than the retry window?',
    'Does only one layer retry?',
    'Do error logs leave out personal and financial data from the payload and the records?',
  ],
  glossary: [
    'retry-policy',
    'attempt-limit',
    'retry-window',
    'permanent-error',
    'transient-error',
    'poison-job',
    'dead-job',
    'step-record',
  ],
};
