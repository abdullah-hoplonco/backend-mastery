import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'test-strategy',
    term: 'Test strategy',
    definition:
      'The plan that says which risks of a service each test type must observe, where each test runs, and how long the suite may take. It starts from the risks, not from the test types.',
  },
  {
    id: 'risk-map',
    term: 'Risk map',
    definition:
      'A table with one row per risk of a service and one column per test type. Each cell says if that test type can observe the risk. An empty row is a gap.',
  },
  {
    id: 'test-shape',
    term: 'Test shape',
    definition:
      'The ratio between unit, integration, and end-to-end tests in a suite. The right shape follows where the risk of the service is: in its logic, or in its database and network calls.',
  },
  {
    id: 'test-pyramid',
    term: 'Test pyramid',
    definition:
      'A test shape with many fast unit tests, fewer integration tests, and very few end-to-end tests. It fits a service with a large logic layer.',
  },
  {
    id: 'integration-heavy-shape',
    term: 'Integration-heavy shape',
    definition:
      'A test shape where most tests run the service against real dependencies, such as a real PostgreSQL. It fits a service that is mostly SQL and calls to other services, with little logic.',
  },
  {
    id: 'end-to-end-test',
    term: 'End-to-end test',
    definition:
      'A test that sends a request through many deployed services and their stores. It sees the full path, but it is slow, flaky, and hard to debug, so a suite keeps only a few.',
  },
  {
    id: 'fault-double',
    term: 'Fault double',
    definition:
      'A replacement for a dependency in a test that returns errors, delays, or duplicate messages on purpose. It lets a test run a failure path on every build.',
  },
  {
    id: 'negative-test',
    term: 'Negative test',
    definition:
      'A test that checks that the service refuses something: a request from the wrong tenant, an invalid input, or a duplicate. It passes when the refusal happens.',
  },
  {
    id: 'flaky-test',
    term: 'Flaky test',
    definition:
      'A test that passes and fails on the same code. Common causes are races, shared state between tests, real clocks, and order dependence. A flaky test can hide a real race in the service.',
  },
  {
    id: 'test-quarantine',
    term: 'Test quarantine',
    definition:
      'A state where a flaky test still runs but does not block a merge. It has an owner and a date to fix it. It replaces automatic retries, which hide the failure.',
  },
  {
    id: 'line-coverage',
    term: 'Line coverage',
    definition:
      'The share of code lines that ran during the tests. It shows what ran, not what the tests checked, so a high value does not prove that a risk is tested.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd28-test-reach',
    title: 'What each test type can see',
    cols: 4,
    rows: 4,
    nodes: [
      { id: 'unit', kind: 'process', label: 'Unit test', sub: 'one process', col: 0, row: 0 },
      { id: 'integ', kind: 'service', label: 'Integration', sub: 'service + real DB', col: 1, row: 0 },
      { id: 'contract', kind: 'service', label: 'Contract test', sub: 'two services', col: 2, row: 0 },
      { id: 'mig', kind: 'datastore', label: 'Migration test', sub: 'prod-volume copy', col: 3, row: 0 },
      { id: 'n-unit', kind: 'note', label: 'sees: logic', sub: 'blind: SQL, races', col: 0, row: 1 },
      { id: 'n-integ', kind: 'note', label: 'sees: SQL, locks', sub: 'blind: other teams', col: 1, row: 1 },
      { id: 'n-contract', kind: 'note', label: 'sees: API shape', sub: 'blind: meaning', col: 2, row: 1 },
      { id: 'n-mig', kind: 'note', label: 'sees: lock time', sub: 'blind: app logic', col: 3, row: 1 },
      { id: 'load', kind: 'process', label: 'Load test', sub: 'staging, weekly', col: 0, row: 2 },
      { id: 'chaos', kind: 'process', label: 'Chaos experiment', sub: 'injected fault', col: 1, row: 2 },
      { id: 'synth', kind: 'client', label: 'Synthetic check', sub: 'prod, scheduled', col: 2, row: 2 },
      { id: 'canary', kind: 'balancer', label: 'Canary', sub: 'prod, 5% traffic', col: 3, row: 2 },
      { id: 'n-load', kind: 'note', label: 'sees: capacity', sub: 'blind: correctness', col: 0, row: 3 },
      { id: 'n-chaos', kind: 'note', label: 'sees: fault paths', sub: 'blind: new code', col: 1, row: 3 },
      { id: 'n-synth', kind: 'note', label: 'sees: prod is up', sub: 'blind: rare paths', col: 2, row: 3 },
      { id: 'n-canary', kind: 'note', label: 'sees: real users', sub: 'blind: unmeasured', col: 3, row: 3 },
    ],
    edges: [
      { id: 'e1', from: 'unit', to: 'integ', kind: 'link', label: 'more real' },
      { id: 'e2', from: 'integ', to: 'contract', kind: 'link' },
      { id: 'e3', from: 'contract', to: 'mig', kind: 'link' },
      { id: 'e4', from: 'load', to: 'chaos', kind: 'link' },
      { id: 'e5', from: 'chaos', to: 'synth', kind: 'link' },
      { id: 'e6', from: 'synth', to: 'canary', kind: 'link', label: 'production' },
    ],
    steps: [
      {
        caption: 'A unit test runs logic inside one process. It is fast, but it never parses SQL or opens a second connection.',
        active: ['unit', 'n-unit'],
      },
      {
        caption: 'An integration test runs the service against a real PostgreSQL. It sees constraints, transactions, and locks.',
        active: ['integ', 'n-integ', 'e1'],
      },
      {
        caption: 'A contract test checks the interface between two teams. A migration test measures lock time on production volume.',
        active: ['contract', 'n-contract', 'mig', 'n-mig', 'e2', 'e3'],
      },
      {
        caption: 'Load tests see capacity. Chaos experiments see failure behavior. Neither checks that the results are correct.',
        active: ['load', 'n-load', 'chaos', 'n-chaos', 'e4'],
      },
      {
        caption: 'A synthetic check and a canary see production. They see only what their metrics measure.',
        active: ['synth', 'n-synth', 'canary', 'n-canary', 'e5', 'e6'],
      },
    ],
  },
  {
    id: 'd28-test-shape',
    title: 'Two test shapes for orders-api',
    cols: 2,
    rows: 4,
    nodes: [
      { id: 'p-e2e', kind: 'note', label: 'E2E: 20', sub: '12 min, flaky', col: 0, row: 0 },
      { id: 'p-int', kind: 'note', label: 'Mocked repo: 180', sub: '20 s, sees no SQL', col: 0, row: 1 },
      { id: 'p-unit', kind: 'note', label: 'Unit: 2,200', sub: '40 s', col: 0, row: 2 },
      { id: 'p-sum', kind: 'note', label: 'Pyramid', sub: '91% line coverage', col: 0, row: 3 },
      { id: 'i-e2e', kind: 'note', label: 'E2E: 6', sub: 'core checkout only', col: 1, row: 0 },
      { id: 'i-int', kind: 'note', label: 'Real DB: 1,400', sub: '~2 min, 8 workers', col: 1, row: 1 },
      { id: 'i-unit', kind: 'note', label: 'Unit: 600', sub: 'pricing, rules', col: 1, row: 2 },
      { id: 'i-sum', kind: 'note', label: 'Integration-heavy', sub: 'sees SQL and races', col: 1, row: 3 },
    ],
    edges: [],
    groups: [
      { id: 'g-p', label: 'pyramid', col: 0, row: 0, w: 1, h: 4 },
      { id: 'g-i', label: 'integration-heavy', col: 1, row: 0, w: 1, h: 4 },
    ],
  },
  {
    id: 'd28-failure-paths',
    title: 'One test per failure path',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'sqs', kind: 'queue', label: 'SQS queue', sub: 'at-least-once', col: 0, row: 0 },
      { id: 'api', kind: 'service', label: 'orders-api', sub: 'under test', col: 1, row: 0 },
      { id: 'pay', kind: 'external', label: 'payments fake', sub: 'fault double', col: 2, row: 0 },
      { id: 'db', kind: 'datastore', label: 'PostgreSQL 16', sub: 'real, in container', col: 1, row: 1 },
      { id: 'n', kind: 'note', label: 'assert state', sub: 'rows, status, calls', col: 3, row: 0 },
    ],
    edges: [
      { id: 'm1', from: 'sqs', to: 'api', kind: 'async', label: 'message' },
      { id: 'c1', from: 'api', to: 'pay', kind: 'sync', label: 'POST /charges' },
      { id: 'r1', from: 'pay', to: 'api', kind: 'reply', label: '201 / 503', labelSide: 'b' },
      { id: 'w1', from: 'api', to: 'db', kind: 'sync', label: 'INSERT' },
    ],
    steps: [
      {
        caption: 'Success path: the fake returns 201, and the test asserts one order row with status `paid`. Agent suites usually stop here.',
        active: ['api', 'pay', 'db', 'c1', 'r1', 'w1'],
        packet: 'c1',
      },
      {
        caption: 'Dependency error: the fault double returns 503. The test asserts the retry policy and that no row says `paid`.',
        active: ['api', 'pay', 'r1'],
        failed: ['r1'],
        packet: 'r1',
      },
      {
        caption: 'Delay past the timeout: the fake waits 3 s. The test asserts the timeout and the `unknown` state, because the charge may have happened.',
        active: ['api', 'pay', 'c1'],
        failed: ['c1'],
        packet: 'c1',
      },
      {
        caption: 'Duplicate delivery: the test sends the same SQS message twice. It asserts one charge call and one row.',
        active: ['sqs', 'api', 'db', 'm1', 'w1'],
        failed: ['m1'],
        packet: 'm1',
      },
    ],
  },
  {
    id: 'd28-ci-time',
    title: 'Estimate CI time',
    cols: 5,
    rows: 1,
    nodes: [
      { id: 'a', kind: 'note', label: '1,400 tests', sub: 'real-DB tests', col: 0, row: 0 },
      { id: 'b', kind: 'note', label: '× 0.6 s', sub: 'mean per test', col: 1, row: 0 },
      { id: 'c', kind: 'note', label: '÷ 8 workers', sub: 'one DB each', col: 2, row: 0 },
      { id: 'd', kind: 'note', label: '+ 25 s', sub: 'container start', col: 3, row: 0 },
      { id: 'e', kind: 'note', label: '≈ 130 s', sub: 'about 2.2 min', col: 4, row: 0 },
    ],
    edges: [
      { id: 'x1', from: 'a', to: 'b', kind: 'link' },
      { id: 'x2', from: 'b', to: 'c', kind: 'link' },
      { id: 'x3', from: 'c', to: 'd', kind: 'link' },
      { id: 'x4', from: 'd', to: 'e', kind: 'link' },
    ],
  },
];

export const lesson: Lesson = {
  id: '28.1',
  title: 'Test strategy for services',
  minutes: 22,
  objectives: [
    'Map test types to the risks of a service, and find the risks that no test can observe.',
    'Select a test shape for a service with a thin logic layer and a large database layer, and give the reason.',
    'Estimate the CI time of a test suite from the test count, the test duration, and the parallel workers.',
  ],
  pretest: [
    {
      id: '28.1.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A service has 91% line coverage. Last quarter it had a duplicate charge after a queue redelivery. What does the coverage number tell you about that risk?',
      options: [
        {
          id: 'a',
          text: 'Nothing. Coverage counts lines that ran, not whether a test sent a message twice and checked the result.',
          correct: true,
          why: 'The consumer code runs in a success-path test, so its lines count as covered. No test sends a duplicate, so the risk is not checked.',
        },
        {
          id: 'b',
          text: 'The risk is 91% covered.',
          correct: false,
          why: 'Coverage is a share of lines, not of risks. One line can run in many tests and still never meet a duplicate message.',
        },
        {
          id: 'c',
          text: 'The consumer code must be in the uncovered 9%.',
          correct: false,
          why: 'The consumer code is usually covered by a success-path test. The gap is a missing scenario, not missing lines.',
        },
        {
          id: 'd',
          text: 'Coverage proves the code is correct, so the incident came from infrastructure.',
          correct: false,
          why: 'A duplicate charge is a code defect in idempotency. Coverage cannot prove correctness, so this conclusion stops the search too early.',
        },
      ],
      explanation:
        'Coverage measures execution, not verification. Start from the risks and ask which test can fail for each one.',
    },
    {
      id: '28.1.p2',
      type: 'choice',
      exercise: 'tradeoff',
      prompt:
        'A service is 70% SQL queries and calls to two other services. It has almost no business rules. Where should most of its tests be?',
      options: [
        {
          id: 'a',
          text: 'Integration tests against a real database and fakes of the other services.',
          correct: true,
          why: 'The risk sits in the SQL, the constraints, and the calls. Only a real database can show a wrong constraint or a race.',
        },
        {
          id: 'b',
          text: 'Unit tests with a mocked database, because they are fastest.',
          correct: false,
          why: 'A mock returns what the test tells it. It cannot show any SQL defect, which is where this service fails.',
        },
        {
          id: 'c',
          text: 'End-to-end tests across all services.',
          correct: false,
          why: 'End-to-end tests see the full path, but they are slow and flaky. A suite built mostly from them gets skipped or retried.',
        },
      ],
      explanation:
        'Put most tests where the risk is. For a service with little logic, the risk is at the database and the network.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: '`orders-api` has 2,400 tests and 91% line coverage. The agent report says "fully tested". In one quarter the service has three incidents.',
    },
    {
      kind: 'list',
      items: [
        'A duplicate charge after an SQS redelivery.',
        'A cross-tenant read through a new filter parameter.',
        'A 6-minute lock queue from a migration on `order_items`.',
      ],
    },
    {
      kind: 'p',
      text: 'No test in the suite could fail for any of the three causes. You must decide which tests the agent writes next.',
    },
  ],
  segments: [
    {
      id: '28.1.s1',
      heading: 'Start from risks, not from test types',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:test-strategy|test strategy}} starts with a list of the ways the service can hurt users or data. For each risk, select the cheapest test that can observe it. Write the result as a {{term:risk-map|risk map}}.',
        },
        {
          kind: 'table',
          head: ['Risk', 'Cheapest test that can fail for it', 'Blind to it'],
          rows: [
            ['Data integrity (constraints, transactions)', 'Integration test, real PostgreSQL', 'Unit test, mocked repository'],
            ['Concurrency (duplicates, races)', 'Integration test, two connections, duplicate message', 'Any single-request test'],
            ['Contract break with another team', 'Contract test or spec diff', 'Provider tests alone'],
            ['Migration lock and duration', 'Migration test on a production-volume copy', 'Tests on a 50,000-row database'],
            ['Dependency failure', 'Integration test with a fault double; chaos experiment', 'Success-path tests'],
            ['Overload', '{{term:load-test|Load test}} (24.5)', 'Functional tests'],
            ['Deploy and config', 'Canary with abort metrics; synthetic check', 'Pre-merge tests'],
            ['Authorization and tenant isolation', 'Two-tenant negative test', 'One-tenant tests'],
          ],
        },
        {
          kind: 'p',
          text: '{{term:line-coverage|Line coverage}} counts lines that ran. It does not count risks that a test checked. A suite with 91% coverage can have an empty row for every risk on this map.',
        },
        {
          kind: 'ask',
          question: 'An incident fix merges with a new test. How do you check that the test covers the incident risk?',
          answer:
            'Revert the fix and run the test. It must fail on the old code. If it passes on the old code, it does not observe the risk that caused the incident.',
        },
      ],
    },
    {
      id: '28.1.s2',
      heading: 'What each test type can see',
      blocks: [
        {
          kind: 'p',
          text: 'Each test type sees a different part of the system. Closer to production means more real behavior, but slower feedback and fewer runs. Step through the diagram to see what each type is blind to.',
        },
        { kind: 'diagram', diagramId: 'd28-test-reach', caption: 'Top row: tests before merge. Bottom row: tests that need a real environment or production.' },
        {
          kind: 'notice',
          level: 'note',
          text: 'AWS names its synthetic checks "canaries" (CloudWatch Synthetics). This module says "synthetic check", so "canary" keeps its deploy meaning: a {{term:canary-deploy|canary deploy}} (27.4).',
        },
      ],
    },
    {
      id: '28.1.s3',
      heading: 'Test shape and its cost',
      blocks: [
        {
          kind: 'p',
          text: 'The {{term:test-pyramid|test pyramid}} has many unit tests and few {{term:end-to-end-test|end-to-end tests}}. It fits a service with a large logic layer. `orders-api` is mostly SQL and calls, so most of its risk sits at the database and the network.',
        },
        {
          kind: 'p',
          text: 'That service needs an {{term:integration-heavy-shape|integration-heavy shape}}: many tests against a real database, fewer unit tests, and a few end-to-end tests for core flows. The {{term:test-shape|test shape}} follows the risk, not a fixed ratio.',
        },
        { kind: 'diagram', diagramId: 'd28-test-shape', caption: 'Same service, two shapes. The left shape has more tests and sees less.' },
        {
          kind: 'ask',
          question: 'Why not move all 2,200 unit tests to end-to-end tests to see more?',
          answer:
            'End-to-end tests are slow and flaky, because they depend on many deployed services and shared data. A suite of thousands takes hours and fails for reasons unrelated to the change. Engineers then retry or skip it.',
        },
      ],
    },
    {
      id: '28.1.s4',
      heading: 'Failure paths and fault doubles',
      blocks: [
        {
          kind: 'p',
          text: 'Agent suites test the success path. A lead asks for one test per {{term:failure-path|failure path}}: a duplicate message, a timeout, a dependency 503, and a retry after an unknown outcome. A {{term:fault-double|fault double}} returns these errors on purpose.',
        },
        { kind: 'diagram', diagramId: 'd28-failure-paths', caption: 'Four tests, four paths. Each asserts the stored state, not only the status code.' },
        {
          kind: 'p',
          text: 'Security tests belong here too. A {{term:negative-test|negative test}} checks that the service refuses something. The {{term:cross-tenant-test|cross-tenant test}} from 23.8 is the main one: tenant B must get 404 for an order of tenant A.',
        },
      ],
    },
    {
      id: '28.1.s5',
      heading: 'Flaky tests and CI time',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:flaky-test|flaky test}} passes and fails with no code change. Automatic retry of failed tests hides it, and it can hide a real race in the service. Put the test in {{term:test-quarantine|quarantine}} with an owner and a date, and fix the cause.',
        },
        {
          kind: 'p',
          text: 'CI time decides if engineers wait for the tests or bypass them. Estimate it before you accept a new test plan.',
        },
        { kind: 'diagram', diagramId: 'd28-ci-time', caption: 'Real-database tests in parallel, one database per worker.' },
        {
          kind: 'notice',
          level: 'caution',
          text: 'A test that fails in 4% of runs with `duplicate key value violates unique constraint` is often not flaky. The same race can happen in production. Read the production logs before you call a test flaky.',
        },
      ],
    },
  ],
  worked: {
    title: 'Build the risk map for orders-api',
    problem: [
      {
        kind: 'p',
        text: 'Build the risk map for `orders-api` and find the gaps that the three incidents show. Today the suite has 2,200 unit tests, 180 tests with a mocked repository, and 20 end-to-end tests.',
      },
    ],
    steps: [
      {
        text: 'List eight risks from the service design: integrity, concurrency, contracts, migrations, dependency failure, overload, deploy and config, authorization.',
        fade: 0,
      },
      {
        text: 'Mark the current tests on the map. Unit and mocked tests see only logic. The 20 end-to-end tests see the success path of checkout.',
        fade: 0,
      },
      {
        text: 'Duplicate delivery: no consumer test sends the same message twice. This is a gap in the concurrency row.',
        fade: 1,
      },
      {
        text: 'Cross-tenant read: every test seeds one tenant, so no test can see data of another tenant leak. This is a gap in the authorization row.',
        fade: 1,
      },
      {
        text: 'Migration lock: no test runs a migration on production volume. This is a gap in the migration row.',
        fade: 0,
      },
      {
        text: 'Select the cheapest test for each gap: a real-database test with a duplicate message, a two-tenant test, and a migration test on a clone.',
        fade: 0,
      },
      {
        text: 'Estimate the CI cost: 1,400 real-database tests × 0.6 s ÷ 8 workers ≈ 105 s, plus 25 s container start. The total is about 2.2 minutes.',
        fade: 2,
      },
    ],
    result:
      'Three gaps, three cheap tests, and a CI cost of about 2 minutes. Each new test must fail when you revert the matching incident fix.',
  },
  failureModes: [
    {
      title: 'Coverage without risk checks',
      symptom: 'The suite is green with high coverage, but incidents keep coming from concurrency, contracts, and migrations.',
      signals:
        'Line coverage above 90%. The incidents of the last quarter have causes that no test observes. A revert of an incident fix fails no test.',
      fix: 'Keep a risk map in the repository. Each incident adds a test that fails on the old code, and the review checks the map.',
    },
    {
      title: 'A flaky suite hides a race',
      symptom: 'The same test fails in 4% of runs. CI retries it and the build turns green.',
      signals:
        'The CI config retries failed tests 3 times. The production log shows `duplicate key value violates unique constraint "orders_tenant_id_idempotency_key_key"` at the same rate.',
      fix: 'Stop the automatic retry for that test. Find the race in the code. Quarantine only with an owner and a date.',
    },
    {
      title: 'A slow suite gets skipped',
      symptom: 'Engineers merge without waiting for the tests.',
      signals:
        'PR checks take 38 minutes. Merges with `[skip ci]` or an admin bypass increase every week.',
      fix: 'Run tests on parallel workers with one template database each. Move slow end-to-end tests to a post-merge stage.',
    },
  ],
  drill: {
    id: '28.1.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'c'],
    prompt:
      'An agent wrote this test plan for `orders-api`. The team will use it for the next quarter. Mark each line that leaves a named risk with no test that can fail for it.',
    artifact: {
      title: 'docs/test-plan-orders-api.md (agent output)',
      language: 'markdown',
      lines: [
        '# orders-api test plan (Q1)',
        '',
        '## Risks',
        '1. SQS delivers `payment-events` at least once; a redelivery must not charge twice.',
        '2. Each order belongs to one tenant; no tenant may read another tenant\'s orders.',
        '3. Idempotency is enforced by UNIQUE (tenant_id, idempotency_key) on `orders`.',
        '4. payments-api can time out or return 503.',
        '5. Migrations on `order_items` (900M rows) can block writes.',
        '',
        '## Test matrix',
        '| Area | Tests | Type |',
        '|---|---|---|',
        '| Pricing rules | 410 tests, table-driven | unit |',
        '| Order repository | `vi.mock("pg")`; assert SQL text and params per method | unit |',
        '| payment-events consumer | parse event, call `markPaid()`, ack the message | unit |',
        '| payments client | fake returns 201, 503, and a 3 s delay; assert retry and `unknown` state | integration |',
        '| AuthZ middleware | seed tenant `t-acme`; owner gets 200, no token 401, viewer role 403 | integration |',
        '| Migrations | run on a production-volume clone with replayed writes; report lock hold | migration |',
        '| Checkout flow | 6 tests: create, pay, cancel, refund, list, get | end-to-end |',
        '',
        '## CI stages',
        '- PR: unit + integration (Testcontainers, postgres:16.4, 8 workers), about 4 min.',
        '- Post-merge: end-to-end on staging, about 9 min.',
        '- Weekly: load test on staging (k6), results to the perf channel.',
        '- Flaky tests: quarantine label with owner and fix date; no automatic retries.',
      ],
    },
    defects: [
      {
        lines: [15],
        title: 'The at-least-once risk has no duplicate-delivery test',
        why: 'Risk 1 names redelivery, but the consumer tests send each message once. A handler that charges twice passes every test.',
        fix: 'Add a real-database consumer test that delivers the same message twice. Assert one charge call and one `paid` row.',
      },
      {
        lines: [17],
        title: 'Authorization tests use one tenant only',
        why: 'With only `t-acme` in the database, no query can return data of another tenant. A filter that drops the tenant predicate still passes. This is a security gap.',
        fix: 'Seed tenants A and B. Call each endpoint as B with the ids of A, and assert 404 and no rows.',
      },
      {
        lines: [14],
        title: 'The unique constraint never runs in a test',
        why: 'Risk 3 depends on a database constraint. A mocked `pg` client does not parse SQL or check constraints, so a wrong `ON CONFLICT` target or a missing index passes.',
        fix: 'Run the repository tests against real PostgreSQL with the real migrations. Add a test that inserts the same key twice.',
      },
    ],
    decoys: [
      {
        lines: [19],
        why: 'Six end-to-end tests for the core flow is correct. End-to-end tests are slow and flaky, so a suite keeps few of them and puts the detail in integration tests.',
      },
      {
        lines: [24],
        why: 'A weekly load test on staging is a normal place for capacity checks. Load tests do not belong in every PR run.',
      },
    ],
    explanation:
      'The plan lists the right risks, then tests them at the wrong level. Each defect is a risk row where every test is blind. The defects interact: the consumer test cannot catch a double charge, and the mocked repository cannot show that the constraint behind idempotency is wrong.',
  },
  retrieval: [
    {
      id: '28.1.r1',
      type: 'match',
      exercise: 'label',
      proofs: ['b'],
      diagramId: 'd28-test-reach',
      prompt: 'Match each risk with the cheapest test type that can fail for it.',
      pairs: [
        { id: 'a', left: 'A wrong `ON CONFLICT` target in an INSERT', right: 'Integration test with real PostgreSQL' },
        { id: 'b', left: 'A provider renames a response field that a consumer reads', right: 'Contract test' },
        { id: 'c', left: 'A foreign key holds a write lock for minutes on 900M rows', right: 'Migration test on a production-volume copy' },
        { id: 'd', left: 'Retries amplify load when a dependency adds 500 ms', right: 'Chaos experiment' },
        { id: 'e', left: 'A discount rule rounds the wrong way', right: 'Unit test' },
      ],
      explanation:
        'Each test type sees one layer. Select the cheapest one that can observe the risk, then check that it fails when the defect is present.',
    },
    {
      id: '28.1.r2',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c'],
      justify: true,
      prompt:
        '`ledger-api` stores entries with SQL, enforces three unique constraints, and calls one internal service. It has about 300 lines of logic. The current suite is 1,900 unit tests with a mocked database. Which test shape do you ask the agent to build?',
      options: [
        {
          id: 'a',
          text: 'Integration-heavy: most tests against real PostgreSQL, unit tests for the 300 lines of logic, a few end-to-end tests.',
          correct: true,
          why: 'The risk is in the SQL, the constraints, and the transactions. Only a real database can observe it. The small logic layer needs only a small unit suite.',
        },
        {
          id: 'b',
          text: 'Keep the pyramid and add more mocked unit tests until coverage reaches 95%.',
          correct: false,
          why: 'More mocked tests raise coverage but observe no constraint or transaction. The blind rows of the risk map stay blind.',
        },
        {
          id: 'c',
          text: 'Replace the suite with end-to-end tests in a shared staging environment.',
          correct: false,
          why: 'End-to-end tests see the path, but shared data and many services make them slow and flaky. They also miss races that need exact timing.',
        },
        {
          id: 'd',
          text: 'Use an in-memory database emulator for all tests to keep them fast.',
          correct: false,
          why: 'An emulator does not reproduce PostgreSQL locks, isolation, or every constraint form. It hides the same risks that the mock hides.',
        },
      ],
      explanation:
        'The test shape follows the risk. A service that is mostly SQL needs most of its tests to run SQL against the real engine.',
    },
    {
      id: '28.1.r3',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'A suite has 2,000 integration tests at 0.9 s each and 3,000 unit tests at 5 ms each. CI runs 6 workers, each with its own database, and container start takes 30 s. Estimate the CI time in seconds.',
      unit: 's',
      answer: 333,
      tolerance: { kind: 'ratio', factor: 2 },
      steps: [
        'Integration: 2,000 × 0.9 s = 1,800 s of test time.',
        'Unit: 3,000 × 0.005 s = 15 s. This is small next to the integration time.',
        'Parallel: (1,800 + 15) ÷ 6 ≈ 303 s.',
        'Add the container start: 303 + 30 ≈ 333 s, about 5.5 minutes.',
      ],
      explanation:
        'Integration tests use most of the CI time. More workers, each with its own database, decrease the time almost in proportion, until the CI machine runs out of CPU.',
    },
    {
      id: '28.1.r4',
      type: 'choice',
      exercise: 'recall',
      proofs: ['b'],
      prompt:
        'A test of the order consumer fails in 3% of CI runs with `duplicate key value violates unique constraint`. The agent proposes to retry failed tests 3 times in CI. What do you do?',
      options: [
        {
          id: 'a',
          text: 'Reject the retry. Check production logs for the same error, find the race, and quarantine the test with an owner and a date.',
          correct: true,
          why: 'The error can come from a real race in the consumer. A retry turns the signal green and the race stays in production.',
        },
        {
          id: 'b',
          text: 'Accept the retry, because 3% is a normal flake rate.',
          correct: false,
          why: 'A flake rate is not normal by default. This error message points at a concurrency defect that users can also hit.',
        },
        {
          id: 'c',
          text: 'Delete the test, because it does not pass reliably.',
          correct: false,
          why: 'Deleting the test removes the only signal of the race. The defect stays and no test can show it.',
        },
        {
          id: 'd',
          text: 'Run the test in serial mode so that it stops failing.',
          correct: false,
          why: 'Serial mode can hide the race in the test, but production still runs consumers in parallel. The cause is not fixed.',
        },
      ],
      explanation:
        'A flaky test is a signal. Find out if the flake is in the test or in the service before you hide it.',
    },
    {
      id: '28.1.r5',
      type: 'choice',
      exercise: 'review',
      proofs: ['b'],
      multiple: true,
      prompt:
        'An agent test plan for a multi-tenant service lists these tests. Which risks have no test that can fail for them? Select all that apply.',
      artifact: {
        title: 'test plan excerpt',
        language: 'markdown',
        lines: [
          '- Unit: 800 tests on pricing and validation.',
          '- Repository: real PostgreSQL 16, real migrations, one tenant seeded.',
          '- Payments client: fake returns 201 only.',
          '- Consumer: each test sends one message.',
        ],
      },
      options: [
        {
          id: 'a',
          text: 'Cross-tenant reads',
          correct: true,
          why: 'With one tenant seeded, no query can leak data of another tenant. The test cannot fail for this risk.',
        },
        {
          id: 'b',
          text: 'Duplicate message delivery',
          correct: true,
          why: 'Each consumer test sends one message, so a handler that is not idempotent passes.',
        },
        {
          id: 'c',
          text: 'Payment provider errors and timeouts',
          correct: true,
          why: 'The fake returns only 201. No test runs the 503 or timeout path.',
        },
        {
          id: 'd',
          text: 'A wrong unique constraint in the repository',
          correct: false,
          why: 'The repository tests run real PostgreSQL with the real migrations, so a constraint defect can fail them.',
        },
      ],
      explanation:
        'Read each test for what it cannot see. One tenant, one message, and one fake response each leave a risk row empty.',
    },
  ],
  checklist: [
    'Each named risk has at least one test that can fail for it, and the risk map is in the repository.',
    'There is one test per failure path: duplicate message, timeout, dependency error, and unknown outcome.',
    'A negative authorization test uses two tenants and asserts 404 with the ids of the other tenant.',
    'Tests that touch SQL run against a real database, not a mocked client.',
    'Flaky tests are in quarantine with an owner and a date, and CI does not retry them automatically.',
    'The CI time estimate stays under the limit the team waits for, with parallel workers and one database each.',
  ],
  glossary: [
    'test-strategy',
    'risk-map',
    'test-shape',
    'test-pyramid',
    'integration-heavy-shape',
    'end-to-end-test',
    'fault-double',
    'negative-test',
    'flaky-test',
    'test-quarantine',
    'line-coverage',
  ],
};
