import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'blame-language',
    term: 'Blame language',
    definition:
      'Text that makes a person or an agent the cause. Signals: a name with a negative verb, a judgment word such as "careless", or "human error" as a cause. It stops the inquiry before it reaches the system conditions.',
  },
  {
    id: 'postmortem-counterfactual',
    term: 'Counterfactual (postmortem)',
    definition:
      'A statement about what did not happen: "should have", "failed to", "forgot to". It describes an imagined path, not the facts, and it hides what the person saw.',
  },
  {
    id: 'evidence-pack',
    term: 'Evidence pack',
    definition:
      'The exported records of an incident: alert history, audit events, deploy and config events, and migration logs. It also has metric snapshots with their queries, log queries, and the chat log. Export it before the sources expire.',
    aws: 'AWS CloudTrail (event history 90 days; trails for longer)',
    gcp: 'Cloud Audit Logs (Admin Activity 400 days)',
    azure: 'Azure Activity Log (90 days)',
  },
  {
    id: 'claim-evidence-check',
    term: 'Claim-to-evidence check',
    definition:
      'A review step that links each timeline row and each factor in a postmortem to one evidence item. It marks each claim supported, contradicted, or with no evidence.',
  },
  {
    id: 'contradicted-claim',
    term: 'Contradicted claim',
    definition:
      'A claim in a postmortem that its own evidence proves false. Example: "the alert paged at 14:03", but the alert history shows a chat-only receiver. It blocks approval.',
  },
  {
    id: 'four-questions',
    term: 'Four questions (contributing factors)',
    definition:
      'Four questions that find missing factors: why did the trigger happen, why did it reach users, why was detection slow, and why was mitigation slow.',
  },
  {
    id: 'alertmanager-root-route',
    term: 'Root route (Alertmanager)',
    definition:
      'The top route of the Alertmanager routing tree. An alert that matches no child route goes to the root receiver. If the root receiver is a chat channel, a page alert with a wrong label sends no page.',
  },
  {
    id: 'restricted-postmortem',
    term: 'Restricted postmortem',
    definition:
      'A postmortem with read access limited to named people. A security-incident postmortem stays restricted until the fix ships, because it describes an open weakness.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd33-2-blame-rewrite',
    title: 'Rewrite blame lines as system lines',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'b1', kind: 'note', label: 'Rivera ignored', sub: 'draft line', col: 0, row: 0 },
      { id: 'b2', kind: 'note', label: 'careless agent', sub: 'draft line', col: 0, row: 1 },
      { id: 'b3', kind: 'note', label: 'should have seen', sub: 'counterfactual', col: 0, row: 2 },
      { id: 's1', kind: 'note', label: 'no page sent', sub: 'route mismatch', col: 2, row: 0 },
      { id: 's2', kind: 'note', label: 'writer stats', sub: 'no reader check', col: 2, row: 1 },
      { id: 's3', kind: 'note', label: 'Slack-only alert', sub: 'what on-call saw', col: 2, row: 2 },
    ],
    edges: [
      { id: 'w1', from: 'b1', to: 's1', kind: 'sync', label: 'rewrite' },
      { id: 'w2', from: 'b2', to: 's2', kind: 'sync', label: 'rewrite' },
      { id: 'w3', from: 'b3', to: 's3', kind: 'sync', label: 'rewrite' },
    ],
  },
  {
    id: 'd33-2-draft-pipeline',
    title: 'How an agent drafts a postmortem',
    cols: 4,
    rows: 4,
    groups: [{ id: 'gp', label: 'evidence pack', col: 0, row: 0, w: 1, h: 4 }],
    nodes: [
      { id: 'cl', kind: 'datastore', label: 'chat log', sub: 'opinions, guesses', col: 0, row: 0 },
      { id: 'ah', kind: 'datastore', label: 'alert history', sub: 'receiver, times', col: 0, row: 1 },
      { id: 'at', kind: 'datastore', label: 'audit trail', sub: 'changes, actors', col: 0, row: 2 },
      { id: 'mt', kind: 'datastore', label: 'metrics', sub: 'query + range', col: 0, row: 3 },
      { id: 'ag', kind: 'process', label: 'drafting agent', sub: 'fast, fluent', col: 1, row: 1 },
      { id: 'dr', kind: 'note', label: 'draft', sub: 'claims', col: 2, row: 1 },
      { id: 'rv', kind: 'client', label: 'reviewer', sub: 'owner', col: 3, row: 1 },
    ],
    edges: [
      { id: 'p1', from: 'cl', to: 'ag', kind: 'sync' },
      { id: 'p2', from: 'ah', to: 'ag', kind: 'sync' },
      { id: 'p3', from: 'at', to: 'ag', kind: 'sync' },
      { id: 'p4', from: 'mt', to: 'ag', kind: 'sync' },
      { id: 'p5', from: 'ag', to: 'dr', kind: 'sync' },
      { id: 'p6', from: 'dr', to: 'rv', kind: 'sync' },
      { id: 'p7', from: 'rv', to: 'at', kind: 'link', label: 'evidence check', labelSide: 'b' },
    ],
    steps: [
      { caption: 'The agent reads four sources. The chat log holds opinions and guesses next to facts.', active: ['gp', 'cl', 'ah', 'at', 'mt', 'ag', 'p1', 'p2', 'p3', 'p4'] },
      { caption: 'The agent writes a fluent draft fast. Times can come from chat posts, not from the alert history.', active: ['ag', 'dr', 'p5'], packet: 'p5' },
      { caption: 'The reviewer reads the draft. Fluent text is not evidence.', active: ['dr', 'rv', 'p6'], packet: 'p6' },
      { caption: 'The reviewer goes back to the sources and checks each claim against one evidence item.', active: ['rv', 'gp', 'at', 'p7'], packet: 'p7' },
    ],
  },
  {
    id: 'd33-2-claim-check',
    title: 'Claim-to-evidence check',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'c1', kind: 'note', label: 'index dropped', sub: 'draft: 13:52', col: 0, row: 0 },
      { id: 'c2', kind: 'note', label: 'paged at 14:03', sub: 'draft claim', col: 0, row: 1 },
      { id: 'c3', kind: 'note', label: 'worker CPU high', sub: 'draft claim', col: 0, row: 2 },
      { id: 'v1', kind: 'datastore', label: 'migration log', sub: '13:52:10 DROP', col: 1, row: 0 },
      { id: 'v2', kind: 'datastore', label: 'alert history', sub: 'default-slack', col: 1, row: 1 },
      { id: 'v3', kind: 'datastore', label: 'metrics', sub: 'no query linked', col: 1, row: 2 },
      { id: 'r1', kind: 'note', label: 'supported', col: 2, row: 0 },
      { id: 'r2', kind: 'note', label: 'contradicted', sub: 'blocker', col: 2, row: 1 },
      { id: 'r3', kind: 'note', label: 'no evidence', sub: 'remove or prove', col: 2, row: 2 },
    ],
    edges: [
      { id: 'k1', from: 'c1', to: 'v1', kind: 'link' },
      { id: 'k2', from: 'c2', to: 'v2', kind: 'link' },
      { id: 'k3', from: 'c3', to: 'v3', kind: 'link' },
      { id: 'k4', from: 'v1', to: 'r1', kind: 'link' },
      { id: 'k5', from: 'v2', to: 'r2', kind: 'link' },
      { id: 'k6', from: 'v3', to: 'r3', kind: 'link' },
    ],
    steps: [
      { caption: 'The migration log has the DROP at 13:52:10. The claim is supported.', active: ['c1', 'v1', 'r1', 'k1', 'k4'] },
      {
        caption: 'The alert history shows receiver `default-slack`, not the pager. The claim "paged at 14:03" is contradicted.',
        active: ['c2', 'v2', 'r2', 'k2', 'k5'],
        failed: ['c2', 'r2'],
      },
      { caption: 'No metric query backs the CPU claim. Add the query and its time range, or remove the claim.', active: ['c3', 'v3', 'r3', 'k3', 'k6'] },
    ],
  },
  {
    id: 'd33-2-four-questions',
    title: 'Four questions find the missing factor',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'q1', kind: 'note', label: 'trigger?', sub: 'index dropped', col: 0, row: 0 },
      { id: 'q2', kind: 'note', label: 'reached users?', sub: 'reader seq scans', col: 1, row: 0 },
      { id: 'q3', kind: 'note', label: 'detected late?', sub: '22 min', col: 2, row: 0 },
      { id: 'q4', kind: 'note', label: 'mitigated late?', sub: '19 min rebuild', col: 3, row: 0 },
      { id: 'pg', kind: 'external', label: 'pager', sub: 'no page', col: 2, row: 1 },
    ],
    edges: [
      { id: 'g1', from: 'q1', to: 'q2', kind: 'sync' },
      { id: 'g2', from: 'q2', to: 'q3', kind: 'sync' },
      { id: 'g3', from: 'q3', to: 'q4', kind: 'sync' },
      { id: 'g4', from: 'q3', to: 'pg', kind: 'sync', label: 'route: no page' },
    ],
    steps: [
      { caption: 'Why did the trigger happen? The agent checked `idx_scan` on the writer only.', active: ['q1'] },
      { caption: 'Why did it reach users? The worker lookup runs on the reader, which now does sequential scans.', active: ['q1', 'q2', 'g1'], packet: 'g1' },
      {
        caption: 'Why was detection slow? The alert fired at 14:03, but its route sent it to a chat channel. No page left Alertmanager.',
        active: ['q2', 'q3', 'pg', 'g2', 'g4'],
        packet: 'g4',
        failed: ['g4', 'pg'],
      },
      { caption: 'Why was mitigation slow? The index rebuild on 80 M rows took 19 minutes, from 14:44 to 15:03.', active: ['q3', 'q4', 'g3'], packet: 'g3' },
    ],
  },
];

export const lesson: Lesson = {
  id: '33.2',
  title: 'Review an agent-drafted postmortem',
  minutes: 24,
  objectives: [
    'Find the blame language and the missing contributing factor in an agent-drafted postmortem, and rewrite the contributing factors.',
    'Check each claim in a draft against the evidence pack, and mark it supported, contradicted, or with no evidence.',
    'Find credentials and personal data in a postmortem before it is published.',
  ],
  pretest: [
    {
      id: '33.2.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'An agent checks `pg_stat_user_indexes` on the Aurora PostgreSQL writer. The index shows `idx_scan = 0` after 30 days. The service runs its lookup query on the reader endpoint. Is the index safe to drop?',
      options: [
        {
          id: 'a',
          text: 'Not proven. Index statistics are local to each instance, so the reader can use the index every second.',
          correct: true,
          why: 'Cumulative statistics count scans on the instance that ran them. The writer never sees the reader scans.',
        },
        {
          id: 'b',
          text: 'Yes. Aurora instances share one storage volume, so the statistics are shared too.',
          correct: false,
          why: 'Aurora shares the data pages, not the statistics. Each instance keeps its own counters in memory.',
        },
        {
          id: 'c',
          text: 'Yes, if the statistics were not reset in the last 30 days.',
          correct: false,
          why: 'A long window helps only on the instance that runs the queries. Here the queries run elsewhere.',
        },
        {
          id: 'd',
          text: 'Yes, because PostgreSQL would use another index with no cost.',
          correct: false,
          why: 'If no other index fits the filter, the planner uses a {{term:sequential-scan|sequential scan}}, which can be thousands of times slower.',
        },
      ],
      explanation: 'Check index use on every instance that runs queries: the writer and each reader.',
    },
    {
      id: '33.2.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'An alert has the labels `severity="page"` and `team="payments"`. The Alertmanager child route matches `team="payment"` and `severity="page"`, with receiver `payments-pager`. The root receiver is `default-slack`. Where does the alert go?',
      options: [
        {
          id: 'a',
          text: 'To `default-slack` only. No page goes out.',
          correct: true,
          why: 'The child route needs every matcher to match. "payment" is not "payments", so the alert falls to the root route receiver.',
        },
        {
          id: 'b',
          text: 'To `payments-pager`, because the severity matches.',
          correct: false,
          why: 'All matchers of a route must match. One matching label is not enough.',
        },
        {
          id: 'c',
          text: 'Nowhere. Alertmanager drops alerts that match no route.',
          correct: false,
          why: 'Alertmanager never drops them: the root route catches every alert. That is why a mismatch is silent.',
        },
        {
          id: 'd',
          text: 'To both receivers.',
          correct: false,
          why: 'Only a matching child route with `continue: true` sends to more than one receiver. Here the child does not match.',
        },
      ],
      explanation: 'A route mismatch does not fail. It sends the page to the root receiver, often a chat channel with no page.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'On 2026-11-26 at 13:52 UTC, an agent-written migration runs `DROP INDEX CONCURRENTLY idx_payments_provider_ref`. The agent checked `idx_scan = 0` on the Aurora writer. The `payments-worker` lookup query runs on the {{term:reader-endpoint|reader endpoint}}.',
    },
    {
      kind: 'p',
      text: 'Worker time per message goes from 40 ms to 2.1 s. The oldest message in `payments-events` reaches 41 minutes, and 3,100 refunds are late. The agent draft says: "Root cause: on-call engineer A. Rivera ignored the alert for 22 minutes. The migration agent was careless and dropped a needed index."',
    },
    {
      kind: 'p',
      text: 'You review the draft before it goes to the whole engineering group. You must find what is wrong, what is missing, and what must not be published.',
    },
  ],
  segments: [
    {
      id: '33.2.s1',
      heading: 'Blame in text, and the rewrite',
      blocks: [
        {
          kind: 'p',
          text: 'Find {{term:blame-language|blame language}} by its signals. Each signal stops the inquiry at a person or an agent, before it reaches a condition that you can change.',
        },
        {
          kind: 'list',
          items: [
            'A name with a negative verb: "A. Rivera ignored the alert".',
            'A {{term:postmortem-counterfactual|counterfactual}}: "should have", "failed to", "forgot".',
            'A judgment word: "careless", "ignored", "obvious", "sloppy".',
            '"Human error" as a cause, or "the agent was wrong" as a cause.',
          ],
        },
        {
          kind: 'p',
          text: 'Rewrite each line with three parts: the role, what the role saw, and what the system allowed or blocked. Example: "The alert went to a chat channel with no page, so on-call did not see it until a support escalation at 14:25."',
        },
        { kind: 'diagram', diagramId: 'd33-2-blame-rewrite', caption: 'Each blame line becomes a system line that an action item can change.' },
        {
          kind: 'ask',
          question: 'Why does blame make the next incident worse, not only this postmortem?',
          answer:
            'People stop reporting near misses and stop writing down their manual fixes. The audit trail then shows changes with no ticket. The next postmortem has less evidence, and the same condition stays hidden.',
        },
      ],
    },
    {
      id: '33.2.s2',
      heading: 'How agent drafts go wrong',
      blocks: [
        {
          kind: 'p',
          text: 'An agent collects timeline rows from logs and chat fast. The draft reads well, so its defects pass a quick read. Look for these patterns.',
        },
        {
          kind: 'list',
          items: [
            'Fluent claims with no evidence link.',
            'Times copied from chat posts, not from the alert history.',
            'Opinions from the chat log stated as facts.',
            'The first hypothesis kept as the root cause.',
            'False leads left out, so the next responder checks them again.',
            'Raw log lines pasted with secrets or personal data.',
          ],
        },
        { kind: 'diagram', diagramId: 'd33-2-draft-pipeline', caption: 'The reviewer closes the loop back to the evidence pack.' },
        {
          kind: 'notice',
          level: 'warning',
          text: 'A postmortem has wide read access. A credential in it is an exposure: redact it and rotate the credential, as lesson 14.7 says. A security-incident postmortem is a {{term:restricted-postmortem|restricted postmortem}} until the fix ships.',
        },
      ],
    },
    {
      id: '33.2.s3',
      heading: 'Claim-to-evidence check',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:claim-evidence-check|claim-to-evidence check}} links every timeline row and every factor to one item in the {{term:evidence-pack|evidence pack}}. Then you mark each claim with one of three states.',
        },
        {
          kind: 'table',
          head: ['State', 'Meaning', 'Review result'],
          rows: [
            ['Supported', 'An evidence item shows the claim: alert history entry, audit event, migration log line, metric query with its range, log query', 'Keep'],
            ['Contradicted', 'An evidence item shows something different', 'Blocker: fix the claim and look for the factor it hid'],
            ['No evidence', 'No item backs the claim', 'Add the evidence, or remove the claim'],
          ],
        },
        { kind: 'diagram', diagramId: 'd33-2-claim-check', caption: 'Three claims, three results.' },
        {
          kind: 'p',
          text: 'A {{term:contradicted-claim|contradicted claim}} is more than a wrong fact. It usually hides a factor. "Paged at 14:03" was false because the page went to a chat channel, and that is the missing detection factor.',
        },
      ],
    },
    {
      id: '33.2.s4',
      heading: 'Find the missing factor with four questions',
      blocks: [
        {
          kind: 'p',
          text: 'Ask the {{term:four-questions|four questions}}: why did the trigger happen, why did it reach users, why was detection slow, and why was mitigation slow. Drafts answer the first two and skip the last two.',
        },
        { kind: 'diagram', diagramId: 'd33-2-four-questions', caption: 'Step 3 finds the factor that the draft missed.' },
        {
          kind: 'p',
          text: 'Missing factors hide most often in detection and routing. The {{term:alerting-rule|alert rule}} exists, but the {{term:alert-route|alert route}} sends it to nobody. In {{term:alertmanager|Alertmanager}}, an alert that matches no child route goes to the {{term:alertmanager-root-route|root route}} receiver. So check the alert rule and the route together.',
        },
        {
          kind: 'artifact',
          artifact: {
            title: 'Test the route of a page alert (Alertmanager 0.27+)',
            language: 'shell',
            lines: [
              '$ amtool config routes test --config.file=alertmanager.yml team=payments severity=page',
              'default-slack',
              '$ amtool config routes test --config.file=alertmanager.yml team=payment severity=page',
              'payments-pager',
            ],
          },
        },
        {
          kind: 'ask',
          question: 'The rule and the route each pass their own review. Why does the defect still reach production?',
          answer:
            'Each file is correct alone. The defect is the relation between a label in one file and a matcher in the other. Only a check that reads both, such as a CI route test for every page alert, finds it.',
        },
      ],
    },
  ],
  worked: {
    title: 'Rewrite the contributing factors of the payments-worker draft',
    problem: [
      {
        kind: 'p',
        text: 'The draft names A. Rivera and calls the migration agent careless. You have the Alertmanager history, the route file, the migration log, and the worker metrics. Rewrite the factors section.',
      },
      {
        kind: 'artifact',
        artifact: {
          title: 'Evidence excerpts (UTC)',
          language: 'log',
          lines: [
            'migration  2026-11-26T13:52:10Z dbmate up 20261126_drop_idx_payments_provider_ref OK (writer: payments-db)',
            'alertmgr   PaymentsQueueOldestMessageHigh firing startsAt=2026-11-26T14:03:00Z receiver=default-slack',
            'route      matchers: [team="payment", severity="page"] receiver=payments-pager',
            'rule       labels: {severity: page, team: payments}',
            'channel    2026-11-26T14:25:41Z support-lead: refunds late for 40+ customers, paging payments on-call',
            'psql       2026-11-26T14:44:02Z CREATE INDEX CONCURRENTLY ... ; 2026-11-26T15:03:17Z index valid',
            'staging    payments table: 10,412 rows | production: 80.2 M rows',
          ],
        },
      },
    ],
    steps: [
      {
        text: 'Mark the blame lines: "A. Rivera ignored the alert for 22 minutes" and "the migration agent was careless".',
        fade: 0,
      },
      {
        text: 'For each line, ask what the actor had. On-call had no page. The agent had the statistics of the writer only, and the checklist asked for nothing more.',
        fade: 0,
      },
      {
        text: 'Check "ignored for 22 minutes" against the Alertmanager history. The alert fired at 14:03 to `default-slack`, so no page reached on-call. The claim is contradicted.',
        fade: 1,
      },
      {
        text: 'Add the missing factor. The route matcher is `team="payment"`, and the alert label is `team="payments"`. The alert falls to the root route, and on-call is paged by hand at 14:25.',
        fade: 1,
      },
      {
        text: 'Rewrite the agent line as conditions. Index statistics are local to each instance, and the migration checklist has no step for reader instances. Staging has 10,000 rows, not 80 M, so the slow plan did not show there.',
        fade: 2,
      },
      {
        text: 'Order the factors with evidence. Trigger: the 13:52 drop. Conditions: writer-only statistics and small staging data. Detection delay: the route mismatch, 22 minutes. Mitigation delay: the 19-minute index rebuild.',
        fade: 0,
      },
    ],
    result:
      'The rewritten section names no person and no "careless" agent. It adds the routing factor that the draft missed, and every factor links to one evidence line.',
  },
  failureModes: [
    {
      title: 'Blame stops reports',
      symptom: 'After two postmortems that name people, engineers stop reporting near misses and stop recording manual fixes.',
      signals:
        'Near-miss posts in the incident channel fall from 6 per month to 0. The audit trail shows manual changes, such as `ModifyDBParameterGroup`, with no linked ticket.',
      fix: 'Add a blameless-language check to every postmortem review. The reviewer rewrites blame lines before publication.',
    },
    {
      title: 'Unverified agent claims',
      symptom: 'A published postmortem has a wrong time and a quote that nobody said. The action items target the wrong delay.',
      signals:
        'The draft says "alert fired 14:20", but the alert history shows `startsAt=14:03`. A quoted chat post does not exist in the chat export.',
      fix: 'Require an evidence link on every row. For SEV1 and SEV2, the reviewer checks every row, not a sample.',
    },
    {
      title: 'Data leak through the postmortem',
      symptom: 'A credential and customer data reach every reader of the postmortem repository.',
      signals:
        'The secret scanner flags `postgres://payments_worker:...@` in the postmortem repository. A pasted log line has a customer email.',
      fix: 'Redact before publication. Rotate the exposed credential. Use counts and opaque ids, such as `rf_8KQ2M7`, in place of personal data.',
    },
  ],
  drill: {
    id: '33.2.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'e'],
    prompt:
      'Review the agent-drafted postmortem with the alert rule, the route, and the migration it refers to. Mark the lines that must change before publication.',
    artifact: {
      title: 'INC-4502: agent draft + alerts + route + migration',
      language: 'markdown',
      lines: [
        '# Postmortem: late refunds from payments-worker (DRAFT)',
        'Incident: INC-4502 | SEV2 | Owner: D. Novak | Review: 2026-12-01',
        '',
        '## Root cause',
        'On-call engineer A. Rivera ignored the alert for 22 minutes.',
        'The migration agent was careless and dropped a needed index.',
        '',
        '## Timeline (UTC)',
        '| 13:52 | Migration 20261126_drop_idx_payments_provider_ref ran on writer | dbmate log |',
        '| 13:54 | Worker log: {"msg":"slow provider_ref lookup","refund_id":"rf_8KQ2M7","customer_email":"j.moreau@example.com","duration_ms":2134,"db":"postgres://payments_worker:Zr7uQ1mW9e@payments-db.cluster-ro-c4h1.eu-west-1.rds.amazonaws.com:5432/payments"} | worker logs |',
        '| 14:03 | PaymentsQueueOldestMessageHigh fired and paged on-call | Alertmanager |',
        '| 14:10 | Checked catalog-api 5xx spike: deploy 2026.11.26-3 of catalog-api, payments-worker does not call it; ruled out | deploy log |',
        '| 14:25 | Support escalation; on-call starts work | channel |',
        '| 14:44 | CREATE INDEX CONCURRENTLY started | psql session |',
        '| 15:03 | Index valid; worker time back to 40 ms | Grafana |',
        '',
        '--- alerts/payments.rules.yaml ---',
        '- alert: PaymentsQueueOldestMessageHigh',
        '  expr: max(aws_sqs_approximate_age_of_oldest_message_maximum{dimension_QueueName="payments-events"}) > 300',
        '  for: 5m',
        '  labels:',
        '    severity: page',
        '    team: payments',
        '  annotations:',
        '    runbook_url: https://runbooks.internal/payments/queue-age',
        '',
        '--- alertmanager/alertmanager.yml (excerpt) ---',
        'route:',
        '  receiver: default-slack',
        "  group_by: ['alertname', 'team']",
        '  routes:',
        '    - matchers: [\'team="payment"\', \'severity="page"\']',
        '      receiver: payments-pager',
        '    - matchers: [\'severity="ticket"\']',
        '      receiver: ticket-queue',
        '',
        '--- migrations/20261126_drop_idx_payments_provider_ref.sql ---',
        '-- migrate:up transaction:false',
        '-- idx_scan = 0 on payments-db writer (pg_stat_user_indexes, 30 days)',
        'DROP INDEX CONCURRENTLY IF EXISTS idx_payments_provider_ref;',
        '-- migrate:down transaction:false',
        'CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_payments_provider_ref ON payments (provider_ref);',
      ],
    },
    defects: [
      {
        lines: [5, 6],
        title: 'Blame language names a person and an agent as the cause',
        why: '"Ignored" and "careless" judge the actors and stop the inquiry. The agent had only the writer statistics (line 39), and the checklist asked for nothing more. A "Root cause" section with one person in it also hides the other factors.',
        fix: 'Replace the section with contributing factors in system terms: index statistics are local to each instance, and the migration check reads the writer only. Name no person or agent as a cause.',
      },
      {
        lines: [11, 23, 32],
        title: 'Missing factor: the page alert matches no child route',
        why: 'The rule sets `team: payments` (line 23), but the route matches `team="payment"` (line 32). The alert falls to the root receiver `default-slack`, so no page went out. The draft claim "paged on-call" on line 11 is contradicted, and it hides the 22-minute detection delay.',
        fix: 'Fix the matcher to `team="payments"`. Add a CI test that runs `amtool config routes test` for the labels of every page alert. Add the routing factor and correct the 14:03 row.',
      },
      {
        lines: [10],
        title: 'A database password and a customer email in the timeline',
        why: 'The pasted log line holds the `payments_worker` connection string with its password and a customer email address. The postmortem repository is readable by all engineers, so both are now exposed.',
        fix: 'Replace the row with "13:54 first slow lookup, 2.1 s (worker logs, query link)". Rotate the `payments_worker` password. Keep only the opaque `refund_id`.',
      },
    ],
    decoys: [
      {
        lines: [12],
        why: 'This is correct. A false lead is recorded with the evidence that ruled it out, so nobody checks it again.',
      },
      {
        lines: [38],
        why: '`transaction:false` is correct. PostgreSQL cannot run `DROP INDEX CONCURRENTLY` inside a transaction block, so the migration must turn the transaction off.',
      },
    ],
    explanation:
      'The routing defect crosses three files: the draft, the rule, and the route. The blame lines hide it, because "ignored the alert" looks like an answer to "why was detection slow?". Check every claim against the evidence before you accept it.',
  },
  retrieval: [
    {
      id: '33.2.r1',
      type: 'drill',
      exercise: 'drill',
      proofs: ['e', 'a'],
      prompt:
        'Failure drill. You review INC-4502 (late refunds from `payments-worker`) after the incident. The draft lists four factors. Use the evidence to keep the supported factor and reject the false leads.',
      steps: [
        {
          id: 's1',
          situation: [
            {
              kind: 'metric',
              chart: {
                title: 'payments-events oldest message age, 2026-11-26 (UTC)',
                unit: 'min',
                x: ['13:45', '13:55', '14:05', '14:15', '14:25', '14:35', '14:45', '14:55', '15:05', '15:15', '15:25'],
                series: [{ label: 'oldest message age', points: [0.4, 2, 10, 18, 25, 31, 36, 40, 41, 12, 1] }],
                threshold: { value: 5, label: 'alert: 300 s' },
              },
            },
            {
              kind: 'metric',
              chart: {
                title: 'payments-worker time per message',
                unit: 's',
                x: ['13:45', '13:55', '14:05', '14:15', '14:25', '14:35', '14:45', '14:55', '15:05', '15:15', '15:25'],
                series: [{ label: 'p50 time per message', points: [0.04, 2.1, 2.08, 2.12, 2.09, 2.11, 2.1, 2.1, 0.6, 0.05, 0.04] }],
              },
            },
            {
              kind: 'metric',
              chart: {
                title: 'payments-worker CPU',
                unit: '%',
                x: ['13:45', '13:55', '14:05', '14:15', '14:25', '14:35', '14:45', '14:55', '15:05', '15:15', '15:25'],
                series: [{ label: 'CPU, average of 12 Pods', points: [35, 12, 48, 13, 15, 12, 14, 13, 30, 38, 34] }],
              },
            },
            {
              kind: 'metric',
              chart: {
                title: 'pg_stat_user_tables.seq_scan on table payments, per minute',
                unit: 'scans/min',
                x: ['13:45', '13:55', '14:05', '14:15', '14:25', '14:35', '14:45', '14:55', '15:05', '15:15', '15:25'],
                series: [
                  { label: 'reader instance', points: [0, 310, 300, 305, 298, 310, 302, 300, 90, 0, 0] },
                  { label: 'writer instance', points: [0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0] },
                ],
              },
            },
            {
              kind: 'artifact',
              artifact: {
                title: 'events (UTC)',
                language: 'log',
                lines: [
                  '13:52:10 dbmate up 20261126_drop_idx_payments_provider_ref OK',
                  '14:05:30 karpenter: disrupting node ip-10-2-41-17 (expired), 3 payments-worker Pods rescheduled',
                  '14:10:02 catalog-api 5xx ratio 4.2% (deploy 2026.11.26-3 at 14:08)',
                ],
              },
            },
          ],
          prompt: 'Which factor does the evidence support as the cause of the slow worker?',
          options: [
            {
              id: 'a',
              text: 'Sequential scans on the reader after the index drop at 13:52.',
              correct: true,
              why: 'Reader sequential scans jump from 0 to about 300 per minute in the first sample after 13:52, together with the time per message. Both return to normal when the index is valid at 15:03.',
            },
            {
              id: 'b',
              text: 'The node replacement at 14:05 restarted Pods and emptied their connection pools.',
              correct: false,
              why: 'The time per message was already 2.1 s at 13:55, ten minutes before the node event. It stays the same after the Pods reschedule.',
            },
            {
              id: 'c',
              text: 'The `catalog-api` 5xx spike at 14:10.',
              correct: false,
              why: 'It starts 18 minutes after the slowdown. The draft timeline also shows that `payments-worker` does not call `catalog-api`.',
            },
            {
              id: 'd',
              text: 'Worker CPU saturation.',
              correct: false,
              why: 'Worker CPU falls from 35% to about 13%: the workers wait on the database. The one spike at 14:05 is the node replacement, not load.',
            },
          ],
        },
        {
          id: 's2',
          situation: [
            {
              kind: 'p',
              text: 'The draft lists "14:05 node replacement caused pool churn" as a contributing factor. The writer shows almost no sequential scans.',
            },
          ],
          prompt: 'What do you do with the node replacement row?',
          options: [
            {
              id: 'a',
              text: 'Keep it as a timeline row marked "false lead", with its evidence: the slowdown started before 14:05 and did not change at 14:05.',
              correct: true,
              why: 'A recorded false lead saves time in the next incident. The evidence shows it did not change the time per message.',
            },
            {
              id: 'b',
              text: 'Keep it as a contributing factor, because it happened during the incident.',
              correct: false,
              why: 'Time overlap is not a cause. A factor needs evidence that it changed the outcome.',
            },
            {
              id: 'c',
              text: 'Delete it from the timeline, because it is not related.',
              correct: false,
              why: 'If you delete it, the next responder sees the same event and checks it again. Record it with its evidence.',
            },
            {
              id: 'd',
              text: 'Use the writer sequential scans as proof that the index was not needed.',
              correct: false,
              why: 'The writer does not run the lookup. Statistics are local to each instance, so the writer counters say nothing about the reader.',
            },
          ],
        },
        {
          id: 's3',
          situation: [
            {
              kind: 'artifact',
              artifact: {
                title: 'Alertmanager history and pager log',
                language: 'log',
                lines: [
                  'alertmanager PaymentsQueueOldestMessageHigh state=firing startsAt=2026-11-26T14:03:00Z receiver=default-slack',
                  'pager        no incidents for service payments-oncall between 13:45 and 14:25',
                  'pager        2026-11-26T14:25:49Z manual page from support-lead to payments-oncall; ack 14:27:10',
                ],
              },
            },
          ],
          prompt: 'Why was detection slow?',
          options: [
            {
              id: 'a',
              text: 'The alert fired at 14:03 but matched no child route, so it went to the root receiver `default-slack` and paged nobody.',
              correct: true,
              why: 'The receiver field and the empty pager log show that no page left Alertmanager until the manual page at 14:25.',
            },
            {
              id: 'b',
              text: 'On-call ignored the page for 22 minutes.',
              correct: false,
              why: 'The pager log has no page before 14:25. On-call acknowledged the manual page in 81 seconds.',
            },
            {
              id: 'c',
              text: 'The `for: 5m` window is too long.',
              correct: false,
              why: 'It added 5 minutes before 14:03. The 22 minutes after 14:03 come from the route.',
            },
            {
              id: 'd',
              text: 'The CloudWatch metric arrived late.',
              correct: false,
              why: 'The alert fired at 14:03, so the metric was there. The delay is between firing and paging.',
            },
          ],
        },
        {
          id: 's4',
          situation: [
            {
              kind: 'p',
              text: 'The team has budget for two action items this sprint.',
            },
          ],
          prompt: 'Which pair addresses the factors that the evidence supports?',
          options: [
            {
              id: 'a',
              text: 'A migration check that reads `idx_scan` on the writer and every reader before a drop; a CI route test for every page alert.',
              correct: true,
              why: 'The first removes the per-instance statistics gap. The second catches any label and matcher mismatch before it ships.',
            },
            {
              id: 'b',
              text: 'Restart all `payments-worker` Pods every night to refill the connection pool; add 2 worker replicas.',
              correct: false,
              why: 'The pool was not the problem. A restart does not bring back the index, and more workers put more sequential scans on the reader.',
            },
            {
              id: 'c',
              text: 'Remind on-call to watch the Slack channel; ban agents from writing migrations.',
              correct: false,
              why: 'The first depends on memory and keeps the broken route. The second blames the author: a human with the same checklist makes the same drop.',
            },
            {
              id: 'd',
              text: 'Lower the alert `for` to 1 minute; raise the alert threshold to 600 s.',
              correct: false,
              why: 'Both change the rule, but the rule was not the problem. The route still sends the page to chat.',
            },
          ],
        },
      ],
      debrief: [
        'The reader sequential scans and the time per message moved together at 13:52 and recovered together at 15:03. That is the supported factor.',
        'The node replacement and the `catalog-api` spike started after the slowdown. They go in the timeline as false leads, with their evidence.',
        'The 22-minute delay came from a route mismatch, not from a person. The pager log proves it.',
        'Action items target conditions: per-instance index statistics and an untested route. A nightly restart changes neither condition.',
      ],
      explanation:
        'Noisy data has events that overlap the incident in time. Keep only the factor whose start and end match the impact, and record the others as false leads.',
    },
    {
      id: '33.2.r2',
      type: 'match',
      exercise: 'label',
      proofs: ['b'],
      prompt: 'Classify each line from a postmortem draft.',
      pairs: [
        { id: 'a', left: '"J. Kim deployed the broken build."', right: 'Blame: names a person as the cause' },
        { id: 'b', left: '"On-call should have rolled back sooner."', right: 'Counterfactual: states what did not happen' },
        { id: 'c', left: '"The agent made a sloppy change."', right: 'Judgment word: rates the actor' },
        {
          id: 'd',
          left: '"The deploy pipeline had no canary step, so the build reached 100% of Pods in 40 s."',
          right: 'System line: states what the system allowed',
        },
      ],
      explanation:
        'Only the system line gives an action item. Rewrite the other three as the role, what the role saw, and what the system allowed or blocked.',
    },
    {
      id: '33.2.r3',
      type: 'written',
      exercise: 'spec',
      proofs: ['c', 'e'],
      prompt:
        'Rewrite the contributing-factors section of INC-4502 from the evidence in the artifact. Use the four groups, and link each factor to one evidence line.',
      artifact: {
        title: 'INC-4502 evidence (UTC)',
        language: 'log',
        lines: [
          '13:52:10 migration drops idx_payments_provider_ref; comment: idx_scan = 0 on writer, 30 days',
          '13:55 reader seq_scan on payments 0 -> 310/min; worker time per message 40 ms -> 2.1 s',
          '14:03 PaymentsQueueOldestMessageHigh firing, receiver=default-slack (label team=payments, matcher team="payment")',
          '14:25 manual page by support lead; 14:27 ack',
          '14:44 CREATE INDEX CONCURRENTLY started; 15:03 index valid (80.2 M rows)',
          'staging payments table: 10,412 rows',
        ],
      },
      modelAnswer: [
        'Trigger: the migration dropped `idx_payments_provider_ref` at 13:52 (dbmate log).',
        'Condition: index statistics are local to each instance. The migration check read the writer only, but the lookups run on the reader (reader `seq_scan` 0 → 310/min).',
        'Condition: staging has 10,412 rows, so the slow plan did not show before production (staging table count).',
        'Detection delay: the route matcher `team="payment"` does not match the label `team="payments"`, so the alert went to `default-slack`. The first page was at 14:25, 22 minutes late (Alertmanager history, pager log).',
        'Mitigation delay: the index rebuild on 80 M rows took 19 minutes, from 14:44 to 15:03 (psql session log).',
      ],
      rubric: [
        { id: 'r1', text: 'No names of people and no judgment words about the person or the agent.' },
        { id: 'r2', text: 'The routing factor (label and matcher mismatch) is present.' },
        { id: 'r3', text: 'The per-instance statistics condition is present.' },
        { id: 'r4', text: 'Each factor links to one evidence item.' },
        { id: 'r5', text: 'The factors are in order: trigger, conditions, detection delay, mitigation delay.' },
      ],
      passCount: 4,
      explanation:
        'A good factors section is a list of system states with evidence. Each state gives an action item, and none of them is "be more careful".',
    },
    {
      id: '33.2.r4',
      type: 'choice',
      exercise: 'review',
      proofs: ['b', 'e'],
      multiple: true,
      prompt: 'A draft and its evidence pack are below. Select every claim that is contradicted by the evidence.',
      artifact: {
        title: 'Draft claims and evidence (UTC)',
        language: 'text',
        lines: [
          'CLAIM 1  14:20 alert fired and paged on-call.',
          'CLAIM 2  13:52 migration dropped the index.',
          'CLAIM 3  "The DBA said the reader was overloaded" (chat).',
          'CLAIM 4  15:03 the index was valid again.',
          'EVIDENCE alertmanager startsAt=14:03:00Z receiver=default-slack',
          'EVIDENCE dbmate 13:52:10Z drop OK | psql 15:03:17Z index valid',
          'EVIDENCE chat export (all channels): no post from the DBA between 13:00 and 16:00',
        ],
      },
      options: [
        {
          id: 'a',
          text: 'Claim 1.',
          correct: true,
          why: 'The alert fired at 14:03, not 14:20, and it went to a chat receiver, not to the pager. Both parts are contradicted.',
        },
        {
          id: 'b',
          text: 'Claim 2.',
          correct: false,
          why: 'The dbmate log at 13:52:10 supports it.',
        },
        {
          id: 'c',
          text: 'Claim 3.',
          correct: true,
          why: 'The full chat export has no such post. A quote that does not exist is a contradicted claim, not only a missing link.',
        },
        {
          id: 'd',
          text: 'Claim 4.',
          correct: false,
          why: 'The psql session log at 15:03:17 supports it.',
        },
      ],
      explanation:
        'A contradicted claim blocks approval. Fix it, and then ask which factor it hid: here, the route mismatch.',
    },
    {
      id: '33.2.r5',
      type: 'choice',
      exercise: 'recall',
      proofs: ['b'],
      prompt:
        'A published postmortem has a pasted log line with a database connection string, including the password. What is the correct response?',
      options: [
        {
          id: 'a',
          text: 'Redact the line, rotate the database password, and check the access logs of the repository.',
          correct: true,
          why: 'Redaction stops new exposure. Rotation makes the leaked value useless. The access logs show who could have read it.',
        },
        {
          id: 'b',
          text: 'Redact the line. The password is internal, so rotation is not needed.',
          correct: false,
          why: 'The password was readable by everyone with repository access, and it stays in the history. Treat it as leaked.',
        },
        {
          id: 'c',
          text: 'Rewrite the repository history to remove the commit.',
          correct: false,
          why: 'Clones, caches, and notifications can still hold the value. Rotation is the only control that works.',
        },
        {
          id: 'd',
          text: 'Make the postmortem restricted and keep the line for the record.',
          correct: false,
          why: 'Restriction limits future readers but does not undo past reads. The record needs the fact, not the secret.',
        },
      ],
      explanation:
        'A credential in a wide-access document is an exposure. Redact, rotate, and replace personal data with counts or opaque ids.',
    },
  ],
  checklist: [
    'Does any line name a person or an agent as the cause, or use "should have"?',
    'Is each timeline row and each factor supported by an evidence link, with no contradicted claim?',
    'Did the review ask the four questions, including "why was detection slow?"',
    'Did the reviewer check the alert rule and the alert route together?',
    'Is the draft free of credentials, tokens, and personal data, and is a security postmortem restricted?',
  ],
  glossary: [
    'blame-language',
    'postmortem-counterfactual',
    'evidence-pack',
    'claim-evidence-check',
    'contradicted-claim',
    'four-questions',
    'alertmanager-root-route',
    'restricted-postmortem',
  ],
};
