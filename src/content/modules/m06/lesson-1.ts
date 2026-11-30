import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'non-goal',
    term: 'Non-goal',
    definition:
      'A line in a spec that names a thing the change must not do or build. It stops an agent from adding scope that nobody reviewed, for example "no CSV export in v1".',
  },
  {
    id: 'spec-constraint',
    term: 'Constraint (in a spec)',
    definition:
      'A fixed condition that the solution must respect. Examples are a limit, a timeout, a required data store, or a rule that must not change. The agent cannot trade a constraint away.',
  },
  {
    id: 'numeric-limit',
    term: 'Numeric limit',
    definition:
      'A limit in a spec with a number and a unit, for example "max 200 items per response" or "p99 < 300 ms at 50 requests/s". A limit without a number cannot fail a test.',
  },
  {
    id: 'open-question',
    term: 'Open question',
    definition:
      'A line in a spec that tells the agent to ask before it decides. It marks a decision that the lead has not made, so that the agent does not fill the gap with a default.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd06-1-spec-loop',
    title: 'The spec loop between a lead and an agent',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'lead', kind: 'process', label: 'Lead', sub: 'owns the intent', col: 0, row: 0 },
      { id: 'spec', kind: 'process', label: 'Spec', sub: 'written input', col: 1, row: 0 },
      { id: 'agent', kind: 'process', label: 'Agent', sub: 'fills each gap', col: 2, row: 0 },
      { id: 'art', kind: 'process', label: 'Artifact', sub: 'code, config, doc', col: 3, row: 0 },
      { id: 'checks', kind: 'note', label: 'Checks', sub: 'acceptance checks', col: 1, row: 1 },
      { id: 'review', kind: 'process', label: 'Review', sub: 'compare to checks', col: 2, row: 1 },
    ],
    edges: [
      { id: 'e1', from: 'lead', to: 'spec', kind: 'sync', label: 'writes' },
      { id: 'e2', from: 'spec', to: 'agent', kind: 'sync', label: 'input' },
      { id: 'e3', from: 'agent', to: 'art', kind: 'sync', label: 'builds' },
      { id: 'e4', from: 'art', to: 'review', kind: 'sync', label: 'checked by' },
      { id: 'e5', from: 'checks', to: 'review', kind: 'sync', label: 'compare' },
      { id: 'e6', from: 'review', to: 'agent', kind: 'sync', label: 'findings' },
      { id: 'e7', from: 'spec', to: 'checks', kind: 'link', label: 'contains' },
    ],
    steps: [
      {
        caption: 'The lead writes the spec. Every decision that the lead does not write down is still open.',
        active: ['lead', 'spec', 'e1'],
        packet: 'e1',
      },
      {
        caption: 'The agent reads the spec. For each open decision, it uses a default: usually the happy path with no limits.',
        active: ['spec', 'agent', 'e2'],
        packet: 'e2',
      },
      {
        caption: 'The agent builds the artifact. It looks complete, because the agent filled every gap.',
        active: ['agent', 'art', 'e3'],
        packet: 'e3',
      },
      {
        caption: 'The review compares the artifact with the acceptance checks of the spec. A failed check is a finding.',
        active: ['art', 'review', 'checks', 'e4', 'e5'],
        packet: 'e5',
      },
      {
        caption: 'Without acceptance checks, the review has nothing to compare against. The reviewer judges taste, and the default limits pass.',
        active: ['review', 'checks'],
        failed: ['checks', 'e5'],
      },
      {
        caption: 'The findings go back to the agent. The loop ends when every check passes.',
        active: ['review', 'agent', 'e6'],
        packet: 'e6',
      },
    ],
  },
  {
    id: 'd06-1-timeout-budget',
    title: 'Timeouts in a spec: each inner hop is shorter',
    cols: 4,
    rows: 1,
    nodes: [
      { id: 'cl', kind: 'client', label: 'Client', sub: 'timeout 30 s', col: 0, row: 0 },
      { id: 'gw', kind: 'balancer', label: 'API Gateway', sub: 'integration 29 s', col: 1, row: 0 },
      { id: 'svc', kind: 'service', label: 'Orders svc', sub: 'deadline 25 s', col: 2, row: 0 },
      { id: 'pg', kind: 'datastore', label: 'PostgreSQL', sub: 'statement 5 s', col: 3, row: 0 },
    ],
    edges: [
      { id: 't1', from: 'cl', to: 'gw', kind: 'sync', label: 'waits 30 s' },
      { id: 't2', from: 'gw', to: 'svc', kind: 'sync', label: 'waits 29 s' },
      { id: 't3', from: 'svc', to: 'pg', kind: 'sync', label: 'waits 5 s' },
    ],
    steps: [
      {
        caption: 'The client waits 30 s. API Gateway waits 29 s for the service. The gateway answers first, so the client gets a clear 504, not its own timeout.',
        active: ['cl', 'gw', 't1', 't2'],
        packet: 't1',
      },
      {
        caption: 'The service stops its own work at 25 s and returns an error. The gateway still waits, so the client gets the service error body.',
        active: ['gw', 'svc', 't2'],
        packet: 't2',
      },
      {
        caption: 'PostgreSQL cancels a statement after 5 s. The service can still answer inside its deadline.',
        active: ['svc', 'pg', 't3'],
        packet: 't3',
      },
      {
        caption: 'Defect: the service has no deadline and the query runs 41 s. The gateway returns 504 at 29 s, and the service keeps working for nobody.',
        active: ['gw', 'svc', 'pg'],
        failed: ['t2', 'svc'],
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '06.1',
  title: 'Write a spec for an agent: the base template',
  minutes: 25,
  objectives: [
    'Write a spec for one endpoint with scope, non-goals, constraints, failure behavior, numeric limits, and three acceptance checks.',
    'Find a vague requirement in an agent spec. Replace it with a number and a unit, or with a check that can fail.',
    'Set the service timeout lower than the gateway timeout and the client timeout.',
  ],
  pretest: [
    {
      id: '06.1.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A lead asks an agent: "Add an endpoint that exports the orders of a customer." The request states no limits. What does the agent most probably build?',
      options: [
        {
          id: 'a',
          text: 'An endpoint that reads all orders of the customer and returns them in one response, with no page size and no timeout.',
          correct: true,
          why: 'The request names the happy path only. The shortest code that meets it reads everything and returns everything. Each missing limit becomes "no limit".',
        },
        {
          id: 'b',
          text: 'A paged endpoint with a default page size of 100.',
          correct: false,
          why: 'An agent adds paging only when the spec, the codebase, or a framework default asks for it. Do not assume that a limit exists because a careful engineer would add one.',
        },
        {
          id: 'c',
          text: 'An asynchronous export job that writes a file and returns 202.',
          correct: false,
          why: 'This is a larger design with a queue, a worker, and a file store. An agent does not select it without a reason in the spec.',
        },
        {
          id: 'd',
          text: 'Nothing. The agent asks for the limits first.',
          correct: false,
          why: 'An agent asks only when the spec tells it to ask, for example with an open question. Otherwise it decides and continues.',
        },
      ],
      explanation:
        'An agent fills each gap in the spec with a default. For limits, the default is usually no limit. The spec must state the limits, or the review must find their absence.',
    },
    {
      id: '06.1.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'An Amazon API Gateway REST API has the default 29 s integration timeout. The service behind it has no request deadline. One query runs for 41 s. What happens?',
      options: [
        {
          id: 'a',
          text: 'The client gets 504 at 29 s. The service and the database continue to 41 s, and the result goes nowhere.',
          correct: true,
          why: 'The gateway stops waiting, but it does not stop the service. The service has no deadline, so the query continues. This is orphaned work.',
        },
        {
          id: 'b',
          text: 'The gateway waits 41 s and returns the result.',
          correct: false,
          why: 'The integration timeout is a hard limit for each request. The gateway returns `504 {"message": "Endpoint request timed out"}` at 29 s.',
        },
        {
          id: 'c',
          text: 'The service stops the query at 29 s, because the gateway closes the connection.',
          correct: false,
          why: 'Most service frameworks do not cancel a running query when the caller leaves. Cancellation needs a deadline or a check of the closed connection in the code.',
        },
        {
          id: 'd',
          text: 'The client gets 500 at 41 s.',
          correct: false,
          why: 'The gateway answers at 29 s. No response from the service reaches the client after that.',
        },
      ],
      explanation:
        'The inner timeout must be shorter than the outer timeout. A spec states each value, so the agent does not keep the framework default.',
    },
    {
      id: '06.1.p3',
      type: 'choice',
      exercise: 'review',
      prompt: 'Which line from a spec is an acceptance check that can fail?',
      options: [
        {
          id: 'a',
          text: 'Given a customer with 420,000 orders, the first page returns 200 with 50 items, p99 < 300 ms at 50 requests/s.',
          correct: true,
          why: 'It has a given state, an action, and a numeric result. A load test can show that it fails.',
        },
        {
          id: 'b',
          text: 'The endpoint works correctly for all customers.',
          correct: false,
          why: '"Correctly" has no definition. Any result can be called correct, so the check cannot fail.',
        },
        {
          id: 'c',
          text: 'The endpoint is fast.',
          correct: false,
          why: '"Fast" has no number, no percentile, and no load. The agent decides what fast means.',
        },
        {
          id: 'd',
          text: 'The endpoint returns a response.',
          correct: false,
          why: 'A 500 with a stack trace is also a response. This check passes for every outcome.',
        },
      ],
      explanation: 'A check is observable and can fail: given a state, when an action happens, then a result with a number.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'A lead asks an agent for "an endpoint that exports the orders of a customer." The agent returns all orders in one response. The largest customer has 420,000 orders, and the request runs for 41 s.',
    },
    {
      kind: 'p',
      text: 'Amazon API Gateway stops at 29 s and returns `504 {"message": "Endpoint request timed out"}`. The client retries three times, and each retry starts the full query again. The agent code passed review, because nobody had written down what "correct" means.',
    },
  ],
  segments: [
    {
      id: '06.1.s1',
      heading: 'Agents fill gaps with defaults',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:spec}} is the input of the agent and the test of the review. A requirement that the spec does not state becomes the default of the agent. The default is usually the {{term:happy-path|happy path}} with no limits: no page size, no timeout, no error rule.',
        },
        { kind: 'diagram', diagramId: 'd06-1-spec-loop', caption: 'Step through the loop. The failed step shows a review with no checks.' },
        {
          kind: 'ask',
          question: 'The agent code passed review in the scenario. Why did the review not find the missing page size?',
          answer:
            'The review had no check to compare against. The reviewer read clean code that did what the request said. A spec line such as "max 200 items per response" turns the missing limit into a failed check.',
        },
      ],
    },
    {
      id: '06.1.s2',
      heading: 'The base template',
      blocks: [
        {
          kind: 'p',
          text: 'Use the same seven parts for every endpoint spec. A {{term:non-goal}} tells the agent what not to build. An {{term:open-question|open question}} tells the agent to ask before it guesses. A {{term:spec-constraint|constraint}} is a fixed condition that the agent cannot trade away.',
        },
        {
          kind: 'table',
          head: ['Part', 'What it states', 'Example line'],
          rows: [
            ['Scope', 'The one behavior that this change adds', 'Return one page of the orders of a customer, newest first.'],
            ['Non-goals', 'Things that the agent must not build', 'No file export. No totals over all orders.'],
            ['Interface', 'Method, path, parameters, response shape, status codes', '`GET /v1/customers/{id}/orders?limit=50` → 200 `{items, next_cursor}`'],
            ['Constraints', 'Numeric limits, timeouts, stores, rules that must not change', 'Max 200 items per response. Service deadline 10 s.'],
            ['Failure behavior', 'The response for each dependency failure and for a duplicate request', 'PostgreSQL statement timeout → 503 with `Retry-After: 2`.'],
            ['Acceptance checks', 'Observable checks that can fail, one or more on a failure path', 'Given limit=1000, the response has 200 items.'],
            ['Open questions', 'Decisions the agent must ask about first', 'Must cancelled orders appear in the list?'],
          ],
        },
        {
          kind: 'p',
          text: 'The constraints carry the {{term:non-functional-requirement|non-functional requirements}}: latency, size, rate, and timeouts. Lesson 00.1 showed the reviewer view of a spec. This template is the author view: you write it before the agent starts.',
        },
      ],
    },
    {
      id: '06.1.s3',
      heading: 'Numeric limits and the timeout budget',
      blocks: [
        {
          kind: 'p',
          text: 'Each {{term:numeric-limit|numeric limit}} has a number and a unit. "Large customers" and "fast" are not limits. Write each limit so that a test can fail it.',
        },
        {
          kind: 'list',
          items: [
            'Max items per response, for example 200.',
            'Max request and response payload size, for example 1 MB.',
            'Latency as a percentile at a stated rate, for example p99 < 300 ms at 50 requests/s.',
            'Rate limit per client, for example 20 requests/s.',
            'Timeouts for the service and for each dependency, in seconds.',
          ],
        },
        {
          kind: 'p',
          text: 'The spec also sets the {{term:timeout-budget|timeout budget}} from lesson 05.5. The service deadline is shorter than the gateway timeout. The database statement timeout is shorter than the service deadline.',
        },
        { kind: 'diagram', diagramId: 'd06-1-timeout-budget', caption: 'Step through a correct budget, then the defect from the scenario.' },
        {
          kind: 'notice',
          level: 'caution',
          text: 'Amazon API Gateway REST APIs have a default integration timeout of 29 s. A quota increase can raise it for Regional and private APIs. HTTP APIs allow at most 30 s. Read the real value before you write the service deadline.',
        },
      ],
    },
    {
      id: '06.1.s4',
      heading: 'Failure behavior for each dependency',
      blocks: [
        {
          kind: 'p',
          text: 'For each dependency, the spec states the response when the dependency is slow, down, or returns a partial result. It also states the response to a duplicate request. One table row per dependency and failure is enough.',
        },
        {
          kind: 'table',
          head: ['Dependency', 'Failure', 'Response'],
          rows: [
            ['PostgreSQL', 'Statement runs longer than 3 s', '503, type `dependency-timeout`, `Retry-After: 2`'],
            ['PostgreSQL', 'No pool connection within 500 ms', '503, type `overloaded`, `Retry-After: 1`'],
            ['Customer service', 'Customer does not exist', '404, type `customer-not-found`'],
            ['Customer service', 'Timeout after 800 ms', '503, type `dependency-timeout`; no partial page'],
            ['(any)', 'Duplicate request', '`GET` is safe: the repeat returns the same page'],
          ],
        },
        {
          kind: 'ask',
          question: 'What does the agent build if the row for "PostgreSQL statement runs longer than 3 s" is empty?',
          answer:
            'It builds the framework default. Usually there is no statement timeout, so the query waits until the gateway gives up. The unhandled error then becomes a 500, often with a stack trace in the body.',
        },
      ],
    },
    {
      id: '06.1.s5',
      heading: 'Acceptance checks that can fail',
      blocks: [
        {
          kind: 'p',
          text: 'An {{term:acceptance-criterion|acceptance check}} is observable and can fail. It has a given state, an action, and a result with a number. At least one check tests a {{term:failure-path|failure path}}. "Works correctly" and "is fast" are not checks.',
        },
        {
          kind: 'table',
          head: ['Weak check', 'Strong check'],
          rows: [
            ['The endpoint is fast.', 'Given 50 requests/s for 10 min, p99 < 300 ms.'],
            ['Large customers work.', 'Given the customer with 420,000 orders, the first page returns 200 with 50 items in < 300 ms.'],
            ['Errors are handled.', 'Given a 6 s delay injected on PostgreSQL, the response is 503 with type `dependency-timeout` within 3.5 s, with no stack trace.'],
            ['The limit is respected.', 'Given `limit=1000`, the response has exactly 200 items.'],
          ],
        },
        {
          kind: 'notice',
          level: 'note',
          text: 'Use the data volume of the largest real customer in at least one check. Tests with 10 rows pass for every design.',
        },
      ],
    },
  ],
  worked: {
    title: 'Rewrite the export request as a spec',
    problem: [
      {
        kind: 'p',
        text: 'Rewrite the export request from the scenario as a spec for `GET /v1/customers/{id}/orders`. Facts: the largest customer has 420,000 orders. Peak traffic is 50 requests/s. The route sits behind API Gateway with the 29 s timeout. Lesson 06.4 designs the pages. Here the spec states only the page size.',
      },
    ],
    steps: [
      {
        text: 'Scope and non-goals. Scope: return one page of the orders of a customer, newest first. Non-goals: no file export, no totals over all orders, no orders of other customers.',
        fade: 0,
      },
      {
        text: 'Interface: `GET /v1/customers/{id}/orders?limit=50&cursor=...`. The response is 200 with `items` and `next_cursor`. The default limit is 50.',
        fade: 0,
      },
      {
        text: 'Numeric limits: max 200 items per response, and the server clamps larger values. Max response 1 MB. p99 < 300 ms at 50 requests/s. Service deadline 10 s. `statement_timeout` 3 s. Pool acquire timeout 500 ms.',
        fade: 1,
      },
      {
        text: 'Failure behavior: a statement timeout returns 503 with `Retry-After: 2`. A pool timeout returns 503 with `Retry-After: 1`. An unknown customer returns 404. No partial page.',
        fade: 1,
      },
      {
        text: 'Acceptance checks: the largest customer gets 50 items with p99 < 300 ms at 50 requests/s. `limit=1000` returns 200 items. A 6 s delay on PostgreSQL gives 503 within 3.5 s.',
        fade: 2,
      },
      {
        text: 'Open questions: does the support team need all orders in one file? If yes, that is a separate asynchronous export job. Must cancelled orders appear?',
        fade: 0,
      },
    ],
    result:
      'The spec has a bounded response, a timeout budget under the gateway limit, one failure row per dependency, and three checks that can fail. The open question moves the full export out of this endpoint.',
  },
  failureModes: [
    {
      title: 'No upper bound on response size',
      symptom: 'Latency grows with the largest customer. Requests for large customers fail, and client retries repeat the full work.',
      signals:
        'The API Gateway `Latency` histogram has a peak at 29,000 ms. Gateway logs show `504` with `Endpoint request timed out`. Database CPU rises with each retry.',
      fix: 'Write a max items per response in the spec. Add an acceptance check that uses the data volume of the largest customer.',
    },
    {
      title: 'Acceptance checks cover only the happy path',
      symptom: 'The agent tests pass. The first dependency timeout in production returns 500 with a stack trace.',
      signals:
        'The API Gateway `5XXError` rate rises only when the dependency p99 rises. Response bodies contain `TimeoutError` and file paths.',
      fix: 'Write one failure-path check per dependency, with the status code, the problem type, and a time limit.',
    },
    {
      title: 'Service timeout is higher than the gateway timeout',
      symptom: 'The service keeps working after the client got a 504. Client retries add more orphaned work.',
      signals:
        'The service log shows `status=200 duration_ms=34000` for a request that the gateway logged as 504 at 29 s.',
      fix: 'The spec sets the service deadline below 29 s and the database `statement_timeout` below the service deadline.',
    },
  ],
  drill: {
    id: '06.1.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b'],
    prompt:
      'An agent wrote this spec before it writes the code. You must approve it, or report its defects. Mark each line that has a defect.',
    artifact: {
      title: 'specs/invoice-send.md (agent draft v1)',
      language: 'markdown',
      lines: [
        '# Spec: send an invoice by email',
        '',
        '## Scope',
        'Send a finalized invoice to the billing contact of the customer.',
        'Endpoint: POST /v1/invoices/{id}/send. Body: { "to": optional email override }.',
        '',
        '## Non-goals',
        '- No PDF attachment in v1. The email has a link to the hosted invoice page.',
        '- No scheduled or recurring sends.',
        '',
        '## Interface',
        '- 202 Accepted: SES accepted the message. Body: { "send_id": "snd_..." }.',
        '- 404: the invoice does not exist. 409: the invoice is still a draft.',
        '',
        '## Dependencies',
        '- PostgreSQL (invoices, invoice_sends) and Amazon SES (SendEmail API).',
        '',
        '## Constraints',
        '- Must handle invoices with many line items. Should be fast.',
        '- Timeouts: SES call 5 s, service deadline 10 s, API Gateway 29 s.',
        '- Max 10 sends per invoice per day. Over the limit: 429 with Retry-After.',
        '',
        '## Failure behavior',
        '- PostgreSQL unavailable: 503 with Retry-After: 5.',
        '- Duplicate request: same Idempotency-Key within 24 h returns the first 202.',
        '',
        '## Acceptance checks',
        '1. Given a finalized invoice, the endpoint returns 202 and SES gets one SendEmail call.',
        '2. Given a draft invoice, the endpoint returns 409 and SES gets no call.',
        '3. The endpoint returns a response.',
        '',
        '## Open questions',
        '- Must a second send to the same contact within 1 minute be rejected?',
      ],
    },
    defects: [
      {
        lines: [19],
        title: 'Vague limits with no number and no unit',
        why: '"Many line items" and "fast" cannot fail a test. The agent picks its own meaning, and the review has no value to compare against.',
        fix: 'Write numbers: "Invoices with up to 2,000 line items. p99 < 800 ms at 20 requests/s, SES call included."',
      },
      {
        lines: [16, 23],
        title: 'No failure behavior for Amazon SES',
        why: 'SES is a dependency on the request path, but the failure section has no row for it. SES can throttle (`Throttling: Maximum sending rate exceeded`) or time out. A timeout is an unknown outcome: the email may be sent. The agent will return 500 and a retry can send twice.',
        fix: 'Add rows: SES throttling → 503 with `Retry-After: 1`. SES timeout or 5xx → 503, and the send record stays `pending` under the same idempotency key, so a retry does not send a second email.',
      },
      {
        lines: [30],
        title: 'An acceptance check that cannot fail',
        why: 'Every outcome is a response, including a 500 with a stack trace. The check adds no evidence. The spec also has no check on a failure path.',
        fix: 'Replace it with a failure check: "Given SES throttling for 10 s, the endpoint returns 503 with Retry-After. A retry sends no second email."',
      },
    ],
    decoys: [
      {
        lines: [8],
        why: 'This non-goal looks like missing scope, but it is a deliberate decision with a reason: the email links to the hosted page. A non-goal tells the agent what not to build.',
      },
      {
        lines: [20],
        why: 'The timeouts are in the correct order: the SES call (5 s) fits in the service deadline (10 s), and the deadline is below the gateway limit (29 s).',
      },
    ],
    explanation:
      'The spec has the right sections, so it passes a quick read. The defects are absences inside the sections: a limit with no number, a dependency with no failure row, and a check that cannot fail. Each one becomes an agent default in the code.',
  },
  retrieval: [
    {
      id: '06.1.r1',
      type: 'written',
      exercise: 'spec',
      proofs: ['c'],
      prompt:
        'Write a short spec for `GET /v1/products/{id}/reviews`. The service reads PostgreSQL and calls a moderation service for a "hidden" flag. The route sits behind API Gateway with a 29 s timeout. Peak traffic is 200 requests/s. Use the base template.',
      modelAnswer: [
        'Scope: return one page of the visible reviews of a product, newest first. Non-goals: no review writes, no rating average.',
        'Interface: `GET /v1/products/{id}/reviews?limit=20&cursor=...` → 200 `{items, next_cursor}`. Unknown product → 404.',
        'Limits: default 20 items, max 100, clamped. p99 < 250 ms at 200 requests/s. Service deadline 5 s, `statement_timeout` 2 s, moderation call 300 ms.',
        'Failure: PostgreSQL timeout → 503 with `Retry-After: 2`. Moderation timeout → 503; never return reviews whose hidden flag is unknown.',
        'Checks: 200 requests/s for 10 min gives p99 < 250 ms. `limit=500` returns 100 items. A 1 s moderation delay gives 503 within 400 ms.',
        'Open question: is a page without the moderation check acceptable when the moderation service is down?',
      ],
      rubric: [
        { id: 'r1', text: 'States the scope and at least one non-goal.' },
        { id: 'r2', text: 'Each limit has a number and a unit, including a max page size and a latency percentile at a rate.' },
        { id: 'r3', text: 'The service deadline is below 29 s, and the dependency timeouts are below the service deadline.' },
        { id: 'r4', text: 'Has a failure-behavior line for PostgreSQL and for the moderation service.' },
        { id: 'r5', text: 'Has at least three acceptance checks, and at least one tests a failure path.' },
        { id: 'r6', text: 'Has at least one open question for a decision that the lead must make.' },
      ],
      passCount: 4,
      explanation:
        'A spec that an agent can follow states the limits as numbers, the failure response for each dependency, and the checks that prove the result. The open question stops the agent from choosing a risky default alone.',
    },
    {
      id: '06.1.r2',
      type: 'order',
      exercise: 'order',
      proofs: ['a'],
      prompt: 'Put these timeouts in order, from the longest to the shortest, for a correct timeout budget.',
      items: [
        { id: 'a', text: 'The client timeout' },
        { id: 'b', text: 'The API Gateway integration timeout' },
        { id: 'c', text: 'The service request deadline' },
        { id: 'd', text: 'The timeout of one call from the service to a dependency' },
        { id: 'e', text: 'The connection-pool acquire timeout for that call' },
      ],
      explanation:
        'Each inner limit is shorter than the limit of its caller. Then the inner hop gives up first, returns a clear error, and frees its resources before the outer hop stops waiting.',
    },
    {
      id: '06.1.r3',
      type: 'choice',
      exercise: 'review',
      proofs: ['b'],
      prompt:
        'An agent spec says: "The endpoint must handle large customers and should be fast." Which rewrite gives the review a value to check?',
      options: [
        {
          id: 'a',
          text: 'Given the largest customer (420,000 orders), the first page returns 200 with 50 items, p99 < 300 ms at 50 requests/s.',
          correct: true,
          why: 'It names the data volume, the load, the percentile, and the limit. A load test can fail it.',
        },
        {
          id: 'b',
          text: 'The endpoint must scale for large customers and use an index.',
          correct: false,
          why: '"Scale" still has no number. "Use an index" prescribes a solution, but it does not state the result to check.',
        },
        {
          id: 'c',
          text: 'The average latency must be low for all customers.',
          correct: false,
          why: 'An average hides the slow requests of large customers, and "low" has no number.',
        },
        {
          id: 'd',
          text: 'The agent must write performance tests.',
          correct: false,
          why: 'Tests with no target value pass for any result. The spec must state the target.',
        },
      ],
      explanation:
        'Replace each vague word with a given state, a load, a percentile, and a number. Then the review compares a measurement with a value.',
    },
    {
      id: '06.1.r4',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'An API Gateway log shows `504` at 29 s for a request. The service log for the same request ID shows `status=200 duration_ms=34000`. What does this tell you?',
      options: [
        {
          id: 'a',
          text: 'The service deadline is longer than the gateway timeout. The service did 5 s of work after the client already had a 504.',
          correct: true,
          why: 'The gateway stopped at 29 s. The service had no shorter deadline, so it finished at 34 s, and nobody received the result.',
        },
        {
          id: 'b',
          text: 'The client received the 200, and the gateway log is wrong.',
          correct: false,
          why: 'The gateway is the only path to the client. After the 504, the service response has no receiver.',
        },
        {
          id: 'c',
          text: 'The network between the gateway and the service lost 5 s.',
          correct: false,
          why: 'The service measured 34 s of its own work. The duration in the service log does not include network time before the request arrived.',
        },
        {
          id: 'd',
          text: 'The gateway timeout is too short. Raise it to 60 s.',
          correct: false,
          why: 'REST API integration timeouts above 29 s need a quota increase, and longer waits hold more connections. Bound the work first: page size, statement timeout, and a service deadline below 29 s.',
        },
      ],
      explanation:
        'Two log lines with different outcomes for one request show orphaned work. The fix is a deadline order in the spec, not a longer outer timeout.',
    },
    {
      id: '06.1.r5',
      type: 'defect',
      exercise: 'review',
      proofs: ['b'],
      prompt:
        'Review this part of an agent spec for `GET /v1/accounts/{id}/statements`. The route sits behind API Gateway with a 29 s timeout. Mark each line that has a defect. If you find no defect, approve it.',
      artifact: {
        title: 'specs/statements.md (excerpt)',
        language: 'markdown',
        lines: [
          '## Non-goals',
          '- No PDF rendering. No total count of statements in the response.',
          '',
          '## Constraints',
          '- Default 25 items per response, max 100. Larger values are clamped to 100.',
          '- p99 < 400 ms at 80 requests/s. Response max 512 KB.',
          '- Service deadline 8 s. PostgreSQL statement_timeout 2 s. Pool acquire 300 ms.',
          '',
          '## Failure behavior',
          '- PostgreSQL statement timeout: 503, type dependency-timeout, Retry-After: 2.',
          '- No pool connection within 300 ms: 503, type overloaded, Retry-After: 1.',
          '- Unknown account: 404, type account-not-found.',
          '',
          '## Acceptance checks',
          '1. Given the largest account (90,000 statements), page 1 has 25 items, p99 < 400 ms at 80 requests/s.',
          '2. Given limit=1000, the response has 100 items.',
          '3. Given a 5 s delay injected on PostgreSQL, the response is 503 within 2.5 s.',
        ],
      },
      defects: [],
      explanation:
        'Approve. The limits have numbers and units, and the timeouts are in order (2 s < 8 s < 29 s). Each dependency has a failure row, and check 3 tests a failure path. Line 2 looks like missing scope, but "no total count" is a valid non-goal: a count reads every matching row. Line 15 uses the largest real account, which is correct.',
    },
  ],
  checklist: [
    'Each limit has a number and a unit: items per response, payload size, latency percentile at a rate, rate limit, timeouts.',
    'Each dependency has a failure-behavior line with a status code, and the spec states the response to a duplicate request.',
    'The spec has at least three acceptance checks. At least one tests a failure path, and each check can fail.',
    'The non-goals list the things that the agent must not build.',
    'The service deadline is lower than the gateway and client timeouts, and the database timeout is lower than the service deadline.',
    'Open questions mark the decisions that the agent must ask about, not guess.',
  ],
  glossary: ['non-goal', 'spec-constraint', 'numeric-limit', 'open-question'],
};
