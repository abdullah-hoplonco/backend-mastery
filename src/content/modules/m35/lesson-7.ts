import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'verification-strategy',
    term: 'Verification strategy',
    definition:
      'A plan that assigns a verification method to each class of agent change by its risk. The methods are full review, sampled review, tests, canary, and shadow traffic. The plan checks its total cost against capacity.',
  },
  {
    id: 'reversibility',
    term: 'Reversibility',
    definition:
      'A risk factor: can the effect of a change be undone? A code deploy rolls back. A data change, a sent email, or a money transfer does not.',
  },
  {
    id: 'detectability',
    term: 'Detectability',
    definition:
      'A risk factor: does a test or a production metric show a defect of this change within minutes? A wrong rounding or a wide permission often shows nowhere.',
  },
  {
    id: 'change-novelty',
    term: 'Novelty (change)',
    definition:
      'A risk factor: is the change a new pattern, in a new area, or from an agent with no track record in this code? Novel changes have no history of defect rates.',
  },
  {
    id: 'full-review',
    term: 'Full review',
    definition:
      'A human reads every line of a change against the checklists. It finds design, security, and logic defects. A planning number is about 1 hour per 400 changed lines.',
  },
  {
    id: 'sampled-review',
    term: 'Sampled review',
    definition:
      'A full review of a random share of the PRs in a low-risk class, such as 10%. It measures the defect rate of the class, and an escalation threshold acts on that rate.',
  },
  {
    id: 'escalation-threshold',
    term: 'Escalation threshold',
    definition:
      'The defect rate in sampled reviews above which a change class moves to full review. Example: above 10% defects in the last 20 samples.',
  },
  {
    id: 'review-capacity',
    term: 'Review capacity',
    definition:
      'The hours per week that reviewers can really spend on careful review, after meetings, incidents, and their own work. A verification plan must fit inside it.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd35-risk-to-method',
    title: 'From risk factors to a method',
    cols: 2,
    rows: 6,
    nodes: [
      { id: 'q0', kind: 'note', label: 'Low on all four?', sub: 'mechanical', col: 0, row: 0 },
      { id: 'm0', kind: 'note', label: 'Tests + sample', sub: 'escalation rule', col: 1, row: 0 },
      { id: 'q1', kind: 'note', label: 'Reversible?', col: 0, row: 1 },
      { id: 'm1', kind: 'note', label: 'Full review', sub: '+ dry run, restore', col: 1, row: 1 },
      { id: 'q2', kind: 'note', label: 'Security or IAM?', col: 0, row: 2 },
      { id: 'm2', kind: 'note', label: 'Full review', sub: '+ policy check', col: 1, row: 2 },
      { id: 'q3', kind: 'note', label: 'Metric sees it?', col: 0, row: 3 },
      { id: 'm3', kind: 'note', label: 'Tests + canary', sub: 'abort criteria', col: 1, row: 3 },
      { id: 'q4', kind: 'note', label: 'Read-only path?', sub: 'exact output', col: 0, row: 4 },
      { id: 'm4', kind: 'note', label: 'Shadow traffic', sub: 'side effects off', col: 1, row: 4 },
      { id: 'm5', kind: 'note', label: 'Full review', sub: '+ tests', col: 0, row: 5 },
    ],
    edges: [
      { id: 'y0', from: 'q0', to: 'm0', kind: 'sync', label: 'yes' },
      { id: 'n0', from: 'q0', to: 'q1', kind: 'sync', label: 'no' },
      { id: 'n1', from: 'q1', to: 'm1', kind: 'sync', label: 'no' },
      { id: 'y1', from: 'q1', to: 'q2', kind: 'sync', label: 'yes' },
      { id: 'y2', from: 'q2', to: 'm2', kind: 'sync', label: 'yes' },
      { id: 'n2', from: 'q2', to: 'q3', kind: 'sync', label: 'no' },
      { id: 'y3', from: 'q3', to: 'm3', kind: 'sync', label: 'yes' },
      { id: 'n3', from: 'q3', to: 'q4', kind: 'sync', label: 'no' },
      { id: 'y4', from: 'q4', to: 'm4', kind: 'sync', label: 'yes' },
      { id: 'n4', from: 'q4', to: 'm5', kind: 'sync', label: 'no' },
    ],
    steps: [
      {
        caption: 'A README fix is low on all four factors. Tests and a sampled review are enough.',
        active: ['q0', 'm0', 'y0'],
        packet: 'y0',
      },
      {
        caption: 'A backfill that updates 30 M rows cannot roll back. A canary cannot undo it, so it gets a full review, a dry run on a copy, and a restore point.',
        active: ['q0', 'q1', 'm1', 'n0', 'n1'],
        packet: 'n1',
      },
      {
        caption: 'An IAM change rolls back, but no metric shows who can now act. It gets a full review and the policy check.',
        active: ['q1', 'q2', 'm2', 'y1', 'y2'],
        packet: 'y2',
      },
      {
        caption: 'A retry tuning change rolls back, and the error rate shows a mistake in minutes. Tests and a canary with an abort fit.',
        active: ['q2', 'q3', 'm3', 'n2', 'y3'],
        packet: 'y3',
      },
      {
        caption: 'A rewrite of a read path has an exact expected output and no metric for wrong results. Shadow traffic compares every response.',
        active: ['q3', 'q4', 'm4', 'n3', 'y4'],
        packet: 'y4',
      },
    ],
  },
  {
    id: 'd35-review-capacity',
    title: 'A weekly plan against capacity',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'h', kind: 'note', label: 'High: 8 x 60 min', sub: '8.0 h', col: 0, row: 0 },
      { id: 'm', kind: 'note', label: 'Med: 22 x 15 min', sub: '5.5 h', col: 0, row: 1 },
      { id: 'l', kind: 'note', label: 'Low: 25 x 20%', sub: 'x 30 min = 2.5 h', col: 0, row: 2 },
      { id: 't', kind: 'note', label: 'Total', sub: '16 h per week', col: 1, row: 1 },
      { id: 'c', kind: 'note', label: 'Capacity', sub: '16 h per week', col: 2, row: 1 },
    ],
    edges: [
      { id: 'e1', from: 'h', to: 't', kind: 'sync' },
      { id: 'e2', from: 'm', to: 't', kind: 'sync' },
      { id: 'e3', from: 'l', to: 't', kind: 'sync' },
      { id: 'e4', from: 't', to: 'c', kind: 'link', label: 'must fit' },
    ],
    steps: [
      {
        caption: 'Each class costs count × minutes. Sampled classes multiply by the sample share.',
        active: ['h', 'm', 'l'],
      },
      {
        caption: 'Add the classes: 8 + 5.5 + 2.5 = 16 hours per week.',
        active: ['h', 'm', 'l', 't', 'e1', 'e2', 'e3'],
        packet: 'e2',
      },
      {
        caption: 'Compare with the hours that reviewers really have. A plan above capacity turns into skims, which is the same as no review.',
        active: ['t', 'c', 'e4'],
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '35.7',
  title: 'Verification strategy by risk',
  minutes: 24,
  objectives: [
    'Assign full review, sampled review, tests, canary, or shadow traffic to ten agent changes by risk, and justify each cost.',
    'Score a change on four risk factors: blast radius, reversibility, detectability, and novelty.',
    'Estimate the review hours that a verification plan needs per week, and find the plan that exceeds team capacity.',
  ],
  pretest: [
    {
      id: '35.7.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'An agent change converts stored amounts from dollars to cents in a write path. It goes out as a 5% canary with an abort on the error rate. A rounding bug exists. What happens?',
      options: [
        {
          id: 'a',
          text: 'The error rate stays flat, so the canary does not abort. Rows convert with wrong values, and a rollback of the code does not restore them.',
          correct: true,
          why: 'A wrong value is not an error, so the abort metric cannot see it. The data change is irreversible, so the canary only limits how many rows break.',
        },
        {
          id: 'b',
          text: 'The canary aborts at once and nothing is lost.',
          correct: false,
          why: 'Nothing raises an error. And even an abort leaves the rows that already changed.',
        },
        {
          id: 'c',
          text: 'The rollback converts the rows back.',
          correct: false,
          why: 'A rollback replaces code, not data. The old code reads the new values as dollars.',
        },
        {
          id: 'd',
          text: 'Only 5% of users see a problem, so the risk is small.',
          correct: false,
          why: 'Every changed row stays wrong, and the canary keeps running because no metric moves.',
        },
      ],
      explanation:
        'A canary works for reversible changes with a metric that sees the defect. For irreversible changes, it is not a safety net.',
    },
    {
      id: '35.7.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A team gets 55 agent PRs per week. The rule is a full review for every PR, at 50 minutes each. The reviewers have 16 hours per week for review. What happens in practice?',
      options: [
        {
          id: 'a',
          text: 'The rule needs about 46 hours. Reviews become skims, and high-risk PRs get the same 3 minutes as README fixes.',
          correct: true,
          why: '55 × 50 min is about 46 hours, almost three times the capacity. People keep the rule on paper and cut the time per review.',
        },
        {
          id: 'b',
          text: 'The team reviews every PR fully, and PRs wait longer to merge.',
          correct: false,
          why: 'Queues grow without limit at 3 times capacity. Teams do not accept that; they skim.',
        },
        {
          id: 'c',
          text: 'Defect rates fall, because every PR is reviewed.',
          correct: false,
          why: 'Approval is not review. A 3-minute approval of an IAM change finds nothing.',
        },
        {
          id: 'd',
          text: 'Nothing changes, because agents produce correct code.',
          correct: false,
          why: 'The reason for review is that agent output has defects that pass a quick read.',
        },
      ],
      explanation: 'A verification plan that does not fit capacity is not a plan. Spend full reviews on the changes that need them.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'A team of 4 leads directs 6 agents, and they get 55 agent PRs per week. The rule is "every PR gets a full review". A full review takes 50 minutes on average, so the rule needs about 46 review hours per week. The reviewers have 16.',
    },
    {
      kind: 'p',
      text: 'Reviews become skims. Two defects reach production in one month: an IAM change and a rounding change in payments. Both had approvals that took less than 3 minutes.',
    },
  ],
  segments: [
    {
      id: '35.7.s1',
      heading: 'Four risk factors',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:verification-strategy}} starts with a risk score per change. Use four factors: {{term:blast-radius}}, {{term:reversibility}}, {{term:detectability}}, and {{term:change-novelty|novelty}}.',
        },
        {
          kind: 'table',
          head: ['Factor', 'Low', 'High'],
          rows: [
            ['Blast radius', 'One internal tool, one tenant', 'All tenants, all records, money'],
            ['Reversibility', 'Code deploy; rolls back in minutes', 'Data change, sent email, money transfer, deleted resource'],
            ['Detectability', 'A test or an error metric shows it in minutes', 'Wrong values, wider access: nothing alerts'],
            ['Novelty', 'Known pattern, agent with a clean record here', 'New area, new pattern, no history'],
          ],
        },
        {
          kind: 'ask',
          question: 'An IAM change rolls back with one revert. Why is it still high risk?',
          answer:
            'Its detectability is low. No error rate rises when a role can do too much. The harm happens when somebody uses the access, and you see it only in an audit or after an incident.',
        },
      ],
    },
    {
      id: '35.7.s2',
      heading: 'Five methods, what each catches, and what each costs',
      blocks: [
        {
          kind: 'table',
          head: ['Method', 'Catches', 'Misses', 'Cost'],
          rows: [
            ['Full review', 'Design, security, logic', 'Production-only behavior', 'About 1 h per 400 changed lines'],
            ['Sampled review', 'The defect rate of a class', 'Defects in the PRs not sampled', 'Share × full review time'],
            ['Tests', 'Known behavior, regressions', 'Unknown cases, wrong specs', 'Cheap per run; costly to write'],
            ['Canary (27.4)', 'Production-only failures that a metric sees', 'Wrong values with no metric; irreversible effects', 'Some users exposed; needs abort criteria'],
            ['Shadow traffic (34.3)', 'Wrong output on real requests', 'Write paths, unless all side effects are off', 'Extra load; a comparator'],
          ],
        },
        {
          kind: 'p',
          text: 'A {{term:full-review}} reads every line. A {{term:sampled-review}} fully reviews a random share of a low-risk class and measures its defect rate. Short version of 34.3: {{term:shadow-traffic}} sends a copy of real requests to the new version, compares the results, and discards the new responses.',
        },
      ],
    },
    {
      id: '35.7.s3',
      heading: 'Match the method to the risk',
      blocks: [
        {
          kind: 'p',
          text: 'Irreversible and security changes get a full review and tests, because a {{term:canary-deploy|canary}} cannot undo them. Reversible changes with good detection get tests and a canary with abort criteria. A rewrite of a read path with an exact expected output gets shadow traffic. Mechanical low-risk changes get tests and a sampled review.',
        },
        { kind: 'diagram', diagramId: 'd35-risk-to-method', caption: 'Step through five changes and the method each one gets.' },
        {
          kind: 'notice',
          level: 'warning',
          text: 'Shadow traffic on a write path repeats every side effect: PSP calls, emails, and queue messages. Shadow only read paths, or stub every side effect at the boundary and test the stub.',
        },
      ],
    },
    {
      id: '35.7.s4',
      heading: 'Capacity and escalation',
      blocks: [
        {
          kind: 'p',
          text: 'Add up the plan in hours, and compare it with the {{term:review-capacity}} that reviewers really have. Use the 05.8 method: count per class × minutes per review, then sum.',
        },
        { kind: 'diagram', diagramId: 'd35-review-capacity', caption: 'A plan that fits exactly. Step through the sum.' },
        {
          kind: 'p',
          text: 'A sample needs an {{term:escalation-threshold}}. When the sample finds defects above a set rate, the whole class moves to full review until the rate falls.',
        },
        {
          kind: 'ask',
          question: 'Why is a 10% sample with no escalation rule close to no review?',
          answer:
            'The sample measures the defect rate, but nothing acts on the result. A class with 40% defects stays at 10% sampling, and 90% of its defects merge unread.',
        },
      ],
    },
  ],
  worked: {
    title: 'Place five changes and check the plan against capacity',
    problem: [
      {
        kind: 'p',
        text: 'Five agent changes arrive this week, and the team has 16 review hours. Assign a method to each, then check the whole weekly plan.',
      },
    ],
    steps: [
      {
        text: 'A README update: low on all factors. Sampled review at 10%.',
        fade: 0,
      },
      {
        text: 'An IAM policy change: high blast radius, low detectability. Full review and the policy check (35.8).',
        fade: 0,
      },
      {
        text: 'A new read endpoint that replaces a slow SQL query: shadow traffic for 24 hours, and compare every response.',
        fade: 1,
      },
      {
        text: 'A retry tuning change in a client: reversible, and the error rate shows a mistake. Tests and a canary with an abort on the error rate.',
        fade: 1,
      },
      {
        text: 'A backfill that updates 30 M rows: irreversible. Full review, a dry run on a copy, and checkpoints (23.5).',
        fade: 0,
      },
      {
        text: 'Estimate the week: 8 high-risk PRs × 60 min = 8 h; 22 medium × 15 min = 5.5 h; 25 low × 20% × 30 min = 2.5 h. Total 16 h against 16 h of capacity.',
        fade: 2,
      },
      {
        text: 'Decision note for the read endpoint: shadow, not canary. Exact comparison is possible, and no user sees a wrong result while it runs.',
        fade: 0,
      },
    ],
    result:
      'Full reviews go to the backfill and the IAM change. The plan fits capacity with no margin, so any new high-risk class needs a cut elsewhere or more reviewers.',
  },
  failureModes: [
    {
      title: 'A canary on an irreversible change',
      symptom: 'Stored amounts are wrong for 18,000 orders after an aborted canary.',
      signals:
        'A 5% canary runs a write path that converts stored amounts. The abort triggers at 10 minutes on a latency spike. 18,000 rows already changed, and the rollback does not restore them.',
      fix: 'Do not use a canary as the main check for an irreversible change. Use a full review, a dry run on a copy, and a restore point.',
    },
    {
      title: 'Shadow traffic with side effects',
      symptom: 'Customers get two refund emails, and the PSP shows duplicate refund calls.',
      signals:
        'PSP logs show refund calls from the shadow deployment `refunds-v2-shadow`. The notifier ignores the `x-shadow: true` header, and its logs show sends with that header.',
      fix: 'Shadow only read paths, or stub every side effect at the boundary and test the stub before the shadow starts.',
    },
    {
      title: 'A sample that never escalates',
      symptom: 'A malicious dependency reaches production through a sampled class.',
      signals:
        'The sampled reviews found defects in 4 of 10 dependency PRs (40%). The class stays at "sample 10%" for two months.',
      fix: 'Put an escalation threshold in the plan, such as "above 10% defects in the last 20 samples → full review".',
    },
  ],
  drill: {
    id: '35.7.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'c'],
    prompt:
      'An agent wrote this verification plan for the next sprint. Mark the rows and lines that assign the wrong method or state a wrong total.',
    artifact: {
      title: 'docs/verification-plan-sprint-48.md (agent output)',
      language: 'markdown',
      lines: [
        '# Verification plan, sprint 48 (coding agent)',
        'Capacity: 4 reviewers x 4 h = 16 review hours per week.',
        '',
        '| # | Change class                                  | PRs/wk | Method                                  | min/PR | min/wk |',
        '|---|-----------------------------------------------|--------|-----------------------------------------|--------|--------|',
        '| 1 | README and docs updates                       | 12     | tests + sampled review 10%              | 20     | 24     |',
        '| 2 | Patch dependency bumps (lockfile diff, CI green) | 10  | tests + sampled review 20%              | 15     | 30     |',
        '| 3 | KMS key policy change (payments key)          | 1      | tests + canary 5%                       | 10     | 10     |',
        '| 4 | New POST /refunds/v2 write endpoint           | 1      | shadow traffic 48 h, compare responses  | 30     | 30     |',
        '| 5 | Retry tuning in the PSP client                | 2      | tests + canary, abort on error rate     | 20     | 40     |',
        '| 6 | New GET /orders/search (replaces slow SQL)    | 1      | shadow 24 h, exact response compare     | 60     | 60     |',
        '| 7 | IAM changes for workers                       | 3      | full review + policy check              | 60     | 180    |',
        '| 8 | Backfills over 1 M rows                       | 2      | full review + dry run on a copy         | 90     | 180    |',
        '| 9 | Feature handlers behind flags                 | 14     | full review                             | 50     | 700    |',
        '| 10 | Terraform changes (non-IAM)                  | 8      | full review + plan policy               | 75     | 600    |',
        '',
        'Total: about 10 h per week. Fits the 16 h capacity with margin.',
        'Escalation: a sampled class with > 10% defects in the last 20 samples moves to full review.',
        'Shadow setup: mirror production requests at the gateway to the v2 Pods; responses discarded.',
      ],
    },
    defects: [
      {
        lines: [8],
        title: 'A KMS key policy change gets a canary instead of a full review',
        why: 'A key policy decides who can use and manage the payments key. A canary measures errors and latency, and a wider policy causes neither. The change has a high blast radius and low detectability, so no metric would show the defect.',
        fix: 'Full review of the key policy and the policy check on the plan (35.8), with a test that a denied principal stays denied.',
      },
      {
        lines: [9, 19],
        title: 'Shadow traffic on a write endpoint with no stub for its side effects',
        why: 'Line 19 mirrors real requests to the v2 Pods. `POST /refunds/v2` calls the PSP and sends emails, so every mirrored request makes a real refund and a real email. Discarding the response does not undo the side effect.',
        fix: 'Do not shadow the write path. Use a full review, failure-path tests, and a canary with abort criteria. Or stub the PSP and notifier at the boundary and test the stubs first.',
      },
      {
        lines: [17],
        title: 'The total is wrong: the rows add up to about 31 hours',
        why: 'The rows sum to 24 + 30 + 10 + 30 + 40 + 60 + 180 + 180 + 700 + 600 = 1,854 minutes, about 30.9 hours. That is almost twice the 16-hour capacity, so the plan turns into skims.',
        fix: 'Correct the total and cut to capacity. For example, give flagged feature handlers a focused 20-minute review on risk items, and sample the non-IAM Terraform at 50%.',
      },
    ],
    decoys: [
      {
        lines: [7],
        why: 'A patch-level dependency bump with a lockfile diff and green CI is low risk on all four factors. Tests plus a 20% sample with the escalation rule on line 18 is a valid choice.',
      },
    ],
    explanation:
      'Check each row for the factor that decides it: detectability for the key policy, side effects for the shadow. Then add the numbers yourself. An agent total is a claim like any other.',
  },
  retrieval: [
    {
      id: '35.7.r1',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c'],
      justify: true,
      prompt:
        'An agent rewrote the read path of `GET /orders/search` with a new query on a new index. The API and the response must stay exactly the same. Traffic is 400 RPS. Which verification method do you choose? Write the reason as a decision note.',
      options: [
        {
          id: 'a',
          text: 'Shadow traffic for 24 hours: mirror real requests to the new version and compare every response with the old one.',
          correct: true,
          why: 'The path is read-only and the expected output is exact, so a comparator finds every difference on real data. No user sees a wrong result while it runs. The cost is extra database load, so check the replica headroom.',
        },
        {
          id: 'b',
          text: 'A 5% canary with an abort on the error rate.',
          correct: false,
          why: 'A wrong search result is a 200 response. The error rate cannot see it, and 5% of users get wrong data.',
        },
        {
          id: 'c',
          text: 'A full review of the query and the index.',
          correct: false,
          why: 'A review finds logic errors, but not the edge cases of real data: nulls, collations, ties in ordering. It is useful, but not enough alone.',
        },
        {
          id: 'd',
          text: 'Unit tests with fixtures written by the agent.',
          correct: false,
          why: 'The fixtures carry the same assumptions as the new query. They miss exactly the data cases that differ.',
        },
      ],
      explanation:
        'Pick the cheapest method that can see the defect class. For an exact-output read path, that is shadow comparison. For a write path, it is not.',
    },
    {
      id: '35.7.r2',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d', 'c'],
      prompt:
        'A team gets 70 agent PRs per week. The plan gives 10 high-risk PRs a 70-minute full review and 25 medium PRs a 20-minute focused review. 35 low-risk PRs get a 20% sample at 30 minutes each. How many review hours per week does the plan need?',
      unit: 'hours',
      answer: 23.5,
      tolerance: { kind: 'ratio', factor: 2 },
      steps: [
        'High risk: 10 × 70 min = 700 min.',
        'Medium: 25 × 20 min = 500 min.',
        'Low: 35 × 20% = 7 sampled PRs; 7 × 30 min = 210 min.',
        'Total: 700 + 500 + 210 = 1,410 min = 23.5 hours.',
        'Against 16 hours of capacity, the plan is 47% over. Cut the medium reviews or add reviewer time.',
      ],
      explanation:
        'Count per class × minutes per review, with the sample share for sampled classes. Compare the sum with real capacity, not with the hours on paper.',
    },
    {
      id: '35.7.r3',
      type: 'match',
      exercise: 'label',
      proofs: ['c'],
      prompt: 'Match each fact about an agent change to the risk factor that it raises.',
      pairs: [
        { id: 'a', left: 'A defect can reach all 4,000 tenants.', right: 'Blast radius' },
        { id: 'b', left: 'The change sends emails, and a sent email cannot be recalled.', right: 'Reversibility' },
        { id: 'c', left: 'No metric or test shows a wrong rounding within a day.', right: 'Detectability' },
        { id: 'd', left: 'It is the first agent change in the ledger code.', right: 'Novelty' },
      ],
      explanation: 'Score each factor separately. One high factor can decide the method alone, as low detectability does for IAM.',
    },
    {
      id: '35.7.r4',
      type: 'choice',
      exercise: 'review',
      proofs: ['b'],
      prompt:
        'A plan sends a copy of production traffic for `POST /payouts` to a new version "in shadow mode; responses discarded". What is the defect?',
      options: [
        {
          id: 'a',
          text: 'Each mirrored request runs the payout side effects again, such as a bank transfer or an email, unless every side effect is stubbed.',
          correct: true,
          why: 'Discarding the response does not undo work that the handler already did. A write path in shadow repeats each side effect.',
        },
        {
          id: 'b',
          text: 'Shadow traffic doubles the latency for users.',
          correct: false,
          why: 'The mirror is asynchronous to the user response. Load rises, but users do not wait for the shadow.',
        },
        {
          id: 'c',
          text: 'Shadow traffic cannot compare responses of write endpoints.',
          correct: false,
          why: 'It can compare them. The problem is the side effects, not the comparison.',
        },
        {
          id: 'd',
          text: 'There is no defect if the shadow runs only for one hour.',
          correct: false,
          why: 'One hour of duplicate payouts is still a money loss.',
        },
      ],
      explanation: 'Shadow read paths. For write paths, stub each side effect at the boundary and test the stub, or use another method.',
    },
    {
      id: '35.7.r5',
      type: 'choice',
      exercise: 'recall',
      proofs: ['c'],
      prompt: 'Which sampled-review rule is complete?',
      options: [
        {
          id: 'a',
          text: '"Sample 10% of dependency PRs at random. If more than 10% of the last 20 samples have a defect, move the class to full review until the next 20 samples are clean."',
          correct: true,
          why: 'It has a random share, a window, a threshold, an action, and an exit condition.',
        },
        {
          id: 'b',
          text: '"Sample 10% of dependency PRs."',
          correct: false,
          why: 'Nothing acts on the result. A class with 40% defects stays at 10%.',
        },
        {
          id: 'c',
          text: '"Review the dependency PRs that look risky."',
          correct: false,
          why: 'This is not a random sample. The PRs that look safe are the ones that hide defects.',
        },
        {
          id: 'd',
          text: '"Sample 10%, and escalate when a reviewer feels it is needed."',
          correct: false,
          why: 'A feeling is not a threshold. Escalation then depends on who reviews, not on the defect rate.',
        },
      ],
      explanation: 'A sample is a measurement. The escalation threshold is the decision that uses it.',
    },
  ],
  checklist: [
    'Does each change class have a score for blast radius, reversibility, detectability, and novelty?',
    'Does every irreversible or security change get a full review, not only a canary?',
    'Does every shadow path have all side effects off, with a test of the stub?',
    'Does the plan total, recomputed by you, fit the real review hours?',
    'Does each sampled class have an escalation threshold with a window and an exit condition?',
  ],
  glossary: [
    'verification-strategy',
    'reversibility',
    'detectability',
    'change-novelty',
    'full-review',
    'sampled-review',
    'escalation-threshold',
    'review-capacity',
  ],
};
