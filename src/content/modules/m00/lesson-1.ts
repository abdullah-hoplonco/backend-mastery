import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

/* ------------------------------------------------------------------ */
/* Diagrams                                                             */
/* ------------------------------------------------------------------ */

export const diagrams: Diagram[] = [
  {
    id: 'd00-checkout-paths',
    title: 'Checkout: happy path and failure path',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'client', kind: 'client', label: 'API client', sub: 'retries on 5xx', col: 0, row: 0 },
      { id: 'lb', kind: 'balancer', label: 'Load balancer', col: 1, row: 0 },
      { id: 'api', kind: 'service', label: 'checkout-api', sub: 'timeout 10 s', col: 2, row: 0 },
      { id: 'psp', kind: 'external', label: 'Payment provider', sub: 'PayCo', col: 3, row: 0 },
      { id: 'db', kind: 'datastore', label: 'PostgreSQL', sub: 'orders table', col: 2, row: 1 },
    ],
    edges: [
      { id: 'e-req', from: 'client', to: 'lb', kind: 'sync', label: 'POST /orders' },
      { id: 'e-fwd', from: 'lb', to: 'api', kind: 'sync' },
      { id: 'e-charge', from: 'api', to: 'psp', kind: 'sync', label: 'charge' },
      { id: 'e-charged', from: 'psp', to: 'api', kind: 'reply', label: '200 charged', labelSide: 'b' },
      { id: 'e-insert', from: 'api', to: 'db', kind: 'sync', label: 'INSERT order' },
      { id: 'e-resp', from: 'lb', to: 'client', kind: 'reply', label: '201 or 504', labelSide: 'b' },
    ],
    steps: [
      {
        caption: 'Happy path. The client sends `POST /orders`. The load balancer forwards the request to checkout-api.',
        active: ['client', 'lb', 'api', 'e-req', 'e-fwd'],
        packet: 'e-req',
      },
      {
        caption: 'checkout-api asks the payment provider to charge the card. It waits up to 10 s for the reply.',
        active: ['api', 'psp', 'e-charge'],
        packet: 'e-charge',
      },
      {
        caption: 'The provider charges the card and replies in 300 ms. checkout-api inserts the order and returns `201 Created`.',
        active: ['api', 'psp', 'db', 'e-charged', 'e-insert', 'e-resp', 'client'],
        packet: 'e-charged',
      },
      {
        caption: 'Failure path. The provider charges the card, but its reply arrives after 11 s. checkout-api has stopped waiting at 10 s.',
        active: ['api', 'psp', 'e-charged'],
        failed: ['e-charged'],
      },
      {
        caption: 'checkout-api returns an error. The order is not in the database, but the card is charged.',
        active: ['lb', 'client', 'e-resp', 'db'],
        failed: ['db'],
        packet: 'e-resp',
      },
      {
        caption: 'The client retries. The request has no idempotency key, so the provider charges the card a second time.',
        active: ['client', 'lb', 'api', 'psp', 'e-req', 'e-charge'],
        failed: ['e-charge'],
        packet: 'e-charge',
      },
    ],
  },
  {
    id: 'd00-rate-limit-replicas',
    title: 'Per-process counters behind a load balancer',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'attacker', kind: 'client', label: 'Attacker', sub: 'guesses passwords', col: 0, row: 1 },
      { id: 'lb', kind: 'balancer', label: 'Load balancer', sub: 'round robin', col: 1, row: 1 },
      { id: 'pod1', kind: 'process', label: 'auth pod 1', sub: 'Map: 5 fails', col: 2, row: 0 },
      { id: 'pod2', kind: 'process', label: 'auth pod 2', sub: 'Map: 5 fails', col: 2, row: 1 },
      { id: 'pod3', kind: 'process', label: 'auth pod 3', sub: 'Map: 5 fails', col: 2, row: 2 },
    ],
    edges: [
      { id: 'e-login', from: 'attacker', to: 'lb', kind: 'sync', label: 'POST /login' },
      { id: 'e-p1', from: 'lb', to: 'pod1', kind: 'sync', label: '1 of 3' },
      { id: 'e-p2', from: 'lb', to: 'pod2', kind: 'sync', label: '1 of 3' },
      { id: 'e-p3', from: 'lb', to: 'pod3', kind: 'sync', label: '1 of 3', labelSide: 'b' },
    ],
    groups: [{ id: 'g-svc', label: 'auth-service, 3 replicas', col: 2, row: 0, w: 1, h: 3 }],
    steps: [
      {
        caption: 'The attacker sends failed logins for one account. The load balancer sends each request to the next pod.',
        active: ['attacker', 'lb', 'e-login'],
        packet: 'e-login',
      },
      {
        caption: 'Each pod counts failures in its own memory. After 5 attempts, no pod has a count higher than 2.',
        active: ['lb', 'pod1', 'pod2', 'pod3', 'e-p1', 'e-p2', 'e-p3'],
        packet: 'e-p2',
      },
      {
        caption: 'Each pod blocks only at its own fifth failure. The real limit is about 15 attempts, not 5.',
        active: ['pod1', 'pod2', 'pod3', 'g-svc'],
        failed: ['g-svc'],
      },
      {
        caption: 'A deploy restarts the pods. All counters return to zero, and the attacker gets a new set of attempts.',
        active: ['pod1', 'pod2', 'pod3'],
        failed: ['pod1', 'pod2', 'pod3'],
      },
    ],
  },
];

/* ------------------------------------------------------------------ */
/* Glossary                                                             */
/* ------------------------------------------------------------------ */

export const glossary: GlossaryTerm[] = [
  {
    id: 'review-loop',
    term: 'Review loop',
    definition:
      'A fixed 5-step method to review agent output: restate the spec, list the assumptions, trace the paths, check the evidence, and record each finding.',
  },
  {
    id: 'spec',
    term: 'Spec (specification)',
    definition:
      'A written statement of what a change must do. It includes the behavior, the limits under load and failure, and the tests that prove it.',
  },
  {
    id: 'non-functional-requirement',
    term: 'Non-functional requirement',
    definition:
      'A requirement about how well a system works, not what it does. Examples are throughput, latency, availability, durability, security, and cost.',
  },
  {
    id: 'acceptance-criterion',
    term: 'Acceptance criterion',
    definition:
      'A condition that must be true before a change is accepted. A good criterion is testable, for example `p99 < 300 ms at 200 requests/s`.',
  },
  {
    id: 'hidden-assumption',
    term: 'Hidden assumption',
    definition:
      'A condition that a design depends on but does not state. Examples: only one instance runs, a dependency is always fast, an event arrives once.',
  },
  {
    id: 'happy-path',
    term: 'Happy path',
    definition: 'The path of a request when the input is valid and every dependency works.',
  },
  {
    id: 'failure-path',
    term: 'Failure path',
    definition:
      'The path of a request when a dependency is slow, down, or returns an error. It also covers a process that stops in the middle of the work.',
  },
  {
    id: 'concurrency-path',
    term: 'Concurrency path',
    definition: 'The path when two or more requests or workers act on the same data at the same time.',
  },
  {
    id: 'load-path',
    term: 'Load path',
    definition:
      'The behavior of a system at peak traffic and at a multiple of it, for example 10 times the current request rate.',
  },
  {
    id: 'review-evidence',
    term: 'Evidence (review)',
    definition:
      'A fact that a reviewer can check or repeat: a test, a query plan, a load-test result, a metric, or vendor documentation. An agent statement is not evidence.',
  },
  {
    id: 'finding',
    term: 'Finding',
    definition: 'One recorded result of a review. It has a location, the observation, and a question or a fix.',
  },
  {
    id: 'timeout',
    term: 'Timeout',
    definition:
      'The maximum time a caller waits for a reply before it stops and treats the call as failed. Without a timeout, one slow dependency can hold resources with no limit.',
  },
  {
    id: 'retry',
    term: 'Retry',
    definition:
      'A new attempt of a failed call. A retry is safe only when the operation is idempotent or the request carries an idempotency key.',
    aws: 'AWS SDK retry modes (standard, adaptive)',
    gcp: 'Google Cloud client library retry settings',
    azure: 'Azure SDK retry policy',
  },
  {
    id: 'idempotency-key',
    term: 'Idempotency key',
    definition:
      'A unique value that a client sends with a request. The server uses it to find a repeated request and returns the first result instead of acting again.',
    aws: 'ClientToken parameter (for example EC2 RunInstances)',
    gcp: 'requestId parameter (Compute Engine API)',
  },
  {
    id: 'webhook',
    term: 'Webhook',
    definition:
      'An HTTP request that a third-party system sends to your service when an event happens, for example a completed payment.',
  },
  {
    id: 'at-least-once-delivery',
    term: 'At-least-once delivery',
    definition:
      'A delivery rule where the sender repeats an event until it gets an acknowledgment. The receiver can get the same event more than once, so it must find duplicates.',
    aws: 'Amazon SQS standard queues',
    gcp: 'Pub/Sub (default delivery)',
    azure: 'Service Bus (PeekLock mode)',
  },
  {
    id: 'replica',
    term: 'Replica (service)',
    definition:
      'One running copy of a service. A load balancer spreads the requests across the replicas. Each replica has its own process memory.',
    aws: 'ECS tasks, EKS pods, Auto Scaling group instances',
    gcp: 'GKE pods, managed instance group instances',
    azure: 'AKS pods, Virtual Machine Scale Set instances',
  },
  {
    id: 'rate-limit',
    term: 'Rate limit',
    definition:
      'A rule that sets the maximum number of requests a client or key can make in a time window. Extra requests get `429 Too Many Requests`.',
    aws: 'AWS WAF rate-based rules, API Gateway throttling',
    gcp: 'Google Cloud Armor rate limiting',
    azure: 'Azure API Management rate-limit policy',
  },
];

/* ------------------------------------------------------------------ */
/* Lesson                                                               */
/* ------------------------------------------------------------------ */

export const lesson: Lesson = {
  id: '00.1',
  title: 'The review loop: spec, assumptions, paths, evidence',
  minutes: 25,
  objectives: [
    'Apply a 5-step review method to a short agent design note. Record each finding.',
    'Separate a claim that has {{term:review-evidence|evidence}} from a claim that is only an assumption.',
    'List the happy path, the failure paths, and the concurrency paths of a request flow.',
  ],
  pretest: [
    {
      id: '00.1.p1',
      type: 'choice',
      exercise: 'review',
      prompt:
        'An agent design note for a checkout endpoint contains this line: "The payment provider is reliable, so the handler needs no retry or timeout logic". What is the correct first review action?',
      options: [
        {
          id: 'a',
          text: 'Accept the line. The provider publishes a 99.99% availability target.',
          correct: false,
          why: 'An availability target is not a latency or error guarantee for each call. At 1 million calls per month, 99.99% still allows about 100 failed calls. Each one needs defined behavior.',
        },
        {
          id: 'b',
          text: 'Mark the line as an assumption. Ask what the handler does when the provider is slow, down, or charges but does not reply.',
          correct: true,
          why: 'The line is a claim without evidence. The review must make the failure behavior explicit before anyone decides on a fix.',
        },
        {
          id: 'c',
          text: 'Ask the agent to add 5 retries with exponential backoff.',
          correct: false,
          why: 'This fixes before it understands. A retry of a charge without an idempotency key can charge the customer twice. The failure behavior must be specified first.',
        },
        {
          id: 'd',
          text: 'Rewrite the error handling yourself, because it is faster than a review comment.',
          correct: false,
          why: 'A lead who rewrites agent output does not scale, and the agent repeats the same gap in the next task. Record the finding so the agent and the spec improve.',
        },
      ],
      explanation:
        'A review starts by turning each unstated condition into an explicit question. "Reliable" is an assumption until evidence or a defined failure behavior replaces it.',
    },
    {
      id: '00.1.p2',
      type: 'choice',
      multiple: true,
      exercise: 'recall',
      prompt:
        'An agent claims: "The new query is fast at production size." The production table has 50 million rows. Which items are real evidence for the claim? Select all that apply.',
      options: [
        {
          id: 'a',
          text: '`EXPLAIN (ANALYZE, BUFFERS)` output from a copy of the table with 50 million rows.',
          correct: true,
          why: 'The query plan shows the real access method, the row counts, and the time on data of production size. Anyone can repeat it.',
        },
        {
          id: 'b',
          text: 'The agent writes: "An index exists on the filter column."',
          correct: false,
          why: 'This is a statement, not a measurement. The planner can still skip the index, for example when the filter wraps the column in a function.',
        },
        {
          id: 'c',
          text: 'A unit test that runs the query on a table with 10 rows and passes.',
          correct: false,
          why: 'With 10 rows, every plan is fast. The test proves that the query returns correct rows, not that it is fast at 50 million rows.',
        },
        {
          id: 'd',
          text: 'A load-test report that shows p99 latency at the expected peak request rate, on production-size data.',
          correct: true,
          why: 'The report measures the claim under the real condition: real data size and real concurrency. It is repeatable evidence.',
        },
      ],
      explanation:
        'Evidence is a fact that you can check or repeat under the condition of the claim. Statements and small-data tests do not test the claim "fast at production size".',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'Your team runs `checkout-api`, a Node.js service that takes 40 orders per second at peak. An agent opens a pull request that adds a call to a payment provider. The design note has 30 lines, and the code has 400 lines.',
    },
    {
      kind: 'p',
      text: 'The note says the change is "safe and tested". The release window opens in 30 minutes. A quick read finds style issues. You need a method that finds the defects that break under load, under failure, and under concurrency.',
    },
  ],
  segments: [
    {
      id: '00.1.s1',
      heading: 'Why you need a fixed method',
      blocks: [
        {
          kind: 'p',
          text: 'Agent output is fluent and complete in form. Its defects are usually in what it does not say. Examples are a missing failure case, an unstated limit, or a step that two processes do at once. A quick read checks what is written, so it misses these defects.',
        },
        {
          kind: 'p',
          text: 'The {{term:review-loop}} is a fixed order of 5 steps. You use the same steps for a design note, a SQL migration, a Terraform plan, or a request handler. A fixed order stops you from judging style first and behavior last.',
        },
        {
          kind: 'list',
          ordered: true,
          items: [
            '**Spec**: restate what the change must do, including load, latency, and failure behavior.',
            '**Assumptions**: list each condition the output depends on. Ask what happens if it is false.',
            '**Paths**: trace the happy path, the failure paths, the concurrency paths, and the load path.',
            '**Evidence**: for each claim, find a fact you can check or repeat.',
            '**Record**: write each finding at once, with a location, the observation, and a question or a fix.',
          ],
        },
        {
          kind: 'table',
          head: ['A quick read finds', 'The review loop also finds'],
          rows: [
            ['Unclear names, long functions', 'A call with no timeout'],
            ['A missing null check', 'A retry that charges a card twice'],
            ['A typo in a log text', 'A job that runs once per replica'],
            ['Style that differs from the codebase', 'A query that is fast on 10 rows and slow on 50 million'],
          ],
        },
      ],
    },
    {
      id: '00.1.s2',
      heading: 'Step 1: Restate the spec',
      blocks: [
        {
          kind: 'p',
          text: 'Before you read the code, write the {{term:spec}} in your own words. A spec has functional behavior, {{term:non-functional-requirement|non-functional requirements}}, and {{term:acceptance-criterion|acceptance criteria}}. If you cannot write it in 3 to 5 lines, the missing spec is your first finding.',
        },
        {
          kind: 'table',
          head: ['Spec part', 'Question to answer', 'Example for checkout-api'],
          rows: [
            ['Behavior', 'What must be true when it works?', 'One paid order per customer action'],
            ['Load', 'What rate, now and at peak?', '40 orders/s peak, 4x in a sale'],
            ['Latency', 'What time limit for the caller?', 'p99 < 2 s for `POST /orders`'],
            ['Failure', 'What happens when a dependency fails?', 'No charge without an order record'],
            ['Data', 'What must never be lost or repeated?', 'No duplicate charge, no lost payment'],
            ['Security', 'Who can call it, what is secret?', 'Card data never in logs'],
          ],
        },
        {
          kind: 'ask',
          question: 'Why do you restate the spec before you read the code?',
          answer: 'Without a target, you can only check the code against itself. Code that does the wrong thing in a clean way then passes review. The restated spec gives you the test for every later step.',
        },
      ],
    },
    {
      id: '00.1.s3',
      heading: 'Step 2: List the assumptions',
      blocks: [
        {
          kind: 'p',
          text: 'An assumption is a condition the output depends on. Some are stated, for example "the provider is reliable". The dangerous ones are {{term:hidden-assumption|hidden assumptions}}, which the output depends on but never says. For each assumption, ask one question: what happens if it is false?',
        },
        {
          kind: 'table',
          head: ['Assumption', 'If it is false', 'Evidence to ask for'],
          rows: [
            ['The provider replies in < 1 s', 'p99 of 8 s holds workers and connections', 'Provider latency metrics or docs'],
            ['Each {{term:webhook}} arrives once', 'Providers redeliver; work runs twice', 'Provider delivery documentation'],
            ['The table is small', 'A full scan of 20M rows takes seconds', 'Row count and a query plan'],
            ['Only one instance runs the code', 'A scheduled job runs once per {{term:replica}}', '`replicas:` in the deployment config'],
            ['The cache is always warm', 'After a restart, all reads hit the database', 'Database capacity with an empty cache'],
          ],
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'Agents often assume one process, one request at a time, and fast dependencies. Production has many replicas, concurrent requests, and slow dependencies. Check these three first.',
        },
      ],
    },
    {
      id: '00.1.s4',
      heading: 'Step 3: Trace the paths',
      blocks: [
        {
          kind: 'p',
          text: 'Trace each request through the system four times. First trace the {{term:happy-path}}. Then trace each {{term:failure-path}}: every dependency slow, down, or returning an error, and the process stopping in the middle.',
        },
        {
          kind: 'p',
          text: 'Next, trace the {{term:concurrency-path}}: two identical requests arrive at the same moment. Last, trace the {{term:load-path}}: the same flow at 10 times the current rate. Most agent defects appear on the failure and concurrency paths.',
        },
        {
          kind: 'diagram',
          diagramId: 'd00-checkout-paths',
          caption: 'Step through the diagram. The failure path starts at step 4.',
        },
        {
          kind: 'ask',
          question: 'In the diagram, what happens if the provider charges the card but the reply arrives after the 10 s {{term:timeout}}?',
          answer: 'checkout-api treats the call as failed and stores no order. The customer has paid for nothing. If the client then sends a {{term:retry}} without an {{term:idempotency-key}}, the provider charges the card a second time.',
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'A retry of a charge without an idempotency key can charge a customer twice. Do not approve a retry on a payment call until you find the key.',
        },
      ],
    },
    {
      id: '00.1.s5',
      heading: 'Steps 4 and 5: Check the evidence, then record',
      blocks: [
        {
          kind: 'p',
          text: 'For each claim in the output, find the {{term:review-evidence|evidence}}. Evidence is a fact you can check or repeat under the condition of the claim. A claim without evidence goes back to your list of assumptions.',
        },
        {
          kind: 'table',
          head: ['Strong evidence', 'Weak evidence'],
          rows: [
            ['A test that fails without the change and passes with it', '"All tests pass" with no test for the claim'],
            ['A query plan on production-size data', 'A query plan on a table with 10 rows'],
            ['A load test at the expected peak rate', '"It was fast when I ran it"'],
            ['Vendor documentation of the limit or behavior', '"The provider is reliable"'],
          ],
        },
        {
          kind: 'p',
          text: 'Record each {{term:finding}} when you find it, not at the end. A finding has three parts: the location, what you observed, and a question or a fix. Lesson 00.2 adds severity and the full report format. Lesson 00.4 adds the proof a finding needs before you send it.',
        },
        {
          kind: 'artifact',
          artifact: {
            title: 'review notes: checkout-api PR #311',
            language: 'text',
            lines: [
              'F1  design note, "Retries" line',
              '    Observed: charge is retried 3 times; no idempotency key is sent.',
              '    Fix: send Idempotency-Key = order id on every attempt.',
              'F2  charge.ts:22',
              '    Observed: the provider call waits up to 10 s. Spec says caller p99 < 2 s.',
              '    Question: what is the provider p99? Which timeout meets the spec?',
            ],
          },
        },
      ],
    },
  ],
  worked: {
    title: 'Apply the review loop to a login rate-limit design note',
    problem: [
      {
        kind: 'p',
        text: 'An agent writes this design note for `auth-service`. The deployment manifest shows `replicas: 3` behind a round-robin load balancer. Apply the 5 steps and record the findings.',
      },
      {
        kind: 'artifact',
        artifact: {
          title: 'design note: login rate limit (agent draft)',
          language: 'markdown',
          lines: [
            '# Login rate limit',
            'Goal: stop brute-force password attempts on POST /login.',
            'Approach: count failed attempts per email in a Map in process memory.',
            'Limit: 5 failures in 15 minutes. Then return 429 for 15 minutes.',
            'A setInterval clears the Map every 15 minutes.',
            'Tested: a unit test sends 6 failures and gets 429 on the sixth.',
            'Deployment: no change needed.',
          ],
        },
      },
      { kind: 'diagram', diagramId: 'd00-rate-limit-replicas', caption: 'The deployment that the note does not mention.' },
    ],
    steps: [
      {
        text: '**Spec.** Restate the goal: after 5 failed logins for one account in 15 minutes, the whole service rejects more attempts for that account. The limit must hold across all replicas and across restarts.',
        fade: 0,
      },
      {
        text: '**Assumptions.** The note assumes that one process sees every request. With 3 replicas, each pod has its own Map. The effective {{term:rate-limit}} is about 15 attempts, not 5.',
        fade: 1,
      },
      {
        text: '**Paths.** Failure path: a deploy or a crash restarts the pods, and all counts return to zero. Window edge: the window is fixed, so an attacker can send 5 attempts before each clear and 5 more after it.',
        fade: 1,
      },
      {
        text: '**Paths, second look.** The key is the email, not the client. After the counter is fixed, any attacker can lock out a real user with 5 wrong passwords. The spec must state this trade-off.',
        fade: 1,
      },
      {
        text: '**Evidence.** The unit test runs one process. It proves the counter logic, not the limit across 3 replicas. Ask for a test with two instances and a shared counter store.',
        fade: 2,
      },
      {
        text: '**Record.** F1: "Approach" line, per-process Map gives about 15 attempts with 3 replicas, and deploys reset it. Fix: keep counters in a shared store, such as Redis `INCR` with `EXPIRE`.',
        fade: 2,
      },
    ],
    result:
      'Four findings: the per-process counter, the reset on deploy, the burst at the edge of the fixed window, and the account lockout trade-off. The unit test is weak evidence, because it does not test the multi-replica condition.',
  },
  failureModes: [
    {
      title: 'Review of the happy path only',
      symptom:
        'The change passes review. In the first week, the payment provider has a slow minute, and customers pay twice for one order.',
      signals:
        'Logs show `error: charge failed: timeout after 10000 ms cart=c_8812` and a retry 200 ms later for the same cart. The counter `payco_charges_total` grows faster than `orders_created_total`.',
      fix: 'Trace a failure path for each external call. Require an explicit answer for the timeout, the retry rule, and duplicate protection, such as an idempotency key.',
    },
    {
      title: 'An agent claim accepted as evidence',
      symptom:
        'The design note says "load tested". After the release, p99 latency of `GET /orders` goes from 80 ms to 4 s.',
      signals:
        'PostgreSQL logs `LOG:  duration: 4213.551 ms  execute <unnamed>: SELECT * FROM orders WHERE customer_email = $1`. The query plan shows a `Seq Scan` on `orders`, the full table of 48 million rows.',
      fix: 'Ask for repeatable evidence under the claimed condition: `EXPLAIN (ANALYZE, BUFFERS)` on production-size data, or a load test at the peak rate.',
    },
    {
      title: 'A hidden single-instance assumption',
      symptom: 'A nightly invoice job runs in each replica. Every customer gets three invoice emails at 02:00.',
      signals:
        'Three pods log the same line at the same second: `02:00:00 job=send-invoices started pod=billing-7d9f8c6b5-x2k4q`, then `pod=billing-7d9f8c6b5-q8mzt` and `pod=billing-7d9f8c6b5-t5hnw`.',
      fix: 'In the assumptions step, read the replica count. Run scheduled work once, for example in a Kubernetes CronJob with `concurrencyPolicy: Forbid`, or under a database lock.',
    },
  ],
  drill: {
    id: '00.1.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b'],
    prompt:
      'Apply the review loop to this agent design note. Mark the lines that contain a defect. Some lines look suspicious but are correct.',
    artifact: {
      title: 'design note: payment webhooks (agent draft v1)',
      language: 'markdown',
      lines: [
        '# Design note: PayCo payment webhooks',
        '',
        '## Goal',
        'Mark an order as paid when PayCo sends `payment.succeeded`.',
        '',
        '## Context',
        '- PayCo signs each webhook with HMAC-SHA256.',
        '- PayCo waits 3 s for a 2xx reply. Without one, it retries for up to 3 days.',
        '- PayCo sends each event once, so no deduplication is needed.',
        '- Expected volume: 40 events/s at peak.',
        '',
        '## Handler: POST /webhooks/payco',
        '1. Read the signing secret from AWS Secrets Manager. Cache it for 5 minutes.',
        '2. Read the raw request body. Verify the signature header against it.',
        '3. Parse the event. Ignore types other than payment.succeeded.',
        "4. UPDATE orders SET status = 'paid' WHERE id = event.order_id.",
        '5. Call fulfillment-service POST /shipments (its p99 is 4 s).',
        '6. Return 200 to PayCo.',
        '',
        '## Errors',
        '- Bad signature: return 400.',
        '- Database error: log it and return 200, so PayCo does not retry.',
        '',
        '## Tests',
        '- Unit test: valid signature returns 200. Bad signature returns 400.',
      ],
    },
    defects: [
      {
        lines: [9],
        title: 'The note assumes one delivery, but PayCo retries',
        why: 'Line 8 says PayCo retries until it gets a 2xx. That is {{term:at-least-once-delivery}}, so the same event can arrive two or more times. Without deduplication, each duplicate creates another shipment.',
        fix: 'Store the PayCo event id in a table with a unique constraint. If the insert finds a duplicate, return 200 and do nothing more.',
      },
      {
        lines: [17, 18],
        title: 'A slow call runs before the 200 reply',
        why: 'fulfillment-service has a p99 of 4 s, and PayCo waits only 3 s. At least 1% of events time out at PayCo and are sent again, while the first attempt still runs. A fulfillment outage also makes every webhook fail.',
        fix: 'Write the event to the database in one transaction and return 200. Create the shipment from a queue or an outbox worker, outside the webhook request.',
      },
      {
        lines: [22],
        title: 'A database error loses the payment event',
        why: 'The handler returns 200 when the update fails, so PayCo never sends the event again. The customer has paid, but the order stays unpaid. Nothing retries it, and only a log line records it.',
        fix: 'Return 500 on a database error so PayCo retries. Add an alert on the error rate of this handler.',
      },
    ],
    decoys: [
      {
        lines: [14],
        why: 'This is correct. HMAC verification must use the raw bytes. A body that is parsed and serialized again can change, and the signature check then fails.',
      },
      {
        lines: [21],
        why: 'This is correct. A bad signature means the request is not from PayCo or is damaged. A 4xx reply is the right contract, and a retry cannot fix it.',
      },
    ],
    explanation:
      'The assumptions step finds line 9, because line 8 contradicts it. The failure path finds line 22. The comparison of the 3 s limit with the 4 s p99 finds lines 17 and 18. The unit tests in line 25 cover none of these paths.',
  },
  retrieval: [
    {
      id: '00.1.r1',
      type: 'order',
      exercise: 'order',
      proofs: ['b'],
      prompt: 'Put the 5 steps of the review loop in the correct order.',
      items: [
        { id: 'spec', text: 'Restate the spec, including load, latency, and failure behavior.' },
        { id: 'assume', text: 'List the stated and hidden assumptions.' },
        { id: 'paths', text: 'Trace the happy, failure, concurrency, and load paths.' },
        { id: 'evidence', text: 'Check the evidence for each claim.' },
        { id: 'record', text: 'Record each finding with location, observation, and question or fix.' },
      ],
      explanation:
        'The spec gives the target. The assumptions and paths find the gaps. The evidence step tests each claim. Recording keeps each finding precise and complete.',
    },
    {
      id: '00.1.r2',
      type: 'choice',
      exercise: 'predict',
      proofs: ['b'],
      prompt:
        'A design note says: "The billing service sends invoices at 02:00 with an in-process cron library." The billing Deployment has `replicas: 3`. What happens at 02:00?',
      options: [
        {
          id: 'a',
          text: 'The job runs once, because the cron library runs in the service.',
          correct: false,
          why: 'Each replica is a separate process with its own copy of the cron library. Nothing in the note makes the three processes agree on one runner.',
        },
        {
          id: 'b',
          text: 'The job runs three times, once in each replica.',
          correct: true,
          why: 'Each of the 3 processes starts its own timer and runs the job. Without a lock or a single scheduler, customers get three invoices.',
        },
        {
          id: 'c',
          text: 'Kubernetes runs the job in one pod, because the Deployment manages the pods.',
          correct: false,
          why: 'A Deployment keeps a number of identical pods running. It does not know about timers inside the process. A Kubernetes CronJob is a different object.',
        },
        {
          id: 'd',
          text: 'The job runs in the pod that the load balancer selects.',
          correct: false,
          why: 'A load balancer routes incoming requests. A timer inside a process is not a request, so the load balancer has no part in it.',
        },
      ],
      explanation:
        'The hidden assumption is "only one instance runs this code". The assumptions step catches it when you read the replica count.',
    },
    {
      id: '00.1.r3',
      type: 'choice',
      exercise: 'review',
      proofs: ['b'],
      prompt:
        'A design note says: "Product results are cached in Redis for 10 minutes, so the database load stays low". Which review question exposes the hidden assumption?',
      options: [
        {
          id: 'a',
          text: 'Why is the cache time 10 minutes and not 5?',
          correct: false,
          why: 'This is a tuning question. It does not test the condition the design depends on: that the cache is full.',
        },
        {
          id: 'b',
          text: 'What is the database load when Redis restarts and the cache is empty?',
          correct: true,
          why: 'The design assumes a warm cache. After a restart or a flush, every read goes to the database at once. The database must survive that load, or the design must limit it.',
        },
        {
          id: 'c',
          text: 'Which Redis version does the design use?',
          correct: false,
          why: 'The version rarely changes the risk here. The risk is the empty-cache condition, which exists in every version.',
        },
        {
          id: 'd',
          text: 'Is Redis faster than Memcached for this data?',
          correct: false,
          why: 'This compares products. It does not ask what happens when the cache fails, which is the gap in the note.',
        },
      ],
      explanation:
        'The words "so the database load stays low" depend on a full cache. The question "what if it is false?" turns this hidden assumption into a failure path to check.',
    },
    {
      id: '00.1.r4',
      type: 'match',
      exercise: 'recall',
      proofs: ['b'],
      prompt: 'Match each situation to the path type that a reviewer traces to find it.',
      pairs: [
        { id: 'a', left: 'A valid request, and every dependency is healthy.', right: 'Happy path' },
        { id: 'b', left: 'The provider charges the card, but the reply arrives after the client timeout.', right: 'Failure path' },
        { id: 'c', left: 'Two identical requests reserve the last item at the same moment.', right: 'Concurrency path' },
        { id: 'd', left: 'A sale increases traffic from 40 to 400 requests per second.', right: 'Load path' },
      ],
      explanation:
        'Each path type asks a different question. The happy path checks the function. The failure, concurrency, and load paths check behavior under the conditions where most agent defects appear.',
    },
    {
      id: '00.1.r5',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['b'],
      prompt:
        'checkout-api handles an average of 10 requests per second. Each request makes one charge call. In 0.1% of charge calls, the provider charges the card, but the reply arrives after the client timeout. The client retries once, with no idempotency key, and the retry succeeds. How many duplicate charges happen per day?',
      unit: 'charges/day',
      answer: 864,
      tolerance: { kind: 'abs', value: 10 },
      steps: [
        'Calls per day: 10 × 86,400 s = 864,000.',
        'Calls that charge but time out: 864,000 × 0.001 = 864.',
        'Each one is retried once and charged again: 864 duplicate charges per day.',
      ],
      explanation:
        'A small failure rate on a failure path becomes a large daily number. A number like this one gives the finding its weight in the review.',
    },
    {
      id: '00.1.r6',
      type: 'written',
      exercise: 'review',
      proofs: ['b'],
      prompt:
        'An agent design note says: "Sessions are stored only in Redis. Redis is always available, so no fallback is needed." Write the finding for this line. Use the review-loop steps.',
      modelAnswer: [
        'Location: design note, "Sessions" line.',
        'Observed: the note assumes Redis is always available. This is a hidden assumption with no evidence.',
        'Failure path: while Redis is down, every request that needs a session fails. A restart without persistence, or a failover, can lose sessions and log users out.',
        'Question: what is the Redis persistence and failover setup, and what is the expected behavior when Redis is down?',
      ],
      rubric: [
        { id: 'loc', text: 'Gives the location of the line.' },
        { id: 'assume', text: 'Names "always available" as an assumption without evidence.' },
        { id: 'path', text: 'Describes the failure path: a Redis outage, restart, or failover.' },
        { id: 'impact', text: 'States the effect on users: forced logout or failed requests.' },
        { id: 'ask', text: 'Asks for evidence or a defined behavior, not only "add a fallback".' },
      ],
      passCount: 4,
      explanation:
        'A good finding names the assumption, traces the failure path, and asks for evidence or a defined behavior. "Always available" is never evidence.',
    },
  ],
  checklist: [
    'Restate the goal and the non-functional requirements in your words before you read the code.',
    'List each assumption. For each one, ask what happens if it is false.',
    'For each external call, find the timeout, the retry rule, and the duplicate protection.',
    'Read the replica count. Ask what happens when two instances run the same code.',
    'Accept a claim only with evidence that you can repeat at production size.',
    'Record each finding at once, with location, observation, and a question or a fix.',
  ],
  glossary: [
    'review-loop',
    'spec',
    'non-functional-requirement',
    'acceptance-criterion',
    'hidden-assumption',
    'happy-path',
    'failure-path',
    'concurrency-path',
    'load-path',
    'review-evidence',
    'finding',
    'timeout',
    'retry',
    'idempotency-key',
    'webhook',
    'at-least-once-delivery',
    'replica',
    'rate-limit',
  ],
};
