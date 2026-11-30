import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'retry-allow-list',
    term: 'Retry allow-list',
    definition:
      'A retry condition that names the errors that may be retried and rejects all others. A new or unknown error is then not retried by default.',
  },
  {
    id: 'retry-budget',
    term: 'Retry budget',
    definition:
      'A limit on retries as a share of requests in a time window, for example 10% plus a small minimum per second. First attempts always continue.',
  },
  {
    id: 'retry-throttling',
    term: 'Retry throttling (gRPC)',
    definition:
      'A gRPC client token bucket. Each failure removes 1 token and each success adds `tokenRatio`. Retries stop while the tokens are at or below half of `maxTokens`.',
  },
  {
    id: 'retry-quota',
    term: 'Retry quota (AWS SDK)',
    definition:
      'The token bucket of the AWS SDK `standard` retry mode. It starts with 500 tokens. A retry costs 5, a retry after a timeout costs 10, and successes return tokens.',
    aws: 'SDK standard retry mode',
    gcp: 'No direct equivalent in Cloud Client Libraries',
    azure: 'No direct equivalent in the Azure SDK',
  },
  {
    id: 'retry-pushback',
    term: 'Retry pushback',
    definition:
      'A server signal that tells the client when to retry, or not to retry: `Retry-After` on 429 and 503, or the gRPC `grpc-retry-pushback-ms` trailer. A negative pushback means "do not retry".',
  },
  {
    id: 'adaptive-retry-mode',
    term: 'Adaptive retry mode',
    definition:
      'An AWS SDK retry mode that adds a client-side rate limiter. After throttling errors, it slows all requests of that client object, first attempts included.',
    aws: 'retryMode: "adaptive" in the SDK client config',
  },
  {
    id: 'transaction-level-retry',
    term: 'Transaction-level retry',
    definition:
      'A retry of a whole database transaction after a serialization failure (`40001`) or a deadlock (`40P01`). Retrying only the failed statement does not work, because the transaction is already aborted.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd18-4-retry-budget',
    title: 'A retry budget stops retries, not first attempts',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'cl', kind: 'service', label: 'payments client', sub: '800 req/s', col: 0, row: 0 },
      { id: 'q', kind: 'note', label: 'retry quota', sub: 'starts at 500', col: 0, row: 1 },
      { id: 'pv', kind: 'external', label: 'card provider', col: 2, row: 0 },
    ],
    edges: [
      { id: 'f', from: 'cl', to: 'pv', kind: 'sync', label: 'first attempt' },
      { id: 'r', from: 'cl', to: 'pv', kind: 'sync', label: 'retry', labelSide: 'b' },
      { id: 'x', from: 'pv', to: 'cl', kind: 'reply', label: '503' },
    ],
    steps: [
      {
        caption: 'Normal state: first attempts succeed, and the quota stays full at 500 tokens.',
        active: ['cl', 'pv', 'f', 'q'],
        packet: 'f',
      },
      {
        caption: 'The provider starts to fail. Each retry takes 5 tokens, or 10 after a timeout. The quota falls fast.',
        active: ['cl', 'pv', 'r', 'x', 'q'],
        packet: 'r',
      },
      {
        caption: 'The quota reaches 0. The client stops all retries until successes return tokens.',
        active: ['q', 'cl'],
        failed: ['r'],
      },
      {
        caption: 'First attempts continue, so the provider gets about its normal load. Without the quota, it would get up to 3 times that load.',
        active: ['cl', 'pv', 'f'],
        failed: ['r'],
        packet: 'f',
      },
    ],
  },
  {
    id: 'd18-4-pushback',
    title: 'Server signals for retry timing',
    cols: 3,
    rows: 1,
    nodes: [
      { id: 'cl', kind: 'client', label: 'payments client', sub: '1.2 s remaining', col: 0, row: 0 },
      { id: 'sv', kind: 'service', label: 'provider API', col: 2, row: 0 },
    ],
    edges: [
      { id: 'rq', from: 'cl', to: 'sv', kind: 'sync', label: 'POST /charges' },
      { id: 'ra', from: 'sv', to: 'cl', kind: 'reply', label: '503 RA: 2', labelSide: 'b' },
      { id: 'pb', from: 'sv', to: 'cl', kind: 'reply', label: 'pushback -1' },
    ],
    steps: [
      {
        caption: 'The client sends the request with 1.2 s left in its deadline.',
        active: ['cl', 'sv', 'rq'],
        packet: 'rq',
      },
      {
        caption: 'The server replies 503 with `Retry-After: 2`. The wait is longer than the 1.2 s that remain, so the client fails now instead of waiting.',
        active: ['sv', 'cl', 'ra'],
        packet: 'ra',
      },
      {
        caption: 'A gRPC server can send `grpc-retry-pushback-ms` with a negative value. The client then does not retry at all.',
        active: ['sv', 'cl', 'pb'],
        packet: 'pb',
      },
    ],
  },
  {
    id: 'd18-4-adaptive-mode',
    title: 'Adaptive mode limits per client object',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'c1', kind: 'process', label: 'one client', sub: 'adaptive', col: 0, row: 0 },
      { id: 'ta', kind: 'datastore', label: 'table A', sub: 'throttled', col: 1, row: 0 },
      { id: 'tb', kind: 'datastore', label: 'table B', sub: 'healthy', col: 1, row: 1 },
      { id: 'c2', kind: 'process', label: 'client A', sub: 'adaptive', col: 2, row: 0 },
      { id: 'c3', kind: 'process', label: 'client B', sub: 'adaptive', col: 2, row: 1 },
      { id: 'ta2', kind: 'datastore', label: 'table A', sub: 'throttled', col: 3, row: 0 },
      { id: 'tb2', kind: 'datastore', label: 'table B', sub: 'healthy', col: 3, row: 1 },
    ],
    edges: [
      { id: 'e1', from: 'c1', to: 'ta', kind: 'sync', label: 'slowed' },
      { id: 'e2', from: 'c1', to: 'tb', kind: 'sync', label: 'slowed too' },
      { id: 'e3', from: 'c2', to: 'ta2', kind: 'sync', label: 'slowed' },
      { id: 'e4', from: 'c3', to: 'tb2', kind: 'sync', label: 'full rate' },
    ],
    groups: [
      { id: 'g1', label: 'shared limiter', col: 0, row: 0, w: 2, h: 2 },
      { id: 'g2', label: 'limiter per table', col: 2, row: 0, w: 2, h: 2 },
    ],
    steps: [
      {
        caption: 'Table A throttles. The adaptive limiter of the client that calls it lowers its send rate.',
        active: ['c1', 'ta', 'e1'],
        failed: ['ta'],
        packet: 'e1',
      },
      {
        caption: 'The limiter belongs to the client object, not to the table. Calls to the healthy table B slow down too.',
        active: ['c1', 'tb', 'e2', 'g1'],
        failed: ['e2'],
        packet: 'e2',
      },
      {
        caption: 'With one client object per table, the throttle on table A slows only the calls to table A.',
        active: ['c2', 'c3', 'ta2', 'tb2', 'e3', 'e4', 'g2'],
        packet: 'e4',
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '18.4',
  title: 'Retry budgets and retryable errors',
  minutes: 25,
  objectives: [
    'Classify errors as retryable or not, and set a retry budget for a client.',
    'Fill in the retry section of a client spec: attempts, budget, and the `Retry-After` rule.',
    'Select a fixed attempt limit or a retry budget for two clients, and give the trade-off.',
  ],
  pretest: [
    {
      id: '18.4.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A client retries every non-2xx response 3 times. The provider returns `401 Unauthorized` because the API key has expired. What happens?',
      options: [
        {
          id: 'a',
          text: 'The client sends each request 3 times and gets 401 each time. The provider gets 3 times the load and the result does not change.',
          correct: true,
          why: 'An expired key fails the same way on every attempt. A 401 is not a transient error, so retries only add load.',
        },
        {
          id: 'b',
          text: 'The second attempt succeeds, because the key refreshes between attempts.',
          correct: false,
          why: 'Nothing in a plain retry refreshes the credential. The same header goes out again.',
        },
        {
          id: 'c',
          text: 'The provider blocks the client at once.',
          correct: false,
          why: 'Possibly later, but that is a side effect. The direct result is three failed calls per request.',
        },
        {
          id: 'd',
          text: 'Nothing changes, because 4xx errors are never retried by HTTP clients.',
          correct: false,
          why: 'The retry condition in this client is "any non-2xx", so it does retry 4xx. Many agent-written wrappers do this.',
        },
      ],
      explanation: 'Retry only errors that can pass with time. A deny-list of a few codes lets new and permanent errors through.',
    },
    {
      id: '18.4.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A client sends 800 requests per second with up to 3 attempts. The provider returns errors for 100% of calls for 6 minutes. How many requests per second reach the provider?',
      options: [
        {
          id: 'a',
          text: 'About 2,400.',
          correct: true,
          why: 'Every request fails, so every request uses all 3 attempts: 800 × 3 = 2,400.',
        },
        {
          id: 'b',
          text: 'About 800, because backoff spreads the retries.',
          correct: false,
          why: 'Backoff delays the attempts, but they all happen. In a steady outage the rate settles at 3 times the input.',
        },
        {
          id: 'c',
          text: 'About 1,600.',
          correct: false,
          why: 'This counts only the 2 retries and forgets the first attempt.',
        },
        {
          id: 'd',
          text: 'About 0, because the client stops after the first error.',
          correct: false,
          why: 'A fixed attempt limit does not stop the client. Only a budget or a circuit breaker does that.',
        },
      ],
      explanation: 'A fixed attempt limit multiplies the load by up to k exactly when the provider is weakest. A retry budget caps that growth.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'A payments client calls a card provider at 800 requests per second. It makes 3 attempts on any non-2xx response or timeout. The provider has a 6-minute partial outage with a 40% error rate.',
    },
    {
      kind: 'p',
      text: 'The client sends about 1,250 requests per second, and 2,400 when the error rate reaches 100%. The provider logs show retries of `400 invalid_card` and `401`. Two customers get a double charge from a retried timeout with no idempotency key.',
    },
  ],
  segments: [
    {
      id: '18.4.s1',
      heading: 'Error classes',
      blocks: [
        {
          kind: 'p',
          text: 'Use a {{term:retry-allow-list}}: name the errors that may be retried, and reject all others. Each error falls into one of three classes.',
        },
        {
          kind: 'table',
          head: ['Error', 'Class', 'Client action'],
          rows: [
            ['Connection refused, DNS failure (request not sent)', 'Retryable', 'Retry with backoff'],
            ['503, 429 with `Retry-After` (06.3), gRPC `UNAVAILABLE`', 'Retryable', 'Retry after the server delay'],
            ['DynamoDB `ProvisionedThroughputExceededException`, `ThrottlingException`', 'Retryable', 'Retry with backoff in the SDK'],
            ['PostgreSQL `40001`, `40P01`', 'Retryable for the whole transaction', 'Roll back, then rerun the transaction'],
            ['Timeout or reset after the send, 502, 504, gRPC `DEADLINE_EXCEEDED`', '{{term:unknown-outcome|Unknown outcome}}', 'Retry only an idempotent call or with an idempotency key, inside the deadline'],
            ['400, 403, 404, 409, 422, gRPC `INVALID_ARGUMENT`, PostgreSQL `23505`', 'Not retryable ({{term:permanent-error}})', 'Fail at once'],
            ['401', 'Not retryable as is', 'Refresh the credential once, then fail'],
          ],
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'A retry after an unknown outcome without an idempotency key can charge a customer twice. Send the same `Idempotency-Key` (06.5) with every attempt of one charge.',
        },
      ],
    },
    {
      id: '18.4.s2',
      heading: 'Fixed attempts and retry budgets',
      blocks: [
        {
          kind: 'p',
          text: 'A fixed limit of k attempts multiplies load by up to k during an outage. A {{term:retry-budget}} limits retries to a share of requests in a time window, such as 10% plus a small minimum. First attempts always continue.',
        },
        { kind: 'diagram', diagramId: 'd18-4-retry-budget', caption: 'Step through a retry quota that empties during an outage.' },
        {
          kind: 'table',
          head: ['Implementation', 'Rule'],
          rows: [
            ['Finagle `RetryBudget` (default)', '20% of requests, minimum 10 retries per second, 10 s window'],
            ['gRPC {{term:retry-throttling}}', 'Failure −1 token, success +`tokenRatio`; retries stop at half of `maxTokens`'],
            ['AWS SDK {{term:retry-quota}} (`standard` mode)', '500 tokens; retry costs 5, retry after timeout costs 10; success returns tokens'],
          ],
        },
        {
          kind: 'ask',
          question: 'Why does a budget need a minimum, such as 5 retries per second?',
          answer:
            'At low traffic, 10% of a few requests is less than one retry. Without a minimum, a client that sends 2 requests per second could never retry a single transient error.',
        },
      ],
    },
    {
      id: '18.4.s3',
      heading: 'Server signals',
      blocks: [
        {
          kind: 'p',
          text: 'The server can tell the client when to retry. This is {{term:retry-pushback}}: `Retry-After` on 429 and 503, or the gRPC `grpc-retry-pushback-ms` trailer. A server that already retried inside returns an error that tells callers not to retry.',
        },
        { kind: 'diagram', diagramId: 'd18-4-pushback', caption: 'Obey the server delay, but only inside the remaining deadline.' },
        {
          kind: 'p',
          text: 'Cap `Retry-After` by the remaining deadline. If the wait is longer than the time left, fail now. A client that sleeps past its deadline holds a slot for a request that nobody waits for.',
        },
      ],
    },
    {
      id: '18.4.s4',
      heading: 'Adaptive client rate limiting',
      blocks: [
        {
          kind: 'p',
          text: 'The AWS SDK {{term:adaptive-retry-mode}} adds a client-side token bucket. After throttling errors, it slows all requests of that client, first attempts included. The limiter belongs to one client object.',
        },
        { kind: 'diagram', diagramId: 'd18-4-adaptive-mode', caption: 'A shared client object spreads one throttle to every table that it calls.' },
        {
          kind: 'notice',
          level: 'caution',
          text: 'Use adaptive mode for a client that calls one resource, such as a batch loader for one table. If one client object serves several tables, give each table its own client.',
        },
      ],
    },
  ],
  worked: {
    title: 'Set the retry policy of the payments client',
    problem: [
      {
        kind: 'p',
        text: 'The payments client sends 800 requests per second. The deadline for a charge is 3 s. The provider p99 is 600 ms. Write the retry policy.',
      },
    ],
    steps: [
      {
        text: 'Classify the provider errors. Retryable: connect failure, 429, 503. Unknown outcome: timeout after the send, 502, 504. Not retryable: 400, 401, 402, 409, 422.',
        fade: 0,
      },
      {
        text: 'State the idempotency rule: retry `POST /charges` only with the same `Idempotency-Key` for all attempts of one charge (06.5).',
        fade: 0,
      },
      {
        text: 'Attempts: 2, with a 1,000 ms per-attempt timeout and 200 ms backoff. Total 2,200 ms, which fits inside the 3 s deadline.',
        fade: 1,
      },
      {
        text: 'Budget: retries ≤ 10% of requests, minimum 5 per second. In a full outage the provider gets at most 800 + 80 = 880 requests per second, against 1,600 with fixed attempts.',
        fade: 1,
      },
      {
        text: 'Obey `Retry-After`, and cap it by the remaining deadline. If the wait is longer than the time left, fail now.',
        fade: 2,
      },
      {
        text: 'Metrics: retry rate per error class, and a counter for retries refused by the empty budget.',
        fade: 2,
      },
    ],
    result:
      'The policy retries only errors that can pass, makes a retried charge safe with a key, and limits extra load to 10% during an outage.',
  },
  failureModes: [
    {
      title: 'Retry of a non-retryable error',
      symptom: 'Error volume at the provider is a multiple of the request volume for some error classes.',
      signals:
        'The provider logs the same request ID 3 times with the same 400 or 401. The error count for that class is 3 times the request count.',
      fix: 'Use an allow-list of retryable errors, not a deny-list. Refresh credentials once on 401, then fail.',
    },
    {
      title: 'No retry budget',
      symptom: 'During a partial outage of a provider, the client makes the outage worse and takes longer to recover.',
      signals:
        'Requests to the provider rise to k times normal while successful requests fall. The retry rate follows the error rate up to 100%.',
      fix: 'Add a retry budget or token bucket. A circuit breaker (26.3) can stop calls fully when the budget is not enough.',
    },
    {
      title: 'Retry at the statement level',
      symptom: 'A retry loop around one SQL statement never succeeds after a serialization failure.',
      signals:
        '`ERROR: could not serialize access due to concurrent update` (SQLSTATE `40001`), then `ERROR: current transaction is aborted, commands ignored until end of transaction block` (`25P02`).',
      fix: 'Roll back and use a {{term:transaction-level-retry}}: rerun the whole transaction, with backoff and a limit.',
    },
  ],
  drill: {
    id: '18.4.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'c'],
    prompt:
      'An agent wrote a retry wrapper and moved the payments client to it. Review the change. Mark each line that retries the wrong errors, can repeat a side effect, or exposes data.',
    artifact: {
      title: 'lib/retry.ts and payments/client.ts',
      language: 'ts',
      lines: [
        '// lib/retry.ts (payments service; its only outbound dependency is the card provider)',
        "import { setTimeout as sleep } from 'node:timers/promises';",
        "import type { AxiosError, AxiosResponse } from 'axios';",
        "import { logger } from './logger';",
        "import { RetryBudget, parseRetryAfterMs } from './retry-budget';",
        '',
        'const budget = new RetryBudget({ ratio: 0.1, minPerSecond: 5, windowMs: 10_000 });',
        '',
        'export function isRetryable(err: AxiosError): boolean {',
        '  if (!err.response) return true; // timeout, reset, DNS',
        '  const s = err.response.status;',
        '  return s >= 400 && s !== 404;',
        '}',
        '',
        'export async function withRetry<T>(',
        '  call: () => Promise<AxiosResponse<T>>,',
        '  opts: { attempts: number; attemptTimeoutMs: number; deadlineAt: number }, // deadlineAt from performance.now()',
        '): Promise<AxiosResponse<T>> {',
        '  budget.recordRequest();',
        '  for (let attempt = 1; ; attempt++) {',
        '    try {',
        '      return await call();',
        '    } catch (e) {',
        '      const err = e as AxiosError;',
        '      if (attempt >= opts.attempts || !isRetryable(err) || !budget.tryRetry()) {',
        "        logger.error({ attempt, status: err.response?.status, headers: err.config?.headers }, 'call failed');",
        '        throw err;',
        '      }',
        '      const remaining = opts.deadlineAt - performance.now();',
        "      const serverWait = parseRetryAfterMs(err.response?.headers['retry-after']); // seconds or HTTP-date",
        '      const wait = Math.max(serverWait, Math.random() * 200 * 2 ** attempt);',
        '      if (wait + opts.attemptTimeoutMs > remaining) throw err; // the next attempt does not fit',
        '      await sleep(wait);',
        '    }',
        '  }',
        '}',
        '',
        '// payments/client.ts',
        "import axios from 'axios';",
        "import { withRetry } from '../lib/retry';",
        '',
        'const provider = axios.create({',
        "  baseURL: 'https://api.cardprovider.example',",
        '  timeout: 1000, // per-attempt timeout',
        '  headers: { Authorization: `Bearer ${process.env.PROVIDER_API_KEY}` },',
        '});',
        '',
        'export async function createCharge(orderId: string, amountCents: number, cardToken: string) {',
        '  return withRetry(',
        "    () => provider.post('/v1/charges', { amount: amountCents, currency: 'eur', source: cardToken, metadata: { orderId } }),",
        '    { attempts: 2, attemptTimeoutMs: 1000, deadlineAt: performance.now() + 3000 },',
        '  );',
        '}',
      ],
    },
    defects: [
      {
        lines: [12],
        title: 'The retry condition is a deny-list that retries permanent errors',
        why: 'Every status from 400 up except 404 is retried, so 400, 401, 409, and 422 go out again with the same input. They fail the same way and spend the retry budget that transient errors need.',
        fix: 'Use an allow-list: retry 429, 503, and connect errors only. Treat 502, 504, and timeouts as unknown outcome.',
      },
      {
        lines: [10, 50],
        title: 'A timeout on POST /charges is retried with no idempotency key',
        why: 'A timeout after the send is an unknown outcome. The provider can have created the charge, so the second attempt creates a second charge.',
        fix: 'Send `Idempotency-Key: charge-${orderId}` on every attempt of the charge. Retry unknown-outcome errors only when the call is idempotent or carries the key.',
      },
      {
        lines: [26],
        title: 'The error log writes the credentials',
        why: '`err.config.headers` holds `Authorization: Bearer` with the provider API key. Every failed call copies the secret into the log pipeline, where many people and systems can read it.',
        fix: 'Log the method, the URL path, the status, the attempt, and the request ID only. Add a logger redaction rule for `authorization` as a second guard.',
      },
    ],
    decoys: [
      {
        lines: [30, 31, 32],
        why: '`Retry-After` is parsed in both forms. The wait is the larger of the server delay and the jittered backoff. The client fails at once when the wait plus one more attempt does not fit the deadline. This is correct.',
      },
      {
        lines: [7],
        why: 'A 10% budget with a minimum of 5 retries per second limits extra load during an outage and still lets a low-traffic client retry.',
      },
      {
        lines: [51],
        why: 'Two attempts of 1 s with a short backoff fit inside the 3 s deadline.',
      },
    ],
    explanation:
      'The defects interact. The wide retry condition sends more errors into retries. Each retry of a charge risks a duplicate, and each final failure leaks the API key. Review the retry condition first: it decides what every other line does.',
  },
  retrieval: [
    {
      id: '18.4.r1',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c'],
      justify: true,
      prompt:
        'Two clients need a retry policy. Client A charges cards at 800 requests per second through one provider. Client B is an admin tool that sends about 5 requests per minute to an internal API. Select the policies, then write your reason.',
      options: [
        {
          id: 'a',
          text: 'A: a retry budget of 10% with a small minimum. B: a fixed limit of 3 attempts with backoff.',
          correct: true,
          why: 'At 800 requests per second, fixed attempts could triple the provider load in an outage, so A needs a budget. B is so small that even 3 times its load cannot hurt the API, and a fixed limit is simpler to reason about.',
        },
        {
          id: 'b',
          text: 'A and B: a fixed limit of 3 attempts.',
          correct: false,
          why: 'For A, this sends up to 2,400 requests per second to a failing provider. That extends the provider outage and the incident.',
        },
        {
          id: 'c',
          text: 'A and B: a 10% retry budget with no minimum.',
          correct: false,
          why: 'For B, 10% of 5 requests per minute is less than one retry, so B could never retry a transient error.',
        },
        {
          id: 'd',
          text: 'A: a fixed limit of 5 attempts with a longer backoff. B: no retries.',
          correct: false,
          why: 'A longer backoff spreads the attempts but keeps up to 5 times the load. B loses a cheap and safe recovery from short errors.',
        },
      ],
      explanation:
        'A budget protects the dependency in proportion to traffic. It matters for high-rate clients of a shared dependency. For low-rate clients a fixed limit is enough, or the budget needs a minimum.',
    },
    {
      id: '18.4.r2',
      type: 'written',
      exercise: 'spec',
      proofs: ['c'],
      prompt:
        'Fill in the three blank cells of the retry section for the payments client. The client sends 800 requests per second, the deadline is 3 s, the per-attempt timeout is 1,000 ms, and the backoff is 200 ms. Give a value and a one-line reason for each blank.',
      artifact: {
        title: 'docs/payments-client-spec.md, section 5: Retries',
        language: 'markdown',
        lines: [
          '| Item | Value |',
          '|---|---|',
          '| Retryable errors | connect failure, 429, 503 |',
          '| Unknown outcome (timeout after send, 502, 504) | retry only with the same Idempotency-Key |',
          '| Not retryable | 400, 401 (refresh once), 402, 409, 422 |',
          '| Per-attempt timeout | 1,000 ms |',
          '| Attempts | ____ |',
          '| Retry budget | ____ |',
          '| Retry-After rule | ____ |',
          '| Acceptance check 1 | Provider at 100% 503 for 5 min: provider load <= 1.1 x normal |',
          '| Acceptance check 2 | Injected timeout after commit: exactly 1 charge per order |',
        ],
      },
      modelAnswer: [
        'Attempts: 2. Two attempts of 1,000 ms plus 200 ms backoff is 2,200 ms, inside the 3 s deadline with room for local work.',
        'Retry budget: retries at most 10% of requests in a 10 s window, minimum 5 per second. In a full outage the provider gets at most about 880 requests per second.',
        'Retry-After rule: obey the server delay when it is longer than the backoff. If the delay is longer than the remaining deadline, fail now with no retry.',
      ],
      rubric: [
        { id: 'r1', text: 'Attempts are 2 (or the answer shows that a third attempt does not fit in 3 s).' },
        { id: 'r2', text: 'The budget is a share of requests (about 10%) and not a fixed count per request.' },
        { id: 'r3', text: 'The budget has a minimum rate, so low traffic can still retry.' },
        { id: 'r4', text: 'The Retry-After rule obeys the server delay.' },
        { id: 'r5', text: 'The Retry-After rule fails at once when the delay does not fit in the remaining deadline.' },
      ],
      passCount: 4,
      explanation:
        'The three blanks connect to each other. The deadline limits the attempts, the budget limits the outage load, and the deadline also limits how long the client obeys the server.',
    },
    {
      id: '18.4.r3',
      type: 'defect',
      exercise: 'review',
      proofs: ['b'],
      prompt:
        'An agent wrote the gRPC client config for the internal, read-only catalog service. Review it. Mark each defect, or approve it if it has none.',
      artifact: {
        title: 'catalog/client.ts',
        language: 'ts',
        lines: [
          "import { credentials } from '@grpc/grpc-js';",
          "import { CatalogClient } from './gen/catalog/v1/catalog_grpc_pb';",
          '',
          '// Read-only lookups. Callers have a 1 s budget for the whole request.',
          'const serviceConfig = {',
          '  methodConfig: [',
          '    {',
          "      name: [{ service: 'catalog.v1.Catalog', method: 'GetItem' }, { service: 'catalog.v1.Catalog', method: 'ListItems' }],",
          "      timeout: '0.3s', // whole call, retries included",
          '      retryPolicy: {',
          '        maxAttempts: 2,',
          "        initialBackoff: '0.05s',",
          "        maxBackoff: '0.2s',",
          '        backoffMultiplier: 2,',
          "        retryableStatusCodes: ['UNAVAILABLE'],",
          '      },',
          '    },',
          '  ],',
          '  retryThrottling: { maxTokens: 10, tokenRatio: 0.1 },',
          '};',
          '',
          "export const catalog = new CatalogClient('dns:///catalog.internal:50051', credentials.createSsl(), {",
          "  'grpc.service_config': JSON.stringify(serviceConfig),",
          '});',
        ],
      },
      defects: [],
      explanation:
        'Approve: both methods are reads, so a retry is safe. Only `UNAVAILABLE` is retried, which means the call did not reach the server or the server refused it. The 0.3 s timeout covers all attempts and fits the 1 s budget. The gRPC client randomizes each backoff between 0 and the current value, so this is full jitter. `retryThrottling` stops retries when failures pass about 10% of calls. The lines that look suspicious are line 9 and line 19, and both are correct.',
    },
    {
      id: '18.4.r4',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d', 'a'],
      prompt:
        'A client sends 1,200 requests per second. Its retry budget allows retries up to 10% of requests, with a minimum of 5 per second. The dependency fails every call for 10 minutes. About how many calls per second reach the dependency?',
      unit: 'calls/s',
      answer: 1320,
      tolerance: { kind: 'ratio', factor: 1.2 },
      steps: [
        'First attempts always continue: 1,200 per second.',
        'Retries are limited to 10% of requests: 0.1 × 1,200 = 120 per second. This is above the minimum of 5.',
        'Total: 1,200 + 120 = 1,320 calls per second.',
        'Compare: with 3 fixed attempts the dependency would get 3,600 calls per second.',
      ],
      explanation:
        'A budget turns the outage load from k times normal into about 1.1 times normal. That extra 10% is the cost of fast recovery from short errors.',
    },
    {
      id: '18.4.r5',
      type: 'choice',
      exercise: 'recall',
      proofs: ['b'],
      multiple: true,
      prompt: 'A client calls `POST /v1/transfers` with no idempotency key. Which errors can it retry safely? Select all that apply.',
      options: [
        {
          id: 'a',
          text: '`ECONNREFUSED` before the request was sent.',
          correct: true,
          why: 'The connection never opened, so the server cannot have done the work.',
        },
        {
          id: 'b',
          text: '503 with `Retry-After: 1`, when the server states that it did not process the request.',
          correct: true,
          why: 'The server rejected the request before it did any work and asks for a retry later.',
        },
        {
          id: 'c',
          text: 'A read timeout after the request body was sent.',
          correct: false,
          why: 'This is an unknown outcome. The transfer can be complete, so a retry with no key can move the money twice.',
        },
        {
          id: 'd',
          text: '504 from the gateway.',
          correct: false,
          why: 'The gateway gave up waiting, but the backend can still finish the transfer. It is an unknown outcome.',
        },
        {
          id: 'e',
          text: '422 with `insufficient_funds`.',
          correct: false,
          why: 'This is a permanent error for this input. A retry gives the same result.',
        },
      ],
      explanation:
        'With no idempotency key, retry only errors that prove the server did no work. Add a key to make the unknown-outcome errors safe too.',
    },
  ],
  checklist: [
    'The retry condition is an allow-list of retryable errors, not "everything except a few codes".',
    'Unknown-outcome errors are retried only for idempotent calls, or with the same idempotency key on every attempt.',
    'The client has a retry budget or token bucket, not only a fixed attempt count.',
    '`Retry-After` is obeyed and capped by the remaining deadline.',
    'Retry and error logs leave out credentials, tokens, and request bodies.',
  ],
  glossary: [
    'retry-allow-list',
    'retry-budget',
    'retry-throttling',
    'retry-quota',
    'retry-pushback',
    'adaptive-retry-mode',
    'transaction-level-retry',
  ],
};
