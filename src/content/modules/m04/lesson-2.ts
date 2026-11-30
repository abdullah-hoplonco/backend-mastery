import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const diagrams: Diagram[] = [
  {
    id: 'd04-status-origin',
    title: 'Which hop makes each 5xx code',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'cl', kind: 'client', label: 'API client', sub: 'partner SDK', col: 0, row: 0 },
      { id: 'lb', kind: 'balancer', label: 'ALB', sub: 'idle timeout 60s', col: 1, row: 0 },
      { id: 'svc', kind: 'service', label: 'payments-api', sub: '3 targets', col: 2, row: 0 },
      { id: 'proc', kind: 'external', label: 'card processor', sub: 'timeout 10s', col: 3, row: 0 },
      { id: 'n1', kind: 'note', label: 'LB makes 502-504', sub: 'ELB_5XX metric', col: 1, row: 1 },
      { id: 'n2', kind: 'note', label: 'svc makes 500', sub: 'Target_5XX metric', col: 2, row: 1 },
    ],
    edges: [
      { id: 'e1', from: 'cl', to: 'lb', kind: 'sync', label: 'request' },
      { id: 'e2', from: 'lb', to: 'svc', kind: 'sync', label: 'forward' },
      { id: 'e3', from: 'svc', to: 'proc', kind: 'sync', label: 'charge' },
      { id: 'e4', from: 'svc', to: 'lb', kind: 'reply', label: 'response', labelSide: 'b' },
      { id: 'e5', from: 'lb', to: 'cl', kind: 'reply', label: 'status', labelSide: 'b' },
    ],
    steps: [
      {
        caption: 'The handler throws an exception. payments-api returns 500. The ALB passes the 500 to the client and counts it as a target 5xx.',
        active: ['svc', 'e4', 'lb', 'n2'],
        packet: 'e4',
      },
      {
        caption: 'The service process crashes in the middle of a response. The ALB gets a reset instead of a valid response and returns 502.',
        active: ['lb', 'e5', 'n1'],
        failed: ['svc'],
        packet: 'e5',
      },
      {
        caption: 'The service accepts the request but sends nothing before the ALB timeout. The ALB returns 504.',
        active: ['lb', 'svc', 'n1'],
        failed: ['e2'],
      },
      {
        caption: 'The target group has no registered targets, for example after a failed deploy. The ALB has nowhere to send the request and returns 503.',
        active: ['lb', 'n1'],
        failed: ['svc'],
      },
      {
        caption: 'The card processor does not answer in 10 s. payments-api acts as a gateway here, so it returns 504, not 200 with an error body.',
        active: ['svc', 'e3', 'e4'],
        failed: ['proc'],
        packet: 'e4',
      },
    ],
  },
];

export const glossary: GlossaryTerm[] = [
  {
    id: 'status-code',
    term: 'Status code',
    definition:
      'The three-digit number at the start of an HTTP response. The first digit gives the class: 2xx success, 3xx redirect, 4xx client error, 5xx server error. Balancers, caches, retry logic and alerts read it.',
    aws: 'ALB metrics HTTPCode_Target_5XX_Count and HTTPCode_ELB_5XX_Count',
  },
  {
    id: 'retry-after',
    term: 'Retry-After header',
    definition:
      'A response header that tells the client how long to wait before it sends the request again, in seconds or as a date. Servers send it with 429 and 503.',
  },
];

export const lesson: Lesson = {
  id: '04.2',
  title: 'Status codes as a contract',
  minutes: 22,
  objectives: [
    'Select the correct status code for ten server outcomes. Find wrong codes in an API spec.',
    'Tell which hop produced a 500, 502, 503 or 504 from the balancer metrics and logs.',
    'State the effect of a wrong status code on retries, caches and alerts.',
  ],
  pretest: [
    {
      id: '04.2.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A handler returns `200 OK` with the body `{"status":"error","code":"processor_timeout"}`. Which component on the path sees the failure?',
      options: [
        {
          id: 'a',
          text: 'Only code that parses the body and checks the `status` field.',
          correct: true,
          why: 'Balancers, dashboards, caches and retry logic read the status code. For all of them, this response is a success.',
        },
        {
          id: 'b',
          text: 'The load balancer, because it reads the response body.',
          correct: false,
          why: 'Balancers count status codes. They do not parse bodies. The target 5xx metric stays at zero.',
        },
        {
          id: 'c',
          text: 'The SLO dashboard, because it counts errors in the logs.',
          correct: false,
          why: 'Most SLO error ratios count 5xx responses. A failure in a 200 body does not reach the error budget.',
        },
        {
          id: 'd',
          text: 'The client retry logic, because `processor_timeout` is a known error.',
          correct: false,
          why: 'Generic retry logic retries on status codes such as 503 or 504. It does not read custom error strings.',
        },
      ],
      explanation:
        'The status code is the part of the contract that machines read. An error hidden in a 200 body is invisible to them.',
    },
    {
      id: '04.2.p2',
      type: 'choice',
      exercise: 'recall',
      prompt:
        'A caller sends a valid, unexpired token. The token belongs to a user without the `admin` role, and the endpoint needs that role. Which status code is correct?',
      options: [
        {
          id: 'a',
          text: '`403 Forbidden`',
          correct: true,
          why: 'The server knows who the caller is, and the caller is not permitted. New credentials for the same user do not help.',
        },
        {
          id: 'b',
          text: '`401 Unauthorized`',
          correct: false,
          why: '401 means missing or invalid credentials. Many clients react to 401 with a token refresh and a retry, which fails again.',
        },
        {
          id: 'c',
          text: '`400 Bad Request`',
          correct: false,
          why: 'The request is well formed. 400 hides the real reason and makes the client team search in the wrong place.',
        },
        {
          id: 'd',
          text: '`500 Internal Server Error`',
          correct: false,
          why: 'Nothing failed on the server. A 500 pages on-call and uses the error budget for a normal permission decision.',
        },
      ],
      explanation: '401 asks "who are you?". 403 says "I know who you are, and you may not do this".',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'The SLO dashboard of payments-api shows 99.98% success for the week. In the same week, the finance team finds 4,100 failed charges that customers reported.',
    },
    {
      kind: 'p',
      text: 'The agent-written handler returns `200 OK` with an error object when the card processor times out. The ALB, the dashboard and the client retry logic all read the status code, not the body. So nobody retried, nobody got paged, and the charges failed silently.',
    },
  ],
  segments: [
    {
      id: '04.2.s1',
      heading: 'The status code is for machines',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:status-code}} is the first thing that every machine on the path reads. Many components never read the body at all.',
        },
        {
          kind: 'table',
          head: ['Component', 'What it does with the code'],
          rows: [
            ['Load balancer', 'Counts 5xx per target. AWS ALB reports `HTTPCode_Target_5XX_Count`.'],
            ['Client retry logic', 'Retries 502, 503, 504 and 429. Does not retry most 4xx.'],
            ['Cache', 'Can store 200, 301, 404 and 410 without explicit headers. Stores a 500 only when headers permit it.'],
            ['Alerts and SLO', 'Count 5xx responses as errors against the error budget.'],
          ],
        },
        {
          kind: 'p',
          text: 'The class tells who must act. A 4xx says that the client must change the request. A 5xx says that the server failed, and the same request can succeed later.',
        },
        {
          kind: 'ask',
          question: 'What happens when a handler returns 200 with an error in the body?',
          answer:
            'The balancer, the SLO dashboard and the retry logic all see a success. Nobody retries, and nobody gets paged. A cache can also store the error and serve it to other callers. Only code that parses the body sees the failure.',
        },
      ],
    },
    {
      id: '04.2.s2',
      heading: 'Success and redirect codes',
      blocks: [
        {
          kind: 'table',
          head: ['Code', 'Meaning', 'Contract detail'],
          rows: [
            ['`200 OK`', 'Success, with a body', 'The default success code'],
            ['`201 Created`', 'A new resource exists', 'Send `Location` with the URL of the resource'],
            ['`202 Accepted`', 'The work is queued, not done', 'Send a URL where the client can check the status'],
            ['`204 No Content`', 'Success, no body', 'Common for DELETE and PUT'],
            ['`304 Not Modified`', 'The cached copy is still valid', 'Only for conditional requests (lesson 04.3)'],
            ['`301` / `308`', 'Moved permanently', '308 keeps the method and the body'],
            ['`302` / `307`', 'Moved temporarily', '307 keeps the method and the body'],
          ],
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'RFC 9110 permits clients to change a POST into a GET after a 301 or 302. Many clients do it. Use 307 or 308 when a redirect must keep the method and the body.',
        },
        {
          kind: 'p',
          text: 'A 202 is a promise, not a result. The client must poll the status URL or wait for a callback. Do not return 201 for work that a background job will do later.',
        },
      ],
    },
    {
      id: '04.2.s3',
      heading: 'Client errors: 4xx',
      blocks: [
        {
          kind: 'table',
          head: ['Code', 'Use when', 'Common mistake'],
          rows: [
            ['`400 Bad Request`', 'Malformed syntax, invalid JSON', 'Used for every kind of error'],
            ['`401 Unauthorized`', 'No credentials, or invalid credentials', 'Used for a missing role. No `WWW-Authenticate` header.'],
            ['`403 Forbidden`', 'Valid credentials, no permission', 'Used for an expired token (that is 401)'],
            ['`404 Not Found`', 'No resource, or the caller must not know it exists', 'Different rules on different endpoints'],
            ['`405 Method Not Allowed`', 'The path exists, the method does not', 'No `Allow` header'],
            ['`409 Conflict`', 'A conflict with the current state', 'Used for validation errors'],
            ['`412 Precondition Failed`', '`If-Match` does not match the current version', 'Ignored, so writes overwrite each other'],
            ['`422 Unprocessable Content`', 'Valid JSON, but the values break a rule', 'Returned as 500'],
            ['`429 Too Many Requests`', 'The client exceeded a {{term:rate-limit}}', 'No `Retry-After` header'],
          ],
        },
        {
          kind: 'p',
          text: 'A 4xx tells the client not to repeat the request without a change. Most retry policies do not retry 4xx. The usual exceptions are 408 and 429. For 429, the server sends a {{term:retry-after}} header with the wait time.',
        },
        {
          kind: 'ask',
          question: 'Why is 404 sometimes correct for a resource that exists?',
          answer:
            'A 403 tells the caller that the resource exists. For an order of another tenant, that is an information leak. A 404 hides the existence. Choose one rule for the whole API and write it in the spec.',
        },
      ],
    },
    {
      id: '04.2.s4',
      heading: 'Server errors: find the hop',
      blocks: [
        {
          kind: 'p',
          text: 'On-call engineers use the 5xx code to find the failing hop. Each code points to a different component. Step through the diagram for the five cases.',
        },
        {
          kind: 'diagram',
          diagramId: 'd04-status-origin',
          caption: 'The balancer makes 502, 503 and 504. The service makes 500, and also 502 or 504 when it acts as a gateway to its own dependency.',
        },
        {
          kind: 'table',
          head: ['Code', 'Made by', 'Typical cause'],
          rows: [
            ['`500`', 'The service', 'An unhandled exception in the handler'],
            ['`502`', 'A proxy, balancer, or a service that calls an upstream', 'The upstream closed the connection or sent an invalid response'],
            ['`503`', 'A proxy, balancer or service', 'No target to send to, or the service sheds load'],
            ['`504`', 'A proxy, balancer, or a service that calls an upstream', 'The upstream did not answer before the timeout'],
          ],
        },
        {
          kind: 'p',
          text: 'On AWS ALB, compare `HTTPCode_ELB_5XX_Count` with `HTTPCode_Target_5XX_Count`. The first metric counts codes that the balancer made. The second counts codes that your targets returned.',
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'Do not return 500 for invalid input. It pages on-call, uses the error budget, and makes clients retry a request that always fails.',
        },
        {
          kind: 'notice',
          level: 'note',
          text: 'An ALB returns 503 when its target group has no registered targets. By default, when targets are registered but all fail health checks, the ALB fails open and sends requests to all of them.',
        },
      ],
    },
  ],
  worked: {
    title: 'Assign status codes to ten outcomes of POST /v1/payments',
    problem: [
      {
        kind: 'p',
        text: 'An agent asks you for the status codes of `POST /v1/payments`. The endpoint uses idempotency keys. Assign one code to each outcome.',
      },
      {
        kind: 'list',
        ordered: true,
        items: [
          'A new payment is created.',
          'The payment goes to a manual review queue.',
          'The body is not valid JSON.',
          'The request has no `Authorization` header.',
          'The token is valid but has no `payments:write` scope.',
          'The amount is negative.',
          'The request captures a payment that is already refunded.',
          'The client sent more than 100 requests in one second.',
          'The handler hits a null reference.',
          'The card processor does not answer in 10 s.',
        ],
      },
    ],
    steps: [
      {
        text: 'Sort the outcomes by who must act. The client must change something: 4xx. The server failed: 5xx. Success: 2xx.',
        fade: 0,
      },
      {
        text: 'Success. Outcome 1: `201 Created` with `Location: /v1/payments/pay_81`. Outcome 2: `202 Accepted` with a status URL, because the result is not known yet.',
        fade: 0,
      },
      {
        text: 'The client must fix the request. Outcome 3: 400. Outcome 4: 401. Outcome 5: 403. Outcome 6: 422, because the JSON is valid but the value breaks a rule.',
        fade: 1,
      },
      {
        text: 'Outcome 7 is a conflict with the current state of the payment: 409. A retry of the same request gives the same 409.',
        fade: 1,
      },
      {
        text: 'Outcome 8: 429 with `Retry-After: 1`. The client must wait, then it can send the same request again.',
        fade: 2,
      },
      {
        text: 'Server failures. Outcome 9: 500. Outcome 10: 504, because the service waited for an upstream. The charge state is unknown, so the client must retry with the same idempotency key.',
        fade: 2,
      },
    ],
    result:
      'Ten outcomes, ten codes: 201, 202, 400, 401, 403, 422, 409, 429, 500 and 504. Each code tells the client what to do next: nothing, wait, fix the request, or retry.',
  },
  failureModes: [
    {
      title: 'Errors hidden in 200 responses',
      symptom: 'The SLO dashboard shows no errors, but customers report failed actions. On-call gets no page.',
      signals:
        'ALB `HTTPCode_Target_5XX_Count` stays near zero. The application log has `code=card_processor_timeout` in 4% of requests, all with `status=200`.',
      fix: 'Return 5xx for server-side failures and 4xx for client errors. Add an alert on the error log count until the codes are fixed.',
    },
    {
      title: '500 for client errors',
      symptom: 'On-call gets paged at night for the bad requests of one partner. Retries increase the load.',
      signals:
        'The 5xx ratio rises from 0.1% to 6% right after a partner deploy. All new 500s share one log line: `ValidationError: amount must be > 0`. The request rate from that partner doubles, because its SDK retries every 5xx.',
      fix: 'Map validation errors to 400 or 422 in one error handler. Add a contract test for each documented error.',
    },
    {
      title: '4xx for a temporary failure',
      symptom: 'Work is lost. Clients drop orders that would succeed a few seconds later.',
      signals:
        'The service returns 400 with `reason=lock_timeout` during a database maintenance window. Client logs show `non-retryable status 400, dropping order`.',
      fix: 'Return 503 with `Retry-After` for temporary server conditions. Keep 4xx for problems that the client must fix.',
    },
  ],
  drill: {
    id: '04.2.d',
    proofs: ['b'],
    type: 'defect',
    exercise: 'defect',
    prompt: 'An agent wrote this part of an OpenAPI spec for orders-api. Mark the response codes that break the status-code contract.',
    artifact: {
      title: 'openapi/orders.yaml (agent output)',
      language: 'yaml',
      lines: [
        'openapi: 3.1.0',
        'info: { title: orders-api, version: 1.4.0 }',
        'paths:',
        '  /v1/orders:',
        '    post:',
        '      summary: Create an order and charge the card',
        '      responses:',
        "        '201':",
        '          description: Order created. The Location header has the order URL.',
        "        '200':",
        '          description: Payment failed. Body is { status: "error", reason }.',
        "        '400':",
        '          description: The body is not valid JSON.',
        "        '500':",
        '          description: Validation failed, for example quantity is 0.',
        '  /v1/orders/{id}:',
        '    get:',
        '      responses:',
        "        '200':",
        '          description: The order.',
        "        '404':",
        '          description: No order, or the order belongs to another tenant.',
        '  /v1/admin/refunds:',
        '    post:',
        '      responses:',
        "        '202':",
        '          description: Refund queued. The Location header has the job status URL.',
        "        '401':",
        '          description: The caller is signed in but does not have the admin role.',
        "        '503':",
        '          description: The refund queue is full. The Retry-After header is set.',
      ],
    },
    defects: [
      {
        lines: [10, 11],
        title: 'Payment failure returns 200',
        why: 'Balancers, SLO dashboards and retry logic see a success. Failed payments do not reach alerts, and a cache can store the error.',
        fix: 'Use 422 for a declined card. Some payment APIs use 402 for this. Use 502, 503 or 504 for a processor failure. Document an error body for each.',
      },
      {
        lines: [14, 15],
        title: 'Validation error returns 500',
        why: 'A 500 pages on-call and uses the error budget. Client SDKs retry 5xx, so a request that can never succeed repeats.',
        fix: 'Return 422 for valid JSON with invalid values. Keep 500 for unhandled server faults.',
      },
      {
        lines: [28, 29],
        title: '401 for a missing role',
        why: 'The caller is authenticated, so 401 is wrong. Clients react to 401 with a token refresh and a retry, which fails again.',
        fix: 'Return 403 for a missing role. Keep 401 for missing or invalid credentials.',
      },
    ],
    decoys: [
      {
        lines: [21, 22],
        why: 'A 404 for an order of another tenant is a deliberate choice. It hides that the order exists.',
      },
      {
        lines: [26, 27],
        why: 'A 202 with a status URL is correct for queued work. The refund is not done when the response leaves.',
      },
      {
        lines: [30, 31],
        why: 'A 503 with `Retry-After` is correct when the server is temporarily unable to accept work.',
      },
    ],
    explanation:
      'Check each code against the question "who must act, and what next?". The three defects send the wrong signal to machines: a hidden failure, a false server error, and a wrong auth signal.',
  },
  retrieval: [
    {
      id: '04.2.r1',
      proofs: ['b'],
      type: 'match',
      exercise: 'recall',
      prompt: 'Match each server outcome to its status code.',
      pairs: [
        { id: 'a', left: 'Valid token, permission is missing', right: '`403 Forbidden`' },
        { id: 'b', left: 'No token in the request', right: '`401 Unauthorized`' },
        { id: 'c', left: 'The client exceeded its rate limit', right: '`429 Too Many Requests`' },
        { id: 'd', left: 'A proxy got no answer from its upstream in time', right: '`504 Gateway Timeout`' },
        { id: 'e', left: 'A new resource was created', right: '`201 Created`' },
      ],
      explanation:
        'Each code tells the client what to do next: get credentials (401), stop (403), wait (429), retry later (504), or use the new `Location` (201).',
    },
    {
      id: '04.2.r2',
      proofs: ['e', 'a'],
      type: 'choice',
      exercise: 'predict',
      prompt:
        'An ALB access log line shows `elb_status_code` 502 and `target_status_code` `-`. What does this tell you?',
      options: [
        {
          id: 'a',
          text: 'The ALB made the 502. The target closed the connection or sent an invalid response, so no target status exists.',
          correct: true,
          why: 'A dash in `target_status_code` means the target never sent a valid status line. The ALB produced the error.',
        },
        {
          id: 'b',
          text: 'The handler threw an exception and returned 502.',
          correct: false,
          why: 'A code from the handler would appear in `target_status_code`. Engineers who read it this way search the application logs and find nothing.',
        },
        {
          id: 'c',
          text: 'The target did not answer before the timeout.',
          correct: false,
          why: 'A timeout gives 504, not 502.',
        },
        {
          id: 'd',
          text: 'The target group has no registered targets.',
          correct: false,
          why: 'An empty target group gives 503, not 502.',
        },
      ],
      explanation:
        'Separate balancer-made codes from target-made codes first. It tells you which logs to read next. A common cause of ALB-made 502s is a target that closes idle connections before the ALB does.',
    },
    {
      id: '04.2.r3',
      proofs: ['d'],
      type: 'numeric',
      exercise: 'estimate',
      prompt:
        'An API has an SLO of 99.9% success over 30 days and serves 50 million requests in that period. A bug returns 500 for validation errors, which are 0.4% of all requests. In how many days does this bug alone use the full error budget?',
      unit: 'days',
      answer: 7.5,
      tolerance: { kind: 'abs', value: 0.5 },
      steps: [
        'Error budget: 0.1% of 50 million = 50,000 failed requests in 30 days.',
        'Requests per day: 50 million / 30 = about 1.67 million.',
        'False 500s per day: 0.4% of 1.67 million = about 6,670.',
        'Days until the budget is gone: 50,000 / 6,670 = about 7.5 days.',
      ],
      explanation:
        'A wrong status code is not cosmetic. Here, client mistakes use the full monthly error budget in one week. The team must then stop releases for a problem that is not a server fault.',
    },
    {
      id: '04.2.r4',
      proofs: ['c'],
      type: 'choice',
      exercise: 'recall',
      prompt:
        'An endpoint `POST /v1/uploads` moves to a new path permanently. Old clients must keep working, and their POST body must arrive at the new path. Which redirect code is correct?',
      options: [
        {
          id: 'a',
          text: '`308 Permanent Redirect`',
          correct: true,
          why: '308 is permanent and keeps the method and the body.',
        },
        {
          id: 'b',
          text: '`301 Moved Permanently`',
          correct: false,
          why: 'Many clients change the POST into a GET after a 301. The new path gets a GET with no body.',
        },
        {
          id: 'c',
          text: '`307 Temporary Redirect`',
          correct: false,
          why: '307 keeps the method, but it says the move is temporary. Clients and caches will not remember the new path.',
        },
        {
          id: 'd',
          text: '`302 Found`',
          correct: false,
          why: '302 is temporary, and clients can change POST into GET.',
        },
      ],
      explanation: '307 and 308 keep the method and body. 301 and 302 permit a change to GET.',
    },
    {
      id: '04.2.r5',
      proofs: ['c'],
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A service sheds load because its database connection pool is full. All clients are affected, not one client. Which response is correct?',
      options: [
        {
          id: 'a',
          text: '`503 Service Unavailable` with `Retry-After`',
          correct: true,
          why: 'The server is temporarily unable to serve. 503 tells clients to retry later, and `Retry-After` spreads the retries.',
        },
        {
          id: 'b',
          text: '`429 Too Many Requests`',
          correct: false,
          why: '429 says that this client sent too much. Clients may reduce their own rate and report a quota problem that does not exist.',
        },
        {
          id: 'c',
          text: '`500 Internal Server Error`',
          correct: false,
          why: '500 says that the handler failed. It gives the client no wait time, and on-call searches for a bug.',
        },
        {
          id: 'd',
          text: '`400 Bad Request`',
          correct: false,
          why: '400 tells the client not to retry. The clients drop work that would succeed a few seconds later.',
        },
      ],
      explanation:
        'Use 429 when one client exceeds its limit. Use 503 when the server as a whole cannot accept work now.',
    },
  ],
  checklist: [
    'Every error case in the spec has a non-2xx code. No error hides in a 200 body.',
    'Validation errors return 400 or 422, never 500.',
    'Each auth case uses 401 for missing or invalid credentials and 403 for missing permission.',
    '429 and 503 responses send `Retry-After`.',
    '201 sends `Location`. 202 sends a status URL.',
    'Redirects for non-GET requests use 307 or 308.',
  ],
  glossary: ['status-code', 'retry-after'],
};
