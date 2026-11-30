import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'runbook',
    term: 'Runbook',
    definition:
      'A written procedure for one alert. It states the meaning, the impact, the first checks, the mitigations with their undo, the verify step, and the escalation rule.',
    aws: 'AWS Systems Manager Automation runbook (for automated steps)',
  },
  {
    id: 'runbook-first-check',
    term: 'First check',
    definition:
      'The first thing on-call looks at after a page. In most runbooks it is "what changed in the last 60 minutes": deploys, flag changes, and config changes.',
  },
  {
    id: 'expected-result',
    term: 'Expected result',
    definition:
      'The value that a check shows when that part of the system is healthy, for example "pool wait p99 < 50 ms". It lets on-call decide in seconds.',
  },
  {
    id: 'runbook-decision-tree',
    term: 'Decision tree (runbook)',
    definition: 'The part of a runbook that maps the check results to one mitigation, so that on-call does not invent the next step under stress.',
  },
  {
    id: 'undo-step',
    term: 'Undo step',
    definition: 'The exact action that reverses a mitigation, written next to it. A mitigation with no undo is a one-way door.',
  },
  {
    id: 'verify-step',
    term: 'Verify step',
    definition:
      'The check that proves a mitigation worked: a metric, a threshold, and a time, such as "error ratio under 0.5% for 10 minutes".',
  },
  {
    id: 'escalation-rule',
    term: 'Escalation rule',
    definition:
      'A rule that names a role, a measure, and a time limit for more help. Example: "no improvement in 15 minutes: page the incident lead".',
  },
  {
    id: 'runbook-test',
    term: 'Runbook test',
    definition: 'A drill where somebody follows the runbook step by step on a real or staged failure, and fixes every step that does not work.',
  },
  {
    id: 'runbook-automation',
    term: 'Runbook automation',
    definition:
      'A script or workflow that runs a safe, frequent runbook step. Destructive steps keep a human approval.',
    aws: 'AWS Systems Manager Automation',
    gcp: 'Cloud Workflows',
    azure: 'Azure Automation runbooks',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd25-runbook-anatomy',
    title: 'Sections of a runbook',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'me', kind: 'note', label: 'meaning', sub: 'what fired', col: 0, row: 0 },
      { id: 'im', kind: 'note', label: 'impact', sub: 'who is hurt', col: 1, row: 0 },
      { id: 'ch', kind: 'note', label: 'checks', sub: 'link + expected', col: 2, row: 0 },
      { id: 'de', kind: 'note', label: 'decision', sub: 'result → action', col: 3, row: 0 },
      { id: 'mi', kind: 'note', label: 'mitigation', sub: 'with undo', col: 3, row: 1 },
      { id: 've', kind: 'note', label: 'verify', sub: 'metric + time', col: 2, row: 1 },
      { id: 'es', kind: 'note', label: 'escalate', sub: 'role + time', col: 1, row: 1 },
    ],
    edges: [
      { id: 'k1', from: 'me', to: 'im', kind: 'sync' },
      { id: 'k2', from: 'im', to: 'ch', kind: 'sync' },
      { id: 'k3', from: 'ch', to: 'de', kind: 'sync' },
      { id: 'k4', from: 'de', to: 'mi', kind: 'sync' },
      { id: 'k5', from: 'mi', to: 've', kind: 'sync' },
      { id: 'k6', from: 've', to: 'es', kind: 'sync', label: 'no effect' },
    ],
    steps: [
      { caption: 'Meaning and impact: what the alert measures, and which users are hurt.', active: ['me', 'im', 'k1'] },
      { caption: 'Checks: each one has a link, a query, and the expected result.', active: ['ch', 'k2'] },
      { caption: 'Decision: the check results select one mitigation.', active: ['de', 'k3'] },
      { caption: 'Mitigation: an exact action with its precondition, expected effect, and undo.', active: ['mi', 'k4'], packet: 'k4' },
      { caption: 'Verify, and escalate when there is no effect within the time limit.', active: ['ve', 'es', 'k5', 'k6'], packet: 'k6' },
    ],
  },
  {
    id: 'd25-runbook-decision',
    title: 'From check results to a mitigation',
    cols: 2,
    rows: 3,
    nodes: [
      { id: 'q1', kind: 'note', label: 'change in 60 min?', col: 0, row: 0 },
      { id: 'q2', kind: 'note', label: 'one dep slow?', col: 0, row: 1 },
      { id: 'q3', kind: 'note', label: 'neither?', col: 0, row: 2 },
      { id: 'a1', kind: 'service', label: 'undo the change', sub: 'flag off, rollback', col: 1, row: 0 },
      { id: 'a2', kind: 'service', label: 'fallback or shed', sub: 'for that dep', col: 1, row: 1 },
      { id: 'a3', kind: 'external', label: 'escalate', sub: 'incident lead', col: 1, row: 2 },
    ],
    edges: [
      { id: 'y1', from: 'q1', to: 'a1', kind: 'sync', label: 'yes' },
      { id: 'y2', from: 'q2', to: 'a2', kind: 'sync', label: 'yes' },
      { id: 'y3', from: 'q3', to: 'a3', kind: 'sync', label: 'yes' },
      { id: 'n1', from: 'q1', to: 'q2', kind: 'sync', label: 'no' },
      { id: 'n2', from: 'q2', to: 'q3', kind: 'sync', label: 'no' },
    ],
  },
  {
    id: 'd25-mitigation-ladder',
    title: 'Mitigations from low to high risk',
    cols: 2,
    rows: 5,
    nodes: [
      { id: 'm1', kind: 'note', label: 'turn off flag', sub: 'risk: low', col: 0, row: 0 },
      { id: 'm2', kind: 'note', label: 'roll back deploy', sub: 'risk: low', col: 0, row: 1 },
      { id: 'm3', kind: 'note', label: 'move zone traffic', sub: 'risk: medium', col: 0, row: 2 },
      { id: 'm4', kind: 'note', label: 'scale out', sub: 'only if capacity', col: 0, row: 3 },
      { id: 'm5', kind: 'note', label: 'fail over DB', sub: 'risk: high', col: 0, row: 4 },
      { id: 'u1', kind: 'note', label: 'flag on', sub: 'undo: 1 min', col: 1, row: 0 },
      { id: 'u2', kind: 'note', label: 'redeploy', sub: 'undo: minutes', col: 1, row: 1 },
      { id: 'u3', kind: 'note', label: 'restore weights', sub: 'undo: minutes', col: 1, row: 2 },
      { id: 'u4', kind: 'note', label: 'scale in', sub: 'undo: minutes', col: 1, row: 3 },
      { id: 'u5', kind: 'note', label: 'fail back', sub: 'undo: hours', col: 1, row: 4 },
    ],
    edges: [
      { id: 'l1', from: 'm1', to: 'u1', kind: 'link', label: 'undo' },
      { id: 'l2', from: 'm2', to: 'u2', kind: 'link', label: 'undo' },
      { id: 'l3', from: 'm3', to: 'u3', kind: 'link', label: 'undo' },
      { id: 'l4', from: 'm4', to: 'u4', kind: 'link', label: 'undo' },
      { id: 'l5', from: 'm5', to: 'u5', kind: 'link', label: 'undo' },
    ],
  },
  {
    id: 'd25-escalation',
    title: 'Escalation by role and time',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'oc', kind: 'client', label: 'on-call', sub: 'primary', col: 0, row: 0 },
      { id: 'se', kind: 'client', label: 'secondary', sub: 'or owner team', col: 1, row: 0 },
      { id: 'il', kind: 'client', label: 'incident lead', col: 2, row: 0 },
      { id: 'bg', kind: 'note', label: 'break-glass role', sub: 'audited', col: 0, row: 1 },
    ],
    edges: [
      { id: 'e1', from: 'oc', to: 'se', kind: 'async', label: '15 min' },
      { id: 'e2', from: 'se', to: 'il', kind: 'async', label: '30 min' },
      { id: 'e3', from: 'bg', to: 'oc', kind: 'link', label: 'extra access' },
    ],
  },
  {
    id: 'd25-runbook-loop',
    title: 'A runbook improves after each use',
    cols: 2,
    rows: 2,
    nodes: [
      { id: 'al', kind: 'note', label: 'alert', sub: 'runbook_url', col: 0, row: 0 },
      { id: 'rb', kind: 'note', label: 'runbook', sub: 'last tested', col: 1, row: 0 },
      { id: 'in', kind: 'service', label: 'incident or drill', col: 1, row: 1 },
      { id: 'pm', kind: 'note', label: 'postmortem', sub: 'gaps found', col: 0, row: 1 },
    ],
    edges: [
      { id: 'r1', from: 'al', to: 'rb', kind: 'sync', label: 'link' },
      { id: 'r2', from: 'rb', to: 'in', kind: 'sync', label: 'used in' },
      { id: 'r3', from: 'in', to: 'pm', kind: 'sync' },
      { id: 'r4', from: 'pm', to: 'rb', kind: 'link', label: 'update' },
    ],
  },
];

export const lesson: Lesson = {
  id: '25.7',
  title: 'Runbooks for alerts',
  minutes: 23,
  objectives: [
    'Write a runbook for one alert with checks, mitigations, and escalation, and find three gaps in an agent-written runbook.',
    'Order the sections of a runbook so that on-call mitigates before root-cause work.',
    'Find a runbook step that needs access, or a credential, that on-call must not have.',
  ],
  pretest: [
    {
      id: '25.7.p1',
      type: 'choice',
      exercise: 'recall',
      prompt: 'A checkout error-ratio alert pages you at 03:10. Which first check finds the cause fastest in most incidents?',
      options: [
        {
          id: 'a',
          text: 'What changed in the last 60 minutes: deploys, flag changes, and config changes.',
          correct: true,
          why: 'Most incidents follow a change. If one exists, undoing it is often the fastest mitigation.',
        },
        {
          id: 'b',
          text: 'Read the error logs line by line.',
          correct: false,
          why: 'Logs show details of single requests. Without a time window and a suspect, reading them takes too long.',
        },
        {
          id: 'c',
          text: 'Check the CPU of every instance.',
          correct: false,
          why: 'CPU rules saturation in or out, but it rarely points at the cause first.',
        },
        {
          id: 'd',
          text: 'Restart the service and watch.',
          correct: false,
          why: 'A restart is an action, not a check. It destroys evidence and often does not help.',
        },
      ],
      explanation: 'Put "what changed" first in every runbook. Link the deploy log and the flag audit log directly.',
    },
    {
      id: '25.7.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        '`checkout-api` errors are caused by a slow `pricing-service`, which holds the connections of the checkout HTTP pool. On-call restarts all checkout instances. What happens?',
      options: [
        {
          id: 'a',
          text: 'Errors drop for a minute or two, then return as the new pools fill with slow calls again.',
          correct: true,
          why: 'The restart empties the pools, but the cause is still active. New requests call the same slow service and fill the pools again. The restart also drops in-flight requests.',
        },
        {
          id: 'b',
          text: 'Errors stop, because the restart clears the bad state.',
          correct: false,
          why: 'The bad state is in `pricing-service`, not in checkout. Checkout state comes back within minutes.',
        },
        {
          id: 'c',
          text: 'Nothing changes at all.',
          correct: false,
          why: 'The empty pools give a short relief, which looks like success and misleads the responder.',
        },
        {
          id: 'd',
          text: '`pricing-service` recovers, because it gets fewer requests.',
          correct: false,
          why: 'The restart takes seconds. After it, the request rate to `pricing-service` is the same as before.',
        },
      ],
      explanation: 'A restart is not a fix when a dependency is slow. This is the "restart refills the pool" mistake.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'At 03:10, `CheckoutHighErrorRatio` pages a new on-call engineer. The {{term:runbook}} says: "Check the logs and fix the issue."',
    },
    {
      kind: 'p',
      text: 'The engineer restarts all instances, which drops 2,000 in-flight requests and does not help. The engineer escalates after 55 minutes. The fix was to turn off a feature flag, which took 1 minute.',
    },
  ],
  segments: [
    {
      id: '25.7.s1',
      heading: 'What a runbook holds',
      blocks: [
        {
          kind: 'list',
          items: [
            'The alert name, what it means, and the user impact.',
            'First checks, each with an exact link or query and its {{term:expected-result|expected result}}.',
            'A {{term:runbook-decision-tree|decision tree}} from the check results to a {{term:mitigation}}.',
            'Each mitigation with its precondition, exact action, expected effect, and {{term:undo-step|undo step}}.',
            'A {{term:verify-step|verify step}}, an {{term:escalation-rule|escalation rule}} with a time limit, an owner, and a "last tested" date.',
          ],
        },
        { kind: 'diagram', diagramId: 'd25-runbook-anatomy', caption: 'Step through the sections in the order on-call uses them.' },
      ],
    },
    {
      id: '25.7.s2',
      heading: 'Checks that point to the change',
      blocks: [
        {
          kind: 'p',
          text: 'Most incidents follow a change. So the {{term:runbook-first-check|first check}} is "what changed in the last 60 minutes": deploys, flag changes, config changes. Then come the dashboard rows from 25.5: symptom, saturation, dependency, queue.',
        },
        {
          kind: 'p',
          text: 'Each check has a link and an expected value, for example "pool wait p99 < 50 ms". A check with no expected value forces on-call to guess what normal looks like at 03:00.',
        },
        { kind: 'diagram', diagramId: 'd25-runbook-decision', caption: 'Each check result leads to one action.' },
      ],
    },
    {
      id: '25.7.s3',
      heading: 'Safe mitigations',
      blocks: [
        {
          kind: 'p',
          text: 'Prefer actions that are fast, reversible, and narrow. Turn off a flag, roll back, move traffic away from a bad zone, or scale out when capacity is the cause. Mark destructive actions and give their guard.',
        },
        { kind: 'diagram', diagramId: 'd25-mitigation-ladder', caption: 'Start at the top. Each step has its undo next to it.' },
        {
          kind: 'notice',
          level: 'warning',
          text: 'A restart is not a fix when a dependency is slow: the pool fills again in minutes. A restart of all instances also drops every in-flight request. Give a restart a precondition, such as "one instance in a bad state".',
        },
        {
          kind: 'ask',
          question: 'Why does the ladder put "fail over database" at the bottom, even though it can fix a database problem?',
          answer:
            'It is slow to undo, it can lose recent writes with asynchronous replication, and it changes the endpoint for every service. Use it only when the cheaper steps do not apply and the evidence points at the primary.',
        },
      ],
    },
    {
      id: '25.7.s4',
      heading: 'Access, credentials, and escalation',
      blocks: [
        {
          kind: 'p',
          text: 'Each command must run with the access that on-call has. For more access, use a {{term:break-glass-access|break-glass}} role with an audit record.',
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'Never put a password, key, or token in a runbook. A runbook is a copy that many people read, and it lives in Git, wikis, and chat (14.7). Get each credential from the secret store, or use IAM authentication.',
        },
        {
          kind: 'p',
          text: 'Escalation names a role, not a person, and a time. For example: "no improvement in 15 minutes: page the database on-call". A person goes on holiday; a role always has somebody.',
        },
        { kind: 'diagram', diagramId: 'd25-escalation', caption: 'Each arrow has a time limit. The break-glass role gives access with a record.' },
      ],
    },
    {
      id: '25.7.s5',
      heading: 'Keep it alive',
      blocks: [
        {
          kind: 'p',
          text: 'A runbook that nobody ran is a guess. Do a {{term:runbook-test|runbook test}} in a drill, update the runbook after each incident, and use {{term:runbook-automation|runbook automation}} for a step that is safe and frequent. Keep a human approval on a destructive step.',
        },
        { kind: 'diagram', diagramId: 'd25-runbook-loop', caption: 'Each use finds gaps. The postmortem sends them back to the runbook.' },
      ],
    },
  ],
  worked: {
    title: 'Write the runbook for CheckoutHighErrorRatio',
    problem: [
      {
        kind: 'p',
        text: 'The alert fires when more than 2% of checkout requests fail for 10 minutes. `checkout-api` calls `pricing-service`, `payments-api`, and PostgreSQL. Flags are in a flag service with an audit log.',
      },
    ],
    steps: [
      { text: 'Meaning: more than 2% of checkout requests fail for 10 minutes. Impact: users cannot pay.', fade: 0 },
      {
        text: 'Check 1: changes in the last 60 minutes, from the deploy log and the flag audit log. Expected: none.',
        fade: 1,
      },
      {
        text: 'Check 2: dashboard rows 1 to 3. Expected: pool wait p99 < 50 ms, and each dependency p99 < 300 ms.',
        fade: 0,
      },
      {
        text: 'Decision: a change found → undo it (flag off or rollback). One dependency slow → turn on its fallback flag. Write the undo next to each action.',
        fade: 1,
      },
      { text: 'Verify: the error ratio is under 0.5% for 10 minutes on dashboard row 1.', fade: 0 },
      {
        text: 'Escalate: no improvement in 15 minutes → page the incident lead and the on-call of the slow dependency.',
        fade: 2,
      },
    ],
    result:
      'The runbook starts with the change check and maps each result to a reversible action with its undo. It defines success with a number and escalates by role after 15 minutes.',
  },
  failureModes: [
    {
      title: 'Vague steps',
      symptom: 'On-call spends the first 30 minutes looking for data, not acting.',
      signals:
        'The time from page to first mitigation is more than 30 minutes. The incident chat shows "where are the logs?" and "what is normal for this?".',
      fix: 'Add exact links, queries, and expected values to each check.',
    },
    {
      title: 'Harmful default action',
      symptom: 'The first action makes the incident worse or hides it for a short time.',
      signals:
        'The runbook says "restart all instances" with no precondition. The error ratio drops for 2 minutes after the restart, then comes back.',
      fix: 'Put "find the change" first. Give restart a precondition, such as one instance in a bad state.',
    },
    {
      title: 'Access gap',
      symptom: 'The incident waits for an admin while users are affected.',
      signals: 'On-call gets `AccessDenied` on a step at 03:15. The chat shows a search for somebody with admin access.',
      fix: 'Give each step the role it needs. Add a break-glass path with an audit record.',
    },
  ],
  drill: {
    id: '25.7.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'e'],
    prompt:
      'An agent wrote the runbook for `CheckoutHighErrorRatio` (5xx ratio above 2% for 10 minutes, `severity: page`). Mark every line that blocks approval.',
    artifact: {
      title: 'runbooks/checkout/high-error-ratio.md',
      language: 'markdown',
      lines: [
        '# Runbook: CheckoutHighErrorRatio',
        'Alert: more than 2% of checkout requests fail for 10 minutes (severity: page).',
        'Impact: users cannot complete checkout. About $1,800 of orders per minute at peak.',
        'Owner: team-checkout. Last tested: 2026-10-14 (game day).',
        '',
        '## 1. First checks',
        '- Dashboard row 1: https://grafana.example.internal/d/checkout-api?viewPanel=2',
        '  Expected: error ratio by zone, every zone under 0.5%.',
        '- Dashboard row 3: client p99 per dependency. Expected: each under 300 ms.',
        '- Logs Insights on /ecs/checkout-api: `filter level = "error" | stats count(*) by event`',
        '',
        '## 2. Mitigation',
        '1. Restart all checkout-api tasks:',
        '   `aws ecs update-service --cluster prod --service checkout-api --force-new-deployment`',
        '2. If one dependency panel is red, turn on its fallback flag:',
        '   `flagctl set checkout.pricing-fallback on` (undo: `flagctl set checkout.pricing-fallback off`)',
        '3. If the connection pool is full, list active queries on the primary:',
        "   `PGPASSWORD='Chk-Adm1n-2026!' psql -h checkout-db.cluster-c9x2.eu-west-1.rds.amazonaws.com -U checkout_admin -c \"SELECT pid, wait_event, query FROM pg_stat_activity WHERE state <> 'idle'\"`",
        '',
        '## 3. Verify',
        '- Error ratio under 0.5% for 10 minutes on dashboard row 1.',
        '',
        '## 4. Escalation',
        '- Page the database on-call if pool wait p99 is over 1 s for 10 minutes.',
        '- If the steps above do not help, ask in #checkout-eng.',
      ],
    },
    defects: [
      {
        lines: [6, 13, 14],
        title: 'No "what changed" check, and the first action is a restart',
        why: 'The checks never look at deploys, flags, or config changes, so the most likely cause is not found. Step 1 replaces every task with no precondition. If a dependency is slow, the new tasks fill their pools again within minutes. On-call spends 10 or more minutes on an action that cannot help.',
        fix: 'Make check 1 "changes in the last 60 minutes" with links to the deploy log and the flag audit log. Make the first mitigation "undo that change". Keep a restart only for one bad instance, with that precondition.',
      },
      {
        lines: [25],
        title: 'No escalation time limit or role',
        why: '"If the steps above do not help" has no time and no role. A new on-call engineer can try alone for an hour, as in the 55-minute incident.',
        fix: '"No improvement 15 minutes after the first mitigation: page the incident lead. Page the owner on-call of any slow dependency."',
      },
      {
        lines: [18],
        title: 'Database admin password inline',
        why: 'The runbook is in Git and the wiki, and people paste it into chat. The `checkout_admin` password is now a copy in each of those places. On-call also should not need an admin account to read `pg_stat_activity`.',
        fix: 'Rotate the password now. Use a read-only role with `pg_read_all_stats`, and get the credential from the secret store or with IAM database authentication. Use break-glass for admin access.',
      },
    ],
    decoys: [
      {
        lines: [24],
        why: 'This is a correct escalation: it names a role, a measure, and a time.',
      },
      {
        lines: [15, 16],
        why: 'A fallback flag with a precondition and its undo is a good mitigation. It is fast, reversible, and narrow.',
      },
    ],
    explanation:
      'The gaps interact. Without the change check, on-call reaches the restart first, which hides the cause for 2 minutes. Without a time limit, nobody escalates. The inline password is a separate security defect that every reader copies.',
  },
  retrieval: [
    {
      id: '25.7.r1',
      type: 'written',
      exercise: 'spec',
      proofs: ['c', 'e'],
      prompt:
        'Write the runbook for `OrdersQueueOldestMessageAge`: the age of the oldest message in the `orders` SQS queue is above 10 minutes for 5 minutes. The consumer is `fulfillment-worker`. Include meaning and impact, checks with expected results, a decision, mitigations with undo, verify, and escalation.',
      modelAnswer: [
        'Meaning: orders wait more than 10 minutes before fulfillment starts. Impact: shipping is late; no data is lost while the retention period lasts.',
        'Check 1: changes in the last 60 minutes to `fulfillment-worker`, `orders-api`, and their flags. Expected: none.',
        'Check 2: worker count and errors, receive rate against send rate, DLQ depth, and client p99 of the shipping API. Expected: receive ≥ send, DLQ flat, p99 < 500 ms.',
        'Decision: a change → undo it. Worker errors on one message type → turn off that path with its flag. Dependency slow → reduce worker concurrency and keep the backlog. Receive < send with healthy workers → scale out workers (undo: scale in).',
        'Verify: oldest message age falls for 15 minutes and is under 2 minutes within 1 hour. Escalate: no fall in 20 minutes → page the incident lead and the shipping on-call.',
      ],
      rubric: [
        { id: 'r1', text: 'The first check looks for recent changes.' },
        { id: 'r2', text: 'Each check has an expected result.' },
        { id: 'r3', text: 'The decision maps results to different mitigations, with scale-out only when capacity is the cause.' },
        { id: 'r4', text: 'Each mitigation has an undo.' },
        { id: 'r5', text: 'The verify step has a metric and a time.' },
        { id: 'r6', text: 'Escalation names a role and a time limit, and the runbook has no credential.' },
      ],
      passCount: 4,
      explanation:
        'A runbook turns the dashboard into a decision. Each check has a number to compare, and each action has a way back.',
    },
    {
      id: '25.7.r2',
      type: 'order',
      exercise: 'order',
      proofs: ['e'],
      prompt: 'Put the sections of a runbook in the order that on-call uses them.',
      items: [
        { id: 'a', text: 'Meaning of the alert and the user impact.' },
        { id: 'b', text: 'First check: changes in the last 60 minutes.' },
        { id: 'c', text: 'Dashboard checks with expected results: symptom, saturation, dependency, queue.' },
        { id: 'd', text: 'Decision from the results to one mitigation, with its undo.' },
        { id: 'e', text: 'Verify step with a metric and a time.' },
        { id: 'f', text: 'Escalation by role after the time limit.' },
      ],
      explanation: 'The order puts mitigation before root-cause work. Escalation has a time limit, so nobody tries alone for an hour.',
    },
    {
      id: '25.7.r3',
      type: 'choice',
      exercise: 'review',
      proofs: ['b'],
      prompt:
        'A runbook step says: "Run `aws rds failover-db-cluster --db-cluster-identifier checkout-db` if the primary is unhealthy." On-call uses the `OnCallReadOnly` role. What blocks approval?',
      options: [
        {
          id: 'a',
          text: 'On-call cannot run the step with its role, and a destructive action has no guard. It needs a break-glass role with an audit record, a precondition, and the expected effect, such as a minute of write errors.',
          correct: true,
          why: 'At 03:00 the step fails with `AccessDenied`, and the incident waits. A failover is high risk, so it needs a clear precondition and a recorded approval path.',
        },
        {
          id: 'b',
          text: 'Nothing: a failover is a standard mitigation.',
          correct: false,
          why: 'It is standard, but this step cannot run with the access on-call has, and it gives no precondition or guard.',
        },
        {
          id: 'c',
          text: 'Give `OnCallReadOnly` full RDS admin access.',
          correct: false,
          why: 'Standing admin access for every on-call engineer breaks least privilege. Break-glass gives the access only when needed, with a record.',
        },
        {
          id: 'd',
          text: 'Put the admin access keys in the runbook for emergencies.',
          correct: false,
          why: 'A key in a runbook is a copy that every reader has. It is a security defect, not a fix.',
        },
      ],
      explanation: 'Review each step for access: who runs it, with which role, and what record it leaves.',
    },
    {
      id: '25.7.r4',
      type: 'choice',
      exercise: 'recall',
      proofs: ['c'],
      prompt: 'Which escalation rule is correct for a runbook?',
      options: [
        {
          id: 'a',
          text: 'No improvement 15 minutes after the first mitigation: page the incident lead and the on-call of the slow dependency.',
          correct: true,
          why: 'It names roles, a measure, and a time, so on-call knows exactly when to stop trying alone.',
        },
        {
          id: 'b',
          text: 'If you are stuck, call Maria.',
          correct: false,
          why: 'A person can be asleep, on holiday, or gone from the company. Name a role that always has somebody on call.',
        },
        {
          id: 'c',
          text: 'Escalate when needed.',
          correct: false,
          why: 'It has no time and no role. New engineers wait too long, because escalation feels like failure.',
        },
        {
          id: 'd',
          text: 'Escalate after 2 hours.',
          correct: false,
          why: 'Two hours of user impact is too long for a page alert, and the rule names nobody.',
        },
      ],
      explanation: 'An escalation rule has three parts: a role, a measure, and a time limit.',
    },
  ],
  checklist: [
    'The first check looks for a recent deploy, flag, or config change.',
    'Each check has a link, a query, and an expected value.',
    'Each mitigation has a precondition, an expected effect, and an undo.',
    'On-call can run each step with its own access, and there is no secret in the text.',
    'There is an escalation role with a time limit, and a "last tested" date.',
  ],
  glossary: [
    'runbook',
    'runbook-first-check',
    'expected-result',
    'runbook-decision-tree',
    'undo-step',
    'verify-step',
    'escalation-rule',
    'runbook-test',
    'runbook-automation',
  ],
};
