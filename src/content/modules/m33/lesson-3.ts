import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'effect-ladder',
    term: 'Effect ladder',
    definition:
      'A ranking of action items by how little they depend on people remembering. From strongest to weakest: eliminate, guard, detect, limit, document or train.',
  },
  {
    id: 'eliminate-item',
    term: 'Eliminate (action item)',
    definition:
      'An action item that removes the hazard or makes the bad state impossible. Example: a pool library that computes its size from the database limit, with no manual value.',
  },
  {
    id: 'guard-item',
    term: 'Guard (action item)',
    definition:
      'An action item that adds an automatic check that blocks the bad change. Examples: a CI rule, a database constraint, an admission policy, or an enforced staged rollout.',
  },
  {
    id: 'detect-item',
    term: 'Detect (action item)',
    definition:
      'An action item that finds the problem sooner: an alert, a test, or a canary check. It does not stop the bad change, but it decreases the time to detect.',
  },
  {
    id: 'limit-item',
    term: 'Limit (action item)',
    definition:
      'An action item that decreases the impact or its duration. Examples: auto-rollback, a circuit breaker, a rate limit, or a rollout by zone or by tenant wave.',
  },
  {
    id: 'document-item',
    term: 'Document or train (action item)',
    definition:
      'An action item that adds a runbook line, a reminder, or a training. It depends on people remembering at the right moment, so it is the weakest rung.',
  },
  {
    id: 'actionable-specific-bounded',
    term: 'Actionable, specific, bounded',
    definition:
      'The three tests for an action item. Actionable: it starts with a verb. Specific: it names one system. Bounded: it states the "done" condition. It also has one owner, a due date, a priority, and a ticket.',
  },
  {
    id: 'repair-item',
    term: 'Repair item',
    definition:
      'An action item that fixes this incident only, such as a revert of one bad value. It leaves every other instance of the same condition open.',
  },
  {
    id: 'class-item',
    term: 'Class item',
    definition:
      'An action item that fixes all instances of a condition. Example: a CI rule that checks the pool size of every service against the database limit.',
  },
  {
    id: 'closure-rate',
    term: 'Closure rate',
    definition:
      'The share of action items closed by their due date in a period. A low closure rate means that postmortems do not change the system.',
  },
  {
    id: 'repeat-factor',
    term: 'Repeat factor',
    definition:
      'A contributing factor that appears in more than one incident. Tag each incident with its factors, so repeats show in a query and not only in memory.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd33-3-effect-ladder',
    title: 'The effect ladder',
    cols: 2,
    rows: 5,
    nodes: [
      { id: 'e1', kind: 'note', label: 'eliminate', sub: 'hazard removed', col: 0, row: 0 },
      { id: 'e2', kind: 'note', label: 'guard', sub: 'blocks the change', col: 0, row: 1 },
      { id: 'e3', kind: 'note', label: 'detect', sub: 'alert, canary', col: 0, row: 2 },
      { id: 'e4', kind: 'note', label: 'limit', sub: 'smaller, shorter', col: 0, row: 3 },
      { id: 'e5', kind: 'note', label: 'document/train', sub: 'runbook, reminder', col: 0, row: 4 },
      { id: 'top', kind: 'note', label: 'strongest', sub: 'less memory needed', col: 1, row: 0 },
      { id: 'bot', kind: 'note', label: 'weakest', sub: 'people must recall', col: 1, row: 4 },
    ],
    edges: [
      { id: 'l1', from: 'e1', to: 'e2', kind: 'link' },
      { id: 'l2', from: 'e2', to: 'e3', kind: 'link' },
      { id: 'l3', from: 'e3', to: 'e4', kind: 'link' },
      { id: 'l4', from: 'e4', to: 'e5', kind: 'link' },
      { id: 'l5', from: 'top', to: 'e1', kind: 'link' },
      { id: 'l6', from: 'bot', to: 'e5', kind: 'link' },
    ],
  },
  {
    id: 'd33-3-item-anatomy',
    title: 'Anatomy of an action item',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'it', kind: 'note', label: 'action item', sub: 'one ticket', col: 1, row: 1 },
      { id: 'a1', kind: 'note', label: 'verb', sub: '"Add", "Reject"', col: 0, row: 0 },
      { id: 'a2', kind: 'note', label: 'system', sub: 'payments-events', col: 1, row: 0 },
      { id: 'a3', kind: 'note', label: 'done condition', sub: 'test page arrives', col: 2, row: 0 },
      { id: 'a4', kind: 'note', label: 'owner', sub: 'a person', col: 0, row: 1 },
      { id: 'a5', kind: 'note', label: 'due date', sub: '2026-12-15', col: 2, row: 1 },
      { id: 'a6', kind: 'note', label: 'priority', sub: 'P0 to P2', col: 0, row: 2 },
      { id: 'a7', kind: 'queue', label: 'ticket', sub: 'ORD-2231', col: 2, row: 2 },
    ],
    edges: [
      { id: 'x1', from: 'it', to: 'a1', kind: 'link' },
      { id: 'x2', from: 'it', to: 'a2', kind: 'link' },
      { id: 'x3', from: 'it', to: 'a3', kind: 'link' },
      { id: 'x4', from: 'it', to: 'a4', kind: 'link' },
      { id: 'x5', from: 'it', to: 'a5', kind: 'link' },
      { id: 'x6', from: 'it', to: 'a6', kind: 'link' },
      { id: 'x7', from: 'it', to: 'a7', kind: 'link' },
    ],
  },
  {
    id: 'd33-3-instance-class',
    title: 'Repair item and class item',
    cols: 4,
    rows: 5,
    groups: [{ id: 'gs', label: 'all services', col: 3, row: 0, w: 1, h: 5 }],
    nodes: [
      { id: 'o1', kind: 'service', label: 'orders-api', sub: 'pool max 200', col: 0, row: 1 },
      { id: 'rp', kind: 'note', label: 'revert value', sub: 'repair item', col: 0, row: 3 },
      { id: 'ci', kind: 'process', label: 'pool check', sub: 'CI policy', col: 2, row: 2 },
      { id: 'v1', kind: 'service', label: 'orders-api', col: 3, row: 0 },
      { id: 'v2', kind: 'service', label: 'payments-api', col: 3, row: 1 },
      { id: 'v3', kind: 'service', label: 'catalog-api', col: 3, row: 2 },
      { id: 'v4', kind: 'service', label: 'refunds-api', col: 3, row: 3 },
      { id: 'v5', kind: 'service', label: '40 more', sub: 'same config path', col: 3, row: 4 },
    ],
    edges: [
      { id: 'r1', from: 'o1', to: 'rp', kind: 'link', label: 'one instance' },
      { id: 'c1', from: 'ci', to: 'v1', kind: 'sync' },
      { id: 'c2', from: 'ci', to: 'v2', kind: 'sync' },
      { id: 'c3', from: 'ci', to: 'v3', kind: 'sync', label: 'checks' },
      { id: 'c4', from: 'ci', to: 'v4', kind: 'sync' },
      { id: 'c5', from: 'ci', to: 'v5', kind: 'sync' },
    ],
    steps: [
      { caption: 'The repair item reverts one value on one service. The condition stays everywhere else.', active: ['o1', 'rp', 'r1'] },
      {
        caption: 'The class item runs one CI check on every service: pool `max` × HPA `maxReplicas` must stay under 80% of `max_connections`.',
        active: ['ci', 'gs', 'v1', 'v2', 'v3', 'v4', 'v5', 'c1', 'c2', 'c3', 'c4', 'c5'],
        packet: 'c3',
      },
    ],
  },
  {
    id: 'd33-3-risky-items',
    title: 'Action items that add risk',
    cols: 3,
    rows: 4,
    nodes: [
      { id: 'i1', kind: 'note', label: 'timeout 60 s', sub: 'client timeout', col: 0, row: 0 },
      { id: 'i2', kind: 'note', label: 'add 3 retries', sub: 'pricing client', col: 0, row: 1 },
      { id: 'i3', kind: 'note', label: 'restart nightly', sub: 'all Pods', col: 0, row: 2 },
      { id: 'i4', kind: 'note', label: 'on-call admin', sub: 'admin policy', col: 0, row: 3 },
      { id: 'f1', kind: 'note', label: 'deadline broken', sub: 'pool held longer', col: 2, row: 0 },
      { id: 'f2', kind: 'note', label: 'load up to 4x', sub: 'on a sick service', col: 2, row: 1 },
      { id: 'f3', kind: 'note', label: 'leak hidden', sub: 'no signal left', col: 2, row: 2 },
      { id: 'f4', kind: 'note', label: 'blast radius', sub: 'whole account', col: 2, row: 3 },
    ],
    edges: [
      { id: 'y1', from: 'i1', to: 'f1', kind: 'sync' },
      { id: 'y2', from: 'i2', to: 'f2', kind: 'sync' },
      { id: 'y3', from: 'i3', to: 'f3', kind: 'sync' },
      { id: 'y4', from: 'i4', to: 'f4', kind: 'sync' },
    ],
    failures: ['y1', 'y2', 'y3', 'y4'],
  },
  {
    id: 'd33-3-followthrough',
    title: 'Follow-through on action items',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'tk', kind: 'queue', label: 'action items', sub: '61 tickets', col: 0, row: 1 },
      { id: 'm1', kind: 'note', label: 'closed on time', sub: '38% of due items', col: 1, row: 0 },
      { id: 'm2', kind: 'note', label: 'repeat factor', sub: 'in 3 incidents', col: 1, row: 2 },
      { id: 'wr', kind: 'service', label: 'weekly review', sub: 'overdue + repeats', col: 2, row: 1 },
    ],
    edges: [
      { id: 'w1', from: 'tk', to: 'm1', kind: 'sync' },
      { id: 'w2', from: 'tk', to: 'm2', kind: 'sync' },
      { id: 'w3', from: 'm1', to: 'wr', kind: 'sync' },
      { id: 'w4', from: 'm2', to: 'wr', kind: 'sync' },
    ],
  },
];

export const lesson: Lesson = {
  id: '33.3',
  title: 'Effective action items',
  minutes: 22,
  objectives: [
    'Classify action items by effect, and find weak action items.',
    'Rewrite a weak action item so it is actionable, specific, and bounded, with one owner, a due date, and a priority.',
    'Select the action items to fund first inside a fixed engineering budget, and give the reason.',
  ],
  pretest: [
    {
      id: '33.3.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A config change set a pool too large and exhausted database connections. Which action item most decreases the chance of a repeat?',
      options: [
        {
          id: 'a',
          text: 'A CI check that rejects any config where pool `max` × HPA `maxReplicas` is above 80% of `max_connections`.',
          correct: true,
          why: 'It blocks the bad state automatically for every service. Nobody has to remember the rule.',
        },
        {
          id: 'b',
          text: 'A runbook line: "check connections before you scale out".',
          correct: false,
          why: 'A runbook is read after the page. It does not stop the next bad value from shipping.',
        },
        {
          id: 'c',
          text: 'A training session on pool sizing for all teams.',
          correct: false,
          why: 'Training fades, and new people and agents join. It depends on memory at the moment of the change.',
        },
        {
          id: 'd',
          text: 'An alert on database connections above 90%.',
          correct: false,
          why: 'An alert finds the problem sooner, but the bad change still ships and users still see errors.',
        },
      ],
      explanation: 'An automatic guard is stronger than detection, and both are stronger than documents and training.',
    },
    {
      id: '33.3.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        '`pricing-service` was at 100% CPU during an incident. An action item adds 3 retries to the pricing client in each of the 40 `orders-api` Pods. What happens in the next overload of `pricing-service`?',
      options: [
        {
          id: 'a',
          text: 'Each failed call can become 4 calls, so the load on the overloaded service rises up to four times and recovery takes longer.',
          correct: true,
          why: 'Retries multiply load exactly when the dependency has no capacity. This is retry amplification.',
        },
        {
          id: 'b',
          text: 'Fewer user errors, because most retries succeed.',
          correct: false,
          why: 'Retries help with rare, independent failures. During an overload, the retries fail too and add load.',
        },
        {
          id: 'c',
          text: 'No change in load, because retries wait between attempts.',
          correct: false,
          why: 'Backoff spreads the retries in time, but the total number of calls still rises.',
        },
        {
          id: 'd',
          text: 'The circuit breaker stops all retries.',
          correct: false,
          why: 'The item adds no circuit breaker. Without one, every Pod retries on its own.',
        },
      ],
      explanation: 'An action item is a change. Review it for retry, timeout, privilege, and noise risk before it ships.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'In two quarters, the `orders` team wrote 14 postmortems with 61 action items. Only 23 are closed, and 9 of them closed late.',
    },
    {
      kind: 'p',
      text: 'Three incidents had the same factor: a config change that skipped the staged rollout. The open items include "be more careful with config", "improve monitoring", and "investigate pool settings".',
    },
    {
      kind: 'p',
      text: 'You lead the team. Next quarter has 10 engineer-days for reliability work. You must decide which items to fund, which to rewrite, and which to reject.',
    },
  ],
  segments: [
    {
      id: '33.3.s1',
      heading: 'The effect ladder',
      blocks: [
        {
          kind: 'p',
          text: 'Rank {{term:action-item|action items}} on the {{term:effect-ladder|effect ladder}}. The rank depends on how little the item needs people to remember the right thing at the right moment.',
        },
        {
          kind: 'table',
          head: ['Rung', 'What it does', 'Example'],
          rows: [
            ['{{term:eliminate-item|Eliminate}}', 'Removes the hazard, or makes the bad state impossible', 'The pool library computes its size from `max_connections` and the replica limit; no manual value'],
            ['{{term:guard-item|Guard}}', 'An automatic check blocks the bad change', 'CI rule on pool × replicas; enforced staged rollout; database constraint; admission policy'],
            ['{{term:detect-item|Detect}}', 'Finds the problem sooner', 'Burn-rate page; canary analysis; a test'],
            ['{{term:limit-item|Limit}}', 'Decreases impact or duration', 'Auto-rollback; {{term:circuit-breaker|circuit breaker}}; rate limit; rollout by zone'],
            ['{{term:document-item|Document or train}}', 'Adds knowledge that people must recall', 'Runbook line; reminder; training'],
          ],
        },
        { kind: 'diagram', diagramId: 'd33-3-effect-ladder', caption: 'Higher rungs need less memory at the moment of the change.' },
        {
          kind: 'ask',
          question: 'Why is a runbook line still worth writing if it is the weakest rung?',
          answer:
            'It decreases the time to mitigate when the other rungs fail. It is a good second item. It is a bad only item, because it does not stop or find the next incident.',
        },
      ],
    },
    {
      id: '33.3.s2',
      heading: 'Actionable, specific, bounded',
      blocks: [
        {
          kind: 'p',
          text: 'Test each item: is it {{term:actionable-specific-bounded|actionable, specific, and bounded}}? Start with a verb. Name one system. State the "done" condition. Then add one owner (a person, not a team), a due date, a priority, and a ticket link.',
        },
        {
          kind: 'table',
          head: ['Weak', 'Strong'],
          rows: [
            ['Improve monitoring.', 'Add a page when the oldest message in `payments-events` is older than 5 minutes for 2 minutes. Done when a test alert reaches the on-call pager. Owner R. Haddad, 2026-12-08, P1.'],
            ['Investigate pool settings.', 'Measure peak connections per `orders-api` Pod for 7 days and set pool `max` to peak + 50%. Done when the CI pool check passes. Owner M. Chen, 2026-12-12, P2.'],
            ['Be more careful with config.', 'Route all `orders-api` config changes through the staged rollout (10%, 50%, 100%, 10-minute bake). Done when a test change stops at 10% on a failed check. Owner S. Okafor, 2027-01-20, P1.'],
          ],
        },
        { kind: 'diagram', diagramId: 'd33-3-item-anatomy', caption: 'Seven fields. An item with a missing field does not close on time.' },
      ],
    },
    {
      id: '33.3.s3',
      heading: 'Fix the class, not the instance',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:repair-item|repair item}} fixes this incident: revert the value. A {{term:class-item|class item}} fixes all instances: a CI rule that rejects any service where pool `max` × HPA `maxReplicas` is above 80% of `max_connections`.',
        },
        { kind: 'diagram', diagramId: 'd33-3-instance-class', caption: 'One revert protects one service. One check protects all of them.' },
        {
          kind: 'p',
          text: 'Predict the recurrence for each. After the repair item only, 40 other services can still push the same kind of value through the same path. After the class item, the next bad value fails in CI, before it reaches a Pod.',
        },
        {
          kind: 'ask',
          question: 'When is a repair item enough?',
          answer:
            'When the condition exists in one place only, and you can show it. Say so in the postmortem with the evidence, for example "no other service uses this client". Otherwise, add a class item.',
        },
      ],
    },
    {
      id: '33.3.s4',
      heading: 'Action items that add risk',
      blocks: [
        {
          kind: 'p',
          text: 'An action item is a change, so review it like a change. Some items make the next incident worse.',
        },
        {
          kind: 'list',
          items: [
            '"Raise the client timeout to 60 s" breaks the {{term:timeout-budget|timeout budget}} and holds connections longer while the dependency is slow.',
            '"Add 3 retries" multiplies load on a dependency that was already overloaded. This is {{term:retry-amplification|retry amplification}}.',
            '"Restart nightly" hides a leak and removes the signal that would find it.',
            '"Give on-call admin rights" breaks {{term:least-privilege|least privilege}} and widens the blast radius of a stolen session.',
            '"Alert on every 5xx" adds noise and trains people to ignore pages.',
          ],
        },
        { kind: 'diagram', diagramId: 'd33-3-risky-items', caption: 'Each item looks like a fix. Each one adds a new failure path.' },
        {
          kind: 'notice',
          level: 'warning',
          text: 'Access items need the same review as code. A role with `AdministratorAccess` and a 12-hour session gives any stolen on-call session full control of the account. Use a scoped break-glass role with approval and a short session.',
        },
      ],
    },
    {
      id: '33.3.s5',
      heading: 'Follow-through',
      blocks: [
        {
          kind: 'p',
          text: 'Track three numbers: the {{term:closure-rate|closure rate}} by due date, the overdue items, and each {{term:repeat-factor|repeat factor}} across incidents. Tag each incident with its factors, so a repeat shows in a query.',
        },
        { kind: 'diagram', diagramId: 'd33-3-followthrough', caption: 'Overdue items and repeat factors go to a weekly review, not to memory.' },
        {
          kind: 'p',
          text: 'The error-budget policy from lesson 26.2 can make a P0 item block feature releases until it is done. Use this rule for items that address a repeat factor.',
        },
      ],
    },
  ],
  worked: {
    title: 'Classify, fix, and fund seven action items with 10 engineer-days',
    problem: [
      {
        kind: 'p',
        text: 'The `orders-api` postmortem (pool `max` 20 → 200, 40% errors for 50 minutes) has seven draft items. The budget is 10 engineer-days. Estimates are in brackets.',
      },
      {
        kind: 'list',
        ordered: true,
        items: [
          'Be more careful with config changes. [0 days]',
          'Investigate pool settings. [unknown]',
          'Raise Aurora `max_connections` to 10,000. [1 day]',
          'Add a CI check: reject pool `max` × HPA `maxReplicas` above 80% of `max_connections`. [2 days]',
          'Route config changes through the staged rollout with auto-rollback on the error ratio. [5 days]',
          'Update the runbook: check database connections before you scale out. [0.5 day]',
          'Run a pool-sizing training for all teams. [2 days]',
        ],
      },
    ],
    steps: [
      {
        text: 'Classify on the ladder. Item 4 is a guard. Item 5 is a guard with a limit (auto-rollback). Items 1, 6, and 7 are document or train. Items 2 and 3 have no rung yet.',
        fade: 1,
      },
      {
        text: 'Mark the weak items. Item 1 has no mechanism. Item 2 has no owner, no done condition, and no date. None of the items has an owner yet.',
        fade: 1,
      },
      {
        text: 'Mark the risk-adding item. Item 3 needs more memory and a reboot, because `max_connections` is a static parameter. It moves the limit, so the next pool change needs a larger value.',
        fade: 0,
      },
      {
        text: 'Rewrite item 1 as a guard. It merges into items 4 and 5: config changes go through the staged rollout, and CI rejects the pool rule.',
        fade: 2,
      },
      {
        text: 'Add the missing detect item. A burn-rate page at 14.4 on the 1-hour and 5-minute windows replaces the 15-minute threshold alert. [1 day]',
        fade: 0,
      },
      {
        text: 'Fund by effect per day. The CI rule takes 2 days, the staged config rollout 5, the burn-rate page 1, and the runbook line 0.5. Total 8.5 days. Defer the training, and reject item 3.',
        fade: 0,
      },
    ],
    result:
      'Two guards, one detect item, and one document item fit in 8.5 of 10 days. Each has one owner, a date, and a done condition. The guards address the repeat factor that appeared in three incidents.',
  },
  failureModes: [
    {
      title: 'Items that never close',
      symptom: 'Postmortems end with good items, and the same factor causes the next incident.',
      signals:
        'Only 38% of items close by their due date. 17 items are older than 90 days with no update. The factor "config skipped the rollout" appears in a later incident.',
      fix: 'Give each item one owner. Put overdue items in the weekly ops review. Apply the P0 rule from the error-budget policy.',
    },
    {
      title: 'Only document and train items',
      symptom: 'Every postmortem closes all its items on time, and incidents still repeat.',
      signals:
        'Every item starts with "document", "remind", or "train". The repeat-factor query shows the same factor in the next quarter.',
      fix: 'Each SEV1 or SEV2 postmortem needs at least one eliminate or guard item, or a written reason why none is possible.',
    },
    {
      title: 'An item that makes the next incident worse',
      symptom: 'After an action item ships, a small dependency slowdown becomes a full outage.',
      signals:
        'After "raise the client timeout to 60 s", the next `pricing-service` slowdown fills the `orders-api` client pool in 40 s. With the old 3 s timeout, the same slowdown never filled it. Pool wait time hits the limit, and requests fail on all Pods.',
      fix: 'Review action items against the timeout budget, the retry rules, and least privilege before they ship.',
    },
  ],
  drill: {
    id: '33.3.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'c'],
    prompt:
      'An agent drafted the action items for INC-4488 and opened PR #1204 for item 4. Review the table and the PR together. Mark the lines that must change before approval.',
    artifact: {
      title: 'INC-4488 action items (agent draft) + PR #1204 iam/oncall.tf',
      language: 'hcl',
      lines: [
        '# INC-4488 checkout errors. Factors:',
        '# F1 pool max x Pods > max_connections | F2 pricing-service at 100% CPU, p99 4 s',
        '# F3 on-call waited 25 min for write access to the config service',
        '# | # | Item | Done when | Rung | Owner | Due | Pri | Ticket |',
        '# | 1 | CI check: fail when pool max x HPA maxReplicas > 80% of max_connections | a test PR with pool 200 x 30 Pods fails CI | guard | M. Chen | 2026-12-15 | P1 | ORD-2231 |',
        '# | 2 | Investigate pool settings | - | - | orders | - | P2 | ORD-2232 |',
        '# | 3 | Add 3 retries to the pricing client for 5xx and timeouts | retries deployed to all Pods | limit | S. Okafor | 2026-12-10 | P1 | ORD-2233 |',
        '# | 4 | Give on-call faster access to change config | PR #1204 merged | limit | R. Haddad | 2026-12-05 | P0 | ORD-2234 |',
        '# | 5 | Page on orders-api burn rate 14.4 over 1h and 5m | a test alert reaches the orders on-call pager | detect | R. Haddad | 2026-12-08 | P1 | ORD-2235 |',
        '',
        '# PR #1204 (agent): iam/oncall.tf',
        'resource "aws_iam_role" "oncall_fast_access" {',
        '  name                 = "oncall-fast-access"',
        '  max_session_duration = 43200',
        '  assume_role_policy = jsonencode({',
        '    Version = "2012-10-17"',
        '    Statement = [{',
        '      Effect    = "Allow"',
        '      Principal = { AWS = "arn:aws:iam::111122223333:root" }',
        '      Action    = "sts:AssumeRole"',
        '    }]',
        '  })',
        '  tags = { team = "orders", purpose = "incident-access" }',
        '}',
        '',
        'resource "aws_iam_role_policy_attachment" "oncall_admin" {',
        '  role       = aws_iam_role.oncall_fast_access.name',
        '  policy_arn = "arn:aws:iam::aws:policy/AdministratorAccess"',
        '}',
      ],
    },
    defects: [
      {
        lines: [6],
        title: 'Item 2 is not actionable, specific, or bounded',
        why: '"Investigate" has no done condition, the owner is a team, and there is no due date. Items like this stay open for months and change nothing.',
        fix: 'Rewrite: "Measure peak connections per `orders-api` Pod for 7 days and set pool `max` to peak + 50%. Done when the CI pool check passes. Owner M. Chen, 2026-12-12."',
      },
      {
        lines: [7],
        title: 'Item 3 adds retry amplification on an overloaded dependency',
        why: 'F2 says `pricing-service` was at 100% CPU. Three retries turn each failed call into up to four calls, so the next overload gets up to four times the load and lasts longer.',
        fix: 'Remove the retries at this layer. Add a circuit breaker with a cached-price fallback, or a retry budget of about 10% with jitter, as lesson 18.3 teaches.',
      },
      {
        lines: [8, 14, 19, 28],
        title: 'Item 4 gives on-call full admin rights with no approval and a 12-hour session',
        why: 'F3 needs write access to one config service. The PR attaches `AdministratorAccess` and allows 12-hour sessions. The trust policy accepts any principal in the account with `sts:AssumeRole` permission, with no MFA or approval condition. A stolen on-call session controls the whole account.',
        fix: 'Create a break-glass role scoped to the config service actions and resources. Require MFA and an approval step, set `max_session_duration = 3600`, and alert on each `AssumeRole` in CloudTrail.',
      },
    ],
    decoys: [
      {
        lines: [5],
        why: 'This is a correct class-level guard with every field: a verb, a system, a done condition that a test PR proves, one owner, a date, a priority, and a ticket.',
      },
      {
        lines: [9],
        why: 'This is the multi-window burn-rate page from lesson 26.2: 14.4 on the 1-hour and 5-minute windows. Its done condition proves that a page arrives. It is a correct detect item.',
      },
    ],
    explanation:
      'The security defect crosses two artifacts: the table says "faster access", and only the Terraform shows how wide the access is. Review every action item as a change, and read its implementation, not only its title.',
  },
  retrieval: [
    {
      id: '33.3.r1',
      type: 'match',
      exercise: 'label',
      proofs: ['c'],
      diagramId: 'd33-3-effect-ladder',
      prompt: 'Match each action item to its rung on the effect ladder.',
      pairs: [
        { id: 'a', left: 'The pool size is computed from `max_connections` and the replica limit; the manual setting is removed.', right: 'Eliminate' },
        { id: 'b', left: 'An admission policy rejects Pods with no memory limit.', right: 'Guard' },
        { id: 'c', left: 'A canary step compares the error ratio of the new version with the old one.', right: 'Detect' },
        { id: 'd', left: 'A circuit breaker on the pricing client returns a cached price when the error ratio passes 50%.', right: 'Limit' },
        { id: 'e', left: 'A new runbook section explains how to read the pool dashboard.', right: 'Document or train' },
      ],
      explanation:
        'Ask how much the item depends on a person remembering. Eliminate and guard need no memory. Detect and limit act after the change ships. Documents need a person to read them at the right time.',
    },
    {
      id: '33.3.r2',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c'],
      justify: true,
      prompt:
        'You have 10 engineer-days for the `orders-api` pool incident. A repeat factor "config skipped the staged rollout" appears in three incidents. Which set do you fund? Write your reason before you see feedback.',
      options: [
        {
          id: 'a',
          text: 'CI pool check (2 d), staged config rollout with auto-rollback (5 d), burn-rate page (1 d). Defer the training.',
          correct: true,
          why: 'Two guards address the repeat factor and the pool condition for every service. The detect item cuts the 17-minute detection delay. The set uses 8 of 10 days.',
        },
        {
          id: 'b',
          text: 'Raise `max_connections` to 10,000 (1 d), pool-sizing training (2 d), runbook updates (1 d), and a connection alert at 90% (1 d).',
          correct: false,
          why: 'No item stops a bad config from shipping. The `max_connections` change moves the limit, needs a reboot, and costs memory per connection.',
        },
        {
          id: 'c',
          text: 'Rewrite the whole config service with built-in validation (10 d).',
          correct: false,
          why: 'It may eliminate the hazard, but it uses the full budget on one large, risky change with a late result. Two guards give most of the effect in 7 days.',
        },
        {
          id: 'd',
          text: 'Nightly restart of all `orders-api` Pods (0.5 d) and a retry on connection errors (0.5 d).',
          correct: false,
          why: 'Restarts do not fix a pool that is too large. Retries on connection errors add more connection attempts to a database that is at its limit.',
        },
      ],
      explanation:
        'Fund by effect per engineer-day, and fund the repeat factor first. A guard that protects every service beats several items that each depend on memory.',
    },
    {
      id: '33.3.r3',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'Three teams close their pool postmortems with different item sets. Twenty services share the same config path. Which team most likely sees the same incident again within a quarter?',
      options: [
        {
          id: 'a',
          text: 'Team A: revert the value, and add a runbook line.',
          correct: true,
          why: 'Both items leave the shared conditions. Any of the twenty services can push the next bad value through the same unguarded path.',
        },
        {
          id: 'b',
          text: 'Team B: a CI pool check for all services, and a staged config rollout.',
          correct: false,
          why: 'The check blocks the bad value in CI, and the rollout limits any value that slips through. A repeat is unlikely.',
        },
        {
          id: 'c',
          text: 'Team C: a staged config rollout with auto-rollback, and a burn-rate page.',
          correct: false,
          why: 'A bad value can still ship, but it stops at the first stage and the page fires in minutes. The impact is small and short.',
        },
      ],
      explanation: 'Predict recurrence from the conditions that remain after the items ship. Repair and document items leave them all.',
    },
    {
      id: '33.3.r4',
      type: 'choice',
      exercise: 'review',
      proofs: ['b', 'c'],
      prompt: 'Which rewrite of "Improve monitoring" is actionable, specific, and bounded?',
      options: [
        {
          id: 'a',
          text: 'Add a page when the oldest message in `payments-events` is older than 5 minutes for 2 minutes. Done when a test alert reaches the on-call pager. Owner R. Haddad, 2026-12-08, P1.',
          correct: true,
          why: 'It has a verb, one system, a measurable done condition that proves the page path, one owner, a date, and a priority.',
        },
        {
          id: 'b',
          text: 'Improve monitoring of the payments queue. Owner: payments team. P1.',
          correct: false,
          why: 'No done condition and no date. A team is not an owner, so nobody is responsible for closing it.',
        },
        {
          id: 'c',
          text: 'Add alerts for all payments metrics. Owner R. Haddad, 2026-12-08.',
          correct: false,
          why: 'It is not specific, and "all metrics" adds noise. There is no done condition that proves a page arrives.',
        },
        {
          id: 'd',
          text: 'Add a queue-age alert. Done when the rule is merged. Owner R. Haddad, 2026-12-08, P1.',
          correct: false,
          why: '"Merged" proves the rule exists, not that a page reaches a person. A route mismatch would pass this done condition.',
        },
      ],
      explanation: 'The done condition must prove the effect, not only the change. For an alert, the proof is a test page that arrives.',
    },
    {
      id: '33.3.r5',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'Each `orders-api` Pod has a pool of 50 connections to `pricing-service` and sends it 10 requests/s. An action item raises the client timeout from 3 s to 60 s. Then `pricing-service` stops responding. What happens to the pool of one Pod?',
      options: [
        {
          id: 'a',
          text: 'With 60 s, the pool is full after about 5 s, and later requests wait for a slot and fail. With 3 s, at most about 30 slots are in use, so the pool never fills.',
          correct: true,
          why: 'With no replies, slots in use = 10/s × timeout. With 3 s that is 30, below 50. With 60 s it is 600, so the 50 slots fill in 50 ÷ 10 = 5 s.',
        },
        {
          id: 'b',
          text: 'The pool fills after about 60 s, the length of the timeout.',
          correct: false,
          why: 'The timeout decides how long each slot is held, not how fast the slots fill. The slots fill in 50 ÷ 10 = 5 s.',
        },
        {
          id: 'c',
          text: 'The pool never fills, because the longer timeout gives the service time to recover.',
          correct: false,
          why: 'A longer timeout holds each slot longer. The pool fills, requests wait for it, and the outage spreads to the callers of `orders-api`.',
        },
        {
          id: 'd',
          text: 'Nothing changes, because the arrival rate is the same with both timeouts.',
          correct: false,
          why: 'The arrival rate is the same, but each slot is held 20 times longer. Little\'s Law gives 30 slots with 3 s and 600 slots with 60 s.',
        },
      ],
      explanation:
        'Little\'s Law: slots in use = arrival rate × hold time. A 60 s hold needs 600 slots at 10 requests/s, far above 50. The timeout item also breaks the deadline budget.',
    },
    {
      id: '33.3.r6',
      type: 'choice',
      exercise: 'recall',
      proofs: ['e'],
      prompt:
        'A team closes 95% of its action items on time, but the same contributing factor appears in four incidents this year. What does this show?',
      options: [
        {
          id: 'a',
          text: 'The items are too weak: they close, but they do not change the condition. Check the rung of the items for that repeat factor.',
          correct: true,
          why: 'A high closure rate with a repeat factor means that the closed items were documents, reminders, or repairs.',
        },
        {
          id: 'b',
          text: 'The team is doing well, because the closure rate is high.',
          correct: false,
          why: 'Closure measures follow-through, not effect. The repeat factor shows that the effect is missing.',
        },
        {
          id: 'c',
          text: 'The incidents are bad luck, because the items are closed.',
          correct: false,
          why: 'Four repeats of one factor are a pattern. Tagged factors show it in a query.',
        },
        {
          id: 'd',
          text: 'The team needs more items per postmortem.',
          correct: false,
          why: 'More weak items add work and no effect. One guard item on the repeat factor is worth more.',
        },
      ],
      explanation: 'Track the closure rate and the repeat factors together. Each one alone can hide the problem.',
    },
  ],
  checklist: [
    'Does each SEV1 or SEV2 postmortem have at least one eliminate or guard item?',
    'Is each item actionable, specific, and bounded, with one owner, a date, a priority, and a ticket?',
    'Does each item fix the class, or does it say why only the instance is fixed?',
    'Was each item reviewed as a change for timeout, retry, privilege, and noise risk?',
    'Does the team track closure by due date and repeats of the same factor?',
  ],
  glossary: [
    'effect-ladder',
    'eliminate-item',
    'guard-item',
    'detect-item',
    'limit-item',
    'document-item',
    'actionable-specific-bounded',
    'repair-item',
    'class-item',
    'closure-rate',
    'repeat-factor',
  ],
};
