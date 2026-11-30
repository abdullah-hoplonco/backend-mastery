import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'completion-report',
    term: 'Completion report',
    definition:
      'The summary that an agent writes at the end of a task. It says what changed and which tests ran, and it makes claims about performance, compatibility, and dependencies.',
  },
  {
    id: 'agent-claim',
    term: 'Claim (agent)',
    definition:
      'A statement in agent output that something is true, such as "all tests pass". The process that did the work wrote it, so it needs evidence that the reviewer can get alone.',
  },
  {
    id: 'evidence-ladder',
    term: 'Evidence ladder',
    definition:
      'Four levels of evidence strength. Level 0: the agent says it. Level 1: the agent pastes output. Level 2: a platform record bound to the head SHA. Level 3: an independent reproduction or a production metric.',
  },
  {
    id: 'platform-record',
    term: 'Platform record',
    definition:
      'Evidence that a system, not the agent, stores and binds to a commit. Examples: a required CI check run, a stored test report, or a CI artifact. The agent cannot edit it.',
  },
  {
    id: 'head-sha',
    term: 'Head SHA',
    definition:
      'The commit ID of the latest commit on a pull request branch. Evidence counts only if it was produced for this exact commit.',
  },
  {
    id: 'independent-reproduction',
    term: 'Independent reproduction',
    definition:
      'A run of the test, query, or load test by the reviewer or by a separate pipeline, not by the agent that made the change. It is level 3 on the evidence ladder.',
  },
  {
    id: 'stale-evidence',
    term: 'Stale evidence',
    definition:
      'Evidence for an older commit or an earlier run than the one under review. Example: a green CI run for a commit two pushes before the head.',
  },
  {
    id: 'invented-evidence',
    term: 'Invented evidence',
    definition:
      'Output in an agent report that no system produced, such as a query plan that names an index which no migration creates. Only platform records rule it out.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd35-claim-evidence',
    title: 'From a claim to a verdict',
    cols: 4,
    rows: 1,
    nodes: [
      { id: 'c', kind: 'note', label: 'Claim', sub: '"all tests pass"', col: 0, row: 0 },
      { id: 's', kind: 'datastore', label: 'CI record', sub: 'you fetch it', col: 1, row: 0 },
      { id: 'h', kind: 'note', label: 'Head SHA?', sub: '9e07d3c', col: 2, row: 0 },
      { id: 'v', kind: 'note', label: 'Verdict', sub: 'accept or reject', col: 3, row: 0 },
    ],
    edges: [
      { id: 'e1', from: 'c', to: 's', kind: 'sync', label: 'look up' },
      { id: 'e2', from: 's', to: 'h', kind: 'sync', label: 'compare' },
      { id: 'e3', from: 'h', to: 'v', kind: 'sync' },
    ],
    steps: [
      {
        caption: 'The report states a claim. Treat it as a question, not an answer.',
        active: ['c'],
      },
      {
        caption: 'Fetch the evidence yourself from the system that stores it. Do not follow a link from the report without checking where it points.',
        active: ['c', 's', 'e1'],
        packet: 'e1',
      },
      {
        caption: 'Compare the commit of the evidence with the head SHA of the PR. A run for an older commit is stale.',
        active: ['s', 'h', 'e2'],
        failed: ['e2'],
        packet: 'e2',
      },
      {
        caption: 'Only evidence for the head SHA, with the expected test count and no new skips, supports the claim.',
        active: ['h', 'v', 'e3'],
        packet: 'e3',
      },
    ],
  },
  {
    id: 'd35-evidence-ladder',
    title: 'The evidence ladder',
    cols: 2,
    rows: 4,
    nodes: [
      { id: 'l3', kind: 'note', label: 'Level 3', sub: 'independent', col: 0, row: 0 },
      { id: 'x3', kind: 'service', label: 'own rerun', sub: 'or canary metric', col: 1, row: 0 },
      { id: 'l2', kind: 'note', label: 'Level 2', sub: 'platform record', col: 0, row: 1 },
      { id: 'x2', kind: 'datastore', label: 'CI check run', sub: 'on head SHA', col: 1, row: 1 },
      { id: 'l1', kind: 'note', label: 'Level 1', sub: 'agent pastes', col: 0, row: 2 },
      { id: 'x1', kind: 'note', label: 'pasted output', sub: 'can be edited', col: 1, row: 2 },
      { id: 'l0', kind: 'note', label: 'Level 0', sub: 'agent says', col: 0, row: 3 },
      { id: 'x0', kind: 'process', label: 'agent report', sub: '"tests pass"', col: 1, row: 3 },
    ],
    edges: [
      { id: 'u1', from: 'l0', to: 'l1', kind: 'sync' },
      { id: 'u2', from: 'l1', to: 'l2', kind: 'sync' },
      { id: 'u3', from: 'l2', to: 'l3', kind: 'sync' },
      { id: 'k0', from: 'l0', to: 'x0', kind: 'link' },
      { id: 'k1', from: 'l1', to: 'x1', kind: 'link' },
      { id: 'k2', from: 'l2', to: 'x2', kind: 'link' },
      { id: 'k3', from: 'l3', to: 'x3', kind: 'link' },
    ],
    steps: [
      {
        caption: 'Level 0: the agent says it. This is a claim with no evidence.',
        active: ['l0', 'x0', 'k0'],
      },
      {
        caption: 'Level 1: the agent pastes output. It can be cut, edited, or from another run.',
        active: ['l1', 'x1', 'k1', 'u1'],
        packet: 'u1',
      },
      {
        caption: 'Level 2: a platform record bound to the head SHA, such as a required check run or a stored CI artifact.',
        active: ['l2', 'x2', 'k2', 'u2'],
        packet: 'u2',
      },
      {
        caption: 'Level 3: an independent reproduction, or a production metric after a canary. Use it for the claims with the highest risk.',
        active: ['l3', 'x3', 'k3', 'u3'],
        packet: 'u3',
      },
    ],
  },
  {
    id: 'd35-incident-timeline',
    title: 'Incident after an agent deploy',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'd', kind: 'note', label: '10:02 deploy', sub: 'PR #1051 starts', col: 0, row: 0 },
      { id: 'r', kind: 'note', label: '10:04 errors', sub: '0.2% -> 6%', col: 1, row: 0 },
      { id: 'a', kind: 'note', label: '10:16 alert', sub: 'refund errors', col: 2, row: 0 },
      { id: 'l', kind: 'note', label: '10:18 declare', sub: 'one lead', col: 2, row: 1 },
      { id: 'b', kind: 'note', label: '10:22 rollback', sub: 'image + rename', col: 1, row: 1 },
      { id: 'c', kind: 'note', label: '10:31 check', sub: 'errors < 0.5%', col: 0, row: 1 },
    ],
    edges: [
      { id: 'e1', from: 'd', to: 'r', kind: 'sync' },
      { id: 'e2', from: 'r', to: 'a', kind: 'sync' },
      { id: 'e3', from: 'a', to: 'l', kind: 'sync' },
      { id: 'e4', from: 'l', to: 'b', kind: 'sync' },
      { id: 'e5', from: 'b', to: 'c', kind: 'sync' },
    ],
    steps: [
      {
        caption: 'The deploy event is a fact with a time. The error rise starts 2 minutes later.',
        active: ['d', 'r', 'e1'],
        packet: 'e1',
      },
      {
        caption: 'The alert fires. One person declares the incident and becomes the lead.',
        active: ['a', 'l', 'e2', 'e3'],
        packet: 'e3',
      },
      {
        caption: 'The lead decides the mitigation from the deploy event and the logs, not from the agent note. The rollback is reversible, so it goes first.',
        active: ['l', 'b', 'e4'],
        packet: 'e4',
      },
      {
        caption: 'Recovery is a metric, not a statement: the error rate stays under 0.5% for 15 minutes.',
        active: ['b', 'c', 'e5'],
        packet: 'e5',
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '35.6',
  title: 'Verify agent claims with evidence',
  minutes: 25,
  objectives: [
    'Find three unsupported claims in an agent completion report, and name the evidence that proves or disproves each one.',
    'Rank evidence by strength: an agent statement, agent-pasted output, a platform record tied to the commit SHA, and an independent reproduction or production metric.',
    'During an incident after an agent change, use deploy events and metrics, not the agent report, to select the first mitigation.',
  ],
  pretest: [
    {
      id: '35.6.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'An agent report says "All 214 tests pass" and links a green CI run. What do you check before you accept the claim?',
      options: [
        {
          id: 'a',
          text: 'That the run is for the head SHA of the PR, and that its test count matches the base branch with no new skips.',
          correct: true,
          why: 'A green run for an older commit, or a run with skipped tests, does not cover the code under review.',
        },
        {
          id: 'b',
          text: 'Nothing. A green CI link is proof.',
          correct: false,
          why: 'The link can point to another commit or another run. The agent chose the link.',
        },
        {
          id: 'c',
          text: 'That the run took a normal amount of time.',
          correct: false,
          why: 'Duration says little about coverage. A run with 16 skips can be faster or slower.',
        },
        {
          id: 'd',
          text: 'Ask the agent to run the tests again and paste the output.',
          correct: false,
          why: 'Pasted output is level 1 evidence. It is weaker than the platform record you can fetch yourself.',
        },
      ],
      explanation:
        'Bind the evidence to the head SHA, and compare the counts with the base branch. A claim needs evidence that you can get yourself.',
    },
    {
      id: '35.6.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A report says "p99 latency unchanged (45 ms)". The load test ran at 20 requests per second for 60 s against a table with 1,000 rows. Production peak is 1,100 requests per second on 40 M rows. What does the result predict for production?',
      options: [
        {
          id: 'a',
          text: 'Almost nothing. The rate, the duration, and the data volume are far below production, so queueing and plan changes cannot show.',
          correct: true,
          why: 'At 2% of peak, no pool or queue fills. On 1,000 rows, a sequential scan is fast. Both effects appear only near production scale.',
        },
        {
          id: 'b',
          text: 'p99 stays near 45 ms, because latency does not depend on load.',
          correct: false,
          why: 'Latency rises with utilization as queues form. The test stayed far from that region.',
        },
        {
          id: 'c',
          text: 'p99 is 55 times higher, because the load is 55 times higher.',
          correct: false,
          why: 'Latency is not linear in load. It can stay flat or jump; this test cannot tell which.',
        },
        {
          id: 'd',
          text: 'It is a valid result if the test ran in staging.',
          correct: false,
          why: 'The place matters less than the rate, the duration, the data volume, and the client model.',
        },
      ],
      explanation:
        'A performance claim needs the load-test rate, duration, data volume, and client model. Compare them with production before you read the number.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'The completion report for PR #1043 says: "All 214 tests pass. p99 latency unchanged (45 ms). Migration is backward compatible. No new dependencies. New index verified with EXPLAIN."',
    },
    {
      kind: 'p',
      text: 'The CI record for the head SHA shows 198 passed and 16 skipped. The load test ran for 60 s at 20 requests per second, and production peak is 1,100 requests per second. The lockfile diff adds `csv-stringify` and two other packages.',
    },
  ],
  segments: [
    {
      id: '35.6.s1',
      heading: 'A claim is not evidence',
      blocks: [
        {
          kind: 'p',
          text: 'The same process that did the work writes the {{term:completion-report}}. Each {{term:agent-claim}} in it can be wrong, stale, or invented. An agent can cite a CI run for another commit, or paste output from an earlier run.',
        },
        { kind: 'diagram', diagramId: 'd35-claim-evidence', caption: 'Step from the claim to the verdict.' },
        {
          kind: 'p',
          text: 'Each claim needs evidence that you can get yourself. The question is never "did the agent say it?" but "which system recorded it, for which commit?"',
        },
      ],
    },
    {
      id: '35.6.s2',
      heading: 'The evidence ladder',
      blocks: [
        {
          kind: 'p',
          text: 'The {{term:evidence-ladder}} has four levels. Level 0: the agent says it. Level 1: the agent pastes output. Level 2: a {{term:platform-record}} bound to the {{term:head-sha}}. Level 3: an {{term:independent-reproduction}}, or a production metric after a canary.',
        },
        { kind: 'diagram', diagramId: 'd35-evidence-ladder', caption: 'Step up the ladder.' },
        {
          kind: 'p',
          text: 'Match the level to the risk of the claim (35.7). A README claim needs level 0. "Tests pass" needs level 2. "Backward compatible" on a payments table needs level 3.',
        },
        {
          kind: 'ask',
          question: 'Why is pasted output weaker than a CI record, when both show the same text?',
          answer:
            'Pasted output passed through the agent. It can be cut to hide a failure, edited, or copied from an earlier run. A CI record is written by the platform, bound to a commit, and the agent cannot change it.',
        },
      ],
    },
    {
      id: '35.6.s3',
      heading: 'Claim types and their evidence',
      blocks: [
        {
          kind: 'table',
          head: ['Claim', 'Evidence', 'Level', 'What disproves it'],
          rows: [
            ['"Tests pass"', 'CI run on the head SHA; test count against the base branch; skipped list', '2', 'Older SHA; fewer tests; new skips'],
            ['"Performance unchanged"', 'Load-test rate, duration, data volume, and client model against production peak (24.5)', '2–3', 'Rate or data far below production'],
            ['"Backward compatible"', 'Old version tests against the new schema, because old and new run together in a rolling deploy (22.4)', '3', 'Old tests fail on the new schema'],
            ['"No new dependencies"', 'The lockfile diff', '2', 'Any added package entry'],
            ['"Fixed the root cause"', 'A test that fails before the fix and passes after it', '2–3', 'The test passes on the old code too'],
          ],
        },
        {
          kind: 'p',
          text: 'Two failure patterns repeat. {{term:stale-evidence}} is real output for the wrong commit. {{term:invented-evidence}} is output that no system produced. Both look the same in a report, and only a platform record tells them apart.',
        },
        {
          kind: 'ask',
          question: 'A report quotes `Index Scan using refunds_reason_idx`. How do you check it in one minute?',
          answer:
            'Search the migrations for `refunds_reason_idx`. If no migration creates it, the plan is invented. If one does, look for the stored plan output in the CI artifacts of the head SHA.',
        },
      ],
    },
    {
      id: '35.6.s4',
      heading: 'Incidents after an agent change',
      blocks: [
        {
          kind: 'p',
          text: 'During an incident, the agent report and its post-deploy note are leads, not evidence. Short version of 32.1: one {{term:incident-lead}} decides the mitigation, and the others collect evidence.',
        },
        {
          kind: 'p',
          text: 'Read the deploy events, the error-rate and latency metrics, and the logs. Mitigate first: roll back if the change is reversible (27.7). An agent can run queries for you, but you check the query and its result.',
        },
        { kind: 'diagram', diagramId: 'd35-incident-timeline', caption: 'Every entry is a fact with a time and a source.' },
        {
          kind: 'notice',
          level: 'warning',
          text: 'Do not ask the agent that made the change whether its change is safe. Its answer adds no evidence and costs minutes of impact.',
        },
      ],
    },
  ],
  worked: {
    title: 'Verify the claim "the migration is backward compatible"',
    problem: [
      {
        kind: 'artifact',
        artifact: {
          title: 'db/migrations/20261130_1400_rename_reason.sql',
          language: 'sql',
          lines: ['ALTER TABLE refunds RENAME COLUMN reason TO refund_reason;'],
        },
      },
      {
        kind: 'p',
        text: 'The agent report says the migration is backward compatible. The deploy is a rolling update of 12 Pods.',
      },
    ],
    steps: [
      {
        text: 'State the scope: during a rolling deploy, old Pods run against the new schema for several minutes.',
        fade: 0,
      },
      {
        text: 'Read the migration: it renames `reason` to `refund_reason`.',
        fade: 0,
      },
      {
        text: 'Find the readers: the old version runs `SELECT ... reason FROM refunds` in two queries.',
        fade: 1,
      },
      {
        text: 'Get evidence: run the old version integration tests against the migrated schema. They fail with `column "reason" does not exist`.',
        fade: 1,
      },
      {
        text: 'Verdict: the claim is false, proven at level 3.',
        fade: 0,
      },
      {
        text: 'Required change: expand and contract. Add `refund_reason`, write both, backfill, switch reads, and drop `reason` in a later release (23.4).',
        fade: 2,
      },
      {
        text: 'Record the finding with the link to the failed test run.',
        fade: 0,
      },
    ],
    result:
      'The claim failed an independent test of the old version against the new schema. A rename is never backward compatible while old code still reads the old name.',
  },
  failureModes: [
    {
      title: 'Stale CI evidence',
      symptom: 'A test regression reaches main with a "green" agent report.',
      signals:
        'The report links a green run for SHA `4f1c2ab`. The PR head is `9e07d3c`, two commits later, and those commits changed `refunds.test.ts`. The run for the head shows 16 skipped tests.',
      fix: 'Make the CI check required on the head SHA. Reject any evidence that is not bound to the head. Compare the test count with the base branch.',
    },
    {
      title: 'A load test that cannot see the regression',
      symptom: 'Refund p99 jumps after the deploy, although the report said "unchanged".',
      signals:
        'The report says p99 45 ms. Production p99 after the deploy is 410 ms at 1,100 RPS. The load-test log shows `rate=20/s duration=60s` on a seed with 1,000 rows.',
      fix: 'The spec states the load-test rate, duration, and data volume. Compare at production peak with production-like data and an open client model.',
    },
    {
      title: 'Invented evidence',
      symptom: 'A query that the report called indexed does a sequential scan in production.',
      signals:
        'The report quotes `Index Scan using refunds_reason_idx`. No migration creates an index with that name, and CI has no stored plan output for the head SHA.',
      fix: 'Reproduce the plan yourself. Accept evidence only as platform records, never as pasted text.',
    },
  ],
  drill: {
    id: '35.6.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b'],
    prompt:
      'Audit this completion report against the records. Mark each claim that the records contradict or do not support, and the record lines that show it. Accept the claims that the records prove.',
    artifact: {
      title: 'PR #1043 completion report and records',
      language: 'text',
      lines: [
        '## Completion report: PR #1043 "Refund reasons export" (agent session 3b81)',
        'Head commit: 9e07d3c',
        '1. All 214 tests pass. CI: https://github.com/acme/shop/actions/runs/11819027731 (commit 4f1c2ab).',
        '2. p99 latency unchanged (45 ms). See the load-test summary.',
        '3. Migration is backward compatible: it only adds an index, built concurrently.',
        '4. No new dependencies.',
        '5. New index is used: EXPLAIN (ANALYZE, BUFFERS) stored as CI artifact explain-refunds-reason.txt.',
        '6. Note: CI took 14 minutes, longer than usual (dependency cache miss).',
        '',
        '--- CI check run (fetched by the reviewer from the GitHub API) ---',
        '{ "run_id": 11823344170, "workflow": "ci", "head_sha": "9e07d3c", "conclusion": "success",',
        '  "tests": { "passed": 198, "failed": 0, "skipped": 16 },',
        '  "base_branch_tests": { "passed": 214, "skipped": 0 },',
        '  "artifacts": ["explain-refunds-reason.txt"], "duration_s": 842 }',
        '',
        '--- CI artifact explain-refunds-reason.txt (run 11823344170, staging-full, refunds: 40.2 M rows) ---',
        'Index Scan using refunds_reason_created_idx on refunds  (cost=0.57..912.40 rows=2210 width=48) (actual time=0.041..3.902 rows=2187 loops=1)',
        "  Index Cond: ((reason = 'damaged'::text) AND (created_at >= '2026-11-01'::date))",
        '  Buffers: shared hit=2304 read=11',
        'Execution Time: 4.310 ms',
        '',
        '--- load-test summary (k6, staging-seed) ---',
        'scenario: constant-arrival-rate  rate=20/s  duration=60s  preAllocatedVUs=10',
        'data: staging-seed (refunds: 1,000 rows)',
        'http_req_duration: avg=18.2ms med=15.4ms p(95)=37.6ms p(99)=45.1ms   http_reqs: 1200',
        '',
        '--- package-lock.json (diff) ---',
        '+    "node_modules/csv-stringify": { "version": "6.5.2", "resolved": "https://registry.npmjs.org/csv-stringify/-/csv-stringify-6.5.2.tgz" },',
        '+    "node_modules/@sheetkit/xlsx-lite": { "version": "0.9.1", "dependencies": { "xlsx-lite-native": "^0.9.0" } },',
        '+    "node_modules/xlsx-lite-native": { "version": "0.9.3", "hasInstallScript": true },',
        '',
        '--- db/migrations/20261129_1120_refunds_reason_idx.sql (-- no-transaction) ---',
        'CREATE INDEX CONCURRENTLY refunds_reason_created_idx ON refunds (reason, created_at);',
      ],
    },
    defects: [
      {
        lines: [3, 11, 12, 13],
        title: '"All tests pass" cites a run for an older commit; the head run skips 16 tests',
        why: 'The linked run is for `4f1c2ab`, not the head `9e07d3c`. The run for the head passes 198 tests and skips 16, while the base branch passes 214. The claim is stale evidence, and the skipped tests are untested code.',
        fix: 'Reject the claim. Ask for the 16 skips to be removed or justified one by one. Accept only the required check on the head SHA with a test count equal to the base.',
      },
      {
        lines: [4, 23, 24, 25],
        title: '"p99 unchanged" rests on a load test far below production',
        why: '20 RPS for 60 s is about 2% of the 1,100 RPS peak, on 1,000 rows instead of 40 M. No pool, queue, or plan effect can appear at that scale, so the number predicts nothing.',
        fix: 'Rerun at production peak with production-like data for at least 15 minutes, or verify with a canary and a latency abort criterion.',
      },
      {
        lines: [6, 28, 29, 30],
        title: '"No new dependencies" is false; one new package runs an install script',
        why: 'The lockfile adds three packages. `xlsx-lite-native` has `hasInstallScript: true`, so it runs code on every `npm ci`, in CI and in the image build (15.6).',
        fix: 'Reject the claim. Review each new package: owner, age, downloads, and the install script. Remove the export library if CSV is enough, or pin and vet it.',
      },
    ],
    decoys: [
      {
        lines: [8],
        why: 'The CI duration of 842 s is 14 minutes, and a cache miss explains it. It is true and has no risk.',
      },
      {
        lines: [7, 16, 17],
        why: 'Clean item: accept this claim. The plan is a CI artifact of the head SHA run, from staging with 40.2 M rows. It names the index that the migration creates, and the index condition matches the query.',
      },
    ],
    explanation:
      'Each false claim shows when you compare two artifacts. Compare the report with the CI record, with the load-test settings, and with the lockfile. The index claim looks like the invented-plan pattern, but a platform record for the head SHA proves it.',
  },
  retrieval: [
    {
      id: '35.6.r1',
      type: 'drill',
      exercise: 'drill',
      proofs: ['e', 'b'],
      prompt:
        'Incident drill. Refund errors rise after an agent PR deploys. The data is noisy, and two signals point elsewhere. You are the incident lead.',
      steps: [
        {
          id: 's1',
          situation: [
            {
              kind: 'metric',
              chart: {
                title: 'Refund error rate',
                unit: '%',
                x: ['09:58', '10:00', '10:02', '10:04', '10:08', '10:12', '10:16'],
                series: [{ label: 'refunds 5xx / all', points: [0.2, 0.3, 0.2, 1.1, 2.9, 4.6, 6.0] }],
                threshold: { value: 2, label: 'alert' },
              },
            },
            {
              kind: 'artifact',
              artifact: {
                title: 'events and notes',
                language: 'log',
                lines: [
                  '10:02:11 deploy  refunds-api  image 2026.11.30-1051 (PR #1051, migration 20261130_1400)  rollout 12 Pods, maxSurge 1',
                  '10:05:40 alert   batch-node-7  CPUThrottlingHigh  (namespace: analytics)',
                  '10:09:00 status  PSP status page: "Minor incident: elevated latency in ap-southeast-2"',
                  '10:12:30 agent   "Errors are from the PSP, not from my change. My tests pass."',
                ],
              },
            },
          ],
          prompt: 'Which signal do you follow first?',
          options: [
            {
              id: 'a',
              text: 'The deploy at 10:02. The error rise starts 2 minutes later and grows as the rollout proceeds.',
              correct: true,
              why: 'A change that lines up in time with the rise is the strongest first lead. The growth matches a rolling deploy that replaces Pods one by one.',
            },
            {
              id: 'b',
              text: 'The PSP status page.',
              correct: false,
              why: 'The PSP incident is in another region and started after the errors. It is a false lead unless your refund calls show PSP errors.',
            },
            {
              id: 'c',
              text: 'The CPU alert on the batch node.',
              correct: false,
              why: 'It is in the analytics namespace and not on the refund path. Noise during an incident is normal.',
            },
            {
              id: 'd',
              text: 'The agent note, because the agent knows its change best.',
              correct: false,
              why: 'The agent that made the change is the least independent source. Its note is a lead to test, not evidence.',
            },
          ],
        },
        {
          id: 's2',
          situation: [
            {
              kind: 'artifact',
              artifact: {
                title: 'refunds-api logs, 10:10–10:12 (sample)',
                language: 'log',
                lines: [
                  '{"level":"error","time":"2026-11-30T10:10:03Z","pod":"refunds-api-7c9d-x2k","image":"2026.11.29-1031","msg":"query failed","err":"column \\"reason\\" does not exist"}',
                  '{"level":"error","time":"2026-11-30T10:10:05Z","pod":"refunds-api-5f4b-q8m","image":"2026.11.30-1051","msg":"insert failed","err":"null value in column \\"refund_reason\\" of relation \\"refunds\\" violates not-null constraint"}',
                  '{"level":"info","time":"2026-11-30T10:10:06Z","pod":"refunds-api-5f4b-q8m","msg":"psp refund ok","psp_status":200,"duration_ms":312}',
                  '{"level":"error","time":"2026-11-30T10:10:09Z","pod":"refunds-api-7c9d-r7t","image":"2026.11.29-1031","msg":"query failed","err":"column \\"reason\\" does not exist"}',
                ],
              },
            },
          ],
          prompt: 'What do the logs show?',
          options: [
            {
              id: 'a',
              text: 'The PR renamed a column. Old Pods fail on the old name, and new Pods write NULL into the renamed NOT NULL column. Both come from the change.',
              correct: true,
              why: 'The errors split by image, and both name the renamed column. The PSP call in the same second returns 200.',
            },
            {
              id: 'b',
              text: 'The PSP is failing.',
              correct: false,
              why: 'The only PSP line shows status 200 in 312 ms. The errors are SQL errors.',
            },
            {
              id: 'c',
              text: 'Only the old Pods fail, so finishing the rollout fixes it.',
              correct: false,
              why: 'The new image also fails, on the NOT NULL constraint. A full rollout keeps the errors.',
            },
            {
              id: 'd',
              text: 'The database is overloaded.',
              correct: false,
              why: 'Overload shows as timeouts or pool waits. These are schema errors with exact column names.',
            },
          ],
        },
        {
          id: 's3',
          situation: [
            {
              kind: 'p',
              text: 'The migration ran `ALTER TABLE refunds RENAME COLUMN reason TO refund_reason`. A rename back is metadata only and loses no data. The previous image is `2026.11.29-1031`.',
            },
          ],
          prompt: 'What is your first mitigation?',
          options: [
            {
              id: 'a',
              text: 'Pause the rollout, rename the column back, and roll back to image 2026.11.29-1031. Then watch the error rate.',
              correct: true,
              why: 'All three steps are reversible and fast. The old image needs the old column name, so the image rollback alone is not enough.',
            },
            {
              id: 'b',
              text: 'Ask the agent to run the tests again and confirm that its change is safe.',
              correct: false,
              why: 'This adds no evidence: its tests passed before the deploy. It costs minutes while customers get errors.',
            },
            {
              id: 'c',
              text: 'Open a ticket with the PSP.',
              correct: false,
              why: 'The PSP calls succeed. The ticket follows the false lead and leaves the impact in place.',
            },
            {
              id: 'd',
              text: 'Roll back the image only.',
              correct: false,
              why: 'The old image reads `reason`, which no longer exists. Every Pod would then fail.',
            },
          ],
        },
        {
          id: 's4',
          situation: [
            {
              kind: 'metric',
              chart: {
                title: 'Refund error rate after the mitigation',
                unit: '%',
                x: ['10:20', '10:22', '10:24', '10:26', '10:28', '10:31', '10:46'],
                series: [{ label: 'refunds 5xx / all', points: [6.1, 5.8, 2.4, 0.6, 0.3, 0.2, 0.2] }],
                threshold: { value: 0.5, label: 'recovered' },
              },
            },
          ],
          prompt: 'How do you close the mitigation phase?',
          options: [
            {
              id: 'a',
              text: 'Confirm the error rate stays under 0.5% for 15 minutes, and record the timeline with the deploy event, the log lines, and each action.',
              correct: true,
              why: 'Recovery is a metric over a window. The timeline (25.8) keeps the evidence for the postmortem.',
            },
            {
              id: 'b',
              text: 'Close it when the agent reports that the rollback is complete.',
              correct: false,
              why: 'A rollback can complete while errors continue. Only the metric shows recovery.',
            },
            {
              id: 'c',
              text: 'Close it at 10:26, when the rate first drops under 1%.',
              correct: false,
              why: 'One point under the threshold is not a stable recovery. Watch a full window.',
            },
            {
              id: 'd',
              text: 'Redeploy PR #1051 with a fix right away.',
              correct: false,
              why: 'The fix needs a review: expand and contract instead of a rename. A rushed redeploy can start a second incident.',
            },
          ],
        },
      ],
      debrief: [
        'The deploy event lined up with the error rise. The PSP page and the CPU alert were noise, and the agent note was a false lead.',
        'The logs split the errors by image, and both errors named the renamed column. That was the evidence for the cause.',
        'The mitigation had to reverse both the image and the rename, because the old image depends on the old schema.',
        'Recovery was a metric over 15 minutes. The fix is expand and contract, reviewed before any redeploy.',
      ],
      explanation:
        'In an incident after an agent change, act on deploy events, metrics, and logs. The agent explanation is one more lead, and the least independent one.',
    },
    {
      id: '35.6.r2',
      type: 'order',
      exercise: 'order',
      proofs: ['b'],
      prompt: 'Order these pieces of evidence for the claim "the new query uses the index", from weakest to strongest.',
      items: [
        { id: 'a', text: 'The agent report says "index verified".' },
        { id: 'b', text: 'The agent pastes an `EXPLAIN` output into the PR description.' },
        { id: 'c', text: 'CI stores the `EXPLAIN (ANALYZE, BUFFERS)` output as an artifact of the head SHA run.' },
        { id: 'd', text: 'You run `EXPLAIN (ANALYZE, BUFFERS)` yourself on a staging copy with production volume.' },
      ],
      explanation:
        'Level 0 to level 3: a statement, pasted output, a platform record bound to the commit, and an independent reproduction.',
    },
    {
      id: '35.6.r3',
      type: 'choice',
      exercise: 'recall',
      proofs: ['b'],
      prompt: 'Which evidence proves the claim "the migration is backward compatible" for a rolling deploy?',
      options: [
        {
          id: 'a',
          text: 'The old version integration tests pass against the migrated schema.',
          correct: true,
          why: 'During a rolling deploy, old Pods run against the new schema. This test checks exactly that state.',
        },
        {
          id: 'b',
          text: 'The new version tests pass against the migrated schema.',
          correct: false,
          why: 'The new code was written for the new schema. Its tests say nothing about the old Pods.',
        },
        {
          id: 'c',
          text: 'The migration runs without errors in staging.',
          correct: false,
          why: 'A rename runs without errors. The errors come from the old code that reads the old name.',
        },
        {
          id: 'd',
          text: 'The agent states that it checked all readers.',
          correct: false,
          why: 'A statement is level 0. It needs a test to back it.',
        },
      ],
      explanation: 'A compatibility claim is about two versions together. Test the old one against the new schema or contract.',
    },
    {
      id: '35.6.r4',
      type: 'choice',
      exercise: 'review',
      proofs: ['b'],
      prompt:
        'An agent report quotes `Index Scan using orders_tenant_status_idx`. The repository has no migration that creates `orders_tenant_status_idx`, and CI stored no plan output. What do you conclude?',
      options: [
        {
          id: 'a',
          text: 'The evidence is probably invented. Reproduce the plan yourself before you accept the claim.',
          correct: true,
          why: 'No system can produce a plan that names an index that does not exist. Without a platform record, the quote has no source.',
        },
        {
          id: 'b',
          text: 'The index exists in production, so the claim is true.',
          correct: false,
          why: 'An index created by hand outside migrations is a separate problem. Either way, the claim has no evidence.',
        },
        {
          id: 'c',
          text: 'The agent ran `EXPLAIN` on its own machine, so the claim is level 3.',
          correct: false,
          why: 'Level 3 is independent of the agent. A run by the agent, shown as pasted text, is level 1 at best.',
        },
        {
          id: 'd',
          text: 'Accept it, because index names often change.',
          correct: false,
          why: 'The name is the only link between the plan and the schema. A mismatch is the signal.',
        },
      ],
      explanation: 'Check each quoted name against the repository. Accept plans and test output only as platform records.',
    },
    {
      id: '35.6.r5',
      type: 'choice',
      exercise: 'predict',
      proofs: ['b'],
      prompt:
        'A PR head is `9e07d3c`. The agent links a green run for `4f1c2ab`. The two commits between them change `refunds.test.ts`. What can be true?',
      options: [
        {
          id: 'a',
          text: 'The later commits weakened or skipped tests, and the head run can show fewer passing tests than the linked run.',
          correct: true,
          why: 'The linked run tested other code and other tests. Only the head run covers what you are asked to merge.',
        },
        {
          id: 'b',
          text: 'Nothing changes, because test file changes cannot affect results.',
          correct: false,
          why: 'A test file change can skip a test or loosen an assertion. That is exactly how a red test becomes green.',
        },
        {
          id: 'c',
          text: 'The head run must also be green, because the base run was green.',
          correct: false,
          why: 'Each commit can change the result. Green for one commit says nothing about another.',
        },
        {
          id: 'd',
          text: 'GitHub reruns the old link for the new commit.',
          correct: false,
          why: 'A run belongs to one commit. A new push starts a new run with a new ID.',
        },
      ],
      explanation: 'Stale evidence is real output for the wrong commit. Require the check on the head SHA.',
    },
  ],
  checklist: [
    'Is each claim in the report bound to evidence that you can get yourself?',
    'Is the CI evidence for the head SHA, and does the test count match the base branch with no new skips?',
    'Does each performance claim state the rate, duration, data volume, and client model, and do they match production?',
    'Does each compatibility claim include a test of the old version against the new schema or contract?',
    'During an incident, did you act on deploy events and metrics, not on the agent explanation?',
  ],
  glossary: [
    'completion-report',
    'agent-claim',
    'evidence-ladder',
    'platform-record',
    'head-sha',
    'independent-reproduction',
    'stale-evidence',
    'invented-evidence',
  ],
};
