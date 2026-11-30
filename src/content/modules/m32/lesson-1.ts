import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'incident-commander',
    term: 'Incident commander (IC)',
    definition:
      'The incident lead role in the full role set. The IC coordinates, sets the severity, assigns work, and decides. At SEV1 and SEV2 the IC does not type production commands.',
  },
  {
    id: 'operations-lead',
    term: 'Operations lead',
    definition:
      'The one person who makes or approves every production change during an incident, alone or through named people. Nobody else changes production without the operations lead.',
  },
  {
    id: 'communications-lead',
    term: 'Communications lead',
    definition:
      'The person who writes all internal and external updates during an incident, with facts from the IC. Leaders and support send their questions to this person, not to the responders.',
  },
  {
    id: 'subject-matter-expert',
    term: 'Subject-matter expert (SME)',
    definition:
      'An engineer with deep knowledge of one component, such as the database or the network. The IC calls the SME into the incident for a specific question or task.',
  },
  {
    id: 'primary-on-call',
    term: 'Primary on-call',
    definition:
      'The engineer who gets the first page for a service during a shift. The primary acknowledges the page within the acknowledgment target and starts the response.',
  },
  {
    id: 'secondary-on-call',
    term: 'Secondary on-call',
    definition:
      'The backup engineer for a shift. The page goes to the secondary when the primary does not acknowledge it in time, or when the primary asks for help.',
  },
  {
    id: 'escalation-policy',
    term: 'Escalation policy',
    definition:
      'The ordered list of steps that a page follows when nobody acknowledges it: primary, secondary, then manager, each after a delay, with repeats. It is paging config, not a runbook rule.',
  },
  {
    id: 'acknowledgment-target',
    term: 'Acknowledgment target',
    definition:
      'The maximum time between a high-urgency page and its acknowledgment, for example 5 minutes. After it, the escalation policy pages the next step.',
  },
  {
    id: 'functional-escalation',
    term: 'Functional escalation',
    definition:
      'A page to another team because the problem is in its area. Examples: the on-call of a dependency, or the security on-call for any sign of a breach.',
  },
  {
    id: 'handoff-note',
    term: 'Handoff note',
    definition:
      'A short written note at the end of a shift or a role: open incidents, active silences, risky changes this week, and open questions. The next person reads it before taking over.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd32-incident-roles',
    title: 'Incident roles at SEV1',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'ic', kind: 'process', label: 'Incident cmdr', sub: 'decides, assigns', col: 1, row: 0 },
      { id: 'ops', kind: 'process', label: 'Operations lead', sub: 'all prod changes', col: 0, row: 1 },
      { id: 'comms', kind: 'process', label: 'Comms lead', sub: 'all updates', col: 2, row: 1 },
      { id: 'scribe', kind: 'process', label: 'Scribe', sub: 'UTC timeline', col: 3, row: 1 },
      { id: 'sme1', kind: 'external', label: 'Database SME', sub: 'called by IC', col: 0, row: 2 },
      { id: 'sme2', kind: 'external', label: 'Network SME', sub: 'called by IC', col: 1, row: 2 },
      { id: 'status', kind: 'external', label: 'Status page', sub: 'customers', col: 2, row: 2 },
    ],
    edges: [
      { id: 'e-ops', from: 'ic', to: 'ops', kind: 'sync', label: 'assigns' },
      { id: 'e-comms', from: 'ic', to: 'comms', kind: 'sync', label: 'assigns' },
      { id: 'e-scribe', from: 'ic', to: 'scribe', kind: 'sync', label: 'assigns' },
      { id: 'e-sme1', from: 'sme1', to: 'ops', kind: 'link' },
      { id: 'e-sme2', from: 'sme2', to: 'ops', kind: 'link' },
      { id: 'e-status', from: 'comms', to: 'status', kind: 'link', label: 'posts' },
    ],
    steps: [
      {
        caption: 'The IC declares the severity and assigns each role by name. The IC keeps the decisions and does not type commands.',
        active: ['ic', 'e-ops', 'e-comms', 'e-scribe'],
      },
      {
        caption: 'The operations lead makes every production change. SMEs work through the operations lead, so only one stream of changes exists.',
        active: ['ops', 'sme1', 'sme2', 'e-sme1', 'e-sme2'],
      },
      {
        caption: 'The communications lead writes all updates. Leaders ask the communications lead, not the responders.',
        active: ['comms', 'status', 'e-status'],
      },
      {
        caption: 'The scribe records each decision, action, and evidence with a UTC time.',
        active: ['scribe'],
      },
    ],
  },
  {
    id: 'd32-rotation',
    title: 'Two-site rotation with 12-hour shifts',
    cols: 4,
    rows: 2,
    groups: [
      { id: 'g-eu', label: 'EU site', col: 0, row: 0, w: 2, h: 2 },
      { id: 'g-us', label: 'US site', col: 2, row: 0, w: 2, h: 2 },
    ],
    nodes: [
      { id: 'eu-p', kind: 'process', label: 'EU primary', sub: '06:00–18:00 UTC', col: 1, row: 0 },
      { id: 'eu-s', kind: 'process', label: 'EU secondary', sub: '06:00–18:00 UTC', col: 1, row: 1 },
      { id: 'us-p', kind: 'process', label: 'US primary', sub: '18:00–06:00 UTC', col: 2, row: 0 },
      { id: 'us-s', kind: 'process', label: 'US secondary', sub: '18:00–06:00 UTC', col: 2, row: 1 },
    ],
    edges: [
      { id: 'h-eu-us', from: 'eu-p', to: 'us-p', kind: 'async', label: 'handoff 18:00' },
      { id: 'h-us-eu', from: 'us-s', to: 'eu-s', kind: 'async', label: 'handoff 06:00' },
      { id: 'b-eu', from: 'eu-p', to: 'eu-s', kind: 'link' },
      { id: 'b-us', from: 'us-p', to: 'us-s', kind: 'link' },
    ],
    steps: [
      {
        caption: 'Each site covers its own day and evening. In normal weeks, nobody gets a page between 23:00 and 07:00 local time.',
        active: ['g-eu', 'g-us'],
      },
      {
        caption: 'Each shift has a primary and a secondary. The secondary gets the page when the primary does not acknowledge.',
        active: ['eu-p', 'eu-s', 'b-eu', 'us-p', 'us-s', 'b-us'],
      },
      {
        caption: 'At 18:00 UTC the EU primary hands off to the US primary with a written handoff note. It is evening in the EU and morning on the US West Coast.',
        active: ['eu-p', 'us-p', 'h-eu-us'],
        packet: 'h-eu-us',
      },
      {
        caption: 'At 06:00 UTC the handoff goes back. With a 9-hour time difference, one site is always near the edge of its day, so the handoff note is written.',
        active: ['us-s', 'eu-s', 'h-us-eu'],
        packet: 'h-us-eu',
      },
    ],
  },
  {
    id: 'd32-escalation',
    title: 'Escalation of a high-urgency page',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'page', kind: 'note', label: 'Page 02:14', sub: 'high urgency', col: 0, row: 0 },
      { id: 'prim', kind: 'process', label: 'Primary', sub: 'ack ≤ 5 min', col: 1, row: 0 },
      { id: 'sec', kind: 'process', label: 'Secondary', sub: 'ack ≤ 5 min', col: 2, row: 0 },
      { id: 'mgr', kind: 'process', label: 'Eng manager', sub: 'at 15 min', col: 3, row: 0 },
      { id: 'secur', kind: 'process', label: 'Security on-call', sub: 'any breach sign', col: 1, row: 1 },
    ],
    edges: [
      { id: 'x-page', from: 'page', to: 'prim', kind: 'sync', label: 'notify' },
      { id: 'x-sec', from: 'prim', to: 'sec', kind: 'sync', label: 'no ack 5 min' },
      { id: 'x-mgr', from: 'sec', to: 'mgr', kind: 'sync', label: 'no ack 10 min' },
      { id: 'x-secur', from: 'prim', to: 'secur', kind: 'sync', label: 'breach sign' },
    ],
    steps: [
      {
        caption: 'The page goes to the primary at 02:14. The acknowledgment target is 5 minutes.',
        active: ['page', 'prim', 'x-page'],
        packet: 'x-page',
      },
      {
        caption: 'No acknowledgment at 02:19. The policy pages the secondary. A second human now knows about the incident.',
        active: ['prim', 'sec', 'x-sec'],
        failed: ['prim'],
        packet: 'x-sec',
      },
      {
        caption: 'No acknowledgment at 02:29. The policy pages the engineering manager, then repeats the whole list.',
        active: ['sec', 'mgr', 'x-mgr'],
        failed: ['sec'],
        packet: 'x-mgr',
      },
      {
        caption: 'Functional escalation is a separate path. Any sign of a breach pages the security on-call at once, at high urgency.',
        active: ['prim', 'secur', 'x-secur'],
        packet: 'x-secur',
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '32.1',
  title: 'Incident roles, severity, and on-call',
  minutes: 25,
  objectives: [
    'Assign incident roles, set severity from impact data, and specify on-call rotation and escalation rules for a team.',
    'Calculate the on-call time share and the page load of a rotation, and find a rotation that breaks the load limit.',
    'Find escalation and routing defects in an agent-written paging config.',
  ],
  pretest: [
    {
      id: '32.1.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A SEV1 page goes out at 02:14 UTC. The escalation policy has one rule: page the on-call schedule, and after 30 minutes page the manager. The on-call phone is on silent. When does a second human first learn about the incident?',
      options: [
        {
          id: 'a',
          text: 'At about 02:44, when the policy pages the manager.',
          correct: true,
          why: 'The only escalation step waits 30 minutes. Nobody else is paged before it. A SEV1 can burn 30 minutes of error budget with no human awake.',
        },
        {
          id: 'b',
          text: 'At about 02:19, because pages always go to a backup after 5 minutes.',
          correct: false,
          why: 'No backup step exists unless the policy defines one. The paging tool does only what the escalation policy says.',
        },
        {
          id: 'c',
          text: 'At once, because a SEV1 pages the whole team.',
          correct: false,
          why: 'The paging tool does not know the severity of an incident that nobody has declared yet. It follows the policy of the service.',
        },
        {
          id: 'd',
          text: 'Never, because the page times out and closes.',
          correct: false,
          why: 'An unacknowledged page stays open and follows the escalation rules. The problem is the long delay, not a lost page.',
        },
      ],
      explanation:
        'The escalation policy decides how long a page can stay with one silent person. A second step at 5 minutes is the usual fix.',
    },
    {
      id: '32.1.p2',
      type: 'choice',
      exercise: 'recall',
      prompt: 'During a SEV1, who should run the commands that change production?',
      options: [
        {
          id: 'a',
          text: 'One named operations lead, or people that the operations lead names.',
          correct: true,
          why: 'One stream of changes lets the team see which action had which effect. The IC stays free to watch the whole incident and decide.',
        },
        {
          id: 'b',
          text: 'The incident commander, because the IC knows the plan.',
          correct: false,
          why: 'An IC who types commands loses the overview. Nobody then watches the clock, the severity, and the communication.',
        },
        {
          id: 'c',
          text: 'Every engineer who has an idea, to save time.',
          correct: false,
          why: 'Parallel changes hide the effect of each one. When the error ratio moves, nobody can say which change helped or hurt.',
        },
        {
          id: 'd',
          text: 'The most senior engineer in the channel.',
          correct: false,
          why: 'Seniority is not a role. The IC assigns the operations lead by name, and the assignment goes in the timeline.',
        },
      ],
      explanation: 'At SEV1 and SEV2, separate the person who decides from the person who changes production.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'The `payments` team has 4 engineers on a 24/7 rotation with one-week shifts and no secondary. Last month the rotation got 61 pages, 19 of them at night. 11 pages needed no action.',
    },
    {
      kind: 'p',
      text: 'A SEV1 page at 02:14 UTC got its first acknowledgment at 02:45, because the only escalation step waits 30 minutes. The on-call engineer then debugged, answered the VP in chat, and wrote the status page alone. The first customer update came at 03:20.',
    },
    {
      kind: 'p',
      text: 'You lead this team and its agents. You must fix the roles, the rotation, and the escalation, and review the paging config that an agent wrote.',
    },
  ],
  segments: [
    {
      id: '32.1.s1',
      heading: 'Incident roles',
      blocks: [
        {
          kind: 'p',
          text: 'Lesson 25.8 gave you the {{term:incident-lead|incident lead}} and the {{term:incident-scribe|scribe}}. At SEV1 and SEV2 a team needs more roles. Each role has one name at a time, and the scribe records each assignment.',
        },
        {
          kind: 'list',
          items: [
            'The {{term:incident-commander|incident commander (IC)}} coordinates, sets the severity, assigns work, and decides. At SEV1 the IC does not type commands.',
            'The {{term:operations-lead|operations lead}} makes all production changes, alone or through named people.',
            'The {{term:communications-lead|communications lead}} writes all internal and external updates (lesson 32.3).',
            'The scribe keeps the UTC timeline.',
            'A {{term:subject-matter-expert|subject-matter expert (SME)}} joins when the IC calls, for one question or task.',
          ],
        },
        { kind: 'diagram', diagramId: 'd32-incident-roles', caption: 'Step through the roles. Only the operations lead changes production.' },
        {
          kind: 'p',
          text: 'At SEV3 one person can hold the IC and operations roles. At SEV1 and SEV2, separate them. A role handoff is explicit and recorded: "IC moves from Ana to Raj at 03:10 UTC".',
        },
        {
          kind: 'ask',
          question: 'In the scenario, the on-call engineer debugged, answered the VP, and wrote the status page. What did this cost?',
          answer:
            'Each task stopped the other two. The debugging paused for every chat answer, and the first customer update came 66 minutes after the page. With an IC, an operations lead, and a communications lead, all three tasks run at the same time.',
        },
      ],
    },
    {
      id: '32.1.s2',
      heading: 'Severity from impact data',
      blocks: [
        {
          kind: 'p',
          text: 'Lesson 25.8 gave you the {{term:incident-severity|SEV1–SEV3 scale}}. A lead sets the severity from several dimensions: share of users, core or non-core flow, data loss or integrity, security exposure, and money per minute. The highest dimension wins.',
        },
        {
          kind: 'table',
          head: ['Severity', 'Users and flow', 'Data or security', 'Roles', 'Updates'],
          rows: [
            ['SEV1', 'Core flow fails for ≥ 5% of users, or any money flow stops', 'Data loss, or personal data exposed', 'IC, operations, comms, scribe', 'External within 15 min, then every 30 min'],
            ['SEV2', 'Core flow degraded, or a non-core flow fails', 'Integrity risk, no confirmed loss', 'IC, operations (comms can be the IC)', 'Every 60 min'],
            ['SEV3', 'Small impact, workaround exists', 'None', 'One person can hold IC and operations', 'Internal only'],
          ],
        },
        {
          kind: 'p',
          text: 'Severity decides who is paged, which roles are staffed, the update cadence, and when leaders are told. Review the severity at each checkpoint. Raise it early: lowering a severity is cheap, but a late raise loses the time that the extra people needed.',
        },
        {
          kind: 'ask',
          question: 'Checkout errors affect 2% of users, but the logs show that some orders were charged twice. Which severity do you set?',
          answer:
            'SEV1. The user share alone points to SEV2. Double charges are a data-integrity and money problem, and the highest dimension wins.',
        },
      ],
    },
    {
      id: '32.1.s3',
      heading: 'On-call rotation',
      blocks: [
        {
          kind: 'p',
          text: 'Use a {{term:primary-on-call|primary}} and a {{term:secondary-on-call|secondary}} for each shift. A one-week shift needs a handoff in working hours with a {{term:handoff-note|handoff note}}: open incidents, active silences, and risky changes this week.',
        },
        {
          kind: 'p',
          text: 'The Google SRE guidance gives size limits. A single-site 24/7 rotation needs at least 8 engineers. Two sites with 12-hour shifts need at least 6 engineers per site. Keep on-call time at or under 25% for each engineer.',
        },
        { kind: 'diagram', diagramId: 'd32-rotation', caption: 'Two sites with 12-hour shifts remove night pages in normal weeks.' },
        {
          kind: 'list',
          items: [
            'Keep the load at or under 2 incidents per 12-hour shift on average.',
            'Every page must need a human action now and link to a {{term:runbook|runbook}} (lessons 25.6 and 25.7).',
            'A new engineer shadows one shift before the first primary shift.',
            'A new engineer tests the {{term:break-glass-access|break-glass access}} before the first shift, not during an incident.',
          ],
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'Pages with no action cause {{term:alert-fatigue|alert fatigue}}. The acknowledgment time rises, and a real SEV1 waits behind the noise. Fix or remove each page that needed no action.',
        },
      ],
    },
    {
      id: '32.1.s4',
      heading: 'Escalation rules',
      blocks: [
        {
          kind: 'p',
          text: 'A high-urgency page has an {{term:acknowledgment-target|acknowledgment target}}, for example 5 minutes. The {{term:escalation-policy|escalation policy}} pages the secondary after that time, then the engineering manager at 15 minutes, then repeats.',
        },
        { kind: 'diagram', diagramId: 'd32-escalation', caption: 'Step through an unacknowledged page and a functional escalation.' },
        {
          kind: 'p',
          text: '{{term:functional-escalation|Functional escalation}} pages another team: the on-call of a dependency, or the security on-call for any sign of a breach (lesson 32.7). Leaders get a notice within 15 minutes of a SEV1 declaration. Low-urgency alerts become tickets for working hours.',
        },
        {
          kind: 'ask',
          question: 'Why does a monthly escalation test matter if the policy looks correct in the config?',
          answer:
            'The config can be correct while the path is broken: an old phone number, a user removed from the schedule, or a silenced app. Only a test page shows that a real person gets the page in time.',
        },
      ],
    },
  ],
  worked: {
    title: 'Write the on-call and escalation spec for the payments team',
    problem: [
      {
        kind: 'p',
        text: 'The `payments` team grows to 8 engineers at one site. Write the on-call and escalation spec. Use the 61 pages of last month, of which 11 needed no action, as input.',
      },
    ],
    steps: [
      {
        text: 'Count the slots: a primary and a secondary each week, so 2 slots per week for 8 people. Each engineer is on call 2 weeks in 8, which is 25%.',
        fade: 1,
      },
      {
        text: 'Set the escalation: primary acknowledgment in 5 minutes, then the secondary, then the manager at 15 minutes. Repeat the list 2 times.',
        fade: 1,
      },
      {
        text: 'Map severity to roles: at SEV1 the IC is not the operations lead, and the IC names a communications lead within 15 minutes.',
        fade: 0,
      },
      {
        text: 'Set the load limit and the review: at most 2 incidents per 12-hour shift. Review all pages each week. Fix or remove the 11 pages with no action.',
        fade: 2,
      },
      {
        text: 'Set the handoff: Monday 10:00 local time, with a written handoff note.',
        fade: 0,
      },
      {
        text: 'Write the acceptance checks: a test page reaches the primary in under 1 minute, and an escalation test runs each month.',
        fade: 0,
      },
    ],
    result:
      'The spec states the slots, the 25% share, the escalation times, and the roles per severity. It also sets the load limit, the handoff, and two tests of the path.',
  },
  failureModes: [
    {
      title: 'Nobody owns the incident',
      symptom: 'Three people make production changes in 6 minutes. The error ratio moves after each change, and nobody can say which change helped.',
      signals:
        'Deploy events from three different users between 02:50 and 02:56. The timeline has no IC entry. Each change has no stated expected effect.',
      fix: 'Declare an IC. Name one operations lead. Stop all other changes, and record the active changes in the timeline.',
    },
    {
      title: 'The escalation never fires',
      symptom: 'A SEV1 page waits 31 minutes for the first human response.',
      signals:
        'The paging log shows `triggered 02:14`, `acknowledged 02:45`, and no `escalated` event. The policy has one rule with a 30-minute delay.',
      fix: 'Add a secondary step at 5 minutes. Run an escalation test each month, and record the result.',
    },
    {
      title: 'Pager fatigue',
      symptom: 'Real pages wait longer each month, and engineers leave the rotation.',
      signals:
        '61 pages per month, 18% with no action. The median acknowledgment time rises from 2 to 9 minutes in one quarter.',
      fix: 'Page only for {{term:symptom-based-alert|symptom alerts}} with runbooks. Move {{term:cause-based-alert|cause alerts}} to tickets. Review pages each week.',
    },
  ],
  drill: {
    id: '32.1.d',
    type: 'defect',
    exercise: 'review',
    proofs: ['b', 'e', 'd'],
    prompt:
      'An agent wrote the paging config and the on-call policy note for the `payments` team (4 engineers). Read both artifacts together. Mark the lines that leave a page with no second human, or a breach with no page.',
    artifact: {
      title: 'paging/payments.tf and docs/oncall-policy.md (agent output)',
      language: 'hcl',
      lines: [
        '# paging/payments.tf — PagerDuty provider 3.x',
        'resource "pagerduty_schedule" "payments" {',
        '  name      = "payments-oncall"',
        '  time_zone = "Europe/Berlin"',
        '  layer {',
        '    name                         = "weekly"',
        '    start                        = "2026-01-05T10:00:00+01:00"',
        '    rotation_virtual_start       = "2026-01-05T10:00:00+01:00"',
        '    rotation_turn_length_seconds = 604800',
        '    users = [for u in var.payments_engineers : u.pd_id] # 4 users',
        '  }',
        '}',
        '',
        'resource "pagerduty_escalation_policy" "payments" {',
        '  name      = "payments-escalation"',
        '  num_loops = 2',
        '  rule {',
        '    escalation_delay_in_minutes = 30',
        '    target {',
        '      type = "schedule_reference"',
        '      id   = pagerduty_schedule.payments.id',
        '    }',
        '  }',
        '  rule {',
        '    escalation_delay_in_minutes = 10',
        '    target {',
        '      type = "user_reference"',
        '      id   = var.payments_manager_pd_id',
        '    }',
        '  }',
        '}',
        '',
        'resource "pagerduty_service" "payments_api" {',
        '  name                    = "payments-api"',
        '  escalation_policy       = pagerduty_escalation_policy.payments.id',
        '  acknowledgement_timeout = 1800',
        '}',
        '',
        '# GuardDuty findings and CloudTrail tamper alarms (StopLogging, DeleteTrail)',
        'resource "pagerduty_service" "security_findings" {',
        '  name              = "security-findings"',
        '  escalation_policy = pagerduty_escalation_policy.payments.id',
        '  incident_urgency_rule {',
        '    type    = "constant"',
        '    urgency = "low" # avoid night noise from GuardDuty',
        '  }',
        '}',
        '',
        '# docs/oncall-policy.md',
        '# - One primary per week. Handoff: Monday 10:00 Berlin time, with a handoff note.',
        '# - The secondary takes the page if the primary does not acknowledge in 5 minutes.',
        '# - The manager gets the page if nobody acknowledges.',
        '# - Security findings go to the payments on-call, who forwards them to security.',
      ],
    },
    defects: [
      {
        lines: [10, 51],
        title: 'No secondary layer, and the note claims one exists',
        why: 'The schedule has one layer with 4 users and no second schedule exists. The policy note promises a secondary at 5 minutes, but no config gives one. Each engineer is primary 25% of the time with no backup, and 50% when two people are on leave.',
        fix: 'Add a secondary schedule (a second layer with an offset, or a separate `pagerduty_schedule`) and grow the rotation toward 8 people. Make the note match the config.',
      },
      {
        lines: [18],
        title: 'The first escalation step waits 30 minutes',
        why: 'A page stays with one person for 30 minutes before anybody else is paged. This is the delay that caused the 31-minute SEV1 acknowledgment in the scenario.',
        fix: 'Set `escalation_delay_in_minutes = 5` on the first rule, add a rule that targets the secondary schedule, and page the manager at 15 minutes.',
      },
      {
        lines: [42, 45, 53],
        title: 'Security findings page the wrong team at low urgency',
        why: 'GuardDuty and CloudTrail tamper alerts go to the `payments` rotation with constant low urgency. Low-urgency incidents use the low-urgency notification rules, often email or push only, and they do not escalate. An attacker who calls `StopLogging` at 02:00 meets no human until morning.',
        fix: 'Route `security-findings` to the security on-call escalation policy with high urgency. Reduce the noise with GuardDuty suppression rules for known benign findings, not with low urgency.',
      },
    ],
    decoys: [
      {
        lines: [9],
        why: '604,800 seconds is one week. With the virtual start on Monday 10:00 Berlin time, every handoff happens in working hours. This is correct.',
      },
      {
        lines: [16],
        why: '`num_loops = 2` repeats the whole escalation list two more times if nobody acknowledges. This is a normal and safe setting.',
      },
      {
        lines: [36],
        why: '`acknowledgement_timeout = 1800` sets an acknowledged incident back to triggered after 30 minutes if nobody resolves it. It is not an escalation delay, and 30 minutes is a normal value.',
      },
    ],
    explanation:
      'Read the config and the policy note together. The note promised a secondary at 5 minutes, and the config gave neither a secondary nor a 5-minute step. A paging config is only correct when a test page proves the path that the note describes.',
  },
  retrieval: [
    {
      id: '32.1.r1',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d', 'e'],
      prompt:
        'A team of 6 engineers runs a 24/7 rotation with one-week shifts. Each week has one primary slot and one secondary slot. What share of the weeks is each engineer on call, in percent?',
      unit: '%',
      answer: 33.3,
      tolerance: { kind: 'abs', value: 1 },
      steps: [
        'Slots per week: 1 primary + 1 secondary = 2.',
        'Slots per engineer: 2 slots ÷ 6 engineers = 1/3 of a slot each week.',
        'Share: 1/3 ≈ 33%, which is over the 25% limit. The team needs 8 engineers, or two sites with 12-hour shifts.',
      ],
      explanation:
        'Count every slot, not only the primary. A secondary must also stay reachable and sober, so it counts as on-call time.',
    },
    {
      id: '32.1.r2',
      type: 'match',
      exercise: 'label',
      proofs: ['e'],
      prompt: 'Match each SEV1 task to the role that owns it.',
      diagramId: 'd32-incident-roles',
      pairs: [
        { id: 'a', left: 'Decide to roll back, and set the severity', right: 'Incident commander' },
        { id: 'b', left: 'Run the rollback command in production', right: 'Operations lead' },
        { id: 'c', left: 'Answer the VP and post on the status page', right: 'Communications lead' },
        { id: 'd', left: 'Write "09:31 UTC rollback started, expected effect 5xx < 0.5%"', right: 'Scribe' },
        { id: 'e', left: 'Explain why the replica lag grows', right: 'Subject-matter expert' },
      ],
      explanation:
        'Each task has one owner. The IC decides, the operations lead changes production, the communications lead talks to people outside the working channel, and the scribe records.',
    },
    {
      id: '32.1.r3',
      type: 'order',
      exercise: 'order',
      proofs: ['e'],
      prompt: 'A high-urgency page has the escalation policy from this lesson. Put the events in order when nobody answers.',
      items: [
        { id: 'a', text: 'The page goes to the primary.' },
        { id: 'b', text: 'At 5 minutes with no acknowledgment, the page goes to the secondary.' },
        { id: 'c', text: 'At 15 minutes with no acknowledgment, the page goes to the engineering manager.' },
        { id: 'd', text: 'The policy repeats the list from the primary.' },
      ],
      explanation:
        'Each step adds a human after a short delay. The repeat stops a page from dying silently at the end of the list.',
    },
    {
      id: '32.1.r4',
      type: 'written',
      exercise: 'spec',
      proofs: ['c', 'e'],
      prompt:
        'Write the on-call and escalation spec for a team of 12 engineers: 6 in Berlin and 6 in San Francisco. The service has a 99.9% SLO and gets about 40 pages per month. Use 4–6 lines.',
      modelAnswer: [
        'Rotation: follow-the-sun, 12-hour shifts. Berlin 06:00–18:00 UTC, San Francisco 18:00–06:00 UTC. Primary and secondary at each site, one-week turns.',
        'Share: 2 slots per site per week for 6 people. Each engineer is on call in 1 week of 3, for 12 daytime hours, so about 17% of all hours.',
        'Escalation: acknowledgment target 5 minutes, then the secondary, then the manager at 15 minutes, 2 repeats. Security findings page the security on-call at high urgency.',
        'Roles: SEV1 and SEV2 have a named IC who is not the operations lead. SEV1 names a communications lead within 15 minutes.',
        'Load and review: at most 2 incidents per 12-hour shift. Weekly page review. Each page links to a runbook, or it becomes a ticket.',
        'Tests: monthly escalation test page. Handoff note at each site handoff.',
      ],
      rubric: [
        { id: 'r1', text: 'Uses primary and secondary slots, and states the on-call share per engineer.' },
        { id: 'r2', text: 'Uses 12-hour shifts per site, so that nobody covers nights in normal weeks.' },
        { id: 'r3', text: 'States an acknowledgment target of 5–10 minutes and a second human step.' },
        { id: 'r4', text: 'Routes security findings to the security on-call at high urgency.' },
        { id: 'r5', text: 'Separates the IC from the operations lead at SEV1 and SEV2.' },
        { id: 'r6', text: 'Has a load limit, a page review, and a test of the escalation path.' },
      ],
      passCount: 4,
      explanation:
        'A good spec has numbers that a reviewer can check: the share, the delays, the load limit, and the test cadence. A sentence like "the team is on call" cannot be tested.',
    },
    {
      id: '32.1.r5',
      type: 'choice',
      exercise: 'recall',
      proofs: ['e', 'a'],
      prompt:
        'Over one quarter, a rotation gets more pages, 18% of them need no action, and the median acknowledgment time rises from 2 to 9 minutes. What is the best first fix?',
      options: [
        {
          id: 'a',
          text: 'Review every page from last month. Move cause alerts and no-action pages to tickets, and keep symptom pages with runbooks.',
          correct: true,
          why: 'The slow acknowledgment is a sign of alert fatigue. Fewer and better pages restore trust in the pager.',
        },
        {
          id: 'b',
          text: 'Shorten the acknowledgment target to 2 minutes.',
          correct: false,
          why: 'A shorter target escalates more pages to more people. The noise then spreads to the secondary and the manager.',
        },
        {
          id: 'c',
          text: 'Add a third escalation step with the director.',
          correct: false,
          why: 'More steps do not remove the noise. The cause is pages with no action, not a missing step.',
        },
        {
          id: 'd',
          text: 'Raise all alert thresholds by 50%.',
          correct: false,
          why: 'A blind threshold change also delays the real symptom alerts. Fix each page by its value, not all pages by one factor.',
        },
      ],
      explanation: 'Every page must need a human action now. Pages that do not meet this rule train people to ignore the pager.',
    },
  ],
  checklist: [
    'Each SEV1 and SEV2 has a named IC who does not also run the commands.',
    'Every high-urgency page reaches a second human within 5–10 minutes, and a monthly test proves it.',
    'The rotation has at least 8 people at one site or 6 per site, and on-call time is at or under 25%.',
    'Every page needs a human action now and links to a runbook.',
    'Security findings page the security on-call at high urgency.',
    'The policy note and the paging config say the same thing.',
  ],
  glossary: [
    'incident-commander',
    'operations-lead',
    'communications-lead',
    'subject-matter-expert',
    'primary-on-call',
    'secondary-on-call',
    'escalation-policy',
    'acknowledgment-target',
    'functional-escalation',
    'handoff-note',
  ],
};
