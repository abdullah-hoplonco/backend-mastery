import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'system-spec',
    term: 'System spec',
    definition:
      'A spec for work that changes several services. It adds a responsibility table, a contract list, and end-to-end limits split per hop to the one-endpoint spec template.',
  },
  {
    id: 'responsibility-table',
    term: 'Responsibility table',
    definition:
      'A table in a system spec with one row per service: what the service owns (endpoints, tables, events) and which human team reviews its changes.',
  },
  {
    id: 'contract-list',
    term: 'Contract list',
    definition:
      'The list of every API, event, and table that a change adds or modifies, with one owner and one compatibility rule for each item.',
  },
  {
    id: 'end-to-end-limit',
    term: 'End-to-end limit',
    definition:
      'A numeric limit for a whole user flow across services, such as "99.9% of refunds reach a final state within 35 minutes". The spec splits it into per-hop limits.',
  },
  {
    id: 'deadline-budget-table',
    term: 'Deadline budget table',
    definition:
      'One table for a whole flow that gives each hop its timeout, its retry rule, and its owner. Each inner timeout is shorter than the timeout of its caller.',
  },
  {
    id: 'failure-table',
    term: 'Failure table',
    definition:
      'A spec section with one row per dependency and failure kind (slow, down, duplicate, partial success, mixed versions). Each row states the behavior, the user result, and the alert.',
  },
  {
    id: 'final-state',
    term: 'Final state (of a flow)',
    definition:
      'A state that a flow does not leave without a new request, such as `REFUNDED` or `REFUND_FAILED`. A pending state with no time limit is not a final state.',
  },
  {
    id: 'failure-path-acceptance-test',
    term: 'Failure-path acceptance test',
    definition:
      'An acceptance test that injects a fault under a stated load and passes only if a measurable result holds within a stated time. It comes from one row of the failure table.',
  },
  {
    id: 'spec-rubric',
    term: 'Spec rubric',
    definition:
      'A fixed list of points that a reviewer scores in a spec. The M35 rubric has 10 points, from scope to failure-path acceptance tests.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd35-refund-flow',
    title: 'Cancel-and-refund flow across four services',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'cl', kind: 'client', label: 'Mobile client', sub: 'POST cancel', col: 0, row: 0 },
      { id: 'oa', kind: 'service', label: 'orders-api', sub: 'owner: orders', col: 1, row: 0 },
      { id: 'oq', kind: 'queue', label: 'order-events', sub: 'OrderCancelled', col: 2, row: 0 },
      { id: 'ps', kind: 'service', label: 'payments-service', sub: 'owner: payments', col: 3, row: 0 },
      { id: 'psp', kind: 'external', label: 'PSP', sub: 'refund API', col: 3, row: 1 },
      { id: 'rq', kind: 'queue', label: 'refund-events', sub: 'RefundSettled', col: 2, row: 1 },
      { id: 'lw', kind: 'process', label: 'ledger-worker', sub: 'owner: ledger', col: 1, row: 2 },
      { id: 'ld', kind: 'datastore', label: 'ledger', sub: 'PostgreSQL', col: 0, row: 2 },
      { id: 'nt', kind: 'process', label: 'notifier', sub: 'owner: platform', col: 3, row: 2 },
    ],
    edges: [
      { id: 'e1', from: 'cl', to: 'oa', kind: 'sync', label: '2 s, 202' },
      { id: 'e2', from: 'oa', to: 'oq', kind: 'async', label: 'outbox' },
      { id: 'e3', from: 'oq', to: 'ps', kind: 'async', label: 'refundId' },
      { id: 'e4', from: 'ps', to: 'psp', kind: 'sync', label: '1.2 s, key' },
      { id: 'e5', from: 'ps', to: 'rq', kind: 'async', label: 'final state' },
      { id: 'e6', from: 'rq', to: 'lw', kind: 'async', label: 'dedupe id' },
      { id: 'e7', from: 'lw', to: 'ld', kind: 'sync', label: 'INSERT' },
      { id: 'e8', from: 'rq', to: 'nt', kind: 'async', label: 'email' },
    ],
    steps: [
      {
        caption: 'The client sends the cancel. `orders-api` writes the order state and an outbox row in one transaction, then returns `202 Accepted`.',
        active: ['cl', 'oa', 'e1'],
        packet: 'e1',
      },
      {
        caption: 'The outbox relay publishes `OrderCancelled` with a `refundId`. The PSP call is not on the request path, so the cancel stays fast.',
        active: ['oa', 'oq', 'e2'],
        packet: 'e2',
      },
      {
        caption: '`payments-service` calls the PSP with a 1.2 s timeout. It sends the `refundId` as the idempotency key on every attempt.',
        active: ['oq', 'ps', 'psp', 'e3', 'e4'],
        packet: 'e4',
      },
      {
        caption: 'Only a final state goes out: `REFUNDED` or `REFUND_FAILED`. The ledger and the notifier each dedupe on the event ID.',
        active: ['ps', 'rq', 'lw', 'ld', 'nt', 'e5', 'e6', 'e7', 'e8'],
        packet: 'e6',
      },
    ],
  },
  {
    id: 'd35-latency-budget',
    title: 'A deadline chain that contradicts itself',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'cl', kind: 'client', label: 'Mobile client', sub: 'retries on 504', col: 0, row: 0 },
      { id: 'oa', kind: 'service', label: 'orders-api', sub: 'deadline 2 s', col: 1, row: 0 },
      { id: 'ps', kind: 'service', label: 'payments-service', sub: '3 tries x 2 s', col: 2, row: 0 },
      { id: 'psp', kind: 'external', label: 'PSP', sub: 'p99 900 ms', col: 3, row: 0 },
      { id: 'n1', kind: 'note', label: 'inner 6 s', sub: '> outer 2 s', col: 2, row: 1 },
    ],
    edges: [
      { id: 'e1', from: 'cl', to: 'oa', kind: 'sync', label: 'cancel' },
      { id: 'e2', from: 'oa', to: 'ps', kind: 'sync', label: 'no deadline' },
      { id: 'e3', from: 'ps', to: 'psp', kind: 'sync', label: 'refund' },
      { id: 'e4', from: 'oa', to: 'cl', kind: 'reply', label: '504', labelSide: 'b' },
    ],
    steps: [
      {
        caption: 'The client sends the cancel. `orders-api` has a 2 s deadline for the whole request.',
        active: ['cl', 'oa', 'e1'],
        packet: 'e1',
      },
      {
        caption: '`orders-api` calls `payments-service` and does not send its remaining deadline.',
        active: ['oa', 'ps', 'e2'],
        packet: 'e2',
      },
      {
        caption: 'The PSP is slow. `payments-service` waits 2 s per attempt and plans 3 attempts: up to 6 s.',
        active: ['ps', 'psp', 'e3', 'n1'],
        packet: 'e3',
      },
      {
        caption: 'At 2 s `orders-api` gives up and returns 504. The work below it continues.',
        active: ['oa', 'cl', 'e4'],
        failed: ['e4'],
        packet: 'e4',
      },
      {
        caption: 'The second PSP attempt succeeds. The money moves, but the client saw a failure.',
        active: ['ps', 'psp', 'e3'],
        packet: 'e3',
      },
      {
        caption: 'The client retries the cancel. With no idempotency key, the PSP makes a second refund.',
        active: ['cl', 'oa', 'ps', 'psp', 'e1', 'e2', 'e3'],
        failed: ['psp'],
      },
      {
        caption: 'Fix: one deadline table, each inner timeout shorter than its caller, deadline propagation, and the PSP call off the request path.',
        active: ['n1'],
      },
    ],
  },
  {
    id: 'd35-rollout-order',
    title: 'Rollout order in a system spec',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'ex', kind: 'note', label: 'Expand schema', sub: 'add columns', col: 0, row: 0 },
      { id: 'co', kind: 'note', label: 'Deploy consumers', sub: 'read old + new', col: 1, row: 0 },
      { id: 'pr', kind: 'note', label: 'Deploy producers', sub: 'flag off', col: 2, row: 0 },
      { id: 'c5', kind: 'note', label: 'Canary 5%', sub: 'of tenants', col: 3, row: 0 },
      { id: 'c50', kind: 'note', label: 'Canary 50%', sub: 'abort criteria', col: 3, row: 1 },
      { id: 'c100', kind: 'note', label: '100%', sub: 'soak 7 days', col: 2, row: 1 },
      { id: 'ct', kind: 'note', label: 'Contract schema', sub: 'irreversible', col: 1, row: 2 },
    ],
    edges: [
      { id: 'e1', from: 'ex', to: 'co', kind: 'sync' },
      { id: 'e2', from: 'co', to: 'pr', kind: 'sync' },
      { id: 'e3', from: 'pr', to: 'c5', kind: 'sync', label: 'flag on' },
      { id: 'e4', from: 'c5', to: 'c50', kind: 'sync', label: 'metrics ok' },
      { id: 'e5', from: 'c50', to: 'c100', kind: 'sync' },
      { id: 'e6', from: 'c100', to: 'ct', kind: 'sync', label: 'later release' },
    ],
    groups: [
      { id: 'g1', label: 'roll back: flag off or revert', col: 0, row: 0, w: 4, h: 2 },
      { id: 'g2', label: 'no rollback', col: 0, row: 2, w: 3, h: 1 },
    ],
    steps: [
      {
        caption: 'Expand first: add the new columns and tables. Old code ignores them, so this step is safe in both directions.',
        active: ['ex'],
      },
      {
        caption: 'Deploy the consumers next. They must read both the old and the new event shape.',
        active: ['co', 'e1'],
        packet: 'e1',
      },
      {
        caption: 'Deploy the producers with the flag off. The new code is in production but does nothing yet.',
        active: ['pr', 'e2'],
        packet: 'e2',
      },
      {
        caption: 'Turn the flag on for 5% of tenants, then 50%. Each step has abort criteria on the refund error rate and the pending age.',
        active: ['c5', 'c50', 'e3', 'e4'],
        packet: 'e4',
      },
      {
        caption: 'Contract last, in a later release: drop the old column. After this step the old version cannot run, so a revert does not help.',
        active: ['ct', 'g2', 'e6'],
        packet: 'e6',
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '35.1',
  title: 'Specs for system-level work',
  minutes: 25,
  objectives: [
    'Write a multi-service spec with numeric non-functional limits, failure behavior, rollout, and failure-path acceptance tests that passes a 10-point rubric.',
    'Find unmeasurable limits and cross-service contradictions (a latency target, a timeout budget, a retry rule) in an agent-written spec.',
    'Convert each row of a failure table into an acceptance test with an injected fault, a load, and a pass threshold.',
  ],
  pretest: [
    {
      id: '35.1.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'An agent-written spec says "Refunds must be fast and reliable." After launch, the cancel endpoint p99 is 1.9 s. What can the launch review decide from the spec?',
      options: [
        {
          id: 'a',
          text: 'Nothing. The spec gives no metric, percentile, load, or window, so 1.9 s is neither a pass nor a fail.',
          correct: true,
          why: 'A limit needs a number to compare with. Without it, the review becomes an argument about the meaning of "fast".',
        },
        {
          id: 'b',
          text: 'Fail. Any p99 above 1 s is slow for an API.',
          correct: false,
          why: 'The reviewer invents a limit after the fact. The agent built to the spec, and the spec did not state 1 s.',
        },
        {
          id: 'c',
          text: 'Pass. The endpoint returns a result, so it is reliable.',
          correct: false,
          why: 'This reads "reliable" as "returns something". It says nothing about refunds that never reach a final state.',
        },
        {
          id: 'd',
          text: 'Pass, if the average latency is under 500 ms.',
          correct: false,
          why: 'An average hides the slow tail, and the spec does not name the average as the metric either.',
        },
      ],
      explanation:
        'Each limit in a spec needs a metric, a percentile or ratio, a load, and a window. Only then can a test or a dashboard give a pass or a fail.',
    },
    {
      id: '35.1.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        '`orders-api` has a 2 s request deadline. It calls `payments-service`, which retries a slow PSP 3 times with a 2 s timeout per attempt. No idempotency key is sent. The PSP answers the second attempt after 3.5 s in total. What happens?',
      options: [
        {
          id: 'a',
          text: 'The client gets a 504 at 2 s, but the PSP makes the refund. A client retry can then make a second refund.',
          correct: true,
          why: 'The outer hop stopped waiting, but the inner hop kept working. The side effect happened after the caller reported failure.',
        },
        {
          id: 'b',
          text: 'The client waits 3.5 s and gets a success.',
          correct: false,
          why: 'The outer deadline is 2 s. The client never sees the result that arrives at 3.5 s.',
        },
        {
          id: 'c',
          text: '`payments-service` stops at 2 s, because the caller gave up.',
          correct: false,
          why: 'It stops only if the caller propagates its deadline or cancels the call. Here nothing tells it to stop.',
        },
        {
          id: 'd',
          text: 'The PSP rejects the second attempt as a duplicate.',
          correct: false,
          why: 'The PSP can detect a duplicate only with an idempotency key. The scenario does not send one.',
        },
      ],
      explanation:
        'An inner timeout budget that is longer than the outer deadline creates work that nobody waits for. With a side effect such as money, it creates duplicates.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'The product request is one line: "Let customers cancel an order in the first 30 minutes and get a full refund". An agent writes a 2-page spec across `orders-api`, `payments-service`, `ledger-worker`, and `notifier`.',
    },
    {
      kind: 'p',
      text: 'The non-functional section says: "Refunds must be fast and reliable." All 6 acceptance tests are happy-path tests. After launch, the PSP times out on 2% of refund calls.',
    },
    {
      kind: 'p',
      text: '340 orders stay in `REFUND_PENDING` for 3 days with no alert. 41 customers get two refunds, because the retry sends no idempotency key. You approved the spec.',
    },
  ],
  segments: [
    {
      id: '35.1.s1',
      heading: 'What a system spec adds to the 06.1 template',
      blocks: [
        {
          kind: 'p',
          text: 'A one-endpoint {{term:spec}} has scope, non-goals, constraints, failure behavior, limits, and checks. A {{term:system-spec}} adds three parts, because several services and several agents now share one flow.',
        },
        {
          kind: 'list',
          ordered: true,
          items: [
            'A {{term:responsibility-table}}: each service, what it owns, and which team reviews it.',
            'A {{term:contract-list}}: each API, event, and table that changes, with its owner and its compatibility rule.',
            '{{term:end-to-end-limit|End-to-end limits}} that the spec splits per hop.',
          ],
        },
        { kind: 'diagram', diagramId: 'd35-refund-flow', caption: 'Each edge carries its timeout, its key, or its owner. Step through the flow.' },
        {
          kind: 'table',
          head: ['Contract', 'Owner', 'Compatibility rule'],
          rows: [
            ['`POST /orders/{id}/cancel` (OpenAPI)', 'orders team', 'New endpoint; additive changes only'],
            ['`OrderCancelled` v1 event (JSON Schema)', 'orders team', 'Backward compatible; new fields optional'],
            ['`refunds` table', 'payments team', 'Expand and contract; no rename in one release'],
          ],
        },
      ],
    },
    {
      id: '35.1.s2',
      heading: 'Numbers that a test can check',
      blocks: [
        {
          kind: 'p',
          text: '"Fast" and "reliable" have no pass or fail. Each limit needs a metric, a percentile or a ratio, a load, and a window. Example: "p99 ≤ 400 ms for `POST /orders/{id}/cancel` at 300 requests per second peak, in 5-minute windows."',
        },
        {
          kind: 'p',
          text: 'Add the limits that stop abuse and overload: refunds per tenant per hour, the maximum queue age, and the maximum message size. Then split the end-to-end deadline across the hops. Keep each inner timeout shorter than its caller (18.2), and write all of them in one {{term:deadline-budget-table}}.',
        },
        { kind: 'diagram', diagramId: 'd35-latency-budget', caption: 'An agent draft where each service set its own timeout. Step through it.' },
        {
          kind: 'table',
          head: ['Hop', 'Timeout', 'Retry rule', 'Owner'],
          rows: [
            ['Client → `orders-api`', '2 s server deadline (target p99 400 ms)', 'Client retries with the same `Idempotency-Key`', 'orders'],
            ['`orders-api` → PostgreSQL', '`statement_timeout` 500 ms', 'None', 'orders'],
            ['`payments-service` attempt', '1.5 s per attempt', '6 attempts with backoff over 30 min', 'payments'],
            ['`payments-service` → PSP', '1.2 s HTTP timeout', 'None inside one attempt', 'payments'],
          ],
        },
        {
          kind: 'ask',
          question: 'Why does the PSP call move off the request path in the final design?',
          answer:
            'The PSP p99 is 900 ms and it sometimes times out. A cancel p99 of 400 ms cannot include it. The cancel returns `202 Accepted` with the refund in a pending state. A worker then drives the refund to a final state with its own budget.',
        },
      ],
    },
    {
      id: '35.1.s3',
      heading: 'The failure table',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:failure-table}} has one row per dependency and failure kind: slow, down, duplicate message, partial success, and old and new versions that run together. Each row states the behavior, the user-visible result, and the alert. The behavior names the state, the retry rule with its {{term:idempotency-key}}, and the compensation.',
        },
        {
          kind: 'table',
          head: ['Dependency', 'Failure', 'Behavior', 'User result', 'Alert'],
          rows: [
            ['PSP', 'Timeout', 'Stay `REFUND_PENDING`; retry with `refundId` as key, 6 attempts over 30 min; then `REFUND_FAILED` and a DLQ message', '"Refund in progress", then "Refund failed, support contacted"', 'DLQ depth > 0; oldest pending refund > 35 min'],
            ['PSP', 'Partial success (refund made, reply lost)', 'Next attempt with the same key returns the first result', 'One refund', 'None'],
            ['`order-events`', 'Duplicate `OrderCancelled`', 'Dedupe on `eventId` with a unique constraint (12.4)', 'One refund, one email', 'None'],
            ['`ledger-worker`', 'Crash mid-work', 'Message returns after the visibility timeout; insert is idempotent', 'Ledger entry within 5 min', 'Queue age > 5 min'],
            ['All', 'Old and new versions together', 'Consumers accept v1 events with and without new fields', 'No change', 'Consumer error rate > 0.5%'],
          ],
        },
        {
          kind: 'p',
          text: 'A row that says "retry on error" with no limit, no key, and no end state is a defect. It creates either duplicates or a pending state that lasts forever. Every row must end in a {{term:final-state}} within a stated time.',
        },
        {
          kind: 'ask',
          question: 'What happens to the 340 pending refunds from the scenario under this table?',
          answer:
            'Each one reaches `REFUND_FAILED` within about 30 minutes and goes to the dead-letter queue. The DLQ depth alert fires at once. If the retry worker itself stops, the alert on the oldest pending refund fires at 35 minutes. Support sees the failures on the same day, not after 3 days.',
        },
      ],
    },
    {
      id: '35.1.s4',
      heading: 'Rollout and rollback in the spec',
      blocks: [
        {
          kind: 'p',
          text: 'State the deploy order: expand the schema, deploy the consumers, deploy the producers behind a flag, then contract ({{term:expand-and-contract}}, 23.4). State the canary scope and the {{term:abort-criteria}} (27.4). State which steps cannot roll back: the contract step and any external side effect, such as money sent to the PSP.',
        },
        { kind: 'diagram', diagramId: 'd35-rollout-order', caption: 'Only the last step leaves the rollback zone. Step through the order.' },
        {
          kind: 'notice',
          level: 'warning',
          text: 'A spec that puts a `DROP COLUMN` in the same release as the code that stops reading it has no rollback. A revert starts old code against a schema that no longer has the column.',
        },
      ],
    },
    {
      id: '35.1.s5',
      heading: 'Failure-path acceptance tests and the 10-point rubric',
      blocks: [
        {
          kind: 'p',
          text: 'Each failure row becomes a {{term:failure-path-acceptance-test}}. Given a fault and a load, when the flow runs, then a measurable result holds within a time. A test with no load or no threshold cannot fail, so it proves nothing.',
        },
        {
          kind: 'table',
          head: ['Failure row', 'Fault', 'Load', 'Pass threshold'],
          rows: [
            ['PSP timeout', '10 s delay on 5% of PSP calls', '50 RPS for 10 min', '0 double refunds; 100% final within 35 min; no false page'],
            ['PSP down', 'PSP returns 503 on all calls for 40 min', '5 RPS', 'Each refund ends in `REFUND_FAILED` and the DLQ; the DLQ alert fires'],
            ['Duplicate event', 'Deliver each `OrderCancelled` twice', '20 events per second', 'Exactly 1 ledger entry and 1 email per refund'],
            ['Worker crash mid-work', 'Kill `ledger-worker` every 2 min', '20 events per second', '0 lost entries; queue age < 5 min'],
            ['Old and new versions', 'Run v1 and v2 consumers together', 'Production event mix replay', 'Consumer error rate < 0.1%'],
          ],
        },
        {
          kind: 'p',
          text: 'Score every system spec with the same {{term:spec-rubric}}. One point each:',
        },
        {
          kind: 'list',
          ordered: true,
          items: [
            'Scope and non-goals.',
            'Responsibility table.',
            'Contracts with owner and compatibility rule.',
            'Numeric limits with load and percentile.',
            'Deadline budget per hop.',
            'Failure table.',
            'Data changes and their rollback.',
            'Security: authorization, tenant scope, and an audit event.',
            'Rollout with abort criteria.',
            'Failure-path acceptance tests.',
          ],
        },
        {
          kind: 'ask',
          question: 'An agent spec scores 9 of 10 but has no failure table. Do you approve it?',
          answer:
            'No. Points 6 and 10 depend on each other: without failure rows, the failure-path tests have nothing to test. The score hides a missing core part. Send it back for the failure table and the tests that come from it.',
        },
      ],
    },
  ],
  worked: {
    title: 'From one line to limits, failure rows, a test, and a rollout',
    problem: [
      {
        kind: 'p',
        text: 'Request: "Let customers cancel an order in the first 30 minutes and get a full refund". Points 1–3 are done: scope, the responsibility table, and the contract list. Write the rest of the core.',
      },
    ],
    steps: [
      {
        text: 'List the services and the owner of each contract: `orders-api` owns the cancel endpoint and `OrderCancelled`; `payments-service` owns the `refunds` table and the PSP call.',
        fade: 0,
      },
      {
        text: 'Set the limits. The cancel API returns `202 Accepted`, p99 ≤ 400 ms at 300 RPS. 99.9% of refunds reach a final state within 35 minutes.',
        fade: 0,
      },
      {
        text: 'Split the deadlines. `orders-api` has 2 s for its own work: the order update and the outbox row. In the worker, each `payments-service` attempt has 1.5 s, and the PSP timeout inside it is 1.2 s.',
        fade: 0,
      },
      {
        text: 'Failure row, PSP timeout: stay `REFUND_PENDING`, retry with the same `refundId` as the key, 6 attempts with backoff over 30 minutes. Then `REFUND_FAILED`, a dead-letter message, and an alert.',
        fade: 1,
      },
      {
        text: 'Failure row, duplicate `OrderCancelled`: `ledger-worker` dedupes on the event ID with a unique constraint (12.4). The user sees one refund and one email.',
        fade: 1,
      },
      {
        text: 'Test: inject a 10 s PSP delay on 5% of calls at 50 RPS for 10 minutes. Pass if there are 0 double refunds and 100% of refunds are final within 35 minutes. The pending-age alert must stay silent, because each refund finishes on a retry.',
        fade: 2,
      },
      {
        text: 'Rollout: flag off by default, canary at 5% of tenants. Abort if the refund error rate is above 1% for 10 minutes. The PSP refund itself cannot roll back.',
        fade: 0,
      },
    ],
    result:
      'The spec now has numbers that a dashboard can check and a final state for every failure. It has a test that injects the real fault, and a rollout that names its irreversible step.',
  },
  failureModes: [
    {
      title: 'An unmeasurable limit',
      symptom: 'The launch review cannot say pass or fail. The team argues about the word "fast" for an hour.',
      signals: 'The dashboard shows cancel p99 at 1.9 s. The spec has no number to compare with it. The agent says the work meets the spec, and this is true.',
      fix: 'Each limit has a metric, a percentile or ratio, a load, and a window. Reject a spec with words such as "fast", "reliable", or "scalable" and no number.',
    },
    {
      title: 'Happy-path tests only',
      symptom: 'All 6 acceptance tests are green. 340 orders stay in `REFUND_PENDING` for 3 days.',
      signals:
        'The gauge `refund_pending_oldest_age_seconds` reads 259200 (3 days). No alert rule selects it. PSP logs show `504 upstream timeout` on 2% of refund calls.',
      fix: 'Write one failure-path test per failure row. Add an alert on the age of the oldest pending refund, with a threshold from the end-to-end limit.',
    },
    {
      title: 'Budgets that contradict across services',
      symptom: 'Clients see errors on cancel, and some customers get two refunds.',
      signals:
        'Traces show the `orders-api` span ends at 2,000 ms with status 504, while its child `payments-service` span lasts 5,840 ms with a successful PSP call. Each 504 is followed by a client retry within 3 s.',
      fix: 'Use one deadline table for the whole flow. Keep inner timeouts shorter than outer ones, use {{term:deadline-propagation}}, and send an idempotency key to the PSP.',
    },
  ],
  drill: {
    id: '35.1.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'c'],
    prompt:
      'An agent wrote this system spec and the event schema that it references. Mark every line that makes the spec contradict itself, contradict the schema, or fail during rollback.',
    artifact: {
      title: 'specs/cancel-refund.md and contracts/order-events/OrderCancelled.schema.json',
      language: 'markdown',
      lines: [
        '# Spec: cancel order with full refund (v1)',
        'Author: coding agent, session 7f3a. Reviewers: orders, payments, ledger owners.',
        '',
        '## 1. Scope',
        'Customers cancel an order within 30 minutes of purchase and get a full refund.',
        'Non-goal: partial refunds are out of scope for v1, because the PSP contract supports only full-amount refunds.',
        'Non-goal: cancel after shipment.',
        '',
        '## 2. Responsibilities',
        '| Service          | Owns                                          | Reviewer  |',
        '| orders-api       | POST /orders/{id}/cancel, orders table, OrderCancelled | orders    |',
        '| payments-service | PSP refund call, refunds table                | payments  |',
        '| ledger-worker    | ledger entries                                | ledger    |',
        '| notifier         | refund email                                  | platform  |',
        '',
        '## 3. Limits',
        '- POST /orders/{id}/cancel: p99 <= 300 ms at 300 RPS peak, 5-minute windows.',
        '- Refunds per tenant: max 500 per hour (429 above it).',
        '- OrderCancelled message size: max 64 KB.',
        '',
        '## 4. Dependencies',
        '| Dependency          | p99    | Availability |',
        '| PSP refund API      | 900 ms | 99.9%        |',
        '| PostgreSQL (orders) | 8 ms   | 99.95%       |',
        '',
        '## 5. Flow',
        '1. orders-api checks the 30-minute window, the order status, and the tenant.',
        '2. orders-api calls payments-service POST /refunds with the OrderCancelled payload and waits for the PSP result.',
        '3. On success, orders-api sets status CANCELLED and publishes OrderCancelled (outbox).',
        '4. ledger-worker consumes OrderCancelled and writes one refund entry.',
        '5. notifier consumes OrderCancelled and sends the refund email.',
        '',
        '## 6. Failure behavior',
        '- PSP error or timeout: payments-service sends Idempotency-Key = payload.refundId and retries any error 3 times, then returns 502.',
        '- Duplicate OrderCancelled: ledger-worker skips seen event IDs (unique index on ledger_entries.event_id).',
        '- Worker crash: the message returns to the queue after the visibility timeout.',
        '',
        '## 7. Data changes',
        '- Migration 0051: ALTER TABLE orders ADD COLUMN refund_status text;',
        '- Migration 0052: ALTER TABLE orders DROP COLUMN cancel_note; v1 code stops reading it.',
        '',
        '## 8. Security',
        "- The handler checks that the order belongs to the caller's tenant and user (404 otherwise).",
        '- Each cancel writes an audit event with actor, order ID, amount, and request ID.',
        '',
        '## 9. Rollout',
        '- One release: migrations 0051 and 0052 and the new code, behind flag cancel_refund_v1.',
        '- Canary: 5% of tenants for 1 hour. Abort if the cancel error rate > 1% for 10 minutes.',
        '- Rollback: revert the deploy.',
        '',
        '## 10. Acceptance tests',
        '- Cancel at minute 29 returns 200; cancel at minute 31 returns 409.',
        "- Cancel of another tenant's order returns 404 and writes no refund.",
        '- Each OrderCancelled delivered twice gives exactly one ledger entry.',
        '',
        '--- contracts/order-events/OrderCancelled.schema.json ---',
        '{',
        '  "$schema": "https://json-schema.org/draft/2020-12/schema",',
        '  "title": "OrderCancelled",',
        '  "type": "object",',
        '  "required": ["eventId", "orderId", "tenantId", "amount", "currency", "occurredAt"],',
        '  "properties": {',
        '    "eventId":    { "type": "string", "format": "uuid" },',
        '    "orderId":    { "type": "string" },',
        '    "tenantId":   { "type": "string" },',
        '    "amount":     { "type": "string", "pattern": "^[0-9]+\\\\.[0-9]{2}$" },',
        '    "currency":   { "type": "string", "minLength": 3, "maxLength": 3 },',
        '    "occurredAt": { "type": "string", "format": "date-time" }',
        '  },',
        '  "additionalProperties": false',
        '}',
      ],
    },
    defects: [
      {
        lines: [17, 23, 28],
        title: 'The latency limit contradicts the flow and the dependency table',
        why: 'Line 28 calls the PSP synchronously inside the cancel request. Line 23 gives the PSP p99 as 900 ms. A cancel p99 of 300 ms on line 17 cannot hold, and nobody can meet the spec.',
        fix: 'Move the PSP call off the request path: return `202 Accepted` with `REFUND_PENDING`, and let a worker drive the refund. Or keep the call and raise the limit, with a deadline table that fits.',
      },
      {
        lines: [34, 61, 70],
        title: 'The idempotency key that the failure rule needs does not exist in the contract',
        why: 'Line 34 sends `payload.refundId` as the key, but the schema has no `refundId` and line 70 forbids extra fields. The key is empty, so each retry after a PSP timeout can refund again. "Retry any error" also retries 4xx errors that never succeed.',
        fix: 'Add a required `refundId` (UUID, made once by `orders-api`) to the schema in a contract task. Retry only timeouts, 5xx, and 429, with a limit and a final state.',
      },
      {
        lines: [40, 47, 49],
        title: 'The rollback cannot work, because the same release drops a column',
        why: 'Line 40 drops `orders.cancel_note`, which the old version still reads. Line 47 ships it with the new code, and line 49 plans a revert. A revert starts old Pods against a schema with no column, so every order read fails.',
        fix: 'Move the `DROP COLUMN` to a later release after the new code has run at 100%. State in the rollout that the contract step is irreversible.',
      },
    ],
    decoys: [
      {
        lines: [6],
        why: 'This is a valid non-goal with a stated reason. Partial refunds need a different PSP call and a different ledger rule, so excluding them from v1 is a scope decision, not a defect.',
      },
    ],
    explanation:
      'Each defect sits between two parts of the spec, or between the spec and the schema. Read each limit against the flow and the dependency table, each retry rule against the contract, and each rollback line against the data changes.',
  },
  retrieval: [
    {
      id: '35.1.r1',
      type: 'written',
      exercise: 'spec',
      proofs: ['c'],
      prompt:
        'Points 1–3 of this system spec are filled in. Write points 4–10 for the cancel-and-refund flow: limits, deadline table, failure table, data changes with rollback and security, rollout, and failure-path tests.',
      artifact: {
        title: 'specs/cancel-refund.md (points 1-3)',
        language: 'markdown',
        lines: [
          '## 1. Scope',
          'Cancel within 30 min of purchase gives a full refund. Non-goals: partial refunds, cancel after shipment.',
          '## 2. Responsibilities',
          '| orders-api       | cancel endpoint, orders table, OrderCancelled | orders   |',
          '| payments-service | refunds table, PSP refund call                | payments |',
          '| ledger-worker    | ledger entries                                | ledger   |',
          '| notifier         | refund email                                  | platform |',
          '## 3. Contracts',
          '- POST /orders/{id}/cancel (OpenAPI), owner orders, additive only',
          '- OrderCancelled v2 (adds required refundId), owner orders, consumers first',
          '- refunds table (new), owner payments, expand and contract',
          '## 4. Limits ... ## 10. Acceptance tests   <- write these',
        ],
      },
      modelAnswer: [
        'Limits: cancel returns 202 with p99 ≤ 400 ms at 300 RPS in 5-minute windows. 99.9% of refunds are final within 35 min. Max 500 refunds per tenant per hour; queue age ≤ 5 min.',
        'Deadlines: `orders-api` 2 s; `payments-service` attempt 1.5 s; PSP timeout 1.2 s; the PSP call runs in a worker, not in the request.',
        'Failure table: on a PSP timeout, keep `REFUND_PENDING` and retry 6 times over 30 min with `refundId` as the key. Then `REFUND_FAILED`, a DLQ message, and an alert on DLQ depth > 0. A backup alert fires when the oldest pending refund is older than 35 min. Duplicate events dedupe on `eventId`.',
        'Data and security: expand only in this release; drop columns later. The handler checks tenant and user, and each cancel writes an audit event.',
        'Rollout: consumers first, producers behind a flag, 5% of tenants, abort if the refund error rate > 1% for 10 min. The PSP refund and the contract step cannot roll back.',
        'Tests: a 10 s PSP delay on 5% of calls at 50 RPS for 10 min. Pass: 0 double refunds and 100% final within 35 min. Duplicate delivery gives 1 ledger entry. v1 and v2 consumers together give < 0.1% errors.',
      ],
      rubric: [
        { id: 'k1', text: 'Each limit has a metric, a percentile or ratio, a load, and a window, including one end-to-end limit to a final state.' },
        { id: 'k2', text: 'One deadline table where each inner timeout is shorter than its caller, with the PSP call off the request path or inside the budget.' },
        { id: 'k3', text: 'Failure rows state the end state, the retry limit with the idempotency key, the user result, and the alert.' },
        { id: 'k4', text: 'Data changes have a rollback path, and security names authorization, tenant scope, and an audit event.' },
        { id: 'k5', text: 'Rollout states the deploy order, the canary scope, the abort criteria, and the steps that cannot roll back.' },
        { id: 'k6', text: 'At least one failure-path test per failure row, each with a fault, a load, and a pass threshold.' },
      ],
      passCount: 4,
      explanation:
        'Points 4–10 are where agent specs fail most often. Each answer part must give a number or a rule that a test or a dashboard can check.',
    },
    {
      id: '35.1.r2',
      type: 'match',
      exercise: 'label',
      proofs: ['b', 'c'],
      prompt: 'Match each sentence from an agent spec to the rubric point that it gives evidence for.',
      pairs: [
        { id: 'a', left: '"99.9% of refunds reach a final state within 35 minutes at 300 RPS peak."', right: 'Numeric limits with load and percentile' },
        { id: 'b', left: '"PSP timeout 1.2 s; payments attempt 1.5 s; orders-api 2 s."', right: 'Deadline budget per hop' },
        { id: 'c', left: '"Duplicate OrderCancelled: dedupe on eventId; user sees one refund; no alert."', right: 'Failure table' },
        { id: 'd', left: '"Abort if the refund error rate is above 1% for 10 minutes."', right: 'Rollout with abort criteria' },
        { id: 'e', left: '"Kill ledger-worker every 2 minutes at 20 events per second; 0 lost entries."', right: 'Failure-path acceptance tests' },
      ],
      explanation:
        'A rubric point is met only by a sentence that a reviewer can check. Mapping sentences to points shows which points have no sentence at all.',
    },
    {
      id: '35.1.r3',
      type: 'order',
      exercise: 'order',
      proofs: ['c'],
      prompt: 'Put the rollout steps of a system spec that adds a field to an event and a column to a table in order.',
      items: [
        { id: 'a', text: 'Expand the schema: add the new column, nullable or with a constant default.' },
        { id: 'b', text: 'Deploy the consumers that accept events with and without the new field.' },
        { id: 'c', text: 'Deploy the producers with the feature flag off.' },
        { id: 'd', text: 'Turn the flag on for 5% of tenants, with abort criteria.' },
        { id: 'e', text: 'Increase to 100% and let it run for the soak period.' },
        { id: 'f', text: 'In a later release, contract the schema: drop the old column.' },
      ],
      explanation:
        'Readers go before writers, so no consumer sees a shape it cannot read. The contract step is last and separate, because it is the step that cannot roll back.',
    },
    {
      id: '35.1.r4',
      type: 'choice',
      exercise: 'recall',
      proofs: ['c'],
      prompt: 'Which limit can a failure-path acceptance test check?',
      options: [
        {
          id: 'a',
          text: '"A 10 s PSP delay on 5% of calls at 50 RPS for 10 minutes: 100% of refunds are final within 35 minutes".',
          correct: true,
          why: 'It names the fault, the load, the duration, the metric, and the threshold. A test can fail against it.',
        },
        {
          id: 'b',
          text: '"The refund flow handles PSP failures gracefully."',
          correct: false,
          why: '"Gracefully" has no measure. Any behavior can be called graceful after the fact.',
        },
        {
          id: 'c',
          text: '"Refund p99 ≤ 2 s."',
          correct: false,
          why: 'It has a percentile but no load, no window, and no fault. It is a happy-path limit, not a failure-path test.',
        },
        {
          id: 'd',
          text: '"The system retries failed refunds until they succeed."',
          correct: false,
          why: 'It has no limit and no final state. It describes an unbounded retry, which is a defect, not a test.',
        },
      ],
      explanation: 'A failure-path test needs four parts: an injected fault, a load, a measurable result, and a time.',
    },
    {
      id: '35.1.r5',
      type: 'choice',
      exercise: 'review',
      proofs: ['b'],
      prompt:
        'A system spec says: "`checkout-api` timeout 3 s. `inventory-service` timeout 2 s, 2 retries. `warehouse-db` statement timeout 1.5 s." What is wrong?',
      options: [
        {
          id: 'a',
          text: '`inventory-service` can spend up to 6 s with its retries, which is more than the 3 s of its caller.',
          correct: true,
          why: 'Three attempts of 2 s each is 6 s. The caller gives up at 3 s while the inner work continues, which wastes capacity and can repeat side effects.',
        },
        {
          id: 'b',
          text: 'The statement timeout must be longer than the service timeout.',
          correct: false,
          why: 'It is the other way. An inner timeout longer than its caller means work that nobody waits for.',
        },
        {
          id: 'c',
          text: 'Nothing. Each value is less than 3 s.',
          correct: false,
          why: 'This checks each value alone. The retry count multiplies the inner value, so the sum is what counts against the caller.',
        },
        {
          id: 'd',
          text: 'Retries are never permitted between services.',
          correct: false,
          why: 'Bounded retries are normal. They must fit inside the caller budget and use an idempotency key for side effects.',
        },
      ],
      explanation:
        'Check the deadline table as a sum per hop: attempts × timeout plus backoff must fit inside the remaining deadline of the caller.',
    },
  ],
  checklist: [
    'Each limit has a metric, a percentile or ratio, a load, and a window.',
    'There is one deadline table, and each inner timeout, multiplied by its attempts, fits inside its caller.',
    'Each failure row states the end state, the retry rule with its idempotency key, the user result, and the alert.',
    'The rollout states the deploy order, the abort criteria, and the steps that cannot roll back.',
    'There is at least one failure-path acceptance test per failure row, with a fault, a load, and a pass threshold.',
  ],
  glossary: [
    'system-spec',
    'responsibility-table',
    'contract-list',
    'end-to-end-limit',
    'deadline-budget-table',
    'failure-table',
    'final-state',
    'failure-path-acceptance-test',
    'spec-rubric',
  ],
};
