import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'first-symptom',
    term: 'First symptom',
    definition:
      'The earliest time that the raw signal, such as p99 latency or the error ratio, leaves its normal range. It is earlier than the alert by the rule window, the `for` duration, and the evaluation interval.',
  },
  {
    id: 'change-window',
    term: 'Change window (triage)',
    definition:
      'The time range that triage searches for changes: from at least 2 hours before the first symptom until now. A window that starts at the alert misses the trigger.',
  },
  {
    id: 'blast-radius-slice',
    term: 'Blast-radius slice',
    definition:
      'A comparison of failing and healthy traffic on one dimension, such as version, zone, tenant, endpoint, client, or flag variant. The shape of the difference points at a class of change.',
  },
  {
    id: 'change-correlation',
    term: 'Change correlation',
    definition:
      'The match between a change and the symptom in time and in shape. A change correlates when it comes immediately before the first symptom and the failing slice is the slice it changed.',
  },
  {
    id: 'generic-mitigation',
    term: 'Generic mitigation',
    definition:
      'A mitigation that works without knowing the cause: rate-limit or block a heavy client, turn on degradation, shift traffic, or scale out a saturated tier.',
  },
  {
    id: 'configuration-timeline',
    term: 'Configuration timeline',
    definition:
      'The history of the configuration of one cloud resource, with the time and the content of each change. It shows a change even when the audit-trail search has not found it yet.',
    aws: 'AWS Config configuration timeline',
    gcp: 'Cloud Asset Inventory asset history',
    azure: 'Azure Resource Graph change history',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd32-change-timeline',
    title: 'Changes and symptoms on one time line',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'w', kind: 'note', label: '09:31', sub: 'window start', col: 0, row: 1 },
      { id: 'dep', kind: 'note', label: '11:05 v7.1', sub: 'deploy, canary ok', col: 0, row: 0 },
      { id: 'asg', kind: 'note', label: '11:20 scaling', sub: 'scheduled action', col: 1, row: 0 },
      { id: 'flag', kind: 'note', label: '11:30 rank-v2', sub: 'flag 10% → 50%', col: 2, row: 0 },
      { id: 'eff', kind: 'note', label: '11:42 scale-out', sub: 'effect, not cause', col: 3, row: 0 },
      { id: 'sym', kind: 'note', label: '11:31 symptom', sub: 'raw p99 rises', col: 2, row: 1 },
      { id: 'alert', kind: 'note', label: '11:40 alert', sub: 'rule fires', col: 3, row: 1 },
    ],
    edges: [
      { id: 't1', from: 'w', to: 'dep', kind: 'link' },
      { id: 't2', from: 'dep', to: 'asg', kind: 'link' },
      { id: 't3', from: 'asg', to: 'flag', kind: 'link' },
      { id: 'c1', from: 'flag', to: 'sym', kind: 'link', label: '1 min' },
      { id: 'c2', from: 'sym', to: 'alert', kind: 'link', label: '9 min' },
      { id: 'c3', from: 'alert', to: 'eff', kind: 'async', label: 'autoscaling' },
    ],
    steps: [
      {
        caption: 'Start at the first symptom on the raw panel, 11:31, not at the alert. Go back at least 2 hours, to 09:31.',
        active: ['w', 'sym'],
      },
      {
        caption: 'List every change in the window: the deploy, the scheduled scaling, and the flag change.',
        active: ['dep', 'asg', 'flag', 't1', 't2', 't3'],
      },
      {
        caption: 'The flag change is 1 minute before the first symptom. It is the strongest candidate in time.',
        active: ['flag', 'sym', 'c1'],
      },
      {
        caption: 'The alert fires 9 minutes after the first symptom: the rule window, the `for` duration, and the evaluation interval.',
        active: ['sym', 'alert', 'c2'],
      },
      {
        caption: 'The scale-out at 11:42 comes after the alert. It is an effect of the load, so it cannot be the cause.',
        active: ['alert', 'eff', 'c3'],
        failed: ['eff'],
      },
    ],
  },
  {
    id: 'd32-mitigation-ladder',
    title: 'Mitigation ladder: fastest reversible action first',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'flagoff', kind: 'service', label: 'Flag off', sub: '≈ 1 min', col: 0, row: 0 },
      { id: 'abort', kind: 'service', label: 'Canary abort', sub: '≈ 2 min', col: 1, row: 0 },
      { id: 'rb', kind: 'service', label: 'Rollback', sub: 'pipeline, 8–10 min', col: 2, row: 0 },
      { id: 'shift', kind: 'service', label: 'Traffic shift', sub: '2–5 min', col: 3, row: 0 },
      { id: 'shed', kind: 'service', label: 'Shed load', sub: 'low priority off', col: 3, row: 1 },
      { id: 'scale', kind: 'service', label: 'Scale out', sub: 'only if saturated', col: 2, row: 1 },
      { id: 'debug', kind: 'process', label: 'Debug first', sub: '35+ min', col: 0, row: 2 },
      { id: 'burn', kind: 'note', label: 'Budget burns', sub: 'burn rate > 20×', col: 1, row: 2 },
    ],
    edges: [
      { id: 'm1', from: 'flagoff', to: 'abort', kind: 'sync', label: 'slower' },
      { id: 'm2', from: 'abort', to: 'rb', kind: 'sync', label: 'slower' },
      { id: 'm3', from: 'rb', to: 'shift', kind: 'sync', label: 'slower' },
      { id: 'm4', from: 'shift', to: 'shed', kind: 'sync' },
      { id: 'm5', from: 'shed', to: 'scale', kind: 'sync' },
      { id: 'm6', from: 'debug', to: 'burn', kind: 'sync' },
    ],
    steps: [
      {
        caption: 'Start with the fastest action that you can undo: a flag off or a canary abort takes 1–2 minutes.',
        active: ['flagoff', 'abort', 'm1'],
      },
      {
        caption: 'A rollback through the pipeline takes 8–10 minutes. A traffic shift moves users away from a bad zone or cell.',
        active: ['rb', 'shift', 'm2', 'm3'],
      },
      {
        caption: 'Shed low-priority load to protect the core flow. Scale out only when a resource is saturated (USE method, lesson 24.7).',
        active: ['shed', 'scale', 'm4', 'm5'],
      },
      {
        caption: 'Debugging before any mitigation keeps users in the failure. The error budget burns for the whole time.',
        active: ['debug', 'burn', 'm6'],
        failed: ['debug', 'burn'],
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '32.2',
  title: 'Triage: mitigate first, find the change',
  minutes: 24,
  objectives: [
    'Find the change that caused an incident from deploy events and audit logs, and select mitigation before root-cause actions.',
    'Slice the failing traffic by one dimension at a time, and predict which kind of change gives that shape.',
    'Select a generic mitigation when no change matches.',
  ],
  pretest: [
    {
      id: '32.2.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'An alert uses the p99 over a 5-minute `rate()` window with `for: 5m`, and Prometheus evaluates it every minute. The alert fires at 11:40. When did the first symptom most probably start?',
      options: [
        {
          id: 'a',
          text: 'At about 11:30–11:33.',
          correct: true,
          why: 'The 5-minute window needs a few minutes of bad data to cross the threshold. Then the rule stays pending for 5 minutes, and evaluation adds up to 1 minute.',
        },
        {
          id: 'b',
          text: 'At 11:40, when the alert fired.',
          correct: false,
          why: 'An alert never fires at the first symptom. A triage window that starts at 11:40 misses every change between the symptom and the alert.',
        },
        {
          id: 'c',
          text: 'At 11:35, because only the `for` duration delays an alert.',
          correct: false,
          why: 'This counts only the `for` duration. The rate window also needs time before the expression becomes true.',
        },
        {
          id: 'd',
          text: 'It cannot be known without a trace.',
          correct: false,
          why: 'The raw p99 panel at 1-minute resolution shows the first symptom. You do not need a trace for the start time.',
        },
      ],
      explanation:
        'Alert time = first symptom + time for the window to cross the threshold + the `for` duration + evaluation delay. Read the raw panel to find the start.',
    },
    {
      id: '32.2.p2',
      type: 'choice',
      exercise: 'tradeoff',
      prompt:
        'A feature flag went from 10% to 50% one minute before the first symptom. Requests with the flag are slow, and requests without it are normal. What do you do first?',
      options: [
        {
          id: 'a',
          text: 'Set the flag to 0%, and state the expected effect and the time to check it.',
          correct: true,
          why: 'The change matches in time and in shape. A flag change takes about 1 minute and you can undo it.',
        },
        {
          id: 'b',
          text: 'Find the slow query in the flagged code path, then fix it.',
          correct: false,
          why: 'This is root-cause work. Users keep the failure while the team reads code.',
        },
        {
          id: 'c',
          text: 'Roll back the last deploy to be safe.',
          correct: false,
          why: 'The slice points at the flag, not at the deploy. A rollback takes longer and does not change the flagged path.',
        },
        {
          id: 'd',
          text: 'Scale out the service by 50%.',
          correct: false,
          why: 'More instances do not make the flagged path faster unless a resource is saturated. You have no evidence of saturation.',
        },
      ],
      explanation: 'When a change matches in time and in shape, undo it first. Prove the cause after the SLO recovers.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'At 11:40 UTC, `SearchApiLatencyHigh` fires: the `search-api` p99 is 3.2 s (normal 280 ms), and 2.1% of requests return 5xx.',
    },
    {
      kind: 'p',
      text: 'The change sources show three events. The `search-api` v7.1 deploy ran at 11:05, and its canary analysis passed. A scheduled Auto Scaling action ran at 11:20. The flag `rank-v2` went from 10% to 50% at 11:30. The raw p99 panel shows the first symptom at 11:31. An AWS Health event is open for a service in another Region.',
    },
  ],
  segments: [
    {
      id: '32.2.s1',
      heading: 'Start the clock at the first symptom',
      blocks: [
        {
          kind: 'p',
          text: 'The alert time is the {{term:first-symptom|first symptom}} plus the rule window, the {{term:alert-for-duration|`for` duration}}, and the evaluation interval (lesson 25.6). Find the first symptom on the raw panel. Then search a {{term:change-window|change window}} from 2 hours before the first symptom until now.',
        },
        { kind: 'diagram', diagramId: 'd32-change-timeline', caption: 'Step through the window: the changes above, the symptoms below.' },
        {
          kind: 'p',
          text: 'Collect every change in the window, from every source:',
        },
        {
          kind: 'list',
          items: [
            'Deploys of this service and of its dependencies.',
            'Flag changes and config pushes, from the flag tool audit log.',
            'Terraform applies and console changes, from CloudTrail and the {{term:configuration-timeline|configuration timeline}} in AWS Config.',
            'Traffic changes, scheduled jobs and scaling actions, certificate expiry, and quota limits.',
          ],
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'CloudTrail delivers events in about 5 minutes on average, with no guarantee. Search again after a few minutes. IAM events are in `us-east-1`, so a search in another Region does not show them.',
        },
      ],
    },
    {
      id: '32.2.s2',
      heading: 'Slice the blast radius',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:blast-radius-slice|blast-radius slice}} compares failing and healthy traffic on one dimension at a time. Use per-dimension panels and traces (lessons 25.3 and 25.5). The shape points at a class of change.',
        },
        {
          kind: 'table',
          head: ['Dimension', 'Failing', 'Healthy', 'Verdict'],
          rows: [
            ['Version', 'v7.1 canary: p99 3.18 s', 'v7.0 stable: p99 3.21 s', 'Same: not the deploy'],
            ['Zone', 'All 3 zones: p99 3.1–3.3 s', 'None', 'Same: not one zone'],
            ['Tenant', 'All large tenants', 'None', 'Same: not one tenant'],
            ['Flag `rank-v2`', 'true: p99 3.4 s', 'false: p99 290 ms', 'Different: the flag'],
          ],
        },
        {
          kind: 'list',
          items: [
            'One version fails: a deploy.',
            'One zone fails: infrastructure or the zone itself (lesson 32.5).',
            'One tenant fails: its data or its traffic.',
            'One flag variant fails: the flag.',
            'All traffic fails at the same moment: a shared dependency or a global config change.',
          ],
        },
        {
          kind: 'ask',
          question: 'The v7.1 canary passed its analysis at 11:15. Why is that not enough to clear the deploy?',
          answer:
            'The analysis checks only its listed metrics and only until it ends (lesson 27.4). The slice clears the deploy with stronger evidence: canary and stable have the same p99 in the same window.',
        },
      ],
    },
    {
      id: '32.2.s3',
      heading: 'Mitigate first',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:change-correlation|change correlates}} when it matches in time and in shape. Then undo it before you prove the cause. Order the options by speed, and prefer actions that you can undo.',
        },
        { kind: 'diagram', diagramId: 'd32-mitigation-ladder', caption: 'Step through the ladder from the fastest action to the slowest.' },
        {
          kind: 'p',
          text: 'Before each action, state the expected effect and the time to check it. Root-cause work, such as fixing the query or tuning the pool, waits until the SLO recovers.',
        },
        {
          kind: 'ask',
          question: 'The flag is the cause, but a teammate says the query fix is only 20 minutes away. Why turn the flag off first?',
          answer:
            'The flag off takes 1 minute and ends the user impact. The fix takes 20 minutes at best, needs a deploy, and can fail. At a burn rate of 20×, those 20 minutes cost real error budget for no gain.',
        },
      ],
    },
    {
      id: '32.2.s4',
      heading: 'When no change matches',
      blocks: [
        {
          kind: 'p',
          text: 'Some causes leave no change event. Check these classes when the change list is empty or no change matches the slice:',
        },
        {
          kind: 'list',
          items: [
            'Traffic growth, or one heavy client.',
            'A change inside a dependency that you do not own.',
            'A time-based event: a certificate expiry, a job at the hour, many cache keys with the same TTL, or a disk that fills.',
            'A quota limit that throttles calls.',
          ],
        },
        {
          kind: 'p',
          text: 'Use a {{term:generic-mitigation|generic mitigation}}: rate-limit or block the heavy client (lesson 26.4), turn on degradation (lesson 26.6), shift traffic, or scale out a saturated tier. Record "no change found" in the timeline, with the sources you checked.',
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'Never paste secret values in the incident channel. Many people and tools read it, and its history stays for years. Paste the name of the secret and the change, not the value.',
        },
      ],
    },
  ],
  worked: {
    title: 'Find the change for the search-api incident',
    problem: [
      {
        kind: 'p',
        text: 'Use the scenario data. Find the change and select the first mitigation. Then state what happens after recovery.',
      },
    ],
    steps: [
      { text: 'Read the first symptom from the raw p99 panel: 11:31.', fade: 0 },
      { text: 'List the changes from 09:31 to now: the deploy at 11:05, the scaling at 11:20, and the flag at 11:30.', fade: 0 },
      {
        text: 'Slice: v7.0 and v7.1 have the same p99, and all zones are equal. Requests with `rank-v2=true` have p99 3.4 s, and requests without it have 290 ms.',
        fade: 1,
      },
      {
        text: 'Match: the flag change is 1 minute before the first symptom, and it matches the shape. The deploy and the scaling do not match the shape.',
        fade: 1,
      },
      {
        text: 'Mitigate: set `rank-v2` to 0%. Expected effect: p99 under 400 ms within 2 minutes. Check at 11:52.',
        fade: 2,
      },
      {
        text: 'After recovery, open a root-cause ticket for the query cost of `rank-v2`. Record the AWS Health event as a false lead: it is in another Region.',
        fade: 0,
      },
    ],
    result:
      'The flag change is the trigger. The first action is a 1-minute flag change with a stated effect and a check time. The root-cause work waits for recovery.',
  },
  failureModes: [
    {
      title: 'The window starts at the alert',
      symptom: 'The team does not find the trigger and studies an effect.',
      signals:
        'The triage query starts at 11:40. The 11:30 flag change is outside it. The team studies an autoscaling event at 11:42, which is an effect of the load, not a cause.',
      fix: 'Start the window at least 2 hours before the first symptom. Read the first symptom from the raw panel.',
    },
    {
      title: 'The change is not in the audit trail yet',
      symptom: 'Triage reports "no infrastructure change", and the team looks elsewhere.',
      signals:
        'A CloudTrail search at 11:33 shows nothing. At 11:38 a `RevokeSecurityGroupIngress` event with `eventTime` 11:29 appears.',
      fix: 'Repeat the search after 5–15 minutes. Ask in the change channel. Check the configuration timeline of the resource in AWS Config.',
    },
    {
      title: 'Root-cause work before mitigation',
      symptom: 'Users have errors for 35 minutes while the team reads code.',
      signals: 'The timeline has 35 minutes of debugging before the first mitigation. The burn rate stays above 20× for the whole period.',
      fix: 'At each checkpoint, the IC asks: "What is the fastest action that we can undo?"',
    },
  ],
  drill: {
    id: '32.2.d',
    type: 'defect',
    exercise: 'review',
    proofs: ['b', 'e', 'a'],
    prompt:
      'An agent posted this triage note in the incident channel for the `search-api` incident. Use the scenario facts. Mark the lines that send the response the wrong way or create a new risk.',
    artifact: {
      title: '#inc-4127-search — triage note (agent: triage-bot), 11:47 UTC',
      language: 'markdown',
      lines: [
        '## Triage note — INC-4127 search-api latency',
        '',
        '### Evidence',
        '- `SearchApiLatencyHigh` fired 11:40. p99 3.2 s, 5xx 2.1%.',
        '- v7.1 is ruled out: canary p99 3.18 s, stable p99 3.21 s, same window 11:35–11:45.',
        '- AWS Health: open event for Amazon OpenSearch Service in ap-southeast-2. Not our Region.',
        '',
        '### Change search',
        '```',
        'aws logs start-query --log-group-name aws-cloudtrail-logs-prod \\',
        "  --start-time $(date -ud '2026-11-30 11:40' +%s) \\",
        "  --end-time   $(date -ud '2026-11-30 11:50' +%s) \\",
        "  --query-string 'fields @timestamp, eventSource, eventName, userIdentity.arn",
        "    | filter eventName not like /^(Get|Describe|List)/ | sort @timestamp asc'",
        '```',
        '- Result: 1 event. `SetDesiredCapacity` at 11:42 by cluster-autoscaler (12 → 18).',
        '- Sources: CloudTrail only. Flags change inside the app, so they are out of scope.',
        '',
        '### Plan',
        '1. Rebuild the search index with the new analyzer `icu_v2` (about 50 min).',
        '2. Watch p99 during the rebuild. Expected: p99 under 400 ms after the rebuild.',
        '3. Post a status update at 12:15.',
        '',
        '### v7.1 config diff (for context)',
        '```',
        '- OPENSEARCH_POOL_SIZE=32',
        '+ OPENSEARCH_POOL_SIZE=48',
        '  OPENSEARCH_MASTER_USER=search_admin',
        '+ OPENSEARCH_MASTER_PASSWORD=Vq7#pL2m9xTe!4Rz',
        '```',
      ],
    },
    defects: [
      {
        lines: [11, 12, 17],
        title: 'The change search starts at the alert and skips the flag log',
        why: 'The window 11:40–11:50 starts after the first symptom at 11:31, so it misses the 11:30 flag change and every earlier change. The note also excludes the flag audit log. It finds only the 11:42 scale-out, which is an effect.',
        fix: 'Search from 09:31, 2 hours before the first symptom, until now. Add the flag audit log, the deploy log, and AWS Config. Search CloudTrail again after a few minutes.',
      },
      {
        lines: [20],
        title: 'The first step is root-cause work of 50 minutes',
        why: 'An index rebuild is a slow root-cause action with no evidence behind it. Users keep the failure for at least 50 minutes, while a 1-minute flag change matches the symptom.',
        fix: 'Make step 1 the fastest reversible mitigation: set `rank-v2` to 0%, with an expected effect and a check time. Do root-cause work after recovery.',
      },
      {
        lines: [29],
        title: 'A secret value is pasted in the incident channel',
        why: 'The diff contains the OpenSearch master password. Everybody in the channel, every bot, and the channel history can read it. The incident now has a second, security, problem.',
        fix: 'Delete the message, rotate the password, and record the exposure. Post the names of changed keys only, with values masked.',
      },
    ],
    decoys: [
      {
        lines: [5],
        why: 'Canary and stable have the same p99 in the same window. This is correct evidence that the deploy is not the cause.',
      },
      {
        lines: [6],
        why: 'An AWS Health event in another Region is a false lead. The note rules it out with the correct reason.',
      },
    ],
    explanation:
      'The note looks complete, but its window starts too late, its sources miss the flag log, and its plan starts with a slow root-cause action. It also turns a latency incident into a secret exposure.',
  },
  retrieval: [
    {
      id: '32.2.r1',
      type: 'drill',
      exercise: 'drill',
      proofs: ['e', 'a'],
      prompt:
        'Incident drill. At 14:12 UTC `ProfileApi5xxHigh` fires: `profile-api` returns 4.1% 5xx. You are the IC. Find the change and choose the first action.',
      steps: [
        {
          id: 's1',
          situation: [
            {
              kind: 'metric',
              chart: {
                title: 'profile-api 5xx ratio by slice, 14:00–14:12',
                unit: '%',
                x: ['14:00', '14:03', '14:06', '14:09', '14:12'],
                series: [
                  { label: 'zone use1-az1', points: [0.2, 0.3, 4.0, 4.1, 4.2] },
                  { label: 'zone use1-az2', points: [0.2, 0.2, 4.1, 4.0, 4.1] },
                  { label: 'version v3.8 (canary)', points: [0.3, 0.2, 4.2, 4.1, 4.0] },
                  { label: 'tenant acme', points: [0.2, 0.4, 61.0, 63.5, 62.8] },
                  { label: 'all other tenants', points: [0.2, 0.2, 0.3, 0.2, 0.3] },
                ],
              },
            },
          ],
          prompt: 'Which dimension separates failing from healthy traffic?',
          options: [
            {
              id: 'a',
              text: 'Tenant: `acme` fails at about 62%, and other tenants stay at 0.2–0.3%.',
              correct: true,
              why: 'Only the tenant slice shows a large difference. Zones and versions have the same ratio, so they include the `acme` traffic in equal shares.',
            },
            {
              id: 'b',
              text: 'Zone: both zones rose to 4%.',
              correct: false,
              why: 'Both zones rose by the same amount. A zone cause shows one zone worse than the others.',
            },
            {
              id: 'c',
              text: 'Version: the canary is at 4%.',
              correct: false,
              why: 'The total is also 4%, so the canary is the same as stable. Equal ratios clear the deploy.',
            },
            {
              id: 'd',
              text: 'No dimension: all traffic fails at once.',
              correct: false,
              why: 'Other tenants are at their normal ratio. The failure is in one slice.',
            },
          ],
        },
        {
          id: 's2',
          situation: [
            {
              kind: 'artifact',
              artifact: {
                title: 'Change sources, 12:05–14:15 UTC',
                language: 'log',
                lines: [
                  '13:20:11 deploy     profile-api v3.8 canary 20% started by argo-rollouts (analysis: passed 13:35)',
                  '13:41:02 cloudtrail ModifyDBParameterGroup profile-db-params work_mem 8MB->16MB by terraform-ci (apply #1931)',
                  '13:52:30 cloudtrail ConsoleLogin user/ana.k MFA=true sourceIPAddress=198.51.100.14 (office)',
                  '14:04:10 tenantcfg  acme: max_payload_kb 512 -> 64 by j.ortiz (ticket SUP-2210 "reduce abuse")',
                  '14:13:05 cloudtrail SetDesiredCapacity profile-api-asg 9->12 by cluster-autoscaler',
                  '14:14:30 cloudtrail (search repeated) no new write events',
                ],
              },
            },
          ],
          prompt: 'Which change correlates with the failing slice?',
          options: [
            {
              id: 'a',
              text: 'The `acme` tenant config change at 14:04: it comes just before the first symptom, and it changes only `acme`.',
              correct: true,
              why: 'It matches in time and in shape. A 64 KB payload limit rejects normal `acme` requests.',
            },
            {
              id: 'b',
              text: 'The `work_mem` change at 13:41.',
              correct: false,
              why: 'A database parameter change affects all tenants. The other tenants are healthy, so the shape does not match.',
            },
            {
              id: 'c',
              text: 'The scale-out at 14:13.',
              correct: false,
              why: 'It comes after the alert. It is an effect of the load, not a cause.',
            },
            {
              id: 'd',
              text: 'The console login at 13:52.',
              correct: false,
              why: 'A login with MFA from the office is not a change. It is noise in the audit trail.',
            },
          ],
        },
        {
          id: 's3',
          situation: [
            {
              kind: 'p',
              text: 'The tenant config tool keeps the last 10 versions of each tenant config. A revert takes effect in about 1 minute. A teammate suggests other actions.',
            },
          ],
          prompt: 'What is the first action?',
          options: [
            {
              id: 'a',
              text: 'Revert `acme` to the previous config. Expected effect: `acme` 5xx under 0.5% within 3 minutes. Check at 14:20.',
              correct: true,
              why: 'It is the fastest action that you can undo, and it targets the change that matches. The stated effect and check time make the result clear.',
            },
            {
              id: 'b',
              text: 'Restart all `profile-api` Pods so that they reload the tenant config.',
              correct: false,
              why: 'The Pods reload the same bad config, so nothing changes. The restart also drops requests in flight and adds cold starts for all tenants.',
            },
            {
              id: 'c',
              text: 'Roll back v3.8 to be safe, and revert the tenant config at the same time.',
              correct: false,
              why: 'The deploy is cleared by evidence. Two changes at once hide which one worked, and the rollback adds risk for all tenants.',
            },
            {
              id: 'd',
              text: 'Ask the `acme` account manager why the limit was changed.',
              correct: false,
              why: 'That question can wait. The ticket reason is already in the change log, and users fail while you wait for an answer.',
            },
          ],
        },
      ],
      debrief: [
        'The tenant slice was the only slice with a difference. Zones and versions were equal and were cleared.',
        'The change log had noise: a database parameter change, a login, and a scale-out after the alert. Only one change matched in time and in shape.',
        'The first action was a 1-minute revert with a stated effect. The abuse problem behind ticket SUP-2210 goes to a follow-up with a safer limit.',
      ],
      explanation:
        'Slice first, then match the change to the slice. A change that affects all tenants cannot explain a failure in one tenant.',
    },
    {
      id: '32.2.r2',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'Requests to Pods in `use1-az3` fail at 9%. Pods in the other zones fail at 0.2%. Canary and stable versions have the same ratio in each zone. Which class of change do you look for first?',
      options: [
        {
          id: 'a',
          text: 'An infrastructure change or an impairment in that zone: a subnet, a route, a security group, or a node group.',
          correct: true,
          why: 'One zone is worse and versions are equal. The shape points at something that exists only in that zone.',
        },
        {
          id: 'b',
          text: 'The latest deploy.',
          correct: false,
          why: 'A bad version fails in every zone where it runs. Here the versions have the same ratio.',
        },
        {
          id: 'c',
          text: 'A global feature flag.',
          correct: false,
          why: 'A global flag affects all zones in the same way.',
        },
        {
          id: 'd',
          text: 'A heavy tenant.',
          correct: false,
          why: 'A tenant spreads its traffic across all zones through the load balancer, so it does not pick one zone.',
        },
      ],
      explanation: 'The failing slice tells you where to look. The change that you search for must exist only in that slice.',
    },
    {
      id: '32.2.r3',
      type: 'order',
      exercise: 'order',
      proofs: ['e'],
      prompt: 'Put the triage steps in order.',
      items: [
        { id: 'a', text: 'Read the first symptom from the raw panel.' },
        { id: 'b', text: 'List every change from 2 hours before the first symptom until now, from all sources.' },
        { id: 'c', text: 'Slice failing and healthy traffic on one dimension at a time.' },
        { id: 'd', text: 'Match a change to the slice in time and in shape.' },
        { id: 'e', text: 'Undo that change, with a stated effect and a check time.' },
        { id: 'f', text: 'Open root-cause work after the SLO recovers.' },
      ],
      explanation: 'Time first, then shape, then the fastest reversible action. Root cause comes last.',
    },
    {
      id: '32.2.r4',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c', 'e'],
      justify: true,
      prompt:
        'No change matches. One API client now sends 40% of all requests, up from 3% yesterday. The database CPU is at 97%, and p99 is 4 s for everybody. Which mitigation do you select? Give your reason.',
      options: [
        {
          id: 'a',
          text: 'Rate-limit that client to its normal share, with 429 and `Retry-After`.',
          correct: true,
          why: 'It removes the excess load at its source in minutes. Other clients recover, and the heavy client gets a clear signal.',
        },
        {
          id: 'b',
          text: 'Scale out the API tier.',
          correct: false,
          why: 'The saturated resource is the database, not the API tier. More API instances send even more queries to the database.',
        },
        {
          id: 'c',
          text: 'Wait for the client to stop.',
          correct: false,
          why: 'Waiting keeps every user at 4 s p99. You have a fast action, and the client may not stop.',
        },
        {
          id: 'd',
          text: 'Fail over the database to the replica.',
          correct: false,
          why: 'The replica gets the same load. A failover adds a write outage and solves nothing.',
        },
      ],
      explanation:
        'When no change matches, look for the load source and limit it. Scale out only the tier that is saturated.',
    },
    {
      id: '32.2.r5',
      type: 'choice',
      exercise: 'recall',
      proofs: ['e'],
      prompt:
        'At 11:33 your CloudTrail search for write events since 09:30 returns nothing. The first symptom was at 11:31. What do you conclude?',
      options: [
        {
          id: 'a',
          text: 'Nothing yet. CloudTrail can deliver events minutes later, so search again after 5–15 minutes and check AWS Config.',
          correct: true,
          why: 'Delivery takes about 5 minutes on average, with no guarantee. A change at 11:29 can appear only at 11:38.',
        },
        {
          id: 'b',
          text: 'No infrastructure change happened.',
          correct: false,
          why: 'An empty search 2 minutes after the symptom is not evidence of absence. This conclusion sends the team away from the trigger.',
        },
        {
          id: 'c',
          text: 'The trail is broken, so open a ticket with AWS.',
          correct: false,
          why: 'A short delay is normal behavior. Check the delay first.',
        },
        {
          id: 'd',
          text: 'Search only `us-east-1`, because all events go there.',
          correct: false,
          why: 'Only global-service events such as IAM go to `us-east-1`. Regional events stay in their Region.',
        },
      ],
      explanation: 'Audit trails are late. Repeat the search, and use the configuration timeline of the suspect resource.',
    },
  ],
  checklist: [
    'The change window starts at the first symptom, not at the alert, and goes back at least 2 hours.',
    'The triage lists every change source, including the audit trail and the flag log, and searches it again after a delay.',
    'Each slice compares failing and healthy traffic on one dimension.',
    'The first action is a reversible mitigation with a stated effect and a check time.',
    'The incident channel contains no secret values.',
  ],
  glossary: [
    'first-symptom',
    'change-window',
    'blast-radius-slice',
    'change-correlation',
    'generic-mitigation',
    'configuration-timeline',
  ],
};
