import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'postmortem',
    term: 'Postmortem',
    definition:
      'The written record of an incident after it ends: summary, impact with numbers, timeline with evidence, detection, response, contributing factors, and action items. Its purpose is to prevent recurrence, not to assign fault.',
  },
  {
    id: 'postmortem-policy',
    term: 'Postmortem policy',
    definition:
      'The written rule that says which incidents need a postmortem. Typical triggers: SEV1 or SEV2, data loss, a security incident, or a manual mitigation. Others: a customer found it first, or one incident used more than 20% of the error budget.',
  },
  {
    id: 'postmortem-owner',
    term: 'Postmortem owner',
    definition:
      'The one person that the incident lead names at incident close. The owner drafts the postmortem, runs the review, and makes sure that each action item has a ticket. The owner is not the person to blame.',
  },
  {
    id: 'blameless-postmortem',
    term: 'Blameless postmortem',
    definition:
      'A postmortem that explains why each decision made sense at the time, and which system conditions let the failure happen. It names owners for the fixes, but it does not name a person or an agent as the cause.',
  },
  {
    id: 'local-rationality',
    term: 'Local rationality',
    definition:
      'The principle that people act on the information, goals, and time that they have at that moment. A postmortem asks "what made this action make sense then?", not "who made the mistake?".',
  },
  {
    id: 'hindsight-bias',
    term: 'Hindsight bias',
    definition:
      'The effect that makes the correct action look obvious after the outcome is known. It hides the signals that the responders had at the time, so the postmortem blames people and misses the system gaps.',
  },
  {
    id: 'incident-trigger',
    term: 'Trigger (incident)',
    definition:
      'The change or event that started the incident, such as a config change, a deploy, or a provider event. Different triggers can meet the same conditions later, so a trigger fix alone does not prevent recurrence.',
  },
  {
    id: 'contributing-condition',
    term: 'Condition (contributing factor)',
    definition:
      'A state of the system that let the trigger hurt users, such as a config path with no staged rollout. Conditions often exist for months before the trigger.',
  },
  {
    id: 'impact-amplifier',
    term: 'Amplifier (contributing factor)',
    definition:
      'A mechanism that made the impact larger after the trigger, such as an autoscaler that adds Pods that each open more database connections.',
  },
  {
    id: 'detection-delay',
    term: 'Detection delay',
    definition:
      'A contributing factor that made the time to detect longer, such as an alert with `for: 15m` or an alert route that sends no page.',
  },
  {
    id: 'contributing-factor-graph',
    term: 'Contributing-factor graph',
    definition:
      'A diagram that links the trigger, the conditions, the amplifiers, and the delays to the outcome. It shows that the outcome needs several factors at once, so you can remove more than one.',
  },
  {
    id: 'root-cause-fixation',
    term: 'Root-cause fixation',
    definition:
      'The habit of naming one root cause and one fix. It usually selects the trigger, leaves the conditions in place, and lets a different trigger cause the same outage.',
  },
  {
    id: 'incident-budget-share',
    term: 'Budget share (incident)',
    definition:
      'The failed requests of one incident divided by the error budget of the SLO window. Example: 240,000 failed ÷ 518,400 allowed in 30 days = 46%.',
    aws: 'Amazon CloudWatch Application Signals SLOs',
    gcp: 'Cloud Monitoring SLOs',
    azure: 'Azure Monitor managed service for Prometheus rules',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd33-1-lifecycle',
    title: 'From incident close to tracked action items',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'n1', kind: 'note', label: 'incident closed', sub: '10:31 UTC', col: 0, row: 0 },
      { id: 'n2', kind: 'client', label: 'owner named', sub: 'by incident lead', col: 1, row: 0 },
      { id: 'n3', kind: 'note', label: 'draft', sub: 'evidence, 2 days', col: 2, row: 0 },
      { id: 'n4', kind: 'service', label: 'review meeting', sub: 'by day 5', col: 2, row: 1 },
      { id: 'n5', kind: 'datastore', label: 'published', sub: 'postmortem repo', col: 1, row: 1 },
      { id: 'n6', kind: 'queue', label: 'items tracked', sub: 'tickets', col: 0, row: 1 },
    ],
    edges: [
      { id: 'e1', from: 'n1', to: 'n2', kind: 'sync' },
      { id: 'e2', from: 'n2', to: 'n3', kind: 'sync' },
      { id: 'e3', from: 'n3', to: 'n4', kind: 'sync' },
      { id: 'e4', from: 'n4', to: 'n5', kind: 'sync' },
      { id: 'e5', from: 'n5', to: 'n6', kind: 'sync' },
    ],
    steps: [
      { caption: 'The incident is resolved. The policy check runs now: does this incident meet a trigger?', active: ['n1'] },
      { caption: 'The incident lead names one owner before the channel closes. A team is not an owner.', active: ['n1', 'n2', 'e1'], packet: 'e1' },
      { caption: 'The owner drafts from evidence within 2 business days, while logs and memory are fresh.', active: ['n2', 'n3', 'e2'], packet: 'e2' },
      { caption: 'The review meeting checks facts, factors, and action items within 5 business days.', active: ['n3', 'n4', 'e3'], packet: 'e3' },
      { caption: 'The postmortem is published where other teams can search it.', active: ['n4', 'n5', 'e4'], packet: 'e4' },
      { caption: 'Each action item gets a ticket with an owner and a date. Only now is the postmortem done.', active: ['n5', 'n6', 'e5'], packet: 'e5' },
    ],
  },
  {
    id: 'd33-1-template',
    title: 'The full postmortem template',
    cols: 2,
    rows: 4,
    nodes: [
      { id: 't1', kind: 'note', label: '1. Summary', sub: '3 lines', col: 0, row: 0 },
      { id: 't2', kind: 'note', label: '2. Impact', sub: 'numbers + window', col: 0, row: 1 },
      { id: 't3', kind: 'note', label: '3. Timeline', sub: 'UTC + evidence', col: 0, row: 2 },
      { id: 't4', kind: 'note', label: '4. Detection', sub: 'time to detect', col: 0, row: 3 },
      { id: 't5', kind: 'note', label: '5. Response', sub: 'time to mitigate', col: 1, row: 0 },
      { id: 't6', kind: 'note', label: '6. Factors', sub: 'four groups', col: 1, row: 1 },
      { id: 't7', kind: 'note', label: '7. Well/poorly', sub: 'and where lucky', col: 1, row: 2 },
      { id: 't8', kind: 'note', label: '8. Action items', sub: 'owner, date', col: 1, row: 3 },
    ],
    edges: [
      { id: 'k1', from: 't1', to: 't2', kind: 'link' },
      { id: 'k2', from: 't2', to: 't3', kind: 'link' },
      { id: 'k3', from: 't3', to: 't4', kind: 'link' },
      { id: 'k5', from: 't5', to: 't6', kind: 'link' },
      { id: 'k6', from: 't6', to: 't7', kind: 'link' },
      { id: 'k7', from: 't7', to: 't8', kind: 'link' },
    ],
  },
  {
    id: 'd33-1-local-rationality',
    title: 'What the operator had at 10:06',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'i1', kind: 'note', label: 'dashboard', sub: 'latency up', col: 0, row: 0 },
      { id: 'i2', kind: 'note', label: 'runbook said', sub: 'scale out', col: 0, row: 1 },
      { id: 'i3', kind: 'note', label: 'time pressure', sub: '40% errors', col: 0, row: 2 },
      { id: 'op', kind: 'client', label: 'on-call', sub: 'operator', col: 1, row: 1 },
      { id: 'dc', kind: 'process', label: 'decision', sub: 'raise HPA min', col: 2, row: 1 },
      { id: 'oc', kind: 'note', label: 'outcome', sub: 'more connections', col: 3, row: 1 },
      { id: 'hv', kind: 'note', label: 'hindsight view', sub: '"obvious mistake"', col: 2, row: 2 },
    ],
    edges: [
      { id: 'a1', from: 'i1', to: 'op', kind: 'link' },
      { id: 'a2', from: 'i2', to: 'op', kind: 'link' },
      { id: 'a3', from: 'i3', to: 'op', kind: 'link' },
      { id: 'a4', from: 'op', to: 'dc', kind: 'sync' },
      { id: 'a5', from: 'dc', to: 'oc', kind: 'sync' },
      { id: 'a6', from: 'hv', to: 'dc', kind: 'link', label: 'judges' },
    ],
    steps: [
      { caption: 'The operator had three inputs: a latency graph, a runbook line, and 40% errors on a core flow.', active: ['i1', 'i2', 'i3', 'op', 'a1', 'a2', 'a3'] },
      { caption: 'With those inputs, scaling out was the documented action. The decision made sense locally.', active: ['op', 'dc', 'a4'], packet: 'a4' },
      { caption: 'The outcome was worse: each new Pod tried to open more database connections.', active: ['dc', 'oc', 'a5'], packet: 'a5' },
      {
        caption: 'Hindsight judges the decision with the outcome known. That view hides the runbook gap, which is the real fix.',
        active: ['hv', 'dc', 'a6'],
        failed: ['a6'],
      },
    ],
  },
  {
    id: 'd33-1-factor-graph',
    title: 'Contributing factors of the orders-api incident',
    cols: 3,
    rows: 5,
    groups: [{ id: 'gm', label: 'present for months', col: 0, row: 1, w: 1, h: 2 }],
    nodes: [
      { id: 'f1', kind: 'note', label: 'trigger', sub: 'pool max 200', col: 0, row: 0 },
      { id: 'f2', kind: 'note', label: 'no staged config', sub: 'all Pods at once', col: 0, row: 1 },
      { id: 'f3', kind: 'note', label: 'pool x Pods', sub: '6,000 > 2,000', col: 0, row: 2 },
      { id: 'f4', kind: 'process', label: 'HPA adds Pods', sub: 'amplifier', col: 0, row: 3 },
      { id: 'f5', kind: 'note', label: 'alert for: 15m', sub: 'detection delay', col: 0, row: 4 },
      { id: 'out', kind: 'note', label: '40% errors', sub: '50 minutes', col: 2, row: 2 },
    ],
    edges: [
      { id: 'c1', from: 'f1', to: 'out', kind: 'link', label: 'trigger' },
      { id: 'c2', from: 'f2', to: 'out', kind: 'link' },
      { id: 'c3', from: 'f3', to: 'out', kind: 'link', label: 'condition' },
      { id: 'c4', from: 'f4', to: 'out', kind: 'link', label: 'amplifier' },
      { id: 'c5', from: 'f5', to: 'out', kind: 'link', label: 'delay' },
    ],
    steps: [
      { caption: 'The trigger: an agent-written change sets the pool `max` to 200.', active: ['f1', 'out', 'c1'] },
      {
        caption: 'Two conditions let the trigger reach users. Config changes skip the staged rollout, and nothing compares pool size × Pods with `max_connections`.',
        active: ['gm', 'f2', 'f3', 'out', 'c2', 'c3'],
      },
      { caption: 'The amplifier: the HPA adds Pods, and each new Pod tries to open 200 more connections.', active: ['f4', 'out', 'c4'] },
      { caption: 'The delay: the alert waits 15 minutes in pending state before it pages.', active: ['f5', 'out', 'c5'] },
      {
        caption: 'Fix only the trigger, and both conditions stay. The next pool change on any service meets them again.',
        active: ['f1', 'f2', 'f3', 'gm'],
        failed: ['f2', 'f3'],
      },
    ],
  },
  {
    id: 'd33-1-impact-calc',
    title: 'Impact in numbers',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'v1', kind: 'note', label: '200 req/s', sub: 'request rate', col: 0, row: 0 },
      { id: 'v2', kind: 'note', label: '40% failed', sub: 'error ratio', col: 0, row: 1 },
      { id: 'v3', kind: 'note', label: '3,000 s', sub: '09:41 to 10:31', col: 0, row: 2 },
      { id: 'res', kind: 'note', label: '240,000 failed', sub: 'requests', col: 1, row: 1 },
      { id: 'bud', kind: 'note', label: '46% of budget', sub: '÷ 518,400 (30 d)', col: 2, row: 0 },
      { id: 'day', kind: 'note', label: '1.4% of day', sub: 'hides the impact', col: 2, row: 2 },
    ],
    edges: [
      { id: 'm1', from: 'v1', to: 'res', kind: 'sync' },
      { id: 'm2', from: 'v2', to: 'res', kind: 'sync' },
      { id: 'm3', from: 'v3', to: 'res', kind: 'sync' },
      { id: 'm4', from: 'res', to: 'bud', kind: 'sync', label: '÷ budget' },
      { id: 'm5', from: 'res', to: 'day', kind: 'sync', label: '÷ day total' },
    ],
    failures: ['m5'],
  },
];

export const lesson: Lesson = {
  id: '33.1',
  title: 'Blameless postmortems',
  minutes: 25,
  objectives: [
    'Write a postmortem with a timeline, contributing factors, and action items.',
    'Calculate the failed requests of an incident and its share of the 30-day error budget, and decide if the postmortem policy applies.',
    'Predict the recurrence when the action items fix only the trigger.',
  ],
  pretest: [
    {
      id: '33.1.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'An incident: 40% of requests fail for 50 minutes at 200 requests/s. The daily error ratio on the dashboard is 1.4%. The SLO is 99.9% of requests over 30 days. Which statement is correct?',
      options: [
        {
          id: 'a',
          text: 'The incident used about 46% of the 30-day error budget.',
          correct: true,
          why: '200 × 0.40 × 3,000 s = 240,000 failed requests. The budget is 200 × 2,592,000 s × 0.001 = 518,400. 240,000 ÷ 518,400 = 46%.',
        },
        {
          id: 'b',
          text: 'The incident was small: 1.4% of the day is close to normal noise.',
          correct: false,
          why: 'The daily ratio divides the incident by a full day of good traffic. The SLO counts failures against the 30-day budget, not against one day.',
        },
        {
          id: 'c',
          text: 'You cannot know the budget share without the number of users.',
          correct: false,
          why: 'This SLO counts requests, so the request rate and the window are enough. A user-based SLO needs user counts, but this one does not.',
        },
        {
          id: 'd',
          text: 'The incident used 14 times the daily budget, so the monthly budget is gone.',
          correct: false,
          why: '1.4% ÷ 0.1% = 14 compares with one day only. The 30-day budget is 30 times larger, so about half of it is left.',
        },
      ],
      explanation:
        'Calculate impact for the incident window, then divide by the budget of the SLO window. A daily average hides a short, severe incident.',
    },
    {
      id: '33.1.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A postmortem says: "Root cause: bad pool value. Action: revert." Config changes still reach all Pods at once, and no check compares pool size with `max_connections`. What is the most likely result in the next quarter?',
      options: [
        {
          id: 'a',
          text: 'A different service changes its pool size and causes the same outage.',
          correct: true,
          why: 'The revert removed only the trigger. The two conditions stay, so a new trigger meets them again.',
        },
        {
          id: 'b',
          text: 'No recurrence, because the bad value is gone.',
          correct: false,
          why: 'The bad value was one instance. Every service can make the same change through the same unguarded path.',
        },
        {
          id: 'c',
          text: 'Recurrence only if the same engineer makes the change again.',
          correct: false,
          why: 'The person is not the condition. Any author, human or agent, can push the same kind of change.',
        },
        {
          id: 'd',
          text: 'Recurrence only on `orders-api`.',
          correct: false,
          why: 'The conditions are shared: all services use the same config path and the same database limits.',
        },
      ],
      explanation:
        'A trigger fix prevents one repeat. A condition fix prevents a class of incidents. A useful postmortem has at least one condition fix.',
    },
    {
      id: '33.1.p3',
      type: 'choice',
      exercise: 'recall',
      prompt: 'What does "blameless" mean in a postmortem?',
      options: [
        {
          id: 'a',
          text: 'It explains why each decision made sense at the time, and names owners for the fixes.',
          correct: true,
          why: 'Blameless removes fault from the inquiry. It keeps ownership of the follow-up work.',
        },
        {
          id: 'b',
          text: 'Nobody owns anything, so nobody feels bad.',
          correct: false,
          why: 'With no owner, action items do not close. Blameless is about the cause, not about the follow-through.',
        },
        {
          id: 'c',
          text: 'The postmortem names the agent as the cause, because an agent has no feelings.',
          correct: false,
          why: '"The agent wrote a bad value" stops the inquiry. Ask why review, tests, and rollout let the value reach all Pods.',
        },
        {
          id: 'd',
          text: 'The postmortem leaves out the mistakes.',
          correct: false,
          why: 'Mistakes stay in the record as facts with times. The text explains the conditions around them.',
        },
      ],
      explanation: 'Blameless means: describe the system and the decisions, then assign owners to change the system.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'On 2026-11-24 at 09:40 UTC, an agent-written config change sets the `orders-api` database {{term:connection-pool|connection pool}} `max` from 20 to 200. The pool is fixed-size, so it keeps `max` connections open. The change reaches all 30 Pods at once. The Aurora writer has {{term:max-connections|max_connections}} 2,000.',
    },
    {
      kind: 'p',
      text: 'From 09:41, new connections fail with `FATAL: sorry, too many clients already`. 40% of order requests fail at 200 requests/s. Requests wait for connections, so the {{term:horizontal-pod-autoscaler|HPA}} adds Pods, and each new Pod opens more connections. The page fires at 09:58. The config revert at 10:31 ends the impact.',
    },
    {
      kind: 'p',
      text: 'You are the incident lead. The incident is closed. You must decide if it needs a {{term:postmortem}}, name the owner, and make sure the record prevents the next one.',
    },
  ],
  segments: [
    {
      id: '33.1.s1',
      heading: 'When to write, who owns it, and when it is done',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:postmortem-policy|postmortem policy}} removes the debate about which incidents get a postmortem. Write the triggers down, and check them when the incident closes.',
        },
        {
          kind: 'list',
          items: [
            'SEV1 or SEV2.',
            'Any data loss, or any security incident.',
            'A manual mitigation by on-call.',
            'A customer found the problem before an alert did.',
            'One incident used more than 20% of the {{term:error-budget|error budget}}, as the {{term:error-budget-policy|error-budget policy}} says.',
          ],
        },
        {
          kind: 'p',
          text: 'The {{term:incident-lead|incident lead}} names one {{term:postmortem-owner|postmortem owner}} at incident close. Example times: the draft in 2 business days, the review meeting in 5. The postmortem is done when it is published and each {{term:action-item|action item}} has a ticket.',
        },
        { kind: 'diagram', diagramId: 'd33-1-lifecycle', caption: 'Step through the life of a postmortem.' },
        {
          kind: 'ask',
          question: 'Why name the owner at incident close, and not at the next team meeting?',
          answer:
            'Evidence expires. Chat threads scroll away, and some audit data has a short retention. CloudTrail event history keeps 90 days of management events, and a log group can keep only 7 days. An owner named at close exports the evidence the same day.',
        },
      ],
    },
    {
      id: '33.1.s2',
      heading: 'The full template',
      blocks: [
        {
          kind: 'p',
          text: 'The {{term:five-line-postmortem|five-line postmortem}} from lesson 25.8 becomes the summary of the full template. Each section has a required number or a required link, so a reviewer can check it.',
        },
        {
          kind: 'table',
          head: ['Section', 'Required content'],
          rows: [
            ['Summary', '3 lines: what broke, for whom, what stopped it'],
            ['Impact', 'Users, requests, minutes, money, and the budget share, with the window for each number'],
            ['Timeline', 'UTC time, event, actor, evidence link per row, from the first symptom to the end of impact; each {{term:false-lead|false lead}} with the evidence that ruled it out'],
            ['Detection', '{{term:time-to-detect|Time to detect}}, and what found the problem: an alert, a person, or a customer'],
            ['Response and recovery', '{{term:time-to-mitigate|Time to mitigate}}, and the action that stopped the impact'],
            ['Contributing factors', 'Trigger, conditions, amplifiers, and delays'],
            ['Went well, went poorly, where we got lucky', 'Facts, not feelings; "lucky" names a risk that did not happen this time'],
            ['Action items', 'Verb, system, done condition, one owner, a date, a priority, a ticket'],
          ],
        },
        { kind: 'diagram', diagramId: 'd33-1-template', caption: 'Eight sections. Each has a number or a link that a reviewer can check.' },
        {
          kind: 'notice',
          level: 'caution',
          text: 'Build the {{term:incident-timeline|timeline}} from the alert history, the audit trail, and the chat log, all in UTC. A timeline from memory has rounded times and a wrong order of events.',
        },
      ],
    },
    {
      id: '33.1.s3',
      heading: 'Blameless: explain the decision, not the person',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:blameless-postmortem|blameless postmortem}} uses {{term:local-rationality|local rationality}}: people act on the information, goals, and time that they have. So ask "what made this action make sense at that time?". The answer points to a system gap that you can fix.',
        },
        {
          kind: 'p',
          text: '{{term:hindsight-bias|Hindsight bias}} makes the correct action look obvious after the outcome is known. At 10:06 the on-call engineer saw high latency, and the runbook said "scale out". Scaling out added Pods, and each Pod tried to open more connections. The fix is the runbook line, not the engineer.',
        },
        { kind: 'diagram', diagramId: 'd33-1-local-rationality', caption: 'The decision with the inputs that the operator had at that time.' },
        {
          kind: 'p',
          text: 'Blameless does not mean "no owner". People own the fixes and the follow-through. The same rule applies to an agent change. "The agent wrote a bad value" stops the inquiry. Ask why the review, the tests, and the rollout let the value reach all Pods.',
        },
        {
          kind: 'ask',
          question: 'The draft says "the reviewer approved the agent PR without checking the pool math". What is the blameless version?',
          answer:
            'State what the reviewer had: a one-line diff with no Pod count and no `max_connections` value next to it. No check compared the two. The factor is "the review had no data to compare pool size × Pods with the database limit".',
        },
      ],
    },
    {
      id: '33.1.s4',
      heading: 'Contributing factors, not one root cause',
      blocks: [
        {
          kind: 'p',
          text: 'Sort the {{term:contributing-factor|contributing factors}} into four groups. Each group asks a different question, so each group gives a different action item.',
        },
        {
          kind: 'list',
          items: [
            '{{term:incident-trigger|Trigger}}: the change or event that started it. Here: pool `max` 20 → 200 at 09:40.',
            '{{term:contributing-condition|Conditions}}: what let the trigger hurt users. Here: config changes skip the staged rollout, and 30 Pods × 200 = 6,000 possible connections against a limit of 2,000.',
            '{{term:impact-amplifier|Amplifiers}}: what made it larger. Here: the HPA added Pods, and the runbook said "scale out".',
            '{{term:detection-delay|Delays}}: what made detection or mitigation slow. Here: the alert had `for: 15m`, so the time to detect was 17 minutes.',
          ],
        },
        { kind: 'diagram', diagramId: 'd33-1-factor-graph', caption: 'A contributing-factor graph. Step 5 shows what a trigger-only fix leaves.' },
        {
          kind: 'p',
          text: 'A {{term:contributing-factor-graph|contributing-factor graph}} shows that the outcome needs several factors at once. {{term:root-cause-fixation|Root-cause fixation}} picks one of them, usually the trigger. Conditions often exist for months before the trigger, so the next different trigger meets the same conditions.',
        },
        {
          kind: 'ask',
          question: 'Which factor group gives the action item with the widest effect, and why?',
          answer:
            'Usually the conditions. A condition is shared by many future triggers. A CI check on pool size × Pods protects every service, while the revert protects only this one value.',
        },
      ],
    },
    {
      id: '33.1.s5',
      heading: 'Impact in numbers',
      blocks: [
        {
          kind: 'p',
          text: 'Failed requests = request rate × failed share × seconds. Then {{term:incident-budget-share|budget share}} = failed requests ÷ (requests in the {{term:slo-window|SLO window}} × (1 − SLO)). State the window for every number.',
        },
        { kind: 'diagram', diagramId: 'd33-1-impact-calc', caption: 'The same 240,000 failures, divided by two different totals.' },
        {
          kind: 'p',
          text: 'For `orders-api`: 200 × 0.40 × 3,000 s = 240,000 failed requests. In 30 days, 200 × 2,592,000 s = 518.4 M requests. At 99.9%, the budget is 518,400 failed requests, so the incident used 46%.',
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'A daily average hides the incident. 240,000 failures out of 17.3 M requests in the day is 1.4%. That number looks small, but the incident used almost half of the monthly budget in 50 minutes.',
        },
      ],
    },
  ],
  worked: {
    title: 'Write the impact, the factors, and the action items for orders-api',
    problem: [
      {
        kind: 'p',
        text: 'The timeline is prefilled from the evidence pack. Write the impact, the contributing factors, and three action items. The SLO is 99.9% of order requests over 30 days.',
      },
      {
        kind: 'artifact',
        artifact: {
          title: 'orders-api incident INC-4471, timeline (UTC, from evidence)',
          language: 'markdown',
          lines: [
            '| Time  | Event                                                           | Evidence                    |',
            '|-------|-----------------------------------------------------------------|-----------------------------|',
            '| 09:40 | Config change: orders-api pool.max 20 -> 200, rollout=all        | config-service audit event  |',
            '| 09:41 | First errors: FATAL: sorry, too many clients already; ratio 38%  | Loki query, Grafana panel   |',
            '| 09:43 | OrdersHighErrorRate pending (ratio > 5%, for: 15m)               | Alertmanager history        |',
            '| 09:47 | HPA 30 -> 36 Pods (http_requests_in_flight above target)         | HPA events                  |',
            '| 09:58 | OrdersHighErrorRate fires, page to orders on-call; ack 09:59     | Alertmanager, pager log     |',
            '| 10:06 | On-call raises HPA minReplicas to 45 (runbook: "scale out")      | kubectl audit event         |',
            '| 10:14 | SEV2 declared, incident lead named                               | incident channel            |',
            '| 10:27 | Config change at 09:40 found in the config-service audit log     | incident channel            |',
            '| 10:31 | Config reverted: pool.max 200 -> 20                              | config-service audit event  |',
            '| 10:33 | Error ratio below 0.5%                                           | Grafana panel               |',
          ],
        },
      },
    ],
    steps: [
      {
        text: 'Failed requests: 200 requests/s × 0.40 × 3,000 s (09:41 to 10:31) = 240,000.',
        fade: 1,
      },
      {
        text: 'Budget: 200 × 2,592,000 s = 518.4 M requests in 30 days. At 99.9%, the budget is 518,400. The incident used 46%, which is above 20%. The policy needs a postmortem with an action item.',
        fade: 1,
      },
      {
        text: 'Mark the trigger: the pool change at 09:40, from an agent-written PR.',
        fade: 0,
      },
      {
        text: 'Mark the conditions. Config changes skip the staged rollout of lesson 27.6. And 30 Pods × 200 = 6,000 possible connections against a limit of 2,000, with no check that compares them.',
        fade: 0,
      },
      {
        text: 'Mark the amplifier and the delays. The HPA added Pods, and the runbook said "scale out". The alert had `for: 15m`, so the time to detect was 17 minutes (09:41 to 09:58). The change was found at 10:27, 29 minutes after the page.',
        fade: 2,
      },
      {
        text: 'Write three action items with an owner, a mechanism, and a date. (1) A CI check rejects pool `max` × HPA `maxReplicas` above 80% of `max_connections`. (2) Config changes use the staged rollout. (3) A {{term:burn-rate|burn-rate}} page replaces the 15-minute threshold alert.',
        fade: 0,
      },
    ],
    result:
      'Impact: 240,000 failed order requests in 50 minutes, 46% of the 30-day budget, so the policy applies. Two of the three action items address conditions, so they protect every service, not only this value.',
  },
  failureModes: [
    {
      title: 'No postmortem, or a late one',
      symptom: 'Incidents close with no record. The same factor causes new incidents, and nobody connects them.',
      signals:
        'The team has 12 SEV2 incidents in a quarter and 4 postmortems. The factor "config change skipped the rollout" appears in three incident tickets. Two drafts are older than 30 days.',
      fix: 'Write a policy with triggers. The incident lead names an owner at incident close. Track the draft and review dates like any other ticket.',
    },
    {
      title: 'One root cause and one fix',
      symptom: 'The postmortem says "Root cause: bad pool value. Action: revert." Five weeks later, a different service raises its pool and repeats the outage.',
      signals:
        'The factors section has one line. Every action item touches the trigger. The second incident has the same Aurora log line, `FATAL: sorry, too many clients already`.',
      fix: 'List factors in the four groups. At least one action item must address a condition, not the trigger.',
    },
    {
      title: 'A timeline from memory',
      symptom: 'The review meeting argues about the order of events, and the time to detect is wrong.',
      signals:
        'Times are rounded to 5 minutes. Rows have no evidence links. A row says the HPA scaled after the page, but the HPA events show 09:47, before it.',
      fix: 'Build the timeline from the alert history, the audit trail, and the chat log, all in UTC. Export the evidence into the record before it expires.',
    },
  ],
  drill: {
    id: '33.1.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'e'],
    prompt:
      'An agent drafted the postmortem for INC-4471 and attached the evidence pack. Review the draft against the evidence. Mark the lines that must change before you publish.',
    artifact: {
      title: 'postmortems/2026-11-24-orders-api.md (agent draft) + evidence pack',
      language: 'markdown',
      lines: [
        '# Postmortem: orders-api connection failures (DRAFT)',
        'Incident: INC-4471 | SEV2 | Owner: M. Chen | Review: 2026-11-28',
        '',
        '## Summary',
        'A config change raised the orders-api pool max from 20 to 200 on all Pods.',
        'Aurora rejected new connections. A config revert at 10:31 UTC ended the impact.',
        '',
        '## Impact',
        '- About 1.4% of order requests failed on 2026-11-24 (240,000 of 17.3 M).',
        '- Error-budget use is below the 20% policy trigger, so no action item is required.',
        '- Duration: 33 minutes (09:58 to 10:31 UTC).',
        '',
        '## Timeline (UTC)',
        '| 09:58 | OrdersHighErrorRate fires, page to orders on-call; ack 09:59 | Alertmanager |',
        '| 10:06 | On-call raises HPA minReplicas to 45 per runbook             | kubectl audit |',
        '| 10:14 | SEV2 declared                                                | channel |',
        '| 10:22 | Pool config: DB_POOL_MAX=200 DATABASE_URL=postgres://orders:p4Rk9vQ2xL@orders-db.cluster-c9x2.eu-west-1.rds.amazonaws.com:5432/orders | config event |',
        '| 10:31 | Config reverted to pool.max 20                               | config event |',
        '| 10:33 | Error ratio below 0.5%                                       | Grafana |',
        '',
        '## Detection',
        'Time to detect: 1 minute. The page fired, and on-call acknowledged at 09:59.',
        '',
        '## Contributing factors',
        '- Trigger: pool.max 20 -> 200 from PR #1182 (agent-authored, one approval).',
        '- Condition: config changes go to all Pods at once, with no staged rollout.',
        '- Condition: no check compares pool max x HPA maxReplicas with max_connections.',
        '- Amplifier: the HPA scales on in-flight requests and added Pods.',
        '',
        '## What went well',
        '- On-call reverted the config before the root cause was confirmed.',
        '',
        '--- Evidence pack ---',
        'alertmanager: OrdersHighErrorRate state=pending activeAt=2026-11-24T09:43:00Z',
        'alertmanager: OrdersHighErrorRate state=firing startsAt=2026-11-24T09:58:00Z receiver=orders-pager',
        'config-audit: 2026-11-24T09:40:12Z PUT orders-api/db pool.max 20->200 rollout=all pr=1182',
        'grafana orders-api error ratio (1 min): 09:39 0.1% | 09:41 38% | 09:50 41% | 10:10 40% | 10:30 39% | 10:32 0.4%',
        'hpa events: 09:47 New size: 36 | 10:06 New size: 45 | 10:10 New size: 48',
      ],
    },
    defects: [
      {
        lines: [9, 10],
        title: 'The impact uses the wrong denominator and hides a policy trigger',
        why: 'The draft divides by the requests of the whole day. The Grafana snapshot (line 37) shows about 40% errors from 09:41 to 10:31. 240,000 failures against a 30-day budget of 518,400 is 46%, which is above the 20% trigger. The claim "no action item is required" is false.',
        fix: 'State the impact for the incident window: 40% of order requests failed for 50 minutes, 240,000 requests. State the budget share with its window: 46% of the 30-day budget. Apply the policy.',
      },
      {
        lines: [11, 14, 22],
        title: 'The timeline starts at the page and hides the 17-minute detection delay',
        why: 'The evidence shows the config change at 09:40 (line 36), the first errors at 09:41 (line 37), and the alert pending from 09:43 (line 34). The draft starts at 09:58, so the duration, the time to detect, and the factor "alert for: 15m" all disappear.',
        fix: 'Add rows for 09:40 (trigger), 09:41 (first symptom), 09:43 (pending), and 09:47 (HPA). Time to detect is 17 minutes. The impact lasts 50 minutes. Add the alert delay as a factor.',
      },
      {
        lines: [17],
        title: 'A database password is in the timeline',
        why: 'The row pastes `DATABASE_URL` with the `orders` user password. The postmortem repository has wide read access, so this is a credential exposure.',
        fix: 'Replace the row with "pool.max changed 20 → 200 (config-service audit event)". Rotate the `orders` database password now, because the draft was already shared.',
      },
    ],
    decoys: [
      {
        lines: [2],
        why: 'Naming the postmortem owner is correct. Blameless means no person is named as the cause. The fixes still need one owner.',
      },
      {
        lines: [31],
        why: 'This is correct. Mitigation comes before root cause, and the revert was the fastest reversible action.',
      },
    ],
    explanation:
      'Each defect is visible only when you compare the draft with the evidence pack. The draft is fluent and its numbers are true, but it picks the wrong denominator and the wrong start time. Check every number and every time against its evidence row.',
  },
  retrieval: [
    {
      id: '33.1.r1',
      type: 'written',
      exercise: 'spec',
      proofs: ['e', 'c'],
      prompt:
        'Write the full postmortem for INC-4471 (`orders-api`, pool `max` 20 → 200). The artifact gives the timeline times. Write each section of the template. Add an evidence link to each timeline row, and one false-lead row at 10:19.',
      artifact: {
        title: 'INC-4471 facts (UTC)',
        language: 'text',
        lines: [
          '09:40 config change pool.max 20 -> 200, rollout=all, PR #1182 (agent-authored)',
          '09:41 first errors, ratio 38%; Aurora max_connections 2,000; 30 Pods',
          '09:43 alert pending (ratio > 5%, for: 15m); 09:47 HPA 30 -> 36',
          '09:58 page; 09:59 ack; 10:06 HPA min raised to 45 (runbook "scale out")',
          '10:14 SEV2 declared',
          '10:19 AWS Health shows an Aurora maintenance notice for this cluster, scheduled for 2026-12-02',
          '10:27 change found; 10:31 revert; 10:33 ratio < 0.5%',
          'Traffic 200 req/s; SLO 99.9% of order requests over 30 days',
        ],
      },
      modelAnswer: [
        'Summary: a pool change to 200 on all 30 Pods needed 6,000 connections against 2,000. 40% of order requests failed for 50 minutes. A config revert stopped it.',
        'Impact: 240,000 failed order requests, 09:41–10:31 UTC. 46% of the 30-day error budget (518,400). Policy trigger: above 20%, and SEV2.',
        'Timeline: each row with its evidence (config-service audit event, Loki query, Alertmanager history, HPA events, kubectl audit event, channel). 10:19 false lead: AWS Health notice is for a maintenance window next week, ruled out by the event date.',
        'Detection 17 min (09:41 to 09:58), found by the error-ratio alert. Mitigation 33 min after the page (10:31), by the config revert.',
        'Factors: trigger pool max 200. Conditions: no staged config rollout; no check of pool × maxReplicas against max_connections. Amplifiers: HPA scale-out, runbook "scale out". Delays: for: 15m; the change was hard to find (29 min).',
        'Action items: CI check pool × maxReplicas ≤ 80% of max_connections (M. Chen, 2026-12-15, P1). Staged rollout for config (S. Okafor, 2027-01-20, P1). Burn-rate page replaces the threshold alert (R. Haddad, 2026-12-08, P1).',
      ],
      rubric: [
        { id: 'r1', text: 'The impact has numbers for the incident window, and the budget share names the 30-day window.' },
        { id: 'r2', text: 'Every timeline row has a UTC time and an evidence link, and the false lead is recorded with the evidence that ruled it out.' },
        { id: 'r3', text: 'Detection (17 minutes) and mitigation times are stated, with what found the problem and what stopped it.' },
        { id: 'r4', text: 'The factors cover the trigger, the conditions, the amplifiers, and the delays.' },
        { id: 'r5', text: 'No line names a person or an agent as the cause.' },
        { id: 'r6', text: 'At least one action item addresses a condition and has an owner, a mechanism, and a date.' },
      ],
      passCount: 5,
      explanation:
        'A postmortem passes review when each claim has evidence, the numbers have windows, and at least one action item changes a condition. The 10:19 row shows a false lead with the evidence that ruled it out.',
    },
    {
      id: '33.1.r2',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d', 'e'],
      prompt:
        '`checkout-api` serves 150 requests/s. During an incident, 30% of its requests fail for 40 minutes. The SLO is 99.9% of requests over 30 days. What percentage of the 30-day error budget did the incident use?',
      unit: '%',
      answer: 27.8,
      tolerance: { kind: 'ratio', factor: 1.2 },
      steps: [
        'Failed requests: 150 × 0.30 × 2,400 s = 108,000.',
        'Requests in 30 days: 150 × 2,592,000 s = 388.8 M.',
        'Budget: 388.8 M × 0.001 = 388,800 failed requests.',
        'Share: 108,000 ÷ 388,800 = 27.8%. This is above 20%, so the policy needs a postmortem with an action item.',
      ],
      explanation:
        'The request rate cancels out: share = failed ratio × incident seconds ÷ (window seconds × (1 − SLO)). Here 0.30 × 2,400 ÷ (2,592,000 × 0.001) = 27.8%.',
    },
    {
      id: '33.1.r3',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'After a pool incident, the team ships two action items: revert the pool value, and add a line to the runbook. Config changes still reach all Pods at once. Twenty services use the same config path. What do you predict?',
      options: [
        {
          id: 'a',
          text: 'A pool change on another service causes the same outage, and the runbook line does not stop it.',
          correct: true,
          why: 'Both items leave the conditions in place. A runbook helps only after the page, and the change still reaches all Pods at once.',
        },
        {
          id: 'b',
          text: 'No repeat, because the runbook now explains the risk.',
          correct: false,
          why: 'A runbook is read during an incident, not during a code review. It does not block the next bad value.',
        },
        {
          id: 'c',
          text: 'A repeat only on the same service.',
          correct: false,
          why: 'The condition is shared by all twenty services, so any one of them can trigger it.',
        },
        {
          id: 'd',
          text: 'A repeat only if an agent writes the change.',
          correct: false,
          why: 'The author does not matter. A human change takes the same unguarded path.',
        },
      ],
      explanation: 'Predict recurrence from the conditions that remain, not from the trigger that was fixed.',
    },
    {
      id: '33.1.r4',
      type: 'order',
      exercise: 'order',
      proofs: ['e'],
      prompt: 'Put the postmortem steps in order, from incident close to done.',
      items: [
        { id: 'a', text: 'Check the incident against the postmortem policy triggers.' },
        { id: 'b', text: 'Name one postmortem owner before the incident channel closes.' },
        { id: 'c', text: 'Export the evidence: alert history, audit events, chat log, metric snapshots.' },
        { id: 'd', text: 'Draft the timeline in UTC from the evidence, from the first symptom.' },
        { id: 'e', text: 'Write the factors in four groups and the action items.' },
        { id: 'f', text: 'Review, publish, and create a ticket for each action item.' },
      ],
      explanation: 'Evidence comes before the draft, and the draft comes before the factors. The postmortem is done only when each action item has a ticket.',
    },
    {
      id: '33.1.r5',
      type: 'defect',
      exercise: 'review',
      proofs: ['b'],
      prompt:
        'Review this contributing-factors section from a postmortem of a cache incident. Mark the lines that block approval.',
      artifact: {
        title: 'postmortems/2026-10-02-catalog-cache.md (excerpt)',
        language: 'markdown',
        lines: [
          '## Contributing factors',
          '- Trigger: a Redis node failover at 03:12 UTC (AWS Health event, ElastiCache).',
          '- Root cause: the failover. No other factors.',
          '- The catalog-api cache client had no timeout, so requests waited 30 s.',
          '',
          '## Action items',
          '- Set the cache client timeout to 50 ms with a database fallback. Owner: L. Park. Due 2026-10-20. P1.',
          '- Engineers must remember to check timeouts in reviews.',
          '- Owner of the incident record: L. Park.',
        ],
      },
      defects: [
        {
          lines: [3],
          title: 'Root-cause fixation on a provider event',
          why: 'A failover is a normal event. The design decided how much it hurt users: line 4 shows a condition, a missing timeout. "No other factors" also skips the detection and mitigation questions.',
          fix: 'Remove the line. List the conditions, the amplifiers, and the delays, with evidence for each.',
        },
        {
          lines: [8],
          title: 'An action item that depends on memory',
          why: 'It has no system, no owner, no date, and no done condition. It changes nothing, so the next review misses the timeout again.',
          fix: 'Replace it with a guard: a lint rule that fails the build when a cache or HTTP client has no timeout. Give it an owner and a date.',
        },
      ],
      decoys: [
        {
          lines: [2],
          why: 'A provider event is a valid trigger row with an evidence link. It is wrong only as the full factor list.',
        },
        {
          lines: [9],
          why: 'Naming the record owner is correct. Blameless does not mean "no owner".',
        },
      ],
      explanation:
        'A provider event is evidence for one timeline row. Your design decided how much the event hurt users, so the factors must include your own conditions.',
    },
    {
      id: '33.1.r6',
      type: 'choice',
      exercise: 'recall',
      proofs: ['e'],
      prompt: 'A reviewer reads: "On-call should have seen that scaling out would add connections." Which concept does this line show, and what is the fix?',
      options: [
        {
          id: 'a',
          text: 'Hindsight bias. Rewrite it as what on-call saw (latency up, runbook said "scale out"), and fix the runbook.',
          correct: true,
          why: 'The line judges the decision with the outcome known. The inputs at the time explain the decision and point to the runbook gap.',
        },
        {
          id: 'b',
          text: 'Local rationality. Keep it, because it explains the decision.',
          correct: false,
          why: 'Local rationality asks why the action made sense then. This line says the opposite: it says the action was wrong.',
        },
        {
          id: 'c',
          text: 'A detection delay. Move it to the detection section.',
          correct: false,
          why: 'The line is about a mitigation decision, not about the time to detect.',
        },
        {
          id: 'd',
          text: 'It is acceptable, because it names no person.',
          correct: false,
          why: '"On-call" is one person in that hour. "Should have" is a counterfactual that blames that person.',
        },
      ],
      explanation: 'Replace "should have" with the inputs the person had. The gap in those inputs is the action item.',
    },
  ],
  checklist: [
    'Does the incident meet a policy trigger, and is one owner named?',
    'Does the impact state numbers for the incident window, and the SLO window for the budget share?',
    'Does every timeline row have a UTC time and an evidence link, starting at the first symptom?',
    'Do the contributing factors cover the trigger, the conditions, the amplifiers, and the delays?',
    'Is the text free of blame, for people and for agents?',
    'Is the text free of credentials and personal data?',
  ],
  glossary: [
    'postmortem',
    'postmortem-policy',
    'postmortem-owner',
    'blameless-postmortem',
    'local-rationality',
    'hindsight-bias',
    'incident-trigger',
    'contributing-condition',
    'impact-amplifier',
    'detection-delay',
    'contributing-factor-graph',
    'root-cause-fixation',
    'incident-budget-share',
  ],
};
