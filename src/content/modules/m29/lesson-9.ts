import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'adr',
    term: 'Architecture Decision Record (ADR)',
    definition:
      'A short document, kept in the repository, that records one architecture decision. It holds the context, the options, the decision, the consequences, and the revisit conditions.',
  },
  {
    id: 'adr-status',
    term: 'ADR status',
    definition:
      'The state of an ADR: proposed, accepted, rejected, deprecated, or superseded by a newer ADR. Only the status line of an accepted ADR changes later.',
  },
  {
    id: 'adr-superseded',
    term: 'Superseded (ADR)',
    definition:
      'The status of an ADR that a newer ADR replaces. The old ADR stays unchanged except for the status line "Superseded by ADR-NNNN", so the history stays readable.',
  },
  {
    id: 'adr-context',
    term: 'Context (ADR)',
    definition:
      'The forces behind a decision, stated with numbers and sources: load, latency targets, team size, cost limits, and the problem that forces the decision now.',
  },
  {
    id: 'adr-consequences',
    term: 'Consequences (ADR)',
    definition:
      'What becomes better and what becomes worse because of the decision, with numbers. The costs you accept are as important as the benefits.',
  },
  {
    id: 'reversible-decision',
    term: 'Reversible decision',
    definition:
      'A decision that is cheap to undo, such as an instance size, a library behind an interface, or a feature flag. A short note and a revisit trigger are enough evidence.',
  },
  {
    id: 'irreversible-decision',
    term: 'Irreversible decision',
    definition:
      'A decision that is expensive to undo: the source of truth, the data model, the store, the Region topology, or a public contract. It needs strong evidence before acceptance.',
  },
  {
    id: 'decision-evidence-level',
    term: 'Evidence level (decision)',
    definition:
      'The proof that a decision needs before acceptance, set by its reversibility. An irreversible decision needs a prototype or load test at the target numbers, a cost model, a failure analysis, and an exit plan.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd29-9-adr-lifecycle',
    title: 'ADR status lifecycle',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'pr', kind: 'note', label: 'Proposed', sub: 'under review', col: 0, row: 0 },
      { id: 'ac', kind: 'note', label: 'Accepted', sub: 'text frozen', col: 1, row: 0 },
      { id: 'su', kind: 'note', label: 'Superseded', sub: 'by ADR-0019', col: 2, row: 0 },
      { id: 'rj', kind: 'note', label: 'Rejected', sub: 'kept as record', col: 0, row: 1 },
      { id: 'nw', kind: 'note', label: 'ADR-0019', sub: 'Accepted', col: 2, row: 1 },
    ],
    edges: [
      { id: 'e-acc', from: 'pr', to: 'ac', kind: 'link', label: 'review passes' },
      { id: 'e-rej', from: 'pr', to: 'rj', kind: 'link', label: 'review fails' },
      { id: 'e-sup', from: 'ac', to: 'su', kind: 'link', label: 'replaced' },
      { id: 'e-new', from: 'su', to: 'nw', kind: 'link', label: 'links to' },
    ],
    steps: [
      { caption: 'An ADR starts as Proposed. The deciders review it with the evidence.', active: ['pr'] },
      { caption: 'After the review, it becomes Accepted, or Rejected. A rejected ADR stays in the repository, so nobody repeats the debate.', active: ['pr', 'ac', 'rj', 'e-acc', 'e-rej'] },
      { caption: 'Later the context changes. A new ADR records the new decision. The old one changes only its status to "Superseded by ADR-0019".', active: ['ac', 'su', 'nw', 'e-sup', 'e-new'] },
    ],
  },
  {
    id: 'd29-9-adr-from-note',
    title: 'From decision note to ADR',
    cols: 2,
    rows: 4,
    nodes: [
      { id: 'st', kind: 'note', label: 'status, date', sub: 'deciders', col: 1, row: 0 },
      { id: 'dn', kind: 'note', label: 'decision note', sub: 'context, options', col: 0, row: 1 },
      { id: 'co', kind: 'note', label: 'consequences', sub: 'better and worse', col: 1, row: 1 },
      { id: 'rv', kind: 'note', label: 'reversibility', sub: 'exit cost', col: 1, row: 2 },
      { id: 'tr', kind: 'note', label: 'revisit trigger', sub: 'a number', col: 1, row: 3 },
    ],
    edges: [
      { id: 'l1', from: 'dn', to: 'st', kind: 'link' },
      { id: 'l2', from: 'dn', to: 'co', kind: 'link' },
      { id: 'l3', from: 'dn', to: 'rv', kind: 'link' },
      { id: 'l4', from: 'dn', to: 'tr', kind: 'link' },
    ],
  },
];

export const lesson: Lesson = {
  id: '29.9',
  title: 'Architecture Decision Records',
  minutes: 23,
  objectives: [
    'Write an ADR with options and consequences, and classify the decision as reversible or irreversible with the evidence it needs.',
    'Find the gaps in an agent-drafted ADR: a missing option, one-sided consequences, a wrong reversibility class, and no revisit trigger.',
    'State the exit cost of a decision in data moved, clients changed, and weeks of work.',
  ],
  pretest: [
    {
      id: '29.9.p1',
      type: 'choice',
      exercise: 'recall',
      prompt: 'Which decision is irreversible in practice?',
      options: [
        {
          id: 'a',
          text: 'Moving the source of truth of `bookings` from PostgreSQL to DynamoDB global tables.',
          correct: true,
          why: 'Undoing it means moving all data back, changing every client of the store, and weeks of work.',
        },
        {
          id: 'b',
          text: 'Changing the instance size of the database.',
          correct: false,
          why: 'An instance size changes in minutes and can change back. It is reversible.',
        },
        {
          id: 'c',
          text: 'Selecting a JSON logging library behind a small interface.',
          correct: false,
          why: 'The interface makes the library cheap to replace. It is reversible.',
        },
        {
          id: 'd',
          text: 'Turning on a feature flag for 5% of users.',
          correct: false,
          why: 'A flag turns off in seconds. It is the most reversible change there is.',
        },
      ],
      explanation: 'Classify by exit cost: data moved, clients changed, and weeks of work. The data store and the source of truth have the highest exit cost.',
    },
    {
      id: '29.9.p2',
      type: 'choice',
      exercise: 'recall',
      prompt: 'An accepted ADR from last year no longer matches the system. What do you do?',
      options: [
        {
          id: 'a',
          text: 'Write a new ADR for the new decision, and set the old one to "Superseded by" the new one.',
          correct: true,
          why: 'The history stays readable: why the first decision was made, and why it changed.',
        },
        {
          id: 'b',
          text: 'Edit the old ADR so that it describes the current system.',
          correct: false,
          why: 'The reasons for the first decision disappear. Nobody can learn why it changed.',
        },
        {
          id: 'c',
          text: 'Delete the old ADR.',
          correct: false,
          why: 'Deleting loses the record. The next team repeats the same debate.',
        },
        {
          id: 'd',
          text: 'Leave it as Accepted, because the code shows the truth.',
          correct: false,
          why: 'A stale Accepted ADR misleads readers and agents that use it as context.',
        },
      ],
      explanation: 'ADRs are a log. You add to them; you do not rewrite them.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'Fourteen months ago, the team selected DynamoDB global tables with writes in two Regions for `bookings`. Nobody can say why. The only record is a chat thread.',
    },
    {
      kind: 'p',
      text: 'Now double bookings come from last-writer-wins conflicts. A move to one write Region needs 1.8 TB of data moved and about 6 weeks of work. An agent drafts an ADR for the next big decision, and you must review it.',
    },
  ],
  segments: [
    {
      id: '29.9.s1',
      heading: 'The ADR structure',
      blocks: [
        {
          kind: 'p',
          text: 'An {{term:adr}} records one decision. Keep it in the repository next to the code. One decision per ADR keeps it short and searchable.',
        },
        {
          kind: 'artifact',
          artifact: {
            title: 'docs/adr/0000-template.md',
            language: 'markdown',
            lines: [
              '# ADR-NNNN: <decision in a few words>',
              'Status: Proposed | Accepted | Rejected | Deprecated | Superseded by ADR-NNNN',
              'Date: YYYY-MM-DD    Deciders: <names>',
              '## Context        forces with numbers and sources',
              '## Options        at least two real options, plus "do nothing"',
              '## Decision       the option and the main reason',
              '## Consequences   what gets better, what gets worse, with numbers',
              '## Reversibility  class, exit cost, evidence',
              '## Revisit when   a measurable trigger',
            ],
          },
        },
        {
          kind: 'p',
          text: 'The {{term:adr-status}} shows where it is. Do not edit an accepted ADR. Write a new one, and set the old one to {{term:adr-superseded|superseded}}.',
        },
        { kind: 'diagram', diagramId: 'd29-9-adr-lifecycle', caption: 'Step through the statuses. Only the status line of an accepted ADR changes.' },
      ],
    },
    {
      id: '29.9.s2',
      heading: 'Reversible and irreversible decisions',
      blocks: [
        {
          kind: 'p',
          text: 'An {{term:irreversible-decision}} is expensive to undo: the source of truth, the data model, the store, the Region topology, or a public contract. Measure the {{term:exit-cost}} in data moved, clients changed, and weeks.',
        },
        {
          kind: 'p',
          text: 'A {{term:reversible-decision}} is cheap to undo: an instance size, a library behind an interface, a flag. The {{term:decision-evidence-level|evidence level}} must match the class.',
        },
        {
          kind: 'table',
          head: ['', 'Low uncertainty', 'High uncertainty'],
          rows: [
            ['Low exit cost', 'Decide fast. A short note.', 'Try it. Note and revisit trigger.'],
            ['High exit cost', 'ADR with cost model and exit plan.', 'ADR plus prototype or load test at target numbers, failure analysis, exit plan.'],
          ],
        },
        {
          kind: 'ask',
          question: 'Why was the global-tables decision for `bookings` irreversible, although nobody treated it so?',
          answer:
            'It set the store and the write topology. Undoing it moves 1.8 TB, changes every writer, and takes 6 weeks. A load test with concurrent writes in two Regions would have shown the conflicts before acceptance.',
        },
      ],
    },
    {
      id: '29.9.s3',
      heading: 'Consequences and revisit triggers',
      blocks: [
        {
          kind: 'p',
          text: 'Write the {{term:adr-consequences|consequences}} as costs and benefits, with numbers. The {{term:adr-context|context}} must give the forces that make the decision necessary now. A {{term:revisit-trigger}} is a number that reopens the decision, such as "write QPS above 5,000".',
        },
        { kind: 'diagram', diagramId: 'd29-9-adr-from-note', caption: 'The ADR is the Level 4 form of the decision note (00.3), plus four parts.' },
      ],
    },
    {
      id: '29.9.s4',
      heading: 'Review an agent-drafted ADR',
      blocks: [
        {
          kind: 'p',
          text: 'Agents often write one real option and a list of benefits. Check six things in every ADR:',
        },
        {
          kind: 'list',
          ordered: true,
          items: [
            'The options are real and comparable, and "do nothing" is one of them.',
            'The numbers in the context have a source.',
            'The negative consequences are stated with numbers.',
            'The reversibility class matches the exit cost.',
            'The evidence matches the class.',
            'There is an owner and a revisit trigger.',
          ],
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'An ADR that calls an irreversible decision "reversible" lowers the evidence bar. The team then accepts a store or a topology with no load test and no exit plan.',
        },
      ],
    },
  ],
  worked: {
    title: 'Write the ADR for the 29.7 decision',
    problem: [
      {
        kind: 'p',
        text: 'Decision: active-passive warm standby for `bookings`. Use the numbers from lesson 29.7: RTO 5 minutes, RPO 1 minute, and 1,200 bookings/s peak. The measured failover is about 4 minutes, and replication lag p99 is 0.8 s.',
      },
    ],
    steps: [
      {
        text: 'Context: RTO 5 minutes, RPO 1 minute, 1,200 bookings/s peak, one write Region today, 92% of users in North America.',
        fade: 0,
      },
      {
        text: 'Options: do nothing (one Region, RTO is hours in a Region outage); active-passive warm standby; active-active with home-Region writes.',
        fade: 1,
      },
      { text: 'Decision: active-passive warm standby with automated failover through Route 53 health checks.', fade: 0 },
      {
        text: 'Consequences: better, a 4-minute failover and no write conflicts. Worse, about 1 s of writes lost at an unplanned failover, a full-size standby, and a failover test each quarter.',
        fade: 1,
      },
      {
        text: 'Class: irreversible, because it sets the Region topology and data placement. Evidence: the measured failover test, the lag data, and the cost model of the standby.',
        fade: 2,
      },
      {
        text: 'Revisit trigger: more than 30% of users outside North America, or a business need for RPO 0.',
        fade: 2,
      },
    ],
    result:
      'The ADR states the decision, the costs it accepts, its class with evidence, and a measurable trigger. A reader in 14 months can see why it was made.',
  },
  failureModes: [
    {
      title: 'No record of the decision',
      symptom: 'The team repeats the same design debate, and a new engineer reverses a decision with no context.',
      signals:
        'The same question appears in three design review threads in 6 months. The only record is a chat thread that search no longer finds.',
      fix: 'An ADR for each irreversible decision, linked from the design doc and from the code area it affects.',
    },
    {
      title: 'An irreversible decision with reversible evidence',
      symptom: 'Six months after acceptance, the chosen store cannot meet the load.',
      signals:
        'A load test shows that the store reaches only 3,000 writes/s against a forecast of 5,000. The exit plan, written late, costs 6 weeks.',
      fix: 'Require a load test at the target numbers and an exit plan before an irreversible decision is accepted.',
    },
    {
      title: 'A stale ADR',
      symptom: 'An agent follows an old ADR and builds on a pattern that the team abandoned.',
      signals:
        'The ADR says "Accepted", but the system changed a year ago. No "Superseded by" link exists. The agent cites it in its design note.',
      fix: 'A new ADR that supersedes the old one. Check ADR status in each architecture review.',
    },
  ],
  drill: {
    id: '29.9.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'c'],
    prompt: 'Review the agent-drafted ADR. Mark the parts that make it unfit for acceptance.',
    artifact: {
      title: 'docs/adr/0012-event-sourcing-for-all-services.md',
      language: 'markdown',
      lines: [
        '# ADR-0012: Adopt event sourcing for all services',
        'Status: Proposed',
        'Date: 2026-11-24    Deciders: R. Okafor (platform lead), M. Lind (payments lead)',
        '## Context',
        '- Finance asks for an audit trail of wallet balances (14 requests last quarter, ticket FIN-221).',
        '- Product wants new read views without schema changes in the services.',
        '- We run 9 services; 7 are CRUD services with simple tables.',
        '## Options',
        '1. Event sourcing with a PostgreSQL event store for all 9 services (chosen).',
        '2. Do nothing.',
        '## Decision',
        'Option 1. All services move to event sourcing over the next two quarters.',
        '## Consequences',
        '- Full audit trail for every entity.',
        '- New read models without schema migrations.',
        '- Easier debugging: we can replay any past state.',
        '## Reversibility',
        'Reversible: a service can switch back to tables later if needed.',
        '## Revisit',
        'Not needed, because the decision is reversible.',
      ],
    },
    defects: [
      {
        lines: [9, 10],
        title: 'Only one real option',
        why: '"Do nothing" is not a real comparison. The obvious alternative is missing: event sourcing for `wallet` only, and CRUD with outbox or CDC read models for the 7 CRUD services.',
        fix: 'Add "event sourcing for wallet only" and "CRUD with CDC read models". Compare all options on the same criteria.',
      },
      {
        lines: [14, 15, 16],
        title: 'The consequences list only benefits',
        why: 'There is no storage growth, no rebuild time, no read-model lag, no event versioning for life, and no deletion cost for personal data in events. A reader cannot weigh the decision.',
        fix: 'Add the costs with numbers: storage per year, rebuild hours, lag at peak, and the deletion path (30.6).',
      },
      {
        lines: [18],
        title: 'The reversibility class is wrong',
        why: 'The decision changes the source of truth of 9 services. Switching back means rebuilding tables from events and changing every writer. That is an irreversible decision with a high exit cost.',
        fix: 'Classify it as irreversible. State the exit cost in data moved, services changed, and weeks. Require a prototype on one service and an exit plan.',
      },
      {
        lines: [20],
        title: 'No revisit trigger',
        why: 'The ADR gives no condition that reopens it. A wrong class led to a missing trigger, so nobody will notice when the costs grow.',
        fix: 'Add measurable triggers, such as "event storage above 2 TB" or "projection rebuild above 4 hours".',
      },
    ],
    decoys: [
      {
        lines: [2, 3],
        why: 'Status Proposed, with a date and two named deciders, is correct for an ADR under review.',
      },
      {
        lines: [5],
        why: 'The context gives a number and a source for the audit need. This is the kind of context an ADR needs.',
      },
    ],
    explanation:
      'The ADR has a real need, the wallet audit trail, but it answers it for all 9 services. Line 7 even says that 7 services are plain CRUD. The wrong reversibility class hides the risk and removes the evidence and the trigger.',
  },
  retrieval: [
    {
      id: '29.9.r1',
      type: 'written',
      exercise: 'spec',
      proofs: ['c'],
      prompt:
        'Write the ADR. Context: `bookings` uses DynamoDB global tables with writes in us-east-1 and us-west-2. Last-writer-wins conflicts cause 0.02% double bookings. Peak is 600 writes/s, and 92% of users are in North America. The write p99 budget is 150 ms. A move to one write Region moves 1.8 TB and takes about 6 weeks. Write context, options, decision, consequences, reversibility with evidence, and a revisit trigger.',
      modelAnswer: [
        'ADR-0019: Move bookings writes to one write Region. Status: Proposed. Supersedes ADR-0004.',
        'Context: 0.02% double bookings from last-writer-wins conflicts; 600 writes/s peak; 92% of users in North America; write p99 budget 150 ms.',
        'Options: do nothing; home-Region writes per user; one write Region for all writes; multi-Region strong consistency. The last one needs three Regions and adds at least one inter-Region round trip to each write.',
        'Decision: one write Region (us-east-1), with us-west-2 as a read replica and failover target. Bookings check availability with a conditional write in one Region.',
        'Consequences: better, no write conflicts and no double bookings. Worse, West Coast writes add about 65 ms, and the move costs 6 weeks and 1.8 TB. An unplanned failover loses about 1 s of writes.',
        'Reversibility: irreversible (store topology); exit cost 1.8 TB and 6 weeks. Evidence: a load test at 1,200 writes/s in one Region and a failover test. Revisit if users outside North America exceed 30% or write p99 exceeds 150 ms for 2 weeks.',
      ],
      rubric: [
        { id: 'a', text: 'The context has numbers: the conflict rate, the write rate, the user split, and the latency budget.' },
        { id: 'b', text: 'There are at least two real options plus "do nothing".' },
        { id: 'c', text: 'The consequences include negative ones with numbers, such as added latency, work, or data loss at failover.' },
        { id: 'd', text: 'The decision is classified as irreversible, with the exit cost in data and weeks.' },
        { id: 'e', text: 'The evidence matches the class: a load test or a prototype, and a failover test or a cost model.' },
        { id: 'f', text: 'There is a measurable revisit trigger.' },
      ],
      passCount: 5,
      explanation:
        'A good ADR lets a future reader see the forces, the choices, and the costs. The class and the trigger make sure the decision gets the right evidence now and a review later.',
    },
    {
      id: '29.9.r2',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c'],
      prompt: 'The team proposes to move the source of truth of `orders` to a new database product. What evidence do you require before acceptance?',
      options: [
        {
          id: 'a',
          text: 'A load test at the target write rate, a cost model, a failure analysis, and an exit plan with its cost.',
          correct: true,
          why: 'The decision is irreversible. The evidence must show that it works at the target and what leaving would cost.',
        },
        {
          id: 'b',
          text: 'A short note and a revisit trigger.',
          correct: false,
          why: 'That is the evidence for a reversible decision. A store change has a high exit cost.',
        },
        {
          id: 'c',
          text: 'The vendor benchmark results.',
          correct: false,
          why: 'A vendor benchmark uses its own workload. Your access patterns and failure cases need your own test.',
        },
        {
          id: 'd',
          text: 'A positive vote of the team in a meeting.',
          correct: false,
          why: 'A vote is not evidence about load, cost, or failure behavior.',
        },
      ],
      explanation: 'Match the evidence to the exit cost. Spend effort before an irreversible decision, not after it.',
    },
    {
      id: '29.9.r3',
      type: 'order',
      exercise: 'order',
      proofs: ['c'],
      prompt: 'An accepted ADR no longer fits. Order the steps to replace it.',
      items: [
        { id: 'a', text: 'Write a new ADR with status Proposed, and reference the old ADR in its context.' },
        { id: 'b', text: 'Review the new ADR with the evidence that its class needs.' },
        { id: 'c', text: 'Set the new ADR to Accepted.' },
        { id: 'd', text: 'Change only the status of the old ADR to "Superseded by" the new one.' },
      ],
      explanation: 'The old ADR stays as history. Its status points to the new one, so readers find the current decision.',
    },
    {
      id: '29.9.r4',
      type: 'choice',
      exercise: 'review',
      multiple: true,
      proofs: ['b'],
      prompt: 'Which decisions are irreversible and need an ADR with an exit plan? Select all that apply.',
      options: [
        { id: 'a', text: 'Selecting DynamoDB as the store of `bookings`.', correct: true, why: 'The store holds the data and shapes every access pattern. Leaving means moving all data and changing all writers.' },
        { id: 'b', text: 'Publishing a public API contract to 300 partner integrations.', correct: true, why: 'Every partner must change to undo it. The exit cost is in clients changed.' },
        { id: 'c', text: 'Selecting active-active with writes in two Regions.', correct: true, why: 'The write topology shapes data placement and conflict handling. Undoing it moves data and changes the write path.' },
        { id: 'd', text: 'Raising the Pod memory limit from 512 MiB to 1 GiB.', correct: false, why: 'One config change undoes it in minutes.' },
        { id: 'e', text: 'A feature flag for a new search ranking.', correct: false, why: 'A flag turns off in seconds.' },
      ],
      explanation: 'Stores, topologies, and public contracts have high exit costs. Config values and flags do not.',
    },
    {
      id: '29.9.r5',
      type: 'choice',
      exercise: 'recall',
      proofs: ['c'],
      prompt: 'Which revisit trigger is useful in an ADR?',
      options: [
        {
          id: 'a',
          text: '"Revisit when write QPS stays above 5,000 for one week, or p99 write latency exceeds 300 ms for 2 weeks."',
          correct: true,
          why: 'It is measurable and tied to the limits of the decision. A dashboard or an alert can check it.',
        },
        {
          id: 'b',
          text: '"Revisit when needed."',
          correct: false,
          why: 'Nobody can tell when "needed" happens. In practice it is never.',
        },
        {
          id: 'c',
          text: '"Revisit when the team has time."',
          correct: false,
          why: 'Time is not a property of the system. The trigger must follow the forces of the decision.',
        },
        {
          id: 'd',
          text: '"Revisit every five years."',
          correct: false,
          why: 'A calendar date ignores the load. The limits can break in the first year.',
        },
      ],
      explanation: 'A revisit trigger is a number that the team already measures. It reopens the decision before the limits break.',
    },
  ],
  checklist: [
    'The ADR has at least two real options and "do nothing".',
    'It states negative consequences with numbers.',
    'The reversibility class matches the exit cost, and the evidence matches the class.',
    'There is a revisit trigger as a measurable number.',
    'The status is correct, and a new ADR supersedes an old one instead of editing it.',
  ],
  glossary: [
    'adr',
    'adr-status',
    'adr-superseded',
    'adr-context',
    'adr-consequences',
    'reversible-decision',
    'irreversible-decision',
    'decision-evidence-level',
  ],
};
