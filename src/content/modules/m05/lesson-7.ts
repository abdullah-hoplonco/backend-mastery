import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'exponential-backoff',
    term: 'Exponential backoff',
    definition:
      'A retry delay that doubles after each failed attempt, up to a cap: delay = min(cap, base × 2^(attempt − 1)). It gives a failed dependency time to recover.',
    aws: 'AWS SDK retry modes (standard, adaptive)',
  },
  {
    id: 'retry-jitter',
    term: 'Retry jitter',
    definition:
      'A random part of a retry delay. With full jitter, each client sleeps a random time between 0 and the backoff value, so clients that failed together do not retry together.',
  },
  {
    id: 'retry-storm',
    term: 'Retry storm',
    definition:
      'A load spike that retries cause. When a dependency fails, each layer that retries multiplies the calls to it. The extra load can keep it down after the cause is gone.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd05-retry-storm',
    title: 'Two layers that retry the same call',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'cl', kind: 'client', label: 'Clients', sub: '800 rps', col: 0, row: 0 },
      { id: 'gw', kind: 'balancer', label: 'Gateway', sub: '3 attempts', col: 1, row: 0 },
      { id: 'co', kind: 'service', label: 'checkout', sub: '3 attempts', col: 2, row: 0 },
      { id: 'pay', kind: 'external', label: 'payments API', sub: 'overloaded', col: 3, row: 0 },
      { id: 'nt', kind: 'note', label: 'Up to 9 calls', sub: 'per client request', col: 3, row: 1 },
    ],
    edges: [
      { id: 'e1', from: 'cl', to: 'gw', kind: 'sync', label: '800/s' },
      { id: 'e2', from: 'gw', to: 'co', kind: 'sync', label: 'up to 2,400/s' },
      { id: 'e3', from: 'co', to: 'pay', kind: 'sync', label: 'up to 7,200/s' },
    ],
    steps: [
      {
        caption: 'Normal state: 800 requests per second pass each hop once.',
        active: ['cl', 'gw', 'co', 'pay', 'e1', 'e2', 'e3'],
        packet: 'e1',
      },
      {
        caption: 'payments returns 503. The gateway and checkout each make up to 3 attempts per call, with no delay.',
        active: ['gw', 'co', 'pay'],
        failed: ['pay'],
      },
      {
        caption: 'The gateway sends up to 2,400 calls per second to checkout. checkout sends up to 7,200 calls per second to payments.',
        active: ['gw', 'co', 'pay', 'e2', 'e3', 'nt'],
        failed: ['pay'],
        packet: 'e3',
      },
      {
        caption: 'The first cause is gone, but nine times the normal load keeps payments overloaded. This is a retry storm.',
        active: ['pay', 'nt', 'e3'],
        failed: ['pay', 'e3'],
      },
      {
        caption: 'Fix: only checkout retries, with backoff, jitter, and a limit. The gateway passes the 503 on, and the load falls fast.',
        active: ['cl', 'gw', 'co', 'pay', 'e1', 'e2', 'e3'],
      },
    ],
  },
  {
    id: 'd05-idempotency-key',
    title: 'One key for all attempts of one charge',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'co', kind: 'service', label: 'checkout', sub: 'key K per order', col: 0, row: 0 },
      { id: 'pay', kind: 'external', label: 'payments API', sub: 'provider', col: 1, row: 0 },
      { id: 'keys', kind: 'datastore', label: 'Key records', sub: 'K → result', col: 2, row: 0 },
      { id: 'led', kind: 'datastore', label: 'Charge ledger', sub: 'provider side', col: 1, row: 1 },
    ],
    edges: [
      { id: 'e1', from: 'co', to: 'pay', kind: 'sync', label: 'POST, key K' },
      { id: 'e2', from: 'pay', to: 'keys', kind: 'sync', label: 'find K' },
      { id: 'e3', from: 'pay', to: 'led', kind: 'sync', label: 'INSERT' },
    ],
    steps: [
      {
        caption: 'checkout makes key K once, before the first attempt, and stores it with the order.',
        active: ['co'],
      },
      {
        caption: 'Attempt 1 sends `Idempotency-Key: K`. The provider creates the charge and saves the result under K.',
        active: ['co', 'pay', 'keys', 'led', 'e1', 'e2', 'e3'],
        packet: 'e1',
      },
      {
        caption: 'The response is lost. checkout sees a timeout, which is an unknown outcome.',
        active: ['co', 'pay', 'e1'],
        failed: ['e1'],
      },
      {
        caption: 'Attempt 2 sends the same key K. The provider finds K and returns the saved result. No second charge.',
        active: ['co', 'pay', 'keys', 'e1', 'e2'],
        packet: 'e2',
      },
      {
        caption: 'If checkout makes a new key for attempt 2, the provider sees a new request and creates a second charge.',
        active: ['pay', 'led', 'e3'],
        failed: ['e3'],
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '05.7',
  title: 'Retries: backoff, jitter, and limits',
  minutes: 23,
  objectives: [
    'Find a retry loop with no backoff, jitter, or attempt limit, and state why a retried non-idempotent call needs an idempotency key.',
    'Calculate the load that retries add to a failed dependency.',
    'Select which errors a client may retry.',
  ],
  pretest: [
    {
      id: '05.7.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'The checkout service retries a failed call to the payments API at once, up to 5 attempts, with no delay. Payments is overloaded and returns 503 to every call. What happens to the load on payments?',
      options: [
        {
          id: 'a',
          text: 'It rises to up to 5 times the normal rate, while payments is least able to carry it.',
          correct: true,
          why: 'Every failed call becomes up to 5 calls. The extra load arrives during the overload, so the recovery takes longer.',
        },
        {
          id: 'b',
          text: 'It stays the same, because each retry replaces the failed call.',
          correct: false,
          why: 'The failed call already used capacity at payments. Each retry is one more call on top of it.',
        },
        {
          id: 'c',
          text: 'It decreases, because clients wait for the retries.',
          correct: false,
          why: 'With no delay, the retries go out at once. Nothing waits, so the rate goes up, not down.',
        },
        {
          id: 'd',
          text: 'It rises by about 5%, because only a few calls fail.',
          correct: false,
          why: 'In an overload, almost every call fails. The multiplier applies to almost all traffic, not to a small share.',
        },
      ],
      explanation:
        'Retries add load at the worst time. A retry policy needs a delay that grows and a limit on the attempts.',
    },
    {
      id: '05.7.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A `POST /v1/charges` call times out after 2 s. The client sends the same body again as a new request, with no idempotency key. What can happen?',
      options: [
        {
          id: 'a',
          text: 'The customer is charged twice.',
          correct: true,
          why: 'If the first call completed and only the response was lost, the second call creates a second charge. The server cannot know that both requests are one operation.',
        },
        {
          id: 'b',
          text: 'Nothing bad, because the provider ignores a body that it already saw.',
          correct: false,
          why: 'Two charges with the same amount can be correct, for example two orders. Without a key, the provider cannot tell a repeat from a new charge.',
        },
        {
          id: 'c',
          text: 'The second call fails with 409 Conflict.',
          correct: false,
          why: 'A server returns a conflict only when it has a way to find the duplicate. Without a key or a unique field, it has none.',
        },
        {
          id: 'd',
          text: 'The first call is cancelled when the second call arrives.',
          correct: false,
          why: 'The provider does not link the two requests. Both run to the end.',
        },
      ],
      explanation:
        'A timeout is an unknown outcome. A repeated `POST` is safe only when both attempts carry the same idempotency key.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'On Friday at 18:00 the payment provider has a 40-second overload and returns 503. The gateway and the checkout service both retry, with no delay. Calls to the provider rise from 800 to 7,200 per second.',
    },
    {
      kind: 'p',
      text: 'The provider stays overloaded for 6 more minutes. The next morning, support finds 312 orders with two charges. Each one came from a retried `POST /v1/charges` after a timeout. An agent wrote the retry helper, and you approved it.',
    },
  ],
  segments: [
    {
      id: '05.7.s1',
      heading: 'Which failures to retry',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:retry}} helps only when two things are true. The failure is transient, so a new attempt can succeed. And the operation is safe to repeat, so a new attempt does no harm.',
        },
        {
          kind: 'table',
          head: ['Failure', 'Retry?', 'Reason'],
          rows: [
            ['Connection refused, connect timeout', 'Yes', 'The request never reached the server'],
            ['502, 503, 504', 'Yes, with backoff', 'Usually transient: overload, deploy, or failover'],
            ['429 Too Many Requests', 'Yes, after `Retry-After`', 'The server asks for a delay'],
            ['Read timeout, reset after the request was sent', 'Only if idempotent or with a key', 'Unknown outcome: the change possibly happened (lesson 05.5)'],
            ['400, 401, 403, 404, 409, 422', 'No', 'The same request fails the same way every time'],
          ],
        },
        {
          kind: 'ask',
          question: 'Why is a retry of a 400 or a 422 a defect, not only a waste?',
          answer:
            'The same request gets the same answer, so each retry is load with no chance of success. Under a bad client release, every failed request then costs several calls. The client also reports the real error later.',
        },
      ],
    },
    {
      id: '05.7.s2',
      heading: 'Backoff and an attempt limit',
      blocks: [
        {
          kind: 'p',
          text: 'A retry with no delay arrives while the dependency still fails. {{term:exponential-backoff|Exponential backoff}} doubles the delay after each failure, up to a cap: delay = min(cap, base × 2^(attempt − 1)). The dependency gets more time to recover after each failure.',
        },
        {
          kind: 'table',
          head: ['Retry', 'Delay before it (base 100 ms, cap 2 s)'],
          rows: [
            ['1', '100 ms'],
            ['2', '200 ms'],
            ['3', '400 ms'],
            ['4', '800 ms'],
            ['5', '1,600 ms'],
            ['6', '2,000 ms (cap)'],
          ],
        },
        {
          kind: 'p',
          text: 'Every retry loop also needs an attempt limit. Three attempts in total is a common default, and the AWS SDKs use it in their standard retry mode. All attempts and delays must fit inside the time budget of the caller, as lesson 05.5 shows.',
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'A loop with no attempt limit never returns an error. During a long outage, each request holds a connection and memory forever, and the caller times out with no useful error.',
        },
      ],
    },
    {
      id: '05.7.s3',
      heading: 'Jitter spreads the retries',
      blocks: [
        {
          kind: 'p',
          text: 'When a dependency fails, thousands of clients fail at the same moment. With backoff alone, they all retry at +100 ms, then at +300 ms, then at +700 ms. The retries arrive in waves. {{term:retry-jitter|Jitter}} adds a random part to each delay.',
        },
        {
          kind: 'p',
          text: 'With full jitter, each client sleeps a random time between 0 and the backoff value: sleep = random(0, min(cap, base × 2^(attempt − 1))). The same retries then arrive spread over the whole window.',
        },
        {
          kind: 'metric',
          chart: {
            title: 'Calls to payments per 100 ms after 10,000 clients fail together',
            unit: 'calls per 100 ms',
            x: ['0.0 s', '0.1 s', '0.2 s', '0.3 s', '0.4 s', '0.5 s', '0.6 s', '0.7 s', '0.8 s'],
            series: [
              { label: 'backoff, no jitter', points: [2000, 9800, 300, 9500, 200, 200, 200, 9300, 200] },
              { label: 'backoff, full jitter', points: [2000, 3600, 3400, 3300, 3100, 2900, 2800, 2600, 2500] },
            ],
            threshold: { value: 5000, label: 'capacity' },
          },
        },
      ],
    },
    {
      id: '05.7.s4',
      heading: 'Retry at one layer',
      blocks: [
        {
          kind: 'p',
          text: 'Each layer that retries multiplies the calls. Three attempts at the gateway and three at the service give up to nine calls per client request. This load can keep a dependency down after the first cause is gone: a {{term:retry-storm|retry storm}}.',
        },
        { kind: 'diagram', diagramId: 'd05-retry-storm', caption: 'Step through a payments overload with retries at two layers.' },
        {
          kind: 'p',
          text: 'Retry at one layer only, usually the layer next to the failed call. The other layers pass the error on. Level 3 adds retry budgets and circuit breakers on top of this rule.',
        },
        {
          kind: 'ask',
          question: 'The payments overload ended after 40 s. Why did the errors continue for 6 more minutes?',
          answer:
            'Payments needed capacity for 800 calls per second, but it received up to 7,200. Each failed call caused more calls, so the overload fed itself. It stopped only when clients gave up or engineers turned off the retries.',
        },
      ],
    },
    {
      id: '05.7.s5',
      heading: 'Non-idempotent calls need an idempotency key',
      blocks: [
        {
          kind: 'p',
          text: 'An {{term:idempotent-method|idempotent}} call has the same effect when it runs twice, for example `PUT` or `DELETE`. A `POST` that creates a charge is not idempotent. After a timeout, a retry can repeat a change that already happened.',
        },
        {
          kind: 'p',
          text: 'An {{term:idempotency-key|idempotency key}} makes the repeat safe. The client makes the key once per operation, before the first attempt, and sends the same key on every attempt. The server finds the key and returns the first result.',
        },
        { kind: 'diagram', diagramId: 'd05-idempotency-key', caption: 'Step through a lost response and a retry with the same key.' },
        {
          kind: 'notice',
          level: 'warning',
          text: 'A key made inside the retry loop is a new key on every attempt. The server sees each attempt as a new operation, and the key gives no protection. Make the key outside the loop, and store it with the order.',
        },
        {
          kind: 'notice',
          level: 'note',
          text: 'Lesson 06.5 teaches the server contract of the key: scope, expiry, and the replay response. Lesson 09.6 teaches the database race when two attempts arrive at the same time.',
        },
      ],
    },
  ],
  worked: {
    title: 'Design the retry policy for the charge call',
    problem: [
      {
        kind: 'p',
        text: 'checkout calls `POST /v1/charges` at the provider. The gateway gives checkout 8 s. checkout needs 1 s for its own work and keeps a 0.5 s margin. At peak, 800 orders per second reach checkout. The provider supports `Idempotency-Key`.',
      },
    ],
    steps: [
      {
        text: 'Classify the call: a `POST` that moves money is not idempotent. Retry connect errors, 502, 503, 504, 429, and timeouts, but only with an idempotency key.',
        fade: 0,
      },
      {
        text: 'Make the key once: `charge-<orderId>`, stored with the order before the first attempt. Every attempt sends this key.',
        fade: 1,
      },
      {
        text: 'Budget: 8 − 1 − 0.5 = 6.5 s for the charge. Three attempts of 2 s with backoff sleeps of at most 200 + 400 ms need 6.6 s. That is too long.',
        fade: 1,
      },
      {
        text: 'Fix the budget: use a per-try timeout of 1.9 s. Then 3 × 1.9 s + 0.6 s = 6.3 s, inside 6.5 s.',
        fade: 2,
      },
      {
        text: 'Add full jitter: sleep = random(0, min(1 s, 200 ms × 2^(attempt − 1))). Clients that failed together then retry at different times.',
        fade: 1,
      },
      {
        text: 'Load in an outage: 800 × 3 = 2,400 calls per second at most, because only checkout retries. The gateway must not retry `POST` calls to checkout.',
        fade: 2,
      },
      {
        text: 'After the last attempt: return 503 to the client, set the order to `payment_unknown`, and find the result with the key later.',
        fade: 0,
      },
    ],
    result:
      'Three attempts with a 1.9 s per-try timeout, exponential backoff with full jitter, one key per order, and retries only in checkout. The worst case is 6.3 s and three times the normal load.',
  },
  failureModes: [
    {
      title: 'A retry storm keeps a dependency down',
      symptom: 'The dependency fixed its first problem, but its error rate stays high for minutes. The callers report timeouts everywhere.',
      signals:
        'The request rate at the dependency is 5 to 10 times the normal rate, while its success rate is near zero. Caller logs show `{"level":"warn","op":"createCharge","attempt":14,"msg":"retrying","err":"HttpError: 503"}` with attempt numbers far above any limit.',
      fix: 'Add an attempt limit, exponential backoff with a cap, and full jitter. Let only one layer retry. During the incident, turn off the retries with a flag to let the dependency recover.',
    },
    {
      title: 'Duplicate charges after timeouts',
      symptom: 'Customers report two charges for one order. The amounts and the times are 2 to 4 seconds apart.',
      signals:
        'The provider shows two charges with the same `orderId` and different `Idempotency-Key` values. The caller logs show a `TimeoutError` on attempt 1 and a success on attempt 2 for the same order.',
      fix: 'Make the key once per operation, outside the retry loop, and store it with the order. Refund the duplicates, and find them with a query on the order ID.',
    },
    {
      title: 'Synchronized retry waves',
      symptom: 'After a short outage, the dependency fails again in short bursts. The bursts get further apart.',
      signals:
        'A per-second graph of the call rate shows sharp spikes at about 0.1 s, 0.3 s, 0.7 s, and 1.5 s after the outage. All pods show the same spikes, with a rate near zero between them.',
      fix: 'Add full jitter to the backoff. The same number of retries then arrives spread over the window, below the capacity line.',
    },
  ],
  drill: {
    id: '05.7.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt:
      'An agent wrote the payments client that checkout uses for every order. The provider supports `Idempotency-Key`. Mark the lines with defects.',
    artifact: {
      title: 'checkout/payments-client.ts',
      language: 'ts',
      lines: [
        '// payments-client.ts (agent output). Used by checkout for every order.',
        "import { randomUUID } from 'node:crypto';",
        "import { HttpError, type Charge } from './types';",
        "import { logger } from './logger';",
        '',
        'const PAYMENTS_URL = process.env.PAYMENTS_URL!;',
        'const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));',
        '',
        'function isRetryable(err: unknown): boolean {',
        '  if (err instanceof HttpError) return [502, 503, 504].includes(err.status);',
        '  return true; // network errors and per-try timeouts',
        '}',
        '',
        'export async function withRetry<T>(op: string, fn: () => Promise<T>): Promise<T> {',
        '  for (let attempt = 1; ; attempt++) {',
        '    try {',
        '      return await fn();',
        '    } catch (err) {',
        '      if (!isRetryable(err)) throw err;',
        "      logger.warn({ op, attempt, err: String(err) }, 'retrying');",
        '      await sleep(250); // short pause, so checkout recovers fast',
        '    }',
        '  }',
        '}',
        '',
        'export function createCharge(orderId: string, amountCents: number): Promise<Charge> {',
        "  return withRetry('createCharge', async () => {",
        '    const res = await fetch(`${PAYMENTS_URL}/v1/charges`, {',
        "      method: 'POST',",
        "      headers: { 'content-type': 'application/json', 'idempotency-key': randomUUID() },",
        '      body: JSON.stringify({ orderId, amountCents }),',
        '      signal: AbortSignal.timeout(2_000),',
        '    });',
        '    if (!res.ok) throw new HttpError(res.status, await res.text());',
        '    return (await res.json()) as Charge;',
        '  });',
        '}',
        '',
        'export function getCharge(chargeId: string): Promise<Charge> {',
        "  return withRetry('getCharge', async () => {",
        '    const res = await fetch(`${PAYMENTS_URL}/v1/charges/${chargeId}`, { signal: AbortSignal.timeout(1_000) });',
        '    if (!res.ok) throw new HttpError(res.status, await res.text());',
        '    return (await res.json()) as Charge;',
        '  });',
        '}',
      ],
    },
    defects: [
      {
        lines: [15],
        title: 'The retry loop has no attempt limit',
        why: 'The loop has no exit condition, so during an outage it retries forever. Each order holds a connection and memory, and the caller only sees its own timeout.',
        fix: 'Stop after 3 attempts in total, and throw the last error. Check that all attempts and sleeps fit the budget of the handler.',
      },
      {
        lines: [21],
        title: 'A fixed delay: no backoff and no jitter',
        why: 'Every caller retries every 250 ms, 4 times per second per order, while the provider is down. All pods retry in step, so the load arrives in waves and keeps the provider overloaded.',
        fix: 'Use exponential backoff with a cap and full jitter: `sleep(Math.random() * Math.min(1_000, 200 * 2 ** (attempt - 1)))`.',
      },
      {
        lines: [30],
        title: 'A new idempotency key for each attempt',
        why: 'The key is made inside the retried function, so each attempt sends a new key. After a timeout where the first charge succeeded, the retry creates a second charge.',
        fix: 'Make the key once per order, outside `withRetry`, for example `charge-${orderId}`. Store it with the order, and send the same key on every attempt.',
      },
    ],
    decoys: [
      {
        lines: [32],
        why: 'A per-try timeout is correct. It ends a hung attempt, so the next attempt can start inside the budget.',
      },
      {
        lines: [40],
        why: 'A `GET` that reads a charge is idempotent. Retries are safe here, once the helper has a limit and a correct delay.',
      },
    ],
    explanation:
      'Each defect looks like a small, normal helper. The loop works in a test where the second attempt succeeds. Under a real outage it never stops, it retries in waves, and the key does not protect the charge.',
  },
  retrieval: [
    {
      id: '05.7.r1',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d', 'a'],
      prompt:
        'Clients send 1,500 requests per second. The gateway makes up to 2 attempts when checkout returns 503. checkout makes up to 4 attempts when payments returns 503. Payments is down. Estimate the calls per second that reach payments.',
      unit: 'calls/s',
      answer: 12000,
      tolerance: { kind: 'ratio', factor: 2 },
      steps: [
        'Gateway: 1,500 × 2 = 3,000 calls per second to checkout.',
        'checkout: 3,000 × 4 = 12,000 calls per second to payments.',
        'This is 8 times the normal load, at the moment when payments is down.',
      ],
      explanation: 'Attempts multiply across layers. Retry at one layer, so the worst case is the attempt limit of that layer only.',
    },
    {
      id: '05.7.r2',
      type: 'choice',
      exercise: 'review',
      multiple: true,
      proofs: ['b'],
      prompt:
        'An agent writes the retry rule for `GET /v1/products/{id}`. Which failures must the rule retry, with backoff? Select all that apply.',
      options: [
        {
          id: 'a',
          text: '503 Service Unavailable.',
          correct: true,
          why: 'A 503 is usually transient: overload, a deploy, or a failover. A later attempt can succeed.',
        },
        {
          id: 'b',
          text: '`ECONNREFUSED` on connect.',
          correct: true,
          why: 'The request never reached the server, so a new attempt, for example to another instance, is safe and can succeed.',
        },
        {
          id: 'c',
          text: '429 with `Retry-After: 2`.',
          correct: true,
          why: 'The server asks the client to wait. A retry after at least 2 s is correct.',
        },
        {
          id: 'd',
          text: '404 Not Found.',
          correct: false,
          why: 'The product does not exist. Each retry gets the same answer and only adds load.',
        },
        {
          id: 'e',
          text: '403 Forbidden.',
          correct: false,
          why: 'The caller has no permission. A retry cannot change that, and many retries can look like an attack.',
        },
      ],
      explanation: 'Retry transient failures. Never retry client errors, because the same request fails the same way.',
    },
    {
      id: '05.7.r3',
      type: 'choice',
      exercise: 'tradeoff',
      justify: true,
      proofs: ['c'],
      prompt:
        'A `POST /v1/transfers` call to a bank API times out. The bank supports `Idempotency-Key`. Which policy do you choose for the next step?',
      options: [
        {
          id: 'a',
          text: 'Retry with the same key that the client made before the first attempt.',
          correct: true,
          why: 'If the first transfer completed, the bank returns its result. If not, the retry does the transfer once. Both outcomes are correct.',
        },
        {
          id: 'b',
          text: 'Retry with a new key for the new attempt.',
          correct: false,
          why: 'A new key makes the bank treat the retry as a new transfer. If the first transfer completed, the money moves twice.',
        },
        {
          id: 'c',
          text: 'Do not retry. Mark the transfer as failed.',
          correct: false,
          why: 'The outcome is unknown, not failed. If the first transfer completed, the records are now wrong, and a user can repeat it by hand.',
        },
        {
          id: 'd',
          text: 'Retry with no key, because a timeout usually means that the bank never got the request.',
          correct: false,
          why: 'A timeout can also mean that the work completed and the response was lost. That case gives a double transfer.',
        },
      ],
      explanation:
        'For a call that changes state, the idempotency key turns an unknown outcome into a safe retry. The key belongs to the operation, not to the attempt.',
    },
    {
      id: '05.7.r4',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'A client uses exponential backoff with base 100 ms, factor 2, and a cap of 1 s, with full jitter. It makes 5 attempts in total. What is the longest possible total sleep across all retries?',
      unit: 'ms',
      answer: 1500,
      tolerance: { kind: 'abs', value: 50 },
      steps: [
        'Five attempts have four sleeps, one before each retry.',
        'Upper bounds: 100, 200, 400, and 800 ms. None reaches the 1 s cap.',
        'Full jitter picks a value between 0 and each bound, so the longest total is 100 + 200 + 400 + 800 = 1,500 ms.',
      ],
      explanation:
        'Add the longest total sleep to attempts × per-try timeout. The sum must fit inside the time budget of the caller.',
    },
    {
      id: '05.7.r5',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        '10,000 clients lose their calls to one dependency at the same moment. All use exponential backoff with base 100 ms and no jitter. What does the dependency see in the next 2 seconds?',
      options: [
        {
          id: 'a',
          text: 'Short waves of about 10,000 calls at about 0.1 s, 0.3 s, 0.7 s, and 1.5 s, with little load between them.',
          correct: true,
          why: 'All clients compute the same delays from the same start time. The retries arrive together, and each wave can fail again.',
        },
        {
          id: 'b',
          text: 'An even rate of about 5,000 calls per second.',
          correct: false,
          why: 'An even spread needs a random part in each delay. Without jitter, nothing spreads the clients.',
        },
        {
          id: 'c',
          text: 'One wave at 0.1 s, then no more calls.',
          correct: false,
          why: 'If the first wave fails, every client retries again after its next delay. The waves continue until the attempt limit.',
        },
        {
          id: 'd',
          text: 'No retries, because backoff stops clients that failed together.',
          correct: false,
          why: 'Backoff only increases the delay. It does not decide which client retries first.',
        },
      ],
      explanation: 'Backoff spaces the retries in time. Jitter spreads them across clients. A policy needs both.',
    },
    {
      id: '05.7.r6',
      type: 'order',
      exercise: 'order',
      proofs: ['c'],
      prompt: 'Put the steps of a correct retry for a non-idempotent call in order.',
      items: [
        { id: 'a', text: 'Make the idempotency key once for the operation, and store it.' },
        { id: 'b', text: 'Send the attempt with the key and a per-try timeout.' },
        { id: 'c', text: 'On a transient failure or a timeout, sleep for a random time up to the backoff value.' },
        { id: 'd', text: 'Send the next attempt with the same key.' },
        { id: 'e', text: 'At the attempt limit, stop, return an error, and record the outcome as unknown.' },
      ],
      explanation:
        'The key comes before the first attempt, so all attempts share it. The limit ends the loop, and the unknown state leads to a check of the real result later.',
    },
  ],
  checklist: [
    'Every retry loop has an attempt limit, usually 3 attempts in total.',
    'The delay uses exponential backoff with a cap and full jitter.',
    'Only transient failures are retried: connect errors, 502, 503, 504, and 429 after `Retry-After`. Never other 4xx errors.',
    'A call that changes state is retried only with an idempotency key that is the same for all attempts.',
    'Only one layer retries a given call. The other layers pass the error on.',
    'All attempts and sleeps fit inside the time budget of the caller.',
  ],
  glossary: ['exponential-backoff', 'retry-jitter', 'retry-storm'],
};
