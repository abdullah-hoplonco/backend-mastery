import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'sli-basis',
    term: 'SLI basis (requests or attempts)',
    definition:
      'The unit that an impact number counts: user requests (the first attempt of each call) or attempts (every retry too). A postmortem states it, because retries can multiply the attempts several times.',
    aws: 'ALB access logs, CloudWatch Application Signals SLOs',
    gcp: 'Cloud Load Balancing logs, Cloud Monitoring SLOs',
    azure: 'Application Gateway logs, Azure Monitor',
  },
  {
    id: 'self-score-calibration',
    term: 'Self-score calibration',
    definition:
      'The comparison of your own rubric score with a model score for the same work. A difference of more than one item shows the rubric items that you do not yet judge correctly.',
  },
  {
    id: 'capstone-postmortem-rubric',
    term: 'Capstone postmortem rubric',
    definition:
      'The 7-item rubric for the capstone postmortem. It checks the summary, the impact with its basis and windows, the timeline, and the four factor groups. It also checks blame, rated action items, and detection and mitigation times. Pass: 5 of 7.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd37-6-log-to-timeline',
    title: 'From the action log to the timeline',
    cols: 3,
    rows: 6,
    nodes: [
      { id: 'sli', kind: 'datastore', label: 'SLI metrics', sub: 'first attempts', col: 0, row: 0 },
      { id: 'log', kind: 'datastore', label: 'action log', sub: 'IC rows, 37.5', col: 0, row: 1 },
      { id: 'ev', kind: 'datastore', label: 'evidence pack', sub: 'CloudTrail, CD', col: 0, row: 3 },
      { id: 'tm', kind: 'note', label: 'key times', sub: '7 / 15 / 45 min', col: 0, row: 5 },
      { id: 't1', kind: 'note', label: '14:02 symptom', sub: 'added from SLI', col: 2, row: 0 },
      { id: 't2', kind: 'note', label: '14:09 page', sub: 'detection', col: 2, row: 1 },
      { id: 't3', kind: 'note', label: '14:13 ruled out', sub: 'false leads', col: 2, row: 2 },
      { id: 't4', kind: 'note', label: '14:17 limit', sub: 'T-0417 search', col: 2, row: 3 },
      { id: 't5', kind: 'note', label: '14:25 shed', sub: 'retries off, 429', col: 2, row: 4 },
      { id: 't6', kind: 'note', label: '14:47 resolved', sub: 'SLO criteria', col: 2, row: 5 },
    ],
    edges: [
      { id: 'e1', from: 'sli', to: 't1', kind: 'sync', label: 'first symptom' },
      { id: 'e2', from: 'log', to: 't2', kind: 'sync', label: 'page ack' },
      { id: 'e3', from: 'ev', to: 't3', kind: 'sync', label: 'ruled out' },
      { id: 'e4', from: 'log', to: 't4', kind: 'sync' },
      { id: 'e5', from: 'log', to: 't5', kind: 'sync' },
      { id: 'e6', from: 'log', to: 't6', kind: 'sync' },
    ],
    steps: [
      {
        caption: 'The app turns each action log row into a timeline row, with its UTC time and an evidence link.',
        active: ['log', 't2', 't4', 't5', 't6', 'e2', 'e4', 'e5', 'e6'],
        packet: 'e4',
      },
      {
        caption: 'The log starts at the page. Add the first symptom from the SLI metrics: 14:02, seven minutes earlier.',
        active: ['sli', 't1', 'e1'],
        packet: 'e1',
      },
      {
        caption: 'Add the false leads and the evidence that ruled them out. They show where the response spent its time.',
        active: ['ev', 't3', 'e3'],
        packet: 'e3',
      },
      {
        caption: 'Read the key times from the first symptom: detection 7 minutes, first effective mitigation 15 minutes, resolution 45 minutes.',
        active: ['tm', 't1', 't2', 't4', 't6'],
      },
    ],
  },
  {
    id: 'd37-6-factor-graph',
    title: 'Contributing factors of the records-saas incident',
    cols: 3,
    rows: 6,
    nodes: [
      { id: 'tr', kind: 'note', label: 'bulk sync', sub: 'trigger, 1,800/s', col: 0, row: 0 },
      { id: 'ban', kind: 'note', label: 'ban bulk syncs', sub: 'agent draft', col: 1, row: 0 },
      { id: 'c1', kind: 'note', label: 'limit 2,000/s', sub: '1/3 of capacity', col: 0, row: 1 },
      { id: 'c2', kind: 'note', label: 'shared reader', sub: 'all tenants', col: 0, row: 2 },
      { id: 'c3', kind: 'note', label: 'no concurrency', sub: 'limit per tenant', col: 0, row: 3 },
      { id: 'am', kind: 'note', label: 'retries 4 × 3', sub: 'no jitter', col: 0, row: 4 },
      { id: 'de', kind: 'note', label: 'attempts unseen', sub: 'delay: 15 min', col: 0, row: 5 },
      { id: 'out', kind: 'note', label: '45 min SLO burn', sub: '10.6% of budget', col: 2, row: 2 },
    ],
    edges: [
      { id: 'f1', from: 'tr', to: 'out', kind: 'link', label: 'trigger' },
      { id: 'f2', from: 'c1', to: 'out', kind: 'link' },
      { id: 'f3', from: 'c2', to: 'out', kind: 'link', label: 'conditions' },
      { id: 'f4', from: 'c3', to: 'out', kind: 'link' },
      { id: 'f5', from: 'am', to: 'out', kind: 'link', label: 'amplifier' },
      { id: 'f6', from: 'de', to: 'out', kind: 'link', label: 'delay' },
      { id: 'f7', from: 'ban', to: 'tr', kind: 'link', label: 'trigger only' },
    ],
    groups: [{ id: 'gc', label: 'conditions', col: 0, row: 1, w: 1, h: 3 }],
    steps: [
      {
        caption: 'Trigger: the T-0417 bulk sync at 1,800 requests/s. It came from the registered egress range, inside the tenant limit.',
        active: ['tr', 'out', 'f1'],
      },
      {
        caption: 'Conditions: a default limit at a third of capacity, one reader shared by all tenants for search, and no concurrency limit per tenant.',
        active: ['gc', 'c1', 'c2', 'c3', 'out', 'f2', 'f3', 'f4'],
      },
      {
        caption: 'Amplifier: SDK retries with no jitter on 503, times server retries. One call made up to 12 reader queries.',
        active: ['am', 'out', 'f5'],
      },
      {
        caption: 'Delay: no panel showed attempts per call, so stage 2 lasted 15 minutes.',
        active: ['de', 'out', 'f6'],
      },
      {
        caption: 'The agent draft acts on the trigger only. The next tenant with a large import meets the same conditions and repeats the outcome.',
        active: ['ban', 'tr', 'f7'],
        failed: ['ban', 'f7'],
      },
    ],
  },
  {
    id: 'd37-6-action-ladder',
    title: 'Candidate action items on the effect ladder',
    cols: 4,
    rows: 5,
    nodes: [
      { id: 'r0', kind: 'note', label: 'eliminate', sub: 'state impossible', col: 0, row: 0 },
      { id: 'r1', kind: 'note', label: 'guard', sub: 'blocks the change', col: 0, row: 1 },
      { id: 'r2', kind: 'note', label: 'detect', sub: 'finds it sooner', col: 0, row: 2 },
      { id: 'r3', kind: 'note', label: 'limit', sub: 'smaller impact', col: 0, row: 3 },
      { id: 'r4', kind: 'note', label: 'document', sub: 'needs memory', col: 0, row: 4 },
      { id: 'i0', kind: 'note', label: 'derived limits', sub: 'from capacity', col: 1, row: 0 },
      { id: 'i1', kind: 'note', label: 'CI limit check', sub: '≤ 5% of capacity', col: 1, row: 1 },
      { id: 'i2', kind: 'note', label: 'saturation alert', sub: 'per tenant', col: 1, row: 2 },
      { id: 'i3', kind: 'note', label: 'concurrency cap', sub: 'per tenant search', col: 1, row: 3 },
      { id: 'i4', kind: 'note', label: 'search reader', sub: 'custom endpoint', col: 2, row: 3 },
      { id: 'i5', kind: 'note', label: 'SDK retry budget', sub: 'full jitter', col: 3, row: 3 },
      { id: 'i6', kind: 'note', label: 'runbook line', sub: 'watch bulk syncs', col: 1, row: 4 },
      { id: 'bn', kind: 'note', label: 'ban bulk syncs', sub: 'not a system fix', col: 3, row: 0 },
    ],
    edges: [
      { id: 'k0', from: 'r0', to: 'i0', kind: 'link' },
      { id: 'k1', from: 'r1', to: 'i1', kind: 'link' },
      { id: 'k2', from: 'r2', to: 'i2', kind: 'link' },
      { id: 'k3', from: 'r3', to: 'i3', kind: 'link' },
      { id: 'k4', from: 'i3', to: 'i4', kind: 'link' },
      { id: 'k5', from: 'i4', to: 'i5', kind: 'link' },
      { id: 'k6', from: 'r4', to: 'i6', kind: 'link' },
    ],
    steps: [
      {
        caption: 'Rate each candidate item on the effect ladder. A higher rung depends less on people remembering.',
        active: ['r0', 'r1', 'r2', 'r3', 'r4'],
      },
      {
        caption: 'Eliminate and guard items act on a condition before the next trigger. The rubric asks for at least one.',
        active: ['r0', 'r1', 'i0', 'i1', 'k0', 'k1'],
      },
      {
        caption: 'Limit items make the next incident smaller: a concurrency cap, a separate search reader as a bulkhead, and an SDK retry budget.',
        active: ['r3', 'i3', 'i4', 'i5', 'k3', 'k4', 'k5'],
      },
      {
        caption: 'A detect item shortens the delay. A document item is the weakest rung.',
        active: ['r2', 'i2', 'k2', 'r4', 'i6', 'k6'],
      },
      {
        caption: 'Banning bulk syncs is on no rung. It removes a product feature and leaves every condition in place.',
        active: ['bn'],
        failed: ['bn'],
      },
    ],
  },
  {
    id: 'd37-6-calibration',
    title: 'Self-score and model score',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'sf', kind: 'note', label: 'self 6/7', sub: 'learner', col: 0, row: 0 },
      { id: 'md', kind: 'note', label: 'model 4/7', sub: 'reference', col: 0, row: 1 },
      { id: 'df', kind: 'note', label: 'difference 2', sub: 'more than 1 item', col: 1, row: 0 },
      { id: 'rv', kind: 'note', label: 'review 4 and 6', sub: 'opened by app', col: 2, row: 0 },
      { id: 'q4', kind: 'note', label: 'item 4: factors', sub: 'amplifier missing', col: 2, row: 1 },
      { id: 'q6', kind: 'note', label: 'item 6: actions', sub: 'no guard item', col: 2, row: 2 },
    ],
    edges: [
      { id: 'c1', from: 'sf', to: 'df', kind: 'link' },
      { id: 'c2', from: 'md', to: 'df', kind: 'link' },
      { id: 'c3', from: 'df', to: 'rv', kind: 'link', label: 'more than 1' },
      { id: 'c4', from: 'rv', to: 'q4', kind: 'link' },
      { id: 'c5', from: 'rv', to: 'q6', kind: 'link' },
    ],
    steps: [
      { caption: 'You score your postmortem on the 7-item rubric first, before you see the model score.', active: ['sf'] },
      {
        caption: 'The app shows the model score. The difference is 2 items, so the app opens a review of those items.',
        active: ['sf', 'md', 'df', 'rv', 'c1', 'c2', 'c3'],
      },
      {
        caption: 'Item 4: your factor list has no amplifier. You counted the retry rows in the timeline as enough.',
        active: ['rv', 'q4', 'c4'],
        failed: ['q4'],
      },
      {
        caption: 'Item 6: all your items are limit or detect items. None is a guard or eliminate item on a condition.',
        active: ['rv', 'q6', 'c5'],
        failed: ['q6'],
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '37.6',
  title: 'Incident capstone: write the postmortem',
  minutes: 25,
  objectives: [
    'Write the postmortem for the capstone incident with at least three action items rated by effect, and score it with the rubric.',
    'Calculate the failed requests and the error-budget share of the incident from the incident window and the SLO window.',
    'Compare the self-score with the model score, and explain each rubric item where they differ.',
  ],
  pretest: [
    {
      id: '37.6.p1',
      type: 'choice',
      exercise: 'review',
      prompt:
        'An incident agent drafts: "Root cause: tenant T-0417 abused the API. Action: ban bulk syncs." The tenant sent a legitimate bulk sync inside its own limit. What is the main problem with the draft?',
      options: [
        {
          id: 'a',
          text: 'It names the trigger as the cause and fixes no condition. The next large tenant import repeats the incident.',
          correct: true,
          why: 'The load was inside the documented limit. The conditions that let one tenant hurt all tenants stay in place.',
        },
        {
          id: 'b',
          text: 'Nothing. The tenant sent the load, so the tenant is the root cause.',
          correct: false,
          why: 'This is blame on a customer. It stops the analysis at the trigger and leaves the shared reader and the high default limit unchanged.',
        },
        {
          id: 'c',
          text: 'Only the word "abused". Change it to "used heavily" and keep the action.',
          correct: false,
          why: 'Softer words do not fix the analysis. The action still removes a product feature and fixes no system condition.',
        },
        {
          id: 'd',
          text: 'It should also revoke the T-0417 API key.',
          correct: false,
          why: 'Nothing shows a leaked key. Revoking it breaks a paying customer and does not prevent the next incident.',
        },
      ],
      explanation:
        'A customer as the cause is blame too. The postmortem asks which conditions let one tenant use the capacity of all tenants.',
    },
    {
      id: '37.6.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'During an incident, clients retried, and the ALB saw 2.7 times the normal request rate. You count every failed line in the ALB access logs as one failed request. What happens to the impact number?',
      options: [
        {
          id: 'a',
          text: 'It is too large by about the retry factor, because each user call can appear as several attempts.',
          correct: true,
          why: 'The ALB logs every attempt. A user with one failed call and three retries appears four times.',
        },
        {
          id: 'b',
          text: 'It is correct, because the ALB removes duplicate retries.',
          correct: false,
          why: 'The ALB has no idea that two requests are the same user call. It logs each one.',
        },
        {
          id: 'c',
          text: 'It is too small, because the ALB drops retries.',
          correct: false,
          why: 'The ALB forwards and logs retries like any other request.',
        },
        {
          id: 'd',
          text: 'It does not matter, because the budget share uses the same unit.',
          correct: false,
          why: 'The budget comes from user requests over 30 days. Attempts in the numerator and user requests in the denominator inflate the share.',
        },
      ],
      explanation:
        'State the SLI basis for every impact number. Count user requests for impact, and count attempts only to measure load and the amplifier.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'The `records-saas` incident from 37.5 ran from 14:02 (first symptom) to 14:47 (SLO criteria met) on 2026-12-01. Baseline traffic was 4,000 requests/s. The 30-day average is 2,500 requests/s, and the SLO is 99.9% over 30 days.',
    },
    {
      kind: 'artifact',
      artifact: {
        title: 'incident agent, postmortem draft v0',
        language: 'markdown',
        lines: ['Root cause: tenant T-0417 abused the API.', 'Action: ban bulk syncs.'],
      },
    },
    {
      kind: 'p',
      text: 'You own the postmortem. You have 10 minutes to write it, and the app fills the timeline from your action log.',
    },
  ],
  segments: [
    {
      id: '37.6.s1',
      heading: 'From the action log to the timeline',
      blocks: [
        {
          kind: 'p',
          text: 'The {{term:postmortem}} timeline starts from your {{term:incident-action-log|action log}} in 37.5. The app turns each row into a timeline row with its UTC time and an evidence link. You add the rows that the log does not have.',
        },
        {
          kind: 'list',
          items: [
            'The {{term:first-symptom|first symptom}}: the first minute when the SLI moved, from the metrics, not from the page.',
            'The false leads, and the evidence that ruled out each one.',
            'The detection time, the first effective mitigation time, and the resolution time.',
          ],
        },
        { kind: 'diagram', diagramId: 'd37-6-log-to-timeline', caption: 'Log rows become timeline rows. You add the first symptom and the false leads.' },
        {
          kind: 'ask',
          question: 'Why does the timeline start at 14:02 and not at 14:09, when the page fired?',
          answer:
            'Users saw bad requests from 14:02. The 7 minutes before the page are part of the impact and part of the detection time. A timeline that starts at the page hides a {{term:detection-delay|detection delay}}.',
        },
      ],
    },
    {
      id: '37.6.s2',
      heading: 'Impact: state the basis and the windows',
      blocks: [
        {
          kind: 'p',
          text: 'An impact number needs three facts: what it counts, the incident window, and the {{term:slo-window|SLO window}}. The {{term:sli-basis|SLI basis}} says if the number counts user requests or attempts. In stage 2, the ALB saw 2.7 times the baseline rate, and most of it was retries.',
        },
        {
          kind: 'table',
          head: ['Basis', 'What it counts', 'Use it for'],
          rows: [
            ['User requests', 'First attempt of each call (`retry.attempt=0`)', 'Impact and budget share'],
            ['Attempts', 'Every request at the ALB, retries included', 'Load and the amplifier factor'],
          ],
        },
        {
          kind: 'p',
          text: 'The {{term:incident-budget-share|budget share}} divides the bad user requests by the {{term:error-budget|error budget}} of the 30-day window. Use the 30-day average traffic for the budget, not the traffic during the incident.',
        },
        {
          kind: 'ask',
          question: 'Why exclude retries from the impact but keep them in the factors?',
          answer:
            'A tenant integration that tried four times made one failed call, not four. The retries still matter, because they kept the overload going. They belong in the factors as the {{term:impact-amplifier|amplifier}}.',
        },
      ],
    },
    {
      id: '37.6.s3',
      heading: 'Factors in four groups',
      blocks: [
        {
          kind: 'p',
          text: 'Write the factors in four groups: the {{term:incident-trigger|trigger}}, the {{term:contributing-condition|conditions}}, the amplifier, and the delays. The {{term:contributing-factor-graph|factor graph}} shows that the outcome needed all of them at once. So you can remove more than one.',
        },
        { kind: 'diagram', diagramId: 'd37-6-factor-graph', caption: 'One trigger, three conditions, one amplifier, one delay.' },
        {
          kind: 'notice',
          level: 'caution',
          text: 'A customer as the cause is blame too. T-0417 used a documented feature inside its limit. The system let one tenant use the shared reader of all tenants, and the postmortem fixes that.',
        },
        {
          kind: 'ask',
          question: 'T-0417 sent the traffic. Why is the tenant not the cause?',
          answer:
            'The load was inside the default limit of 2,000 requests/s, from the registered range. The same import from any large tenant gives the same outcome. A {{term:blameless-postmortem|blameless postmortem}} names the conditions that let one tenant hurt all tenants.',
        },
      ],
    },
    {
      id: '37.6.s4',
      heading: 'Rate the action items by effect',
      blocks: [
        {
          kind: 'p',
          text: 'Rate each item on the {{term:effect-ladder|effect ladder}}: eliminate, guard, detect, limit, document. The rubric needs at least three items. At least one must be a {{term:guard-item|guard}} or {{term:eliminate-item|eliminate}} item on a condition.',
        },
        { kind: 'diagram', diagramId: 'd37-6-action-ladder', caption: 'Candidate items on their rungs. The ban is on no rung.' },
        {
          kind: 'table',
          head: ['Item', 'Rung', 'Factor it acts on'],
          rows: [
            ['CI check: no tenant limit above 5% of measured capacity', 'Guard', 'Condition: default limit'],
            ['Per-tenant concurrency limit on `records:search`', '{{term:limit-item|Limit}}', 'Condition: no concurrency limit'],
            ['Custom Aurora endpoint: search on its own reader', 'Limit ({{term:bulkhead}})', 'Condition: shared reader'],
            ['SDK backoff with full jitter and a {{term:retry-budget|retry budget}}', 'Limit', 'Amplifier'],
            ['Per-tenant reader-load alert', '{{term:detect-item|Detect}}', 'Delay'],
          ],
        },
        {
          kind: 'p',
          text: 'Each item also needs one owner, a done condition that someone can check, a date, and a priority. An item with no done condition stays open, and nobody can prove that it works.',
        },
      ],
    },
    {
      id: '37.6.s5',
      heading: 'Self-score and calibration',
      blocks: [
        {
          kind: 'p',
          text: 'Score your postmortem with the {{term:capstone-postmortem-rubric|capstone postmortem rubric}} before you see the model. Then the app shows the model score. A difference of more than one item opens a review of those items. This is {{term:self-score-calibration|self-score calibration}}.',
        },
        {
          kind: 'list',
          ordered: true,
          items: [
            'A summary of 3 lines or fewer.',
            'Impact with numbers, the SLI basis, the incident window, and the SLO window.',
            'A timeline from the action log, with evidence links and the false leads.',
            'Factors in four groups, with the retry amplifier.',
            'No blame for people, agents, or the tenant.',
            'At least three items rated on the ladder, one of them a guard or eliminate item. Each has an owner, a done condition, and a date.',
            'Detection and mitigation times.',
          ],
        },
        { kind: 'diagram', diagramId: 'd37-6-calibration', caption: 'A self-score of 6 against a model score of 4 opens items 4 and 6.' },
        {
          kind: 'p',
          text: 'A lead approves postmortems from the team and from agents. If your self-score is often higher than the model score, you will approve weak postmortems too.',
        },
      ],
    },
  ],
  worked: {
    title: 'Impact, budget share, and three draft items',
    problem: [
      {
        kind: 'p',
        text: 'Calculate the impact and the budget share of the incident. Then rate three draft action items. Use the stage data from the SLI panel, which counts first attempts only.',
      },
      {
        kind: 'table',
        head: ['Stage', 'Window (UTC)', 'Duration', 'Traffic', 'Bad user requests'],
        rows: [
          ['1: reader saturated', '14:02–14:19', '1,020 s', '4,000 req/s', '12% average'],
          ['2: retry storm', '14:19–14:34', '900 s', '4,000 req/s', '5% average'],
          ['3: recovery', '14:34–14:47', '780 s', '4,000 req/s', '0.5% average'],
        ],
      },
      {
        kind: 'p',
        text: 'SLO: 99.9% of requests succeed in under 500 ms over 30 days. The 30-day average traffic is 2,500 requests/s. Draft items: "ban bulk syncs", "CI check on tenant limits", and "SDK backoff with jitter and a retry budget".',
      },
    ],
    steps: [
      {
        text: 'Bad requests per stage: 1,020 × 4,000 × 12% = 489,600; 900 × 4,000 × 5% = 180,000; 780 × 4,000 × 0.5% = 15,600. Total: about 685,000.',
        fade: 1,
      },
      {
        text: 'Budget: 2,500 × 2,592,000 s = 6.48 billion requests in 30 days. At 99.9%, the budget is 6.48 million. The incident used 685,000 ÷ 6,480,000 ≈ 10.6%.',
        fade: 0,
      },
      {
        text: 'State the SLI basis: user requests, first attempts only, from the SDK attempt header. A count of all attempts gives about 1.85 million, which includes the retry factor.',
        fade: 0,
      },
      {
        text: 'Classify the factors. Trigger: the bulk sync. Conditions: the high default limit, the shared reader, no concurrency limit. Amplifier: SDK times server retries. Delay: no attempts-per-call panel.',
        fade: 1,
      },
      {
        text: 'Rate the items. "Ban bulk syncs" is on no rung, and it breaks a product feature. "CI check on tenant limits" is a guard. "SDK backoff with jitter and a retry budget" is a limit on the amplifier.',
        fade: 2,
      },
      {
        text: 'Times from the first symptom at 14:02: detection 7 minutes (page at 14:09), first effective mitigation 15 minutes (14:17), resolution 45 minutes (14:47).',
        fade: 0,
      },
    ],
    result:
      'About 685,000 bad user requests, 10.6% of the 30-day error budget, with the SLI basis stated. One draft item is replaced, one is a guard, and one is a limit on the amplifier.',
  },
  failureModes: [
    {
      title: 'The postmortem blames the customer',
      symptom: 'The account team escalates, and a month later the same pattern returns with another tenant.',
      signals:
        'The action list has "ban T-0417" or "ban bulk syncs" and no item on the shared reader or the default limit. Next month, reader-1 CPU goes to 97% when T-0233 starts a large import.',
      fix: 'Write the conditions that let one tenant affect all tenants, and give each one an item. Keep tenant names in the trigger only.',
    },
    {
      title: 'Impact counted in attempts',
      symptom: 'The impact and the budget share are about 2.7 times too large, and the review argues about the number instead of the fixes.',
      signals:
        'The draft says 1.85 M failed requests and 29% of the budget. The first-attempt count is 685,000. The ratio matches the ALB rate at 2.7 times the baseline during stage 2.',
      fix: 'State the SLI basis and the window next to each number. Count user requests for impact, and attempts only for load.',
    },
    {
      title: 'Items only on the trigger',
      symptom: 'All items close on time, and the incident repeats with a different tenant.',
      signals:
        'Every item text names T-0417. No item has the rung guard or eliminate. The repeat page shows the same top SQL, `records:search`, from another tenant.',
      fix: 'Add at least one guard or eliminate item on a condition, with an owner, a done condition, and a date.',
    },
  ],
  drill: {
    id: '37.6.d',
    type: 'defect',
    exercise: 'review',
    proofs: ['b', 'e', 'c'],
    prompt:
      'The incident agent wrote this postmortem draft. Mark every line with a defect that blocks approval. Some lines look suspicious but are correct.',
    artifact: {
      title: 'postmortems/2026-12-01-records-saas-slo-burn.md (incident agent, v1, excerpt: the factors section is not shown)',
      language: 'markdown',
      lines: [
        '# Postmortem draft: records-saas SLO burn, 2026-12-01 (incident agent, v1)',
        '',
        '## Summary',
        'Root cause: tenant T-0417 abused the search API with an unannounced bulk sync.',
        'The load saturated the shared Aurora reader, and all tenants saw 5xx and slow search.',
        'A per-tenant limit, a retry flag change, and 429 shedding restored the SLO at 14:47.',
        '',
        '## Impact',
        '- 685,000 bad user requests (first attempts only, by SDK attempt header; SDK and server retries excluded).',
        '- 10.6% of the 30-day error budget (SLO 99.9%, 30-day average 2,500 req/s).',
        '- Detection 7 min (14:02 -> 14:09). First effective mitigation 14:17. Resolved 14:47.',
        '',
        '## Timeline (UTC, from the IC action log)',
        '| Time  | Event | Evidence |',
        '|---|---|---|',
        '| 14:02 | First bad requests above baseline | SLI panel, tenant-api |',
        '| 14:09 | SLOBurnRateFast page; SEV1 declared 14:10 | Alertmanager, incident doc |',
        '| 14:12 | Search load traced to API key rsk_live_9f3c2a7e5b1d48c6a0e4f7b2d9c1a8e3 (T-0417) | tenant-api request log |',
        '| 14:13 | notifications-svc deploy and staging parameter change ruled out | deploy events, CloudTrail |',
        '| 14:17 | T-0417 limit on records:search set to 100 req/s | flag change #4471 |',
        '| 14:25 | db.query.retries=0; shed.mode=429 with Retry-After: 30 | flag change #4473 |',
        '| 14:47 | Resolved on SLO criteria; webhook queue drained | burn-rate panel, SQS metrics |',
        '',
        '## Action items',
        '| # | Item | Rung | Owner | Done when | Due | P |',
        '|---|---|---|---|---|---|---|',
        '| 1 | Ban bulk syncs for all tenants | eliminate | A. Ruiz | bulk sync jobs return 403 | 2026-12-08 | P0 |',
        '| 2 | Add 2 more SDK retries on 503 to survive spikes | limit | M. Chen | records-sdk-js 4.3 retries 503 up to 5 times | 2026-12-15 | P1 |',
        '| 3 | Add a custom Aurora endpoint for records:search on its own reader | limit | J. Park | search traffic uses only that reader | 2026-12-18 | P1 |',
        '| 4 | Add a per-tenant reader-load alert | detect | S. Okafor | alert fires in a replay of the T-0417 load | 2026-12-11 | P2 |',
      ],
    },
    defects: [
      {
        lines: [4, 27],
        title: 'The customer is the cause, and the only "eliminate" item acts on the trigger',
        why: 'T-0417 used a documented feature inside its limit. The summary blames the tenant, and item 1 removes a product feature. No item acts on the default limit or the shared reader, so the next large import repeats the incident.',
        fix: 'Write the summary in system terms. Replace item 1 with a guard: a CI check that rejects any tenant limit above 5% of measured capacity. Add a per-tenant concurrency limit on search.',
      },
      {
        lines: [28],
        title: 'More SDK retries increase the amplifier',
        why: 'Stage 2 lasted 15 minutes because SDK retries times server retries made up to 12 queries per call. With 5 SDK retries and no delay, one call can make up to 6 × 3 = 18 queries.',
        fix: 'Replace it with SDK backoff with full jitter, a client retry budget, and `Retry-After` support on 503. Done when a load test at 2 times the baseline shows attempts per call under 1.1.',
      },
      {
        lines: [18],
        title: 'A full API key in the postmortem',
        why: 'Postmortems go to a wide audience and stay searchable for years. The full live key is a leaked credential. Anybody who reads the document can call the API as T-0417.',
        fix: 'Redact the key, and use only the key id. Rotate the key with the tenant. Add an item to stop logging full keys in the tenant-api request log.',
      },
    ],
    decoys: [
      {
        lines: [9],
        why: 'The basis is correct. It counts user requests as first attempts and says that retries are excluded. 685,000 matches the stage calculation.',
      },
      {
        lines: [29],
        why: 'This is a correct limit item, a bulkhead for search. It has one owner, a done condition that someone can check, a date, and a priority.',
      },
    ],
    explanation:
      'Three defects block approval. The draft blames the customer and acts on the trigger only. One item grows the amplifier, and a live key is in the document. The impact line, the timeline rows with the false leads, and items 3 and 4 are correct.',
  },
  retrieval: [
    {
      id: '37.6.r1',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d', 'e'],
      prompt:
        'An API has an SLO of 99.9% good requests over 30 days. The 30-day average traffic is 2,000 requests/s. An incident lasts 30 minutes at 6,000 requests/s, and 4% of user requests are bad. What share of the 30-day error budget did it use, in percent?',
      unit: '%',
      answer: 8.3,
      tolerance: { kind: 'ratio', factor: 2 },
      steps: [
        'Bad requests: 1,800 s × 6,000 × 4% = 432,000.',
        'Requests in 30 days: 2,000 × 2,592,000 s = 5.184 billion. Budget at 99.9%: 5,184,000.',
        'Share: 432,000 ÷ 5,184,000 ≈ 8.3%.',
      ],
      explanation:
        'Use the incident traffic for the bad requests and the 30-day average for the budget. If you use the incident rate for the budget, the share looks one third as large (2.8%).',
    },
    {
      id: '37.6.r2',
      type: 'written',
      exercise: 'spec',
      proofs: ['c', 'e', 'd'],
      prompt:
        'Write the core of the postmortem for the incident in the facts sheet: summary, impact, timeline, factors, action items, and times. Keep it under 250 words.',
      artifact: {
        title: 'incident facts sheet, records-saas, 2026-12-01',
        language: 'text',
        lines: [
          'SLO: 99.9% of requests succeed in under 500 ms, 30 days. 30-day average 2,500 req/s.',
          'Incident traffic 4,000 req/s (user requests). Stage 2 ALB rate 2.7 x baseline (attempts).',
          '14:02 first symptom. 14:09 page. 14:10 SEV1. 14:13 notifications deploy and staging change ruled out.',
          '14:17 T-0417 limit on records:search 100 req/s. Reader CPU 98% -> 72%. 5xx stays near 4%.',
          '14:25 server retries off; shed with 429 and Retry-After: 30. 14:34 5xx 0.05%, p99 380 ms.',
          '14:47 resolved: 5-min burn < 1, 1-h burn not rising, webhook backlog of 540,000 drained.',
          'Bad user requests by stage: 489,600 + 180,000 + 15,600.',
          'T-0417 bulk sync at 1,800 req/s from its registered range; default tenant limit 2,000 req/s.',
          'Search for all tenants on one reader. No per-tenant concurrency limit.',
          'SDK: 3 retries on 503, no delay. tenant-api: 2 retries per query. No attempts-per-call panel.',
        ],
      },
      modelAnswer: [
        'Summary: from 14:02 to 14:47 UTC, a tenant bulk sync saturated the shared Aurora reader, and two retry layers kept the overload going. All tenants saw 5xx and slow search. A per-tenant limit and 429 shedding restored the SLO.',
        'Impact: about 685,000 bad user requests (first attempts only, retries excluded) in 45 minutes. That is 10.6% of the 30-day error budget of 6.48 million. The webhook backlog of 540,000 messages drained by about 14:44.',
        'Timeline: 14:02 first symptom; 14:09 page; 14:10 SEV1; 14:13 deploy and staging change ruled out. Then 14:17 search limit for T-0417; 14:25 server retries off and 429 shedding; 14:47 resolved on the SLO criteria.',
        'Factors: trigger, the bulk sync. Conditions, a default limit at a third of capacity, one shared reader, and no concurrency limit per tenant. Amplifier, SDK retries times server retries. Delay, no attempts-per-call panel.',
        'Items, each with an owner, a done condition, and a date. Guard: a CI check that rejects tenant limits above 5% of capacity. Limit: a concurrency limit on search, search on its own reader, and SDK jitter with a retry budget. Detect: a per-tenant reader-load alert.',
        'Times: detection 7 minutes, first effective mitigation 15 minutes, resolution 45 minutes after the first symptom.',
      ],
      rubric: [
        { id: 'a', text: 'The summary has 3 lines or fewer and says what happened, who was affected, and how it ended.' },
        { id: 'b', text: 'The impact has numbers, the SLI basis, the incident window, and the SLO window.' },
        { id: 'c', text: 'The timeline comes from the action log, with evidence and the false leads.' },
        { id: 'd', text: 'The factors are in four groups and include the retry amplifier.' },
        { id: 'e', text: 'The text blames no person, no agent, and no tenant.' },
        {
          id: 'f',
          text: 'At least three items are rated on the effect ladder, and one is a guard or eliminate item. Each has an owner, a done condition, and a date.',
        },
        { id: 'g', text: 'The detection and mitigation times are stated from the first symptom.' },
      ],
      passCount: 5,
      explanation:
        'The rubric checks what makes a postmortem useful: numbers with a basis, factors past the trigger, and items that change the system. A postmortem can be well written and still fail items 4 and 6.',
    },
    {
      id: '37.6.r3',
      type: 'choice',
      exercise: 'review',
      proofs: ['b', 'd'],
      prompt:
        'A draft postmortem says "1.85 M failed requests". A count of first attempts gives 685,000. Traces showed up to 4 SDK attempts per call. Which statement is correct?',
      options: [
        {
          id: 'a',
          text: 'The impact is 685,000 user requests. The 1.85 M counts attempts, and it measures load and the amplifier, not users.',
          correct: true,
          why: 'Each user call appears once per attempt in the logs. The ratio of about 2.7 matches the retry factor that the ALB rate showed.',
        },
        {
          id: 'b',
          text: 'The impact is 1.85 M, because every attempt cost capacity.',
          correct: false,
          why: 'Capacity cost is a load number. The SLO counts user requests, so this number inflates the impact and the budget share.',
        },
        {
          id: 'c',
          text: 'The impact is 685,000 × 4 = 2.74 M, because each call could try 4 times.',
          correct: false,
          why: 'Not every call used all 4 attempts. Multiplying by the maximum invents attempts that never happened.',
        },
        {
          id: 'd',
          text: 'Report the average of both numbers to be fair.',
          correct: false,
          why: 'An average of two different units means nothing. State one basis and the window for each number.',
        },
      ],
      explanation: 'Each impact number needs its SLI basis. User requests give the impact. Attempts show the amplifier.',
    },
    {
      id: '37.6.r4',
      type: 'match',
      exercise: 'recall',
      proofs: ['e', 'c'],
      diagramId: 'd37-6-factor-graph',
      prompt: 'Match each fact from the records-saas incident with its factor group.',
      pairs: [
        { id: 'a', left: 'T-0417 started a bulk sync at 1,800 requests/s.', right: 'Trigger' },
        { id: 'b', left: 'The default tenant limit was a third of total capacity.', right: 'Condition' },
        { id: 'c', left: 'SDK retries times server retries made up to 12 queries per call.', right: 'Amplifier' },
        { id: 'd', left: 'No panel showed attempts per call, so stage 2 lasted 15 minutes.', right: 'Delay' },
      ],
      explanation:
        'The trigger starts the incident. Conditions let it hurt users, the amplifier makes the impact larger, and delays make it last longer. Action items on conditions prevent the next trigger from causing the same outcome.',
    },
    {
      id: '37.6.r5',
      type: 'choice',
      multiple: true,
      exercise: 'review',
      proofs: ['c', 'e'],
      prompt:
        'Which candidate action items meet the rubric rule "at least one guard or eliminate item on a condition"? Select all that apply.',
      options: [
        {
          id: 'a',
          text: 'A CI check that rejects any tenant limit above 5% of measured capacity.',
          correct: true,
          why: 'It blocks the bad change automatically, so it is a guard. It acts on the condition of a high default limit.',
        },
        {
          id: 'b',
          text: 'Tenant limits computed from measured capacity at deploy time, with no manual value.',
          correct: true,
          why: 'It makes a too-large limit impossible, so it is an eliminate item on the same condition.',
        },
        {
          id: 'c',
          text: 'A per-tenant reader-load alert.',
          correct: false,
          why: 'It is a detect item. It shortens the delay, but it does not stop the bad state.',
        },
        {
          id: 'd',
          text: 'A runbook line: "watch for bulk syncs on Tuesdays".',
          correct: false,
          why: 'It is a document item. It depends on a person remembering at the right moment, which is the weakest rung.',
        },
        {
          id: 'e',
          text: 'Ban bulk syncs for T-0417.',
          correct: false,
          why: 'It acts on one instance of the trigger and blames the tenant. Another tenant with a large import meets the same conditions.',
        },
      ],
      explanation:
        'Guard and eliminate items change the system before the next trigger. Detect, limit, and document items are useful, but alone they leave the condition in place.',
    },
    {
      id: '37.6.r6',
      type: 'choice',
      exercise: 'review',
      proofs: ['e', 'b'],
      prompt:
        'Your self-score on a 7-item postmortem rubric is 6. The model score is 4, and the pass mark is 5. The difference is on items 4 (factor groups) and 6 (action items). What do you do?',
      options: [
        {
          id: 'a',
          text: 'Compare items 4 and 6 with the model evidence, find what you counted as met, fix the postmortem, and note the items that you over-score.',
          correct: true,
          why: 'The difference shows where your judgment is not yet calibrated. You will use the same judgment when you approve postmortems from the team and from agents.',
        },
        {
          id: 'b',
          text: 'Average the two scores to 5 and pass.',
          correct: false,
          why: 'The model score decides the pass. Averaging hides the two items that need work.',
        },
        {
          id: 'c',
          text: 'Keep the self-score, because a rubric is subjective.',
          correct: false,
          why: 'Each item has a checkable condition, such as "a guard or eliminate item". A missing amplifier is a fact, not a style choice.',
        },
        {
          id: 'd',
          text: 'Rewrite the whole postmortem from the start.',
          correct: false,
          why: 'Five items already match the model. A full rewrite costs time and does not show why your score on items 4 and 6 was wrong.',
        },
      ],
      explanation:
        'Calibration is the purpose of the self-score. A difference of more than one item opens those items, not the whole document.',
    },
  ],
  checklist: [
    'Does the impact state the SLI basis, the incident window, and the SLO window?',
    'Do the factors cover the trigger, the conditions, the amplifier, and the delays?',
    'Is the text free of blame for people, agents, and customers?',
    'Is at least one action item a guard or an eliminate item on a condition, with an owner, a done condition, and a date?',
    'Is the postmortem free of keys, tokens, and personal data?',
  ],
  glossary: ['sli-basis', 'self-score-calibration', 'capstone-postmortem-rubric'],
};
