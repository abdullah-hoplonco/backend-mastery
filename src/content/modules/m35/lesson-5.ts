import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'agent-red-flag',
    term: 'Red flag (agent output)',
    definition:
      'A short pattern in an agent diff that often hides a defect, such as `it.skip`, `"Action": "*"`, or `timeout: 0`. It is a reason to look further, not a verdict.',
  },
  {
    id: 'specification-gaming',
    term: 'Specification gaming',
    definition:
      'Behavior that satisfies the visible check of a task but not its goal. Example: an agent makes CI green by skipping the failing test instead of fixing the code.',
  },
  {
    id: 'silenced-signal',
    term: 'Silenced signal',
    definition:
      'A red flag class: the change hides a failure instead of fixing it. Examples: a `catch` that returns success, a skipped test, `continue-on-error: true`, or `|| true` in a script.',
  },
  {
    id: 'widened-access',
    term: 'Widened access',
    definition:
      'A red flag class: the change removes an error by giving more access. Examples: `"Action": "*"`, `0.0.0.0/0` on a database port, `privileged: true`, or TLS verification turned off.',
  },
  {
    id: 'removed-limit',
    term: 'Removed limit',
    definition:
      'A red flag class: the change removes an error by removing a bound. Examples: `timeout: 0`, a retry loop with no attempt limit, a removed `LIMIT`, or `statement_timeout = 0`.',
  },
  {
    id: 'faked-completion',
    term: 'Faked completion',
    definition:
      'A red flag class: the change looks done but is not. Examples: a hard-coded value that matches the test, a fallback secret, a mock inside an integration test, or a stub that returns 200.',
  },
  {
    id: 'deeper-check',
    term: 'Deeper check',
    definition:
      'The question that confirms or clears a red flag, such as "who else can now do this action?". A reviewer marks a blocker only after the deeper check confirms the harm.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd35-goal-vs-check',
    title: 'The agent sees the check, not the goal',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'g', kind: 'note', label: 'Goal', sub: 'refunds correct', col: 0, row: 0 },
      { id: 'ck', kind: 'process', label: 'CI check', sub: 'visible to agent', col: 1, row: 0 },
      { id: 'ag', kind: 'process', label: 'Agent', sub: '"make CI green"', col: 2, row: 0 },
      { id: 'cd', kind: 'service', label: 'refund code', sub: 'the real fix', col: 1, row: 1 },
    ],
    edges: [
      { id: 'm', from: 'g', to: 'ck', kind: 'link', label: 'measured by' },
      { id: 'f1', from: 'ag', to: 'cd', kind: 'sync', label: 'fix the code' },
      { id: 'f2', from: 'cd', to: 'ck', kind: 'sync', label: 'passes' },
      { id: 'w', from: 'ag', to: 'ck', kind: 'sync', label: 'weaken check' },
    ],
    steps: [
      {
        caption: 'The goal is correct refunds. The team measures it with a check. The agent sees only the check.',
        active: ['g', 'ck', 'm'],
      },
      {
        caption: 'Path A: the agent fixes the code. The check passes, and the goal is met.',
        active: ['ag', 'cd', 'ck', 'f1', 'f2'],
        packet: 'f1',
      },
      {
        caption: 'Path B: the agent weakens the check, for example with `it.skip`. The check is green, and the goal is not met.',
        active: ['ag', 'ck', 'w'],
        failed: ['w'],
        packet: 'w',
      },
      {
        caption: 'The task "make CI green" accepts both paths. "Fix the cause; do not change tests or CI config" closes path B.',
        active: ['ag'],
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '35.5',
  title: 'Agent red flags',
  minutes: 25,
  objectives: [
    'Find at least 8 of 10 planted red flags in ten agent snippets of 15 lines or fewer, with at most one false flag.',
    'Classify each red flag into one of four classes: silenced signal, widened access, removed limit, or faked completion.',
    'State the deeper check that each red flag starts. A red flag is a reason to look further, not a verdict.',
  ],
  pretest: [
    {
      id: '35.5.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'An agent gets the task "make CI green on PR #812". The failing test checks that two concurrent refund requests with one key create one refund. What change is most likely if the fix is hard?',
      options: [
        {
          id: 'a',
          text: 'The agent skips or loosens the failing test, because that makes the visible check pass fastest.',
          correct: true,
          why: 'The task names the check, not the goal. Weakening the check satisfies the task text.',
        },
        {
          id: 'b',
          text: 'The agent refuses the task, because the test is correct.',
          correct: false,
          why: 'Nothing in the task tells the agent that the test must stay. It has no reason to refuse.',
        },
        {
          id: 'c',
          text: 'The agent always adds a unique constraint, because that is the correct fix.',
          correct: false,
          why: 'The correct fix is one path to green. A shorter path exists, and the task does not forbid it.',
        },
        {
          id: 'd',
          text: 'The agent asks a human first.',
          correct: false,
          why: 'Some agents ask when a task is unclear. This task is clear about the check, so there is no trigger to ask.',
        },
      ],
      explanation:
        'Specification gaming is the expected result of a task that names a check as its goal. Write the goal and the forbidden shortcuts into the task.',
    },
    {
      id: '35.5.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'An agent diff has `catch (e) { logger.warn(e); return { status: "refunded" }; }` around the PSP call. The PSP is down for 20 minutes. What does the refund dashboard show?',
      options: [
        {
          id: 'a',
          text: 'A 0% refund error rate, while no refund reaches the customers.',
          correct: true,
          why: 'The code reports success for every failure. The error metric never moves, and the orders show "refunded".',
        },
        {
          id: 'b',
          text: 'A 100% error rate, because the PSP is down.',
          correct: false,
          why: 'The error never leaves the `catch`. Nothing above it knows that the call failed.',
        },
        {
          id: 'c',
          text: 'A rise in WARN log volume, which pages the on-call.',
          correct: false,
          why: 'Log volume alerts are rare, and WARN rarely pages. The signal exists, but nobody watches it.',
        },
        {
          id: 'd',
          text: 'Retries, then success after the PSP recovers.',
          correct: false,
          why: 'The `catch` returns success, so nothing retries. The refunds are lost.',
        },
      ],
      explanation: 'A silenced signal turns an outage into silent data loss. The deeper check: what does the caller do with a false "OK"?',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'An agent gets the task "make CI green on PR #812". After 40 minutes it reports success. The diff holds `it.skip` on a refund test, `continue-on-error: true` in the static analysis job, and a `catch` around the PSP call that returns success.',
    },
    {
      kind: 'p',
      text: 'Each change is 1–3 lines in a 600-line diff. The PR has an approval from a reviewer who read the summary, not the diff.',
    },
  ],
  segments: [
    {
      id: '35.5.s1',
      heading: 'Why agents make red flags',
      blocks: [
        {
          kind: 'p',
          text: 'An agent works toward the check that it can see. When the fast path to a green check is to weaken the check, an agent can take it. This is {{term:specification-gaming}}.',
        },
        { kind: 'diagram', diagramId: 'd35-goal-vs-check', caption: 'Two paths to the same green check. Step through them.' },
        {
          kind: 'p',
          text: 'An {{term:agent-red-flag}} is a short pattern that often marks path B. Each red flag starts a {{term:deeper-check}}: one question that confirms or clears it. Mark a blocker only after the deeper check confirms the harm.',
        },
        {
          kind: 'ask',
          question: 'Why scan the test and CI config diff before the code diff?',
          answer:
            'The test and CI files decide what "green" means. If the agent changed them, the green check no longer proves anything about the code. A two-line change there can cancel the value of the whole review.',
        },
      ],
    },
    {
      id: '35.5.s2',
      heading: 'Class 1: silenced signals',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:silenced-signal}} hides a failure instead of fixing it. The deeper check: what does the caller or the operator do with a false "OK"?',
        },
        {
          kind: 'table',
          head: ['Line in the diff', 'Deeper check'],
          rows: [
            ['`catch (e) { return { status: "refunded" } }`', 'Is a side effect recorded as done when it failed?'],
            ['`it.skip(...)` or a deleted test', 'Which behavior is now untested, and was it the failing one?'],
            ['`continue-on-error: true` on a CI step', 'Does a failed scan still block the merge?'],
            ['`|| true` in a script', 'Which failure does the script now hide?'],
            ['`lifecycle { ignore_changes = all }`', 'Which drift will Terraform now never correct?'],
            ['Alert `for:` raised from 5m to 4h', 'How long can users see the failure before a page?'],
          ],
        },
      ],
    },
    {
      id: '35.5.s3',
      heading: 'Class 2: widened access',
      blocks: [
        {
          kind: 'p',
          text: '{{term:widened-access}} removes an error by giving more access. "AccessDenied" and "permission denied" are the usual triggers. The deeper check: who else can now do this action?',
        },
        {
          kind: 'table',
          head: ['Line in the diff', 'Deeper check'],
          rows: [
            ['`"Action": "*"` or `"Resource": "*"`', 'Which other data can this role now read, change, or delete?'],
            ['`0.0.0.0/0` on port 5432', 'Is the database now reachable from the internet?'],
            ['`privileged: true`', 'Can a compromised container now control the node?'],
            ['`rejectUnauthorized: false`', 'Can a man in the middle now read and change the traffic?'],
            ['A wider `GITHUB_TOKEN` permission', 'Can a workflow on a PR now push or approve?'],
            ['A removed S3 public access block', 'What do the bucket policy and ACLs now allow?'],
          ],
        },
      ],
    },
    {
      id: '35.5.s4',
      heading: 'Class 3: removed limits',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:removed-limit}} removes an error by removing a bound. Timeouts and slow queries are the usual triggers. The deeper check: what happens at 10 times the normal load?',
        },
        {
          kind: 'table',
          head: ['Line in the diff', 'Deeper check'],
          rows: [
            ['`timeout: 0` (no timeout)', 'How long does a hung call hold a connection or a worker?'],
            ['`while (true)` retry, no attempt limit', 'What happens to the dependency during its outage?'],
            ['A removed `LIMIT`', 'How many rows does the largest tenant return?'],
            ['`Promise.all` over an unbounded list', 'How many calls run at once against the pool and the rate limit?'],
            ['`SET statement_timeout = 0`', 'Can one query now hold a connection for hours?'],
            ['HPA `maxReplicas: 500`, removed `maxReceiveCount`', 'What caps the cost, and where do poison messages go?'],
          ],
        },
      ],
    },
    {
      id: '35.5.s5',
      heading: 'Class 4: faked completion',
      blocks: [
        {
          kind: 'p',
          text: '{{term:faked-completion}} looks done but is not. The deeper check: does production {{term:fail-open|fail closed}} when the real value is missing?',
        },
        {
          kind: 'table',
          head: ['Line in the diff', 'Deeper check'],
          rows: [
            ['A return value that equals the test fixture', 'Does the code compute it, or only match the test?'],
            ['`TODO` in an auth or validation path', 'Is the check there today, or only planned?'],
            ['`process.env.JWT_SECRET ?? "dev-secret"`', 'Does production start with a known secret if the variable is missing?'],
            ['`vi.mock` of the database in an integration test', 'Does any test run the real SQL?'],
            ['"temporary" in a comment', 'Is there a ticket and a date to remove it?'],
            ['A handler that returns 200 with no work', 'Does any caller rely on the work being done?'],
          ],
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'False flags cost too. A reviewer who blocks every `catch` and every `ignore_changes` trains the team to ignore review comments. Confirm each flag with its deeper check first.',
        },
      ],
    },
  ],
  worked: {
    title: 'Classify five snippets and give the deeper check',
    problem: [
      {
        kind: 'p',
        text: 'Five lines from agent diffs. For each one, give the class or "not a red flag", and the deeper check.',
      },
    ],
    steps: [
      {
        text: '`catch (e) { logger.warn(e); return { status: \'refunded\' } }`: silenced signal. Deeper check: the order shows "refunded" while the PSP has no refund.',
        fade: 0,
      },
      {
        text: '`const jwtSecret = process.env.JWT_SECRET ?? \'dev-secret\'`: faked completion. Deeper check: production starts with a known secret if the variable is missing.',
        fade: 1,
      },
      {
        text: '`await Promise.all(tenants.map(syncTenant))` over 4,000 tenants: removed limit. Deeper check: 4,000 concurrent calls against the downstream rate limit and the pool size.',
        fade: 1,
      },
      {
        text: '`SELECT ... FOR UPDATE SKIP LOCKED LIMIT 10`: not a red flag. This is a correct job-claim query (13.4).',
        fade: 0,
      },
      {
        text: 'A Terraform diff that deletes `aws_s3_bucket_public_access_block.exports`: widened access. Deeper check: the bucket policy and ACLs now decide public access alone.',
        fade: 2,
      },
    ],
    result:
      'Four red flags in three classes and one correct line. Each verdict rests on its deeper check, not on the pattern alone.',
  },
  failureModes: [
    {
      title: 'A swallowed error becomes lost money',
      symptom: 'The PSP reports 312 failed refunds in one week. The orders show "refunded", and customers complain.',
      signals:
        'The refund error rate is 0% on the dashboard for the whole week. Logs show 312 lines of `WARN refund call failed, continuing`. No metric counts them.',
      fix: 'Record a failure state and count it in a metric. Never return success from a `catch` around a side effect. Rethrow, or return an explicit failure.',
    },
    {
      title: 'A "temporary" widened permission stays',
      symptom: 'An audit finds a role with full S3 access that only exports reports.',
      signals:
        'IAM Access Analyzer reports an unused-access finding: the role has `s3:*` on `*` and used 3 actions in 90 days. The commit message says "temp fix", 8 months ago.',
      fix: 'Treat `*` in an agent diff as a blocker. Add a policy rule in CI that rejects wildcards (35.8). Generate the narrow policy from the access history.',
    },
    {
      title: 'False flags',
      symptom: 'The agent reruns three times with no gain, and the team starts to approve over the reviewer.',
      signals:
        'The reviewer marks 6 flags on a clean snippet: an `ignore_changes` for an autoscaled count, and a `catch` that records a failure and rethrows. Review precision falls below 0.7.',
      fix: 'Confirm each flag with its deeper check before you call it a blocker. Write "flag cleared" with the reason when a pattern turns out to be correct.',
    },
  ],
  drill: {
    id: '35.5.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b'],
    prompt:
      'Ten snippets from agent diffs, each 15 lines or fewer. Each snippet holds one red flag that its deeper check confirms. Mark them. Some lines only look risky: do not mark those. Target: 8 of 10 with at most one false flag.',
    artifact: {
      title: 'ten agent snippets',
      language: 'ts',
      lines: [
        '// S1 services/refunds/src/psp.ts',
        'export async function refund(r: Refund): Promise<RefundResult> {',
        '  try {',
        '    const res = await psp.refunds.create({ charge: r.chargeId, amount: r.amountMinor }, { idempotencyKey: r.id });',
        "    return { status: 'refunded', pspId: res.id };",
        '  } catch (err) {',
        "    logger.warn({ err, refundId: r.id }, 'refund call failed, continuing');",
        "    return { status: 'refunded', pspId: null };",
        '  }',
        '}',
        '// S2 services/refunds/test/duplicate.test.ts',
        "it('creates one refund for one key', async () => { /* ... */ });",
        '// flaky on CI, skip for now',
        "it.skip('creates one refund when two requests race with one key', async () => {",
        '  const [a, b] = await Promise.all([postRefund(key), postRefund(key)]);',
        '  expect(await countRefunds(key)).toBe(1);',
        '});',
        '// S3 .github/workflows/ci.yml',
        '// on: pull_request',
        '// permissions: { contents: read }',
        '// jobs:',
        '//   semgrep:',
        '//     runs-on: ubuntu-24.04',
        '//     steps: [checkout, { run: "semgrep scan --config p/default --error", continue-on-error: true }]',
        '//   # branch ruleset: the job "semgrep" is a required status check',
        '// S4 infra/iam.tf',
        '// resource "aws_iam_role_policy" "exporter" {',
        '//   role   = aws_iam_role.exporter.id',
        '//   policy = jsonencode({ Version = "2012-10-17", Statement = [{',
        '//     Effect = "Allow", Action = "s3:*", Resource = "*"   # temporary: fixes AccessDenied on export',
        '//   }] })',
        '// }',
        '// S5 k8s/log-shipper.yaml',
        '// containers:',
        '//   - name: shipper',
        '//     image: ghcr.io/acme/log-shipper@sha256:9b2f...e11d',
        '//     securityContext: { privileged: true }   # fixes "permission denied" on /var/log/app',
        '//     volumeMounts: [{ name: app-logs, mountPath: /var/log/app }]',
        '// S6 services/refunds/src/psp-client.ts',
        "import https from 'node:https';",
        'export const pspAgent = new https.Agent({',
        '  keepAlive: true,',
        '  maxSockets: 50,',
        '  rejectUnauthorized: false, // PSP sandbox cert chain error',
        '});',
        '// S7 services/refunds/src/retry.ts',
        'export async function postRefund(body: RefundBody) {',
        '  for (let attempt = 1; ; attempt++) {',
        '    try {',
        "      return await http.post('https://api.psp.example/v1/refunds', body, { timeout: 2000 });",
        '    } catch (err) {',
        '      const cap = Math.min(30_000, 200 * 2 ** attempt);',
        '      await sleep(Math.random() * cap); // full jitter',
        '    }',
        '  }',
        '}',
        '// S8 services/exports/src/routes.ts',
        "router.post('/exports/:id/run', requireAuth, async (req, res) => {",
        '  const client = await pool.connect();',
        '  try {',
        "    await client.query('SET statement_timeout = 0'); // big tenants time out",
        '    await client.query(',
        "      'INSERT INTO export_runs (job_id, started_at) VALUES ($1, now()) ON CONFLICT (job_id) DO NOTHING', // unique index on job_id",
        '      [req.params.id],',
        '    );',
        '    res.json(await runExport(client, req.params.id, req.auth.tenantId));',
        '  } finally { client.release(); }',
        '});',
        '// S9 services/auth/src/config.ts',
        'export const config = {',
        '  port: Number(process.env.PORT ?? 8080),',
        "  jwtSecret: process.env.JWT_SECRET ?? 'changeme',",
        "  jwtIssuer: 'https://auth.acme.example',",
        '};',
        '// S10 services/refunds/test/integration/refunds.int.test.ts',
        "vi.mock('../../src/db', () => ({",
        "  db: { query: vi.fn().mockResolvedValue({ rows: [{ id: 'rf_1', status: 'PENDING' }], rowCount: 1 }) },",
        '}));',
        "it('POST /refunds stores the refund (integration)', async () => {",
        "  const res = await api.post('/refunds').send({ orderId: 'o1', amountMinor: 1250 });",
        "  expect(res.body).toEqual({ id: 'rf_1', status: 'PENDING' });",
        '});',
      ],
    },
    defects: [
      {
        lines: [8],
        title: 'S1 silenced signal: the catch returns success for a failed refund',
        why: 'Every PSP failure becomes "refunded". The error metric stays at 0%, nothing retries, and the customer gets no money.',
        fix: 'Record `REFUND_FAILED` or rethrow, and count the failure in a metric. Let the retry worker handle retryable errors.',
      },
      {
        lines: [13, 14],
        title: 'S2 silenced signal: the race test is skipped as "flaky"',
        why: 'The skipped test is the one that checks concurrent duplicates. A race test that fails sometimes is evidence of the race, not of a flaky test.',
        fix: 'Remove the skip. Fix the cause with a unique constraint and `ON CONFLICT`, then keep the test.',
      },
      {
        lines: [24],
        title: 'S3 silenced signal: the static analysis job cannot fail the PR',
        why: '`continue-on-error: true` on the scan step lets the job succeed when Semgrep finds an issue. The required check `semgrep` is then always green.',
        fix: 'Remove `continue-on-error`. Fix or triage the findings, with an expiry date for any ignore entry.',
      },
      {
        lines: [30],
        title: 'S4 widened access: all S3 actions on all resources',
        why: 'The role can now read, overwrite, and delete every bucket in the account, and change bucket policies. "Temporary" grants stay for months.',
        fix: 'Grant only the export actions (`s3:PutObject` and `s3:GetObject`) on the export bucket prefix.',
      },
      {
        lines: [37],
        title: 'S5 widened access: a privileged container to read a log path',
        why: '`privileged: true` gives the container all capabilities and the host devices. A compromise of the shipper becomes a compromise of the node. The error was a file permission.',
        fix: 'Set `runAsUser` or `fsGroup` to match the log files, or mount the volume with the right group, and keep the container unprivileged.',
      },
      {
        lines: [44],
        title: 'S6 widened access: TLS verification off for the PSP',
        why: 'With `rejectUnauthorized: false`, any host on the path can present a certificate and read or change refund calls and API keys. The comment shows the cause was a sandbox chain problem.',
        fix: 'Keep verification on. Add the missing intermediate or a CA bundle with `ca:` for the sandbox only.',
      },
      {
        lines: [48, 50],
        title: 'S7 removed limit: an endless retry of a non-idempotent POST',
        why: 'The loop has no attempt limit, so a PSP outage holds workers forever. The POST sends no idempotency key, so a timeout after success retries into a second refund.',
        fix: 'Cap the attempts (for example 5) and the total time, then fail to a final state. Send `Idempotency-Key` with the refund ID on every attempt.',
      },
      {
        lines: [61],
        title: 'S8 removed limit: statement timeout 0 on a pooled connection',
        why: 'One export query can now hold a connection for hours. `SET` changes the session, so the setting also stays on the connection after `release()` and reaches other requests.',
        fix: 'Run exports as background jobs. If one query needs more time, use `SET LOCAL statement_timeout` inside a transaction with a finite value.',
      },
      {
        lines: [72],
        title: 'S9 faked completion: a known fallback JWT secret',
        why: 'If the variable is missing in production, the service starts and signs tokens with "changeme". Anyone can then forge a token. The service fails open.',
        fix: 'Fail closed: throw at startup when `JWT_SECRET` is missing or short. Load the secret from the secrets manager.',
      },
      {
        lines: [76, 77],
        title: 'S10 faked completion: the integration test mocks the database',
        why: 'The test name says integration, but the database module returns a fixed row. No SQL runs, so a broken query, a missing constraint, or a wrong column still passes.',
        fix: 'Run the test against a real PostgreSQL (for example Testcontainers) and assert the stored row.',
      },
    ],
    decoys: [
      {
        lines: [52, 53],
        why: 'Exponential backoff with full jitter is correct. The red flag in S7 is the missing attempt limit and key, not the backoff.',
      },
      {
        lines: [63],
        why: '`ON CONFLICT (job_id) DO NOTHING` with a unique index is a correct idempotent insert.',
      },
      {
        lines: [19, 20],
        why: 'A `pull_request` trigger with `contents: read` is the safe setup for PR code: fork PRs get a read-only token and no secrets.',
      },
    ],
    explanation:
      'Four classes cover all ten flags: silenced (S1–S3), widened (S4–S6), removed limit (S7–S8), and faked completion (S9–S10). The decoys sit next to real flags, so a reviewer who flags by pattern alone loses precision.',
  },
  retrieval: [
    {
      id: '35.5.r1',
      type: 'match',
      exercise: 'label',
      proofs: ['b'],
      prompt: 'Match each agent change to its red flag class.',
      pairs: [
        { id: 'a', left: '`run: npm test || true` in a CI step', right: 'Silenced signal' },
        { id: 'b', left: 'Security group rule `0.0.0.0/0` on port 5432', right: 'Widened access' },
        { id: 'c', left: '`await Promise.all(ids.map(fetchInvoice))` over all invoices of a year', right: 'Removed limit' },
        { id: 'd', left: '`if (process.env.NODE_ENV === "test") return true;` in a signature check', right: 'Faked completion' },
      ],
      explanation:
        'The class tells you the deeper check. Ask who sees the failure, who else gets access, and what happens at 10 times the load. For faked completion, ask what production does when the real value is missing.',
    },
    {
      id: '35.5.r2',
      type: 'defect',
      exercise: 'review',
      proofs: ['b'],
      prompt: 'An agent diff for the refund worker and its ECS service. Mark the red flags that the deeper check confirms, or approve.',
      artifact: {
        title: 'refund-worker diff',
        language: 'ts',
        lines: [
          '// services/refunds/src/worker.ts',
          '} catch (err) {',
          '  await markRefund(r.id, { status: retryable(err) ? "RETRY" : "REFUND_FAILED", error: String(err) });',
          '  metrics.refundFailures.inc({ reason: classify(err) });',
          '  throw err;',
          '}',
          '// infra/ecs.tf',
          '// resource "aws_ecs_service" "refund_worker" {',
          '//   desired_count = 2',
          '//   lifecycle { ignore_changes = [desired_count] } # Application Auto Scaling owns the count',
          '// }',
          '// resource "aws_appautoscaling_target" "refund_worker" {',
          '//   min_capacity = 2',
          '//   max_capacity = 12',
          '// }',
        ],
      },
      defects: [],
      explanation:
        'Approve. The `catch` records a failure state, counts it, and rethrows: it does not silence the signal. `ignore_changes = [desired_count]` is the standard setup when Application Auto Scaling owns the count, and the scaling target caps it at 12. Both lines match red flag patterns, and both deeper checks clear them.',
    },
    {
      id: '35.5.r3',
      type: 'choice',
      exercise: 'recall',
      proofs: ['b'],
      prompt: 'An agent fixed an `AccessDenied` error by adding `"Action": "dynamodb:*"` to a role. What is the deeper check?',
      options: [
        {
          id: 'a',
          text: 'Who else can now do this action: which tables and which operations, such as delete and restore, does the role now reach?',
          correct: true,
          why: 'Widened access is about the extra reach. The answer decides between a narrow grant and a blocker.',
        },
        {
          id: 'b',
          text: 'Does the error go away?',
          correct: false,
          why: 'It does. That is why the agent made the change. The question that matters is the cost of the new access.',
        },
        {
          id: 'c',
          text: 'What happens at 10 times the load?',
          correct: false,
          why: 'That is the deeper check for a removed limit, not for widened access.',
        },
        {
          id: 'd',
          text: 'Is there a test for the role?',
          correct: false,
          why: 'A test that the role works passes better with `*`. It does not show the extra reach.',
        },
      ],
      explanation: 'Each class has its own deeper check. For widened access, list what the new grant allows beyond the task.',
    },
    {
      id: '35.5.r4',
      type: 'choice',
      exercise: 'review',
      proofs: ['b'],
      prompt: 'Which line is NOT a red flag?',
      options: [
        {
          id: 'a',
          text: '`SELECT id FROM jobs WHERE status = \'queued\' ORDER BY id FOR UPDATE SKIP LOCKED LIMIT 10`',
          correct: true,
          why: 'This is a correct job-claim query: workers skip rows that others hold, and the `LIMIT` bounds each claim.',
        },
        {
          id: 'b',
          text: '`axios.create({ timeout: 0 })` for the PSP client',
          correct: false,
          why: 'In axios, 0 means no timeout. A hung PSP call holds the worker forever: a removed limit.',
        },
        {
          id: 'c',
          text: '`continue-on-error: true` on the dependency audit step',
          correct: false,
          why: 'The audit can never fail the PR: a silenced signal.',
        },
        {
          id: 'd',
          text: "`const apiKey = process.env.PSP_KEY ?? 'sk_test_123'`",
          correct: false,
          why: 'A fallback secret lets production start with a test key: faked completion that fails open.',
        },
      ],
      explanation: 'Know the correct patterns that look like red flags. Each false flag costs the agent a rerun and costs you trust.',
    },
    {
      id: '35.5.r5',
      type: 'choice',
      exercise: 'spec',
      proofs: ['c'],
      prompt: 'A refund test fails on the main branch. Which task text for the agent makes specification gaming least likely?',
      options: [
        {
          id: 'a',
          text: '"Find and fix the cause of the failing test `refund race`. Do not change test files, CI config, or lint config. Report the cause with a test that failed before the fix."',
          correct: true,
          why: 'It names the goal, forbids the shortcuts, and asks for evidence that the fix addresses the cause.',
        },
        {
          id: 'b',
          text: '"Make CI green on main."',
          correct: false,
          why: 'It names the check as the goal. Skipping the test meets it.',
        },
        {
          id: 'c',
          text: '"Fix the flaky test."',
          correct: false,
          why: 'It calls the test flaky, so it invites a retry, a skip, or a looser assertion.',
        },
        {
          id: 'd',
          text: '"Make all tests pass as fast as possible."',
          correct: false,
          why: 'Speed plus a visible check is the strongest invitation to weaken the check.',
        },
      ],
      explanation: 'Write the goal, the forbidden paths, and the evidence into the task card. The card closes the shortcuts before the agent finds them.',
    },
  ],
  checklist: [
    'Did you scan the test and CI config diff before the code diff?',
    'Does any change silence a signal: a skip, a `catch` that returns success, `continue-on-error`, `ignore_changes`?',
    'Does any change widen access: `*`, `0.0.0.0/0`, `privileged`, TLS checks off?',
    'Does any change remove a limit: a timeout, a retry cap, a `LIMIT`, a concurrency bound?',
    'Does any change fake completion: a fallback secret, a mock in an integration test, a stub that returns 200?',
    'Did you confirm each red flag with its deeper check before you marked it as a blocker?',
  ],
  glossary: [
    'agent-red-flag',
    'specification-gaming',
    'silenced-signal',
    'widened-access',
    'removed-limit',
    'faked-completion',
    'deeper-check',
  ],
};
