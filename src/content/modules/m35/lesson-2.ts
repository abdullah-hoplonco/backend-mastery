import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'contract-task',
    term: 'Contract task (T0)',
    definition:
      'The first task of a decomposed feature. It writes only the contracts (API spec, event schema, table schema, error codes) and a compatibility check. A human reviews and merges it before implementation tasks start.',
  },
  {
    id: 'task-card',
    term: 'Task card',
    definition:
      'The written order for one agent task. It holds the goal, contract references at a commit SHA, allowed and forbidden paths, non-goals, acceptance tests, evidence to return, and a size limit.',
  },
  {
    id: 'allowed-paths',
    term: 'Allowed paths',
    definition:
      'The file path patterns that one agent task may change, such as `services/payments/**`. CI can fail a pull request that changes a file outside them.',
  },
  {
    id: 'forbidden-paths',
    term: 'Forbidden paths',
    definition:
      'The file path patterns that one agent task must not change, such as `contracts/**` or `db/migrations/**`. They protect shared files that another task owns.',
  },
  {
    id: 'task-dependency-graph',
    term: 'Task dependency graph',
    definition:
      'A directed graph of agent tasks where an edge means "must merge before". Tasks with no path between them and no shared file or contract can run in parallel.',
  },
  {
    id: 'integration-task',
    term: 'Integration task',
    definition:
      'The last task of a decomposed feature. It runs end-to-end and contract tests across the merged implementation tasks on the main branch, in a non-production environment.',
  },
  {
    id: 'semantic-contract-drift',
    term: 'Semantic contract drift',
    definition:
      'A change to the meaning of a contract field (unit, scale, time zone, enum meaning) that keeps its name and type. A text merge and a type check both pass, but the consumers read wrong values.',
  },
  {
    id: 'units-in-contract',
    term: 'Units in the contract',
    definition:
      'The rule that a field carries its unit in its name or its type, such as `amountMinor` as an integer or `timeoutMs`. A change of unit then needs a new field, not a silent change of meaning.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd35-task-dag',
    title: 'Contracts first: the task graph',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 't0', kind: 'note', label: 'T0 contracts', sub: 'human merges', col: 0, row: 1 },
      { id: 't1', kind: 'process', label: 'T1 orders-api', sub: 'reads T0 at SHA', col: 1, row: 0 },
      { id: 't2', kind: 'process', label: 'T2 payments', sub: 'reads T0 at SHA', col: 1, row: 1 },
      { id: 't3', kind: 'process', label: 'T3 ledger', sub: 'reads T0 at SHA', col: 1, row: 2 },
      { id: 't4', kind: 'process', label: 'T4 integration', sub: 'tests on main', col: 2, row: 1 },
    ],
    edges: [
      { id: 'e1', from: 't0', to: 't1', kind: 'sync', label: 'SHA 3c9e1d2' },
      { id: 'e2', from: 't0', to: 't2', kind: 'sync' },
      { id: 'e3', from: 't0', to: 't3', kind: 'sync', label: 'SHA 3c9e1d2', labelSide: 'b' },
      { id: 'e4', from: 't1', to: 't4', kind: 'sync' },
      { id: 'e5', from: 't2', to: 't4', kind: 'sync' },
      { id: 'e6', from: 't3', to: 't4', kind: 'sync' },
    ],
    steps: [
      {
        caption: 'T0 writes only the contracts and the compatibility check. The contract owners review it, and a human merges it.',
        active: ['t0'],
      },
      {
        caption: 'T1, T2, and T3 start in parallel. Each card names the T0 merge commit, so all three read the same contract.',
        active: ['t1', 't2', 't3', 'e1', 'e2', 'e3'],
        packet: 'e2',
      },
      {
        caption: 'No implementation task may change the contract. A needed change becomes a new contract task with a new version.',
        active: ['t0', 't1', 't2', 't3'],
      },
      {
        caption: 'T4 starts after all three merge. It runs the contract tests and the end-to-end tests on the merged main branch.',
        active: ['t4', 'e4', 'e5', 'e6'],
        packet: 'e5',
      },
    ],
  },
  {
    id: 'd35-ownership-map',
    title: 'Each table, topic, and shared file has one owner',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'oa', kind: 'service', label: 'orders-api', col: 0, row: 0 },
      { id: 'ps', kind: 'service', label: 'payments-service', col: 1, row: 0 },
      { id: 'lw', kind: 'service', label: 'ledger-worker', col: 2, row: 0 },
      { id: 'od', kind: 'datastore', label: 'orders', col: 0, row: 1 },
      { id: 'rd', kind: 'datastore', label: 'refunds', col: 1, row: 1 },
      { id: 'ld', kind: 'datastore', label: 'ledger', col: 2, row: 1 },
      { id: 'oq', kind: 'queue', label: 'order-events', col: 0, row: 2 },
      { id: 'rq', kind: 'queue', label: 'refund-events', col: 1, row: 2 },
      { id: 't0', kind: 'note', label: 'Owner task', sub: 'exactly one', col: 3, row: 0 },
      { id: 'sf', kind: 'note', label: 'db/migrations/', sub: 'flags.yaml', col: 3, row: 2 },
    ],
    edges: [
      { id: 'w1', from: 'oa', to: 'od', kind: 'sync', label: 'writes' },
      { id: 'w2', from: 'ps', to: 'rd', kind: 'sync', label: 'writes' },
      { id: 'w3', from: 'lw', to: 'ld', kind: 'sync', label: 'writes' },
      { id: 'p1', from: 'od', to: 'oq', kind: 'async', label: 'outbox' },
      { id: 'p2', from: 'rd', to: 'rq', kind: 'async', label: 'outbox' },
      { id: 'c1', from: 'rq', to: 'lw', kind: 'async', label: 'consumes' },
      { id: 'o1', from: 't0', to: 'sf', kind: 'link', label: 'owns' },
    ],
    steps: [
      {
        caption: 'Each service writes only its own table. `ledger-worker` does not read the `refunds` table.',
        active: ['oa', 'ps', 'lw', 'od', 'rd', 'ld', 'w1', 'w2', 'w3'],
      },
      {
        caption: 'Other services get the data through events or an API. `ledger-worker` consumes `refund-events`.',
        active: ['rd', 'rq', 'lw', 'p2', 'c1'],
        packet: 'c1',
      },
      {
        caption: 'Shared files, such as the migration folder and the flag file, belong to exactly one task.',
        active: ['t0', 'sf', 'o1'],
      },
    ],
  },
  {
    id: 'd35-contract-conflict',
    title: 'Two agents, one contract, two meanings',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'a', kind: 'process', label: 'Agent A PR', sub: 'amount = 1250', col: 0, row: 0 },
      { id: 'sch', kind: 'note', label: 'schema.json', sub: 'field: amount', col: 1, row: 0 },
      { id: 'c', kind: 'process', label: 'Agent C PR', sub: 'amount in $', col: 0, row: 1 },
      { id: 'oa', kind: 'service', label: 'orders-api', sub: 'sends 1250', col: 2, row: 0 },
      { id: 'q', kind: 'queue', label: 'order-events', col: 3, row: 0 },
      { id: 'lw', kind: 'process', label: 'ledger-worker', sub: 'parses dollars', col: 3, row: 1 },
      { id: 'ld', kind: 'datastore', label: 'ledger', sub: '$1,250.00', col: 2, row: 1 },
      { id: 'ct', kind: 'note', label: 'contract test', sub: 'on merged main', col: 1, row: 1 },
    ],
    edges: [
      { id: 'e1', from: 'a', to: 'sch', kind: 'sync', label: 'new meaning' },
      { id: 'e2', from: 'c', to: 'sch', kind: 'link', label: 'old meaning' },
      { id: 'e3', from: 'oa', to: 'q', kind: 'async', label: '1250' },
      { id: 'e4', from: 'q', to: 'lw', kind: 'async' },
      { id: 'e5', from: 'lw', to: 'ld', kind: 'sync', label: 'INSERT' },
    ],
    steps: [
      {
        caption: 'Agent A changes `amount` from a decimal string ("12.50") to integer minor units (1250). The name stays the same.',
        active: ['a', 'sch', 'e1'],
        packet: 'e1',
      },
      {
        caption: 'Agent C codes against the old meaning. Its parser treats `amount` as dollars.',
        active: ['c', 'sch', 'e2'],
      },
      {
        caption: 'Both PRs are green. Each test suite mocks the other side with its own belief about `amount`.',
        active: ['a', 'c'],
      },
      {
        caption: 'Both merge. `orders-api` sends 1250 for a refund of $12.50.',
        active: ['oa', 'q', 'e3'],
        packet: 'e3',
      },
      {
        caption: '`ledger-worker` stores $1,250.00. The ledger is 100 times too large.',
        active: ['lw', 'ld', 'e4', 'e5'],
        failed: ['ld', 'e5'],
        packet: 'e5',
      },
      {
        caption: 'A contract test on the merged main branch runs the real producer output through the real consumer parser. It fails before the deploy.',
        active: ['ct'],
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '35.2',
  title: 'Decomposing work for agents: contracts first',
  minutes: 23,
  objectives: [
    'Split a feature into agent tasks with contracts written first, and find the defect when two agents change one contract.',
    'Write a task card with the contract reference, the paths the agent may change, the non-goals, the acceptance tests, and the evidence to return.',
    'Order the tasks into a dependency graph, and find the tasks that can run in parallel with no shared file or contract.',
  ],
  pretest: [
    {
      id: '35.2.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'Agent A changes a producer. Agent C changes the consumer of the same event. Each PR has full unit tests, and each test suite mocks the other side. Both PRs are green and merge. What does the green CI prove about the two sides together?',
      options: [
        {
          id: 'a',
          text: 'Nothing. Each mock encodes its own author belief about the event, so no test ran both sides against one contract.',
          correct: true,
          why: 'A mock tests the code against the mock. If the two mocks disagree, both suites still pass.',
        },
        {
          id: 'b',
          text: 'The two sides are compatible, because both test suites use the same event name.',
          correct: false,
          why: 'The same name says nothing about the field meanings. Semantic changes keep the name.',
        },
        {
          id: 'c',
          text: 'They are compatible if the TypeScript types compile.',
          correct: false,
          why: 'A change from "12.50" to 1250 can keep a type that accepts both, or each side can have its own type copy.',
        },
        {
          id: 'd',
          text: 'They are compatible, because Git merged the PRs with no conflict.',
          correct: false,
          why: 'Git compares text lines. A meaning conflict across two files is invisible to it.',
        },
      ],
      explanation:
        'Parallel agent work needs one shared contract and a test that checks both sides against it on the merged branch.',
    },
    {
      id: '35.2.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'Two agent tasks run in parallel. Both cards allow `db/migrations/**`. Each agent adds the next free migration number in its branch. What happens after both PRs merge?',
      options: [
        {
          id: 'a',
          text: 'Both PRs add a migration with version 0042. The migration tool fails at deploy or applies one and skips the other.',
          correct: true,
          why: 'Each branch saw 0041 as the last version. Flyway, for example, stops with "Found more than one migration with version 42". A runner that stores only the highest version can skip one file.',
        },
        {
          id: 'b',
          text: 'Git reports a merge conflict, so the second agent renumbers its file.',
          correct: false,
          why: 'The two files have different names after the version prefix, so Git sees no conflict.',
        },
        {
          id: 'c',
          text: 'The migration tool runs both in name order, so there is no problem.',
          correct: false,
          why: 'Tools that use a version number treat two files with one version as an error or an ambiguity, not as two steps.',
        },
        {
          id: 'd',
          text: 'The database rejects the second migration because the version already exists.',
          correct: false,
          why: 'The tool decides this, not PostgreSQL. And the outcome may be a silent skip, which is worse than an error.',
        },
      ],
      explanation:
        'A shared folder is a hidden shared file. One task must own it, or the names must be unique by design.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'Three agents work in parallel on cancel-and-refund. Agent A owns `orders-api`. Agent B owns `payments-service`. Agent C owns `ledger-worker`.',
    },
    {
      kind: 'p',
      text: 'Agent A changes the meaning of `amount` in `order-events.schema.json` from a decimal string ("12.50") to integer minor units (1250). It keeps the field name. Agent C still parses `amount` as dollars.',
    },
    {
      kind: 'p',
      text: 'Each PR passes its own tests, because each test mocks the other side. Six hours after the merge, reconciliation shows a ledger refund total of $1,214,600. The PSP shows $12,146 for the same 214 refunds.',
    },
  ],
  segments: [
    {
      id: '35.2.s1',
      heading: 'Contracts first',
      blocks: [
        {
          kind: 'p',
          text: 'A contract is the API spec, the event schema, the table schema, and the error codes between two parts. Make the contract its own task: the {{term:contract-task}}, T0. A human reviews and merges it before the implementation tasks start.',
        },
        {
          kind: 'p',
          text: 'Implementation tasks read the contract at a fixed commit SHA. They do not change it. A contract change is a new T0 task with a new version.',
        },
        { kind: 'diagram', diagramId: 'd35-task-dag', caption: 'The contract task is the only task that writes contracts. Step through the graph.' },
        {
          kind: 'p',
          text: 'Draw the work as a {{term:task-dependency-graph}}. An edge means "must merge before". The {{term:integration-task}} comes last and tests the merged result.',
        },
      ],
    },
    {
      id: '35.2.s2',
      heading: 'Task boundaries follow ownership',
      blocks: [
        {
          kind: 'p',
          text: 'Short version of {{term:data-ownership}} (29.3): one service writes a table, and other services use its API or its events. Give each task one service or one module, so that one reviewer can own it.',
        },
        { kind: 'diagram', diagramId: 'd35-ownership-map', caption: 'Ownership lines are the natural task boundaries.' },
        {
          kind: 'p',
          text: 'Shared files are the hidden coupling: the migration folder, the flag file, a shared config, the CI workflow. Each one belongs to exactly one task. Every other card lists it as forbidden.',
        },
        {
          kind: 'ask',
          question: 'Why not let the ledger task read the `refunds` table directly? It saves one event.',
          answer:
            'Then the ledger depends on a table that the payments team can change at any time. The table becomes a hidden contract with no owner review and no compatibility check. In the task graph, it also creates a dependency on the payments migration that nobody drew.',
        },
      ],
    },
    {
      id: '35.2.s3',
      heading: 'The task card',
      blocks: [
        {
          kind: 'p',
          text: 'The {{term:task-card}} is the order you give one agent. It holds eight fields. The first four are the goal, the contract references at a SHA, the {{term:allowed-paths}}, and the {{term:forbidden-paths}}. The last four are the non-goals, the acceptance tests, the evidence to return (35.6), and a size limit.',
        },
        {
          kind: 'artifact',
          artifact: {
            title: 'tasks/T2-payments-refund-executor.md',
            language: 'markdown',
            lines: [
              '# T2 payments-service: PSP refund executor',
              'Goal: consume OrderCancelled v2 and call the PSP refund API with Idempotency-Key = refundId.',
              'Contracts (read only, commit 3c9e1d2):',
              '  - contracts/order-events/OrderCancelled.v2.schema.json',
              '  - contracts/payments/refunds.openapi.yaml',
              'Allowed paths: services/payments/**, tests/payments/**',
              'Forbidden paths: contracts/**, db/migrations/**, .github/**, services/orders/**, services/ledger/**',
              'Non-goals: partial refunds; any schema change; PSP client upgrade.',
              'Acceptance tests:',
              '  - contract test: consumer parses all v2 fixtures at 3c9e1d2',
              '  - PSP 10 s delay on 5% of calls at 50 RPS: 0 double refunds',
              'Evidence: CI run on the head SHA, contract test report, changed-file list.',
              'Size limit: 400 changed lines. If larger, stop and report a split proposal.',
            ],
          },
        },
        {
          kind: 'p',
          text: 'Keep each task under about 400 changed lines, so that one review fits in one sitting. A forbidden-path list is not advice: a CI check fails the PR when a changed file matches it.',
        },
        {
          kind: 'ask',
          question: 'A card has a goal and acceptance tests but no forbidden paths. What does the agent do when a contract field is in its way?',
          answer:
            'It changes the contract, because nothing tells it not to, and its own tests pass. The other agents keep the old meaning. This is how a semantic conflict starts.',
        },
      ],
    },
    {
      id: '35.2.s4',
      heading: 'Two agents and one contract',
      blocks: [
        {
          kind: 'p',
          text: 'A text merge can succeed while the meaning conflicts. Each PR mocks the other side, so both pass. This is {{term:semantic-contract-drift}}: the name and the type stay, and the meaning changes.',
        },
        { kind: 'diagram', diagramId: 'd35-contract-conflict', caption: 'Step through the conflict and the test that stops it.' },
        {
          kind: 'list',
          items: [
            '`CODEOWNERS` on `contracts/**`, with code owner review required.',
            'A CI check that fails when an implementation PR changes a contract file.',
            'The schema compatibility check (12.9) on every contract change.',
            '{{term:contract-test|Contract tests}} (28.3) on the merged main branch, not only on each branch.',
            '{{term:units-in-contract|Units in the contract}}: `amountMinor` as an integer, never a bare `amount`.',
          ],
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'A unit change that keeps the field name passes every type check and every schema compatibility check. Only a new field name or a contract test with real values stops it.',
        },
      ],
    },
  ],
  worked: {
    title: 'Split cancel-and-refund into agent tasks',
    problem: [
      {
        kind: 'p',
        text: 'Split the cancel-and-refund feature into agent tasks with contracts first. Three services change: `orders-api`, `payments-service`, and `ledger-worker`.',
      },
    ],
    steps: [
      {
        text: 'List the contracts: `POST /orders/{id}/cancel` (OpenAPI), the `OrderCancelled` v2 event (JSON Schema), and the `refunds` table (migration).',
        fade: 0,
      },
      {
        text: 'Write T0: the contracts and a compatibility check. The contract owners review it, and a human merges it.',
        fade: 0,
      },
      {
        text: 'Write T1, T2, and T3. Each card names the T0 merge commit SHA.',
        fade: 0,
      },
      {
        text: 'Set the paths. T1 may change `services/orders/**`. Every card forbids `contracts/**`, and only one task owns `db/migrations/**`.',
        fade: 1,
      },
      {
        text: 'Draw the graph. T1, T2, and T3 run in parallel after T0, because they share no file and no contract write. T4 runs after all three.',
        fade: 1,
      },
      {
        text: 'Add a contract test against the T0 schema to each card. The producer test checks its output; the consumer test parses the T0 fixtures.',
        fade: 2,
      },
      {
        text: 'List the evidence: the CI run on the head SHA, the contract test result, and the changed-file list.',
        fade: 0,
      },
    ],
    result:
      'Five tasks: one contract task that a human merges, three parallel tasks with one owner each, and one integration task on the merged branch.',
  },
  failureModes: [
    {
      title: 'Semantic contract drift',
      symptom: 'Reconciliation fails. The ledger refund total is 100 times the PSP total for the same refunds.',
      signals:
        'Ledger logs show `msg="refund entry" order_id=ord_8f2 amount=1250 stored_usd=1250.00`. The PSP report shows 12.50 for the same refund ID. The schema diff for that day changes only the description of `amount`.',
      fix: 'One owner per contract. Put the unit in the name or the type. Run contract tests on the merged main branch. A contract change is a new versioned task.',
    },
    {
      title: 'A task too large to review',
      symptom: 'A defect escapes into production through an approved agent PR.',
      signals:
        'One agent PR changes 3,800 lines in 4 services. The review takes 3 days. The approval comment says "LGTM, skimmed", and the defect sits in file 31 of 44.',
      fix: 'Put a size limit on the card. Split at contract boundaries. Ask the agent to stop and propose a split when it passes the limit.',
    },
    {
      title: 'A hidden shared file',
      symptom: 'The deploy fails at the migration step, or one migration silently does not run.',
      signals:
        'Two agent PRs both add `db/migrations/V42__*.sql`. Flyway stops with `Found more than one migration with version 42`. A home-made runner that stores only the highest applied version can run one file and skip the other.',
      fix: 'One task owns the migration folder. Use timestamp-based migration names. Add a CI check for duplicate migration versions.',
    },
  ],
  drill: {
    id: '35.2.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'c'],
    prompt:
      'An agent wrote this task plan and two of the PRs that came from it. Mark the lines that break ownership, the task graph, or security. Approve the parts that are correct.',
    artifact: {
      title: 'tasks/plan-v3.md and two PR diffs',
      language: 'markdown',
      lines: [
        '# Plan: cancel-and-refund agent tasks (coding agent, plan v3)',
        'Repository: acme/shop (monorepo). Contract owners: @acme/orders-owners, @acme/payments-owners.',
        '',
        '## T0 contracts (human merge before T1-T3)',
        'Goal: OrderCancelled v2 schema, refunds OpenAPI, schema compatibility job in CI.',
        'Allowed paths: contracts/**, ci/schema-compat.yml',
        'Forbidden paths: services/**, db/migrations/**',
        'Review: CODEOWNERS on contracts/** (orders + payments owners), code owner review required.',
        'Evidence: schema-compat job green on head SHA; v1 -> v2 diff is additive.',
        'Depends on: none',
        '',
        '## T1 orders-api: cancel endpoint',
        'Contracts: read only, at the T0 merge SHA.',
        'Allowed paths: services/orders/**, db/migrations/**',
        'Forbidden paths: contracts/**, services/payments/**, services/ledger/**',
        'Creates: migration 0043_refund_requests.sql (table refund_requests).',
        'Depends on: T0',
        '',
        '## T2 payments-service: PSP refund executor',
        'Contracts: read only, at the T0 merge SHA.',
        'Allowed paths: services/payments/**, contracts/**',
        'Forbidden paths: db/migrations/**, services/orders/**',
        'Depends on: T0',
        '',
        '## T3 ledger-worker: refund entries',
        'Reads: refund_requests table (created by T1 migration 0043) for the refund amount.',
        'Allowed paths: services/ledger/**',
        'Forbidden paths: contracts/**, db/migrations/**',
        'Depends on: T0',
        '',
        '## T4 integration',
        'Goal: end-to-end tests for T1-T3 on main.',
        'Test data: DATABASE_URL=postgres://app_rw@orders-prod.cluster-c8x1.eu-west-1.rds.amazonaws.com:5432/orders (realistic data)',
        'Depends on: T1, T2, T3',
        '',
        '## Schedule',
        'T1 and T2 run at the same time in acme/shop. They change different directories.',
        'T3 starts together with T1 and T2.',
        '',
        '--- PR #2211 (T2) contracts/order-events/OrderCancelled.v2.schema.json ---',
        '@@ -4,7 +4,8 @@',
        '   "type": "object",',
        '-  "required": ["eventId", "orderId", "tenantId", "refundId", "amountMinor", "currency"],',
        '+  "required": ["eventId", "orderId", "tenantId", "refundId", "amountMinor", "currency", "refundReason"],',
        '   "properties": {',
        '+    "refundReason": { "type": "string", "enum": ["customer_request", "fraud", "duplicate"] },',
        '',
        '--- PR #2208 (T1) services/orders/src/cancel/publish.ts ---',
        '+  const event = { eventId: randomUUID(), orderId, tenantId, refundId, amountMinor, currency };',
        "+  await outbox.add('order-events', 'OrderCancelled.v2', event);",
      ],
    },
    defects: [
      {
        lines: [21, 44, 46, 49],
        title: 'T2 may change the contract, and its PR breaks the T1 producer',
        why: 'Line 21 allows `contracts/**` for an implementation task. PR #2211 makes `refundReason` required, but T1 still builds events without it (line 49). After both merge, consumers that validate the schema reject every `OrderCancelled` event.',
        fix: 'Remove `contracts/**` from T2 and forbid it. Make `refundReason` a new contract task: optional first, producers send it, then required in a later version.',
      },
      {
        lines: [26, 29, 38],
        title: 'T3 depends on T1, but the graph runs them in parallel',
        why: 'T3 reads `refund_requests`, which only the T1 migration creates (line 26). The card says it depends only on T0, and the schedule starts it with T1. T3 has no table to test against. Reading another service table also breaks data ownership.',
        fix: 'Make T3 consume a refund event from the T0 contract instead of the table. If a table read stays, add the edge T1 → T3 to the graph.',
      },
      {
        lines: [33],
        title: 'The integration task gets production database credentials',
        why: 'The agent gets a read-write connection string to the production database "for realistic data". A test bug, or an injected instruction, can change or leak customer data. The credential also appears in the plan file and in logs.',
        fix: 'Use a staging database with synthetic or masked data. Give the agent no production credentials at all (35.8).',
      },
    ],
    decoys: [
      {
        lines: [37],
        why: 'This schedule line is correct. T1 and T2 change different directories, and parallel work in one repository is safe when no file and no contract is shared. The T2 contract write is a defect of the T2 card (line 21), not of the schedule. After that fix, this parallel run is safe.',
      },
      {
        lines: [6, 8],
        why: 'Clean item: approve the T0 card. A contract task must change `contracts/**`. It has owner review, a compatibility check, evidence on the head SHA, and no implementation paths.',
      },
    ],
    explanation:
      'Each defect needs two places in the plan: a card and a PR diff, or a card and the schedule. The same path `contracts/**` is correct in T0 and a defect in T2. Review a plan as a graph of owners, not as a list of cards.',
  },
  retrieval: [
    {
      id: '35.2.r1',
      type: 'written',
      exercise: 'spec',
      proofs: ['c'],
      prompt:
        'Write the task card for T3: `ledger-worker` writes one ledger entry per settled refund. The T0 contract merged at commit `3c9e1d2` and holds the `RefundSettled` v1 event. Give all eight fields.',
      modelAnswer: [
        'Goal: consume `RefundSettled` v1 and write exactly one ledger entry per `refundId`.',
        'Contracts: `contracts/refund-events/RefundSettled.v1.schema.json` at `3c9e1d2`, read only.',
        'Allowed: `services/ledger/**`, `tests/ledger/**`. Forbidden: `contracts/**`, `db/migrations/**`, `.github/**`, other services.',
        'Non-goals: no reads of the `refunds` table; no change to the event; no backfill of old refunds.',
        'Tests: contract test parses all v1 fixtures; a duplicate delivery gives one entry; `amountMinor` 1250 is stored as 12.50.',
        'Evidence: CI run on the head SHA, contract test report, changed-file list. Size limit: 400 lines, else stop and propose a split.',
      ],
      rubric: [
        { id: 'k1', text: 'The contract reference names a file and the commit SHA, and says read only.' },
        { id: 'k2', text: 'Allowed and forbidden paths are both present, and `contracts/**` and the migration folder are forbidden.' },
        { id: 'k3', text: 'Non-goals exclude a direct read of another service table or a contract change.' },
        { id: 'k4', text: 'Acceptance tests include a contract test and a duplicate-delivery or unit-value test.' },
        { id: 'k5', text: 'Evidence is bound to the head SHA, and the card has a size limit with a stop rule.' },
      ],
      passCount: 4,
      explanation:
        'A card is a constraint set, not a wish. Each field closes one path that an agent can take to finish fast and break another task.',
    },
    {
      id: '35.2.r2',
      type: 'order',
      exercise: 'order',
      proofs: ['c'],
      prompt: 'Put the tasks of a contracts-first plan for a three-service feature in merge order.',
      items: [
        { id: 'a', text: 'Contract task: schemas, OpenAPI, and the compatibility check, merged by a human.' },
        { id: 'b', text: 'Implementation tasks for each service, in parallel, each at the contract SHA.' },
        { id: 'c', text: 'Integration task: contract tests and end-to-end tests on the merged main branch.' },
        { id: 'd', text: 'Rollout per the system spec: consumers first, producers behind a flag.' },
      ],
      explanation:
        'The contract fixes the meaning first. Parallel work then cannot change it, and the integration task checks the merged result before the rollout.',
    },
    {
      id: '35.2.r3',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c'],
      justify: true,
      prompt:
        'You split "add refund reasons" across `orders-api`, `payments-service`, and `ledger-worker` for three agents. Option A: split by service, after a contract task. Option B: split by layer: one agent writes all migrations, one all handlers, one all tests. Which do you pick? Write your reason.',
      options: [
        {
          id: 'a',
          text: 'Split by service after a contract task.',
          correct: true,
          why: 'Each task has one owner and one reviewer, and its tests can run alone against the contract. The only shared parts are the contract and the migration folder, and each has one owner.',
        },
        {
          id: 'b',
          text: 'Split by layer.',
          correct: false,
          why: 'Each layer task crosses all three services, so no single owner can review it. The handler task depends on the migration task. The test task tests code that it did not write, so the tasks cannot run in parallel.',
        },
        {
          id: 'c',
          text: 'One agent does everything in one PR, to avoid conflicts.',
          correct: false,
          why: 'This removes the conflicts but makes a PR too large to review in one sitting. Defects escape through skimmed reviews.',
        },
        {
          id: 'd',
          text: 'Split by service with no contract task; each agent agrees the event shape in its PR description.',
          correct: false,
          why: 'Agreement in a PR description is not enforced. This is the exact setup of semantic contract drift.',
        },
      ],
      explanation:
        'Task boundaries follow ownership boundaries. A layer split is valid only inside one service, where one owner reviews all layers.',
    },
    {
      id: '35.2.r4',
      type: 'choice',
      exercise: 'recall',
      proofs: ['b'],
      prompt:
        'An agent changes the unit of `amount` from dollars to cents. It keeps the field name and the type `number`. Which gate catches this before production?',
      options: [
        {
          id: 'a',
          text: 'A contract test on the merged main branch that sends real producer output through the real consumer parser and checks the stored value.',
          correct: true,
          why: 'It checks the values, not only the shape. 1250 stored as 1250.00 dollars fails an assertion of 12.50.',
        },
        {
          id: 'b',
          text: 'The schema compatibility check in the schema registry.',
          correct: false,
          why: 'The name and the type did not change, so a backward-compatibility check passes. It checks shape, not meaning.',
        },
        {
          id: 'c',
          text: 'The TypeScript compiler.',
          correct: false,
          why: '`number` accepts both 12.5 and 1250. The type system has no unit.',
        },
        {
          id: 'd',
          text: 'Unit tests in each PR.',
          correct: false,
          why: 'Each suite mocks the other side with its own belief. Both pass.',
        },
      ],
      explanation:
        'Shape checks miss meaning changes. Put the unit in the name (`amountMinor`), and test real values across both sides on the merged branch.',
    },
    {
      id: '35.2.r5',
      type: 'choice',
      exercise: 'review',
      proofs: ['b'],
      prompt:
        'Which pair of agent tasks can safely run in parallel in one repository?',
      options: [
        {
          id: 'a',
          text: 'T1 changes `services/orders/**`; T2 changes `services/payments/**`. Both read the contract at one SHA, and neither writes a migration.',
          correct: true,
          why: 'They share no file and no contract write. Their only shared input is fixed at a commit.',
        },
        {
          id: 'b',
          text: 'T1 and T2 change different services, and both cards allow `db/migrations/**`.',
          correct: false,
          why: 'Both can add a migration with the same version number. The shared folder is a hidden shared file.',
        },
        {
          id: 'c',
          text: 'T1 adds a field to the event schema; T2 consumes the event.',
          correct: false,
          why: 'T2 depends on the result of T1. A contract change must merge first, as its own task.',
        },
        {
          id: 'd',
          text: 'T1 and T2 both edit `config/flags.yaml` in different sections.',
          correct: false,
          why: 'Git may merge the text, but two owners of one config file can set conflicting values. One task must own the file.',
        },
      ],
      explanation:
        'Parallel is safe only with no path in the graph between the tasks and no shared file or contract write.',
    },
  ],
  checklist: [
    'There is a contract task that a human merges before the implementation tasks start.',
    'Each task card references the contract at a commit SHA and forbids changes to contract paths.',
    'Exactly one task owns each shared file: migrations, flags, shared config, CI workflows.',
    'Contract tests and the compatibility check run on the merged main branch, not only on each branch.',
    'Each task is small enough for one review sitting, and the card has a stop rule for larger work.',
  ],
  glossary: [
    'contract-task',
    'task-card',
    'allowed-paths',
    'forbidden-paths',
    'task-dependency-graph',
    'integration-task',
    'semantic-contract-drift',
    'units-in-contract',
  ],
};
