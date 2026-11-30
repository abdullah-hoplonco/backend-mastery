import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'incident',
    term: 'Incident',
    definition:
      'An unplanned event that hurts users or puts data at risk, and that needs a coordinated response. It has a lead, a severity, a timeline, and an end.',
  },
  {
    id: 'declare-incident',
    term: 'Declare (an incident)',
    definition:
      'The act of saying "this is an incident" in the agreed channel, with a severity and a lead. Declare when users are affected, the scope is unknown, or more than one person must act.',
  },
  {
    id: 'incident-severity',
    term: 'Severity (SEV1–SEV3)',
    definition:
      'The class of an incident by impact: share of users, which flow, and data or security risk. It decides who is paged and how often updates go out.',
  },
  {
    id: 'incident-scribe',
    term: 'Scribe',
    definition:
      'The person who writes the incident timeline while it happens: UTC time, action, evidence, and actor. The lead decides; the scribe records.',
  },
  {
    id: 'first-mitigation',
    term: 'First mitigation',
    definition:
      'The first action that tries to stop the user impact. Usually it undoes the most recent change. It comes before root-cause work.',
  },
  {
    id: 'status-update',
    term: 'Status update',
    definition:
      'A short message to stakeholders during an incident. It states the impact, the actions so far, and the time of the next update.',
  },
  {
    id: 'time-to-detect',
    term: 'Time to detect',
    definition: 'The time from the first user-facing symptom to the alert. It measures the alerting, not the responders.',
  },
  {
    id: 'time-to-mitigate',
    term: 'Time to mitigate',
    definition: 'The time from the alert to the end of the user impact. It measures the response: diagnosis, decision, and action.',
  },
  {
    id: 'false-lead',
    term: 'False lead',
    definition:
      'A signal that looks like the cause but is not. You rule it out with evidence and record it, so that nobody checks it again.',
  },
  {
    id: 'contributing-factor',
    term: 'Contributing factor',
    definition:
      'A condition that let the trigger hurt users or made the impact larger, such as a timeout longer than the caller deadline. A postmortem names factors, not people.',
  },
  {
    id: 'blameless-language',
    term: 'Blameless language',
    definition:
      'Writing that describes what the system allowed, not who made a mistake. "The flag rollout had no guard" replaces "the pricing team broke checkout".',
  },
  {
    id: 'action-item',
    term: 'Action item',
    definition:
      'A follow-up task from a postmortem with an owner, a mechanism, and a date. A mechanism changes the system; "be more careful" is not a mechanism.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd25-incident-flow',
    title: 'From alert to recovery',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'al', kind: 'note', label: 'alert', sub: '14:01 UTC', col: 0, row: 0 },
      { id: 'de', kind: 'service', label: 'declare', sub: 'SEV2, lead', col: 1, row: 0 },
      { id: 'fc', kind: 'service', label: 'find change', sub: 'last 60 min', col: 2, row: 0 },
      { id: 'mi', kind: 'service', label: 'mitigate', sub: 'flag off', col: 3, row: 0 },
      { id: 've', kind: 'service', label: 'verify', sub: 'ratio < 0.5%', col: 3, row: 1 },
      { id: 'rs', kind: 'service', label: 'restart all', sub: 'wrong choice', col: 1, row: 1 },
      { id: 'pf', kind: 'note', label: 'pool full again', sub: 'in 2 minutes', col: 2, row: 1 },
    ],
    edges: [
      { id: 'f1', from: 'al', to: 'de', kind: 'sync' },
      { id: 'f2', from: 'de', to: 'fc', kind: 'sync' },
      { id: 'f3', from: 'fc', to: 'mi', kind: 'sync', label: 'flag 13:52' },
      { id: 'f4', from: 'mi', to: 've', kind: 'sync' },
      { id: 'f5', from: 'de', to: 'rs', kind: 'sync', label: 'skip checks' },
      { id: 'f6', from: 'rs', to: 'pf', kind: 'sync' },
    ],
    steps: [
      { caption: 'The alert fires. On-call reads the impact data.', active: ['al'] },
      { caption: 'On-call declares SEV2 and names one lead and one scribe.', active: ['al', 'de', 'f1'], packet: 'f1' },
      { caption: 'The first check finds the most recent change: a flag turned on at 13:52.', active: ['de', 'fc', 'f2'], packet: 'f2' },
      { caption: 'One change at a time: turn the flag off, and state the expected effect.', active: ['fc', 'mi', 'f3'], packet: 'f3' },
      { caption: 'Verify with the error ratio and the pool wait. Then record the result.', active: ['mi', 've', 'f4'], packet: 'f4' },
      {
        caption: 'The wrong path: a restart of all instances empties the pools, which fill again with slow calls.',
        active: ['de', 'rs', 'pf', 'f5', 'f6'],
        failed: ['rs', 'pf'],
      },
    ],
  },
  {
    id: 'd25-timeline',
    title: 'Incident timeline in UTC',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 't1', kind: 'note', label: '13:52 flag on', sub: '50% of traffic', col: 0, row: 0 },
      { id: 't2', kind: 'note', label: '13:55 symptom', sub: 'pricing p99 2.4 s', col: 1, row: 0 },
      { id: 't3', kind: 'note', label: '14:01 alert', sub: 'ratio 6.5%', col: 2, row: 0 },
      { id: 't4', kind: 'note', label: '14:04 ack', col: 3, row: 0 },
      { id: 't5', kind: 'note', label: '14:09 SEV2', sub: 'lead, scribe', col: 0, row: 1 },
      { id: 't6', kind: 'note', label: '14:12 CPU out', sub: 'false lead', col: 1, row: 1 },
      { id: 't7', kind: 'note', label: '14:15 flag off', col: 2, row: 1 },
      { id: 't8', kind: 'note', label: '14:19 recovered', sub: 'ratio < 0.5%', col: 3, row: 1 },
    ],
    edges: [
      { id: 'q1', from: 't1', to: 't2', kind: 'sync' },
      { id: 'q2', from: 't2', to: 't3', kind: 'sync', label: 'detect 6 min' },
      { id: 'q3', from: 't3', to: 't4', kind: 'sync' },
      { id: 'q4', from: 't4', to: 't5', kind: 'sync' },
      { id: 'q5', from: 't5', to: 't6', kind: 'sync' },
      { id: 'q6', from: 't6', to: 't7', kind: 'sync' },
      { id: 'q7', from: 't7', to: 't8', kind: 'sync' },
    ],
  },
  {
    id: 'd25-five-lines',
    title: 'The five-line postmortem',
    cols: 1,
    rows: 5,
    nodes: [
      { id: 'l1', kind: 'note', label: '1. Impact', sub: 'users, min, money', col: 0, row: 0 },
      { id: 'l2', kind: 'note', label: '2. Trigger', sub: 'the change', col: 0, row: 1 },
      { id: 'l3', kind: 'note', label: '3. Factors', sub: 'no names', col: 0, row: 2 },
      { id: 'l4', kind: 'note', label: '4. Detect, stop', sub: 'alert, action', col: 0, row: 3 },
      { id: 'l5', kind: 'note', label: '5. Action item', sub: 'owner, how, date', col: 0, row: 4 },
    ],
    edges: [
      { id: 'n1', from: 'l1', to: 'l2', kind: 'link' },
      { id: 'n2', from: 'l2', to: 'l3', kind: 'link' },
      { id: 'n3', from: 'l3', to: 'l4', kind: 'link' },
      { id: 'n4', from: 'l4', to: 'l5', kind: 'link' },
    ],
  },
];

export const lesson: Lesson = {
  id: '25.8',
  title: 'From alert to incident: declare, mitigate, record',
  minutes: 25,
  objectives: [
    'Set a severity from impact data, select the first mitigation, and write a timeline and a five-line postmortem for a drill incident.',
    'Rule out a false lead with evidence, and record it.',
    'Find blame language and a missing contributing factor in an agent-drafted five-line postmortem.',
  ],
  pretest: [
    {
      id: '25.8.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'Checkout errors rise to 6.5% at 13:55. A flag turned on at 13:52, and one node shows 92% CPU from a batch job. Which action most likely stops the impact first?',
      options: [
        {
          id: 'a',
          text: 'Turn the flag off, because it is the most recent change and it is reversible in a minute.',
          correct: true,
          why: 'The errors started 3 minutes after the flag change. Undoing the most recent change is fast, narrow, and safe to reverse.',
        },
        {
          id: 'b',
          text: 'Stop the batch job on the hot node.',
          correct: false,
          why: 'High CPU on one node does not explain errors on every node. Check the per-node error ratio before you act on it.',
        },
        {
          id: 'c',
          text: 'Restart all checkout instances.',
          correct: false,
          why: 'A restart does not remove the cause. If the flag path is slow, the pools fill again within minutes.',
        },
        {
          id: 'd',
          text: 'Wait for the root cause before any change.',
          correct: false,
          why: 'Users fail while you wait. Mitigate first, then find the root cause.',
        },
      ],
      explanation: 'Start with the most recent change. Rule out other signals with evidence before you act on them.',
    },
    {
      id: '25.8.p2',
      type: 'choice',
      exercise: 'recall',
      prompt: 'Which line belongs in a blameless postmortem?',
      options: [
        {
          id: 'a',
          text: 'The pricing client timeout was 30 s while the checkout deadline was 3 s, so slow calls held all pool connections.',
          correct: true,
          why: 'It names a system condition that let the trigger hurt users. A fix can change that condition.',
        },
        {
          id: 'b',
          text: 'The pricing team enabled the flag without testing.',
          correct: false,
          why: 'It names people and hides the system cause. People stop sharing facts when postmortems blame them.',
        },
        {
          id: 'c',
          text: 'Human error.',
          correct: false,
          why: 'It explains nothing. Ask what the system allowed and why the error reached users.',
        },
        {
          id: 'd',
          text: 'Engineers must be more careful with flags.',
          correct: false,
          why: '"Be careful" is not a mechanism. It changes nothing in the system.',
        },
      ],
      explanation: 'A blameless line describes a condition in the system that a change can remove.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'At 14:01 UTC, `CheckoutHighErrorRatio` fires: 6.5% of checkout requests fail, at 300 requests/s. At 13:52, a feature flag `new-pricing-engine` turned on for 50% of traffic.',
    },
    {
      kind: 'p',
      text: 'The dashboard shows `pricing-service` p99 at 2.4 s (normal 120 ms) and the `checkout-api` connection pool at 100% in use. One node also shows 92% CPU from a nightly batch job. You are on call.',
    },
  ],
  segments: [
    {
      id: '25.8.s1',
      heading: 'Declare and set severity',
      blocks: [
        {
          kind: 'p',
          text: '{{term:declare-incident|Declare}} an {{term:incident}} when users are affected, the scope is not known, or more than one person must act. Set the {{term:incident-severity|severity}} from impact data, not from feeling. When unsure, select the higher severity and lower it with evidence.',
        },
        {
          kind: 'table',
          head: ['Severity', 'Users affected', 'Flow', 'Who is paged'],
          rows: [
            ['SEV1', 'More than 25%, or data loss, or a security breach', 'Core flow down', 'On-call, incident lead, owners, leadership'],
            ['SEV2', '1% to 25%', 'Core flow fails, or a non-core flow is down', 'On-call, incident lead, owner of the suspect change'],
            ['SEV3', 'Under 1%, degraded', 'Little user impact', 'On-call, business hours'],
          ],
        },
        {
          kind: 'p',
          text: 'Name one {{term:incident-lead|incident lead}} who decides, and one {{term:incident-scribe|scribe}} who records. The lead sends a {{term:status-update|status update}} with impact, actions, and the time of the next update. The full role set is in 32.1.',
        },
      ],
    },
    {
      id: '25.8.s2',
      heading: 'Mitigate first, one change at a time',
      blocks: [
        {
          kind: 'p',
          text: 'The {{term:first-mitigation|first mitigation}} undoes the most recent change (05.6). Order the options by speed and risk: turn off the flag, roll back, move traffic, shed load. Scale out only when capacity is the cause.',
        },
        {
          kind: 'p',
          text: 'Make one change, state its expected effect, and check it before the next change. Two changes at once hide which one worked. A restart does not help when a slow dependency holds the connections: the pool fills again in minutes.',
        },
        { kind: 'diagram', diagramId: 'd25-incident-flow', caption: 'Step through the response. The last step is the wrong path.' },
        {
          kind: 'ask',
          question: 'One node has 92% CPU. How do you decide if it is the cause or a {{term:false-lead|false lead}}?',
          answer:
            'Compare the error ratio of the instance on that node with the instances on other nodes. If they are equal, the node is not the cause. Record the check, the time, and the result.',
        },
      ],
    },
    {
      id: '25.8.s3',
      heading: 'Record the timeline',
      blocks: [
        {
          kind: 'p',
          text: 'The {{term:incident-timeline|incident timeline}} has one line per event: UTC time, the event, the source of the evidence, and who acted. Include the trigger, the first symptom, the alert, the acknowledgment, the declaration, and each action with its result. Include the recovery and the false leads you ruled out.',
        },
        { kind: 'diagram', diagramId: 'd25-timeline', caption: 'Every time is UTC. The false lead has its own line.' },
        {
          kind: 'p',
          text: 'Two numbers come from it. {{term:time-to-detect|Time to detect}} runs from the first symptom to the alert: 13:55 to 14:01, 6 minutes. {{term:time-to-mitigate|Time to mitigate}} runs from the alert to recovery: 14:01 to 14:19, 18 minutes.',
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'Tools show times in different zones. A flag audit log in local time UTC+1 puts a 13:52 UTC change at 14:52, after the alert. Convert every time to UTC before you write it.',
        },
      ],
    },
    {
      id: '25.8.s4',
      heading: 'The five-line postmortem',
      blocks: [
        {
          kind: 'p',
          text: 'The {{term:five-line-postmortem|five-line postmortem}} is the short record. Line 3 lists each {{term:contributing-factor|contributing factor}} in {{term:blameless-language|blameless language}}. Line 5 has one {{term:action-item|action item}} with an owner, a mechanism, and a date. The full postmortem is in 33.1.',
        },
        { kind: 'diagram', diagramId: 'd25-five-lines', caption: 'Five lines, in this order.' },
        {
          kind: 'artifact',
          artifact: {
            title: 'Example: five-line postmortem',
            language: 'markdown',
            lines: [
              '1. Impact: 13:55–14:19 UTC (24 min), 6.5% of checkout requests failed, about 28,000 checkouts.',
              '2. Trigger: flag `new-pricing-engine` turned on for 50% of traffic at 13:52 UTC.',
              '3. Contributing factors: the new engine has p99 2.4 s; the pricing client timeout is 30 s under a 3 s',
              '   checkout deadline, so slow calls held every pool connection; the flag rollout went to 50% in one step.',
              '4. Detection and mitigation: error-ratio alert at 14:01 (6 min after the first symptom); flag off at 14:15.',
              '5. Action item: set the pricing client timeout to 800 ms with a cached-price fallback.',
              '   Owner: checkout team lead. Date: 2026-12-11.',
            ],
          },
        },
      ],
    },
  ],
  worked: {
    title: 'Set the severity for the drill incident',
    problem: [
      {
        kind: 'p',
        text: 'Use the impact data from the scenario: 6.5% of checkout requests fail at 300 requests/s. The other flows work. No data loss or security signal exists.',
      },
    ],
    steps: [
      { text: 'Read the impact: 6.5% of 300 requests/s is about 20 failed checkouts per second.', fade: 0 },
      { text: 'Classify the flow: checkout is a core flow.', fade: 0 },
      { text: 'Compare the share: 6.5% is between 1% and 25%.', fade: 1 },
      { text: 'Select SEV2, and name the on-call engineer as lead and the secondary as scribe.', fade: 1 },
      {
        text: 'State the condition to raise it: SEV1 if the ratio passes 25%, or if the failure spreads to the payment step.',
        fade: 2,
      },
      {
        text: 'Write the first status update: "SEV2: 6.5% of checkouts fail since 13:55 UTC. Lead: on-call. Next update 14:30 UTC."',
        fade: 0,
      },
    ],
    result:
      'SEV2, based on a core flow and a 6.5% failure share, with a stated condition to raise it. The mitigation, the timeline, and the postmortem are the drill below, with no hints.',
  },
  failureModes: [
    {
      title: 'Pool exhaustion from a slow dependency',
      symptom: 'Checkout fails for a share of users while `checkout-api` CPU is normal.',
      signals:
        '`checkout-api` pool in use 100% and pool wait p99 2.8 s. `pricing-service` p99 2.4 s. The pricing client timeout is 30 s while the checkout deadline is 3 s (05.5, 18.2). Errors began 3 minutes after the flag change.',
      fix: 'Turn off the flag. Later, set the client timeout under the caller deadline, and add a fallback price path.',
    },
    {
      title: 'Restart that does not fix',
      symptom: 'The incident seems to end, then comes back, and some users lose their checkout.',
      signals:
        'After a restart of all instances, the error ratio falls to 0.4% for 2 minutes, then returns to 6.5% as the pool fills again. About 2,000 in-flight requests fail at the restart.',
      fix: 'Remove the slow path first (flag off). Do not restart while the cause is still active.',
    },
    {
      title: 'False lead',
      symptom: 'Responders spend time on a signal that is not the cause.',
      signals:
        'One node is at 92% CPU from the nightly batch job. Its `checkout-api` instance has the same error ratio as the instances on other nodes.',
      fix: 'Take no action on it. Record "node CPU checked at 14:12 UTC, error ratio equal on all nodes, ruled out".',
    },
  ],
  drill: {
    id: '25.8.d',
    type: 'defect',
    exercise: 'review',
    proofs: ['b', 'e'],
    prompt:
      'An agent drafted the timeline and the five-line postmortem for the incident in this lesson. The alert, the dashboard export, and the flag audit log (local time UTC+1) were attached. Mark every line that blocks approval.',
    artifact: {
      title: 'incidents/2026-11-30-checkout-errors.md (agent draft)',
      language: 'markdown',
      lines: [
        '# Incident 2026-11-30: checkout errors (agent draft)',
        'Sources: Alertmanager, PagerDuty, checkout-api dashboard export, flag audit log.',
        '',
        '## Timeline',
        '- 14:01 UTC Alert CheckoutHighErrorRatio fires: 6.5% of checkout requests fail. (Alertmanager)',
        '- 14:04 UTC On-call acknowledges the page. (PagerDuty)',
        '- 14:09 UTC SEV2 declared. Lead: on-call primary. Scribe: on-call secondary.',
        '- 14:12 UTC Node ip-10-0-3-41 at 92% CPU (batch). checkout-api error ratio there equals other nodes: ruled out.',
        '- 14:15 UTC Flag new-pricing-engine turned off before root cause was confirmed. (flag audit log)',
        '- 14:19 UTC Error ratio under 0.5%. Stable for 10 minutes at 14:29.',
        '- 14:52 Flag new-pricing-engine set to 50% by the pricing team. (flag audit log)',
        '',
        '## Five-line postmortem',
        '1. Impact: 18 minutes, 6.5% of checkout requests failed, about 21,000 checkouts.',
        '2. Trigger: flag new-pricing-engine turned on for 50% of traffic.',
        '3. Contributing factors: the pricing team enabled the flag without testing.',
        '4. Detection and mitigation: the error-ratio alert fired at 14:01; the flag was turned off at 14:15.',
        '5. Action item: improve testing of pricing changes.',
      ],
    },
    defects: [
      {
        lines: [11, 14],
        title: 'Mixed time zones put the trigger after the alert and shorten the impact',
        why: 'The flag audit log is in UTC+1, so 14:52 is 13:52 UTC. The timeline shows the trigger 51 minutes after the alert. The impact starts at the alert, not at the first symptom at 13:55, so it misses 6 minutes and about 7,000 failed checkouts.',
        fix: 'Convert to UTC: "13:52 UTC flag set to 50%". Add "13:55 UTC pricing p99 2.4 s, first errors". Impact: 13:55–14:19 UTC, 24 minutes, about 28,000 checkouts.',
      },
      {
        lines: [16],
        title: 'Blame language, and the main contributing factor is missing',
        why: 'The line names a team and hides the system cause. The flag only made pricing slow. The pool filled because the pricing client timeout (30 s) was longer than the checkout deadline (3 s).',
        fix: 'Write the system conditions: "pricing client timeout 30 s under a 3 s deadline; no fallback price; one-step 50% rollout".',
      },
      {
        lines: [18],
        title: 'The action item has no owner, mechanism, or date',
        why: '"Improve testing" cannot be checked or closed. Nobody owns it, and nothing in the system changes.',
        fix: '"Set the pricing client timeout to 800 ms with a cached-price fallback. Owner: checkout team lead. Date: 2026-12-11."',
      },
    ],
    decoys: [
      {
        lines: [9],
        why: 'Turning the flag off before the root cause was confirmed is correct. Mitigation comes before root cause, and the flag is reversible.',
      },
      {
        lines: [8],
        why: 'Recording the false lead with its evidence is correct. It stops a second responder from checking it again.',
      },
    ],
    explanation:
      'The defects interact. The time-zone error hides the trigger and makes the impact smaller. The blame line then replaces the missing system factor, and the vague action item leaves the timeout unchanged. Approve the record only when it is in UTC, names system factors, and has one checkable action.',
  },
  retrieval: [
    {
      id: '25.8.r1',
      type: 'drill',
      exercise: 'drill',
      proofs: ['e', 'a'],
      prompt: 'Module failure drill. You are on call for `checkout-api` when `CheckoutHighErrorRatio` fires at 14:01 UTC. No hints.',
      steps: [
        {
          id: 's1',
          situation: [
            {
              kind: 'metric',
              chart: {
                title: 'checkout-api error ratio and request rate',
                unit: 'mixed',
                x: ['13:50', '13:53', '13:56', '13:59', '14:02'],
                series: [
                  { label: 'error ratio (%)', points: [0.2, 0.3, 4.8, 6.4, 6.5] },
                  { label: 'requests/s ÷ 100', points: [3, 3, 3, 3, 3] },
                ],
              },
            },
            { kind: 'p', text: 'Other flows (search, account, order history) are normal. No data-loss or security signal exists.' },
          ],
          prompt: 'What do you declare?',
          options: [
            {
              id: 'a',
              text: 'SEV2: a core flow fails for 6.5% of requests. Name a lead and a scribe, and state the condition for SEV1.',
              correct: true,
              why: 'The share is between 1% and 25% on a core flow. The condition to raise it keeps the severity honest.',
            },
            {
              id: 'b',
              text: 'SEV1: checkout is the most important flow.',
              correct: false,
              why: 'SEV1 needs more than 25% affected, data loss, or a breach. Over-declaring pages people who are not needed and weakens the scale.',
            },
            {
              id: 'c',
              text: 'SEV3: 93.5% of checkouts still work.',
              correct: false,
              why: 'About 20 checkouts per second fail. That is direct user and revenue impact on a core flow.',
            },
            {
              id: 'd',
              text: 'Do not declare yet: first find the cause.',
              correct: false,
              why: 'Users are affected now. Declare early, and lower the severity later if evidence supports it.',
            },
          ],
        },
        {
          id: 's2',
          situation: [
            {
              kind: 'metric',
              chart: {
                title: 'Dashboard rows 2 and 3',
                unit: 'mixed',
                x: ['13:50', '13:53', '13:56', '13:59', '14:02'],
                series: [
                  { label: 'pricing client p99 (s)', points: [0.12, 0.13, 2.3, 2.4, 2.4] },
                  { label: 'pool in use (% ÷ 10)', points: [3, 3, 9, 10, 10] },
                  { label: 'max node CPU (% ÷ 10)', points: [9.1, 9.2, 9.2, 9.2, 9.1] },
                ],
              },
            },
            {
              kind: 'artifact',
              artifact: {
                title: 'Flag audit log (converted to UTC)',
                language: 'log',
                lines: ['2026-11-30T13:52:07Z flag=new-pricing-engine rollout=0%->50% actor=deploy-bot ticket=PRC-412'],
              },
            },
          ],
          prompt: 'What is your first mitigation?',
          options: [
            {
              id: 'a',
              text: 'Turn off `new-pricing-engine`, and expect the pricing p99 and the pool use to fall within minutes.',
              correct: true,
              why: 'The flag changed 3 minutes before the errors, and pricing latency rose at the same time. It is the most recent change and the fastest undo.',
            },
            {
              id: 'b',
              text: 'Restart all `checkout-api` instances to clear the connection pool.',
              correct: false,
              why: 'The slow pricing path is still on. The new pools fill again within minutes, and the restart drops about 2,000 in-flight requests.',
            },
            {
              id: 'c',
              text: 'Drain the node with 92% CPU.',
              correct: false,
              why: 'The CPU was already 91% at 13:50, before the errors. Act on it only if the per-node error ratio shows it is different.',
            },
            {
              id: 'd',
              text: 'Scale out `checkout-api` by 50%.',
              correct: false,
              why: 'The pool waits on pricing, not on checkout CPU. More instances send more slow calls to `pricing-service`.',
            },
          ],
        },
        {
          id: 's3',
          situation: [
            {
              kind: 'table',
              head: ['Node', 'CPU', 'checkout-api error ratio'],
              rows: [
                ['ip-10-0-3-41', '92%', '6.6%'],
                ['ip-10-0-1-17', '38%', '6.4%'],
                ['ip-10-0-2-08', '41%', '6.5%'],
              ],
            },
          ],
          prompt: 'What do you record about the hot node?',
          options: [
            {
              id: 'a',
              text: '"14:12 UTC node ip-10-0-3-41 at 92% CPU from the batch job; error ratio equal on all nodes; ruled out."',
              correct: true,
              why: 'The evidence shows the node does not change the error ratio. The record saves the next responder from checking it again.',
            },
            {
              id: 'b',
              text: 'Nothing, because it is not the cause.',
              correct: false,
              why: 'An unrecorded false lead is checked again by the next person who joins. Record what you ruled out and why.',
            },
            {
              id: 'c',
              text: 'A contributing factor: high CPU on one node.',
              correct: false,
              why: 'The error ratio is the same on every node, so the CPU did not contribute.',
            },
            {
              id: 'd',
              text: 'An action item to stop all batch jobs.',
              correct: false,
              why: 'The evidence does not connect the batch job to this incident. An action item needs a proven link.',
            },
          ],
        },
        {
          id: 's4',
          situation: [
            {
              kind: 'metric',
              chart: {
                title: 'After the flag change at 14:15 UTC',
                unit: '%',
                x: ['14:13', '14:15', '14:17', '14:19', '14:21'],
                series: [{ label: 'error ratio', points: [6.5, 6.4, 1.9, 0.4, 0.3] }],
                threshold: { value: 0.5, label: 'verify target' },
              },
            },
            {
              kind: 'artifact',
              artifact: {
                title: 'checkout-api config (excerpt)',
                language: 'ts',
                lines: [
                  'export const CHECKOUT_DEADLINE_MS = 3_000;',
                  "export const pricingClient = new HttpClient({ baseUrl: PRICING_URL, timeoutMs: 30_000, pool: { max: 50 } });",
                ],
              },
            },
          ],
          prompt: 'Which contributing factor goes into line 3 of the postmortem?',
          options: [
            {
              id: 'a',
              text: 'The pricing client timeout is 30 s under a 3 s checkout deadline. Slow calls held all 50 pool connections after the request had failed.',
              correct: true,
              why: 'This is why a slow dependency became checkout failures. A timeout under the deadline frees the connection when the caller gives up (05.5, 18.2).',
            },
            {
              id: 'b',
              text: 'The pricing team turned on the flag.',
              correct: false,
              why: 'That is the trigger, written as blame. Line 3 is about the conditions that let the trigger hurt users.',
            },
            {
              id: 'c',
              text: 'The node CPU at 92%.',
              correct: false,
              why: 'It was ruled out with evidence in the previous step.',
            },
            {
              id: 'd',
              text: 'The alert fired 6 minutes after the first symptom.',
              correct: false,
              why: 'That belongs on line 4, detection. It did not make the impact possible.',
            },
          ],
        },
      ],
      debrief: [
        'Severity came from impact data: a core flow, 6.5% failing, with a condition to raise it.',
        'The first mitigation undid the most recent change. The restart and the scale-out would not remove the slow path.',
        'The hot node was a false lead. The per-node error ratio ruled it out, and the record says so.',
        'The main contributing factor is a client timeout longer than the caller deadline. The action item changes that.',
      ],
      explanation:
        'Declare from data, undo the latest change, prove false leads wrong with evidence, and record system factors. That is the Level 3 response loop.',
    },
    {
      id: '25.8.r2',
      type: 'written',
      exercise: 'spec',
      proofs: ['e', 'c'],
      prompt:
        'Facts of a checkout incident: flag `new-pricing-engine` went to 50%, `pricing-service` p99 rose to 2.4 s, and 6.5% of checkouts failed at 300 requests/s. The pricing client timeout is 30 s under a 3 s deadline. A node at 92% CPU was ruled out, and the flag was turned off. The timeline skeleton has the UTC times 13:52, 13:55, 14:01, 14:04, 14:09, 14:12, 14:15, and 14:19. For each time, write the event, the evidence source, and the actor. Then write the five-line postmortem.',
      modelAnswer: [
        '13:52 flag `new-pricing-engine` to 50% (flag audit log, deploy-bot). 13:55 pricing p99 2.4 s, first errors (dashboard). 14:01 alert fires (Alertmanager).',
        '14:04 ack (PagerDuty, on-call). 14:09 SEV2 declared, lead on-call, scribe secondary. 14:12 node CPU ruled out: error ratio equal on all nodes (dashboard, lead).',
        '14:15 flag off before root cause confirmed (flag audit log, lead). 14:19 ratio under 0.5%, stable to 14:29 (dashboard).',
        'Postmortem: 1 impact 13:55–14:19, 24 min, about 28,000 checkouts. 2 trigger: flag to 50% at 13:52. 3 factors: 30 s pricing timeout under 3 s deadline; no fallback; one-step 50% rollout.',
        '4 detection: alert 6 min after first symptom; mitigation: flag off at 14:15. 5 action: pricing timeout 800 ms with cached-price fallback, owner checkout team lead, date 2026-12-11.',
      ],
      rubric: [
        { id: 'r1', text: 'Every timeline line has a UTC time, an evidence source, and, for actions, an actor.' },
        { id: 'r2', text: 'The timeline records the false lead and how it was ruled out.' },
        { id: 'r3', text: 'The impact starts at the first symptom (13:55), not at the alert.' },
        { id: 'r4', text: 'Line 3 names the timeout under the deadline, with no names of people.' },
        { id: 'r5', text: 'Line 5 has one action item with an owner, a mechanism, and a date.' },
      ],
      passCount: 4,
      explanation:
        'The timeline is evidence, and the postmortem is a summary of it. Both use UTC, both name system conditions, and the action item changes the system.',
    },
    {
      id: '25.8.r3',
      type: 'order',
      exercise: 'order',
      proofs: ['e'],
      prompt: 'Put the steps of an incident response in order.',
      items: [
        { id: 'a', text: 'Acknowledge the page and read the impact data.' },
        { id: 'b', text: 'Declare the incident with a severity, a lead, and a scribe.' },
        { id: 'c', text: 'Find the most recent change in the last 60 minutes.' },
        { id: 'd', text: 'Undo that change, and state the expected effect.' },
        { id: 'e', text: 'Verify the recovery with a metric over a fixed time.' },
        { id: 'f', text: 'Write the timeline and the five-line postmortem.' },
      ],
      explanation: 'Declare early, mitigate before root cause, and verify before you write the record.',
    },
    {
      id: '25.8.r4',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        '`pricing-service` p99 is 2.4 s, and the `checkout-api` pool of 50 connections is full. The pricing client timeout is 30 s. A responder restarts all `checkout-api` instances. What does the error ratio do?',
      options: [
        {
          id: 'a',
          text: 'It falls to near zero for about 2 minutes, then returns to the old level as the new pools fill with slow pricing calls.',
          correct: true,
          why: 'The restart empties the pools but leaves the cause. New requests call the slow path, and each holds a connection for seconds.',
        },
        {
          id: 'b',
          text: 'It falls and stays low, because the pools are empty.',
          correct: false,
          why: 'Empty pools are a short state. The request rate fills them again in minutes.',
        },
        {
          id: 'c',
          text: 'It does not change at all.',
          correct: false,
          why: 'Fresh pools give a short relief. That relief can mislead the responder into thinking the restart worked.',
        },
        {
          id: 'd',
          text: 'It rises to 100% for the rest of the incident.',
          correct: false,
          why: 'Instances come back in seconds to a minute, and the system returns to the same partial failure.',
        },
      ],
      explanation: 'This is the "restart refills the pool" mistake. Remove the slow path first.',
    },
    {
      id: '25.8.r5',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['e', 'd'],
      prompt:
        'Timeline in UTC: trigger 13:52, first symptom 13:55, alert 14:01, acknowledgment 14:04, mitigation 14:15, recovery 14:19. What is the time to mitigate, in minutes?',
      unit: 'min',
      answer: 18,
      tolerance: { kind: 'abs', value: 1 },
      steps: [
        'Time to mitigate runs from the alert to the end of the user impact.',
        'Alert at 14:01, recovery at 14:19: 18 minutes.',
        'Time to detect, for comparison: first symptom 13:55 to alert 14:01, 6 minutes.',
      ],
      explanation:
        'The two numbers point to different fixes. Time to detect improves with better alerts. Time to mitigate improves with runbooks and fast, reversible actions.',
    },
  ],
  checklist: [
    'The severity is based on stated impact data, with a condition to raise it.',
    'The first mitigation undoes the most recent change, one change at a time.',
    'The timeline uses UTC only, with evidence and the actor for each line.',
    'The timeline records the false leads that were ruled out.',
    'The postmortem names contributing factors with no blame, and one action item with an owner, a mechanism, and a date.',
  ],
  glossary: [
    'incident',
    'declare-incident',
    'incident-severity',
    'incident-scribe',
    'first-mitigation',
    'status-update',
    'time-to-detect',
    'time-to-mitigate',
    'false-lead',
    'contributing-factor',
    'blameless-language',
    'action-item',
  ],
};
