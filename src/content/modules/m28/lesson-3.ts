import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'contract-test',
    term: 'Contract test',
    definition:
      'A test that checks the interface between two services: the requests one service sends and the response fields it reads. Each side runs its part in its own pipeline, with no shared environment.',
  },
  {
    id: 'consumer-driven-contract',
    term: 'Consumer-driven contract',
    definition:
      'A contract test where the consumer records what it sends and what it reads, and the provider must satisfy every recorded case. The provider then knows which fields each consumer depends on.',
  },
  {
    id: 'pact',
    term: 'Pact',
    definition:
      'A widely used tool for consumer-driven contract tests over HTTP and messages. The consumer test runs against a Pact mock server, and the provider replays the recorded cases.',
  },
  {
    id: 'pact-file',
    term: 'Pact file',
    definition:
      'The JSON contract that a consumer test produces. It lists each interaction: the provider state, the request, and the expected response with its matchers.',
  },
  {
    id: 'provider-verification',
    term: 'Provider verification',
    definition:
      'The provider-side step that replays each request from a pact file against the real provider and checks the response against the matchers. The result is stored in the broker by version.',
  },
  {
    id: 'provider-state',
    term: 'Provider state',
    definition:
      'A named precondition for one interaction, such as "order o-123 exists". A provider-state handler creates the test data before the verifier replays the request. It must exist only in the test build.',
  },
  {
    id: 'pact-broker',
    term: 'Pact Broker',
    definition:
      'A server that stores pacts and verification results by consumer and provider version, and records which version runs in each environment. PactFlow is a hosted version.',
  },
  {
    id: 'can-i-deploy',
    term: 'can-i-deploy',
    definition:
      'A Pact Broker check that runs before a deploy. It answers yes only if this version has a successful verification with every version of its partners in the target environment.',
  },
  {
    id: 'record-deployment',
    term: 'Record deployment',
    definition:
      'The broker command that marks a version as running in an environment after a deploy. `can-i-deploy` and the consumer version selectors depend on these records.',
  },
  {
    id: 'consumer-version-selector',
    term: 'Consumer version selector',
    definition:
      'A rule that tells provider verification which consumer pacts to check, such as `{ mainBranch: true }` or `{ deployedOrReleased: true }`. A narrow selector skips the version that runs in production.',
  },
  {
    id: 'type-matcher',
    term: 'Type matcher',
    definition:
      'A pact rule that accepts any value of the same type as the example, such as any string for `customerId`. It keeps pacts stable, but it accepts a value with a new meaning.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd28-pact-flow',
    title: 'Consumer-driven contract flow',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'cons', kind: 'service', label: 'billing-worker', sub: 'consumer test', col: 0, row: 0 },
      { id: 'file', kind: 'note', label: 'pact file', sub: 'requests + fields', col: 1, row: 0 },
      { id: 'broker', kind: 'datastore', label: 'Pact Broker', sub: 'pacts, results', col: 2, row: 0 },
      { id: 'prov', kind: 'service', label: 'orders-api', sub: 'verification', col: 3, row: 0 },
      { id: 'gate', kind: 'process', label: 'can-i-deploy', sub: 'before deploy', col: 2, row: 1 },
      { id: 'deploy', kind: 'process', label: 'deploy job', sub: 'record-deployment', col: 3, row: 1 },
    ],
    edges: [
      { id: 'e1', from: 'cons', to: 'file', kind: 'link', label: 'records' },
      { id: 'e2', from: 'file', to: 'broker', kind: 'async', label: 'publish' },
      { id: 'e3', from: 'broker', to: 'prov', kind: 'sync', label: 'fetch pacts' },
      { id: 'e4', from: 'prov', to: 'broker', kind: 'reply', label: 'result', labelSide: 'b' },
      { id: 'e5', from: 'gate', to: 'broker', kind: 'sync', label: 'query matrix' },
      { id: 'e6', from: 'gate', to: 'deploy', kind: 'sync', label: 'yes' },
    ],
    steps: [
      {
        caption: 'The consumer test runs against a Pact mock server. It records each request and only the response fields that `billing-worker` reads.',
        active: ['cons', 'file', 'e1'],
      },
      {
        caption: 'The consumer pipeline publishes the pact file to the broker with its version and branch.',
        active: ['file', 'broker', 'e2'],
        packet: 'e2',
      },
      {
        caption: 'The provider pipeline fetches the pacts that its selectors name. It replays each request against the real `orders-api`.',
        active: ['broker', 'prov', 'e3'],
        packet: 'e3',
      },
      {
        caption: 'The provider publishes the verification result for its own version. The broker now knows which pairs of versions work.',
        active: ['prov', 'broker', 'e4'],
        packet: 'e4',
      },
      {
        caption: 'Before each deploy, `can-i-deploy` checks this version against the partner versions in the target environment. After the deploy, the job records it.',
        active: ['gate', 'broker', 'deploy', 'e5', 'e6'],
        packet: 'e6',
      },
    ],
  },
  {
    id: 'd28-matcher-range',
    title: 'How strict a pact matcher is',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'exact', kind: 'note', label: 'exact value', sub: 'createdAt = "..."', col: 0, row: 0 },
      { id: 'regex', kind: 'note', label: 'regex', sub: 'status paid|refunded', col: 1, row: 0 },
      { id: 'type', kind: 'note', label: 'type', sub: 'customerId: string', col: 2, row: 0 },
      { id: 'none', kind: 'note', label: 'not in pact', sub: 'any or missing', col: 3, row: 0 },
      { id: 'n1', kind: 'note', label: 'fails safe change', sub: 'brittle', col: 0, row: 1 },
      { id: 'n4', kind: 'note', label: 'passes anything', sub: 'checks nothing', col: 3, row: 1 },
    ],
    edges: [
      { id: 'l1', from: 'exact', to: 'regex', kind: 'link' },
      { id: 'l2', from: 'regex', to: 'type', kind: 'link' },
      { id: 'l3', from: 'type', to: 'none', kind: 'link' },
      { id: 'l4', from: 'exact', to: 'n1', kind: 'link' },
      { id: 'l5', from: 'none', to: 'n4', kind: 'link' },
    ],
    failures: ['n1', 'n4'],
  },
];

export const lesson: Lesson = {
  id: '28.3',
  title: 'Contract tests between services',
  minutes: 24,
  objectives: [
    'Select contract tests for a service pair, and find a breaking change that they catch.',
    'Order the consumer-driven contract flow from the consumer test to the recorded deployment.',
    'Predict which changes a contract test does not catch: a change of meaning, a performance change, and a field that no consumer reads.',
  ],
  pretest: [
    {
      id: '28.3.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        '`orders-api` renames a response field and updates its OpenAPI file and its own tests. All provider tests pass. Another team reads the old field. Which check fails before the deploy?',
      options: [
        {
          id: 'a',
          text: 'None of the provider tests. They test the provider against its own new spec.',
          correct: true,
          why: 'Provider tests check that the code matches the new spec. Nothing in them knows that another team reads the old field.',
        },
        {
          id: 'b',
          text: 'The provider integration tests, because they call the endpoint.',
          correct: false,
          why: 'They call the endpoint, but they assert the new field name, which the same PR changed.',
        },
        {
          id: 'c',
          text: 'The OpenAPI file validation.',
          correct: false,
          why: 'The file is valid. Validation checks the syntax of the spec, not the change against the old version.',
        },
      ],
      explanation:
        'A rename is a breaking change for the consumer only. To see it before the deploy, the provider pipeline needs the consumer expectations or a diff against the old spec.',
    },
    {
      id: '28.3.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A consumer pact uses a type matcher for `amount`. The provider changes `amount` from cents (`1999`) to units (`19.99`). Does provider verification fail?',
      options: [
        {
          id: 'a',
          text: 'No. Both values are numbers, so the type matcher accepts the new value.',
          correct: true,
          why: 'A type matcher checks the type, not the meaning. The unit change is a semantic change with the same type.',
        },
        {
          id: 'b',
          text: 'Yes. Pact compares the example value 1999.',
          correct: false,
          why: 'A type matcher uses the example only to infer the type. It does not compare the value.',
        },
        {
          id: 'c',
          text: 'Yes. Pact checks that the value is an integer.',
          correct: false,
          why: 'Only an `integer()` matcher checks for an integer. A plain type matcher on a number accepts any number.',
        },
      ],
      explanation: 'Contract tests see shape. A change of meaning needs its own check.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: '`orders-api` renames `customerId` to `buyerId` in `GET /orders/{id}`. The agent updates the OpenAPI file, and all provider tests pass.',
    },
    {
      kind: 'p',
      text: '`billing-worker` reads `customerId`. After the deploy, it writes 14,000 invoices with a null customer in 2 hours. The team has an end-to-end environment, but it runs nightly, and the billing flow is not in it.',
    },
  ],
  segments: [
    {
      id: '28.3.s1',
      heading: 'Consumer-driven contracts',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:contract-test|contract test}} checks the interface between two services, in each pipeline, with no shared environment. In a {{term:consumer-driven-contract|consumer-driven contract}}, the consumer records what it sends and which fields it reads. {{term:pact|Pact}} is the common tool.',
        },
        {
          kind: 'p',
          text: 'The consumer test produces a {{term:pact-file|pact file}}. {{term:provider-verification|Provider verification}} replays each request against the real provider. A {{term:provider-state|provider-state}} handler creates the data for each case first.',
        },
        { kind: 'diagram', diagramId: 'd28-pact-flow', caption: 'Step through the flow from the consumer test to the deploy gate.' },
      ],
    },
    {
      id: '28.3.s2',
      heading: 'The broker and can-i-deploy',
      blocks: [
        {
          kind: 'p',
          text: 'The {{term:pact-broker|Pact Broker}} stores pacts and results by version. It answers one question: which consumer versions work with which provider versions? A {{term:consumer-version-selector|consumer version selector}} tells the provider which pacts to verify.',
        },
        {
          kind: 'table',
          head: ['Consumer version', 'Where it runs', 'orders-api 4.12 (prod)', 'orders-api 4.13 (candidate)'],
          rows: [
            ['billing-worker 2.7', 'production', 'verified', 'failed: `customerId` missing'],
            ['billing-worker 2.9', 'main branch', 'verified', 'verified'],
            ['billing-worker 2.10', 'feature branch', 'unknown', 'unknown'],
          ],
        },
        {
          kind: 'p',
          text: 'Verify the `mainBranch` and `deployedOrReleased` selectors. Then {{term:can-i-deploy|can-i-deploy}} checks the matrix against the target environment before each deploy. {{term:record-deployment|Record deployment}} marks what runs where, so the next check uses the right versions.',
        },
        {
          kind: 'ask',
          question: 'In the matrix, can `orders-api` 4.13 go to production?',
          answer:
            'No. Production runs `billing-worker` 2.7, and its pact fails against 4.13. The main-branch consumer 2.9 passes, so a verification of main only would say yes.',
        },
      ],
    },
    {
      id: '28.3.s3',
      heading: 'Provider schema diff',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:spec-diff|spec diff}} compares the old and new spec in CI, for example `oasdiff breaking --fail-on ERR` for OpenAPI or `buf breaking` for protobuf. It needs no work from consumers. It does not know which fields consumers read.',
        },
        {
          kind: 'table',
          head: ['Method', 'Catches', 'Misses', 'Who maintains'],
          rows: [
            ['Pact (consumer-driven)', 'Breaks in fields a consumer reads', 'Consumers with no pact; semantic changes', 'Each consumer team'],
            ['Spec diff', 'Removed fields, new required fields, type changes', 'Semantic changes; flags fields nobody reads', 'Provider team only'],
            ['End-to-end environment', 'Flows that its tests run', 'Flows not in it; slow feedback', 'A shared team'],
          ],
        },
        {
          kind: 'p',
          text: 'Events use the registry compatibility check in CI (12.9). AWS Glue Schema Registry and Azure Schema Registry reject a version that breaks the mode. Pub/Sub schema revisions have no such mode, so the check must run in CI.',
        },
      ],
    },
    {
      id: '28.3.s4',
      heading: 'What a contract test does not see',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:type-matcher|type matcher}} accepts `amount: 1999` (cents) and `amount: 19.99` (units). That is a {{term:semantic-change|semantic change}} with the same type. A contract test also does not measure latency or load.',
        },
        { kind: 'diagram', diagramId: 'd28-matcher-range', caption: 'Both ends of the range fail: exact values break on safe changes, missing fields check nothing.' },
        {
          kind: 'p',
          text: 'Use exact values only where the consumer branches on them. Use type and regex matchers for the rest. A field that no consumer reads is not in any pact, so its removal passes, and that is correct.',
        },
        {
          kind: 'ask',
          question: 'The provider adds an optional field `currency`. Does verification fail?',
          answer:
            'No, and it must not. A new optional field is compatible. A {{term:tolerant-reader|tolerant reader}} ignores fields it does not know, and the pact checks only the fields the consumer reads.',
        },
      ],
    },
  ],
  worked: {
    title: 'Catch the customerId rename before the deploy',
    problem: [
      {
        kind: 'p',
        text: 'Show that the `customerId` rename fails a contract check before the deploy. Then give the safe path for the rename.',
      },
    ],
    steps: [
      {
        text: 'The `billing-worker` pact contains `customerId` as a type matcher in the response of `GET /orders/{id}`.',
        fade: 0,
      },
      { text: 'The agent change renames the field to `buyerId` in `orders-api`.', fade: 0 },
      {
        text: 'Provider CI verifies the pacts for the `mainBranch` and `deployedOrReleased` consumer versions.',
        fade: 1,
      },
      {
        text: 'Verification fails: `$ -> Actual map is missing the following keys: customerId`. The broker stores the failed result for this provider version.',
        fade: 0,
      },
      {
        text: '`pact-broker can-i-deploy --pacticipant orders-api --version $GIT_SHA --to-environment production` returns no, and the deploy job stops.',
        fade: 1,
      },
      {
        text: 'Safe path: add `buyerId` and keep `customerId`. Move the consumer to `buyerId`, wait until the old consumer version is gone, then remove `customerId`. This is {{term:expand-and-contract|expand and contract}} on the API.',
        fade: 2,
      },
    ],
    result:
      'The contract check fails in the provider pipeline, and `can-i-deploy` blocks the release. The rename then ships in three safe steps.',
  },
  failureModes: [
    {
      title: 'Verification against the wrong consumer versions',
      symptom: 'Contract checks pass, and the consumer in production breaks after a provider deploy.',
      signals:
        'Provider CI verifies only `main`. The production consumer is two versions behind. The consumer log shows `TypeError: Cannot read properties of undefined (reading \'id\')` right after the deploy.',
      fix: 'Verify `deployedOrReleased` versions too, and gate each deploy with `can-i-deploy` for the target environment.',
    },
    {
      title: 'Contract tests skipped on a provider change',
      symptom: 'A provider PR merges and deploys with no contract result.',
      signals:
        'Verification runs only when the webhook reports a changed pact. The broker matrix shows no verification row for the deployed provider version.',
      fix: 'Run verification in the provider pipeline on every change, and keep the webhook for pact changes.',
    },
    {
      title: 'Brittle pacts',
      symptom: 'Provider builds fail on safe changes, and engineers turn verification off.',
      signals:
        'Verification failures on values, not on fields: `$.createdAt` expected `2026-01-01T00:00:00Z` and received `2026-11-30T09:12:44Z`. The pact uses exact values for timestamps and ids.',
      fix: 'Use type and regex matchers for values. Keep exact values only where the consumer branches on them.',
    },
  ],
  drill: {
    id: '28.3.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt:
      'An agent set up contract tests between `billing-worker` and `orders-api`. Review the consumer test, the provider setup, and the provider pipeline. Mark each defect.',
    artifact: {
      title: 'billing-worker pact test, orders-api app and verifier, .github/workflows/orders-api.yml',
      language: 'ts',
      lines: [
        '// billing-worker/test/orders.pact.test.ts',
        "const provider = new PactV3({ consumer: 'billing-worker', provider: 'orders-api' });",
        "it('reads an order for invoicing', async () => {",
        "  provider.given('order o-123 exists for tenant t-1')",
        "    .uponReceiving('a request for order o-123')",
        "    .withRequest({ method: 'GET', path: '/orders/o-123' })",
        '    .willRespondWith({ status: 200, body: {',
        "      id: string('o-123'), customerId: string('c-77'), totalCents: integer(4999) } });",
        '  await provider.executeTest(async (mock) => {',
        "    expect((await new OrdersClient(mock.url).get('o-123')).customerId).toBe('c-77');",
        '  });',
        '});',
        '',
        '// orders-api/src/app.ts',
        'const app = express();',
        "app.use('/orders', ordersRouter); // response now also has optional `currency`",
        "app.post('/_pact/provider-states', providerStates); // pact provider states: seeds test orders",
        'export default app;',
        '',
        '// orders-api/test/pact.verify.ts',
        'await new Verifier({',
        "  provider: 'orders-api',",
        "  providerBaseUrl: 'http://localhost:3000',",
        '  pactBrokerUrl: process.env.PACT_BROKER_BASE_URL,',
        '  providerVersion: process.env.GIT_SHA,',
        '  providerVersionBranch: process.env.GIT_BRANCH,',
        '  consumerVersionSelectors: [{ mainBranch: true }],',
        "  publishVerificationResult: process.env.CI === 'true',",
        "  providerStatesSetupUrl: 'http://localhost:3000/_pact/provider-states',",
        '}).verifyProvider();',
        '',
        '# .github/workflows/orders-api.yml (deploy part)',
        '  deploy:',
        '    needs: [test, pact-verify]',
        '    environment: production',
        '    steps:',
        '      - run: ./scripts/deploy.sh orders-api ${{ github.sha }}',
        '      - run: pact-broker record-deployment --pacticipant orders-api --version ${{ github.sha }} --environment production',
      ],
    },
    defects: [
      {
        lines: [27],
        title: 'Verification skips the consumer version in production',
        why: 'Only main-branch pacts are verified. The `billing-worker` version in production can still read a field that main no longer reads, so a break for it passes.',
        fix: 'Use `[{ mainBranch: true }, { deployedOrReleased: true }]`, so every deployed consumer version is verified.',
      },
      {
        lines: [36, 37],
        title: 'The deploy has no can-i-deploy gate',
        why: 'The job trusts its own verification run, which checks only the selected pacts. Nothing asks the broker if this version works with the consumer versions in production. With the narrow selector, that result is unknown, and the deploy still runs.',
        fix: 'Add `pact-broker can-i-deploy --pacticipant orders-api --version ${{ github.sha }} --to-environment production` before the deploy step.',
      },
      {
        lines: [17],
        title: 'The provider-state route ships in the production build',
        why: 'The route is in the main app router, so production serves it. Anybody who reaches it can create orders for any tenant. This is a security defect.',
        fix: 'Register the state handler only in the verification harness, for example with the `stateHandlers` option of the verifier. Add a test that the production app returns 404 for the route.',
      },
    ],
    decoys: [
      {
        lines: [16],
        why: 'A new optional response field is a compatible change. The consumer does not read it, and verification passes, which is correct.',
      },
      {
        lines: [28],
        why: 'Publishing results only from CI is correct. Local runs must not write verification results into the broker.',
      },
    ],
    explanation:
      'The setup looks complete: a consumer test, a verifier, and a recorded deployment. But the selector and the missing gate together let a break for the production consumer ship. The state route adds an open write path into production.',
  },
  retrieval: [
    {
      id: '28.3.r1',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c'],
      justify: true,
      prompt:
        'Decision note. `orders-api` has three internal consumers, owned by two other teams. Field renames break a consumer about twice a year. The provider team must also know when no deployed consumer still reads a field, before it removes it. Which approach do you select?',
      options: [
        {
          id: 'a',
          text: 'Consumer-driven contract tests with a broker and `can-i-deploy`, plus a spec diff in the provider CI as a cheap first layer.',
          correct: true,
          why: 'The pacts tell the provider which fields each consumer reads, and `can-i-deploy` blocks the bad release. The spec diff costs almost nothing and also catches breaks for future consumers that have no pact yet.',
        },
        {
          id: 'b',
          text: 'A spec diff only.',
          correct: false,
          why: 'It catches renames, but it also flags fields that nobody reads. It cannot tell which consumer version runs in production, so it cannot say when a field is safe to remove.',
        },
        {
          id: 'c',
          text: 'A larger nightly end-to-end environment with the billing flow added.',
          correct: false,
          why: 'Feedback arrives after the merge, often after the deploy. The environment also needs every flow added by hand, and it is slow and flaky.',
        },
        {
          id: 'd',
          text: 'A rule that providers never rename fields.',
          correct: false,
          why: 'The rule has no check, so the next agent change breaks it. Renames are also sometimes needed; expand and contract makes them safe.',
        },
      ],
      explanation:
        'Consumer-driven contracts fit internal consumers that can run tests. A spec diff fits public APIs and consumers you cannot ask for pacts. Many teams use both.',
    },
    {
      id: '28.3.r2',
      type: 'order',
      exercise: 'order',
      proofs: ['b'],
      prompt: 'Put the consumer-driven contract flow in order.',
      items: [
        { id: 'a', text: 'The consumer test runs against the Pact mock server and writes the pact file.' },
        { id: 'b', text: 'The consumer pipeline publishes the pact to the broker with its version and branch.' },
        { id: 'c', text: 'The provider pipeline verifies the selected pacts against the real provider and publishes the result.' },
        { id: 'd', text: '`can-i-deploy` checks the version against the partner versions in the target environment.' },
        { id: 'e', text: 'The deploy job deploys and runs `record-deployment` for the environment.' },
      ],
      explanation:
        'The record step at the end feeds the next check. Without it, the broker does not know which consumer version runs in production.',
    },
    {
      id: '28.3.r3',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      multiple: true,
      prompt:
        'A consumer pact reads `id`, `status` (regex `paid|refunded`), and `totalCents` (type matcher). Which provider changes make verification fail? Select all that apply.',
      options: [
        {
          id: 'a',
          text: 'The provider removes `totalCents` from the response.',
          correct: true,
          why: 'The consumer reads the field, so the verifier finds it missing.',
        },
        {
          id: 'b',
          text: 'The provider returns `status: "PAID"` in upper case.',
          correct: true,
          why: 'The regex accepts only `paid` or `refunded`. The new value does not match.',
        },
        {
          id: 'c',
          text: 'The provider returns `totalCents` in dollars, such as `49.99`.',
          correct: false,
          why: 'A type matcher on a number accepts any number. This semantic change passes.',
        },
        {
          id: 'd',
          text: 'The p99 latency of the endpoint goes from 40 ms to 900 ms.',
          correct: false,
          why: 'Contract tests check the shape of the response, not its speed.',
        },
        {
          id: 'e',
          text: 'The provider removes `legacyRef`, a field no consumer reads.',
          correct: false,
          why: 'The field is in no pact, so its removal passes. That is correct: no consumer breaks.',
        },
      ],
      explanation:
        'A pact catches changes to fields and values that a consumer reads, within the strictness of each matcher. Meaning and performance need other checks.',
    },
    {
      id: '28.3.r4',
      type: 'match',
      exercise: 'label',
      proofs: ['b'],
      diagramId: 'd28-pact-flow',
      prompt: 'Match each part of the contract flow with what it does.',
      pairs: [
        { id: 'a', left: 'Pact file', right: 'Lists the requests and the response fields that one consumer uses' },
        { id: 'b', left: 'Provider-state handler', right: 'Creates the test data for one interaction before the replay' },
        { id: 'c', left: 'Consumer version selector', right: 'Decides which consumer pacts the provider verifies' },
        { id: 'd', left: '`can-i-deploy`', right: 'Blocks a deploy that has no passing result with the partners in that environment' },
        { id: 'e', left: '`record-deployment`', right: 'Tells the broker which version runs in an environment' },
      ],
      explanation: 'Each part closes a gap. Remove one, and a break can reach production with green checks.',
    },
    {
      id: '28.3.r5',
      type: 'choice',
      exercise: 'recall',
      proofs: ['b'],
      prompt:
        'Provider builds fail every week on safe changes, such as a new `createdAt` value. The team wants to turn verification off. What do you ask for instead?',
      options: [
        {
          id: 'a',
          text: 'Replace exact values in the pacts with type and regex matchers, except where the consumer branches on a value.',
          correct: true,
          why: 'Exact values fail on every new timestamp or id. Matchers keep the check on the fields and drop the noise.',
        },
        {
          id: 'b',
          text: 'Turn verification off and rely on the spec diff.',
          correct: false,
          why: 'The team loses the consumer view of which fields matter. The real problem is the pact style, not the tool.',
        },
        {
          id: 'c',
          text: 'Make the verification step non-blocking.',
          correct: false,
          why: 'A non-blocking check is ignored within weeks. A real break then ships with a red but ignored result.',
        },
      ],
      explanation:
        'A brittle check trains people to ignore it. Fix the strictness, and keep the check blocking.',
    },
  ],
  checklist: [
    'Each service pair across a team boundary has a contract test or a spec diff in CI.',
    'Provider verification includes the `deployedOrReleased` consumer versions, not only `main`.',
    'Each deploy runs `can-i-deploy` against the target environment and then records the deployment.',
    'The provider-state handler exists only in the test harness, and the production app returns 404 for its route.',
    'Pacts use type and regex matchers, with exact values only where the consumer branches on them.',
    'A semantic change, such as a unit change, has its own check, because the type stays the same.',
  ],
  glossary: [
    'contract-test',
    'consumer-driven-contract',
    'pact',
    'pact-file',
    'provider-verification',
    'provider-state',
    'pact-broker',
    'can-i-deploy',
    'record-deployment',
    'consumer-version-selector',
    'type-matcher',
  ],
};
