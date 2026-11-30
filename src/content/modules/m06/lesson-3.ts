import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'error-contract',
    term: 'Error contract',
    definition:
      'The part of an API contract that lists each error outcome. Each outcome has a status code, a stable problem type, a body shape, and the action that the client must take.',
  },
  {
    id: 'client-error',
    term: 'Client error',
    definition:
      'An error that the request causes, with a 4xx status code. The same request fails again, so the client must change the request, its credentials, or its timing before it sends it again.',
  },
  {
    id: 'server-error',
    term: 'Server error',
    definition:
      'An error that the server or one of its dependencies causes, with a 5xx status code. The same request can succeed later. The outcome can be unknown, so a retry needs an idempotent request or a key.',
  },
  {
    id: 'retryable-error',
    term: 'Retryable error',
    definition:
      'An error response that tells the client to send the same request again later, and when. Examples are 429 and 503 with a `Retry-After` header.',
  },
  {
    id: 'problem-details',
    term: 'Problem Details',
    definition:
      'A standard JSON error body (RFC 9457, which replaces RFC 7807) with the media type `application/problem+json`. Its members are `type`, `title`, `status`, `detail`, and `instance`, plus extension members.',
  },
  {
    id: 'problem-type',
    term: 'Problem type',
    definition:
      'The `type` member of a Problem Details body: a URI that names the error kind, such as `.../problems/out-of-stock`. Clients branch on it. It must not change between releases.',
  },
  {
    id: 'status-429',
    term: '429 Too Many Requests',
    definition:
      'The status code that tells one client that it is over its own rate limit or quota (RFC 6585). It usually comes with `Retry-After`. Other clients are not affected.',
    aws: 'API Gateway THROTTLED and QUOTA_EXCEEDED gateway responses',
  },
  {
    id: 'rate-limit-headers',
    term: 'Rate-limit headers',
    definition:
      'Response headers that tell a client its limit, its remaining quota, and when the quota resets. Common names are `X-RateLimit-Limit`, `X-RateLimit-Remaining`, and `X-RateLimit-Reset`. `RateLimit` and `RateLimit-Policy` are an IETF draft.',
  },
  {
    id: 'gateway-response',
    term: 'Gateway response',
    definition:
      'An error response that a gateway or a load balancer writes itself, without the service. Examples are a throttle 429, an integration timeout 504, and a load balancer 502 page.',
    aws: 'API Gateway gateway responses (REST API)',
    gcp: 'Apigee fault rules',
    azure: 'API Management on-error section',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd06-3-retry-storm',
    title: 'A 429 with no delay starts a retry storm',
    cols: 3,
    rows: 1,
    nodes: [
      { id: 'pt', kind: 'client', label: 'Partner', sub: 'retries ×5 at once', col: 0, row: 0 },
      { id: 'gw', kind: 'balancer', label: 'API Gateway', sub: 'limit 20 req/s', col: 1, row: 0 },
      { id: 'svc', kind: 'service', label: 'Orders svc', sub: 'gets 20 req/s', col: 2, row: 0 },
    ],
    edges: [
      { id: 'q', from: 'pt', to: 'gw', kind: 'sync', label: 'POST /orders' },
      { id: 'r', from: 'gw', to: 'pt', kind: 'reply', label: '429, no delay', labelSide: 'b' },
      { id: 'f', from: 'gw', to: 'svc', kind: 'sync', label: '20 req/s' },
    ],
    steps: [
      {
        caption: 'The partner sends 100 requests/s. Its limit drops from 100 to 20 requests/s.',
        active: ['pt', 'gw', 'q'],
        packet: 'q',
      },
      {
        caption: 'The gateway forwards 20 requests/s to the service and rejects 80 with 429. The 429 has no `Retry-After`.',
        active: ['gw', 'svc', 'f', 'r'],
        packet: 'r',
      },
      {
        caption: 'The partner client retries each 429 at once, up to five times. Each retry finds the limit used up and gets 429 again.',
        active: ['pt', 'gw', 'q', 'r'],
        packet: 'q',
      },
      {
        caption: 'Gateway traffic grows to about 480 requests/s. 96% get 429. The service still gets 20 requests/s, so no service metric shows the problem.',
        active: ['pt', 'gw', 'svc'],
        failed: ['q', 'r'],
      },
    ],
  },
  {
    id: 'd06-3-error-sources',
    title: 'Three hops write three error shapes',
    cols: 4,
    rows: 1,
    nodes: [
      { id: 'cl', kind: 'client', label: 'Client', sub: 'parses errors', col: 0, row: 0 },
      { id: 'gw', kind: 'balancer', label: 'API Gateway', sub: '429, 504', col: 1, row: 0 },
      { id: 'lb', kind: 'balancer', label: 'Load balancer', sub: '502, 503', col: 2, row: 0 },
      { id: 'svc', kind: 'service', label: 'Orders svc', sub: '4xx, 5xx', col: 3, row: 0 },
    ],
    edges: [
      { id: 'rs', from: 'svc', to: 'lb', kind: 'reply', label: 'problem+json' },
      { id: 'rl', from: 'lb', to: 'gw', kind: 'reply', label: 'HTML 502' },
      { id: 'rg', from: 'gw', to: 'cl', kind: 'reply', label: '{message}' },
    ],
    steps: [
      {
        caption: 'The service writes Problem Details for the errors that it detects.',
        active: ['svc', 'rs'],
        packet: 'rs',
      },
      {
        caption: 'The load balancer writes an HTML page for 502 and 503 when no healthy target answers.',
        active: ['lb', 'rl'],
        packet: 'rl',
      },
      {
        caption: 'API Gateway writes `{"message": "..."}` for its own throttle, auth, and timeout errors. A client parser that expects only Problem Details fails here.',
        active: ['gw', 'rg', 'cl'],
        packet: 'rg',
        failed: ['cl'],
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '06.3',
  title: 'Error contracts and rate-limit responses',
  minutes: 25,
  objectives: [
    'Write an error contract that separates client errors, server errors, and retryable errors.',
    'Find an error response that makes clients retry a request that cannot succeed, or that hides the retry delay.',
    'Diagnose a 429 retry storm from gateway metrics and logs, and select the first mitigation.',
  ],
  pretest: [
    {
      id: '06.3.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A service returns 500 when the request body fails validation. A partner client retries every 5xx up to five times with backoff. What happens for one invalid request?',
      options: [
        {
          id: 'a',
          text: 'The client sends the same invalid request six times. Each attempt fails, and the 5xx rate of the service rises.',
          correct: true,
          why: 'The status code says "server fault, try again later". The client follows it, but the body is still invalid, so every attempt fails.',
        },
        {
          id: 'b',
          text: 'The client sends it once, because it reads the error message.',
          correct: false,
          why: 'Retry logic branches on the status code, not on free text. Text is for humans.',
        },
        {
          id: 'c',
          text: 'The gateway converts the 500 to 400.',
          correct: false,
          why: 'A gateway forwards the status of the service. It cannot know that the cause was validation.',
        },
        {
          id: 'd',
          text: 'The request succeeds on a later attempt.',
          correct: false,
          why: 'Validation depends only on the body. The same body fails the same way every time.',
        },
      ],
      explanation:
        'A wrong status class changes the behavior of every client. Validation errors are client errors: 400 or 422, never 5xx.',
    },
    {
      id: '06.3.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A gateway returns 429 with no `Retry-After` header. The client retries each 429 at once, up to five times. What happens to the request rate at the gateway?',
      options: [
        {
          id: 'a',
          text: 'It grows to several times the original rate, while the accepted rate stays at the limit.',
          correct: true,
          why: 'Each rejected request comes back at once, up to five times. The limit is already used, so the retries also get 429 and add more traffic.',
        },
        {
          id: 'b',
          text: 'It drops to the limit, because the client sees the 429.',
          correct: false,
          why: 'A client slows down only if it waits. Without a delay rule, an immediate retry sends more requests, not fewer.',
        },
        {
          id: 'c',
          text: 'It stays the same, because retries replace the original requests.',
          correct: false,
          why: 'Retries are additional requests. Each rejected original can create up to five more.',
        },
        {
          id: 'd',
          text: 'The gateway blocks the client after the first retry.',
          correct: false,
          why: 'A rate limiter counts requests per window. It does not block a client because of retries.',
        },
      ],
      explanation:
        'A 429 without a delay is a signal with no instruction. `Retry-After` and a backoff rule in the contract tell the client when to come back.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'A partner limit drops from 100 to 20 requests/s. The gateway returns 429 with no `Retry-After` header. The partner client retries at once, up to five times.',
    },
    {
      kind: 'p',
      text: 'Gateway traffic goes from 100 to about 480 requests/s, and 96% of the requests get 429. The service also returns 500 for validation errors, so the partner client retries those too. The partner opens a ticket that says "your API is down".',
    },
  ],
  segments: [
    {
      id: '06.3.s1',
      heading: 'Three error classes',
      blocks: [
        {
          kind: 'p',
          text: 'An {{term:error-contract|error contract}} tells each client what to do next. A {{term:client-error|client error}} (4xx) does not succeed on retry unless the request changes. A {{term:server-error|server error}} (5xx) can succeed later. A {{term:retryable-error|retryable error}} also says when to try again.',
        },
        {
          kind: 'table',
          head: ['Status', 'Class', 'Client action', 'Outcome known?'],
          rows: [
            ['400, 422', 'Client error', 'Fix the request. Do not retry it unchanged.', 'Yes: nothing changed'],
            ['401, 403', 'Client error', 'Fix the credentials or the permission.', 'Yes'],
            ['404, 409, 412', 'Client error', 'Read the current state, then decide.', 'Yes'],
            ['429', 'Retryable', 'Wait for `Retry-After`, then retry.', 'Yes: not processed'],
            ['503 + `Retry-After`', 'Retryable', 'Wait for `Retry-After`, then retry.', 'Usually not processed'],
            ['500', 'Server error', 'Retry with backoff only if idempotent or keyed.', 'No'],
            ['502, 504', 'Server error', 'Retry only an idempotent request or one with a key.', 'No: unknown outcome'],
          ],
        },
        {
          kind: 'p',
          text: 'A 502 or a 504 is an {{term:unknown-outcome|unknown outcome}}, as lesson 05.5 shows. The work may have finished. Lesson 05.7 showed the client side: retry only an idempotent request, or a request with an idempotency key.',
        },
      ],
    },
    {
      id: '06.3.s2',
      heading: 'Problem Details',
      blocks: [
        {
          kind: 'p',
          text: '{{term:problem-details|Problem Details}} is the standard JSON error body. RFC 9457 defines it and replaces RFC 7807. The media type is `application/problem+json`. You can add extension members, such as a list of field errors.',
        },
        {
          kind: 'artifact',
          artifact: {
            title: 'POST /v1/orders → 422',
            language: 'http',
            lines: [
              'HTTP/1.1 422 Unprocessable Content',
              'Content-Type: application/problem+json',
              '',
              '{',
              '  "type": "https://api.shop.example/problems/validation-failed",',
              '  "title": "The request body has invalid fields.",',
              '  "status": 422,',
              '  "detail": "2 fields are invalid.",',
              '  "instance": "urn:request:7c1e0b2a-5d94-4f3e-8a61-2b9d0c4e7f15",',
              '  "errors": [',
              '    { "pointer": "#/items/0/quantity", "detail": "must be 1 or more" },',
              '    { "pointer": "#/currency", "detail": "must be an ISO 4217 code" }',
              '  ]',
              '}',
            ],
          },
        },
        {
          kind: 'table',
          head: ['Member', 'Meaning', 'Rule'],
          rows: [
            ['`type`', 'URI that names the error kind', 'Stable. Clients branch on it.'],
            ['`title`', 'Short summary of the type', 'Same for each occurrence of the type'],
            ['`status`', 'The HTTP status code', 'Same as the status line'],
            ['`detail`', 'Text about this occurrence', 'For humans. No stack trace, SQL, or internal hostnames.'],
            ['`instance`', 'URI of this occurrence', 'Joins the response to the logs, for example a request ID'],
          ],
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'Raw exception text in `detail` exposes table names, SQL, file paths, and internal addresses to every caller. Log the full error with the `instance` ID, and send a fixed text to the client.',
        },
        {
          kind: 'p',
          text: 'Clients branch on the {{term:problem-type|problem type}}, never on `detail`. A new wording of `detail` must not break a client. A changed `type` is a breaking change.',
        },
      ],
    },
    {
      id: '06.3.s3',
      heading: 'Rate-limit responses',
      blocks: [
        {
          kind: 'p',
          text: '{{term:status-429|429 Too Many Requests}} means "this client is over its limit". 503 Service Unavailable means "the service is overloaded for all clients". Both send {{term:retry-after|Retry-After}}, in seconds or as an HTTP date.',
        },
        {
          kind: 'p',
          text: '{{term:rate-limit-headers|Rate-limit headers}} tell a client its remaining quota before it hits the limit. Common names are `X-RateLimit-Limit`, `X-RateLimit-Remaining`, and `X-RateLimit-Reset`. `RateLimit` and `RateLimit-Policy` are an IETF draft, so check its status before a spec cites it.',
        },
        { kind: 'diagram', diagramId: 'd06-3-retry-storm', caption: 'Step through the scenario: a lower limit and a 429 with no delay.' },
        {
          kind: 'ask',
          question: 'Gateway traffic grows from 100 to 480 requests/s. Why does the service not see any of the growth?',
          answer:
            'The gateway rejects the extra requests before they reach the service. The service gets the 20 requests/s that the limit allows. The storm is visible only in the gateway metrics: `Count` and `4XXError`.',
        },
        {
          kind: 'p',
          text: 'The contract also states the client rule: wait at least `Retry-After`, add jitter, and stop after a fixed number of attempts. Lesson 05.7 teaches the rule. The contract makes it part of the API.',
        },
      ],
    },
    {
      id: '06.3.s4',
      heading: 'Errors that the service does not write',
      blocks: [
        {
          kind: 'p',
          text: 'The gateway, the load balancer, and proxies write their own error bodies. These are {{term:gateway-response|gateway responses}}. API Gateway sends `{"message": "Too Many Requests"}` for a throttle and `{"message": "Endpoint request timed out"}` for a 504. A load balancer sends an HTML page for 502.',
        },
        { kind: 'diagram', diagramId: 'd06-3-error-sources', caption: 'Each hop can end the request with its own body.' },
        {
          kind: 'p',
          text: 'The contract lists these shapes, or the team changes them. In an API Gateway REST API, a gateway response can set a Problem Details body template and static headers, such as `Retry-After`, per response type.',
        },
      ],
    },
  ],
  worked: {
    title: 'Write the error contract for POST /v1/orders',
    problem: [
      {
        kind: 'p',
        text: 'Write the error contract for `POST /v1/orders`. The service validates the body, checks stock, and calls a payment provider. The route sits behind API Gateway with a usage-plan limit per partner. Clients send an `Idempotency-Key` header.',
      },
    ],
    steps: [
      {
        text: 'List the outcomes: malformed JSON, a broken field rule, a missing token, and no stock. Then: over the limit, overloaded, provider timeout, and an unhandled fault.',
        fade: 0,
      },
      {
        text: 'Assign the status codes: 400, 422, 401, 409, 429, 503, 504, and 500.',
        fade: 0,
      },
      {
        text: 'Assign the class and the client action. 400, 422, 401, and 409 are client errors: change the request. 429 and 503 are retryable: wait. 504 and 500 are server errors with an unknown outcome: retry only with the same idempotency key.',
        fade: 1,
      },
      {
        text: 'Write a stable `type` for each outcome under `https://api.shop.example/problems/`: `malformed-body`, `validation-failed`, `unauthenticated`, `out-of-stock`, `rate-limited`, `overloaded`, `payment-timeout`, `internal-error`.',
        fade: 1,
      },
      {
        text: 'Add the delay rule. API Gateway writes the 429, so its `Retry-After` is a fixed value: 1 s. 503 sends `Retry-After: 2`. Clients wait at least that long, add jitter, and stop after 4 attempts.',
        fade: 2,
      },
      {
        text: 'Add the gateway shapes: set the THROTTLED and INTEGRATION_TIMEOUT gateway responses to Problem Details with `Retry-After`. Document the HTML 502 of the load balancer as "server error, no body contract".',
        fade: 2,
      },
    ],
    result:
      'Eight outcomes, each with a status, a class, a stable type, and a client action. The two retryable codes carry a delay, and the gateway errors use the same shape as the service errors.',
  },
  failureModes: [
    {
      title: 'Validation error returned as 500',
      symptom: 'Clients retry a request that cannot succeed. The 5xx alert fires, but the service is healthy.',
      signals:
        'The API Gateway `5XXError` count rises while `IntegrationLatency` stays flat. The same request body appears five or six times in the logs within 30 s.',
      fix: 'Return 400 or 422 with a problem type for each validation rule. Add a contract test for each documented error.',
    },
    {
      title: '429 with no Retry-After',
      symptom: 'Clients retry together with no delay. The partner sees an outage, but the service is idle.',
      signals:
        'The gateway 429 count is many times the accepted count: about 460 against 20 requests/s. The request rate rises while the accepted rate stays flat.',
      fix: 'Send `Retry-After` on every 429. The contract tells clients to wait at least that long, add jitter, and limit the attempts.',
    },
    {
      title: 'Gateway error body not in the contract',
      symptom: 'The client error parser fails, so the client treats the error as unknown and shows no useful action.',
      signals:
        'Client logs show `problem body parse failed` only on 429 and 504 responses. The bodies are `{"message": ...}` from the gateway.',
      fix: 'Change the gateway responses to Problem Details, or document both shapes in the contract.',
    },
  ],
  drill: {
    id: '06.3.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b'],
    prompt: 'An agent wrote the error handling for the orders service. Review it against the error contract rules. Mark each line that has a defect.',
    artifact: {
      title: 'orders/errors.ts and orders/routes.ts (agent output)',
      language: 'ts',
      lines: [
        '// orders/routes.ts (Express 5: a rejected promise goes to errorHandler)',
        "router.post('/v1/orders', rateLimit, async (req, res) => {",
        '  const input = OrderCreate.parse(req.body); // zod: throws ZodError on invalid input',
        '  const order = await orders.create(req.accountId, input);',
        "  res.status(201).location(`/v1/orders/${order.id}`).json(order);",
        '});',
        '',
        '// orders/errors.ts',
        "import type { ErrorRequestHandler } from 'express';",
        "import { logger } from './logger';",
        '',
        "const TYPE = 'https://api.shop.example/problems';",
        '',
        'export class NotFoundError extends Error {}',
        'export class RateLimitedError extends Error {',
        "  constructor(public retryAfterSec: number) { super('rate limited'); }",
        '}',
        '',
        'export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {',
        '  const instance = `urn:request:${req.id}`;',
        '  if (err instanceof NotFoundError) {',
        "    return res.status(404).type('application/problem+json').json({",
        "      type: `${TYPE}/order-not-found`, title: 'Order not found', status: 404, instance,",
        '    });',
        '  }',
        '  if (err instanceof RateLimitedError) {',
        "    return res.status(429).type('application/problem+json').json({",
        "      type: `${TYPE}/rate-limited`, title: 'Too many requests', status: 429, instance,",
        '    });',
        '  }',
        "  logger.error({ err, instance }, 'request failed');",
        "  return res.status(500).type('application/problem+json').json({",
        '    type: `${TYPE}/internal-error`,',
        "    title: 'Internal error',",
        '    status: 500,',
        '    detail: err.message,',
        '    instance,',
        '  });',
        '};',
      ],
    },
    defects: [
      {
        lines: [3, 32],
        title: 'Validation errors fall through to 500',
        why: '`OrderCreate.parse` throws `ZodError`, and no branch handles it. Every invalid body becomes a 500. Clients and SDKs retry 5xx, so each invalid request is sent several times and can never succeed.',
        fix: 'Add a branch for `ZodError` before the fallback. Return 422 with type `validation-failed` and an `errors` list built from the zod issues.',
      },
      {
        lines: [27, 28],
        title: '429 without Retry-After',
        why: 'The error object has `retryAfterSec`, but the handler does not send it. Clients get no delay, so they retry at once and multiply the traffic.',
        fix: "Call `res.set('Retry-After', String(err.retryAfterSec))` before the 429 body. Add the limit headers if the contract has them.",
      },
      {
        lines: [36],
        title: 'Raw error text in detail',
        why: 'For a database error, `err.message` contains text such as `duplicate key value violates unique constraint "orders_pkey"` or `connect ECONNREFUSED 10.0.3.17:5432`. Every caller sees table names and internal addresses. It is also unstable text that clients start to parse.',
        fix: "Send a fixed `detail`, such as 'An internal error occurred. Quote the instance ID.' Keep the full error only in the log line, which has the same `instance`.",
      },
    ],
    decoys: [
      {
        lines: [22, 23],
        why: 'A missing order returns 404 with the stable type `order-not-found` and Problem Details. This is correct.',
      },
      {
        lines: [31],
        why: 'Logging the full error with the `instance` ID is correct. The log is internal, and the ID joins the client report to it.',
      },
    ],
    explanation:
      'The handler looks complete: it uses Problem Details and stable types. The defects are in what it leaves out or lets through: a missing branch, a missing header, and an unsafe field. Each one changes client behavior or exposes internals.',
  },
  retrieval: [
    {
      id: '06.3.r1',
      type: 'drill',
      exercise: 'drill',
      proofs: ['e', 'a'],
      prompt:
        'Incident drill. At 10:25, a partner reports "your API is down". You have the API Gateway metrics and logs. Find the cause and select the first action. Each step has a hint that you can open.',
      steps: [
        {
          id: 's1',
          situation: [
            {
              kind: 'metric',
              chart: {
                title: 'API Gateway access logs (Logs Insights), apiKey = k7p2',
                unit: 'requests/s',
                x: ['10:00', '10:05', '10:10', '10:15', '10:20', '10:25'],
                series: [
                  { label: 'All requests', points: [100, 101, 99, 312, 471, 482] },
                  { label: 'Status 429', points: [0, 1, 1, 292, 451, 462] },
                  { label: 'Accepted (not 429)', points: [100, 100, 98, 20, 20, 20] },
                ],
              },
            },
            {
              kind: 'artifact',
              artifact: {
                title: 'partner client log, attached to the ticket',
                language: 'log',
                lines: [
                  '2026-11-30T10:14:02.112Z WARN orders-sync POST /v1/orders idem=po-55120 attempt=1 status=429 body={"message":"Too Many Requests"}',
                  '2026-11-30T10:14:02.131Z WARN orders-sync POST /v1/orders idem=po-55120 attempt=2 status=429 body={"message":"Too Many Requests"}',
                  '2026-11-30T10:14:02.149Z WARN orders-sync POST /v1/orders idem=po-55120 attempt=3 status=429 body={"message":"Too Many Requests"}',
                  '2026-11-30T10:14:02.170Z WARN orders-sync POST /v1/orders idem=po-55120 attempt=4 status=429 body={"message":"Too Many Requests"}',
                ],
              },
            },
            {
              kind: 'ask',
              question: 'Hint',
              answer: 'Compare the accepted rate with the total rate. Then look at the time between the attempts of one idempotency key.',
            },
          ],
          prompt: 'What is happening?',
          options: [
            {
              id: 'a',
              text: 'A retry storm: the limit dropped to 20 requests/s, and the partner retries each 429 at once with no delay.',
              correct: true,
              why: 'The accepted rate is flat at the new limit. One idempotency key has four attempts within 60 ms, which is an immediate retry.',
            },
            {
              id: 'b',
              text: 'An attack from many sources on the orders endpoint.',
              correct: false,
              why: 'All requests use one API key, and one key repeats the same idempotency key. That is one client that retries, not an attack.',
            },
            {
              id: 'c',
              text: 'The orders service is overloaded and rejects requests.',
              correct: false,
              why: 'An overloaded service shows higher latency and 5xx errors. Here the accepted rate is a flat 20 requests/s, which is the limit, not a capacity curve.',
            },
            {
              id: 'd',
              text: 'The API Gateway regional account limit is reached.',
              correct: false,
              why: 'The default account limit is 10,000 requests/s per Region. 480 requests/s is far below it. An account throttle also affects all clients, not one API key.',
            },
          ],
        },
        {
          id: 's2',
          situation: [
            {
              kind: 'p',
              text: 'The change log shows: "10:12 usage plan `partner-gold` throttle changed from 100 to 20 requests/s (capacity review)". The service CPU is 22%. The partner client cannot be changed today.',
            },
            {
              kind: 'ask',
              question: 'Hint',
              answer: 'Find the fastest reversible action that stops the 429 loop. Ask if the action changes the 429 count.',
            },
          ],
          prompt: 'What do you do first?',
          options: [
            {
              id: 'a',
              text: 'Set the partner throttle back to 100 requests/s for now. Then add `Retry-After` to the THROTTLED gateway response, and agree a new limit with the partner.',
              correct: true,
              why: 'The limit change at 10:12 is the trigger. Reverting it stops the storm in minutes, and the service has capacity. The contract fix follows.',
            },
            {
              id: 'b',
              text: 'Add service instances to absorb the load.',
              correct: false,
              why: 'The service gets only 20 requests/s and runs at 22% CPU. More instances do not change the gateway limit, so the 429 count stays the same.',
            },
            {
              id: 'c',
              text: 'Lower the partner limit to 5 requests/s to protect the gateway.',
              correct: false,
              why: 'A lower limit rejects more originals, and each one returns five times. The storm grows.',
            },
            {
              id: 'd',
              text: 'Block the partner API key until the partner fixes its client.',
              correct: false,
              why: 'It stops the storm, but it turns a partial outage into a full outage for the partner. Use it only if the traffic threatens other clients.',
            },
          ],
        },
        {
          id: 's3',
          situation: [
            {
              kind: 'artifact',
              artifact: {
                title: 'orders service log, 10:31',
                language: 'log',
                lines: [
                  '{"level":"error","time":"2026-11-30T10:31:07.402Z","status":500,"route":"POST /v1/orders","err":"ZodError: items.0.quantity: Number must be greater than or equal to 1","idem":"po-55311"}',
                  '{"level":"error","time":"2026-11-30T10:31:07.655Z","status":500,"route":"POST /v1/orders","err":"ZodError: items.0.quantity: Number must be greater than or equal to 1","idem":"po-55311"}',
                  '{"level":"error","time":"2026-11-30T10:31:08.170Z","status":500,"route":"POST /v1/orders","err":"ZodError: items.0.quantity: Number must be greater than or equal to 1","idem":"po-55311"}',
                ],
              },
            },
            {
              kind: 'ask',
              question: 'Hint',
              answer: 'The error is about the request body. Ask what the status code tells the client to do.',
            },
          ],
          prompt: 'The storm stopped, but a steady stream of 500s remains. What is the contract fix?',
          options: [
            {
              id: 'a',
              text: 'Return 422 with type `validation-failed` for zod errors. The partner client then stops retrying them.',
              correct: true,
              why: 'The body is invalid, so a retry cannot succeed. A 4xx tells the client to fix the request, and its retry policy skips it.',
            },
            {
              id: 'b',
              text: 'Return 503 with `Retry-After`, so the partner waits longer between attempts.',
              correct: false,
              why: 'The client still retries a request that cannot succeed, only slower. The status class is wrong.',
            },
            {
              id: 'c',
              text: 'Ask the partner to stop retrying 500.',
              correct: false,
              why: 'Retrying 500 with a key is correct for real server faults. The server sends the wrong class here.',
            },
            {
              id: 'd',
              text: 'Restart the orders pods to clear the errors.',
              correct: false,
              why: 'The errors come from invalid bodies, not from process state. New pods return the same 500 for the same body.',
            },
          ],
        },
      ],
      debrief: [
        'Gateway access logs, grouped by API key, found the cause: total traffic grew while the accepted rate stayed at the new limit.',
        'The partner log showed four attempts of one idempotency key within 60 ms, which proves immediate retries.',
        'The first action reverted the recent change. The contract fixes followed: `Retry-After` on 429, and 422 for validation errors.',
        'Service metrics showed nothing, because the gateway rejected the storm. Check the gateway first when only one client reports an outage.',
      ],
      explanation:
        'A 429 without a delay and a 500 for a client mistake both tell clients to retry. Fix the trigger first, then fix the contract so that the next limit change does not start a storm.',
    },
    {
      id: '06.3.r2',
      type: 'written',
      exercise: 'spec',
      proofs: ['c'],
      prompt:
        'Write the error contract for `POST /v1/refunds`. Outcomes: invalid amount, payment not found, refund larger than the remaining amount, client over its limit, payment provider timeout, and an unhandled fault. Clients send `Idempotency-Key`.',
      modelAnswer: [
        'Invalid amount: 422, type `validation-failed`, `errors` list. Client fixes the request.',
        'Payment not found: 404, type `payment-not-found`. Refund too large: 409, type `refund-exceeds-remaining`. Client reads the payment first.',
        'Over the limit: 429, type `rate-limited`, `Retry-After` in seconds. Client waits, adds jitter, max 4 attempts.',
        'Provider timeout: 504, type `provider-timeout`. Outcome unknown: retry only with the same `Idempotency-Key`.',
        'Unhandled fault: 500, type `internal-error`, fixed `detail`, `instance` = request ID. No exception text.',
        'All bodies are `application/problem+json`. Gateway THROTTLED and INTEGRATION_TIMEOUT responses use the same shape.',
      ],
      rubric: [
        { id: 'r1', text: 'Each outcome has a status code and a stable problem type.' },
        { id: 'r2', text: 'The invalid amount is a 4xx (400 or 422), not a 5xx.' },
        { id: 'r3', text: 'The 429 has `Retry-After` and a client wait rule.' },
        { id: 'r4', text: 'The timeout says the outcome is unknown and allows a retry only with the same idempotency key.' },
        { id: 'r5', text: '`detail` has no exception text, and `instance` joins the response to the logs.' },
        { id: 'r6', text: 'The gateway-written errors are listed or changed to the same shape.' },
      ],
      passCount: 4,
      explanation:
        'An error contract is complete when each outcome tells the client exactly one next action. Retryable errors carry a delay, and unknown outcomes require the idempotency key.',
    },
    {
      id: '06.3.r3',
      type: 'choice',
      exercise: 'tradeoff',
      justify: true,
      proofs: ['c'],
      prompt:
        'The database pool of the orders service is full for all clients during a traffic peak. No single client is over its quota. Which response should the service send while the pool is full?',
      options: [
        {
          id: 'a',
          text: '503 Service Unavailable with `Retry-After: 2` and type `overloaded`.',
          correct: true,
          why: '503 says the service as a whole cannot accept work now. Every client backs off, which lowers the load on the shared pool.',
        },
        {
          id: 'b',
          text: '429 Too Many Requests with `Retry-After: 2`.',
          correct: false,
          why: '429 tells one client that it is over its own limit. Clients may lower their own quota settings or open a quota ticket for a problem that is not theirs.',
        },
        {
          id: 'c',
          text: '500 Internal Server Error.',
          correct: false,
          why: '500 gives no delay and says "fault". Clients retry with their default backoff, which keeps the pool full.',
        },
        {
          id: 'd',
          text: 'Hold the request until a pool slot is free, with no limit.',
          correct: false,
          why: 'Requests queue until the gateway returns 504. The work continues after the 504, and the clients retry on top of it.',
        },
      ],
      explanation:
        'Choose the code by the scope of the problem. One client over its limit gets 429. A full shared resource gives 503. Both carry `Retry-After`.',
    },
    {
      id: '06.3.r4',
      type: 'choice',
      exercise: 'review',
      proofs: ['b'],
      prompt:
        'A partner SDK logs `problem body parse failed` on some errors. Its parser expects `application/problem+json`. The failures happen only on 429 and 504 responses. What is the most probable cause?',
      options: [
        {
          id: 'a',
          text: 'API Gateway writes those responses itself, with a `{"message": ...}` body that the contract does not list.',
          correct: true,
          why: 'Throttles and integration timeouts end at the gateway. Its default bodies are not Problem Details.',
        },
        {
          id: 'b',
          text: 'The service writes a wrong `Content-Type` on 429 and 504.',
          correct: false,
          why: 'For these two codes, the request usually never reaches the service, or the gateway answered before the service did.',
        },
        {
          id: 'c',
          text: 'The partner SDK has a bug in its JSON parser.',
          correct: false,
          why: 'The parser works for all other errors. The pattern by status code points to a different source of the body.',
        },
        {
          id: 'd',
          text: 'The network corrupts large error bodies.',
          correct: false,
          why: 'TCP and TLS detect corruption. The gateway bodies are small, and the failure follows the status code, not the size.',
        },
      ],
      explanation:
        'Each hop that can end a request writes its own body. The contract lists every shape, or the team changes the gateway responses to match.',
    },
    {
      id: '06.3.r5',
      type: 'match',
      exercise: 'recall',
      proofs: ['c'],
      prompt: 'Match each response to the action that the error contract tells the client to take.',
      pairs: [
        { id: 'a', left: '422 with type `validation-failed`', right: 'Fix the request. Do not send it again unchanged.' },
        { id: 'b', left: '429 with `Retry-After: 3`', right: 'Wait at least 3 s, add jitter, then retry.' },
        { id: 'c', left: '504 on `POST /v1/payments` with an idempotency key', right: 'Retry with the same key. The outcome is unknown.' },
        { id: 'd', left: '409 with type `order-already-shipped`', right: 'Read the current state. The same request fails again.' },
        { id: 'e', left: '503 with `Retry-After: 2` and type `overloaded`', right: 'Wait at least 2 s. The service is busy for all clients.' },
      ],
      explanation:
        'The status class and the problem type together give one action. The client never needs to read `detail` to decide.',
    },
    {
      id: '06.3.r6',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d', 'a'],
      prompt:
        'A partner sends 100 requests/s. Its limit drops to 20 requests/s. The gateway sends 429 with no delay, and the client retries each 429 at once, up to five times. Estimate the request rate at the gateway.',
      unit: 'requests/s',
      answer: 500,
      tolerance: { kind: 'ratio', factor: 2 },
      steps: [
        'The gateway accepts 20 of the 100 originals each second. 80 get 429.',
        'Each rejected original comes back five times. The limit is already used, so the retries also get 429: 80 × 5 = 400 retries/s.',
        'Total: 100 originals + 400 retries = about 500 requests/s. Some retries win a free slot, so the measured value is a little lower, about 480.',
      ],
      explanation:
        'Immediate retries multiply the rejected share of the traffic by the attempt count. A `Retry-After` and a backoff rule keep the rate near the limit.',
    },
  ],
  checklist: [
    'Each error has a status code, a stable problem `type`, and one client action.',
    'Validation errors return 400 or 422, never a 5xx.',
    '429 and 503 send `Retry-After`, and the contract states the client wait rule.',
    '`detail` has no stack trace, SQL, or internal names. The `instance` ID joins the response to the logs.',
    'The contract lists the error shapes that the gateway and the load balancer write, or changes them to Problem Details.',
  ],
  glossary: [
    'error-contract',
    'client-error',
    'server-error',
    'retryable-error',
    'problem-details',
    'problem-type',
    'status-429',
    'rate-limit-headers',
    'gateway-response',
  ],
};
