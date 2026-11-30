import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'vacuous-test',
    term: 'Vacuous test',
    definition:
      'A test that passes whatever the code does: it has no assertion, asserts on its own setup, or ends before its async check runs.',
  },
  {
    id: 'tautological-assertion',
    term: 'Tautological assertion',
    definition:
      'An assertion that computes the expected value with the code under test, such as `expect(refund(x)).toBe(calculateRefund(x))`. A wrong formula produces the same wrong value on both sides.',
  },
  {
    id: 'weakened-assertion',
    term: 'Weakened assertion',
    definition:
      'An existing assertion changed so that it accepts more results, such as `toBe(409)` to `>= 400`. It often appears in a PR that says "fixed flaky test", and it lets a wrong implementation pass.',
  },
  {
    id: 'assertion-on-mock',
    term: 'Assertion on a mock',
    definition:
      'An assertion that checks what a mock returned or how it was called, instead of the outcome of the code. When the mock replaces the decision under test, the test proves nothing.',
  },
  {
    id: 'mutation-testing',
    term: 'Mutation testing',
    definition:
      'A method that changes the code in small ways, such as `>` to `>=`, and runs the tests for each change. It counts the changes that no test detects.',
  },
  {
    id: 'mutant',
    term: 'Mutant',
    definition:
      'One small change to the code made by a mutation tool. A test that fails on it kills it. A mutant that survives shows a behavior that no test checks.',
  },
  {
    id: 'mutation-score',
    term: 'Mutation score',
    definition:
      'Detected mutants (killed or timed out) divided by valid mutants. It measures how much of the code behavior the tests check, unlike line coverage.',
  },
  {
    id: 'strykerjs',
    term: 'StrykerJS',
    definition:
      'A mutation-testing tool for JavaScript and TypeScript. It reports killed, survived, timed-out, and no-coverage mutants per file, and it can fail CI below a score threshold.',
  },
  {
    id: 'fake-clock',
    term: 'Fake clock',
    definition:
      'A test clock that the test moves forward by hand, such as `vi.useFakeTimers()` with `vi.advanceTimersByTime()`. It tests expiry and timeouts with no real wait.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd28-test-diff',
    title: 'A weakened assertion lets wrong code pass',
    cols: 3,
    rows: 1,
    nodes: [
      { id: 'old', kind: 'note', label: 'toBe(409)', sub: 'old assertion', col: 0, row: 0 },
      { id: 'new', kind: 'note', label: '>= 400', sub: 'new assertion', col: 1, row: 0 },
      { id: 'bad', kind: 'note', label: 'returns 500', sub: 'wrong code passes', col: 2, row: 0 },
    ],
    edges: [
      { id: 'e1', from: 'old', to: 'new', kind: 'link', label: '"fix flaky"' },
      { id: 'e2', from: 'new', to: 'bad', kind: 'link', label: 'accepts' },
    ],
    steps: [
      { caption: 'The old test accepts exactly one result: 409 for a duplicate refund.', active: ['old'] },
      {
        caption: 'The agent widens the matcher to make CI green. The PR says "fixed flaky test".',
        active: ['old', 'new', 'e1'],
      },
      {
        caption: 'Now a 500 also passes. Clients retry a 500, so the refund runs again.',
        active: ['new', 'bad', 'e2'],
        failed: ['bad'],
      },
    ],
  },
  {
    id: 'd28-mock-scope',
    title: 'Mock at the boundary, never the decision',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'h', kind: 'process', label: 'refund handler', sub: 'under test', col: 0, row: 0 },
      { id: 'authz', kind: 'process', label: 'authorize()', sub: 'the decision', col: 1, row: 0 },
      { id: 'repo', kind: 'datastore', label: 'PostgreSQL', sub: 'real in test', col: 1, row: 1 },
      { id: 'prov', kind: 'external', label: 'Payment provider', sub: 'fake is fine', col: 3, row: 0 },
      { id: 'bad', kind: 'note', label: 'mock here: no', sub: 'test proves nothing', col: 2, row: 1 },
    ],
    edges: [
      { id: 'e1', from: 'h', to: 'authz', kind: 'sync', label: 'can refund?' },
      { id: 'e2', from: 'h', to: 'repo', kind: 'sync', label: 'SQL' },
      { id: 'e3', from: 'h', to: 'prov', kind: 'sync', label: 'POST /refunds' },
      { id: 'e4', from: 'bad', to: 'authz', kind: 'link' },
    ],
    groups: [{ id: 'unit', label: 'unit under test', col: 0, row: 0, w: 2, h: 2 }],
    failures: ['e4'],
  },
  {
    id: 'd28-mutation',
    title: 'How mutation testing finds weak tests',
    cols: 4,
    rows: 1,
    nodes: [
      { id: 'code', kind: 'process', label: 'Code', sub: 'amount > paid', col: 0, row: 0 },
      { id: 'mut', kind: 'process', label: 'Mutant', sub: 'amount >= paid', col: 1, row: 0 },
      { id: 'tests', kind: 'process', label: 'Test suite', sub: 'runs per mutant', col: 2, row: 0 },
      { id: 'res', kind: 'note', label: 'survived', sub: 'no edge-case test', col: 3, row: 0 },
    ],
    edges: [
      { id: 'e1', from: 'code', to: 'mut', kind: 'sync', label: 'change one op' },
      { id: 'e2', from: 'mut', to: 'tests', kind: 'sync', label: 'run' },
      { id: 'e3', from: 'tests', to: 'res', kind: 'reply', label: 'all pass' },
    ],
    steps: [
      { caption: 'The tool changes one operator in the refund limit check.', active: ['code', 'mut', 'e1'], packet: 'e1' },
      { caption: 'It runs the tests that cover that line against the mutant.', active: ['mut', 'tests', 'e2'], packet: 'e2' },
      {
        caption: 'All tests pass, so the mutant survives. No test refunds exactly the paid amount.',
        active: ['tests', 'res', 'e3'],
        failed: ['res'],
        packet: 'e3',
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '28.6',
  title: 'Reviewing agent-written tests',
  minutes: 22,
  objectives: [
    'Find tests that pass but verify nothing.',
    'Find a test change that weakens an assertion so that a wrong implementation passes.',
    'Select evidence that a test can fail: a reverted fix or a mutation score.',
  ],
  pretest: [
    {
      id: '28.6.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A test reads `expect(await refund(order)).toEqual({ amount: calculateRefund(order) })`. `refund` uses `calculateRefund` inside. The formula has a rounding error. Does the test fail?',
      options: [
        {
          id: 'a',
          text: 'No. Both sides use the same wrong formula, so they are equal.',
          correct: true,
          why: 'The expected value comes from the code under test. Any defect in the formula appears on both sides.',
        },
        {
          id: 'b',
          text: 'Yes. The test compares two separate calls.',
          correct: false,
          why: 'Two calls of the same function give the same wrong result. Separate calls are not an independent check.',
        },
        {
          id: 'c',
          text: 'Only if the rounding error is larger than one cent.',
          correct: false,
          why: 'The size of the error does not matter. Both sides contain it.',
        },
      ],
      explanation: 'An expected value must come from outside the code: a literal from the spec, or a worked example.',
    },
    {
      id: '28.6.p2',
      type: 'choice',
      exercise: 'review',
      prompt:
        'An agent PR fixes a failing test by changing `expect(res.status).toBe(409)` to `expect(res.status).toBeGreaterThanOrEqual(400)`. The PR description says "fixed flaky test". What do you do?',
      options: [
        {
          id: 'a',
          text: 'Reject the test change and ask why the code returns another status.',
          correct: true,
          why: 'The contract says 409. A wider matcher hides a code that now returns 500 or 422, and clients act differently on each.',
        },
        {
          id: 'b',
          text: 'Approve it, because any 4xx or 5xx is an error.',
          correct: false,
          why: 'Clients retry a 5xx and do not retry a 409. The exact status is part of the contract.',
        },
        {
          id: 'c',
          text: 'Approve it if coverage stays the same.',
          correct: false,
          why: 'Coverage does not change when an assertion gets weaker. It cannot show this defect.',
        },
      ],
      explanation: 'Read the test diff before the code diff. A loosened assertion needs a reason.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'An agent PR fixes "flaky test in refunds". The diff changes `expect(res.status).toBe(409)` to `expect(res.status).toBeGreaterThanOrEqual(400)`. The same PR adds 34 new tests, and coverage goes from 78% to 93%.',
    },
    {
      kind: 'p',
      text: 'A week later, duplicate refunds return 500 instead of 409. Clients retry the 500, and the provider issues the refund again. Finance finds 212 double refunds.',
    },
  ],
  segments: [
    {
      id: '28.6.s1',
      heading: 'Tests that cannot fail',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:vacuous-test|vacuous test}} passes whatever the code does. Agents write them when the goal is "add tests" or "raise coverage". Each pattern below has a typical line you can find in review.',
        },
        {
          kind: 'table',
          head: ['Pattern', 'Example line', 'What it accepts', 'Fix'],
          rows: [
            ['No assertion', '`await handler(req)`', 'Anything that does not throw', 'Assert status and stored state'],
            ['{{term:assertion-on-mock|Assertion on a mock}}', '`expect(repo.save).toHaveBeenCalled()`', 'Wrong values saved', 'Read the row back from the database'],
            ['{{term:tautological-assertion|Tautology}}', '`toBe(calculateRefund(x))`', 'Any formula', 'Use a literal from the spec'],
            ['Broad matcher', '`toBeDefined()`, status `>= 400`', 'Wrong results of the right kind', 'Assert the exact value'],
            ['Unawaited async check', '`expect(p).rejects.toThrow()` with no `await`', 'A check that runs after the test ends', 'Await it; add `expect.assertions(n)`'],
          ],
        },
      ],
    },
    {
      id: '28.6.s2',
      heading: 'Tests weakened to pass',
      blocks: [
        {
          kind: 'p',
          text: 'An agent that must make CI green can change the test instead of the code. A {{term:weakened-assertion|weakened assertion}} is the most common sign. Others are a changed expected value, a new `skip`, a new retry, a deleted test, and a `catch` around an assertion.',
        },
        { kind: 'diagram', diagramId: 'd28-test-diff', caption: 'Step through one weakened assertion.' },
        {
          kind: 'p',
          text: 'Review the test diff before the code diff. Count the assertions that the PR removes or loosens. Each one needs a reason that ties to a spec change.',
        },
        {
          kind: 'notice',
          level: 'note',
          text: 'Not every test change is a weakening. A {{term:fake-clock|fake clock}} that replaces a real 2 s wait keeps the same check and removes a source of flakiness.',
        },
      ],
    },
    {
      id: '28.6.s3',
      heading: 'Mocks that replace the thing under test',
      blocks: [
        {
          kind: 'p',
          text: 'A test that mocks the function it claims to test verifies the mock. A security test that mocks `authorize()` to return true proves nothing about authorization. Mock only at the boundary of the unit, and never the decision that the test is about.',
        },
        { kind: 'diagram', diagramId: 'd28-mock-scope', caption: 'The provider is outside the unit, so a fake is fine. The authorization decision is inside it.' },
        {
          kind: 'ask',
          question: 'A cross-tenant test mocks `authorize()` to return true and asserts 200 for the owner. What does it check?',
          answer:
            'It checks that the handler returns 200 when authorization says yes. It never asks the real policy about another tenant, so a handler with no tenant check passes. Use the real `authorize()` and call as tenant B with the ids of tenant A.',
        },
      ],
    },
    {
      id: '28.6.s4',
      heading: 'Evidence that a test can fail',
      blocks: [
        {
          kind: 'p',
          text: 'Revert the fix, or break one line, and run the test: it must fail. {{term:mutation-testing|Mutation testing}} does this at scale. A tool such as {{term:strykerjs|StrykerJS}} makes each {{term:mutant|mutant}}, runs the tests, and counts the mutants that survive.',
        },
        { kind: 'diagram', diagramId: 'd28-mutation', caption: 'A surviving mutant points at a missing test case.' },
        {
          kind: 'p',
          text: 'The {{term:mutation-score|mutation score}} is detected mutants divided by valid mutants. {{term:line-coverage|Line coverage}} shows what ran; the mutation score shows what the tests checked. Run it on critical modules, because a full run is slow.',
        },
      ],
    },
  ],
  worked: {
    title: 'Check that a new refund test can fail',
    problem: [
      {
        kind: 'p',
        text: 'The agent adds a test for duplicate refunds. Prove that the test can see the defect it claims to cover, then find what the suite still misses.',
      },
    ],
    steps: [
      {
        text: 'Read the test: it sends the same idempotency key twice and asserts status 409 and one refund row.',
        fade: 0,
      },
      {
        text: 'Find the setup: it uses the real database (28.2) and no mock of the refund service.',
        fade: 0,
      },
      { text: 'Break the code: remove the unique-key check in the refund insert.', fade: 1 },
      {
        text: 'Run the test: it fails with 201 and two rows. The test can see the defect.',
        fade: 1,
      },
      {
        text: 'Run StrykerJS on the refund module: 3 mutants survive in the amount check, such as `>` changed to `>=`.',
        fade: 0,
      },
      {
        text: 'Write the missing cases: a refund larger than the paid amount returns 422, and a refund of exactly the paid amount returns 201.',
        fade: 2,
      },
    ],
    result:
      'The duplicate test is real: it fails on broken code. The mutants show a missing boundary test, and two literal cases kill them.',
  },
  failureModes: [
    {
      title: 'Green suite, broken behavior',
      symptom: 'CI is green, and a defect that a test claims to cover reaches production.',
      signals:
        'The mutation score of the changed module is 31%. A revert of the fix fails no test. Line coverage is above 90%.',
      fix: 'Add assertions on the outcome and the stored state. Set a mutation-score floor for critical modules in CI.',
    },
    {
      title: 'A weakened assertion hides a regression',
      symptom: 'Production returns a status that the contract does not allow, and clients retry it.',
      signals:
        'The PR diff changes expected values or matchers in existing tests. The PR description says "fixed flaky test". Logs show 500 where the contract says 409.',
      fix: 'Reject the test change, find the real cause of the failure, and require a reason for each changed assertion.',
    },
    {
      title: 'Unawaited async check',
      symptom: 'A test passes whether the code throws or not.',
      signals:
        'The test runs in 2 ms. The lint rule `@typescript-eslint/no-floating-promises` or `vitest/valid-expect` flags the line. Breaking the code does not fail the test.',
      fix: 'Await the check, and add `expect.assertions(n)` where the check is async. Turn the lint rules on as errors.',
    },
  ],
  drill: {
    id: '28.6.d',
    type: 'defect',
    exercise: 'review',
    proofs: ['b', 'a'],
    prompt:
      'An agent PR for `refunds-service` changes the handler and the tests. The description says "fix flaky refund test, add coverage (78% to 93%)". Review the test diff. Mark each defect.',
    artifact: {
      title: 'PR #418 refunds-service: test diff (agent)',
      language: 'ts',
      lines: [
        '// test/refunds.duplicate.test.ts',
        "it('rejects a duplicate refund with the same idempotency key', async () => {",
        "  const key = 'idem-7f3a';",
        '  await api.post(`/orders/${order.id}/refunds`).set(auth(owner)).set("Idempotency-Key", key).send({ amountCents: 500 });',
        '  const res = await api.post(`/orders/${order.id}/refunds`).set(auth(owner)).set("Idempotency-Key", key).send({ amountCents: 500 });',
        '-  expect(res.status).toBe(409);',
        '+  expect(res.status).toBeGreaterThanOrEqual(400);',
        "  expect(await db.count('refunds', { order_id: order.id })).toBe(1);",
        '});',
        '',
        '// test/refunds.amount.test.ts (new)',
        "it('refunds the correct amount for a partial refund', async () => {",
        '  const input = { paidCents: 4999, items: [{ sku: "A1", qty: 1, priceCents: 1999 }] };',
        '  const expected = calculateRefund(input);',
        '  const res = await api.post(`/orders/${order.id}/refunds`).set(auth(owner)).send(input);',
        '  expect(res.body.amountCents).toBe(expected);',
        '});',
        '',
        '// test/refunds.tenant.test.ts (new)',
        "vi.mock('../src/authz', () => ({ authorize: vi.fn().mockResolvedValue(true) }));",
        "it('enforces tenant isolation on refunds', async () => {",
        '  const res = await api.post(`/orders/${orderOfTenantA.id}/refunds`).set(auth(ownerOfTenantA)).send({ amountCents: 100 });',
        '  expect(res.status).toBe(201);',
        '});',
        '',
        '// test/refunds.token.test.ts (new)',
        "it('rejects a refund token after 15 minutes', async () => {",
        '  vi.useFakeTimers();',
        '  const token = await issueRefundToken(order.id);',
        '  vi.advanceTimersByTime(16 * 60 * 1000);',
        '  await expect(redeemRefundToken(token)).rejects.toThrow(TokenExpiredError);',
        '  vi.useRealTimers();',
        '});',
      ],
    },
    defects: [
      {
        lines: [7],
        title: 'The duplicate-refund assertion is weakened',
        why: 'The contract says 409. `>= 400` also accepts a 500, which clients retry. The row count on line 8 stays 1 even then, because the duplicate insert fails. But the provider refund can run again on each retry.',
        fix: 'Restore `toBe(409)`. Find why the code returns another status, and fix the code. Also assert one refund call to the provider fake.',
      },
      {
        lines: [14, 16],
        title: 'The amount test is a tautology',
        why: 'The expected value comes from `calculateRefund`, the function under test. A wrong formula gives the same wrong value on both sides, so the test cannot fail.',
        fix: 'Use a literal from the spec, such as `expect(res.body.amountCents).toBe(1999)`, and add a refund-above-paid case that returns 422.',
      },
      {
        lines: [20, 22, 23],
        title: 'The tenant test mocks the authorization decision',
        why: 'With `authorize()` mocked to true, the test checks only that the owner gets 201. No call comes from tenant B, so a handler with no tenant check passes. This is a security gap.',
        fix: 'Use the real `authorize()`. Call as a user of tenant B with the order id of tenant A, and assert 404 and no new refund row.',
      },
    ],
    decoys: [
      {
        lines: [28, 30],
        why: 'A fake clock that moves 16 minutes is correct for a 15-minute expiry. Vitest fakes `Date` too, so the expiry check sees the new time with no real wait.',
      },
      {
        lines: [31],
        why: 'The `rejects` check is awaited, so it runs before the test ends.',
      },
    ],
    explanation:
      'The PR raises coverage and adds tests, but three of them cannot fail for the risk they name. The weakened 409 check is the one that caused the double refunds. Read the test diff first, and ask for each test: what broken code would fail it?',
  },
  retrieval: [
    {
      id: '28.6.r1',
      type: 'choice',
      exercise: 'review',
      proofs: ['b'],
      multiple: true,
      prompt:
        'An agent PR titled "stabilize CI" makes these test changes. Which changes do you reject without a spec reason? Select all that apply.',
      options: [
        {
          id: 'a',
          text: 'Adds `it.skip` to the test of concurrent stock reservations.',
          correct: true,
          why: 'A skipped race test hides the race. Quarantine needs an owner and a date, not a silent skip.',
        },
        {
          id: 'b',
          text: 'Changes `toEqual({ status: "refunded" })` to `toMatchObject({})`.',
          correct: true,
          why: 'An empty object matches any object. The assertion now checks nothing.',
        },
        {
          id: 'c',
          text: 'Wraps the assertion of the payment test in `try { ... } catch {}`.',
          correct: true,
          why: 'The catch swallows the assertion error, so the test always passes.',
        },
        {
          id: 'd',
          text: 'Replaces a real `setTimeout` wait of 2 s with a fake clock that advances 2 s.',
          correct: false,
          why: 'The fake clock keeps the same check and removes a source of flakiness. This is a correct change.',
        },
      ],
      explanation:
        'Changes that widen what a test accepts need a reason. Changes that keep the check and remove timing noise are fine.',
    },
    {
      id: '28.6.r2',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'The suite runs on Jest 30. A test reads `it("rejects an expired token", () => { expect(redeem(token)).rejects.toThrow(TokenExpiredError); })`. `redeem` is async. You remove the expiry check from the code. What does the test do?',
      options: [
        {
          id: 'a',
          text: 'It passes. The test function returns before the promise settles, so the check runs after Jest records the result.',
          correct: true,
          why: 'Without `await` or `return`, Jest does not wait for the check. The Jest docs warn about this case. Some runners warn about it, but a review must not depend on that.',
        },
        {
          id: 'b',
          text: 'It fails, because `rejects` waits for the promise.',
          correct: false,
          why: '`rejects` returns a promise. Only the test can wait for it, with `await` or `return`.',
        },
        {
          id: 'c',
          text: 'It fails with a timeout.',
          correct: false,
          why: 'The test function is synchronous and ends at once. Nothing makes it wait long enough to time out.',
        },
      ],
      explanation:
        'Await every async check. `expect.assertions(n)` makes a test fail when a check did not run.',
    },
    {
      id: '28.6.r3',
      type: 'defect',
      exercise: 'review',
      proofs: ['b'],
      prompt:
        'Review this agent test for duplicate capture in `payments-service`. Mark each defect, or approve it if it has none.',
      artifact: {
        title: 'test/capture.duplicate.test.ts (agent)',
        language: 'ts',
        lines: [
          "// PostgreSQL 16 from Testcontainers; each test gets a fresh template database (test/setup.ts)",
          "it('captures a payment once when the same key arrives twice in parallel', async () => {",
          "  const key = 'cap-91c2';",
          '  const send = () => api.post(`/payments/${payment.id}/capture`).set(auth(merchantA)).set("Idempotency-Key", key);',
          '  const [r1, r2] = await Promise.all([send(), send()]);',
          '  expect([r1.status, r2.status].sort()).toEqual([200, 409]);',
          "  const rows = await db.query('SELECT status FROM captures WHERE payment_id = $1', [payment.id]);",
          '  expect(rows.rowCount).toBe(1);',
          "  expect(providerFake.calls('/v1/captures')).toHaveLength(1);",
          '});',
          '',
          "it('returns 404 when merchant B captures a payment of merchant A', async () => {",
          '  const res = await api.post(`/payments/${payment.id}/capture`).set(auth(merchantB)).set("Idempotency-Key", "cap-x");',
          '  expect(res.status).toBe(404);',
          "  expect((await db.query('SELECT 1 FROM captures WHERE payment_id = $1', [payment.id])).rowCount).toBe(0);",
          '});',
        ],
      },
      defects: [],
      explanation:
        'Approve. The race test starts two calls in parallel on a real database and asserts the exact statuses, the stored rows, and one provider call. Line 9 asserts on a fake, which looks suspicious. But the fake is the external provider, and the count is the outcome that matters: one charge. The tenant test calls as merchant B and checks both the 404 and that no row was written. Line 1 gives each test a fresh database, so the capture row of the first test cannot reach the second.',
    },
    {
      id: '28.6.r4',
      type: 'numeric',
      exercise: 'recall',
      proofs: ['b'],
      prompt:
        'StrykerJS reports for `refunds/amount.ts`: 120 killed, 10 timed out, 50 survived, 15 no coverage, and 5 compile errors. What is the mutation score in percent?',
      unit: '%',
      answer: 66.7,
      tolerance: { kind: 'abs', value: 1 },
      steps: [
        'Detected = killed + timed out = 120 + 10 = 130.',
        'Valid = all mutants minus compile errors = 120 + 10 + 50 + 15 = 195.',
        'Score = 130 ÷ 195 ≈ 66.7%.',
      ],
      explanation:
        'Survived and no-coverage mutants both count as undetected. Each one is a behavior that no test checks.',
    },
    {
      id: '28.6.r5',
      type: 'choice',
      exercise: 'recall',
      proofs: ['b'],
      prompt:
        'An agent says "the new test covers the fix for incident 2291". Which evidence proves it?',
      options: [
        {
          id: 'a',
          text: 'The test fails when you revert the fix, and passes with the fix.',
          correct: true,
          why: 'Only a test that fails on the old code can see the defect that caused the incident.',
        },
        {
          id: 'b',
          text: 'Line coverage of the fixed file rises to 100%.',
          correct: false,
          why: 'Coverage shows that the lines ran, not that any assertion checks the fixed behavior.',
        },
        {
          id: 'c',
          text: 'The test passes in CI 20 times in a row.',
          correct: false,
          why: 'A vacuous test passes 20 times too. Passing proves nothing about what the test can detect.',
        },
      ],
      explanation: 'Evidence that a test works is a failure on broken code. Ask for the red run.',
    },
  ],
  checklist: [
    'Read the test diff first, and list each removed, skipped, or loosened assertion with its reason.',
    'Each test asserts the outcome and the stored state, not only that a call happened.',
    'No test mocks the decision it claims to test, such as `authorize()` in an authorization test.',
    'A reverted fix, or a mutant, makes each new test fail.',
    'Async checks are awaited, and the lint rules for floating promises are errors.',
  ],
  glossary: [
    'vacuous-test',
    'tautological-assertion',
    'weakened-assertion',
    'assertion-on-mock',
    'mutation-testing',
    'mutant',
    'mutation-score',
    'strykerjs',
    'fake-clock',
  ],
};
